import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import MorseCodeTranslator from './index'
import { translate } from './morse'

describe('MorseCodeTranslator', () => {
  it('encodes SOS live and disables copy for empty input', () => {
    render(<MorseCodeTranslator />)
    expect(screen.getByRole('button', { name: 'Copy' }).hasAttribute('disabled')).toBe(true)
    fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'sos' } })
    expect(screen.getByDisplayValue('... --- ...')).toBe(screen.getByLabelText('Morse output'))
  })

  it('switches direction using the current translation', () => {
    render(<MorseCodeTranslator />)
    fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'Hello   world' } })
    fireEvent.click(screen.getByRole('button', { name: 'Decode' }))
    expect(screen.getByDisplayValue('.... . .-.. .-.. --- / .-- --- .-. .-.. -..')).toBe(
      screen.getByLabelText('Morse input'),
    )
    expect(screen.getByDisplayValue('HELLO WORLD')).toBe(screen.getByLabelText('Text output'))
  })

  it('distinguishes slash punctuation from word separators and accepts look-alikes', () => {
    expect(translate('··· −−− ···/·−', 'decode').output).toBe('SOS A')
    expect(translate('A/B C', 'encode').output).toBe('.- -..-. -... / -.-.')
    const all = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 .,?!/()&:;=+-_"$@'
    expect(translate(translate(all, 'encode').output, 'decode')).toEqual({
      output: all,
      unknown: [],
    })
  })

  it('shows unsupported characters and tokens in place', () => {
    render(<MorseCodeTranslator />)
    fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'A🌊B' } })
    expect(screen.getByRole('alert').textContent).toContain('🌊')
    expect(screen.getByDisplayValue('.- � -...')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Copy' }).hasAttribute('disabled')).toBe(true)
    expect(translate('... ........ −−−', 'decode')).toEqual({
      output: 'S�O',
      unknown: ['........'],
    })
  })

  it('copies the current output', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    try {
      render(<MorseCodeTranslator />)
      fireEvent.change(screen.getByLabelText('Text input'), { target: { value: 'SOS' } })
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
      expect(await screen.findByText('Copied')).toBeTruthy()
      expect(writeText).toHaveBeenCalledWith('... --- ...')
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
