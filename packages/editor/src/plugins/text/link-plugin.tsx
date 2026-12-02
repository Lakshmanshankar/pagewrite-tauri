import { $isLinkNode, $toggleLink, LinkNode } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import { openExternalUrl } from "@pagewrite/platform";
import { Button } from "@pagewrite/ui/components/ui/button";
import { cn } from "@pagewrite/ui/lib/utils";
import {
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  $getSelection,
  $isRangeSelection,
  $setSelection,
  COMMAND_PRIORITY_LOW,
  KEY_MODIFIER_COMMAND,
  type NodeKey,
  type RangeSelection,
} from "lexical";
import { Check, Copy, ExternalLink, Link2, Unlink } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const BANNER_WIDTH = 340;
const BANNER_HEIGHT = 36;
const BANNER_GAP = 3;

interface Position {
  top: number;
  left: number;
}

function computeBannerPosition(rect: DOMRect): Position {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = rect.left;
  if (left + BANNER_WIDTH > viewportWidth - 16) {
    left = Math.max(16, viewportWidth - BANNER_WIDTH - 16);
  }
  if (left < 16) {
    left = 16;
  }

  let top = rect.bottom + BANNER_GAP;
  if (top + BANNER_HEIGHT > viewportHeight - 16 && rect.top - BANNER_HEIGHT - BANNER_GAP > 16) {
    top = rect.top - BANNER_HEIGHT - BANNER_GAP;
  }

  return { top, left };
}

function getCleanUrl(url: string): string {
  const cleaned = url.trim();
  if (!cleaned) return "";
  if (
    !/^https?:\/\//i.test(cleaned) &&
    !cleaned.startsWith("/") &&
    !cleaned.startsWith("#") &&
    !cleaned.startsWith("mailto:")
  ) {
    return `https://${cleaned}`;
  }
  return cleaned;
}

function isValidUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    new URL(getCleanUrl(url));
    return true;
  } catch {
    return url.startsWith("/") || url.startsWith("#") || url.startsWith("mailto:") || /^[\w-]+\.[\w.-]+/i.test(url);
  }
}

