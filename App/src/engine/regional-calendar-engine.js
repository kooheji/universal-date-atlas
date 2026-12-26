import * as Astronomy from 'astronomy-engine'
import { isLeapYear } from './date-facts.js'
import { assertCivilDate, createUtcDate, formatIsoDate } from './utc-date.js'
import bikramSambat from 'bikram-sambat'
import BengaliDate from 'date-bengali-revised'
import balineseCalendar from 'balinese-date-js-lib'

const DAY_MS = 86400000

const BENGALI_MONTHS = [
  'Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin',
  'Kartik', 'Agrahayan', 'Poush', 'Magh', 'Falgun', 'Chaitro',
]

const BIKRAM_MONTHS = [
  'Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
  'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra',
]

const HINDU_MONTHS = [
  'Chaitra', 'Vaishakha', 'Jyeshtha', 'Ashadha', 'Shravana', 'Bhadrapada',
  'Ashwin', 'Kartika', 'Margashirsha', 'Pausha', 'Magha', 'Phalguna',
]

const TAMIL_MONTHS = [
  'Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Aavani', 'Purattasi',
  'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni',
]

const MALAYALAM_MONTHS = [
  'Medam', 'Edavam', 'Mithunam', 'Karkidakam', 'Chingam', 'Kanni',
  'Thulam', 'Vrischikam', 'Dhanu', 'Makaram', 'Kumbham', 'Meenam',
]

const NANAKSHAHI_MONTHS = [
  'Chet', 'Vaisakh', 'Jeth', 'Harh', 'Sawan', 'Bhadon',
  'Assu', 'Katak', 'Maghar', 'Poh', 'Magh', 'Phagun',
]

const BURMESE_MONTHS = [
  'Tagu', 'Kason', 'Nayon', 'Waso', 'Wagaung', 'Tawthalin',
  'Thadingyut', 'Tazaungmon', 'Nadaw', 'Pyatho', 'Tabodwe', 'Tabaung',
]

const KHMER_MONTHS = [
  'Chaet', 'Pisakh', 'Chesth', 'Asadh', 'Srapon', 'Pheaktrobot',
  'Assuj', 'Kattik', 'Migasir', 'Pous', 'Meak', 'Phalgun',
]

const JAVANESE_MONTHS = [
  'Sura', 'Sapar', 'Mulud', 'Bakda Mulud', 'Jumadilawal', 'Jumadilakir',
  'Rejeb', 'Ruwah', 'Pasa', 'Sawal', 'Dulkangidah', 'Besar',
]

const JAVANESE_WEEKDAYS = ['Minggu', 'Senen', 'Selasa', 'Rebo', 'Kemis', 'Jemuwah', 'Setu']
const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon']

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor
}

function utcDate(year, month, day, hour = 12) {
  return createUtcDate(year, month, day, hour)
}

function dayDifference(start, end) {
  return Math.round((end.getTime() - start.getTime()) / DAY_MS)
}

function phaseDay(tithi) {
  return tithi <= 15 ? `waxing ${tithi}` : `waning ${tithi - 15}`
}

function positiveEraYear(year) {
  if (year < 1) throw new RangeError('Before the supported era')
  return year
}

function bengaliDate(year, month, day) {
  // Bangladesh civil years start on 14 April. Use component input only for the
  // older rule, within the documented modern period and outside JS years 0–99.
  const start = (month < 4 || (month === 4 && day < 14)) ? year - 1 : year
  if (start < 1995) throw new RangeError('Before the supported Bangladesh civil calendar')
  const leap = isLeapYear(start + 1) // February belongs to the following CE year.
  const lengths = [31,31,31,31,31,30,30,30,30,30,leap ? 31 : 30,30]
  let index, number
  if (start < 2019) {
    const legacy = new BengaliDate().fromGregorian(year, month, day)
    index = legacy.month - 1
    number = legacy.day
    if (legacy.year !== start - 593) throw new RangeError('Invalid Bengali year')
  } else {
    // From 1426 BS Ashwin gained one day and Falgun lost one.
    lengths[5] = 31
    lengths[10] -= 1
    index = 0
    let offset = dayDifference(utcDate(start, 4, 14), utcDate(year, month, day))
    while (index < lengths.length && offset >= lengths[index]) offset -= lengths[index++]
    number = offset + 1
  }
  if (!lengths[index] || !Number.isInteger(number) || number < 1 || number > lengths[index]) {
    throw new RangeError('Invalid Bengali day')
  }
  return `${number} ${BENGALI_MONTHS[index]} ${start - 593} BS`
}

