import type { FileEntry } from "@pagewrite/core";
import { ScrollArea } from "@pagewrite/ui";
import { FileText, Folder, Trash2 } from "lucide-react";
import { useDocument } from "../../hooks/useDocument.js";
import { useWorkspace } from "../../hooks/useWorkspace.js";
import { useEditorUIStore } from "../editor/editor-ui-store.js";

export function WorkspaceTree() {
  const { documents, isDocumentsLoading, activeWorkspace } = useWorkspace();
  const { openTab, activeTabPath } = useEditorUIStore();
  const { deleteDocument } = useDocument(null);

  if (!activeWorkspace) {
    return (
      <div className="flex h-40 flex-col items-center justify-center p-4 text-center text-xs text-muted-foreground">
        <Folder className="mb-2 h-8 w-8 stroke-1 text-muted-foreground/60" />
        <p>No workspace opened.</p>
        <p className="mt-1">Open a folder to start managing your notes.</p>
      </div>
    );
  }

  if (isDocumentsLoading) {
    return <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Loading documents...</div>;
  }

  if (documents.length === 0) {
    return (
      <div className="p-4 text-center text-xs text-muted-foreground">
        Workspace is empty. Create your first document using the + button above.
      </div>
    );
  }

  return (
    <ScrollArea className="h-[calc(100vh-140px)] px-2 py-1">
      <div className="space-y-0.5">
        {documents.map((entry) => (
          <FileTreeItem
            key={entry.path}
            entry={entry}
            isActive={entry.path === activeTabPath}
            onSelect={() => {
              if (!entry.isDirectory) {
                openTab({ path: entry.path, title: entry.name });
              }
            }}
            onDelete={() => deleteDocument(entry.path)}
          />
        ))}
      </div>
    </ScrollArea>
  );
}

function FileTreeItem({
  entry,
  isActive,
  onSelect,
  onDelete,
}: {
  readonly entry: FileEntry;
  readonly isActive: boolean;
  readonly onSelect: () => void;
  readonly onDelete: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`group flex items-center justify-between rounded px-2 py-1.5 text-xs cursor-pointer transition-colors ${
        isActive
          ? "bg-sidebar-accent font-medium text-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent/60"
      }`}
    >
      <div className="flex items-center space-x-2 truncate">
        {entry.isDirectory ? (
          <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        ) : (
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        )}
        <span className="truncate">{entry.name}</span>
      </div>

      {!entry.isDirectory && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="opacity-0 group-hover:opacity-100 hover:text-destructive p-0.5 transition-opacity"
          title="Delete document"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
