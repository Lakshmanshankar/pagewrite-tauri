import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Label,
  Textarea,
} from "@pagewrite/ui";
import { useFormatForDisplay, useHotkey } from "@tanstack/react-hotkeys";
import { CheckCircle2 } from "lucide-react";
import * as React from "react";
import { useFlashcardStore } from "./flashcardStore.js";
import { ListCombobox } from "./ListCombobox.js";

export interface AddFlashcardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuestion?: string;
}

export function AddFlashcardDialog({ open, onOpenChange, initialQuestion = "" }: AddFlashcardDialogProps) {
  const { lists, lastUsedListId, createList, addCard, setLastUsedListId } = useFlashcardStore();
  const formatForDisplay = useFormatForDisplay();

  const [selectedListId, setSelectedListId] = React.useState<string | null>(lastUsedListId ?? lists[0]?.id ?? null);
  const [question, setQuestion] = React.useState("");
  const [answer, setAnswer] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [addedFeedback, setAddedFeedback] = React.useState(false);

  const questionRef = React.useRef<HTMLTextAreaElement>(null);
  const feedbackTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (open) {
      const resolvedListId =
        (lastUsedListId && lists.some((l) => l.id === lastUsedListId) ? lastUsedListId : null) ?? lists[0]?.id ?? null;
      setSelectedListId(resolvedListId);
      setQuestion(initialQuestion);
      setAnswer("");
      setError(null);
      setAddedFeedback(false);
    }
  }, [open, initialQuestion, lastUsedListId, lists]);

  React.useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const handleSelectList = (listId: string) => {
    setSelectedListId(listId);
    setLastUsedListId(listId);
    setError(null);
  };

  const handleSave = React.useCallback(() => {
    if (!selectedListId) {
      setError("Please select or create a flashcard list.");
      return;
    }
    if (!question.trim()) {
      setError("Question cannot be empty.");
      questionRef.current?.focus();
      return;
    }
    if (!answer.trim()) {
      setError("Answer cannot be empty.");
      return;
    }

    addCard(selectedListId, { question, answer });
    setQuestion("");
    setAnswer("");
    setError(null);
    setAddedFeedback(true);

    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
    }, 2000);

    requestAnimationFrame(() => {
      questionRef.current?.focus();
    });
  }, [selectedListId, question, answer, addCard]);

  useHotkey(
    "Mod+Enter",
    (event) => {
      event.preventDefault();
      handleSave();
    },
    { enabled: open, ignoreInputs: false },
  );

  const modEnterLabel = formatForDisplay("Mod+Enter");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[520px]"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          questionRef.current?.focus();
          if (initialQuestion) {
            questionRef.current?.select();
          }
        }}
      >
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle>Add Flashcard</DialogTitle>
            {addedFeedback && (
              <Badge variant="secondary" className="gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Added
              </Badge>
            )}
          </div>
          <DialogDescription>Create a new card and keep adding in sequence.</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4 pt-1"
          onSubmit={(event) => {
            event.preventDefault();
            handleSave();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="flashcard-list-select">List</Label>
            <ListCombobox
              id="flashcard-list-select"
              lists={lists}
              value={selectedListId}
              onSelect={handleSelectList}
              allowCreate={true}
              onCreateList={createList}
              placeholder="Choose or create a list..."
              emptyText="Type a name to create a new list."
              aria-label="Flashcard list"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="flashcard-question">Question</Label>
            <Textarea
              id="flashcard-question"
              ref={questionRef}
              value={question}
              onChange={(event) => {
                setQuestion(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter the prompt or question..."
              rows={3}
              className="resize-y"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="flashcard-answer">Answer</Label>
            <Textarea
              id="flashcard-answer"
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Enter the answer..."
              rows={3}
              className="resize-y"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">
                  {modEnterLabel}
                </kbd>{" "}
                to save
              </span>
              <span>·</span>
              <span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Esc</kbd> to
                close
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button type="submit">Add card</Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
