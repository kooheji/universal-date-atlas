// Exhaustive and intentionally separate from the quick tests. Run npm run test:hijri.
import assert from 'node:assert/strict'
import * as Astronomy from 'astronomy-engine'
import { bahrainHijriToIso, getBahrainHijriDate, getBahrainHijriMonthLength, getBahrainHijriMonthStart } from './bahrain-calendar.js'
import { readDateLink, writeDateLink } from '../date-link.js'
import { formatIsoDate } from './utc-date.js'

const dayMs = 86400000
const lengths = { 29: 0, 30: 0 }
const evenings = { beforeConjunction: 0, belowThreshold: 0, qualified: 0 }
const observer = new Astronomy.Observer(21.4225, 39.8262, 300)

// Independent forward recurrence. This path starts from the prior civil
// month, uses no tabular seed and never calls the random-access solver.
function forwardLength(start) {
  const conjunction = Astronomy.SearchMoonPhase(0, new Date(start + 20 * dayMs), 15).date
  const localNoon = new Date(start + 28 * dayMs + 9 * 3600000)
  const sunset = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, localNoon, 1).date
  if (conjunction >= sunset) {
    evenings.beforeConjunction++
    return 30
  }
  const moon = Astronomy.Equator(Astronomy.Body.Moon, sunset, observer, true, true)
  const altitude = Astronomy.Horizon(sunset, observer, moon.ra, moon.dec, 'normal').altitude
  if (altitude > 0.26) {
    evenings.qualified++
    return 29
  }
  evenings.belowThreshold++
  return 30
}

let days = 0
let links = 0
let expected = Date.parse('0622-07-18T00:00Z')
for (let year = 1; year <= 9999; year++) {
  for (let month = 1; month <= 12; month++) {
    const start = getBahrainHijriMonthStart(year,month)
    assert.equal(start,expected,`discontinuity before ${year}-${month}`)
    const length = getBahrainHijriMonthLength(year,month)
    assert.ok(length === 29 || length === 30, `${year}-${month} has ${length} days`)
    assert.equal(length, forwardLength(expected), `day 29 rule in ${year}-${month}`)
    lengths[length]++
    assert.throws(() => bahrainHijriToIso(year,month,length+1),RangeError)
    for (let day = 1; day <= length; day++) {
      const iso = bahrainHijriToIso(year,month,day)
      assert.equal(iso, formatIsoDate(new Date(expected)))
      const date = getBahrainHijriDate(iso)
      if (date.year !== year || date.month !== month || date.day !== day) {
        assert.fail(`${iso} returned ${date.formatted} instead of ${year}-${month}-${day}`)
      }
      if (day === 1 || day === length) {
        const url = writeDateLink('https://example.org/', {iso,time:'23:59'})
        assert.deepEqual(readDateLink(url.hash),{iso,time:'23:59'})
        links++
      }
      days++
      expected += dayMs
    }
  }
  if (year % 1000 === 0) console.log(year,{...lengths},days)
}
assert.equal(expected,getBahrainHijriMonthStart(10000,1))
console.log(JSON.stringify({months:lengths[29]+lengths[30],lengths,evenings,days,links,exclusiveEnd:formatIsoDate(new Date(expected))}))
