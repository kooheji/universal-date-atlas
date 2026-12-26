import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  ASSET_CATEGORIES,
  ASSET_CREATION_METHODS,
  ASSET_DESIGN_ORIGINS,
  ASSET_PROVENANCE,
  ASSET_PROVENANCE_BASES,
  ASSET_REFERENCE_INFLUENCES,
  ASSET_REVIEW_CLASSIFICATIONS,
  ASSET_RIGHTS_STATUSES,
  ASSET_TRADEMARK_RISKS,
  getAssetsByReviewClassification,
} from './asset-provenance.js'

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const visualExtension = /\.(?:avif|gif|ico|jpe?g|png|svg|webp)$/i

// Check the actual candidate, including new files before staging and source ZIPs without Git.
function visualFiles(directory) {
  return readdirSync(resolve(appRoot, directory), { withFileTypes: true }).flatMap(entry => {
    const path = directory + '/' + entry.name
    assert.ok(!entry.isSymbolicLink(), 'Unexpected symlink in asset directory: ' + path)
    if (entry.isDirectory()) return visualFiles(path)
    return visualExtension.test(path) ? [path] : []
  })
}
const workingAssets = ['src/assets', 'public'].flatMap(visualFiles).sort()

const fileAssets = ASSET_PROVENANCE.filter(({ assetKind }) => assetKind === 'file')
const manifestPaths = fileAssets.map(({ path }) => path).sort()
const allowedCategories = new Set(ASSET_CATEGORIES)
const allowedDesignOrigins = new Set(ASSET_DESIGN_ORIGINS)
const allowedCreationMethods = new Set(ASSET_CREATION_METHODS)
const allowedReferenceInfluences = new Set(ASSET_REFERENCE_INFLUENCES)
const allowedProvenanceBases = new Set(ASSET_PROVENANCE_BASES)
const allowedRightsStatuses = new Set(ASSET_RIGHTS_STATUSES)
const allowedTrademarkRisks = new Set(ASSET_TRADEMARK_RISKS)
const allowedReviewClassifications = new Set(ASSET_REVIEW_CLASSIFICATIONS)
const seenIds = new Set()

assert.deepEqual(
  manifestPaths,
  workingAssets,
  'Every candidate visual asset in App/src/assets and App/public must have exactly one manifest entry',
)

for (const item of ASSET_PROVENANCE) {
  assert.ok(['file', 'inline'].includes(item.assetKind), 'Invalid asset kind: ' + item.id)
  if (item.assetKind === 'file') assert.equal(item.id, item.path)
  if (item.assetKind === 'inline') assert.ok(item.symbolId, 'Missing inline symbol identifier')
  assert.ok(item.id, 'Every asset must have an id')
  assert.ok(item.path, 'Every asset must have a path')
  assert.ok(!seenIds.has(item.id), `Duplicate asset id: ${item.id}`)
  seenIds.add(item.id)

  assert.ok(existsSync(resolve(appRoot, item.path)), `Manifest path does not exist: ${item.path}`)
  assert.ok(item.subject, `Missing subject: ${item.path}`)
  assert.ok(item.designOrigin, `Missing design origin: ${item.id}`)
  assert.ok(item.creationMethod, `Missing creation method: ${item.path}`)
  assert.ok(item.referenceInfluence.length > 0, `Missing reference influence: ${item.id}`)
  assert.ok(item.provenanceBasis.length > 0, `Missing provenance basis: ${item.id}`)
  assert.ok(item.rightsStatus, `Missing rights status: ${item.path}`)
  assert.ok(item.lastReviewed, `Missing review date: ${item.path}`)

  assert.ok(allowedCategories.has(item.category), `Unsupported category for ${item.path}: ${item.category}`)
  assert.ok(
    allowedDesignOrigins.has(item.designOrigin),
    `Unsupported design origin for ${item.id}: ${item.designOrigin}`,
  )
  assert.ok(
    allowedCreationMethods.has(item.creationMethod),
    `Unsupported creation method for ${item.path}: ${item.creationMethod}`,
  )
  assert.ok(
    allowedRightsStatuses.has(item.rightsStatus),
    `Unsupported rights status for ${item.path}: ${item.rightsStatus}`,
  )
  assert.ok(
    allowedTrademarkRisks.has(item.trademarkRisk),
    `Unsupported trademark risk for ${item.path}: ${item.trademarkRisk}`,
  )
  assert.ok(
    allowedReviewClassifications.has(item.reviewClassification),
    `Unsupported review classification for ${item.path}: ${item.reviewClassification}`,
  )

  for (const influence of item.referenceInfluence) {
    assert.ok(
      allowedReferenceInfluences.has(influence),
      `Unsupported reference influence for ${item.id}: ${influence}`,
    )
  }

  for (const basis of item.provenanceBasis) {
    assert.ok(
      allowedProvenanceBases.has(basis),
      `Unsupported provenance basis for ${item.id}: ${basis}`,
    )
  }

  if (item.designOrigin === 'franchise-related') {
    assert.ok(
      ['review', 'likely-franchise-mark'].includes(item.reviewClassification),
      `Franchise asset lacks a review/risk classification: ${item.path}`,
    )
  }

  if (item.derivedFrom) {
    const sources = new Set([item.path])
    for (let ref = item.derivedFrom; ref; ref = fileAssets.find(entry => entry.path === ref)?.derivedFrom) {
      assert.ok(!sources.has(ref), 'Circular asset derivation: ' + ref)
      sources.add(ref)
    }
    assert.ok(
      fileAssets.some(({ path }) => path === item.derivedFrom),
      `Derivative source is absent from the manifest: ${item.path} -> ${item.derivedFrom}`,
    )
  }
}

