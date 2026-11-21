import { describe, expect, it } from "vitest";
import { DEFAULT_NODES } from "../nodes.js";
import { defaultEditorTheme } from "../theme.js";

describe("Editor Package", () => {
  it("exports editor theme with headings and lists", () => {
    expect(defaultEditorTheme.heading).toBeDefined();
    expect(defaultEditorTheme.list).toBeDefined();
    expect(defaultEditorTheme.paragraph).toBeDefined();
  });

  it("exports default Lexical nodes", () => {
    expect(DEFAULT_NODES.length).toBeGreaterThan(0);
  });
});
