import test from 'node:test'
import assert from 'node:assert/strict'
import { CALENDARS } from '../data/calendars.js'
import { readDateLink, writeDateLink } from '../date-link.js'
import { bahrainHijriToIso, getBahrainHijriDate, getBahrainHijriMonthLength, getBahrainHijriMonthStart } from './bahrain-calendar.js'
import { convertAllCalendars, createCanonicalDate } from './calendar-engine.js'
import { getChronologyData, getRevisedJulianDate } from './chronology-engine.js'
import { calculateJulianDay, getDateFacts, getDayOfYear } from './date-facts.js'
import { getRegionalCalendarData } from './regional-calendar-engine.js'
import { getAncientCalendarData } from './ancient-calendar-engine.js'
import { getHeritageCalendarData } from './heritage-calendar-engine.js'
import { getFictionResults } from './fiction-engine.js'
import { createUtcDate, formatIsoDate } from './utc-date.js'
import { getAstronomyData } from './astronomy-engine.js'
import { getCulturalData } from './cultural-engine.js'
import { getZoroastrianDate } from './zoroastrian-calendar.js'

function input(iso) {
  const { year, month, day } = createCanonicalDate(iso)
  return { year, month, day, ...getDateFacts(year, month, day) }
}
const byId = (rows, id) => rows.find(row => row.id === id)
const chronology = (iso, id) => byId(getChronologyData(input(iso)), id).value
const regional = (iso, id) => byId(getRegionalCalendarData(input(iso)), id)
const calendar = (iso, id) => byId(convertAllCalendars(createCanonicalDate(iso), CALENDARS), id)
const standard = iso => byId(getFictionResults(input(iso)), 'star-wars-standard-day').value

test('29/30-day succession across Ramadan 215, including random access to Shawwal', () => {
  assert.equal(formatIsoDate(new Date(getBahrainHijriMonthStart(215, 10))), '0830-11-24')
  assert.deepEqual([8, 9, 10, 11].map(m => getBahrainHijriMonthLength(215, m)), [29, 30, 30, 30])
  assert.throws(() => bahrainHijriToIso(215, 9, 31), RangeError)
  for (const [iso, m, d] of [['0830-10-24',8,29], ['0830-10-25',9,1], ['0830-11-23',9,30],
    ['0830-11-24',10,1], ['0830-11-25',10,2], ['0830-12-23',10,30], ['0830-12-24',11,1]]) {
    assert.equal(bahrainHijriToIso(215, m, d), iso)
    const link = writeDateLink('https://example.org/', { iso, time: '23:59' })
    const result = getBahrainHijriDate(readDateLink(link.hash).iso)
    assert.deepEqual([result.year, result.month, result.day], [215,m,d])
  }
})

test('Bahrain 1445 announcements, model epoch, maximum date and rejection of overflow', () => {
  for (const [iso,y,m,d] of [['0622-07-18',1,1,1],['2000-02-29',1420,11,23],['2024-03-11',1445,9,1],
    ['2024-04-09',1445,9,30],['2024-04-10',1445,10,1],['+010323-10-23',9999,12,30]]) {
    assert.equal(bahrainHijriToIso(y,m,d), iso)
    assert.equal(getBahrainHijriDate(iso).day, d)
  }
  for (const iso of ['0100-02-29','2024-04-31','0000-01-01','+010323-10-24']) {
    assert.throws(() => getBahrainHijriDate(iso), RangeError, iso)
  }
  assert.throws(() => getBahrainHijriDate({ year: 2024, month: 2, day: 31 }), RangeError)
})

test('the day before AH 1 is 1 BH, with no zero AH or negative AH on any card', () => {
  for (const [iso, before] of [['0001-01-01',641],['0622-07-17',1]]) {
    const h = getBahrainHijriDate(iso)
    assert.equal(h.eraYear, before)
    assert.ok(h.formatted.endsWith(` ${before} BH`))
    for (const id of ['islamic-civil','islamic-umalqura']) assert.doesNotMatch(calendar(iso,id).formatted, /(?: -\d+| 0) AH/)
    const ninxa = byId(getFictionResults({...input(iso), bahrainHijri:h}), 'ninxa-ahdm')
    assert.doesNotMatch(ninxa.secondary, /(?: -\d+| 0) AH/)
  }
})

