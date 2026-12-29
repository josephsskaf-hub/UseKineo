import { importsPricingExtra } from './test-support/dynamic-offline.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import ts from 'typescript'

const read = name => fs.readFileSync(name, 'utf8')
const flag = read('lib/siteNovoSalvia0712.ts')
const pricing = read('app/pricing/PricingClient.tsx')
const home = read('app/KineoLanding.tsx')
const limitSource = read('lib/analyzeLimits.ts')

function evaluate(source, dependencies = {}) {
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const result = {}
  const localRequire = createRequire(import.meta.url)
  new Function('exports', 'require', js)(result, name => dependencies[name] ?? localRequire(name))
  return result
}

function release(source, landing, plans) {
  assert.equal(evaluate(source).SITE_NOVO_SALVIA_0712, false)
  assert.match(landing, /const editionHome = siteNovoActive && !watchPreview/)
  assert.match(landing, /editionHome && !useFilmCartoonShowcase && <HomeIdeaBox/)
  assert.match(plans, /siteNovoActive \? 'edition-palette edition-pricing ' : ''/)
  assert.match(plans, /siteNovoActive && <FolhaDaEdicao \/>/)
  assert.ok(importsPricingExtra(plans, 'FolhaDaEdicao', './FolhasDaPrevia', 'FolhaDaEdicao'))
  assert.match(read('components/pricing/FolhasDaPrevia.tsx'), /function FolhaDaEdicao\(\) \{ return <style dangerouslySetInnerHTML=\{\{ __html: STUDIO_PALETTE \+ EDITION_PRICING_CSS \}\} \/>/)
}
function requireFailure(label, check) {
  assert.throws(check, assert.AssertionError, label + ' has to fail')
  console.log('Mutante morto · ' + label)
}
release(flag, home, pricing)
requireFailure('chave publicada', () => release(flag.replace('= false', '= true'), home, pricing))
requireFailure('Home fora da chave', () => release(flag, home.replace('editionHome && !useFilmCartoonShowcase && <HomeIdeaBox', 'true && <HomeIdeaBox'), pricing))
requireFailure('Pricing fora da chave', () => release(flag, home, pricing.replace("siteNovoActive ? 'edition-palette", "true ? 'edition-palette")))

requireFailure('Folha de Pricing fora da chave', () => release(flag, home, pricing.replace('siteNovoActive && <FolhaDaEdicao', 'true && <FolhaDaEdicao')))

const limits = evaluate(limitSource)
const helper = read('lib/create/homeFilmIdea.ts')
function passage(source) {
  const deps = on => ({
    '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: on },
    '@/lib/analyzeLimits': limits,
  })
  const off = evaluate(source, deps(false)), on = evaluate(source, deps(true))
  const data = new Map()
  const storage = { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k) }
  const href = '/create/film?intent_campaign=home_3_cards_1910'
  const text = '  “Keep the narration verbatim.”\n' + 'A'.repeat(limits.analyzePromptMaxChars('ai') - 35)
  assert.equal(off.stageHomeFilmIdea(href, text, storage, 100, null), null)
  for (const owner of [null, 'demo-a']) {
    const url = on.stageHomeFilmIdea(href, text, storage, 100, owner)
    assert.ok(url && !url.includes('narration'))
    const hash = url.slice(url.indexOf('#'))
    assert.equal(on.takeHomeFilmIdea(hash, owner === null, storage, 200, owner), text)
    assert.equal(on.takeHomeFilmIdea(hash, owner === null, storage, 200, owner), null)
    const other = on.stageHomeFilmIdea(href, text, storage, 100, owner).split('#')[1]
    assert.equal(on.takeHomeFilmIdea('#' + other, false, storage, 200, 'demo-b'), null)
    const expired = on.stageHomeFilmIdea(href, text, storage, 100, owner).split('#')[1]
    assert.equal(on.takeHomeFilmIdea('#' + expired, true, storage, 301000, owner), null)
  }
  assert.equal(on.stageHomeFilmIdea(href, 'x'.repeat(limits.analyzePromptMaxChars('ai') + 1), storage, 100, null), null)
}
passage(helper)
requireFailure('identidade ignorada', () => passage(helper.replace('saved.owner === owner && ', '')))
console.log('Chave fechada, limite da análise, rascunho, expiração e titular conferidos.')

