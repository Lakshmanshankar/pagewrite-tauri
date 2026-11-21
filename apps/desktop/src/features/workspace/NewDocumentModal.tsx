import { slugify } from "@pagewrite/core";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Input } from "@pagewrite/ui";
import * as React from "react";
import { useDocument } from "../../hooks/useDocument.js";
import { useEditorUIStore } from "../editor/editor-ui-store.js";
import { useWorkspaceStore } from "./workspace-store.js";

export function NewDocumentModal({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const [title, setTitle] = React.useState("");
  const { activeWorkspace } = useWorkspaceStore();
  const { createDocument } = useDocument(null);
  const { openTab } = useEditorUIStore();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !activeWorkspace) return;

    const slug = slugify(title);
    const fileName = slug.endsWith(".md") || slug.endsWith(".mdx") ? slug : `${slug}.md`;
    const fullPath = `${activeWorkspace.rootPath}/${fileName}`;
    const initialContent = `# ${title.trim()}\n\nWrite your thoughts here...\n`;

    try {
      await createDocument({ path: fullPath, content: initialContent });
      openTab({ path: fullPath, title: fileName });
      setTitle("");
      onOpenChange(false);
    } catch (err) {
      console.error("Failed to create document:", err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Document</DialogTitle>
          <DialogDescription>
            Enter a title for your new Markdown document in workspace: <strong>{activeWorkspace?.name}</strong>
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className="space-y-4 pt-2">
          <div className="space-y-2">
            <label htmlFor="doc-title" className="text-xs font-medium text-foreground">
              Document Title
            </label>
            <Input
              id="doc-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Project Architecture, Daily Log"
              autoFocus
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!title.trim()}>
              Create Document
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
