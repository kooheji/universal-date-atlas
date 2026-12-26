import * as Astronomy from 'astronomy-engine'
import { Temporal } from 'temporal-polyfill/full'
import { formatIsoDate, utcTimestamp } from './utc-date.js'

const MECCA = new Astronomy.Observer(21.4225, 39.8262, 300)
const DAY_MS = 86400000
const MECCA_OFFSET_MS = 3 * 60 * 60 * 1000
const MOON_SEMIDIAMETER_DEGREES = 0.26
export const BAHRAIN_HIJRI_YEAR_MIN = 1
export const BAHRAIN_HIJRI_YEAR_MAX = 9999
const BAHRAIN_ISO_YEAR_MIN = 1
const BAHRAIN_ISO_YEAR_MAX = 10323
const BAHRAIN_CALCULATION_YEAR_MIN = -700

const MONTHS = [
  'Muharram', 'Safar', 'Rabiʻ I', 'Rabiʻ II',
  'Jumada I', 'Jumada II', 'Rajab', 'Shaʻban',
  'Ramadan', 'Shawwal', 'Dhuʻl-Qiʻdah', 'Dhuʻl-Hijjah',
]

function shiftMonth(year, month, offset) {
  const index = year * 12 + (month - 1) + offset
  return {
    year: Math.floor(index / 12),
    month: ((index % 12) + 12) % 12 + 1,
  }
}

function validateHijriYearMonth(
  year,
  month,
  minimumYear = BAHRAIN_HIJRI_YEAR_MIN,
  maximumYear = BAHRAIN_HIJRI_YEAR_MAX,
) {
  if (!Number.isInteger(year) || year < minimumYear || year > maximumYear) {
    throw new RangeError(`AH year must be between ${BAHRAIN_HIJRI_YEAR_MIN} and ${BAHRAIN_HIJRI_YEAR_MAX}`)
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('AH month must be between 1 and 12')
  }
}

// Makkah dates use midnight UTC as a civil-day key. Times below are instants.
// A bounded memo avoids repeating the sky search in pickers, grids and links.
const starts = new Map()

function sunsetOn(day) {
  const noon = new Date(day + DAY_MS / 2 - MECCA_OFFSET_MS)
  const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, MECCA, -1, noon, 1)?.date
  if (!sunset) throw new Error('Unable to calculate Makkah sunset')
  return sunset
}

function clearsHorizon(sunset) {
  const moon = Astronomy.Equator(Astronomy.Body.Moon, sunset, MECCA, true, true)
  const apparent = Astronomy.Horizon(sunset, MECCA, moon.ra, moon.dec, 'normal').altitude
  // Atlas approximation of the whole-disc criterion, not an official sighting.
  return apparent > MOON_SEMIDIAMETER_DEGREES
}

function calculateStart(year, month) {
  // This tabular date only brackets the lunation. It never supplies a result.
  const seed = Temporal.PlainDate.from({
    calendar: 'islamic-tbla', year, month, day: 1,
  }).withCalendar('iso8601')
  const search = new Date(utcTimestamp(seed.year, seed.month, seed.day) - 4 * DAY_MS)
  const conjunction = Astronomy.SearchMoonPhase(0, search, 9)?.date
  if (!conjunction) throw new Error('Unable to calculate the lunar conjunction')

  let evening = Math.floor((+conjunction + MECCA_OFFSET_MS) / DAY_MS) * DAY_MS
  let sunset = sunsetOn(evening)
  if (conjunction >= sunset) {
    evening += DAY_MS
    sunset = sunsetOn(evening)
  }

  // A qualifying first post-conjunction sunset fixes an independent anchor.
  // Otherwise resolve the preceding start. This keeps random access local
  // without assuming that two independent horizon crossings are 29/30 days apart.
  if (clearsHorizon(sunset)) return evening + DAY_MS
  const previous = shiftMonth(year, month, -1)
  const start = getBahrainHijriMonthStart(previous.year, previous.month)
  const day29 = start + 28 * DAY_MS
  // If the first evening failed, only a *later* day 29 could still qualify.
  if (day29 > evening && clearsHorizon(sunsetOn(day29))) return day29 + DAY_MS
  // Day 29 was before conjunction or failed the horizon test. Complete the
  // outgoing month, even if the lower limb still misses on evening 30.
  const day30 = day29 + DAY_MS
  if (evening > day30) throw new RangeError('Conjunction falls after the completion sunset')
  return day30 + DAY_MS
}

