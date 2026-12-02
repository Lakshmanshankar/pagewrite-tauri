import type { DocumentMetadata, FileEntry, WorkspaceConfig } from "@pagewrite/core";

export type FileWatchEventType = "create" | "update" | "delete";

export interface FileWatchEvent {
  readonly type: FileWatchEventType;
  readonly path: string;
}

export interface IFileSystem {
  readFile(path: string): Promise<string>;
  writeFile(path: string, content: string): Promise<void>;
  createFile(path: string, content?: string): Promise<void>;
  createFolder(path: string): Promise<void>;
  deleteFile(path: string): Promise<void>;
  moveEntry(sourcePath: string, targetDir: string): Promise<string>;
  exists(path: string): Promise<boolean>;
  readDir(path: string): Promise<readonly FileEntry[]>;
  getMetadata(path: string): Promise<DocumentMetadata>;
}

export interface IWorkspaceManager {
  getActiveWorkspace(): Promise<WorkspaceConfig | null>;
  setActiveWorkspace(rootPath: string): Promise<WorkspaceConfig>;
  listDocuments(rootPath?: string): Promise<readonly FileEntry[]>;
}

export interface IDialogService {
  selectDirectory(title?: string): Promise<string | null>;
  selectFile(
    title?: string,
    filters?: readonly { name: string; extensions: readonly string[] }[],
  ): Promise<string | null>;
  saveFileDialog(title?: string, defaultPath?: string): Promise<string | null>;
  confirm(message: string, title?: string): Promise<boolean>;
}

export interface IFileWatcher {
  watch(path: string, callback: (event: FileWatchEvent) => void): () => void;
}

export interface IOpenerService {
  openUrl(url: string): Promise<void>;
}

export interface IPlatformCapabilities {
  readonly isDesktop: boolean;
  readonly platformName: "desktop" | "browser";
  readonly supportsNativeDialogs: boolean;
  readonly supportsFileWatcher: boolean;
}

export interface IPlatform {
  readonly capabilities: IPlatformCapabilities;
  readonly fs: IFileSystem;
  readonly workspace: IWorkspaceManager;
  readonly dialog: IDialogService;
  readonly watcher: IFileWatcher;
  readonly opener: IOpenerService;
}
