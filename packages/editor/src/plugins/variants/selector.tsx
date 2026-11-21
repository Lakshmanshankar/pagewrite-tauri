import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@pagewrite/ui/components/ui/select";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import type { LexicalNode } from "lexical";
import { ChevronRight, Palette } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { VARIANT_DISPLAY, VARIANT_SUPPORTED_NODE_TYPES } from "./component";
import { $getVariant, SET_VARIANT_COMMAND } from "./variant";

interface VariantSelectorProps {
  nodes: Array<{ node: LexicalNode; nodeType: string }>;
}

export function VariantSelector({ nodes }: VariantSelectorProps) {
  const [editor] = useLexicalComposerContext();
  const [selectedNodeKey, setSelectedNodeKey] = useState<string>("");
  const [currentVariant, setCurrentVariant] = useState<string>("");

  const selectedNodeData = nodes.find((n) => n.node.getKey() === selectedNodeKey);
  const nodeConfig = selectedNodeData ? VARIANT_SUPPORTED_NODE_TYPES[selectedNodeData.nodeType] : null;

  // When a node is selected, load its current variant
  useEffect(() => {
    if (!selectedNodeData) {
      setCurrentVariant("");
      return;
    }

    editor.getEditorState().read(() => {
      const variant = $getVariant(selectedNodeData.node) as string;
      if (typeof variant === "string") {
        setCurrentVariant(variant);
      } else {
        setCurrentVariant("");
      }
    });
  }, [editor, selectedNodeData]);

  const handleNodeSelect = (nodeKey: string) => {
    setSelectedNodeKey(nodeKey);
  };

  const handleVariantChange = (variant: string) => {
    if (!variant || !selectedNodeData) return;

    setCurrentVariant(variant);
    editor.dispatchCommand(SET_VARIANT_COMMAND, {
      nodeKey: selectedNodeData.node.getKey(),
      variant,
    });
  };

  const stop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  if (nodes.length === 0) return null;

  return (
    <div className="space-y-2" onClick={stop} onMouseDown={stop}>
      <div className="border-t pt-2">
        <div className="flex items-center gap-2 mb-2">
          <Palette className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">Apply Variant</span>
        </div>

        {/* Node Type Selector */}
        <Select value={selectedNodeKey} onValueChange={handleNodeSelect}>
          <SelectTrigger className="w-full h-8 text-xs" onClick={stop} onMouseDown={stop}>
            <SelectValue placeholder="Select element" />
          </SelectTrigger>
          <SelectContent
            side="right"
            align="start"
            onClick={stop}
            onMouseDown={stop}
            className="bg-popover px-2 flex flex-row flex-wrap max-w-sm"
          >
            {nodes.map(({ node, nodeType }) => {
              const config = VARIANT_SUPPORTED_NODE_TYPES[nodeType];
              return (
                <SelectItem key={node.getKey()} value={node.getKey()}>
                  <div className="flex items-center gap-2">
                    <span>{config?.name ?? nodeType}</span>
                    <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>

        {/* Variant Selector - only show when node is selected */}
        {selectedNodeKey && nodeConfig && (
          <>
            {currentVariant && (
              <div className="text-xs text-muted-foreground mt-2 mb-2 px-2 py-1 bg-muted rounded">
                Current: {VARIANT_DISPLAY[currentVariant]?.name || currentVariant}
              </div>
            )}
            <Select value={currentVariant} onValueChange={handleVariantChange}>
              <SelectTrigger className="w-full h-8 text-xs mt-2" onClick={stop} onMouseDown={stop}>
                <SelectValue placeholder="Select variant" />
              </SelectTrigger>
              <SelectContent
                side="right"
                align="start"
                onClick={stop}
                onMouseDown={stop}
                className="bg-popover px-2 flex flex-row flex-wrap max-w-sm"
              >
                {nodeConfig.variants.map((variantKey) => {
                  const display = VARIANT_DISPLAY[variantKey] || { name: variantKey };
                  return (
                    <SelectItem key={variantKey} value={variantKey} className="flex-shrink-0">
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        {display.icon && <span>{display.icon}</span>}
                        <span>{display.name}</span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </>
        )}
      </div>
    </div>
  );
}
