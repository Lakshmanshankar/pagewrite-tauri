import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  Progress,
  ScrollArea,
} from "@pagewrite/ui";
import { useHotkeys } from "@tanstack/react-hotkeys";
import { ArrowLeft, ArrowRight, Check, Eye, RotateCcw, X } from "lucide-react";
import * as React from "react";
import { answer, createRun, getCurrentCard, getRunSummary, isFinished } from "./flashcardRun.js";
import type { FlashcardList } from "./types.js";

export interface FlashcardRunViewProps {
  list: FlashcardList;
  shuffle: boolean;
  onClose: () => void;
  onBackToLists: () => void;
  confirmExitOpen: boolean;
  onConfirmExitOpenChange: (open: boolean) => void;
}

export function FlashcardRunView({
  list,
  shuffle,
  onClose,
  onBackToLists,
  confirmExitOpen,
  onConfirmExitOpenChange,
}: FlashcardRunViewProps) {
  const [run, setRun] = React.useState(() => createRun(list.cards, { shuffle }));
  const [isRevealed, setIsRevealed] = React.useState(false);

  React.useEffect(() => {
    setRun(createRun(list.cards, { shuffle }));
    setIsRevealed(false);
  }, [list.cards, shuffle]);

  const finished = isFinished(run);
  const currentCard = getCurrentCard(run);
  const summary = getRunSummary(run);

  const handleReveal = React.useCallback(() => {
    if (!finished && !isRevealed) {
      setIsRevealed(true);
    }
  }, [finished, isRevealed]);

  const handleAnswer = React.useCallback(
    (result: "correct" | "wrong") => {
      if (finished || !isRevealed) return;
      setRun((prev) => answer(prev, result));
      setIsRevealed(false);
    },
    [finished, isRevealed],
  );

  const handleRunAgain = React.useCallback(() => {
    setRun(createRun(list.cards, { shuffle }));
    setIsRevealed(false);
  }, [list.cards, shuffle]);

  useHotkeys([
    {
      hotkey: "Space",
      callback: (event) => {
        event.preventDefault();
        handleReveal();
      },
      options: { enabled: !finished && !isRevealed && !confirmExitOpen },
    },
    {
      hotkey: "Enter",
      callback: (event) => {
        event.preventDefault();
        handleReveal();
      },
      options: { enabled: !finished && !isRevealed && !confirmExitOpen },
    },
    {
      hotkey: "ArrowRight",
      callback: (event) => {
        event.preventDefault();
        handleAnswer("correct");
      },
      options: { enabled: !finished && isRevealed && !confirmExitOpen },
    },
    {
      hotkey: "1",
      callback: (event) => {
        event.preventDefault();
        handleAnswer("correct");
      },
      options: { enabled: !finished && isRevealed && !confirmExitOpen },
    },
    {
      hotkey: "ArrowLeft",
      callback: (event) => {
        event.preventDefault();
        handleAnswer("wrong");
      },
      options: { enabled: !finished && isRevealed && !confirmExitOpen },
    },
    {
      hotkey: "2",
      callback: (event) => {
        event.preventDefault();
        handleAnswer("wrong");
      },
      options: { enabled: !finished && isRevealed && !confirmExitOpen },
    },
  ]);

  if (list.cards.length === 0) {
    return (
      <div className="space-y-4 py-6 text-center">
        <p className="text-sm text-muted-foreground">This list has no cards yet.</p>
        <div className="flex justify-center gap-2">
          <Button variant="outline" onClick={onBackToLists}>
            Choose another list
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Progress Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium text-foreground truncate">{list.name}</span>
          <span>
            {summary.doneCount} / {summary.totalCards} done
          </span>
        </div>
        <Progress value={summary.doneCount} max={summary.totalCards} />
      </div>

      {/* Finished End Screen */}
      {finished ? (
        <div className="space-y-4 pt-2">
          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardContent className="pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Session complete</h3>
                <Badge variant="secondary">100% done</Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-md border border-border bg-background p-2.5">
                  <div className="text-lg font-semibold">{summary.totalCards}</div>
                  <div className="text-[11px] text-muted-foreground">Total cards</div>
                </div>
                <div className="rounded-md border border-border bg-background p-2.5">
                  <div className="text-lg font-semibold">{summary.totalAttempts}</div>
                  <div className="text-[11px] text-muted-foreground">Total attempts</div>
                </div>
                <div className="rounded-md border border-border bg-background p-2.5">
                  <div className="text-lg font-semibold">{summary.firstTryCorrect}</div>
                  <div className="text-[11px] text-muted-foreground">First-try correct</div>
                </div>
              </div>

              {summary.retriedCards.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Cards that needed retries ({summary.retriedCards.length})
                  </p>
                  <ScrollArea className="max-h-36 rounded-md border border-border bg-background p-2">
                    <ul className="space-y-1.5 text-xs">
                      {summary.retriedCards.map((card) => (
                        <li key={card.id} className="border-b border-border/50 pb-1.5 last:border-0 last:pb-0">
                          <div className="font-medium text-foreground">{card.question}</div>
                          <div className="text-muted-foreground">{card.answer}</div>
                        </li>
                      ))}
                    </ul>
                  </ScrollArea>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center justify-between">
            <Button type="button" variant="ghost" onClick={onBackToLists}>
              All lists
            </Button>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" onClick={handleRunAgain} className="gap-1.5">
                <RotateCcw className="h-3.5 w-3.5" />
                Run again
              </Button>
              <Button type="button" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : (
        /* Active Card */
        currentCard && (
          <div className="space-y-4">
            <Card className={isRevealed ? "border-border" : "border-primary/40 bg-card"}>
              <CardContent className="pt-5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant={isRevealed ? "secondary" : "default"}>Question</Badge>
                    <span className="text-xs text-muted-foreground">Attempts: {run.totalAttempts}</span>
                  </div>
                  <p
                    className={
                      isRevealed
                        ? "text-sm text-muted-foreground whitespace-pre-wrap"
                        : "text-base font-medium text-foreground whitespace-pre-wrap min-h-[72px]"
                    }
                  >
                    {currentCard.question}
                  </p>
                </div>

                {isRevealed && (
                  <div className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-3.5">
                    <Badge variant="outline" className="border-primary/40 text-primary">
                      Answer
                    </Badge>
                    <p className="text-base font-medium text-foreground whitespace-pre-wrap min-h-[56px]">
                      {currentCard.answer}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {!isRevealed ? (
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Press{" "}
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Space</kbd>{" "}
                  or{" "}
                  <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd>{" "}
                  to reveal
                </span>
                <Button type="button" onClick={handleReveal} className="gap-1.5">
                  <Eye className="h-4 w-4" />
                  Show answer
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleAnswer("wrong")}
                  className="flex-1 gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <X className="h-4 w-4" />
                  Wrong
                  <kbd className="ml-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                    ← / 2
                  </kbd>
                </Button>
                <Button type="button" onClick={() => handleAnswer("correct")} className="flex-1 gap-2">
                  <Check className="h-4 w-4" />
                  Correct
                  <kbd className="ml-1 rounded border border-primary-foreground/30 bg-primary-foreground/15 px-1.5 py-0.5 font-mono text-[11px]">
                    → / 1
                  </kbd>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        )
      )}

      {/* Unfinished Run Exit Confirmation */}
      <AlertDialog open={confirmExitOpen} onOpenChange={onConfirmExitOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Exit flashcard run?</AlertDialogTitle>
            <AlertDialogDescription>
              You have completed {summary.doneCount} of {summary.totalCards} cards. Your session progress will be lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue studying</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                onConfirmExitOpenChange(false);
                onClose();
              }}
            >
              Exit run
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
