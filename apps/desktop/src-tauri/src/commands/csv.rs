use crate::analytics::{
    AnalyticsEngine, AnalyticsError, ColumnMetadata, DatasetInfo, DatasetQueryOptions, FilterSpec,
    QueryResult,
};
use std::path::PathBuf;
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub async fn open_csv(
    engine: State<'_, Arc<AnalyticsEngine>>,
    path: String,
    table_name: Option<String>,
) -> Result<DatasetInfo, AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || {
        engine.open_csv(&PathBuf::from(path), table_name.as_deref())
    })
    .await
    .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn get_dataset_schema(
    engine: State<'_, Arc<AnalyticsEngine>>,
    dataset_id: String,
) -> Result<Vec<ColumnMetadata>, AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || engine.get_dataset_schema(&dataset_id))
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn get_dataset_preview(
    engine: State<'_, Arc<AnalyticsEngine>>,
    dataset_id: String,
    limit: Option<u64>,
) -> Result<QueryResult, AnalyticsError> {
    let engine = Arc::clone(&engine);
    let options = DatasetQueryOptions {
        offset: 0,
        limit: limit.unwrap_or(100),
        sort: None,
        filters: Vec::new(),
    };
    tauri::async_runtime::spawn_blocking(move || engine.get_dataset_rows(&dataset_id, options))
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn get_dataset_rows(
    engine: State<'_, Arc<AnalyticsEngine>>,
    dataset_id: String,
    options: DatasetQueryOptions,
) -> Result<QueryResult, AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || engine.get_dataset_rows(&dataset_id, options))
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn get_dataset_count(
    engine: State<'_, Arc<AnalyticsEngine>>,
    dataset_id: String,
    filters: Option<Vec<FilterSpec>>,
) -> Result<u64, AnalyticsError> {
    let engine = Arc::clone(&engine);
    let filters = filters.unwrap_or_default();
    tauri::async_runtime::spawn_blocking(move || engine.get_dataset_count(&dataset_id, &filters))
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn list_datasets(
    engine: State<'_, Arc<AnalyticsEngine>>,
) -> Result<Vec<DatasetInfo>, AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || engine.list_datasets())
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}

#[tauri::command]
pub async fn close_dataset(
    engine: State<'_, Arc<AnalyticsEngine>>,
    dataset_id: String,
) -> Result<(), AnalyticsError> {
    let engine = Arc::clone(&engine);
    tauri::async_runtime::spawn_blocking(move || engine.close_dataset(&dataset_id))
        .await
        .map_err(|e| AnalyticsError::Internal(format!("Task join error: {e}")))?
}
