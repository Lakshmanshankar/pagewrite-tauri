#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    #[cfg(target_os = "linux")]
    {
        // Workaround for WebKitGTK mouse/input event desynchronization on Linux
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    pagewrite_desktop_lib::run();
}
