use std::path::{Path, PathBuf};
use std::sync::Mutex;

use crate::error::CommandError;
use crate::models::WorkspaceConfig;

pub struct AppState {
    pub active_workspace: Mutex<Option<WorkspaceConfig>>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            active_workspace: Mutex::new(None),
        }
    }
}

impl AppState {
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
        *lock = Some(config);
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