// ── D / E / F OFF-gate parity (zero leaked style/class when SITE_NOVO_SALVIA_0712 = false & mode = 'off') ──
const gatedSurfaces = [
  ['CaixaNovaDoFilme', 'components/create/CaixaNovaDoFilme.tsx', /siteNovoActive\s*\?\s*'recreate create-shell cx-tela edition-palette site-film-edition'\s*:\s*'recreate create-shell cx-tela'/],
  ['CreateShell', 'components/create/CreateShell.tsx', /siteNovoActive\s*\?\s*'recreate create-shell edition-palette site-film-edition'\s*:\s*'recreate create-shell'/],
  ['CreateMolduraTopo', 'components/create/CreateMolduraTopo.tsx', /siteNovoActive\s*\?\s*'recreate ct-moldura-topo edition-palette site-film-edition'\s*:\s*'recreate ct-moldura-topo'/],
  ['StudioSimples', 'components/studio/StudioSimples.tsx', /siteNovoActive\s*\?\s*'ksx edition-palette site-film-edition'\s*:\s*'ksx'/],
  ['DashboardShell', 'app/(dashboard)/DashboardShell.tsx', /siteNovoActive\s*\?\s*'flex h-screen overflow-hidden edition-palette edition-shell'\s*:\s*'flex h-screen overflow-hidden'/],
  ['AccountClient', 'app/(dashboard)/account/AccountClient.tsx', /siteNovoActive\s*\?\s*'account-workspace edition-palette edition-account'\s*:\s*'account-workspace'/],
  ['LibraryClient', 'app/(dashboard)/library/LibraryClient.tsx', /siteNovoActive\s*\?\s*'stu library-page edition-palette edition-library'\s*:\s*'stu library-page'/],
  ['HistoryClient', 'app/(dashboard)/history/HistoryClient.tsx', /siteNovoActive\s*&&\s*!embedded\s*&&\s*<style/],
]
for (const [label, file, re] of gatedSurfaces) {
  const src = read(file)
  assert.match(src, re, `${label}: edition class/style must stay gated on useSiteNovoActive()`)
  assert.match(src, /siteNovoActive\s*&&(?:\s*!embedded\s*&&)?\s*<style/, `${label}: inline CSS must stay behind siteNovoActive`)
}
requireFailure('Create fora da chave', () => {
  const leaked = read('components/create/CaixaNovaDoFilme.tsx').replace("siteNovoActive ? 'recreate create-shell cx-tela edition-palette site-film-edition' : 'recreate create-shell cx-tela'", "'recreate create-shell cx-tela edition-palette site-film-edition'")
  assert.match(leaked, /siteNovoActive\s*\?\s*'recreate create-shell cx-tela edition-palette site-film-edition'/)
})

// ── 50/50 split & telemetry contracts behind SITE_NOVO_SALVIA_0712 = false + SITE_NOVO_SPLIT_MODE = 'off' ──
const splitSrc = read('lib/siteNovoSplit0812.ts')
const splitOff = evaluate(splitSrc, { '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: false } })
// KINEO-SITE-NOVO-INTERNO-0812 · KINEO-SITE-NOVO-TODOS-0812 [dono 08/12 15:07: "Agora, para todos"] — padrão aceito: 'off', 'internal'
// ou 'all' (todos na mesma página: paridade humano/robô). 'ab50' em produção falha (sorteio sem decisão do dono).
const SPLIT_DEFAULT_OK = ['off', 'internal', 'all']
assert.ok(SPLIT_DEFAULT_OK.includes(splitOff.SITE_NOVO_SPLIT_MODE), `SITE_NOVO_SPLIT_MODE padrão deve ser off, internal ou all, veio ${splitOff.SITE_NOVO_SPLIT_MODE}`)
assert.equal(splitOff.isSiteNovoSplitActive('off', false), false)
// Modo 'internal': visitante anônimo e robô sem nada exposto, nada sorteado
assert.equal(splitOff.resolveSiteNovoUiExposure({ mode: 'internal', flag: false }), false)
assert.equal(splitOff.assignSiteNovoArm({ mode: 'internal', flag: false, visitorId: 'visitor-1234567890abcdef', userAgent: 'Mozilla/5.0' }).expose, false)
assert.equal(splitOff.assignSiteNovoArm({ mode: 'internal', flag: false, visitorId: 'visitor-1234567890abcdef', userAgent: 'Mozilla/5.0' }).arm, 'control')
// Modo 'all': humano e robô na MESMA página (o robô só fica fora do denominador)
assert.equal(splitOff.resolveSiteNovoUiExposure({ mode: 'all', flag: false }), true)
assert.equal(splitOff.assignSiteNovoArm({ mode: 'all', flag: false, visitorId: 'visitor-1234567890abcdef', userAgent: 'Googlebot/2.1' }).arm, 'luz_de_set')
assert.equal(splitOff.assignSiteNovoArm({ mode: 'all', flag: false, visitorId: 'visitor-1234567890abcdef', userAgent: 'Mozilla/5.0' }).arm, 'luz_de_set')
// Modo 'off': nada
for (const m of ['off', 'internal']) {
  assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: m, flag: false, method: 'GET', pathname: '/', accept: 'text/html' }), false)
  assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: m, flag: false, method: 'GET', pathname: '/pricing', accept: 'text/html' }), false)
}
assert.deepEqual(splitOff.siteNovoMetadata({ mode: 'off', flag: false, visitorId: 'visitor-1234567890abcdef', userId: 'user-1234567890abcdef' }), {})

