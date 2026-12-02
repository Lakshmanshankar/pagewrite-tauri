import * as React from "react";
import { useLayoutStore } from "../features/workspace/layout-store.js";
import { Sidebar } from "./Sidebar.js";

export function ResizableSidebar({ onNewNote }: { readonly onNewNote?: () => void }) {
  const { sidebarOpen, sidebarWidth, setSidebarWidth } = useLayoutStore();
  const [isDragging, setIsDragging] = React.useState(false);

  const startResizing = React.useCallback(
    (mouseDownEvent: React.MouseEvent) => {
      mouseDownEvent.preventDefault();
      setIsDragging(true);

      const startX = mouseDownEvent.clientX;
      const initialWidth = sidebarWidth;

      const handleMouseMove = (mouseMoveEvent: MouseEvent) => {
        const delta = mouseMoveEvent.clientX - startX;
        setSidebarWidth(initialWidth + delta);
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [sidebarWidth, setSidebarWidth],
  );

  if (!sidebarOpen) {
    return null;
  }

  return (
    <div className="relative flex h-full shrink-0" style={{ width: `${sidebarWidth}px` }}>
      <Sidebar onNewNote={onNewNote} />

      {/* Resize Handle */}
      <div
        onMouseDown={startResizing}
        className={`absolute -right-1 top-0 bottom-0 w-2 cursor-col-resize z-20 hover:bg-primary/20 transition-colors ${
          isDragging ? "bg-primary/40" : ""
        }`}
      />
    </div>
  );
}
