use crate::analytics::{AnalyticsEngine, AnalyticsError, QueryResult};
use std::path::PathBuf;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn execute_sql(
    engine: State<'_, Arc<AnalyticsEngine>>,
    query: String,
    max_rows: Option<usize>,
    query_id: Option<String>,
) -> Result<QueryResult, AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || engine.execute_sql(&query, max_rows, query_id))
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn cancel_query(
    engine: State<'_, Arc<AnalyticsEngine>>,
    query_id: String,
) -> Result<bool, AnalyticsError> {
    engine.cancel_query(&query_id)
}

#[tauri::command]
pub async fn export_query_csv(
    engine: State<'_, Arc<AnalyticsEngine>>,
    query: String,
    output_path: String,
) -> Result<u64, AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || {
        engine.export_query_csv(&query, &PathBuf::from(output_path))
    })
    .await
    .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}
