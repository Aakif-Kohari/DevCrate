import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import HttpStatusCodes from './index'

describe('HttpStatusCodes', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })
  it('finds a status by code and displays its explanation', () => {
    render(<HttpStatusCodes />)
    fireEvent.change(screen.getByRole('searchbox', { name: /search status codes/i }), {
      target: { value: '404' },
    })

    expect(screen.getByText('Not Found')).toBeTruthy()
    expect(screen.getByText('The requested resource could not be found.')).toBeTruthy()
    expect(screen.queryByText('Internal Server Error')).toBeNull()
  })

  it('searches status names and descriptions', () => {
    render(<HttpStatusCodes />)
    const search = screen.getByRole('searchbox', { name: /search status codes/i })

    fireEvent.change(search, { target: { value: 'Unauthorized' } })
    expect(screen.getByText('Unauthorized')).toBeTruthy()

    fireEvent.change(search, { target: { value: 'temporarily unable' } })
    expect(screen.getByText('Service Unavailable')).toBeTruthy()
  })

  it('filters results by status class', () => {
    render(<HttpStatusCodes />)
    fireEvent.click(screen.getByRole('button', { name: '4xx' }))

    expect(screen.getByText('Not Found')).toBeTruthy()
    expect(screen.queryByText('Created')).toBeNull()
  })

  it('shows a helpful empty state for an unmatched search', () => {
    render(<HttpStatusCodes />)
    fireEvent.change(screen.getByRole('searchbox', { name: /search status codes/i }), {
      target: { value: 'not-a-status-code' },
    })

    expect(screen.getByRole('status').textContent).toMatch(/no status codes match your search/i)
  })

  it('links documented status codes to MDN and omits links for unused codes', () => {
    render(<HttpStatusCodes />)

    const search = screen.getByRole('searchbox', { name: /search status codes/i })
    fireEvent.change(search, { target: { value: '404' } })

    const mdnLink = screen.getByRole('link', { name: /learn more/i })
    expect(mdnLink.getAttribute('href')).toBe(
      'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/404',
    )
    expect(mdnLink.getAttribute('target')).toBe('_blank')
    expect(mdnLink.getAttribute('rel')).toBe('noreferrer')

    fireEvent.change(search, { target: { value: '306' } })
    expect(screen.getByText('Unused')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /learn more/i })).toBeNull()

    fireEvent.change(search, { target: { value: '305' } })
    expect(screen.getByText('Use Proxy')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /learn more/i })).toBeNull()
  })

  it('copies a status code to the clipboard and shows feedback', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<HttpStatusCodes />)
    fireEvent.change(screen.getByRole('searchbox', { name: /search status codes/i }), {
      target: { value: '404' },
    })

    const copyButton = screen.getByRole('button', { name: 'Copy status code 404' })
    fireEvent.click(copyButton)

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('404')
      expect(copyButton.textContent).toBe('Copied!')
    })
  })

  it('clears prior copied feedback when a newer copy request is pending', async () => {
    let resolveSecond!: () => void
    const writeText = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveSecond = resolve
          }),
      )
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    render(<HttpStatusCodes />)
    fireEvent.click(screen.getByRole('button', { name: 'Copy status code 404' }))

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copy status code 404' }).textContent).toBe(
        'Copied!',
      )
    })

    fireEvent.click(screen.getByRole('button', { name: 'Copy status code 200' }))
    expect(screen.getByRole('button', { name: 'Copy status code 404' }).textContent).toBe('Copy')

    resolveSecond()
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Copy status code 200' }).textContent).toBe(
        'Copied!',
      )
    })
  })
})