test('Bangladesh civil calendar has an explicit historical limit, including all 103 broken days', () => {
  for (const iso of ['0001-01-01','0004-02-29','0099-12-31','0100-04-14','0101-01-01','1900-03-01','1995-04-13',
    ...Array.from({length:103}, (_,i) => formatIsoDate(createUtcDate(100,1,i+1)))]) {
    assert.equal(regional(iso,'bengali').status, 'unsupported', iso)
  }
})

test('Bengali New Year, legacy variant, Ashwin and Falgun under the 2019 revision', () => {
  for (const [iso, expected] of Object.entries({
    '1995-04-14':'1 Boishakh 1402 BS', '2000-02-29':'17 Falgun 1406 BS',
    '2018-10-16':'1 Kartik 1425 BS', '2019-04-13':'30 Chaitro 1425 BS', '2019-04-14':'1 Boishakh 1426 BS',
    '2019-10-16':'31 Ashwin 1426 BS', '2019-10-17':'1 Kartik 1426 BS', '2023-12-16':'1 Poush 1430 BS',
    '2024-02-14':'1 Falgun 1430 BS','2024-02-21':'8 Falgun 1430 BS','2024-02-29':'16 Falgun 1430 BS',
    '2024-03-11':'27 Falgun 1430 BS', '2024-03-14':'30 Falgun 1430 BS','2024-03-15':'1 Chaitro 1430 BS',
    '2024-03-26':'12 Chaitro 1430 BS','2024-04-13':'30 Chaitro 1430 BS','2024-04-14':'1 Boishakh 1431 BS',
    '2025-03-14':'29 Falgun 1431 BS','2100-03-14':'29 Falgun 1506 BS','2400-03-14':'30 Falgun 1806 BS',
  })) assert.equal(regional(iso,'bengali').formatted, expected, iso)
})

test('Pawukon uses the civil day even before 0100 and repeats at 210 days', () => {
  const paw = iso => regional(iso, 'balinese-pawukon').formatted
  assert.equal(paw('2024-03-11'), 'Soma Paing · Wuku Langkir')
  assert.equal(paw('0001-01-01'), 'Soma Paing · Wuku Merakih')
  for (const y of [1,4,99,100,101,1900,2000,2024]) {
    const date = d => formatIsoDate(createUtcDate(y,12,d))
    assert.equal(paw(date(31)), paw(date(241)))
  }
})

test('Seleucid reference rolls at 1 October Julian and nowhere in January', () => {
  for (const [iso,se] of [['2023-12-31',2335],['2024-01-01',2335],['2024-01-13',2335],
    ['2024-01-14',2335],['2024-10-13',2335],['2024-10-14',2336],['2025-01-01',2336]]) {
    assert.equal(chronology(iso,'seleucid-era'), `${se} SE`, iso)
  }
})

test('Roman reconstruction and AUC use the same Julian year', () => {
  for (const iso of ['0001-12-31','2024-01-01','2024-01-13','2024-01-14']) {
    const roman = byId(getAncientCalendarData(input(iso)), 'roman-republican').formatted
    assert.ok(roman.endsWith(chronology(iso,'roman-auc').split(' · ')[0]), iso)
  }
})

test('Malayalam year changes at Chingam, never at January or Medam', () => {
  for (const [iso,expected] of [['2024-08-17','1 Chingam 1200 ME'],['2024-12-31','16 Dhanu 1200 ME'],
    ['2025-01-01','17 Dhanu 1200 ME'],['2025-04-13','30 Meenam 1200 ME'],['2025-04-14','1 Medam 1200 ME'],
    ['2025-08-17','1 Chingam 1201 ME']]) assert.equal(regional(iso,'malayalam').formatted,expected,iso)
})

