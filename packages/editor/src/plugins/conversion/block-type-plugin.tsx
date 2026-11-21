import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@pagewrite/ui/components/ui/select";
import { cn } from "@pagewrite/ui/lib/utils";
import { $isCodeNode } from "@lexical/code";
import { $isListNode, type ListNode } from "@lexical/list";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $isHeadingNode, $isQuoteNode } from "@lexical/rich-text";
import { $getNearestBlockElementAncestorOrThrow } from "@lexical/utils";
import { $getSelection, $isRangeSelection, COMMAND_PRIORITY_CRITICAL, SELECTION_CHANGE_COMMAND } from "lexical";
import {
  CheckSquare,
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  MessageSquare,
  Quote,
  Type,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { $isCalloutContainerNode } from "../../nodes/callout";
import {
  formatBulletList,
  formatCallout,
  formatCheckList,
  formatCodeBlock,
  formatHeading,
  formatNumberedList,
  formatParagraph,
  formatQuote,
} from "./utils";

type BlockType = "paragraph" | "h1" | "h2" | "h3" | "bullet" | "number" | "check" | "quote" | "callout" | "code-block";

const BLOCK_TYPE_OPTIONS = [
  { value: "paragraph", label: "Normal", icon: Type },
  { value: "h1", label: "Heading 1", icon: Heading1 },
  { value: "h2", label: "Heading 2", icon: Heading2 },
  { value: "h3", label: "Heading 3", icon: Heading3 },
  { value: "bullet", label: "Bullet List", icon: List },
  { value: "number", label: "Numbered List", icon: ListOrdered },
  { value: "check", label: "Check List", icon: CheckSquare },
  { value: "quote", label: "Quote", icon: Quote },
  { value: "callout", label: "Callout", icon: MessageSquare },
  { value: "code-block", label: "Code Block", icon: Code },
];

export const BlockTypePlugin = () => {
  const [editor] = useLexicalComposerContext();
  const [blockType, setBlockType] = useState<BlockType>("paragraph");

  const updateBlockType = useCallback(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      const anchorNode = selection.anchor.getNode();
      const element = anchorNode.getKey() === "root" ? anchorNode : $getNearestBlockElementAncestorOrThrow(anchorNode);

      if (element) {
        const elementKey = element.getKey();
        const elementDOM = editor.getElementByKey(elementKey);

        if (elementDOM !== null) {
          if ($isHeadingNode(element)) {
            const tag = element.getTag();
            setBlockType(tag as BlockType);
            return;
          }

          const parent = element.getParent();
          if (parent && $isListNode(parent)) {
            const parentList = parent as ListNode;
            const listType = parentList.getListType();
            if (listType === "bullet") {
              setBlockType("bullet");
            } else if (listType === "number") {
              setBlockType("number");
            } else if (listType === "check") {
              setBlockType("check");
            }
            return;
          }

          if ($isQuoteNode(element)) {
            setBlockType("quote");
            return;
          }

          if ($isCalloutContainerNode(element)) {
            setBlockType("callout");
            return;
          }

          if ($isCodeNode(element)) {
            setBlockType("code-block");
            return;
          }

          setBlockType("paragraph");
        }
      }
    }
  }, [editor]);

  useEffect(() => {
    return editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      () => {
        updateBlockType();
        return false;
      },
      COMMAND_PRIORITY_CRITICAL,
    );
  }, [editor, updateBlockType]);

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        updateBlockType();
      });
    });
  }, [editor, updateBlockType]);

  const handleBlockTypeChange = (value: string) => {
    const newBlockType = value as BlockType;
    switch (newBlockType) {
      case "paragraph":
        formatParagraph(editor);
        break;
      case "h1":
        formatHeading(editor, blockType, "h1");
        break;
      case "h2":
        formatHeading(editor, blockType, "h2");
        break;
      case "h3":
        formatHeading(editor, blockType, "h3");
        break;
      case "bullet":
        formatBulletList(editor, blockType);
        break;
      case "number":
        formatNumberedList(editor, blockType);
        break;
      case "check":
        formatCheckList(editor, blockType);
        break;
      case "quote":
        formatQuote(editor, blockType);
        break;
      case "callout":
        formatCallout(editor, blockType);
        break;
      case "code-block":
        formatCodeBlock(editor, blockType);
        break;
    }
  };

  return (
    <Select value={blockType} onValueChange={handleBlockTypeChange}>
      <SelectTrigger className="w-[140px] py-0 h-8! bg-accent/30 mb-0.5 mx-1 text-xs border-none">
        <SelectValue className={cn("text-xs")} placeholder="Block Type" />
      </SelectTrigger>
      <SelectContent className="border-border text-xs mt-1">
        {BLOCK_TYPE_OPTIONS.map((option) => {
          const Icon = option.icon;
          return (
            <SelectItem
              key={option.value}
              className={cn("text-xs", option.value === blockType && "text-primary")}
              value={option.value}
            >
              <Icon className={cn("inline-block w-4 h-4", option.value === blockType && "text-primary")} />
              <span className={cn("ml-1", option.value === blockType && "text-primary")}>{option.label}</span>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
};
