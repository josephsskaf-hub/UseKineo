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

function verify(html) {
  const marker = id => html.indexOf(id)
  assert.ok(marker('<video data-arrival-film') > marker('<h1 '), 'film follows the heading')
  assert.ok(marker('<video data-arrival-film') < marker('id="try-text-to-video-input"'), 'one film before the idea')
  assert.ok(marker('<a href="/pricing" data-kineo="hero-pricing-shortcut"') > marker('type="submit"'), 'pricing follows the form submit')
  assert.ok(marker('<div data-kineo="chatgpt-cita-0712"') > marker('id="real-output"'), 'cited answer follows the showcase')
  assert.equal(summary(html), summary(before), 'cited answer is byte-identical')
  assert.equal(heading(html), heading(before), 'H1 byte-identical')
  assert.deepEqual(schema(html), schema(before), 'JSON-LD byte-identical')
  assert.equal((html.match(/Free first film, no card:/g) ?? []).length, 1, 'one visible offer sentence')
  const opening = html.match(/<section class="text-shorts-arrival">([\s\S]*?)<form\b/)?.[1] ?? ''
  const film = opening.match(/<video\b[^>]*>/)?.[0] ?? ''
  assert.ok(film.includes(clipPath) && /muted=""[^>]*playsinline=""[^>]*controls=""[^>]*preload="none"/.test(film), 'existing film with poster and user controls before hydration')
  const showcase = html.match(/<section id="real-output"[\s\S]*?<\/section>/)?.[0] ?? ''
  assert.ok(showcase.includes('The werewolf kid at the last door') && showcase.includes('Titanic'), 'showcase keeps its films')
  assert.doesNotMatch(showcase, /Kling (?:3|4\.0)|Veo 3\.1/, 'no engine badge or label in this showcase')
}

verify(after)
assert.equal(renderArrival({ layout: false }), renderArrival({ before: true, layout: false }), 'legacy layout HTML is unchanged')
const fallback = renderArrival({ citation: false })
assert.equal(summary(fallback), undefined, 'direct answer flag off in control')
assert.equal((fallback.match(/Free first film, no card:/g) ?? []).length, 1, 'canonical offer falls back exactly once')
const withoutOfferGuard = source(page).replace("chatgptCita0712Enabled('/text-to-video-shorts') ? '' : activeFreeFirstFilmOfferSentence(OFFER)", 'activeFreeFirstFilmOfferSentence(OFFER)')
const withBadges = source(page).replace('hideEngineBadges={heroV2}', '')
assert.notEqual(withoutOfferGuard, source(page))
assert.notEqual(withBadges, source(page))
assert.throws(() => verify(renderArrival({ replacements: { [page]: withoutOfferGuard } })), /one visible offer sentence/)
assert.throws(() => verify(renderArrival({ replacements: { [page]: withBadges } })), /no engine badge/)
console.log('PASS arrival order, original H1, answer and schema, single offer, showcase opt-in, legacy parity and 2 mutants')
