#!/usr/bin/env node
/**
 * Guardião offline — KINEO-WINBACK-PAIS-PRICING-1012 (P3)
 *
 * Prova (executando lib/growth/winbackFilm60s.ts real via TS + VM, sem rede/banco) que:
 *  1. `winbackBuyerCountry` e `winbackProfileOk` exigem país comprador confirmado em
 *     `PAISES_FILME_GRATIS` (`signup_country` com fallback `last_country`), fail-closed
 *     para `IN`, `PK`, `NG`, `XX`, `T1`, vazio e `null`.
 *  2. `winbackCheckoutUrl()` e `winbackBody()` apontam para `https://www.usekineo.com/pricing`
 *     (nunca `/api/stripe/checkout`), preservando `tier=basic`, `billing=monthly`,
 *     `intent_campaign=winback_film_60s` e `utm_source=lifecycle`.
 *  3. `app/api/admin/send-winback-film-60s/route.ts` lê `signup_country, last_country`,
 *     filtra por `winbackBuyerCountry(p)` (`contadores.pais_fora`) e segue fora de `vercel.json`.
 *  4. Mata 7 mutantes reais.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'

const ROOT = path.resolve(import.meta.dirname, '..')
const requireRepo = createRequire(path.join(ROOT, 'package.json'))
const ts = requireRepo('typescript')

const LIB_PATH = 'lib/growth/winbackFilm60s.ts'
const ROUTE_PATH = 'app/api/admin/send-winback-film-60s/route.ts'

function readSrc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function createTsLoader(overrides = {}) {
  const cache = new Map()
  function resolveFile(fromDir, spec) {
    let base
    if (spec.startsWith('@/')) base = path.join(ROOT, spec.slice(2))
    else if (spec.startsWith('./') || spec.startsWith('../')) base = path.resolve(fromDir, spec)
    else return null
    for (const cand of [base, `${base}.ts`, `${base}.tsx`, `${base}.json`, path.join(base, 'index.ts')]) {
      if (fs.existsSync(cand) && fs.statSync(cand).isFile()) return cand
    }
    throw new Error(`Cannot resolve ${spec} from ${fromDir}`)
  }

  function load(absPath) {
    if (cache.has(absPath)) return cache.get(absPath).exports
    const rel = path.relative(ROOT, absPath).replace(/\\/g, '/')
    const raw = overrides[rel] ?? fs.readFileSync(absPath, 'utf8')
    const { outputText } = ts.transpileModule(raw, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: absPath,
    })
    const mod = { exports: {} }
    cache.set(absPath, mod)
    const dir = path.dirname(absPath)
    const localRequire = (spec) => {
      const resolved = resolveFile(dir, spec)
      if (!resolved) return requireRepo(spec)
      return load(resolved)
    }
    const fn = new vm.Script(`(function(exports, require, module, __filename, __dirname){${outputText}\n})`, { filename: absPath }).runInThisContext()
    fn(mod.exports, localRequire, mod, absPath, dir)
    return mod.exports
  }
  return (rel) => load(path.join(ROOT, rel))
}

function assertInvariants(libSrc, routeSrc) {
  const W = createTsLoader({ [LIB_PATH]: libSrc })(LIB_PATH)
  const good = { id: 'u1', email: 'creator@gmail.com', plan: 'free', has_paid: false, email_opted_out: false, signup_country: 'US', last_country: null }

  // 1. País comprador estrito: usa last_country SOMENTE quando signup_country está ausente/desconhecido
  for (const cc of ['US', 'de', ' FR ', 'ES', 'GB', 'CA', 'AU', 'BR', 'MX']) {
    assert.equal(W.winbackBuyerCountry({ signup_country: cc, last_country: null }), cc.trim().toUpperCase(), `deve aceitar signup_country=${cc}`)
    assert.equal(W.winbackProfileOk({ ...good, signup_country: cc }), true, `perfil ${cc} deve passar`)
  }
  // Fallback válido apenas quando signup_country está ausente/desconhecido (null, '', 'XX', 'T1')
  for (const absent of [null, undefined, '', 'XX', 'T1']) {
    assert.equal(W.winbackBuyerCountry({ signup_country: absent, last_country: 'de' }), 'DE', `fallback para last_country quando signup=${String(absent)}`)
    assert.equal(W.winbackProfileOk({ ...good, signup_country: absent, last_country: 'FR' }), true, `perfil fallback FR quando signup=${String(absent)}`)
    assert.equal(W.winbackBuyerCountry({ signup_country: absent, last_country: 'IN' }), null, `fallback IN deve recusar quando signup=${String(absent)}`)
  }

  // Conflitos nos DOIS sentidos:
  // (a) Cadastro fora da lista (IN/NG) + última visita compradora (US/GB) -> RECUSA (não fura o filtro)
  for (const [sc, lc] of [['IN', 'US'], ['NG', 'US'], ['PK', 'GB'], ['in', 'de']]) {
    assert.equal(W.winbackBuyerCountry({ signup_country: sc, last_country: lc }), null, `conflito ${sc} -> ${lc} deve ser recusado`)
    assert.equal(W.winbackProfileOk({ ...good, signup_country: sc, last_country: lc }), false, `perfil conflito ${sc} -> ${lc} deve ser recusado`)
  }
  // (b) Cadastro comprador (US/DE) + última visita fora da lista (IN/NG) -> ACEITA pelo país de cadastro
  for (const [sc, lc] of [['US', 'IN'], ['DE', 'NG'], ['BR', 'PK']]) {
    assert.equal(W.winbackBuyerCountry({ signup_country: sc, last_country: lc }), sc, `conflito inverso ${sc} -> ${lc} deve aceitar pelo cadastro`)
    assert.equal(W.winbackProfileOk({ ...good, signup_country: sc, last_country: lc }), true, `perfil conflito inverso ${sc} -> ${lc} deve passar`)
  }

  for (const badCc of ['IN', 'PK', 'NG', 'PH', 'XX', 'T1', '', null, undefined]) {
    assert.equal(W.winbackBuyerCountry({ signup_country: badCc, last_country: null }), null, `deve recusar país=${String(badCc)}`)
    assert.equal(W.winbackProfileOk({ ...good, signup_country: badCc, last_country: null }), false, `perfil com país=${String(badCc)} deve ser recusado`)
  }

  // 2. Destino na página de planos (/pricing), nunca Stripe direto
  const buy = new URL(W.winbackCheckoutUrl())
  assert.equal(buy.origin + buy.pathname, 'https://www.usekineo.com/pricing', 'compra deve apontar para /pricing')
  assert.equal(buy.searchParams.get('tier'), 'basic')
  assert.equal(buy.searchParams.get('billing'), 'monthly')
  assert.equal(buy.searchParams.get('intent_campaign'), W.WINBACK_FILM_60S_CAMPAIGN)
  assert.equal(buy.searchParams.get('utm_source'), 'lifecycle')
  assert.equal(buy.searchParams.get('utm_campaign'), W.WINBACK_FILM_60S_CAMPAIGN)

  const body = W.winbackBody('Roman aqueducts', 'short', { text: '\nfooter', html: '<p>footer</p>' })
  assert.ok(body.text.includes('https://www.usekineo.com/pricing?'), 'corpo texto deve conter /pricing')
  assert.ok(body.html.includes('https://www.usekineo.com/pricing?'), 'corpo html deve conter /pricing')
  assert.ok(!body.text.includes('/api/stripe/checkout') && !body.html.includes('/api/stripe/checkout'), 'corpo não pode linkar /api/stripe/checkout')
  assert.ok(body.text.includes('/history?') && !body.text.includes('/v/'), 'link do filme segue em /history logado, nunca /v/')

  // 3. Rota seleciona países, filtra pais_fora e segue fora de vercel.json
  assert.match(routeSrc, /select\('id, email, plan, has_paid, email_opted_out, signup_country, last_country, created_at'\)/, 'rota deve selecionar signup_country e last_country')
  assert.match(routeSrc, /if \(!winbackBuyerCountry\(p\)\) \{ contadores\.pais_fora\+\+; continue \}/, 'rota deve filtrar pais_fora via winbackBuyerCountry')
  const vercelRaw = readSrc('vercel.json')
  assert.ok(!vercelRaw.includes('send-winback-film-60s'), 'send-winback-film-60s deve permanecer fora de vercel.json')
}

const libBase = readSrc(LIB_PATH)
const routeBase = readSrc(ROUTE_PATH)
assertInvariants(libBase, routeBase)
console.log('PASS base: filtro estrito de país comprador + destino /pricing (0 Stripe direto) + rota manual')

function mut(src, target, repl) {
  const count = src.split(target).length - 1
  assert.equal(count, 1, `âncora de mutante deve ocorrer 1x, achei ${count}: ${target}`)
  return src.replace(target, repl)
}

const mutants = [
  [
    'M1: winbackProfileOk remove filtro de país comprador',
    () => [mut(libBase, '  if (!winbackBuyerCountry(p)) return false\n', ''), routeBase],
  ],
  [
    'M2: winbackBuyerCountry perde fallback de last_country',
    () => [mut(libBase, '  const last = rawIsoCountry(p.last_country)\n  return last !== null ? paisDaListaConfirmado(last) : null', '  return null'), routeBase],
  ],
  [
    'M3: winbackCheckoutUrl volta para /api/stripe/checkout direto',
    () => [mut(libBase, 'return `${SITE}/pricing?tier=basic&billing=monthly&intent_campaign=${WINBACK_FILM_60S_CAMPAIGN}&${utm()}`', 'return `${SITE}/api/stripe/checkout?tier=basic&billing=monthly&intent_campaign=${WINBACK_FILM_60S_CAMPAIGN}`'), routeBase],
  ],
  [
    'M4: winbackCheckoutUrl perde intent_campaign',
    () => [mut(libBase, 'tier=basic&billing=monthly&intent_campaign=${WINBACK_FILM_60S_CAMPAIGN}&${utm()}', 'tier=basic&billing=monthly&${utm()}'), routeBase],
  ],
  [
    'M5: rota deixa de selecionar signup_country e last_country',
    () => [libBase, mut(routeBase, ".select('id, email, plan, has_paid, email_opted_out, signup_country, last_country, created_at')", ".select('id, email, plan, has_paid, email_opted_out, created_at')")],
  ],
  [
    'M6: rota remove guarda contadores.pais_fora',
    () => [libBase, mut(routeBase, '      if (!winbackBuyerCountry(p)) { contadores.pais_fora++; continue }\n', '')],
  ],
  [
    'M7: winbackBuyerCountry aceita XX (fail-open indevido)',
    () => [mut(libBase, "  if (!/^[A-Z]{2}$/.test(c) || c === 'XX' || c === 'T1') return null", "  if (c === 'XX') return 'US'\n  if (!/^[A-Z]{2}$/.test(c) || c === 'T1') return null"), routeBase],
  ],
  [
    'M8: conflito signup=IN + last=US volta a vazar via fallback indevido',
    () => [mut(libBase, '  const signup = rawIsoCountry(p.signup_country)\n  if (signup !== null) return paisDaListaConfirmado(signup)', '  const signup = rawIsoCountry(p.signup_country)\n  const okSignup = signup !== null ? paisDaListaConfirmado(signup) : null\n  if (okSignup) return okSignup'), routeBase],
  ],
]

let killed = 0
for (const [label, build] of mutants) {
  let failed = false
  try {
    const [l, r] = build()
    assertInvariants(l, r)
  } catch {
    failed = true
  }
  assert.equal(failed, true, `MUTANTE SOBREVIVEU: ${label}`)
  killed++
}

console.log(`PASS mutantes: ${killed}/${mutants.length} mortos`)
