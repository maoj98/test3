## 1. 架构设计

本项目采用纯浏览器端（Client-Side Only）架构，无任何后端服务。所有数据处理、SQL 查询、图表渲染、会话存储均在浏览器中完成。

```mermaid
flowchart TD
    subgraph "浏览器端（Browser Side）"
        A["React 18 UI 层"] --> B["核心业务模块"]
        B --> C["DuckDB-WASM 查询引擎"]
        B --> D["IndexedDB 持久化层"]
        C --> E["Apache Arrow 数据格式"]
        F["用户上传文件"] --> G["FileReader / ArrayBuffer"]
        G --> C
    end

    subgraph "核心业务模块"
        B1["DataUploader"]
        B2["QueryEditor"]
        B3["ChartBuilder"]
        B4["Notebook"]
        B5["SessionManager"]
    end

    subgraph "可视化层"
        V1["ECharts 5 图表"]
        V2["CodeMirror 6 编辑器"]
        V3["react-markdown 笔记"]
        V4["TanStack Table 表格"]
    end

    A --> V1
    A --> V2
    A --> V3
    A --> V4
    B1 --> C
    B2 --> C
    B3 --> V1
    B4 --> V3
    B5 --> D
```

## 2. 技术选型

| 类别 | 技术 | 版本 | 说明 |
|------|------|------|------|
| 前端框架 | React | 18.x | UI 渲染基础 |
| 语言 | TypeScript | 5.x | 类型安全 |
| 构建工具 | Vite | 5.x | 快速开发构建 |
| 样式 | TailwindCSS | 3.x | 原子化 CSS |
| SQL 引擎 | DuckDB-WASM | 1.x | 浏览器端嵌入式列式数据库 |
| 数据格式 | Apache Arrow | 16.x | Parquet 文件解析、零拷贝数据传输 |
| 代码编辑器 | CodeMirror 6 | 6.x | SQL 语法高亮 + 自动补全 |
| 图表 | ECharts | 5.x | 交互式图表（折线/柱状/散点/热力图） |
| Markdown | react-markdown | 9.x | Markdown 渲染 |
| 图标 | Lucide React | 0.x | 线性图标库 |
| 表格 | TanStack Table | 8.x | 头less 表格核心（排序/分页/列宽） |
| 状态管理 | Zustand | 4.x | 轻量级状态管理 |
| 持久化 | IndexedDB (idb) | 7.x | 浏览器端异步键值存储 |
| 拖拽 | react-resizable-panels | 2.x | 三栏布局拖拽调整 |
| 下拉菜单 | @radix-ui | 1.x | 无障碍下拉/对话框组件 |

## 3. 路由定义

本项目为单页应用（SPA），无多路由。所有功能集中在工作台主页。

| 路由 | 用途 |
|------|------|
| `/` | 工作台主页（默认入口） |

## 4. 目录结构

```
src/
├── main.tsx                    # 应用入口
├── App.tsx                     # 顶层布局（三栏容器）
├── store/
│   └── workspaceStore.ts       # Zustand store：表、查询、图表、笔记、会话
├── modules/
│   ├── DataUploader/           # 数据上传 + 表结构树
│   │   ├── DataUploader.tsx
│   │   ├── SchemaTree.tsx
│   │   └── useFileParser.ts
│   ├── QueryEditor/            # SQL 编辑器 + 结果表格
│   │   ├── QueryEditor.tsx
│   │   ├── ResultTable.tsx
│   │   └── sqlCompletion.ts
│   ├── ChartBuilder/           # 图表构建
│   │   ├── ChartBuilder.tsx
│   │   ├── ChartConfigPanel.tsx
│   │   └── useChartData.ts
│   ├── Notebook/               # 分析笔记
│   │   ├── Notebook.tsx
│   │   ├── NoteBlock.tsx
│   │   └── exportHtml.ts
│   └── SessionManager/         # 会话管理
│       ├── SessionManager.tsx
│       └── sessionDb.ts        # IndexedDB 封装
├── services/
│   ├── duckdbService.ts        # DuckDB-WASM 单例 + 查询 API
│   └── arrowService.ts         # Apache Arrow 文件解析
├── components/
│   ├── ResizablePanels.tsx
│   └── IconButton.tsx
├── types/
│   └── index.ts                # 全局类型定义
├── hooks/
│   └── useDebounce.ts
├── styles/
│   └── index.css
└── index.html
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    DATA_TABLE {
        string id PK
        string name
        string file_name
        string file_type "CSV / Parquet"
        int row_count
    }
    TABLE_COLUMN {
        string id PK
        string table_id FK
        string name
        string type
        int position
    }
    QUERY_HISTORY {
        string id PK
        string sql
        datetime executed_at
        int row_count
        string result_snapshot
    }
    CHART_CONFIG {
        string id PK
        string query_id FK
        string chart_type "line/bar/scatter/heatmap"
        string x_field
        string y_field
        string color_field
        json extra_config
    }
    NOTE_BLOCK {
        string id PK
        string type "markdown/chart/table"
        string content
        int order_index
        string ref_id "chart 或 query 的引用"
    }
    WORKSPACE_SESSION {
        string id PK
        string name
        datetime saved_at
        json tables
        json queries
        json charts
        json notes
    }

    DATA_TABLE ||--o{ TABLE_COLUMN : has
    QUERY_HISTORY ||--o| CHART_CONFIG : generates
    WORKSPACE_SESSION ||--o{ DATA_TABLE : contains
    WORKSPACE_SESSION ||--o{ QUERY_HISTORY : contains
    WORKSPACE_SESSION ||--o{ NOTE_BLOCK : contains
```

