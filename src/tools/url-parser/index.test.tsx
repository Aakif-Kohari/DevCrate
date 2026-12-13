import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import UrlParser from './index'
import { parseUrl } from './utils'

function type(value: string) {
  fireEvent.change(screen.getByLabelText('URL'), { target: { value } })
}

describe('parseUrl', () => {
  it('splits a full URL with port, query and hash', () => {
    const { parts, params, hasCredentials } = parseUrl(
      'https://example.com:8080/shop/caf%C3%A9?tag=a&name=hello%20world#top',
    )

    const byLabel = Object.fromEntries(parts.map((p) => [p.label, p]))
    expect(byLabel.Protocol.value).toBe('https:')
    expect(byLabel.Hostname.value).toBe('example.com')
    expect(byLabel.Port.value).toBe('8080')
    expect(byLabel.Path.value).toBe('/shop/caf%C3%A9')
    expect(byLabel.Path.decoded).toBe('/shop/café')
    expect(byLabel['Query string'].value).toBe('?tag=a&name=hello%20world')
    expect(byLabel.Fragment.value).toBe('#top')

    expect(params.map((p) => [p.key, p.value, p.rawValue])).toEqual([
      ['tag', 'a', 'a'],
      ['name', 'hello world', 'hello%20world'],
    ])
    expect(hasCredentials).toBe(false)
  })

  it('flags a URL that carries credentials and decodes encoded usernames', () => {
    const { hasCredentials, parts } = parseUrl('https://al%69ce:s3cret@example.com/private')

    expect(hasCredentials).toBe(true)
    const byLabel = Object.fromEntries(parts.map((p) => [p.label, p]))
    expect(byLabel.Username.value).toBe('al%69ce')
    expect(byLabel.Username.decoded).toBe('alice')
    expect(byLabel.Password.value).toBe('••••••')
    expect(byLabel.Password.decoded).toBeUndefined()
  })

  it('shows default ports only for known schemes and preserves explicit ports', () => {
    const getPort = (raw: string) => {
      const { parts } = parseUrl(raw)
      return parts.find((p) => p.label === 'Port')?.value
    }

    expect(getPort('https://example.com/')).toBe('(default for https)')
    expect(getPort('mailto:user@example.com')).toBe('(not specified)')
    expect(getPort('custom://example.com/')).toBe('(not specified)')
    expect(getPort('custom://example.com:443/')).toBe('443')
  })

  it('keeps + and repeated keys readable', () => {
    const { params } = parseUrl('https://example.com/?q=hello+world&tag=a&tag=b')
    expect(params.map((p) => [p.key, p.value])).toEqual([
      ['q', 'hello world'],
      ['tag', 'a'],
      ['tag', 'b'],
    ])
  })

  it('throws a helpful error for relative and invalid URLs', () => {
    expect(() => parseUrl('   ')).toThrow(/enter a url/i)
    expect(() => parseUrl('/settings?tab=1')).toThrow(/relative urls/i)
    expect(() => parseUrl('example.com/path')).toThrow(/relative urls/i)
    expect(() => parseUrl('http://')).toThrow(/valid url/i)
  })
})

describe('UrlParser', () => {
  it('renders the parts table and the decoded query values', () => {
    render(<UrlParser />)
    type('https://example.com:8080/path?q=hello%20world#frag')

    expect(screen.getByText('example.com')).toBeTruthy()
    expect(screen.getByText('8080')).toBeTruthy()
    expect(screen.getByText('hello world')).toBeTruthy()
    expect(screen.getByText('hello%20world')).toBeTruthy()
  })

  it('shows a credentials warning for a URL with a username and password', () => {
    render(<UrlParser />)
    type('https://alice:s3cret@example.com/private')

    expect(screen.getByRole('alert').textContent).toMatch(/credentials/i)
  })

  it('shows an error instead of throwing for an invalid URL', () => {
    render(<UrlParser />)
    type('http://')

    expect(screen.getByRole('alert').textContent).toMatch(/valid url/i)
  })

  it('prompts for input when empty and reports a missing query string', () => {
    render(<UrlParser />)
    expect(screen.getByRole('status').textContent).toMatch(/enter a url/i)

    type('https://example.com/path')
    expect(screen.getByRole('status').textContent).toMatch(/no query parameters/i)
  })
})
