import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  ScrollArea,
  Separator,
  Switch,
} from "@pagewrite/ui";
import { Download, Pencil, Play, Trash2, Upload } from "lucide-react";
import * as React from "react";
import { FlashcardRunView } from "./FlashcardRunView.js";
import { useFlashcardStore } from "./flashcardStore.js";
import { ListCombobox } from "./ListCombobox.js";

export interface RunFlashcardsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RunFlashcardsDialog({ open, onOpenChange }: RunFlashcardsDialogProps) {
  const { lists, lastUsedListId, renameList, deleteList, exportAllLists, importAllLists, setLastUsedListId } =
    useFlashcardStore();

  const [activeListId, setActiveListId] = React.useState<string | null>(null);
  const [shuffle, setShuffle] = React.useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = React.useState(false);
  const [editingListId, setEditingListId] = React.useState<string | null>(null);
  const [editingName, setEditingName] = React.useState("");
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) {
      setActiveListId(null);
      setConfirmExitOpen(false);
      setEditingListId(null);
      setStatusMessage(null);
    }
  }, [open]);

  const activeList = React.useMemo(() => lists.find((l) => l.id === activeListId) ?? null, [lists, activeListId]);

  const handleStartList = (listId: string) => {
    setLastUsedListId(listId);
    setActiveListId(listId);
    setStatusMessage(null);
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && activeList && activeList.cards.length > 0) {
      // Let FlashcardRunView's confirmation dialog handle unfinished exit
      setConfirmExitOpen(true);
      return;
    }
    onOpenChange(nextOpen);
  };

  const handleExport = () => {
    const json = exportAllLists();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pagewrite-flashcards-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported all flashcard lists.");
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importAllLists(text, "merge");
      setStatusMessage(`Imported ${result.importedLists} list(s) (${result.importedCards} card(s)).`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to import JSON.");
    } finally {
      event.target.value = "";
    }
  };

  const handleCommitRename = (listId: string) => {
    const trimmed = editingName.trim();
    if (trimmed) {
      renameList(listId, trimmed);
    }
    setEditingListId(null);
    setEditingName("");
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent
        className="sm:max-w-[580px]"
        onEscapeKeyDown={(event) => {
          if (activeList && activeList.cards.length > 0) {
            event.preventDefault();
            setConfirmExitOpen(true);
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{activeList ? "Run Flashcards" : "Flashcard Lists"}</DialogTitle>
          <DialogDescription>
            {activeList
              ? "Review cards in your queue until every card is answered correctly."
              : "Pick a list to start studying, or manage your flashcard lists."}
          </DialogDescription>
        </DialogHeader>

        {activeList ? (
          <FlashcardRunView
            list={activeList}
            shuffle={shuffle}
            onClose={() => onOpenChange(false)}
            onBackToLists={() => {
              setActiveListId(null);
              setConfirmExitOpen(false);
            }}
            confirmExitOpen={confirmExitOpen}
            onConfirmExitOpenChange={setConfirmExitOpen}
          />
        ) : (
          <div className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label htmlFor="run-list-picker">Quick start</Label>
              <ListCombobox
                id="run-list-picker"
                lists={lists}
                value={lastUsedListId}
                onSelect={handleStartList}
                placeholder="Search and select a list to run..."
                emptyText="No flashcard lists yet."
                aria-label="Select a flashcard list to run"
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <Label htmlFor="flashcard-shuffle-toggle" className="cursor-pointer font-normal">
                Shuffle cards when starting a run
              </Label>
              <Switch id="flashcard-shuffle-toggle" checked={shuffle} onCheckedChange={setShuffle} />
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">All lists ({lists.length})</span>
                <div className="flex items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(event) => void handleImportFile(event)}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={handleExport}
                    disabled={lists.length === 0}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export
                  </Button>
                </div>
              </div>

              {statusMessage && <p className="text-xs text-muted-foreground">{statusMessage}</p>}

              {lists.length === 0 ? (
                <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No flashcard lists yet. Press{" "}
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Alt+A</kbd>{" "}
                  to create your first card.
                </div>
              ) : (
                <ScrollArea className="max-h-60 rounded-md border border-border">
                  <div className="divide-y divide-border">
                    {lists.map((list) => {
                      const isEditing = editingListId === list.id;
                      return (
                        <div key={list.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            {isEditing ? (
                              <Input
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    handleCommitRename(list.id);
                                  } else if (e.key === "Escape") {
                                    setEditingListId(null);
                                  }
                                }}
                                onBlur={() => handleCommitRename(list.id)}
                                autoFocus
                                className="h-7 text-sm"
                              />
                            ) : (
                              <>
                                <span className="truncate font-medium">{list.name}</span>
                                <Badge variant="secondary" className="shrink-0 text-[11px] px-1.5 py-0">
                                  {list.cards.length}
                                </Badge>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Rename ${list.name}`}
                              onClick={() => {
                                setEditingListId(list.id);
                                setEditingName(list.name);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Delete ${list.name}`}
                              onClick={() => deleteList(list.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={list.cards.length === 0}
                              onClick={() => handleStartList(list.id)}
                              className="gap-1"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Run
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
