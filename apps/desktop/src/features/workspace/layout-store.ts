import { create } from "zustand";

export type AppBoard = "notes" | "csv" | "sql";

interface LayoutState {
  activeBoard: AppBoard;
  sidebarOpen: boolean;
  sidebarWidth: number;
  isShortcutsOpen: boolean;
  isSettingsOpen: boolean;

  setActiveBoard: (board: AppBoard) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  setIsShortcutsOpen: (open: boolean) => void;
  setIsSettingsOpen: (open: boolean) => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  activeBoard: "notes",
  sidebarOpen: true,
  sidebarWidth: 260,
  isShortcutsOpen: false,
  isSettingsOpen: false,

  setActiveBoard: (activeBoard) => set({ activeBoard }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarWidth: (width) => set({ sidebarWidth: Math.max(180, Math.min(600, width)) }),
  setIsShortcutsOpen: (open) => set({ isShortcutsOpen: open }),
  setIsSettingsOpen: (open) => set({ isSettingsOpen: open }),
}));