assert.equal(seenIds.size, ASSET_PROVENANCE.length, 'Every asset id must be unique')
assert.equal(fileAssets.length, workingAssets.length, 'File manifest and candidate asset counts must match')
// Compare actual memberships, including an empty class after a future approved change.
for (const classification of allowedReviewClassifications) {
  assert.deepEqual(getAssetsByReviewClassification(classification),
    ASSET_PROVENANCE.filter(item => item.reviewClassification === classification))
}
for (const item of fileAssets) {
  if (item.reviewClassification === 'likely-franchise-mark') {
    assert.equal(item.designOrigin, 'franchise-related')
    assert.equal(item.trademarkRisk, 'high')
  }
  if (item.creationMethod === 'generated-favicon') {
    assert.ok(item.derivedFrom, 'A generated favicon needs a master: ' + item.path)
  }
  if (item.designOrigin === 'national-civil-emblem') {
    assert.ok(item.referenceInfluence.includes('national-emblem-reference'))
  }
}

assert.equal(workingAssets.includes('public/icons.svg'), false)
for (const [tone, digest] of Object.entries({
  Black: '693d7abe6f899646cc2e96856723b45e95f71885a54910b2749f6decdf7e1ee1',
  White: 'ccd84c89b1056345608fc3489357f8acc7397e49a3cdc2d418b6c8016911d47b',
})) {
  const path = 'src/assets/github/GitHub_Invertocat_' + tone + '.svg'
  assert.equal(createHash('sha256').update(readFileSync(resolve(appRoot, path))).digest('hex'), digest)
  assert.equal(fileAssets.find(item => item.path === path)?.rightsStatus, 'trademark-reference')
}

