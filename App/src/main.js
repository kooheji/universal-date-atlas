import './style.css'
import './responsive.css'
import './light-theme.css'
import './rtl.css'
import { setupCredits } from './ui/credits'
import { setupInteractions } from './ui/interactions'
import { setupPageNavigation } from './ui/page-navigation'

import { CALENDARS } from './data/calendars'
import { createCanonicalDate, convertAllCalendars } from './engine/calendar-engine'
import { getDateFacts } from './engine/date-facts'
import { getAstronomyData, getOverviewMoonPhase } from './engine/astronomy-engine'
import { getCulturalData, getMayaData } from './engine/cultural-engine'
import { getFictionResults } from './engine/fiction-engine'
import { FICTION_GROUP_ORDER } from './data/fiction-registry'
import { getChronologyData } from './engine/chronology-engine'
import { getRegionalCalendarData } from './engine/regional-calendar-engine'
import { getAncientCalendarData } from './engine/ancient-calendar-engine'
import { getHeritageCalendarData, getTonalpohualliData } from './engine/heritage-calendar-engine'
import { getZoroastrianDate } from './engine/zoroastrian-calendar'
import {
  bahrainHijriToIso,
  getBahrainHijriDate,
  getBahrainHijriMonthLength,
  getBahrainHijriMonthStart,
} from './engine/bahrain-calendar'
import { createUtcDate, formatIsoYear } from './engine/utc-date'
import { setupArtwork } from './ui/artwork'
import { getSymbol, symbolBadge } from './ui/symbols'
// Keep the large glossary off the English startup path. A failed download
// never switches the document direction or discards the current calculation.
let localizeDocument = () => {}
let dictionary
function prepareArabic() {
  dictionary ??= import('./i18n').then(module => {
    localizeDocument = module.localizeDocument
    return true
  }).catch(() => {
    dictionary = null
    return false
  })
  return dictionary
}
import { MAX_INPUT_YEAR, readDateLink, writeDateLink } from './date-link'

const app = document.querySelector('#app')
const englishTitle = document.title
const englishDescription = document.querySelector('meta[name="description"]').content

app.innerHTML = `
  <div class="page-shell">
  <main class="site" tabindex="-1">
    <header class="atlas-header">
      <div class="header-utilities">
        <div class="header-switches" role="group" aria-label="Display preferences">
          <button class="compact-switch-button motion-switch" id="motion-toggle" type="button" aria-pressed="true" aria-label="Animate artwork" title="Animate artwork">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause" d="M8 5v14M16 5v14"/><path class="play" d="M7 5l11 7-11 7Z"/></svg>
          </button>
          <div class="compact-switch" role="group" aria-label="Colour theme">
            <button class="compact-switch-button is-active" type="button" data-theme-value="dark" aria-label="Dark view" aria-pressed="true" title="Dark view">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.7 8.7 0 0 1 8.9 3.8 8.7 8.7 0 1 0 20.2 15.1Z"></path></svg>
            </button>
            <button class="compact-switch-button" type="button" data-theme-value="light" aria-label="Light view" aria-pressed="false" title="Light view">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>
            </button>
          </div>
          <div class="compact-switch compact-switch--language" role="group" aria-label="Language">
            <button class="compact-switch-button is-active" type="button" data-language-value="en" aria-label="English" aria-pressed="true" lang="en">EN</button>
            <button class="compact-switch-button" type="button" data-language-value="ar" aria-label="العربية" aria-pressed="false" lang="ar">عربي</button>
          </div>
        </div>
      </div>
      <div class="hero">
        <p class="eyebrow">Universal Chronology Atlas</p>
        <h1>Compare <span>calendars</span></h1>
      </div>

      <section class="date-search" aria-label="Date explorer">
          <form id="date-form" novalidate>
            <div class="date-controls">
              <fieldset class="calendar-choice">
                <legend>Date system</legend>
                <label><input type="radio" name="date-system" value="gregorian" aria-label="CE · Gregorian" checked><span>CE</span></label>
                <label><input type="radio" name="date-system" value="hijri" aria-label="AH · Bahrain Hijri"><span>AH</span></label>
              </fieldset>
              <label class="date-field date-field--year"><span>Year <span class="required-marker" aria-hidden="true">*</span></span><input id="year-input" type="number" min="1" max="${MAX_INPUT_YEAR}" inputmode="numeric" aria-describedby="date-input-help form-error" required></label>
              <label class="date-field date-field--month"><span>Month <span class="required-marker" aria-hidden="true">*</span></span><select id="month-input" required></select></label>
              <label class="date-field date-field--day"><span>Day <span class="required-marker" aria-hidden="true">*</span></span><select id="day-input" aria-describedby="form-error" required></select></label>
              <label class="date-field date-field--time date-field--hour"><span>Hour (UTC)</span><input id="hour-input" aria-describedby="form-error date-input-help" type="number" min="0" max="23" list="hour-options" inputmode="numeric" placeholder="—"></label>
              <label class="date-field date-field--time date-field--minute"><span>Minute</span><input id="minute-input" aria-describedby="form-error date-input-help" type="number" min="0" max="59" list="minute-options" inputmode="numeric" placeholder="—"></label>
              <div class="date-field date-field--location"><label for="location-input">Coordinates</label><span class="location-control"><input id="location-input" type="text" autocomplete="off" placeholder="26.22, 50.58" aria-describedby="location-help location-error"><button id="use-location" class="location-button" type="button" aria-label="Use current location" title="Use current location"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v3M12 19v3M2 12h3M19 12h3"></path></svg></button></span></div>
              <button type="submit">Explore Date</button>
            </div>
            <p id="location-status" class="input-guidance" role="status"></p>
            <p id="location-error" class="input-guidance field-error" aria-live="polite"></p>
            <p id="date-input-help" class="input-guidance">Years 1–9999 CE or AH. Sky defaults to noon UTC.</p>
            <p id="location-help" class="input-guidance">Optional latitude, longitude (26.22, 50.58). Coordinates stay out of shared links.</p>
            <p id="form-error" class="form-error" role="alert" hidden></p>
            <datalist id="hour-options">${Array.from({ length: 24 }, (_, hour) => `<option value="${hour}"></option>`).join('')}</datalist>
            <datalist id="minute-options">${Array.from({ length: 60 }, (_, minute) => `<option value="${minute}"></option>`).join('')}</datalist>
          </form>
      </section>
    </header>

    <nav class="atlas-tabs" aria-label="Atlas sections" role="tablist">
      <button id="tab-overview" class="atlas-tab" type="button" role="tab" aria-selected="true" aria-controls="overview" data-panel="overview">Overview</button>
      <button id="tab-calendars" class="atlas-tab" type="button" role="tab" aria-selected="false" aria-controls="calendar-section" data-panel="calendar-section" tabindex="-1">Calendars</button>
      <button id="tab-chronology" class="atlas-tab" type="button" role="tab" aria-selected="false" aria-controls="chronology-section" data-panel="chronology-section" tabindex="-1">Chronology</button>
      <button id="tab-sky" class="atlas-tab" type="button" role="tab" aria-selected="false" aria-controls="astronomy-section" data-panel="astronomy-section" tabindex="-1">Sky</button>
      <button id="tab-traditions" class="atlas-tab" type="button" role="tab" aria-selected="false" aria-controls="culture-section" data-panel="culture-section" tabindex="-1">Traditions</button>
      <button id="tab-fiction" class="atlas-tab" type="button" role="tab" aria-selected="false" aria-controls="fiction-section" data-panel="fiction-section" tabindex="-1">Fiction</button>
    </nav>

    <div class="atlas-workspace">
<p id="results-status" class="visually-hidden" role="status" aria-live="polite"></p>
<section
  id="overview"
  class="atlas-panel overview"
  role="tabpanel"
  aria-labelledby="tab-overview"
  tabindex="0"
>

  <!-- =====================================
       GREGORIAN HALF
  ====================================== -->

  <article class="date-profile date-profile--gregorian">

    <div
      class="sigil-stage"
      data-sigil="gregorian-armillary"
      aria-hidden="true"
    ></div>

    <div class="date-profile-main">

      <div class="date-profile-copy">

        <span class="section-label">
          GREGORIAN
        </span>

        <h2 id="hero-date"></h2>

      </div>

    </div>


    <div class="profile-facts">

      <div class="profile-fact">
        <span>Weekday</span>
        <strong id="hero-weekday"></strong>
      </div>

      <div class="profile-fact">
        <span>Day of year</span>
        <strong id="gregorian-day-of-year"></strong>
      </div>

      <div class="profile-fact">
        <span>Days remaining</span>
        <strong id="gregorian-days-remaining"></strong>
      </div>

      <div class="profile-fact">
        <span>Leap year</span>
        <strong id="gregorian-leap-year"></strong>
      </div>

    </div>


    <div class="overview-month">

      <div class="month-card">

        <div class="month-card-header">

          <div>

            <span class="month-card-kicker">
              MONTH
            </span>

            <h3
              id="gregorian-month-title"
              class="month-card-title"
            ></h3>

            <p
              id="gregorian-month-subtitle"
              class="month-card-subtitle"
            ></p>

          </div>

        </div>


        <div
          id="gregorian-month-grid"
          class="month-grid"
        ></div>

      </div>

    </div>

  </article>


  <!-- =====================================
       BAHRAIN HIJRI HALF
  ====================================== -->

  <article class="date-profile date-profile--hijri">

    <div
      class="sigil-stage"
      data-sigil="hijri-medina"
      aria-hidden="true"
    ></div>

    <div class="date-profile-main">

      <div class="date-profile-copy">

        <span class="section-label">
          AL ZUBARAH & BAHRAIN
        </span>

        <h2 id="hero-bahrain-hijri"></h2>

      </div>

    </div>


    <div class="profile-facts">

      <div class="profile-fact">
        <span>Day of month</span>
        <strong id="hijri-day-of-month"></strong>
      </div>

      <div class="profile-fact">
        <span>Days remaining</span>
        <strong id="hijri-days-remaining"></strong>
      </div>

      <div class="profile-fact">
        <span>Moon phase</span>
        <strong id="hijri-moon-phase"></strong>
      </div>

    </div>


    <div class="overview-month">

      <div class="month-card">

        <div class="month-card-header">

          <div>

            <span class="month-card-kicker">
              LUNAR MONTH
            </span>

            <h3
              id="hijri-month-title"
              class="month-card-title"
            ></h3>

            <p
              id="hijri-month-subtitle"
              class="month-card-subtitle"
            ></p>

          </div>

        </div>


        <div
          id="hijri-month-grid"
          class="month-grid"
        ></div>

      </div>

    </div>

  </article>

</section>

      <section id="calendar-section" class="atlas-panel" role="tabpanel" aria-labelledby="tab-calendars" tabindex="0" hidden>
        <div class="section-heading"><div><span class="section-label">CALENDARS</span><h2>Calendar conversions</h2><p class="section-description">Each result identifies whether it is a standard conversion, calculated model, era, cycle, reconstruction or reference.</p></div><div id="calendar-count" class="count"></div></div>
        <div id="calendar-grid" class="calendar-grid"></div>
      </section>

      <section id="chronology-section" class="atlas-panel" role="tabpanel" aria-labelledby="tab-chronology" tabindex="0" hidden>
        <div class="section-heading">
          <div><span class="section-label">CHRONOLOGY</span><h2>Day counts and eras</h2><p class="section-description">Day counts and Unix time use 00:00 UTC. Sky uses the selected time or noon UTC.</p></div>
          <div id="chronology-count" class="count"></div>
        </div>
        <div id="chronology-grid" class="calendar-grid"></div>
      </section>

      <section id="astronomy-section" class="atlas-panel" role="tabpanel" aria-labelledby="tab-sky" tabindex="0" hidden>
        <div class="section-heading">
          <div><span class="section-label">SKY</span><h2>The sky on this date</h2><p id="astronomy-note" class="section-description"></p></div>
          <div class="count">5 groups · 33 properties</div>
        </div>
        <div id="astronomy-grid" class="sky-groups"></div>
      </section>

      <section id="culture-section" class="atlas-panel" role="tabpanel" aria-labelledby="tab-traditions" tabindex="0" hidden>
        <div class="section-heading">
          <div><span class="section-label">TRADITIONS</span><h2>Cultural and symbolic readings</h2><p class="section-description">Astrological, historical, religious, folkloric and modern-esoteric systems are identified explicitly and kept separate from astronomical observations.</p></div>
          <div id="culture-count" class="count"></div>
        </div>
        <div id="culture-grid" class="culture-grid"></div>
        <div class="culture-note"><strong>About these results</strong><p>Astrology, zodiac traditions and symbolic date systems are cultural frameworks rather than astronomical measurements. Astronomy results elsewhere in this atlas describe calculated physical positions.</p></div>
      </section>

      <section id="fiction-section" class="atlas-panel" role="tabpanel" aria-labelledby="tab-fiction" tabindex="0" hidden>
        <div class="section-heading">
          <div>
            <span class="section-label">FICTIONAL CHRONOLOGIES</span>
            <h2>Dates in fictional worlds</h2>
            <p class="section-description">The Atlas maps fictional timelines to Earth dates, grouped by universe.</p>
            <p class="fiction-notice">
              <strong id="fiction-status"></strong>
              <button type="button" id="fiction-credits-open" aria-haspopup="dialog" aria-controls="atlas-credits"></button>
            </p>
          </div>
          <div id="fiction-count" class="count"></div>
        </div>
        <div id="fiction-grid" class="culture-grid fiction-grid"></div>
      </section>
    </div>

  </main>

    <footer class="atlas-footer" aria-label="Project links">
      <p id="credits-disclaimer"></p>
      <a class="tool-badge" href="https://kooheji.dev" target="_blank" rel="noopener noreferrer">a kooheji.dev tool</a>
      <button type="button" id="credits-open" aria-haspopup="dialog" aria-controls="atlas-credits"></button>
      <div class="footer-group">
        <a class="footer-github" href="https://github.com/kooheji/universal-date-atlas" target="_blank" rel="noopener noreferrer">View this project on GitHub</a>
      </div>
    </footer>
    <button id="back-to-top" type="button" aria-label="Back to top" title="Back to top">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M5 4h14M6 14l6-6 6 6M12 8v12" />
      </svg>
    </button>
  </div>
`

