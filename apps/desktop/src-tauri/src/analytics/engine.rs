use crate::analytics::database::{DatabaseConfig, DatabaseManager};
use crate::analytics::dataset::{quote_identifier, quote_string_literal, sanitize_table_name, validate_identifier};
use crate::analytics::error::AnalyticsError;
use crate::analytics::query::{
    value_ref_to_json, DatasetQueryOptions, FilterOperator, FilterSpec, QueryResult, SortDirection,
};
use crate::analytics::schema::{ColumnMetadata, DatasetInfo};
use duckdb::types::Value as DuckValue;
use duckdb::{params_from_iter, Connection, InterruptHandle};
use std::collections::HashMap;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex, RwLock};
use std::time::Instant;

const DEFAULT_MAX_QUERY_ROWS: usize = 1_000;
const MAX_ALLOWED_QUERY_ROWS: usize = 10_000;

pub struct AnalyticsEngine {
    db: DatabaseManager,
    datasets: RwLock<HashMap<String, DatasetInfo>>,
    active_queries: Mutex<HashMap<String, Arc<InterruptHandle>>>,
    next_id: AtomicU64,
}

impl AnalyticsEngine {
    pub fn new(config: DatabaseConfig) -> Result<Self, AnalyticsError> {
        let db = DatabaseManager::new(config)?;
        Ok(Self {
            db,
            datasets: RwLock::new(HashMap::new()),
            active_queries: Mutex::new(HashMap::new()),
            next_id: AtomicU64::new(1),
        })
    }

    pub fn in_memory() -> Result<Self, AnalyticsError> {
        Self::new(DatabaseConfig::default())
    }

    fn next_dataset_id(&self) -> String {
        let seq = self.next_id.fetch_add(1, Ordering::Relaxed);
        format!("ds_{seq}")
    }

    fn next_query_id(&self) -> String {
        let seq = self.next_id.fetch_add(1, Ordering::Relaxed);
        format!("q_{seq}")
    }

    /// Open a CSV file, register it as a DuckDB view, infer schema, and count rows.
    pub fn open_csv(
        &self,
        path: &Path,
        table_name_override: Option<&str>,
    ) -> Result<DatasetInfo, AnalyticsError> {
        if !path.exists() {
            return Err(AnalyticsError::FileNotFound(path.display().to_string()));
        }
        let canonical = path.canonicalize().map_err(|e| {
            AnalyticsError::InvalidPath(format!("{}: {e}", path.display()))
        })?;
        if !canonical.is_file() {
            return Err(AnalyticsError::InvalidPath(format!(
                "Path is not a file: {}",
                canonical.display()
            )));
        }

        let canonical_str = canonical.to_string_lossy().into_owned();
        let file_name = canonical
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("dataset.csv")
            .to_string();

        // Check if this exact file is already registered
        {
            let guard = self.datasets.read().map_err(|_| {
                AnalyticsError::Internal("Dataset registry lock poisoned".to_string())
            })?;
            if let Some(existing) = guard.values().find(|d| d.file_path == canonical_str) {
                return Ok(existing.clone());
            }
        }

        let base_table_name = match table_name_override {
            Some(custom) => {
                validate_identifier(custom)?;
                custom.to_string()
            }
            None => sanitize_table_name(&file_name),
        };

        let table_name = {
            let guard = self.datasets.read().map_err(|_| {
                AnalyticsError::Internal("Dataset registry lock poisoned".to_string())
            })?;
            let existing_names: Vec<&str> =
                guard.values().map(|d| d.table_name.as_str()).collect();
            if !existing_names.contains(&base_table_name.as_str()) {
                base_table_name
            } else {
                let mut suffix = 2u32;
                loop {
                    let candidate = format!("{base_table_name}_{suffix}");
                    if !existing_names.contains(&candidate.as_str()) {
                        break candidate;
                    }
                    suffix += 1;
                }
            }
        };

        validate_identifier(&table_name)?;

        let quoted_table = quote_identifier(&table_name);
        let path_literal = quote_string_literal(&canonical_str);

        let (columns, row_count) = self.db.with_connection(|conn| {
            let create_sql = format!(
                "CREATE OR REPLACE VIEW {quoted_table} AS SELECT * FROM read_csv_auto({path_literal}, header=true)"
            );
            conn.execute_batch(&create_sql).map_err(|e| {
                AnalyticsError::CsvMalformed(format!(
                    "Failed to read CSV '{}': {e}",
                    file_name
                ))
            })?;

            let columns = describe_relation(conn, &quoted_table)?;
            let count_sql = format!("SELECT COUNT(*) FROM {quoted_table}");
            let count: i64 = conn.query_row(&count_sql, [], |row| row.get(0))?;
            Ok((columns, count.max(0) as u64))
        })?;

        let dataset = DatasetInfo {
            id: self.next_dataset_id(),
            table_name,
            file_path: canonical_str,
            file_name,
            columns,
            row_count,
        };

        let mut guard = self.datasets.write().map_err(|_| {
            AnalyticsError::Internal("Dataset registry lock poisoned".to_string())
        })?;
        guard.insert(dataset.id.clone(), dataset.clone());

        Ok(dataset)
    }

