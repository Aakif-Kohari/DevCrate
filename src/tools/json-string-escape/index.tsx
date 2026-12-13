import { useEffect, useMemo, useRef, useState } from 'react'
import { escapeJsonString, unescapeJsonString } from './utils'

type Mode = 'escape' | 'unescape'
type CopyStatus = 'idle' | 'copied' | 'unavailable'
interface CopyFeedback {
  status: Exclude<CopyStatus, 'idle'>
  output: string
  mode: Mode
}

export default function JsonStringEscape() {
  const [mode, setMode] = useState<Mode>('escape')
  const [input, setInput] = useState('')
  const [wrapInQuotes, setWrapInQuotes] = useState(false)
  const [escapeNonAscii, setEscapeNonAscii] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)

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
    setCopyFeedback(null)
  }

  const { output, error } = useMemo(() => {
    if (!input) return { output: '', error: null as string | null }

    if (mode === 'escape') {
      return {
        output: escapeJsonString(input, { wrapInQuotes, escapeNonAscii }),
        error: null,
      }
    }
    return unescapeJsonString(input)
  }, [escapeNonAscii, input, mode, wrapInQuotes])

  const copyStatus: CopyStatus =
    copyFeedback && copyFeedback.output === output && copyFeedback.mode === mode
      ? copyFeedback.status
      : 'idle'
  const canCopy = Boolean(output) && !error

  const handleCopy = async () => {
    if (!canCopy) return
    const requestId = ++copyRequestIdRef.current
    const snapshot = output
    const snapshotMode = mode
    clearCopyTimer()
    copyFeedbackIdRef.current += 1
    setCopyFeedback(null)

    try {
      if (!navigator.clipboard?.writeText) {
        if (copyRequestIdRef.current === requestId) {
          setCopyFeedback({ status: 'unavailable', output: snapshot, mode: snapshotMode })
        }
        return
      }
      await navigator.clipboard.writeText(snapshot)
      if (copyRequestIdRef.current !== requestId) return
      const feedbackId = ++copyFeedbackIdRef.current
      setCopyFeedback({ status: 'copied', output: snapshot, mode: snapshotMode })
      copyTimerRef.current = setTimeout(() => {
        if (copyFeedbackIdRef.current === feedbackId) {
          setCopyFeedback(null)
          copyTimerRef.current = null
        }
      }, 2000)
    } catch {
      if (copyRequestIdRef.current === requestId) {
        setCopyFeedback({ status: 'unavailable', output: snapshot, mode: snapshotMode })
      }
    }
  }

  return (
    <section className="space-y-4" aria-label="JSON string escape and unescape">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Conversion mode">
          <button
            type="button"
            aria-pressed={mode === 'escape'}
            onClick={() => {
              resetCopyState()
              setMode('escape')
            }}
            className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
              mode === 'escape'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            Escape
          </button>
          <button
            type="button"
            aria-pressed={mode === 'unescape'}
            onClick={() => {
              resetCopyState()
              setMode('unescape')
            }}
            className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
              mode === 'unescape'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            Unescape
          </button>
        </div>

        {mode === 'escape' ? (
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={wrapInQuotes}
                onChange={(event) => {
                  resetCopyState()
                  setWrapInQuotes(event.target.checked)
                }}
                className="h-4 w-4 rounded border-border"
              />
              Wrap result in quotes
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={escapeNonAscii}
                onChange={(event) => {
                  resetCopyState()
                  setEscapeNonAscii(event.target.checked)
                }}
                className="h-4 w-4 rounded border-border"
              />
              Escape non-ASCII as \uXXXX
            </label>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="json-escape-input" className="mb-1 block text-sm font-medium">
            {mode === 'escape' ? 'Plain text input' : 'Escaped JSON string input'}
          </label>
          <textarea
            id="json-escape-input"
            className="focus-ring h-72 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:text-sm"
            placeholder={
              mode === 'escape' ? 'Line 1\n"Quoted" \\ path' : 'Line 1\\n\\"Quoted\\" \\\\ path'
            }
            value={input}
            onChange={(event) => {
              resetCopyState()
              setInput(event.target.value)
            }}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label id="json-escape-output-label" className="block text-sm font-medium">
              {error ? 'Error' : mode === 'escape' ? 'Escaped JSON string' : 'Unescaped text'}
            </label>
            <button
              type="button"
              onClick={() => void handleCopy()}
              disabled={!canCopy}
              className="focus-ring rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-card-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copyStatus === 'copied'
                ? 'Copied!'
                : copyStatus === 'unavailable'
                  ? 'Clipboard unavailable'
                  : 'Copy'}
            </button>
          </div>
          {error ? (
            <div
              role="status"
              aria-labelledby="json-escape-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-destructive bg-muted p-3 text-sm text-destructive"
            >
              {error}
            </div>
          ) : (
            <pre
              aria-labelledby="json-escape-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-sm whitespace-pre-wrap break-words"
            >
              {output}
            </pre>
          )}
        </div>
      </div>
    </section>
  )
}