const $ = (selector) => document.querySelector(selector)
let interactions
const themeButtons = [...document.querySelectorAll('[data-theme-value]')]
const languageButtons = [...document.querySelectorAll('[data-language-value]')]

function setTheme(theme, persist = true) {
  const selectedTheme = theme === 'light' ? 'light' : 'dark'
  if (document.documentElement.dataset.theme !== selectedTheme) {
    interactions?.fadeTheme(selectedTheme)
    document.documentElement.dataset.theme = selectedTheme
  }
  $('#atlas-theme-color').content = selectedTheme === 'light' ? '#f7f4ed' : '#101217'
  themeButtons.forEach((button) => {
    const isActive = button.dataset.themeValue === selectedTheme
    button.classList.toggle('is-active', isActive)
    button.setAttribute('aria-pressed', String(isActive))
  })

  if (persist) {
    try {
      localStorage.setItem('atlas-theme', selectedTheme)
    } catch {
      // The theme still works when storage is unavailable.
    }
  }
}

let initialTheme = 'dark'
try {
  initialTheme = localStorage.getItem('atlas-theme') === 'light' ? 'light' : 'dark'
} catch {
  // Keep the original dark appearance when storage is unavailable.
}
setTheme(initialTheme, false)
themeButtons.forEach((button) => button.addEventListener('click', () => {
  setTheme(button.dataset.themeValue)
  interactions.sync('theme')
}))

const displayCredits = setupCredits()
let currentLanguage = 'en'
try {
  currentLanguage = localStorage.getItem('atlas-language') === 'ar' ? 'ar' : 'en'
} catch {
  // Keep English when storage is unavailable.
}

function setLanguage(language, persist = true) {
  currentLanguage = language === 'ar' ? 'ar' : 'en'
  document.documentElement.lang = currentLanguage
  document.documentElement.dir = currentLanguage === 'ar' ? 'rtl' : 'ltr'
  document.querySelector('meta[name="description"]').content = currentLanguage === 'ar'
    ? 'حوّل التواريخ بين التقويم الميلادي والتقويم الهجري المحسوب للبحرين، وقارن تقاويم العالم والحقب التاريخية واستكشف السماء في تاريخ تختاره.'
    : englishDescription
  document.title = currentLanguage === 'ar' ? 'أطلس التسلسل الزمني العالمي — محوّل التواريخ' : englishTitle
  languageButtons.forEach((button) => {
    const isActive = button.dataset.languageValue === currentLanguage
    button.classList.toggle('is-active', isActive)
    button.setAttribute('aria-pressed', String(isActive))
  })
  localizeDocument(app, currentLanguage)
  displayCredits(currentLanguage)
  interactions?.sync('language')

  if (persist) {
    try {
      localStorage.setItem('atlas-language', currentLanguage)
    } catch {
      // Language switching still works when storage is unavailable.
    }
  }
}

const languageFailure = 'تعذّر تحميل العربية. حاول مرة أخرى. Arabic could not load. Please try again.'
let requestLanguage = 0
const failedStartup = currentLanguage === 'ar' && !(await prepareArabic())
setLanguage(failedStartup ? 'en' : currentLanguage, false)
languageButtons.forEach(button => {
  if (button.dataset.languageValue === 'ar') {
    button.addEventListener('focus', prepareArabic)
    button.addEventListener('pointerenter', prepareArabic)
  }
  button.addEventListener('click', async () => {
    const ticket = ++requestLanguage
    const language = button.dataset.languageValue
    if (language === 'ar' && !(await prepareArabic())) {
      if (ticket === requestLanguage) setFormError(languageFailure)
      return
    }
    if (ticket !== requestLanguage) return
    if (formError.textContent === languageFailure) setFormError('')
    setLanguage(language)
    validateLocation()
  })
})

const form = $('#date-form')
const yearInput = $('#year-input')
const monthInput = $('#month-input')
const dayInput = $('#day-input')
const hourInput = $('#hour-input')
const minuteInput = $('#minute-input')
const locationInput = $('#location-input')
const locationButton = $('#use-location')
const locationStatus = $('#location-status')
const locationError = $('#location-error')
const formError = $('#form-error')
const resultsStatus = $('#results-status')
const systemInputs = [...document.querySelectorAll('input[name="date-system"]')]
const calendarGrid = $('#calendar-grid')
const chronologyGrid = $('#chronology-grid')
const astronomyGrid = $('#astronomy-grid')
const cultureGrid = $('#culture-grid')
const fictionGrid = $('#fiction-grid')
const refreshArtwork = setupArtwork($('#motion-toggle'))
const pendingPanelRenders = new Map()
const heroDate =
  $('#hero-date')

const heroWeekday =
  $('#hero-weekday')

const heroBahrainHijri =
  $('#hero-bahrain-hijri')

const gregorianDayOfYear =
  $('#gregorian-day-of-year')

const gregorianDaysRemaining =
  $('#gregorian-days-remaining')

const gregorianLeapYear =
  $('#gregorian-leap-year')


const hijriDayOfMonth =
  $('#hijri-day-of-month')

const hijriDaysRemaining =
  $('#hijri-days-remaining')

const hijriMoonPhase =
  $('#hijri-moon-phase')


const gregorianMonthGrid =
  $('#gregorian-month-grid')

const gregorianMonthTitle =
  $('#gregorian-month-title')

const gregorianMonthSubtitle =
  $('#gregorian-month-subtitle')


const hijriMonthGrid =
  $('#hijri-month-grid')

const hijriMonthTitle =
  $('#hijri-month-title')

const hijriMonthSubtitle =
  $('#hijri-month-subtitle')
const tabs = [...document.querySelectorAll('.atlas-tab:not(:disabled)')]
const panels = [...document.querySelectorAll('.atlas-panel')]

const GREGORIAN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabiʻ I', 'Rabiʻ II', 'Jumada I', 'Jumada II',
  'Rajab', 'Shaʻban', 'Ramadan', 'Shawwal', 'Dhuʻl-Qiʻdah', 'Dhuʻl-Hijjah',
]

const WEEKDAY_SHORT = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
]

let currentIso

function selectedSystem() {
  return systemInputs.find((input) => input.checked)?.value ?? 'gregorian'
}

function gregorianMonthLength(year, month) {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  return [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]
}

function buildMonthCells({
  firstWeekday,
  daysInMonth,
  daysInPreviousMonth,
  selectedDay,
}) {

  const cells = []


  /*
    Previous month overflow.
  */

  for (
    let index = 0;
    index < firstWeekday;
    index += 1
  ) {

    cells.push({

      day:
        daysInPreviousMonth -
        firstWeekday +
        index +
        1,

      adjacent:
        'previous',

      selected:
        false,

    })

  }


  /*
    Current month.
  */

  for (
    let day = 1;
    day <= daysInMonth;
    day += 1
  ) {

    cells.push({

      day,

      adjacent:
        null,

      selected:
        day === selectedDay,

    })

  }


  /*
    Always finish a full calendar grid.

    Usually this produces either
    five or six visual rows.
  */

  const minimumCells =
    cells.length > 35
      ? 42
      : 35


  let nextDay =
    1


  while (
    cells.length <
    minimumCells
  ) {

    cells.push({

      day:
        nextDay,

      adjacent:
        'next',

      selected:
        false,

    })


    nextDay += 1

  }


  return cells
}

