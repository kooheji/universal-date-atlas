import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createCanonicalDate, convertAllCalendars } from './calendar-engine.js'
import { CALENDARS } from '../data/calendars.js'
import { getRegionalCalendarData } from './regional-calendar-engine.js'
import { getAncientCalendarData } from './ancient-calendar-engine.js'
import { getHeritageCalendarData } from './heritage-calendar-engine.js'
import { getBahrainHijriDate } from './bahrain-calendar.js'
import { getChronologyData } from './chronology-engine.js'
import { getDateFacts } from './date-facts.js'
import { getFictionResults } from './fiction-engine.js'
import { getCulturalData } from './cultural-engine.js'
import { getAstronomyData } from './astronomy-engine.js'
import { getZoroastrianDate } from './zoroastrian-calendar.js'

const cases = ['0001-01-01','0004-02-29','0099-12-31','0100-01-01','0100-03-01','0100-04-14',
  '0101-01-01','0284-08-28','0284-08-29','0622-07-17','0622-07-18','0830-11-23','0830-11-24',
  '1582-10-15','1900-03-01','1994-12-31','2000-02-29','2019-10-16','2024-01-13','2024-01-14',
  '2024-03-10','2024-03-11','2024-04-14','2024-08-17','2024-11-03','2024-12-31','2025-01-01',
  '2025-02-22','2025-04-14','2100-03-01','2400-02-29','9999-12-31','+010322-11-03','+010323-10-23']
function snapshot(iso) {
  const date = createCanonicalDate(iso)
  const {year,month,day} = date
  const input = {year,month,day,...getDateFacts(year,month,day)}
  const bahrainHijri = getBahrainHijriDate(iso)
  const sky = getAstronomyData(year,month,day)
  const culture = getCulturalData({...input,sunLongitude:sky.sunPosition.longitude,moonLongitude:sky.moonPosition.longitude})
  let fasli
  try { fasli = getZoroastrianDate(year,month,day).formatted } catch { fasli = 'unsupported' }
  const rows = [...convertAllCalendars(date,CALENDARS),...getRegionalCalendarData(input),...getAncientCalendarData(input),
    ...getHeritageCalendarData(input),...getChronologyData(input),...getFictionResults({...input,bahrainHijri})]
  return {input,bahrainHijri,fasli,sky,culture, ...Object.fromEntries(rows.map(r=>[r.id,r.formatted ?? r.value]))}
}

if (process.argv[2]==='--snapshot') {
  assert.equal(Intl.DateTimeFormat().resolvedOptions().timeZone,process.env.TZ)
  process.stdout.write(JSON.stringify(cases.map(snapshot)))
} else {
  let baseline
  const mismatches = new Set()
  for (const zone of ['UTC','Asia/Bahrain','Asia/Dhaka','America/New_York','Pacific/Kiritimati']) {
    const data = JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),'--snapshot'],
      { env:{...process.env,TZ:zone},maxBuffer:4*1024*1024 }))
    baseline ??= data
    let count=0
    data.forEach((row,i) => {
      for (const key of Object.keys(row)) {
        if (JSON.stringify(row[key])!==JSON.stringify(baseline[i][key])) {
          mismatches.add(key)
          if (count++<4) console.log(zone,cases[i],key,baseline[i][key],row[key])
        }
      }
    })
    console.log(zone,cases.length,'dates,',Object.keys(data[0]).length,'outputs per date,',count,'differences')
  }
  assert.deepEqual([...mismatches],[])
}
