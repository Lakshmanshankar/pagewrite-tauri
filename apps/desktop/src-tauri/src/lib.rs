pub mod analytics;
pub mod commands;
pub mod error;
pub mod models;
pub mod state;

use analytics::AnalyticsEngine;
use state::AppState;
use std::sync::Arc;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let analytics_engine = Arc::new(
        AnalyticsEngine::in_memory().expect("failed to initialize DuckDB analytics engine"),
    );

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let config_path = app
                .path()
                .app_data_dir()
                .ok()
                .map(|dir| dir.join("workspace.json"));
            app.manage(AppState::with_persistence(config_path));
            Ok(())
        })
        .manage(analytics_engine)
        .invoke_handler(tauri::generate_handler![
            commands::get_active_workspace,
            commands::set_active_workspace,
            commands::list_workspace_documents,
            commands::read_document,
            commands::write_document,
            commands::create_document,
            commands::create_folder,
            commands::delete_document,
            commands::move_entry,
            commands::get_document_metadata,
            commands::open_csv,
            commands::get_dataset_schema,
            commands::get_dataset_preview,
            commands::get_dataset_rows,
            commands::get_dataset_count,
            commands::list_datasets,
            commands::close_dataset,
            commands::execute_sql,
            commands::cancel_query,
            commands::export_query_csv,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Pagewrite desktop application");
}
