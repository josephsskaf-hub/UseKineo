// KINEO-FLUXO-10X-0912-5 — guardião offline da eliminação dos 401 de /api/credits em páginas de visitante deslogado.
// Prova a guarda pura `shouldFetchCreditsForBrowser`, executa componentes reais sem rede/banco (visitante vs logado)
// e mata 10/10 mutantes reais. Zero rede, zero banco, zero gasto.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(join(ROOT, 'package.json'))
const ts = require('typescript')
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

const GUARD_FILE = 'lib/growth/visitorCreditsGuard.ts'
const PRICING_CREDITS_FILE = 'components/pricing/PricingCreditsBlock.tsx'
const TOPBAR_FILE = 'components/TopBar.tsx'
const SHELL_FILE = 'app/(dashboard)/DashboardShell.tsx'
const NAV_BADGE_FILE = 'components/NavCreditsBadge.tsx'
const EXIT_FILE = 'components/ExitIntentOffer.tsx'
const AGENCY_FILE = 'app/ai-shorts-for-agencies/AgencyHeaderCta.tsx'
const STUDIO_FILE = 'app/(dashboard)/studio/StudioClient.tsx'
const CLIPS_FILE = 'app/(dashboard)/clips/ClipsClient.tsx'

function sub(src, before, after) {
  assert.equal(src.split(before).length, 2, `âncora única esperada: ${before}`)
  return src.replace(before, after)
}

async function exerciseEffect(rel, { cookie, fetchResponse, overrides = {} }) {
  const fetches = []
  const states = []
  let cleanup = null
  const doc = { cookie }
  const loader = createOfflineLoader({
    globals: { document: doc },
    source: (p, orig) => (p in overrides ? overrides[p] : orig),
  })
  const guardMod = loader('@/' + GUARD_FILE)
  const ReactStub = {
    useState(init) {
      const idx = states.length
      states.push(typeof init === 'function' ? init() : init)
      return [states[idx], (v) => { states[idx] = typeof v === 'function' ? v(states[idx]) : v }]
    },
    useRef(init) { return { current: init } },
    useEffect(fn) {
      if (!cleanup) cleanup = fn() || null
    },
    useCallback(fn) { return fn },
    createElement: () => null,
  }
  const src = rel in overrides ? overrides[rel] : read(rel)
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName: rel,
  }).outputText
  const exports = {}
  const stubs = {
    react: { ...ReactStub, default: ReactStub, __esModule: true },
    'react/jsx-runtime': { jsx: () => null, jsxs: () => null, Fragment: 'f' },
    'react-dom': { createPortal: (x) => x },
    'next/link': { __esModule: true, default: () => null },
    '@/components/CreditsTopupModal': { __esModule: true, default: () => null },
    '@/lib/analytics': { trackEvent: async () => true, trackClosedEvent: async () => true },
    '@/lib/growth/visitorCreditsGuard': guardMod,
  }
  const loadWidget = createOfflineLoader({ mocks: stubs })
  vm.runInNewContext(
    js,
    {
      exports,
      document: doc,
      window: { sessionStorage: null, addEventListener() {}, removeEventListener() {} },
      fetch: async (url, init) => {
        fetches.push({ url: String(url), init })
        return fetchResponse
      },
      require: (id) => {
        if (Object.hasOwn(stubs, id)) return stubs[id]
        if (id === '@/components/billing/RecargaSobDemanda') return loadWidget(id)
        return loader(id)
      },
    },
    { filename: rel, timeout: 5000 },
  )
  exports.default()
  for (let i = 0; i < 15; i++) await Promise.resolve()
  if (typeof cleanup === 'function') cleanup()
  return { fetches, states }
}

