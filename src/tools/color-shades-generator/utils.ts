export interface RgbColor {
  r: number
  g: number
  b: number
}

export const SHADE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const

export type ShadeStep = (typeof SHADE_STEPS)[number]

export type ReadableTextColor = '#0f172a' | '#000000' | '#ffffff'

export interface ShadeSwatch {
  step: ShadeStep
  hex: string
  textColor: ReadableTextColor
  luminance: number
}

const TINT_WEIGHTS: Partial<Record<ShadeStep, number>> = {
  50: 0.92,
  100: 0.8,
  200: 0.62,
  300: 0.42,
  400: 0.22,
}

const SHADE_WEIGHTS: Partial<Record<ShadeStep, number>> = {
  600: 0.16,
  700: 0.34,
  800: 0.52,
  900: 0.7,
  950: 0.84,
}

export function normalizeHex(input: string): string | null {
  const trimmed = input.trim()
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed)
  if (!match) return null
  let digits = match[1].toLowerCase()
  if (digits.length === 3) {
    digits = digits
      .split('')
      .map((ch) => ch + ch)
      .join('')
  }
  return `#${digits}`
}

export function hexToRgb(hex: string): RgbColor | null {
  const normalized = normalizeHex(hex)
  if (!normalized) return null
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  }
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (value: number) =>
    Math.min(255, Math.max(0, Math.round(value)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function relativeLuminance({ r, g, b }: RgbColor): number {
  const channel = (v: number) => {
    const srgb = v / 255
    return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB)
  const darker = Math.min(lumA, lumB)
  return (lighter + 0.05) / (darker + 0.05)
}

const DARK_TEXT_LUM = relativeLuminance({ r: 15, g: 23, b: 42 })
const BLACK_TEXT_LUM = 0
const WHITE_TEXT_LUM = 1
const MIN_SMALL_TEXT_CONTRAST = 4.5

export function pickReadableTextColor(rgb: RgbColor): ReadableTextColor {
  const bgLum = relativeLuminance(rgb)
  const darkContrast = contrastRatio(bgLum, DARK_TEXT_LUM)
  const whiteContrast = contrastRatio(bgLum, WHITE_TEXT_LUM)
  if (darkContrast >= MIN_SMALL_TEXT_CONTRAST && darkContrast >= whiteContrast) {
    return '#0f172a'
  }
  if (whiteContrast >= MIN_SMALL_TEXT_CONTRAST && whiteContrast >= darkContrast) {
    return '#ffffff'
  }
  const blackContrast = contrastRatio(bgLum, BLACK_TEXT_LUM)
  if (blackContrast >= MIN_SMALL_TEXT_CONTRAST && blackContrast >= whiteContrast) {
    return '#000000'
  }
  return blackContrast >= whiteContrast ? '#000000' : '#ffffff'
}

function mixRgb(source: RgbColor, target: RgbColor, weight: number): RgbColor {
  return {
    r: Math.round(source.r + (target.r - source.r) * weight),
    g: Math.round(source.g + (target.g - source.g) * weight),
    b: Math.round(source.b + (target.b - source.b) * weight),
  }
}

export function generateShadeScale(hexInput: string): {
  baseHex: string | null
  swatches: ShadeSwatch[]
  error: string | null
} {
  const baseHex = normalizeHex(hexInput)
  if (!baseHex) {
    return {
      baseHex: null,
      swatches: [],
      error: 'Enter a valid 3- or 6-digit hex colour such as #3b82f6 or #38f.',
    }
  }

  const baseRgb = hexToRgb(baseHex)!
  const swatches: ShadeSwatch[] = SHADE_STEPS.map((step) => {
    let rgb = baseRgb
    if (step in TINT_WEIGHTS) {
      rgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, TINT_WEIGHTS[step]!)
    } else if (step in SHADE_WEIGHTS) {
      rgb = mixRgb(baseRgb, { r: 0, g: 0, b: 0 }, SHADE_WEIGHTS[step]!)
    }
    const hex = step === 500 ? baseHex : rgbToHex(rgb)
    const swatchRgb = hexToRgb(hex)!
    return {
      step,
      hex,
      textColor: pickReadableTextColor(swatchRgb),
      luminance: relativeLuminance(swatchRgb),
    }
  })

  return { baseHex, swatches, error: null }
}

function trimEdgeHyphens(raw: string): string {
  let start = 0
  let end = raw.length
  while (start < end && raw[start] === '-') {
    start += 1
  }
  while (end > start && raw[end - 1] === '-') {
    end -= 1
  }
  return raw.slice(start, end)
}

export function formatCssVariables(swatches: ReadonlyArray<ShadeSwatch>, prefix = 'color'): string {
  const safePrefix =
    trimEdgeHyphens(
      prefix
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-'),
    ) || 'color'
  return [
    ':root {',
    ...swatches.map((swatch) => `  --${safePrefix}-${swatch.step}: ${swatch.hex};`),
    '}',
  ].join('\n')
}

export function formatTailwindObject(swatches: ReadonlyArray<ShadeSwatch>, name = 'brand'): string {
  const safeName =
    name
      .trim()
      .replace(/[^A-Za-z0-9_-]/g, '')
      .replace(/^[0-9-]+/, '') || 'brand'
  const propertyKey = safeName === '__proto__' ? "['__proto__']" : `'${safeName}'`
  return [
    `${propertyKey}: {`,
    ...swatches.map((swatch) => `  ${swatch.step}: '${swatch.hex}',`),
    '}',
  ].join('\n')
}
