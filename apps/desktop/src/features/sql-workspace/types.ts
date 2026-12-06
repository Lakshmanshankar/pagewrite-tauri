import type { QueryResult } from "../csv-viewer/types.js";

export interface SqlHistoryEntry {
  id: string;
  query: string;
  executedAt: number;
  executionTimeMs: number;
  rowCount: number;
  error?: string;
}

export interface SavedQuery {
  id: string;
  name: string;
  query: string;
  createdAt: number;
}

export type SqlResult = QueryResult;
