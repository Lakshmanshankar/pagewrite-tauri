import type { ReactNode } from "react";
import { createCommand, type ElementNode, type LexicalCommand, type LexicalEditor } from "lexical";

export type OpenElementPopoverPayload = {
  nodeKey: string;
  nodeType: string;
  anchorRect: DOMRect;
};

export const OPEN_ELEMENT_POPOVER_COMMAND: LexicalCommand<OpenElementPopoverPayload> =
  createCommand("OPEN_ELEMENT_POPOVER_COMMAND");

export type ElementPopoverRenderProps = {
  nodeKey: string;
  editor: LexicalEditor;
  close: () => void;
};

export type ElementPopoverConfig<T extends ElementNode = ElementNode> = {
  nodeType: string;
  isNode: (node: ElementNode) => node is T;
  renderContent: (props: ElementPopoverRenderProps) => ReactNode;
  contentClassName?: string;
  type?: "popover" | "dropdown";
};
