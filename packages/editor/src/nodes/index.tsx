import { CodeHighlightNode } from "@lexical/code";
import { HorizontalRuleNode } from "@lexical/extension";
import { AutoLinkNode, LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { TableCellNode, TableNode, TableRowNode } from "@lexical/table";
import { ButtonNode } from "./button/button-node";
import { CalloutContainerNode } from "./callout";
import { CodeBlockNode } from "./code-block";
import { ColumnContainerNode } from "./column/column-container-node";
import { ColumnItemNode } from "./column/column-item-node";
import { ContactFormNode } from "./contact-form/contact-form-node";
import { ExpandNode } from "./expand/expand-node";
import { ImageNode } from "./image/image-node";
import { InlineMathNode } from "./inline-math/inline-math-node";
import { TabItemNode } from "./tabs/tab-item-node";
import { TabsContainerNode } from "./tabs/tabs-container-node";

export const LexicalNodes = [
  HeadingNode,
  QuoteNode,
  ListItemNode,
  ListNode,
  LinkNode,
  AutoLinkNode,
  CodeBlockNode,
  CodeHighlightNode,
  ImageNode,
  HorizontalRuleNode,
  CalloutContainerNode,
  TableNode,
  TableRowNode,
  TableCellNode,
  ColumnContainerNode,
  ColumnItemNode,
  ContactFormNode,
  ExpandNode,
  TabsContainerNode,
  TabItemNode,
  InlineMathNode,
  ButtonNode,
];
