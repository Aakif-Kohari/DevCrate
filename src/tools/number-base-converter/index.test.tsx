import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import NumberBaseConverter from './index'

describe('NumberBaseConverter', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('converts 255 from decimal into binary, octal, hex, and custom base live', () => {
    render(<NumberBaseConverter />)

    fireEvent.change(screen.getByLabelText('Decimal (Base 10)'), {
      target: { value: '255' },
    })

    expect((screen.getByLabelText('Binary (Base 2)') as HTMLInputElement).value).toBe('11111111')
    expect((screen.getByLabelText('Octal (Base 8)') as HTMLInputElement).value).toBe('377')
    expect((screen.getByLabelText('Hexadecimal (Base 16)') as HTMLInputElement).value).toBe('ff')
    expect((screen.getByLabelText('Custom (Base 36)') as HTMLInputElement).value).toBe('73')
  })

  it('keeps values above 2^53 exact with BigInt and supports negative numbers', () => {
    render(<NumberBaseConverter />)

    const largeDecimal = '9007199254740993'
    fireEvent.change(screen.getByLabelText('Decimal (Base 10)'), {
      target: { value: largeDecimal },
    })

    expect((screen.getByLabelText('Hexadecimal (Base 16)') as HTMLInputElement).value).toBe(
      '20000000000001',
    )
    expect((screen.getByLabelText('Binary (Base 2)') as HTMLInputElement).value).toBe(
      '100000000000000000000000000000000000000000000000000001',
    )

    fireEvent.change(screen.getByLabelText('Hexadecimal (Base 16)'), {
      target: { value: '-ff' },
    })
    expect((screen.getByLabelText('Decimal (Base 10)') as HTMLInputElement).value).toBe('-255')
    expect((screen.getByLabelText('Octal (Base 8)') as HTMLInputElement).value).toBe('-377')
  })

  it('flags invalid digits only on the edited field', () => {
    render(<NumberBaseConverter />)

    const binaryInput = screen.getByLabelText('Binary (Base 2)') as HTMLInputElement
    const decimalInput = screen.getByLabelText('Decimal (Base 10)') as HTMLInputElement

    fireEvent.change(binaryInput, { target: { value: '102' } })

    expect(binaryInput.getAttribute('aria-invalid')).toBe('true')
    expect(decimalInput.getAttribute('aria-invalid')).toBe('false')
    expect(screen.getByRole('status').textContent).toMatch(/invalid digit "2" for base 2/i)
  })

  it('supports digit grouping and per-field clipboard copy', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<NumberBaseConverter />)

    fireEvent.change(screen.getByLabelText('Decimal (Base 10)'), {
      target: { value: '255' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Nibbles (4)' }))
    expect((screen.getByLabelText('Binary (Base 2)') as HTMLInputElement).value).toBe('1111 1111')

    const copyHexButton = screen.getByRole('button', { name: 'Copy Hexadecimal (Base 16)' })
    fireEvent.click(copyHexButton)

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('ff')
      expect(copyHexButton.textContent).toBe('Copied!')
    })
  })
})
