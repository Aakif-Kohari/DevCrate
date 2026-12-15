import { useEffect, useMemo, useRef, useState } from 'react'
import { csvToMarkdownTable, markdownTableToCsv, type ColumnAlignment } from './utils'

type Direction = 'csv-to-markdown' | 'markdown-to-csv'
type CopyStatus = 'idle' | 'copied' | 'unavailable'
interface CopyFeedback {
  status: Exclude<CopyStatus, 'idle'>
  output: string
  direction: Direction
}

export default function CsvMarkdownTable() {
  const [direction, setDirection] = useState<Direction>('csv-to-markdown')
  const [input, setInput] = useState('')
  const [alignments, setAlignments] = useState<ColumnAlignment[]>([])
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(null)

  const copyRequestIdRef = useRef(0)
  const copyFeedbackIdRef = useRef(0)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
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

  const conversion = useMemo(() => {
    if (!input.trim()) {
      return {
        output: '',
        headers: [] as string[],
        columnCount: 0,
        error: null as string | null,
      }
    }

    if (direction === 'csv-to-markdown') {
      return csvToMarkdownTable(input, alignments)
    }

    const mdResult = markdownTableToCsv(input)
    return {
      output: mdResult.output,
      headers: [],
      columnCount: 0,
      error: mdResult.error,
    }
  }, [alignments, direction, input])

  const copyStatus: CopyStatus =
    copyFeedback &&
    copyFeedback.output === conversion.output &&
    copyFeedback.direction === direction
      ? copyFeedback.status
      : 'idle'
  const canCopy = Boolean(conversion.output) && !conversion.error

  const handleAlignmentChange = (columnIndex: number, alignment: ColumnAlignment) => {
    resetCopyState()
    setAlignments((prev) => {
      const next = prev.slice()
      while (next.length <= columnIndex) {
        next.push('left')
      }
      next[columnIndex] = alignment
      return next
    })
  }

  const handleCopy = async () => {
    if (!canCopy) return
    const requestId = ++copyRequestIdRef.current
    const snapshot = conversion.output
    const snapshotDirection = direction
    clearCopyTimer()
    copyFeedbackIdRef.current += 1
    setCopyFeedback(null)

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
        setCopyFeedback({
          status: 'unavailable',
          output: snapshot,
          direction: snapshotDirection,
        })
      }
    }
  }

  return (
    <section className="space-y-4" aria-label="CSV and Markdown table converter">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Conversion direction">
        <button
          type="button"
          aria-pressed={direction === 'csv-to-markdown'}
          onClick={() => {
            resetCopyState()
            setDirection('csv-to-markdown')
          }}
          className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
            direction === 'csv-to-markdown'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-card-foreground hover:bg-muted'
          }`}
        >
          CSV to Markdown
        </button>
        <button
          type="button"
          aria-pressed={direction === 'markdown-to-csv'}
          onClick={() => {
            resetCopyState()
            setDirection('markdown-to-csv')
          }}
          className={`focus-ring rounded-lg border px-3 py-2 text-sm ${
            direction === 'markdown-to-csv'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-card-foreground hover:bg-muted'
          }`}
        >
          Markdown to CSV
        </button>
      </div>

      {direction === 'csv-to-markdown' && conversion.columnCount > 0 ? (
        <div>
          <p className="mb-1.5 text-sm font-medium">Column alignments</p>
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: conversion.columnCount }, (_, colIndex) => {
              const headerName = conversion.headers[colIndex]?.trim() || `Column ${colIndex + 1}`
              const selectId = `col-align-${colIndex}`
              return (
                <div key={selectId}>
                  <label htmlFor={selectId} className="mb-1 block text-xs text-muted-foreground">
                    {headerName}
                  </label>
                  <select
                    id={selectId}
                    value={alignments[colIndex] ?? 'left'}
                    onChange={(event) =>
                      handleAlignmentChange(colIndex, event.target.value as ColumnAlignment)
                    }
                    className="focus-ring rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm text-card-foreground"
                  >
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                  </select>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="csv-markdown-input" className="mb-1 block text-sm font-medium">
            {direction === 'csv-to-markdown' ? 'CSV input' : 'Markdown table input'}
          </label>
          <textarea
            id="csv-markdown-input"
            className="focus-ring h-72 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:text-sm"
            placeholder={
              direction === 'csv-to-markdown'
                ? 'Name,Note,Score\n"Alice, A.",A|B,95'
                : '| Name | Score |\n| :--- | ---: |\n| Alice | 95 |'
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
            <label id="csv-markdown-output-label" className="block text-sm font-medium">
              {conversion.error
                ? 'Error'
                : direction === 'csv-to-markdown'
                  ? 'Markdown output'
                  : 'CSV output'}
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
          {conversion.error ? (
            <div
              role="alert"
              aria-labelledby="csv-markdown-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-destructive bg-muted p-3 text-sm text-destructive"
            >
              {conversion.error}
            </div>
          ) : (
            <pre
              aria-labelledby="csv-markdown-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-sm"
            >
              {conversion.output}
            </pre>
          )}
        </div>
      </div>
    </section>
  )
}