function pawukonDate(year, month, day) {
  // Library pivot PIVOT_2000. Derive the index from UTC civil days because
  // BalineseDate reconstructs a local Date and remaps years below 100.
  const offset = dayDifference(utcDate(2000, 1, 18), utcDate(year, month, day))
  const index = mod(86 + offset, 210)
  const { SaptaWara, PancaWara, Wuku } = balineseCalendar
  return `${SaptaWara.values[index % 7].name} ${PancaWara.values[index % 5].name} · Wuku ${Wuku.values[Math.floor(index / 7)].name}`
}

function bikramDate(year, month, day) {
  const iso = formatIsoDate(utcDate(year, month, day))
  const result = bikramSambat.toBik(iso)
  return `${result.day} ${BIKRAM_MONTHS[result.month - 1]} ${result.year} BS`
}

function lahiriAyanamsa(date) {
  const decimalYear = date.getUTCFullYear() + (date.getUTCMonth() + .5) / 12
  return 23.853055 + .013968 * (decimalYear - 2000)
}

function siderealSunSign(date) {
  return Math.floor(mod(Astronomy.SunPosition(date).elon - lahiriAyanamsa(date), 360) / 30)
}

function siderealSolarDate(year, month, day) {
  const date = utcDate(year, month, day)
  const sign = siderealSunSign(date)
  let ingress = date

  for (let offset = 1; offset <= 35; offset += 1) {
    const candidate = new Date(date.getTime() - offset * DAY_MS)
    if (siderealSunSign(candidate) !== sign) break
    ingress = candidate
  }

  return { sign, day: dayDifference(ingress, date) + 1 }
}

// Find the most recent occurrence of the new-year sign, independent of the
// Gregorian and zodiac wraps. A 20-day step cannot skip a solar month.
function ingressYear(year, month, day, firstSign) {
  let sample = utcDate(year, month, day)
  for (let i = 0; i < 20; i++) {
    if (siderealSunSign(sample) === firstSign) {
      const y = sample.getUTCFullYear()
      // If this sign spans 1 January, count from the preceding ingress.
      if (sample.getUTCMonth() === 0 && siderealSunSign(utcDate(y, 1, 0)) === firstSign) return y - 1
      return y
    }
    sample = new Date(+sample - 20 * DAY_MS)
  }
  throw new RangeError('Solar ingress unavailable')
}

function lunarReferenceDate(year, month, day) {
  const date = utcDate(year, month, day)
  const elongation = mod(
    Astronomy.EclipticGeoMoon(date).lon - Astronomy.SunPosition(date).elon,
    360,
  )
  const tithi = Math.floor(elongation / 12) + 1
  let previousNewMoon
  let candidate = Astronomy.SearchMoonPhase(0, new Date(date.getTime() - 40 * DAY_MS), 45)?.date

  while (candidate && candidate <= date) {
    previousNewMoon = candidate
    candidate = Astronomy.SearchMoonPhase(0, new Date(candidate.getTime() + 60000), 40)?.date
  }

  const nextNewMoon = candidate
  const sign = previousNewMoon ? siderealSunSign(previousNewMoon) : siderealSunSign(date)
  const nextSign = nextNewMoon ? siderealSunSign(nextNewMoon) : sign

  return {
    monthIndex: mod(sign + 1, 12),
    phaseDay: phaseDay(tithi),
    leapMonth: nextSign === sign,
  }
}

function nanakshahiDate(year, month, day) {
  const date = utcDate(year, month, day, 0)
  let startYear = year
  let start = utcDate(startYear, 3, 14, 0)

  if (date < start) {
    startYear -= 1
    start = utcDate(startYear, 3, 14, 0)
  }

  let offset = dayDifference(start, date)
  const yearLength = dayDifference(start, utcDate(startYear + 1, 3, 14, 0))
  const monthLengths = [31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30, yearLength - 335]
  let monthIndex = 0

  while (offset >= monthLengths[monthIndex] && monthIndex < 11) {
    offset -= monthLengths[monthIndex]
    monthIndex += 1
  }

  return `${offset + 1} ${NANAKSHAHI_MONTHS[monthIndex]} ${positiveEraYear(startYear - 1468)} NS`
}

function islamicCivilParts(year, month, day) {
  const formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-civil', {
    year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC',
  })
  const parts = Object.fromEntries(
    formatter.formatToParts(utcDate(year, month, day)).map((part) => [part.type, part.value]),
  )
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) }
}

function javaneseDate(year, month, day) {
  const islamic = islamicCivilParts(year, month, day)
  const date = utcDate(year, month, day, 0)
  const daysSinceEpoch = dayDifference(utcDate(1970, 1, 1, 0), date)
  const weekday = JAVANESE_WEEKDAYS[date.getUTCDay()]
  const pasaran = PASARAN[mod(daysSinceEpoch + 3, 5)]
  return `${weekday} ${pasaran} · ${islamic.day} ${JAVANESE_MONTHS[islamic.month - 1]} ${positiveEraYear(islamic.year + 512)} AJ`
}

