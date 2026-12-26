import { calculateJulianDay } from './date-facts.js'

// Julian 29 August 284 at midnight. In each 1461-day cycle year 3 has
// the sixth epagomenal day, immediately before a Julian leap year.
const EPOCH_JD = 1825029.5
const MONTHS = ['Tout','Baba','Hator','Kiahk','Toba','Amshir','Baramhat','Baramouda','Bashans','Paona','Epep','Mesra','Nasie']

export function copticDate({ year, month, day }) {
  const elapsed = calculateJulianDay(year, month, day) - EPOCH_JD
  if (elapsed < 0) return null
  const cycle = Math.floor(elapsed / 1461)
  let offset = elapsed % 1461
  let am = cycle * 4 + 1
  for (const length of [365, 365, 366]) {
    if (offset < length) break
    offset -= length
    am++
  }
  const index = Math.floor(offset / 30)
  const number = offset % 30 + 1
  return {
    year: am, month: index + 1, day: number, era: 'am', eraYear: am,
    formatted: `${number} ${MONTHS[index]} ${am} AM`,
  }
}