async function verify(overrides = {}) {
  const get = (rel) => (rel in overrides ? overrides[rel] : read(rel))

  // R1 — comportamento puro de shouldFetchCreditsForBrowser (cookie explícito, document.cookie e SSR)
  const guardNoDom = createOfflineLoader({
    source: (p, orig) => (p in overrides ? overrides[p] : orig),
  })('@/' + GUARD_FILE)
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ signedIn: false }), false, 'signedIn=false bloqueia sempre')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ signedIn: false, cookie: 'sb-kineo-auth-token=1' }), false, 'signedIn=false vence cookie')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ cookie: '' }), false, 'cookie vazio bloqueia')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ cookie: 'kineo_theme=dark; rewardful_referral=abc' }), false, 'cookies sem sessão bloqueiam')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ cookie: 'sb-kineo-auth-token-code-verifier=xyz' }), false, 'PKCE code-verifier não conta como sessão')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ cookie: 'sb-kineo-auth-token=abc' }), true, 'cookie de sessão Supabase libera')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser({ cookie: 'kineo_theme=dark; sb-kineo-auth-token.0=chunk0' }), true, 'cookie chunked .0 libera')
  assert.equal(guardNoDom.shouldFetchCreditsForBrowser(), true, 'sem document (SSR/harness) preserva fallback')

  const docBox = { cookie: '' }
  const guardDom = createOfflineLoader({
    globals: { document: docBox },
    source: (p, orig) => (p in overrides ? overrides[p] : orig),
  })('@/' + GUARD_FILE)
  assert.equal(guardDom.shouldFetchCreditsForBrowser(), false, 'navegador visitante sem cookie bloqueia /api/credits')
  docBox.cookie = 'sb-proj-auth-token.0=abc'
  assert.equal(guardDom.shouldFetchCreditsForBrowser(), true, 'navegador logado com cookie libera /api/credits')

  // R2 — execução comportamental real de PricingCreditsBlock e AgencyHeaderCta
  const pricingGuest = await exerciseEffect(PRICING_CREDITS_FILE, {
    cookie: 'kineo_theme=dark',
    fetchResponse: { status: 401, ok: false, json: async () => ({}) },
    overrides,
  })
  assert.equal(pricingGuest.fetches.length, 0, 'PricingCreditsBlock visitante não chama /api/credits (0 erros 401)')
  assert.equal(pricingGuest.states[0], 'anon', 'PricingCreditsBlock visitante resolve estado anon sem rede')

  const blocksMod = createOfflineLoader({
    source: (p, orig) => (p in overrides ? overrides[p] : orig),
  })('@/lib/growth/pricingOfferBlocks.ts')
  const pricingLogged = await exerciseEffect(PRICING_CREDITS_FILE, {
    cookie: 'sb-kineo-auth-token.0=ok',
    fetchResponse: { status: 200, ok: true, json: async () => ({ plan: 'basic', credits: 150 }) },
    overrides,
  })
  assert.equal(pricingLogged.fetches.length, 1, 'PricingCreditsBlock logado consulta /api/credits normalmente')
  assert.equal(
    pricingLogged.states[0],
    blocksMod.pricingCreditsStateFromRead({ status: 200, body: { plan: 'basic', credits: 150 } }),
    'PricingCreditsBlock logado resolve estado exatamente como pricingCreditsStateFromRead',
  )

  const agencyGuest = await exerciseEffect(AGENCY_FILE, {
    cookie: '',
    fetchResponse: { status: 401, ok: false, json: async () => ({}) },
    overrides,
  })
  assert.equal(agencyGuest.fetches.length, 0, 'AgencyHeaderCta visitante não chama /api/credits (0 erros 401)')
  assert.equal(agencyGuest.states[0], 'signed_out', 'AgencyHeaderCta visitante resolve signed_out sem rede')

  const agencyLogged = await exerciseEffect(AGENCY_FILE, {
    cookie: 'sb-kineo-auth-token=ok',
    fetchResponse: { status: 200, ok: true, json: async () => ({ credits: 10 }) },
    overrides,
  })
  assert.equal(agencyLogged.fetches.length, 1, 'AgencyHeaderCta logado consulta /api/credits normalmente')
  assert.equal(agencyLogged.states[0], 'signed_in', 'AgencyHeaderCta logado vira signed_in')

  // R3 — fiação nas 7 superfícies públicas + DashboardShell
  const shellSrc = get(SHELL_FILE)
  const topbarIdx = shellSrc.indexOf('<TopBar')
  const topbarSlice = shellSrc.slice(topbarIdx, shellSrc.indexOf('/>', topbarIdx))
  assert.ok(topbarSlice.includes('isLoggedIn={isLoggedIn}'), 'DashboardShell passa isLoggedIn para TopBar')

  const topbarSrc = get(TOPBAR_FILE)
  const topbarFetchStart = topbarSrc.indexOf('const fetchCredits = useCallback')
  const topbarFetchSlice = topbarSrc.slice(topbarFetchStart, topbarSrc.indexOf("fetch('/api/credits'", topbarFetchStart) + 30)
  assert.ok(topbarFetchSlice.includes('shouldFetchCreditsForBrowser({ signedIn: isLoggedIn })'), 'TopBar protege fetchCredits antes de chamar /api/credits')
  assert.ok(topbarSrc.includes('isCreditsReadFailure(res.status, data)'), 'TopBar mantém proteção de falha de leitura para logados')

  const navSrc = get(NAV_BADGE_FILE)
  const navFetchStart = navSrc.indexOf('async function fetchCredits')
  const navFetchSlice = navSrc.slice(navFetchStart, navSrc.indexOf("fetch('/api/credits'", navFetchStart) + 30)
  assert.ok(navFetchSlice.includes('shouldFetchCreditsForBrowser({ signedIn: signedInHint })'), 'NavCreditsBadge protege fetchCredits antes de chamar /api/credits')

  const exitSrc = get(EXIT_FILE)
  const exitStart = exitSrc.indexOf("if (!open || variant !== 'free') return")
  const exitSlice = exitSrc.slice(exitStart, exitSrc.indexOf("fetch('/api/credits'", exitStart) + 30)
  assert.ok(exitSlice.includes('if (!shouldFetchCreditsForBrowser()) return'), 'ExitIntentOffer protege fetch /api/credits para visitante')

  const studioSrc = get(STUDIO_FILE)
  const studioStart = studioSrc.indexOf('const querTrial =')
  const studioSlice = studioSrc.slice(studioStart, studioSrc.indexOf("fetch('/api/credits'", studioStart) + 30)
  assert.ok(studioSlice.includes('!shouldFetchCreditsForBrowser()'), 'StudioClient protege fetch /api/credits para visitante')

  const clipsSrc = get(CLIPS_FILE)
  const clipsStart = clipsSrc.indexOf('if (publicEditorGuest')
  const clipsSlice = clipsSrc.slice(clipsStart, clipsSrc.indexOf("fetch('/api/credits'", clipsStart) + 30)
  assert.ok(clipsSlice.includes('!shouldFetchCreditsForBrowser()'), 'ClipsClient protege fetch /api/credits para visitante')
}

