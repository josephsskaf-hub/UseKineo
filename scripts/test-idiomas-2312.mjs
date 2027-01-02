// Languages of the site, 23/12: en, es, de, fr, it, ru, he, nl, pl in the menu, no Portuguese, Hebrew from right to left
// and never as a language of films, voices or addresses.
import assert from 'node:assert/strict'
import { arquivoDaHome, frasesDaHome, idiomasDaHome } from './test-support/frases-da-home.mjs'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const MENU = ['en', 'es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']
const F = {
  menu: 'lib/ui/interfaceLanguage.ts', loaders: 'lib/ui/interfaceDictionaries.ts', context: 'components/InterfaceLanguage.tsx',
  text: 'lib/home/homeZeroTexto.ts', he: 'lib/ui/interface/he.ts', ru: 'lib/ui/interface/mais/ru.ts',
  de: 'lib/ui/interface/mais/de.ts', es: 'lib/ui/interface/mais/es.ts', consent: 'lib/consent.ts', opening: 'components/homeZero/Palco.tsx',
  studio: 'app/claude-connector/StudioSection.tsx', kids: 'components/kidsCartoon/KidsCartoonPages.tsx', baby: 'components/kidsCartoon/BabyPodcastPages.tsx',
  effects: 'app/effects/EffectPageClient.tsx', footer: 'components/Footer.tsx', css: 'components/homeZero/homeZero.css',
  walker: 'components/NaLingua.tsx', flow: 'components/fluxoA/useFluxoCopy.ts', flowText: 'lib/ui/fluxoACopy.json', citation: 'components/seo/TrafficCitation2310.tsx',
  fluxCss: 'components/fluxoA/fluxoA.css', reviewCss: 'components/create/fluxo-filme.css', questions: 'components/premiere/EsperaPerguntas0511.tsx',
  film: 'app/(dashboard)/generate/GenerateClient.tsx', cartoon: 'components/kidsCartoon/KidsCartoonTemplate.tsx',
  pricing: 'app/pricing/PricingClient.tsx', saving: 'lib/annualSavingCopy.ts', cartoonBack: 'components/kidsCartoon/CartoonCheckoutBack.tsx', stalled: 'lib/growth/checkoutFallbackTruth.ts',
  filmReady: 'components/video/WaitingFilm3112.tsx', pl: 'lib/ui/interface/mais/pl.ts', account: 'components/auth/useGuestReturn.ts', fr: 'lib/entrega/freeFilmNotice2212.ts',
}
const fields = s => (s.match(/\{\w+\}/g) || []).sort()
const numbers = s => (s.match(/\d+(?:[.,]\d+)?/g) || []).sort()
// The number is written in words in Hebrew.
const IN_WORDS = /^(#1-ranked|3D figurine|You become a collectible 3D|Editable 3D cartoon|1 film$|Yes — Kineo includes)/

const CONSENT_GERMAN = load => load(F.consent).CONSENT_COPY.de

async function check(overrides = {}) {
  const load = loader({ 'next/navigation': { usePathname: () => '/' } }, overrides)
  const src = k => overrides[F[k]] ?? read(F[k])
  const L = load(F.menu)

  // The menu.
  assert.deepEqual(Array.from(L.menuLanguages(), o => o.code), MENU, 'menu')
  assert.equal(L.menuLanguages().find(o => o.code === 'he').native, 'עברית')
  assert.equal(L.preferredInterface('pt'), 'en', 'a saved Portuguese falls back to English')
  assert.equal(L.preferredInterface(null), 'en', 'English until somebody chooses')
  for (const code of MENU) assert.equal(L.interfaceLanguageIsRtl(code), code === 'he', 'direction of ' + code)
  assert.doesNotMatch(src('context'), /navigator\.language/, 'only the person changes the language')

  // Hebrew translates the interface and nothing else.
  assert.equal(L.INTERFACE_LANGUAGE_OPTIONS.length, 16, 'catalogue of films and addresses')
  assert.equal(L.parseInterfaceLanguage('he'), 'en', 'Hebrew is not a film language')
  const { EFFECT_PAGE_LANGUAGES } = load('lib/clips/clipEffectPages')
  assert.ok(!Array.from(EFFECT_PAGE_LANGUAGES, x => x.code ?? x).includes('he'), 'no Hebrew address')
  assert.match(src('effects'), /\{choices\.map\(option =>/, 'the effect page only offers addresses that exist')
  const language = code => {
    const React2 = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code } : v } }
    const C = loader({ react: React2, 'next/navigation': { usePathname: () => '/' } }, overrides)(F.context)
    let seen, notices
    renderToStaticMarkup(React.createElement(() => { seen = C.useInterfaceLanguage(); notices = C.useInterfaceLanguage('avisos'); return null }))
    return { seen, notices, select: renderToStaticMarkup(React.createElement(C.InterfaceLanguageSelect)) }
  }
  assert.equal(language('he').seen, 'en', 'tables without Hebrew get English')
  assert.equal(language('ru').seen, 'ru')
  assert.equal(language('he').notices, 'he', 'written notices know Hebrew')
  assert.match(language('he').select, /<option value="he" lang="he" dir="rtl" selected="">עברית/, 'the menu keeps showing Hebrew')
  assert.doesNotMatch(language('en').select, /Português/)

  // The dictionaries.
  const { loadInterfaceDictionary } = load(F.loaders)
  const { INTERFACE_BOTOES_0411 } = load('lib/ui/interfaceBotoes0411')
  const series = JSON.parse(read('lib/ui/seriesCopy.json')), refined = JSON.parse(read('lib/ui/refinementCopy.json'))
  const TEXTO_ZERO = frasesDaHome(load)
  const german = await loadInterfaceDictionary('de'), text = {}
  for (const code of ['ru', 'he', 'nl', 'pl']) {
    const dict = await loadInterfaceDictionary(code)
    text[code] = en => dict[en] ?? refined[code]?.[en]
    assert.ok(INTERFACE_BOTOES_0411[code]?.['Get started'], 'button of ' + code)
    for (const en of Object.keys(TEXTO_ZERO)) assert.ok(text[code](en)?.trim(), `home in ${code}: ${en}`)
    const missing = Object.keys(series.de).filter(en => !text[code](en))
    assert.ok(missing.length < 60, `series in ${code}: ${missing.length} missing`)
    for (const [en, t] of Object.entries(dict)) {
      assert.ok(t.trim(), `${code} empty: ${en}`)
      assert.deepEqual(fields(t), fields(en), `${code} fields: ${en}`)
      if (/Kineo/.test(en)) assert.match(t, /Kineo/, `${code} name: ${en}`)
      for (const plan of ['Starter', 'Kling', 'ChatGPT', 'MP4']) if (en.includes(plan)) assert.ok(t.includes(plan), `${code} ${plan}: ${en}`)
    }
  }
  const he = load(F.he).DICT
  for (const [en, t] of Object.entries(he)) {
    if (!IN_WORDS.test(en)) assert.deepEqual(numbers(t), numbers(en), 'he numbers: ' + en)
    if (/[a-z]{4}/.test(en) && !/^[A-Z][\w.]*(?: [A-Z\d][\w.]*)*$/.test(en)) assert.ok(/[\u0590-\u05ff]/.test(t), 'not in Hebrew: ' + en)
  }
  assert.ok(Object.keys(german).filter(en => !text.he(en)).length <= 60, 'Hebrew follows the German one')
  for (const code of ['es', 'de', 'fr', 'it', 'ru', 'nl', 'pl']) for (const [en, t] of Object.entries(load(`lib/ui/interface/mais/${code}`).DICT)) assert.deepEqual(numbers(t), numbers(en), `${code} numbers: ${en}`)

  // Plans, free line and footer in every language, with the numbers that came from the code.
  const { SHOWCASE_FREE_FILM_LINE } = load('lib/home/twoDoorsShowcase')
  assert.match(src('opening'), /\{t\(SHOWCASE_FREE_FILM_LINE\)\}/, 'free line goes through the languages')
  const INTERFACE = [SHOWCASE_FREE_FILM_LINE, 'What’s included', '/mo', '≈ 1 finished film — 7 AI scenes', '≈ 23 finished films — 164 AI scenes', 'About Kineo', 'How Kineo works',
    'Formats, credits and common questions', 'Free tools', 'Compare', 'Privacy Policy', 'Your privacy choices · Do not sell or share', 'Refunds', 'Launched on Fazier', 'is live',
    'Secure checkout by Stripe · Cancel in one click · Credits refunded automatically if a render fails', 'From one idea to a faceless YouTube Short.', 'Continue with {name}',
    // creation, review, waiting, ready, failure and the window without credits
    'Review your script', 'Uses 35 of your 400 credits', 'Looks right — create my film', 'Nothing is charged until you confirm', 'Usually ready in 5–12 minutes. Stay on this page and your film plays right here the moment it\'s done — if you need to leave, we\'ll email you the link.',
    'Your film is ready', 'Download MP4', 'Your film didn\'t finish', 'No credits were charged for this attempt.', 'You\'re out of credits', 'This film on Standard = 35 credits. You have 0.', 'Covers this video · 40 credits available', 'Maybe later',
    '35-second cartoon · 20 credits · you have 400 → 380 left', 'Make another cartoon', 'Your cartoon is ready', 'Watch', 'Sign in to save your idea.', 'Continue with Google',
    // plans
    'Compare starting prices', '1 standard film per month · 60 s', '9 standard films per month · 60 s', 'Every paid plan includes', 'Full refund within 7 days on monthly, 14 days on annual', 'Do I need a credit card to start?',
    // plans by the year
    '/month, $76 billed yearly', 'Charged in BRL: R$ 377,90/yr', 'Charged in BRL: R$ 1.637,90/yr', '100 projects · files stay while your account is active', '500 projects · files stay while your account is active', 'Each count assumes you use all monthly credits on that engine.',
    // the first-month offer, with both clocks, and the free film on the plans page
    'January offer: 50% off the first month ends in 30d 14h', 'January offer: 50% off the first month ends in 2:41:07', 'January only', '50% off your first month', 'Or start with a plan:', 'first month from $4.50 in January', 'first month from $5 in January',
    'Holiday offer: 30% off the first month ends in 6d 22h', 'Holiday offer: 30% off the first month ends in 2:41:07', 'Your 30% off the first month ends in 2:41:07', 'Your 50% annual offer ends in 2:41:07', 'Your 50% ends in 2:41:07',
    'Up to 50%', 'Save 30%', 'first month, then $9/month', 'save $2.70', 'save $6', '30% off your first month', 'Charged in BRL: R$ 34,93 first month, then R$ 49,90/mo', 'Your 30% off the first month has ended — this is the regular price.',
    'Make your first 15-second film free — no card', 'Type an idea and get a narrated film with voice and captions. Free in supported countries; the free film carries a watermark.', 'Your last idea is already filled in.', 'Make my free film',
    '289 films made on Kineo by 244 creators in the last 30 days', '289 films made on Kineo in the last 30 days',
    // the free-film line and the way in from the editor
    'First film free', 'Make it', 'Dismiss', 'Log in']
  const { RESERVA: reserva } = load('lib/ui/interfaceReserva') // KINEO-IDIOMA-SO-O-SEU-2512: the tables that arrive once somebody leaves English
  for (const code of MENU.slice(1)) {
    const dict = await loadInterfaceDictionary(code)
    const React2 = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code, dict, reserva } : v } }
    const C = loader({ react: React2, 'next/navigation': { usePathname: () => '/' } }, overrides)(F.context)
    const say = en => { let t; renderToStaticMarkup(React.createElement(() => { t = C.useUiCopy()(en); return null })); return t }
    for (const en of INTERFACE) {
      assert.notEqual(say(en), en, `still in English in ${code}: ${en}`)
      assert.deepEqual(numbers(say(en)), numbers(en), `amounts in ${code}: ${en}`)
      if (!en.includes('{')) assert.ok(renderToStaticMarkup(React.createElement(C.UiLabel, null, en)).replaceAll('&#x27;', "'").includes(say(en).slice(0, 12)), `label in ${code}: ${en}`)
    }
  }

  // Log in and sign up: six languages live in their own table and the others come from the dictionary, phrase by phrase.
  const account = load('lib/auth/accountWords'), keys = [...read('lib/auth/accountWords.ts').matchAll(/^  (\w+): \[/gm)].map(m => m[1])
  assert.ok(keys.length > 60, 'the table of the account screens')
  for (const code of ['ru', 'he', 'nl', 'pl']) {
    const dict = await loadInterfaceDictionary(code)
    const React2 = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code, dict, reserva } : v } }
    const { useAccountCopy } = loader({ react: React2, 'next/navigation': { usePathname: () => '/' } }, overrides)(F.account)
    let seen; renderToStaticMarkup(React.createElement(() => { seen = useAccountCopy(); return null }))
    for (const k of keys) { const en = account.accountWords('en')(k); assert.notEqual(seen.words(k), en, `account still in English in ${code}: ${en}`); assert.deepEqual(fields(seen.words(k)), fields(en), `fields in ${code}: ${en}`) }
    assert.equal(seen.language, code === 'he' ? 'en' : code, 'what the account remembers does not change')
  }

  // The walker: English stays as it came, only our phrases change and a field, a component or a person's text never do.
  const { montaNaLingua, trechoNaLingua } = load(F.walker)
  const h = React.createElement, words = { 'See plans': 'Tarife', 'You have {1} credits': 'Du hast {1} Credits', Ready: 'Fertig' }
  const say2 = en => words[en] ?? en.replace(/^You have (\d+) credits$/, 'Du hast $1 Credits')
  const html = (node, rtl) => renderToStaticMarkup(montaNaLingua(node, say2, rtl))
  assert.equal(html(h('p', null, 'You have ', 12, ' credits')), '<p>Du hast 12 Credits</p>', 'pieces become one phrase')
  assert.equal(html(h('a', { title: 'See plans' }, 'See plans →')), '<a title="Tarife">Tarife →</a>')
  assert.equal(html(h('a', null, 'See plans →'), true), '<a>Tarife ←</a>', 'arrow of a translated button')
  assert.equal(html(h('a', null, 'Kineo →'), true), '<a>Kineo ←</a>', 'arrow of a name')
  assert.equal(html(h('p', null, 'my idea → my film'), true), '<p>my idea → my film</p>', 'the arrow inside a sentence stays')
  assert.equal(html(h('div', null, h('textarea', { defaultValue: 'Ready' }), h('style', null, 'Ready'))), '<div><textarea>Ready</textarea><style>Ready</style></div>', 'what the person writes stays')
  const Own = () => h('b', null, 'Ready')
  assert.equal(html(h('div', null, h(Own), h('i', null, 'Ready'))), '<div><b>Ready</b><i>Fertig</i></div>', 'a component takes care of itself')
  const warned = [], keep = console.error
  console.error = (...a) => warned.push(a[0])
  try { html(h('div', null, 'x', [h('i', null, 'Ready'), h('b', null, 'Ready')])) } finally { console.error = keep }
  assert.deepEqual(warned.filter(w => /key/.test(w)).length <= 1, true, 'group of siblings')
  assert.equal(trechoNaLingua('  ✓ Ready ', say2), '  ✓ Fertig ')
  assert.doesNotMatch(src('context'), /__faltas|TEMP/, 'no measuring tool left behind')

  // Creation screens: every phrase in every language of the menu, and the request goes on as before.
  const flow = JSON.parse(src('flowText'))
  overrides = { ...overrides, [F.filmReady]: src('filmReady').replace('function Card(', 'export function Card(') }
  assert.deepEqual(Object.keys(flow).sort(), MENU.slice(1).sort(), 'languages of the creation screens')
  const inside = async (code, make, stubs = {}, state) => {
    const dict = code === 'en' ? {} : await loadInterfaceDictionary(code)
    const React2 = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code, dict, reserva } : v }, ...(state ? { useState: () => [state, () => {}] } : {}) }
    const l = loader({ '@/lib/ui/useTextosCriacao': { useTextosCriacao: idioma => ({ fluxo: flow[idioma] }) }, ...stubs, react: React2, 'next/navigation': { usePathname: () => '/' }, 'next/link': Object.assign(p => h('a', { href: p.href }, p.children), { default: p => h('a', { href: p.href }, p.children) }) }, overrides)
    return renderToStaticMarkup(h(make(l)))
  }
  const example = 'An old robot finds the last green leaf in the world.'
  const sent = l => { const { useIdeiaDoExemplo } = l(F.flow); return () => useIdeiaDoExemplo()(example) }
  const shown = l => { const { useFluxoCopy } = l(F.flow); return () => useFluxoCopy()(example) }
  assert.equal(await inside('he', sent), example, 'Hebrew goes to the server')
  assert.equal(await inside('he', shown), flow.he[example])
  assert.equal(await inside('de', sent), flow.de[example])
  assert.match(src('film'), /narrationLanguage\(linguaDoPedido\) \?\? language/, 'language of the film request')
  assert.match(src('cartoon'), /isKidsCartoonLanguage\(linguaDoPedido\) \? linguaDoPedido/, 'language of the cartoon request')

  // Right to left: the empty field asks from the right, a scene keeps the side of its own text, nothing is held at the left.
  assert.match(src('fluxCss'), /\[dir=rtl\] \.fa \.fa-texto:placeholder-shown \{ direction:rtl;/, 'side of the empty field')
  assert.match(src('reviewCss'), /\.ff-cena-texto\{unicode-bidi:plaintext;/, 'side of a scene')
  for (const k of ['reviewCss', 'questions']) assert.doesNotMatch(src(k), /text-align: ?left|textAlign: ?'left'/, `held at the left: ${F[k]}`)

  // The table, the questions and About Kineo of the home follow the menu; in English they are the same page.
  const table = l => l(F.citation).CitationDetails, about = l => l(F.citation).CitationDirectAnswer
  const page = (pick, props) => l => { const C = pick(l); return () => h(C, props) }
  const phrases = html => [...html.replace(/<style[\s\S]*?<\/style>/g, '').matchAll(/>([^<>]*[A-Za-z]{3}[^<>]*)</g)].map(m => m[1].trim())
  for (const pick of [table, about]) {
    const english = phrases(await inside('en', page(pick, { page: 'home' })))
    assert.ok(english.length)
    for (const code of MENU.slice(1)) {
      const left = phrases(await inside(code, page(pick, { page: 'home' }))).filter(x => english.includes(x) && !/^(?:Plan|Credits|Starter|Creator|Studio|FAQ|60 s requested.*)$/.test(x))
      assert.deepEqual(left, [], `home still in English in ${code}`)
    }
  }
  assert.equal(await inside('de', page(about, { page: 'horror' })), await inside('en', page(about, { page: 'horror' })), 'cited pages keep their language')

  // The yearly saving of the plans: the words the plans page asks for, after the page itself was translated.
  const name = src('pricing').match(/annualSavingWords\((\w+)\)/)[1], asked = src('pricing').match(new RegExp(`const ${name} = useInterfaceLanguage\\(([^)]*)\\)`))[1]
  const saving = l => {
    const { annualSavingWords } = l(F.saving), { useInterfaceLanguage } = l(F.context), { useNaLingua } = l(F.walker)
    return () => {
      const w = annualSavingWords(useInterfaceLanguage(...(asked ? [asked.slice(1, -1)] : [])))
      return useNaLingua()(h('span', null, w.save, ' ', h('b', null, 'X', w.month), ' · ', h('b', null, 'Y', w.year), ' ', w.vs))
    }
  }
  const plain = html => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'")
  const { ANNUAL_SAVING_COPY } = load(F.saving)
  for (const code of MENU) {
    const w = ANNUAL_SAVING_COPY[code]
    assert.equal(plain(await inside(code, saving)), `${w.save} X${w.month} · Y${w.year} ${w.vs}`, 'yearly saving in ' + code)
  }

  // Arrows of the way back and of the way forward follow the side of the language.
  const { checkoutFallbackCopy } = load(F.stalled)
  const actor = { '@/components/AccountActorContext': { useAccountActor: () => 'a' } }
  for (const code of MENU) {
    for (const kind of ['stripe_direct', 'idempotent_retry']) assert.ok(checkoutFallbackCopy({ kind, language: code }).actionLabel.endsWith(code === 'he' ? ' ←' : ' →'), 'forward arrow in ' + code)
    assert.match(await inside(code, l => l(F.cartoonBack).default, actor, { actor: 'a', href: '/create/cartoon?x=1' }), code === 'he' ? />→/ : />←/, 'back arrow in ' + code)
  }

  // The finished film announced on the home.
  const film = { id: '11111111-2222-4333-8444-555555555555', title:'Orion', src:'https://local.invalid/film.mp4' }
  // Serve o cartão real já montado no seu lugar, sem executar a consulta no SSR.
  const ready = code => inside(code, l => {
    const C = l(F.filmReady).Card
    return () => h(C, { films:[film], actor:'a', onde:'/', open:false })
  }, { 'react-dom': { createPortal: node => node } }, true)
  const english = await ready('en')
  assert.match(english, /Your film is ready.*Watch your film.*aria-label="Close"/)
  for (const code of MENU.slice(1)) {
    const card = await ready(code)
    assert.match(card, /waiting-watch.*waiting-close/, code)
    for (const key of ['Your film is ready','Watch your film']) {
      assert.ok(card.includes(flow[code][key]), 'finished film on the home in ' + code)
    }
    assert.doesNotMatch(card, /Your film|Watch your film|aria-label="Close"/, 'finished film on the home in ' + code)
  }

  // One way of talking to the person in each language, and counts that hold for 2, 3 and 4.
  for (const file of [F.he, F.flowText, F.stalled, F.fr, F.consent, 'lib/renderWaitCopy.ts', 'lib/growth/telaPronta2212.ts', 'components/growth/SameFilmReceiptReturn.tsx', 'components/VideoQualityFailurePanel.tsx'])
    assert.doesNotMatch(overrides[file] ?? read(file), /(?<![א-ת])ו?ש?מ?(?:שלך|לך)(?![א-ת])/, 'singular in Hebrew: ' + file)
  assert.doesNotMatch(Object.values(CONSENT_GERMAN(load)).join(' '), /\bIhre?[nrms]?\b/, 'formal German')
  assert.doesNotMatch(src('fr'), /\bchoisis\b|\bTon\b/, 'familiar French')
  for (const k of ['pl', 'ru']) for (const [en, x] of Object.entries(load(F[k]).DICT)) assert.doesNotMatch(x, /(?:–|mniej niż |чем за )\{\d\} минут|(?:–|mniej niż |poniżej )\{\d\} minut/, `minutes that break in ${k}: ${en}`)

  // Short notices of waiting and paying, and the cookie notice.
  const NOTICES = { 'lib/renderWaitCopy.ts': 1, 'lib/growth/telaPronta2212.ts': 1, 'lib/growth/ofertaMesmoFilme0712.ts': 1, 'lib/growth/checkoutFallbackTruth.ts': 1, 'lib/entrega/freeFilmNotice2212.ts': 1,
    'lib/cinematic/qualityFailureUi.ts': 1, 'lib/annualSavingCopy.ts': 1, 'lib/kidsCartoon/cartoonPlanCopy.ts': 1, 'lib/create/scenePlanning.ts': 3, 'components/VideoQualityFailurePanel.tsx': 1,
    'components/premiere/FilmDeliveryPlanOffer.tsx': 1, 'components/growth/FirstFilmSample.tsx': 1, 'components/growth/SameFilmReceiptReturn.tsx': 1, 'app/checkout/cancelled/StarterRetryTerms.tsx': 1 }
  for (const [file, tables] of Object.entries(NOTICES)) for (const code of ['it', 'ru', 'he', 'nl', 'pl'])
    assert.ok(((overrides[file] ?? read(file)).match(new RegExp(`(?:^|[\\s{,])${code}: ?[\\[{(\`'"]`, 'gm')) || []).length >= tables, `notice without ${code}: ${file}`)
  const { CONSENT_COPY, consentCopyFor } = load(F.consent)
  for (const code of MENU) {
    assert.equal(consentCopyFor(code), CONSENT_COPY[code], 'cookie notice in ' + code)
    assert.deepEqual(Object.keys(CONSENT_COPY[code] ?? {}), Object.keys(CONSENT_COPY.en), 'cookie notice fields in ' + code)
    for (const tool of ['Google Ads', 'TikTok', 'Microsoft Clarity']) assert.ok(CONSENT_COPY[code].body.includes(tool), `${tool} in ${code}`)
  }

  // No Portuguese in sight on the pages everybody opens. The Portuguese pages stay where they are.
  const Link = p => React.createElement('a', { href: p.href, className: p.className }, p.children)
  const studio = renderToStaticMarkup(React.createElement(loader({ 'next/link': Link, './ConnectPanel': { CopyField: () => null } }, overrides)(F.studio).default))
  assert.ok(studio.includes('Make films with Kineo Studio in Claude'), 'Claude heading')
  assert.match(studio, /In ChatGPT <a [^>]*>AI Video Generator by Kineo ↗<\/a>[^]*choose Install plugin\./, 'English ChatGPT instructions')
  assert.doesNotMatch(studio, /Em português|conector|roteiros|Personalizar/, 'Portuguese on the connector page')
  for (const page of ['kids', 'baby']) assert.doesNotMatch(src(page), /'Português'|>Português</, 'Portuguese link: ' + page)

  // No Portuguese on the new home and in the footer.
  for (const others of Object.values(TEXTO_ZERO)) assert.equal(others.length, 4, 'es, de, fr, it')
  const copies = idiomasDaHome.map(arquivoDaHome).map(file => overrides[file] ?? read(file))
  assert.doesNotMatch([src('text'), ...copies].join('\n'), /\bpt\b|vídeo|você|ções/, 'Portuguese on the home')
  assert.doesNotMatch(src('footer'), /gerador-de-shorts|\(PT\)/, 'Portuguese in the footer')
  assert.ok(fs.existsSync('app/gerador-de-shorts-gratis/page.tsx'), 'the page stays')

  // The home mirrors: no text hangs from a fixed side.
  const css = src('css')
  assert.doesNotMatch(css, /text-align:(?:left|right)|margin-(?:left|right):auto|padding-(?:left|right):/, 'fixed side')
  for (const part of ['.hz-sombra', '.hz-vai svg', '.hz-fitas i', '.hz-navio', '.hz-fundos::after']) assert.ok(css.includes('[dir=rtl] .hz ' + part), 'mirror of ' + part)
}
// O complemento da home só é pedido depois de montar a tela. A pessoa pode
// trocar de idioma de novo antes da resposta, inclusive voltar ao inglês.
async function trocaNaHome() {
  let language = 'en', state = null, effect, updates = 0
  const pedidos = []
  const doubles = {
    react: { ...React, useEffect: run => { effect = run }, useState: () => [state, value => { state = value; updates++ }] },
    '@/components/InterfaceLanguage': { useInterfaceLanguage: () => language, useUiCopy: () => en => en },
  }
  for (const code of idiomasDaHome) {
    const tabela = loader()(arquivoDaHome(code))
    Object.defineProperty(doubles, '@/lib/ui/homeZero/' + code, { get() { pedidos.push(code); return tabela } })
  }
  const { useTextoZero, carregaTextoZero } = loader(doubles)(F.text)
  const label = () => useTextoZero()('Generate video')
  assert.equal(label(), 'Generate video')
  effect()
  language = 'es'
  assert.equal(label(), 'Generate video')
  assert.deepEqual(pedidos, [], 'nenhum complemento no servidor ou na hidratação')
  const saiu = effect()
  const espanhol = carregaTextoZero('es')
  assert.equal(espanhol, carregaTextoZero('es'), 'um pedido para vários componentes')
  saiu()
  language = 'de'
  assert.equal(label(), 'Generate video')
  effect()
  await Promise.all([espanhol, carregaTextoZero('de')])
  assert.deepEqual(pedidos, ['es', 'de'])
  assert.equal(updates, 1, 'a resposta antiga não atualiza a tela')
  assert.equal(label(), 'Video erstellen')
  language = 'es'
  assert.equal(label(), 'Generar video')
  for (const code of ['fr', 'it']) {
    language = code
    assert.equal(label(), 'Generate video', 'a tradução anterior não vaza')
    effect()
    await carregaTextoZero(code)
    assert.equal(label(), loader()(arquivoDaHome(code)).DICT['Generate video'])
  }
  for (const code of MENU.filter(code => !idiomasDaHome.includes(code))) {
    language = code
    assert.equal(label(), 'Generate video')
    assert.equal(effect(), undefined)
    assert.equal(carregaTextoZero(code), null)
  }
  assert.deepEqual(pedidos, idiomasDaHome)
}
await trocaNaHome()
await check()

const broken = [
  [F.pricing, "const menuLanguage = useInterfaceLanguage('avisos')", 'const menuLanguage = useInterfaceLanguage()', /yearly saving in he/],
  [F.cartoonBack, "interfaceLanguageIsRtl(lang) ? '→' : '←'", "'←'", /back arrow in he/],
  [F.stalled, "(language === 'he' ? ' ←' : ' →')", "' →'", /forward arrow in he/],
  [F.filmReady, "t('Your film is ready')", "'Your film is ready'", /finished film on the home in es/],
  [F.filmReady, "t('Watch your film')", "'Watch your film'", /finished film on the home in es/],
  [F.filmReady, "t('Close')", "'Close'", /finished film on the home in es/],
  [F.he, 'הסיפור שלכם', 'הסיפור שלך', /singular in Hebrew/],
  [F.consent, 'Mit deiner Zustimmung', 'Mit Ihrer Zustimmung', /formal German/],
  [F.fr, 'Votre premier film n’est', 'Ton premier film n’est', /familiar French/],
  [F.pl, '{1}–{2} min.', '{1}–{2} minut.', /minutes that break in pl/],
  [F.context, "&& uso !== 'avisos'", '', /written notices know Hebrew/],
  [F.context, "    ?? pelaForma(normalized, (forma) => language === 'es' ? reserva?.maisEs[forma] : dict?.[forma])\n", '\n', /still in English in es/],
  [F.context, 'numeros[Number(i) - 1]', 'numeros[0]', /amounts in es/],
  [F.de, "'What’s included': ", "'What is included?': ", /still in English in de: What’s included/],
  [F.es, "'is live': ", "'is  live': ", /still in English in es: is live/],
  [F.opening, '{t(SHOWCASE_FREE_FILM_LINE)}', '{SHOWCASE_FREE_FILM_LINE}', /free line/],
  [F.consent, "  he: {\n    title:", "  iw: {\n    title:", /cookie notice in he/],
  ['lib/renderWaitCopy.ts', '  he: ', '  iw: ', /notice without he/],
  [F.studio, 'Make films with Kineo Studio in Claude', '', /Claude heading/],
  [F.studio, 'steps(CHATGPT_STUDIO_STEPS_EN)', 'steps(CHATGPT_STUDIO_STEPS_PT)', /English ChatGPT instructions/],
  [F.studio, 'PORTUGUES_A_VISTA: boolean = false', 'PORTUGUES_A_VISTA: boolean = true', /Portuguese on the connector page/],
  [F.kids, '>English</Link>', '>Português</Link>', /Portuguese link: kids/],
  [F.baby, '>English</Link>', '>Português</Link>', /Portuguese link: baby/],
  [F.menu, "'ru', 'he', 'nl', 'pl']", "'ru', 'nl', 'pl']", /menu/],
  [F.menu, "['en', 'es', 'de'", "['en', 'pt', 'es', 'de'", /menu/],
  [F.menu, "code: 'he', rtl: true }", "code: 'he' }", /direction of he/],
  [F.menu, "  { code: 'vi', native: 'Tiếng Việt' },", "  { code: 'vi', native: 'Tiếng Việt' }, { code: 'he' as never, native: 'עברית', rtl: true },", /catalogue|menu/],
  [F.context, "language === 'he' && uso !== 'avisos' ? 'en' : language", 'language', /tables without Hebrew/],
  [F.he, "'Generate video': ", "'Generate  video': ", /home in he: Generate video/],
  [F.ru, "'{n} credits every month.': '{n}", "'{n} credits every month.': 'n", /ru fields/],
  [F.effects, '{choices.map(option =>', '{menuLanguages().map(option =>', /addresses that exist/],
  [F.footer, "{ href: '/generador-de-shorts-gratis'", "{ href: '/gerador-de-shorts-gratis', label: 'PT' }, { href: '/generador-de-shorts-gratis'", /Portuguese in the footer/],
  [F.walker, 'PULA.has(el.type)', 'false', /what the person writes stays/],
  [F.walker, "if (rtl) novo = viraSetas(novo)", '', /arrow of a translated button/],
  [F.walker, 'fim - i > 1 ? trechoNaLingua(inteira, t, rtl) : inteira', 'inteira', /pieces become one phrase/],
  [F.flow, '(envio === tela ? t(en) : en)', 't(en)', /Hebrew goes to the server/],
  [F.context, ' ?? reserva.series.es?.[normalized]', '', /label in es/],
  [F.fluxCss, '[dir=rtl] .fa .fa-texto:placeholder-shown', '.nada', /side of the empty field/],
  [F.reviewCss, 'unicode-bidi:plaintext;', '', /side of a scene/],
  [F.questions, "textAlign: 'start'", "textAlign: 'left'", /held at the left/],
  [F.film, 'narrationLanguage(linguaDoPedido)', 'narrationLanguage(capacityLocale)', /language of the film request/],
  [F.citation, 'return home ? <NaLingua>{secao}</NaLingua> : secao', 'return secao', /home still in English in es/],
  [F.de, "'Video duration': ", "'Video  duration': ", /home still in English in de/],
  [F.ru, "'Review your script': ", "'Review  your script': ", /still in English in ru: Review your script/],
  [F.css, '.hz .hz-ver { margin-inline-start:auto;', '.hz .hz-ver { margin-left:auto;', /fixed side/],
]
for (const [file, from, to, reason] of broken) {
  const source = read(file)
  assert.ok(source.includes(from), 'mutation lost its place: ' + from)
  await assert.rejects(check({ [file]: source.replace(from, () => to) }), reason, from)
}
console.log(`Languages · ${MENU.length} in the menu, home, dictionaries, direction · ${broken.length} mutations detected.`)
