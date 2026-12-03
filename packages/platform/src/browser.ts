import type { DocumentMetadata, FileEntry, WorkspaceConfig } from "@pagewrite/core";
import {
  DocumentAlreadyExistsError,
  DocumentNotFoundError,
  getBaseName,
  getExtension,
  isPathInside,
  normalizePath,
} from "@pagewrite/core";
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

const DEFAULT_WORKSPACE_PATH = "/demo-workspace";

const INITIAL_DOCS: Record<string, string> = {
  "/demo-workspace/Welcome.md": `# Welcome to Pagewrite

Pagewrite is an AI-native, Markdown/MDX-first note-taking and knowledge management desktop application.

## Features
- **Local-first**: You own your plain text files.
- **Tauri 2 + React**: Native speed with modern web technologies.
- **Collections & Schemas**: Organize notes with typed frontmatter.
- **Queries**: Transform your notes into structured datasets.
`,
  "/demo-workspace/notes/architecture.md": `---
title: System Architecture
tags: [dev, architecture]
status: draft
---

# Pagewrite Monorepo Architecture

The repository divides responsibilities cleanly:
- \`@pagewrite/core\`: Primitives, types, error models
- \`@pagewrite/platform\`: Filesystem, workspace, and native abstractions
- \`@pagewrite/document\`: MDX parsing, frontmatter, and serialization
- \`@pagewrite/editor\`: Lexical-based editor layer
- \`@pagewrite/ui\`: Shared Radix + Tailwind design system
- \`@pagewrite/desktop\`: Tauri 2 application shell
`,
  "/demo-workspace/collections/ideas/ai-agent.md": `---
title: AI Autonomous Copilot
tags: [ideas, ai]
rating: 5
---

# AI Autonomous Copilot for Notes

Deeply integrate local AI models to auto-link notes, synthesize themes, and run queries.
`,
};

export class BrowserFileSystem implements IFileSystem {
  private files: Map<string, { content: string; updatedAt: number; createdAt: number }> = new Map();
  private folders: Set<string> = new Set();

  constructor(initialFiles: Record<string, string> = INITIAL_DOCS) {
    const now = Date.now();
    for (const [path, content] of Object.entries(initialFiles)) {
      this.files.set(normalizePath(path), {
        content,
        updatedAt: now,
        createdAt: now,
      });
    }
  }

  async readFile(path: string): Promise<string> {
    const norm = normalizePath(path);
    const entry = this.files.get(norm);
    if (!entry) {
      throw new DocumentNotFoundError(norm);
    }
    return entry.content;
  }

  async writeFile(path: string, content: string): Promise<void> {
    const norm = normalizePath(path);
    const existing = this.files.get(norm);
    const now = Date.now();
    this.files.set(norm, {
      content,
      updatedAt: now,
      createdAt: existing ? existing.createdAt : now,
    });
  }

  async createFile(path: string, content = ""): Promise<void> {
    const norm = normalizePath(path);
    if (this.files.has(norm) || this.folders.has(norm)) {
      throw new DocumentAlreadyExistsError(norm);
    }
    await this.writeFile(norm, content);
  }

  async createFolder(path: string): Promise<void> {
    const norm = normalizePath(path);
    if (this.files.has(norm) || this.folders.has(norm)) {
      throw new DocumentAlreadyExistsError(norm);
    }
    this.folders.add(norm);
  }

  async deleteFile(path: string): Promise<void> {
    const norm = normalizePath(path);
    if (!this.files.has(norm) && !this.folders.has(norm)) {
      throw new DocumentNotFoundError(norm);
    }
    this.files.delete(norm);
    this.folders.delete(norm);
  }

  async moveEntry(sourcePath: string, targetDir: string): Promise<string> {
    const normSource = normalizePath(sourcePath);
    const normTargetDir = normalizePath(targetDir);
    const fileName = normSource.split("/").pop();
    if (!fileName) {
      throw new DocumentNotFoundError(normSource);
    }
    const dest = `${normTargetDir}/${fileName}`;
    if (dest === normSource) return dest;

    const existingFile = this.files.get(normSource);
    if (existingFile) {
      if (this.files.has(dest)) {
        throw new DocumentAlreadyExistsError(dest);
      }
      this.files.delete(normSource);
      this.files.set(dest, { ...existingFile, updatedAt: Date.now() });
      return dest;
    }

    if (this.folders.has(normSource) || Array.from(this.files.keys()).some((k) => isPathInside(k, normSource))) {
      this.folders.delete(normSource);
      this.folders.add(dest);
      const prefix = `${normSource}/`;
      for (const [k, v] of Array.from(this.files.entries())) {
        if (k.startsWith(prefix)) {
          this.files.delete(k);
          this.files.set(`${dest}/${k.slice(prefix.length)}`, { ...v, updatedAt: Date.now() });
        }
      }
      return dest;
    }

    throw new DocumentNotFoundError(normSource);
  }

