const codes: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  0: '-----',
  1: '.----',
  2: '..---',
  3: '...--',
  4: '....-',
  5: '.....',
  6: '-....',
  7: '--...',
  8: '---..',
  9: '----.',
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  '&': '.-...',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  _: '..--.-',
  '"': '.-..-.',
  $: '...-..-',
  '@': '.--.-.',
  "'": '.----.',
}

const letters = new Map(Object.entries(codes).map(([letter, code]) => [code, letter]))

export function translate(input: string, mode: 'encode' | 'decode') {
  const unknown = new Set<string>()
  function missing(value: string) {
    unknown.add(value)
    return '�'
  }

  const text = input.trim()
  const output =
    mode === 'encode'
      ? text
          .split(/\s+/)
          .map((word) =>
            Array.from(
              word,
              (char) => codes[/[a-z]/.test(char) ? char.toUpperCase() : char] ?? missing(char),
            ).join(' '),
          )
          .join(' / ')
      : text
          .split('/')
          .map((word) => word.trim())
          .filter(Boolean)
          .map((word) =>
            word
              .split(/\s+/)
              .map(
                (token) =>
                  letters.get(token.replace(/·/g, '.').replace(/−/g, '-')) ?? missing(token),
              )
              .join(''),
          )
          .join(' ')

  return { output, unknown: [...unknown] }
}
