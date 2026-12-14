import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import AspectRatioCalculator from './index'
import { calculateAspectRatio, parsePositiveNumber, scaleDimension } from './utils'

describe('AspectRatioCalculator', () => {
  it('simplifies 1920 x 1080 into 16:9 and shows the decimal value', () => {
    render(<AspectRatioCalculator />)

    expect(screen.getByText('16:9')).toBeTruthy()
    expect(screen.getByText('1.7778')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '800' } })
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '600' } })

    expect(screen.getByText('4:3')).toBeTruthy()
    expect(screen.getByText('1.3333')).toBeTruthy()
  })

  it('scales dimensions proportionally for preset and custom ratios', () => {
    render(<AspectRatioCalculator />)

    fireEvent.click(screen.getByRole('button', { name: 'Scale Size' }))
    expect((screen.getByLabelText('Target width') as HTMLInputElement).value).toBe('1280')
    expect((screen.getByLabelText('Target height') as HTMLInputElement).value).toBe('720')

    fireEvent.click(screen.getByRole('button', { name: '4:3' }))
    expect((screen.getByLabelText('Target height') as HTMLInputElement).value).toBe('960')

    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    fireEvent.change(screen.getByLabelText('Ratio width'), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText('Ratio height'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Target width'), { target: { value: '900' } })
    expect((screen.getByLabelText('Target height') as HTMLInputElement).value).toBe('600')
  })

  it('handles zero, negative, and non-integer inputs cleanly without NaN', () => {
    render(<AspectRatioCalculator />)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '0' } })
    expect(screen.getByRole('alert').textContent).toMatch(/greater than zero/i)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '-100' } })
    expect(screen.getByRole('alert').textContent).toMatch(/greater than zero/i)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '19.5' } })
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '10.5' } })
    expect(screen.getByText('13:7')).toBeTruthy()
    expect(screen.queryByText(/nan/i)).toBeNull()
  })

  it('treats trailing decimal points identically to trailing zeros', () => {
    render(<AspectRatioCalculator />)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '1920.' } })
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '1080' } })
    expect(screen.getByText('16:9')).toBeTruthy()
    expect(screen.getByText('1.7778')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '1920.0' } })
    expect(screen.getByText('16:9')).toBeTruthy()
    expect(screen.getByText('1.7778')).toBeTruthy()
  })

  it('rejects long invalid digit strings quickly without catastrophic backtracking', () => {
    const start = performance.now()
    const result = parsePositiveNumber(`${'1'.repeat(32_000)}x`, 'Width')
    expect(performance.now() - start).toBeLessThan(100)
    expect(result.error).toBe('Width must be a valid positive number.')
  })

  it('avoids intermediate overflow when scaling representable large numbers and preserves small precision', () => {
    const largeScaled = scaleDimension(`1${'0'.repeat(308)}`, 'width', 16, 9)
    expect(largeScaled.error).toBeNull()
    expect(Number(largeScaled.otherValue)).toBeCloseTo(5.625e307)

    const unrepresentable = scaleDimension(`1${'0'.repeat(308)}`, 'width', 1, 2)
    expect(unrepresentable.otherValue).toBe('')
    expect(unrepresentable.error).toMatch(/representable/i)

    const underflowSafe = scaleDimension(`0.${'0'.repeat(199)}1`, 'width', 1e-200, 1e-200)
    expect(underflowSafe.error).toBeNull()
    expect(Number(underflowSafe.otherValue)).toBeCloseTo(1e-200)

    const outOfRangeRatio = calculateAspectRatio(`1${'0'.repeat(308)}`, `0.${'0'.repeat(306)}1`)
    expect(outOfRangeRatio.simplifiedRatio).toBeNull()
    expect(outOfRangeRatio.error).toMatch(/representable/i)

    const tinyScaled = scaleDimension('0.001', 'width', 1, 1)
    expect(tinyScaled.error).toBeNull()
    expect(tinyScaled.otherValue).toBe('0.001')
  })

  it('ignores stale clipboard resolutions after the ratio inputs change', async () => {
    let resolveCopy!: () => void
    const writeText = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveCopy = resolve
        }),
    )
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<AspectRatioCalculator />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('16:9')

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '800' } })
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '600' } })
    expect(screen.getByText('4:3')).toBeTruthy()

    await act(async () => {
      resolveCopy()
    })

    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Copied!' })).toBeNull()
  })
})
