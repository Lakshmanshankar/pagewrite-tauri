use crate::analytics::schema::ColumnMetadata;
use chrono::{DateTime, NaiveDate};
use duckdb::types::{TimeUnit, ValueRef};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QueryResult {
    pub columns: Vec<ColumnMetadata>,
    pub rows: Vec<Vec<Value>>,
    pub row_count: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub total_rows: Option<u64>,
    pub execution_time_ms: u64,
    pub has_more: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub query_id: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum SortDirection {
    Asc,
    Desc,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SortSpec {
    pub column: String,
    pub direction: SortDirection,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum FilterOperator {
    Contains,
    Equals,
    NotEquals,
    GreaterThan,
    LessThan,
    IsNull,
    IsNotNull,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FilterSpec {
    pub column: String,
    pub operator: FilterOperator,
    pub value: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DatasetQueryOptions {
    pub offset: u64,
    pub limit: u64,
    pub sort: Option<SortSpec>,
    #[serde(default)]
    pub filters: Vec<FilterSpec>,
}

impl Default for DatasetQueryOptions {
    fn default() -> Self {
        Self {
            offset: 0,
            limit: 100,
            sort: None,
            filters: Vec::new(),
        }
    }
}

/// Convert a DuckDB `ValueRef` into a JSON value while preserving Unicode, emoji, dates, and nulls.
pub fn value_ref_to_json(val: ValueRef<'_>) -> Value {
    match val {
        ValueRef::Null => Value::Null,
        ValueRef::Boolean(b) => Value::Bool(b),
        ValueRef::TinyInt(v) => json!(v),
        ValueRef::SmallInt(v) => json!(v),
        ValueRef::Int(v) => json!(v),
        ValueRef::BigInt(v) => json!(v),
        ValueRef::HugeInt(v) => {
            if v.abs() <= 9_007_199_254_740_991 {
                json!(v as i64)
            } else {
                json!(v.to_string())
            }
        }
        ValueRef::UTinyInt(v) => json!(v),
        ValueRef::USmallInt(v) => json!(v),
        ValueRef::UInt(v) => json!(v),
        ValueRef::UBigInt(v) => json!(v),
        ValueRef::Float(v) => {
            if v.is_finite() {
                json!(v)
            } else {
                Value::Null
            }
        }
        ValueRef::Double(v) => {
            if v.is_finite() {
                json!(v)
            } else {
                Value::Null
            }
        }
        ValueRef::Decimal(d) => json!(d.to_string()),
        ValueRef::Text(bytes) => json!(String::from_utf8_lossy(bytes).into_owned()),
        ValueRef::Blob(bytes) => json!(format!("<BLOB {} bytes>", bytes.len())),
        ValueRef::Date32(days) => {
            // DuckDB Date32 is days since 1970-01-01; CE epoch offset is 719_163 days.
            if let Some(date) = NaiveDate::from_num_days_from_ce_opt(days + 719_163) {
                json!(date.format("%Y-%m-%d").to_string())
            } else {
                json!(days)
            }
        }
        ValueRef::Time64(unit, v) => {
            let total_micros = match unit {
                TimeUnit::Second => v * 1_000_000,
                TimeUnit::Millisecond => v * 1_000,
                TimeUnit::Microsecond => v,
                TimeUnit::Nanosecond => v / 1_000,
            };
            let secs = (total_micros / 1_000_000).rem_euclid(86_400);
            let h = secs / 3_600;
            let m = (secs % 3_600) / 60;
            let s = secs % 60;
            json!(format!("{h:02}:{m:02}:{s:02}"))
        }
        ValueRef::Timestamp(unit, v) => {
            let micros = match unit {
                TimeUnit::Second => v.saturating_mul(1_000_000),
                TimeUnit::Millisecond => v.saturating_mul(1_000),
                TimeUnit::Microsecond => v,
                TimeUnit::Nanosecond => v / 1_000,
            };
            if let Some(dt) = DateTime::from_timestamp_micros(micros) {
                json!(dt.format("%Y-%m-%d %H:%M:%S").to_string())
            } else {
                json!(v)
            }
        }
        ValueRef::Interval {
            months,
            days,
            nanos,
        } => json!(format!("{months}m {days}d {nanos}ns")),
        other => json!(format!("{other:?}")),
    }
}