function renderMonthGrid(container, cells) {
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const headers = WEEKDAY_SHORT.map((day, i) =>
    `<div role="columnheader" aria-label="${weekdays[i]}" class="month-weekday${i >= 5 ? ' month-weekday--weekend' : ''}">${day}</div>`)
  const rows = []
  for (let i = 0; i < cells.length; i += 7) {
    const week = cells.slice(i, i + 7).map(({ adjacent, selected, day }, column) => {
      const classes = ['month-day', adjacent && 'month-day--adjacent', selected && 'month-day--selected',
        column >= 5 && 'month-day--weekend'].filter(Boolean).join(' ')
      const context = adjacent ? ` aria-label="${day}, ${adjacent} month"` : ''
      return `<div role="cell" class="${classes}"${selected ? ' aria-current="date"' : ''}${context}>
        <span class="month-day-number">${day}</span></div>`
    })
    rows.push(`<div class="month-row" role="row">${week.join('')}</div>`)
  }
  container.setAttribute('role', 'table')
  container.setAttribute('aria-labelledby', container.id.replace('-grid', '-title'))
  container.innerHTML = `<div class="month-row" role="row">${headers.join('')}</div>${rows.join('')}`
}

function renderGregorianMonth({
  year,
  month,
  day,
}) {

  const firstWeekday =
    createUtcDate(year, month, 1)
      .getUTCDay()


  const daysInMonth =
    gregorianMonthLength(
      year,
      month,
    )


  let previousMonth =
    month - 1


  let previousYear =
    year


  if (
    previousMonth < 1
  ) {

    previousMonth =
      12

    previousYear -=
      1

  }


  const daysInPreviousMonth =
    gregorianMonthLength(
      previousYear,
      previousMonth,
    )


  const cells =
    buildMonthCells({

      firstWeekday,

      daysInMonth,

      daysInPreviousMonth,

      selectedDay:
        day,

    })


  renderMonthGrid(
    gregorianMonthGrid,
    cells,
  )


  gregorianMonthTitle.textContent =
    `${GREGORIAN_MONTHS[
      month - 1
    ]} ${year}`


  gregorianMonthSubtitle.textContent =
    'Gregorian civil calendar'
}

function previousHijriMonth(
  year,
  month,
) {

  if (
    month === 1
  ) {

    return {
      year:
        year - 1,

      month:
        12,
    }

  }


  return {
    year,

    month:
      month - 1,
  }
}


function renderBahrainHijriMonth(
  hijri,
) {

  const {
    year,
    month,
    day,
  } =
    hijri


  /*
    Convert the first day of the selected
    Bahrain Hijri month back to Gregorian.

    We only need this to discover which
    weekday column the lunar month starts on.
  */

  const firstWeekday = new Date(getBahrainHijriMonthStart(year, month)).getUTCDay()


  const daysInMonth =
    getBahrainHijriMonthLength(
      year,
      month,
    )


  const previous =
    previousHijriMonth(
      year,
      month,
    )


  const daysInPreviousMonth =
    getBahrainHijriMonthLength(
      previous.year,
      previous.month,
    )


  const cells =
    buildMonthCells({

      firstWeekday,

      daysInMonth,

      daysInPreviousMonth,

      selectedDay:
        day,

    })


  renderMonthGrid(
    hijriMonthGrid,
    cells,
  )


hijriMonthTitle.textContent =
  `${HIJRI_MONTHS[
    month - 1
  ]} ${hijri.eraYear} ${hijri.era}`


  hijriMonthSubtitle.textContent = hijri.era === 'BH'
    ? 'Before Hijra (BH). Calculated extension before 1 AH.'
    : 'Calculated date. The official announcement may differ.'
}

function populateMonths(system, selectedMonth) {
  const names = system === 'hijri' ? HIJRI_MONTHS : GREGORIAN_MONTHS
  monthInput.innerHTML = names.map((name, index) => `<option value="${index + 1}">${name}</option>`).join('')
  monthInput.value = String(selectedMonth)
}

function populateDays(selectedDay = Number(dayInput.value)) {
  const year = Number(yearInput.value)
  const month = Number(monthInput.value)
  if (!Number.isInteger(year) || year < 1 || year > MAX_INPUT_YEAR || !month) return

  const length = selectedSystem() === 'hijri'
    ? getBahrainHijriMonthLength(year, month)
    : gregorianMonthLength(year, month)

  dayInput.innerHTML = Array.from({ length }, (_, index) => `<option value="${index + 1}">${index + 1}</option>`).join('')
  // A new month can invalidate the previous day. Require an explicit choice.
  const valid = selectedDay >= 1 && selectedDay <= length
  dayInput.value = valid ? String(selectedDay) : ''
  dayInput.setAttribute('aria-invalid', String(!valid))
  setFormError(valid ? '' : 'Choose a valid day for this month.')
  if (currentLanguage === 'ar') localizeDocument(dayInput, currentLanguage)
}

function syncPickerFromIso(isoDate, system) {
  const { year, month, day } = system === 'hijri'
    ? getBahrainHijriDate(isoDate)
    : createCanonicalDate(isoDate)
  if (year < 1 || year > MAX_INPUT_YEAR) return false

  systemInputs.find((input) => input.value === system).checked = true
  yearInput.value = year
  populateMonths(system, month)
  populateDays(day)
  if (currentLanguage === 'ar') localizeDocument(form, currentLanguage)
  interactions?.sync('system')
  return true
}

function pickerValueToIso() {
  const year = Number(yearInput.value)
  const month = Number(monthInput.value)
  const day = Number(dayInput.value)

  if (selectedSystem() === 'hijri') return bahrainHijriToIso(year, month, day)

  return [
    formatIsoYear(year),
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-')
}

function renderPanelIfNeeded(panelId) {
  const render = pendingPanelRenders.get(panelId)
  if (render) {
    const panel = document.getElementById(panelId)
    const wasOpen = panel.querySelector('details')?.open
    const focusId = panel.contains(document.activeElement) ? document.activeElement.closest('section[id]')?.id : null
    try {
      render()
      const directory = panel.querySelector('details')
      if (directory && wasOpen !== undefined) directory.open = wasOpen
      pendingPanelRenders.delete(panelId)
      if (currentLanguage === 'ar') localizeDocument(panel, currentLanguage)
      if (focusId && document.activeElement === document.body) {
        const target = document.getElementById(focusId) ?? panel
        target.tabIndex = target === panel ? 0 : -1
        target.focus({ preventScroll: true })
      }
    } catch (error) {
      console.error(error)
      panel.querySelector('[id$="-grid"]').replaceChildren()
      panel.querySelector('.count').textContent = ''
      setFormError('This section could not be calculated. Try another date.')
    }
  }
  watchDirectory(document.getElementById(panelId))
  if (panelId === 'astronomy-section') refreshArtwork($('#astronomy-section'))
}

function selectPanel(panelId, { focus = false, arrow = 0 } = {}) {
  const previous = panels.findIndex(panel => !panel.hidden)
  const next = panels.findIndex(panel => panel.id === panelId)
  if (interactions && previous === next) return
  tabs.forEach((tab) => {
    const selected = tab.dataset.panel === panelId
    tab.setAttribute('aria-selected', String(selected))
    tab.tabIndex = selected ? 0 : -1
    if (selected && focus) tab.focus()
  })

  panels.forEach((panel) => {
    panel.hidden = panel.id !== panelId
  })

  if (panelId !== 'astronomy-section') refreshArtwork(panelId === 'overview' ? $('#overview') : null)
  renderPanelIfNeeded(panelId)
  const direction = document.documentElement.dir === 'rtl' ? -1 : 1
  interactions?.slide(panels[next], arrow || direction * Math.sign(next - previous))
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectPanel(tab.dataset.panel))
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    let nextIndex = index
    const rtl = document.documentElement.dir === 'rtl'
    if (event.key === 'ArrowLeft') nextIndex = (index + (rtl ? 1 : -1) + tabs.length) % tabs.length
    if (event.key === 'ArrowRight') nextIndex = (index + (rtl ? -1 : 1) + tabs.length) % tabs.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = tabs.length - 1
    const arrow = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    selectPanel(tabs[nextIndex].dataset.panel, { focus: true, arrow })
  })
})

function formatGregorianDate(year, month, day) {
  return `${new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(createUtcDate(year, month, day))} AD`
}

function formatAstronomyEvent(date) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC', hourCycle: 'h23' }).format(date)
}

function formatUtcTime(date) {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC', hourCycle: 'h23' }).format(date)
}

function parseObserverCoordinates(value) {
  const normalized = value.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replaceAll('٫', '.').replaceAll('−', '-')
  const match = normalized.match(/^\s*([+-]?\d+(?:\.\d+)?)\s*[,،]\s*([+-]?\d+(?:\.\d+)?)\s*$/)
  if (!match) return null

  const latitude = Number(match[1])
  const longitude = Number(match[2])
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null

  return { latitude, longitude, height: 0 }
}

function setFormError(message) {
  formError.textContent = message
  formError.hidden = !message
  if (message && currentLanguage === 'ar') localizeDocument(formError, currentLanguage)
}

function validateSupportedYear() {
  const year = Number(yearInput.value)
  const valid = Number.isInteger(year) && year >= 1 && year <= MAX_INPUT_YEAR
  yearInput.setAttribute('aria-invalid', String(!valid))
  if (!valid) {
    const system = selectedSystem() === 'hijri' ? 'AH' : 'CE'
    setFormError(`${system} year must be a whole number between 1 and 9999.`)
  }
  return valid
}

function validateLocation() {
  const value = locationInput.value.trim()
  const valid = !value || Boolean(parseObserverCoordinates(value))
  locationInput.setAttribute('aria-invalid', String(!valid))
  locationError.textContent = valid ? '' : 'Enter coordinates as latitude, longitude within ±90 and ±180.'
  if (!valid && currentLanguage === 'ar') localizeDocument(locationError, 'ar')
  return valid
}

