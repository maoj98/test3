import { useState, useEffect, useCallback } from 'react';
import { Save, FolderOpen, Trash2, Clock, Download } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspaceStore';
import * as db from './sessionDb';
import type { SessionSnapshot } from '@/types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

export default function SessionManager() {
  const { tables, queries, charts, notes, loadSession, resetWorkspace } = useWorkspaceStore();
  const [sessions, setSessions] = useState<SessionSnapshot[]>([]);
  const [showMenu, setShowMenu] = useState(false);
  const [sessionName, setSessionName] = useState('');

  const loadSessions = useCallback(async () => {
    const list = await db.getSessions();
    setSessions(list.sort((a, b) => b.savedAt - a.savedAt));
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const saveCurrentSession = useCallback(async () => {
    const name = sessionName.trim() || `会话 ${new Date().toLocaleString()}`;
    const snapshot: SessionSnapshot = {
      id: generateId(),
      name,
      savedAt: Date.now(),
      tables,
      queries,
      charts,
      notes,
    };
    await db.saveSession(snapshot);
    await loadSessions();
    setSessionName('');
    setShowMenu(false);
  }, [sessionName, tables, queries, charts, notes, loadSessions]);

  const loadSessionById = useCallback(async (id: string) => {
    const session = await db.getSession(id);
    if (session) {
      loadSession(session);
    }
    setShowMenu(false);
  }, [loadSession]);

  const deleteSession = useCallback(async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await db.deleteSession(id);
    await loadSessions();
  }, [loadSessions]);

  const clearAllData = useCallback(async () => {
    if (confirm('确定要清空所有本地数据吗？此操作不可撤销。')) {
      await db.clearAll();
      resetWorkspace();
      setSessions([]);
    }
  }, [resetWorkspace]);

  const autoSave = useCallback(async () => {
    if (tables.length === 0 && queries.length === 0) return;
    const snapshot: SessionSnapshot = {
      id: 'auto-save',
      name: '自动保存',
      savedAt: Date.now(),
      tables,
      queries,
      charts,
      notes,
    };
    await db.saveSession(snapshot);
  }, [tables, queries, charts, notes]);

  useEffect(() => {
    const interval = setInterval(autoSave, 30000);
    return () => clearInterval(interval);
  }, [autoSave]);

  useEffect(() => {
    (async () => {
      const autoSaved = await db.getSession('auto-save');
      if (autoSaved && tables.length === 0 && queries.length === 0) {
        if (confirm('发现自动保存的会话，是否恢复？')) {
          loadSession(autoSaved);
        }
      }
    })();
  }, []);

  return (
    <div className="relative">
      <button
        className="flex items-center gap-2 px-3 py-1.5 bg-bg-tertiary hover:bg-border-subtle rounded-md text-sm"
        onClick={() => setShowMenu(!showMenu)}
      >
        <Save className="w-4 h-4" />
        <span>会话管理</span>
      </button>

      {showMenu && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-bg-secondary border border-border-subtle rounded-lg shadow-2xl z-50 animate-slide-in">
          <div className="p-3 border-b border-border-subtle">
            <div className="text-sm font-medium text-text-primary mb-2">保存当前会话</div>
            <div className="flex gap-2">
              <input
                className="input flex-1 text-sm py-1.5"
                placeholder="会话名称..."
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveCurrentSession()}
              />
              <button className="btn btn-primary text-sm py-1.5" onClick={saveCurrentSession}>
                保存
              </button>
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto">
            {sessions.length === 0 ? (
              <div className="p-4 text-center text-text-muted text-sm">暂无保存的会话</div>
            ) : (
              <div className="py-1">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-bg-tertiary cursor-pointer group"
                    onClick={() => loadSessionById(session.id)}
                  >
                    <div className="min-w-0">
                      <div className="text-sm text-text-primary truncate">{session.name}</div>
                      <div className="text-xs text-text-muted flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(session.savedAt).toLocaleString()}
                        <span className="ml-2">
                          {session.tables.length} 表 · {session.queries.length} 查询
                        </span>
                      </div>
                    </div>
                    <button
                      className="p-1 opacity-0 group-hover:opacity-100 hover:bg-accent-red/20 rounded transition-opacity"
                      onClick={(e) => deleteSession(session.id, e)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-accent-red" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 border-t border-border-subtle flex justify-between">
            <button
              className="text-xs text-text-muted hover:text-accent-red flex items-center gap-1"
              onClick={clearAllData}
            >
              <Trash2 className="w-3 h-3" /> 清空所有数据
            </button>
            <button
              className="text-xs text-text-muted hover:text-text-primary"
              onClick={() => setShowMenu(false)}
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
