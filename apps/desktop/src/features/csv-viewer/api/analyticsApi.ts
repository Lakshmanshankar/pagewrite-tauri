import { invoke } from "@tauri-apps/api/core";
import type {
  ColumnMetadata,
  DatasetInfo,
  DatasetQueryOptions,
  FilterSpec,
  QueryResult,
} from "../types.js";

export const analyticsApi = {
  openCsv(path: string, tableName?: string): Promise<DatasetInfo> {
    return invoke<DatasetInfo>("open_csv", { path, tableName });
  },

  getDatasetSchema(datasetId: string): Promise<ColumnMetadata[]> {
    return invoke<ColumnMetadata[]>("get_dataset_schema", { datasetId });
  },

  getDatasetPreview(datasetId: string, limit = 100): Promise<QueryResult> {
    return invoke<QueryResult>("get_dataset_preview", { datasetId, limit });
  },

  getDatasetRows(datasetId: string, options: DatasetQueryOptions): Promise<QueryResult> {
    return invoke<QueryResult>("get_dataset_rows", {
      datasetId,
      options: {
        offset: options.offset,
        limit: options.limit,
        sort: options.sort ?? null,
        filters: options.filters ?? [],
      },
    });
  },

  getDatasetCount(datasetId: string, filters?: FilterSpec[]): Promise<number> {
    return invoke<number>("get_dataset_count", { datasetId, filters });
  },

  listDatasets(): Promise<DatasetInfo[]> {
    return invoke<DatasetInfo[]>("list_datasets");
  },

  closeDataset(datasetId: string): Promise<void> {
    return invoke<void>("close_dataset", { datasetId });
  },

  executeSql(query: string, maxRows?: number, queryId?: string): Promise<QueryResult> {
    return invoke<QueryResult>("execute_sql", { query, maxRows, queryId });
  },

  cancelQuery(queryId: string): Promise<boolean> {
    return invoke<boolean>("cancel_query", { queryId });
  },

  exportQueryCsv(query: string, outputPath: string): Promise<number> {
    return invoke<number>("export_query_csv", { query, outputPath });
  },
};
