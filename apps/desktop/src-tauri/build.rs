fn main() {
    println!("cargo:rustc-link-arg=-Wl,-rpath,/usr/lib/pagewrite");
    if let Ok(lib_dir) = std::env::var("DUCKDB_LIB_DIR") {
        if !lib_dir.is_empty() {
            println!("cargo:rustc-link-arg=-Wl,-rpath,{lib_dir}");
        }
    }
    tauri_build::build()
}
