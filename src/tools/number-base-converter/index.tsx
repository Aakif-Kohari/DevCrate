import { useEffect, useMemo, useRef, useState } from 'react'
import {
  formatBigIntInBase,
  parseBigIntInBase,
  type BaseFieldKey,
  type GroupingMode,
} from './utils'

interface BaseFieldConfig {
  key: BaseFieldKey
  label: string
  base: number
  placeholder: string
}

const FIXED_BASES: ReadonlyArray<BaseFieldConfig> = [
  { key: 'binary', label: 'Binary (Base 2)', base: 2, placeholder: 'e.g. 11111111' },
  { key: 'octal', label: 'Octal (Base 8)', base: 8, placeholder: 'e.g. 377' },
  { key: 'decimal', label: 'Decimal (Base 10)', base: 10, placeholder: 'e.g. 255' },
  { key: 'hex', label: 'Hexadecimal (Base 16)', base: 16, placeholder: 'e.g. ff' },
]

export default function NumberBaseConverter() {
  const [activeField, setActiveField] = useState<BaseFieldKey>('decimal')
  const [rawInput, setRawInput] = useState('')
  const [customBaseInput, setCustomBaseInput] = useState('36')
  const [grouping, setGrouping] = useState<GroupingMode>('none')
  const [copiedField, setCopiedField] = useState<BaseFieldKey | null>(null)
  const [copyUnavailableField, setCopyUnavailableField] = useState<BaseFieldKey | null>(null)

  const copyRequestIdRef = useRef(0)
  const copyFeedbackIdRef = useRef(0)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const clearCopyTimer = () => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
  }

  const resetCopyState = () => {
    copyRequestIdRef.current += 1
    copyFeedbackIdRef.current += 1
    clearCopyTimer()
    setCopiedField(null)
    setCopyUnavailableField(null)
  }

  const parsedCustomBase = useMemo(() => {
    const trimmed = customBaseInput.trim()
    if (!/^\d+$/.test(trimmed)) {
      return { base: null, error: 'Custom base must be an integer between 2 and 36.' }
    }
    const numeric = Number(trimmed)
    if (!Number.isInteger(numeric) || numeric < 2 || numeric > 36) {
      return { base: null, error: 'Custom base must be an integer between 2 and 36.' }
    }
    return { base: numeric, error: null }
  }, [customBaseInput])

  const activeBase = useMemo(() => {
    if (activeField === 'custom') return parsedCustomBase.base
    return FIXED_BASES.find((field) => field.key === activeField)?.base ?? 10
  }, [activeField, parsedCustomBase.base])

  const { parsedValue, activeError } = useMemo(() => {
    if (activeBase === null) {
      return { parsedValue: null, activeError: parsedCustomBase.error }
    }
    const { value, error } = parseBigIntInBase(rawInput, activeBase)
    return { parsedValue: value, activeError: error }
  }, [activeBase, parsedCustomBase.error, rawInput])

  const fieldValues = useMemo<Record<BaseFieldKey, string>>(() => {
    const getFieldValue = (key: BaseFieldKey, base: number | null): string => {
      if (key === activeField) return rawInput
      if (parsedValue === null || base === null) return ''
      return formatBigIntInBase(parsedValue, base, grouping)
    }

    return {
      binary: getFieldValue('binary', 2),
      octal: getFieldValue('octal', 8),
      decimal: getFieldValue('decimal', 10),
      hex: getFieldValue('hex', 16),
      custom: getFieldValue('custom', parsedCustomBase.base),
    }
  }, [activeField, grouping, parsedCustomBase.base, parsedValue, rawInput])

  const handleFieldChange = (field: BaseFieldKey, value: string) => {
    resetCopyState()
    setActiveField(field)
    setRawInput(value)
  }

  const handleCopy = async (field: BaseFieldKey) => {
    const text = fieldValues[field]
    if (!text) return
    const requestId = ++copyRequestIdRef.current
    clearCopyTimer()
    copyFeedbackIdRef.current += 1
    setCopiedField(null)
    setCopyUnavailableField(null)

    try {
      if (!navigator.clipboard?.writeText) {
        if (copyRequestIdRef.current === requestId) {
          setCopyUnavailableField(field)
        }
        return
      }
      await navigator.clipboard.writeText(text)
      if (copyRequestIdRef.current !== requestId) return
      const feedbackId = ++copyFeedbackIdRef.current
      setCopiedField(field)
      copyTimerRef.current = setTimeout(() => {
        if (copyFeedbackIdRef.current === feedbackId) {
          setCopiedField(null)
          copyTimerRef.current = null
        }
      }, 2000)
    } catch {
      if (copyRequestIdRef.current === requestId) {
        setCopyUnavailableField(field)
      }
    }
  }

  const allFields: ReadonlyArray<BaseFieldConfig & { isCustom?: boolean }> = [
    ...FIXED_BASES,
    {
      key: 'custom',
      label: `Custom (Base ${parsedCustomBase.base ?? '?'})`,
      base: parsedCustomBase.base ?? 36,
      placeholder: 'e.g. 73',
      isCustom: true,
    },
  ]

  return (
    <section className="space-y-5" aria-label="Number base converter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-40">
          <label htmlFor="custom-radix-input" className="mb-1 block text-sm font-medium">
            Custom base (2–36)
          </label>
          <input
            id="custom-radix-input"
            type="number"
            min={2}
            max={36}
            value={customBaseInput}
            onChange={(event) => {
              resetCopyState()
              setCustomBaseInput(event.target.value)
            }}
            className="focus-ring w-full rounded-lg border border-border bg-card px-3 py-2 font-mono text-sm text-card-foreground"
          />
        </div>

        <div>
          <span id="grouping-label" className="mb-1 block text-sm font-medium">
            Digit grouping
          </span>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="grouping-label">
            {(
              [
                { mode: 'none', label: 'None' },
                { mode: 'nibbles', label: 'Nibbles (4)' },
                { mode: 'bytes', label: 'Bytes (8-bit)' },
              ] as const
            ).map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                aria-pressed={grouping === mode}
                onClick={() => {
                  resetCopyState()
                  setGrouping(mode)
                }}
                className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
                  grouping === mode
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-card-foreground hover:bg-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            resetCopyState()
            setRawInput('')
          }}
          className="focus-ring rounded-lg border border-border bg-card px-3 py-2 text-sm text-card-foreground hover:bg-muted"
        >
          Clear
        </button>
      </div>

      {parsedCustomBase.error ? (
        <p role="status" className="text-sm text-destructive">
          {parsedCustomBase.error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {allFields.map(({ key, label, placeholder, isCustom }) => {
          const value = fieldValues[key]
          const fieldError = activeField === key ? activeError : null
          const inputId = `base-input-${key}`
          const errorId = `base-error-${key}`
          const copyDisabled = !value || Boolean(fieldError)

          return (
            <div
              key={key}
              className={
                isCustom
                  ? 'rounded-lg border border-border bg-card p-4 md:col-span-2'
                  : 'rounded-lg border border-border bg-card p-4'
              }
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor={inputId} className="text-sm font-medium text-card-foreground">
                  {label}
                </label>
                <button
                  type="button"
                  onClick={() => void handleCopy(key)}
                  disabled={copyDisabled}
                  aria-label={`Copy ${label}`}
                  className="focus-ring rounded border border-border px-2 py-0.5 text-xs font-medium text-card-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copiedField === key
                    ? 'Copied!'
                    : copyUnavailableField === key
                      ? 'Unavailable'
                      : 'Copy'}
                </button>
              </div>
              <input
                id={inputId}
                type="text"
                inputMode={key === 'decimal' ? 'text' : undefined}
                spellCheck={false}
                autoCapitalize="none"
                autoComplete="off"
                placeholder={placeholder}
                value={value}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? errorId : undefined}
                onChange={(event) => handleFieldChange(key, event.target.value)}
                className="focus-ring w-full rounded-lg border border-border bg-background p-2.5 font-mono text-sm text-foreground"
              />
              {fieldError ? (
                <p id={errorId} role="status" className="mt-1.5 text-xs text-destructive">
                  {fieldError}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}
