// Home of 23/12: the film that fills the screen, the film opened in layers, the wall, what you can create and the plans at the end.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arquivoDaHome, frasesDaHome, idiomasDaHome } from './test-support/frases-da-home.mjs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const { renderToStaticMarkup } = require('react-dom/server')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const HOME = 'components/homeZero/'
const F = {
  opening: HOME + 'Palco.tsx', create: HOME + 'Criar.tsx', steps: HOME + 'Passos.tsx', wall: HOME + 'Parede.tsx', plans: HOME + 'Planos.tsx',
  home: HOME + 'HomeZero.tsx', hooks: HOME + 'emCena.ts', css: HOME + 'homeZero.css', label: HOME + 'Rotulo.tsx',
  scenes: 'lib/home/homeZeroCenas.ts', films: 'lib/home/homeZeroParede.ts', text: 'lib/home/homeZeroTexto.ts',
  cast: 'lib/kidsCartoon/kidsCartoon.ts', box: 'components/home/HomeIdeaBox.tsx', landing: 'app/KineoLanding.tsx', page: 'app/page.tsx', bridge: 'lib/growth/homeReferralBridge.ts',
}
/** Folders whose films carry the mark of the free version in the picture. Checked frame by frame on 23/12. */
const MARKED = /curation-sep|home-real-0812|examples-hd-sep24|examples-sep24|home-films-sep24/
const count = (text, pattern) => (text.match(pattern) || []).length
const exists = url => assert.ok(fs.statSync('public' + url, { throwIfNoEntry: false })?.size > 0, 'missing file ' + url)

/** Frames per second of an MP4, read from its video track. */
function fps(file) {
  const b = fs.readFileSync(file)
  const inside = (start, end, name) => {
    const found = []
    for (let i = start; i + 8 <= end;) {
      const size = b.readUInt32BE(i)
      if (size < 8) break
      if (b.toString('latin1', i + 4, i + 8) === name) found.push([i + 8, i + size])
      i += size
    }
    return found
  }
  const [moov] = inside(0, b.length, 'moov')
  for (const trak of inside(...moov, 'trak')) {
    const [mdia] = inside(...trak, 'mdia'), [hdlr] = inside(...mdia, 'hdlr')
    if (b.toString('latin1', hdlr[0] + 8, hdlr[0] + 12) !== 'vide') continue
    const [mdhd] = inside(...mdia, 'mdhd'), long = b[mdhd[0]] === 1
    const scale = b.readUInt32BE(mdhd[0] + (long ? 20 : 12))
    const [minf] = inside(...mdia, 'minf'), [stbl] = inside(...minf, 'stbl'), [stts] = inside(...stbl, 'stts')
    let frames = 0, time = 0
    for (let i = 0; i < b.readUInt32BE(stts[0] + 4); i++) {
      const n = b.readUInt32BE(stts[0] + 8 + i * 8)
      frames += n
      time += n * b.readUInt32BE(stts[0] + 12 + i * 8)
    }
    return Math.round(frames * scale / time)
  }
  throw Error('no video track in ' + file)
}

/** Width and height of an MP4, read from the picture entry of its video track. */
function size(file) {
  const b = fs.readFileSync(file), at = b.indexOf('avc1', b.indexOf('stsd'), 'latin1')
  assert.ok(at > 0, 'no picture entry in ' + file)
  return [b.readUInt16BE(at + 28), b.readUInt16BE(at + 30)]
}

/** What the server sends, with and without an account, in one language. */
function render(overrides, language = 'en', signedIn = false) {
  const load = loader({
    '@/components/LiveStatsBadge': { __esModule: true, default: () => null },
    'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => language },
    '@/lib/siteNovoContext': { useSiteNovoActive: () => true },
    '@/lib/analytics': { trackEvent: () => { throw Error('tracked during render') } },
  }, overrides)
  const draw = () => renderToStaticMarkup(React.createElement(load('components/home/HomeTwoFormatShowcase').default, { signedIn }))
  return { load, html: draw(), draw }
}

