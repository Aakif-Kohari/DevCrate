import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import CsvJsonConverter from './index'
import { csvToJson, jsonToCsv, parseCsv } from './parser'

describe('CsvJsonConverter', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  it('parses quoted commas, escaped quotes, and newlines inside quotes', () => {
    const rows = parseCsv('name,note\nAlice,"hello, ""world"""\nBob,"line 1\nline 2"', ',')

    expect(rows).toEqual([
      ['name', 'note'],
      ['Alice', 'hello, "world"'],
      ['Bob', 'line 1\nline 2'],
    ])
  })

  it('converts CSV with a header into objects and keeps cells as strings', () => {
    expect(
      csvToJson('id,name\n001,Alice\n002,Bob', {
        delimiter: ',',
        firstRowHeader: true,
      }),
    ).toEqual([
      { id: '001', name: 'Alice' },
      { id: '002', name: 'Bob' },
    ])
  })

  it('round-trips flat JSON values through CSV text', () => {
    const csv = jsonToCsv(
      '[{"name":"Alice","note":"hello, world"},{"name":"Bob","note":"line 1\\nline 2"}]',
      ',',
    )
    expect(csvToJson(csv, { delimiter: ',', firstRowHeader: true })).toEqual([
      { name: 'Alice', note: 'hello, world' },
      { name: 'Bob', note: 'line 1\nline 2' },
    ])
  })

  it('fills missing JSON keys with empty CSV cells', () => {
    expect(jsonToCsv('[{"name":"Alice","city":"Bogota"},{"name":"Bob"}]', ',')).toBe(
      'name,city\nAlice,Bogota\nBob,',
    )
  })

  it('shows a readable error for malformed CSV instead of crashing', () => {
    render(<CsvJsonConverter />)
    fireEvent.change(screen.getByLabelText('CSV input'), {
      target: { value: 'name,note\nAlice,"unterminated' },
    })
    expect(screen.getByText('Error')).toBeTruthy()
    expect(screen.getByText(/unterminated quoted csv field/i)).toBeTruthy()
  })

  it('supports JSON to CSV mode in the interface', () => {
    render(<CsvJsonConverter />)
    fireEvent.click(screen.getByRole('button', { name: 'JSON to CSV' }))
    fireEvent.change(screen.getByLabelText('JSON input'), {
      target: { value: '[{"a":"x,y","b":"z"}]' },
    })
    expect(screen.getByText('CSV output')).toBeTruthy()
    const output = screen.getByLabelText('CSV output', { selector: 'pre' })
    expect(output.textContent).toBe('a,b\n"x,y",z')
  })

  it('loads an uploaded file via FileReader and warns when file exceeds 5 MB', () => {
    const readAsTextCalls: string[] = []
    class MockFileReader {
      result: string | ArrayBuffer | null = null
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      readAsText(file: File) {
        readAsTextCalls.push(file.name)
        this.result = 'name,role\nAlice,admin'
        this.onload?.()
      }
    }
    vi.stubGlobal('FileReader', MockFileReader)

    render(<CsvJsonConverter />)
    const fileInput = screen.getByLabelText(/upload csv, json, or text file/i) as HTMLInputElement
    expect(fileInput.getAttribute('accept')).toBe('.csv,.json,.txt')

    const smallFile = new File(['name,role\nAlice,admin'], 'sample.csv', { type: 'text/csv' })
    fireEvent.change(fileInput, { target: { files: [smallFile] } })

    expect(readAsTextCalls).toEqual(['sample.csv'])
    expect(fileInput.value).toBe('')
    expect((screen.getByLabelText('CSV input') as HTMLTextAreaElement).value).toBe(
      'name,role\nAlice,admin',
    )
    expect(screen.queryByText(/over 5 mb/i)).toBeNull()

    fireEvent.change(screen.getByLabelText('CSV input'), { target: { value: '' } })
    fireEvent.change(fileInput, { target: { files: [smallFile] } })
    expect(readAsTextCalls).toEqual(['sample.csv', 'sample.csv'])
    expect((screen.getByLabelText('CSV input') as HTMLTextAreaElement).value).toBe(
      'name,role\nAlice,admin',
    )

    const largeFile = new File(['x'], 'large.csv', { type: 'text/csv' })
    Object.defineProperty(largeFile, 'size', { value: 5 * 1024 * 1024 + 1 })
    fireEvent.change(fileInput, { target: { files: [largeFile] } })

    expect(screen.getByRole('status').textContent).toMatch(/over 5 mb/i)
  })

  it('copies converted output and handles unavailable clipboard cleanly', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<CsvJsonConverter />)
    fireEvent.change(screen.getByLabelText('CSV input'), {
      target: { value: 'name\nAlice' },
    })

    const copyButton = screen.getByRole('button', { name: 'Copy' })
    fireEvent.click(copyButton)

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('[\n  {\n    "name": "Alice"\n  }\n]')
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeTruthy()
    })

    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })
    fireEvent.change(screen.getByLabelText('CSV input'), {
      target: { value: 'name\nBob' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Clipboard unavailable' })).toBeTruthy()
    })
  })

  it('downloads converted output as converted.json or converted.csv', () => {
    const createObjectURL = vi.fn(() => 'blob:mock-url')
    const revokeObjectURL = vi.fn()
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL })
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const originalCreateElement = document.createElement.bind(document)
    const createdLinks: HTMLAnchorElement[] = []
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const element = originalCreateElement(tagName)
      if (tagName.toLowerCase() === 'a') {
        createdLinks.push(element as HTMLAnchorElement)
      }
      return element
    })

    render(<CsvJsonConverter />)
    fireEvent.change(screen.getByLabelText('CSV input'), {
      target: { value: 'name\nAlice' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(createdLinks[0].download).toBe('converted.json')
    expect(anchorClick).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')

    fireEvent.click(screen.getByRole('button', { name: 'JSON to CSV' }))
    fireEvent.change(screen.getByLabelText('JSON input'), {
      target: { value: '[{"name":"Alice"}]' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))

    expect(createdLinks[1].download).toBe('converted.csv')
    expect(revokeObjectURL).toHaveBeenCalledTimes(2)
  })

  it('ignores pending FileReader completion after editing or clearing input', () => {
    const readers: Array<{
      result: string | null
      onload: (() => void) | null
    }> = []
    class DeferredFileReader {
      result: string | null = null
      onload: (() => void) | null = null
      onerror: (() => void) | null = null
      readAsText() {
        readers.push(this)
      }
    }
    vi.stubGlobal('FileReader', DeferredFileReader)

    render(<CsvJsonConverter />)
    const fileInput = screen.getByLabelText(/upload csv, json, or text file/i) as HTMLInputElement
    const inputArea = screen.getByLabelText('CSV input') as HTMLTextAreaElement

    fireEvent.change(fileInput, {
      target: { files: [new File(['name\nFromFile1'], 'first.csv', { type: 'text/csv' })] },
    })
    fireEvent.change(inputArea, { target: { value: 'name\nEdited' } })
    readers[0].result = 'name\nFromFile1'
    act(() => {
      readers[0].onload?.()
    })
    expect(inputArea.value).toBe('name\nEdited')

    fireEvent.change(fileInput, {
      target: { files: [new File(['name\nFromFile2'], 'second.csv', { type: 'text/csv' })] },
    })
    fireEvent.change(inputArea, { target: { value: '' } })
    readers[1].result = 'name\nFromFile2'
    act(() => {
      readers[1].onload?.()
    })
    expect(inputArea.value).toBe('')
  })
})
