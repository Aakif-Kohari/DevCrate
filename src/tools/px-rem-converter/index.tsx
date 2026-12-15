import { useEffect, useMemo, useRef, useState } from 'react'
import { COMMON_PX_SIZES, convertCssUnits, convertFromPx, type CssUnit } from './utils'

const UNIT_OPTIONS: ReadonlyArray<{ unit: CssUnit; label: string }> = [
  { unit: 'px', label: 'Pixels (px)' },
  { unit: 'rem', label: 'Root em (rem)' },
  { unit: 'em', label: 'Element em (em)' },
  { unit: 'pt', label: 'Points (pt)' },
]

export default function PxRemConverter() {
  const [valueInput, setValueInput] = useState('16')
  const [unit, setUnit] = useState<CssUnit>('px')
  const [baseSizeInput, setBaseSizeInput] = useState('16')
  const [parentSizeInput, setParentSizeInput] = useState('16')
  const [copyFeedback, setCopyFeedback] = useState<{
    unit: CssUnit
    status: 'copied' | 'failed'
  } | null>(null)

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyRequestIdRef = useRef(0)

  const invalidateCopyFeedback = () => {
    copyRequestIdRef.current += 1
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
    setCopyFeedback(null)
  }

  useEffect(() => {
    return () => {
      copyRequestIdRef.current += 1
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
        copyTimerRef.current = null
      }
    }
  }, [])

  const { converted, error, baseSizePx, parentSizePx } = useMemo(
    () => convertCssUnits(valueInput, unit, baseSizeInput, parentSizeInput),
    [baseSizeInput, parentSizeInput, unit, valueInput],
  )

  const referenceRows = useMemo(() => {
    return COMMON_PX_SIZES.map((px) => {
      const baseSample = baseSizePx ? convertFromPx(px, baseSizePx, baseSizePx) : null
      const parentSample = parentSizePx ? convertFromPx(px, parentSizePx, parentSizePx) : null
      const ptSample = convertFromPx(px, 16, 16)
      return {
        px: ptSample.px,
        rem: baseSample?.rem ? `${baseSample.rem}rem` : '—',
        em: parentSample?.em ? `${parentSample.em}em` : '—',
        pt: `${ptSample.pt}pt`,
      }
    })
  }, [baseSizePx, parentSizePx])

  const scheduleCopyFeedbackClear = (requestId: number) => {
    copyTimerRef.current = setTimeout(() => {
      if (copyRequestIdRef.current === requestId) {
        setCopyFeedback(null)
      }
      copyTimerRef.current = null
    }, 2000)
  }

  const handleCopy = async (targetUnit: CssUnit, formattedValue: string) => {
    invalidateCopyFeedback()
    const requestId = copyRequestIdRef.current
    if (!navigator.clipboard?.writeText) {
      setCopyFeedback({ unit: targetUnit, status: 'failed' })
      scheduleCopyFeedbackClear(requestId)
      return
    }
    try {
      await navigator.clipboard.writeText(`${formattedValue}${targetUnit}`)
      if (copyRequestIdRef.current !== requestId) return
      setCopyFeedback({ unit: targetUnit, status: 'copied' })
      scheduleCopyFeedbackClear(requestId)
    } catch {
      if (copyRequestIdRef.current !== requestId) return
      setCopyFeedback({ unit: targetUnit, status: 'failed' })
      scheduleCopyFeedbackClear(requestId)
    }
  }

  return (
    <section className="space-y-5" aria-label="px, rem, em, and pt converter">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="css-unit-value" className="mb-1 block text-sm font-medium">
            Value
          </label>
          <input
            id="css-unit-value"
            type="text"
            inputMode="decimal"
            value={valueInput}
            onChange={(event) => {
              invalidateCopyFeedback()
              setValueInput(event.target.value)
            }}
            placeholder="e.g. 24"
            className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
          />
        </div>

        <div>
          <label htmlFor="css-unit-select" className="mb-1 block text-sm font-medium">
            Unit
          </label>
          <select
            id="css-unit-select"
            value={unit}
            onChange={(event) => {
              invalidateCopyFeedback()
              setUnit(event.target.value as CssUnit)
            }}
            className="focus-ring w-full rounded-lg border border-border bg-card p-3 text-sm text-card-foreground"
          >
            <option value="px">px</option>
            <option value="rem">rem</option>
            <option value="em">em</option>
            <option value="pt">pt</option>
          </select>
        </div>

        <div>
          <label htmlFor="css-base-size" className="mb-1 block text-sm font-medium">
            Base font size (px for rem)
          </label>
          <input
            id="css-base-size"
            type="text"
            inputMode="decimal"
            value={baseSizeInput}
            onChange={(event) => {
              invalidateCopyFeedback()
              setBaseSizeInput(event.target.value)
            }}
            className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
          />
        </div>

        <div>
          <label htmlFor="css-parent-size" className="mb-1 block text-sm font-medium">
            Parent font size (px for em)
          </label>
          <input
            id="css-parent-size"
            type="text"
            inputMode="decimal"
            value={parentSizeInput}
            onChange={(event) => {
              invalidateCopyFeedback()
              setParentSizeInput(event.target.value)
            }}
            className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
          />
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive bg-muted p-4 text-sm text-destructive"
        >
          {error}
        </p>
      ) : converted ? (
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {UNIT_OPTIONS.map(({ unit: itemUnit, label }) => (
            <div key={itemUnit} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </dt>
                <button
                  type="button"
                  onClick={() => void handleCopy(itemUnit, converted[itemUnit])}
                  aria-label={`Copy ${itemUnit} value`}
                  className="focus-ring rounded border border-border px-2 py-0.5 text-xs font-medium text-card-foreground hover:bg-muted"
                >
                  {copyFeedback?.unit === itemUnit
                    ? copyFeedback.status === 'copied'
                      ? 'Copied!'
                      : 'Failed'
                    : 'Copy'}
                </button>
              </div>
              <dd className="mt-1 font-mono text-xl font-semibold text-card-foreground">
                {converted[itemUnit]}
                {itemUnit}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="rounded-lg border border-border bg-muted p-4 text-sm text-muted-foreground">
          Enter a numeric value to view px, rem, em, and pt conversions.
        </p>
      )}

      <div>
        <h2 className="mb-2 text-sm font-medium text-card-foreground">
          Common sizes reference (base {baseSizePx !== null ? `${baseSizePx}px` : '—'}, parent{' '}
          {parentSizePx !== null ? `${parentSizePx}px` : '—'})
        </h2>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left font-mono text-sm">
            <thead className="border-b border-border bg-muted text-xs uppercase text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2">
                  px
                </th>
                <th scope="col" className="px-3 py-2">
                  rem
                </th>
                <th scope="col" className="px-3 py-2">
                  em
                </th>
                <th scope="col" className="px-3 py-2">
                  pt
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card text-card-foreground">
              {referenceRows.map((row) => (
                <tr key={row.px}>
                  <td className="px-3 py-2">{row.px}px</td>
                  <td className="px-3 py-2">{row.rem}</td>
                  <td className="px-3 py-2">{row.em}</td>
                  <td className="px-3 py-2">{row.pt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
