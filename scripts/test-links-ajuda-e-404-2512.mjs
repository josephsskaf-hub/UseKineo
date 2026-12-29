// Links that deliver, the help page, the 404 and the password screens in the look of the home. Offline, with the real components.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const h = React.createElement
const HELP = 'components/support/Ajuda.tsx', MISSING = 'components/support/NaoExiste.tsx', NICHE = 'app/free-ai-shorts/[niche]/page.tsx', UGC = 'components/ugc/UgcPages.tsx'
const FORGOT = 'app/(auth)/forgot-password/page.tsx', RESET = 'app/(auth)/reset-password/page.tsx', PAINT = 'components/siteNovo/semAzulGlobal.ts', SHELL = 'components/siteNovo/libraryShellStyle.ts', CONFIG = 'next.config.js', ICON = 'public/favicon.svg'
const link = p => h('a', { href: p.href }, p.children)
const film = { __esModule: true, default: () => null }
const stubs = { 'next/navigation': { usePathname: () => '/support' }, 'next/link': { __esModule: true, default: link }, '@/components/seo/FilmeDaCena': film }
const words = html => html.replace(/<[^>]+>/g, '\n').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').split('\n').map(s => s.trim()).filter(Boolean)
const NAMES = new Set(['Kineo', '—', 'support@usekineo.com', 'Made with Kineo'])
const REPORT = 'components/ReportFilm.tsx'
const reportWords = {
  en: ['Report a film', 'Report this film', 'film link or title'],
  es: ['Denunciar una película', 'Denunciar esta película', 'enlace o el título'],
  de: ['Einen Film melden', 'Diesen Film melden', 'Link oder den Titel'],
  fr: ['Signaler un film', 'Signaler ce film', 'lien ou le titre'],
  it: ['Segnala un film', 'Segnala questo film', 'link o il titolo'],
  ru: ['Пожаловаться на фильм', 'Пожаловаться на фильм', 'ссылку на фильм или его название'],
  he: ['דיווח על סרט', 'דיווח על הסרט הזה', 'קישור לסרט או את שמו'],
  nl: ['Een film melden', 'Deze film melden', 'link of de titel'],
  pl: ['Zgłoś film', 'Zgłoś ten film', 'link do filmu lub jego tytuł'],
}