test('Pre-epoch era years are not presented as positive, zero or negative historical years', () => {
  for (const iso of ['0001-01-01','0284-08-28']) {
    assert.equal(chronology(iso,'era-of-martyrs'),'Before the Era of Martyrs')
    assert.equal(calendar(iso,'coptic').status,'unsupported')
  }
  assert.equal(chronology('0284-08-29','era-of-martyrs'),'1 AM')
  assert.match(calendar('0284-08-29','coptic').formatted,/1 AM$/)
  assert.equal(calendar('2023-09-11','coptic').formatted,'6 Nasie 1739 AM')
  assert.equal(calendar('2023-09-12','coptic').formatted,'1 Tout 1740 AM')
  assert.equal(calendar('2024-09-11','coptic').formatted,'1 Tout 1741 AM')
  assert.doesNotMatch(calendar('2024-03-11','coptic').formatted,/ERA[01]/)
})

test('Japanese eras have stated bounds, including modern accession', () => {
  for (const iso of ['0001-01-01','+010323-10-23']) assert.equal(calendar(iso,'japanese').status,'unsupported')
  assert.match(calendar('2019-04-30','japanese').formatted,/Heisei/)
  assert.match(calendar('2019-05-01','japanese').formatted,/Reiwa/)
})

test('Regional pre-epoch guards, year zero and invalid civil input', () => {
  for (const id of ['malayalam','tamil','nanakshahi','burmese','javanese']) assert.equal(regional('0001-01-01',id).status,'unsupported', id)
  for (const id of ['indian','persian']) assert.equal(calendar('0001-01-01',id).status,'unsupported')
  assert.equal(byId(getAncientCalendarData(input('0001-01-01')),'bahai').status,'unsupported')
  assert.throws(() => getZoroastrianDate(1,1,1),RangeError)
  for (const args of [[100,2,29],[101,4,31],[1900,2,29],[2024,0,1],[2024,1,0],[2100,2,29]]) {
    assert.throws(() => getDateFacts(...args),RangeError)
    assert.throws(() => getRevisedJulianDate(...args),RangeError)
  }
  assert.equal(formatIsoDate(createUtcDate(1,1,0)), '0000-12-31')
  assert.equal(formatIsoDate(createUtcDate(0,1,0)), '-000001-12-31')
  assert.equal(formatIsoDate(createUtcDate(0,2,29)), '0000-02-29')
})

test('ISO week and ordinal use padded and signed expanded years', () => {
  for (const [iso,w,o] of [['0001-01-01','0001-W01-1','0001-001'],['0001-12-31','0002-W01-1','0001-365'],
    ['0099-12-31','0099-W53-4','0099-365'],['0100-01-01','0099-W53-5','0100-001'],
    ['0101-01-01','0100-W52-6','0101-001'],['2000-02-29','2000-W09-2','2000-060'],
    ['2021-01-01','2020-W53-5','2021-001'],['+010322-11-03','+010322-W44-5','+010322-307']]) {
    assert.equal(chronology(iso,'iso-week-date'),w,iso)
    assert.equal(chronology(iso,'iso-ordinal-date'),o,iso)
  }
})

test('Revised Julian search handles expanded dates and century exceptions', () => {
  for (const y of [1,99,100,101,200,600,1900,2000,2100,2400,2800,9999,10000,10322,10323]) {
    const d = getRevisedJulianDate(y,1,1)
    if (y === 10322) assert.equal(d.formatted,'3 January 10322')
    assert.ok(d.month>=1 && d.month<=12 && d.day>=1 && d.day<=31, d.formatted)
    assert.ok(Math.abs(d.year-y)<=1)
  }
  assert.equal(getRevisedJulianDate(2800,2,29).formatted, '1 March 2800')
})

test('365-day reference has five final days, then a single first day after leap years', () => {
  const xiuh = iso => byId(getHeritageCalendarData(input(iso)),'aztec-xiuhpohualli').formatted
  assert.match(xiuh('2025-02-22'),/^Nemontemi 5/)
  assert.match(xiuh('2025-02-23'),/^Atlcahualo 1/)
  assert.equal(xiuh('2024-02-24'),xiuh('2025-02-23'))
})

