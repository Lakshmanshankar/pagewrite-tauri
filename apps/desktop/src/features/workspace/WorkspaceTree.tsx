import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { type FileEntry, slugify } from "@pagewrite/core";
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  ScrollArea,
} from "@pagewrite/ui";
import { ChevronDown, ChevronRight, FilePlus2, FileText, Folder, FolderOpen, FolderPlus, Trash2 } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";
import { useDocument } from "../../hooks/useDocument.js";
import { useWorkspace } from "../../hooks/useWorkspace.js";
import { useEditorUIStore } from "../editor/editor-ui-store.js";

export interface PendingCreate {
  readonly mode: "file" | "folder";
  readonly parentDir: string;
}

export function WorkspaceTree({
  expandedPaths: controlledExpandedPaths,
  onToggleFolder: controlledOnToggleFolder,
  onCreateInFolder,
  pendingCreate,
  onCancelCreate,
}: {
  readonly expandedPaths?: Record<string, boolean>;
  readonly onToggleFolder?: (path: string) => void;
  readonly onCreateInFolder?: (mode: "file" | "folder", parentDir: string) => void;
  readonly pendingCreate?: PendingCreate | null;
  readonly onCancelCreate?: () => void;
} = {}) {
  const { documents, isDocumentsLoading, activeWorkspace, openWorkspace, isLoading } = useWorkspace();
  const { openTab, activeTabPath } = useEditorUIStore();
  const { createDocument, createFolder, deleteDocument, moveEntry } = useDocument(null);
  const [internalExpandedPaths, setInternalExpandedPaths] = React.useState<Record<string, boolean>>({});
  const [activeDragEntry, setActiveDragEntry] = React.useState<FileEntry | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor),
  );

  const expandedPaths = controlledExpandedPaths ?? internalExpandedPaths;

  const toggleFolder = React.useCallback(
    (path: string) => {
      if (controlledOnToggleFolder) {
        controlledOnToggleFolder(path);
      } else {
        setInternalExpandedPaths((prev) => ({
          ...prev,
          [path]: !prev[path],
        }));
      }
    },
    [controlledOnToggleFolder],
  );

  const handleSubmitCreate = React.useCallback(
    async (name: string) => {
      if (!pendingCreate) return;
      const trimmed = name.trim();
      if (!trimmed) {
        onCancelCreate?.();
        return;
      }

      if (pendingCreate.mode === "folder") {
        const sanitized = trimmed.replace(/[/\\]+/g, "-").replace(/^\.+$/, "");
        if (!sanitized) {
          throw new Error("Please enter a valid folder name.");
        }
        await createFolder(`${pendingCreate.parentDir}/${sanitized}`);
      } else {
        const slug = slugify(trimmed);
        const fileName = slug.endsWith(".md") || slug.endsWith(".mdx") ? slug : `${slug}.md`;
        const fullPath = `${pendingCreate.parentDir}/${fileName}`;
        const initialContent = `# ${trimmed}\n\nWrite your thoughts here...\n`;
        await createDocument({ path: fullPath, content: initialContent });
        openTab({ path: fullPath, title: fileName });
      }
      onCancelCreate?.();
    },
    [createDocument, createFolder, onCancelCreate, openTab, pendingCreate],
  );

  const handleDragStart = React.useCallback((event: DragStartEvent) => {
    const entry = event.active.data.current?.entry as FileEntry | undefined;
    if (entry) {
      setActiveDragEntry(entry);
    }
  }, []);

  const handleDragCancel = React.useCallback(() => {
    setActiveDragEntry(null);
  }, []);

  const handleDragEnd = React.useCallback(
    async (event: DragEndEvent) => {
      setActiveDragEntry(null);
      const { active, over } = event;
      if (!over || !activeWorkspace) return;

      const entry = active.data.current?.entry as FileEntry | undefined;
      if (!entry) return;

      const sourcePath = entry.path;
      const overEntry = over.data.current?.entry as FileEntry | undefined;
      const targetDir = overEntry
        ? overEntry.isDirectory
          ? overEntry.path
          : getParentDir(overEntry.path)
        : String(over.id);

      if (!targetDir || sourcePath === targetDir) return;
      if (getParentDir(sourcePath) === targetDir) return;
      if (entry.isDirectory && isSameOrDescendant(targetDir, sourcePath)) return;

      try {
        await moveEntry({ sourcePath, targetDir });
        if (targetDir !== activeWorkspace.rootPath && !expandedPaths[targetDir]) {
          toggleFolder(targetDir);
        }
      } catch (err) {
        console.error("Failed to move entry:", err);
      }
    },
    [activeWorkspace, expandedPaths, moveEntry, toggleFolder],
  );

  if (!activeWorkspace) {
    return (
      <div className="flex h-48 flex-col items-center justify-center p-4 text-center text-xs text-muted-foreground">
        <Folder className="mb-2 h-8 w-8 stroke-1 text-muted-foreground/60" />
        <p className="font-medium text-foreground">No folder mounted</p>
        <p className="mt-1 mb-3">Mount a folder to browse and edit .md / .mdx files.</p>
        <Button size="sm" variant="secondary" onClick={() => openWorkspace()} disabled={isLoading}>
          <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
          Mount Folder
        </Button>
      </div>
    );
  }

  if (isDocumentsLoading) {
    return <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Loading files...</div>;
  }

  if (documents.length === 0 && !pendingCreate) {
    return (
      <div className="p-4 text-center text-xs text-muted-foreground">
        No .md or .mdx files found in this folder.
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={(event) => void handleDragEnd(event)}
      onDragCancel={handleDragCancel}
    >
      <ScrollArea className="h-[calc(100vh-140px)] overflow-x-hidden px-2 py-1 [&_[data-slot=scroll-area-viewport]]:overflow-x-hidden!">
        <RootDropZone rootPath={activeWorkspace.rootPath} activeDragEntry={activeDragEntry}>
          {pendingCreate && pendingCreate.parentDir === activeWorkspace.rootPath && (
            <InlineCreateRow
              mode={pendingCreate.mode}
              depth={0}
              onSubmit={handleSubmitCreate}
              onCancel={() => onCancelCreate?.()}
            />
          )}
          {documents.map((entry) => (
            <FileTreeNode
              key={entry.path}
              entry={entry}
              depth={0}
              activeTabPath={activeTabPath}
              expandedPaths={expandedPaths}
              activeDragEntry={activeDragEntry}
              onToggleFolder={toggleFolder}
              onSelectFile={(file) => openTab({ path: file.path, title: file.name })}
              onCreateInFolder={onCreateInFolder}
              onDeleteEntry={(item) => void deleteDocument(item.path)}
              pendingCreate={pendingCreate}
              onSubmitCreate={handleSubmitCreate}
              onCancelCreate={onCancelCreate}
            />
          ))}
        </RootDropZone>
      </ScrollArea>

      {typeof document !== "undefined" &&
        createPortal(
          <DragOverlay dropAnimation={null}>
            {activeDragEntry ? (
              <div className="flex items-center gap-1.5 rounded-md border border-border bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground shadow-lg opacity-90 pointer-events-none">
                {activeDragEntry.isDirectory ? (
                  <Folder className="h-3.5 w-3.5 text-muted-foreground" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                <span>{activeDragEntry.name}</span>
              </div>
            ) : null}
          </DragOverlay>,
          document.body,
        )}
    </DndContext>
  );
}

function getParentDir(filePath: string): string {
  const idx = filePath.lastIndexOf("/");
  if (idx <= 0) {
    const winIdx = filePath.lastIndexOf("\\");
    return winIdx > 0 ? filePath.slice(0, winIdx) : "";
  }
  return filePath.slice(0, idx);
}

function isSameOrDescendant(candidate: string, ancestor: string): boolean {
  return candidate === ancestor || candidate.startsWith(`${ancestor}/`) || candidate.startsWith(`${ancestor}\\`);
}

function RootDropZone({
  rootPath,
  activeDragEntry,
  children,
}: {
  readonly rootPath: string;
  readonly activeDragEntry: FileEntry | null;
  readonly children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: rootPath,
    data: { isRoot: true },
  });

  const canDrop =
    activeDragEntry !== null && getParentDir(activeDragEntry.path) !== rootPath;

  return (
    <div
      ref={setNodeRef}
      className={`relative min-h-[50vh] min-w-0 overflow-x-hidden space-y-0.5 rounded transition-colors ${
        isOver && canDrop ? "bg-blue-400/10" : ""
      }`}
    >
      {isOver && canDrop && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 h-[2px] bg-blue-400" />
      )}
      {children}
    </div>
  );
}

