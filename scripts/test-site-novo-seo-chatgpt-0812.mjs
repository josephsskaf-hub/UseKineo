// Guardião offline KINEO-SITE-NOVO-0812 (SITE-NOVO-PORTAO-PAGINAS-DO-CHATGPT-0812):
// Prova, via SSR real (`renderToStaticMarkup`) + mutantes:
//   R1: Chave OFF por padrão (`SITE_NOVO_SALVIA_0712 = false`, `SITE_NOVO_SPLIT_MODE = 'off'`) -> 0 bytes de CSS Luz de set emitidos.
//   R2: Chave ON (`SITE_NOVO_SALVIA_0712 = true` ou `'all'`) -> CSS "Luz de set" (`#121416`, `#f0a44a`, `--sp-base`, `--sp-action`) emitido em:
//       /text-to-video-shorts, /gerador-de-shorts-gratis, /youtube-shorts-title-generator,
//       /how-much-do-instagram-reels-pay, /how-much-do-youtube-shorts-pay, /cheapest-ai-shorts-maker,
//       /ai-kids-cartoon-videos e Footer + Topo5LightNavbar — sem tocar Supabase/cookies/force-static.
//   R3: Paridade absoluta de conteúdo ("só muda a roupa"): tirando tags <style>, o HTML renderizado com a chave ON é
//       caractere por caractere idêntico ao HTML com a chave OFF (mesmo texto citado, tabelas, FAQ, JSON-LD, links e formulários).
//   R4: Caminho até o cadastro testado: /text-to-video-shorts e /gerador-de-shorts-gratis -> /create/film -> /signup (preservação do rascunho).
//   R5: 6 mutantes mortos. Zero rede, zero banco, zero conta, zero render pago.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import vm from 'node:vm'

const runVm = vm.runInNewContext
vm.runInNewContext = (code, context, options = {}) =>
  runVm(code, context, { ...options, timeout: Math.max(options.timeout || 0, 60_000) })

const SALVIA_MOD = 'lib/siteNovoSalvia0712.ts'
const SPLIT_MOD = 'lib/siteNovoSplit0812.ts'
const SEO_MOD = 'lib/siteNovoSeo.ts'
const STYLE_MOD = 'components/siteNovo/seoLuzStyle.ts'
const PAGINA_CLARA_MOD = 'components/seo/paginaClaraStyle.ts'

const plain = ({ children }) => React.createElement('div', null, children)
const passLink = ({ children, ...rest }) => React.createElement('a', rest, children)

const mocks = {
  'lib/analytics.ts': { trackEvent() {}, trackClosedEvent() {}, rememberSignupCampaign() {} },
  'lib/supabase/client.ts': { createClient() { throw new Error('SSR must not request auth') } },
  'components/SiteSettingsMenu.tsx': { __esModule: true, default: () => React.createElement('span', { 'data-mock': 'site-settings' }) },
  'components/NavUgcAdsLink.tsx': { __esModule: true, default: () => null },
  'components/InterfaceLanguage.tsx': {
    UiLabel: ({ children }) => React.createElement(React.Fragment, null, children),
    InterfaceLanguageSelect: () => null,
    useInterfaceLanguage: () => 'en',
    useUiCopy: () => (text) => text,
  },
  'components/home/HomeThreeCards.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'home-cards' }) },
  'app/claude-connector/ShowcaseGrid.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'showcase-grid' }) },
  'components/ExitIntentOffer.tsx': { __esModule: true, default: () => null },
  'components/AgencyVolumeBridge.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'agency-bridge' }) },
  'components/PaidSeedanceBridge.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'seedance-bridge' }) },
  'components/BuyCreatorCta.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'buy-creator-cta' }) },
  'components/ConsentManager.tsx': { __esModule: true, default: () => null, PrivacyChoicesLink: passLink },
  'components/AdvertiserIdentity.tsx': { __esModule: true, default: () => React.createElement('p', { 'data-mock': 'advertiser' }) },
  'components/LiveStatsBadge.tsx': { __esModule: true, default: () => null },
  'components/CostCalculatorLink.tsx': { __esModule: true, default: passLink },
  'components/FooterBusinessLink.tsx': { __esModule: true, default: passLink },
  'components/showcase/ShowcaseLabel.tsx': { __esModule: true, default: () => React.createElement('span', null, 'Showcase') },
  'components/ugc/UgcPages.tsx': { UGC_PAGE_CSS: '.kug{}' },
  'components/ugc/UgcVideo.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'ugc-video' }) },
  'components/kidsCartoon/KidsCtaLink.tsx': { __esModule: true, default: passLink },
  'components/kidsCartoon/KidsVendaCards.tsx': { KidsVendaCards: () => null },
  'app/youtube-shorts-title-generator/PublishKitClient.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'publish-kit' }) },
  'app/cheapest-ai-shorts-maker/ShortCostCalculator.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'short-cost-calc' }) },
  'app/shorts-money-calculator/CalculatorClient.tsx': { __esModule: true, default: () => React.createElement('div', { 'data-mock': 'yt-calc' }) },
}

