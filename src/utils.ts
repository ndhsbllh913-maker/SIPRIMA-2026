import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function compressImage(base64Str: string, maxWidth = 500, maxHeight = 500, quality = 0.55): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);

      // Iterative quality reduction to fit Google Sheets cell string length limit
      let currentQuality = quality;
      let result = canvas.toDataURL('image/jpeg', currentQuality);

      while (result.length > 45000 && currentQuality > 0.15) {
        currentQuality -= 0.08;
        result = canvas.toDataURL('image/jpeg', currentQuality);
      }

      // If it is STILL too long, make the image dimension even smaller (e.g. max 320x320) and compress again
      if (result.length > 45000) {
        const smallerCanvas = document.createElement('canvas');
        const scaleFactor = 0.7;
        smallerCanvas.width = width * scaleFactor;
        smallerCanvas.height = height * scaleFactor;
        const sCtx = smallerCanvas.getContext('2d');
        sCtx?.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
        
        currentQuality = 0.45;
        result = smallerCanvas.toDataURL('image/jpeg', currentQuality);
        while (result.length > 45000 && currentQuality > 0.1) {
          currentQuality -= 0.08;
          result = smallerCanvas.toDataURL('image/jpeg', currentQuality);
        }
      }

      resolve(result);
    };
  });
}

export function cleanOfficerName(name: string): string {
  if (!name) return '';
  // Remove any parenthesized designation (e.g., "(Teknisi)", "(Kordinator Teknisi)", etc.)
  let cleaned = name.replace(/\s*\([^)]*\)/g, '');
  // Also clean trailing hyphens or "Teknisi" labels if any
  cleaned = cleaned.replace(/\s*-\s*(Teknisi|Kantor|Asrama|Keamanan|Kebersihan|Layanan).*/gi, '');
  return cleaned.trim();
}

export function renderMarkdownToHtml(description: string): string {
  if (!description) return '-';
  const lines = description.split('\n');
  let html = '';
  let tableLines: string[] = [];

  const flushTable = () => {
    if (tableLines.length === 0) return;
    const tableRows = tableLines.map(line => {
      const cells = line.trim().split('|');
      if (cells[0] === '') cells.shift();
      if (cells[cells.length - 1] === '') cells.pop();
      return cells.map(cell => cell.trim());
    });

    if (tableRows.length > 0) {
      const headers = tableRows[0];
      const secondRow = tableRows[1];
      const hasDivider = secondRow && secondRow.every(cell => /^:?-+:?$/.test(cell) || cell === '');
      const rows = hasDivider ? tableRows.slice(2) : tableRows.slice(1);

      html += `<div style="margin: 12px 0; border: 1px solid #ccc; border-radius: 8px; overflow: hidden; font-family: 'Times New Roman', serif;">`;
      html += `<table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 10.5pt;">`;
      
      // Render head
      html += `<thead style="background-color: #f7f7f7; border-bottom: 2px solid #ccc; font-weight: bold;"><tr>`;
      headers.forEach(h => {
        html += `<th style="padding: 6px 10px; border-right: 1px solid #ddd; font-weight: bold;">${parseInlineHtml(h)}</th>`;
      });
      html += `</tr></thead>`;

      // Render body
      html += `<tbody>`;
      rows.forEach(row => {
        html += `<tr style="border-bottom: 1px solid #eee;">`;
        row.forEach(cell => {
          html += `<td style="padding: 6px 10px; border-right: 1px solid #ddd; color: #333;">${parseInlineHtml(cell)}</td>`;
        });
        html += `</tr>`;
      });
      html += `</tbody></table></div>`;
    }
    tableLines = [];
  };

  function parseInlineHtml(text: string): string {
    if (!text) return '';
    // replace bold **text** with <strong>text</strong>
    return text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('|')) {
      tableLines.push(lines[i]);
    } else {
      flushTable();
      if (line === '') {
        continue;
      }
      if (line.startsWith('---')) {
        html += `<hr style="margin: 12px 0; border: 0; border-top: 1px solid #bbb;" />`;
      } else if (line.startsWith('###')) {
        const title = line.replace(/^###+\s*/, '');
        html += `<h4 style="font-size: 11pt; color: #1e3a8a; text-transform: uppercase; margin: 15px 0 5px 0; border-bottom: 1px solid #ddd; padding-bottom: 3px; font-weight: bold;">${parseInlineHtml(title)}</h4>`;
      } else if (line.startsWith('##')) {
        const title = line.replace(/^##+\s*/, '');
        html += `<h3 style="font-size: 12pt; color: #111; margin: 15px 0 5px 0; font-weight: bold;">${parseInlineHtml(title)}</h3>`;
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        const item = line.replace(/^[-*]\s+/, '');
        html += `<div style="margin: 4px 0; padding-left: 12px; font-size: 10.5pt; text-align: left;">• ${parseInlineHtml(item)}</div>`;
      } else {
        html += `<p style="margin: 4px 0; font-size: 10.5pt; text-align: left;">${parseInlineHtml(line)}</p>`;
      }
    }
  }
  flushTable();

  return html;
}

export function generateUniqueId(prefix: 'REP' | 'SP' | 'AST' | 'PJ'): string {
  const now = new Date();
  const year = now.getFullYear().toString().substring(2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const date = now.getDate().toString().padStart(2, '0');
  const hours = now.getHours().toString().padStart(2, '0');
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const seconds = now.getSeconds().toString().padStart(2, '0');
  const rand = Math.floor(100 + Math.random() * 900); // 3-digit random suffix
  
  if (prefix === 'REP') {
    return `REP-${year}${month}${date}-${hours}${minutes}${seconds}-${rand}`;
  } else if (prefix === 'SP') {
    return `SP-${year}${month}${date}-${hours}${minutes}-${rand}`;
  } else if (prefix === 'PJ') {
    return `PJ-${year}${month}${date}-${hours}${minutes}-${rand}`;
  } else {
    // AST
    return `AST-${year}${month}${date}-${rand}`;
  }
}
