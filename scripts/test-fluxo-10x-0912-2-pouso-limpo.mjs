#!/usr/bin/env node
// KINEO-FLUXO-10X-0912-2 — guardião + 6 mutantes: não emitir `landing_session_started` em /admin, /widget/embed e /library.
// Evidência: docs/semana-3/AUDITORIA-SITE-0912.md:121-127 (~89 de 565 sessões = 16% de ruído no pouso humano).
// Rodar: node scripts/test-fluxo-10x-0912-2-pouso-limpo.mjs

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const requireFromRepo = createRequire(join(ROOT, 'package.json'))
const ts = requireFromRepo('typescript')

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r/g, '')

const LIB_REL = 'lib/growth/landingSessionEligibility.ts'
const CAP_REL = 'components/SourceCapture.tsx'

function transpile(src) {
  return ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
}

function loadPure(src) {
  const mod = { exports: {} }
  new Function('module', 'exports', transpile(src))(mod, mod.exports)
  return mod.exports
}

function evaluate(sources) {
  const fails = []
  const check = (cond, msg) => { if (!cond) fails.push(msg) }

  check(
    !/^\s*import\s/m.test(sources[LIB_REL]) && !/\brequire\(/.test(sources[LIB_REL]),
    'R0: lib/growth/landingSessionEligibility.ts precisa continuar pura (sem import/require)',
  )

  let mod
  try {
    mod = loadPure(sources[LIB_REL])
  } catch (e) {
    return [`R0: falha ao carregar ${LIB_REL}: ${e.message}`]
  }

  // R1: Rotas que NÃO são pouso de visitante novo retornam false
  const blocked = [
    '/admin',
    '/admin/',
    '/admin/funnel',
    '/admin/live?range=7d',
    '/ADMIN/users',
    '/widget/embed',
    '/widget/embed/',
    '/widget/embed?ref=abc',
    '/widget/embed/demo',
    '/library',
    '/library/',
    '/library?tab=videos',
    '/library/item',
  ]
  for (const p of blocked) {
    check(mod.shouldRecordLandingSession(p) === false, `R1: rota interna/embed deve ser ignorada: ${p}`)
  }

  // R2: Todas as páginas de aquisição, produto e fronteira de segmento continuam true
  const allowed = [
    '/',
    '/pricing',
    '/text-to-video-shorts',
    '/create/film',
    '/how-much-do-youtube-shorts-pay',
    '/free-ai-shorts/cartoon',
    '/vs/fliki-alternative',
    '/ai-video-generator/for/history',
    '/v/abc-123',
    '/studio',
    '/signup',
    '/widget',
    '/admin-guide',
    '/library-of-prompts',
    null,
    undefined,
  ]
  for (const p of allowed) {
    check(mod.shouldRecordLandingSession(p) === true, `R2: rota pública válida não pode ser bloqueada: ${String(p)}`)
  }

  // R3: SourceCapture.tsx importa e aplica shouldRecordLandingSession ANTES de sessionStorage.setItem e trackEvent
  const cap = sources[CAP_REL]
  check(
    /import\s*\{\s*shouldRecordLandingSession\s*\}\s*from\s*'@\/lib\/growth\/landingSessionEligibility'/.test(cap),
    'R3: SourceCapture.tsx deve importar shouldRecordLandingSession',
  )
  const guardIdx = cap.indexOf('shouldRecordLandingSession(window.location.pathname)')
  const setIdx = cap.indexOf("sessionStorage.setItem(marker, '1')")
  const evIdx = cap.indexOf("trackEvent('landing_session_started'")
  check(guardIdx > 0 && setIdx > guardIdx && evIdx > setIdx, 'R3: guarda deve rodar ANTES de sessionStorage.setItem e trackEvent')
  check(cap.includes('captureSourceOnce()') && cap.includes('captureRefOnce()') && cap.includes('paidClickCookieWrite('), 'R3: captura de UTM/ref/paidClick preservada')

  return fails
}

const base = { [LIB_REL]: read(LIB_REL), [CAP_REL]: read(CAP_REL) }
const baseFails = evaluate(base)
if (baseFails.length > 0) {
  console.error('FALHA NA FONTE REAL:\n' + baseFails.map((x) => '  ✗ ' + x).join('\n'))
  process.exit(1)
}
console.log('BASE OK · R0–R3 verdes (/admin, /widget/embed e /library fora de landing_session_started).')

function mutateOnce(rel, from, to, id) {
  const src = base[rel]
  if (!src.includes(from)) throw new Error(`Mutante ${id}: âncora não encontrada em ${rel}`)
  return { ...base, [rel]: src.replace(from, to) }
}

const MUTANTS = [
  ['M1 remove /admin da lista', () => mutateOnce(LIB_REL, "'/admin', ", '', 'M1')],
  ['M2 remove /widget/embed da lista', () => mutateOnce(LIB_REL, "'/widget/embed', ", '', 'M2')],
  ['M3 remove /library da lista', () => mutateOnce(LIB_REL, ", '/library'", '', 'M3')],
  ['M4 quebra fronteira de segmento (bloqueia /admin-guide)', () => mutateOnce(LIB_REL, "if (clean === prefix || clean.startsWith(`${prefix}/`)) return false", 'if (clean.startsWith(prefix)) return false', 'M4')],
  ['M5 remove guarda em SourceCapture.tsx', () => mutateOnce(CAP_REL, 'if (shouldRecordLandingSession(window.location.pathname) && !sessionStorage.getItem(marker)) {', 'if (!sessionStorage.getItem(marker)) {', 'M5')],
  ['M6 move sessionStorage.setItem antes da guarda', () => mutateOnce(CAP_REL, "if (shouldRecordLandingSession(window.location.pathname) && !sessionStorage.getItem(marker)) {\n        sessionStorage.setItem(marker, '1')", "sessionStorage.setItem(marker, '1')\n      if (shouldRecordLandingSession(window.location.pathname)) {", 'M6')],
]

let killed = 0
for (const [desc, make] of MUTANTS) {
  const f = evaluate(make())
  if (f.length === 0) {
    console.error(`MUTANTE SOBREVIVEU: ${desc}`)
    process.exit(1)
  }
  killed++
  console.log(`  ✓ morto (${desc}) -> ${f[0]}`)
}

console.log(`\nPASS · test-fluxo-10x-0912-2-pouso-limpo: R0–R3 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
