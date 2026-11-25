import { describe, expect, it } from "vitest";
import { convertToLexical } from "./index";

describe("convertToLexical list parsing", () => {
  it("parses markdown task lists as lexical check lists", () => {
    const mdx = `- [ ] By Carrots
- [x] Potatoe
- [ ] Test,,,

<Spacer />`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            direction: null,
            format: "",
            indent: 0,
            type: "list",
            listType: "check",
            start: 1,
            tag: "ul",
            version: 1,
            children: [
              {
                checked: false,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "By Carrots",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 1,
                version: 1,
              },
              {
                checked: true,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "Potatoe",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 1,
                version: 1,
              },
              {
                checked: false,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "Test,,,",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 1,
                version: 1,
              },
            ],
          },
          {
            children: [],
            direction: null,
            format: "",
            indent: 0,
            textFormat: 0,
            textStyle: "",
            type: "paragraph",
            version: 1,
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });

  it("keeps nested ordered markdown lists inside the preceding list item", () => {
    const mdx = `1. sddsds
2. dsdsds
   1. sdsd
   2. sd
3. dsds
4. sddsds`;

    expect(convertToLexical(mdx)).toEqual({
      root: {
        children: [
          {
            direction: null,
            format: "",
            indent: 0,
            type: "list",
            listType: "number",
            start: 1,
            tag: "ol",
            version: 1,
            children: [
              {
                checked: false,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "sddsds",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 1,
                version: 1,
              },
              {
                checked: false,
                type: "listitem",
                value: 2,
                version: 1,
                direction: null,
                format: "",
                indent: 0,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "dsdsds",
                    type: "text",
                    version: 1,
                  },
                ],
              },
              {
                checked: false,
                children: [
                  {
                    direction: null,
                    format: "",
                    indent: 0,
                    type: "list",
                    listType: "number",
                    start: 1,
                    tag: "ol",
                    version: 1,
                    children: [
                      {
                        checked: false,
                        children: [
                          {
                            detail: 0,
                            format: 0,
                            mode: "normal",
                            style: "",
                            text: "sdsd",
                            type: "text",
                            version: 1,
                          },
                        ],
                        direction: null,
                        format: "",
                        indent: 0,
                        type: "listitem",
                        value: 1,
                        version: 1,
                      },
                      {
                        checked: false,
                        children: [
                          {
                            detail: 0,
                            format: 0,
                            mode: "normal",
                            style: "",
                            text: "sd",
                            type: "text",
                            version: 1,
                          },
                        ],
                        direction: null,
                        format: "",
                        indent: 0,
                        type: "listitem",
                        value: 2,
                        version: 1,
                      },
                    ],
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 3,
                version: 1,
              },
              {
                checked: false,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "dsds",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 3,
                version: 1,
              },
              {
                checked: false,
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: "sddsds",
                    type: "text",
                    version: 1,
                  },
                ],
                direction: null,
                format: "",
                indent: 0,
                type: "listitem",
                value: 4,
                version: 1,
              },
            ],
          },
        ],
        direction: null,
        format: "",
        indent: 0,
        type: "root",
        version: 1,
      },
    });
  });
});
