import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNearestNodeFromDOMNode, $getNodeByKey, $isElementNode, type LexicalNode } from "lexical";

export function exportNodeToJSON(node: LexicalNode): any {
  const json = node.exportJSON();
  if ($isElementNode(node)) {
    (json as any).children = node.getChildren().map(exportNodeToJSON);
  }
  return json;
}

export function useLexicalClipboard() {
  const [editor] = useLexicalComposerContext();

  const copyNode = (nodeTarget: string | HTMLElement) => {
    let payload: any = null;
    editor.update(
      () => {
        const node =
          typeof nodeTarget === "string" ? $getNodeByKey(nodeTarget) : $getNearestNodeFromDOMNode(nodeTarget);
        if (node) {
          const jsonString = JSON.stringify({
            namespace: editor._config.namespace,
            nodes: [exportNodeToJSON(node)],
          });
          payload = {
            "text/plain": node.getTextContent(),
            "application/x-lexical-editor": jsonString,
          };
        }
      },
      { discrete: true },
    );

    if (payload) {
      const copyHandler = (evt: ClipboardEvent) => {
        evt.preventDefault();
        evt.clipboardData?.setData("text/plain", payload["text/plain"]);
        evt.clipboardData?.setData("application/x-lexical-editor", payload["application/x-lexical-editor"]);
      };
      document.addEventListener("copy", copyHandler, { capture: true });
      document.execCommand("copy");
      document.removeEventListener("copy", copyHandler, { capture: true });
    }
  };

  const cutNode = (nodeTarget: string | HTMLElement) => {
    let payload: any = null;
    let cutNodeKey: string | null = null;
    editor.update(
      () => {
        const node =
          typeof nodeTarget === "string" ? $getNodeByKey(nodeTarget) : $getNearestNodeFromDOMNode(nodeTarget);
        if (node) {
          const jsonString = JSON.stringify({
            namespace: editor._config.namespace,
            nodes: [exportNodeToJSON(node)],
          });
          payload = {
            "text/plain": node.getTextContent(),
            "application/x-lexical-editor": jsonString,
          };
          cutNodeKey = node.getKey();
        }
      },
      { discrete: true },
    );

    if (payload && cutNodeKey) {
      const cutHandler = (evt: ClipboardEvent) => {
        evt.preventDefault();
        evt.clipboardData?.setData("text/plain", payload["text/plain"]);
        evt.clipboardData?.setData("application/x-lexical-editor", payload["application/x-lexical-editor"]);
      };
      document.addEventListener("cut", cutHandler, { capture: true });
      document.execCommand("cut");
      document.removeEventListener("cut", cutHandler, { capture: true });

      editor.update(() => {
        const nodeToRemove = $getNodeByKey(cutNodeKey!);
        nodeToRemove?.remove();
      });
    }
  };

  return { copyNode, cutNode };
}
