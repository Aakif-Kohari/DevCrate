import { useMemo, useState } from 'react'
import { formatJson, type IndentOption } from './format'

/**
 * Formats valid JSON and reports parse errors without leaving the page.
 * This component is also the reference implementation for new tools.
 */
export default function JsonFormatter() {
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState<IndentOption>('2')
  const [minify, setMinify] = useState(false)
  const [sortKeys, setSortKeys] = useState(false)
  const [copyStatus, setCopyStatus] = useState('')

  const { formatted, error } = useMemo(
    () => formatJson(input, { indent, minify, sortKeys }),
    [input, indent, minify, sortKeys],
  )

  async function handleCopy() {
    if (!formatted) return
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard unavailable')
      }
      await navigator.clipboard.writeText(formatted)
      setCopyStatus('Copied formatted JSON')
    } catch {
      setCopyStatus('Clipboard is unavailable. Select and copy the result manually.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-3">
        <div className="flex items-center gap-2">
          <label htmlFor="json-formatter-indent" className="text-sm font-medium">
            Indent
          </label>
          <select
            id="json-formatter-indent"
            value={indent}
            disabled={minify}
            onChange={(e) => {
              setIndent(e.target.value as IndentOption)
              setCopyStatus('')
            }}
            className="focus-ring rounded border border-border bg-background px-2.5 py-1 text-sm disabled:opacity-50"
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tab</option>
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={minify}
            onChange={(e) => {
              setMinify(e.target.checked)
              setCopyStatus('')
            }}
            className="focus-ring h-4 w-4 rounded border-border"
          />
          Minify
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={sortKeys}
            onChange={(e) => {
              setSortKeys(e.target.checked)
              setCopyStatus('')
            }}
            className="focus-ring h-4 w-4 rounded border-border"
          />
          Sort keys
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="json-formatter-input" className="mb-1 block text-sm font-medium">
            Input
          </label>
          <textarea
            id="json-formatter-input"
            className="focus-ring h-72 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:text-sm"
            placeholder='{"paste": "your JSON here"}'
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setCopyStatus('')
            }}
          />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label id="json-formatter-output-label" className="block text-sm font-medium">
              {error ? 'Error' : 'Formatted'}
            </label>
            <button
              type="button"
              onClick={handleCopy}
              disabled={!formatted}
              className="focus-ring rounded border border-border px-2.5 py-0.5 text-xs font-medium disabled:opacity-50"
            >
              Copy
            </button>
          </div>
          {error ? (
            <div
              role="status"
              aria-labelledby="json-formatter-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
            >
              {error}
            </div>
          ) : (
            <pre
              aria-labelledby="json-formatter-output-label"
              className="h-72 w-full overflow-auto rounded-lg border border-border bg-muted p-3 font-mono text-sm"
            >
              {formatted}
            </pre>
          )}
        </div>
      </div>

      {copyStatus && (
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {copyStatus}
        </p>
      )}
    </div>
  )
}
