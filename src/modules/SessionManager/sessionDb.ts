import { openDB, type IDBPDatabase } from 'idb';
import type { DataTable, QueryHistory, ChartConfig, NoteBlock, SessionSnapshot } from '@/types';

const DB_NAME = 'data-workbench-db';
const DB_VERSION = 1;

let db: IDBPDatabase | null = null;

export async function initDB(): Promise<IDBPDatabase> {
  if (db) return db;

  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains('tables')) {
        database.createObjectStore('tables', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('queries')) {
        database.createObjectStore('queries', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('charts')) {
        database.createObjectStore('charts', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('notes')) {
        database.createObjectStore('notes', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('sessions')) {
        database.createObjectStore('sessions', { keyPath: 'id' });
      }
    },
  });

  return db;
}

export async function saveTable(table: DataTable): Promise<void> {
  const database = await initDB();
  await database.put('tables', table);
}

export async function getTables(): Promise<DataTable[]> {
  const database = await initDB();
  return database.getAll('tables');
}

export async function deleteTable(tableId: string): Promise<void> {
  const database = await initDB();
  await database.delete('tables', tableId);
}

export async function saveQuery(query: QueryHistory): Promise<void> {
  const database = await initDB();
  await database.put('queries', query);
}

export async function getQueries(): Promise<QueryHistory[]> {
  const database = await initDB();
  return database.getAll('queries');
}

export async function deleteQuery(queryId: string): Promise<void> {
  const database = await initDB();
  await database.delete('queries', queryId);
}

export async function saveChart(chart: ChartConfig): Promise<void> {
  const database = await initDB();
  await database.put('charts', chart);
}

export async function getCharts(): Promise<ChartConfig[]> {
  const database = await initDB();
  return database.getAll('charts');
}

export async function deleteChart(chartId: string): Promise<void> {
  const database = await initDB();
  await database.delete('charts', chartId);
}

export async function saveNote(note: NoteBlock): Promise<void> {
  const database = await initDB();
  await database.put('notes', note);
}

export async function getNotes(): Promise<NoteBlock[]> {
  const database = await initDB();
  return database.getAll('notes');
}

export async function deleteNote(noteId: string): Promise<void> {
  const database = await initDB();
  await database.delete('notes', noteId);
}

export async function saveSession(session: SessionSnapshot): Promise<void> {
  const database = await initDB();
  await database.put('sessions', session);
}

export async function getSessions(): Promise<SessionSnapshot[]> {
  const database = await initDB();
  return database.getAll('sessions');
}

export async function getSession(sessionId: string): Promise<SessionSnapshot | undefined> {
  const database = await initDB();
  return database.get('sessions', sessionId);
}

export async function deleteSession(sessionId: string): Promise<void> {
  const database = await initDB();
  await database.delete('sessions', sessionId);
}

export async function clearAll(): Promise<void> {
  const database = await initDB();
  const tx = database.transaction(['tables', 'queries', 'charts', 'notes', 'sessions'], 'readwrite');
  await Promise.all([
    tx.store.clear(),
    tx.objectStore('queries').clear(),
    tx.objectStore('charts').clear(),
    tx.objectStore('notes').clear(),
    tx.objectStore('sessions').clear(),
    tx.done,
  ]);
}

export async function saveAll(
  tables: DataTable[],
  queries: QueryHistory[],
  charts: ChartConfig[],
  notes: NoteBlock[]
): Promise<void> {
  const database = await initDB();
  const tx = database.transaction(['tables', 'queries', 'charts', 'notes'], 'readwrite');

  await Promise.all([
    ...tables.map((t) => tx.objectStore('tables').put(t)),
    ...queries.map((q) => tx.objectStore('queries').put(q)),
    ...charts.map((c) => tx.objectStore('charts').put(c)),
    ...notes.map((n) => tx.objectStore('notes').put(n)),
  ]);

  await tx.done;
}
