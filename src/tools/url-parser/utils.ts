/** One labelled piece of a URL, e.g. "Hostname: example.com". */
export interface UrlPart {
  label: string
  value: string
  /** The percent-decoded form, only present when it differs from `value`. */
  decoded?: string
}

/** A single query parameter, keeping both the decoded and original text. */
export interface QueryParam {
  key: string
  value: string
  rawKey: string
  rawValue: string
}

export interface ParsedUrl {
  parts: UrlPart[]
  params: QueryParam[]
  hasCredentials: boolean
}

/** Decodes a percent-encoded string, returning null when it is malformed. */
function tryDecode(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

/** Same as tryDecode, but falls back to the original text. */
function decodeOrKeep(value: string, plusAsSpace = false): string {
  const normalized = plusAsSpace ? value.replace(/\+/g, ' ') : value
  return tryDecode(normalized) ?? value
}

function part(label: string, value: string, options?: { decode?: boolean }): UrlPart {
  if (options?.decode === false) return { label, value }
  const decoded = tryDecode(value)
  return decoded !== null && decoded !== value ? { label, value, decoded } : { label, value }
}

/** Reads query parameters while keeping the original, still-encoded text. */
function readParams(search: string): QueryParam[] {
  const raw = search.startsWith('?') ? search.slice(1) : search
  if (!raw) return []

  return raw
    .split('&')
    .filter((pair) => pair.length > 0)
    .map((pair) => {
      const equals = pair.indexOf('=')
      const rawKey = equals === -1 ? pair : pair.slice(0, equals)
      const rawValue = equals === -1 ? '' : pair.slice(equals + 1)
      return {
        key: decodeOrKeep(rawKey, true),
        value: decodeOrKeep(rawValue, true),
        rawKey,
        rawValue,
      }
    })
}

/**
 * Splits an absolute URL into its parts.
 *
 * Throws a helpful Error for empty, relative or invalid input so callers can
 * show a message instead of an exception.
 */
export function parseUrl(input: string): ParsedUrl {
  const trimmed = input.trim()
  if (!trimmed) throw new Error('Enter a URL to parse.')

  // "example.com/path" and "/settings?tab=1" are relative — new URL() would
  // either throw or treat the first segment as a scheme, so reject them with
  // a message that explains the fix.
  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    throw new Error(
      'Relative URLs cannot be parsed. Enter an absolute URL, for example https://example.com/path?q=1.',
    )
  }

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    throw new Error(
      'Enter a valid URL, including the scheme, for example https://example.com/path?q=1.',
    )
  }

  const hasCredentials = url.username.length > 0 || url.password.length > 0
  const params = readParams(url.search)
  const scheme = url.protocol.replace(':', '').toLowerCase()
  const knownDefaultPortSchemes = new Set(['http', 'https', 'ws', 'wss', 'ftp'])
  const portValue =
    url.port ||
    (knownDefaultPortSchemes.has(scheme) ? `(default for ${scheme})` : '(not specified)')

  const parts: UrlPart[] = [
    part('Protocol', url.protocol),
    part('Username', url.username || '(none)'),
    part('Password', url.password ? '••••••' : '(none)', { decode: false }),
    part('Host', url.host),
    part('Hostname', url.hostname),
    part('Port', portValue, { decode: false }),
    part('Origin', url.origin, { decode: false }),
    part('Path', url.pathname),
    part('Query string', url.search || '(none)', { decode: false }),
    part('Fragment', url.hash || '(none)'),
  ]

  return { parts, params, hasCredentials }
}
