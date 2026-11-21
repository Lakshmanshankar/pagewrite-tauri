import { $createHorizontalRuleNode } from "@lexical/extension";
import { INSERT_CHECK_LIST_COMMAND, INSERT_ORDERED_LIST_COMMAND, INSERT_UNORDERED_LIST_COMMAND } from "@lexical/list";
import type { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $createHeadingNode, $createQuoteNode } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import { INSERT_TABLE_COMMAND } from "@lexical/table";
import {
  $createTextNode,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  FORMAT_TEXT_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
} from "lexical";
import {
  CheckSquare,
  ChevronRight,
  Code2Icon,
  ColumnsIcon,
  DivideSquare,
  Heading1,
  Heading2,
  Heading3,
  ImagesIcon,
  Info,
  LayoutTemplate as LayoutTemplateIcon,
  List,
  ListOrdered,
  MousePointerClick,
  Quote,
  Table,
  Type,
  UserPlus,
} from "lucide-react";
import type React from "react";
import { $createButtonNode } from "../../nodes/button";
import { $createCodeBlockNode } from "../../nodes/code-block";
import type { LayoutTemplate } from "../../nodes/column/column-container-node";
import { INSERT_EXPAND_COMMAND } from "../../nodes/expand/expand-extension";
import { INSERT_TABS_COMMAND } from "../../nodes/tabs/tabs-extension";
import { INSERT_CALLOUT_COMMAND } from "../callout/plugin";
import { INSERT_COLUMN_COMMAND } from "../column/plugin";
import { INSERT_CONTACT_FORM_COMMAND } from "../contact-form/plugin";
import { SHOW_IMAGE_MODAL } from "../image-node-plugin";

export type SlashMenuItem = {
  value: string;
  label: string;
  description?: string;
  shortcut: string;
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  command: (editor: ReturnType<typeof useLexicalComposerContext>[0]) => void;
  group: string;
  keywords?: string[];
};

type HelperOpts = {
  headingLevel: 1 | 2 | 3;
  template?: string;
};

type Nodetype = "hr" | "quote" | "heading" | "image" | "column" | "code" | "code-block";

export const create = (
  editor: ReturnType<typeof useLexicalComposerContext>[0],
  type: Nodetype,
  options: HelperOpts = {
    headingLevel: 1,
    template: "1fr 1fr",
  },
) => {
  editor.update(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      const node = selection.anchor.getNode();
      const element = $isElementNode(node) ? node : node.getParent();
      if (!element) return;
      switch (type) {
        case "quote": {
          const newQuote = $createQuoteNode();
          const textContent = element.getTextContent();
          if (textContent) {
            newQuote.append($createTextNode(textContent));
          }
          element.replace(newQuote);
          newQuote.selectEnd();
          return;
        }
        case "image": {
          editor.dispatchCommand(SHOW_IMAGE_MODAL, { show: true });
          return;
        }
        case "code": {
          editor.dispatchCommand(FORMAT_TEXT_COMMAND, "code");
          return;
        }
        case "code-block": {
          if (selection.isCollapsed()) {
            $setBlocksType(selection, () => $createCodeBlockNode());
          } else {
            const textContent = selection.getTextContent();
            const codeNode = $createCodeBlockNode();
            const textNode = $createTextNode(textContent);
            codeNode.append(textNode);
            selection.insertNodes([codeNode]);
            codeNode.selectEnd();
          }
          return;
        }
        case "heading": {
          const newHeading = $createHeadingNode(`h${options.headingLevel}`);
          const textContent = element.getTextContent();
          if (textContent) {
            newHeading.append($createTextNode(textContent));
          }
          element.replace(newHeading);
          newHeading.selectEnd();
          return;
        }
        case "hr": {
          const line = $createHorizontalRuleNode();
          if (node.getNextSibling() != null) {
            node.replace(line);
          } else {
            node.insertBefore(line);
          }
          line.selectNext();
          return;
        }
        case "column": {
          editor.dispatchCommand(INSERT_COLUMN_COMMAND, options.template as LayoutTemplate);
          return;
        }
        default:
          break;
      }
    }
  });
};

