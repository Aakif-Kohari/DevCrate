import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import ColorShadesGenerator from './index'
import {
  formatCssVariables,
  formatTailwindObject,
  generateShadeScale,
  pickReadableTextColor,
} from './utils'

describe('ColorShadesGenerator', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('places the normalized base colour at step 500 and orders shades from light to dark', () => {
    const scale = generateShadeScale('#38f')
    expect(scale.error).toBeNull()
    expect(scale.swatches).toHaveLength(11)

    const step50 = scale.swatches[0]
    const step500 = scale.swatches.find((s) => s.step === 500)
    const step950 = scale.swatches[scale.swatches.length - 1]

    expect(step50.step).toBe(50)
    expect(step500?.hex).toBe('#3388ff')
    expect(step950.step).toBe(950)
    expect(step50.luminance).toBeGreaterThan(step950.luminance)
    expect(step50.textColor).toBe('#0f172a')
    expect(step950.textColor).toBe('#ffffff')
  })

  it('renders swatches, rejects invalid hex input, and copies hex, CSS, and Tailwind snippets', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<ColorShadesGenerator />)

    const hexInput = screen.getByLabelText('Base colour (Hex)')
    fireEvent.change(hexInput, { target: { value: '#10b981' } })

    const swatch500 = screen.getByRole('button', { name: 'Copy shade 500 #10b981' })
    expect(swatch500).toBeTruthy()
    fireEvent.click(swatch500)
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('#10b981')
    })

    fireEvent.click(screen.getByRole('button', { name: 'Copy CSS variables' }))
    await waitFor(() => {
      expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('--brand-500: #10b981;'))
    })

    fireEvent.click(screen.getByRole('button', { name: 'Copy Tailwind object' }))
    await waitFor(() => {
      expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining("500: '#10b981',"))
    })

    fireEvent.change(hexInput, { target: { value: 'not-a-hex' } })
    expect(screen.getByRole('alert').textContent).toMatch(/valid 3- or 6-digit hex/i)
    expect(screen.queryByRole('list', { name: 'Generated colour scale' })).toBeNull()
  })

  it('quotes hyphenated Tailwind token names, trims edge hyphens quickly, and scopes copy feedback', async () => {
    const scale = generateShadeScale('#3b82f6')
    const tailwind = formatTailwindObject(scale.swatches, 'brand-primary')
    expect(tailwind.startsWith("'brand-primary': {")).toBe(true)

    const start = performance.now()
    const css = formatCssVariables(scale.swatches, `a${'-'.repeat(40_000)}x`)
    expect(performance.now() - start).toBeLessThan(100)
    expect(css).toContain(`--a${'-'.repeat(40_000)}x-500: #3b82f6;`)

    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<ColorShadesGenerator />)
    const swatch500 = screen.getByRole('button', { name: 'Copy shade 500 #3b82f6' })
    fireEvent.click(swatch500)
    await waitFor(() => {
      expect(swatch500.textContent).toContain('Clipboard unavailable')
    })

    fireEvent.change(screen.getByLabelText('Base colour (Hex)'), { target: { value: '#10b981' } })
    expect(screen.queryByText('Clipboard unavailable')).toBeNull()

    const list = screen.getByRole('list', { name: 'Generated colour scale' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(11)
    expect(formatTailwindObject(scale.swatches, '__proto__').startsWith("['__proto__']: {")).toBe(
      true,
    )
    expect(pickReadableTextColor({ r: 120, g: 120, b: 120 })).toBe('#000000')
  })
})