// When ab50 is active, split covers ALL HTML GET routes (never only '/'), skips /api, prefetches & static assets
assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: 'ab50', flag: false, method: 'GET', pathname: '/pricing', accept: 'text/html' }), true)
assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: 'ab50', flag: false, method: 'GET', pathname: '/create/film', accept: 'text/html' }), true)
assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: 'ab50', flag: false, method: 'GET', pathname: '/signup', accept: 'text/html' }), true)
assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: 'ab50', flag: false, method: 'GET', pathname: '/api/events', accept: 'application/json' }), false)
assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: 'ab50', flag: false, method: 'GET', pathname: '/poster.webp', accept: 'image/webp' }), false)
assert.equal(splitOff.shouldMintSiteNovoCookie({ mode: 'ab50', flag: false, method: 'GET', pathname: '/', accept: 'text/html', purpose: 'prefetch' }), false)

let variantHits = 0
for (let i = 0; i < 400; i++) {
  const id = `visitor_${String(i).padStart(16, '0')}`
  const r1 = splitOff.assignSiteNovoArm({ mode: 'ab50', flag: false, visitorId: id, userAgent: 'Mozilla/5.0' })
  const r2 = splitOff.assignSiteNovoArm({ mode: 'ab50', flag: false, visitorId: id, userAgent: 'Mozilla/5.0' })
  assert.equal(r1.arm, r2.arm)
  assert.equal(r1.expose, true)
  if (r1.arm === 'luz_de_set') variantHits++
}
assert.ok(variantHits >= 150 && variantHits <= 250, `Expected 50/50 split near 200/400, got ${variantHits}`)

// Bot/crawler: deterministic anti-cloaking arm by ID, but expose=false; internal account: expose=false
const botAssign = splitOff.assignSiteNovoArm({ mode: 'ab50', flag: false, visitorId: 'visitor-bot-1234567890', userAgent: 'Googlebot/2.1' })
const humanSameId = splitOff.assignSiteNovoArm({ mode: 'ab50', flag: false, visitorId: 'visitor-bot-1234567890', userAgent: 'Mozilla/5.0' })
assert.equal(botAssign.arm, humanSameId.arm)
assert.equal(botAssign.expose, false)
const internalAssign = splitOff.assignSiteNovoArm({ mode: 'ab50', flag: false, userId: 'internal-1234567890123', isInternal: true })
assert.equal(internalAssign.reason, 'internal')
assert.equal(internalAssign.expose, false)

