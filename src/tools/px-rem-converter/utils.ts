export type CssUnit = 'px' | 'rem' | 'em' | 'pt'

export const COMMON_PX_SIZES: ReadonlyArray<number> = [
  10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64,
]

const PT_PER_INCH = 72
const PX_PER_INCH = 96

export function formatMax4Decimals(value: number): string {
  if (!Number.isFinite(value)) return ''
  const rounded = Number(value.toFixed(4))
  return String(Object.is(rounded, -0) ? 0 : rounded)
}

export function parseNonNegativeNumber(
  raw: string,
  fieldLabel: string,
  { allowZero }: { allowZero: boolean },
): { value: number | null; error: string | null } {
  const trimmed = raw.trim()
  if (!trimmed) {
    return { value: null, error: null }
  }

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(trimmed)) {
    return { value: null, error: `${fieldLabel} must be a valid number.` }
  }

  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) {
    return { value: null, error: `${fieldLabel} must be a valid finite number.` }
  }

  if (parsed < 0) {
    return { value: null, error: `${fieldLabel} cannot be negative.` }
  }

  if (!allowZero && parsed === 0) {
    return { value: null, error: `${fieldLabel} must be greater than zero.` }
  }

  return { value: parsed, error: null }
}

export function convertFromPx(
  pxValue: number,
  baseSizePx: number,
  parentSizePx: number,
): Record<CssUnit, string> {
  const rem = pxValue / baseSizePx
  const em = pxValue / parentSizePx
  const pt = pxValue * (PT_PER_INCH / PX_PER_INCH)

  return {
    px: formatMax4Decimals(pxValue),
    rem: formatMax4Decimals(rem),
    em: formatMax4Decimals(em),
    pt: formatMax4Decimals(pt),
  }
}

export function convertCssUnits(
  rawValue: string,
  unit: CssUnit,
  rawBaseSize: string,
  rawParentSize: string,
): {
  converted: Record<CssUnit, string> | null
  error: string | null
  baseSizePx: number | null
  parentSizePx: number | null
} {
  const baseParsed = parseNonNegativeNumber(rawBaseSize, 'Base font size', { allowZero: false })
  const parentParsed = parseNonNegativeNumber(rawParentSize, 'Parent font size', {
    allowZero: false,
  })
  const baseSizePx = baseParsed.value
  const parentSizePx = parentParsed.value

  if (baseParsed.error) {
    return { converted: null, error: baseParsed.error, baseSizePx, parentSizePx }
  }
  if (baseSizePx === null) {
    return {
      converted: null,
      error: 'Base font size is required.',
      baseSizePx: null,
      parentSizePx,
    }
  }

  if (parentParsed.error) {
    return { converted: null, error: parentParsed.error, baseSizePx, parentSizePx }
  }
  if (parentSizePx === null) {
    return {
      converted: null,
      error: 'Parent font size is required.',
      baseSizePx,
      parentSizePx: null,
    }
  }

  const valueParsed = parseNonNegativeNumber(rawValue, 'Input value', { allowZero: true })
  if (valueParsed.error) {
    return {
      converted: null,
      error: valueParsed.error,
      baseSizePx,
      parentSizePx,
    }
  }

  if (valueParsed.value === null) {
    return {
      converted: null,
      error: null,
      baseSizePx,
      parentSizePx,
    }
  }

  let pxValue: number
  switch (unit) {
    case 'px':
      pxValue = valueParsed.value
      break
    case 'rem':
      pxValue = valueParsed.value * baseSizePx
      break
    case 'em':
      pxValue = valueParsed.value * parentSizePx
      break
    case 'pt':
      pxValue = valueParsed.value * (PX_PER_INCH / PT_PER_INCH)
      break
  }

  const remValue = pxValue / baseSizePx
  const emValue = pxValue / parentSizePx
  const ptValue = pxValue * (PT_PER_INCH / PX_PER_INCH)
  if (
    !Number.isFinite(pxValue) ||
    !Number.isFinite(remValue) ||
    !Number.isFinite(emValue) ||
    !Number.isFinite(ptValue)
  ) {
    return {
      converted: null,
      error: 'Converted values exceed the maximum representable number.',
      baseSizePx,
      parentSizePx,
    }
  }

  return {
    converted: convertFromPx(pxValue, baseSizePx, parentSizePx),
    error: null,
    baseSizePx,
    parentSizePx,
  }
}
