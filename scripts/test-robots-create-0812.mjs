#!/usr/bin/env node
// KINEO-GOOGLE-ROBOTS-CREATE-0812 — guardião executável com mutantes (Faixa 2).
// Valida app/robots.ts e o noindex das rotas /create/* sem rede, banco ou .env:
//   R1. /create/film (e /create/clip, /create/cartoon, /create/ads, /create/image) em Allow;
//       '/create' puro fora de Disallow.
//   R2. Leituras públicas que montam a tela em Allow (/api/geo, /api/kling4-paid/availability,
//       /api/kling4-trial/availability, /api/stats/public, /api/facts) vencendo Disallow: /api/
//       pela regra do prefixo mais longo (RFC 9309 / Googlebot).
//   R3. /api/admin, /api/stripe/checkout, /api/events, /studio/create e /admin seguem bloqueados.
//   R4. Páginas /create/* declaram robots: { index: false, follow: false } (fora do índice sem bloquear o robô).
//   R5. 7 mutantes em memória (âncora única + prova de aplicação) — todos têm de ficar vermelhos.
// Rodar: node scripts/test-robots-create-0812.mjs

import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const nodeRequire = createRequire(join(ROOT, 'package.json'))
const ts = nodeRequire('typescript')

const ROBOTS_REL = 'app/robots.ts'
const CREATE_TAB_REL = 'app/create/[tab]/page.tsx'
const CREATE_IMAGE_REL = 'app/create/image/page.tsx'
const CREATE_ROOT_REL = 'app/(dashboard)/create/page.tsx'

