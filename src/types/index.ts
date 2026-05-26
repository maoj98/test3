export interface TableColumn {
  id: string;
  tableId: string;
  name: string;
  type: string;
  position: number;
}

export interface DataTable {
  id: string;
  name: string;
  fileName: string;
  fileType: 'csv' | 'parquet';
  rowCount: number;
  columns: TableColumn[];
}

export interface QueryHistory {
  id: string;
  sql: string;
  executedAt: number;
  rowCount: number;
  columns: TableColumn[];
  rows?: any[];
}

export type ChartType = 'line' | 'bar' | 'scatter' | 'heatmap';

export interface ChartConfig {
  id: string;
  queryId: string;
  chartType: ChartType;
  xField: string;
  yField: string;
  colorField?: string;
  extraConfig?: Record<string, unknown>;
}

export type NoteBlockType = 'markdown' | 'chart' | 'table';

export interface NoteBlock {
  id: string;
  type: NoteBlockType;
  content: string;
  orderIndex: number;
  refId?: string;
}

export interface SessionSnapshot {
  id: string;
  name: string;
  savedAt: number;
  tables: DataTable[];
  queries: QueryHistory[];
  charts: ChartConfig[];
  notes: NoteBlock[];
}

export interface QueryResult {
  columns: TableColumn[];
  rows: any[];
}

export interface WorkspaceState {
  tables: DataTable[];
  currentSql: string;
  selectedQueryId: string | null;
  queries: QueryHistory[];
  charts: ChartConfig[];
  notes: NoteBlock[];
  isDuckDBReady: boolean;
  isExecuting: boolean;
  error: string | null;
  activePanel: 'query' | 'chart' | 'notebook';
  setTables: (tables: DataTable[]) => void;
  addTable: (table: DataTable) => void;
  removeTable: (tableId: string) => void;
  setCurrentSql: (sql: string) => void;
  setSelectedQueryId: (id: string | null) => void;
  addQuery: (query: QueryHistory) => void;
  removeQuery: (queryId: string) => void;
  addChart: (chart: ChartConfig) => void;
  updateChart: (id: string, updates: Partial<ChartConfig>) => void;
  removeChart: (chartId: string) => void;
  addNote: (note: NoteBlock) => void;
  updateNote: (id: string, updates: Partial<NoteBlock>) => void;
  removeNote: (noteId: string) => void;
  setNotes: (notes: NoteBlock[]) => void;
  setIsDuckDBReady: (ready: boolean) => void;
  setIsExecuting: (executing: boolean) => void;
  setError: (error: string | null) => void;
  setActivePanel: (panel: 'query' | 'chart' | 'notebook') => void;
  loadSession: (snapshot: SessionSnapshot) => void;
  resetWorkspace: () => void;
}
