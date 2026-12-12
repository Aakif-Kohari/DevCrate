import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import JsonFormatter from './index'
import { formatJson, formatJsonError } from './format'

// A reference test for the reference tool — copy this shape when you add
// tests for a new tool (see docs/ADDING_A_TOOL.md).
describe('JsonFormatter', () => {
  it('pretty-prints valid JSON', () => {
    render(<JsonFormatter />)
    const textarea = screen.getByPlaceholderText(/paste/i)
    fireEvent.change(textarea, { target: { value: '{"a":1}' } })
    expect(screen.getByText(/"a": 1/)).toBeTruthy()
  })

  it('shows an error for invalid JSON instead of crashing', () => {
    render(<JsonFormatter />)
    const textarea = screen.getByPlaceholderText(/paste/i)
    fireEvent.change(textarea, { target: { value: '{not valid' } })
    expect(screen.getByText('Error')).toBeTruthy()
  })

  it('supports 4-space indent, tab indent, minify, and recursive key sorting', () => {
    render(<JsonFormatter />)
    const textarea = screen.getByPlaceholderText(/paste/i)
    fireEvent.change(textarea, {
      target: { value: '{"z":1,"a":{"d":4,"b":2}}' },
    })

    const indentSelect = screen.getByLabelText(/indent/i) as HTMLSelectElement
    fireEvent.change(indentSelect, { target: { value: '4' } })
    const pre = screen.getByLabelText('Formatted')
    expect(pre.textContent).toBe(
      '{\n    "z": 1,\n    "a": {\n        "d": 4,\n        "b": 2\n    }\n}',
    )

    fireEvent.change(indentSelect, { target: { value: 'tab' } })
    expect(pre.textContent).toBe('{\n\t"z": 1,\n\t"a": {\n\t\t"d": 4,\n\t\t"b": 2\n\t}\n}')

    fireEvent.click(screen.getByLabelText(/sort keys/i))
    expect(pre.textContent).toBe('{\n\t"a": {\n\t\t"b": 2,\n\t\t"d": 4\n\t},\n\t"z": 1\n}')

    fireEvent.click(screen.getByLabelText(/minify/i))
    expect(pre.textContent).toBe('{"a":{"b":2,"d":4},"z":1}')
  })

  it('copies formatted JSON and handles unavailable clipboard gracefully', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    render(<JsonFormatter />)
    fireEvent.change(screen.getByPlaceholderText(/paste/i), { target: { value: '{"a":1}' } })
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))

    await screen.findByText(/copied formatted json/i)
    expect(writeText).toHaveBeenCalledWith('{\n  "a": 1\n}')

    vi.stubGlobal('navigator', {})
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await screen.findByText(/clipboard is unavailable/i)

    vi.unstubAllGlobals()
  })

  it('preserves __proto__ own keys at top level and inside arrays when sorting keys', () => {
    const topLevel = formatJson('{"__proto__":{"x":1},"a":2}', {
      indent: '2',
      minify: true,
      sortKeys: true,
    })
    expect(topLevel).toEqual({
      formatted: '{"__proto__":{"x":1},"a":2}',
      error: null,
    })

    const nestedArray = formatJson('[{"z":1,"__proto__":{"b":2,"a":1}}]', {
      indent: '2',
      minify: true,
      sortKeys: true,
    })
    expect(nestedArray).toEqual({
      formatted: '[{"__proto__":{"a":1,"b":2},"z":1}]',
      error: null,
    })
  })

  it('clears copy status when indent, minify, or sort keys changes', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    render(<JsonFormatter />)
    fireEvent.change(screen.getByPlaceholderText(/paste/i), { target: { value: '{"b":1,"a":2}' } })

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await screen.findByText(/copied formatted json/i)
    fireEvent.change(screen.getByLabelText(/indent/i), { target: { value: '4' } })
    expect(screen.queryByText(/copied formatted json/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await screen.findByText(/copied formatted json/i)
    fireEvent.click(screen.getByLabelText(/sort keys/i))
    expect(screen.queryByText(/copied formatted json/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await screen.findByText(/copied formatted json/i)
    fireEvent.click(screen.getByLabelText(/minify/i))
    expect(screen.queryByText(/copied formatted json/i)).toBeNull()

    vi.unstubAllGlobals()
  })

  it('formats parse errors with line and column when position is available', () => {
    const multiLine = '{\n  "a": 1,\n  "b": }\n}'
    expect(formatJsonError('Unexpected token } in JSON at position 19', multiLine)).toBe(
      'Line 3, column 8: Unexpected token } in JSON at position 19',
    )
    expect(formatJsonError('Bad string at line 2 column 5', multiLine)).toBe(
      'Line 2, column 5: Bad string at line 2 column 5',
    )
    expect(formatJsonError('Unexpected end of JSON input', '{')).toBe(
      'Unexpected end of JSON input',
    )
  })
})
