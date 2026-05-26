import { useEffect, useCallback } from 'react';
import { sql } from '@codemirror/lang-sql';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLineGutter, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap } from '@codemirror/commands';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { autocompletion, completionKeymap } from '@codemirror/autocomplete';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { runQuery } from '@/services/duckdbService';
import { sqlCompletionSource } from './sqlCompletion';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

interface QueryEditorProps {
  onQueryResult: (columns: any[], rows: any[]) => void;
}

export default function QueryEditor({ onQueryResult }: QueryEditorProps) {
  const {
    currentSql,
    setCurrentSql,
    addQuery,
    tables,
    isExecuting,
    setIsExecuting,
    setError,
    isDuckDBReady,
  } = useWorkspaceStore();

  const handleExecute = useCallback(async () => {
    if (!isDuckDBReady || isExecuting || !currentSql.trim()) return;

    setIsExecuting(true);
    setError(null);
    try {
      const result = await runQuery(currentSql);
      const query = {
        id: generateId(),
        sql: currentSql,
        executedAt: Date.now(),
        rowCount: result.rows.length,
        columns: result.columns,
        rows: result.rows.slice(0, 1000),
      };
      addQuery(query);
      onQueryResult(result.columns, result.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Query execution failed');
    } finally {
      setIsExecuting(false);
    }
  }, [currentSql, isDuckDBReady, isExecuting, addQuery, onQueryResult, setIsExecuting, setError]);

  useEffect(() => {
    const parent = document.getElementById('sql-editor-container');
    if (!parent || parent.querySelector('.cm-editor')) return;

    const tablesForCompletion = tables.map((t) => ({
      name: t.name,
      columns: t.columns.map((c) => c.name),
    }));

    const state = EditorState.create({
      doc: currentSql,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        sql(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        autocompletion({ override: [sqlCompletionSource(tablesForCompletion)] }),
        keymap.of([
          ...defaultKeymap,
          ...completionKeymap,
          {
            key: 'Mod-Enter',
            run: () => {
              handleExecute();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            setCurrentSql(update.state.doc.toString());
          }
        }),
        EditorView.theme({
          '&': { backgroundColor: '#1a1f36', height: '100%' },
          '.cm-content': { fontFamily: 'JetBrains Mono, Consolas, monospace', padding: '12px' },
          '.cm-line': { padding: '0 4px' },
          '.cm-gutters': { backgroundColor: '#222842', borderRight: '1px solid #374151', color: '#6b7280' },
          '.cm-activeLineGutter': { backgroundColor: '#2a3150' },
          '.cm-activeLine': { backgroundColor: 'rgba(59, 130, 246, 0.05)' },
          '.cm-tooltip': { backgroundColor: '#2a3150', border: '1px solid #374151' },
          '.cm-tooltip-autocomplete > ul > li[aria-selected="true"]': { backgroundColor: '#3b82f6' },
        }),
      ],
    });

    const view = new EditorView({ state, parent });

    return () => {
      view.destroy();
    };
  }, [tables, currentSql, setCurrentSql, handleExecute]);

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <span className="panel-title">SQL 编辑器</span>
          <kbd className="px-2 py-0.5 text-xs bg-bg-tertiary text-text-muted rounded">
            Ctrl+Enter 执行
          </kbd>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleExecute}
          disabled={!isDuckDBReady || isExecuting || !currentSql.trim()}
        >
          {isExecuting ? '执行中...' : '▶ 执行'}
        </button>
      </div>
      <div
        id="sql-editor-container"
        className="flex-1 overflow-hidden bg-bg-primary"
      />
    </div>
  );
}
