import { convertMdastToLexical } from "./parse";
import type { MDASTRootNode } from "./types";
import { mdxToMdast } from "./utils";

const COMMENT_RE = /^([ \t]*)<!--\s*(col-widths:\s*[\d.,\s]+?)\s*-->([ \t]*)$/;
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})/;
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/;

export function normalizeTableWidthComments(md: string): string {
  // Fast path: if markdown contains no column widths comment, bypass parsing
  if (!md.includes("col-widths")) {
    return md;
  }

  const lines = md.split(/\r?\n/);
  const out: string[] = [];

  let fenceChar: string | null = null;
  let fenceLen = 0;

  for (const line of lines) {
    // Inside a fenced code block
    if (fenceChar !== null) {
      const closeMatch = line.match(FENCE_CLOSE_RE);
      const closeCapture = closeMatch?.[1];
      if (closeCapture && closeCapture[0] === fenceChar && closeCapture.length >= fenceLen) {
        fenceChar = null;
        fenceLen = 0;
      }
      out.push(line);
      continue;
    }

    // Check for start of a fenced code block
    const openMatch = line.match(FENCE_OPEN_RE);
    const openCapture = openMatch?.[1];
    if (openCapture) {
      fenceChar = openCapture[0] ?? null;
      fenceLen = openCapture.length;
      out.push(line);
      continue;
    }

    const m = line.match(COMMENT_RE);
    if (m && m[1] !== undefined && m[2] !== undefined && m[3] !== undefined) {
      out.push(`${m[1]}{/* ${m[2]} */}${m[3]}`);
      continue;
    }

    out.push(line);
  }

  return out.join("\n");
}

export const convertToLexical = (mdx: string) => {
  const prepared = normalizeTableWidthComments(mdx);
  return convertMdastToLexical(mdxToMdast(prepared) as MDASTRootNode);
};

export { convertMdastToLexical };
