import { stringifyFrontmatter } from "./frontmatter.js";

export function serializeDocument(frontmatter: Record<string, unknown> | undefined, bodyContent: string): string {
  const cleanBody = bodyContent.startsWith("\n") ? bodyContent.slice(1) : bodyContent;

  if (!frontmatter || Object.keys(frontmatter).length === 0) {
    return cleanBody;
  }

  const yamlStr = stringifyFrontmatter(frontmatter).trim();
  return `---\n${yamlStr}\n---\n\n${cleanBody}`;
}
