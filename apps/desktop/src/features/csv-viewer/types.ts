export interface ColumnMetadata {
  name: string;
  dataType: string;
  nullable: boolean;
}

export interface DatasetInfo {
  id: string;
  tableName: string;
  filePath: string;
  fileName: string;
  columns: ColumnMetadata[];
  rowCount: number;
}

export interface QueryResult {
  columns: ColumnMetadata[];
  rows: unknown[][];
  rowCount: number;
  totalRows?: number;
  executionTimeMs: number;
  hasMore: boolean;
  queryId?: string;
}

export type SortDirection = "asc" | "desc";

export interface SortSpec {
  column: string;
  direction: SortDirection;
}

export type FilterOperator =
  | "contains"
  | "equals"
  | "notEquals"
  | "greaterThan"
  | "lessThan"
  | "isNull"
  | "isNotNull";

export interface FilterSpec {
  column: string;
  operator: FilterOperator;
  value?: string;
}

export interface DatasetQueryOptions {
  offset: number;
  limit: number;
  sort?: SortSpec | null;
  filters?: FilterSpec[];
}
