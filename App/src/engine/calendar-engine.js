import { Temporal } from 'temporal-polyfill/full'
import { copticDate } from './coptic-calendar.js'
import { createUtcDate } from './utc-date.js'

function getLocale(calendarId) {
  // Use one conventional order throughout the atlas: day, month, year.
  // Calendar-specific structures (cycles, pillars, long counts, and similar
  // systems) are formatted by their own engines and are intentionally untouched.
  return `en-GB-u-ca-${calendarId}`
}

export function createCanonicalDate(isoDate) {
  return Temporal.PlainDate.from(isoDate, { overflow: 'reject' })
}

const positiveYears = new Set(['islamic-civil', 'islamic-umalqura', 'persian', 'indian'])

// In the Chinese and Dangi formats, relatedYear is the ISO year in which
// the lunar year began. The first weeks of 1 CE still belong to 1 BCE.
function formatRelatedYear(parts) {
  return parts.map(({ type, value }) => type === 'relatedYear' && Number(value) <= 0
    ? `${1 - Number(value)} BCE` : value).join('')
}

function unsupported(calendar, description) {
  return { ...calendar, status: 'unsupported', formatted: 'Unavailable for this date', description }
}

export function convertCalendar(canonicalDate, calendar) {
  if (calendar.id === 'coptic') {
    const date = copticDate(canonicalDate)
    return date ? { ...calendar, status: 'ok', ...date } : unsupported(calendar, 'Before the Era of Martyrs')
  }
  // Keep modern Gregorian-era Japanese dates separate from the lunisolar period
  // and avoid predicting how long the current reign will last.
  if (calendar.id === 'japanese' &&
      (canonicalDate.year < 1873 || canonicalDate.year > new Date().getUTCFullYear())) {
    return unsupported(calendar, 'Japanese era dates are shown from 1873 through the current UTC year.')
  }
  try {
    const converted = canonicalDate.withCalendar(calendar.id)

    if (positiveYears.has(calendar.id) && converted.year < 1) {
      return unsupported(calendar, 'Before the supported era')
    }
    const eastAsian = calendar.id === 'chinese' || calendar.id === 'dangi'
    let formatted

    try {
      const locale = getLocale(calendar.id)
      const options = { day: 'numeric', month: 'long', year: 'numeric', era: 'short' }
      if (eastAsian && canonicalDate.year === 1) {
        const intl = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
        formatted = formatRelatedYear(intl.formatToParts(createUtcDate(1, canonicalDate.month, canonicalDate.day)))
      } else {
        formatted = converted.toLocaleString(locale, options)
      }
    } catch (error) {
      if (eastAsian || positiveYears.has(calendar.id)) throw error
      formatted = converted.toString()
    }

    return {
      ...calendar,

      status: 'ok',

      formatted,

      year: converted.year,

      month: converted.month,

      day: converted.day,

      era: converted.era ?? null,

      eraYear: converted.eraYear ?? null,
    }
  } catch (temporalError) {
    try {
      const formatter = new Intl.DateTimeFormat(
        getLocale(calendar.id),
        {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          era: 'short',
          timeZone: 'UTC',
        },
      )

      if (formatter.resolvedOptions().calendar !== calendar.id) {
        throw new Error(`Calendar ${calendar.id} is not supported by Intl`)
      }

      const date = createUtcDate(
        canonicalDate.year,
        canonicalDate.month,
        canonicalDate.day,
      )

      const parts = formatter.formatToParts(date)
      const civilYear = Number(parts.find(part => part.type === 'year')?.value)
      if (positiveYears.has(calendar.id) &&
          (!Number.isFinite(civilYear) || civilYear < 1 || parts.some(part => part.type === 'era' && part.value === 'BH'))) {
        return unsupported(calendar, 'Before the supported era')
      }
      return {
        ...calendar,
        status: 'ok',
        formatted: formatRelatedYear(parts),
        year: null,
        month: null,
        day: null,
        era: null,
        eraYear: null,
      }
    } catch (intlError) {
      return {
        ...calendar,
        status: 'unsupported',
        formatted: 'Not available in this browser',
        error: `${temporalError.message}; ${intlError.message}`,
      }
    }
  }
}

export function convertAllCalendars(canonicalDate, calendars) {
  return calendars.map((calendar) =>
    convertCalendar(canonicalDate, calendar),
  )
}
