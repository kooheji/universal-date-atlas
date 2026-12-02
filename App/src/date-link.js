import { bahrainHijriToIso, getBahrainHijriMonthLength } from './engine/bahrain-calendar.js'
import { createCanonicalDate } from './engine/calendar-engine.js'

export const MAX_INPUT_YEAR = 9999

export function readDateLink(fragment) {
  const params = new URLSearchParams(fragment.slice(1))
  const iso = params.get('date') ?? ''
  if (!/^(?:\d{4}|\+\d{6})-\d{2}-\d{2}$/.test(iso)) return null

  let date
  try {
    date = createCanonicalDate(iso)
  } catch {
    return null
  }
  if (date.year < 1 || date.toString() !== iso) return null

  if (date.year > MAX_INPUT_YEAR) {
    // Expanded CE years are reachable through the upper end of the AH picker.
    if (date.year > 10323) return null
    const lastDay = getBahrainHijriMonthLength(MAX_INPUT_YEAR, 12)
    if (iso > bahrainHijriToIso(MAX_INPUT_YEAR, 12, lastDay)) return null
  }

  const time = params.get('time') ?? ''
  return { iso, time: /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : '' }
}

export function writeDateLink(address, { iso, time }) {
  const url = new URL(address)
  // The live host rejects query strings. A fragment stays in the browser.
  const params = new URLSearchParams({ date: iso })
  if (time) params.set('time', time)
  url.hash = params.toString()
  return url
}
