import { defineExtension } from "lexical";
import Prism from "prismjs";
import { LexicalNodes } from "../nodes";
import { theme } from "./theme";
import "prismjs/components/prism-javascript";
import { expandExtension } from "../nodes/expand/expand-extension";
import { tabsExtension } from "../nodes/tabs/tabs-extension";

(window as any).Prism = Prism;

// biome-ignore lint/suspicious/noExplicitAny: allow explicit any for error handling
function onError(error: any): void {
  console.error(error);
}

export const appExtension = defineExtension({
  name: "Inferno/Editor",
  namespace: "MDX Editor",
  dependencies: [expandExtension, tabsExtension],
  nodes: () => LexicalNodes,
  theme,
  onError,
});