function FileTreeNode({
  entry,
  depth,
  activeTabPath,
  expandedPaths,
  activeDragEntry,
  onToggleFolder,
  onSelectFile,
  onCreateInFolder,
  onDeleteEntry,
  pendingCreate,
  onSubmitCreate,
  onCancelCreate,
}: {
  readonly entry: FileEntry;
  readonly depth: number;
  readonly activeTabPath: string | null;
  readonly expandedPaths: Record<string, boolean>;
  readonly activeDragEntry: FileEntry | null;
  readonly onToggleFolder: (path: string) => void;
  readonly onSelectFile: (entry: FileEntry) => void;
  readonly onCreateInFolder?: (mode: "file" | "folder", parentDir: string) => void;
  readonly onDeleteEntry: (entry: FileEntry) => void;
  readonly pendingCreate?: PendingCreate | null;
  readonly onSubmitCreate: (name: string) => Promise<void>;
  readonly onCancelCreate?: () => void;
}) {
  const isExpanded = Boolean(expandedPaths[entry.path]);
  const isActive = !entry.isDirectory && entry.path === activeTabPath;

  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({
    id: entry.path,
    data: { entry },
  });

  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: entry.path,
    data: { entry },
  });

  const setRowRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      setDragRef(node);
      setDropRef(node);
    },
    [setDragRef, setDropRef],
  );

  const targetDir = entry.isDirectory ? entry.path : getParentDir(entry.path);
  const canDropHere =
    activeDragEntry !== null &&
    activeDragEntry.path !== entry.path &&
    getParentDir(activeDragEntry.path) !== targetDir &&
    !(activeDragEntry.isDirectory && isSameOrDescendant(targetDir, activeDragEntry.path));

  const handleClick = () => {
    if (entry.isDirectory) {
      onToggleFolder(entry.path);
    } else {
      onSelectFile(entry);
    }
  };

  return (
    <div>
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            ref={setRowRef}
            {...attributes}
            {...listeners}
            onClick={handleClick}
            style={{
              paddingLeft: `${depth * 12 + 8}px`,
              opacity: isDragging ? 0.35 : 1,
            }}
            className={`group relative flex items-center space-x-1.5 rounded pr-2 py-1.5 text-xs cursor-pointer transition-colors ${
              isOver && canDropHere && entry.isDirectory
                ? "bg-blue-400/15 text-foreground"
                : isActive
                  ? "bg-sidebar-accent font-medium text-foreground"
                  : "text-sidebar-foreground"
            }`}
          >
            {isOver && canDropHere && (
              <div
                className="pointer-events-none absolute left-0 right-0 bottom-0 z-10 h-[2px] bg-blue-400"
              />
            )}
            {entry.isDirectory ? (
              <>
                {isExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                )}
                {isExpanded ? (
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                ) : (
                  <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                )}
              </>
            ) : (
              <>
                <span className="w-3.5 shrink-0" />
                <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </>
            )}
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>

            {entry.isDirectory && onCreateInFolder && (
              <div className="flex shrink-0 items-center space-x-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  type="button"
                  title="New File in Folder"
                  aria-label={`New file in ${entry.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreateInFolder("file", entry.path);
                  }}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <FilePlus2 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  title="New Folder in Folder"
                  aria-label={`New folder in ${entry.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreateInFolder("folder", entry.path);
                  }}
                  className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <FolderPlus className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-44">
          {entry.isDirectory && onCreateInFolder && (
            <>
              <ContextMenuItem onSelect={() => onCreateInFolder("file", entry.path)}>
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>New File</span>
              </ContextMenuItem>
              <ContextMenuItem onSelect={() => onCreateInFolder("folder", entry.path)}>
                <FolderPlus className="h-3.5 w-3.5" />
                <span>New Folder</span>
              </ContextMenuItem>
              <ContextMenuSeparator />
            </>
          )}
          <ContextMenuItem variant="destructive" onSelect={() => onDeleteEntry(entry)}>
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>

      {entry.isDirectory && isExpanded && (
        <div className="space-y-0.5">
          {pendingCreate && pendingCreate.parentDir === entry.path && (
            <InlineCreateRow
              mode={pendingCreate.mode}
              depth={depth + 1}
              onSubmit={onSubmitCreate}
              onCancel={() => onCancelCreate?.()}
            />
          )}
          {entry.children?.map((child) => (
            <FileTreeNode
              key={child.path}
              entry={child}
              depth={depth + 1}
              activeTabPath={activeTabPath}
              expandedPaths={expandedPaths}
              activeDragEntry={activeDragEntry}
              onToggleFolder={onToggleFolder}
              onSelectFile={onSelectFile}
              onCreateInFolder={onCreateInFolder}
              onDeleteEntry={onDeleteEntry}
              pendingCreate={pendingCreate}
              onSubmitCreate={onSubmitCreate}
              onCancelCreate={onCancelCreate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function InlineCreateRow({
  mode,
  depth,
  onSubmit,
  onCancel,
}: {
  readonly mode: "file" | "folder";
  readonly depth: number;
  readonly onSubmit: (name: string) => Promise<void>;
  readonly onCancel: () => void;
}) {
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const submittingRef = React.useRef(false);

  React.useEffect(() => {
    const id = setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => clearTimeout(id);
  }, [mode]);

  const handleConfirm = async () => {
    if (submittingRef.current) return;
    if (!value.trim()) {
      onCancel();
      return;
    }
    submittingRef.current = true;
    setError(null);
    try {
      await onSubmit(value);
    } catch (err) {
      submittingRef.current = false;
      setError(err instanceof Error ? err.message : String(err));
      inputRef.current?.focus();
    }
  };

  return (
    <div>
      <div
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        className="flex items-center space-x-1.5 rounded pr-2 py-1 text-xs"
      >
        <span className="w-3.5 shrink-0" />
        {mode === "folder" ? (
          <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleConfirm();
            } else if (e.key === "Escape") {
              e.preventDefault();
              onCancel();
            }
          }}
          onBlur={() => {
            void handleConfirm();
          }}
          placeholder={mode === "folder" ? "Folder name..." : "File name..."}
          className="h-6 min-w-0 flex-1 rounded border border-border/40 bg-sidebar-accent/30 px-1.5 text-xs text-foreground outline-none focus:border-border/70"
        />
      </div>
      {error && (
        <p style={{ paddingLeft: `${depth * 12 + 32}px` }} className="pb-1 text-[11px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
