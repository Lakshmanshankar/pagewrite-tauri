import { describe, expect, it } from "vitest";
import { getBaseName, getExtension, isPathInside, normalizePath, slugify } from "../path.js";

describe("path utilities", () => {
  it("normalizes paths correctly", () => {
    expect(normalizePath("/foo/bar/../baz")).toBe("/foo/baz");
    expect(normalizePath("foo\\bar\\test.md")).toBe("foo/bar/test.md");
    expect(normalizePath("/a/./b/../../c")).toBe("/c");
  });

  it("checks path containment correctly", () => {
    expect(isPathInside("/workspace/notes/idea.md", "/workspace")).toBe(true);
    expect(isPathInside("/workspace/notes", "/workspace")).toBe(true);
    expect(isPathInside("/workspace", "/workspace")).toBe(true);
    expect(isPathInside("/workspace-other/file.md", "/workspace")).toBe(false);
    expect(isPathInside("/etc/passwd", "/workspace")).toBe(false);
  });

  it("extracts extension and base name", () => {
    expect(getExtension("/path/to/doc.mdx")).toBe("mdx");
    expect(getExtension("archive.tar.gz")).toBe("gz");
    expect(getExtension(".gitignore")).toBe("");
    expect(getBaseName("/path/to/file.txt")).toBe("file.txt");
  });

  it("slugifies titles into valid filenames", () => {
    expect(slugify("Hello World!")).toBe("hello-world");
    expect(slugify("  My First Note (2026)  ")).toBe("my-first-note-2026");
  });
});