const cryptoLine = "import { createHash } from 'node:crypto'"
const gh = source('lib/gptHandoff.ts')
assert.ok(gh.includes(cryptoLine), 'gptHandoff crypto anchor')
const baseDeps = {
  'lib/gptHandoff.ts': gh.replace(cryptoLine, "const createHash = () => { throw new Error('Hash outside SSR') }"),
}

const make = (replacements = {}) =>
  offlineModules({ mocks, replacements: { ...baseDeps, ...replacements } })

// As folhas da moldura e do rodapé agora são recursos estáticos. Leia só
// a folha referenciada pelo HTML, mantendo a prova de presença e de reversão.
function withSheets(html, load) {
  return html.replace(/<link rel="stylesheet" href="\/estilos\/(entrada|rodape)\.css\?v=[^"]+" precedence="kineo"\s*\/?>/g, (_, nome) => {
    const css = nome === 'entrada' ? load(PAGINA_CLARA_MOD).paginaClaraStyle : load('lib/ui/footerStyle.ts').footerStyle
    return '<style>' + css + '</style>'
  })
}

const stripStyles = (html) => html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, '')

function withFlagTrue(replacements = {}) {
  const salvia = (replacements[SALVIA_MOD] ?? source(SALVIA_MOD)).replace(
    'export const SITE_NOVO_SALVIA_0712 = false',
    'export const SITE_NOVO_SALVIA_0712 = true',
  )
  return { ...replacements, [SALVIA_MOD]: salvia }
}

function withSplitOff(replacements = {}) {
  const split = (replacements[SPLIT_MOD] ?? source(SPLIT_MOD)).replace(
    /export const SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = '[a-z0-9]+'/,
    "export const SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = 'off'",
  )
  return { ...replacements, [SPLIT_MOD]: split }
}

function withSplitAll(replacements = {}) {
  const split = (replacements[SPLIT_MOD] ?? source(SPLIT_MOD)).replace(
    /export const SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = '[a-z0-9]+'/,
    "export const SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = 'all'",
  )
  return { ...replacements, [SPLIT_MOD]: split }
}

const TARGET_PAGES = [
  { name: 'text-to-video-shorts', file: 'app/text-to-video-shorts/page.tsx', render: (l) => React.createElement(l('app/text-to-video-shorts/page.tsx').default) },
  { name: 'gerador-de-shorts-gratis', file: 'app/gerador-de-shorts-gratis/page.tsx', render: (l) => React.createElement(l('app/gerador-de-shorts-gratis/page.tsx').default) },
  { name: 'youtube-shorts-title-generator', file: 'app/youtube-shorts-title-generator/page.tsx', render: (l) => React.createElement(l('app/youtube-shorts-title-generator/page.tsx').default) },
  { name: 'how-much-do-instagram-reels-pay', file: 'app/how-much-do-instagram-reels-pay/page.tsx', render: (l) => React.createElement(l('app/how-much-do-instagram-reels-pay/page.tsx').default) },
  { name: 'how-much-do-youtube-shorts-pay', file: 'app/how-much-do-youtube-shorts-pay/page.tsx', render: (l) => React.createElement(l('app/how-much-do-youtube-shorts-pay/page.tsx').default) },
  { name: 'cheapest-ai-shorts-maker', file: 'app/cheapest-ai-shorts-maker/page.tsx', render: (l) => React.createElement(l('app/cheapest-ai-shorts-maker/page.tsx').default) },
  { name: 'ai-kids-cartoon-videos', file: 'components/kidsCartoon/KidsCartoonPages.tsx', render: (l) => React.createElement(l('components/kidsCartoon/KidsCartoonPages.tsx').KidsCartoonPage, { lang: 'en' }) },
]

