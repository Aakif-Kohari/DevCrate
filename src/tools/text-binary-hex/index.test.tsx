import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import TextBinaryHex from './index'

describe('TextBinaryHex', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('encodes Hi into 8-bit binary and hex formats with separator and 0x options', () => {
    render(<TextBinaryHex />)

    fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'Hi' } })
    const output = screen.getByLabelText('Encoded bytes', { selector: 'pre' })
    expect(output.textContent).toBe('01001000 01101001')

    fireEvent.change(screen.getByLabelText('Format'), { target: { value: 'hex' } })
    expect(output.textContent).toBe('48 69')

    fireEvent.click(screen.getByLabelText(/include 0x prefix/i))
    expect(output.textContent).toBe('0x48 0x69')

    fireEvent.change(screen.getByLabelText('Separator'), { target: { value: 'comma' } })
    expect(output.textContent).toBe('0x48, 0x69')
  })

  it('round-trips UTF-8 accents and emoji cleanly', () => {
    render(<TextBinaryHex />)

    fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'Hi 😀' } })
    fireEvent.change(screen.getByLabelText('Format'), { target: { value: 'hex' } })

    const encoded = screen.getByLabelText('Encoded bytes', { selector: 'pre' }).textContent ?? ''
    expect(encoded).toBe('48 69 20 f0 9f 98 80')

    fireEvent.click(screen.getByRole('button', { name: 'Decode' }))
    fireEvent.change(screen.getByLabelText('Encoded byte input'), { target: { value: encoded } })

    expect(screen.getByLabelText('Decoded text', { selector: 'pre' }).textContent).toBe('Hi 😀')
  })

  it('points out the first invalid group when decoding invalid binary input and copies output', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<TextBinaryHex />)
    fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'Hi' } })
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('01001000 01101001')
      expect(screen.getByRole('button', { name: 'Copied!' })).toBeTruthy()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Decode' }))
    fireEvent.change(screen.getByLabelText('Encoded byte input'), {
      target: { value: '01001000 102' },
    })

    expect(screen.getByText('Error')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toMatch(/group 2 \("102"\)/i)
  })
})
