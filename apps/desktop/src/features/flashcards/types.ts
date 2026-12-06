export type Flashcard = {
  id: string;
  question: string;
  answer: string;
  createdAt: string;
  updatedAt: string;
};

export type FlashcardList = {
  id: string;
  name: string;
  cards: Flashcard[];
  createdAt: string;
  updatedAt: string;
};

export type FlashcardPersistedData = {
  version: 1;
  lists: FlashcardList[];
  lastUsedListId: string | null;
};