function result(id, name, family, formatted, description, status = 'ok') {
  return { id, name, family, formatted, description, status }
}

function safeResult(id, name, family, description, formatter) {
  try {
    return result(id, name, family, formatter(), description)
  } catch (error) {
    return {
      id,
      name,
      family,
      formatted: 'Unavailable for this date',
      description: error?.message === 'Before the supported era' ? error.message : description,
      status: 'unsupported',
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

export function getRegionalCalendarData({ year, month, day }) {
  assertCivilDate(year, month, day)
  let solar
  let solarError
  let lunar
  let lunarError

  try { solar = siderealSolarDate(year, month, day) } catch (error) { solarError = error }
  try { lunar = lunarReferenceDate(year, month, day) } catch (error) { lunarError = error }

  const requireSolar = () => {
    if (!solar) throw solarError ?? new Error('Solar calculation unavailable')
    return solar
  }
  const requireLunar = () => {
    if (!lunar) throw lunarError ?? new Error('Lunar calculation unavailable')
    return lunar
  }

  return [
    safeResult('vikram-samvat', 'Vikram Samvat', 'Indian', 'Astronomical amānta lunisolar reference variant.', () => {
      const value = requireLunar()
      const hinduMonth = `${value.leapMonth ? 'Adhika ' : ''}${HINDU_MONTHS[value.monthIndex]}`
      return `${hinduMonth} · ${value.phaseDay}, ${year + (month >= 3 ? 57 : 56)} VS`
    }),
    safeResult('nepali-bikram-sambat', 'Bikram Sambat', 'South Asian', 'Published Nepali civil-calendar conversion.', () => bikramDate(year, month, day)),
    safeResult('bengali', 'Bengali Calendar', 'South Asian', 'Bangladesh civil rules from 14 April 1995, revised in 2019. Later years are projections.', () => bengaliDate(year, month, day)),
    safeResult('tamil', 'Tamil Calendar', 'South Asian', 'Lahiri sidereal-solar reference calculation.', () => {
      const value = requireSolar()
      return `${value.day} ${TAMIL_MONTHS[value.sign]} ${positiveEraYear(ingressYear(year, month, day, 0) - 78)} Saka`
    }),
    safeResult('malayalam', 'Malayalam Calendar', 'South Asian', 'Kollam-era sidereal-solar reference calculation.', () => {
      const value = requireSolar()
      return `${value.day} ${MALAYALAM_MONTHS[value.sign]} ${positiveEraYear(ingressYear(year, month, day, 4) - 824)} ME`
    }),
    safeResult('jain', 'Jain Calendar', 'Indian', 'Jain lunisolar reference using the Vira Nirvana era.', () => {
      const value = requireLunar()
      const hinduMonth = `${value.leapMonth ? 'Adhika ' : ''}${HINDU_MONTHS[value.monthIndex]}`
      return `${hinduMonth} · ${value.phaseDay}, ${year + (month >= 11 ? 527 : 526)} VNS`
    }),
    safeResult('nanakshahi', 'Nanakshahi Calendar', 'Sikh', 'Fixed solar Nanakshahi calendar.', () => nanakshahiDate(year, month, day)),
    safeResult('thai-lunar', 'Thai Lunar Calendar', 'Southeast Asian', 'Astronomical Thai lunar reference; observance can vary.', () => {
      const value = requireLunar()
      return `Month ${mod(value.monthIndex + 4, 12) + 1} · ${value.phaseDay}, ${year + 543} BE`
    }),
    safeResult('burmese', 'Burmese Calendar', 'Southeast Asian', 'Astronomical Myanmar lunisolar reference; official watat rules can vary.', () => {
      const value = requireLunar()
      return `${BURMESE_MONTHS[value.monthIndex]} · ${value.phaseDay}, ${positiveEraYear(year - (month >= 4 ? 638 : 639))} ME`
    }),
    safeResult('khmer', 'Khmer Calendar', 'Southeast Asian', 'Astronomical Khmer lunar reference; observance can vary.', () => {
      const value = requireLunar()
      return `${KHMER_MONTHS[value.monthIndex]} · ${value.phaseDay}, ${year + 543} BE`
    }),
    safeResult('balinese-pawukon', 'Balinese Pawukon', 'Indonesian', 'Day in the repeating 210-day Pawukon cycle.', () => pawukonDate(year, month, day)),
    safeResult('javanese', 'Javanese Calendar', 'Indonesian', 'Tabular Javanese lunar date with weekday and pasaran.', () => javaneseDate(year, month, day)),
  ]
}
