import { useMemo, useState } from 'react'
import {
  addDateDuration,
  dateDifference,
  getTodayUtcDate,
  type DateShiftUnit,
} from './date-difference'

type CalculatorMode = 'difference' | 'add-subtract'

export default function DateDifferenceCalculator() {
  const [mode, setMode] = useState<CalculatorMode>('difference')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [includeEnd, setIncludeEnd] = useState(false)
  const [weekdaysOnly, setWeekdaysOnly] = useState(false)
  const [amountInput, setAmountInput] = useState('0')
  const [unit, setUnit] = useState<DateShiftUnit>('days')

  const result = useMemo(
    () => dateDifference(start, end, includeEnd, weekdaysOnly),
    [start, end, includeEnd, weekdaysOnly],
  )

  const addResult = useMemo(() => {
    const trimmed = amountInput.trim()
    if (!trimmed) return null
    const parsed = Number(trimmed)
    return addDateDuration(start, parsed, unit)
  }, [start, amountInput, unit])

  const startField = (
    <div>
      <label htmlFor="date-diff-start" className="text-sm font-medium">
        Start date
      </label>
      <div className="mt-1 flex items-center gap-2">
        <input
          id="date-diff-start"
          aria-label="Start date"
          type="date"
          className="focus-ring block w-full rounded-lg border border-border bg-card p-2"
          value={start}
          onChange={(event) => setStart(event.target.value)}
        />
        <button
          type="button"
          title="Set start date to today (UTC)"
          className="focus-ring shrink-0 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted"
          onClick={() => setStart(getTodayUtcDate())}
        >
          Today
        </button>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div
        className="inline-flex rounded-lg border border-border bg-card p-1"
        role="group"
        aria-label="Calculator mode"
      >
        <button
          type="button"
          aria-pressed={mode === 'difference'}
          className={`focus-ring rounded-md px-3 py-1.5 text-sm font-medium ${
            mode === 'difference' ? 'bg-muted' : 'opacity-75 hover:opacity-100'
          }`}
          onClick={() => setMode('difference')}
        >
          Difference
        </button>
        <button
          type="button"
          aria-pressed={mode === 'add-subtract'}
          className={`focus-ring rounded-md px-3 py-1.5 text-sm font-medium ${
            mode === 'add-subtract' ? 'bg-muted' : 'opacity-75 hover:opacity-100'
          }`}
          onClick={() => setMode('add-subtract')}
        >
          Add / Subtract
        </button>
      </div>

      {mode === 'difference' ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {startField}
            <div>
              <label htmlFor="date-diff-end" className="text-sm font-medium">
                End date
              </label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  id="date-diff-end"
                  aria-label="End date"
                  type="date"
                  className="focus-ring block w-full rounded-lg border border-border bg-card p-2"
                  value={end}
                  onChange={(event) => setEnd(event.target.value)}
                />
                <button
                  type="button"
                  title="Set end date to today (UTC)"
                  className="focus-ring shrink-0 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted"
                  onClick={() => setEnd(getTodayUtcDate())}
                >
                  Today
                </button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label>
              <input
                type="checkbox"
                checked={includeEnd}
                onChange={(event) => setIncludeEnd(event.target.checked)}
              />{' '}
              Include end date
            </label>
            <label>
              <input
                type="checkbox"
                checked={weekdaysOnly}
                onChange={(event) => setWeekdaysOnly(event.target.checked)}
              />{' '}
              Business days only (Mon–Fri)
            </label>
          </div>
          {result && (
            <div className="rounded-lg border border-border bg-muted p-4" aria-live="polite">
              {result.reversed && (
                <p className="mb-2 text-sm">
                  Dates were swapped so the earlier date is calculated first.
                </p>
              )}
              <p className="font-medium">
                {result.years} years, {result.months} months, {result.days} days
              </p>
              <p className="text-sm">
                Total: {result.totalDays} days · {result.totalWeeks.toFixed(2)} weeks ·{' '}
                {result.totalHours} hours
              </p>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {startField}
            <div>
              <label htmlFor="date-shift-amount" className="text-sm font-medium">
                Amount
              </label>
              <input
                id="date-shift-amount"
                aria-label="Amount"
                type="number"
                step={1}
                placeholder="e.g. 14 or -7"
                className="focus-ring mt-1 block w-full rounded-lg border border-border bg-card p-2"
                value={amountInput}
                onChange={(event) => setAmountInput(event.target.value)}
              />
            </div>
            <div>
              <label htmlFor="date-shift-unit" className="text-sm font-medium">
                Unit
              </label>
              <select
                id="date-shift-unit"
                aria-label="Unit"
                className="focus-ring mt-1 block w-full rounded-lg border border-border bg-card p-2"
                value={unit}
                onChange={(event) => setUnit(event.target.value as DateShiftUnit)}
              >
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
              </select>
            </div>
          </div>
          {addResult ? (
            <div className="rounded-lg border border-border bg-muted p-4" aria-live="polite">
              <p className="font-medium">
                {addResult.date} ({addResult.weekday})
              </p>
              <p className="text-sm">
                Offset:{' '}
                {addResult.daysOffset >= 0 ? `+${addResult.daysOffset}` : addResult.daysOffset} days
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Enter a valid date and a whole number.</p>
          )}
        </>
      )}
    </div>
  )
}
