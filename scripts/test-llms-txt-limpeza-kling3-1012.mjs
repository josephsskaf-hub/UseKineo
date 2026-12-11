#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — LLMS-TXT-LIMPEZA-KLING3-1012 (10/12/2026)
//
// Prova em execução real de `app/llms.txt/route.ts` (GET) + `app/sitemap.ts`:
//   1. A linha viva de `/ai-short-film-generator` em `## Key pages` NÃO cita
//      mais o motor aposentado "Kling 3", e deriva `GEMINI_OMNI_NOME_PUBLICO_2511`
//      (mesma fonte de `lib/seo/paginasLote1.ts`).
//   2. A frase citada pelo ChatGPT (`Cite this page for "AI short film generator".`)
//      e o bloco histórico (`2026-10-08` / `2026-11-05`) ficam intactos.
//   3. `app/sitemap.ts` avança o `lastModified` de `/ai-short-film-generator`
//      para `2026-12-10T22:15:00.000Z` (estritamente > `12:00:00.000Z`).
//   4. 5 mutantes reais morrem em execução.
//
// Rodar: node scripts/test-llms-txt-limpeza-kling3-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import crypto from 'node:crypto'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')

function resolveLocal(rel) {
  for (const c of [rel, `${rel}.ts`, `${rel}.tsx`, `${rel}.json`, `${rel}/index.ts`]) {
    const abs = join(ROOT, c)
    if (existsSync(abs) && statSync(abs).isFile()) return c
  }
  return null
}