await verify()
console.log('PASS: R1–R3 visitor /api/credits 401 guard across all 7 surfaces')

const mutants = [
  ['M1 · ignora signedIn === false', GUARD_FILE, 'if (options.signedIn === false) return false', 'if (false && options.signedIn === false) return false'],
  ['M2 · ignora temCookieDeSessao(document.cookie)', GUARD_FILE, 'return temCookieDeSessao(document.cookie)', 'return true'],
  ['M3 · remove guarda em PricingCreditsBlock', PRICING_CREDITS_FILE, 'if (!shouldFetchCreditsForBrowser()) {\n      setState(pricingCreditsStateFromRead({ status: 401, body: null }))\n      return\n    }', '/* removido */'],
  ['M4 · remove guarda em TopBar fetchCredits', TOPBAR_FILE, 'if (!shouldFetchCreditsForBrowser({ signedIn: isLoggedIn })) {', 'if (false) {'],
  ['M5 · DashboardShell para de passar isLoggedIn ao TopBar', SHELL_FILE, '          isPro={isPro}\n          isLoggedIn={isLoggedIn}\n          onMenuToggle', '          isPro={isPro}\n          onMenuToggle'],
  ['M6 · remove guarda em NavCreditsBadge fetchCredits', NAV_BADGE_FILE, 'if (!shouldFetchCreditsForBrowser({ signedIn: signedInHint })) {', 'if (false) {'],
  ['M7 · remove guarda em ExitIntentOffer', EXIT_FILE, "if (!open || variant !== 'free') return\n    if (!shouldFetchCreditsForBrowser()) return", "if (!open || variant !== 'free') return"],
  ['M8 · remove guarda em AgencyHeaderCta', AGENCY_FILE, "if (!shouldFetchCreditsForBrowser()) {\n      setAuthState('signed_out')\n      return\n    }", '/* removido */'],
  ['M9 · remove guarda em StudioClient', STUDIO_FILE, 'if (!querTrial || !shouldFetchCreditsForBrowser()) return', 'if (!querTrial) return'],
  ['M10 · remove guarda em ClipsClient', CLIPS_FILE, 'if (publicEditorGuest || !shouldFetchCreditsForBrowser()) return', 'if (publicEditorGuest) return'],
]

for (const [label, file, target, replacement] of mutants) {
  let failed = false
  try {
    await verify({ [file]: sub(read(file), target, replacement) })
  } catch {
    failed = true
  }
  assert.ok(failed, `MUTANT SURVIVED: ${label}`)
  console.log(`KILLED: ${label}`)
}

console.log(`ALL CHECKS PASSED (${mutants.length}/${mutants.length} mutants killed)`)
