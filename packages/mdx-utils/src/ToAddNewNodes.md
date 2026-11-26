# To Add New Nodes

This package has 2 main directions:

1. Lexical JSON -> MDAST
2. MDAST -> MDX

The main public entrypoints are:

- `src/toMdast/index.tsx`
- `src/toLexical/index.ts`

## Lexical -> MDAST

When adding a new Lexical node, usually do this first:

1. Define or update the serialized node type in [src/types/serialized-lexical.ts](./src/types/serialized-lexical.ts)
2. Add the Lexical-to-MDAST conversion logic in `src/toMdast/mdast/`
3. Register that node in [src/toMdast/mdast/parser.tsx](./src/toMdast/mdast/parser.tsx)
4. Wire it into [src/toMdast/index.tsx](./src/toMdast/index.tsx) if it is a top-level node
5. Add tests in:
   - [src/toMdast/mdast-conversion.spec.ts](./src/toMdast/mdast-conversion.spec.ts)
   - or a new focused spec file if the node deserves its own coverage

### Where to put conversion code

Use small files by node type under `src/toMdast/mdast/`.

Examples:

- `paragraph.tsx`
- `heading.tsx`
- `list.tsx`
- `code.tsx`
- `image.tsx`
- `callout.tsx`
- `text.tsx`

If the node is an inline/text concern, add it near `text.tsx` or `link.tsx`.
If the node is a block/decorator concern, add a dedicated file.

## MDAST -> MDX

After the MDAST node exists, decide how it should serialize to MDX:

1. Markdown output when the node can be represented cleanly in markdown
2. HTML/JSX output when markdown cannot represent it safely

The MDX serializer lives in `src/toMdast/mdx/`.

Main files:

- [src/toMdast/mdx/inline.tsx](./src/toMdast/mdx/inline.tsx): inline markdown/html rendering
- [src/toMdast/mdx/blocks.tsx](./src/toMdast/mdx/blocks.tsx): block rendering and `renderBlock`
- [src/toMdast/mdx/shared.tsx](./src/toMdast/mdx/shared.tsx): escaping and shared helpers
- [src/toMdast/mdx/index.tsx](./src/toMdast/mdx/index.tsx): final tree-to-string conversion

## Rule of thumb

For a new node:

1. Add serialized Lexical type
2. Add MDAST conversion function
3. Register parser/dispatcher
4. Add MDX rendering in `renderBlock` or inline renderers
5. Prefer markdown output first
6. Fall back to HTML/JSX only when markdown is not enough
7. Add tests for both:
   - Lexical -> MDAST
   - MDAST -> MDX

## Tests

Current test split:

- [src/toMdast/mdast-conversion.spec.ts](./src/toMdast/mdast-conversion.spec.ts): Lexical -> MDAST
- [src/toMdast/mdx-heading-paragraph.spec.ts](./src/toMdast/mdx-heading-paragraph.spec.ts): heading/paragraph MDX output
- [src/toMdast/mdx-list-code.spec.ts](./src/toMdast/mdx-list-code.spec.ts): list/code MDX output

If a new node is substantial, create a new focused spec file instead of growing a mixed one.