export const menuItems: SlashMenuItem[] = [
  {
    value: "paragraph",
    label: "Text",
    description: "Start with a plain paragraph block.",
    shortcut: "",
    icon: Type,
    id: "slash-item-paragaph",
    group: "Basic blocks",
    keywords: ["paragraph", "body", "plain"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_PARAGRAPH_COMMAND, undefined);
    },
  },
  {
    value: "quote",
    label: "Quote",
    description: "Format text as a block quote.",
    shortcut: ">",
    icon: Quote,
    group: "Basic blocks",
    id: "slash-item-quote",
    keywords: ["blockquote", "citation"],
    command: (editor) => {
      create(editor, "quote");
    },
  },
  {
    value: "divider",
    label: "Divider",
    description: "Separate content with a horizontal rule.",
    shortcut: "---",
    icon: DivideSquare,
    group: "Basic blocks",
    id: "slash-item-divider",
    keywords: ["horizontal rule", "separator", "line"],
    command: (editor) => {
      create(editor, "hr");
    },
  },
  {
    value: "h1",
    label: "Heading 1",
    description: "Large section title.",
    shortcut: "#",
    icon: Heading1,
    id: "slash-item-heading-1",
    group: "Headings",
    keywords: ["title", "section", "h1"],
    command: (editor) => {
      create(editor, "heading", { headingLevel: 1 });
    },
  },
  {
    value: "h2",
    label: "Heading 2",
    description: "Medium section heading.",
    shortcut: "##",
    icon: Heading2,
    group: "Headings",
    id: "slash-item-heading-2",
    keywords: ["subtitle", "section", "h2"],
    command: (editor) => {
      create(editor, "heading", { headingLevel: 2 });
    },
  },
  {
    value: "h3",
    label: "Heading 3",
    description: "Small subsection heading.",
    shortcut: "###",
    icon: Heading3,
    group: "Headings",
    id: "slash-item-heading-3",
    keywords: ["subtitle", "subsection", "h3"],
    command: (editor) => {
      create(editor, "heading", { headingLevel: 3 });
    },
  },
  {
    value: "ul",
    label: "Bullet List",
    description: "Create an unordered list.",
    shortcut: "-",
    icon: List,
    group: "Lists",
    id: "slash-item-bullet-list",
    keywords: ["unordered", "bullets"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
    },
  },
  {
    value: "ol",
    label: "Numbered List",
    description: "Create an ordered list.",
    shortcut: "1.",
    icon: ListOrdered,
    group: "Lists",
    id: "slash-item-number-list",
    keywords: ["ordered", "numbers"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    },
  },
  {
    value: "checklist",
    label: "To-do List",
    description: "Track tasks with checkboxes.",
    shortcut: "[]",
    icon: CheckSquare,
    group: "Lists",
    id: "slash-item-check-list",
    keywords: ["todo", "task", "checkbox", "check"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_CHECK_LIST_COMMAND, undefined);
    },
  },
  {
    value: "image",
    label: "Image",
    description: "Upload or embed an image.",
    shortcut: "",
    icon: ImagesIcon,
    id: "slash-item-image-node",
    group: "Media",
    keywords: ["photo", "picture", "media", "upload"],
    command: (editor) => {
      create(editor, "image");
    },
  },
  {
    value: "table",
    label: "Table",
    shortcut: "",
    icon: Table,
    id: "slash-item-table",
    group: "Advanced",
    command: (editor) => {
      editor.dispatchCommand(INSERT_TABLE_COMMAND, {
        columns: "3",
        rows: "3",
        includeHeaders: false,
      });
    },
  },
  {
    value: "callout",
    label: "Callout",
    description: "Highlight a note, tip, warning, or aside.",
    shortcut: "",
    icon: Info,
    group: "Advanced",
    id: "slash-item-callout",
    keywords: ["note", "info", "alert", "aside"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_CALLOUT_COMMAND, {
        variant: "info",
      });
    },
  },
  {
    value: "code-block",
    label: "Code block",
    description: "Add a syntax-highlighted code block.",
    shortcut: "",
    icon: Code2Icon,
    group: "Advanced",
    id: "slash-item-code-block",
    keywords: ["code", "snippet", "pre"],
    command: (editor) => {
      create(editor, "code-block");
    },
  },
  {
    value: "column",
    label: "Columns",
    description: "Create a multi-column layout.",
    shortcut: "",
    icon: ColumnsIcon,
    group: "Layouts",
    id: "slash-item-column",
    keywords: ["column", "layout", "grid", "split"],
    command: (editor) => {
      create(editor, "column", { headingLevel: 1, template: "1fr 1fr" });
    },
  },
  {
    value: "expand",
    label: "Expand",
    description: "Add an expandable accordion container.",
    shortcut: "",
    icon: ChevronRight,
    group: "Layouts",
    id: "slash-item-expand",
    keywords: ["expand", "accordion", "collapse", "toggle"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_EXPAND_COMMAND, { title: "Expand" });
    },
  },
  {
    value: "tabs",
    label: "Tabs",
    description: "Add a tabbed container.",
    shortcut: "",
    icon: LayoutTemplateIcon,
    group: "Layouts",
    id: "slash-item-tabs",
    keywords: ["tabs", "container", "tabbed"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_TABS_COMMAND, undefined);
    },
  },
  {
    value: "contact-form",
    label: "Contact Form",
    description: "Add a contact form with social media links.",
    shortcut: "",
    icon: UserPlus,
    group: "Widgets",
    id: "slash-item-contact-form",
    keywords: ["contact", "form", "social", "links", "profile"],
    command: (editor) => {
      editor.dispatchCommand(INSERT_CONTACT_FORM_COMMAND, { visibleLinks: [] });
    },
  },
  {
    value: "button",
    label: "Button",
    description: "Insert a clickable link button.",
    shortcut: "",
    icon: MousePointerClick,
    group: "Widgets",
    id: "slash-item-button",
    keywords: ["button", "link", "cta", "url", "action"],
    command: (editor) => {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          const text = selection.getTextContent().trim() || "Click here";
          const buttonNode = $createButtonNode({ text, url: "https://" });
          selection.insertNodes([buttonNode]);
        }
      });
    },
  },
];
