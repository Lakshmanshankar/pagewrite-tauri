import { describe, expect, it } from "vitest";
import { BrowserFileSystem, createBrowserPlatform } from "../browser.js";

describe("BrowserPlatform", () => {
  it("initializes virtual files correctly", async () => {
    const fs = new BrowserFileSystem();
    const content = await fs.readFile("/demo-workspace/Welcome.md");
    expect(content).toContain("Welcome to Pagewrite");
  });

  it("creates, reads, and deletes files", async () => {
    const fs = new BrowserFileSystem();
    await fs.createFile("/demo-workspace/test.md", "# Test Document");
    expect(await fs.exists("/demo-workspace/test.md")).toBe(true);

    const read = await fs.readFile("/demo-workspace/test.md");
    expect(read).toBe("# Test Document");

    await fs.deleteFile("/demo-workspace/test.md");
    expect(await fs.exists("/demo-workspace/test.md")).toBe(false);
  });

  it("lists directories accurately", async () => {
    const platform = createBrowserPlatform();
    const files = await platform.workspace.listDocuments("/demo-workspace");
    expect(files.length).toBeGreaterThan(0);
    const names = files.map((f) => f.name);
    expect(names).toContain("Welcome.md");
    expect(names).toContain("notes");
  });
});
