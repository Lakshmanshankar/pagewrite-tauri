# Pagewrite

> AI-native, Markdown/MDX-first note-taking and knowledge management desktop application.

Pagewrite combines the speed, security, and local ownership of plain text files with native desktop capabilities (Tauri 2 + Rust) and a modern, extensible web frontend (React 18, Lexical, Tailwind CSS, Radix UI, TanStack Query, and Zustand).

---

## 1. Technology Stack

- **Desktop Framework**: [Tauri 2](https://v2.tauri.app/)
- **Native Backend**: Rust (modular commands, workspace canonicalization, path security boundaries)
- **Frontend Framework**: React 18 (Strict Mode)
- **Language**: TypeScript 5.7+ (strict mode enabled across all packages)
- **State Management**:
  - Client / UI State: [Zustand](https://zustand-demo.pmnd.rs/) (Workspace, Editor UI, Collections, Layout)
  - Asynchronous / Server State: [TanStack Query v5](https://tanstack.com/query/latest)
  - Document Editing State: [Lexical](https://lexical.dev/) native editor state
- **Styling & Components**: [Tailwind CSS](https://tailwindcss.com/) + [Radix UI](https://www.radix-ui.com/) primitives
- **Validation**: [Zod](https://zod.dev/) for runtime schema and frontmatter verification
- **Monorepo Tools**: [pnpm workspaces](https://pnpm.io/workspaces) + [Turborepo](https://turbo.build/repo)
- **Testing**: [Vitest](https://vitest.dev/)

---

## 2. Monorepo Architecture

The workspace is organized into focused, decoupled packages and applications under the `@pagewrite/` namespace:

```text
pagewrite/
├── apps/
│   └── desktop/                 # Tauri 2 + React desktop application shell (@pagewrite/desktop)
│       ├── src/
│       │   ├── app/             # Application shell, layout coordination, main entry
│       │   ├── features/        # Feature-based organization
│       │   │   ├── workspace/   # Workspace selector, file tree, layout store
│       │   │   ├── editor/      # Document tabs, editor container, editor UI store
│       │   │   ├── collections/ # Schema explorer, collection views, collection store
│       │   │   └── queries/     # Query viewer, query execution, query store
│       │   ├── components/      # Resizable sidebar, status bar, shortcut dialog, theme toggle
│       │   ├── hooks/           # useWorkspace, useDocument, useKeyboardShortcuts
│       │   ├── providers/       # PlatformProvider, QueryClientProvider, ThemeProvider
│       │   └── main.tsx
│       ├── src-tauri/           # Rust Tauri 2 native backend
│       │   ├── src/
│       │   │   ├── commands/    # Modular Tauri commands (workspace, document)
│       │   │   ├── error.rs     # Structured command error types
│       │   │   ├── models.rs    # Rust serializable data contracts
│       │   │   ├── state.rs     # AppState and path boundary validation
│       │   │   ├── lib.rs       # Tauri builder, plugins, and command dispatch
│       │   │   └── main.rs      # Native entry point
│       │   ├── capabilities/    # Tauri 2 security capabilities (dialog, opener, core)
│       │   ├── Cargo.toml
│       │   └── tauri.conf.json
│       ├── index.html
│       ├── vite.config.ts
│       └── package.json
│
├── packages/
│   ├── core/                    # @pagewrite/core: Primitives, IDs, Result, errors, path utilities
│   ├── platform/                # @pagewrite/platform: IFileSystem, IWorkspace, desktop & browser adapters
│   ├── document/                # @pagewrite/document: Frontmatter parser/serializer, headings, outline
│   ├── collections/             # @pagewrite/collections: Zod schemas, validation, filtering, sorting
│   ├── query/                   # @pagewrite/query: Query definitions, in-memory engine, view configs
│   ├── editor/                  # @pagewrite/editor: Lexical composer, theme, plugins, markdown transforms
│   └── ui/                      # @pagewrite/ui: Radix UI primitives, Button, Dialog, Tabs, Tailwind preset
│
├── pnpm-workspace.yaml          # Monorepo workspace configuration
├── turbo.json                   # Turborepo task pipeline
├── package.json                 # Monorepo root scripts & dev dependencies
├── tsconfig.base.json           # Shared strict TypeScript base config
└── README.md
```

---

## 3. Architectural Boundaries

- **`@pagewrite/core`**: Zero external runtime dependencies. Shared TypeScript types, error models (`WorkspaceNotFoundError`, `PathOutOfBoundsError`, `ValidationError`), Result pattern helpers (`ok`, `err`), and cross-platform path helpers (`normalizePath`, `isPathInside`).
- **`@pagewrite/platform`**: Abstraction layer between frontend and OS capabilities. Exposes `IFileSystem`, `IWorkspaceManager`, `IDialogService`, and `IPlatformCapabilities`. Provides:
  - `DesktopPlatform`: Tauri 2 backend commands (`invoke`) and native plugins.
  - `BrowserPlatform`: Full virtual in-memory filesystem allowing the entire UI to run standalone in standard browsers without Tauri.
  - Editor and domain packages **never** import Tauri APIs directly.
- **`@pagewrite/document`**: Pure TypeScript MDX/Markdown manipulation. Parses and serializes YAML frontmatter, extracts headings for document outlines, and computes summary statistics (word count, reading time).
- **`@pagewrite/collections`**: Governs structured note folders with schemas. Converts field definitions (string, number, boolean, date, tags, select) into dynamic Zod validators and provides filtering/sorting engines.
- **`@pagewrite/query`**: Query definitions (`select`, `where`, `orderBy`, `limit`, `offset`) and result models with an in-memory execution engine and table/board view configurations.
- **`@pagewrite/editor`**: Encapsulates Lexical editor state and plugins. Does not duplicate Lexical state in Zustand.
- **`@pagewrite/ui`**: Shared design system with Radix UI primitives and Tailwind CSS styling.
- **`apps/desktop`**: Orchestration shell uniting features, routing, stores, and native integration.

---

## 4. Native Security & Rust Path Boundary Checks

The Rust backend in `apps/desktop/src-tauri` enforces strict workspace boundaries:

- Any requested document path must be canonicalized and confirmed to reside strictly within the active workspace root (`starts_with(&canonical_root)`).
- Path traversal sequences (`../`, absolute symlink escapes) outside the workspace root are rejected with `PathOutOfBoundsError`.
- File access is strictly compartmentalized to authorized workspace folders.

---

## 5. Development & Scripts

All commands work directly from the repository root:

```bash
# 1. Install all monorepo dependencies
pnpm install

# 2. Run the desktop application with Tauri 2
pnpm dev

# 3. Run the application in browser mode (no Tauri required)
pnpm dev:web

# 4. Build all frontend packages and web assets
pnpm build

# 5. Build native desktop binary (optimized production release)
pnpm build:binary

# 6. Launch the built release desktop binary
pnpm start:desktop

# 7. Type-check all packages with strict TypeScript
pnpm typecheck

# 8. Linting, Formatting, and Code Quality with Biome
pnpm lint        # Run Biome linter across the repository
pnpm lint:fix    # Apply safe Biome lint fixes
pnpm format      # Check code formatting with Biome
pnpm format:fix  # Apply Biome formatting
pnpm check       # Run full Biome check (linter + formatter + organizeImports)
pnpm check:fix   # Auto-fix linting, formatting, and imports

# 9. Run unit test suites across all packages
pnpm test
```

---

## 6. Keyboard Shortcuts

| Shortcut               | Action                                |
| ---------------------- | ------------------------------------- |
| `Ctrl / ⌘ + S`         | Save active document                  |
| `Ctrl / ⌘ + O`         | Select and open workspace folder      |
| `Ctrl / ⌘ + Shift + N` | Create new note in current workspace  |
| `Ctrl / ⌘ + B`         | Toggle sidebar collapse / expand      |
| `Ctrl / ⌘ + W`         | Close active document tab             |
| `Ctrl / ⌘ + /`         | Display keyboard shortcuts cheatsheet |
