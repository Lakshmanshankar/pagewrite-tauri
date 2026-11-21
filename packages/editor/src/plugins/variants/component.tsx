export const CALLOUT_VARIANTS = {
  info: "info",
  warning: "warning",
  error: "error",
  success: "success",
  note: "note",
  tip: "tip",
} as const;

export const HEADING_VARIANTS = {
  blogCenter: "heading-blog-centered",
  twoColumnCenter: "two-column-centered",
} as const;

export const CODE_VARIANTS = {
  javascript: "javascript",
  typescript: "typescript",
  python: "python",
  css: "css",
  html: "html",
  json: "json",
} as const;

export const VARIANT_DISPLAY: Record<string, { name: string; icon?: string }> = {
  info: { name: "Info", icon: "i" },
  warning: { name: "Warning", icon: "!" },
  error: { name: "Error", icon: "❌" },
  success: { name: "Success", icon: "✅" },
  note: { name: "Note", icon: "📝" },
  tip: { name: "Tip", icon: "💡" },
  javascript: { name: "JavaScript" },
  typescript: { name: "TypeScript" },
  python: { name: "Python" },
  css: { name: "CSS" },
  html: { name: "HTML" },
  json: { name: "JSON" },
};

// Define which node types support variants
export const VARIANT_SUPPORTED_NODE_TYPES: Record<
  string,
  {
    name: string;
    variants: readonly string[];
  }
> = {
  "callout-container": {
    name: "Callout",
    variants: Object.values(CALLOUT_VARIANTS),
  },
  heading: {
    name: "Heading",
    variants: Object.values(HEADING_VARIANTS),
  },
  "code-block": {
    name: "Code Block",
    variants: Object.values(CODE_VARIANTS),
  },
};
