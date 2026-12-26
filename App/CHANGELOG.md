# Changelog

## 0.1.6 · Portable edition

- Use quick, interruptible scrolling for group links and add a bilingual Back to top button. Reduced motion moves directly to the destination.
- Show the orbit illustration for the Star Trek group and the GitHub mark beside the project link. Retire the unused multi-brand sprite.
- Update the Fiction and Indian National calendar artwork. Include bilingual credits, calendar sources, publisher notices and an unofficial fan-project notice.
- Correct Bahrain Hijri month boundaries and historical date handling. Apply the documented Bengali calendar limits and improve date links across time zones.
- Improve Arabic layouts, keyboard navigation, reduced motion and the six animated sky views.
- Update Vite to 8.3.7, pin eurodigit and include the applicable third-party notices in the self-hosted site.

## 0.1.3

- Simplified the bilingual footer and added a reproducible ZIP of the self-hosted site with dependency notices.

## 0.1.2 — 2026-12-02

- Fixed the clipped Explore Date button on short desktop windows. The form now reflows using the available width in English and Arabic.
- Removed the fixed-height overview so both calendars scroll with the page, without empty space below the grids. Date headings can wrap without shrinking or clipping.
- Made all six section tabs visible on phones and gave narrow calendar facts more room.

## 0.1.1 — 2026-12-02

- Shared date links now keep the date and optional UTC time after `#`, so they work with the live host's query-string filtering. Coordinates remain private to the browser session.
- Calendar, chronology, tradition, and fiction group shortcuts no longer replace the shared date in the address bar.

## 0.1.0 — 2026-12-02

First tagged release of Universal Chronology Atlas, an English and Arabic date explorer by Ahmed Alkooheji.

- Share an explored date and optional UTC time from the browser address. Back and Forward restore the selection. Observer coordinates stay out of shared links.
- Fixed date display and calendar switching at the ends of the Gregorian and Bahrain Hijri input ranges, including Hijri dates that convert to Gregorian years after 9999.
- Fixed theme and language switches so they leave unsubmitted time and coordinates untouched. Arabic coordinates accept Arabic-Indic digits and separators, and localized times keep leading zeros.
- Updated search titles, descriptions, social preview text, app metadata, and author credit. The site still provides a readable summary without JavaScript.

Calculated Bahrain Hijri dates are model results. Official lunar observations may differ. The project remains source-visible without a project-wide reuse license.
