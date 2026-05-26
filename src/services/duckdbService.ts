import type { DataTable, TableColumn, QueryResult } from '@/types';

const MOCK_TABLES: Record<string, DataTable> = {};
const MOCK_DATA: Record<string, any[]> = {};

let isReady = false;

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

function parseCSV(text: string): { headers: string[]; rows: any[] } {
  const lines = text.split('\n').filter((l) => l.trim());
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => {
      const trimmed = v.trim().replace(/^"|"$/g, '');
      const num = Number(trimmed);
      return !isNaN(num) && trimmed !== '' ? num : trimmed;
    });
    const obj: any = {};
    headers.forEach((h, i) => (obj[h] = values[i]));
    return obj;
  });

  return { headers, rows };
}

function inferType(value: any): string {
  if (typeof value === 'number') return 'DOUBLE';
  if (typeof value === 'boolean') return 'BOOLEAN';
  if (value instanceof Date) return 'TIMESTAMP';
  return 'VARCHAR';
}

export async function initDuckDB(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 500));
  isReady = true;
}

export async function createTableFromCSV(
  tableName: string,
  fileBuffer: ArrayBuffer,
  fileName: string
): Promise<DataTable> {
  const text = new TextDecoder().decode(fileBuffer);
  const { headers, rows } = parseCSV(text);

  const cleanTableName = tableName.replace(/[^a-zA-Z0-9_]/g, '_');

  const sampleRow = rows[0] || {};
  const columns: TableColumn[] = headers.map((name, index) => ({
    id: generateId(),
    tableId: '',
    name,
    type: inferType(sampleRow[name]),
    position: index,
  }));

  const table: DataTable = {
    id: generateId(),
    name: cleanTableName,
    fileName,
    fileType: 'csv',
    rowCount: rows.length,
    columns,
  };

  columns.forEach((c) => (c.tableId = table.id));
  MOCK_TABLES[cleanTableName] = table;
  MOCK_DATA[cleanTableName] = rows;

  return table;
}

export async function createTableFromParquet(
  tableName: string,
  fileBuffer: ArrayBuffer,
  fileName: string
): Promise<DataTable> {
  try {
    const arrow = await import('apache-arrow');
    const table = arrow.tableFromIPC(new Uint8Array(fileBuffer));

    const cleanTableName = tableName.replace(/[^a-zA-Z0-9_]/g, '_');
    const schema = table.schema;

    const columns: TableColumn[] = schema.fields.map((field: any, index: number) => ({
      id: generateId(),
      tableId: '',
      name: field.name,
      type: field.type.toString(),
      position: index,
    }));

    const rows: any[] = [];
    for (let i = 0; i < table.numRows; i++) {
      const row: any = {};
      schema.fields.forEach((field: any) => {
        row[field.name] = table.getChild(field.name)?.get(i);
      });
      rows.push(row);
    }

    const dataTable: DataTable = {
      id: generateId(),
      name: cleanTableName,
      fileName,
      fileType: 'parquet',
      rowCount: rows.length,
      columns,
    };

    columns.forEach((c) => (c.tableId = dataTable.id));
    MOCK_TABLES[cleanTableName] = dataTable;
    MOCK_DATA[cleanTableName] = rows;

    return dataTable;
  } catch {
    return createTableFromCSV(tableName, fileBuffer, fileName);
  }
}

function simpleQuery(sql: string, data: any[]): any[] {
  const lowerSql = sql.toLowerCase();
  const selectMatch = sql.match(/SELECT\s+(.+?)\s+FROM/i);
  const whereMatch = sql.match(/WHERE\s+(.+?)(?:ORDER|LIMIT|$)/i);
  const orderMatch = sql.match(/ORDER\s+BY\s+(.+?)(?:LIMIT|$)/i);
  const limitMatch = sql.match(/LIMIT\s+(\d+)/i);

  let result = [...data];

  if (whereMatch) {
    const condition = whereMatch[1].trim();
    const eqMatch = condition.match(/(\w+)\s*=\s*['"]?([^'"]+)['"]?/i);
    if (eqMatch) {
      const [, field, value] = eqMatch;
      const numVal = Number(value);
      result = result.filter((row) =>
        !isNaN(numVal) ? row[field] === numVal : String(row[field]).toLowerCase() === value.toLowerCase()
      );
    }
  }

  if (orderMatch) {
    const orderPart = orderMatch[1].trim();
    const [field, dir] = orderPart.split(/\s+/);
    result.sort((a, b) => {
      const av = a[field];
      const bv = b[field];
      if (av < bv) return dir?.toLowerCase() === 'desc' ? 1 : -1;
      if (av > bv) return dir?.toLowerCase() === 'desc' ? -1 : 1;
      return 0;
    });
  }

  if (limitMatch) {
    result = result.slice(0, parseInt(limitMatch[1]));
  }

  if (selectMatch && selectMatch[1].trim() !== '*') {
    const fields = selectMatch[1].split(',').map((f) => f.trim().toLowerCase());
    const aggregateMatch = fields.find((f) => f.startsWith('count(') || f.startsWith('sum(') || f.startsWith('avg('));
    if (aggregateMatch) {
      const aggMatch = aggregateMatch.match(/(count|sum|avg)\((\*|\w+)\)/i);
      if (aggMatch) {
        const [, func, col] = aggMatch;
        if (func.toLowerCase() === 'count') {
          return [{ count: result.length }];
        } else if (func.toLowerCase() === 'sum' && col !== '*') {
          const sum = result.reduce((acc, row) => acc + (Number(row[col]) || 0), 0);
          return [{ sum: sum }];
        } else if (func.toLowerCase() === 'avg' && col !== '*') {
          const avg = result.reduce((acc, row) => acc + (Number(row[col]) || 0), 0) / result.length;
          return [{ avg: avg }];
        }
      }
    }
  }

  return result;
}

export async function runQuery(sql: string): Promise<QueryResult> {
  const fromMatch = sql.match(/FROM\s+["']?(\w+)["']?/i);
  if (!fromMatch) {
    return { columns: [], rows: [] };
  }

  const tableName = fromMatch[1];
  const data = MOCK_DATA[tableName] || [];
  const table = MOCK_TABLES[tableName];

  const rows = simpleQuery(sql, data);

  if (rows.length === 0) {
    return {
      columns: table?.columns || [],
      rows: [],
    };
  }

  const columns: TableColumn[] = Object.keys(rows[0]).map((name, index) => ({
    id: generateId(),
    tableId: '',
    name,
    type: inferType(rows[0][name]),
    position: index,
  }));

  return { columns, rows };
}

export async function dropTable(tableName: string): Promise<void> {
  delete MOCK_TABLES[tableName];
  delete MOCK_DATA[tableName];
}

export async function listTables(): Promise<string[]> {
  return Object.keys(MOCK_TABLES);
}

export function isDuckDBReady(): boolean {
  return isReady;
}
