import { slugify } from "@pagewrite/core";
import { parseFrontmatter } from "./frontmatter.js";
import type { DocumentHeading, DocumentSummary, ParsedDocument } from "./types.js";

const HEADING_REGEX = /^(#{1,6})\s+(.+)$/gm;

export function extractHeadings(content: string): readonly DocumentHeading[] {
  const headings: DocumentHeading[] = [];
  let match: RegExpExecArray | null;

  // Reset regex state
  HEADING_REGEX.lastIndex = 0;

  while ((match = HEADING_REGEX.exec(content)) !== null) {
    const hashes = match[1];
    const text = match[2];
    if (hashes && text) {
      headings.push({
        level: hashes.length,
        text: text.trim(),
        slug: slugify(text.trim()),
      });
    }
  }

  return headings;
}

export function calculateSummary(content: string): DocumentSummary {
  const characters = content.length;
  const lines = content.split(/\r?\n/).length;
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const readingTimeMinutes = Math.max(1, Math.ceil(words / 200));

  return {
    wordCount: words,
    characterCount: characters,
    readingTimeMinutes,
    lineCount: lines,
  };
}

export function parseDocument<TFrontmatter = Record<string, unknown>>(
  rawContent: string,
): ParsedDocument<TFrontmatter> {
  const { frontmatter, content, hasFrontmatter } = parseFrontmatter<TFrontmatter>(rawContent);
  const headings = extractHeadings(content);
  const summary = calculateSummary(content);

  return {
    frontmatter,
    content,
    raw: rawContent,
    headings,
    summary,
    hasFrontmatter,
  };
}
