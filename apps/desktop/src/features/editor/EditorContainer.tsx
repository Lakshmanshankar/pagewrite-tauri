import { parseDocument, serializeDocument } from "@pagewrite/document";
import { PagewriteEditor, SourceCodeEditor } from "@pagewrite/editor";
import { Badge, Button, ScrollArea } from "@pagewrite/ui";
import { FileEdit, FolderOpen } from "lucide-react";
import * as React from "react";
import { useDocument } from "../../hooks/useDocument.js";
import { useWorkspace } from "../../hooks/useWorkspace.js";
import { getFlashcardsDir, normalizeList } from "../flashcards/flashcardStorage.js";
import { useFlashcardStore } from "../flashcards/flashcardStore.js";
import { useEditorUIStore } from "./editor-ui-store.js";

export function EditorContainer({ onSaveTrigger }: { readonly onSaveTrigger?: (saveFn: () => Promise<void>) => void }) {
  const { activeTabPath, viewMode, setTabDirty } = useEditorUIStore();
  const { activeWorkspace, openWorkspace, isLoading: isWorkspaceLoading } = useWorkspace();
  const { content, isLoading, saveDocument } = useDocument(activeTabPath);

  const [currentMarkdown, setCurrentMarkdown] = React.useState<string>("");
  const [hydratedPath, setHydratedPath] = React.useState<string | null>(null);

  // Sync loaded file content into local editor state before mounting PagewriteEditor
  React.useEffect(() => {
    if (!activeTabPath) {
      setHydratedPath(null);
      setCurrentMarkdown("");
      return;
    }
    if (!isLoading && content !== undefined && hydratedPath !== activeTabPath) {
      setCurrentMarkdown(content);
      setHydratedPath(activeTabPath);
    }
  }, [content, isLoading, activeTabPath, hydratedPath]);

  const isJsonFile = Boolean(activeTabPath?.toLowerCase().endsWith(".json"));

  // Parse document for frontmatter and headings (markdown/mdx only)
  const parsed = React.useMemo(() => {
    if (isJsonFile) {
      return { frontmatter: {}, content: currentMarkdown || "", hasFrontmatter: false };
    }
    return parseDocument(currentMarkdown || "");
  }, [currentMarkdown, isJsonFile]);

  const handleEditorChange = React.useCallback(
    (newBody: string) => {
      const fullDoc = isJsonFile ? newBody : serializeDocument(parsed.frontmatter, newBody);
      setCurrentMarkdown(fullDoc);
      if (activeTabPath) {
        setTabDirty(activeTabPath, true);
      }
    },
    [isJsonFile, parsed.frontmatter, activeTabPath, setTabDirty],
  );

  const handleSave = React.useCallback(async () => {
    if (!activeTabPath) return;
    await saveDocument({ path: activeTabPath, content: currentMarkdown });

    if (isJsonFile && activeWorkspace?.rootPath) {
      const flashcardsDir = getFlashcardsDir(activeWorkspace.rootPath);
      if (activeTabPath.startsWith(`${flashcardsDir}/`)) {
        try {
          const parsedJson: unknown = JSON.parse(currentMarkdown);
          const updatedList = normalizeList(parsedJson);
          if (updatedList) {
            const existing = useFlashcardStore.getState().lists;
            const exists = existing.some((l) => l.id === updatedList.id);
            const nextLists = exists
              ? existing.map((l) => (l.id === updatedList.id ? updatedList : l))
              : [...existing, updatedList];
            useFlashcardStore.getState().hydrateLists(nextLists);
          }
        } catch {
          // Allow saving invalid JSON drafts without crashing the flashcard store
        }
      }
    }
  }, [activeTabPath, currentMarkdown, saveDocument, isJsonFile, activeWorkspace?.rootPath]);

  // Expose save function to parent / shortcut listener
  React.useEffect(() => {
    if (onSaveTrigger) {
      onSaveTrigger(handleSave);
    }
  }, [onSaveTrigger, handleSave]);

  if (!activeWorkspace) {
    if (isJsonFile) {
      return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
          <ScrollArea className="h-full w-full bg-muted/10">
            <div className="px-8 py-6">
              <SourceCodeEditor
                key={`json-${activeTabPath}`}
                value={currentMarkdown}
                language="json"
                onChange={handleEditorChange}
                placeholder="Edit JSON..."
              />
            </div>
          </ScrollArea>
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center text-muted-foreground">
        <FolderOpen className="mb-3 h-10 w-10 stroke-1 opacity-50" />
        <h3 className="text-sm font-semibold text-foreground">Mount a Folder to Get Started</h3>
        <p className="mt-1 mb-4 max-w-sm text-xs">
          Select a folder on your computer to browse and edit your Markdown and MDX files.
        </p>
        <Button size="sm" onClick={() => openWorkspace()} disabled={isWorkspaceLoading}>
          <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
          Mount Folder
        </Button>
      </div>
    );
  }

  if (!activeTabPath) {
    if (isJsonFile) {
      return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
          <ScrollArea className="h-full w-full bg-muted/10">
            <div className="px-8 py-6">
              <SourceCodeEditor
                key={`json-${activeTabPath}`}
                value={currentMarkdown}
                language="json"
                onChange={handleEditorChange}
                placeholder="Edit JSON..."
              />
            </div>
          </ScrollArea>
        </div>
      );
    }

    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center text-muted-foreground">
        <FileEdit className="mb-3 h-10 w-10 stroke-1 opacity-50" />
        <h3 className="text-sm font-semibold text-foreground">No Document Open</h3>
        <p className="mt-1 max-w-sm text-xs">Select a .md or .mdx file from the sidebar to open it in Pagewrite.</p>
      </div>
    );
  }

  if (isLoading || hydratedPath !== activeTabPath) {
    if (isJsonFile) {
      return (
        <div className="flex h-full flex-col overflow-hidden bg-background">
          <ScrollArea className="h-full w-full bg-muted/10">
            <div className="px-8 py-6">
              <SourceCodeEditor
                key={`json-${activeTabPath}`}
                value={currentMarkdown}
                language="json"
                onChange={handleEditorChange}
                placeholder="Edit JSON..."
              />
            </div>
          </ScrollArea>
        </div>
      );
    }

    return (
      <div className="flex h-full items-center justify-center p-8 text-xs text-muted-foreground">
        Loading document...
      </div>
    );
  }

  if (isJsonFile) {
    return (
      <div className="flex h-full flex-col overflow-hidden bg-background">
        <ScrollArea className="h-full w-full bg-muted/10">
          <div className="px-8 py-6">
            <SourceCodeEditor
              key={`json-${activeTabPath}`}
              value={currentMarkdown}
              language="json"
              onChange={handleEditorChange}
              placeholder="Edit JSON..."
            />
          </div>
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      {/* Frontmatter bar if frontmatter exists */}
      {parsed.hasFrontmatter && (
        <div className="flex items-center space-x-2 border-b border-border/60 bg-muted/30 px-6 py-2 text-xs">
          <span className="font-semibold text-muted-foreground uppercase text-[10px]">Frontmatter</span>
          {Object.entries(parsed.frontmatter).map(([key, val]) => (
            <Badge key={key} variant="outline" className="text-[11px]">
              {key}: {Array.isArray(val) ? val.join(", ") : String(val)}
            </Badge>
          ))}
        </div>
      )}

      {/* Main split or single pane */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor Pane */}
        {(viewMode === "editor" || viewMode === "split") && (
          <div
            className={`h-full overflow-y-auto px-8 py-6 ${
              viewMode === "split" ? "w-1/2 border-r border-border" : "w-full"
            }`}
          >
            <PagewriteEditor
              key={activeTabPath}
              initialContent={parsed.content}
              onChange={handleEditorChange}
              placeholder="Start writing or typing markdown shortcuts..."
            />
          </div>
        )}

        {/* Right-side Editable Shiki Code Pane */}
        {(viewMode === "preview" || viewMode === "split") && (
          <ScrollArea className={`h-full bg-muted/10 ${viewMode === "split" ? "w-1/2" : "w-full"}`}>
            <div className="px-8 py-6">
              <SourceCodeEditor
                key={`code-${activeTabPath}`}
                value={parsed.content}
                language={activeTabPath.endsWith(".mdx") ? "mdx" : "markdown"}
                onChange={handleEditorChange}
                placeholder="Write Markdown or MDX..."
              />
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
