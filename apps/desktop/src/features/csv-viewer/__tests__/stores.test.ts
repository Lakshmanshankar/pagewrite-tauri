import { beforeEach, describe, expect, it } from "vitest";
import { useLayoutStore } from "../../workspace/layout-store.js";
import { useSqlStore } from "../../sql-workspace/hooks/sql-store.js";
import { useCsvStore } from "../hooks/csv-store.js";

describe("Analytics Frontend Stores", () => {
  beforeEach(() => {
    useCsvStore.setState({
      datasets: [],
      activeDatasetId: null,
      pageIndex: 0,
      pageSize: 100,
      sort: null,
      filters: [],
    });
    useSqlStore.setState({
      query: "SELECT 1;",
      history: [],
      savedQueries: [],
      error: null,
      result: null,
    });
    useLayoutStore.setState({ activeBoard: "notes" });
  });

  it("manages dataset tabs, sorting, and filtering in csvStore", () => {
    const store = useCsvStore.getState();
    store.upsertDataset({
      id: "ds_1",
      tableName: "transactions",
      filePath: "/tmp/transactions.csv",
      fileName: "transactions.csv",
      columns: [
        { name: "Date", dataType: "DATE", nullable: true },
        { name: "Amount", dataType: "DOUBLE", nullable: true },
      ],
      rowCount: 250,
    });

    expect(useCsvStore.getState().activeDatasetId).toBe("ds_1");

    store.toggleSort("Amount");
    expect(useCsvStore.getState().sort).toEqual({ column: "Amount", direction: "asc" });
    store.toggleSort("Amount");
    expect(useCsvStore.getState().sort).toEqual({ column: "Amount", direction: "desc" });
    store.toggleSort("Amount");
    expect(useCsvStore.getState().sort).toBeNull();

    store.addFilter({ column: "Amount", operator: "lessThan", value: "0" });
    expect(useCsvStore.getState().filters).toHaveLength(1);
    store.clearFilters();
    expect(useCsvStore.getState().filters).toHaveLength(0);
  });

  it("switches boards and tracks SQL history and saved queries", () => {
    useLayoutStore.getState().setActiveBoard("sql");
    expect(useLayoutStore.getState().activeBoard).toBe("sql");

    const sqlStore = useSqlStore.getState();
    sqlStore.saveQuery("Monthly Total", "SELECT SUM(Amount) FROM transactions;");
    expect(useSqlStore.getState().savedQueries).toHaveLength(1);
    expect(useSqlStore.getState().savedQueries[0]?.name).toBe("Monthly Total");
  });
});
