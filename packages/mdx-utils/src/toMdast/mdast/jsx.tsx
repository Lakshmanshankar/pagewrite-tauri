import type { MdastNode, MdxJsxAttribute } from "../../types/mdast";

export const createMdxJsxNode = (
  name: string,
  children: MdastNode[],
  attributes: Record<string, unknown>,
  defaultValues: Record<string, unknown> = {},
  nodeType: "mdxJsxTextElement" | "mdxJsxFlowElement" = "mdxJsxFlowElement",
): MdastNode => {
  const attrs = Object.entries(attributes)
    .filter(([key, value]) => value !== defaultValues[key] && value != null)
    .map(
      ([attributeName, value]): MdxJsxAttribute => ({
        type: "mdxJsxAttribute",
        name: attributeName,
        value: String(value),
      }),
    );

  return {
    type: nodeType,
    name,
    attributes: attrs,
    children,
  };
};
