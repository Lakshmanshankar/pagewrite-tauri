import type { WorkspaceConfig } from "@pagewrite/core";
import { create } from "zustand";

interface WorkspaceState {
  activeWorkspace: WorkspaceConfig | null;
  recentWorkspaces: string[];
  isLoading: boolean;
  error: string | null;
  refreshKey: number;

  setActiveWorkspace: (workspace: WorkspaceConfig | null) => void;
  addRecentWorkspace: (path: string) => void;
  setIsLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  triggerRefresh: () => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeWorkspace: null,
  recentWorkspaces: [],
  isLoading: false,
  error: null,
  refreshKey: 0,

  setActiveWorkspace: (workspace) =>
    set((state) => {
      const recent = workspace
        ? [workspace.rootPath, ...state.recentWorkspaces.filter((p) => p !== workspace.rootPath)].slice(0, 5)
        : state.recentWorkspaces;
      return { activeWorkspace: workspace, recentWorkspaces: recent, error: null };
    }),

  addRecentWorkspace: (path) =>
    set((state) => ({
      recentWorkspaces: [path, ...state.recentWorkspaces.filter((p) => p !== path)].slice(0, 5),
    })),

  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  triggerRefresh: () => set((state) => ({ refreshKey: state.refreshKey + 1 })),
}));
