use serde::{Serialize, Serializer};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AnalyticsError {
    #[error("CSV file not found: {0}")]
    FileNotFound(String),

    #[error("Invalid file path: {0}")]
    InvalidPath(String),

    #[error("Invalid SQL identifier: {0}")]
    InvalidIdentifier(String),

    #[error("Dataset not found: {0}")]
    DatasetNotFound(String),

    #[error("Query was cancelled")]
    QueryCancelled,

    #[error("Query not found: {0}")]
    QueryNotFound(String),

    #[error("Malformed CSV or read error: {0}")]
    CsvMalformed(String),

    #[error("DuckDB error: {0}")]
    DuckDb(#[from] duckdb::Error),

    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),

    #[error("Internal analytics error: {0}")]
    Internal(String),
}

impl Serialize for AnalyticsError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}
