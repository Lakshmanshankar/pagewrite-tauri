import { CheckboxInput, TextInput } from "@pagewrite/ui/components/core/input-component";
import { Button } from "@pagewrite/ui/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@pagewrite/ui/components/ui/popover";
import { cn } from "@pagewrite/ui/lib/utils";
import { $isLinkNode, $toggleLink, LinkNode } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent } from "@lexical/utils";
import { $getSelection, $isRangeSelection } from "lexical";
import { Link2Icon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

export function LinkPlugin() {
  const [editor] = useLexicalComposerContext();
  const [isLink, setIsLink] = useState(false);
  const [linkState, setLinkState] = useState({
    url: "",
    title: "",
    openInNewTab: false,
  });
  const [isEditing, setIsEditing] = useState(false);

  const resetLinkState = useCallback(() => {
    setLinkState({
      url: "",
      title: "",
      openInNewTab: false,
    });
  }, []);

  const updateLinkState = useCallback(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      const nodes = selection.getNodes();
      let linkNode = nodes.find((node) => $isLinkNode(node));

      if (!linkNode) {
        // Check if any node has a link parent
        const nodeWithLinkParent = nodes.find((node) => {
          const parent = $findMatchingParent(node, $isLinkNode);
          return parent !== null;
        });
        if (nodeWithLinkParent) {
          const foundLink = $findMatchingParent(nodeWithLinkParent, $isLinkNode);
          if (foundLink && $isLinkNode(foundLink)) {
            linkNode = foundLink;
          }
        }
      }

      if (linkNode && $isLinkNode(linkNode)) {
        setIsLink(true);
        setLinkState({
          url: linkNode.getURL(),
          title: linkNode.getTitle() || linkNode.getTextContent(),
          openInNewTab: linkNode.getTarget() === "_blank",
        });
      } else {
        setIsLink(false);
        if (!isEditing) {
          resetLinkState();
        }
      }
    } else {
      setIsLink(false);
      if (!isEditing) {
        resetLinkState();
      }
    }
  }, [isEditing, resetLinkState]);

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        updateLinkState();
      });
    });
  }, [editor, updateLinkState]);

  const handleButtonClick = useCallback(() => {
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection) || selection.isCollapsed()) {
        resetLinkState();
        setIsEditing(false);
        return;
      }

      const nodes = selection.getNodes();
      let linkNode = nodes.find((node) => $isLinkNode(node));

      if (!linkNode) {
        const nodeWithLinkParent = nodes.find((node) => {
          const parent = $findMatchingParent(node, $isLinkNode);
          return parent !== null;
        });
        if (nodeWithLinkParent) {
          const foundLink = $findMatchingParent(nodeWithLinkParent, $isLinkNode);
          if (foundLink && $isLinkNode(foundLink)) {
            linkNode = foundLink;
          }
        }
      }

      if (linkNode && $isLinkNode(linkNode)) {
        setLinkState({
          url: linkNode.getURL(),
          title: linkNode.getTitle() || linkNode.getTextContent(),
          openInNewTab: linkNode.getTarget() === "_blank",
        });
      } else {
        resetLinkState();
      }
      setIsEditing(true);
    });
  }, [editor, resetLinkState]);

  const handleLinkCreate = useCallback(() => {
    if (!linkState.url.trim()) {
      return;
    }

    editor.update(() => {
      const options: { target?: string; title?: string } = {};

      options.target = linkState.openInNewTab ? "_blank" : "_self";
      if (linkState.title) {
        options.title = linkState.title;
      }

      $toggleLink(linkState.url, Object.keys(options).length > 0 ? options : undefined);
    });
    setIsEditing(false);
    resetLinkState();
  }, [editor, linkState, resetLinkState]);

  const deleteLink = useCallback(() => {
    editor.update(() => {
      $toggleLink(null);
    });
    setIsEditing(false);
    resetLinkState();
  }, [editor, resetLinkState]);

  // Merge adjacent links with same URL
  useEffect(() => {
    if (!editor) return;

    const unregisterLinkMerge = editor.registerNodeTransform(LinkNode, (linkNode: LinkNode) => {
      let current = linkNode;

      // Merge into previous link if same URL
      const previous = current.getPreviousSibling();
      if ($isLinkNode(previous) && previous.getURL() === current.getURL()) {
        previous.append(...current.getChildren());
        current.remove();
        current = previous;
      }

      // Merge next siblings with same URL
      let next = current.getNextSibling();
      while ($isLinkNode(next) && next.getURL() === current.getURL()) {
        current.append(...next.getChildren());
        const toRemove = next;
        next = next.getNextSibling();
        toRemove.remove();
      }
    });

    return () => {
      unregisterLinkMerge();
    };
  }, [editor]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleLinkCreate();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      setIsEditing(false);
      resetLinkState();
    }
  };

  const isValidUrl = (url: string): boolean => {
    if (!url) return false;
    try {
      new URL(url);
      return true;
    } catch {
      return url.startsWith("/") || url.startsWith("#");
    }
  };

  return (
    <Popover open={isEditing} onOpenChange={setIsEditing} modal>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "h-8 w-8 mx-0.5 p-2.5! duration-300 text-secondary-foreground hover:bg-accent/40 transition-all",
            isLink && "text-primary bg-accent/50 dark:bg-accent/50",
          )}
          onClick={handleButtonClick}
          id="link-editor-popover-trigger"
        >
          <Link2Icon className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="center"
        className={cn(
          "w-[350px]! p-2 border border-accent shadow-md rounded-lg mt-1 mb-1 px-4",
          !isEditing && "hidden",
        )}
        id="link-editor-popover-content"
      >
        <div className="flex flex-col gap-4">
          <TextInput
            labelProps={{
              children: (
                <span className="flex items-center gap-1 mb-1">
                  URL
                  {isValidUrl(linkState.url) && (
                    <a
                      href={linkState.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-500 underline flex items-center justify-center"
                    >
                      visit url
                    </a>
                  )}
                </span>
              ),
              className: "text-sm",
            }}
            inputProps={{
              className: "h-8 pr-8",
              value: linkState.url,
              onChange: (e) => setLinkState((prev) => ({ ...prev, url: e.target.value })),
              onKeyDown: handleKeyDown,
              placeholder: "https://example.com",
              autoFocus: true,
            }}
            id="link-editor-url-input"
            clearBtnProps={{ title: "Clear" }}
            value={linkState.url}
            onChange={(url) => setLinkState((prev) => ({ ...prev, url }))}
          />

          <TextInput
            labelProps={{ children: "Title (Optional)", className: "text-sm" }}
            inputProps={{
              className: "h-8 pr-8",
              onKeyDown: handleKeyDown,
              placeholder: "Link Title",
            }}
            id="link-editor-title-input"
            clearBtnProps={{ title: "Clear" }}
            value={linkState.title}
            onChange={(title) => setLinkState((prev) => ({ ...prev, title }))}
          />
          <CheckboxInput
            labelProps={{ children: "Open in new tab", className: "text-sm" }}
            value={linkState.openInNewTab}
            onChange={(openInNewTab) => setLinkState((prev) => ({ ...prev, openInNewTab }))}
            defaultChecked={linkState.openInNewTab}
          />

          <div className="flex gap-2 justify-end">
            <Button id="link-editor-reset-btn" variant={"outline"} onClick={deleteLink} size="sm" className="h-8">
              Reset
            </Button>
            <Button id="link-editor-save-btn" onClick={handleLinkCreate} size="sm" className="h-8">
              Save
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
