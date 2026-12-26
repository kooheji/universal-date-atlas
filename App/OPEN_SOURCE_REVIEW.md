# Artwork and dependency review

This repository has no project license. Third-party notices apply to the components identified in those notices. The [artwork inventory](../docs/ASSETS.md) distinguishes file creation, reference material and rights status. The Fiction section links to the original publisher notices in About & Credits.

## Direct dependency license review

Package contents were checked on 22 December 2026. The lockfile pins the dependency graph. The links below are project references. Distributed notices are based on the actual installed packages and version-specific evidence.

| Package | Declared / installed | Scope | License | Redistribution consideration | Evidence |
| --- | --- | --- | --- | --- | --- |
| `astronomy-engine` | `^2.1.19` / `2.1.19` | Runtime | MIT | Retain the copyright and MIT permission notice when distributing substantial portions. The separate MIT text in `public/third-party/` matches the package source notice. | [Upstream license](https://github.com/cosinekitty/astronomy/blob/master/LICENSE) |
| `balinese-date-js-lib` | `^0.4.3` / `0.4.3` | Runtime | Apache-2.0 | Include Apache-2.0 and preserve required attribution/notices when redistributing the package or derivatives. No package `NOTICE` file was observed. | [Upstream license](https://github.com/peradnya/balinese-date-js-lib/blob/master/LICENSE.md) |
| `bikram-sambat` | `^1.8.1` / `1.8.1` | Runtime | Apache-2.0 | Include Apache-2.0 and preserve required attribution/notices when redistributing the package or derivatives. The installed tarball lacks a standalone license/NOTICE file. The supplemental Apache text matches the npm revision. | [Upstream license](https://github.com/medic/bikram-sambat/blob/4ed099293c426d4a25f636664d850ece8f113f3f/LICENSE) |
| `date-bengali-revised` | `^2.0.2` / `2.0.2` | Runtime | MIT | Retain the copyright and MIT permission notice when distributing substantial portions. | [Upstream license](https://github.com/commenthol/date-bengali-revised/blob/master/LICENSE) |
| `temporal-polyfill` | `^1.0.4` / `1.0.4` | Runtime | MIT | Retain the copyright and MIT permission notice when distributing substantial portions. | [Upstream package license](https://github.com/fullcalendar/temporal-polyfill/blob/main/polyfill/LICENSE) |
| `three` | `^0.186.0` / `0.186.0` | Runtime | MIT | Retain the copyright and MIT permission notice when distributing substantial portions. | [Upstream license](https://github.com/mrdoob/three.js/blob/dev/LICENSE) |
| `@axe-core/playwright` | `^4.11.0` / `4.11.0` | Development only | MPL-2.0 | Not part of the production bundle in the current build. If redistributed or modified, retain MPL notices and satisfy source-form obligations for covered files; MPL does not automatically relicense separate project files. | [Upstream license](https://github.com/dequelabs/axe-core-npm/blob/develop/LICENSE) |
| `@playwright/test` | `^1.56.1` / `1.56.1` | Development only | Apache-2.0 | Not part of the production bundle. If redistributed, include Apache-2.0 and the package `NOTICE`, including its Puppeteer-derived-code notice. | [Upstream license](https://github.com/microsoft/playwright/blob/main/LICENSE), [NOTICE](https://github.com/microsoft/playwright/blob/main/NOTICE) |
| `vite` | `8.3.7` / `8.3.7` | Development only | MIT | The build includes browser preload helpers. The supplemental notices include the core license. Preserve the full tool notices if distributing Vite itself. | [Upstream license](https://github.com/vitejs/vite/blob/main/LICENSE) |

The lockfile has 64 dependency records, including 10 runtime and 54 development records. It includes optional platform variants. Declared identifiers are MIT, Apache-2.0, MPL-2.0, BSD-3-Clause, ISC and 0BSD. The browser build contains the six direct runtime packages above and three transitive packages. The tenth runtime record, `temporal-spec`, contains types and was absent from the JavaScript output.

- `date-fns` 1.30.1 supplies an MIT link. Its [linked notice](https://kossnocorp.mit-license.org/) is preserved locally as retrieved, including the year displayed by that site.
- `bikram-sambat` uses `eurodigit/src/to_non_euro`. An npm override selects the [Apache-2.0 revision](https://github.com/medic/eurodigit.js/commit/8c41adc11b9d7f9b99d552c1633b162a3bd48165) by its full commit and the archive integrity in the lockfile. Its four source files match the npm 3.1.3 files. The older registry package’s ISC metadata and MIT file disagree. Retain the pinned revision and its complete generated license when distributing. No separate NOTICE file was found at that revision.
- `temporal-utils` 1.0.2 includes its MIT license in the generated notices.
- Rolldown 1.2.19 emits runtime helpers. The supplemental directory includes its MIT license and accompanying third-party notices.

Keep `third-party-licenses.md` and the entire `third-party/` directory in static distributions. The development tools themselves are excluded. Distribution of a tool, its package or a modified library requires a separate review of the applicable files.

## Before licensing

- Review the flagged assets for each proposed use. Keep the attribution and publisher notices with the applicable material.
- Check contributor rights, original artwork records and third-party terms before choosing any project license.
- Verify dependency notices against the actual files in each distribution.