/** The bar of the home with a screen that can be scrolled by hand. */
function barOf(overrides) {
  const menu = { dataset: {} }, bar = { menu, watched: null }
  let seen
  const page = { closest: () => ({ querySelector: () => menu }), querySelector: name => name }
  const before = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class {
    constructor(callback) { seen = callback }
    observe(target) { bar.watched = target }
    disconnect() { bar.watched = null }
  }
  let release
  const load = loader({ react: { ...React, useEffect: run => { release = run() } } }, overrides)
  try { load('components/homeZero/HomeZero').useCreateDepoisDaAbertura({ current: page }) } finally { globalThis.IntersectionObserver = before }
  bar.see = isIntersecting => seen([{ isIntersecting: !isIntersecting }, { isIntersecting }])
  bar.leave = () => release()
  return bar
}

async function check(overrides = {}) {
  const src = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, overrides[f] ?? read(f)]))
  for (const file of idiomasDaHome.map(arquivoDaHome)) src.text += '\n' + (overrides[file] ?? read(file))
  const { load, html } = render(overrides)

  // The bar never repeats the big button: its Create stays out until that button leaves the screen, and goes away when it comes back.
  assert.match(src.css, />nav:not\(\[data-criar\]\) \.nav-right>\.btn-w:not\(:focus-visible\) \{ display:none!important; \}/, 'Create waits for the big button')
  const bar = barOf(overrides)
  bar.see(true)
  assert.equal('criar' in bar.menu.dataset, false, 'one Create at a time')
  bar.see(false)
  assert.equal('criar' in bar.menu.dataset, true, 'Create comes with the scroll')
  bar.see(true)
  assert.equal('criar' in bar.menu.dataset, false, 'one Create at a time')
  assert.equal(bar.watched, '.hz-vai', 'watches the big button')
  assert.ok(html.includes('class="hz-vai"'), 'the big button is there')
  bar.leave()
  assert.equal(bar.watched, null, 'stops watching')
  // On a phone Create takes the room of what the menu already has, so the balance, the account and Log in stay.
  const phone = src.css.split('@media (max-width:560px) {\n  html .klp.edition-home:has(.hz)>nav .nav-right {')[1]?.split('\n}')[0] ?? ''
  assert.match(phone, />nav\[data-criar\] \.nav-right>\.home-plans-mobile \{ display:none; \}/, 'Create fits the phone')
  assert.match(phone, />nav\[data-criar\]:has\(\.nav-cta\) \.logo \{ font-size:0!important;/, 'Create fits the phone with an account open')
  assert.match(src.css, />nav \.nav-right \.nav-login \{ display:inline-flex;/, 'Log in is always there')
  assert.match(src.landing, /<NavCreditsBadge opensAccount \/>/, 'the balance opens the account settings')

  // The addresses that ads, links and search already use, once each, and one heading for the page.
  for (const id of ['how', 'how-it-works', 'samples', 'edition-idea']) assert.equal(count(html, new RegExp(`id="${id}"`, 'g')), 1, 'one #' + id)
  assert.equal(count(html, /<h1[ >]/g), 1, 'one h1')
  const steps = html.split('class="hz-passos"')[1].split('</section>')[0]
  assert.equal(count(steps, /<li/g), 3, 'three steps')
  for (const text of ['Type a topic', 'Kineo builds it', 'Download &amp; post']) assert.ok(steps.includes(text), text)

  // Light: no video before the page loads; only the first cover is asked for with priority.
  assert.doesNotMatch(html, /<video|autoplay/i, 'no video in the server HTML')
  assert.equal(count(html, /<img[^>]*fetchPriority="high"/gi), 1, 'one priority image')
  assert.equal(count(html, /<link[^>]*rel="preload"[^>]*fetchPriority="high"/gi), 2, 'the same image asked for early, one per screen size') // KINEO-HOME-RAPIDA-2512
  assert.match(src.opening, /window\.addEventListener\('load', pronta\)/, 'the film waits for the page')
  assert.match(src.opening, /tocou === cena\.nome && proxima\.pronto/, 'the next film waits for this one')
  // Below 768 px the body scrolls: every listener has to hear it and to leave the same way.
  for (const k of ['home', 'create', 'hooks']) {
    assert.equal(count(src[k], /addEventListener\('scroll'/g), count(src[k], /addEventListener\('scroll', \w+, \{ passive: true, capture: true \}\)/g), 'capture ' + k)
    assert.equal(count(src[k], /addEventListener\('scroll'/g), count(src[k], /removeEventListener\('scroll', \w+, true\)/g), 'release ' + k)
  }
  // Reduced motion and data saving stop every film.
  assert.match(src.hooks, /prefers-reduced-motion: reduce/)
  assert.match(src.hooks, /setLivre\(calmo\?\.matches === false && !poupa\)/, 'motion guard')

  // Every file on the screen exists; a scene only asks for a film that is there.
  const { CENAS_ZERO, NAVIO, NAVIO_VIVO, capaZero, miniZero, videoZero } = load(F.scenes)
  const { isKidsCharacterId, kidsCharacter } = load('lib/kidsCartoon/kidsCartoon')
  exists(NAVIO); exists(NAVIO_VIVO)
  assert.equal(CENAS_ZERO.length, 8)
  for (const kind of ['film', 'cartoon']) assert.equal(CENAS_ZERO.filter(c => c.tipo === kind).length, 4, 'four cards: ' + kind)
  for (const c of CENAS_ZERO) {
    for (const phone of [false, true]) { exists(capaZero(c.nome, phone)); if (c.pronto) exists(videoZero(c.nome, phone)) }
    exists(miniZero(c.nome))
    assert.match(c.cor, /^#[0-9a-f]{6}$/)
    if (c.tipo === 'cartoon') assert.ok(isKidsCharacterId(c.personagem), 'character ' + c.nome)
  }
  // The robot and the girl of the opening start the cartoon as themselves, with their own portrait and their own story first.
  const { worldFor } = load('lib/create/cartoonWorld')
  for (const [scene, id, look, story] of [['robo', 'otto', /mint green robot.*one single huge round eye/, /last green leaf/], ['menina', 'tilly', /curly hair.*yellow hooded raincoat.*lantern/, /lantern.*giant/]]) {
    assert.equal(CENAS_ZERO.find(c => c.nome === scene)?.personagem, id, 'own character ' + scene)
    const actor = kidsCharacter(id)
    exists(actor.portrait)
    assert.match(actor.sheet, look, 'sheet ' + id)
    assert.match(worldFor(id).paths[0].idea, story, 'story ' + id)
  }
  // The series starts from one character; nobody promises the same face in every episode.
  for (const k of ['create', 'text']) assert.doesNotMatch(src[k], /same character in every|every episode/i, 'episode promise: ' + k)
  assert.ok(html.includes('Turn one character into a series'), 'series line')
  // Two or more clips at 24 frames slow the whole page to 30: the small ones are all at 60.
  const { PAREDE_ZERO, FILEIRAS_ZERO, PLANOS_ZERO, GRANDES_ZERO } = load(F.films)
  assert.deepEqual(FILEIRAS_ZERO.flat().sort(), Object.keys(PAREDE_ZERO).sort(), 'every film of the wall once')
  assert.equal(FILEIRAS_ZERO.flat().length, 30)
  for (const f of Object.values(PAREDE_ZERO)) {
    exists(f.src)
    assert.match(f.src, /^\/previews\//, 'Watch opens the film, not the small clip: ' + f.id)
  }
  // A paid plan never shows, or opens, a film with the mark of the free version.
  for (const id of [...PLANOS_ZERO, ...GRANDES_ZERO]) assert.doesNotMatch(PAREDE_ZERO[id].src, MARKED, 'free mark in a paid plan: ' + id)
  for (const [name, list, least] of [['plans', PLANOS_ZERO, 14], ['large', GRANDES_ZERO, 2]]) {
    assert.equal(new Set(list).size, list.length, 'repeated film: ' + name)
    assert.ok(list.length >= least, 'too few films: ' + name)
  }
  const clips = [...FILEIRAS_ZERO.flat(), ...PLANOS_ZERO, ...GRANDES_ZERO.map(id => id + '-g')]
  for (const id of new Set(clips)) {
    exists(`/home-zero/parede/${id}.mp4`)
    exists(`/home-zero/parede/${id}.webp`)
    assert.equal(fps(`public/home-zero/parede/${id}.mp4`), 60, 'frames ' + id)
  }

  // One light: the scene writes it once, and the button of the menu, the main button and the plans read it.
  assert.match(src.opening, /closest\('main'\)\?\.style\.setProperty\('--hz-luz', cena\.cor\)/, 'the scene gives the light')
  assert.match(src.css, /--luz:var\(--hz-luz,#f3b66a\);/, 'the page follows the light')
  const create = src.css.split('/* Create: o botão mais forte da barra. */')[1].split('}')[0]
  assert.match(create, /background:var\(--hz-luz,#f3b66a\)!important/, 'Create follows the light')
  assert.match(src.css, /\.hz \.hz-vai \{[^}]*background:var\(--luz\)/, 'Generate follows the light')
  // Uma faixa em cima empurra o menu: o aviso de cookies desce junto e nunca cobre Create.
  assert.match(src.css, /@media \(min-width:768px\) \{ body:has\(\.klp \.hz\):has\(\.klp \.knb\) \.kineo-consent \{ top:132px!important; \} \}/, 'the notice stays below the menu')
  assert.match(src.css, /body:has\(\.klp \.hz\):has\(\.klp \.kineo-ready-return\) \.kineo-consent \{ top:146px!important; \}/, 'the notice stays below the menu')
  // The line under each word always has its place, so lighting one word never moves the others.
  assert.match(src.css, /\.hz \.hz-criar li>span \{ display:block;[^}]*opacity:0;/, 'the line keeps its place')
  assert.doesNotMatch(src.css, /\.hz-criar li(?:\.acesa)?>span \{[^}]*(?:display:none|height:0|position:absolute)/)

  // Sharp where it is drawn: the one big film takes 708 x 810 dots on a phone at 2x, and the largest of the others 346.
  for (const id of GRANDES_ZERO) {
    assert.ok(size('public' + PAREDE_ZERO[id].src)[0] >= 720, 'original of ' + id)
    const [w, h] = size('public/home-zero/parede/' + id + '-g.mp4')
    assert.ok(w >= 708 && h >= 810, 'large clip ' + id)
  }
  for (const id of PLANOS_ZERO) assert.ok(size('public/home-zero/parede/' + id + '.mp4')[0] >= 346, 'clip width ' + id)
  assert.deepEqual(PLANOS_ZERO.filter(id => GRANDES_ZERO.includes(id)), [], 'one film in two plans')

  // The same page for everybody, no price typed by hand, no engine that left the house.
  for (const k of ['opening', 'create', 'steps', 'wall', 'plans', 'home', 'hooks', 'label', 'scenes', 'films', 'text']) {
    assert.doesNotMatch(src[k], /userAgent|referrer|country|geolocation/i, 'same page for everybody: ' + k)
    assert.doesNotMatch(src[k], /[$€£]\s?\d|R\$|\bUS\$/, 'typed price: ' + k)
    assert.doesNotMatch(src[k], /minimax|hailuo|\bH3\b/, 'engine: ' + k)
  }

  // An ad click, a campaign link, any browser and any country get the page everybody gets.
  const { homeReferralBridgeSource } = load(F.bridge)
  const click = ['gclid', 'gad_source', 'gad_campaignid', 'gbraid', 'wbraid', 'srsltid', 'msclkid', 'fbclid', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']
  for (const from of [null, 'https://www.google.com/', 'https://www.bing.com/']) {
    for (const key of click) assert.equal(homeReferralBridgeSource({ [key]: 'x1' }, from), null, 'same page with ' + key)
    for (const ad of ['google', 'bing', 'youtube']) assert.equal(homeReferralBridgeSource({ utm_source: ad, utm_medium: 'cpc', gclid: 'x1' }, from), null, 'same page with utm_source ' + ad)
  }
  const code = src.page.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '')
  assert.deepEqual([...new Set(code.match(/headers\(\)\.\w+\([^)]*\)/g) ?? [])], [], 'headers the home reads')
  assert.doesNotMatch(code, /user-agent|ip-country|cookies\(|gclid|gad_|utm_/i, 'what the home reads')

  // Plans: after the questions, and each tab goes to its own checkout.
  const landing = src.landing.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
  assert.ok(landing.indexOf('<Planos') > landing.lastIndexOf('id="faq"'), 'plans come last')
  assert.match(landing, /annualHref = \(tier: [^)]*\) => pricingCheckoutHref\(`\/api\/stripe\/checkout\?tier=\$\{tier\}&billing=annual`, isSignedIn\)/, 'annual checkout')
  const tiers = ['starter', 'basic', 'pro']
  const links = Object.fromEntries(tiers.map(t => [t, { mensal: '/m-' + t, anual: '/a-' + t }]))
  const { ANNUAL_PRICES, formatCheckoutMoney } = load('lib/checkoutPricing')
  const { TAMANHO_DE_ENTRADA, filmesPorTamanho } = load('lib/contaDeFilmes')
  const { creditCostForDuration, TIER_CREDITS, REGRA_DA_VITRINE } = load('lib/credits/vitrine2701') // KINEO-CREDITO-POR-SEGUNDO-2612 — a regra de quem chega no dia em que o teste roda
  for (const annual of [false, true]) {
    const tab = loader({
      react: { ...React, useState(x) { return React.useState(annual && x === false ? true : x) } },
      '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
      '@/lib/analytics': { trackEvent: () => { throw Error('tracked during render') } },
      '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null, launch: () => true }) },
      '@/components/LandingPlanPrice': { __esModule: true, default: () => 'MONTHLY' },
      './Parede': { Trecho: () => null }, './emCena': { useEmCena: () => false, useMovimento: () => false, celular: () => false },
    }, overrides)(F.plans)
    const plans = renderToStaticMarkup(React.createElement(tab.default, { signedIn: false, links, incluido: { starter: null, basic: null, pro: null } }))
    assert.equal(count(plans, /id="pricing"/g), 1)
    for (const t of tiers) {
      const card = plans.split(`data-tier="${t}"`)[1].split('</article>')[0]
      assert.ok(card.includes(`href="${annual ? '/a-' : '/m-'}${t}"`), (annual ? 'annual ' : 'monthly ') + t)
      assert.equal(card.includes(formatCheckoutMoney('usd', ANNUAL_PRICES[t].usd)), annual, 'price ' + t)
      assert.ok(card.includes(`<b>${filmesPorTamanho(TIER_CREDITS[t], TAMANHO_DE_ENTRADA, REGRA_DA_VITRINE)}</b>`), 'films ' + t)
      assert.ok(card.includes(String(TIER_CREDITS[t])), 'credits ' + t)
      assert.ok(card.includes(`${TAMANHO_DE_ENTRADA}\u00a0seconds, ${creditCostForDuration('cinematic_ai', true, TAMANHO_DE_ENTRADA)}\u00a0credits each`), 'each film ' + t)
    }
  }

  // Every sentence in the languages of this file (the others live in lib/ui/interface: test-idiomas-2312), and the page follows the language.
  const TEXTO_ZERO = frasesDaHome(load)
  for (const [en, others] of Object.entries(TEXTO_ZERO)) {
    assert.equal(others.length, 4, en)
    assert.ok(others.every(x => x.trim()), 'translation of ' + en)
    for (const x of others) assert.deepEqual(x.match(/\{\w+\}/g), en.match(/\{\w+\}/g), 'fields of ' + en)
  }
  for (const c of CENAS_ZERO) assert.ok(TEXTO_ZERO[c.frase], 'translation of ' + c.nome)
  const german = render(overrides, 'de')
  assert.match(german.html, /Generate video<svg/, 'sem o complemento, o original continua na tela')
  await german.load(F.text).carregaTextoZero('de')
  assert.match(german.draw(), /Video erstellen<svg/)
  assert.match(render(overrides, 'ar').html, /Generate video<svg/)
  // A press before the scripts arrive takes the idea to the editor. It used to reload the home with an empty box.
  const early = html.split('<form').find(part => part.includes('id="edition-idea"')) ?? ''
  assert.match(early, /^[^>]* action="\/create\/film"[^>]*>/, 'an early press reaches the editor')
  assert.match(early, /^(?=[^>]* method="post")(?=[^>]* enctype="multipart\/form-data")[^>]*>/i, 'an early press uses the form the editor reads')
  assert.match(early, /<textarea(?=[^>]* name="prompt")(?=[^>]* required="")[^>]*>/, 'an early press carries the idea')
  assert.match(early, /name="intent_campaign" value="home_card"/, 'an early press keeps its origin')
  assert.doesNotMatch(early.split('>')[0], /novalidate/i, 'an empty early press stays on the page')
  // The free film line speaks to visitors only.
  assert.match(html, /data-home-idea-free/)
  const { SHOWCASE_FREE_FILM_LINE } = load('lib/home/twoDoorsShowcase')
  assert.equal(html.includes(`<p class="hz-gratis" data-home-free="">${SHOWCASE_FREE_FILM_LINE}</p>`), !!SHOWCASE_FREE_FILM_LINE, 'free film by the button')
  assert.doesNotMatch(render(overrides, 'en', true).html, /data-home-idea-free|data-home-free/, 'account sees no visitor line')
}
await check()

// Each protection has to fail when what it protects is broken.
const broken = [
  [F.css, '>nav:not([data-criar]) .nav-right>.btn-w:not(:focus-visible) { display:none!important; }', '>nav .nav-right>.btn-w.never { display:none!important; }', /Create waits for the big button/],
  [F.home, "if (vistos[vistos.length - 1].isIntersecting) delete menu.dataset.criar", "if (vistos[0].isIntersecting) delete menu.dataset.criar", /one Create at a time/],
  [F.home, "else menu.dataset.criar = ''\n", "\n", /Create comes with the scroll/],
  [F.home, "querySelector('.hz-vai')", "querySelector('.hz-abre')", /watches the big button/],
  [F.home, 'olho.disconnect(); ', '', /stops watching/],
  [F.css, '>nav[data-criar] .nav-right>.home-plans-mobile { display:none; }', '>nav[data-criar] .nav-right>.home-plans-mobile { display:flex; }', /Create fits the phone/],
  [F.css, '>nav .nav-right .nav-login { display:inline-flex;', '>nav .nav-right .nav-login { display:none;', /Log in is always there/],
  [F.landing, '<NavCreditsBadge opensAccount />', '<NavCreditsBadge />', /the balance opens/],
  [F.steps, 'id="how-it-works"', 'id="steps"', /one #how-it-works/],
  [F.opening, 'closest(\'main\')?.style.setProperty(\'--hz-luz\', cena.cor)', 'closest(\'main\')', /the scene gives the light/],
  [F.css, '.kineo-consent { top:132px!important; }', '.kineo-consent { top:84px!important; }', /the notice stays below the menu/],
  [F.css, '.kineo-consent { top:146px!important; }', '.kineo-consent { top:84px!important; }', /the notice stays below the menu/],
  [F.css, 'background:var(--hz-luz,#f3b66a)!important', 'background:#f3b66a!important', /Create follows the light/],
  [F.css, '.hz .hz-criar li>span { display:block;', '.hz .hz-criar li>span { display:none;', /the line keeps its place/],
  [F.create, "removeEventListener('scroll', pede, true)", "removeEventListener('scroll', pede)", /release create/],
  [F.hooks, 'calmo?.matches === false && !poupa', 'true', /motion guard/],
  [F.scenes, "personagem: 'otto'", "personagem: 'nobody'", /character robo/],
  [F.scenes, "personagem: 'otto'", "personagem: 'orbit'", /own character robo/],
  [F.scenes, "personagem: 'tilly'", "personagem: 'mia'", /own character menina/],
  [F.cast, "originals/otto.webp", "originals/ottto.webp", /missing file/],
  [F.cast, "bright yellow hooded raincoat", "red coat", /sheet tilly/],
  [F.create, 'Turn one character into a series', 'Keep the same character in every episode', /episode promise: create/],
  [F.opening, '!signedIn && (home || fixed ?', '(home || fixed ?', /account sees no visitor line/],
  [F.opening, 'data-home-free="">{t(SHOWCASE_FREE_FILM_LINE)}', 'data-home-free="">{"1st film free"}', /free film by the button/],
  [F.plans, 'filmesPorTamanho(TIER_CREDITS[tier], tamanho, regra)', 'filmesPorTamanho(TIER_CREDITS[tier], 60, regra)', /films starter/],
  [F.plans, '<CadaFilme filmes={quantos} segundos={tamanho} />', '<CadaFilme filmes={quantos} segundos={30} />', /each film starter/],
  [F.scenes, "nome: 'menina'", "nome: 'menino'", /missing file/],
  [F.plans, 'anual ? links[tier].anual : links[tier].mensal', 'links[tier].mensal', /annual starter/],
  [F.plans, "String(TIER_CREDITS[tier])", "'150'", /credits/],
  [F.landing, '&billing=annual`, isSignedIn)', '`, isSignedIn)', /annual checkout/],
  [arquivoDaHome('es'), "'Generate video': 'Generar video'", "'Generate video': ''", /translation of Generate video/],
  [F.opening, "daPagina ? daPagina.acao : '/create/film'", 'daPagina?.acao', /an early press reaches the editor/],
  [F.opening, "encType={daPagina && !daPagina.acao ? undefined : 'multipart/form-data'}", 'encType={undefined}', /uses the form the editor reads/],
  [F.opening, "name={daPagina ? daPagina.nome : 'prompt'}", 'name={daPagina?.nome}', /an early press carries the idea/],
  [F.opening, 'required={daPagina ? daPagina.exige : true}', 'required={daPagina?.exige}', /an early press carries the idea/],
  [F.opening, 'name="intent_campaign" value="home_card"', 'name="intent_campaign" value=""', /an early press keeps its origin/],
  [F.opening, 'noValidate={!daPagina && carregou}', 'noValidate', /an empty early press stays on the page/],
  [F.films, "P + 'galeria/lion.mp4'", "'/home-zero/parede/leao.mp4'", /Watch opens the film/],
  [F.films, "['lamen', 'lobinho',", "['lamen', 'aviao',", /free mark in a paid plan: aviao/],
  [F.films, "['aguia', 'farol',", "['neve', 'farol',", /free mark in a paid plan: neve/],
  [F.films, "motion-surf-0611.mp4", "galeria/lion.mp4", /original of surfe/],
  [F.films, "'mago', 'kungfu']", "'mago', 'pompeia']", /clip width pompeia/],
  [F.page, "await supabase.auth.getUser()", "(headers().get('referer'), await supabase.auth.getUser())", /headers the home reads/],
  [F.page, "firstSearchParam(searchParams, HOME_PREVIEW_PARAM)", "firstSearchParam(searchParams, 'gclid')", /what the home reads/],
  [F.bridge, "utmSource: first(searchParams?.utm_source)", "utmSource: first(searchParams?.gclid) ? 'chatgpt' : first(searchParams?.utm_source)", /same page with/],
  [F.home, 'if (!zero || !menu) return', 'if (!zero || !menu || document.referrer) return', /same page for everybody/],
]
for (const [file, from, to, reason] of broken) {
  const source = read(file)
  assert.ok(source.includes(from), 'mutation lost its place: ' + from)
  await assert.rejects(check({ [file]: source.replace(from, () => to) }), reason, from)
}
console.log(`Home zero · addresses, light, files, 60 fps, plans, languages · ${broken.length} mutations detected.`)
