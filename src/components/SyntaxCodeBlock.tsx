import React from 'react';

interface SyntaxCodeBlockProps {
  code: string;
  showLineNumbers?: boolean;
  className?: string;
}

const PYTHON_KEYWORDS = new Set([
  'if',
  'elif',
  'else',
  'for',
  'while',
  'in',
  'and',
  'or',
  'not',
  'break',
  'continue',
  'True',
  'False',
  'None',
  'def',
  'return',
  'import',
  'from',
  'as',
  'pass',
]);

const PYTHON_BUILTINS = new Set(['print', 'input', 'range', 'int', 'float', 'str', 'len', 'type']);

function highlightLine(line: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < line.length) {
    // Comments
    if (line[i] === '#') {
      tokens.push(
        <span key={key++} className="text-slate-400 italic">
          {line.slice(i)}
        </span>
      );
      break;
    }

    // Strings
    if (line[i] === '"' || line[i] === "'") {
      const quote = line[i];
      let j = i + 1;
      while (j < line.length && line[j] !== quote) {
        if (line[j] === '\\' && j + 1 < line.length) j += 2;
        else j++;
      }
      const str = line.slice(i, Math.min(j + 1, line.length));
      tokens.push(
        <span key={key++} className="text-emerald-300">
          {str}
        </span>
      );
      i = j + 1;
      continue;
    }

    // Numbers
    if (/\d/.test(line[i]) && (i === 0 || !/[a-zA-Z_]/.test(line[i - 1]))) {
      let j = i;
      while (j < line.length && /[\d.]/.test(line[j])) j++;
      tokens.push(
        <span key={key++} className="text-amber-300">
          {line.slice(i, j)}
        </span>
      );
      i = j;
      continue;
    }

    // Identifiers / Keywords / Builtins
    if (/[a-zA-Z_]/.test(line[i])) {
      let j = i;
      while (j < line.length && /[a-zA-Z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      if (PYTHON_KEYWORDS.has(word)) {
        tokens.push(
          <span key={key++} className="text-indigo-300 font-medium">
            {word}
          </span>
        );
      } else if (PYTHON_BUILTINS.has(word)) {
        tokens.push(
          <span key={key++} className="text-sky-300">
            {word}
          </span>
        );
      } else {
        tokens.push(
          <span key={key++} className="text-slate-100">
            {word}
          </span>
        );
      }
      i = j;
      continue;
    }

    // Operators / Punctuation
    if (/[=<>!+\-*/%():,]/.test(line[i])) {
      tokens.push(
        <span key={key++} className="text-slate-300">
          {line[i]}
        </span>
      );
      i++;
      continue;
    }

    tokens.push(<span key={key++}>{line[i]}</span>);
    i++;
  }

  return tokens.length > 0 ? tokens : [<span key={0}>&nbsp;</span>];
}

export const SyntaxCodeBlock: React.FC<SyntaxCodeBlockProps> = ({
  code,
  showLineNumbers = true,
  className = '',
}) => {
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  return (
    <div
      className={`rounded-xl bg-slate-900 border border-slate-800 overflow-x-auto text-sm font-mono ${className}`}
    >
      <div className="py-3.5 px-4 min-w-max">
        {lines.map((line, index) => (
          <div key={index} className="flex items-start leading-6">
            {showLineNumbers && (
              <span className="select-none w-8 shrink-0 text-right pr-4 text-xs text-slate-500 tabular-nums leading-6">
                {index + 1}
              </span>
            )}
            <code className="whitespace-pre text-slate-100">{highlightLine(line)}</code>
          </div>
        ))}
      </div>
    </div>
  );
};
