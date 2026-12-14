import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import AgeCalculator from './index'

describe('AgeCalculator', () => {
  it('calculates exact years, months, days, total days lived, and next birthday for a fixed as-of date', () => {
    render(<AgeCalculator />)

    fireEvent.change(screen.getByLabelText('As of date'), {
      target: { value: '2026-06-15' },
    })
    fireEvent.change(screen.getByLabelText('Birth date'), {
      target: { value: '2000-03-10' },
    })

    expect(screen.getByText('26 years, 3 months, 5 days')).toBeTruthy()
    expect(screen.getByText('9,593')).toBeTruthy()
    expect(screen.getByText('268 days')).toBeTruthy()
    expect(screen.getByText('Next birthday date: 2027-03-10')).toBeTruthy()
  })

  it('handles February 29 birthdays using the stated non-leap-year February 28 rule', () => {
    render(<AgeCalculator />)

    expect(screen.getByText(/february 29 birthday counts as february 28/i)).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Birth date'), {
      target: { value: '2000-02-29' },
    })
    fireEvent.change(screen.getByLabelText('As of date'), {
      target: { value: '2025-02-28' },
    })

    expect(screen.getByText('25 years, 0 months, 0 days')).toBeTruthy()
    expect(screen.getByText('0 days (Today!)')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('As of date'), {
      target: { value: '2025-03-01' },
    })
    expect(screen.getByText('25 years, 0 months, 1 day')).toBeTruthy()
    expect(screen.getByText('364 days')).toBeTruthy()
    expect(screen.getByText('Next birthday date: 2026-02-28')).toBeTruthy()
  })

  it('rejects a birth date after the as-of date with a clear alert', () => {
    render(<AgeCalculator />)

    fireEvent.change(screen.getByLabelText('As of date'), {
      target: { value: '2026-01-01' },
    })
    fireEvent.change(screen.getByLabelText('Birth date'), {
      target: { value: '2026-02-01' },
    })

    expect(screen.getByRole('alert').textContent).toMatch(/cannot be in the future/i)
  })

  it('keeps day remainders non-negative across short months and preserves years below 100', () => {
    render(<AgeCalculator />)

    fireEvent.change(screen.getByLabelText('Birth date'), {
      target: { value: '2000-01-31' },
    })
    fireEvent.change(screen.getByLabelText('As of date'), {
      target: { value: '2025-03-01' },
    })
    expect(screen.getByText('25 years, 1 month, 1 day')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Birth date'), {
      target: { value: '0099-12-31' },
    })
    fireEvent.change(screen.getByLabelText('As of date'), {
      target: { value: '0100-01-01' },
    })
    expect(screen.getByText('0 years, 0 months, 1 day')).toBeTruthy()
    expect(screen.getByText('1')).toBeTruthy()
  })
})
