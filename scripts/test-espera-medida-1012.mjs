#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — ESPERA-MEDIDA-1012 (10/12/2026 · VOLTA FOCAL kineo 3d 21:34)
//
// Prova em execução real de `lib/renderWaitCopy.ts`:
//   1. Medição datada (24/12: `sampleSize: 144 >= 50`, `durationSec: 15`, `p50Min: 3.62`, `p90Min: 4.79`) e
//      derivação pura da faixa: mediana para baixo, p90 para cima.
//   2. A faixa "de X a Y" só existe com a fração medida dentro dela (`shareInRange` > 0,5). Em 10/12 essa
//      fração não existia e a frase era só um teto.
//   3. `renderWaitStageFootnoteForDuration` aplica a frase medida SOMENTE em
//      `durationSec === 15` e preserva o `fallbackFootnote` intacto para 35/60/90s
//      ou duração desconhecida.
//   4. Reprova `sampleSize < 50`, `p50FloorMin > p50Min`, `p90CeilingMin < p90Min`,
//      `p90 < p50`, `durationSec <= 0` e `measuredAt` inválido.
//   5. Zero número literal de espera no código e zero importação em superfícies
//      proibidas (descrição de YouTube, e-mails cron e SEO).
//   6. 8 mutantes reais morrem em execução.
//
// Rodar: node scripts/test-espera-medida-1012.mjs
// ════════════════════════════════════════════════════════════════════════════
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const ts = require(join(ROOT, 'node_modules', 'typescript'))

const read = (rel) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

function loadHelper(sourceCode) {
  const js = ts.transpileModule(sourceCode, {
    fileName: 'lib/renderWaitCopy.ts',
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText
  const mod = { exports: {} }
  new Function('module', 'exports', 'require', js)(mod, mod.exports, () => {
    throw new Error('lib/renderWaitCopy.ts must stay pure with zero imports')
  })
  return mod.exports
}

function collectFiles(relDir) {
  const base = join(ROOT, relDir)
  if (!existsSync(base)) return []
  const out = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry)
      const st = statSync(full)
      if (st.isDirectory()) walk(full)
      else if (/\.(ts|tsx)$/.test(entry)) out.push(full)
    }
  }
  walk(base)
  return out
}

function verifyContract(helperSrc) {
  const errs = []
  const assert = (cond, msg) => { if (!cond) errs.push(msg) }

  let mod
  try {
    mod = loadHelper(helperSrc)
  } catch (e) {
    return [`falha ao carregar helper: ${e.message}`]
  }

  const m = mod.RENDER_WAIT_MEASUREMENT
  assert(Boolean(m), 'RENDER_WAIT_MEASUREMENT ausente')
  assert(/^\d{4}-\d{2}-\d{2}$/.test(m?.measuredAt ?? ''), `measuredAt inválido: ${m?.measuredAt}`)
  assert(typeof m?.sampleSize === 'number' && m.sampleSize >= 50, `sampleSize < 50: ${m?.sampleSize}`)
  assert(m?.durationSec === 15, `durationSec medido deveria ser 15, veio ${m?.durationSec}`)
  assert(typeof m?.p50Min === 'number' && m.p50Min > 0, `p50Min inválido: ${m?.p50Min}`)
  assert(typeof m?.p90Min === 'number' && m.p90Min >= m.p50Min, `p90Min inválido: ${m?.p90Min}`)

  let bounds
  try {
    bounds = mod.deriveRenderWaitBounds(m)
  } catch (e) {
    errs.push(`deriveRenderWaitBounds lançou na medição válida: ${e.message}`)
  }

  if (bounds) {
    assert(bounds.p50FloorMin <= m.p50Min, `p50FloorMin (${bounds.p50FloorMin}) > p50Min (${m.p50Min})`)
    assert(bounds.p90CeilingMin >= m.p90Min, `p90CeilingMin (${bounds.p90CeilingMin}) < p90Min (${m.p90Min})`)
    assert(bounds.p50FloorMin === 3 && bounds.p90CeilingMin === 5, `faixa esperada 3 a 5, veio ${bounds.p50FloorMin} a ${bounds.p90CeilingMin}`)
    assert(m.shareInRange > 0.5, `a maioria dos filmes precisa cair na faixa: ${m.shareInRange}`)
  }

  // Derivação dinâmica: mudar medição muda a frase (prova zero número digitado)
  try {
    const lead = mod.renderWaitLeadSentence(m)
    assert(
      lead === 'Usually ready in 3–5 minutes.',
      `frase inesperada: ${lead}`,
    )

    const synthetic = { ...m, sampleSize: 80, durationSec: 35, p50Min: 5.1, p90Min: 9.2 }
    const leadSynth = mod.renderWaitLeadSentence(synthetic)
    assert(
      leadSynth === 'Usually ready in 5–10 minutes.',
      `frase não derivou da medição sintética: ${leadSynth}`,
    )

    const foot = mod.renderWaitStageFootnote(m)
    assert(
      foot.startsWith('Usually ready in 3–5 minutes.'),
      `footnote não usa lead derivada: ${foot}`,
    )
    assert(foot.includes('email you the link'), 'footnote perdeu o aviso de e-mail como plano B')

    // Escopo de encaixe por duração: só 15 s recebe a frase medida; 35/60/90/null mantêm fallback
    const fallback = 'Usually ready in 5–10 minutes. Stay on this page.'
    assert(
      mod.renderWaitStageFootnoteForDuration(15, fallback, m) === foot,
      'durationSec=15 deveria receber a frase medida',
    )
    for (const otherDur of [35, 60, 90, null, undefined]) {
      const got = mod.renderWaitStageFootnoteForDuration(otherDur, fallback, m)
      assert(got === fallback, `durationSec=${String(otherDur)} deveria preservar fallback, veio: ${got}`)
    }
  } catch (e) {
    errs.push(`função de frase lançou: ${e.message}`)
  }

  // Negativos obrigatórios
  const expectThrows = (label, fn) => {
    let threw = false
    try { fn() } catch { threw = true }
    assert(threw, `deveria reprovar: ${label}`)
  }
  expectThrows('sampleSize < 50 (49)', () => mod.deriveRenderWaitBounds({ ...m, sampleSize: 49 }))
  expectThrows('p90Min < p50Min', () => mod.deriveRenderWaitBounds({ ...m, p50Min: 5, p90Min: 4 }))
  expectThrows('measuredAt inválido', () => mod.deriveRenderWaitBounds({ ...m, measuredAt: 'sem-data' }))
  for (const parte of [0, 0.5, 1.2, undefined, NaN]) expectThrows(`faixa sem maioria medida (${parte})`, () => mod.deriveRenderWaitBounds({ ...m, shareInRange: parte }))
  expectThrows('durationSec <= 0', () => mod.deriveRenderWaitBounds({ ...m, durationSec: 0 }))

  // Proibir número literal de espera em código (fora dos campos numéricos da medição)
  const codeOnly = stripComments(helperSrc)
  assert(
    !/\b\d+\s*(?:to|-|–)\s*\d+\s*min/i.test(codeOnly),
    'faixa literal de espera encontrada no código de lib/renderWaitCopy.ts',
  )
  assert(
    !/under\s+\d+\s+min/i.test(codeOnly),
    'teto literal "under N min" encontrado no código de lib/renderWaitCopy.ts',
  )
  assert(
    !/~\s*\d+\s*min/i.test(codeOnly),
    'estimativa literal ~N min encontrada no código de lib/renderWaitCopy.ts',
  )

  // Superfícies proibidas (YouTube description, e-mails, SEO) não podem importar renderWaitCopy
  const forbiddenFiles = [
    join(ROOT, 'lib/videoDescription.ts'),
    ...collectFiles('app/api/cron'),
    ...collectFiles('lib/seo'),
  ].filter((f) => existsSync(f))

  for (const file of forbiddenFiles) {
    const content = readFileSync(file, 'utf8')
    if (/renderWaitCopy|renderWaitLeadSentence|renderWaitStageFootnote/.test(content)) {
      errs.push(`superfície proibida importou renderWaitCopy: ${file}`)
    }
  }

  return errs
}

