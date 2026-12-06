use crate::analytics::{
    AnalyticsEngine, AnalyticsError, DatasetQueryOptions, FilterOperator, FilterSpec,
    SortDirection, SortSpec,
};
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};

static TEST_COUNTER: AtomicU64 = AtomicU64::new(1);

fn temp_dir(name: &str) -> PathBuf {
    let id = TEST_COUNTER.fetch_add(1, Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!("pagewrite_duckdb_test_{name}_{id}"));
    fs::create_dir_all(&dir).expect("create temp test dir");
    dir
}

fn write_fixture(dir: &PathBuf, file_name: &str, content: &str) -> PathBuf {
    let path = dir.join(file_name);
    fs::write(&path, content).expect("write fixture csv");
    path
}

const TRANSACTIONS_FIXTURE: &str = "\
Date,Description,Tags,Amount,Currency,Verified
15/01/2025,Coffee Shop ☕,Food,-4.50,USD,true
16/01/2025,Salary Deposit 💼,Income,3200.00,USD,true
20/01/2025,Sushi Dinner 🍣,Food,-48.25,USD,true
02/02/2025,Café Parisien,Food,-19.80,EUR,false
05/02/2025,,Misc,-10.00,USD,
10/02/2025,Flight 東京,Travel,-850.00,USD,true
";

const CATEGORIES_FIXTURE: &str = "\
tag,budget_limit,owner
Food,200.00,Alice
Travel,1000.00,Bob
Income,0.00,Alice
Misc,50.00,Bob
";

