import { useMemo, useRef, useState } from 'react'
import { translate } from './morse'

export default function MorseCodeTranslator() {
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<'encode' | 'decode'>('encode')
  const [copyStatus, setCopyStatus] = useState('')
  const copyRequest = useRef(0)
  const { output, unknown } = useMemo(() => translate(input, mode), [input, mode])
  const encoding = mode === 'encode'

  function resetCopyStatus() {
    copyRequest.current += 1
    setCopyStatus('')
  }

  async function copy() {
    const request = ++copyRequest.current
    try {
      await navigator.clipboard.writeText(output)
      if (request === copyRequest.current) setCopyStatus('Copied')
    } catch {
      if (request === copyRequest.current) setCopyStatus('Select the output and copy it manually.')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2" role="group" aria-label="Translation direction">
        {(['encode', 'decode'] as const).map((direction) => (
          <button
            key={direction}
            type="button"
            aria-pressed={mode === direction}
            className={`focus-ring rounded-lg border px-3 py-2 text-sm ${mode === direction ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted'}`}
            onClick={() => {
              if (mode === direction) return
              if (!unknown.length) setInput(output)
              setMode(direction)
              resetCopyStatus()
            }}
          >
            {direction === 'encode' ? 'Encode' : 'Decode'}
          </button>
        ))}
      </div>
      <p id="morse-help" className="text-sm text-muted-foreground">
        {encoding
          ? 'Enter letters, numbers or punctuation. Morse code ignores case.'
          : 'Separate letters with spaces and words with a slash (/). Both . - and · − work.'}
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="min-w-0 text-sm font-medium">
          {encoding ? 'Text input' : 'Morse input'}
          <textarea
            aria-describedby="morse-help"
            spellCheck={false}
            className="focus-ring mt-1 block h-44 w-full rounded-lg border border-border bg-card p-3 font-mono text-base text-card-foreground sm:h-64"
            placeholder={encoding ? 'Hello world' : '... --- ...'}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              resetCopyStatus()
            }}
          />
        </label>
        <label className="min-w-0 text-sm font-medium">
          {encoding ? 'Morse output' : 'Text output'}
          <textarea
            readOnly
            className="focus-ring mt-1 block h-44 w-full rounded-lg border border-border bg-muted p-3 font-mono text-base sm:h-64"
            value={output}
          />
        </label>
      </div>
      {unknown.length > 0 && (
        <p role="alert" className="break-all text-sm text-red-700 dark:text-red-300">
          Unsupported {encoding ? 'characters' : 'codes'} marked with �: {unknown.join(', ')}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!output || unknown.length > 0}
          className="focus-ring rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          onClick={copy}
        >
          Copy
        </button>
        <span role="status" className="text-sm">
          {copyStatus}
        </span>
      </div>
    </div>
  )
}
