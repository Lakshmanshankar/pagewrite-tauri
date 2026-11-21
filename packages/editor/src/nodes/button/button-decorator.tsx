import { Button } from "@pagewrite/ui/components/ui/button";
import { Input } from "@pagewrite/ui/components/ui/input";
import { Label } from "@pagewrite/ui/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@pagewrite/ui/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@pagewrite/ui/components/ui/select";
import { Switch } from "@pagewrite/ui/components/ui/switch";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import { $getNodeByKey, type NodeKey } from "lexical";
import { ExternalLink, Link as LinkIcon, Trash2 } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { ButtonNode, type ButtonVariant } from "./button-node";

interface ButtonDecoratorProps {
  nodeKey: NodeKey;
  url: string;
  text: string;
  variant: ButtonVariant;
  target: "_blank" | "_self";
}

export function ButtonDecorator({ nodeKey, url, text, variant, target }: ButtonDecoratorProps) {
  const [editor] = useLexicalComposerContext();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const [showPopover, setShowPopover] = useState(false);

  const [draftText, setDraftText] = useState(text);
  const [draftUrl, setDraftUrl] = useState(url);
  const [draftVariant, setDraftVariant] = useState<ButtonVariant>(variant);
  const [draftTarget, setDraftTarget] = useState<"_blank" | "_self">(target);

  useEffect(() => {
    setDraftText(text);
  }, [text]);

  useEffect(() => {
    setDraftUrl(url);
  }, [url]);

  useEffect(() => {
    setDraftVariant(variant);
  }, [variant]);

  useEffect(() => {
    setDraftTarget(target);
  }, [target]);

  const updateNode = (updates: {
    text?: string;
    url?: string;
    variant?: ButtonVariant;
    target?: "_blank" | "_self";
  }) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node instanceof ButtonNode) {
        if (updates.text !== undefined) node.setText(updates.text);
        if (updates.url !== undefined) node.setURL(updates.url);
        if (updates.variant !== undefined) node.setVariant(updates.variant);
        if (updates.target !== undefined) node.setTarget(updates.target);
      }
    });
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDraftText(val);
    updateNode({ text: val });
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDraftUrl(val);
    updateNode({ url: val });
  };

  const handleVariantChange = (val: ButtonVariant) => {
    setDraftVariant(val);
    updateNode({ variant: val });
  };

  const handleTargetChange = (checked: boolean) => {
    const nextTarget = checked ? "_blank" : "_self";
    setDraftTarget(nextTarget);
    updateNode({ target: nextTarget });
  };

  const handleDelete = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node) {
        node.remove();
      }
    });
    setShowPopover(false);
    clearSelection();
  };

  return (
    <Popover
      open={showPopover}
      onOpenChange={(open) => {
        setShowPopover(open);
        if (open) {
          setSelected(true);
        } else {
          clearSelection();
        }
      }}
    >
      <PopoverTrigger asChild>
        {/* biome-ignore lint/a11y/useSemanticElements: Needs to be a span wrapper for button popover trigger */}
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSelected(true);
            setShowPopover(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSelected(true);
              setShowPopover(true);
            }
          }}
          className={`inline-block mx-1 align-middle transition-shadow cursor-pointer ${
            isSelected ? "ring-2 ring-primary ring-offset-1 rounded-md" : ""
          }`}
        >
          <Button
            type="button"
            size="sm"
            variant={variant}
            className="h-8 gap-1.5 px-3 pointer-events-none select-none text-xs font-medium"
          >
            <span>{text || "Button"}</span>
            {target === "_blank" ? (
              <ExternalLink className="size-3 opacity-70" />
            ) : (
              <LinkIcon className="size-3 opacity-70" />
            )}
          </Button>
        </span>
      </PopoverTrigger>
      <PopoverContent
        className="w-80 p-3 space-y-3 z-50 bg-popover text-popover-foreground shadow-md rounded-md border"
        align="center"
        side="bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1">
          <Label htmlFor="button-label-input" className="text-xs font-semibold">
            Button Label
          </Label>
          <Input
            id="button-label-input"
            value={draftText}
            onChange={handleTextChange}
            placeholder="e.g. Click Here"
            className="h-8 text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label htmlFor="button-url-input" className="text-xs font-semibold">
            Link URL
          </Label>
          <Input
            id="button-url-input"
            value={draftUrl}
            onChange={handleUrlChange}
            placeholder="https://example.com"
            className="h-8 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 items-center">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Variant</Label>
            <Select value={draftVariant} onValueChange={handleVariantChange}>
              <SelectTrigger className="h-8 text-xs">
                <SelectValue placeholder="Style" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="primary">Primary</SelectItem>
                <SelectItem value="cta">CTA</SelectItem>
                <SelectItem value="secondary">Secondary</SelectItem>
                <SelectItem value="outline">Outline</SelectItem>
                <SelectItem value="ghost">Ghost</SelectItem>
                <SelectItem value="destructive">Destructive</SelectItem>
                <SelectItem value="link">Link</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col justify-end space-y-1 pt-1">
            <Label htmlFor="button-target-switch" className="text-xs font-semibold">
              New tab
            </Label>
            <div className="flex items-center space-x-2 h-8">
              <Switch
                id="button-target-switch"
                checked={draftTarget === "_blank"}
                onCheckedChange={handleTargetChange}
              />
              <span className="text-xs text-muted-foreground">{draftTarget === "_blank" ? "Yes" : "No"}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-2 border-t">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            className="h-7 px-2 text-xs gap-1"
          >
            <Trash2 className="size-3" />
            Delete
          </Button>

          {draftUrl ? (
            <a
              href={draftUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              Open <ExternalLink className="size-3" />
            </a>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