#[test]
fn opens_csv_infers_schema_and_counts_rows() {
    let dir = temp_dir("open_csv");
    let csv_path = write_fixture(&dir, "transactions.csv", TRANSACTIONS_FIXTURE);

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    let ds = engine.open_csv(&csv_path, None).expect("open csv");

    assert_eq!(ds.table_name, "transactions");
    assert_eq!(ds.file_name, "transactions.csv");
    assert_eq!(ds.row_count, 6);
    assert_eq!(ds.columns.len(), 6);
    assert_eq!(ds.columns[0].name, "Date");
    assert_eq!(ds.columns[3].name, "Amount");
    assert!(ds.columns[3].data_type.contains("DOUBLE") || ds.columns[3].data_type.contains("DECIMAL"));

    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn preserves_unicode_emoji_and_handles_nulls() {
    let dir = temp_dir("unicode_nulls");
    let csv_path = write_fixture(&dir, "transactions.csv", TRANSACTIONS_FIXTURE);

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    let ds = engine.open_csv(&csv_path, None).expect("open csv");

    let res = engine
        .get_dataset_rows(&ds.id, DatasetQueryOptions::default())
        .expect("get rows");

    assert_eq!(res.row_count, 6);
    assert_eq!(res.rows[0][1], serde_json::json!("Coffee Shop ☕"));
    assert_eq!(res.rows[2][1], serde_json::json!("Sushi Dinner 🍣"));
    assert_eq!(res.rows[3][1], serde_json::json!("Café Parisien"));
    assert_eq!(res.rows[5][1], serde_json::json!("Flight 東京"));
    // Row 4 has empty Description and Verified
    assert!(res.rows[4][1].is_null() || res.rows[4][1] == serde_json::json!(""));
    assert!(res.rows[4][5].is_null());

    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn supports_sorting_filtering_and_pagination() {
    let dir = temp_dir("sort_filter");
    let csv_path = write_fixture(&dir, "transactions.csv", TRANSACTIONS_FIXTURE);

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    let ds = engine.open_csv(&csv_path, None).expect("open csv");

    // Filter Tags = 'Food' sorted by Amount ASC
    let filtered = engine
        .get_dataset_rows(
            &ds.id,
            DatasetQueryOptions {
                offset: 0,
                limit: 2,
                sort: Some(SortSpec {
                    column: "Amount".to_string(),
                    direction: SortDirection::Asc,
                }),
                filters: vec![FilterSpec {
                    column: "Tags".to_string(),
                    operator: FilterOperator::Equals,
                    value: Some("Food".to_string()),
                }],
            },
        )
        .expect("filtered rows");

    assert_eq!(filtered.total_rows, Some(3));
    assert_eq!(filtered.row_count, 2);
    assert!(filtered.has_more);
    assert_eq!(filtered.rows[0][1], serde_json::json!("Sushi Dinner 🍣"));

    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn handles_large_csv_without_loading_all_rows() {
    let dir = temp_dir("large_csv");
    let mut csv = String::from("id,name,amount\n");
    for i in 1..=25_000 {
        csv.push_str(&format!("{i},item_{i},{:.2}\n", (i as f64) * 1.25));
    }
    let csv_path = write_fixture(&dir, "large_data.csv", &csv);

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    let ds = engine.open_csv(&csv_path, None).expect("open large csv");
    assert_eq!(ds.row_count, 25_000);

    let page = engine
        .get_dataset_rows(
            &ds.id,
            DatasetQueryOptions {
                offset: 24_950,
                limit: 100,
                sort: None,
                filters: Vec::new(),
            },
        )
        .expect("fetch tail page");

    assert_eq!(page.row_count, 50);
    assert!(!page.has_more);
    assert_eq!(page.rows[0][0], serde_json::json!(24_951));

    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn supports_multiple_datasets_aggregations_and_joins() {
    let dir = temp_dir("joins_agg");
    let tx_path = write_fixture(&dir, "transactions.csv", TRANSACTIONS_FIXTURE);
    let cat_path = write_fixture(&dir, "categories.csv", CATEGORIES_FIXTURE);

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    let tx = engine.open_csv(&tx_path, None).expect("open transactions");
    let cat = engine.open_csv(&cat_path, None).expect("open categories");

    assert_eq!(tx.table_name, "transactions");
    assert_eq!(cat.table_name, "categories");

    // Aggregation query
    let agg = engine
        .execute_sql(
            "SELECT
                date_trunc('month', Date) AS month,
                Tags AS category,
                SUM(ABS(Amount)) AS total_expenses
            FROM transactions
            WHERE Amount < 0
            GROUP BY month, category
            ORDER BY month, category;",
            None,
            None,
        )
        .expect("run aggregation");

    assert_eq!(agg.columns.len(), 3);
    assert!(agg.row_count >= 3);

    // Join query across both CSV datasets
    let joined = engine
        .execute_sql(
            "SELECT t.Tags, c.owner, COUNT(*) AS tx_count
             FROM transactions t
             JOIN categories c ON t.Tags = c.tag
             GROUP BY t.Tags, c.owner
             ORDER BY tx_count DESC",
            None,
            None,
        )
        .expect("run join");

    assert!(joined.row_count >= 3);
    assert_eq!(joined.rows[0][0], serde_json::json!("Food"));

    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn handles_invalid_sql_and_dataset_lifecycle() {
    let dir = temp_dir("lifecycle");
    let tx_path = write_fixture(&dir, "transactions.csv", TRANSACTIONS_FIXTURE);

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    let ds = engine.open_csv(&tx_path, None).expect("open csv");
    assert_eq!(engine.list_datasets().unwrap().len(), 1);

    let bad_sql = engine.execute_sql("SELECT * FROM nonexistent_table", None, None);
    assert!(matches!(bad_sql, Err(AnalyticsError::DuckDb(_))));

    engine.close_dataset(&ds.id).expect("close dataset");
    assert_eq!(engine.list_datasets().unwrap().len(), 0);

    let after_close = engine.execute_sql("SELECT * FROM transactions", None, None);
    assert!(after_close.is_err());

    let _ = fs::remove_dir_all(&dir);
}

#[test]
fn exports_query_results_as_csv() {
    let dir = temp_dir("export_csv");
    let tx_path = write_fixture(&dir, "transactions.csv", TRANSACTIONS_FIXTURE);
    let out_path = dir.join("exported.csv");

    let engine = AnalyticsEngine::in_memory().expect("init engine");
    engine.open_csv(&tx_path, None).expect("open csv");

    let count = engine
        .export_query_csv("SELECT Tags, Amount FROM transactions WHERE Amount < 0", &out_path)
        .expect("export csv");

    assert_eq!(count, 5);
    let exported_text = fs::read_to_string(&out_path).expect("read exported csv");
    assert!(exported_text.contains("Tags,Amount"));
    assert!(exported_text.contains("Food"));

    let _ = fs::remove_dir_all(&dir);
}
