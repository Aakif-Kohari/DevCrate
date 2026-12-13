import { useEffect, useMemo, useRef, useState } from 'react'
import { decodeBytesToText, encodeTextToBytes, type ByteFormat, type ByteSeparator } from './utils'

type Direction = 'encode' | 'decode'
type CopyStatus = 'idle' | 'copied' | 'unavailable'
interface CopyFeedback {
  status: Exclude<CopyStatus, 'idle'>
  output: string
  direction: Direction
}

export default function TextBinaryHex() {
  const [direction, setDirection] = useState<Direction>('encode')
  const [format, setFormat] = useState<ByteFormat>('binary')
  const [separator, setSeparator] = useState<ByteSeparator>('space')
  const [hexPrefix, setHexPrefix] = useState(false)
  const [input, setInput] = useState('')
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

    if (direction === 'encode') {
      return {
        output: encodeTextToBytes(input, { format, separator, hexPrefix }),
        error: null,
      }
    }

    return decodeBytesToText(input, format)
  }, [direction, format, hexPrefix, input, separator])

  const copyStatus: CopyStatus =
    copyFeedback && copyFeedback.output === output && copyFeedback.direction === direction
      ? copyFeedback.status
      : 'idle'
  const canCopy = Boolean(output) && !error

  const handleCopy = async () => {
    if (!canCopy) return
    const requestId = ++copyRequestIdRef.current
    const snapshot = output
    const snapshotDirection = direction
    clearCopyTimer()
    copyFeedbackIdRef.current += 1
    setCopyFeedback(null)

    try {
      if (!navigator.clipboard?.writeText) {
        if (copyRequestIdRef.current === requestId) {
          setCopyFeedback({ status: 'unavailable', output: snapshot, direction: snapshotDirection })
        }
        return
      }
      await navigator.clipboard.writeText(snapshot)
      if (copyRequestIdRef.current !== requestId) return
      const feedbackId = ++copyFeedbackIdRef.current
      setCopyFeedback({ status: 'copied', output: snapshot, direction: snapshotDirection })
      copyTimerRef.current = setTimeout(() => {
        if (copyFeedbackIdRef.current === feedbackId) {
          setCopyFeedback(null)
          copyTimerRef.current = null
        }
      }, 2000)
    } catch {
      if (copyRequestIdRef.current === requestId) {
        setCopyFeedback({ status: 'unavailable', output: snapshot, direction: snapshotDirection })
      }
    }
  }

  return (
    <section className="space-y-4" aria-label="Text to binary and hex converter">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Conversion direction">
          <button
            type="button"
            aria-pressed={direction === 'encode'}
            onClick={() => {
              resetCopyState()
              setDirection('encode')
            }}
            className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
              direction === 'encode'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            Encode
          </button>
          <button
            type="button"
            aria-pressed={direction === 'decode'}
            onClick={() => {
              resetCopyState()
              setDirection('decode')
            }}
            className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
              direction === 'decode'
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-card-foreground hover:bg-muted'
            }`}
          >
            Decode
          </button>
        </div>

        <div>
          <label htmlFor="byte-format-select" className="mb-1 block text-sm font-medium">
            Format
          </label>
          <select
            id="byte-format-select"
            value={format}
            onChange={(event) => {
              resetCopyState()
              setFormat(event.target.value as ByteFormat)
            }}
            className="focus-ring rounded-lg border border-border bg-card px-3 py-2 text-sm text-card-foreground"
          >
            <option value="binary">Binary (8-bit)</option>
            <option value="hex">Hexadecimal</option>
            <option value="decimal">Decimal</option>
            <option value="octal">Octal</option>
          </select>
        </div>

        {direction === 'encode' ? (
          <div>
            <label htmlFor="byte-separator-select" className="mb-1 block text-sm font-medium">
              Separator
            </label>
            <select
              id="byte-separator-select"
              value={separator}
              onChange={(event) => {
                resetCopyState()
                setSeparator(event.target.value as ByteSeparator)
              }}
              className="focus-ring rounded-lg border border-border bg-card px-3 py-2 text-sm text-card-foreground"
            >
              <option value="space">Space</option>
              <option value="comma">Comma</option>
              <option value="none">None</option>
            </select>
          </div>
        ) : null}

        {direction === 'encode' && format === 'hex' ? (
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={hexPrefix}
              onChange={(event) => {
                resetCopyState()
                setHexPrefix(event.target.checked)
              }}
              className="h-4 w-4 rounded border-border"
            />
            Include 0x prefix
          </label>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="text-byte-input" className="mb-1 block text-sm font-medium">
            {direction === 'encode' ? 'Text input' : 'Encoded byte input'}
          </label>
          <textarea
            id="text-byte-input"
            className="focus-ring h-72 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:text-sm"
            placeholder={direction === 'encode' ? 'Hi 😀' : '01001000 01101001'}
            value={input}
            onChange={(event) => {
              resetCopyState()
              setInput(event.target.value)
            }}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label id="text-byte-output-label" className="block text-sm font-medium">
              {error ? 'Error' : direction === 'encode' ? 'Encoded bytes' : 'Decoded text'}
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
              aria-labelledby="text-byte-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-destructive bg-muted p-3 text-sm text-destructive"
            >
              {error}
            </div>
          ) : (
            <pre
              aria-labelledby="text-byte-output-label"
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