const disk = new Map()
const readSrc = (rel) => {
  if (!disk.has(rel)) disk.set(rel, readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n'))
  return disk.get(rel)
}

function resolveFile(rel) {
  for (const cand of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}/index.ts`]) {
    const abs = join(ROOT, cand)
    if (existsSync(abs) && statSync(abs).isFile()) return cand
  }
  return null
}

function loadModule(entry, overrides = {}) {
  const cache = new Map()
  const load = (rel) => {
    if (cache.has(rel)) return cache.get(rel).exports
    const src = overrides[rel] ?? readSrc(rel)
    const out = ts.transpileModule(src, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
      fileName: rel,
    }).outputText
    const mod = { exports: {} }
    cache.set(rel, mod)
    const req = (spec) => {
      let target = null
      if (spec.startsWith('@/')) target = resolveFile(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveFile(posix.normalize(posix.join(posix.dirname(rel), spec)))
      if (target) return load(target)
      return nodeRequire(spec)
    }
    new Function('require', 'module', 'exports', out)(req, mod, mod.exports)
    return mod.exports
  }
  return load(entry)
}

/** Avaliador RFC 9309 / Googlebot: vence a regra de prefixo mais longo; empate favorece Allow. */
function isPathAllowed(group, rawPath) {
  const allowList = [].concat(group.allow ?? [])
  const disallowList = [].concat(group.disallow ?? [])
  let bestAllow = -1
  let bestDisallow = -1
  for (const rule of allowList) {
    if (rule && rawPath.startsWith(rule) && rule.length > bestAllow) bestAllow = rule.length
  }
  for (const rule of disallowList) {
    if (rule && rawPath.startsWith(rule) && rule.length > bestDisallow) bestDisallow = rule.length
  }
  if (bestDisallow === -1) return true
  return bestAllow >= bestDisallow
}

function runSuite(overrides = {}) {
  const failures = []
  const check = (cond, label) => { if (!cond) failures.push(label) }

  const robotsMod = loadModule(ROBOTS_REL, overrides)
  const doc = robotsMod.default()
  const rules = Array.isArray(doc.rules) ? doc.rules : [doc.rules]
  check(rules.length === 3, `R1: esperado 3 grupos em robots.ts, veio ${rules.length}`)

  const requiredAllow = [
    '/',
    '/llms.txt',
    '/create/film',
    '/create/clip',
    '/create/cartoon',
    '/create/ads',
    '/create/image',
    '/api/facts',
    '/api/geo',
    '/api/kling4-paid/availability',
    '/api/kling4-trial/availability',
    '/api/stats/public',
  ]
  const mustBeAllowedUrls = [
    '/',
    '/llms.txt',
    '/create/film',
    '/create/film?_rsc=12345',
    '/create/clip',
    '/create/cartoon',
    '/create/ads',
    '/create/image',
    '/api/facts',
    '/api/geo',
    '/api/kling4-paid/availability',
    '/api/kling4-trial/availability',
    '/api/stats/public',
  ]
  const mustBeBlockedUrls = [
    '/api/admin',
    '/api/admin/film-monitor',
    '/api/stripe/checkout',
    '/api/events',
    '/api/consent',
    '/studio/create',
    '/studio/create?prompt=hello',
    '/admin',
    '/checkout/success',
    '/generate',
    '/history',
    '/revive/sample',
    '/v2',
  ]

  for (const group of rules) {
    const ua = Array.isArray(group.userAgent) ? group.userAgent.join(',') : String(group.userAgent)
    const allow = [].concat(group.allow ?? [])
    const disallow = [].concat(group.disallow ?? [])

    check(!disallow.includes('/create') && !disallow.includes('/create/'), `R1(${ua}): Disallow não pode conter /create puro`)
    check(disallow.includes('/api/'), `R3(${ua}): Disallow deve manter /api/`)
    check(disallow.includes('/studio/create'), `R3(${ua}): Disallow deve manter /studio/create`)

    for (const a of requiredAllow) {
      check(allow.includes(a), `R1/R2(${ua}): Allow deve incluir ${a}`)
    }
    for (const url of mustBeAllowedUrls) {
      check(isPathAllowed(group, url), `R1/R2(${ua}): URL deve ficar liberada pelo RFC 9309 -> ${url}`)
    }
    for (const url of mustBeBlockedUrls) {
      check(!isPathAllowed(group, url), `R3(${ua}): URL deve seguir bloqueada pelo RFC 9309 -> ${url}`)
    }
  }

  // R4. noindex nas páginas públicas /create/* (fora do índice via metadata, nunca via robots.txt)
  // e /create raiz redireciona visitante sem renderizar página indexável
  for (const rel of [CREATE_TAB_REL, CREATE_IMAGE_REL]) {
    const src = overrides[rel] ?? readSrc(rel)
    check(/robots:\s*\{\s*index:\s*false\b/.test(src), `R4(${rel}): deve declarar robots.index = false (noindex)`)
  }
  const rootCreateSrc = overrides[CREATE_ROOT_REL] ?? readSrc(CREATE_ROOT_REL)
  check(rootCreateSrc.includes("redirect('/create/film')"), `R4(${CREATE_ROOT_REL}): /create raiz deve redirecionar para /create/film`)

  return failures
}

const baseFailures = runSuite()
if (baseFailures.length > 0) {
  console.error('FALHA NA SUITE BASE:')
  for (const f of baseFailures) console.error('  ✗', f)
  process.exit(1)
}
console.log('BASE OK · todas as asserções R1–R4 verdes.')

function mutateOnce(rel, target, replacement, label) {
  const src = readSrc(rel)
  const parts = src.split(target)
  if (parts.length !== 2) {
    throw new Error(`Âncora do mutante ${label} não é única em ${rel} (ocorrências=${parts.length - 1})`)
  }
  const mutated = parts.join(replacement)
  if (mutated === src) throw new Error(`Mutante ${label} não alterou ${rel}`)
  return { [rel]: mutated }
}

const MUTANTS = [
  {
    id: 'M1',
    desc: 'reintroduz /create no DISALLOW',
    overrides: () => mutateOnce(
      ROBOTS_REL,
      // KINEO-GOOGLE-CRAWL-HYGIENE-1012: o DISALLOW ganhou '/signup?' e '/login?' no fim; a âncora fica só no trecho que o mutante troca.
      "const DISALLOW = ['/api/', '/generate', '/history', '/checkout/', '/admin', '/v2', '/revive', '/studio/create'",
      "const DISALLOW = ['/api/', '/generate', '/history', '/checkout/', '/admin', '/v2', '/create', '/revive', '/studio/create'",
      'M1',
    ),
  },
  {
    id: 'M2',
    desc: 'remove /create/film do ALLOW',
    overrides: () => mutateOnce(ROBOTS_REL, "  '/create/film',\n", '', 'M2'),
  },
  {
    id: 'M3',
    desc: 'remove /api/geo do ALLOW (volta a ficar bloqueado por /api/)',
    overrides: () => mutateOnce(ROBOTS_REL, "  '/api/geo',\n", '', 'M3'),
  },
  {
    id: 'M4',
    desc: 'remove /api/kling4-paid/availability do ALLOW',
    overrides: () => mutateOnce(ROBOTS_REL, "  '/api/kling4-paid/availability',\n", '', 'M4'),
  },
  {
    id: 'M5',
    desc: 'remove /api/ do DISALLOW (libera /api/admin)',
    overrides: () => mutateOnce(ROBOTS_REL, "const DISALLOW = ['/api/', ", "const DISALLOW = [", 'M5'),
  },
  {
    id: 'M6',
    desc: 'remove /studio/create do DISALLOW',
    overrides: () => mutateOnce(ROBOTS_REL, ", '/studio/create', '/signup?'", ", '/signup?'", 'M6'),
  },
  {
    id: 'M7',
    desc: 'remove noindex de app/create/[tab]/page.tsx',
    overrides: () => mutateOnce(
      CREATE_TAB_REL,
      "export const metadata: Metadata = { title: { absolute: 'Create | Kineo' }, robots: { index: false, follow: false } }",
      "export const metadata: Metadata = { title: { absolute: 'Create | Kineo' } }",
      'M7',
    ),
  },
]

let killed = 0
for (const m of MUTANTS) {
  const f = runSuite(m.overrides())
  if (f.length === 0) {
    console.error(`MUTANTE SOBREVIVEU: ${m.id} (${m.desc})`)
    process.exit(1)
  }
  killed++
  console.log(`  ✓ ${m.id} morto (${m.desc}) -> ${f[0]}`)
}

console.log(`\nPASS · test-robots-create-0812: R1–R4 OK · ${killed}/${MUTANTS.length} mutantes mortos.`)
