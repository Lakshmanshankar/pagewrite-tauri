import type { ElementNode } from "lexical";
import { calloutElementPopoverConfig } from "../callout/plugin";
import { codeBlockElementPopoverConfig } from "../code-block/plugin";
import { columnElementPopoverConfig } from "../column/plugin";
import { expandElementPopoverConfig } from "../../nodes/expand/expand-popover";
import { tabItemElementPopoverConfig } from "../../nodes/tabs/tab-item-popover";
import { tabsContainerElementPopoverConfig } from "../../nodes/tabs/tabs-container-popover";
import type { ElementPopoverConfig } from "./types";

export const ELEMENT_POPOVER_CONFIGS: ElementPopoverConfig[] = [
  calloutElementPopoverConfig,
  codeBlockElementPopoverConfig,
  columnElementPopoverConfig,
  expandElementPopoverConfig,
  tabItemElementPopoverConfig,
  tabsContainerElementPopoverConfig,
];

export function getElementPopoverConfig(node: ElementNode): ElementPopoverConfig | null {
  for (const config of ELEMENT_POPOVER_CONFIGS) {
    if (config.nodeType === node.getType() && config.isNode(node)) {
      return config;
    }
  }

  return null;
}