  async exists(path: string): Promise<boolean> {
    const norm = normalizePath(path);
    if (this.files.has(norm) || this.folders.has(norm)) return true;
    for (const key of this.files.keys()) {
      if (isPathInside(key, norm)) return true;
    }
    for (const folder of this.folders) {
      if (isPathInside(folder, norm)) return true;
    }
    return false;
  }

  async readDir(path: string): Promise<readonly FileEntry[]> {
    const norm = normalizePath(path);
    const results: Map<string, FileEntry> = new Map();

    for (const [filePath, data] of this.files.entries()) {
      if (!isPathInside(filePath, norm) || filePath === norm) continue;

      const rel = filePath.slice(norm.endsWith("/") ? norm.length : norm.length + 1);
      const segments = rel.split("/");
      const firstSegment = segments[0];
      if (!firstSegment) continue;

      const entryPath = `${norm}/${firstSegment}`;

      if (segments.length === 1) {
        // File
        results.set(entryPath, {
          path: entryPath,
          name: firstSegment,
          isDirectory: false,
          extension: getExtension(entryPath),
          size: data.content.length,
          updatedAt: data.updatedAt,
        });
      } else {
        // Directory
        if (!results.has(entryPath)) {
          results.set(entryPath, {
            path: entryPath,
            name: firstSegment,
            isDirectory: true,
            size: 0,
            updatedAt: data.updatedAt,
          });
        }
      }
    }

    return Array.from(results.values()).sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
  }

  async getMetadata(path: string): Promise<DocumentMetadata> {
    const norm = normalizePath(path);
    const entry = this.files.get(norm);
    if (!entry) {
      throw new DocumentNotFoundError(norm);
    }

    const words = entry.content.trim().split(/\s+/).filter(Boolean).length;
    const title = getBaseName(norm).replace(/\.[^/.]+$/, "");

    return {
      id: norm,
      path: norm,
      title,
      createdAt: entry.createdAt,
      updatedAt: entry.updatedAt,
      size: entry.content.length,
      wordCount: words,
      tags: [],
    };
  }
}

export class BrowserWorkspaceManager implements IWorkspaceManager {
  private activeWorkspace: WorkspaceConfig | null = {
    id: "browser-demo",
    name: "Demo Workspace",
    rootPath: DEFAULT_WORKSPACE_PATH,
    createdAt: Date.now(),
  };

  constructor(private fs: BrowserFileSystem) {}

  async getActiveWorkspace(): Promise<WorkspaceConfig | null> {
    return this.activeWorkspace;
  }

  async setActiveWorkspace(rootPath: string): Promise<WorkspaceConfig> {
    const norm = normalizePath(rootPath);
    this.activeWorkspace = {
      id: `ws-${Date.now()}`,
      name: getBaseName(norm) || "Workspace",
      rootPath: norm,
      createdAt: Date.now(),
    };
    return this.activeWorkspace;
  }

  async listDocuments(rootPath?: string): Promise<readonly FileEntry[]> {
    const target = rootPath || this.activeWorkspace?.rootPath;
    if (!target) return [];
    return this.fs.readDir(target);
  }
}

export class BrowserDialogService implements IDialogService {
  async selectDirectory(_title?: string): Promise<string | null> {
    return DEFAULT_WORKSPACE_PATH;
  }

  async selectFile(
    _title?: string,
    _filters?: readonly { name: string; extensions: readonly string[] }[],
  ): Promise<string | null> {
    return `${DEFAULT_WORKSPACE_PATH}/Welcome.md`;
  }

  async saveFileDialog(_title?: string, defaultPath?: string): Promise<string | null> {
    return defaultPath || `${DEFAULT_WORKSPACE_PATH}/Untitled.md`;
  }

  async confirm(message: string, _title?: string): Promise<boolean> {
    return window.confirm(message);
  }
}

export class BrowserFileWatcher implements IFileWatcher {
  private listeners: Set<(event: FileWatchEvent) => void> = new Set();

  watch(_path: string, callback: (event: FileWatchEvent) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  emit(event: FileWatchEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}

export class BrowserOpenerService implements IOpenerService {
  async openUrl(url: string): Promise<void> {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export function createBrowserPlatform(): IPlatform {
  const fs = new BrowserFileSystem();
  const workspace = new BrowserWorkspaceManager(fs);
  const dialog = new BrowserDialogService();
  const watcher = new BrowserFileWatcher();
  const opener = new BrowserOpenerService();

  const capabilities: IPlatformCapabilities = {
    isDesktop: false,
    platformName: "browser",
    supportsNativeDialogs: false,
    supportsFileWatcher: false,
  };

  return {
    capabilities,
    fs,
    workspace,
    dialog,
    watcher,
    opener,
  };
}
