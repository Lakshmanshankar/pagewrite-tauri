import { Button } from "@pagewrite/ui/components/ui/button";
import { convertToMDX } from "@pagewrite/mdx-utils";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { Bug, EyeOff, FileCode, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast, Toaster } from "sonner";
import { LoadMDXPopover, loadMDXEditorState } from "../load-custom-state";

const DEBUG_DOCK_STORAGE_KEY = "pagewrite.debug-dock.enabled";

const getInitialDebugDockState = () => {
  if (typeof window === "undefined") {
    return true;
  }

  const persistedValue = window.localStorage.getItem(DEBUG_DOCK_STORAGE_KEY);
  if (persistedValue !== null) {
    return persistedValue === "true";
  }

  return true;
};

export function DebugDockPlugin() {
  const [editor] = useLexicalComposerContext();
  const [isDockVisible, setIsDockVisible] = useState(getInitialDebugDockState);
  const [saving, setSaving] = useState(false);
  const [loadMDXOpen, setLoadMDXOpen] = useState(false);
  const [mdxInput, setMdxInput] = useState("");

  useEffect(() => {
    window.localStorage.setItem(DEBUG_DOCK_STORAGE_KEY, JSON.stringify(isDockVisible));
  }, [isDockVisible]);

  // Keyboard shortcut to toggle dock: Ctrl+Shift+D or Cmd+Shift+D
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "d" || e.key === "D")) {
        e.preventDefault();
        setIsDockVisible((v) => !v);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const event = new KeyboardEvent("keydown", {
        key: "s",
        code: "KeyS",
        ctrlKey: true,
        metaKey: true,
        bubbles: true,
        cancelable: true,
      });
      window.dispatchEvent(event);
      toast.success("Document saved");
    } catch (err) {
      console.error("Failed to save document:", err);
      toast.error("Failed to save document");
    } finally {
      setSaving(false);
    }
  };

  const handleMDXConvert = async () => {
    editor.getEditorState().read(async () => {
      const EDITOR_JSON = editor.getEditorState().toJSON();
      try {
        const out = await convertToMDX(EDITOR_JSON);
        if (out !== undefined) {
          await navigator.clipboard.writeText(out);
          toast.success("Current editor content copied to clipboard as MDX");
        } else {
          toast.info("Editor is empty");
        }
      } catch (error) {
        console.error("Failed to copy MDX to clipboard:", error);
        toast.error("Failed to copy MDX to clipboard");
      }
    });
  };

  const handleLoadMDXState = () => {
    if (!mdxInput.trim()) return;
    const result = loadMDXEditorState(editor, mdxInput);
    if (result.success) {
      setMdxInput("");
      setLoadMDXOpen(false);
      toast.success("MDX loaded into editor successfully");
    } else {
      console.error("Failed to load MDX:", result.error);
      toast.error(`Failed to load MDX: ${result.error}`);
    }
  };

  const handleMdxInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleLoadMDXState();
    }
  };

  const toggleDockVisibility = () => {
    setIsDockVisible((currentValue) => !currentValue);
  };

  if (!isDockVisible) {
    return (
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
        <button
          type="button"
          onClick={toggleDockVisibility}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-background/90 hover:bg-background text-muted-foreground hover:text-foreground backdrop-blur-md border border-border rounded-full shadow-md text-xs transition-all cursor-pointer"
          title="Show Debug Dock (Ctrl+Shift+D)"
        >
          <Bug className="size-3.5" />
          <span>Debug Dock</span>
        </button>
      </div>
    );
  }

  return (
    <>
      <Toaster position="bottom-right" richColors />
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
        <div className="flex items-center gap-2 px-3 py-2 bg-background/90 backdrop-blur-md border border-border rounded-full shadow-lg">
          <Button
            onClick={handleSave}
            variant="ghost"
            size="icon"
            className="size-9 rounded-full hover:bg-accent transition-all text-foreground"
            disabled={saving}
            title="Save (Ctrl+S)"
          >
            <Save className="size-4" />
          </Button>
          <div className="w-px h-6 bg-border" />
          <Button
            onClick={handleMDXConvert}
            variant="ghost"
            size="icon"
            className="size-9 rounded-full hover:bg-accent transition-all text-foreground"
            title="Copy as MDX"
          >
            <FileCode className="size-4" />
          </Button>
          <LoadMDXPopover
            open={loadMDXOpen}
            onOpenChange={setLoadMDXOpen}
            mdxInput={mdxInput}
            setMdxInput={setMdxInput}
            onKeyDown={handleMdxInputKeyDown}
            onLoad={handleLoadMDXState}
          />
          <div className="w-px h-6 bg-border" />
          <Button
            onClick={toggleDockVisibility}
            variant="ghost"
            size="icon"
            className="size-8 rounded-full hover:bg-accent transition-all text-muted-foreground hover:text-foreground"
            title="Hide Debug Dock (Ctrl+Shift+D)"
          >
            <EyeOff className="size-3.5" />
          </Button>
        </div>
      </div>
    </>
  );
}
