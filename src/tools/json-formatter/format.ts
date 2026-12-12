export type IndentOption = '2' | '4' | 'tab'

export interface FormatJsonOptions {
  indent: IndentOption
  minify: boolean
  sortKeys: boolean
}

export interface FormatJsonResult {
  formatted: string
  error: string | null
}

/** Recursively sort object keys alphabetically while preserving array order. */
export function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep)
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>
    const sorted = Object.create(null) as Record<string, unknown>
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortKeysDeep(record[key])
    }
    return sorted
  }
  return value
}

/** Format a JSON.parse error message with line and column numbers when position metadata is available. */
export function formatJsonError(message: string, source: string): string {
  const lineColMatch = message.match(/line\s+(\d+)\s+column\s+(\d+)/i)
  if (lineColMatch) {
    return `Line ${lineColMatch[1]}, column ${lineColMatch[2]}: ${message}`
  }

  const posMatch = message.match(/at position\s+(\d+)/i)
  if (posMatch) {
    const pos = Math.max(0, Math.min(source.length, Number(posMatch[1])))
    const before = source.slice(0, pos)
    const lines = before.split('\n')
    const line = lines.length
    const column = lines[lines.length - 1].length + 1
    return `Line ${line}, column ${column}: ${message}`
  }

  return message
}

/** Parse and format JSON text using the requested indent, minify, and key-sorting options. */
export function formatJson(input: string, options: FormatJsonOptions): FormatJsonResult {
  if (!input.trim()) {
    return { formatted: '', error: null }
  }

  try {
    const parsed: unknown = JSON.parse(input)
    const normalized = options.sortKeys ? sortKeysDeep(parsed) : parsed
    if (options.minify) {
      return { formatted: JSON.stringify(normalized), error: null }
    }
    const space = options.indent === 'tab' ? '\t' : options.indent === '4' ? 4 : 2
    return { formatted: JSON.stringify(normalized, null, space), error: null }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON'
    return { formatted: '', error: formatJsonError(message, input) }
  }
}
