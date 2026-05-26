import { create } from 'zustand';
import type {
  WorkspaceState,
  DataTable,
  QueryHistory,
  ChartConfig,
  NoteBlock,
  SessionSnapshot,
} from '@/types';

const initialState: Omit<
  WorkspaceState,
  | 'setTables'
  | 'addTable'
  | 'removeTable'
  | 'setCurrentSql'
  | 'setSelectedQueryId'
  | 'addQuery'
  | 'removeQuery'
  | 'addChart'
  | 'updateChart'
  | 'removeChart'
  | 'addNote'
  | 'updateNote'
  | 'removeNote'
  | 'setNotes'
  | 'setIsDuckDBReady'
  | 'setIsExecuting'
  | 'setError'
  | 'setActivePanel'
  | 'loadSession'
  | 'resetWorkspace'
> = {
  tables: [],
  currentSql: 'SELECT * FROM',
  selectedQueryId: null,
  queries: [],
  charts: [],
  notes: [],
  isDuckDBReady: false,
  isExecuting: false,
  error: null,
  activePanel: 'query',
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  ...initialState,

  setTables: (tables: DataTable[]) => set({ tables }),
  addTable: (table: DataTable) => set((state) => ({ tables: [...state.tables, table] })),
  removeTable: (tableId: string) =>
    set((state) => ({
      tables: state.tables.filter((t) => t.id !== tableId),
    })),

  setCurrentSql: (sql: string) => set({ currentSql: sql }),
  setSelectedQueryId: (id: string | null) => set({ selectedQueryId: id }),

  addQuery: (query: QueryHistory) =>
    set((state) => ({ queries: [query, ...state.queries] })),
  removeQuery: (queryId: string) =>
    set((state) => ({
      queries: state.queries.filter((q) => q.id !== queryId),
    })),

  addChart: (chart: ChartConfig) =>
    set((state) => ({ charts: [...state.charts, chart] })),
  updateChart: (id: string, updates: Partial<ChartConfig>) =>
    set((state) => ({
      charts: state.charts.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    })),
  removeChart: (chartId: string) =>
    set((state) => ({
      charts: state.charts.filter((c) => c.id !== chartId),
    })),

  addNote: (note: NoteBlock) =>
    set((state) => ({ notes: [...state.notes, note] })),
  updateNote: (id: string, updates: Partial<NoteBlock>) =>
    set((state) => ({
      notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates } : n)),
    })),
  removeNote: (noteId: string) =>
    set((state) => ({
      notes: state.notes.filter((n) => n.id !== noteId),
    })),
  setNotes: (notes: NoteBlock[]) => set({ notes }),

  setIsDuckDBReady: (ready: boolean) => set({ isDuckDBReady: ready }),
  setIsExecuting: (executing: boolean) => set({ isExecuting: executing }),
  setError: (error: string | null) => set({ error }),
  setActivePanel: (panel: 'query' | 'chart' | 'notebook') => set({ activePanel: panel }),

  loadSession: (snapshot: SessionSnapshot) =>
    set({
      tables: snapshot.tables,
      queries: snapshot.queries,
      charts: snapshot.charts,
      notes: snapshot.notes,
    }),

  resetWorkspace: () => set(initialState),
}));
