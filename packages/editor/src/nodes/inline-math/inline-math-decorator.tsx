import { Popover, PopoverContent, PopoverTrigger } from "@pagewrite/ui/components/ui/popover";
import { Textarea } from "@pagewrite/ui/components/ui/textarea";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import katex from "katex";
import "katex/dist/katex.min.css";
import { $createTextNode, $getNodeByKey, type NodeKey } from "lexical";
import { useEffect, useRef, useState } from "react";
import { InlineMathNode } from "./inline-math-node";

interface InlineMathDecoratorProps {
  equation: string;
  nodeKey: NodeKey;
}

export function InlineMathDecorator({ equation, nodeKey }: InlineMathDecoratorProps) {
  const [editor] = useLexicalComposerContext();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const mathRef = useRef<HTMLSpanElement>(null);
  const [showPopover, setShowPopover] = useState(false);
  const [editEquation, setEditEquation] = useState(equation);

  useEffect(() => {
    if (mathRef.current) {
      try {
        katex.render(equation || "\\text{Empty equation}", mathRef.current, {
          displayMode: false,
          errorColor: "#cc0000",
          output: "html",
          strict: "warn",
          throwOnError: false,
          trust: false,
        });
      } catch (e) {
        console.error("KaTeX rendering error", e);
      }
    }
  }, [equation]);

  useEffect(() => {
    if (isSelected && equation === "") {
      setShowPopover(true);
    }
  }, [isSelected, equation]);

  const onEquationChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setEditEquation(val);
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && node instanceof InlineMathNode) {
        node.setEquation(val);
      }
    });
  };

  return (
    <Popover
      open={showPopover}
      onOpenChange={(open) => {
        setShowPopover(open);
        if (open) {
          setSelected(true);
        } else {
          clearSelection();
        }
      }}
    >
      <PopoverTrigger asChild>
        {/* biome-ignore lint/a11y/useSemanticElements: Needs to be a span for KaTeX DOM injection */}
        <span
          ref={mathRef}
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.preventDefault();
            setSelected(true);
            setShowPopover(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSelected(true);
              setShowPopover(true);
            }
          }}
          className={`cursor-pointer inline-block rounded-sm px-1 ${isSelected ? "ring-2 ring-primary bg-primary/10" : ""}`}
        />
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="center" side="bottom">
        <Textarea
          value={editEquation}
          onChange={onEquationChange}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              if (editEquation.trim() === "") {
                editor.update(() => {
                  const node = $getNodeByKey(nodeKey);
                  if (node && node instanceof InlineMathNode) {
                    const newTextNode = $createTextNode("$");
                    node.replace(newTextNode);
                    newTextNode.select();
                  }
                });
              } else {
                setShowPopover(false);
                clearSelection();
                editor.focus();
              }
            }
          }}
          placeholder="Enter LaTeX equation..."
          className="min-h-[100px]"
          autoFocus
        />
      </PopoverContent>
    </Popover>
  );
}
