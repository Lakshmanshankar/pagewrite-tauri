import type { Root } from "mdast";
import type { MdastNode } from "../../types/mdast";
import { renderBlock } from "./blocks";

export async function convertToMDX_internal(tree: Root): Promise<string | undefined> {
  try {
    return tree.children
      .map((child) => renderBlock(child as MdastNode))
      .join("\n\n") // Markdown requires two blank lines between blocks
      .trimEnd();
  } catch (error) {
    console.error("Error converting to MDX:", error);
    return undefined;
  }
}
