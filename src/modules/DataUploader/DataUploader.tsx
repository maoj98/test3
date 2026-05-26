import { useState, useCallback } from 'react';
import { Upload, FileText, Database, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { createTableFromCSV, createTableFromParquet, dropTable } from '@/services/duckdbService';
import { readFileAsArrayBuffer, getFileType, sanitizeTableName } from '@/services/arrowService';
import type { DataTable } from '@/types';

interface SchemaTreeProps {
  tables: DataTable[];
}

function SchemaTree({ tables }: SchemaTreeProps) {
  const [expandedTables, setExpandedTables] = useState<Set<string>>(new Set());
  const { removeTable, setError } = useWorkspaceStore();

  const toggleTable = (tableId: string) => {
    setExpandedTables((prev) => {
      const next = new Set(prev);
      if (next.has(tableId)) {
        next.delete(tableId);
      } else {
        next.add(tableId);
      }
      return next;
    });
  };

  const handleDropTable = useCallback(async (table: DataTable) => {
    try {
      await dropTable(table.name);
      removeTable(table.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to drop table');
    }
  }, [removeTable, setError]);

  return (
    <div className="flex-1 overflow-y-auto">
      {tables.length === 0 ? (
        <div className="p-4 text-center text-text-muted text-sm">
          暂无数据表，请上传 CSV 或 Parquet 文件
        </div>
      ) : (
        <div className="py-2">
          {tables.map((table) => (
            <div key={table.id} className="mb-1">
              <div
                className="flex items-center justify-between px-3 py-2 hover:bg-bg-tertiary cursor-pointer group"
                onClick={() => toggleTable(table.id)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {expandedTables.has(table.id) ? (
                    <ChevronDown className="w-4 h-4 text-text-muted flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-text-muted flex-shrink-0" />
                  )}
                  <Database className="w-4 h-4 text-accent-blue flex-shrink-0" />
                  <span className="font-medium text-text-primary text-sm truncate">
                    {table.name}
                  </span>
                  <span className="text-xs text-text-muted flex-shrink-0">
                    ({table.rowCount.toLocaleString()} 行)
                  </span>
                </div>
                <button
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-accent-red/20 rounded transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDropTable(table);
                  }}
                  title="删除表"
                >
                  <Trash2 className="w-3.5 h-3.5 text-accent-red" />
                </button>
              </div>
              {expandedTables.has(table.id) && (
                <div className="ml-6 border-l border-border-subtle">
                  {table.columns.map((col) => (
                    <div
                      key={col.id}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-bg-tertiary"
                    >
                      <span className="text-text-secondary font-mono truncate">
                        {col.name}
                      </span>
                      <span className="text-xs text-accent-orange bg-accent-orange/10 px-1.5 py-0.5 rounded flex-shrink-0">
                        {col.type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DataUploader() {
  const { tables, addTable, setError, isExecuting, setIsExecuting } = useWorkspaceStore();
  const [isDragging, setIsDragging] = useState(false);

  const processFile = useCallback(async (file: File) => {
    const fileType = getFileType(file.name);
    if (!fileType) {
      setError(`不支持的文件类型: ${file.name}。请上传 CSV 或 Parquet 文件。`);
      return;
    }

    setIsExecuting(true);
    try {
      const buffer = await readFileAsArrayBuffer(file);
      const tableName = sanitizeTableName(file.name);

      let table;
      if (fileType === 'csv') {
        table = await createTableFromCSV(tableName, buffer, file.name);
      } else {
        table = await createTableFromParquet(tableName, buffer, file.name);
      }

      addTable(table);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to load ${file.name}`);
    } finally {
      setIsExecuting(false);
    }
  }, [addTable, setError, setIsExecuting]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach(processFile);
    }
    e.target.value = '';
  }, [processFile]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files) {
      Array.from(files).forEach(processFile);
    }
  }, [processFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div className="h-full flex flex-col bg-bg-secondary">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-accent-blue" />
          <span className="panel-title">数据表</span>
          <span className="text-xs text-text-muted">({tables.length})</span>
        </div>
      </div>

      <div
        className={`mx-3 mt-3 mb-3 border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all ${
          isDragging
            ? 'border-accent-blue bg-accent-blue/10'
            : 'border-border-subtle hover:border-accent-blue/50'
        }`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => document.getElementById('file-upload')?.click()}
      >
        <input
          id="file-upload"
          type="file"
          multiple
          accept=".csv,.parquet,.pq"
          className="hidden"
          onChange={handleFileChange}
          disabled={isExecuting}
        />
        <Upload className={`w-6 h-6 mx-auto mb-2 ${isDragging ? 'text-accent-blue' : 'text-text-muted'}`} />
        <p className="text-sm text-text-primary">
          {isExecuting ? '加载中...' : '拖拽文件到此处'}
        </p>
        <p className="text-xs text-text-muted mt-1">
          支持 CSV、Parquet 格式
        </p>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <SchemaTree tables={tables} />
      </div>
    </div>
  );
}
