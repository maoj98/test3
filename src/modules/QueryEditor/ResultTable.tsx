import { useState, useMemo, useRef, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';
import { Search, ChevronDown, ChevronUp, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { TableColumn } from '@/types';

interface ResultTableProps {
  columns: TableColumn[];
  rows: any[];
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export default function ResultTable({ columns, rows }: ResultTableProps) {
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [globalFilter, setGlobalFilter] = useState('');
  const [resizing, setResizing] = useState<{ id: string; startX: number; startWidth: number } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const tableColumns = useMemo(() => {
    return columns.map((col) => ({
      id: col.id || generateId(),
      accessorKey: col.name,
      header: col.name,
      size: columnWidths[col.id] || 150,
      cell: (info: any) => {
        const value = info.getValue();
        if (value === null || value === undefined) return <span className="text-text-muted">NULL</span>;
        if (typeof value === 'number') return <span className="font-mono">{value.toLocaleString()}</span>;
        return <span className="truncate">{String(value)}</span>;
      },
    }));
  }, [columns, columnWidths]);

  const table = useReactTable({
    data: rows,
    columns: tableColumns,
    state: { globalFilter },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 50 } },
    enableColumnResizing: true,
    columnResizeMode: 'onEnd',
  });

  useEffect(() => {
    if (!resizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const diff = e.clientX - resizing.startX;
      const newWidth = Math.max(50, resizing.startWidth + diff);
      setColumnWidths((prev) => ({ ...prev, [resizing.id]: newWidth }));
    };

    const handleMouseUp = () => {
      setResizing(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing]);

  if (rows.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted">
        暂无数据，请执行 SQL 查询
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <span className="panel-title">查询结果</span>
          <span className="text-xs text-text-muted">
            {rows.length.toLocaleString()} 行
          </span>
        </div>
        <div className="relative w-64">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            className="input pl-8 py-1 text-sm"
            placeholder="搜索..."
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
        </div>
      </div>

      <div ref={tableRef} className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-bg-tertiary">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-3 py-2 text-left font-medium text-text-primary border-b border-border-subtle relative select-none"
                    style={{ width: header.getSize(), minWidth: header.getSize() }}
                  >
                    <div
                      className="flex items-center gap-1 cursor-pointer hover:bg-bg-secondary rounded px-1"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      <span className="text-text-muted">
                        {header.column.getIsSorted() === 'asc' && <ChevronUp className="w-3 h-3" />}
                        {header.column.getIsSorted() === 'desc' && <ChevronDown className="w-3 h-3" />}
                      </span>
                    </div>
                    <div
                      className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-accent-blue"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setResizing({
                          id: header.id,
                          startX: e.clientX,
                          startWidth: header.getSize(),
                        });
                      }}
                    />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, index) => (
              <tr
                key={row.id}
                className={`${index % 2 === 0 ? 'bg-bg-secondary' : 'bg-bg-primary'} hover:bg-bg-tertiary transition-colors`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="px-3 py-1.5 border-b border-border-subtle/50 text-text-secondary truncate"
                    style={{ width: cell.column.getSize(), maxWidth: cell.column.getSize() }}
                    title={String(cell.getValue() ?? '')}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel-header border-t border-border-subtle flex items-center justify-between">
        <div className="text-xs text-text-muted">
          显示 {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} -{' '}
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
            table.getFilteredRowModel().rows.length
          )}{' '}
          / {table.getFilteredRowModel().rows.length} 行
        </div>
        <div className="flex items-center gap-1">
          <button
            className="p-1 hover:bg-bg-tertiary rounded disabled:opacity-50"
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            className="p-1 hover:bg-bg-tertiary rounded disabled:opacity-50"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 text-sm text-text-secondary">
            {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
          </span>
          <button
            className="p-1 hover:bg-bg-tertiary rounded disabled:opacity-50"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            className="p-1 hover:bg-bg-tertiary rounded disabled:opacity-50"
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
          <select
            className="ml-2 px-2 py-1 bg-bg-tertiary border border-border-subtle rounded text-sm"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[25, 50, 100, 200].map((size) => (
              <option key={size} value={size}>
                {size} 行/页
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
