import { describe, expect, it } from "vitest";
import { parseDocument } from "../parser.js";
import { serializeDocument } from "../serializer.js";

describe("Document Package", () => {
  it("parses documents with frontmatter correctly", () => {
    const raw = `---
title: Getting Started
tags:
  - guide
  - intro
status: active
---

# Introduction

Welcome to Pagewrite.

## Architecture

Here is the design.
`;

    const parsed = parseDocument<{ title: string; tags: string[]; status: string }>(raw);
    expect(parsed.hasFrontmatter).toBe(true);
    expect(parsed.frontmatter.title).toBe("Getting Started");
    expect(parsed.frontmatter.tags).toEqual(["guide", "intro"]);
    expect(parsed.frontmatter.status).toBe("active");

    expect(parsed.headings).toHaveLength(2);
    expect(parsed.headings[0]?.text).toBe("Introduction");
    expect(parsed.headings[0]?.level).toBe(1);
    expect(parsed.headings[1]?.text).toBe("Architecture");
    expect(parsed.headings[1]?.level).toBe(2);

    expect(parsed.summary.wordCount).toBeGreaterThan(5);
  });

  it("handles markdown without frontmatter", () => {
    const raw = `# Plain Note\n\nJust markdown body.`;
    const parsed = parseDocument(raw);
    expect(parsed.hasFrontmatter).toBe(false);
    expect(parsed.frontmatter).toEqual({});
    expect(parsed.content).toBe(raw);
    expect(parsed.headings).toHaveLength(1);
    expect(parsed.headings[0]?.text).toBe("Plain Note");
  });

  it("serializes frontmatter and body cleanly", () => {
    const serialized = serializeDocument({ title: "Test Note", draft: false }, "# Content\n\nSome body text.");
    expect(serialized).toContain("---");
    expect(serialized).toContain("title: Test Note");
    expect(serialized).toContain("# Content");
  });
});
