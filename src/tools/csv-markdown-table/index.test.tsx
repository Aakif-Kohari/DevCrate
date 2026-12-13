import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import CsvMarkdownTable from './index'

describe('CsvMarkdownTable', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('converts CSV with quoted commas, pipes, ragged rows, and custom alignments into Markdown', () => {
    render(<CsvMarkdownTable />)

    fireEvent.change(screen.getByLabelText('CSV input'), {
      target: {
        value: 'Name,Note,Score\n"Alice, A.",a\\b|c\nBob,"say ""hi""",100',
      },
    })

    const output = screen.getByLabelText('Markdown output', { selector: 'pre' })
    expect(output.textContent).toBe(
      [
        '| Name | Note | Score |',
        '| :--- | :--- | :--- |',
        '| Alice, A. | a\\\\b\\|c |  |',
        '| Bob | say "hi" | 100 |',
      ].join('\n'),
    )

    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'center' } })
    fireEvent.change(screen.getByLabelText('Score'), { target: { value: 'right' } })

    expect(output.textContent).toContain('| :--- | :---: | ---: |')
  })

  it('converts Markdown tables back to CSV and unescapes pipe characters', () => {
    render(<CsvMarkdownTable />)

    fireEvent.click(screen.getByRole('button', { name: 'Markdown to CSV' }))
    fireEvent.change(screen.getByLabelText('Markdown table input'), {
      target: {
        value: '| Name | Note |\n| :--- | ---: |\n| "Alice, A." | a\\|b\\\\|',
      },
    })

    const output = screen.getByLabelText('CSV output', { selector: 'pre' })
    expect(output.textContent).toBe('Name,Note\n"""Alice, A.""",a|b\\')
  })

  it('handles empty input, invalid Markdown tables, and copies converted output', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<CsvMarkdownTable />)
    expect(screen.getByLabelText('Markdown output', { selector: 'pre' }).textContent).toBe('')

    fireEvent.change(screen.getByLabelText('CSV input'), {
      target: { value: 'A,B\n1,2' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('| A | B |\n| :--- | :--- |\n| 1 | 2 |')
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Markdown to CSV' }))
    fireEvent.change(screen.getByLabelText('Markdown table input'), {
      target: { value: 'not a markdown table' },
    })

    expect(screen.getByRole('alert').textContent).toMatch(/must include a header row/i)
  })
})
