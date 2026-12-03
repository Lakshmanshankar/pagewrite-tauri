import type { DocumentMetadata, FileEntry, WorkspaceConfig } from "@pagewrite/core";
import { invoke } from "@tauri-apps/api/core";
import { confirm as tauriConfirm, open as tauriOpen, save as tauriSave } from "@tauri-apps/plugin-dialog";
import { openUrl as tauriOpenUrl } from "@tauri-apps/plugin-opener";
import type {
  FileWatchEvent,
  IDialogService,
  IFileSystem,
  IFileWatcher,
  IOpenerService,
  IPlatform,
  IPlatformCapabilities,
  IWorkspaceManager,
} from "./interfaces.js";

export class DesktopFileSystem implements IFileSystem {
  async readFile(path: string): Promise<string> {
    return invoke<string>("read_document", { path });
  }

  async writeFile(path: string, content: string): Promise<void> {
    return invoke<void>("write_document", { path, content });
  }

  async createFile(path: string, content = ""): Promise<void> {
    return invoke<void>("create_document", { path, content });
  }

  async createFolder(path: string): Promise<void> {
    return invoke<void>("create_folder", { path });
  }

  async deleteFile(path: string): Promise<void> {
    return invoke<void>("delete_document", { path });
  }

  async moveEntry(sourcePath: string, targetDir: string): Promise<string> {
    return invoke<string>("move_entry", { sourcePath, targetDir });
  }

  async exists(path: string): Promise<boolean> {
    try {
      await this.getMetadata(path);
      return true;
    } catch {
      return false;
    }
  }

  async readDir(path: string): Promise<readonly FileEntry[]> {
    return invoke<FileEntry[]>("list_workspace_documents", { rootPath: path });
  }

  async getMetadata(path: string): Promise<DocumentMetadata> {
    return invoke<DocumentMetadata>("get_document_metadata", { path });
  }
}

export class DesktopWorkspaceManager implements IWorkspaceManager {
  async getActiveWorkspace(): Promise<WorkspaceConfig | null> {
    return invoke<WorkspaceConfig | null>("get_active_workspace");
  }

  async setActiveWorkspace(rootPath: string): Promise<WorkspaceConfig> {
    return invoke<WorkspaceConfig>("set_active_workspace", { rootPath });
  }

  async listDocuments(rootPath?: string): Promise<readonly FileEntry[]> {
    return invoke<FileEntry[]>("list_workspace_documents", { rootPath });
  }
}

export class DesktopDialogService implements IDialogService {
  async selectDirectory(title = "Select Workspace Folder"): Promise<string | null> {
    const selected = await tauriOpen({
      directory: true,
      multiple: false,
      title,
    });
    if (typeof selected === "string") return selected;
    return null;
  }

  async selectFile(
    title = "Select File",
    filters?: readonly { name: string; extensions: readonly string[] }[],
  ): Promise<string | null> {
    const selected = await tauriOpen({
      directory: false,
      multiple: false,
      title,
      filters: filters?.map((f) => ({ name: f.name, extensions: [...f.extensions] })),
    });
    if (typeof selected === "string") return selected;
    return null;
  }

  async saveFileDialog(title = "Save File", defaultPath?: string): Promise<string | null> {
    const selected = await tauriSave({
      title,
      defaultPath,
    });
    return selected ?? null;
  }

  async confirm(message: string, title = "Confirm"): Promise<boolean> {
    return tauriConfirm(message, { title });
  }
}

export class DesktopFileWatcher implements IFileWatcher {
  private listeners: Set<(event: FileWatchEvent) => void> = new Set();

  watch(_path: string, callback: (event: FileWatchEvent) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}

export class DesktopOpenerService implements IOpenerService {
  async openUrl(url: string): Promise<void> {
    await tauriOpenUrl(url);
  }
}

export function createDesktopPlatform(): IPlatform {
  const capabilities: IPlatformCapabilities = {
    isDesktop: true,
    platformName: "desktop",
    supportsNativeDialogs: true,
    supportsFileWatcher: true,
  };

  return {
    capabilities,
    fs: new DesktopFileSystem(),
    workspace: new DesktopWorkspaceManager(),
    dialog: new DesktopDialogService(),
    watcher: new DesktopFileWatcher(),
    opener: new DesktopOpenerService(),
  };
}