async function check(overrides = {}) {
  const load = loader(stubs, overrides), src = f => overrides[f] ?? read(f)

  // The topic pages promise finished scripts only where the shelf is published; the others open the writer with an idea of the topic.
  assert.match(src(NICHE), /\(CUSTOMER_VIDEO_PUBLIC_SURFACE_ENABLED as boolean\) \|\| slug === 'space'\n/, 'same rule as the shelf page')
  assert.match(src(NICHE), /href=\{`\/free-script-generator\?topic=\$\{encodeURIComponent\(n\.ideas\[0\]\)\}`\}/)
  assert.equal((src(NICHE).match(/\/scripts\/\$\{/g) || []).length, 1, 'no other link to a shelf')
  const { SCRIPT_VERTICAL_SLUGS } = load('lib/scriptLibrary')
  const mod = { exports: {} }; new Function('module', 'exports', 'require', src(CONFIG))(mod, mod.exports, require)
  const rules = await mod.exports.redirects(), shelf = rules.filter(r => r.source.startsWith('/scripts/'))
  assert.equal(shelf.length, 1)
  const listed = /\(([^)]*)\)/.exec(shelf[0].source)[1].split('|')
  assert.deepEqual(listed.sort(), Array.from(SCRIPT_VERTICAL_SLUGS).filter(s => s !== 'space').sort(), 'every unpublished shelf has a destination')
  assert.deepEqual([shelf[0].destination, shelf[0].permanent], ['/free-script-generator', false])
  const { GUIAS_IA_PATHS } = load('lib/seo/guiasIa1610Paths')
  const guides = src(UGC).match(/\/guides\/[a-z0-9-]+/g) || []
  assert.ok(guides.length > 0 && guides.every(g => GUIAS_IA_PATHS.includes(g)), 'guide that exists: ' + guides)

  // Help and the 404: what the person needs, in every language of the menu.
  const { loadInterfaceDictionary } = load('lib/ui/interfaceDictionaries'), { menuLanguages } = load('lib/ui/interfaceLanguage')
  const page = async (file, props, code) => {
    const dict = code === 'en' ? null : await loadInterfaceDictionary(code)
    const react = { ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code, dict, reserva: loader({}, overrides)('lib/ui/interfaceReserva').RESERVA } : v } }
    return renderToStaticMarkup(h(loader({ ...stubs, react }, overrides)(file).default, props))
  }
  const { MONEY_BACK_GUARANTEE } = load('lib/checkoutPricing')
  const help = await page(HELP, { email: 'mailto:support@usekineo.com' }, 'en'), missing = await page(MISSING, {}, 'en')
  assert.ok(help.includes(MONEY_BACK_GUARANTEE), 'the guarantee comes from the price table')
  for (const to of ['mailto:support@usekineo.com', '/library', '/pricing', '/account?tab=billing', '/refund', '/privacy', '/terms']) assert.ok(help.includes(`href="${to}"`), 'help leads to ' + to)
  assert.equal((help.match(/<details/g) || []).length, 7)
  for (const about of [/refunded automatically/, /cancel from your account settings/, /saved script by email/, /Do not send passwords/]) assert.match(help, about)
  assert.deepEqual(missing.match(/href="[^"]+"/g), ['href="/create/film"', 'href="/"', 'href="/made-with-kineo"', 'href="/pricing"', 'href="/support"'])
  const filmId = '11111111-2222-4333-8444-555555555555'
  for (const [code,[generic,specific,hint]] of Object.entries(reportWords)) {
    const support = await page(HELP, { email:'mailto:support@usekineo.com' }, code)
    const film = await page(REPORT, { filmId }, code)
    for (const [html,label] of [[support,generic],[film,specific]]) {
      assert.ok(html.includes('</svg>' + label + '</button>'), code + ' trigger')
      assert.ok(html.includes('>' + label + '</h2>'), code + ' heading')
    }
    assert.ok(support.match(/<label>([^<]+)<textarea name="details"/)?.[1].includes(hint), code + ' details')
    assert.ok(!support.includes('name="film"') && !film.includes(hint))
  }
  const { filmInDetails } = loader(stubs, { ...overrides, [REPORT]:src(REPORT) + '\nexport { filmInDetails }' })(REPORT)
  assert.equal(filmInDetails('The Last Train'), '')
  assert.equal(filmInDetails('https://other.invalid/v/' + filmId), '')
  assert.equal(filmInDetails('See https://www.usekineo.com/v/' + filmId + '?lang=en'), filmId)
  assert.equal(filmInDetails('/v/' + filmId), filmId)
  for (const { code } of menuLanguages()) {
    if (code === 'en') continue
    for (const [file, props, en] of [[HELP, { email: 'mailto:support@usekineo.com' }, help], [MISSING, {}, missing]]) {
      const translated = await page(file, props, code)
      if (file === HELP) {
        assert.ok(translated.includes('class="kr-trigger"'))
        assert.doesNotMatch(translated, /Report this film|Send report|Report received/)
      }
      // These specific form labels are spelled identically in both languages.
      let localized = translated
      if (file === HELP && code === 'de') localized = localized.replace('<label>Details (optional)<textarea', '<label><textarea')
      if (file === HELP && code === 'fr') localized = localized.replace('>Violence</option>', '></option>')
      const same = words(localized).filter(w => words(en).includes(w) && !NAMES.has(w))
      assert.deepEqual(same, [], `still in English in ${code}`)
    }
  }
  for (const file of ['app/support/page.tsx', 'app/not-found.tsx']) assert.match(src(file), /<main className="kpl"[^>]*>\n\s*<PaginaClaraTopo conta \/>/, file + ': the bar of the home, with the account')

  // Forgot and new password live in the frame of the log-in screen.
  for (const file of [FORGOT, RESET]) {
    assert.match(src(file), /<AuthQuadro inModal=\{false\}/, file)
    assert.doesNotMatch(src(file), /min-h-screen|Georgia|📧|✅|blur\(/, file + ': nothing of the old box')
  }

  // The old blue never comes back as a block over the letters, and the mark is orange.
  const { SEM_AZUL_GLOBAL_CSS: css } = load(PAINT)
  assert.ok(css.includes(':is([style*="text-fill-color:transparent"],[style*="text-fill-color: transparent"]):is([style*="#2997ff" i],[style*="rgb(41, 151, 255)"]){background:none!important;-webkit-text-fill-color:var(--kn-amber)!important'), 'the colour goes to the letters')
  assert.match(load(SHELL).SHELL_EDITION_CSS, /aside\.kineo-gaveta button:is\(\[style\*="background:#2997ff"\][^{]*\{\n\s*background: var\(--sp-action\)!important;\n\s*color: var\(--sp-action-ink\)!important;/, 'dark letters on the orange button')
  assert.match(src(ICON), /fill="#f0a44a"/)
}
await check()

const mutants = [
  ['generic help report missing', HELP, '<ReportFilm support />', '<ReportFilm />'],
  ['no title request', REPORT, 'film link or title', 'details'],
  ['English report in Spanish help', 'components/ReportFilm.tsx', 'Denunciar esta película', 'Report this film'],
  ['shelf promised everywhere', NICHE, "|| slug === 'space'\n", '|| true\n'],
  ['shelf without destination', CONFIG, 'luxury|', ''],
  ['guide that does not exist', UGC, '/guides/ai-product-video-accuracy', '/guides/product-photos-to-video'],
  ['guarantee typed by hand', HELP, '`Yes. ${MONEY_BACK_GUARANTEE}`', "'Yes. Full refund within 30 days.'"],
  ['sentence without translation', HELP, "'Where is my film?'", "'Where did my film go?'"],
  ['404 without a way home', MISSING, '<Link href="/" className="cena-vidro">Back home</Link>', ''],
  ['password outside the frame', FORGOT, '<AuthQuadro inModal={false}', '<AuthQuadro inModal'],
  ['block over the title', PAINT, 'background:none!important;-webkit-text-fill-color:var(--kn-amber)!important;color:var(--kn-amber)!important}\n.grad-text', '}\n.grad-text'],
  ['blue mark', ICON, '#f0a44a', '#2997ff'],
]
for (const [name, file, from, to] of mutants) {
  const text = read(file)
  assert.ok(text.includes(from), 'mutant applies: ' + name)
  await assert.rejects(() => check({ [file]: text.replace(from, () => to) }), undefined, 'mutant survives: ' + name)
}
console.log(`links, help, 404 and password screens: ok, ${mutants.length} mutants caught`)
