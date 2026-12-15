export type ColumnAlignment = 'left' | 'center' | 'right'

const ALIGNMENT_TOKEN: Record<ColumnAlignment, string> = {
  left: ':---',
  center: ':---:',
  right: '---:',
}

export function parseCsvRows(raw: string): { rows: string[][]; error: string | null } {
  if (!raw.trim()) {
    return { rows: [], error: null }
  }

  const rows: string[][] = []
  let currentRow: string[] = []
  let currentCell = ''
  let inQuotes = false
  let recordStarted = false

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]

    if (inQuotes) {
      if (ch === '"') {
        if (raw[i + 1] === '"') {
          currentCell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        currentCell += ch
      }
      continue
    }

    if (ch === '"') {
      if (currentCell.length === 0) {
        inQuotes = true
        recordStarted = true
      } else {
        return { rows: [], error: 'Unexpected quote inside unquoted CSV field.' }
      }
    } else if (ch === ',') {
      currentRow.push(currentCell)
      currentCell = ''
      recordStarted = true
    } else if (ch === '\r') {
      if (raw[i + 1] === '\n') i += 1
      currentRow.push(currentCell)
      rows.push(currentRow)
      currentRow = []
      currentCell = ''
      recordStarted = false
    } else if (ch === '\n') {
      currentRow.push(currentCell)
      rows.push(currentRow)
      currentRow = []
      currentCell = ''
      recordStarted = false
    } else {
      currentCell += ch
      recordStarted = true
    }
  }

  if (inQuotes) {
    return { rows: [], error: 'Unterminated quoted CSV field.' }
  }

  if (recordStarted || currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell)
    rows.push(currentRow)
  }

  return { rows, error: null }
}

function escapeMarkdownCell(cell: string): string {
  return cell
    .replace(/[\\|]/g, (match) => `\\${match}`)
    .replace(/<br\s*\/?>/gi, (tag) => `\\${tag}`)
    .replace(/\r\n|\r|\n/g, '<br>')
}

function maxRowLength(rows: ReadonlyArray<ReadonlyArray<string>>): number {
  let max = 0
  for (const row of rows) {
    if (row.length > max) max = row.length
  }
  return max
}

export function csvToMarkdownTable(
  rawCsv: string,
  alignments: ReadonlyArray<ColumnAlignment> = [],
): {
  output: string
  headers: string[]
  columnCount: number
  error: string | null
} {
  const { rows, error } = parseCsvRows(rawCsv)
  if (error) {
    return { output: '', headers: [], columnCount: 0, error }
  }
  if (rows.length === 0) {
    return { output: '', headers: [], columnCount: 0, error: null }
  }

  const columnCount = maxRowLength(rows)
  const padRow = (row: string[]): string[] => {
    const padded = row.slice()
    while (padded.length < columnCount) {
      padded.push('')
    }
    return padded
  }

  const normalizedRows = rows.map(padRow)
  const headerRow = normalizedRows[0]
  const separatorCells = Array.from(
    { length: columnCount },
    (_, colIdx) => ALIGNMENT_TOKEN[alignments[colIdx] ?? 'left'],
  )

  const formatLine = (cells: string[]) => `| ${cells.map(escapeMarkdownCell).join(' | ')} |`
  const lines = [
    formatLine(headerRow),
    `| ${separatorCells.join(' | ')} |`,
    ...normalizedRows.slice(1).map(formatLine),
  ]

  return {
    output: lines.join('\n'),
    headers: headerRow,
    columnCount,
    error: null,
  }
}

function splitMarkdownRow(line: string): string[] {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) {
    trimmed = trimmed.slice(1)
  }

  const cells: string[] = []
  let current = ''
  let endedWithDelimiter = false
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i]
    const next = trimmed[i + 1]
    if (ch === '\\' && (next === '\\' || next === '|' || next === '<')) {
      current += next
      i += 1
      endedWithDelimiter = false
    } else if (ch === '<') {
      const breakTag = /^<br\s*\/?>/i.exec(trimmed.slice(i))
      if (breakTag) {
        current += '\n'
        i += breakTag[0].length - 1
      } else {
        current += ch
      }
      endedWithDelimiter = false
    } else if (ch === '|') {
      cells.push(current.trim())
      current = ''
      endedWithDelimiter = true
    } else {
      current += ch
      endedWithDelimiter = false
    }
  }
  if (!endedWithDelimiter) {
    cells.push(current.trim())
  }
  return cells
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((cell) => /^:?-{1,}:?$/.test(cell.replace(/\s+/g, '')))
}

function formatCsvCell(cell: string): string {
  if (/[",\r\n]/.test(cell)) {
    return `"${cell.replace(/"/g, '""')}"`
  }
  return cell
}

export function markdownTableToCsv(rawMarkdown: string): {
  output: string
  error: string | null
} {
  if (!rawMarkdown.trim()) {
    return { output: '', error: null }
  }

  const lines = rawMarkdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return {
      output: '',
      error: 'Markdown table must include a header row and an alignment separator row.',
    }
  }

  const parsedLines = lines.map(splitMarkdownRow)
  if (!isSeparatorRow(parsedLines[1]) || parsedLines[1].length !== parsedLines[0].length) {
    return {
      output: '',
      error:
        'Row 2 must be a Markdown table separator row matching the header column count (for example | :--- | :---: |).',
    }
  }

  const dataRows = [parsedLines[0], ...parsedLines.slice(2)]
  const columnCount = maxRowLength(dataRows)
  const csvLines = dataRows.map((row) => {
    const padded = row.slice()
    while (padded.length < columnCount) {
      padded.push('')
    }
    if (padded.length === 1 && padded[0] === '') {
      return '""'
    }
    return padded.map(formatCsvCell).join(',')
  })

  return { output: csvLines.join('\n'), error: null }
}
