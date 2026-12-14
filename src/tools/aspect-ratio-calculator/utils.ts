export type RatioPresetKey = '16:9' | '4:3' | '1:1' | '21:9' | '9:16' | 'custom'

export const RATIO_PRESETS: ReadonlyArray<{
  key: Exclude<RatioPresetKey, 'custom'>
  label: string
  width: number
  height: number
}> = [
  { key: '16:9', label: '16:9', width: 16, height: 9 },
  { key: '4:3', label: '4:3', width: 4, height: 3 },
  { key: '1:1', label: '1:1', width: 1, height: 1 },
  { key: '21:9', label: '21:9', width: 21, height: 9 },
  { key: '9:16', label: '9:16', width: 9, height: 16 },
]

export function parsePositiveNumber(
  raw: string,
  fieldLabel: string,
): { value: number | null; error: string | null } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: null, error: null }
  }

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) {
    return { value: null, error: `${fieldLabel} must be a valid positive number.` }
  }

  const parsed = Number(trimmed)
  if (parsed <= 0) {
    return { value: null, error: `${fieldLabel} must be greater than zero.` }
  }
  if (!Number.isFinite(parsed)) {
    return { value: null, error: `${fieldLabel} exceeds the maximum representable number.` }
  }

  return { value: parsed, error: null }
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a
  let y = b < 0n ? -b : b
  while (y !== 0n) {
    const remainder = x % y
    x = y
    y = remainder
  }
  return x === 0n ? 1n : x
}

function toExactScaledParts(raw: string): { digits: bigint; scale: number } | null {
  const trimmed = raw.trim().replace(/^\+/, '')
  const match = /^(\d+)(?:\.(\d*))?$|^\.(\d+)$/.exec(trimmed)
  if (!match) return null

  const whole = match[1] ?? '0'
  const frac = match[2] ?? match[3] ?? ''
  const normalizedFrac = frac.replace(/0+$/, '')
  return {
    digits: BigInt(`${whole}${normalizedFrac}`),
    scale: normalizedFrac.length,
  }
}

export function formatCleanNumber(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return ''
  if (Number.isInteger(value)) return String(value)

  const rounded = Number(value.toFixed(maxDecimals))
  if (value !== 0 && rounded === 0) {
    return String(Number(value.toPrecision(Math.max(3, maxDecimals))))
  }
  return String(rounded)
}

export function calculateAspectRatio(
  widthRaw: string,
  heightRaw: string,
): {
  simplifiedRatio: string | null
  decimalValue: string | null
  error: string | null
} {
  const widthParsed = parsePositiveNumber(widthRaw, 'Width')
  if (widthParsed.error) {
    return { simplifiedRatio: null, decimalValue: null, error: widthParsed.error }
  }

  const heightParsed = parsePositiveNumber(heightRaw, 'Height')
  if (heightParsed.error) {
    return { simplifiedRatio: null, decimalValue: null, error: heightParsed.error }
  }

  if (widthParsed.value === null || heightParsed.value === null) {
    return { simplifiedRatio: null, decimalValue: null, error: null }
  }

  const quotient = widthParsed.value / heightParsed.value
  if (!Number.isFinite(quotient) || quotient === 0) {
    return {
      simplifiedRatio: null,
      decimalValue: null,
      error: 'Aspect ratio is outside the representable numeric range.',
    }
  }
  const decimalValue = formatCleanNumber(quotient, 4)

  const left = toExactScaledParts(widthRaw)
  const right = toExactScaledParts(heightRaw)
  if (!left || !right || left.digits <= 0n || right.digits <= 0n) {
    return { simplifiedRatio: null, decimalValue, error: null }
  }

  const maxScale = Math.max(left.scale, right.scale)
  const leftInt = left.digits * 10n ** BigInt(maxScale - left.scale)
  const rightInt = right.digits * 10n ** BigInt(maxScale - right.scale)
  const divisor = gcdBigInt(leftInt, rightInt)

  return {
    simplifiedRatio: `${leftInt / divisor}:${rightInt / divisor}`,
    decimalValue,
    error: null,
  }
}

export function scaleDimension(
  knownRaw: string,
  knownKind: 'width' | 'height',
  ratioWidth: number,
  ratioHeight: number,
): { otherValue: string; error: string | null } {
  const knownParsed = parsePositiveNumber(
    knownRaw,
    knownKind === 'width' ? 'Target width' : 'Target height',
  )
  if (knownParsed.error) {
    return { otherValue: '', error: knownParsed.error }
  }
  if (knownParsed.value === null) {
    return { otherValue: '', error: null }
  }

  const targetNumerator = knownKind === 'width' ? ratioHeight : ratioWidth
  const targetDenominator = knownKind === 'width' ? ratioWidth : ratioHeight

  const directProduct = knownParsed.value * targetNumerator
  const computed =
    Number.isFinite(directProduct) && directProduct !== 0
      ? directProduct / targetDenominator
      : (knownParsed.value / targetDenominator) * targetNumerator

  if (!Number.isFinite(computed) || computed === 0) {
    return {
      otherValue: '',
      error: 'Scaled dimension is outside the representable numeric range.',
    }
  }

  return {
    otherValue: formatCleanNumber(computed, 2),
    error: null,
  }
}
