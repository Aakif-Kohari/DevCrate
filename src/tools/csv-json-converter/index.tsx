import { type ChangeEvent, useEffect, useMemo, useRef, useState } from 'react'
import { csvToJson, jsonToCsv, type Delimiter } from './parser'

type Direction = 'csv-to-json' | 'json-to-csv'
type CopyStatus = 'idle' | 'copied' | 'unavailable'
interface CopyFeedback {
  status: Exclude<CopyStatus, 'idle'>
  output: string
  direction: Direction
}

const LARGE_FILE_BYTES = 5 * 1024 * 1024

export default function CsvJsonConverter() {
  const [direction, setDirection] = useState<Direction>('csv-to-json')
  const [input, setInput] = useState('')
  const [delimiter, setDelimiter] = useState<Delimiter>(',')
  const [firstRowHeader, setFirstRowHeader] = useState(true)
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)
  const [fileWarning, setFileWarning] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  const copyRequestIdRef = useRef(0)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const fileRequestIdRef = useRef(0)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const { output, error } = useMemo(() => {
    if (!input.trim()) return { output: '', error: null as string | null }

    try {
      if (direction === 'csv-to-json') {
        const result = csvToJson(input, { delimiter, firstRowHeader })
        return { output: JSON.stringify(result, null, 2), error: null }
      }

      return { output: jsonToCsv(input, delimiter), error: null }
    } catch (caught) {
      return { output: '', error: (caught as Error).message }
    }
  }, [delimiter, direction, firstRowHeader, input])

  const inputLabel = direction === 'csv-to-json' ? 'CSV input' : 'JSON input'
  const outputLabel = direction === 'csv-to-json' ? 'JSON output' : 'CSV output'
  const downloadFilename = direction === 'csv-to-json' ? 'converted.json' : 'converted.csv'
  const canExportOutput = Boolean(output) && !error
  const copyStatus: CopyStatus =
    copyFeedback && copyFeedback.output === output && copyFeedback.direction === direction
      ? copyFeedback.status
      : 'idle'

  const resetCopyFeedback = () => {
    copyRequestIdRef.current += 1
    setCopyFeedback(null)
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const requestId = ++fileRequestIdRef.current
    resetCopyFeedback()
    setFileError(null)
    if (file.size > LARGE_FILE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1)
      setFileWarning(
        `Large file (${sizeMb} MB): converting files over 5 MB in the browser may be slow.`,
      )
    } else {
      setFileWarning(null)
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (fileRequestIdRef.current !== requestId) return
      if (typeof reader.result === 'string') {
        setInput(reader.result)
      }
    }
    reader.onerror = () => {
      if (fileRequestIdRef.current !== requestId) return
      setFileError('Could not read the selected file.')
    }
    reader.readAsText(file)
  }

  const handleCopy = async () => {
    if (!canExportOutput) return
    const requestId = ++copyRequestIdRef.current
    const snapshot = output
    const snapshotDirection = direction
    try {
      if (!navigator.clipboard?.writeText) {
        if (copyRequestIdRef.current === requestId) {
          setCopyFeedback({
            status: 'unavailable',
            output: snapshot,
            direction: snapshotDirection,
          })
        }
        return
      }
      await navigator.clipboard.writeText(snapshot)
      if (copyRequestIdRef.current !== requestId) return
      setCopyFeedback({
        status: 'copied',
        output: snapshot,
        direction: snapshotDirection,
      })
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = setTimeout(() => {
        if (copyRequestIdRef.current === requestId) {
          setCopyFeedback(null)
        }
      }, 2000)
    } catch {
      if (copyRequestIdRef.current === requestId) {
        setCopyFeedback({
          status: 'unavailable',
          output: snapshot,
          direction: snapshotDirection,
        })
      }
    }
  }

  const handleDownload = () => {
    if (!canExportOutput || typeof URL.createObjectURL !== 'function') return
    const mimeType =
      direction === 'csv-to-json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8'
    const blob = new Blob([output], { type: mimeType })
    const url = URL.createObjectURL(blob)
    try {
      const link = document.createElement('a')
      link.href = url
      link.download = downloadFilename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <section className="space-y-4" aria-label="CSV and JSON converter">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Conversion direction">
        <button
          type="button"
          aria-pressed={direction === 'csv-to-json'}
          onClick={() => setDirection('csv-to-json')}
          className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
            direction === 'csv-to-json'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-card-foreground hover:bg-muted'
          }`}
        >
          CSV to JSON
        </button>
        <button
          type="button"
          aria-pressed={direction === 'json-to-csv'}
          onClick={() => setDirection('json-to-csv')}
          className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
            direction === 'json-to-csv'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-card-foreground hover:bg-muted'
          }`}
        >
          JSON to CSV
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label htmlFor="csv-json-delimiter" className="mb-1 block text-sm font-medium">
            Delimiter
          </label>
          <select
            id="csv-json-delimiter"
            className="focus-ring rounded-lg border border-border bg-card px-3 py-2 text-card-foreground"
            value={delimiter}
            onChange={(event) => setDelimiter(event.target.value as Delimiter)}
          >
            <option value=",">Comma</option>
            <option value=";">Semicolon</option>
            <option value={'\t'}>Tab</option>
          </select>
        </div>

        {direction === 'csv-to-json' ? (
          <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <input
              type="checkbox"
              checked={firstRowHeader}
              onChange={(event) => setFirstRowHeader(event.target.checked)}
            />
            First row is header
          </label>
        ) : null}
      </div>

      <p className="text-sm text-muted-foreground">
        CSV values stay as strings. JSON to CSV accepts an array of flat objects; missing keys
        become empty cells.
      </p>

      <div>
        <label htmlFor="csv-json-file" className="mb-1 block text-sm font-medium">
          Upload CSV, JSON, or text file
        </label>
        <input
          id="csv-json-file"
          type="file"
          accept=".csv,.json,.txt"
          onChange={handleFileChange}
          className="focus-ring block w-full text-sm text-muted-foreground file:mr-3 file:rounded-lg file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-card-foreground hover:file:bg-muted"
        />
        {fileWarning ? (
          <p
            role="status"
            className="mt-2 rounded-lg border border-border bg-muted px-3 py-2 text-sm text-card-foreground"
          >
            {fileWarning}
          </p>
        ) : null}
        {fileError ? (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {fileError}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="csv-json-input" className="mb-1 block text-sm font-medium">
            {inputLabel}
          </label>
          <textarea
            id="csv-json-input"
            className="focus-ring h-72 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:text-sm"
            placeholder={
              direction === 'csv-to-json'
                ? 'name,note\nAlice,"hello, world"'
                : '[{"name":"Alice","note":"hello, world"}]'
            }
            value={input}
            onChange={(event) => {
              fileRequestIdRef.current += 1
              resetCopyFeedback()
              setInput(event.target.value)
              if (!event.target.value) {
                setFileWarning(null)
                setFileError(null)
              }
            }}
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label id="csv-json-output-label" className="block text-sm font-medium">
              {error ? 'Error' : outputLabel}
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                disabled={!canExportOutput}
                className="focus-ring rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-card-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                {copyStatus === 'copied'
                  ? 'Copied!'
                  : copyStatus === 'unavailable'
                    ? 'Clipboard unavailable'
                    : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!canExportOutput}
                className="focus-ring rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-medium text-card-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                Download
              </button>
            </div>
          </div>
          {error ? (
            <div
              role="status"
              aria-labelledby="csv-json-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            >
              {error}
            </div>
          ) : (
            <pre
              aria-labelledby="csv-json-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-sm"
            >
              {output}
            </pre>
          )}
        </div>
      </div>
    </section>
  )
}