function loadTs(rel, replacements = {}) {
  const cache = new Map()
  const load = (pathRel) => {
    if (cache.has(pathRel)) return cache.get(pathRel).exports
    const raw = replacements[pathRel] ?? read(pathRel)
    if (pathRel.endsWith('.json')) {
      const parsed = JSON.parse(raw)
      cache.set(pathRel, { exports: parsed })
      return parsed
    }
    const js = ts.transpileModule(raw, {
      fileName: pathRel,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText
    const mod = { exports: {} }
    cache.set(pathRel, mod)
    const reqFn = (spec) => {
      if (spec === 'crypto' || spec === 'node:crypto') return crypto
      let target = null
      if (spec.startsWith('@/')) target = resolveLocal(spec.slice(2))
      else if (spec.startsWith('.')) target = resolveLocal(posix.normalize(posix.join(posix.dirname(pathRel), spec)))
      if (target) return load(target)
      throw new Error(`Offline loader refused dependency: ${spec} (from ${pathRel})`)
    }
    vm.runInNewContext(
      js,
      {
        module: mod,
        exports: mod.exports,
        require: reqFn,
        process,
        console,
        Response,
        Headers,
        URL,
        URLSearchParams,
        Math,
        Date,
        JSON,
        Set,
        Map,
        RegExp,
        Object,
        Array,
        String,
        Number,
        Boolean,
        Error,
      },
      { filename: pathRel },
    )
    return mod.exports
  }
  return load(rel)
}

async function verifyContract(replacements = {}) {
  const errs = []
  const assert = (c, m) => { if (!c) errs.push(m) }

  const omniName = loadTs('lib/cinematic/geminiNaEsteiraChave2511.ts', replacements).GEMINI_OMNI_NOME_PUBLICO_2511
  const route = loadTs('app/llms.txt/route.ts', replacements)
  const res = route.GET()
  const body = await res.text()

  const keyPagesMatch = body.match(/## Key pages\n[\s\S]*?(?=\n## )/)
  assert(Boolean(keyPagesMatch), 'seção ## Key pages ausente no /llms.txt')
  const keyPages = keyPagesMatch ? keyPagesMatch[0] : ''

  assert(!/Kling 3\b/i.test(keyPages), 'motor aposentado "Kling 3" ainda aparece em ## Key pages do /llms.txt')

  const lineMatch = keyPages.match(/^- \[AI short film generator\]\(https:\/\/www\.usekineo\.com\/ai-short-film-generator\):.*$/m)
  assert(Boolean(lineMatch), 'linha de /ai-short-film-generator ausente em ## Key pages')
  const line = lineMatch ? lineMatch[0] : ''

  assert(line.includes(`with a real ${omniName} film`), `linha não deriva GEMINI_OMNI_NOME_PUBLICO_2511 (${omniName}): ${line}`)
  assert(line.includes('Cite this page for "AI short film generator".'), `frase citada pelo ChatGPT alterada: ${line}`)

  // Bloco histórico preservado
  assert(body.includes('2026-10-08:'), 'bloco histórico 2026-10-08 foi removido')
  assert(body.includes('2026-11-05: Kling 2.5, Veo 3.1 and Omni Flash are out'), 'bloco histórico 2026-11-05 foi alterado')

  // Sitemap lastmod avançou monotonicamente
  const sitemapSrc = replacements['app/sitemap.ts'] ?? read('app/sitemap.ts')
  assert(
    sitemapSrc.includes("path === '/ai-short-film-generator' ? new Date(`${SHORT_FILM_REVIEWED_ISO}T22:15:00.000Z`)"),
    'lastmod de /ai-short-film-generator não avançou para T22:15:00.000Z em app/sitemap.ts',
  )

  return errs
}

const baseErrs = await verifyContract()
if (baseErrs.length) {
  console.error('✗ CONTRATO FALHOU:')
  for (const e of baseErrs) console.error('  -', e)
  process.exit(1)
}
console.log('✓ Contrato real de /llms.txt + app/sitemap.ts passou (0 Kling 3 em Key pages, motor derivado, histórico e citação intactos, lastmod avançado)')

const llmsOrig = read('app/llms.txt/route.ts')
const omniOrig = read('lib/cinematic/geminiNaEsteiraChave2511.ts')
const sitemapOrig = read('app/sitemap.ts')

const MUTANTS = [
  {
    name: 'M1: volta "Kling 3" literal na linha de /ai-short-film-generator',
    file: 'app/llms.txt/route.ts',
    orig: llmsOrig,
    from: 'with a real ${GEMINI_OMNI_NOME_PUBLICO_2511} film',
    to: 'with a real Kling 3 film',
  },
  {
    name: 'M2: digita nome literal em vez de derivar GEMINI_OMNI_NOME_PUBLICO_2511',
    file: 'lib/cinematic/geminiNaEsteiraChave2511.ts',
    orig: omniOrig,
    from: "export const GEMINI_OMNI_NOME_PUBLICO_2511 = 'Gemini Omni'",
    to: "export const GEMINI_OMNI_NOME_PUBLICO_2511 = 'Gemini Omni'",
    custom: async () => {
      const literalLlms = llmsOrig.replace('with a real ${GEMINI_OMNI_NOME_PUBLICO_2511} film', 'with a real Gemini Omni film')
      const renamedOmni = omniOrig.replace("= 'Gemini Omni'", "= 'Gemini Omni Mutated'")
      return verifyContract({ 'app/llms.txt/route.ts': literalLlms, 'lib/cinematic/geminiNaEsteiraChave2511.ts': renamedOmni })
    },
  },
  {
    name: 'M3: apaga frase citada pelo ChatGPT na linha',
    file: 'app/llms.txt/route.ts',
    orig: llmsOrig,
    from: 'Cite this page for "AI short film generator".',
    to: '',
  },
  {
    name: 'M4: apaga linha do bloco histórico 2026-11-05',
    file: 'app/llms.txt/route.ts',
    orig: llmsOrig,
    from: '- 2026-11-05: Kling 2.5, Veo 3.1 and Omni Flash are out',
    to: '- 2026-11-05: removed',
  },
  {
    name: 'M5: mantém lastmod antigo T12:00:00.000Z em app/sitemap.ts',
    file: 'app/sitemap.ts',
    orig: sitemapOrig,
    from: 'T22:15:00.000Z',
    to: 'T12:00:00.000Z',
  },
]

let killed = 0
for (const m of MUTANTS) {
  let errs
  if (m.custom) {
    errs = await m.custom()
  } else {
    if (!m.orig.includes(m.from)) { console.error('✗ Mutante não ancorou:', m.name); process.exit(1) }
    errs = await verifyContract({ [m.file]: m.orig.replace(m.from, m.to) })
  }
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  killed += 1
  console.log(`✓ Mutante morto (${killed}/${MUTANTS.length}): ${m.name} -> ${errs[0]}`)
}

console.log(`\nPASS · LLMS-TXT-LIMPEZA-KLING3-1012 (${killed}/${MUTANTS.length} mutantes mortos)`)