function formatNumber(value, decimals = 1) {
  return Number(value).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

function cardHeader(symbol, badge, family = '') {
  return `<div class="card-header">${symbolBadge(symbol)}<div class="card-meta"><span class="badge">${badge}</span>${family ? `<span class="family">${family}</span>` : ''}</div></div>`
}

const CALENDAR_GROUPS = [
  {
    id: 'western-solar',
    title: 'Gregorian & Western Solar',
    calendars: [
      'gregory',
      'julian-calendar',
      'international-fixed',
      'french-republican',
    ],
  },
  {
    id: 'hijri-islamic',
    title: 'Hijri / Islamic',
    calendars: [
      'islamic-bahrain',
      'islamic-umalqura',
      'islamic-civil',
    ],
    note: 'Additional regional and observational Hijri methods will be added after further research.',
  },
  {
    id: 'iranian-zoroastrian',
    title: 'Iranian & Zoroastrian',
    calendars: ['persian', 'zoroastrian'],
  },
  {
    id: 'hebrew-jewish',
    title: 'Hebrew & Jewish',
    calendars: ['hebrew'],
  },
  {
    id: 'east-asian',
    title: 'East Asian',
    calendars: ['chinese', 'dangi', 'japanese', 'roc'],
  },
  {
    id: 'indian-south-asian',
    title: 'Indian & South Asian',
    calendars: [
      'indian',
      'vikram-samvat',
      'nepali-bikram-sambat',
      'bengali',
      'tamil',
      'malayalam',
      'jain',
      'nanakshahi',
    ],
  },
  {
    id: 'buddhist-southeast-asian',
    title: 'Buddhist & Southeast Asian',
    calendars: ['buddhist', 'thai-lunar', 'burmese', 'khmer'],
  },
  {
    id: 'indonesian',
    title: 'Indonesian',
    calendars: ['balinese-pawukon', 'javanese'],
  },
  {
    id: 'christian-liturgical',
    title: 'Christian & Liturgical',
    calendars: ['coptic', 'ethiopic', 'ethioaa', 'armenian', 'bahai'],
  },
  {
    id: 'ancient-egyptian-north-african',
    title: 'Ancient Egyptian & North African',
    calendars: ['ancient-egyptian', 'berber'],
  },
  {
    id: 'mesopotamian',
    title: 'Mesopotamian',
    calendars: ['babylonian', 'assyrian'],
  },
  {
    id: 'ancient-greek',
    title: 'Ancient Greek',
    calendars: ['attic'],
  },
  {
    id: 'roman',
    title: 'Roman',
    calendars: ['roman-republican'],
  },
  {
    id: 'mesoamerican-maya',
    title: 'Mesoamerican — Maya',
    calendars: ['maya-tzolkin', 'maya-haab', 'maya-calendar-round'],
  },
  {
    id: 'mesoamerican-aztec',
    title: 'Mesoamerican — Aztec',
    calendars: ['aztec-xiuhpohualli', 'aztec-tonalpohualli'],
  },
  {
    id: 'andean',
    title: 'Andean',
    calendars: ['inca'],
  },
  {
    id: 'african-traditional',
    title: 'African Traditional',
    calendars: ['igbo'],
  },
  {
    id: 'alternative-modern',
    title: 'Alternative / Modern',
    calendars: ['discordian'],
  },
]

const CALENDAR_METHODS = {
  gregory: 'Standard',
  'julian-calendar': 'Standard',
  'international-fixed': 'Modern proposal',
  'french-republican': 'Reconstruction',
  'islamic-bahrain': 'Calculated model',
  'islamic-umalqura': 'Calculated calendar',
  'islamic-civil': 'Tabular',
  persian: 'Standard conversion',
  zoroastrian: 'Calculated variant',
  hebrew: 'Standard conversion',
  chinese: 'Standard conversion',
  dangi: 'Standard conversion',
  japanese: 'Era calendar',
  roc: 'Era calendar',
  indian: 'Civil calendar',
  'vikram-samvat': 'Reference variant',
  'nepali-bikram-sambat': 'Published conversion',
  bengali: 'Civil calendar',
  tamil: 'Calculated reference',
  malayalam: 'Calculated reference',
  jain: 'Reference variant',
  nanakshahi: 'Calculated calendar',
  buddhist: 'Era calendar',
  'thai-lunar': 'Calculated reference',
  burmese: 'Calculated reference',
  khmer: 'Calculated reference',
  'balinese-pawukon': 'Cycle',
  javanese: 'Tabular cycle',
  coptic: 'Standard conversion',
  ethiopic: 'Standard conversion',
  ethioaa: 'Era calendar',
  armenian: 'Calculated calendar',
  bahai: 'Calculated calendar',
  'ancient-egyptian': 'Reconstruction',
  berber: 'Proleptic reference',
  babylonian: 'Reconstruction',
  assyrian: 'Modern calendar',
  attic: 'Reconstruction',
  'roman-republican': 'Reconstruction',
  'maya-tzolkin': 'Cycle',
  'maya-haab': 'Cycle',
  'maya-calendar-round': 'Cycle',
  'aztec-xiuhpohualli': 'Reference alignment',
  'aztec-tonalpohualli': 'Correlation',
  inca: 'Seasonal reference',
  igbo: 'Anchored cycle',
  discordian: 'Alternative calendar',
}

const CALENDAR_GROUP_SYMBOLS = {
  'western-solar': 'gregory',
  'hijri-islamic': 'islamic-bahrain',
  'iranian-zoroastrian': 'zoroastrian',
  'hebrew-jewish': 'hebrew',
  'east-asian': 'chinese',
  'indian-south-asian': 'indian',
  'buddhist-southeast-asian': 'buddhist',
  indonesian: 'javanese',
  'christian-liturgical': 'ethiopic',
  'ancient-egyptian-north-african': 'ancient-egyptian',
  mesopotamian: 'babylonian',
  'ancient-greek': 'attic',
  roman: 'roman-republican',
  'mesoamerican-maya': 'maya-calendar-round',
  'mesoamerican-aztec': 'aztec-tonalpohualli',
  andean: 'inca',
  'african-traditional': 'igbo',
  'alternative-modern': 'discordian',
}

const CHRONOLOGY_GROUP_SYMBOLS = {
  iso: 'iso-week-date',
  'astronomical-day-counts': 'julian-day',
  'mathematical-day-counts': 'rata-die',
  computing: 'unix-time',
  navigation: 'gps-week',
  'roman-era': 'roman-auc',
  byzantine: 'byzantine-am',
  hellenistic: 'seleucid-era',
  'ancient-greek': 'olympiad-dating',
  'amazigh-era': 'amazigh-era',
  'human-era': 'holocene',
  maya: 'maya-long-count',
  'historical-era-systems': 'alexandrian-era',
}

const FICTION_GROUP_META = {
  'Star Trek': { id: 'star-trek', symbol: 'star-trek-tng' },
  'Tolkien / Middle-earth': { id: 'middle-earth', symbol: 'tolkien-stewards' },
  'The Elder Scrolls': { id: 'elder-scrolls', symbol: 'elder-scrolls-calendar' },
  'Warhammer 40,000': { id: 'warhammer-40000', symbol: 'warhammer-40k-imperial' },
  'Star Wars': { id: 'star-wars', symbol: 'star-wars-bby-aby' },
  'NINXA Impratoria': { id: 'ninxa', symbol: 'ninxa-ahdm' },
  'Battlestar Galactica': { id: 'battlestar-galactica', symbol: 'bsg-caprican' },
  'Warhammer Fantasy': { id: 'warhammer-fantasy', symbol: 'whf-imperial' },
  Warcraft: { id: 'warcraft', symbol: 'warcraft-adp' },
  'Final Fantasy XIV': { id: 'final-fantasy-xiv', symbol: 'ffxiv-eorzean' },
  'The Witcher': { id: 'witcher', symbol: 'witcher-shortcut' },
  'Dragon Age': { id: 'dragon-age', symbol: 'dragon-age-chantry' },
  'A Song of Ice and Fire / Game of Thrones': { id: 'asoiaf', symbol: 'asoiaf-westerosi' },
  'EVE Online': { id: 'eve-online', symbol: 'eve-yc' },
}

const TRADITION_GROUP_META = {
  'Western Astrology': { id: 'western-astrology', symbol: 'Western Tropical Zodiac' },
  'Sidereal / Vedic': { id: 'sidereal-vedic', symbol: 'Nakshatra — 27 Lunar Mansions' },
  'Arabic Astronomical Tradition': { id: 'arabic-astronomical', symbol: 'Manāzil al-Qamar' },
  'Chinese Zodiac & Sexagenary Cycle': { id: 'chinese-zodiac', symbol: 'Chinese Zodiac Animal' },
  'Four Pillars / BaZi': { id: 'four-pillars', symbol: 'Year Pillar' },
  'Maya Cultural Cycle': { id: 'maya-cultural-cycle', symbol: 'Calendar Round Association' },
  'Aztec Tradition': { id: 'aztec-tradition', symbol: 'Tonalpohualli Day Sign' },
  'Seasonal / European Folk Systems': { id: 'seasonal-european', symbol: 'Wheel of the Year' },
  'Celtic / Tree Systems': { id: 'celtic-tree', symbol: 'Celtic Tree Calendar / Tree Zodiac' },
  'Planetary Traditions': { id: 'planetary-traditions', symbol: 'Day Planet' },
  Numerological: { id: 'numerological', symbol: 'Digital Root of Date' },
}

function calendarValue(result) {
  if (result.id === 'ethiopic' || result.id === 'ethioaa') {
    return result.formatted.replace('ERA0', 'Amete Alem').replace('ERA1', 'Amete Mihret')
  }
  if (result.id === 'bengali' && result.status !== 'ok') return 'Outside the supported civil calendar'
  return result.formatted
}

function renderCalendars(results) {
  const resultsById = new Map(results.map((result) => [result.id, result]))

  const populatedGroups = CALENDAR_GROUPS
    .map((group) => ({
      ...group,
      results: group.calendars.map((id) => resultsById.get(id)).filter(Boolean),
    }))
    .filter((group) => group.results.length)

  calendarGrid.innerHTML = `
    <details class="group-directory" ${matchMedia('(min-width: 761px)').matches ? 'open' : ''}>
      <summary>Calendar groups</summary>
      <nav class="calendar-family-index" aria-label="Calendar groups">
      ${populatedGroups.map((group) => `
        <a href="#calendar-family-${group.id}">
          <span aria-hidden="true">${getSymbol('calendar', CALENDAR_GROUP_SYMBOLS[group.id])}</span><b>${group.title}</b>
        </a>
      `).join('')}
      </nav>
    </details>
  ` + populatedGroups
    .map((group) => {
      const calendars = group.results

      return `
      <section id="calendar-family-${group.id}" class="calendar-family" aria-labelledby="calendar-family-${group.id}-title">
        <div class="calendar-family-heading">
          <h3 id="calendar-family-${group.id}-title">${group.title}</h3>
          <span>${calendars.length} ${calendars.length === 1 ? 'system' : 'systems'}</span>
        </div>
        <div class="calendar-family-grid">
          ${calendars.map((result) => `
            <article class="result-card calendar-card calendar-result-card ${result.id === 'islamic-bahrain' ? 'calendar-card--featured' : ''} ${result.status !== 'ok' ? 'calendar-card--disabled' : ''}">
              <span class="calendar-card-symbol" aria-hidden="true">${getSymbol('calendar', result.id)}</span>
              <div class="calendar-card-content">
                <span class="calendar-method">${result.status === 'ok' ? (CALENDAR_METHODS[result.id] ?? 'Calculated') : 'Unavailable'}</span>
                <h4>${result.name}</h4>
                <p class="converted-date" data-system="${result.id}">${calendarValue(result)}</p>
                <p class="card-description">${result.id === 'bengali' && result.status !== 'ok'
                  ? 'The Atlas supports the Bangladesh civil calendar from 14 April 1995. Earlier regional rules varied.'
                  : result.description}</p>
              </div>
            </article>
          `).join('')}
        </div>
        ${group.note ? `<p class="calendar-family-note">${group.note}</p>` : ''}
      </section>
    `
    })
    .join('')

  const visibleCount = CALENDAR_GROUPS.reduce(
    (total, group) => total + group.calendars.filter((id) => resultsById.has(id)).length,
    0,
  )
  $('#calendar-count').textContent = `${visibleCount} systems`
}

function unavailableCalendar(id, name, family, description, error) {
  return {
    id,
    name,
    family,
    description: error?.message === 'Before the supported era' ? error.message : description,
    formatted: 'Unavailable for this date',
    status: 'unsupported',
    error: error instanceof Error ? error.message : String(error),
  }
}

function renderChronologies(results, facts) {
  const chronologyResults = [
    ...results,
    {
      id: 'julian-day', badge: 'DAY COUNT', family: 'Astronomical', name: 'Julian Day',
      value: facts.julianDay.toFixed(1), meta: 'Continuous astronomical day count',
      description: 'Julian date at 00:00 UTC.',
    },
    {
      id: 'modified-julian-day', badge: 'DAY COUNT', family: 'Scientific', name: 'Modified Julian Day',
      value: facts.modifiedJulianDay.toFixed(1), meta: 'Julian Day − 2,400,000.5',
      description: 'Julian date at 00:00 UTC minus 2,400,000.5.',
    },
  ]
  const resultsById = new Map(chronologyResults.map((result) => [result.id, result]))
  const groups = [
    ['iso', 'ISO', ['iso-week-date', 'iso-ordinal-date']],
    ['astronomical-day-counts', 'Astronomical Day Counts', ['julian-day', 'modified-julian-day']],
    ['mathematical-day-counts', 'Mathematical / Computational Day Counts', ['rata-die', 'lilian-day']],
    ['computing', 'Computing', ['unix-time', 'unix-day-number']],
    ['navigation', 'Navigation & Satellite', ['gps-week', 'gps-day']],
    ['roman-era', 'Roman Era Dating', ['roman-auc']],
    ['byzantine', 'Byzantine', ['byzantine-am']],
    ['hellenistic', 'Hellenistic', ['seleucid-era']],
    ['ancient-greek', 'Ancient Greek', ['olympiad-dating']],
    ['amazigh-era', 'North African / Amazigh', ['amazigh-era']],
    ['human-era', 'Human-Era Systems', ['holocene']],
    ['maya', 'Maya', ['maya-long-count']],
    [
      'historical-era-systems',
      'Historical Era Systems',
      [
        'alexandrian-era',
        'indiction-cycle',
        'era-of-martyrs',
        'spanish-era',
      ],
    ],
  ]

  const populatedGroups = groups.map(([id, title, resultIds]) => ({
    id,
    title,
    results: resultIds.map((resultId) => resultsById.get(resultId)).filter(Boolean),
  })).filter((group) => group.results.length)

  chronologyGrid.innerHTML = `
    <details class="group-directory" ${matchMedia('(min-width: 761px)').matches ? 'open' : ''}>
      <summary>Chronology groups</summary>
      <nav class="calendar-family-index chronology-family-index" aria-label="Chronology groups">
      ${populatedGroups.map((group) => `
        <a href="#chronology-family-${group.id}">
          <span aria-hidden="true">${getSymbol('chronology', CHRONOLOGY_GROUP_SYMBOLS[group.id])}</span><b>${group.title}</b>
        </a>
      `).join('')}
      </nav>
    </details>
  ` + populatedGroups.map(({ id, title, results: groupResults }) => {
    return `
      <section id="chronology-family-${id}" class="calendar-family" aria-labelledby="chronology-family-${id}-title">
        <div class="calendar-family-heading">
          <h3 id="chronology-family-${id}-title">${title}</h3>
          <span>${groupResults.length} ${groupResults.length === 1 ? 'system' : 'systems'}</span>
        </div>
        <div class="calendar-family-grid">
          ${groupResults.map((result) => `
            <article class="result-card calendar-card calendar-result-card chronology-card">
              <span class="calendar-card-symbol" aria-hidden="true">${getSymbol('chronology', result.id)}</span>
              <div class="calendar-card-content">
                <h4>${result.name}</h4>
                <p class="converted-date" data-system="${result.id}">${result.value}</p>
                <p class="card-description">${result.description}</p>
              </div>
            </article>
          `).join('')}
        </div>
      </section>
    `
  }).join('')
  const visibleCount = populatedGroups.reduce(
    (total, group) => total + group.results.length,
    0,
  )
  $('#chronology-count').textContent = `${visibleCount} systems`
}

function signedDegrees(value, decimals = 2) {
  return `${value >= 0 ? '+' : '−'}${formatNumber(Math.abs(value), decimals)}°`
}

function skyMetric(label, value, detail = '', symbol = '') {
  return `
    <div class="sky-metric">
      ${symbol ? `<span class="sky-metric-symbol" aria-hidden="true">${symbol}</span>` : ''}
      <div><span>${label}</span><strong>${value}</strong>${detail ? `<small>${detail}</small>` : ''}</div>
    </div>
  `
}

function skyGroup({ id, title, description, symbol, metrics, visual = '', wide = false }) {
  const titleSymbol = ['moon', 'sun', 'planets', 'earth-time', 'seasons'].includes(id) ? '' : `<span class="sky-title-symbol" aria-hidden="true">${symbol}</span>`
  return `
    <article class="sky-group ${wide ? 'sky-group--wide' : ''}" data-sky-group="${id}">
      <header><div class="sky-group-title">${titleSymbol}<h3>${title}</h3></div><p>${description}</p></header>
      <div class="sky-metrics">${metrics.join('')}</div>
      ${visual}
    </article>
  `
}

function renderAstronomy(data) {
  const locationContext = data.observer
    ? ` Observer coordinates: ${formatNumber(data.observer.latitude, 4)}°, ${formatNumber(data.observer.longitude, 4)}°.`
    : ''
  $('#astronomy-note').textContent = `Geocentric calculations evaluated at ${data.calculationTime}.${locationContext} Ecliptic coordinates use the ecliptic of date. J2000 directions are converted to B1875 for constellation lookup.`

  const event = (value) => value ? formatAstronomyEvent(value) : 'Unavailable'
  // Round first so the displayed angle stays within [0, 360).
  const longitude = degrees => formatNumber(Math.round(degrees * 100) % 36000 / 100, 2)
  const moonMetrics = [
    skyMetric('Moon Phase', data.moonPhase.name, '', getSymbol('astronomy', 'Moon Phase')),
    skyMetric('Moon Illumination', `${formatNumber(data.moonPhase.illumination, 1)}%`, 'Visible disc', getSymbol('astronomy', 'Moon Illumination')),
    skyMetric('Moon Age', `${formatNumber(data.moonPhase.ageDays, 2)} days`, 'Since previous new moon', getSymbol('astronomy', 'Moon Age')),
    skyMetric('Moon–Sun Longitude Difference', `${longitude(data.moonPhase.angle)}°`, 'Ecliptic phase cycle', getSymbol('astronomy', 'Moon Phase Angle')),
    skyMetric('Earth–Moon Distance', `${formatNumber(data.moonPhase.distanceKm, 0)} km`, 'Geocentric', getSymbol('astronomy', 'Earth–Moon Distance')),
    skyMetric('Moon Ecliptic Longitude', `${longitude(data.moonPosition.longitude)}°`, '', getSymbol('astronomy', 'Moon Ecliptic Longitude')),
    skyMetric('Moon Ecliptic Latitude', signedDegrees(data.moonPosition.latitude), '', getSymbol('astronomy', 'Moon Ecliptic Latitude')),
    skyMetric('Moon Declination', signedDegrees(data.moonPhase.declination), 'J2000 equatorial', getSymbol('astronomy', 'Moon Declination')),
    skyMetric('Moon Astronomical Constellation', data.moonPhase.constellation, 'IAU boundary', getSymbol('astronomy', 'Moon Astronomical Constellation')),
  ]

  const sunMetrics = [
    skyMetric('Sun Ecliptic Longitude', `${longitude(data.sunPosition.longitude)}°`, '', 'λ'),
    skyMetric('Sun Ecliptic Latitude', signedDegrees(data.sunPosition.latitude, 4), '', 'β'),
    skyMetric('Solar Declination', signedDegrees(data.sunPosition.declination), 'J2000 equatorial', 'δ'),
    skyMetric('Earth–Sun Distance', `${formatNumber(data.sunPosition.distanceAu, 6)} AU`, `${formatNumber(data.sunPosition.distanceAu * 149597870.7, 0)} km`, '↔'),
    skyMetric('Sun Astronomical Constellation', data.sunPosition.constellation, 'IAU boundary', '✦'),
  ]

  const planetMetrics = data.planets.map((planet) => skyMetric(
    planet.name,
    `${planet.constellation}<br>${longitude(planet.longitude)}°`,
    `${formatNumber(planet.distanceAu, 3)} AU<br>magnitude ${formatNumber(planet.magnitude, 2)}`,
    getSymbol('astronomy', planet.name),
  ))

  const earthMetrics = [
    skyMetric('Greenwich Sidereal Time', `${formatNumber(data.siderealTime, 4)} h`, 'At calculation instant', getSymbol('astronomy', 'Greenwich sidereal time')),
    skyMetric('Julian Astronomical Instant', `JD ${formatNumber(data.julianInstant, 5)}`, data.calculationTime, 'JD'),
    skyMetric('Solar Longitude', `${longitude(data.sunPosition.longitude)}°`, 'Apparent geocentric', 'λ'),
    skyMetric('Seasonal Position Through Earth’s Orbit', `${formatNumber(data.orbitalProgress, 2)}%`, 'Measured from March equinox', '⊕'),
  ]

  const seasonMetrics = [
    skyMetric('Northern Hemisphere Season', data.seasons.northern, '', 'N'),
    skyMetric('Southern Hemisphere Season', data.seasons.southern, '', 'S'),
    skyMetric('March Equinox', event(data.seasons.marchEquinox), 'UTC', getSymbol('astronomy', 'March Equinox')),
    skyMetric('June Solstice', event(data.seasons.juneSolstice), 'UTC', getSymbol('astronomy', 'June Solstice')),
    skyMetric('September Equinox', event(data.seasons.septemberEquinox), 'UTC', getSymbol('astronomy', 'September Equinox')),
    skyMetric('December Solstice', event(data.seasons.decemberSolstice), 'UTC', getSymbol('astronomy', 'December Solstice')),
    skyMetric('Nearest Equinox', data.seasons.nearestEquinox.name, event(data.seasons.nearestEquinox.date), '◇'),
    skyMetric('Nearest Solstice', data.seasons.nearestSolstice.name, event(data.seasons.nearestSolstice.date), '☉'),
  ]

  astronomyGrid.innerHTML = [
    skyGroup({ id: 'moon', title: 'Moon', description: 'Phase, illumination and geocentric position at the selected instant.', symbol: getSymbol('astronomy', 'Moon'), metrics: moonMetrics, visual: '<div class="sky-moon-stage" data-sky-moon aria-hidden="true"></div>', wide: true }),
    skyGroup({ id: 'sun', title: 'Sun', description: 'Apparent solar position and Earth–Sun geometry at the selected instant.', symbol: getSymbol('astronomy', 'Sun'), metrics: sunMetrics, visual: '<div class="sky-sun-stage" data-sky-sun aria-hidden="true"></div>', wide: true }),
    skyGroup({ id: 'planets', title: 'Planets', description: 'Geocentric position, constellation, distance and brightness.', symbol: getSymbol('astronomy', 'Planets'), metrics: planetMetrics, wide: true }),
    skyGroup({ id: 'earth-time', title: 'Earth & Time', description: 'Astronomical time and Earth’s progress through the seasonal year.', symbol: getSymbol('astronomy', 'Earth & Time'), metrics: earthMetrics, visual: '<div class="sky-earth-stage" data-sky-earth aria-hidden="true"></div>', wide: true }),
    skyGroup({ id: 'seasons', title: 'Seasons', description: 'Hemisphere seasons and the year’s equinoxes and solstices.', symbol: getSymbol('astronomy', 'Seasons'), metrics: seasonMetrics, visual: '<div class="sky-seasons-stage" data-sky-seasons aria-hidden="true"></div>', wide: true }),
  ].join('')

}

function cultureCard({ kind, name, value, meta = '', description, symbol, pending = false }) {
  const textValue = String(value).replace(/[☀-♧]/gu, '$&\uFE0E')
  const resolvedSymbol = getSymbol('culture', name, textValue)
  const cardSymbol = resolvedSymbol.includes('tradition-symbol-svg') ? resolvedSymbol : (symbol ?? resolvedSymbol)
  return `
    <article class="result-card calendar-card tradition-card ${pending ? 'tradition-card--pending' : ''}">
      <div class="calendar-card-content">
        <span class="tradition-kind">${kind}</span>
        <h4>${name}</h4>
        <strong class="culture-value">${textValue}</strong>
        <p class="tradition-meta">${meta || '&nbsp;'}</p>
        <p class="card-description">${description}</p>
      </div>
      <span class="calendar-card-symbol" aria-hidden="true">${cardSymbol}</span>
    </article>
  `
}

function traditionGroup({ id, title, classification, cards, note = '' }) {
  return `
    <section id="tradition-family-${id}" class="calendar-family tradition-family" aria-labelledby="tradition-family-${id}-title">
      <div class="calendar-family-heading tradition-family-heading">
        <h3 id="tradition-family-${id}-title">${title}</h3>
        <span>${classification}</span>
      </div>
      <div class="calendar-family-grid">${cards.map(cultureCard).join('')}</div>
      ${note ? `<p class="calendar-family-note">${note}</p>` : ''}
    </section>
  `
}

function renderCulture(data, julianDay) {
  const unavailable = 'Unavailable for this date'
  const chinese = data.chinese
  const cycles = data.chineseCycles
  const ruler = data.planetaryRuler
  const mansion = data.arabicMansion
  const sidereal = data.sidereal
  const seasonal = data.seasonal
  const numerology = data.numerology
  const hourPillar = data.hourPillar
  const planetaryHour = data.planetaryHour
  const missingWindow = data.solarIntervalUnavailable
  const tonalpohualli = getTonalpohualliData(julianDay)

  const groups = [
    {
      title: 'Western Astrology', classification: 'ASTROLOGICAL',
      cards: [
        { kind: 'ASTROLOGICAL', name: 'Western Tropical Zodiac', value: data.westernZodiac.formatted, meta: `${formatNumber(data.westernZodiac.degree, 2)}° into sign`, description: 'Sun sign in the tropical zodiac, measured from the March equinox.' },
        { kind: 'ASTROLOGICAL', name: 'Moon Tropical Zodiac', value: data.moonZodiac.formatted, meta: `${formatNumber(data.moonZodiac.degree, 2)}° into sign`, description: 'Moon sign in the tropical zodiac at the calculation instant.' },
        { kind: 'ASTROLOGICAL', name: 'Zodiac Degree', value: `${formatNumber(data.westernZodiac.degree, 2)}° ${data.westernZodiac.name}`, meta: `${formatNumber(data.westernZodiac.longitude, 2)}° tropical longitude`, description: 'The Sun’s degree within its current tropical zodiac sign.', symbol: '°' },
        { kind: 'HISTORICAL ASTROLOGY', name: 'Planetary Weekday Ruler', value: ruler ? `${ruler.symbol} ${ruler.body}` : unavailable, meta: heroWeekday.textContent, description: 'Classical planet traditionally assigned to this weekday.' },
      ],
    },
    {
      title: 'Sidereal / Vedic', classification: 'ASTROLOGICAL',
      cards: [
        { kind: 'SIDEREAL ASTROLOGY', name: 'Sidereal Zodiac', value: `${sidereal.sun.symbol} ${sidereal.sun.name}`, meta: `Approx. Lahiri ayanāṃśa ${formatNumber(sidereal.ayanamsha, 2)}°`, description: 'Sun sign after applying an approximate Lahiri sidereal offset.' },
        { kind: 'VEDIC ASTROLOGY', name: 'Vedic Rāśi', value: `${sidereal.sun.name} (Sun)`, meta: `${formatNumber(sidereal.sun.degree, 2)}° into rāśi`, description: 'Solar rāśi shown using the same stated sidereal reference.' },
        { kind: 'VEDIC ASTROLOGY', name: 'Nakshatra — 27 Lunar Mansions', value: `${sidereal.nakshatraIndex}. ${sidereal.nakshatra}`, meta: 'Moon-based · 27 equal sectors', description: 'Lunar mansion calculated from the sidereal longitude of the Moon.', symbol: '✦' },
        { kind: 'VEDIC ASTROLOGY', name: 'Nakshatra Pada', value: `Pada ${sidereal.pada}`, meta: `Within ${sidereal.nakshatra}`, description: 'Quarter division of the current nakshatra.', symbol: '¼' },
        { kind: 'VEDIC ASTROLOGY', name: 'Vedic Moon Sign', value: `${sidereal.moon.symbol} ${sidereal.moon.name}`, meta: `${formatNumber(sidereal.moon.degree, 2)}° into rāśi`, description: 'Moon rāśi calculated with the stated approximate sidereal offset.' },
      ],
    },
    {
      title: 'Arabic Astronomical Tradition', classification: 'HISTORICAL ASTRONOMICAL TRADITION',
      cards: [
        { kind: 'CALCULATED HISTORICAL TRADITION', name: 'Manāzil al-Qamar', value: `${mansion.number}. ${mansion.name}`, meta: `${formatNumber(mansion.longitudeWithin, 2)}° into equal sector`, description: 'Calculated mansion for this date using an equal-sector approximation; historical observation used stellar markers.', symbol: '☾' },
        { kind: 'HISTORICAL ASSOCIATION', name: 'Traditional Arabic Star Association', value: mansion.stars, meta: mansion.name, description: 'Representative stars historically associated with the selected mansion.', symbol: '✧' },
      ],
    },
    {
      title: 'Chinese Zodiac & Sexagenary Cycle', classification: 'TRADITIONAL CALENDRICAL',
      cards: [
        { kind: 'TRADITIONAL', name: 'Chinese Zodiac Animal', value: chinese?.animal ?? unavailable, meta: chinese?.yearName ?? '', description: 'Animal associated with the year’s Earthly Branch.', symbol: '生肖' },
        { kind: 'TRADITIONAL', name: 'Chinese Element', value: chinese?.element ?? unavailable, meta: chinese?.yearName ?? '', description: 'Five-phase element associated with the year’s Heavenly Stem.', symbol: '五' },
        { kind: 'TRADITIONAL', name: 'Yin / Yang', value: chinese?.polarity ?? unavailable, meta: chinese?.yearName ?? '', description: 'Polarity associated with the year’s Heavenly Stem.', symbol: '☯' },
        { kind: 'SEXAGENARY CYCLE', name: 'Chinese Sexagenary Year', value: cycles?.year.formatted ?? chinese?.yearName ?? unavailable, meta: '60-term cycle', description: 'Heavenly Stem and Earthly Branch combination for the year.', symbol: '年' },
        { kind: 'SEXAGENARY CYCLE', name: 'Chinese Sexagenary Month', value: cycles?.month.formatted ?? unavailable, meta: 'Solar-term month approximation', description: 'Month pillar estimated from the Sun’s longitude and year stem.', symbol: '月' },
        { kind: 'SEXAGENARY CYCLE', name: 'Chinese Sexagenary Day', value: cycles?.day.formatted ?? unavailable, meta: 'Continuous 60-day cycle', description: 'Stem-branch day calculated from the Julian day number.', symbol: '日' },
        { kind: 'TRADITIONAL', name: 'Heavenly Stem', value: cycles?.year.stem ?? unavailable, meta: 'Year stem', description: 'The ten-part celestial component of the sexagenary year.', symbol: '干' },
        { kind: 'TRADITIONAL', name: 'Earthly Branch', value: cycles?.year.branch ?? unavailable, meta: 'Year branch', description: 'The twelve-part terrestrial component of the sexagenary year.', symbol: '支' },
      ],
    },
    {
      title: 'Four Pillars / BaZi', classification: 'ASTROLOGICAL',
      cards: [
        { kind: 'BAZI', name: 'Year Pillar', value: cycles?.year.formatted ?? unavailable, description: 'Year stem and branch used in Four Pillars practice.', symbol: '年' },
        { kind: 'BAZI', name: 'Month Pillar', value: cycles?.month.formatted ?? unavailable, meta: 'Solar-term approximation', description: 'Month stem and branch based on the seasonal solar sector.', symbol: '月' },
        { kind: 'BAZI', name: 'Day Pillar', value: cycles?.day.formatted ?? unavailable, description: 'Day stem and branch in the continuous sexagenary cycle.', symbol: '日' },
        { kind: hourPillar ? 'BAZI' : 'INPUT REQUIRED', name: 'Hour Pillar', value: hourPillar?.formatted ?? 'Time required', meta: hourPillar ? `${hourPillar.time} entered time · civil-day convention` : 'Enter an hour above', description: hourPillar ? 'Hour stem and branch calculated from the day stem and traditional two-hour branch.' : 'The hour pillar cannot be calculated from a date alone.', symbol: '時', pending: !hourPillar },
      ],
    },
    {
      title: 'Maya Cultural Cycle', classification: 'HISTORICAL CALENDRICAL',
      cards: [
        { kind: 'RITUAL CYCLE', name: 'Tzolkʼin Day Number', value: data.maya.tzolkin.number, meta: '13-number cycle', description: 'Number paired with the current Tzolkʼin day name.', symbol: '13' },
        { kind: 'RITUAL CYCLE', name: 'Tzolkʼin Day Name', value: data.maya.tzolkin.name, meta: '20 day names', description: 'Named position in the traditional 260-day ritual cycle.', symbol: '◆' },
        { kind: 'SOLAR CYCLE', name: 'Haabʼ Position', value: data.maya.haab.formatted, meta: '365-day cycle', description: 'Position within the eighteen months and Wayebʼ period.', symbol: '⊙' },
        { kind: 'COMBINED CYCLE', name: 'Calendar Round Association', value: data.maya.calendarRound, meta: 'Tzolkʼin + Haabʼ', description: 'Combined ritual and solar date recurring every 52 Haabʼ years.', symbol: '◎' },
      ],
    },
    {
      title: 'Aztec Tradition', classification: 'HISTORICAL CALENDRICAL',
      cards: [
        { kind: 'CALCULATED CORRELATION', name: 'Tonalpohualli Day Number', value: tonalpohualli.number, meta: 'Caso–Nicholson correlation', description: 'The numeral in the repeating sequence from 1 through 13.', symbol: '13' },
        { kind: 'CALCULATED CORRELATION', name: 'Tonalpohualli Day Sign', value: tonalpohualli.sign, meta: 'Caso–Nicholson correlation', description: 'The current sign in the repeating sequence of twenty named day signs.', symbol: '◇' },
        { kind: 'CALCULATED CORRELATION', name: 'Associated Trecena', value: tonalpohualli.trecena, meta: 'Caso–Nicholson correlation', description: 'The current thirteen-day period, named for its opening 1-day sign.', symbol: 'ⅩⅢ' },
      ],
    },
    {
      title: 'Seasonal / European Folk Systems', classification: 'FOLKLORIC / MODERN',
      cards: [
        { kind: 'MODERN PAGAN', name: 'Wheel of the Year', value: seasonal.wheel, meta: 'Approximate civil-date sectors', description: 'Fixed conventional dates. Sky shows the calculated seasonal events.', symbol: '◉' },
        { kind: 'SEASONAL TRADITION', name: 'Seasonal Festivals', value: seasonal.currentFestival, meta: `Next: ${seasonal.nextFestival}`, description: 'Nearest preceding festival in the selected modern framework.', symbol: '✹' },
        { kind: 'HISTORICAL / SEASONAL', name: 'Quarter Days', value: seasonal.quarterDays, description: 'Equinox and solstice anchors; historical civil observances varied.', symbol: '✚' },
        { kind: 'FOLKLORIC / MODERN', name: 'Cross-Quarter Days', value: seasonal.crossQuarterDays, description: 'Mid-season festival names commonly used in modern practice.', symbol: '✧' },
      ],
    },
    {
      title: 'Celtic / Tree Systems', classification: 'MODERN / POPULAR TRADITION',
      note: 'The claimed ancient origin of modern tree-zodiac mappings is not historically established.',
      cards: [
        { kind: 'MODERN / POPULAR', name: 'Celtic Tree Calendar / Tree Zodiac', value: data.celticTree.tree, meta: `${data.celticTree.ogham} · modern fixed-date mapping`, description: 'Tree sign for the selected month and day using a stated modern popular mapping.', symbol: '♧' },
      ],
    },
    {
      title: 'Planetary Traditions', classification: 'ASTROLOGICAL / HISTORICAL',
      cards: [
        { kind: 'HISTORICAL ASTROLOGY', name: 'Day Planet', value: ruler ? `${ruler.symbol} ${ruler.body}` : unavailable, meta: heroWeekday.textContent, description: 'Planet traditionally governing the weekday.' },
        {
          kind: planetaryHour ? 'HISTORICAL ASTROLOGY' : missingWindow ? 'Unavailable' : 'INPUT REQUIRED',
          name: 'Traditional Planetary Hour',
          value: planetaryHour ? `${planetaryHour.symbol} ${planetaryHour.body}`
            : missingWindow ? 'No local solar interval' : 'Time and coordinates required',
          meta: planetaryHour
            ? `${planetaryHour.period === 'day' ? 'Day' : 'Night'} hour ${planetaryHour.number} · ${formatUtcTime(planetaryHour.start)}–${formatUtcTime(planetaryHour.end)} UTC`
            : missingWindow ? 'No usable sunrise and sunset near this time.' : 'Enter time plus latitude, longitude',
          description: planetaryHour
            ? 'One twelfth of the local day or night. The last sunrise sets the weekday using local mean solar time.'
            : 'Planetary hours depend on local sunrise, sunset and clock time.',
          symbol: '◷', pending: !planetaryHour,
        },
        { kind: 'HISTORICAL ASTROLOGY', name: 'Classical Planet Association', value: ruler ? `${ruler.body} — ${data.classicalPlanetAssociation}` : unavailable, description: 'Condensed traditional association; meanings vary across sources.' },
      ],
    },
    {
      title: 'Numerological', classification: 'MODERN ESOTERIC',
      cards: [
        { kind: 'NUMEROLOGICAL', name: 'Digital Root of Date', value: numerology.digitalRoot, meta: 'Repeated digit sum', description: 'All digits of the selected date reduced to a single digit.', symbol: '#' },
        { kind: 'NUMEROLOGICAL', name: 'Date Number', value: numerology.dateNumber, meta: 'Unreduced digit sum', description: 'Sum of the digits in the selected Gregorian date.', symbol: 'Σ' },
        { kind: 'NUMEROLOGICAL', name: 'Life-Path-Style Calculation', value: numerology.lifePath, meta: 'Selected date treated as birth date', description: 'Date digits reduced while retaining the commonly used master numbers 11, 22 and 33.', symbol: '∞' },
      ],
    },
  ]

  const indexedGroups = groups.map((group) => ({
    ...group,
    ...TRADITION_GROUP_META[group.title],
  }))

  cultureGrid.innerHTML = `
    <details class="group-directory" ${matchMedia('(min-width: 761px)').matches ? 'open' : ''}>
      <summary>Tradition groups</summary>
      <nav class="calendar-family-index tradition-family-index" aria-label="Tradition groups">
      ${indexedGroups.map(({ title, id, symbol }) => `
        <a href="#tradition-family-${id}">
          <span aria-hidden="true">${getSymbol('culture', symbol)}</span><b>${title}</b>
        </a>
      `).join('')}
      </nav>
    </details>
    ${indexedGroups.map(traditionGroup).join('')}`

  const cardCount = groups.reduce((total, group) => total + group.cards.length, 0)
  $('#culture-count').textContent = `${groups.length} groups · ${cardCount} entries`
}

function fictionCard(result) {
  const continuity = [result.family, result.continuity]
    .filter(Boolean)
    .map((label) => `<span>${label}</span>`)
    .join(' · ')
  const resolvedSymbol = getSymbol('fiction', result.id)
  // Use the registry's U+2163 without font-dependent negative tracking.
  const cardSymbol = result.id === 'elder-scrolls-era'
    ? `<span class="fiction-era-number" dir="ltr">${result.symbol}</span>`
    : resolvedSymbol.includes('fiction-symbol-svg') ? resolvedSymbol : (result.symbol ?? resolvedSymbol)
  return `
    <article class="result-card calendar-card fiction-card">
      <div class="calendar-card-content">
        ${continuity ? `<span class="fiction-family">${continuity}</span>` : ''}
        <h4>${result.name}</h4>
        <strong class="fiction-value">${String(result.value).replace('\n', '<br>')}</strong>
        <p class="fiction-description">${result.description.replace('the approved ', 'the ')}</p>
        <div class="fiction-provenance">
          <span>${result.statusLabels.join(' · ')}</span>
          ${result.secondary ? `<small>${result.secondary.replace('Approved Atlas year synchronization', 'Atlas year mapping').replace('Approved internal relation', 'Internal calendar relation')}</small>` : ''}
        </div>
      </div>
      <span class="calendar-card-symbol fiction-card-symbol" aria-hidden="true">${cardSymbol}</span>
    </article>
  `
}

function renderFiction(results) {
  const groups = FICTION_GROUP_ORDER
    .map((universe) => ({
      universe,
      ...FICTION_GROUP_META[universe],
      results: results.filter((result) => result.universe === universe),
    }))
    .filter((group) => group.results.length)

  fictionGrid.innerHTML = `
    <details class="group-directory" ${matchMedia('(min-width: 761px)').matches ? 'open' : ''}>
      <summary>Fiction universe groups</summary>
      <nav class="calendar-family-index fiction-family-index" aria-label="Fiction universe groups">
      ${groups.map(({ universe, id, symbol }) => `
        <a href="#fiction-family-${id}">
          <span aria-hidden="true">${getSymbol('fiction', symbol)}</span><b>${universe}</b>
        </a>
      `).join('')}
      </nav>
    </details>
  ` + groups.map(({ universe, id, results: groupResults }) => `
    <section id="fiction-family-${id}" class="calendar-family fiction-family-group" aria-labelledby="fiction-family-${id}-title">
      <div class="calendar-family-heading">
        <h3 id="fiction-family-${id}-title">${universe}</h3>
        <span>${groupResults.length} ${groupResults.length === 1 ? 'system' : 'systems'}</span>
      </div>
      <div class="calendar-family-grid">${groupResults.map(fictionCard).join('')}</div>
    </section>
  `).join('')

  const implemented = results.filter((result) => result.status === 'implemented').length
  $('#fiction-count').textContent = `${implemented} systems`
}

function calendarResults(canonicalDate, facts, bahrainHijri, bahrainError, chronologies, maya) {
  const { year, month, day } = canonicalDate
  const results = convertAllCalendars(canonicalDate, CALENDARS)
  results.push(bahrainHijri ? {
      id: 'islamic-bahrain',
      name: 'Hijri — Al Zubarah & Bahrain',
      family: 'Islamic',
      description: 'Bahrain model using Makkah sunset and month completion. Follow official announcements for observance.',
      status: 'ok',
      formatted: bahrainHijri.formatted,
      year: bahrainHijri.year,
      month: bahrainHijri.month,
      day: bahrainHijri.day,
      era: bahrainHijri.era.toLowerCase(),
      eraYear: bahrainHijri.eraYear,
    } : unavailableCalendar(
      'islamic-bahrain',
      'Hijri — Al Zubarah & Bahrain',
      'Islamic',
      'Calculated regional Hijri model; dates before its astronomical range are unavailable.',
      bahrainError,
    ))

  const calendarChronologyNames = {
    'julian-calendar': 'Julian Calendar',
    'international-fixed': 'International Fixed Calendar',
    'french-republican': 'French Republican Calendar',
    discordian: 'Discordian Calendar',
  }

  chronologies
    .filter((result) => calendarChronologyNames[result.id])
    .forEach((result) => results.push({
      id: result.id,
      name: calendarChronologyNames[result.id],
      family: result.family,
      description: result.description,
      status: 'ok',
      formatted: result.value,
    }))

  try {
    const zoroastrian = getZoroastrianDate(year, month, day)
    results.push({
      id: 'zoroastrian',
      name: 'Zoroastrian Calendar',
      family: 'Zoroastrian',
      description: 'Fasli solar variant; Shenshai and Kadmi calendars differ.',
      status: 'ok',
      formatted: zoroastrian.formatted,
      year: zoroastrian.year,
      month: zoroastrian.month,
      day: zoroastrian.day,
    })
  } catch (error) {
    results.push(unavailableCalendar('zoroastrian', 'Zoroastrian Calendar', 'Zoroastrian', 'Fasli solar variant; Shenshai and Kadmi calendars differ.', error))
  }

  results.push(...getRegionalCalendarData({ year, month, day }))
  results.push(...getAncientCalendarData({ year, month, day, julianDay: facts.julianDay }))
  results.push(
    {
      id: 'maya-tzolkin',
      name: 'Maya Tzolkʼin',
      family: 'Mesoamerican — Maya',
      description: 'Traditional Maya 260-day ritual count using the GMT correlation.',
      status: 'ok',
      formatted: maya.tzolkin.formatted,
    },
    {
      id: 'maya-haab',
      name: 'Maya Haabʼ',
      family: 'Mesoamerican — Maya',
      description: 'Maya 365-day cycle of eighteen months plus Wayebʼ.',
      status: 'ok',
      formatted: maya.haab.formatted,
    },
    {
      id: 'maya-calendar-round',
      name: 'Maya Calendar Round',
      family: 'Mesoamerican — Maya',
      description: 'Combined position in the Tzolkʼin and Haabʼ cycles.',
      status: 'ok',
      formatted: maya.calendarRound,
    },
  )
  results.push(...getHeritageCalendarData({ year, month, day, julianDay: facts.julianDay }))
  return results
}

function exploreDate(value, time = '', observer = null) {
  try {
    setFormError('')
    const canonicalDate = createCanonicalDate(value)
    const { year, month, day } = canonicalDate
    const facts = getDateFacts(year, month, day)
    const timeSpecified = time !== ''
    const [hour, minute] = timeSpecified ? time.split(':').map(Number) : [12, 0]
    let bahrainHijri
    let bahrainError
    try {
      bahrainHijri = getBahrainHijriDate(value)
    } catch (error) {
      bahrainError = error
    }
    let bahrainMonthLength
    if (bahrainHijri) {
      try {
        bahrainMonthLength = getBahrainHijriMonthLength(bahrainHijri.year, bahrainHijri.month)
      } catch {
        bahrainMonthLength = undefined
      }
    }
    heroDate.textContent = formatGregorianDate(year, month, day)
    heroWeekday.textContent = facts.weekday
    heroBahrainHijri.textContent = bahrainHijri?.formatted ?? 'Unavailable'
    gregorianDayOfYear.textContent = facts.dayOfYear
    gregorianDaysRemaining.textContent = facts.daysRemaining
    gregorianLeapYear.textContent = facts.leapYear ? 'Yes' : 'No'
    hijriDayOfMonth.textContent = bahrainHijri?.day ?? '—'
    hijriDaysRemaining.textContent = bahrainMonthLength === undefined ? '—' : bahrainMonthLength - bahrainHijri.day
    hijriMoonPhase.textContent = getOverviewMoonPhase(year, month, day, hour, minute)
    renderGregorianMonth({ year, month, day })
    if (bahrainHijri) {
      try {
        renderBahrainHijriMonth(bahrainHijri)
      } catch {
        hijriMonthTitle.textContent = 'Calendar unavailable'
        hijriMonthSubtitle.textContent = 'Month grid could not be calculated'
        hijriMonthGrid.innerHTML = ''
      }
    } else {
      hijriMonthTitle.textContent = 'Calendar unavailable'
      hijriMonthSubtitle.textContent = 'Outside the supported astronomical range'
      hijriMonthGrid.innerHTML = ''
    }
    if (currentLanguage === 'ar') localizeDocument($('#overview'), currentLanguage)

    // A new submission drops the previous date's caches, including the observer.
    if (observer == null) {
      $('#astronomy-note').textContent = ''
      locationStatus.textContent = ''
    }
    pendingPanelRenders.clear()
    let sky, chronology, maya
    const getSky = () => sky ??= getAstronomyData(year, month, day, { hour, minute, observer })
    const getTimeline = () => chronology ??= getChronologyData({ year, month, day, dayOfYear: facts.dayOfYear, julianDay: facts.julianDay })
    const getMaya = () => maya ??= getMayaData(facts.julianDay)
    pendingPanelRenders.set('calendar-section', () => {
      renderCalendars(calendarResults(canonicalDate, facts, bahrainHijri, bahrainError, getTimeline(), getMaya()))
    })
    pendingPanelRenders.set('chronology-section', () => {
      const chronologies = [...getTimeline()]
      chronologies.push({
        id: 'maya-long-count',
        badge: 'ERA',
        family: 'Maya',
        name: 'Maya Long Count',
        value: getMaya().longCount.formatted,
        meta: 'GMT correlation 584283',
        description: 'Continuous Maya day count expressed in baktun, katun, tun, uinal and kin.',
      })
      renderChronologies(chronologies, facts)
    })
    pendingPanelRenders.set('astronomy-section', () => renderAstronomy(getSky()))
    pendingPanelRenders.set('culture-section', () => {
      const astronomy = getSky()
      const culture = getCulturalData({
        year,
        month,
        day,
        weekday: facts.weekday,
        julianDay: facts.julianDay,
        sunLongitude: astronomy.sunPosition.longitude,
        moonLongitude: astronomy.moonPosition.longitude,
        hour: timeSpecified ? hour : null,
        minute,
        solarHourWindow: timeSpecified ? astronomy.solarHourWindow : null,
      })
      culture.solarIntervalUnavailable = Boolean(timeSpecified && observer && !astronomy.solarHourWindow)
      renderCulture(culture, facts.julianDay)
    })
    pendingPanelRenders.set('fiction-section', () => {
      renderFiction(getFictionResults({ year, month, day, bahrainHijri }))
    })
    const activePanel = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')?.dataset.panel ?? 'overview'
    renderPanelIfNeeded(activePanel)
    resultsStatus.textContent = `Results updated for ${formatGregorianDate(year, month, day)}.`
    if (currentLanguage === 'ar') localizeDocument(resultsStatus, currentLanguage)
    currentIso = value
    return true
  } catch (error) {
    console.error(error)
    setFormError('That date could not be processed.')
    return false
  }
}

systemInputs.forEach((input) => {
  input.addEventListener('change', () => {
    const requestedSystem = input.value
    const otherSystem = systemInputs.find((candidate) => candidate !== input)
    try {
      setFormError('')
      if (syncPickerFromIso(currentIso, requestedSystem)) {
        yearInput.removeAttribute('aria-invalid')
        return
      }
      const era = requestedSystem === 'hijri' ? 'AH' : 'CE'
      setFormError(`The displayed date is outside the 1–9999 ${era} input range.`)
    } catch (error) {
      setFormError('That date system is unavailable for this value.')
    }
    otherSystem.checked = true
    otherSystem.focus()
  })
})

yearInput.addEventListener('change', () => {
  try {
    if (!validateSupportedYear()) return
    populateDays()
  } catch (error) {
    setFormError('That year is outside the supported range.')
  }
})
monthInput.addEventListener('change', () => {
  try {
    populateDays()
  } catch (error) {
    setFormError('That month is unavailable.')
  }
})

dayInput.addEventListener('change', () => {
  dayInput.removeAttribute('aria-invalid')
  setFormError('')
})

let locationRevision = 0
function locationFeedback(message, busy = false) {
  locationButton.setAttribute('aria-disabled', String(busy))
  locationButton.setAttribute('aria-busy', String(busy))
  locationStatus.textContent = message
  if (message && currentLanguage === 'ar') localizeDocument(locationStatus, 'ar')
}

function clearLocationRequest() {
  locationRevision++
  locationFeedback('')
  validateLocation()
}

locationInput.addEventListener('input', clearLocationRequest)
locationInput.addEventListener('blur', validateLocation)
locationButton.addEventListener('click', () => {
  if (locationButton.getAttribute('aria-busy') === 'true') return
  if (!navigator.geolocation) {
    locationFeedback('Current location is not supported by this browser.')
    return
  }
  const request = ++locationRevision
  locationFeedback('Getting current location…', true)
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (request !== locationRevision) return
      locationInput.value = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`
      validateLocation()
      locationFeedback('Current coordinates added.')
    },
    (error) => {
      if (request !== locationRevision) return
      const messages = {
        1: 'Location permission was denied.',
        2: 'Current location is unavailable.',
        3: 'Location request timed out.',
      }
      locationFeedback(messages[error.code] ?? 'Current location could not be retrieved.')
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
  )
})

function validTime(input) {
  input.setAttribute('aria-invalid', String(!input.validity.valid))
  if (input.validity.valid) return true
  setFormError(input === hourInput
    ? 'Enter a whole hour from 0 to 23.'
    : 'Enter a whole minute from 0 to 59.')
  return false
}
for (const input of [hourInput, minuteInput]) {
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true' && validTime(input)) setFormError('')
  })
}

form.addEventListener('submit', (event) => {
  event.preventDefault()
  setFormError('')
  if (!validateSupportedYear()) {
    yearInput.focus()
    return
  }
  if (!dayInput.value) {
    dayInput.setAttribute('aria-invalid', 'true')
    setFormError('Choose a valid day for this month.')
    dayInput.focus()
    return
  }
  for (const input of [hourInput, minuteInput]) {
    if (!validTime(input)) {
      input.focus()
      return
    }
  }
  if (!validateLocation()) {
    locationInput.focus()
    return
  }
  try {
    const iso = pickerValueToIso()
    const time = hourInput.value === '' && minuteInput.value === '' ? '' :
      [hourInput.value, minuteInput.value].map((part) => String(Number(part)).padStart(2, '0')).join(':')
    const observer = parseObserverCoordinates(locationInput.value)
    if (!exploreDate(iso, time, observer)) return
    const address = writeDateLink(window.location.href, { iso, time })
    if (address.href !== window.location.href) window.history.pushState(null, '', address)
  } catch (error) {
    setFormError('That date could not be processed.')
  }
})

function loadDateFromAddress() {
  const today = new Date()
  const todayIso = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-')
  const params = new URLSearchParams(window.location.hash.slice(1))
  const link = readDateLink(window.location.hash)
  const { iso, time } = link ?? { iso: todayIso, time: '' }
  const system = createCanonicalDate(iso).year > MAX_INPUT_YEAR ? 'hijri' : 'gregorian'
  syncPickerFromIso(iso, system)
  yearInput.removeAttribute('aria-invalid')
  const [hour, minute] = time.split(':')
  hourInput.value = hour || ''
  minuteInput.value = minute || ''
  locationInput.value = ''
  hourInput.removeAttribute('aria-invalid')
  minuteInput.removeAttribute('aria-invalid')
  clearLocationRequest()
  if (!exploreDate(iso, time)) return
  if (!link && (params.has('date') || params.has('time'))) {
    setFormError('Invalid date in link. Showing today instead.')
  } else if (params.has('time') && !time) {
    setFormError('Invalid UTC time in link. Showing the date only.')
  }
}

const watchDirectory = setupPageNavigation(app)

selectPanel('overview')
loadDateFromAddress()
if (failedStartup) setFormError(languageFailure)
interactions = setupInteractions()
window.addEventListener('popstate', loadDateFromAddress)
