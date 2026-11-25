import { describe, expect, it } from "vitest";
import { convertToLexical } from "./index";

describe("MDX to Lexical ContactForm conversion", () => {
  it("parses ContactForm component with visibleLinks", () => {
    const mdx = `<ContactForm visibleLinks="github,linkedin" />`;

    const result = convertToLexical(mdx);

    expect(result.root.children).toEqual([
      {
        type: "contact-form",
        version: 1,
        visibleLinks: ["github", "linkedin"],
      },
    ]);
  });

  it("parses ContactForm component with no visibleLinks", () => {
    const mdx = `<ContactForm />`;

    const result = convertToLexical(mdx);

    expect(result.root.children).toEqual([
      {
        type: "contact-form",
        version: 1,
        visibleLinks: [],
      },
    ]);
  });
});
