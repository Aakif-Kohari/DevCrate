import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { formatUnitValue, parseDuration, readableDuration } from './duration'
import DurationConverter from './index'

describe('duration converter', () => {
  it('formats 3661 seconds', () => expect(readableDuration(3661)).toBe('1h 1m 1s'))

  it('parses 1h 30m', () => expect(parseDuration('1h 30m')).toBe(5400))

  it('parses long unit names and decimals', () =>
    expect(parseDuration('1.5 hours 30 minutes')).toBe(7200))

  it('accepts plural abbreviations supported by the parser pattern', () => {
    expect(parseDuration('90 secs')).toBe(90)
    expect(parseDuration('2 mins')).toBe(120)
    expect(parseDuration('1 hrs')).toBe(3600)
  })

  it('carries rounded seconds across minute and hour boundaries', () => {
    expect(readableDuration(59.9999)).toBe('1m')
    expect(readableDuration(3599.9999)).toBe('1h')
  })

  it('handles negatives', () => expect(readableDuration(-3661)).toBe('-1h 1m 1s'))

  it('rejects invalid and empty strings', () => {
    expect(parseDuration('tomorrow')).toBeNull()
    expect(parseDuration('')).toBeNull()
  })
})

describe('formatUnitValue', () => {
  it('limits repeating decimals to 6 decimal places with trailing zeros trimmed', () => {
    expect(formatUnitValue(1 / 60)).toBe('0.016667')
    expect(formatUnitValue(1.5)).toBe('1.5')
    expect(formatUnitValue(2)).toBe('2')
  })

  it('adds thousands separators for large values and uses exponent form at extremes', () => {
    expect(formatUnitValue(86_400_000)).toBe('86,400,000')
    expect(formatUnitValue(999_999_999_999)).toBe('999,999,999,999')
    expect(formatUnitValue(1e12)).toBe('1e+12')
    expect(formatUnitValue(1e-7)).toBe('1e-7')
    expect(formatUnitValue(0.001 / 604800)).toBe('1.653439e-9')
  })

  it('never renders negative zero', () => {
    expect(formatUnitValue(0)).toBe('0')
    expect(formatUnitValue(-0)).toBe('0')
  })

  it('formats negative values consistently', () => {
    expect(formatUnitValue(-1 / 60)).toBe('-0.016667')
    expect(formatUnitValue(-123456.5)).toBe('-123,456.5')
  })

  it('renders formatted values in the unit grid', () => {
    render(<DurationConverter />)
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '1' } })
    expect(screen.getByText('0.016667')).toBeTruthy()
    expect(screen.getByText('1,000')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '999999999999' } })
    expect(screen.getByText('999,999,999,999')).toBeTruthy()
  })
})
