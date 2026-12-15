import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import PxRemConverter from './index'
import { convertCssUnits, parseNonNegativeNumber } from './utils'

describe('PxRemConverter', () => {
  it('converts 24px at base 16 into 1.5rem and 12pt into 16px', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '24' } })
    expect(screen.getAllByText('1.5rem')).toHaveLength(2)
    expect(screen.getAllByText('18pt')).toHaveLength(2)

    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'pt' } })
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '12' } })
    expect(screen.getAllByText('16px')).toHaveLength(2)
    expect(screen.getAllByText('1rem')).toHaveLength(2)
  })

  it('uses separate base and parent font sizes and updates the reference table', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Base font size (px for rem)'), {
      target: { value: '20' },
    })
    fireEvent.change(screen.getByLabelText('Parent font size (px for em)'), {
      target: { value: '32' },
    })
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '16' } })

    expect(screen.getAllByText('0.8rem')).toHaveLength(2)
    expect(screen.getAllByText('0.5em')).toHaveLength(2)
    expect(screen.getByText(/base 20px, parent 32px/i)).toBeTruthy()
  })

  it('handles negative and invalid inputs without NaN', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '-10' } })
    expect(screen.getByRole('alert').textContent).toMatch(/cannot be negative/i)
    expect(screen.queryByText(/nan/i)).toBeNull()

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'abc' } })
    expect(screen.getByRole('alert').textContent).toMatch(/valid number/i)
    expect(screen.queryByText(/nan/i)).toBeNull()
  })

  it('keeps valid parent size reference values when base size is cleared', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Base font size (px for rem)'), {
      target: { value: '20' },
    })
    fireEvent.change(screen.getByLabelText('Parent font size (px for em)'), {
      target: { value: '32' },
    })
    fireEvent.change(screen.getByLabelText('Base font size (px for rem)'), {
      target: { value: '' },
    })

    expect(screen.getByText(/base —, parent 32px/i)).toBeTruthy()
    const row16 = screen.getByText('16px').closest('tr')
    expect(row16).toBeTruthy()
    expect(within(row16!).getByText('0.5em')).toBeTruthy()
    expect(within(row16!).getByText('—')).toBeTruthy()
    expect(within(row16!).queryByText('1em')).toBeNull()
  })

  it('rejects long invalid strings quickly and returns an error on numeric overflow', () => {
    const start = performance.now()
    const parsed = parseNonNegativeNumber(`${'1'.repeat(24_000)}x`, 'Value', { allowZero: true })
    expect(performance.now() - start).toBeLessThan(100)
    expect(parsed.error).toBe('Value must be a valid number.')

    const overflow = convertCssUnits('10', 'rem', `1${'0'.repeat(308)}`, '16')
    expect(overflow.converted).toBeNull()
    expect(overflow.error).toMatch(/maximum representable/i)
  })

  it('ignores stale copy resolutions after conversion inputs change', async () => {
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

    render(<PxRemConverter />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy px value' }))
    expect(writeText).toHaveBeenCalledWith('16px')

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '24' } })

    await act(async () => {
      resolveCopy()
    })

    expect(screen.queryByRole('button', { name: 'Copied!' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Copy px value' }).textContent).toBe('Copy')
  })

  it('shows failure feedback when copying fails or clipboard is unavailable and handles reference overflow', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
    })

    render(<PxRemConverter />)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy px value' }))
    })
    expect(screen.getByRole('button', { name: 'Copy px value' }).textContent).toBe('Failed')

    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })
    fireEvent.click(screen.getByRole('button', { name: 'Copy rem value' }))
    expect(screen.getByRole('button', { name: 'Copy rem value' }).textContent).toBe('Failed')

    fireEvent.change(screen.getByLabelText('Base font size (px for rem)'), {
      target: { value: `0.${'0'.repeat(307)}1` },
    })
    const row16 = screen.getByText('16px').closest('tr')
    expect(row16).toBeTruthy()
    expect(within(row16!).getByText('—')).toBeTruthy()
    expect(within(row16!).queryByText(/^rem$/)).toBeNull()
  })
})
