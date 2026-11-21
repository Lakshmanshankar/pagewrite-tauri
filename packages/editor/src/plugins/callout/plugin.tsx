import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@pagewrite/ui/components/ui/select";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { mergeRegister } from "@lexical/utils";
import {
  $createParagraphNode,
  $createTextNode,
  $getNodeByKey,
  $getSelection,
  $insertNodes,
  $isRangeSelection,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  type LexicalCommand,
} from "lexical";
import { AlertTriangle, CircleCheck, CircleX, FileText, Info, Lightbulb } from "lucide-react";
import { useEffect, useState } from "react";
import { $createCalloutContainerNode, $isCalloutContainerNode, type CalloutVariant } from "../../nodes/callout";
import { registerContainerKeyboardShortcuts } from "../../utils/container-keyboard";
import type { ElementPopoverConfig, ElementPopoverRenderProps } from "../element-popover/types";

type CalloutProps = {
  variant: CalloutVariant;
  icon?: string;
};

const VARIANTS: CalloutVariant[] = ["info", "warning", "error", "success", "note", "tip", "custom"];
const VARIANT_LABELS: Record<CalloutVariant, string> = {
  info: "Info",
  warning: "Warning",
  error: "Error",
  success: "Success",
  note: "Note",
  tip: "Tip",
  custom: "Custom",
};
const VARIANT_ICONS = {
  info: Info,
  warning: AlertTriangle,
  error: CircleX,
  success: CircleCheck,
  note: FileText,
  tip: Lightbulb,
} as const;
const VARIANT_ICON_COLORS: Record<Exclude<CalloutVariant, "custom">, string> = {
  info: "#0ea5e9",
  warning: "#f59e0b",
  error: "#ef4444",
  success: "#10b981",
  note: "#6b7280",
  tip: "#8b5cf6",
};

export const INSERT_CALLOUT_COMMAND: LexicalCommand<CalloutProps> = createCommand("INSERT_CALLOUT");

function VariantPreview({ variant, icon }: { variant: CalloutVariant; icon: string }) {
  if (variant === "custom") {
    return <span className="text-sm leading-none">{icon || "💡"}</span>;
  }

  const Icon = VARIANT_ICONS[variant];

  return <Icon className="h-4 w-4" color={VARIANT_ICON_COLORS[variant]} strokeWidth={2} />;
}

function CalloutPopoverContent({ editor, nodeKey }: ElementPopoverRenderProps) {
  const [variant, setVariant] = useState<CalloutVariant>("info");
  const [icon, setIcon] = useState("💡");

  useEffect(() => {
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCalloutContainerNode(node)) {
        setVariant(node.getVariant());
        setIcon(node.getIcon());
      }
    });
  }, [editor, nodeKey]);

  const handleVariantChange = (nextVariant: CalloutVariant) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCalloutContainerNode(node)) {
        node.setVariant(nextVariant);
      }
    });
    setVariant(nextVariant);
  };

  const handleIconChange = (nextIcon: string) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCalloutContainerNode(node)) {
        node.setIcon(nextIcon);
      }
    });
    setIcon(nextIcon);
  };

  return (
    <div className="flex min-w-[200px] flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md border bg-muted/40">
          <VariantPreview variant={variant} icon={icon} />
        </div>
        <Select value={variant} onValueChange={handleVariantChange}>
          <SelectTrigger className="h-8 flex-1 border-none bg-accent/30 px-2 text-xs shadow-none">
            <SelectValue placeholder="Select variant">{VARIANT_LABELS[variant]}</SelectValue>
          </SelectTrigger>
          <SelectContent side="right" align="start" className="min-w-[160px]">
            {VARIANTS.map((item) => (
              <SelectItem key={item} value={item} className="text-xs">
                <span className="flex items-center gap-2">
                  <VariantPreview variant={item} icon={icon} />
                  <span>{VARIANT_LABELS[item]}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {variant === "custom" && (
        <div className="space-y-1">
          <label htmlFor={`callout-icon-${nodeKey}`} className="block text-[11px] font-medium text-muted-foreground">
            Custom icon
          </label>
          <input
            id={`callout-icon-${nodeKey}`}
            name="callout-icon"
            type="text"
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
            value={icon}
            onChange={(event) => handleIconChange(event.target.value)}
            placeholder="Emoji or short text"
          />
        </div>
      )}
    </div>
  );
}

export const calloutElementPopoverConfig: ElementPopoverConfig = {
  nodeType: "callout-container",
  isNode: $isCalloutContainerNode,
  contentClassName: "w-72",
  renderContent: (props) => <CalloutPopoverContent {...props} />,
};

export function CalloutPlugin() {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return mergeRegister(
      editor.registerCommand(
        INSERT_CALLOUT_COMMAND,
        (payload = { variant: "info" as CalloutVariant }) => {
          editor.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
              const container = $createCalloutContainerNode(payload.variant, payload.icon || "💡");
              const paragraph = $createParagraphNode().append($createTextNode(""));
              container.append(paragraph);
              $insertNodes([container]);
              paragraph.selectEnd();
            }
          });
          return true;
        },
        COMMAND_PRIORITY_EDITOR,
      ),
      registerContainerKeyboardShortcuts(editor, {
        isTargetNode: $isCalloutContainerNode,
      }),
    );
  }, [editor]);

  return null;
}
