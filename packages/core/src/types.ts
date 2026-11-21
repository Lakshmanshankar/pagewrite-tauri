export type DocumentId = string;
export type CollectionId = string;
export type FilePath = string;
export type Timestamp = number;

export interface DocumentMetadata {
  readonly id: DocumentId;
  readonly path: FilePath;
  readonly title: string;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly size: number;
  readonly wordCount: number;
  readonly tags: readonly string[];
  readonly collectionId?: CollectionId;
}

export interface WorkspaceConfig {
  readonly id: string;
  readonly name: string;
  readonly rootPath: string;
  readonly defaultCollection?: string;
  readonly createdAt: Timestamp;
}

export interface FileEntry {
  readonly path: string;
  readonly name: string;
  readonly isDirectory: boolean;
  readonly extension?: string;
  readonly size: number;
  readonly updatedAt: Timestamp;
  readonly children?: readonly FileEntry[];
}

export type ViewMode = "editor" | "preview" | "split";

export type ThemeMode = "light" | "dark" | "system";
