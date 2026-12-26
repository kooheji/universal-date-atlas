# Artwork in the portable Atlas

The [asset registry](../App/src/data/asset-provenance.js) records 146 visual files and two inline drawings. It distinguishes the creation method of a file from the design it depicts. Review flags identify where a separate rights assessment may be needed. They do not grant permission or change anyone’s license.

## Calendar and Fiction illustrations

The Atlas uses 125 numbered drawings, primarily manual vectors made in Illustrator from generated visual references. The Roman Republican calendar uses the manual vector `calendars-39.svg`. The inline eagle fallback was generated as SVG code. The inline menorah has its own record.

Ten AI-assisted illustrations appear in the [Fiction](../App/src/assets/fiction-symbols/) and [calendar](../App/src/assets/calendar-symbols/) collections.

| Subject | Result illustration | Group shortcut |
| --- | --- | --- |
| Star Trek, Prime Timeline | Orbit | Orbit |
| Star Trek, Kelvin Timeline | Twin Trails | Orbit |
| Tolkien, New Reckoning | Hollow Star | Middle-earth tree |
| Warhammer 40,000, Imperial Dating | Sunrise Eagle | Sunrise Eagle |
| Star Wars, BBY / ABY | Twin Sunset | Twin Sunset |
| Star Wars, Galactic Standard | Galactic Dial | Twin Sunset |
| Battlestar Galactica, Caprican | Thirteen Lights | Thirteen Lights |
| Final Fantasy XIV, Eorzean | Crystal Tide | Crystal Tide |
| The Witcher, Elven | Moonrise Wolf | Moonrise Wolf |
| Indian National, Saka | Solar Almanac | Solar Almanac |

The registry records the other illustrations individually, including design references, classification, source and derivative relationships. Publisher notices appear in the [credits](../App/src/ui/credits.js). The Atlas is an independent fan project.

## Site graphics

The favicon derivatives, social preview and two [GitHub marks](https://brand.github.com/foundations/logo) have separate provenance records. The black and white marks identify the repository link. The previous mixed social sprite is absent from this edition.

Run `npm run test:assets` in `App/` to compare the on-disk assets to their records and check the inline drawings, hashes and placement rules.
