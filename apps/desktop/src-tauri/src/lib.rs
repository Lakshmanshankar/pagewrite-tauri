pub mod commands;
pub mod error;
pub mod models;
pub mod state;

use state::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    {
        // Workaround for WebKitGTK mouse/input event desynchronization on Linux
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
        // Disable NVIDIA explicit sync to prevent text fainting, ghosting, and trailing artifacts during scrolling
        std::env::set_var("__NV_DISABLE_EXPLICIT_SYNC", "1");
    }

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
        ])
        .run(tauri::generate_context!())
        .expect("error while running Pagewrite desktop application");
}
