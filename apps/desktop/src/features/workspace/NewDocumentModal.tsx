import { slugify } from "@pagewrite/core";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input } from "@pagewrite/ui";
import * as React from "react";
import { useDocument } from "../../hooks/useDocument.js";
import { useEditorUIStore } from "../editor/editor-ui-store.js";
import { useWorkspaceStore } from "./workspace-store.js";

export function NewDocumentModal({
  open,
  onOpenChange,
  mode = "file",
  parentDir,
  onCreated,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mode?: "file" | "folder";
  readonly parentDir?: string;
  readonly onCreated?: (targetDir: string) => void;
}) {
  const [title, setTitle] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const { activeWorkspace } = useWorkspaceStore();
  const { createDocument, createFolder } = useDocument(null);
  const { openTab } = useEditorUIStore();

  React.useEffect(() => {
    if (open) {
      setTitle("");
      setError(null);
    }
  }, [open, mode, parentDir]);

  const targetDir = parentDir || activeWorkspace?.rootPath;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || !targetDir) return;

    setError(null);

    try {
      if (mode === "folder") {
        const sanitized = trimmed.replace(/[/\\]+/g, "-").replace(/^\.+$/, "");
        if (!sanitized) {
          setError("Please enter a valid folder name.");
          return;
        }
        const fullPath = `${targetDir}/${sanitized}`;
        await createFolder(fullPath);
        onCreated?.(targetDir);
        setTitle("");
        onOpenChange(false);
        return;
      }

      const slug = slugify(trimmed);
      const fileName = slug.endsWith(".md") || slug.endsWith(".mdx") ? slug : `${slug}.md`;
      const fullPath = `${targetDir}/${fileName}`;
      const initialContent = `# ${trimmed}\n\nWrite your thoughts here...\n`;

      await createDocument({ path: fullPath, content: initialContent });
      openTab({ path: fullPath, title: fileName });
      onCreated?.(targetDir);
      setTitle("");
      onOpenChange(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message || `Failed to create ${mode}`);
    }
  };

  const isFolder = mode === "folder";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isFolder ? "Create New Folder" : "Create New Document"}</DialogTitle>
          <DialogDescription>
            {isFolder ? "Enter a name for the new folder in " : "Enter a title for your new Markdown document in "}
            <strong>{targetDir === activeWorkspace?.rootPath ? activeWorkspace?.name : targetDir}</strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label htmlFor="entry-title" className="text-xs font-medium text-foreground">
              {isFolder ? "Folder Name" : "Document Title"}
            </label>
            <Input
              id="entry-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isFolder ? "e.g. notes, drafts" : "e.g. Project Architecture, Daily Log"}
              autoFocus
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim()}>
              {isFolder ? "Create Folder" : "Create Document"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