    pub fn list_datasets(&self) -> Result<Vec<DatasetInfo>, AnalyticsError> {
        let guard = self
            .datasets
            .read()
            .map_err(|_| AnalyticsError::Internal("Dataset registry lock poisoned".to_string()))?;
        let mut items: Vec<DatasetInfo> = guard.values().cloned().collect();
        items.sort_by(|a, b| a.id.cmp(&b.id));
        Ok(items)
    }

    pub fn get_dataset(&self, dataset_id: &str) -> Result<DatasetInfo, AnalyticsError> {
        let guard = self
            .datasets
            .read()
            .map_err(|_| AnalyticsError::Internal("Dataset registry lock poisoned".to_string()))?;
        guard
            .get(dataset_id)
            .cloned()
            .ok_or_else(|| AnalyticsError::DatasetNotFound(dataset_id.to_string()))
    }

    pub fn get_dataset_schema(
        &self,
        dataset_id: &str,
    ) -> Result<Vec<ColumnMetadata>, AnalyticsError> {
        let dataset = self.get_dataset(dataset_id)?;
        Ok(dataset.columns)
    }

    pub fn get_dataset_count(
        &self,
        dataset_id: &str,
        filters: &[FilterSpec],
    ) -> Result<u64, AnalyticsError> {
        let dataset = self.get_dataset(dataset_id)?;
        if filters.is_empty() {
            return Ok(dataset.row_count);
        }

        let (where_sql, params) = build_where_clause(&dataset, filters)?;
        let quoted_table = quote_identifier(&dataset.table_name);
        let sql = format!("SELECT COUNT(*) FROM {quoted_table}{where_sql}");

        self.db.with_connection(|conn| {
            let count: i64 =
                conn.query_row(&sql, params_from_iter(params.iter()), |row| row.get(0))?;
            Ok(count.max(0) as u64)
        })
    }

    pub fn get_dataset_rows(
        &self,
        dataset_id: &str,
        options: DatasetQueryOptions,
    ) -> Result<QueryResult, AnalyticsError> {
        let dataset = self.get_dataset(dataset_id)?;
        let limit = options.limit.clamp(1, MAX_ALLOWED_QUERY_ROWS as u64);
        let offset = options.offset;

        let (where_sql, mut params) = build_where_clause(&dataset, &options.filters)?;
        let order_sql = build_order_clause(&dataset, options.sort.as_ref())?;
        let quoted_table = quote_identifier(&dataset.table_name);

        let started = Instant::now();

        let total_rows = if options.filters.is_empty() {
            dataset.row_count
        } else {
            let count_sql = format!("SELECT COUNT(*) FROM {quoted_table}{where_sql}");
            self.db.with_connection(|conn| {
                let count: i64 =
                    conn.query_row(&count_sql, params_from_iter(params.iter()), |row| row.get(0))?;
                Ok(count.max(0) as u64)
            })?
        };

        let fetch_limit = limit + 1;
        params.push(DuckValue::BigInt(fetch_limit as i64));
        params.push(DuckValue::BigInt(offset as i64));

        let data_sql =
            format!("SELECT * FROM {quoted_table}{where_sql}{order_sql} LIMIT ? OFFSET ?");

        let (rows, has_more) = self.db.with_connection(|conn| {
            let mut stmt = conn.prepare(&data_sql)?;
            let mut query_rows = stmt.query(params_from_iter(params.iter()))?;
            let col_count = dataset.columns.len();
            let mut result_rows = Vec::new();
            let mut has_more = false;

            while let Some(row) = query_rows.next()? {
                if result_rows.len() >= limit as usize {
                    has_more = true;
                    break;
                }
                let mut cells = Vec::with_capacity(col_count);
                for idx in 0..col_count {
                    let val_ref = row.get_ref(idx)?;
                    cells.push(value_ref_to_json(val_ref));
                }
                result_rows.push(cells);
            }

            Ok((result_rows, has_more))
        })?;

        let row_count = rows.len();
        Ok(QueryResult {
            columns: dataset.columns,
            rows,
            row_count,
            total_rows: Some(total_rows),
            execution_time_ms: started.elapsed().as_millis() as u64,
            has_more,
            query_id: None,
        })
    }

