import * as React from "react";

interface SqlCodeEditorProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onRun?: () => void;
  readonly placeholder?: string;
}

const SQL_KEYWORDS = new Set([
  "SELECT",
  "FROM",
  "WHERE",
  "GROUP",
  "BY",
  "ORDER",
  "HAVING",
  "LIMIT",
  "OFFSET",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "FULL",
  "OUTER",
  "CROSS",
  "ON",
  "AS",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "TRUE",
  "FALSE",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "DISTINCT",
  "UNION",
  "ALL",
  "WITH",
  "ASC",
  "DESC",
  "NULLS",
  "FIRST",
  "LAST",
  "CAST",
  "TRY_CAST",
  "BETWEEN",
  "LIKE",
  "ILIKE",
  "EXISTS",
  "CREATE",
  "VIEW",
  "REPLACE",
  "DESCRIBE",
  "SHOW",
  "TABLES",
  "COUNT",
  "SUM",
  "AVG",
  "MIN",
  "MAX",
  "ABS",
  "COALESCE",
  "DATE_TRUNC",
  "STRPTIME",
  "STRFTIME",
  "READ_CSV_AUTO",
]);

function highlightSqlTokens(code: string): React.ReactNode[] {
  const tokenRegex = /(--[^\n]*|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null = tokenRegex.exec(code);

  while (match !== null) {
    if (match.index > lastIndex) {
      parts.push(code.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${match.index}-${token.length}`;
    if (token.startsWith("--")) {
      parts.push(
        <span key={key} className="text-muted-foreground italic">
          {token}
        </span>,
      );
    } else if (token.startsWith("'")) {
      parts.push(
        <span key={key} className="text-emerald-600 dark:text-emerald-400">
          {token}
        </span>,
      );
    } else if (/^\d/.test(token)) {
      parts.push(
        <span key={key} className="text-amber-600 dark:text-amber-400">
          {token}
        </span>,
      );
    } else if (SQL_KEYWORDS.has(token.toUpperCase())) {
      parts.push(
        <span key={key} className="font-semibold text-blue-600 dark:text-blue-400">
          {token}
        </span>,
      );
    } else {
      parts.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
    match = tokenRegex.exec(code);
  }

  if (lastIndex < code.length) {
    parts.push(code.slice(lastIndex));
  }

  return parts;
}

export function SqlCodeEditor({
  value,
  onChange,
  onRun,
  placeholder = "Write DuckDB SQL here... (Ctrl+Enter to run)",
}: SqlCodeEditorProps) {
  const preRef = React.useRef<HTMLPreElement | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  const lineCount = React.useMemo(() => Math.max(1, value.split("\n").length), [value]);

  const handleScroll = () => {
    if (preRef.current && textareaRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      onRun?.();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextValue = `${value.slice(0, start)}  ${value.slice(end)}`;
      onChange(nextValue);
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-background font-mono text-xs">
      {/* Line numbers */}
      <div className="w-10 shrink-0 border-r border-border bg-muted/25 py-3 pr-2 text-right leading-5 text-muted-foreground select-none">
        {Array.from({ length: lineCount }, (_, idx) => (
          <div key={idx + 1}>{idx + 1}</div>
        ))}
      </div>

      {/* Editor overlay */}
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 overflow-hidden whitespace-pre p-3 font-mono text-xs leading-5 text-foreground"
        >
          {value ? highlightSqlTokens(value) : <span className="text-muted-foreground">{placeholder}</span>}
          {"\n"}
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label="SQL Query Editor"
          className="relative z-10 h-full w-full resize-none overflow-auto bg-transparent p-3 font-mono text-xs leading-5 text-transparent caret-foreground focus:outline-none selection:bg-primary/20"
        />
      </div>
    </div>
  );
}
