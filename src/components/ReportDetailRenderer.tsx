import React from 'react';

interface ReportDetailRendererProps {
  description: string;
}

export default function ReportDetailRenderer({ description }: ReportDetailRendererProps) {
  if (!description) {
    return <p className="text-xs text-neutral-500 italic">Tidak ada deskripsi.</p>;
  }

  const lines = description.split('\n');
  const blocks: React.ReactNode[] = [];
  
  let currentTableLines: string[] = [];

  const flushTable = (index: number) => {
    if (currentTableLines.length === 0) return;
    
    // Parse table
    const tableRows = currentTableLines.map(line => {
      // Split by |, and remove empty elements at start and end
      const cells = line.split('|');
      if (cells[0] === '') cells.shift();
      if (cells[cells.length - 1] === '') cells.pop();
      return cells.map(cell => cell.trim());
    });

    let headers: string[] = [];
    let rows: string[][] = [];
    
    if (tableRows.length > 0) {
      headers = tableRows[0];
      const secondRow = tableRows[1];
      const hasDivider = secondRow && secondRow.every(cell => /^:?-+:?$/.test(cell) || cell === '');
      rows = hasDivider ? tableRows.slice(2) : tableRows.slice(1);
    }

    if (headers.length > 0) {
      blocks.push(
        <div key={`table-${index}`} className="my-3 overflow-x-auto rounded-xl border border-neutral-300 shadow-xs">
          <table className="w-full text-[11px] text-left border-collapse bg-white">
            <thead className="bg-neutral-50 text-[10px] font-bold text-neutral-600 uppercase tracking-wider border-b border-neutral-300">
              <tr>
                {headers.map((h, i) => (
                  <th key={i} className="px-3 py-2 font-black border-r border-neutral-200 last:border-r-0">
                    {parseInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-neutral-50/50 transition-colors">
                  {row.map((cell, cellIdx) => (
                    <td key={cellIdx} className="px-3 py-1.5 border-r border-neutral-200 last:border-r-0 text-neutral-800 font-medium">
                      {parseInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    
    currentTableLines = [];
  };

  const parseInline = (text: string) => {
    if (!text) return '';
    
    // Check if it's purely bold markdown
    const parts: React.ReactNode[] = [];
    let remaining = text;
    const boldRegex = /\*\*([^*]+)\*\*/g;
    let match;
    let lastIndex = 0;

    while ((match = boldRegex.exec(remaining)) !== null) {
      const preceding = remaining.substring(lastIndex, match.index);
      if (preceding) {
        parts.push(preceding);
      }
      parts.push(
        <strong key={match.index} className="font-extrabold text-neutral-900">
          {match[1]}
        </strong>
      );
      lastIndex = boldRegex.lastIndex;
    }
    
    const trailing = remaining.substring(lastIndex);
    if (trailing) {
      parts.push(trailing);
    }

    return parts.length > 0 ? <>{parts}</> : text;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (line.startsWith('|')) {
      currentTableLines.push(rawLine);
    } else {
      if (currentTableLines.length > 0) {
        flushTable(i);
      }

      if (line === '') {
        continue;
      }

      if (line.startsWith('---')) {
        blocks.push(<hr key={`hr-${i}`} className="my-3 border-t border-neutral-300" />);
      } else if (line.startsWith('####')) {
        const title = line.replace(/^####+\s*/, '');
        blocks.push(
          <h5 key={`h5-${i}`} className="text-xs font-black uppercase text-indigo-700 tracking-wider mt-3 mb-1.5 flex items-center gap-1.5 border-b border-indigo-150 pb-1">
            {parseInline(title)}
          </h5>
        );
      } else if (line.startsWith('###')) {
        const title = line.replace(/^###+\s*/, '');
        blocks.push(
          <h4 key={`h4-${i}`} className="text-xs font-black uppercase text-neutral-800 tracking-wider mt-4 mb-2 flex items-center gap-1.5 border-b border-neutral-300 pb-1">
            {parseInline(title)}
          </h4>
        );
      } else if (line.startsWith('##')) {
        const title = line.replace(/^##+\s*/, '');
        blocks.push(
          <h3 key={`h3-${i}`} className="text-sm font-black text-neutral-905 mt-4 mb-2">
            {parseInline(title)}
          </h3>
        );
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        const item = line.replace(/^[-*]\s+/, '');
        blocks.push(
          <div key={`li-${i}`} className="flex items-start gap-2 pl-2 my-1 text-xs text-neutral-800 font-medium leading-relaxed">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
            <span>{parseInline(item)}</span>
          </div>
        );
      } else {
        blocks.push(
          <p key={`p-${i}`} className="text-xs text-neutral-700 leading-relaxed font-semibold my-1">
            {parseInline(line)}
          </p>
        );
      }
    }
  }

  if (currentTableLines.length > 0) {
    flushTable(lines.length);
  }

  return <div className="space-y-1 text-left print:text-black">{blocks}</div>;
}