    pub fn execute_sql(
        &self,
        query: &str,
        max_rows: Option<usize>,
        query_id: Option<String>,
    ) -> Result<QueryResult, AnalyticsError> {
        let trimmed = query.trim();
        if trimmed.is_empty() {
            return Err(AnalyticsError::Internal("SQL query cannot be empty".to_string()));
        }

        let effective_max = max_rows
            .unwrap_or(DEFAULT_MAX_QUERY_ROWS)
            .clamp(1, MAX_ALLOWED_QUERY_ROWS);
        let qid = query_id.unwrap_or_else(|| self.next_query_id());

        let interrupt = self.db.interrupt_handle()?;
        {
            let mut active = self.active_queries.lock().map_err(|_| {
                AnalyticsError::Internal("Active queries lock poisoned".to_string())
            })?;
            active.insert(qid.clone(), interrupt);
        }

        let started = Instant::now();
        let exec_result = self.db.with_connection(|conn| {
            let mut stmt = conn.prepare(trimmed)?;
            let mut query_rows = stmt.query([])?;

            let (columns, rows, has_more) = {
                let stmt_ref = query_rows.as_ref().ok_or_else(|| {
                    AnalyticsError::Internal("Query did not return a statement handle".to_string())
                })?;
                let col_count = stmt_ref.column_count();
                let mut columns = Vec::with_capacity(col_count);
                for idx in 0..col_count {
                    let name = stmt_ref
                        .column_name(idx)
                        .map_or_else(|_| format!("col_{idx}"), |s| s.clone());
                    let data_type = format!("{:?}", stmt_ref.column_type(idx));
                    columns.push(ColumnMetadata {
                        name,
                        data_type,
                        nullable: true,
                    });
                }

                let mut rows = Vec::new();
                let mut has_more = false;
                while let Some(row) = query_rows.next()? {
                    if rows.len() >= effective_max {
                        has_more = true;
                        break;
                    }
                    let mut cells = Vec::with_capacity(col_count);
                    for idx in 0..col_count {
                        let val_ref = row.get_ref(idx)?;
                        cells.push(value_ref_to_json(val_ref));
                    }
                    rows.push(cells);
                }

                (columns, rows, has_more)
            };

            let row_count = rows.len();
            Ok(QueryResult {
                columns,
                rows,
                row_count,
                total_rows: None,
                execution_time_ms: started.elapsed().as_millis() as u64,
                has_more,
                query_id: Some(qid.clone()),
            })
        });

        if let Ok(mut active) = self.active_queries.lock() {
            active.remove(&qid);
        }

        exec_result
    }

    pub fn cancel_query(&self, query_id: &str) -> Result<bool, AnalyticsError> {
        let handle = {
            let active = self.active_queries.lock().map_err(|_| {
                AnalyticsError::Internal("Active queries lock poisoned".to_string())
            })?;
            active.get(query_id).cloned()
        };

        if let Some(h) = handle {
            h.interrupt();
            Ok(true)
        } else {
            Ok(false)
        }
    }

    pub fn close_dataset(&self, dataset_id: &str) -> Result<(), AnalyticsError> {
        let removed = {
            let mut guard = self.datasets.write().map_err(|_| {
                AnalyticsError::Internal("Dataset registry lock poisoned".to_string())
            })?;
            guard.remove(dataset_id)
        };

        let Some(dataset) = removed else {
            return Err(AnalyticsError::DatasetNotFound(dataset_id.to_string()));
        };

        let quoted_table = quote_identifier(&dataset.table_name);
        self.db.with_connection(|conn| {
            conn.execute_batch(&format!("DROP VIEW IF EXISTS {quoted_table}"))?;
            Ok(())
        })
    }

    /// Export the result of a SQL query directly to a CSV file using DuckDB's native COPY.
    pub fn export_query_csv(&self, query: &str, output_path: &Path) -> Result<u64, AnalyticsError> {
        let trimmed = query.trim().trim_end_matches(';').trim();
        if trimmed.is_empty() {
            return Err(AnalyticsError::Internal("SQL query cannot be empty".to_string()));
        }

        let output_str = output_path.to_string_lossy().into_owned();
        let output_literal = quote_string_literal(&output_str);
        let copy_sql = format!(
            "COPY ({trimmed}) TO {output_literal} (HEADER, DELIMITER ',')"
        );

        self.db.with_connection(|conn| {
            conn.execute_batch(&copy_sql)?;
            let count_sql = format!("SELECT COUNT(*) FROM ({trimmed}) AS _export_sub");
            let count: i64 = conn.query_row(&count_sql, [], |row| row.get(0))?;
            Ok(count.max(0) as u64)
        })
    }
}

