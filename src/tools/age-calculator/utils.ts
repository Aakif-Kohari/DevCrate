export interface CalendarDate {
  year: number
  month: number
  day: number
}

export interface AgeResult {
  years: number
  months: number
  days: number
  totalDays: number
  daysUntilNextBirthday: number
  nextBirthdayIso: string
  isBirthday: boolean
  isLeapDayBirth: boolean
}

const MS_PER_DAY = 86_400_000

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function daysInMonth(year: number, month: number): number {
  const monthLengths = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return monthLengths[month - 1] ?? 30
}

export function getTodayIsoDate(): string {
  const now = new Date()
  const year = String(now.getFullYear()).padStart(4, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseIsoDate(iso: string): CalendarDate | null {
  const trimmed = iso.trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12) return null

  const maxDay = daysInMonth(year, month)
  if (day < 1 || day > maxDay) return null

  return { year, month, day }
}

function toUtcTimestamp(date: CalendarDate): number {
  const utc = new Date(0)
  utc.setUTCFullYear(date.year, date.month - 1, date.day)
  return utc.getTime()
}

function addMonthsClamped(base: CalendarDate, deltaMonths: number): CalendarDate {
  const zeroBasedMonth = base.month - 1 + deltaMonths
  const year = base.year + Math.floor(zeroBasedMonth / 12)
  const month = (((zeroBasedMonth % 12) + 12) % 12) + 1
  const day = Math.min(base.day, daysInMonth(year, month))
  return { year, month, day }
}

function formatIso(date: CalendarDate): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
}

// Leap-day rule: in non-leap years, a February 29 birthday is celebrated on February 28.
function anniversaryInYear(birth: CalendarDate, year: number): CalendarDate {
  const day = birth.month === 2 && birth.day === 29 && !isLeapYear(year) ? 28 : birth.day
  return { year, month: birth.month, day }
}

export function calculateAge(
  birthIso: string,
  asOfIso: string,
): { result: AgeResult | null; error: string | null } {
  if (!birthIso.trim() || !asOfIso.trim()) {
    return { result: null, error: null }
  }

  const birth = parseIsoDate(birthIso)
  const asOf = parseIsoDate(asOfIso)
  if (!birth || !asOf) {
    return { result: null, error: 'Please enter valid dates in YYYY-MM-DD format.' }
  }

  const birthMs = toUtcTimestamp(birth)
  const asOfMs = toUtcTimestamp(asOf)
  if (birthMs > asOfMs) {
    return {
      result: null,
      error: 'Birth date cannot be in the future relative to the "As of" date.',
    }
  }

  const totalDays = Math.round((asOfMs - birthMs) / MS_PER_DAY)

  // Compute calendar years, months, days using the Feb 28 leap-day anniversary rule in non-leap years.
  let years = asOf.year - birth.year
  const thisYearAnniversary = anniversaryInYear(birth, asOf.year)
  if (toUtcTimestamp(asOf) < toUtcTimestamp(thisYearAnniversary)) {
    years -= 1
  }

  const lastBirthdayYear = birth.year + years
  const lastBirthday = anniversaryInYear(birth, lastBirthdayYear)

  let months = (asOf.year - lastBirthday.year) * 12 + (asOf.month - lastBirthday.month)
  let monthAnchor = addMonthsClamped(lastBirthday, months)
  if (toUtcTimestamp(monthAnchor) > asOfMs && months > 0) {
    months -= 1
    monthAnchor = addMonthsClamped(lastBirthday, months)
  }
  const days = Math.round((asOfMs - toUtcTimestamp(monthAnchor)) / MS_PER_DAY)

  const isBirthday = asOfMs === toUtcTimestamp(thisYearAnniversary)
  const nextBirthday = isBirthday
    ? thisYearAnniversary
    : toUtcTimestamp(asOf) < toUtcTimestamp(thisYearAnniversary)
      ? thisYearAnniversary
      : anniversaryInYear(birth, asOf.year + 1)
  const daysUntilNextBirthday = isBirthday
    ? 0
    : Math.round((toUtcTimestamp(nextBirthday) - asOfMs) / MS_PER_DAY)

  return {
    result: {
      years,
      months,
      days,
      totalDays,
      daysUntilNextBirthday,
      nextBirthdayIso: formatIso(nextBirthday),
      isBirthday,
      isLeapDayBirth: birth.month === 2 && birth.day === 29,
    },
    error: null,
  }
}
