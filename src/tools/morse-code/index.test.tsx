import { describe, it, expect, vi } from 'vitest'
import { act, render, screen, fireEvent } from '@testing-library/react'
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

  it.each(['editing', 'switching mode'])('ignores a pending copy after %s', async (change) => {
    const writeText = vi.fn()
    if (change === 'editing') writeText.mockResolvedValue(undefined)
    else writeText.mockRejectedValue(new Error('Clipboard unavailable'))
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    try {
      render(<MorseCodeTranslator />)
      const input = screen.getByLabelText('Text input')
      fireEvent.change(input, { target: { value: 'SOS' } })
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
        if (change === 'editing') fireEvent.change(input, { target: { value: 'Help' } })
        else fireEvent.click(screen.getByRole('button', { name: 'Decode' }))
      })
      expect(writeText).toHaveBeenCalledWith('... --- ...')
      expect(screen.getByRole('status').textContent).toBe('')
    } finally {
      vi.unstubAllGlobals()
    }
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
