import type { IFileSystem } from "@pagewrite/platform";
import type { Flashcard, FlashcardList, FlashcardPersistedData } from "./types.js";

export const FLASHCARD_STORAGE_KEY = "pagewrite.flashcards.v1";

export interface FlashcardStorage {
  load(): FlashcardPersistedData;
  save(data: FlashcardPersistedData): void;
}

function emptyData(): FlashcardPersistedData {
  return {
    version: 1,
    lists: [],
    lastUsedListId: null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeCard(raw: unknown): Flashcard | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.question !== "string" || typeof raw.answer !== "string") return null;
  const now = new Date().toISOString();
  return {
    id: typeof raw.id === "string" && raw.id.length > 0 ? raw.id : crypto.randomUUID(),
    question: raw.question,
    answer: raw.answer,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : now,
  };
}

export function normalizeList(raw: unknown): FlashcardList | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.name !== "string" || raw.name.trim().length === 0) return null;
  const now = new Date().toISOString();
  const cards = Array.isArray(raw.cards)
    ? raw.cards.map(normalizeCard).filter((card): card is Flashcard => card !== null)
    : [];
  return {
    id: typeof raw.id === "string" && raw.id.length > 0 ? raw.id : crypto.randomUUID(),
    name: raw.name.trim(),
    cards,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : now,
  };
}

export class LocalStorageFlashcardStorage implements FlashcardStorage {
  private readonly key: string;

  constructor(key = FLASHCARD_STORAGE_KEY) {
    this.key = key;
  }

  load(): FlashcardPersistedData {
    if (typeof window === "undefined" || !window.localStorage) {
      return emptyData();
    }
    try {
      const raw = window.localStorage.getItem(this.key);
      if (!raw) return emptyData();
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed) || !Array.isArray(parsed.lists)) {
        return emptyData();
      }
      const lists = parsed.lists.map(normalizeList).filter((list): list is FlashcardList => list !== null);
      const lastUsedListId =
        typeof parsed.lastUsedListId === "string" && lists.some((l) => l.id === parsed.lastUsedListId)
          ? parsed.lastUsedListId
          : null;
      return {
        version: 1,
        lists,
        lastUsedListId,
      };
    } catch {
      return emptyData();
    }
  }

  save(data: FlashcardPersistedData): void {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(this.key, JSON.stringify(data));
  }
}

export function exportListsToJson(lists: FlashcardList[]): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      lists,
    },
    null,
    2,
  );
}

export function parseImportedListsJson(json: string): FlashcardList[] {
  const parsed: unknown = JSON.parse(json);
  const rawLists = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed.lists)
      ? parsed.lists
      : null;

  if (!rawLists) {
    throw new Error("Invalid flashcards JSON format: expected an array or { lists: [...] }.");
  }

  return rawLists.map(normalizeList).filter((list): list is FlashcardList => list !== null);
}

function slugifyListName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || "list";
}

export function getFlashcardsDir(workspaceRootPath: string): string {
  return `${workspaceRootPath.replace(/\/+$/, "")}/flashcards`;
}

export function getListFileName(list: Pick<FlashcardList, "id" | "name">): string {
  return `${slugifyListName(list.name)}--${list.id.slice(0, 8)}.json`;
}

export async function loadListsFromWorkspace(fs: IFileSystem, workspaceRootPath: string): Promise<FlashcardList[]> {
  const dir = getFlashcardsDir(workspaceRootPath);
  if (!(await fs.exists(dir))) {
    return [];
  }

  const entries = await fs.readDir(dir);
  const loaded: FlashcardList[] = [];

  for (const entry of entries) {
    if (entry.isDirectory || !entry.name.endsWith(".json")) continue;
    try {
      const content = await fs.readFile(entry.path);
      const parsed: unknown = JSON.parse(content);
      const list = normalizeList(parsed);
      if (list) {
        loaded.push(list);
      }
    } catch {
      // Skip malformed JSON files in the flashcards folder
    }
  }

  loaded.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return loaded;
}

export async function syncListsToWorkspace(
  fs: IFileSystem,
  workspaceRootPath: string,
  lists: readonly FlashcardList[],
): Promise<void> {
  const dir = getFlashcardsDir(workspaceRootPath);
  if (!(await fs.exists(dir))) {
    await fs.createFolder(dir);
  }

  const desiredFiles = new Map<string, FlashcardList>();
  for (const list of lists) {
    desiredFiles.set(getListFileName(list), list);
  }

  const existingEntries = await fs.readDir(dir);
  for (const entry of existingEntries) {
    if (!entry.isDirectory && entry.name.endsWith(".json") && !desiredFiles.has(entry.name)) {
      await fs.deleteFile(entry.path);
    }
  }

  for (const [fileName, list] of desiredFiles) {
    const filePath = `${dir}/${fileName}`;
    await fs.writeFile(filePath, JSON.stringify(list, null, 2));
  }
}
