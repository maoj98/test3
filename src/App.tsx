import { useState, useEffect, useCallback } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { Database, Play, BarChart2, FileText, AlertCircle, Loader2 } from 'lucide-react';
import DataUploader from '@/modules/DataUploader/DataUploader';
import QueryEditor from '@/modules/QueryEditor/QueryEditor';
import ResultTable from '@/modules/QueryEditor/ResultTable';
import ChartBuilder from '@/modules/ChartBuilder/ChartBuilder';
import Notebook from '@/modules/Notebook/Notebook';
import SessionManager from '@/modules/SessionManager/SessionManager';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { initDuckDB, isDuckDBReady } from '@/services/duckdbService';
import type { TableColumn } from '@/types';

export default function App() {
  const {
    isDuckDBReady: isReady,
    setIsDuckDBReady,
    error,
    setError,
    activePanel,
    setActivePanel,
  } = useWorkspaceStore();

  const [resultColumns, setResultColumns] = useState<TableColumn[]>([]);
  const [resultRows, setResultRows] = useState<any[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await initDuckDB();
        setIsDuckDBReady(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'DuckDB 初始化失败');
      } finally {
        setIsInitializing(false);
      }
    })();
  }, [setIsDuckDBReady, setError]);

  const handleQueryResult = useCallback((columns: TableColumn[], rows: any[]) => {
    setResultColumns(columns);
    setResultRows(rows);
  }, []);

  if (isInitializing) {
    return (
      <div className="h-full w-full bg-bg-primary flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-accent-blue animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-text-primary mb-2">正在初始化 DuckDB...</h2>
          <p className="text-text-muted text-sm">准备浏览器端数据查询引擎</p>
        </div>
      </div>
    );
  }

  if (!isReady && error) {
    return (
      <div className="h-full w-full bg-bg-primary flex items-center justify-center p-8">
        <div className="max-w-lg text-center">
          <AlertCircle className="w-12 h-12 text-accent-red mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-text-primary mb-2">初始化失败</h2>
          <p className="text-text-secondary mb-4">{error}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            重新加载
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-bg-primary">
      <header className="h-12 flex items-center justify-between px-4 bg-bg-secondary border-b border-border-subtle flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-accent-blue" />
            <span className="font-bold text-text-primary">Data Workbench</span>
          </div>
          <span className="text-xs text-text-muted">|</span>
          <div className={`flex items-center gap-1.5 text-xs ${isReady ? 'text-accent-green' : 'text-accent-orange'}`}>
            <span className={`w-2 h-2 rounded-full ${isReady ? 'bg-accent-green' : 'bg-accent-orange animate-pulse-soft'}`} />
            {isReady ? 'DuckDB 就绪' : '初始化中'}
          </div>
        </div>
        <SessionManager />
      </header>

      {error && (
        <div className="bg-accent-red/10 border-b border-accent-red/30 px-4 py-2 flex items-center gap-2 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span className="truncate">{error}</span>
          <button className="ml-auto text-xs hover:underline" onClick={() => setError(null)}>
            关闭
          </button>
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={25} minSize={15} maxSize={40} className="bg-bg-secondary border-r border-border-subtle">
            <DataUploader />
          </Panel>

          <PanelResizeHandle className="w-1 bg-border-subtle hover:bg-accent-blue transition-colors" />

          <Panel defaultSize={75} className="flex flex-col overflow-hidden">
            <div className="flex border-b border-border-subtle bg-bg-secondary">
              {[
                { id: 'query', label: 'SQL 查询', icon: Play },
                { id: 'chart', label: '图表', icon: BarChart2 },
                { id: 'notebook', label: '分析笔记', icon: FileText },
              ].map((tab) => (
                <button
                  key={tab.id}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                    activePanel === tab.id
                      ? 'border-accent-blue text-accent-blue bg-accent-blue/5'
                      : 'border-transparent text-text-muted hover:text-text-primary hover:bg-bg-tertiary'
                  }`}
                  onClick={() => setActivePanel(tab.id as any)}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-hidden">
              {activePanel === 'query' && (
                <div className="h-full flex flex-col">
                  <div className="h-2/5 min-h-[200px] border-b border-border-subtle">
                    <QueryEditor onQueryResult={handleQueryResult} />
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <ResultTable columns={resultColumns} rows={resultRows} />
                  </div>
                </div>
              )}
              {activePanel === 'chart' && <ChartBuilder columns={resultColumns} rows={resultRows} />}
              {activePanel === 'notebook' && <Notebook />}
            </div>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
}