const symbolsPath = 'src/ui/symbols.js'
const source = readFileSync(resolve(appRoot, symbolsPath), 'utf8')
const embedded = Array.from(source.matchAll(/const\s+(\w+)\s*=\s*`\s*<svg\b/g), match => match[1])
assert.equal(embedded.length, source.match(/<svg\b/g)?.length ?? 0, 'Inventory new inline drawings')
const drawings = ASSET_PROVENANCE.filter(item => item.assetKind === 'inline')
assert.deepEqual(drawings.map(item => item.symbolId).sort(), embedded.sort())
for (const drawing of drawings) {
  assert.equal(drawing.id, symbolsPath + '#' + drawing.symbolId)
  assert.equal(drawing.path, symbolsPath)
}

const numbered = fileAssets.filter(item => /-\d+\.svg$/i.test(item.path))
for (const item of numbered) {
  if (item.creationMethod === 'manual-vector') {
    assert.ok(item.provenanceBasis.some(basis => basis !== 'unknown'), item.path)
  }
  if (item.referenceInfluence.includes('ai-generated-reference')) {
    assert.ok(item.provenanceBasis.some(basis => basis !== 'unknown'), item.path)
  }
}
// Both inline fallbacks share a path. Only the fragment identifies the eagle.
const byId = id => ASSET_PROVENANCE.find(item => item.id === id)
const eagle = byId(symbolsPath + '#ROMAN_EAGLE')
assert.equal(eagle?.creationMethod, 'ai-generated-svg-code')
assert.deepEqual(ASSET_PROVENANCE.filter(item => item.creationMethod === 'ai-generated-svg-code').map(item => item.id), [eagle.id])
assert.deepEqual(eagle.provenanceBasis, ['owner-reported', 'source-file-evidence'])
assert.deepEqual(eagle.referenceInfluence, ['historical-reference', 'cultural-reference'])
assert.equal(eagle.rightsStatus, 'traditional-symbol-review')
assert.equal(byId(symbolsPath + '#MENORAH')?.creationMethod, 'manual-vector')
for (const number of ['10', '39']) {
  const drawing = byId('src/assets/calendar-symbols/calendars-' + number + '.svg')
  assert.equal(drawing?.creationMethod, 'manual-vector')
  assert.ok(drawing.referenceInfluence.includes('ai-generated-reference'))
}

const reviewed = fileAssets.filter(item => item.creationMethod === 'ai-assisted-vector')
assert.equal(reviewed.length, 10) // One Moonrise Wolf serves both placements.
assert.equal(numbered.length, 125)
for (const drawing of reviewed) {
  assert.equal(drawing.rightsStatus, 'review-required')
  assert.equal(drawing.reviewClassification, 'review')
  assert.ok(drawing.provenanceBasis.includes('supplied-design-package'))
  assert.match(drawing.path, /[/]UCA-[^/]+[.]svg$/)
}
assert.equal(byId('src/assets/fiction-symbols/fiction-08.svg').creationMethod, 'manual-vector')
assert.equal(byId('src/assets/fiction-symbols/fiction-09.svg'), undefined)
for (const wolf of ['UCA-10-Moonrise-Wolf']) {
  assert.equal(byId('src/assets/fiction-symbols/' + wolf + '.svg').creationMethod, 'ai-assisted-vector')
}

const sunsetAndLights = reviewed.filter(item => item.basedOn.startsWith('Twin Sunset and Thirteen Lights'))
assert.deepEqual(sunsetAndLights.map(item => item.path).sort(), [
  'src/assets/fiction-symbols/UCA-06-Twin-Sunset.svg',
  'src/assets/fiction-symbols/UCA-08-Thirteen-Lights.svg',
])
for (const drawing of sunsetAndLights) {
  assert.match(drawing.notes, /AI-assisted design study with separately constructed vector paths/)
  assert.equal(drawing.rightsStatus, 'review-required')
}

const marked = getAssetsByReviewClassification('likely-franchise-mark')
const reviewRequired = ASSET_PROVENANCE.filter(({ rightsStatus }) => rightsStatus === 'review-required')
const unknown = ASSET_PROVENANCE.filter(({ designOrigin, rightsStatus }) =>
  designOrigin === 'unknown' || rightsStatus === 'unknown')

console.log(
  `Asset provenance: ${fileAssets.length} candidate visual files and `
  + `${ASSET_PROVENANCE.length - fileAssets.length} inline artworks validated; `
  + `${numbered.length} numbered files; ${marked.length} likely franchise marks; `
  + `${reviewRequired.length} require rights review; ${unknown.length} retain unknown provenance.`,
)

// Check both supplied animal drawings and their four placements.
const expectedAnimals = {
  "src/assets/fiction-symbols/UCA-05-Sunrise-Eagle.svg": "4c4647127492f78111f4ffec67348edbe3ba48b882b6f29272e226dae7f74bb9",
  "src/assets/fiction-symbols/UCA-10-Moonrise-Wolf.svg": "105a7cfa7a39667d39b473d3afcd156a8e766836eaa64afd2d5531324111a06b"
}
const proposed = reviewed.filter(item => item.basedOn.startsWith('Sunrise Eagle and Moonrise Wolf'))
assert.deepEqual(proposed.map(x => x.path).sort(), Object.keys(expectedAnimals))
for (const drawing of proposed) {
  assert.equal(createHash('sha256').update(readFileSync(resolve(appRoot, drawing.path))).digest('hex'), expectedAnimals[drawing.path])
  assert.deepEqual(drawing.referenceInfluence, ['ai-generated-reference'])
  assert.match(drawing.notes, /separately authored SVG paths/)
}
assert.equal(byId('src/assets/fiction-symbols/UCA-05-Sky-Eagle.svg'), undefined)
assert.equal(byId('src/assets/fiction-symbols/UCA-10-Wolf-Card.svg'), undefined)
assert.equal(byId('src/assets/fiction-symbols/UCA-10B-Wolf-Shortcut.svg'), undefined)
assert.ok(source.includes("'warhammer-40k-imperial': 'UCA-05-Sunrise-Eagle'"))
assert.ok(source.includes("'witcher-elven': 'UCA-10-Moonrise-Wolf'"))
assert.ok(source.includes("'witcher-shortcut': 'UCA-10-Moonrise-Wolf'"))
