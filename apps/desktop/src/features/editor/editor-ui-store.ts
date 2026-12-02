import type { ViewMode } from "@pagewrite/core";
import { create } from "zustand";

export interface EditorTab {
  readonly path: string;
  readonly title: string;
  readonly isDirty: boolean;
}

interface EditorUIState {
  openTabs: readonly EditorTab[];
  activeTabPath: string | null;
  viewMode: ViewMode;
  isSaving: boolean;
  lastSavedAt: number | null;

  openTab: (tab: { path: string; title: string }) => void;
  closeTab: (path: string) => void;
  renameTabPath: (oldPath: string, newPath: string) => void;
  setActiveTab: (path: string) => void;
  setTabDirty: (path: string, isDirty: boolean) => void;
  setViewMode: (mode: ViewMode) => void;
  setIsSaving: (isSaving: boolean) => void;
  setLastSavedAt: (timestamp: number) => void;
}

export const useEditorUIStore = create<EditorUIState>((set) => ({
  openTabs: [],
  activeTabPath: null,
  viewMode: "editor",
  isSaving: false,
  lastSavedAt: null,

  openTab: ({ path, title }) =>
    set((state) => {
      const exists = state.openTabs.some((t) => t.path === path);
      const newTabs = exists ? state.openTabs : [...state.openTabs, { path, title, isDirty: false }];
      return {
        openTabs: newTabs,
        activeTabPath: path,
      };
    }),

  closeTab: (path) =>
    set((state) => {
      const remaining = state.openTabs.filter((t) => t.path !== path);
      let nextActive = state.activeTabPath;
      if (state.activeTabPath === path) {
        nextActive = remaining.length > 0 ? (remaining[remaining.length - 1]?.path ?? null) : null;
      }
      return {
        openTabs: remaining,
        activeTabPath: nextActive,
      };
    }),

  setActiveTab: (path) => set({ activeTabPath: path }),

  renameTabPath: (oldPath, newPath) =>
    set((state) => {
      const folderPrefix = `${oldPath}/`;
      const remap = (p: string) => {
        if (p === oldPath) return newPath;
        if (p.startsWith(folderPrefix)) return `${newPath}/${p.slice(folderPrefix.length)}`;
        return p;
      };
      return {
        openTabs: state.openTabs.map((t) => ({ ...t, path: remap(t.path) })),
        activeTabPath: state.activeTabPath ? remap(state.activeTabPath) : null,
      };
    }),

  setTabDirty: (path, isDirty) =>
    set((state) => ({
      openTabs: state.openTabs.map((t) => (t.path === path ? { ...t, isDirty } : t)),
    })),

  setViewMode: (viewMode) => set({ viewMode }),
  setIsSaving: (isSaving) => set({ isSaving }),
  setLastSavedAt: (lastSavedAt) => set({ lastSavedAt }),
}));
