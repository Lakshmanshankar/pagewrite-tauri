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
pub fn create_folder(path: String, state: State<'_, AppState>) -> Result<(), CommandError> {
    let validated = state.validate_path_in_workspace(Path::new(&path))?;
    if validated.exists() {
        return Err(CommandError::AlreadyExists(path));
    }

    fs::create_dir_all(&validated).map_err(CommandError::Io)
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
pub fn move_entry(
    source_path: String,
    target_dir: String,
    state: State<'_, AppState>,
) -> Result<String, CommandError> {
    let validated_source = state.validate_path_in_workspace(Path::new(&source_path))?;
    if !validated_source.exists() {
        return Err(CommandError::NotFound(source_path));
    }

    let validated_target_dir = state.validate_path_in_workspace(Path::new(&target_dir))?;
    if !validated_target_dir.is_dir() {
        return Err(CommandError::InvalidPath(target_dir));
    }

    // Prevent moving a folder into itself or one of its descendants
    if validated_source.is_dir() && validated_target_dir.starts_with(&validated_source) {
        return Err(CommandError::InvalidPath(
            "Cannot move a folder into itself or a subfolder".to_string(),
        ));
    }

    let file_name = validated_source
        .file_name()
        .ok_or_else(|| CommandError::InvalidPath(source_path.clone()))?;
    let dest = validated_target_dir.join(file_name);

    if dest == validated_source {
        return Ok(dest.to_string_lossy().to_string());
    }

    if dest.exists() {
        return Err(CommandError::AlreadyExists(dest.to_string_lossy().to_string()));
    }

    fs::rename(&validated_source, &dest).map_err(CommandError::Io)?;
    Ok(dest.to_string_lossy().to_string())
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
