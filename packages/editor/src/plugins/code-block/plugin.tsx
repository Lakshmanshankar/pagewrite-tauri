import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@pagewrite/ui/components/ui/command";
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@pagewrite/ui/components/ui/dropdown-menu";

import { ScrollArea } from "@pagewrite/ui/components/ui/scroll-area";
import { getCodeLanguageOptions, normalizeCodeLanguage } from "@lexical/code-shiki";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getNearestNodeFromDOMNode,
  $getNodeByKey,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
  type LexicalCommand,
} from "lexical";
import { Check, CodeXml, Copy, Eye, Trash2 } from "lucide-react";
import type { JSX } from "react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { $isCodeBlockNode } from "../../nodes/code-block";
import type { ElementPopoverConfig, ElementPopoverRenderProps } from "../element-popover/types";
import { MermaidPreviewModal } from "./mermaid-modal";

export const OPEN_MERMAID_MODAL_COMMAND: LexicalCommand<{ code: string }> = createCommand("OPEN_MERMAID_MODAL_COMMAND");

const CODE_LANGUAGE_OPTIONS = getCodeLanguageOptions().map(([value, label]) => ({
  value,
  label,
  keywords: [value, label.toLowerCase()],
}));

function resolveSelectedLanguage(language?: string) {
  if (!language) {
    return { value: "plain", label: "Plain Text" };
  }

  const normalizedLanguage = normalizeCodeLanguage(language);

  return (
    CODE_LANGUAGE_OPTIONS.find((option) => option.value === language) ??
    CODE_LANGUAGE_OPTIONS.find((option) => option.value === normalizedLanguage) ?? {
      value: language,
      label: language.toUpperCase(),
    }
  );
}

export function CodeBlockPopover({ editor, nodeKey, close }: ElementPopoverRenderProps) {
  const [language, setLanguage] = useState<string | undefined>();

  useEffect(() => {
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCodeBlockNode(node)) {
        setLanguage(node.getLanguage() ?? undefined);
      }
    });
  }, [editor, nodeKey]);

  const selectedLanguage = useMemo(() => {
    return resolveSelectedLanguage(language);
  }, [language]);

  const handleCopy = async () => {
    let code = "";
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCodeBlockNode(node)) {
        code = node.getTextContent();
      }
    });

    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code block copied");
    } catch {
      toast.error("Failed to copy code block");
    }
    close();
  };

  const handleDelete = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCodeBlockNode(node)) {
        node.remove();
      }
    });
    close();
  };

  const handlePreviewMermaid = () => {
    let code = "";
    editor.read(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCodeBlockNode(node)) {
        code = node.getTextContent();
      }
    });
    editor.dispatchCommand(OPEN_MERMAID_MODAL_COMMAND, { code });
    close();
  };

  const handleLanguageChange = (nextLanguage: string) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node && $isCodeBlockNode(node)) {
        node.setLanguage(nextLanguage);
      }
    });
    setLanguage(nextLanguage);
  };

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuItem onSelect={handleCopy}>
          <Copy className="mr-2 h-4 w-4" />
          Copy Code
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleDelete}>
          <Trash2 className="mr-2 h-4 w-4" />
          Delete Node
        </DropdownMenuItem>
        {selectedLanguage.value === "mermaid" && (
          <DropdownMenuItem onSelect={handlePreviewMermaid}>
            <Eye className="mr-2 h-4 w-4" />
            Preview in Canvas
          </DropdownMenuItem>
        )}
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <CodeXml className="mr-2 h-4 w-4" />
            {selectedLanguage.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="p-0">
            <Command>
              <CommandInput placeholder="Search language..." onKeyDown={(e) => e.stopPropagation()} />
              <ScrollArea className="h-72">
                <CommandList className="max-h-none">
                  <CommandEmpty>No language found.</CommandEmpty>
                  <CommandGroup>
                    {CODE_LANGUAGE_OPTIONS.map((option) => (
                      <CommandItem
                        key={option.value}
                        value={`${option.label} ${option.value}`}
                        keywords={option.keywords}
                        onSelect={() => handleLanguageChange(option.value)}
                        className="text-xs"
                      >
                        <span className="flex-1">{option.label}</span>
                        {selectedLanguage.value === option.value && <Check className="h-3.5 w-3.5" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </ScrollArea>
            </Command>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      </DropdownMenuGroup>
    </>
  );
}

export function CodeBlockPlugin(): JSX.Element | null {
  const [editor] = useLexicalComposerContext();
  const [modalState, setModalState] = useState<{ isOpen: boolean; code: string }>({
    isOpen: false,
    code: "",
  });

  // Listen for OPEN_MERMAID_MODAL_COMMAND
  useEffect(() => {
    return editor.registerCommand(
      OPEN_MERMAID_MODAL_COMMAND,
      (payload) => {
        setModalState({
          isOpen: true,
          code: payload.code,
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor]);

  // Handle quick preview button clicks on code blocks
  useEffect(() => {
    const handlePreviewClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const previewBtn = target?.closest("[data-mermaid-preview-btn]");
      if (!previewBtn) return;

      e.preventDefault();
      e.stopPropagation();

      const wrapper = previewBtn.closest(".editor-code-block-wrapper");
      if (!wrapper) return;

      editor.read(() => {
        const node = $getNearestNodeFromDOMNode(wrapper);
        if ($isCodeBlockNode(node)) {
          const code = node.getTextContent();
          setModalState({
            isOpen: true,
            code,
          });
        }
      });
    };

    document.addEventListener("click", handlePreviewClick, true);

    return () => {
      document.removeEventListener("click", handlePreviewClick, true);
    };
  }, [editor]);

  return (
    <MermaidPreviewModal
      open={modalState.isOpen}
      onOpenChange={(isOpen) => setModalState((prev) => ({ ...prev, isOpen }))}
      code={modalState.code}
    />
  );
}

export const codeBlockElementPopoverConfig: ElementPopoverConfig = {
  nodeType: "code",
  isNode: $isCodeBlockNode,
  contentClassName: "w-48 p-1",
  type: "dropdown",
  renderContent: (props) => <CodeBlockPopover {...props} />,
};
