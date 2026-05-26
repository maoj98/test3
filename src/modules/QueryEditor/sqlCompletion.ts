import { CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';

interface TableInfo {
  name: string;
  columns: string[];
}

const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'LIKE', 'ORDER BY', 'GROUP BY', 'HAVING',
  'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'OUTER JOIN', 'ON', 'AS', 'DISTINCT',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'LIMIT', 'OFFSET', 'UNION', 'ALL', 'INSERT', 'UPDATE',
  'DELETE', 'CREATE', 'TABLE', 'DROP', 'ALTER', 'INDEX', 'VIEW', 'VALUES', 'SET',
];

export function sqlCompletionSource(tables: TableInfo[]) {
  return (context: CompletionContext): CompletionResult | null => {
    const nodeBefore = syntaxTree(context.state).resolveInner(context.pos, -1);
    const word = context.matchBefore(/[\w.]*/);

    if (!word || (word.from === word.to && !context.explicit)) {
      return null;
    }

    const text = word.text;
    let options: { label: string; type: string; info?: string }[] = [];

    if (text.includes('.')) {
      const [tableName] = text.split('.');
      const table = tables.find((t) => t.name.toLowerCase() === tableName.toLowerCase());
      if (table) {
        options = table.columns.map((col) => ({
          label: `${table.name}.${col}`,
          type: 'property',
          info: 'Column',
        }));
      }
    } else {
      options = [
        ...SQL_KEYWORDS.map((kw) => ({ label: kw, type: 'keyword', info: 'Keyword' })),
        ...tables.map((t) => ({ label: t.name, type: 'class', info: `Table (${t.columns.length} cols)` })),
      ];
    }

    return {
      from: word.from,
      options,
      filter: true,
    };
  };
}
