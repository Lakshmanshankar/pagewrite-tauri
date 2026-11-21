import { describe, expect, it } from "vitest";
import { theme } from "../config/theme.js";
import { LexicalNodes } from "../nodes/index.js";

describe("Editor Package", () => {
  it("exports editor theme with headings and lists", () => {
    expect(theme.heading).toBeDefined();
    expect(theme.list).toBeDefined();
    expect(theme.paragraph).toBeDefined();
  });

  it("exports default Lexical nodes", () => {
    expect(LexicalNodes.length).toBeGreaterThan(0);
  });
});
