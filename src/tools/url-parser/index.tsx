import { useMemo, useState } from 'react'
import { parseUrl, type ParsedUrl } from './utils'

/** Splits an absolute URL into its parts and lists every query parameter. */
export default function UrlParser() {
  const [input, setInput] = useState('')

  const { result, message, isError } = useMemo(() => {
    if (!input.trim()) {
      return {
        result: null as ParsedUrl | null,
        message: 'Enter a URL to see its parts.' as string | null,
        isError: false,
      }
    }
    try {
      const parsed = parseUrl(input)
      return {
        result: parsed,
        message: parsed.params.length === 0 ? 'This URL has no query parameters.' : null,
        isError: false,
      }
    } catch (e) {
      return {
        result: null,
        message: e instanceof Error ? e.message : 'Unable to parse this URL.',
        isError: true,
      }
    }
  }, [input])

  return (
    <section className="space-y-4" aria-label="URL parser">
      <div>
        <label htmlFor="url-input" className="mb-1 block text-sm font-medium">
          URL
        </label>
        <textarea
          id="url-input"
          spellCheck={false}
          className="focus-ring h-28 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:text-sm"
          placeholder="https://user:pass@example.com:8080/path?q=hello%20world#section"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </div>

      {result?.hasCredentials && (
        <p
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          This URL contains credentials. Credentials in URLs are unsafe: they are often written to
          logs, browser history and referrer headers. Remove them and use a header or token instead.
        </p>
      )}

      {message && (
        <p
          role={isError ? 'alert' : 'status'}
          className={`rounded-lg border p-3 text-sm ${
            isError
              ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300'
              : 'border-border bg-muted'
          }`}
        >
          {message}
        </p>
      )}

      {result && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="overflow-auto">
            <h3 className="mb-1 text-sm font-medium">Parts</h3>
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th scope="col" className="p-2 font-medium">
                    Part
                  </th>
                  <th scope="col" className="p-2 font-medium">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.parts.map((p) => (
                  <tr key={p.label} className="border-b border-border align-top">
                    <td className="p-2 font-medium">{p.label}</td>
                    <td className="break-all p-2 font-mono">
                      <span>{p.value}</span>
                      {p.decoded !== undefined && (
                        <span className="mt-1 block text-xs opacity-70">
                          decoded: <span data-testid={`decoded-${p.label}`}>{p.decoded}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-auto">
            <h3 className="mb-1 text-sm font-medium">Query parameters</h3>
            {result.params.length === 0 ? (
              <p className="text-sm opacity-70">No query parameters.</p>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="p-2 font-medium">
                      Key
                    </th>
                    <th scope="col" className="p-2 font-medium">
                      Decoded value
                    </th>
                    <th scope="col" className="p-2 font-medium">
                      Raw value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.params.map((param, i) => (
                    <tr key={`${param.rawKey}-${i}`} className="border-b border-border align-top">
                      <td className="break-all p-2 font-mono">{param.key}</td>
                      <td className="break-all p-2 font-mono">
                        {param.value === '' ? '(empty)' : param.value}
                      </td>
                      <td className="break-all p-2 font-mono opacity-70">
                        {param.rawValue === '' ? '(empty)' : param.rawValue}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
