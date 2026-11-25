import { describe, expect, it } from "vitest";
import { convertToContactFormNode } from "./mdast/contact-form";
import type { SerializedContactFormNode } from "../types/serialized-lexical";

describe("ContactForm to MDAST conversion", () => {
  it("converts a node with visibleLinks to mdxJsxFlowElement", () => {
    const serializedNode: SerializedContactFormNode = {
      type: "contact-form",
      version: 1,
      visibleLinks: ["github", "linkedin"],
    };

    const mdastNode = convertToContactFormNode(serializedNode);

    expect(mdastNode).toEqual({
      type: "mdxJsxFlowElement",
      name: "ContactForm",
      attributes: [
        {
          type: "mdxJsxAttribute",
          name: "visibleLinks",
          value: "github,linkedin",
        },
      ],
      children: [],
    });
  });

  it("converts a node with no visibleLinks", () => {
    const serializedNode: SerializedContactFormNode = {
      type: "contact-form",
      version: 1,
      visibleLinks: [],
    };

    const mdastNode = convertToContactFormNode(serializedNode);

    expect(mdastNode).toEqual({
      type: "mdxJsxFlowElement",
      name: "ContactForm",
      attributes: [],
      children: [],
    });
  });
});
