import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import AspectRatioCalculator from './index'

describe('AspectRatioCalculator', () => {
  it('simplifies 1920 x 1080 into 16:9 and shows the decimal value', () => {
    render(<AspectRatioCalculator />)

    expect(screen.getByText('16:9')).toBeTruthy()
    expect(screen.getByText('1.7778')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '800' } })
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '600' } })

    expect(screen.getByText('4:3')).toBeTruthy()
    expect(screen.getByText('1.3333')).toBeTruthy()
  })

  it('scales dimensions proportionally for preset and custom ratios', () => {
    render(<AspectRatioCalculator />)

    fireEvent.click(screen.getByRole('button', { name: 'Scale Size' }))
    expect((screen.getByLabelText('Target width') as HTMLInputElement).value).toBe('1280')
    expect((screen.getByLabelText('Target height') as HTMLInputElement).value).toBe('720')

    fireEvent.click(screen.getByRole('button', { name: '4:3' }))
    expect((screen.getByLabelText('Target height') as HTMLInputElement).value).toBe('960')

    fireEvent.click(screen.getByRole('button', { name: 'Custom' }))
    fireEvent.change(screen.getByLabelText('Ratio width'), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText('Ratio height'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Target width'), { target: { value: '900' } })
    expect((screen.getByLabelText('Target height') as HTMLInputElement).value).toBe('600')
  })

  it('handles zero, negative, and non-integer inputs cleanly without NaN', () => {
    render(<AspectRatioCalculator />)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '0' } })
    expect(screen.getByRole('alert').textContent).toMatch(/greater than zero/i)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '-100' } })
    expect(screen.getByRole('alert').textContent).toMatch(/greater than zero/i)

    fireEvent.change(screen.getByLabelText('Width'), { target: { value: '19.5' } })
    fireEvent.change(screen.getByLabelText('Height'), { target: { value: '10.5' } })
    expect(screen.getByText('13:7')).toBeTruthy()
    expect(screen.queryByText(/nan/i)).toBeNull()
  })
})
