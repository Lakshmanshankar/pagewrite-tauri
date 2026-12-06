use std::fs;
use std::path::Path;
use std::time::UNIX_EPOCH;
use tauri::State;

use crate::error::CommandError;
use crate::models::{FileEntry, WorkspaceConfig};
use crate::state::AppState;

#[tauri::command]
pub fn get_active_workspace(state: State<'_, AppState>) -> Result<Option<WorkspaceConfig>, CommandError> {
    let lock = state
        .active_workspace
        .lock()
        .map_err(|e| CommandError::Internal(e.to_string()))?;
    Ok(lock.clone())
}

#[tauri::command]
pub fn set_active_workspace(
    root_path: String,
    state: State<'_, AppState>,
) -> Result<WorkspaceConfig, CommandError> {
    let p = Path::new(&root_path);
    if !p.exists() || !p.is_dir() {
        return Err(CommandError::NotFound(root_path));
    }

    let canonical = p.canonicalize().map_err(|e| CommandError::Io(e))?;
    let canonical_str = canonical.to_string_lossy().to_string();

    let name = canonical
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("Workspace")
        .to_string();

    let config = WorkspaceConfig {
        id: format!("ws-{}", chrono::Utc::now().timestamp_millis()),
        name,
        root_path: canonical_str,
        default_collection: None,
        created_at: chrono::Utc::now().timestamp_millis(),
    };

    state.set_workspace(config.clone())?;
    Ok(config)
}

const MAX_TREE_DEPTH: usize = 32;

fn read_dir_recursive(dir: &Path, depth: usize) -> Result<Vec<FileEntry>, CommandError> {
    if depth >= MAX_TREE_DEPTH {
        return Ok(Vec::new());
    }

    let mut entries = Vec::new();
    let dir_entries = fs::read_dir(dir).map_err(CommandError::Io)?;

    for entry_res in dir_entries {
        let entry = entry_res.map_err(CommandError::Io)?;
        let path = entry.path();
        let file_name = entry.file_name().to_string_lossy().to_string();

        // Skip hidden files/directories (e.g. .git, .pagewrite) and node_modules
        if file_name.starts_with('.') || file_name == "node_modules" {
            continue;
        }

        let file_type = entry.file_type().map_err(CommandError::Io)?;
        // Skip symlinks to prevent directory traversal / cycles
        if file_type.is_symlink() {
            continue;
        }

        let metadata = entry.metadata().map_err(CommandError::Io)?;
        let is_dir = metadata.is_dir();
        let extension = if is_dir {
            None
        } else {
            path.extension()
                .and_then(|ext| ext.to_str())
                .map(|s| s.to_lowercase())
        };

        // Filter files to markdown/mdx/json
        if !is_dir {
            match extension.as_deref() {
                Some("md") | Some("mdx") | Some("markdown") | Some("json") => {}
                _ => continue,
            }
        }

        let updated_at = metadata
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as i64)
            .unwrap_or(0);

        let children = if is_dir {
            Some(read_dir_recursive(&path, depth + 1)?)
        } else {
            None
        };

        entries.push(FileEntry {
            path: path.to_string_lossy().to_string(),
            name: file_name,
            is_directory: is_dir,
            extension,
            size: metadata.len(),
            updated_at,
            children,
        });
    }

    // Sort: directories first, then alphabetically
    entries.sort_by(|a, b| {
        if a.is_directory && !b.is_directory {
            std::cmp::Ordering::Less
        } else if !a.is_directory && b.is_directory {
            std::cmp::Ordering::Greater
        } else {
            a.name.to_lowercase().cmp(&b.name.to_lowercase())
        }
    });

    Ok(entries)
}

#[tauri::command]
pub fn list_workspace_documents(
    root_path: Option<String>,
    state: State<'_, AppState>,
) -> Result<Vec<FileEntry>, CommandError> {
    let target_dir = match root_path {
        Some(p) => state.validate_path_in_workspace(Path::new(&p))?,
        None => {
            let ws = state.get_workspace()?;
            Path::new(&ws.root_path)
                .canonicalize()
                .map_err(CommandError::Io)?
        }
    };

    if !target_dir.is_dir() {
        return Err(CommandError::InvalidPath(target_dir.display().to_string()));
    }

    read_dir_recursive(&target_dir, 0)
}
