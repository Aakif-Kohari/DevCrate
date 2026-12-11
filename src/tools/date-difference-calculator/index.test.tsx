import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { addDateDuration, dateDifference } from './date-difference'
import DateDifferenceCalculator from './index'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('dateDifference', () => {
  it('handles leap-day range', () => {
    expect(dateDifference('2024-02-28', '2024-03-01')).toMatchObject({
      totalDays: 2,
    })
  })

  it('returns zero for the same date', () => {
    expect(dateDifference('2024-03-01', '2024-03-01')).toMatchObject({
      totalDays: 0,
    })
  })

  it('can include the end date', () => {
    expect(dateDifference('2024-02-28', '2024-03-01', true)).toMatchObject({
      totalDays: 3,
      years: 0,
      months: 0,
      days: 3,
    })
  })

  it('counts weekdays only', () => {
    expect(dateDifference('2024-03-01', '2024-03-04', false, true)).toMatchObject({
      totalDays: 1,
    })
  })

  it('handles reversed dates explicitly', () => {
    expect(dateDifference('2024-03-01', '2024-02-28')).toMatchObject({
      reversed: true,
      totalDays: 2,
    })
  })

  it('keeps month decomposition anchored to the original day', () => {
    expect(dateDifference('2023-01-31', '2024-01-30')).toMatchObject({
      years: 0,
      months: 11,
      days: 30,
    })
    expect(dateDifference('2023-01-31', '2024-01-31')).toMatchObject({
      years: 1,
      months: 0,
      days: 0,
    })
    expect(dateDifference('2024-01-31', '2024-02-29')).toMatchObject({
      years: 0,
      months: 1,
      days: 0,
    })
  })

  it('lets an included end date carry across an annual boundary', () => {
    expect(dateDifference('2023-01-31', '2024-01-30', true)).toMatchObject({
      years: 1,
      months: 0,
      days: 0,
    })
  })

  it('forwards UI options and renders reversed-date feedback', () => {
    render(<DateDifferenceCalculator />)

    fireEvent.change(screen.getByLabelText('Start date'), {
      target: { value: '2024-03-04' },
    })
    fireEvent.change(screen.getByLabelText('End date'), {
      target: { value: '2024-03-01' },
    })
    fireEvent.click(screen.getByLabelText('Include end date'))
    fireEvent.click(screen.getByLabelText('Business days only (Mon–Fri)'))

    expect(
      screen.getByText(/dates were swapped so the earlier date is calculated first/i).textContent,
    ).toMatch(/dates were swapped so the earlier date is calculated first/i)
    expect(screen.getByText(/Total: 2 days/i).textContent).toMatch(/Total: 2 days/i)
  })

  it('rejects invalid dates', () => {
    expect(dateDifference('2024-02-31', '2024-03-01')).toBeNull()
  })

  it('adds days across a leap day using UTC arithmetic', () => {
    expect(addDateDuration('2024-02-28', 2, 'days')).toEqual({
      date: '2024-03-01',
      weekday: 'Friday',
      daysOffset: 2,
    })
  })

  it('subtracts weeks cleanly across month and leap boundaries', () => {
    expect(addDateDuration('2024-03-01', -1, 'weeks')).toEqual({
      date: '2024-02-23',
      weekday: 'Friday',
      daysOffset: -7,
    })
    expect(addDateDuration('2023-03-01', -1, 'days')).toEqual({
      date: '2023-02-28',
      weekday: 'Tuesday',
      daysOffset: -1,
    })
  })

  it('preserves early UTC years below 0100 while validating invalid dates and out-of-range years', () => {
    expect(addDateDuration('0099-12-31', 1, 'days')).toEqual({
      date: '0100-01-01',
      weekday: 'Friday',
      daysOffset: 1,
    })
    expect(addDateDuration('2024-02-31', 5, 'days')).toBeNull()
    expect(addDateDuration('2024-02-28', Number.NaN, 'days')).toBeNull()
    expect(addDateDuration('2024-02-28', 1.5, 'days')).toBeNull()
    expect(addDateDuration('0000-01-01', -1, 'days')).toBeNull()
    expect(addDateDuration('0100-01-01', -36526, 'days')).toBeNull()
    expect(addDateDuration('9999-12-31', 1, 'days')).toBeNull()
  })

  it('fills Today buttons in both modes and toggles between Difference and Add / Subtract', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2025-05-10T18:30:00Z'))

    render(<DateDifferenceCalculator />)

    const todayButtons = screen.getAllByRole('button', { name: 'Today' })
    expect(todayButtons).toHaveLength(2)
    fireEvent.click(todayButtons[0])
    fireEvent.click(todayButtons[1])

    expect((screen.getByLabelText('Start date') as HTMLInputElement).value).toBe('2025-05-10')
    expect((screen.getByLabelText('End date') as HTMLInputElement).value).toBe('2025-05-10')
    expect(screen.getByText(/Total: 0 days/i).textContent).toMatch(/Total: 0 days/i)

    fireEvent.click(screen.getByRole('button', { name: 'Add / Subtract' }))

    expect(screen.queryByLabelText('End date')).toBeNull()
    expect(screen.getAllByRole('button', { name: 'Today' })).toHaveLength(1)

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2024-02-28' } })
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '2' } })
    expect(screen.getByText('2024-03-01 (Friday)').textContent).toBe('2024-03-01 (Friday)')

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2024-03-01' } })
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '-1' } })
    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'weeks' } })
    expect(screen.getByText('2024-02-23 (Friday)').textContent).toBe('2024-02-23 (Friday)')

    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '1.5' } })
    expect(screen.getByText(/enter a valid date and a whole number/i)).toBeTruthy()
  })
})
