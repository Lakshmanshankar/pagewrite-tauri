import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@pagewrite/ui";
import { useFormatForDisplay } from "@tanstack/react-hotkeys";
import { FolderOpen, Keyboard, Layers, PanelLeft, Play, Plus, Save } from "lucide-react";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddFlashcard: () => void;
  onRunFlashcards: () => void;
  onSave: () => void;
  onOpenWorkspace: () => void;
  onToggleSidebar: () => void;
  onOpenShortcuts: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  onAddFlashcard,
  onRunFlashcards,
  onSave,
  onOpenWorkspace,
  onToggleSidebar,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const formatForDisplay = useFormatForDisplay();

  const runCommand = (action: () => void) => {
    onOpenChange(false);
    action();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command Palette"
      description="Run commands and flashcard actions"
    >
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No commands found.</CommandEmpty>
        <CommandGroup heading="Flashcards">
          <CommandItem onSelect={() => runCommand(onAddFlashcard)}>
            <Plus className="h-4 w-4" />
            <span>Add flashcard</span>
            <CommandShortcut>{formatForDisplay("Alt+A")}</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onRunFlashcards)}>
            <Play className="h-4 w-4" />
            <span>Run flashcards</span>
            <CommandShortcut>{formatForDisplay("Alt+R")}</CommandShortcut>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Workspace & Editor">
          <CommandItem onSelect={() => runCommand(onSave)}>
            <Save className="h-4 w-4" />
            <span>Save current document</span>
            <CommandShortcut>{formatForDisplay("Mod+S")}</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onOpenWorkspace)}>
            <FolderOpen className="h-4 w-4" />
            <span>Open workspace folder</span>
            <CommandShortcut>{formatForDisplay("Mod+O")}</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onToggleSidebar)}>
            <PanelLeft className="h-4 w-4" />
            <span>Toggle sidebar</span>
            <CommandShortcut>{formatForDisplay("Mod+B")}</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onOpenShortcuts)}>
            <Keyboard className="h-4 w-4" />
            <span>Keyboard shortcuts</span>
            <CommandShortcut>{formatForDisplay("Mod+/")}</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => runCommand(onRunFlashcards)}>
            <Layers className="h-4 w-4" />
            <span>Manage flashcard lists</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
