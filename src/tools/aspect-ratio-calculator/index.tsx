import { useEffect, useMemo, useRef, useState } from 'react'
import {
  RATIO_PRESETS,
  calculateAspectRatio,
  parsePositiveNumber,
  scaleDimension,
  type RatioPresetKey,
} from './utils'

type Mode = 'ratio' | 'scale'
type ActiveDimension = 'width' | 'height'

export default function AspectRatioCalculator() {
  const [mode, setMode] = useState<Mode>('ratio')
  const [widthInput, setWidthInput] = useState('1920')
  const [heightInput, setHeightInput] = useState('1080')

  const [preset, setPreset] = useState<RatioPresetKey>('16:9')
  const [customRatioW, setCustomRatioW] = useState('16')
  const [customRatioH, setCustomRatioH] = useState('9')
  const [activeScaleDim, setActiveScaleDim] = useState<ActiveDimension>('width')
  const [scaleRawInput, setScaleRawInput] = useState('1280')
  const [copied, setCopied] = useState(false)

  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyRequestIdRef = useRef(0)

  const invalidateCopyFeedback = () => {
    copyRequestIdRef.current += 1
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
    setCopied(false)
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

  const ratioResult = useMemo(
    () => calculateAspectRatio(widthInput, heightInput),
    [heightInput, widthInput],
  )

  const activeRatio = useMemo(() => {
    if (preset !== 'custom') {
      const selected = RATIO_PRESETS.find((item) => item.key === preset) ?? RATIO_PRESETS[0]
      return { width: selected.width, height: selected.height, error: null as string | null }
    }

    const wParsed = parsePositiveNumber(customRatioW, 'Ratio width')
    if (wParsed.error) return { width: null, height: null, error: wParsed.error }
    const hParsed = parsePositiveNumber(customRatioH, 'Ratio height')
    if (hParsed.error) return { width: null, height: null, error: hParsed.error }

    if (wParsed.value === null || hParsed.value === null) {
      return { width: null, height: null, error: null }
    }

    return { width: wParsed.value, height: hParsed.value, error: null }
  }, [customRatioH, customRatioW, preset])

  const scaledResult = useMemo(() => {
    if (activeRatio.error || activeRatio.width === null || activeRatio.height === null) {
      return {
        width: activeScaleDim === 'width' ? scaleRawInput : '',
        height: activeScaleDim === 'height' ? scaleRawInput : '',
        error: activeRatio.error,
      }
    }

    const { otherValue, error } = scaleDimension(
      scaleRawInput,
      activeScaleDim,
      activeRatio.width,
      activeRatio.height,
    )

    return {
      width: activeScaleDim === 'width' ? scaleRawInput : otherValue,
      height: activeScaleDim === 'height' ? scaleRawInput : otherValue,
      error,
    }
  }, [activeRatio, activeScaleDim, scaleRawInput])

  const handleCopyRatio = async () => {
    if (!ratioResult.simplifiedRatio || !navigator.clipboard?.writeText) return
    invalidateCopyFeedback()
    const requestId = copyRequestIdRef.current
    try {
      await navigator.clipboard.writeText(ratioResult.simplifiedRatio)
      if (copyRequestIdRef.current !== requestId) return
      setCopied(true)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => {
        if (copyRequestIdRef.current === requestId) {
          setCopied(false)
        }
        copyTimerRef.current = null
      }, 2000)
    } catch {
      if (copyRequestIdRef.current !== requestId) return
      setCopied(false)
    }
  }

  return (
    <section className="space-y-5" aria-label="Aspect ratio calculator">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Calculator mode">
        <button
          type="button"
          aria-pressed={mode === 'ratio'}
          onClick={() => setMode('ratio')}
          className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
            mode === 'ratio'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-card-foreground hover:bg-muted'
          }`}
        >
          Calculate Ratio
        </button>
        <button
          type="button"
          aria-pressed={mode === 'scale'}
          onClick={() => setMode('scale')}
          className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
            mode === 'scale'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-card-foreground hover:bg-muted'
          }`}
        >
          Scale Size
        </button>
      </div>

      {mode === 'ratio' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="ratio-width" className="mb-1 block text-sm font-medium">
                Width
              </label>
              <input
                id="ratio-width"
                type="text"
                inputMode="decimal"
                value={widthInput}
                onChange={(event) => {
                  invalidateCopyFeedback()
                  setWidthInput(event.target.value)
                }}
                placeholder="e.g. 1920"
                className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
              />
            </div>

            <div>
              <label htmlFor="ratio-height" className="mb-1 block text-sm font-medium">
                Height
              </label>
              <input
                id="ratio-height"
                type="text"
                inputMode="decimal"
                value={heightInput}
                onChange={(event) => {
                  invalidateCopyFeedback()
                  setHeightInput(event.target.value)
                }}
                placeholder="e.g. 1080"
                className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
              />
            </div>
          </div>

          {ratioResult.error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive bg-muted p-4 text-sm text-destructive"
            >
              {ratioResult.error}
            </p>
          ) : ratioResult.simplifiedRatio ? (
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-4">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Simplified ratio
                  </dt>
                  <button
                    type="button"
                    onClick={() => void handleCopyRatio()}
                    className="focus-ring rounded border border-border px-2 py-0.5 text-xs font-medium text-card-foreground hover:bg-muted"
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <dd className="mt-1 font-mono text-2xl font-semibold text-card-foreground">
                  {ratioResult.simplifiedRatio}
                </dd>
              </div>

              <div className="rounded-lg border border-border bg-card p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Decimal ratio
                </dt>
                <dd className="mt-1 font-mono text-2xl font-semibold text-card-foreground">
                  {ratioResult.decimalValue}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="rounded-lg border border-border bg-muted p-4 text-sm text-muted-foreground">
              Enter positive width and height values to calculate the aspect ratio.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <span id="ratio-preset-label" className="mb-1.5 block text-sm font-medium">
              Aspect ratio preset
            </span>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby="ratio-preset-label">
              {RATIO_PRESETS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={preset === key}
                  onClick={() => setPreset(key)}
                  className={`focus-ring rounded-full border px-3 py-1.5 text-sm ${
                    preset === key
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-card text-card-foreground hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={preset === 'custom'}
                onClick={() => setPreset('custom')}
                className={`focus-ring rounded-full border px-3 py-1.5 text-sm ${
                  preset === 'custom'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-card-foreground hover:bg-muted'
                }`}
              >
                Custom
              </button>
            </div>
          </div>

          {preset === 'custom' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="custom-ratio-width" className="mb-1 block text-sm font-medium">
                  Ratio width
                </label>
                <input
                  id="custom-ratio-width"
                  type="text"
                  inputMode="decimal"
                  value={customRatioW}
                  onChange={(event) => setCustomRatioW(event.target.value)}
                  className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
                />
              </div>

              <div>
                <label htmlFor="custom-ratio-height" className="mb-1 block text-sm font-medium">
                  Ratio height
                </label>
                <input
                  id="custom-ratio-height"
                  type="text"
                  inputMode="decimal"
                  value={customRatioH}
                  onChange={(event) => setCustomRatioH(event.target.value)}
                  className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
                />
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="scale-width" className="mb-1 block text-sm font-medium">
                Target width
              </label>
              <input
                id="scale-width"
                type="text"
                inputMode="decimal"
                value={scaledResult.width}
                onChange={(event) => {
                  setActiveScaleDim('width')
                  setScaleRawInput(event.target.value)
                }}
                placeholder="e.g. 1280"
                className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
              />
            </div>

            <div>
              <label htmlFor="scale-height" className="mb-1 block text-sm font-medium">
                Target height
              </label>
              <input
                id="scale-height"
                type="text"
                inputMode="decimal"
                value={scaledResult.height}
                onChange={(event) => {
                  setActiveScaleDim('height')
                  setScaleRawInput(event.target.value)
                }}
                placeholder="e.g. 720"
                className="focus-ring w-full rounded-lg border border-border bg-card p-3 font-mono text-sm text-card-foreground"
              />
            </div>
          </div>

          {scaledResult.error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive bg-muted p-4 text-sm text-destructive"
            >
              {scaledResult.error}
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}
