import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { renderToString } from 'react-dom/server'
import { offlineModules, React, renderToStaticMarkup, root, source } from './gpt24h-offline-support.mjs'

const page = 'app/text-to-video-shorts/page.tsx'
const grid = 'app/claude-connector/ShowcaseGrid.tsx'
const answerPaths = 'lib/seo/chatgptCita0712Paths.ts'
const hero = 'lib/seo/heroConversao6Paginas0712.ts'
export const arrivalBase = 'd9ba3f50383008e29fa9d31f15e0b3be238ae583'
const readFromBase = file => execFileSync('git', ['show', `${arrivalBase}:${file}`], { cwd: root, encoding: 'utf8' })
const baselineFiles = [page, grid, 'components/seo/PaginaClara.tsx']
const blank = () => null
const stub = { __esModule: true, default: blank }
const mocks = {
  'components/Footer.tsx': stub,
  'components/SiteSettingsMenu.tsx': stub, 'components/homeZero/TopoZero.tsx': stub,
  'components/seo/BuyerRelatedLinks.tsx': stub,
  'components/InterfaceLanguage.tsx': { UiLabel: ({ children }) => children, useInterfaceLanguage: () => ({}) },
  'components/NavUgcAdsLink.tsx': stub,
  'components/home/HomeThreeCards.tsx': stub,
  'components/BuyCreatorCta.tsx': stub,
  'components/AgencyVolumeBridge.tsx': stub,
  'components/PaidSeedanceBridge.tsx': stub,
  'lib/analytics.ts': { rememberSignupCampaign() {}, trackClosedEvent() {}, trackEvent() {} },
}

export function renderArrival({ before = false, layout = true, citation = true, hydratable = false, replacements = {} } = {}) {
  const overrides = {
    ...(before ? Object.fromEntries(baselineFiles.map(file => [file, readFromBase(file)])) : {}),
    ...(!layout ? { [hero]: source(hero).replace('text_to_video_shorts: true,', 'text_to_video_shorts: false,') } : {}),
    ...(!citation ? { [answerPaths]: source(answerPaths).replace(/export function chatgptCita0712Enabled\([^)]*\)[^{]*\{/, '$& return false;') } : {}),
    ...replacements,
  }
  const globals = { process: { env: { NODE_ENV: 'production', KINEO_REVERSE_TRIAL_ENABLED: 'true' } } }
  const render = hydratable ? renderToString : renderToStaticMarkup
  return render(React.createElement(offlineModules({ mocks, replacements: overrides, globals })(page).default))
}

const summary = html => html.match(/<div data-kineo="chatgpt-cita-0712"[^>]*>[\s\S]*?<\/div>/)?.[0]
const heading = html => html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/)?.[0]
const schema = html => html.match(/<script type="application\/ld\+json">.*?<\/script>/gs)
const before = renderArrival({ before: true })
const after = renderArrival()
const clipPath = '/previews/studio-kling4-werewolf-kid.mp4'
// A página agora também inclui BreadcrumbList e a regra de créditos de 26/12.
// Compare à última versão publicada antes desta correção usando as mesmas peças de galeria e CSS.
const previousSource = execFileSync('git', ['show', '44da6e58160f72067cd0af0ee5b31a3e9a6c0a26:' + page], { cwd: root, encoding: 'utf8' })
const published = layout => renderArrival({ layout, replacements: { [page]: previousSource } })
function splitVideo(html) {
  const videos = (schema(html) ?? []).map(tag => ({ tag, data: JSON.parse(tag.replace(/^<script[^>]*>|<\/script>$/g, '')) }))
    .filter(({ data }) => data['@type'] === 'VideoObject')
  assert.equal(videos.length, 1, 'one VideoObject')
  return { video: videos[0].data, rest: html.replace(videos[0].tag, '') }
}
const previousSchema = schema(splitVideo(published(true)).rest)
function filmMetadata(html) {
  const { video } = splitVideo(html)
  assert.equal(video.contentUrl, 'https://www.usekineo.com' + clipPath, 'VideoObject matches the arrival film')
  assert.deepEqual(video.thumbnailUrl, ['https://www.usekineo.com/posters/studio-kling4-werewolf-kid.webp'])
  assert.equal(video.name, 'The werewolf kid at the last door')
  assert.ok(video.description.trim())
  assert.equal(video.duration, 'PT15S')
  assert.equal(video.uploadDate, '2026-10-30T00:00:00+00:00')
}