### 5.2 TypeScript 类型定义

```typescript
// 表结构
interface DataTable {
  id: string;
  name: string;
  fileName: string;
  fileType: 'csv' | 'parquet';
  rowCount: number;
  columns: TableColumn[];
}

interface TableColumn {
  id: string;
  tableId: string;
  name: string;
  type: string;
  position: number;
}

// 查询历史
interface QueryHistory {
  id: string;
  sql: string;
  executedAt: number;
  rowCount: number;
  columns: TableColumn[];
}

// 图表配置
type ChartType = 'line' | 'bar' | 'scatter' | 'heatmap';

interface ChartConfig {
  id: string;
  queryId: string;
  chartType: ChartType;
  xField: string;
  yField: string;
  colorField?: string;
  extraConfig?: Record<string, unknown>;
}

// 笔记块
type NoteBlockType = 'markdown' | 'chart' | 'table';

interface NoteBlock {
  id: string;
  type: NoteBlockType;
  content: string;
  orderIndex: number;
  refId?: string;
}

// 会话快照
interface SessionSnapshot {
  id: string;
  name: string;
  savedAt: number;
  tables: DataTable[];
  queries: QueryHistory[];
  charts: ChartConfig[];
  notes: NoteBlock[];
}
```

### 5.3 IndexedDB 数据存储

使用 `idb` 库封装 IndexedDB 操作，数据库名 `data-workbench-db`，版本 1：

| Object Store | Key Path | 用途 |
|-------------|----------|------|
| `tables` | `id` | 存储上传的表元数据（不含原始文件） |
| `queries` | `id` | 存储 SQL 查询历史 |
| `charts` | `id` | 存储图表配置 |
| `notes` | `id` | 存储笔记块 |
| `sessions` | `id` | 存储完整会话快照 |

## 6. 核心接口设计

### 6.1 DuckDB 服务接口

```typescript
interface IDuckDBService {
  init(): Promise<void>;
  createTableFromCSV(tableName: string, fileBuffer: ArrayBuffer): Promise<DataTable>;
  createTableFromParquet(tableName: string, fileBuffer: ArrayBuffer): Promise<DataTable>;
  executeQuery(sql: string): Promise<{ columns: TableColumn[]; rows: any[] }>;
  getTableSchema(tableName: string): Promise<TableColumn[]>;
  dropTable(tableName: string): Promise<void>;
  listTables(): Promise<string[]>;
}
```

### 6.2 会话管理接口

```typescript
interface ISessionManager {
  saveSession(name: string): Promise<string>;
  loadSession(id: string): Promise<SessionSnapshot | null>;
  listSessions(): Promise<SessionSnapshot[]>;
  deleteSession(id: string): Promise<void>;
  clearAll(): Promise<void>;
  autoSave(): Promise<void>;
}
```

### 6.3 图表构建接口

```typescript
interface IChartBuilder {
  buildOption(config: ChartConfig, data: any[]): EChartsOption;
  exportAsPng(chart: ECharts, filename: string): void;
}
```

## 7. 外部依赖与 CDN

本项目完全本地安装依赖，不依赖外部 CDN：

| 依赖 | 用途 |
|------|------|
| `@duckdb/duckdb-wasm` | DuckDB-WASM 核心包 |
| `apache-arrow` | Parquet 文件解析、Arrow 数据操作 |
| `@codemirror/lang-sql` | SQL 语法支持 |
| `echarts` | 图表渲染 |
| `react-markdown` + `remark-gfm` | Markdown 渲染 |
| `zustand` | 轻量级状态管理 |
| `idb` | IndexedDB Promise 封装 |
| `@tanstack/react-table` | 交互式表格 |

## 8. 浏览器兼容

- 最低要求：Chrome 100+ / Edge 100+ / Firefox 100+ / Safari 15+
- 需要 WebAssembly 支持
- 需要 IndexedDB 支持
- 需要 FileReader API 支持
