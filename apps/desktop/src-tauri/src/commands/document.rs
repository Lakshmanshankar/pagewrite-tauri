use std::fs;
use std::path::Path;
use std::time::UNIX_EPOCH;
use tauri::State;

use crate::error::CommandError;
use crate::models::DocumentMetadata;
use crate::state::AppState;

#[tauri::command]
pub fn read_document(path: String, state: State<'_, AppState>) -> Result<String, CommandError> {
    let validated = state.validate_path_in_workspace(Path::new(&path))?;
    if !validated.is_file() {
        return Err(CommandError::NotFound(path));
    }

    fs::read_to_string(&validated).map_err(|e| CommandError::Io(e))
}

#[tauri::command]
pub fn write_document(
    path: String,
    content: String,
    state: State<'_, AppState>,
) -> Result<(), CommandError> {
    let validated = state.validate_path_in_workspace(Path::new(&path))?;

    if let Some(parent) = validated.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| CommandError::Io(e))?;
        }
    }

    fs::write(&validated, content).map_err(|e| CommandError::Io(e))
}

#[tauri::command]
pub fn create_document(
    path: String,
    content: Option<String>,
    state: State<'_, AppState>,
) -> Result<(), CommandError> {
    let validated = state.validate_path_in_workspace(Path::new(&path))?;
    if validated.exists() {
        return Err(CommandError::AlreadyExists(path));
    }

    if let Some(parent) = validated.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent).map_err(|e| CommandError::Io(e))?;
        }
    }

    let initial = content.unwrap_or_default();
    fs::write(&validated, initial).map_err(|e| CommandError::Io(e))
}

#[tauri::command]
pub fn delete_document(path: String, state: State<'_, AppState>) -> Result<(), CommandError> {
    let validated = state.validate_path_in_workspace(Path::new(&path))?;
    if !validated.exists() {
        return Err(CommandError::NotFound(path));
    }

    if validated.is_dir() {
        fs::remove_dir_all(&validated).map_err(|e| CommandError::Io(e))
    } else {
        fs::remove_file(&validated).map_err(|e| CommandError::Io(e))
    }
}

#[tauri::command]
pub fn get_document_metadata(
    path: String,
    state: State<'_, AppState>,
) -> Result<DocumentMetadata, CommandError> {
    let validated = state.validate_path_in_workspace(Path::new(&path))?;
    if !validated.exists() {
        return Err(CommandError::NotFound(path));
    }

    let meta = fs::metadata(&validated).map_err(|e| CommandError::Io(e))?;
    let content = if validated.is_file() {
        fs::read_to_string(&validated).unwrap_or_default()
    } else {
        String::new()
    };

    let words = content.split_whitespace().count();
    let file_stem = validated
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("Untitled")
        .to_string();

    let created_at = meta
        .created()
        .or_else(|_| meta.modified())
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0);

    let updated_at = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0);

    Ok(DocumentMetadata {
        id: validated.to_string_lossy().to_string(),
        path: validated.to_string_lossy().to_string(),
        title: file_stem,
        created_at,
        updated_at,
        size: meta.len(),
        word_count: words,
        tags: vec![],
        collection_id: None,
    })
}
