import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { convertCases } from './convert'
import CaseConverter from './index'

function values(input: string) {
  return Object.fromEntries(convertCases(input).map(({ label, value }) => [label, value]))
}

describe('CaseConverter', () => {
  it('converts hello world to all twelve cases in order', () => {
    const results = convertCases('hello world')
    expect(results.map(({ label }) => label)).toEqual([
      'camelCase',
      'PascalCase',
      'snake_case',
      'CONSTANT_CASE',
      'kebab-case',
      'Title Case',
      'UPPER CASE',
      'lower case',
      'Sentence case',
      'dot.case',
      'path/case',
      'Train-Case',
    ])
    expect(values('hello world')).toEqual({
      camelCase: 'helloWorld',
      PascalCase: 'HelloWorld',
      snake_case: 'hello_world',
      CONSTANT_CASE: 'HELLO_WORLD',
      'kebab-case': 'hello-world',
      'Title Case': 'Hello World',
      'UPPER CASE': 'HELLO WORLD',
      'lower case': 'hello world',
      'Sentence case': 'Hello world',
      'dot.case': 'hello.world',
      'path/case': 'hello/world',
      'Train-Case': 'Hello-World',
    })
  })

  it('converts Sentence case, dot.case, path/case, and Train-Case consistently', () => {
    const multi = values('myHTTPServer config')
    expect(multi['Sentence case']).toBe('My http server config')
    expect(multi['dot.case']).toBe('my.http.server.config')
    expect(multi['path/case']).toBe('my/http/server/config')
    expect(multi['Train-Case']).toBe('My-Http-Server-Config')

    expect(values('single')['Sentence case']).toBe('Single')
    expect(values('')['Sentence case']).toBe('')
    expect(values('')['dot.case']).toBe('')
    expect(values('')['path/case']).toBe('')
    expect(values('')['Train-Case']).toBe('')
  })

  it('copies newly added case results via their Copy buttons', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })

    render(<CaseConverter />)
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'hello world' } })

    const copyButtons = screen.getAllByRole('button', { name: 'Copy' })
    expect(copyButtons).toHaveLength(12)

    fireEvent.click(copyButtons[11])
    await screen.findByText('Train-Case copied')
    expect(writeText).toHaveBeenCalledWith('Hello-World')

    vi.unstubAllGlobals()
  })

  it('splits camelCase and acronym boundaries', () => {
    expect(values('myHTTPServer').snake_case).toBe('my_http_server')
  })

  it('handles empty and non-ASCII input', () => {
    expect(values('').camelCase).toBe('')
    expect(values('déjà ünicode').snake_case).toBe('déjà_ünicode')
  })

  it('fails gracefully when clipboard is unavailable', async () => {
    vi.stubGlobal('navigator', {})
    render(<CaseConverter />)
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'hello world' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Copy' })[0])

    const status = await screen.findByText(/clipboard is unavailable/i)
    expect(status.textContent).toMatch(/clipboard is unavailable/i)

    vi.unstubAllGlobals()
  })
})
