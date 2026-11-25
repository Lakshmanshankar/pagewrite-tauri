import type { Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import remarkMath from "remark-math";
import { unified } from "unified";

export function mdxToMdast(mdx: string): Root {
  return unified().use(remarkParse).use(remarkMdx).use(remarkGfm).use(remarkMath).parse(mdx) as Root;
}