fn describe_relation(
    conn: &Connection,
    quoted_table: &str,
) -> Result<Vec<ColumnMetadata>, AnalyticsError> {
    let sql = format!("DESCRIBE {quoted_table}");
    let mut stmt = conn.prepare(&sql)?;
    let mut rows = stmt.query([])?;
    let mut columns = Vec::new();

    while let Some(row) = rows.next()? {
        let name: String = row.get(0)?;
        let data_type: String = row.get(1)?;
        let null_str: String = row.get(2)?;
        columns.push(ColumnMetadata {
            name,
            data_type,
            nullable: null_str.eq_ignore_ascii_case("YES"),
        });
    }

    Ok(columns)
}

fn find_column<'a>(
    dataset: &'a DatasetInfo,
    column_name: &str,
) -> Result<&'a ColumnMetadata, AnalyticsError> {
    dataset
        .columns
        .iter()
        .find(|c| c.name == column_name)
        .ok_or_else(|| {
            AnalyticsError::InvalidIdentifier(format!(
                "Column '{column_name}' does not exist in dataset '{}'",
                dataset.table_name
            ))
        })
}

fn is_numeric_type(data_type: &str) -> bool {
    let upper = data_type.to_ascii_uppercase();
    upper.contains("INT")
        || upper.contains("DOUBLE")
        || upper.contains("FLOAT")
        || upper.contains("DECIMAL")
        || upper.contains("NUMERIC")
        || upper.contains("REAL")
}

fn build_where_clause(
    dataset: &DatasetInfo,
    filters: &[FilterSpec],
) -> Result<(String, Vec<DuckValue>), AnalyticsError> {
    if filters.is_empty() {
        return Ok((String::new(), Vec::new()));
    }

    let mut clauses = Vec::with_capacity(filters.len());
    let mut params = Vec::new();

    for filter in filters {
        let col_meta = find_column(dataset, &filter.column)?;
        let quoted_col = quote_identifier(&col_meta.name);

        match filter.operator {
            FilterOperator::IsNull => {
                clauses.push(format!(
                    "({quoted_col} IS NULL OR TRIM(CAST({quoted_col} AS VARCHAR)) = '')"
                ));
            }
            FilterOperator::IsNotNull => {
                clauses.push(format!(
                    "({quoted_col} IS NOT NULL AND TRIM(CAST({quoted_col} AS VARCHAR)) != '')"
                ));
            }
            FilterOperator::Contains => {
                let val = filter.value.clone().unwrap_or_default();
                clauses.push(format!("CAST({quoted_col} AS VARCHAR) ILIKE '%' || ? || '%'"));
                params.push(DuckValue::Text(val));
            }
            FilterOperator::Equals => {
                let val = filter.value.clone().unwrap_or_default();
                clauses.push(format!("CAST({quoted_col} AS VARCHAR) = ?"));
                params.push(DuckValue::Text(val));
            }
            FilterOperator::NotEquals => {
                let val = filter.value.clone().unwrap_or_default();
                clauses.push(format!(
                    "({quoted_col} IS NULL OR CAST({quoted_col} AS VARCHAR) != ?)"
                ));
                params.push(DuckValue::Text(val));
            }
            FilterOperator::GreaterThan => {
                let val = filter.value.clone().unwrap_or_default();
                if is_numeric_type(&col_meta.data_type) {
                    clauses.push(format!(
                        "TRY_CAST({quoted_col} AS DOUBLE) > TRY_CAST(? AS DOUBLE)"
                    ));
                } else {
                    clauses.push(format!("CAST({quoted_col} AS VARCHAR) > ?"));
                }
                params.push(DuckValue::Text(val));
            }
            FilterOperator::LessThan => {
                let val = filter.value.clone().unwrap_or_default();
                if is_numeric_type(&col_meta.data_type) {
                    clauses.push(format!(
                        "TRY_CAST({quoted_col} AS DOUBLE) < TRY_CAST(? AS DOUBLE)"
                    ));
                } else {
                    clauses.push(format!("CAST({quoted_col} AS VARCHAR) < ?"));
                }
                params.push(DuckValue::Text(val));
            }
        }
    }

    Ok((format!(" WHERE {}", clauses.join(" AND ")), params))
}

fn build_order_clause(
    dataset: &DatasetInfo,
    sort: Option<&crate::analytics::query::SortSpec>,
) -> Result<String, AnalyticsError> {
    let Some(sort_spec) = sort else {
        return Ok(String::new());
    };
    let col_meta = find_column(dataset, &sort_spec.column)?;
    let quoted_col = quote_identifier(&col_meta.name);
    let dir = match sort_spec.direction {
        SortDirection::Asc => "ASC",
        SortDirection::Desc => "DESC",
    };
    Ok(format!(" ORDER BY {quoted_col} {dir} NULLS LAST"))
}
