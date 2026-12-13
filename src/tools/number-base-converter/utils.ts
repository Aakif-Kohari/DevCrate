export type BaseFieldKey = 'binary' | 'octal' | 'decimal' | 'hex' | 'custom'
export type GroupingMode = 'none' | 'nibbles' | 'bytes'

const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'

export function parseBigIntInBase(
  raw: string,
  base: number,
): { value: bigint | null; error: string | null } {
  if (!Number.isInteger(base) || base < 2 || base > 36) {
    return { value: null, error: 'Base must be an integer between 2 and 36.' }
  }

  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: null, error: null }
  }

  let negative = false
  let body = trimmed
  if (body.startsWith('-')) {
    negative = true
    body = body.slice(1)
  } else if (body.startsWith('+')) {
    body = body.slice(1)
  }

  const normalized = body.replace(/\s+/g, '').toLowerCase()
  if (!normalized) {
    return { value: null, error: `Enter valid base-${base} digits.` }
  }

  const radix = BigInt(base)
  let acc = 0n

  for (const ch of normalized) {
    const digit = DIGITS.indexOf(ch)
    if (digit === -1 || digit >= base) {
      return {
        value: null,
        error: `Invalid digit "${ch}" for base ${base}.`,
      }
    }
    acc = acc * radix + BigInt(digit)
  }

  return {
    value: negative && acc !== 0n ? -acc : acc,
    error: null,
  }
}

function groupFromRight(digits: string, groupSize: number): string {
  if (groupSize <= 0 || digits.length <= groupSize) return digits
  const chunks: string[] = []
  for (let end = digits.length; end > 0; end -= groupSize) {
    const start = Math.max(0, end - groupSize)
    chunks.push(digits.slice(start, end))
  }
  return chunks.reverse().join(' ')
}

export function formatBigIntInBase(
  value: bigint,
  base: number,
  grouping: GroupingMode = 'none',
): string {
  if (!Number.isInteger(base) || base < 2 || base > 36) {
    return ''
  }

  const negative = value < 0n
  const rawDigits = (negative ? -value : value).toString(base)

  let groupedDigits = rawDigits
  if (grouping === 'nibbles' && (base === 2 || base === 8 || base === 16 || base > 10)) {
    groupedDigits = groupFromRight(rawDigits, 4)
  } else if (grouping === 'bytes') {
    if (base === 2) {
      groupedDigits = groupFromRight(rawDigits, 8)
    } else if (base === 16) {
      groupedDigits = groupFromRight(rawDigits, 2)
    }
  }

  return negative ? `-${groupedDigits}` : groupedDigits
}