function verify(replacements = {}) {
  // KINEO-SITE-NOVO-TODOS-0812 [dono 08/12 15:07: "Agora, para todos"] — o padrão de produção virou 'all'; o R1 continua provando
  // que, com a chave em 'off', as páginas citadas pelo ChatGPT emitem 0 bytes da roupa nova (a reversão precisa disso).
  const defaultLoader = make(replacements)
  const offLoader = make(withSplitOff(replacements))
  const onLoader = make(withFlagTrue(withSplitOff(replacements)))
  const splitAllLoader = make(withSplitAll(replacements))

  // R1: chave OFF
  assert.equal(offLoader(SALVIA_MOD).SITE_NOVO_SALVIA_0712, false, 'R1 SITE_NOVO_SALVIA_0712 default false')
  assert.ok(['off', 'internal', 'all'].includes(defaultLoader(SPLIT_MOD).SITE_NOVO_SPLIT_MODE), 'R1 SITE_NOVO_SPLIT_MODE padrão off, internal ou all')
  assert.equal(offLoader(SPLIT_MOD).SITE_NOVO_SPLIT_MODE, 'off', 'R1 withSplitOff troca a linha do padrão')
  assert.equal(splitAllLoader(SPLIT_MOD).SITE_NOVO_SPLIT_MODE, 'all', 'R2 withSplitAll troca a linha do padrão')
  assert.equal(offLoader(SEO_MOD).isSiteNovoPublicSeoActive(), false, 'R1 public SEO helper default false')
  assert.equal(onLoader(SEO_MOD).isSiteNovoPublicSeoActive(), true, 'R2 public SEO helper active when flag true')
  assert.equal(splitAllLoader(SEO_MOD).isSiteNovoPublicSeoActive(), true, 'R2 public SEO helper active when mode all')

  const luzTokens = ['--set-night-base: #121416', '--set-night-action: #f0a44a', '--set-day-action: #9a5207']

  // R1 + R2 + R3: All ChatGPT-cited pages + Footer
  for (const target of TARGET_PAGES) {
    const htmlOff = withSheets(renderToStaticMarkup(target.render(offLoader)), offLoader)
    const htmlOn = withSheets(renderToStaticMarkup(target.render(onLoader)), onLoader)

    for (const marker of luzTokens) {
      assert.equal(htmlOff.includes(marker), false, `R1 OFF omits Luz token (${marker}) on ${target.name}`)
      assert.equal(htmlOn.includes(marker), true, `R2 ON injects Luz token (${marker}) on ${target.name}`)
    }

    assert.equal(
      stripStyles(htmlOn),
      stripStyles(htmlOff),
      `R3 0-diff DOM/text/tables/forms/JSON-LD parity (outside <style>) on ${target.name}`,
    )
  }

  // Topo5LightNavbar parity & tokens
  const t5Off = renderToStaticMarkup(React.createElement(offLoader('components/seo/Topo5LightNavbar0712.tsx').Topo5LightNavbar, { pageKey: 'canYouMonetizeAiVideos' }))
  const t5On = renderToStaticMarkup(React.createElement(onLoader('components/seo/Topo5LightNavbar0712.tsx').Topo5LightNavbar, { pageKey: 'canYouMonetizeAiVideos' }))
  assert.equal(t5Off.includes('--set-night-action: #f0a44a'), false, 'R1 Topo5LightNavbar OFF clean')
  assert.equal(t5On.includes('--set-night-action: #f0a44a'), true, 'R2 Topo5LightNavbar ON injects Luz')
  assert.equal(stripStyles(t5On), stripStyles(t5Off), 'R3 Topo5LightNavbar 0-diff HTML outside <style>')

  // R3b: Literal structure check on text-to-video & gerador-de-shorts-gratis
  const t2vHtml = renderToStaticMarkup(TARGET_PAGES[0].render(onLoader))
  assert.ok(t2vHtml.includes('Turn Text Into a Finished YouTube Short'), 'R3 text-to-video H1 preserved')
  assert.ok(t2vHtml.includes('action="/create/film"'), 'R4 text-to-video form routes to /create/film')
  const geradorHtml = renderToStaticMarkup(TARGET_PAGES[1].render(onLoader))
  assert.ok(geradorHtml.includes('Crie um Short'), 'R3 gerador-pt H1 preserved')
  assert.ok(geradorHtml.includes('action="/create/film"'), 'R4 gerador-pt form routes to /create/film')

  // R4: Conversion click-to-signup path (/text-to-video-shorts -> /create/film -> /signup draft preserved)
  const entry = onLoader('lib/create/entry.ts')
  assert.equal(
    entry.publicCreateCtaHref('/signup?prompt=Why+the+Door+to+Hell+is+still+burning&create_intent=fast&intent_campaign=text_to_video_shorts'),
    '/create/film?intent_campaign=text_to_video_shorts&ideia=Why+the+Door+to+Hell+is+still+burning',
    'R4 click from text-to-video-shorts example enters /create/film with idea and campaign intact',
  )
  assert.equal(
    entry.publicCreateCtaHref('/signup?prompt=Ideia+em+portugues&create_intent=fast&intent_campaign=seo_gerador_pt&language=pt'),
    '/create/film?intent_campaign=seo_gerador_pt&language=pt&ideia=Ideia+em+portugues',
    'R4 click from gerador-de-shorts-gratis enters /create/film with pt language intact',
  )
  const formSrc = replacements['app/youtube-shorts-from-topic/TopicGeneratorForm.tsx'] ?? source('app/youtube-shorts-from-topic/TopicGeneratorForm.tsx')
  assert.ok(formSrc.includes("publicCreateCtaHref('/studio').startsWith('/create/film')"), 'R4 form uses /create/film public editor')
  assert.ok(formSrc.includes("action={formAction}"), 'R4 form preserves action={formAction}')

  const previewHelper = onLoader('lib/create/homeFilmSignupReceipt.ts')
  assert.equal(
    previewHelper.homeFilmDraftFromPath('/create/film?draft=11111111-1111-4111-8111-111111111111&volta=1'),
    '11111111-1111-4111-8111-111111111111',
    'R4 /create/film -> /signup draft recovery intact',
  )
}