function verify(html) {
  const marker = id => html.indexOf(id)
  assert.ok(marker('<video data-arrival-film') > marker('<h1 '), 'film follows the heading')
  assert.ok(marker('<video data-arrival-film') < marker('id="try-text-to-video-input"'), 'one film before the idea')
  assert.ok(marker('<a href="/pricing" data-kineo="hero-pricing-shortcut"') > marker('type="submit"'), 'pricing follows the form submit')
  assert.ok(marker('<div data-kineo="chatgpt-cita-0712"') > marker('id="real-output"'), 'cited answer follows the showcase')
  assert.equal(summary(html), summary(before), 'cited answer is byte-identical')
  assert.equal(heading(html), heading(before), 'H1 byte-identical')
  assert.deepEqual(schema(splitVideo(html).rest), previousSchema, 'all other JSON-LD byte-identical')
  filmMetadata(html)
  assert.equal((html.match(/Free first film, no card:/g) ?? []).length, 1, 'one visible offer sentence')
  const opening = html.match(/<section class="text-shorts-arrival">([\s\S]*?)<form\b/)?.[1] ?? ''
  const film = opening.match(/<video\b[^>]*>/)?.[0] ?? ''
  assert.ok(film.includes(clipPath) && /muted=""[^>]*playsinline=""[^>]*controls=""[^>]*preload="none"/.test(film), 'existing film with poster and user controls before hydration')
  const showcase = html.match(/<section id="real-output"[\s\S]*?<\/section>/)?.[0] ?? ''
  assert.ok(showcase.includes('The werewolf kid at the last door') && showcase.includes('Titanic'), 'showcase keeps its films')
  assert.doesNotMatch(showcase, /Kling (?:3|4\.0)|Veo 3\.1/, 'no engine badge or label in this showcase')
}

verify(after)
const legacy = renderArrival({ layout: false })
// O CSS saiu do HTML, mas deve continuar idêntico e importado por esta página.
// As duas frases mantêm o texto e ganham exatamente os destinos aprovados no mapa.
const oldCSS = previousSource.match(/const ARRIVAL_CSS = `([\s\S]*?)`/)?.[1]
assert.ok(oldCSS && source(page).includes("import './arrival.css'"))
const rules = css => css.split(/\r?\n/).map(line => line.trim()).join('\n').trim()
assert.equal(rules(source('app/text-to-video-shorts/arrival.css')), rules(oldCSS))
const expectedLegacy = splitVideo(published(false)).rest
  .replace('<style>' + oldCSS + '</style>', '')
  .replace('faceless channels, explainers', '<a class="kn-context-link" href="/faceless-youtube-shorts-generator">faceless channels</a>, explainers')
  .replace('history clips, and educational', '<a class="kn-context-link" href="/ai-history-shorts-generator">history clips</a>, and educational')
assert.equal(splitVideo(legacy).rest, expectedLegacy, 'legacy HTML unchanged outside the corrected VideoObject, links and static CSS')
filmMetadata(legacy)
assert.throws(() => verify(after.replace('https://www.usekineo.com' + clipPath, 'https://www.usekineo.com/videos/example-turkmenistan.mp4')), /VideoObject matches the arrival film/)
const fallback = renderArrival({ citation: false })
assert.equal(summary(fallback), undefined, 'direct answer flag off in control')
assert.equal((fallback.match(/Free first film, no card:/g) ?? []).length, 1, 'canonical offer falls back exactly once')
const withoutOfferGuard = source(page).replace("chatgptCita0712Enabled('/text-to-video-shorts') ? '' : activeFreeFirstFilmOfferSentence(OFFER)", 'activeFreeFirstFilmOfferSentence(OFFER)')
const withBadges = source(page).replace('hideEngineBadges={heroV2}', '')
assert.notEqual(withoutOfferGuard, source(page))
assert.notEqual(withBadges, source(page))
assert.throws(() => verify(renderArrival({ replacements: { [page]: withoutOfferGuard } })), /one visible offer sentence/)
assert.throws(() => verify(renderArrival({ replacements: { [page]: withBadges } })), /no engine badge/)
console.log('PASS arrival order, original H1 and answer, correct video schema, single offer, showcase opt-in, legacy parity and 3 mutants')
