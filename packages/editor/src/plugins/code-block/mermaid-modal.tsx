import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@pagewrite/ui/components/ui/dialog";
import { useTheme } from "@pagewrite/ui/hooks/theme";
import { AlertTriangle, Camera, Copy, Download, Loader2, RotateCcw, Workflow, ZoomIn, ZoomOut } from "lucide-react";
import mermaid from "mermaid";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export interface MermaidPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  code: string;
}

const DEFAULT_ZOOM = 1.5;

export function MermaidPreviewModal({ open, onOpenChange, code }: MermaidPreviewModalProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Pan and zoom states
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const svgContainerRef = useRef<HTMLDivElement>(null);

  const trimmedCode = code.trim();

  // Reset viewport when modal opens
  useEffect(() => {
    if (open) {
      setZoom(DEFAULT_ZOOM);
      setPan({ x: 0, y: 0 });
    }
  }, [open]);

  // Render diagram whenever code, theme, or modal open state changes
  useEffect(() => {
    if (!open) return;

    let isCancelled = false;

    if (!trimmedCode) {
      setSvgMarkup("");
      setErrorMsg(null);
      return;
    }

    const renderDiagram = async () => {
      setIsLoading(true);
      setErrorMsg(null);

      const targetTheme = isDark ? "dark" : "default";
      mermaid.initialize({
        startOnLoad: false,
        theme: targetTheme,
        securityLevel: "loose",
        fontFamily: "inherit",
        suppressErrorRendering: true,
      });

      const renderId = `mermaid-canvas-${Math.random().toString(36).slice(2, 9)}`;

      try {
        const result = await mermaid.render(renderId, trimmedCode);
        if (!isCancelled) {
          setSvgMarkup(result.svg);
          setErrorMsg(null);
        }
      } catch (err: unknown) {
        // Clean up any temporary elements injected by Mermaid
        const tempEl = document.getElementById(renderId) || document.getElementById(`d${renderId}`);
        tempEl?.remove();

        if (!isCancelled) {
          const message = err instanceof Error ? err.message : String(err);
          setErrorMsg(message);
          setSvgMarkup("");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void renderDiagram();

    return () => {
      isCancelled = true;
    };
  }, [open, trimmedCode, isDark]);

  // Canvas Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...pan };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    const deltaY = e.clientY - dragStartRef.current.y;
    setPan({
      x: panStartRef.current.x + deltaX,
      y: panStartRef.current.y + deltaY,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Canvas Zoom handlers
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.85;
    setZoom((prev) => Math.min(Math.max(prev * factor, 0.2), 6));
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev * 1.2, 6));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev / 1.2, 0.2));
  };

  const handleResetView = () => {
    setZoom(DEFAULT_ZOOM);
    setPan({ x: 0, y: 0 });
  };

  // Action handlers
  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Mermaid code copied to clipboard");
    } catch {
      toast.error("Failed to copy code to clipboard");
    }
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "mermaid-diagram.svg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("SVG diagram downloaded");
  };

  const renderToCanvas = async (scale = 2): Promise<HTMLCanvasElement | null> => {
    const svgEl = svgContainerRef.current?.querySelector("svg");
    if (!svgEl) return null;

    const svgString = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const bbox = svgEl.getBoundingClientRect();
        const baseWidth = svgEl.viewBox?.baseVal?.width || bbox.width || 800;
        const baseHeight = svgEl.viewBox?.baseVal?.height || bbox.height || 600;

        canvas.width = baseWidth * scale;
        canvas.height = baseHeight * scale;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = isDark ? "#090d16" : "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        }

        URL.revokeObjectURL(url);
        resolve(canvas);
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };

      img.src = url;
    });
  };

  const handleCopyPng = async () => {
    try {
      const canvas = await renderToCanvas(2);
      if (!canvas) {
        toast.error("Could not capture diagram canvas");
        return;
      }

      canvas.toBlob(async (blob) => {
        if (!blob) {
          toast.error("Failed to generate image blob");
          return;
        }

        if (navigator.clipboard && "write" in navigator.clipboard && typeof ClipboardItem !== "undefined") {
          try {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            toast.success("Diagram copied to clipboard as PNG");
            return;
          } catch {
            // Fall back to download if clipboard write fails
          }
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "mermaid-diagram.png";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success("PNG image downloaded");
      }, "image/png");
    } catch {
      toast.error("Failed to export diagram image");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl w-[95vw] h-[88vh] max-h-[88vh] flex flex-col p-0 gap-0 overflow-hidden bg-background border border-border shadow-2xl rounded-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Mermaid Diagram Preview</DialogTitle>
        </DialogHeader>

        {/* Top Controls Toolbar */}
        <div className="h-12 border-b border-border bg-card/60 backdrop-blur-xs px-4 flex items-center justify-between shrink-0 select-none z-10">
          {/* Left Title and Badges */}
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center h-7 w-7 rounded-md bg-primary/10 text-primary">
              <Workflow size={15} />
            </div>
            <span className="text-sm font-semibold text-foreground">Mermaid Diagram</span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border/80">
              canvas
            </span>
          </div>

          {/* Center Zoom Controls */}
          <div className="flex items-center bg-muted/60 rounded-md border border-border p-0.5 gap-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              className="px-2 py-0.5 text-xs font-mono font-medium text-foreground hover:bg-background/80 rounded transition-colors cursor-pointer"
              title="Click to reset zoom"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn size={14} />
            </button>
            <div className="w-[1px] h-3 bg-border mx-0.5" />
            <button
              type="button"
              onClick={handleResetView}
              className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-background/80 transition-colors cursor-pointer"
              title="Reset View"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-1.5 pr-8">
            <button
              type="button"
              onClick={handleCopyPng}
              disabled={!svgMarkup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              title="Copy as PNG Image"
            >
              <Camera size={13} />
              <span className="hidden sm:inline">Copy PNG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!svgMarkup}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              title="Download SVG"
            >
              <Download size={13} />
              <span className="hidden sm:inline">SVG</span>
            </button>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors cursor-pointer"
              title="Copy Mermaid Code"
            >
              <Copy size={13} />
              <span className="hidden sm:inline">Copy Code</span>
            </button>
          </div>
        </div>

        {/* Canvas Area */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: Interactive pannable/zoomable canvas viewport */}
        <div
          className="flex-1 relative overflow-hidden bg-background select-none cursor-grab active:cursor-grabbing"
          style={{
            backgroundImage: `radial-gradient(circle, ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"} 1.5px, transparent 1.5px)`,
            backgroundSize: "20px 20px",
          }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          onDoubleClick={handleResetView}
        >
          {/* Loading Indicator */}
          {isLoading && !svgMarkup && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-xs z-20">
              <div className="flex items-center gap-2.5 bg-card/90 px-4 py-2.5 rounded-lg border border-border shadow-md text-xs font-medium text-muted-foreground">
                <Loader2 size={16} className="animate-spin text-primary" />
                <span>Rendering Mermaid canvas...</span>
              </div>
            </div>
          )}

          {/* Syntax Error Notice */}
          {errorMsg && (
            <div className="absolute inset-0 flex items-center justify-center p-6 z-20">
              <div className="max-w-lg w-full p-4 rounded-lg border border-red-500/30 bg-red-500/10 backdrop-blur-xs text-xs shadow-lg">
                <div className="flex items-center gap-2 font-semibold text-red-500 mb-2">
                  <AlertTriangle size={15} />
                  <span>Mermaid Syntax Error</span>
                </div>
                <pre className="font-mono text-[11px] whitespace-pre-wrap break-words text-foreground m-0 max-h-60 overflow-y-auto">
                  {errorMsg}
                </pre>
              </div>
            </div>
          )}

          {/* Empty Code Notice */}
          {!trimmedCode && !errorMsg && (
            <div className="absolute inset-0 flex items-center justify-center p-6 z-10 pointer-events-none">
              <div className="text-center p-6 rounded-lg bg-card/50 border border-border/60 max-w-sm">
                <Workflow size={32} className="mx-auto mb-2 text-muted-foreground/60" />
                <p className="text-xs text-muted-foreground">
                  No Mermaid code found. Type valid Mermaid diagram syntax in your code block to preview it here.
                </p>
              </div>
            </div>
          )}

          {/* Pan/Zoom Content Layer */}
          {svgMarkup && !errorMsg && (
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: "center center",
                transition: isDragging ? "none" : "transform 0.05s ease-out",
              }}
            >
              <div
                ref={svgContainerRef}
                className="pointer-events-auto select-none [&_svg]:max-w-none [&_svg]:drop-shadow-sm flex items-center justify-center"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: Mermaid SVG output
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
            </div>
          )}

          {/* Bottom Canvas Hints */}
          <div className="absolute bottom-3 left-3 text-[11px] text-muted-foreground bg-background/85 backdrop-blur-xs px-2.5 py-1 rounded-md border border-border/60 flex items-center gap-2 select-none pointer-events-none z-10">
            <span>Drag to pan</span>
            <span>•</span>
            <span>Scroll to zoom</span>
            <span>•</span>
            <span>Double click to reset</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
