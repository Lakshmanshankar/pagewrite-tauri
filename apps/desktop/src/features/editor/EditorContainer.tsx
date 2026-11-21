import { parseDocument, serializeDocument } from "@pagewrite/document";
import { PagewriteEditor } from "@pagewrite/editor";
import { Badge, ScrollArea } from "@pagewrite/ui";
import { FileEdit } from "lucide-react";
import * as React from "react";
import { useDocument } from "../../hooks/useDocument.js";
import { useEditorUIStore } from "./editor-ui-store.js";

export function EditorContainer({ onSaveTrigger }: { readonly onSaveTrigger?: (saveFn: () => Promise<void>) => void }) {
  const { activeTabPath, viewMode, setTabDirty } = useEditorUIStore();
  const { content, isLoading, saveDocument } = useDocument(activeTabPath);

  const [currentMarkdown, setCurrentMarkdown] = React.useState<string>("");
  const initialLoadedPath = React.useRef<string | null>(null);

  // When active tab or loaded content changes
  React.useEffect(() => {
    if (content !== undefined && activeTabPath !== initialLoadedPath.current) {
      setCurrentMarkdown(content);
      initialLoadedPath.current = activeTabPath;
    }
  }, [content, activeTabPath]);

  // Parse document for frontmatter and headings
  const parsed = React.useMemo(() => {
    return parseDocument(currentMarkdown || "");
  }, [currentMarkdown]);

  const handleEditorChange = React.useCallback(
    (newBody: string) => {
      const fullDoc = serializeDocument(parsed.frontmatter, newBody);
      setCurrentMarkdown(fullDoc);
      if (activeTabPath) {
        setTabDirty(activeTabPath, true);
      }
    },
    [parsed.frontmatter, activeTabPath, setTabDirty],
  );

  const handleSave = React.useCallback(async () => {
    if (!activeTabPath) return;
    await saveDocument({ path: activeTabPath, content: currentMarkdown });
  }, [activeTabPath, currentMarkdown, saveDocument]);

  // Expose save function to parent / shortcut listener
  React.useEffect(() => {
    if (onSaveTrigger) {
      onSaveTrigger(handleSave);
    }
  }, [onSaveTrigger, handleSave]);

  if (!activeTabPath) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center text-muted-foreground">
        <FileEdit className="mb-3 h-10 w-10 stroke-1 opacity-50" />
        <h3 className="text-sm font-semibold">No Document Open</h3>
        <p className="mt-1 max-w-sm text-xs">
          Select a note from the sidebar or press <kbd className="rounded border bg-muted px-1">Ctrl+Shift+N</kbd> to
          create a new one.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-xs text-muted-foreground">
        Loading document...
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

        {/* Preview Pane */}
        {(viewMode === "preview" || viewMode === "split") && (
          <ScrollArea className={`h-full ${viewMode === "split" ? "w-1/2" : "w-full"}`}>
            <div className="px-8 py-6 prose dark:prose-invert max-w-none text-sm leading-relaxed">
              {parsed.headings.length > 0 && (
                <div className="mb-6 rounded-lg border border-border bg-muted/20 p-3 text-xs">
                  <div className="font-semibold text-muted-foreground uppercase text-[10px] mb-2">Outline</div>
                  <div className="space-y-1">
                    {parsed.headings.map((h, i) => (
                      <div
                        key={`${h.level}-${h.text}-${i}`}
                        className="text-muted-foreground hover:text-foreground cursor-pointer truncate"
                        style={{ paddingLeft: `${(h.level - 1) * 12}px` }}
                      >
                        {h.text}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="whitespace-pre-wrap font-sans text-foreground">
                {parsed.content || <span className="italic text-muted-foreground">Empty document</span>}
              </div>
            </div>
          </ScrollArea>
        )}
      </div>
    </div>
  );
}
