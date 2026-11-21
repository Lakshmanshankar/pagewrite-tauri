export interface DocumentHeading {
  readonly level: number;
  readonly text: string;
  readonly slug: string;
}

export interface DocumentSummary {
  readonly wordCount: number;
  readonly characterCount: number;
  readonly readingTimeMinutes: number;
  readonly lineCount: number;
}

export interface ParsedDocument<TFrontmatter = Record<string, unknown>> {
  readonly frontmatter: TFrontmatter;
  readonly content: string;
  readonly raw: string;
  readonly headings: readonly DocumentHeading[];
  readonly summary: DocumentSummary;
  readonly hasFrontmatter: boolean;
}
