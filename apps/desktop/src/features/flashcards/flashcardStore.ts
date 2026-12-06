import { create } from "zustand";
import {
  exportListsToJson,
  type FlashcardStorage,
  LocalStorageFlashcardStorage,
  parseImportedListsJson,
} from "./flashcardStorage.js";
import type { Flashcard, FlashcardList } from "./types.js";

export interface FlashcardStoreState {
  lists: FlashcardList[];
  lastUsedListId: string | null;

  getLists: () => FlashcardList[];
  hydrateLists: (lists: FlashcardList[]) => void;
  createList: (name: string) => FlashcardList;
  renameList: (listId: string, name: string) => void;
  deleteList: (listId: string) => void;
  addCard: (listId: string, input: { question: string; answer: string }) => Flashcard;
  updateCard: (listId: string, cardId: string, input: { question?: string; answer?: string }) => void;
  deleteCard: (listId: string, cardId: string) => void;
  setLastUsedListId: (listId: string | null) => void;
  exportAllLists: () => string;
  importAllLists: (json: string, mode?: "merge" | "replace") => { importedLists: number; importedCards: number };
}

export function createFlashcardStore(storage: FlashcardStorage) {
  const initial = storage.load();

  const persist = (lists: FlashcardList[], lastUsedListId: string | null) => {
    storage.save({
      version: 1,
      lists,
      lastUsedListId,
    });
  };

  return create<FlashcardStoreState>((set, get) => ({
    lists: initial.lists,
    lastUsedListId: initial.lastUsedListId,

    getLists: () => get().lists,

    hydrateLists: (lists) => {
      const currentLastUsed = get().lastUsedListId;
      const nextLastUsed =
        currentLastUsed && lists.some((l) => l.id === currentLastUsed) ? currentLastUsed : (lists[0]?.id ?? null);
      persist(lists, nextLastUsed);
      set({ lists, lastUsedListId: nextLastUsed });
    },

    createList: (name) => {
      const trimmed = name.trim();
      if (!trimmed) {
        throw new Error("List name cannot be empty.");
      }
      const now = new Date().toISOString();
      const newList: FlashcardList = {
        id: crypto.randomUUID(),
        name: trimmed,
        cards: [],
        createdAt: now,
        updatedAt: now,
      };
      const nextLists = [...get().lists, newList];
      persist(nextLists, newList.id);
      set({ lists: nextLists, lastUsedListId: newList.id });
      return newList;
    },

    renameList: (listId, name) => {
      const trimmed = name.trim();
      if (!trimmed) {
        throw new Error("List name cannot be empty.");
      }
      const now = new Date().toISOString();
      const nextLists = get().lists.map((list) =>
        list.id === listId ? { ...list, name: trimmed, updatedAt: now } : list,
      );
      persist(nextLists, get().lastUsedListId);
      set({ lists: nextLists });
    },

    deleteList: (listId) => {
      const nextLists = get().lists.filter((list) => list.id !== listId);
      const nextLastUsed = get().lastUsedListId === listId ? (nextLists[0]?.id ?? null) : get().lastUsedListId;
      persist(nextLists, nextLastUsed);
      set({ lists: nextLists, lastUsedListId: nextLastUsed });
    },

    addCard: (listId, input) => {
      const question = input.question.trim();
      const answer = input.answer.trim();
      if (!question || !answer) {
        throw new Error("Question and answer must both be non-empty.");
      }
      const targetList = get().lists.find((l) => l.id === listId);
      if (!targetList) {
        throw new Error("Flashcard list not found.");
      }
      const now = new Date().toISOString();
      const card: Flashcard = {
        id: crypto.randomUUID(),
        question,
        answer,
        createdAt: now,
        updatedAt: now,
      };
      const nextLists = get().lists.map((list) =>
        list.id === listId ? { ...list, cards: [...list.cards, card], updatedAt: now } : list,
      );
      persist(nextLists, listId);
      set({ lists: nextLists, lastUsedListId: listId });
      return card;
    },

    updateCard: (listId, cardId, input) => {
      const now = new Date().toISOString();
      const nextLists = get().lists.map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          updatedAt: now,
          cards: list.cards.map((card) => {
            if (card.id !== cardId) return card;
            const nextQuestion = input.question !== undefined ? input.question.trim() : card.question;
            const nextAnswer = input.answer !== undefined ? input.answer.trim() : card.answer;
            if (!nextQuestion || !nextAnswer) {
              throw new Error("Question and answer must both be non-empty.");
            }
            return {
              ...card,
              question: nextQuestion,
              answer: nextAnswer,
              updatedAt: now,
            };
          }),
        };
      });
      persist(nextLists, get().lastUsedListId);
      set({ lists: nextLists });
    },

    deleteCard: (listId, cardId) => {
      const now = new Date().toISOString();
      const nextLists = get().lists.map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          updatedAt: now,
          cards: list.cards.filter((card) => card.id !== cardId),
        };
      });
      persist(nextLists, get().lastUsedListId);
      set({ lists: nextLists });
    },

    setLastUsedListId: (listId) => {
      persist(get().lists, listId);
      set({ lastUsedListId: listId });
    },

    exportAllLists: () => exportListsToJson(get().lists),

    importAllLists: (json, mode = "merge") => {
      const imported = parseImportedListsJson(json);
      let importedCards = 0;
      for (const list of imported) {
        importedCards += list.cards.length;
      }

      if (mode === "replace") {
        const nextLastUsed = imported[0]?.id ?? null;
        persist(imported, nextLastUsed);
        set({ lists: imported, lastUsedListId: nextLastUsed });
        return { importedLists: imported.length, importedCards };
      }

      const existingById = new Map(get().lists.map((l) => [l.id, l]));
      for (const list of imported) {
        const existing = existingById.get(list.id);
        if (!existing) {
          existingById.set(list.id, list);
        } else {
          const existingCardIds = new Set(existing.cards.map((c) => c.id));
          const mergedCards = [...existing.cards, ...list.cards.filter((c) => !existingCardIds.has(c.id))];
          existingById.set(list.id, {
            ...existing,
            cards: mergedCards,
            updatedAt: new Date().toISOString(),
          });
        }
      }

      const nextLists = Array.from(existingById.values());
      const nextLastUsed = get().lastUsedListId ?? nextLists[0]?.id ?? null;
      persist(nextLists, nextLastUsed);
      set({ lists: nextLists, lastUsedListId: nextLastUsed });
      return { importedLists: imported.length, importedCards };
    },
  }));
}

export const useFlashcardStore = createFlashcardStore(new LocalStorageFlashcardStorage());