const src = read('lib/renderWaitCopy.ts')
const baseErrs = verifyContract(src)
if (baseErrs.length) {
  console.error('✗ CONTRATO FALHOU:')
  for (const e of baseErrs) console.error('  -', e)
  process.exit(1)
}
console.log('✓ Contrato real de lib/renderWaitCopy.ts passou (faixa medida de 3 a 5 min para 15 s + fallback outras durações + negativos + escopo)')

const MUTANTS = [
  {
    name: 'M1: sampleSize abaixo de 50 (49) aceito na medição',
    from: 'sampleSize: 144,',
    to: 'sampleSize: 49,',
  },
  {
    name: 'M2: remove guarda RENDER_WAIT_MIN_SAMPLE_SIZE (< 50 passa)',
    from: 'm.sampleSize < RENDER_WAIT_MIN_SAMPLE_SIZE',
    to: 'm.sampleSize < 1',
  },
  {
    name: 'M3: arredonda p50FloorMin para cima (p50FloorMin > p50Min)',
    from: 'const p50FloorMin = Math.max(1, Math.floor(m.p50Min))',
    to: 'const p50FloorMin = Math.max(1, Math.ceil(m.p50Min))',
  },
  {
    name: 'M4: arredonda p90CeilingMin para baixo (p90CeilingMin < p90Min)',
    from: 'const p90CeilingMin = Math.ceil(m.p90Min)',
    to: 'const p90CeilingMin = Math.floor(m.p90Min)',
  },
  {
    name: 'M5: volta para a faixa velha digitada',
    from: 'return `Usually ready in ${p50FloorMin}–${p90CeilingMin} minutes.`',
    to: "return 'Most films are ready in about 4 to 8 minutes.'",
  },
  {
    name: 'M6: digita a faixa certa em vez de derivar da medição',
    from: 'return `Usually ready in ${p50FloorMin}–${p90CeilingMin} minutes.`',
    to: "return 'Usually ready in 3–5 minutes.'",
  },
  {
    name: 'M7: aplica frase de 15 s em durações não medidas (35/60/90s)',
    from: 'if (requestedDurationSec !== durationSec) return fallbackFootnote',
    to: 'if (false) return fallbackFootnote',
  },
  {
    name: 'M9: aceita faixa sem a maioria dos filmes dentro',
    from: 'if (!(m.shareInRange > RENDER_WAIT_MIN_SHARE_IN_RANGE && m.shareInRange <= 1)) {',
    to: 'if (false) {',
  },
  {
    name: 'M8: remove validação de data ISO measuredAt',
    from: "if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(m.measuredAt)) {",
    to: 'if (false) {',
  },
]

let killed = 0
for (const m of MUTANTS) {
  if (!src.includes(m.from)) { console.error('✗ Mutante não ancorou:', m.name); process.exit(1) }
  const errs = verifyContract(src.replace(m.from, m.to))
  if (errs.length === 0) { console.error('✗ Mutante SOBREVIVEU:', m.name); process.exit(1) }
  killed += 1
  console.log(`✓ Mutante morto (${killed}/${MUTANTS.length}): ${m.name} -> ${errs[0]}`)
}

console.log(`\nPASS · ESPERA-MEDIDA-1012 (${killed}/${MUTANTS.length} mutantes mortos)`)
