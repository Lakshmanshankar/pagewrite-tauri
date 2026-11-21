import { Button } from "@pagewrite/ui/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@pagewrite/ui/components/ui/popover";
import { Separator } from "@pagewrite/ui/components/ui/separator";
import { Small } from "@pagewrite/ui/components/ui/typography";
import { cn } from "@pagewrite/ui/lib/utils";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNodeByKey } from "lexical";
import { AlignCenter, AlignLeft, AlignRight, Captions, RefreshCwIcon, TrashIcon, TypeIcon } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FOCUS_IMAGE_NEXT_PARAGRAPH_COMMAND, SHOW_IMAGE_MODAL } from "../../plugins/image-node-plugin";
import { $isImageNode, type Alignment } from "./image-node";

type Props = {
  src: string;
  altText: string;
  maxWidth?: number;
  width?: "inherit" | number;
  height?: "inherit" | number;
  caption?: string;
  captionsEnabled?: boolean;
  nodeKey: string;
  alignment?: Alignment;
};

export type ImagePropertiesUpdate = Partial<{
  src: string;
  altText: string;
  caption: string;
  width: "inherit" | number;
  height: "inherit" | number;
  alignment: Alignment;
  maxWidth: number;
}>;

export const ImageDecorator = (props: Props) => {
  const [editor] = useLexicalComposerContext();
  const fallbackWidth = "720px";
  const effectiveMaxWidth = fallbackWidth;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const aspectRatio = useRef(
    typeof props.width === "number" && typeof props.height === "number" ? props.width / props.height : 1,
  );

  const [caption, setCaption] = useState(props.caption ?? "");
  const [altText, setAltText] = useState(props.altText ?? "");
  const [open, setOpen] = useState(false);
  const [darkModeSrc, setDarkModeSrc] = useState<string | null>(null);
  const [currentSrc, setCurrentSrc] = useState(props.src);

  const [size, setSize] = useState({
    width: props.width === "inherit" ? undefined : props.width,
    height: props.height === "inherit" ? undefined : props.height,
  });

  const [draftSize, setDraftSize] = useState({
    width: size.width?.toString() ?? "",
    height: size.height?.toString() ?? "",
  });

  const updateImageProperties = useCallback(
    (updates: ImagePropertiesUpdate) => {
      editor.update(() => {
        const node = $getNodeByKey(props.nodeKey);
        if ($isImageNode(node)) node.updateImageProperties(updates);
      });
    },
    [editor, props.nodeKey],
  );

  // Get darkModeSrc from the node
  useEffect(() => {
    editor.getEditorState().read(() => {
      const node = $getNodeByKey(props.nodeKey);
      if ($isImageNode(node)) {
        const darkSrc = node.getDarkModeSrc();
        setDarkModeSrc(darkSrc && darkSrc !== props.src ? darkSrc : null);
      }
    });
  }, [editor, props.nodeKey, props.src]);

  useEffect(() => {
    setCaption(props.caption ?? "");
  }, [props.caption]);

  useEffect(() => {
    setAltText(props.altText ?? "");
  }, [props.altText]);

  // Set dark-mode-src attribute on the img element
  useEffect(() => {
    if (imgRef.current) {
      if (darkModeSrc) {
        imgRef.current.setAttribute("dark-mode-src", darkModeSrc);
      } else {
        imgRef.current.removeAttribute("dark-mode-src");
      }
    }
  }, [darkModeSrc]);

  // Watch for theme changes and update image src
  useEffect(() => {
    const updateImageSrc = () => {
      const isDark = document.documentElement.classList.contains("dark");
      if (isDark && darkModeSrc) {
        setCurrentSrc(darkModeSrc);
      } else {
        setCurrentSrc(props.src);
      }
    };

    // Initial check
    updateImageSrc();

    // Watch for theme changes using MutationObserver
    const observer = new MutationObserver(updateImageSrc);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, [props.src, darkModeSrc]);

  useEffect(() => {
    if (props.width === "inherit" || props.height === "inherit") {
      const img = new Image();
      img.onload = () => {
        const width = img.naturalWidth;
        const height = img.naturalHeight;

        aspectRatio.current = width / height;
        updateImageProperties({ width, height });
        setSize({ width, height });
        setDraftSize({
          width: width.toString(),
          height: height.toString(),
        });
      };
      img.onerror = () => {
        const fallback = { width: 300, height: 200 };
        updateImageProperties(fallback);
        setSize(fallback);
        setDraftSize({ width: "300", height: "200" });
      };
      img.src = currentSrc;
    }
  }, [currentSrc, props.width, props.height, updateImageProperties]);

  const deleteImage = () => {
    editor.update(() => {
      const node = $getNodeByKey(props.nodeKey);
      if ($isImageNode(node)) node.remove();
    });
    setOpen(false);
  };

  const commitSize = (dimension: "width" | "height") => {
    let newWidth = Number.parseInt(draftSize.width, 10) || size.width || 0;
    let newHeight = Number.parseInt(draftSize.height, 10) || size.height || 0;

    if (dimension === "width") {
      newHeight = Math.round(newWidth / aspectRatio.current);
    } else {
      newWidth = Math.round(newHeight * aspectRatio.current);
    }

    setSize({ width: newWidth, height: newHeight });
    setDraftSize({ width: `${newWidth}`, height: `${newHeight}` });
    updateImageProperties({ width: newWidth, height: newHeight });
  };

  const handleReplace = () => {
    setOpen(true);
    editor.dispatchCommand(SHOW_IMAGE_MODAL, {
      show: true,
      nodeKey: props.nodeKey,
    });
  };

  const alignmentOptions = [
    { value: "left", icon: AlignLeft },
    { value: "center", icon: AlignCenter },
    { value: "right", icon: AlignRight },
  ] as const;

  const getAlignmentClass = (alignment?: Alignment) => {
    if (alignment === "left") return "justify-start";
    if (alignment === "center") return "justify-center";
    if (alignment === "right") return "justify-end";
  };

  const handleCaptionAltEnter = useCallback(() => {
    setOpen(false);
    editor.dispatchCommand(FOCUS_IMAGE_NEXT_PARAGRAPH_COMMAND, {
      nodeKey: props.nodeKey,
    });
  }, [editor, props.nodeKey]);

  return (
    <div className={cn("flex items-center my-5 relative group", getAlignmentClass(props.alignment))}>
      <div className="relative inline-block max-w-full" style={{ maxWidth: effectiveMaxWidth }}>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <div style={{ maxWidth: effectiveMaxWidth }} className="max-w-full">
              <img
                ref={imgRef}
                src={currentSrc}
                alt={props.altText}
                width={size.width}
                height={size.height}
                style={{
                  maxWidth: effectiveMaxWidth,
                  minWidth: "150px",
                }}
                className="border max-w-full h-auto"
              />
              {Number(props?.caption?.length) > 1 && (
                <Small className="block text-center text-xs text-muted-foreground mt-2">
                  {renderCaptionContent(props.caption ?? "")}
                </Small>
              )}
            </div>
          </PopoverTrigger>

          <PopoverContent
            side="bottom"
            align="center"
            className="flex w-[650px] items-center gap-2 p-2 py-0 mt-3 rounded-md border bg-background shadow-md"
            onCloseAutoFocus={(e) => {
              e.preventDefault();
            }}
          >
            {alignmentOptions.map(({ value, icon: Icon }) => (
              <Button
                key={value}
                onClick={() => updateImageProperties({ alignment: value })}
                size="icon"
                variant="ghost"
                className={cn("h-7 w-7", props.alignment === value && "bg-accent text-accent-foreground")}
              >
                <Icon className="h-4 w-4" />
              </Button>
            ))}
            <Separator orientation="vertical" className="h-5" />
            <SizeInput draftSize={draftSize} setDraftSize={setDraftSize} commitSize={commitSize} />
            <Separator orientation="vertical" className="h-5" />
            <Button size="icon" variant="ghost" onClick={handleReplace}>
              <RefreshCwIcon className="h-3 w-3" />
            </Button>
            <Separator orientation="vertical" className="h-5" />
            <Button size="icon" variant="ghost" onClick={deleteImage}>
              <TrashIcon className="h-3 w-3" />
            </Button>
            <Separator orientation="vertical" className="h-5" />
            <CaptionAltToggle
              caption={caption}
              setCaption={setCaption}
              altText={altText}
              setAltText={setAltText}
              updateImageProperties={updateImageProperties}
              onEnter={handleCaptionAltEnter}
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
};

function SizeInput({
  draftSize,
  setDraftSize,
  commitSize,
}: {
  draftSize: { width: string; height: string };
  setDraftSize: React.Dispatch<React.SetStateAction<{ width: string; height: string }>>;
  commitSize: (dimension: "width" | "height") => void;
}) {
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div className="flex items-center gap-1">
      <input
        value={draftSize.width}
        onChange={(e) =>
          setDraftSize((p) => ({
            ...p,
            width: e.target.value.replace(/\D/g, ""),
          }))
        }
        onBlur={() => commitSize("width")}
        onKeyDown={(e) => e.key === "Enter" && commitSize("width")}
        onClick={stop}
        className="w-12 h-7 text-xs text-center focus:outline-none"
        placeholder="W"
      />
      <span className="text-xs">×</span>
      <input
        value={draftSize.height}
        onChange={(e) =>
          setDraftSize((p) => ({
            ...p,
            height: e.target.value.replace(/\D/g, ""),
          }))
        }
        onBlur={() => commitSize("height")}
        onKeyDown={(e) => e.key === "Enter" && commitSize("height")}
        onClick={stop}
        className="w-12 h-7 text-xs text-center focus:outline-none"
        placeholder="H"
      />
    </div>
  );
}

function CaptionAltToggle({
  caption,
  setCaption,
  altText,
  setAltText,
  updateImageProperties,
  onEnter,
}: {
  caption: string;
  setCaption: React.Dispatch<React.SetStateAction<string>>;
  altText: string;
  setAltText: React.Dispatch<React.SetStateAction<string>>;
  updateImageProperties: (updates: ImagePropertiesUpdate) => void;
  onEnter?: () => void;
}) {
  const [mode, setMode] = useState<"caption" | "alt">("caption");
  const commitMetadata = () => {
    updateImageProperties(mode === "caption" ? { caption } : { altText });
  };

  return (
    <div className="flex items-center w-[180px]">
      <div className="relative flex border rounded-md h-8">
        <button
          onClick={() => setMode("caption")}
          className={cn(
            "w-8 h-8 flex items-center justify-center",
            mode === "caption" && "bg-accent text-accent-foreground",
          )}
        >
          <Captions className="h-4 w-4" />
        </button>
        <button
          onClick={() => setMode("alt")}
          className={cn(
            "w-8 h-8 flex items-center justify-center",
            mode === "alt" && "bg-accent text-accent-foreground",
          )}
        >
          <TypeIcon className="h-4 w-4" />
        </button>
      </div>

      <input
        value={mode === "caption" ? caption : altText}
        onChange={(e) => (mode === "caption" ? setCaption(e.target.value) : setAltText(e.target.value))}
        onBlur={commitMetadata}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            commitMetadata();
            e.preventDefault();
            e.stopPropagation();
            onEnter?.();
          }
        }}
        placeholder={mode === "caption" ? "Caption" : "Alt text"}
        className="ml-2 overflow-scroll flex-1 h-8 text-sm bg-transparent focus:outline-none"
      />
    </div>
  );
}

function renderCaptionContent(captionText: string): React.ReactNode {
  if (!captionText) return null;

  const markdownLinkRegex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match = markdownLinkRegex.exec(captionText);

  if (!match) {
    return captionText;
  }

  while (match !== null) {
    const [fullMatch, text, url] = match;
    const matchIndex = match.index;

    if (matchIndex > lastIndex) {
      parts.push(captionText.slice(lastIndex, matchIndex));
    }

    parts.push(
      <a
        key={`${url}-${matchIndex}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        {text}
      </a>,
    );

    lastIndex = matchIndex + fullMatch.length;
    match = markdownLinkRegex.exec(captionText);
  }

  if (lastIndex < captionText.length) {
    parts.push(captionText.slice(lastIndex));
  }

  return parts;
}
