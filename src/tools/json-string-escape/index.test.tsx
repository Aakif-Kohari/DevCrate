import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import JsonStringEscape from './index'

describe('JsonStringEscape', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('escapes multi-line text with quotes, backslashes, and tabs', () => {
    render(<JsonStringEscape />)
    const input = screen.getByLabelText('Plain text input')
    fireEvent.change(input, { target: { value: 'line 1\n"tab"\t\\end' } })

    const output = screen.getByLabelText('Escaped JSON string', { selector: 'pre' })
    expect(output.textContent).toBe('line 1\\n\\"tab\\"\\t\\\\end')

    fireEvent.click(screen.getByLabelText(/wrap result in quotes/i))
    expect(output.textContent).toBe('"line 1\\n\\"tab\\"\\t\\\\end"')
  })

  it('escapes non-ASCII characters and emoji into UTF-16 surrogate pairs when enabled', () => {
    render(<JsonStringEscape />)
    fireEvent.change(screen.getByLabelText('Plain text input'), {
      target: { value: 'café 😀' },
    })
    fireEvent.click(screen.getByLabelText(/escape non-ascii/i))

    const output = screen.getByLabelText('Escaped JSON string', { selector: 'pre' })
    expect(output.textContent).toBe('caf\\u00e9 \\ud83d\\ude00')
  })

  it('unescapes JSON strings with or without surrounding quotes', () => {
    render(<JsonStringEscape />)
    fireEvent.click(screen.getByRole('button', { name: 'Unescape' }))

    const input = screen.getByLabelText('Escaped JSON string input')
    const output = screen.getByLabelText('Unescaped text', { selector: 'pre' })

    fireEvent.change(input, { target: { value: 'hi\\n\\"there\\"\\t\\u0041' } })
    expect(output.textContent).toBe('hi\n"there"\tA')

    fireEvent.change(input, { target: { value: '"caf\\u00e9 \\ud83d\\ude00"' } })
    expect(output.textContent).toBe('café 😀')
  })

  it('shows a readable error for invalid escape sequences and copies valid output', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<JsonStringEscape />)
    fireEvent.change(screen.getByLabelText('Plain text input'), {
      target: { value: 'a\nb' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('a\\nb')
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Unescape' }))
    fireEvent.change(screen.getByLabelText('Escaped JSON string input'), {
      target: { value: 'bad\\qescape' },
    })

    expect(screen.getByText('Error')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/invalid json string escape sequence/i)
  })
})
