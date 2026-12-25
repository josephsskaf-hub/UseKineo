// The free-film line on the signed-in screens and "Log in" on the editor. Offline: the real components rendered with a fixed account.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const LINE = 'components/TrialActiveBanner.tsx', TOP = 'components/fluxoA/Palco.tsx', LAYOUT = 'app/(dashboard)/layout.tsx', ACCOUNT = 'app/(dashboard)/account/AccountClient.tsx'
const h = React.createElement
const link = Object.assign(p => h('a', { href: p.href, className: p.className, 'data-fa-login': p['data-fa-login'] }, p.children), {})
const next = path => ({ 'next/navigation': { usePathname: () => path }, 'next/link': { __esModule: true, default: link } })

/** The line as the person sees it. `open`: the answer of the server already arrived. */
function line({ path = '/library', open = false, reserve = false } = {}, overrides = {}) {
  let call = 0
  const react = { ...React, useState: first => React.useState(call++ === 0 ? open : first) }
  const { default: Line } = loader({ ...next(path), react: { ...react, default: react } }, overrides)(LINE)
  return renderToStaticMarkup(h(Line, { userKey: 'test', reserve }))
}
const words = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

function check(overrides = {}) {
  const load = loader(next('/library'), overrides)
  const src = f => overrides[f] ?? read(f)
  const { TRIAL_FREE_FILM_SECONDS } = load('lib/freeTierOffer')

  // Who sees it: only what the server says, by the same rule as the creation box and the gift menu.
  const { filmeGratisNaCaixa } = load('lib/growth/filmeGratisNaCaixa')
  const account = { credits: 10, filmsDelivered: 0, entitlementsResolved: true, hasPaid: false, trial: { phase: 'active', creditsGranted: 10, msLeft: 5e8, creditsUsedForDisplay: 0 } }
  assert.equal(filmeGratisNaCaixa(account), true, 'new account')
  for (const [who, a] of Object.entries({ 'film made': { ...account, filmsDelivered: 1 }, paid: { ...account, hasPaid: true }, 'payment unknown': { ...account, hasPaid: undefined }, 'no trial': { ...account, trial: { phase: 'none' } }, 'no balance': { ...account, credits: 0 }, 'read failed': null })) assert.equal(filmeGratisNaCaixa(a), false, who)
  assert.match(src(LINE), /setOpen\(filmeGratisNaCaixa\(conta\)\)/, 'the line asks the shared rule')
  assert.match(src(LINE), /fetch\('\/api\/credits', \{ cache: 'no-store'/, 'read from the server')

  // What it says: the free film, its length and one button. No engine, no price, no other number.
  const html = line({ open: true }, overrides), text = words(html)
  assert.equal(text, `ϟ First film free · ${TRIAL_FREE_FILM_SECONDS} s Make it`)
  assert.deepEqual(html.match(/href="[^"]+"/g), ['href="/create/film"'])
  assert.equal((html.match(/<button/g) || []).length, 1, 'one button besides the link: dismiss')
  assert.match(html, /<button type="button" aria-label="Dismiss">/)
  assert.doesNotMatch(src(LINE), /Seedance|Kling|Gemini|Omni|stripe|checkout|Continue on/i, 'no engine and no plan')
  assert.doesNotMatch(src(ACCOUNT), /Creator trial/, 'one name for the trial')

  // Who does not have it sees nothing; the place is only kept while the answer is on the way.
  assert.equal(line({}, overrides), '')
  assert.match(line({ reserve: true }, overrides), /^<div aria-hidden="true" data-trial-banner-reserve="1"[^>]*><\/div>$/)
  assert.ok(src(LAYOUT).includes('reserve={videosCount === 0 && trialBannerReserveExpected('), 'no place kept for who already made a film')
  // Somebody who is creating keeps the idea: no shortcut there, not even the kept place.
  for (const path of ['/studio', '/studio/create', '/generate']) { assert.equal(line({ path, open: true }, overrides), '', path); assert.equal(line({ path, reserve: true }, overrides), '', path) }
  for (const path of ['/library', '/account', '/history']) assert.notEqual(line({ path, open: true }, overrides), '', path)

  // The visitor finds "Log in" next to "Plans" in the editor and comes back to the same screen.
  const { Topo } = loader({ ...next('/create/film'), '@/components/SiteSettingsMenu': { __esModule: true, default: () => null }, '@/components/create/CreateNavConta': { __esModule: true, default: () => h('i', null, 'account') }, '@/components/billing/BuyCreditsEntry': { __esModule: true, default: () => null } }, overrides)(TOP)
  const top = p => renderToStaticMarkup(h(Topo, p))
  for (const kind of ['film', 'cartoon']) {
    const visitor = top({ produto: kind, visitante: true })
    assert.match(visitor, new RegExp(`href="/pricing"[^>]*>Plans</a><a href="/login\\?redirect=/create/${kind}"[^>]*>Log in</a>`), kind)
    assert.doesNotMatch(top({ produto: kind }), /Log in/, 'a signed-in person has the account there')
  }
  const { resolveAuthRedirect } = load('lib/authRedirect')
  assert.equal(resolveAuthRedirect('/create/cartoon', '/'), '/create/cartoon', 'the way back is accepted')
}
check()

const mutants = [
  ['line without the shared rule', LINE, 'setOpen(filmeGratisNaCaixa(conta))', 'setOpen(Boolean(conta))'],
  ['line shown while creating', LINE, '  if (naTelaDeCriar(pathname)) return null\n', ''],
  ['place kept after the answer', LINE, 'return reserve && !settled ?', 'return true ?'],
  ['place kept for who made films', LAYOUT, 'reserve={videosCount === 0 && ', 'reserve={'],
  ['engine named again', LINE, "t('First film free')", "t('First Seedance film free')"],
  ['length typed by hand', LINE, '${TRIAL_FREE_FILM_SECONDS} s', '35 s'],
  ['Log in lost', TOP, "{t('Log in')}</Link>", '</Link>'],
  ['Log in forgets the screen', TOP, '?redirect=/create/${produto', '?from=/create/${produto'],
]
for (const [name, file, from, to] of mutants) {
  const text = read(file)
  assert.ok(text.includes(from), 'mutant applies: ' + name)
  assert.throws(() => check({ [file]: text.replace(from, () => to) }), undefined, 'mutant survives: ' + name)
}
console.log(`free-film line and log in: ok, ${mutants.length} mutants caught`)