export function getBahrainHijriMonthStart(year, month) {
  // Year 10000 is used only as the exclusive boundary after 9999 AH.
  validateHijriYearMonth(year, month, BAHRAIN_CALCULATION_YEAR_MIN, BAHRAIN_HIJRI_YEAR_MAX + 1)
  if (year === BAHRAIN_HIJRI_YEAR_MAX + 1 && month !== 1) throw new RangeError('Outside the AH input range')
  const key = year * 12 + month
  if (starts.has(key)) return starts.get(key)
  const start = calculateStart(year, month)
  if (starts.size >= 128) starts.delete(starts.keys().next().value)
  starts.set(key, start)
  return start
}

export function getBahrainHijriMonthLength(year, month) {
  validateHijriYearMonth(year, month, BAHRAIN_CALCULATION_YEAR_MIN)
  const next = shiftMonth(year, month, 1)
  const start = getBahrainHijriMonthStart(year, month)
  const length = (getBahrainHijriMonthStart(next.year, next.month) - start) / DAY_MS
  if (length !== 29 && length !== 30) throw new RangeError('Inconsistent Bahrain month boundaries')
  return length
}

export function bahrainHijriToIso(year, month, day) {
  validateHijriYearMonth(year, month)
  const daysInMonth = getBahrainHijriMonthLength(year, month)
  if (!Number.isInteger(day) || day < 1 || day > daysInMonth) {
    throw new RangeError(`Day must be between 1 and ${daysInMonth}`)
  }

  const date = new Date(getBahrainHijriMonthStart(year, month) + (day - 1) * DAY_MS)
  return formatIsoDate(date)
}

export function getBahrainHijriDate(isoDate) {
  const canonicalDate = Temporal.PlainDate.from(isoDate, { overflow: 'reject' }).withCalendar('iso8601')
  if (canonicalDate.year < BAHRAIN_ISO_YEAR_MIN || canonicalDate.year > BAHRAIN_ISO_YEAR_MAX) {
    throw new RangeError(`Bahrain Hijri conversion supports CE years ${BAHRAIN_ISO_YEAR_MIN}–${BAHRAIN_ISO_YEAR_MAX}`)
  }
  const roughDate = canonicalDate.withCalendar('islamic-tbla')
  const targetTime = utcTimestamp(canonicalDate.year, canonicalDate.month, canonicalDate.day)

  if (canonicalDate.year === BAHRAIN_ISO_YEAR_MAX && targetTime >= getBahrainHijriMonthStart(10000, 1)) {
    throw new RangeError('Date is beyond 9999 AH')
  }

  let { year, month } = roughDate
  let start = getBahrainHijriMonthStart(year, month)
  if (targetTime < start) {
    ;({ year, month } = shiftMonth(year, month, -1))
    start = getBahrainHijriMonthStart(year, month)
  } else {
    const next = shiftMonth(year, month, 1)
    const boundary = getBahrainHijriMonthStart(next.year, next.month)
    if (targetTime >= boundary) {
      ;({ year, month } = next)
      start = boundary
    }
  }
  const day = (targetTime - start) / DAY_MS + 1
  if (day < 1 || day > getBahrainHijriMonthLength(year, month)) {
    throw new RangeError('Date does not fall in the resolved Bahrain month')
  }
  // Keep a signed year for month arithmetic only. Historical displays skip zero.
  const era = year >= 1 ? 'AH' : 'BH'
  const eraYear = year >= 1 ? year : 1 - year
  return {
    year, month, day, era, eraYear,
    monthName: MONTHS[month - 1],
    formatted: `${day} ${MONTHS[month - 1]} ${eraYear} ${era}`,
    meta: 'Calculated Makkah sunset model. Official announcements may differ.',
  }
}
