use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use crate::error::CommandError;
use crate::models::WorkspaceConfig;

pub struct AppState {
    pub active_workspace: Mutex<Option<WorkspaceConfig>>,
    config_path: Option<PathBuf>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            active_workspace: Mutex::new(None),
            config_path: None,
        }
    }
}

impl AppState {
    /// Creates an `AppState` backed by a persistence file at `config_path` and
    /// restores the previously selected workspace if it still exists on disk.
    pub fn with_persistence(config_path: Option<PathBuf>) -> Self {
        let restored = config_path.as_deref().and_then(load_persisted_workspace);
        Self {
            active_workspace: Mutex::new(restored),
            config_path,
        }
    }

    pub fn get_workspace(&self) -> Result<WorkspaceConfig, CommandError> {
        let lock = self
            .active_workspace
            .lock()
            .map_err(|e| CommandError::Internal(e.to_string()))?;
        lock.clone().ok_or(CommandError::WorkspaceNotSet)
    }

    pub fn set_workspace(&self, config: WorkspaceConfig) -> Result<(), CommandError> {
        let mut lock = self
            .active_workspace
            .lock()
            .map_err(|e| CommandError::Internal(e.to_string()))?;
        *lock = Some(config.clone());
        drop(lock);

        if let Some(path) = &self.config_path {
            if let Err(err) = save_persisted_workspace(path, &config) {
                eprintln!(
                    "Warning: failed to persist workspace config to {}: {err}",
                    path.display()
                );
            }
        }

        Ok(())
    }

    /// Validates that a requested path is strictly within the active workspace root.
    /// Canonicalizes the path to guard against directory traversal attacks (e.g. `../`).
    pub fn validate_path_in_workspace(&self, target_path: &Path) -> Result<PathBuf, CommandError> {
        let workspace = self.get_workspace()?;
        let root = Path::new(&workspace.root_path);

        let canonical_root = root
            .canonicalize()
            .map_err(|_| CommandError::NotFound(workspace.root_path.clone()))?;

        // If target file exists, canonicalize directly.
        // If it does not exist yet (e.g. creating a new document), canonicalize its parent.
        let canonical_target = if target_path.exists() {
            target_path
                .canonicalize()
                .map_err(|e| CommandError::Io(e))?
        } else {
            let parent = target_path
                .parent()
                .ok_or_else(|| CommandError::InvalidPath(target_path.display().to_string()))?;
            let canonical_parent = parent
                .canonicalize()
                .map_err(|_| CommandError::NotFound(parent.display().to_string()))?;
            let file_name = target_path
                .file_name()
                .ok_or_else(|| CommandError::InvalidPath(target_path.display().to_string()))?;
            canonical_parent.join(file_name)
        };

        if !canonical_target.starts_with(&canonical_root) {
            return Err(CommandError::PathOutOfBounds(
                canonical_target.display().to_string(),
                canonical_root.display().to_string(),
            ));
        }

        Ok(canonical_target)
    }
}

fn load_persisted_workspace(path: &Path) -> Option<WorkspaceConfig> {
    let contents = fs::read_to_string(path).ok()?;
    let config: WorkspaceConfig = serde_json::from_str(&contents).ok()?;
    if Path::new(&config.root_path).is_dir() {
        Some(config)
    } else {
        None
    }
}

fn save_persisted_workspace(path: &Path, config: &WorkspaceConfig) -> Result<(), std::io::Error> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let json = serde_json::to_string_pretty(config)
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::InvalidData, e))?;
    fs::write(path, json)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_workspace(root: &Path) -> WorkspaceConfig {
        WorkspaceConfig {
            id: "ws-1".to_string(),
            name: "Test".to_string(),
            root_path: root.to_string_lossy().to_string(),
            default_collection: None,
            created_at: 123456,
        }
    }

    #[test]
    fn persists_and_restores_valid_workspace() {
        let temp_base = std::env::temp_dir().join(format!(
            "pagewrite-test-{}",
            chrono::Utc::now().timestamp_nanos_opt().unwrap_or(0)
        ));
        let ws_dir = temp_base.join("my-docs");
        let config_file = temp_base.join("app-data").join("workspace.json");
        fs::create_dir_all(&ws_dir).unwrap();

        let state = AppState::with_persistence(Some(config_file.clone()));
        assert!(matches!(
            state.get_workspace(),
            Err(CommandError::WorkspaceNotSet)
        ));

        let expected = sample_workspace(&ws_dir);
        state.set_workspace(expected.clone()).unwrap();
        assert!(config_file.exists());

        let restored_state = AppState::with_persistence(Some(config_file));
        let restored = restored_state.get_workspace().unwrap();
        assert_eq!(restored.root_path, expected.root_path);
        assert_eq!(restored.name, expected.name);

        let _ = fs::remove_dir_all(&temp_base);
    }

    #[test]
    fn ignores_missing_workspace_dir_and_corrupt_file() {
        let temp_base = std::env::temp_dir().join(format!(
            "pagewrite-test-missing-{}",
            chrono::Utc::now().timestamp_nanos_opt().unwrap_or(0)
        ));
        let config_file = temp_base.join("workspace.json");
        fs::create_dir_all(&temp_base).unwrap();

        // Missing directory
        let missing = sample_workspace(&temp_base.join("does-not-exist"));
        save_persisted_workspace(&config_file, &missing).unwrap();
        let state = AppState::with_persistence(Some(config_file.clone()));
        assert!(matches!(
            state.get_workspace(),
            Err(CommandError::WorkspaceNotSet)
        ));

        // Corrupt JSON
        fs::write(&config_file, "{not valid json").unwrap();
        let state = AppState::with_persistence(Some(config_file));
        assert!(matches!(
            state.get_workspace(),
            Err(CommandError::WorkspaceNotSet)
        ));

        let _ = fs::remove_dir_all(&temp_base);
    }
}