export function LinkPlugin() {
  const [editor] = useLexicalComposerContext();
  const [isLink, setIsLink] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 });
  const [activeLinkKey, setActiveLinkKey] = useState<NodeKey | null>(null);

  const activeLinkKeyRef = useRef<NodeKey | null>(null);
  const lastSelectionRef = useRef<RangeSelection | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const closeBanner = useCallback(() => {
    setIsOpen(false);
    activeLinkKeyRef.current = null;
    setActiveLinkKey(null);
    setLinkUrl("");
    setCopied(false);
  }, []);

  const openBannerForLinkNode = useCallback(
    (linkNode: LinkNode, linkElement?: HTMLElement | null) => {
      const dom = linkElement || editor.getElementByKey(linkNode.getKey());
      if (!dom) return;

      const rect = dom.getBoundingClientRect();
      const url = linkNode.getURL();
      const key = linkNode.getKey();

      activeLinkKeyRef.current = key;
      setActiveLinkKey(key);
      setLinkUrl(url);
      setPosition(computeBannerPosition(rect));
      setIsOpen(true);
    },
    [editor],
  );

  const handleRemove = useCallback(() => {
    editor.update(() => {
      const activeKey = activeLinkKeyRef.current;
      if (activeKey) {
        const node = $getNodeByKey(activeKey);
        if (node && $isLinkNode(node)) {
          const children = node.getChildren();
          for (const child of children) {
            node.insertBefore(child);
          }
          node.remove();
          return;
        }
      }

      if (lastSelectionRef.current) {
        $setSelection(lastSelectionRef.current);
      }
      $toggleLink(null);
    });

    closeBanner();
    editor.focus();
  }, [editor, closeBanner]);

  const handleSave = useCallback(() => {
    const rawUrl = linkUrl.trim();
    if (!rawUrl) {
      handleRemove();
      return;
    }

    const finalUrl = getCleanUrl(rawUrl);

    editor.update(() => {
      const activeKey = activeLinkKeyRef.current;
      if (activeKey) {
        const node = $getNodeByKey(activeKey);
        if (node && $isLinkNode(node)) {
          node.setURL(finalUrl);
          return;
        }
      }

      if (lastSelectionRef.current) {
        $setSelection(lastSelectionRef.current);
      }
      $toggleLink(finalUrl);
    });

    closeBanner();
    editor.focus();
  }, [editor, linkUrl, handleRemove, closeBanner]);

  const handleCopyLink = useCallback(() => {
    const trimmed = linkUrl.trim();
    if (!trimmed) return;
    navigator.clipboard.writeText(getCleanUrl(trimmed));
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 1500);
  }, [linkUrl]);

  const handleOpenLink = useCallback(() => {
    const cleaned = getCleanUrl(linkUrl);
    if (!cleaned) return;
    void openExternalUrl(cleaned);
  }, [linkUrl]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSave();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closeBanner();
        editor.focus();
      }
    },
    [editor, handleSave, closeBanner],
  );

  const updateLinkState = useCallback(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      lastSelectionRef.current = selection.clone();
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

      setIsLink(linkNode !== undefined && $isLinkNode(linkNode));
    } else {
      setIsLink(false);
    }
  }, []);

  const handleRootClick = useCallback(
    (event: MouseEvent) => {
      if (event.button !== 0) return;

      const target = event.target as HTMLElement | null;
      const linkDom = target?.closest("a");
      if (!linkDom) return;

      if (!editor.isEditable()) {
        const href = linkDom.getAttribute("href");
        if (href) {
          event.preventDefault();
          void openExternalUrl(getCleanUrl(href));
        }
        return;
      }

      event.preventDefault();

      editor.update(() => {
        let linkNode: LinkNode | null = null;
        const lexicalNode = $getNearestNodeFromDOMNode(linkDom);
        if (lexicalNode) {
          linkNode = $isLinkNode(lexicalNode) ? lexicalNode : $findMatchingParent(lexicalNode, $isLinkNode);
        }

        if (!linkNode) {
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            const anchor = selection.anchor.getNode();
            linkNode = $isLinkNode(anchor) ? anchor : $findMatchingParent(anchor, $isLinkNode);
          }
        }

        if (linkNode && $isLinkNode(linkNode)) {
          if (event.metaKey || event.ctrlKey) {
            const url = linkNode.getURL();
            if (url) {
              void openExternalUrl(getCleanUrl(url));
            }
            return;
          }

          openBannerForLinkNode(linkNode, linkDom);
        }
      });
    },
    [editor, openBannerForLinkNode],
  );

  const handleToolbarButtonClick = useCallback(
    (e?: React.MouseEvent) => {
      e?.preventDefault();
      e?.stopPropagation();

      if (isOpen) {
        closeBanner();
        return;
      }

      editor.update(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) {
          return;
        }

        lastSelectionRef.current = selection.clone();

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
          openBannerForLinkNode(linkNode);
        } else {
          if (selection.isCollapsed()) {
            return;
          }

          activeLinkKeyRef.current = null;
          setActiveLinkKey(null);
          setLinkUrl("");

          const domSelection = window.getSelection();
          if (domSelection && domSelection.rangeCount > 0) {
            const rect = domSelection.getRangeAt(0).getBoundingClientRect();
            setPosition(computeBannerPosition(rect));
            setIsOpen(true);
          }
        }
      });
    },
    [editor, isOpen, closeBanner, openBannerForLinkNode],
  );

  // Position recalculation on scroll or resize
  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => {
      const activeKey = activeLinkKeyRef.current;
      if (activeKey) {
        const element = editor.getElementByKey(activeKey);
        if (!element) {
          closeBanner();
          return;
        }
        const rect = element.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          closeBanner();
          return;
        }
        setPosition(computeBannerPosition(rect));
      }
    };

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [editor, isOpen, closeBanner]);

  // Click outside listener
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;

      if (bannerRef.current?.contains(target)) {
        return;
      }

      const activeKey = activeLinkKeyRef.current;
      if (activeKey) {
        const linkEl = editor.getElementByKey(activeKey);
        if (linkEl?.contains(target)) {
          return;
        }
      }

      if ((target as HTMLElement).closest?.("#link-editor-toolbar-btn, #link-editor-popover-trigger")) {
        return;
      }

      closeBanner();
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [editor, isOpen, closeBanner]);

  // Auto-focus and select input text when banner opens
  useEffect(() => {
    if (isOpen) {
      const raf = requestAnimationFrame(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          inputRef.current.select();
        }
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [isOpen]);

  // Register commands, root click listener, and update listener
  useEffect(() => {
    return mergeRegister(
      editor.registerRootListener((rootElement, prevRootElement) => {
        if (prevRootElement) {
          prevRootElement.removeEventListener("click", handleRootClick);
        }
        if (rootElement) {
          rootElement.addEventListener("click", handleRootClick);
        }
      }),
      editor.registerCommand(
        KEY_MODIFIER_COMMAND,
        (event) => {
          if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            handleToolbarButtonClick();
            return true;
          }
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          updateLinkState();
        });
      }),
    );
  }, [editor, handleRootClick, handleToolbarButtonClick, updateLinkState]);

  // Merge adjacent links with same URL
  useEffect(() => {
    if (!editor) return;

    const unregisterLinkMerge = editor.registerNodeTransform(LinkNode, (linkNode: LinkNode) => {
      let current = linkNode;

      const previous = current.getPreviousSibling();
      if ($isLinkNode(previous) && previous.getURL() === current.getURL()) {
        previous.append(...current.getChildren());
        current.remove();
        current = previous;
      }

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

  const hasValidUrl = isValidUrl(linkUrl);
  const isEditingExisting = activeLinkKey !== null;

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        id="link-editor-toolbar-btn"
        className={cn(
          "h-8 w-8 mx-0.5 p-2.5! duration-300 text-secondary-foreground hover:bg-accent/40 transition-all",
          (isLink || isOpen) && "text-primary bg-accent/50 dark:bg-accent/50",
        )}
        onMouseDown={(e) => {
          e.preventDefault();
        }}
        onClick={handleToolbarButtonClick}
        title="Link (Ctrl+K)"
      >
        <Link2 className="h-4 w-4" />
      </Button>

      {isOpen &&
        createPortal(
          <div
            ref={bannerRef}
            id="link-editor-banner"
            role="dialog"
            aria-label="Link editing banner"
            style={{
              position: "fixed",
              top: position.top,
              left: position.left,
            }}
            className="z-50 flex items-center gap-0.5 rounded-lg bg-popover text-popover-foreground border border-border shadow-xl shadow-black/15 dark:shadow-black/60 px-1.5 py-0.5 text-xs animate-in fade-in-0 zoom-in-95"
            onMouseDown={(e) => {
              if (e.target !== inputRef.current) {
                e.preventDefault();
              }
            }}
          >
            <Link2 className="h-3.5 w-3.5 text-muted-foreground ml-0.5 shrink-0" />
            <input
              ref={inputRef}
              id="link-editor-url-input"
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Paste or type URL..."
              className="h-7 w-[200px] sm:w-[240px] bg-transparent text-xs pl-1 pr-2 focus:outline-none placeholder:text-muted-foreground text-foreground selection:bg-primary/20"
            />

            <div className="h-4 w-px bg-border/70 shrink-0 mx-0.5" />

            <Button
              variant="ghost"
              size="sm"
              id="link-editor-save-btn"
              onClick={handleSave}
              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
              title="Apply (Enter)"
            >
              <Check className="h-3.5 w-3.5 text-primary" />
            </Button>

            {hasValidUrl && (
              <Button
                variant="ghost"
                size="sm"
                id="link-editor-open-btn"
                onClick={handleOpenLink}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                title="Open in new tab"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            )}

            {linkUrl.trim() && (
              <Button
                variant="ghost"
                size="sm"
                id="link-editor-copy-btn"
                onClick={handleCopyLink}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                title="Copy link"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
            )}

            {isEditingExisting && (
              <Button
                variant="ghost"
                size="sm"
                id="link-editor-remove-btn"
                onClick={handleRemove}
                className="h-7 w-7 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                title="Remove link"
              >
                <Unlink className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