test('Fiction maps Gregorian leap day outside the numbered 365 days', () => {
  assert.match(standard('2024-02-29'),/intercalary/i)
  assert.match(standard('2024-03-01'),/Standard Day 60$/)
  for (const y of [1900,2000,2023,2024,2100,2400]) assert.match(standard(`${y}-12-31`), /Standard Day 365$/)
})

test('Leap-day reference, UTC civil counts, GPS epoch and modern seasonal events', () => {
  const facts = input('2000-02-29')
  assert.deepEqual([facts.weekday, facts.dayOfYear, facts.leapYear, facts.julianDay],['Tuesday',60,true,2451603.5])
  assert.equal(chronology('1980-01-06','gps-week'),'GPS Week 0')
  assert.equal(chronology('2019-04-07','gps-week'),'GPS Week 2048')
  const sky = getAstronomyData(2024,4,8,{hour:18,minute:21})
  assert.equal(sky.seasons.marchEquinox.toISOString().slice(0,16),'2024-03-20T03:06')
  assert.ok(sky.moonPhase.phaseAngle>179)
})

test('Planetary hours return one twelfth of the local solar period and report missing crossings', () => {
  const get = (latitude,longitude) => {
    const date = input('2024-12-01')
    const sky = getAstronomyData(2024,12,1,{hour:5,minute:7,observer:{latitude,longitude}})
    return getCulturalData({...date, hour:5,minute:7, sunLongitude:sky.sunPosition.longitude, moonLongitude:sky.moonPosition.longitude,solarHourWindow:sky.solarHourWindow}).planetaryHour
  }
  const hour = get(26.22,50.58)
  assert.equal(hour.number,3)
  const time = Date.parse('2024-12-01T05:07:00Z')
  assert.ok(hour.start <= time && time < hour.end)
  assert.ok(hour.end-hour.start < 60*60*1000)
  assert.equal(get(90,180),null)
})

test('Armenian dates prior to the epoch', () => {
  const first = input('0001-01-01')
  assert.equal(byId(getAncientCalendarData(first),'armenian').status,'unsupported')
})

test('East Asian related year zero is displayed as 1 BCE', () => {
  for (const id of ['chinese','dangi']) {
    assert.match(calendar('0001-01-01',id).formatted,/1 BCE/)
    assert.doesNotMatch(calendar('0001-03-01',id).formatted,/BCE/)
  }
})

test('Standalone counts reject day overflow', () => {
  assert.throws(() => calculateJulianDay(100,2,29), RangeError)
  assert.throws(() => getDayOfYear(2100,2,29), RangeError)
})

test('Canonical objects and time inputs reject overflow instead of normalizing it', () => {
  assert.throws(() => createCanonicalDate({year:100,month:2,day:29}),RangeError)
  assert.throws(() => getAstronomyData(2024,2,29,{hour:24}),RangeError)
  assert.throws(() => getAstronomyData(2024,2,29,{minute:60}),RangeError)
})

test('Planetary weekday follows the last sunrise at the observer longitude', () => {
  const solar = longitude => getAstronomyData(2024,12,1,{hour:20,observer:{latitude:0,longitude}}).solarHourWindow
  // Same UTC instant, opposite local solar dates at the date line.
  assert.equal(solar(179).dayOffset,1)
  assert.equal(solar(-179).dayOffset,0)
  assert.equal(solar(140).dayOffset,0) // before sunrise on the following local date
})

test('USNO 2024 seasons and eclipse new moon agree to the nearest UTC minute', () => {
  const sky = getAstronomyData(2024,4,8,{hour:18,minute:21})
  const rounded = d => new Date(Math.round(+d/60000)*60000).toISOString().slice(0,16)
  for (const [key, expected] of Object.entries({
    marchEquinox:'2024-03-20T03:06',juneSolstice:'2024-06-20T20:51',
    septemberEquinox:'2024-09-22T12:44',decemberSolstice:'2024-12-21T09:20',
  })) assert.equal(rounded(sky.seasons[key]),expected)
  assert.equal(rounded(sky.moonPhase.nextNewMoon),'2024-04-08T18:21')
})
