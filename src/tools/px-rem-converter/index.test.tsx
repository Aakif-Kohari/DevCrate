import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import PxRemConverter from './index'

describe('PxRemConverter', () => {
  it('converts 24px at base 16 into 1.5rem and 12pt into 16px', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '24' } })
    expect(screen.getAllByText('1.5rem')).toHaveLength(2)
    expect(screen.getAllByText('18pt')).toHaveLength(2)

    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: 'pt' } })
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '12' } })
    expect(screen.getAllByText('16px')).toHaveLength(2)
    expect(screen.getAllByText('1rem')).toHaveLength(2)
  })

  it('uses separate base and parent font sizes and updates the reference table', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Base font size (px for rem)'), {
      target: { value: '20' },
    })
    fireEvent.change(screen.getByLabelText('Parent font size (px for em)'), {
      target: { value: '32' },
    })
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '16' } })

    expect(screen.getAllByText('0.8rem')).toHaveLength(2)
    expect(screen.getAllByText('0.5em')).toHaveLength(2)
    expect(screen.getByText(/base 20px, parent 32px/i)).toBeTruthy()
  })

  it('handles negative and invalid inputs without NaN', () => {
    render(<PxRemConverter />)

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: '-10' } })
    expect(screen.getByRole('alert').textContent).toMatch(/cannot be negative/i)
    expect(screen.queryByText(/nan/i)).toBeNull()

    fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'abc' } })
    expect(screen.getByRole('alert').textContent).toMatch(/valid number/i)
    expect(screen.queryByText(/nan/i)).toBeNull()
  })
})