verify()

const sub = (file, a, b) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(a).length, 2, `unique mutant anchor in ${file}: ${a}`)
  return { [file]: s.replace(a, b) }
}

const MUTANTS = [
  ['M1 default salvia flag flipped true -> fails R1', sub(SALVIA_MOD, 'export const SITE_NOVO_SALVIA_0712 = false', 'export const SITE_NOVO_SALVIA_0712 = true')],
  ['M2 isSiteNovoPublicSeoActive hardcoded false -> fails R2', sub(SEO_MOD, 'return flag === true || mode === \'all\'', 'return false')],
  ['M3 PaginaClaraTopo skips SEO_LUZ_STYLE_CSS -> fails R2', sub(PAGINA_CLARA_MOD, "isSiteNovoPublicSeoActive() ? CSS + '\\n' + SEO_LUZ_STYLE_CSS + CENA_STYLE_CSS : CSS", 'CSS')],
  ['M4 Luz de set amber token stripped from CSS -> fails R2', sub(STYLE_MOD, '--set-night-action: #f0a44a;', '--set-night-action: #0A5CFF;')],
  ['M5 cited heading modified on text-to-video-shorts -> fails R3', sub('app/text-to-video-shorts/page.tsx', 'Turn Text Into a Finished YouTube Short', 'Changed Heading')],
  ['M6 TopicGeneratorForm breaks /create/film action -> fails R4', sub('app/youtube-shorts-from-topic/TopicGeneratorForm.tsx', 'action={formAction}', 'action="/broken"')],
]

for (const [label, rep] of MUTANTS) {
  let caught = false
  try {
    verify(rep)
  } catch {
    caught = true
  }
  assert.equal(caught, true, `mutant failed as expected: ${label}`)
  console.log(`PASS mutant ${label}`)
}

console.log(`PASS site-novo-seo-chatgpt-0812: 7 ChatGPT-cited templates + Topo5 + Footer + /create/film->/signup path + ${MUTANTS.length}/${MUTANTS.length} mutants`)
