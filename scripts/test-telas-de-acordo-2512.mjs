// One engine list, one count, one name for the ad screen; old links open today's screens and drafts are closed. Offline, with the real modules.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const h = React.createElement
const TIME = 'lib/pricingConfianca3011.ts', PLANS = 'app/pricing/PricingClient.tsx', STATS = 'lib/publicStats.ts', GALLERY = 'components/vitrine/vitrine.css'
const AD = 'app/(dashboard)/ads/v2/AdsV2Client.tsx', AD_FORM = 'app/(dashboard)/ads/v2/AdsV2Escolha.tsx', NOTICE = 'components/Kling4TrialNotice.tsx'
const ENTRY = 'lib/create/entry.ts', STUDIO = 'app/(dashboard)/studio/page.tsx', APPLE = 'components/auth/useAppleLogin.ts', BUTTON = 'components/AppleSignInButton.tsx', WALL = 'app/wall/page.tsx', CONFIG = 'next.config.js'
const plain = { 'next/navigation': { usePathname: () => '/' }, 'next/link': { __esModule: true, default: p => h('a', { href: p.href, 'aria-current': p['aria-current'] }, p.children) } }

async function check(overrides = {}) {
  const load = loader(plain, overrides), src = f => overrides[f] ?? read(f)

  // The answer about time names only engines a person can pick, and counts only their films.
  const { VIDEO_ENGINE_LIST_COPY: offered } = load('lib/engineLaunch'), { renderTimeAnswer, RENDER_TIME_MEDIDO: measured } = load(TIME)
  const answer = renderTimeAnswer(), now = measured.porMotor.filter(e => offered.includes(e.motor))
  assert.ok(now.length > 0 && now.every(e => answer.includes(`${e.motor} ${e.medianaMin.toFixed(1)}`)), 'offered engines, with their time')
  assert.ok(measured.porMotor.filter(e => !now.includes(e)).every(e => !answer.includes(e.motor)), 'no engine that left the offer')
  assert.ok(answer.includes(`Measured on ${now.reduce((n, e) => n + e.filmes, 0)} customer films`), 'films of those engines only')
  assert.doesNotMatch(src(PLANS), /between AI Generated and Cinematic AI|residual free plan/, 'no question or answer about names that are gone')
  assert.match(src(PLANS), /q: 'Which AI video engines can I use in Kineo\?',\n(?:\s*\/\/[^\n]*\n)*\s*a: `\$\{VIDEO_ENGINE_LIST_COPY\} make narrated films up to 60 seconds\./, 'the engines come from the list in the code')
  const card = /OFFER\.copy\.headline \+ '([^']+)'\)\} ([^$]+)\$\{CHECKOUT_CURRENCY_DISCLOSURE\}/.exec(src(PLANS)); assert.ok(card, 'answer about the card')
  const cardAnswers = [load('lib/marketingPrice').CHECKOUT_CURRENCY_DISCLOSURE, load(TIME).NOTA_TARIFA_DO_BANCO].map(note => `No. ${load('lib/freeTierOffer').buildFreeTierOffer(true).copy.headline}${card[1]} ${card[2]}${note}`)

  // The count on the plans page is the line of the home, in the language of the page.
  const { publicStatsBadgeLine, parsePublicStats } = load(STATS), { loadInterfaceDictionary } = load('lib/ui/interfaceDictionaries'), { menuLanguages } = load('lib/ui/interfaceLanguage')
  const stats = parsePublicStats({ ok: true, films: 2534, films7d: 123, accounts: 4183, films30d: 289, creators30d: 244 }), english = publicStatsBadgeLine(stats)
  assert.match(english, /^2,534 .+ · 123 .+ · 4,183 /)
  for (const { code } of menuLanguages()) {
    if (code === 'en') continue
    const dict = await loadInterfaceDictionary(code)
    const react = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code, dict, reserva: loader({}, overrides)('lib/ui/interfaceReserva').RESERVA } : v } }
    const { useUiCopy } = loader({ ...plain, react }, overrides)('components/InterfaceLanguage')
    let say; renderToStaticMarkup(h(() => { say = useUiCopy(); return null }))
    const units = s => s.split(' · ').map(x => x.replace(/^[\d,]+ /, '')), line = publicStatsBadgeLine(stats, { t: say })
    assert.ok(units(line).every((u, i) => u !== units(english)[i]), `count still in English in ${code}: ${line}`)
    for (const text of [answer, ...cardAnswers, `${offered} make narrated films up to 60 seconds. A 60-second Standard film takes 35 credits. Film options depend on the engine and the credit balance.`, 'Which AI video engines can I use in Kineo?', "Featured on There's An AI For That"]) assert.notEqual(say(text), text, code)
  }

  // Gallery: the wide card obeys `hidden`.
  assert.match(src(GALLERY), /\.vt-larga:not\(\[hidden\]\) \{ display:flex!important; \}/)
  assert.doesNotMatch(src(GALLERY), /\.vt-larga \{[^}]*display:/)

  // Ad screen: the visitor and the account read the same name, and the link example is a store anywhere.
  assert.ok(src(AD).includes("adsNota9Focus(entry ?? (moldura && guest ? 'product' : null))"), 'same title with and without an account')
  assert.ok(/ 'https:\/\/your-store…'\)\}/.test(src(AD_FORM)) && src(AD_FORM).includes('(some stores, like Amazon, block automatic reading)'))

  // The home says the first film is free beside its button; no loose badge above the plans.
  assert.match(src(NOTICE), /return surface === 'home' \? null : <Aviso surface=\{surface\} \/>/)

  // A link with an engine that left the offer opens the film screen of today, with everything else it brought.
  const { semMotorForaDaOferta: clean, filmParamsSupported } = load(ENTRY)
  for (const engine of ['omni', 'kling', 'veo', 'fast']) {
    const asked = { engine, prompt: 'A lighthouse in a storm', duration: '30', utm_source: 'x' }
    assert.equal(filmParamsSupported(asked, { arrival: true }), false)
    assert.equal(filmParamsSupported(clean(asked), { arrival: true }), true, engine)
    assert.deepEqual(clean(asked), { prompt: asked.prompt, duration: '30', utm_source: 'x' })
  }
  for (const same of [{ engine: 'seedance' }, { prompt: 'x' }, { engine: ['a', 'b'] }]) assert.equal(clean(same), same)
  assert.match(src(STUDIO), /const pedido = semMotorForaDaOferta\(publicFilmEditor\(\) \? assuntoComoIdeia\(searchParams\) : searchParams\)\n[^\n]*chegadaNaTelaNova\(pedido\)\.limpos : pedido\n[^\n]*redirect\(rotaDoFilmeNovo\(pedido\)\)/)

  // Apple: the place exists from the first paint; the button shows and answers only after the server confirms.
  const hooks = load(APPLE), first = f => renderToStaticMarkup(h(() => h('i', null, String(f()))))
  assert.deepEqual([first(hooks.useAppleLogin), first(hooks.useAppleConfirmed)], ['<i>true</i>', '<i>false</i>'])
  const button = confirmed => renderToStaticMarkup(h(loader({ ...plain, '@/components/auth/useAppleLogin': { useAppleConfirmed: () => confirmed }, '@/lib/supabase/client': { createClient: () => ({}) }, '@/components/auth/LastUsed': { __esModule: true, default: () => null } }, overrides)(BUTTON).default, {}))
  assert.match(button(false), /<button[^>]* disabled=""[^>]*visibility:hidden/)
  assert.doesNotMatch(button(true), /disabled=""|visibility:hidden/)

  // Wall: an empty week opens on everything; the tab of the week still tells the truth.
  const one = { id: '1', youtubeId: 'abcdefghijk', title: 'Lighthouse', views: 10, publishedAt: '2026-11-01T00:00:00Z' }
  const wall = async (range, week) => {
    const real = load('lib/wallOfProof')
    const page = loader({ ...plain, 'next/cache': { unstable_cache: f => f }, '@/lib/wallOfProof': { ...real, getWallData: async r => ({ items: r === 'all' ? [one] : week, totalAllTime: 1, viewsPending: false, totalViews: 10 }) }, '@/components/WallSubmitLink': { __esModule: true, default: () => null } }, overrides)(WALL).default
    return renderToStaticMarkup(await page({ searchParams: range ? { range } : {} }))
  }
  const EMPTY = /No Shorts on the board this week/
  assert.doesNotMatch(await wall(undefined, []), EMPTY, 'plain address never opens empty')
  assert.match(await wall('week', []), EMPTY)
  assert.match(await wall(undefined, [one]), /showing the last/, 'a week with films still opens on the week')
  assert.match(await wall(undefined, []), /href="\/wall\?range=week"/)

  // Drafts of screens are closed: every app/*-preview leads to the real one.
  const mod = { exports: {} }; new Function('module', 'exports', 'require', src(CONFIG))(mod, mod.exports, require)
  const rules = await mod.exports.redirects(), drafts = fs.readdirSync('app').filter(d => d.endsWith('-preview'))
  assert.ok(drafts.length >= 4)
  for (const d of drafts) {
    const nested = fs.readdirSync('app/' + d).some(f => f.startsWith('['))
    const rule = rules.find(r => r.source === `/${d}` + (nested ? '/:resto*' : ''))
    assert.ok(rule && ['/', '/pricing'].includes(rule.destination) && rule.permanent === false, `${d} still opens`)
  }
}
await check()

const mutants = [
  ['engine that left the offer', TIME, '.filter((e) => VIDEO_ENGINE_LIST_COPY.includes(e.motor))', '.filter(() => true)'],
  ['question about old names', PLANS, 'Which AI video engines can I use in Kineo?', 'What is the difference between AI Generated and Cinematic AI?'],
  ['engines typed by hand', PLANS, '${VIDEO_ENGINE_LIST_COPY} make narrated', 'Seedance 2.5 and Kling 4.0 make narrated'],
  ['card answer without translation', PLANS, 'The free plan itself comes with no credits.', 'The free plan has no credits.'],
  ['count without the language', STATS, 't(BADGE_UNIT[i.key])', 'BADGE_UNIT[i.key]'],
  ['wide card ignores hidden', GALLERY, '.vt-larga:not([hidden]) {', '.vt-larga {'],
  ['visitor reads another name', AD, "entry ?? (moldura && guest ? 'product' : null)", 'entry'],
  ['loose badge back', NOTICE, "surface === 'home' ? null : ", ''],
  ['old engine opens the old screen', ENTRY, 'delete resto.engine', 'void resto.engine'],
  ['route keeps the old engine', STUDIO, 'redirect(rotaDoFilmeNovo(pedido))', 'redirect(rotaDoFilmeNovo(searchParams))'],
  ['Apple arrives late', APPLE, 'return useAppleAnswer() !== false', 'return useAppleAnswer() === true'],
  ['Apple answers before the server', BUTTON, 'disabled={loading || !confirmed}', 'disabled={loading}'],
  ['wall opens empty', WALL, "if (asked !== 'week' && range === 'week' && data.items.length === 0)", 'if (false)'],
  ['week tab jumps to all time', WALL, "asked !== 'week' && ", ''],
  ['draft open again', CONFIG, "{ source: '/watch-preview', destination: '/', permanent: false },", ''],
]
for (const [name, file, from, to] of mutants) {
  const source = read(file); assert.equal(source.split(from).length, 2, `${name}: anchor`)
  await assert.rejects(check({ [file]: source.replace(from, () => to) }), undefined, 'mutant survived: ' + name)
}
console.log(`PASS engines, count, ad screen, old links, Apple, wall and drafts; ${mutants.length} mutants rejected`)
