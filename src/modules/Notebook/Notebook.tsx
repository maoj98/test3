import { useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FileText, Plus, Trash2, GripVertical, Download, Type } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { NoteBlock, NoteBlockType } from '@/types';

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

interface NoteBlockEditorProps {
  block: NoteBlock;
  onUpdate: (updates: Partial<NoteBlock>) => void;
  onDelete: () => void;
}

function NoteBlockEditor({ block, onUpdate, onDelete }: NoteBlockEditorProps) {
  const [isEditing, setIsEditing] = useState(block.type === 'markdown' && !block.content);

  if (block.type === 'markdown') {
    return (
      <div className="border border-border-subtle rounded-lg bg-bg-secondary">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle bg-bg-tertiary">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-text-muted cursor-move" />
            <Type className="w-4 h-4 text-accent-blue" />
            <span className="text-xs font-medium text-text-secondary">Markdown 笔记</span>
          </div>
          <div className="flex items-center gap-1">
            {block.content && (
              <button
                className="px-2 py-0.5 text-xs bg-bg-secondary hover:bg-border-subtle rounded"
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? '预览' : '编辑'}
              </button>
            )}
            <button className="p-1 hover:bg-accent-red/20 rounded" onClick={onDelete}>
              <Trash2 className="w-3.5 h-3.5 text-accent-red" />
            </button>
          </div>
        </div>
        <div className="p-4">
          {isEditing ? (
            <textarea
              className="w-full h-32 p-3 bg-bg-tertiary border border-border-subtle rounded font-mono text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue resize-none"
              placeholder="在这里输入 Markdown 内容...\n\n# 标题\n\n**粗体** *斜体*\n\n- 列表项 1\n- 列表项 2\n\n```sql\nSELECT * FROM table\n```"
              value={block.content}
              onChange={(e) => onUpdate({ content: e.target.value })}
            />
          ) : (
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {block.content || '*空笔记，点击编辑添加内容*'}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (block.type === 'chart') {
    return (
      <div className="border border-border-subtle rounded-lg bg-bg-secondary">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle bg-bg-tertiary">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-text-muted cursor-move" />
            <span className="text-xs font-medium text-text-secondary">图表引用</span>
          </div>
          <button className="p-1 hover:bg-accent-red/20 rounded" onClick={onDelete}>
            <Trash2 className="w-3.5 h-3.5 text-accent-red" />
          </button>
        </div>
        <div className="p-4 text-center text-text-muted">
          图表预览区域 (ref: {block.refId})
        </div>
      </div>
    );
  }

  if (block.type === 'table') {
    return (
      <div className="border border-border-subtle rounded-lg bg-bg-secondary">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border-subtle bg-bg-tertiary">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-text-muted cursor-move" />
            <span className="text-xs font-medium text-text-secondary">表格引用</span>
          </div>
          <button className="p-1 hover:bg-accent-red/20 rounded" onClick={onDelete}>
            <Trash2 className="w-3.5 h-3.5 text-accent-red" />
          </button>
        </div>
        <div className="p-4 text-center text-text-muted">
          表格预览区域 (ref: {block.refId})
        </div>
      </div>
    );
  }

  return null;
}

export default function Notebook() {
  const { notes, addNote, updateNote, removeNote, selectedQueryId } = useWorkspaceStore();

  const addBlock = useCallback((type: NoteBlockType) => {
    const newBlock: NoteBlock = {
      id: generateId(),
      type,
      content: '',
      orderIndex: notes.length,
      refId: type !== 'markdown' ? selectedQueryId || undefined : undefined,
    };
    addNote(newBlock);
  }, [notes.length, selectedQueryId, addNote]);

  const exportHtml = useCallback(() => {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>数据分析报告</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 900px; margin: 0 auto; padding: 40px 20px; background: #f9fafb; color: #111827; }
    h1, h2, h3 { color: #1f2937; margin-top: 1.5em; }
    code { background: #f3f4f6; padding: 0.2em 0.4em; border-radius: 4px; font-size: 0.9em; }
    pre { background: #1f2937; color: #e5e7eb; padding: 16px; border-radius: 8px; overflow-x: auto; }
    pre code { background: transparent; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 1em 0; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
    th { background: #f3f4f6; }
    blockquote { border-left: 4px solid #3b82f6; margin: 1em 0; padding: 0.5em 1em; background: #eff6ff; color: #1e40af; }
  </style>
</head>
<body>
  <h1>📊 数据分析报告</h1>
  <p style="color: #6b7280; margin-bottom: 2em;">生成时间：${new Date().toLocaleString()}</p>
  ${notes
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((note) => {
      if (note.type === 'markdown') {
        const md = require('react-markdown');
        return `<div class="note-block">${note.content}</div>`;
      }
      return `<div class="note-block">[${note.type} 引用]</div>`;
    })
    .join('\n')}
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `analysis-report-${Date.now()}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }, [notes]);

  const sortedNotes = [...notes].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-accent-blue" />
          <span className="panel-title">分析笔记</span>
          <span className="text-xs text-text-muted">({notes.length} 块)</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="relative group">
            <button className="btn btn-secondary text-xs py-1">
              <Plus className="w-3.5 h-3.5 inline mr-1" />
              添加块
            </button>
            <div className="absolute right-0 top-full mt-1 bg-bg-tertiary border border-border-subtle rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 min-w-[140px]">
              <button
                className="w-full px-3 py-2 text-left text-sm hover:bg-bg-secondary rounded-t-lg"
                onClick={() => addBlock('markdown')}
              >
                <Type className="w-3.5 h-3.5 inline mr-2" /> Markdown 文本
              </button>
              <button
                className="w-full px-3 py-2 text-left text-sm hover:bg-bg-secondary"
                onClick={() => addBlock('chart')}
                disabled={!selectedQueryId}
              >
                📊 图表
              </button>
              <button
                className="w-full px-3 py-2 text-left text-sm hover:bg-bg-secondary rounded-b-lg"
                onClick={() => addBlock('table')}
                disabled={!selectedQueryId}
              >
                📋 表格
              </button>
            </div>
          </div>
          <button className="btn btn-primary text-xs py-1" onClick={exportHtml} disabled={notes.length === 0}>
            <Download className="w-3.5 h-3.5 inline mr-1" />
            导出 HTML
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sortedNotes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-text-muted">
            <FileText className="w-12 h-12 mb-3 opacity-30" />
            <p>点击「添加块」开始撰写分析笔记</p>
            <p className="text-xs mt-1">支持 Markdown 文本、图表、表格混合排版</p>
          </div>
        ) : (
          sortedNotes.map((block) => (
            <NoteBlockEditor
              key={block.id}
              block={block}
              onUpdate={(updates) => updateNote(block.id, updates)}
              onDelete={() => removeNote(block.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
