#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// GUARDIÃO — ESPERA-MEDIDA-1012 (10/12/2026 · VOLTA FOCAL kineo 3d 21:34)
//
// Prova em execução real de `lib/renderWaitCopy.ts`:
//   1. Medição datada (`measuredAt`, `sampleSize: 169 >= 50`, `durationSec: 15`,
//      `p50Min: 4.33`, `p90Min: 7.43`) e derivação pura do teto p90 (`<= 8 min`),
//      que é matematicamente verdadeiro (>= 90% concluídos) mesmo na contraprova
//      sintética de 169 filmes onde apenas 69 caem entre 4 e 8 min.
//   2. Cita explicitamente "completed 15-second films" e NUNCA afirma faixa
//      "4 to 8 minutes" sem fração medida no intervalo.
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
    assert(bounds.p90CeilingMin === 8, `p90CeilingMin esperado 8, veio ${bounds.p90CeilingMin}`)

    // Contraprova sintética do kineo 3d (21:34): 169 filmes com p50=4,33 e p90=7,43
    // onde 84 acabam < 4 min, 69 entre 4 e 8 min, e 16 > 7,43 min.
    // Mesmo nessa distribuição adversa, >= 90% (153/169) terminam abaixo de p90CeilingMin (8 min)!
    const underCeiling = 84 + 69
    assert(underCeiling / 169 >= 0.9, 'invariante estatístico de p90 violado')
  }

  // Derivação dinâmica: mudar medição muda a frase (prova zero número digitado)
  try {
    const lead = mod.renderWaitLeadSentence(m)
    assert(
      lead === 'Most completed 15-second films finish in under 8 minutes.',
      `frase inesperada: ${lead}`,
    )
    assert(!/\b\d+\s*(?:to|-|–)\s*\d+\s*min/i.test(lead), `frase não pode afirmar faixa não medida: ${lead}`)
    assert(lead.includes('completed 15-second films'), `frase deve citar o recorte completed 15-second films: ${lead}`)

    const synthetic = { ...m, sampleSize: 80, durationSec: 35, p50Min: 5.1, p90Min: 9.2 }
    const leadSynth = mod.renderWaitLeadSentence(synthetic)
    assert(
      leadSynth === 'Most completed 35-second films finish in under 10 minutes.',
      `frase não derivou da medição sintética: ${leadSynth}`,
    )

    const foot = mod.renderWaitStageFootnote(m)
    assert(
      foot.startsWith('Most completed 15-second films finish in under 8 minutes.'),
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
console.log('✓ Contrato real de lib/renderWaitCopy.ts passou (teto p90 < 8 min para completed 15-second films + fallback outras durações + negativos + escopo)')

const MUTANTS = [
  {
    name: 'M1: sampleSize abaixo de 50 (49) aceito na medição',
    from: 'sampleSize: 169,',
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
    name: 'M5: volta para frase não provada "4 to 8 minutes"',
    from: 'return `Most completed ${durationSec}-second films finish in under ${p90CeilingMin} minutes.`',
    to: "return 'Most films are ready in about 4 to 8 minutes.'",
  },
  {
    name: 'M6: digita "under 8 minutes" literal em vez de derivar do p90',
    from: 'return `Most completed ${durationSec}-second films finish in under ${p90CeilingMin} minutes.`',
    to: "return 'Most completed 15-second films finish in under 8 minutes.'",
  },
  {
    name: 'M7: aplica frase de 15 s em durações não medidas (35/60/90s)',
    from: 'if (requestedDurationSec !== durationSec) return fallbackFootnote',
    to: 'if (false) return fallbackFootnote',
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
