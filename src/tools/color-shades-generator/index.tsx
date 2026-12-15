import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { formatCssVariables, formatTailwindObject, generateShadeScale, normalizeHex } from './utils'

type CopyTarget = `swatch-${number}` | 'css' | 'tailwind'

interface CopyFeedback {
  target: CopyTarget
  value: string
  status: 'copied' | 'unavailable'
}

export default function ColorShadesGenerator() {
  const hexInputId = useId()
  const pickerInputId = useId()
  const tokenNameId = useId()

  const [hexInput, setHexInput] = useState('#3b82f6')
  const [tokenName, setTokenName] = useState('brand')
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)
  const copyRequestIdRef = useRef(0)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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

  const { baseHex, swatches, error } = useMemo(() => generateShadeScale(hexInput), [hexInput])
  const lastValidHex = useMemo(() => baseHex ?? '#3b82f6', [baseHex])

  const cssSnippet = useMemo(
    () => (swatches.length > 0 ? formatCssVariables(swatches, tokenName) : ''),
    [swatches, tokenName],
  )
  const tailwindSnippet = useMemo(
    () => (swatches.length > 0 ? formatTailwindObject(swatches, tokenName) : ''),
    [swatches, tokenName],
  )

  const handleCopy = async (target: CopyTarget, value: string) => {
    if (!value) return
    invalidateCopyFeedback()
    const requestId = copyRequestIdRef.current
    try {
      if (!navigator.clipboard?.writeText) {
        if (copyRequestIdRef.current === requestId) {
          setCopyFeedback({ target, value, status: 'unavailable' })
        }
        return
      }
      await navigator.clipboard.writeText(value)
      if (copyRequestIdRef.current !== requestId) return
      setCopyFeedback({ target, value, status: 'copied' })
      copyTimerRef.current = setTimeout(() => {
        if (copyRequestIdRef.current === requestId) {
          setCopyFeedback(null)
        }
        copyTimerRef.current = null
      }, 2000)
    } catch {
      if (copyRequestIdRef.current === requestId) {
        setCopyFeedback({ target, value, status: 'unavailable' })
      }
    }
  }

  const getCopyStatus = (
    target: CopyTarget,
    currentValue: string,
  ): CopyFeedback['status'] | null => {
    if (copyFeedback?.target !== target || copyFeedback.value !== currentValue) return null
    return copyFeedback.status
  }

  const copyLabel = (target: CopyTarget, currentValue: string, idleLabel: string) => {
    const status = getCopyStatus(target, currentValue)
    if (!status) return idleLabel
    return status === 'copied' ? 'Copied!' : 'Clipboard unavailable'
  }

  return (
    <section className="space-y-6" aria-label="Color shades generator">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={hexInputId} className="mb-1 block text-sm font-medium">
            Base colour (Hex)
          </label>
          <div className="flex items-center gap-2">
            <label htmlFor={pickerInputId} className="sr-only">
              Pick base colour
            </label>
            <input
              id={pickerInputId}
              type="color"
              aria-label="Pick base colour"
              value={normalizeHex(hexInput) ?? lastValidHex}
              onChange={(event) => {
                invalidateCopyFeedback()
                setHexInput(event.target.value)
              }}
              className="focus-ring h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-card p-1"
            />
            <input
              id={hexInputId}
              type="text"
              spellCheck={false}
              value={hexInput}
              onChange={(event) => {
                invalidateCopyFeedback()
                setHexInput(event.target.value)
              }}
              placeholder="#3b82f6"
              className="focus-ring w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-base text-card-foreground sm:text-sm"
            />
          </div>
        </div>

        <div>
          <label htmlFor={tokenNameId} className="mb-1 block text-sm font-medium">
            Token name
          </label>
          <input
            id={tokenNameId}
            type="text"
            spellCheck={false}
            value={tokenName}
            onChange={(event) => {
              invalidateCopyFeedback()
              setTokenName(event.target.value)
            }}
            placeholder="brand"
            className="focus-ring w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-base text-card-foreground sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <button
            type="button"
            disabled={!cssSnippet}
            onClick={() => void handleCopy('css', cssSnippet)}
            className="focus-ring rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-card-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copyLabel('css', cssSnippet, 'Copy CSS variables')}
          </button>
          <button
            type="button"
            disabled={!tailwindSnippet}
            onClick={() => void handleCopy('tailwind', tailwindSnippet)}
            className="focus-ring rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-card-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copyLabel('tailwind', tailwindSnippet, 'Copy Tailwind object')}
          </button>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-border bg-muted p-3 text-sm text-destructive"
        >
          {error}
        </p>
      ) : null}

      {swatches.length > 0 ? (
        <>
          <ul
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 xl:grid-cols-11"
            aria-label="Generated colour scale"
          >
            {swatches.map((swatch) => {
              const target: CopyTarget = `swatch-${swatch.step}`
              const status = getCopyStatus(target, swatch.hex)
              return (
                <li key={swatch.step} className="flex">
                  <button
                    type="button"
                    onClick={() => void handleCopy(target, swatch.hex)}
                    aria-label={`Copy shade ${swatch.step} ${swatch.hex}`}
                    style={{ backgroundColor: swatch.hex, color: swatch.textColor }}
                    className="focus-ring flex min-h-24 w-full flex-col justify-between rounded-lg border border-border p-3 text-left transition-transform hover:scale-[1.02]"
                  >
                    <span className="flex items-center justify-between text-xs font-semibold">
                      <span>{swatch.step}</span>
                      {swatch.step === 500 ? (
                        <span className="rounded border border-current px-1 text-[10px] uppercase">
                          Base
                        </span>
                      ) : null}
                    </span>
                    <span className="font-mono text-xs font-medium">
                      {status === 'copied'
                        ? 'Copied!'
                        : status === 'unavailable'
                          ? 'Clipboard unavailable'
                          : swatch.hex}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <span className="mb-1 block text-sm font-medium">CSS Variables</span>
              <pre
                aria-label="CSS variables output"
                className="overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-xs text-card-foreground"
              >
                {cssSnippet}
              </pre>
            </div>
            <div>
              <span className="mb-1 block text-sm font-medium">Tailwind Config Object</span>
              <pre
                aria-label="Tailwind object output"
                className="overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-xs text-card-foreground"
              >
                {tailwindSnippet}
              </pre>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}
