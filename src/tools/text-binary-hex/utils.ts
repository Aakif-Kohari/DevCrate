export type ByteFormat = 'binary' | 'hex' | 'decimal' | 'octal'
export type ByteSeparator = 'space' | 'comma' | 'none'

export interface EncodeOptions {
  format: ByteFormat
  separator: ByteSeparator
  hexPrefix: boolean
}

const SEPARATOR_MAP: Record<ByteSeparator, string> = {
  space: ' ',
  comma: ', ',
  none: '',
}

export function encodeTextToBytes(text: string, options: EncodeOptions): string {
  if (!text) return ''

  const bytes = new TextEncoder().encode(text)
  const parts = Array.from(bytes, (byte) => {
    switch (options.format) {
      case 'binary':
        return byte.toString(2).padStart(8, '0')
      case 'hex': {
        const hex = byte.toString(16).padStart(2, '0')
        return options.hexPrefix ? `0x${hex}` : hex
      }
      case 'decimal':
        return byte.toString(10)
      case 'octal':
        return byte.toString(8).padStart(3, '0')
    }
  })

  return parts.join(SEPARATOR_MAP[options.separator])
}

function splitByteTokens(raw: string, format: ByteFormat): string[] {
  const trimmed = raw.trim()
  if (!trimmed) return []

  if (/[\s,]/.test(trimmed)) {
    return trimmed.split(/[\s,]+/).filter(Boolean)
  }

  if (format === 'binary' && trimmed.length > 8) {
    const chunks: string[] = []
    for (let i = 0; i < trimmed.length; i += 8) {
      chunks.push(trimmed.slice(i, i + 8))
    }
    return chunks
  }

  if (format === 'hex') {
    const stripped = trimmed.replace(/^0x/i, '')
    if (stripped.length > 2) {
      const chunks: string[] = []
      for (let i = 0; i < stripped.length; i += 2) {
        chunks.push(stripped.slice(i, i + 2))
      }
      return chunks
    }
  }

  return [trimmed]
}

function parseByteToken(token: string, format: ByteFormat, groupIndex: number): number | string {
  const groupLabel = `group ${groupIndex + 1} ("${token}")`

  switch (format) {
    case 'binary': {
      if (!/^[01]+$/.test(token)) {
        return `Invalid binary ${groupLabel}: only 0 and 1 digits are allowed.`
      }
      if (token.length !== 8) {
        return `Invalid binary ${groupLabel}: expected 8 bits per byte.`
      }
      return Number.parseInt(token, 2)
    }
    case 'hex': {
      const clean = token.replace(/^0x/i, '')
      if (!/^[0-9a-fA-F]{1,2}$/.test(clean)) {
        return `Invalid hexadecimal ${groupLabel}: expected 1–2 hex digits (00–ff).`
      }
      return Number.parseInt(clean, 16)
    }
    case 'decimal': {
      if (!/^\d+$/.test(token)) {
        return `Invalid decimal ${groupLabel}: expected digits 0–9.`
      }
      const value = Number.parseInt(token, 10)
      if (value < 0 || value > 255) {
        return `Invalid decimal ${groupLabel}: byte value must be between 0 and 255.`
      }
      return value
    }
    case 'octal': {
      if (!/^[0-7]+$/.test(token)) {
        return `Invalid octal ${groupLabel}: expected digits 0–7.`
      }
      const value = Number.parseInt(token, 8)
      if (value < 0 || value > 255) {
        return `Invalid octal ${groupLabel}: byte value must be between 000 and 377.`
      }
      return value
    }
  }
}

export function decodeBytesToText(
  raw: string,
  format: ByteFormat,
): { output: string; error: string | null } {
  const tokens = splitByteTokens(raw, format)
  if (tokens.length === 0) {
    return { output: '', error: null }
  }

  const parsedBytes: number[] = []
  for (let index = 0; index < tokens.length; index += 1) {
    const parsed = parseByteToken(tokens[index], format, index)
    if (typeof parsed === 'string') {
      return { output: '', error: parsed }
    }
    parsedBytes.push(parsed)
  }

  try {
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(parsedBytes))
    return { output: decoded, error: null }
  } catch {
    return { output: '', error: 'Decoded bytes do not form valid UTF-8 text.' }
  }
}
