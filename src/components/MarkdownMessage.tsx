/**
 * AOU AI Campus Assistant — file purpose
 * Safe Markdown renderer for assistant answers: headings, lists, code,
 * tables and source/evidence presentation.
 */

import React, { type ReactNode } from 'react';

/**
 * Converts simple inline Markdown (bold, code, links) into React nodes
 * without using dangerouslySetInnerHTML.
 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);

  return parts.map((part, index) => {
    const key = `${keyPrefix}-${index}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

/**
 * Normalises line endings and whitespace before block parsing.
 */
function normalizeMarkdown(content: string) {
  return content
    .replace(/\r\n/g, '\n')
    // Turn " * **Course**" into a real list item.
    .replace(/[ \t]+\*[ \t]+(?=\*\*)/g, '\n* ')
    // Turn " * Course" into a real list item.
    .replace(/[ \t]+\*[ \t]+(?=[A-Za-z0-9\u0600-\u06FF])/g, '\n* ')
    // Split inline numbered steps: "period. 2. Upload" -> newline.
    .replace(/([.!?:;])\s+(\d{1,2})[.)]\s+(?=\S)/g, '$1\n$2. ')
    // Normalize numbered items at line starts.
    .replace(/(^|\n)\s*(\d{1,2})[.)]\s+/g, '$1$2. ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Splits a Markdown table row into trimmed cell values.
 */
function splitTableRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/**
 * Detects the separator row that follows a Markdown table header.
 */
function isTableSeparator(line: string) {
  if (!line.includes('|')) return false;
  const cells = splitTableRow(line);
  return cells.length > 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

/**
 * Detects a pipe-delimited Markdown table row.
 */
function isTableRow(line: string) {
  return line.includes('|') && line.trim().length > 0;
}

interface MarkdownMessageProps {
  content: string;
  className?: string;
}

/**
 * Renders assistant Markdown as structured React elements.
 * Why: answers are untrusted text; structured rendering avoids raw HTML injection.
 */
export const MarkdownMessage: React.FC<MarkdownMessageProps> = ({ content, className = '' }) => {
  const lines = normalizeMarkdown(content).split('\n');
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];
  let listKind: 'ul' | 'ol' | null = null;
  let listStart = 1;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const text = paragraph.join(' ').trim();
    if (text) {
      blocks.push(
        <p key={`p-${blocks.length}`} className="mb-gutter-sm last:mb-0">
          {renderInline(text, `p-${blocks.length}`)}
        </p>
      );
    }
    paragraph = [];
  };

  const flushList = () => {
    if (list.length === 0 || !listKind) return;
    const items = list;
    const kind = listKind;
    list = [];
    listKind = null;

    const children = items.map((item, index) => (
      <li key={`li-${blocks.length}-${index}`}>{renderInline(item, `li-${blocks.length}-${index}`)}</li>
    ));

    blocks.push(
      kind === 'ol' ? (
        <ol
          key={`ol-${blocks.length}`}
          start={listStart}
          className="list-decimal list-outside ps-gutter-lg mb-gutter-sm space-y-1.5 last:mb-0"
        >
          {children}
        </ol>
      ) : (
        <ul
          key={`ul-${blocks.length}`}
          className="list-disc list-outside ps-gutter-lg mb-gutter-sm space-y-1 last:mb-0"
        >
          {children}
        </ul>
      )
    );
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    // Markdown pipe table: header row followed by | --- | --- |
    if (
      isTableRow(trimmed) &&
      index + 1 < lines.length &&
      isTableSeparator(lines[index + 1])
    ) {
      flushParagraph();
      flushList();

      const headers = splitTableRow(trimmed);
      const rows: string[][] = [];
      index += 2;

      while (index < lines.length && isTableRow(lines[index])) {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }
      index -= 1;

      blocks.push(
        <div
          key={`table-${blocks.length}`}
          className="w-full overflow-x-auto mb-gutter-md last:mb-0"
        >
          <table className="min-w-full border-collapse text-body-md">
            <thead>
              <tr>
                {headers.map((header, cellIndex) => (
                  <th
                    key={`th-${cellIndex}`}
                    className="border-b border-light-outline dark:border-dark-outline px-2 py-1.5 text-start font-semibold whitespace-nowrap"
                  >
                    {renderInline(header, `th-${cellIndex}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`tr-${rowIndex}`}>
                  {headers.map((_, cellIndex) => (
                    <td
                      key={`td-${rowIndex}-${cellIndex}`}
                      className="border-b border-light-outline dark:border-dark-outline px-2 py-1.5 align-top"
                    >
                      {renderInline(row[cellIndex] ?? '', `td-${rowIndex}-${cellIndex}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    const ordered = trimmed.match(/^(\d{1,2})[.)]\s+(.*)$/);
    const bullet = trimmed.match(/^[*-]\s+(.*)$/);

    if (ordered || bullet) {
      flushParagraph();
      const kind: 'ul' | 'ol' = ordered ? 'ol' : 'ul';

      if (listKind && listKind !== kind) flushList();
      if (!listKind) {
        listKind = kind;
        listStart = ordered ? Number(ordered[1]) : 1;
      }

      list.push(ordered ? ordered[2] : bullet?.[1] ?? '');
      continue;
    }

    flushList();
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();

  return <div className={className}>{blocks}</div>;
};
