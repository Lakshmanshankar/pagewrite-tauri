use crate::analytics::error::AnalyticsError;
use duckdb::{Config, Connection, InterruptHandle};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};

#[derive(Debug, Clone, Default)]
pub struct DatabaseConfig {
    /// Optional path for a persistent DuckDB database. `None` creates an in-memory database.
    pub path: Option<PathBuf>,
}

/// Manages the lifecycle of the embedded DuckDB connection.
pub struct DatabaseManager {
    conn: Arc<Mutex<Connection>>,
}

impl DatabaseManager {
    pub fn new(config: DatabaseConfig) -> Result<Self, AnalyticsError> {
        let duckdb_config = Config::default();
        let conn = match config.path {
            Some(ref path) => Connection::open_with_flags(path, duckdb_config)?,
            None => Connection::open_in_memory_with_flags(duckdb_config)?,
        };

        Ok(Self {
            conn: Arc::new(Mutex::new(conn)),
        })
    }

    pub fn in_memory() -> Result<Self, AnalyticsError> {
        Self::new(DatabaseConfig::default())
    }

    /// Execute a closure with exclusive access to the DuckDB connection.
    pub fn with_connection<F, T>(&self, f: F) -> Result<T, AnalyticsError>
    where
        F: FnOnce(&Connection) -> Result<T, AnalyticsError>,
    {
        let guard = self
            .conn
            .lock()
            .map_err(|_| AnalyticsError::Internal("DuckDB connection mutex poisoned".to_string()))?;
        f(&guard)
    }

    /// Obtain an interrupt handle to cancel an in-flight query without locking the connection.
    pub fn interrupt_handle(&self) -> Result<Arc<InterruptHandle>, AnalyticsError> {
        let guard = self
            .conn
            .lock()
            .map_err(|_| AnalyticsError::Internal("DuckDB connection mutex poisoned".to_string()))?;
        Ok(guard.interrupt_handle())
    }
}
