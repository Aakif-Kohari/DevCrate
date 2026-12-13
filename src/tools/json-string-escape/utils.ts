export interface EscapeOptions {
  wrapInQuotes: boolean
  escapeNonAscii: boolean
}

export function escapeJsonString(text: string, options: EscapeOptions): string {
  // JSON.stringify produces a valid quoted JSON string literal handling quotes,
  // backslashes, control chars, and line terminators.
  let escaped = JSON.stringify(text).slice(1, -1)

  if (options.escapeNonAscii) {
    let asciiOnly = ''
    for (let index = 0; index < escaped.length; index += 1) {
      const codeUnit = escaped.charCodeAt(index)
      if (codeUnit > 0x7f) {
        asciiOnly += `\\u${codeUnit.toString(16).padStart(4, '0')}`
      } else {
        asciiOnly += escaped[index]
      }
    }
    escaped = asciiOnly
  }

  return options.wrapInQuotes ? `"${escaped}"` : escaped
}

export function unescapeJsonString(raw: string): { output: string; error: string | null } {
  const trimmed = raw.trim()
  const literal =
    trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2 ? trimmed : `"${raw}"`

  try {
    const parsed: unknown = JSON.parse(literal)
    if (typeof parsed !== 'string') {
      return { output: '', error: 'Input did not evaluate to a JSON string.' }
    }
    return { output: parsed, error: null }
  } catch (caught) {
    const detail = caught instanceof Error ? caught.message : 'Invalid escape sequence.'
    return { output: '', error: `Invalid JSON string escape sequence: ${detail}` }
  }
}
