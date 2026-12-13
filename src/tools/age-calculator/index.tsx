import { useMemo, useState } from 'react'
import { calculateAge, getTodayIsoDate } from './utils'

export default function AgeCalculator() {
  const [birthDate, setBirthDate] = useState('')
  const [asOfDate, setAsOfDate] = useState(() => getTodayIsoDate())

  const { result, error } = useMemo(() => calculateAge(birthDate, asOfDate), [asOfDate, birthDate])

  return (
    <section className="space-y-5" aria-label="Age calculator">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="age-birth-date" className="mb-1 block text-sm font-medium">
            Birth date
          </label>
          <input
            id="age-birth-date"
            type="date"
            value={birthDate}
            onChange={(event) => setBirthDate(event.target.value)}
            className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label htmlFor="age-as-of-date" className="block text-sm font-medium">
              As of date
            </label>
            <button
              type="button"
              onClick={() => setAsOfDate(getTodayIsoDate())}
              className="focus-ring rounded border border-border px-2 py-0.5 text-xs font-medium text-card-foreground hover:bg-muted"
            >
              Today
            </button>
          </div>
          <input
            id="age-as-of-date"
            type="date"
            value={asOfDate}
            onChange={(event) => setAsOfDate(event.target.value)}
            className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
          />
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Leap-day rule: in non-leap years, a February 29 birthday counts as February 28.
      </p>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive bg-muted p-4 text-sm text-destructive"
        >
          {error}
        </p>
      ) : result ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Exact age
            </p>
            <p className="mt-1 font-mono text-2xl font-semibold text-card-foreground">
              {result.years} {result.years === 1 ? 'year' : 'years'}, {result.months}{' '}
              {result.months === 1 ? 'month' : 'months'}, {result.days}{' '}
              {result.days === 1 ? 'day' : 'days'}
            </p>
          </div>

          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Total days lived
              </dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-card-foreground">
                {result.totalDays.toLocaleString('en-US')}
              </dd>
            </div>

            <div className="rounded-lg border border-border bg-card p-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Days until next birthday
              </dt>
              <dd className="mt-1 font-mono text-xl font-semibold text-card-foreground">
                {result.isBirthday
                  ? '0 days (Today!)'
                  : `${result.daysUntilNextBirthday} ${result.daysUntilNextBirthday === 1 ? 'day' : 'days'}`}
              </dd>
              <p className="mt-1 text-xs text-muted-foreground">
                Next birthday date: {result.nextBirthdayIso}
              </p>
            </div>
          </dl>
        </div>
      ) : (
        <p className="rounded-lg border border-border bg-muted p-4 text-sm text-muted-foreground">
          Enter a birth date to calculate exact age and next birthday countdown.
        </p>
      )}
    </section>
  )
}
