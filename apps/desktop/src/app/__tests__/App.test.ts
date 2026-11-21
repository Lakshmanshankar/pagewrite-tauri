import { describe, expect, it } from "vitest";
import { useEditorUIStore } from "../../features/editor/editor-ui-store.js";
import { useLayoutStore } from "../../features/workspace/layout-store.js";

describe("Desktop App State", () => {
  it("toggles sidebar state in layout store", () => {
    const { sidebarOpen, toggleSidebar } = useLayoutStore.getState();
    expect(sidebarOpen).toBe(true);

    toggleSidebar();
    expect(useLayoutStore.getState().sidebarOpen).toBe(false);

    toggleSidebar();
    expect(useLayoutStore.getState().sidebarOpen).toBe(true);
  });

  it("manages document tabs in editor UI store", () => {
    const { openTab, closeTab } = useEditorUIStore.getState();
    openTab({ path: "/notes/test.md", title: "test.md" });

    expect(useEditorUIStore.getState().openTabs).toHaveLength(1);
    expect(useEditorUIStore.getState().activeTabPath).toBe("/notes/test.md");

    closeTab("/notes/test.md");
    expect(useEditorUIStore.getState().openTabs).toHaveLength(0);
  });
});
