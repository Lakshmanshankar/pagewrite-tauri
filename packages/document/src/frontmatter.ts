import yaml from "js-yaml";

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export interface FrontmatterResult<T = Record<string, unknown>> {
  readonly frontmatter: T;
  readonly content: string;
  readonly hasFrontmatter: boolean;
  readonly rawFrontmatter: string;
}

export function parseFrontmatter<T = Record<string, unknown>>(raw: string): FrontmatterResult<T> {
  const match = FRONTMATTER_REGEX.exec(raw);

  if (!match || match[1] === undefined) {
    return {
      frontmatter: {} as T,
      content: raw,
      hasFrontmatter: false,
      rawFrontmatter: "",
    };
  }

  const rawYaml = match[1];
  const bodyContent = raw.slice(match[0].length);

  try {
    const parsed = yaml.load(rawYaml);
    const result = typeof parsed === "object" && parsed !== null ? (parsed as T) : ({} as T);
    return {
      frontmatter: result,
      content: bodyContent,
      hasFrontmatter: true,
      rawFrontmatter: rawYaml,
    };
  } catch {
    // If YAML parsing fails, treat the whole document as body
    return {
      frontmatter: {} as T,
      content: raw,
      hasFrontmatter: false,
      rawFrontmatter: "",
    };
  }
}

export function stringifyFrontmatter(data: Record<string, unknown>): string {
  if (Object.keys(data).length === 0) return "";
  return yaml.dump(data, {
    indent: 2,
    lineWidth: -1,
    noRefs: true,
    sortKeys: false,
  });
}
