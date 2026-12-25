export interface ParsedCell {
  text: string;
  raw: string;
  url: string | null;
}

export interface ParsedTable {
  headers: string[];
  rows: ParsedCell[][];
}

export function stripMarkdown(input: string): string {
  return input
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\times/g, '×')
    .replace(/\{,\}/g, ',')
    .replace(/\$\s*\\sqrt\{([^}]+)\}\s*\$/g, '√($1)')
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/_\{([^}]+)\}/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractMarkdownLink(input: string): { text: string; url: string | null } {
  const match = input.match(/\[([^\]]+)\]\(([^)]+)\)/);
  const url = match ? match[2].trim() : null;
  return { text: stripMarkdown(input), url };
}

/**
 * Parses Brazilian/US formatted numbers found in the RAG markdown:
 * "R$ 12.345,67" -> 12345.67
 * "-5,40%" -> -5.4
 * "US$ 1.250,00" -> 1250
 * "1,03802000" -> 1.03802
 * "—" -> null
 */
export function parseBrNumber(input: string | null | undefined): number | null {
  if (!input) return null;
  const cleaned = stripMarkdown(input);
  if (!cleaned || cleaned === '—' || cleaned === '-' || cleaned.toLowerCase() === 'n/a') {
    return null;
  }

  // Extract first signed number token
  const match = cleaned.match(/[-+]?\d[\d.,]*/);
  if (!match) return null;

  let token = match[0];
  const hasComma = token.includes(',');
  const hasDot = token.includes('.');

  if (hasComma && hasDot) {
    // Brazilian style: 1.234,56 -> 1234.56
    if (token.lastIndexOf(',') > token.lastIndexOf('.')) {
      token = token.replace(/\./g, '').replace(',', '.');
    } else {
      token = token.replace(/,/g, '');
    }
  } else if (hasComma) {
    token = token.replace(',', '.');
  } else if (hasDot) {
    // If multiple dots (e.g. 1.234.567), they are thousand separators
    const dotCount = (token.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      token = token.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(token);
  return Number.isFinite(parsed) ? parsed : null;
}

export function splitMarkdownSections(markdown: string): { heading: string; level: number; body: string }[] {
  const lines = markdown.split(/\r?\n/);
  const sections: { heading: string; level: number; body: string }[] = [];
  let currentHeading = '__root__';
  let currentLevel = 0;
  let buffer: string[] = [];

  for (const line of lines) {
    const m = line.match(/^(#{1,6})\s+(.+)$/);
    if (m) {
      if (buffer.length > 0 || currentHeading !== '__root__') {
        sections.push({
          heading: stripMarkdown(currentHeading),
          level: currentLevel,
          body: buffer.join('\n'),
        });
      }
      currentLevel = m[1].length;
      currentHeading = m[2];
      buffer = [];
    } else {
      buffer.push(line);
    }
  }

  if (buffer.length > 0 || currentHeading !== '__root__') {
    sections.push({
      heading: stripMarkdown(currentHeading),
      level: currentLevel,
      body: buffer.join('\n'),
    });
  }

  return sections;
}

export function extractTables(markdownBlock: string): ParsedTable[] {
  const lines = markdownBlock.split(/\r?\n/);
  const tables: ParsedTable[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    const next = i + 1 < lines.length ? lines[i + 1].trim() : '';

    if (
      line.startsWith('|') &&
      line.endsWith('|') &&
      next.startsWith('|') &&
      /^[\s|:-]+$/.test(next) &&
      next.includes('-')
    ) {
      const headers = splitTableRow(line).map((c) => stripMarkdown(c));
      i += 2;
      const rows: ParsedCell[][] = [];
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine.startsWith('|') || !rowLine.includes('|')) break;
        const cells = splitTableRow(rowLine).map((raw) => {
          const { text, url } = extractMarkdownLink(raw);
          return { text, raw: raw.trim(), url };
        });
        if (cells.length > 0) {
          rows.push(cells);
        }
        i++;
      }
      tables.push({ headers, rows });
    } else {
      i++;
    }
  }

  return tables;
}

function splitTableRow(rowLine: string): string[] {
  let trimmed = rowLine.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|');
}

export function findSection(
  sections: { heading: string; level: number; body: string }[],
  matcher: RegExp
): { heading: string; level: number; body: string } | undefined {
  return sections.find((s) => matcher.test(s.heading));
}
