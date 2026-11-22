pub mod commands;
pub mod error;
pub mod models;
pub mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    let cef = {
        let is_userns_restricted =
            std::fs::read_to_string("/proc/sys/kernel/apparmor_restrict_unprivileged_userns")
                .map(|v| v.trim() == "1")
                .unwrap_or(false);

        // Retain WebKitGTK DMA-BUF workaround for wry/webkit fallbacks
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");

        let mut c = tauri_runtime_cef::Cef::default();
        if is_userns_restricted || cfg!(debug_assertions) {
            c = c.sandbox(tauri_runtime_cef::SandboxPolicy::Disabled);
        }

        // Equivalent of disabling DMA-BUF / hardware GPU compositing in Chromium/CEF on Linux:
        // Prevents mouse/keyboard input event drops, freezes, and Wayland/X11 driver desynchronization.
        // Also disables touch-drag-drop and touch-events to prevent mouse drag from being hijacked by touch gestures.
        c = c
            .command_line_arg("disable-gpu", None::<String>)
            .command_line_arg("disable-gpu-compositing", None::<String>)
            .command_line_arg("touch-events", Some("disabled"))
            .command_line_arg("disable-touch-drag-drop", None::<String>)
            .allow_chromium_command_line_args(true);

        c
    };

    #[cfg(not(target_os = "linux"))]
    let cef = tauri_runtime_cef::Cef::default();

    tauri::Builder::default()
        .runtime(cef)
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_active_workspace,
            commands::set_active_workspace,
            commands::list_workspace_documents,
            commands::read_document,
            commands::write_document,
            commands::create_document,
            commands::delete_document,
            commands::get_document_metadata,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Pagewrite desktop application");
}
