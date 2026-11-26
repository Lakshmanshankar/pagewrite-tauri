# ToLexical Flow

This folder converts `MDX string -> MDAST -> Lexical JSON`.

Public entrypoint:

- `src/toLexical/index.ts`

Main internal entrypoint:

- `src/toLexical/parse/index.ts`

## High-Level Flow

1. `convertToLexical(mdx)` in `index.ts`
2. `mdxToMdast(mdx)` in `utils.ts`
3. `convertMdastToLexical(root)` in `parse/index.ts`
4. Walk top-level block nodes
5. For block nodes, either:
   - parse native mdast block nodes directly
   - or fall back to `mdxJsxFlowElement` handling
6. When a block contains inline content, use the inline walker from `parse/inline-node.ts`
7. Return serialized Lexical root JSON

## Parse Folder Layout

- `index.ts`: top-level block walk and block dispatch
- `inline-node.ts`: inline node walker and inline JSX handling
- `paragraph.ts`: shared paragraph parsing for mdast `paragraph` and JSX/HTML `<p>`
- `list.ts`: list and list item parsing
- `heading.ts`: heading creation
- `code-block.ts`: code block creation
- `image.ts`: image node creation
- `utils.ts`: shared attribute parsing and block decoration parsing
- `types.ts`: shared parser types

## Current Runtime Flow

`parse/index.ts` is intentionally top-down:

1. Create the inline walker via `createInlineWalker()`
2. Walk block children with `walkBlockChildren`
3. Parse JSX flow blocks with `walkJsxFlowNode`
4. Parse standard mdast blocks with `walkBlockNode`
5. Build the Lexical root object in `convertMdastToLexical`

The normal decision tree is:

1. `walkBlockNode`
2. If standard mdast block, parse directly
3. If `mdxJsxFlowElement`, go through `walkJsxFlowNode`
4. If the block needs inline content, call the inline walker
5. Inside the inline walker:
   - parse native inline mdast nodes first
   - then handle supported `mdxJsxTextElement` cases

## Paragraph Handling

Paragraphs are special because both of these must work:

- native mdast `paragraph`
- HTML/MDX `<p>` represented as `mdxJsxTextElement`

That logic is centralized in `parse/paragraph.ts`.

`parseParagraphNode(...)` handles:

- plain mdast paragraphs
- paragraphs whose only child is a JSX `<p>`

`parseHtmlParagraphElement(...)` handles:

- direct JSX/HTML paragraph elements

This keeps paragraph decoration parsing in one place.

## Attributes And Decoration

Shared helpers live in `parse/utils.ts`.

Use:

- `parseAttributes(...)` for JSX attributes
- `parseBlockDecoration(...)` for paragraph/quote/heading style metadata like `format` and `indent`

If a node needs class-based alignment or indent parsing, it should use `parseBlockDecoration(...)`.

## Adding Support For A New Node

First decide whether the new node is:

- a block node
- an inline node
- a JSX/HTML wrapper of an existing block or inline node

### If It Is A New Block Node

Examples:

- heading-like node
- quote-like node
- list-like node
- code-like node
- callout-like node
- custom `mdxJsxFlowElement`

Changes usually required:

1. Add or update the mdast type in `src/types/mdast.ts` if needed
2. Add or update the serialized Lexical type in `src/types/serialized-lexical.ts` if needed
3. Create a dedicated parser file under `src/toLexical/parse/` if the logic is substantial
4. Register the node in `walkBlockNode(...)` in `parse/index.ts`
5. If the node can also appear as `mdxJsxFlowElement`, register it in `walkJsxFlowNode(...)`
6. If the node contains inline children, call the inline walker
7. Add tests in `src/toLexical/index.spec.ts` or a new focused spec

Good rule:

- if parsing is more than a few lines, make a dedicated file like `list.ts`, `heading.ts`, or `code-block.ts`

### If It Is A New Inline Node

Examples:

- new text formatting
- inline image-like node
- inline custom JSX wrapper
- new native mdast inline type

Changes usually required:

1. Add or update the mdast type in `src/types/mdast.ts` if needed
2. Add or update the serialized Lexical type in `src/types/serialized-lexical.ts` if needed
3. Add parsing in `createInlineWalker()` inside `parse/inline-node.ts`
4. If the node is JSX-based, add handling in the inline JSX switch
5. If it creates a reusable Lexical node shape, consider a dedicated helper file like `image.ts`
6. Add tests for mixed inline formatting and nesting

Good rule:

- keep native inline mdast handling separate from JSX inline handling

### If It Is Only A JSX Wrapper

Examples:

- `<p>`
- `<u>`
- `<mark>`
- future custom wrapper components

Decide whether it maps to:

- an existing block parser
- an existing inline parser
- a brand new node

Then:

1. Parse attributes with `parseAttributes(...)`
2. If block styling is involved, parse decoration with `parseBlockDecoration(...)`
3. Delegate to the existing block/inline parser when possible
4. Only create a new node type if it represents genuinely new editor data

## When To Create A New File

Create a dedicated file when:

- the parser has node-specific branching
- the node has reusable creation logic
- the node has special attributes or defaults
- the node is likely to grow independently

Current examples:

- image creation in `image.ts`
- code block creation in `code-block.ts`
- list parsing in `list.ts`

## Minimum Checklist For New Support

1. Update mdast types if needed
2. Update serialized Lexical types if needed
3. Add parser logic in the right place:
   - `parse/index.ts` for block dispatch
   - `parse/inline-node.ts` for inline dispatch
   - dedicated file for node-specific parsing
4. Reuse `parseAttributes(...)` and `parseBlockDecoration(...)` instead of duplicating parsing
5. Add or update tests
6. Run:
   - `pnpm --filter @inferno/mdx-utils exec tsc --noEmit`
   - `pnpm --filter @inferno/mdx-utils test`

## Current Supported Shapes

Top-level and block-level support currently includes:

- paragraph
- heading
- blockquote
- list
- listItem
- code
- thematicBreak
- `mdxJsxFlowElement` variants like `Spacer`, `Paragraph`, `Quote`, `Heading`, `List`, `ListItem`, `Code`, `HorizontalRule`, `Divider`

Inline support currently includes:

- text
- inlineCode
- break
- strong
- emphasis
- delete
- link
- image
- supported JSX wrappers like `Image`, `u`, `mark`, `del`, `strong`, `b`, `em`, `i`, `code`, `br`, `p`
