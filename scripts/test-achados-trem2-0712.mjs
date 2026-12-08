// Guardião offline — MAIN-NOVA-TREM-2-0712 achado (b): /free-ai-shorts-generator usa rótulo real do motor de teste
// (Gemini Omni Flash 1.2 via lib/freeFilmEngine + lib/engineLabel, zero "Seedance when eligible"), preserva frase citada
// e segue o rollback da chave GEMINI_NA_ESTEIRA_2511. 3/3 mutantes CRLF-safe.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import ts from 'typescript'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.env.KINEO_REVERSE_TRIAL_ENABLED = 'true'
const require = createRequire(path.join(ROOT, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

const PAGE_REL = 'app/free-ai-shorts-generator/page.tsx'
const GEMINI_KEY_REL = 'lib/cinematic/geminiNaEsteiraChave2511.ts'
const plain = ({ children }) => React.createElement('div', null, children)

function readNorm(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
}

function createLoader(replacements = {}) {
  const absMap = new Map(Object.entries(replacements).map(([k, v]) => [path.resolve(ROOT, k), v]))
  const cache = new Map()
  const resolver = (fromFile, spec) => {
    const base = spec.startsWith('@/') ? path.join(ROOT, spec.slice(2)) : path.resolve(path.dirname(fromFile), spec)
    for (const c of [base, base + '.ts', base + '.tsx', base + '.json', path.join(base, 'index.ts')]) {
      if (fs.existsSync(c) && fs.statSync(c).isFile()) return c
    }
    throw new Error(`Cannot resolve ${spec} from ${fromFile}`)
  }
  const execFile = (absFile) => {
    absFile = path.resolve(absFile)
    if (cache.has(absFile)) return cache.get(absFile).exports
    const mod = { exports: {} }
    cache.set(absFile, mod)
    if (absFile.endsWith('.json')) {
      mod.exports = JSON.parse(fs.readFileSync(absFile, 'utf8'))
      return mod.exports
    }
    const src = absMap.has(absFile) ? absMap.get(absFile) : fs.readFileSync(absFile, 'utf8').replace(/\r\n/g, '\n')
    const js = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    }).outputText
    const req = (m) => {
      if (m.endsWith('.css')) return {}
      if (m === 'react') return { ...React, cache: (fn) => fn }
      if (m === 'react/jsx-runtime' || m === 'react-dom/server') return require(m)
      if (m === 'next/headers') return { headers: () => new Map() }
      if (m === 'next/link') {
        return { __esModule: true, default: ({ href, children, ...rest }) => React.createElement('a', { href: String(href), ...rest }, children) }
      }
      if (m === '@/components/Footer' || m === '@/components/ExitIntentOffer' || m === '@/components/AffiliateLandingContext' || m === '@/components/PaidSeedanceBridge' || m === '@/components/BuyCreatorCta' || m === '@/components/SiteSettingsMenu' || m === '@/components/NavUgcAdsLink') {
        return { __esModule: true, default: () => null }
      }
      if (m === '@/components/OrganicCtaLink') {
        return { __esModule: true, default: ({ href, children, className, style }) => React.createElement('a', { href, className, style }, children) }
      }
      if (m === '@/components/seo/PaginaClara') {
        return { PaginaClaraTopo: plain, PaginaClaraCards: plain, PaginaClaraVitrine: plain }
      }
      if (m === '@/components/seo/CitationFilmExperiment') {
        return { __esModule: true, default: plain, CitationFilmSlot: plain }
      }
      if (m === '@/app/text-to-video-shorts/TextToVideoIntentForm' || m === '@/app/youtube-shorts-from-topic/TopicGeneratorForm') {
        return { __esModule: true, default: plain }
      }
      if (m.startsWith('@/') || m.startsWith('.')) return execFile(resolver(absFile, m))
      return require(m)
    }
    new Function('require', 'module', 'exports', js)(req, mod, mod.exports)
    return mod.exports
  }
  return execFile
}

async function renderHtml(replacements = {}) {
  const load = createLoader(replacements)
  const Page = load(path.join(ROOT, PAGE_REL)).default
  const el = await Page({ searchParams: {} })
  return renderToStaticMarkup(el)
}

async function verify(replacements = {}) {
  const pageSrc = replacements[PAGE_REL] ?? readNorm(PAGE_REL)
  assert.ok(!pageSrc.includes('Seedance when eligible'), 'R1: "Seedance when eligible" não pode existir na página')
  assert.ok(pageSrc.includes("from '@/lib/engineLabel'"), 'R1: deve importar lib/engineLabel')
  const html = await renderHtml(replacements)
  assert.ok(
    html.includes('Type one idea and Kineo generates a ready-to-post vertical Short: script, AI voiceover, visuals, captions, and MP4 export.'),
    'R2: frase citada deve permanecer intacta',
  )
  assert.ok(html.includes('Gemini Omni Flash 1.2 when eligible.'), 'R2: deve anunciar Gemini Omni Flash 1.2 no filme de teste')
  assert.ok(!html.includes('Seedance when eligible'), 'R2: HTML não pode conter Seedance when eligible')

  // R3: rollback da chave do Gemini cai para FREE_FILM_ENGINE_NAME sem Gemini
  const gemOff = readNorm(GEMINI_KEY_REL).replace("= 'public'", "= 'off'")
  const htmlOff = await renderHtml({ ...replacements, [GEMINI_KEY_REL]: gemOff })
  assert.ok(!htmlOff.includes('Gemini Omni Flash 1.2 when eligible.'), 'R3: rollback da chave deve tirar Gemini do rótulo')
  assert.ok(htmlOff.includes('Kling 4.0 / MiniMax H3 Turbo when eligible.'), 'R3: rollback deve cair para o motor real de reserva')
}

function sub(rel, a, b) {
  const s = readNorm(rel)
  assert.ok(s.includes(a), `âncora ausente em ${rel}: ${a}`)
  return { [rel]: s.replace(a, b) }
}

await verify()
console.log('ok   R1-R3: /free-ai-shorts-generator anuncia Gemini Omni Flash 1.2 (derivado de engineLabel/freeFilmEngine), preserva frase citada e respeita rollback')

const MUTANTS = [
  ['M1 volta Seedance when eligible', () => sub(PAGE_REL, '${TRIAL_LEAD_ENGINE_LABEL} when eligible.', 'Seedance when eligible.')],
  ['M2 apaga frase citada', () => sub(PAGE_REL, 'Type one idea and Kineo generates a ready-to-post vertical Short:', 'Make a quick video:')],
  ['M3 fixa Gemini ignorando chave de rollback', () => sub(PAGE_REL, 'FREE_FILM_TRIES_GEMINI', 'true')],
]

let killed = 0
for (const [name, fn] of MUTANTS) {
  let failed = false
  try {
    await verify(fn())
  } catch {
    failed = true
  }
  if (!failed) throw new Error(`mutante sobreviveu: ${name}`)
  killed += 1
}
console.log(`ok   R4: ${killed}/${MUTANTS.length} mutantes reprovados`)
console.log('PASS (MAIN-NOVA-TREM-2-0712 achado b · /free-ai-shorts-generator rótulo real do motor de teste)')
