import { create } from "zustand";

interface LayoutState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  isShortcutsOpen: boolean;

  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  setIsShortcutsOpen: (open: boolean) => void;
}

export const useLayoutStore = create<LayoutState>((set) => ({
  sidebarOpen: true,
  sidebarWidth: 260,
  isShortcutsOpen: false,

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarWidth: (width) => set({ sidebarWidth: Math.max(180, Math.min(600, width)) }),
  setIsShortcutsOpen: (open) => set({ isShortcutsOpen: open }),
}));