// Attribution hooks present across middleware, events, auth callback & Stripe checkout
assert.match(read('middleware.ts'), /shouldMintSiteNovoCookie\(/)
assert.match(read('app/api/events/route.ts'), /siteNovoMetadata\(/)
assert.match(read('app/auth/callback/route.ts'), /siteNovoMetadata\(/)
assert.match(read('app/api/stripe/checkout/route.ts'), /siteNovoCheckoutMetadataFromRequest\(/)

const SPLIT_LINE_RE = /SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = '[a-z0-9]+'/
assert.match(splitSrc, SPLIT_LINE_RE)
for (const bad of ['ab50']) {
  requireFailure(`split ${bad} em produção`, () => assert.ok(SPLIT_DEFAULT_OK.includes(evaluate(splitSrc.replace(SPLIT_LINE_RE, `SITE_NOVO_SPLIT_MODE: SiteNovoSplitMode = '${bad}'`), { '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: false } }).SITE_NOVO_SPLIT_MODE)))
}
requireFailure('leak quando OFF no middleware', () => {
  const broken = evaluate(splitSrc.replace('if (!isSiteNovoSplitActive(mode, flag)) return false', ''), { '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: false } })
  assert.equal(broken.shouldMintSiteNovoCookie({ mode: 'off', flag: false, method: 'GET', pathname: '/pricing', accept: 'text/html' }), false)
})
requireFailure('cookie de sorteio a visitante no modo internal', () => {
  const broken = evaluate(splitSrc.replace("if (mode === 'internal' && !flag) return false", ''), { '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: false } })
  assert.equal(broken.shouldMintSiteNovoCookie({ mode: 'internal', flag: false, method: 'GET', pathname: '/pricing', accept: 'text/html' }), false)
})

// ── 'internal' mode: decided strictly on the server via contaDaCasaExata(email) ──
const internalAccounts = evaluate(read('lib/internalAccounts.ts'))
const serverSrc = read('lib/siteNovoServer.ts')
function checkInternalContract(serverSource = serverSrc, splitSource = splitSrc) {
  const splitMod = evaluate(splitSource, { '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: false } })
  const serverMod = evaluate(serverSource, {
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } }) },
    '@/lib/internalAccounts': internalAccounts,
    '@/lib/siteNovoSalvia0712': { SITE_NOVO_SALVIA_0712: false },
    '@/lib/siteNovoSplit0812': splitMod,
  })
  // Exact house only when mode === 'internal'
  for (const exact of ['josephsskaf@gmail.com', 'VICTORIASKAF96@gmail.com', 'joseph+teste01@gmail.com']) {
    assert.equal(serverMod.isSiteNovoExposedForEmail(exact, 'internal', false), true, `exact house ${exact} must see Luz de set in internal mode`)
    assert.equal(serverMod.isSiteNovoExposedForEmail(exact, 'off', false), false, `mode off must stay off even for ${exact}`)
    const arm = splitMod.assignSiteNovoArm({ mode: 'internal', flag: false, userId: 'user-1234567890abcdef', userAgent: 'Mozilla/5.0', exactHouse: internalAccounts.contaDaCasaExata(exact) })
    assert.equal(arm.arm, 'luz_de_set')
    assert.equal(arm.reason, 'internal')
    assert.equal(arm.expose, true)
  }
  // Visitors, regular customers, and loose pattern emails (test%@gmail.com) NEVER see Luz de set in 'internal'
  for (const nonExact of [null, undefined, '', 'cliente@gmail.com', 'josephsskaf+random@gmail.com', 'test123@gmail.com', 'smoketest@example.com']) {
    assert.equal(serverMod.isSiteNovoExposedForEmail(nonExact, 'internal', false), false, `non-exact ${String(nonExact)} must see control in internal mode`)
    const arm = splitMod.assignSiteNovoArm({ mode: 'internal', flag: false, visitorId: 'visitor-1234567890abcdef', userAgent: 'Mozilla/5.0', exactHouse: internalAccounts.contaDaCasaExata(nonExact) })
    assert.equal(arm.arm, 'control')
    assert.equal(arm.expose, false)
  }
  assert.equal(splitMod.shouldMintSiteNovoCookie({ mode: 'internal', flag: false, method: 'GET', pathname: '/', accept: 'text/html' }), false)
  assert.equal(splitMod.assignSiteNovoArm({ mode: 'internal', flag: false, userId: 'user-1234567890abcdef', userAgent: 'Googlebot/2.1', exactHouse: true }).expose, false)
}
checkInternalContract()
requireFailure('internal vaza para visitante/cliente', () => checkInternalContract(serverSrc, splitSrc.replace("if (mode === 'internal') return input.exactHouse === true", "if (mode === 'internal') return true")))
requireFailure('internal usa isInternalEmail larga em vez de contaDaCasaExata', () => checkInternalContract(serverSrc.replace("import { contaDaCasaExata } from '@/lib/internalAccounts'", "import { isInternalEmail } from '@/lib/internalAccounts'").replace('contaDaCasaExata(email)', 'isInternalEmail(email)'), splitSrc))
requireFailure('internal gera cookie para visitante', () => checkInternalContract(serverSrc, splitSrc.replace("if (mode === 'internal' && !flag) return false", '')))
requireFailure('internal vaza para crawler', () => checkInternalContract(serverSrc, splitSrc.replace('expose: !isBot', 'expose: true')))
assert.match(read('app/page.tsx'), /isSiteNovoExposedForEmail/)
assert.match(read('app/page.tsx'), /siteNovoActive=\{siteNovoActive\}/)
assert.doesNotMatch(read('app/KineoLanding.tsx'), /useSiteNovoActive/, 'KineoLanding is a Server Component and must receive siteNovoActive as prop, never call client hook useSiteNovoActive()')
requireFailure('KineoLanding chama hook cliente no servidor', () => {
  assert.doesNotMatch(read('app/KineoLanding.tsx') + '\nconst x = useSiteNovoActive()', /useSiteNovoActive/)
})
assert.match(read('app/(dashboard)/layout.tsx'), /isSiteNovoExposedForEmail/)
assert.match(read('app/create/[tab]/page.tsx'), /isSiteNovoExposedForEmail/)
assert.match(read('app/pricing/page.tsx'), /isSiteNovoExposedForEmail/)
console.log('50/50 split, OFF-parity D/E/F, modo internal (contaDaCasaExata), fronteira RSC e atribuição conferidos.')


