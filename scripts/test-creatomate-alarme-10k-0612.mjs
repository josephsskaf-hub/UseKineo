/**
 * Guardião offline — CREATOMATE-ALARME-10K-0612 (CEO 06/12 12:26, Faixa 1)
 *
 * Prova por execução real de `readQuota` e `cycleStart` (`lib/creatomateQuota.ts`):
 *  1. Default `DEFAULT_PLAN_CREDITS === 10_000` (Growth 10K agendado para 10/12) e `DEFAULT_CYCLE_DAY === 10`.
 *  2. Com ~6.204 s (ciclo 10/11→06/12, ~3.443 cr estimados; painel real 3.111 cr), `percentUsed` fica < 70% (0 alarme falso).
 *  3. Ao cruzar 7.000 cr (~12.700 s @ 1080×1920@24 × 1,115), `percentUsed >= 70%` (alarme de 70% arma a tempo).
 *  4. `KINEO_CREATOMATE_PLAN_CREDITS` no ambiente continua prevalecendo sobre o default (`10_000`) quando definida.
 *  5. Nenhuma atribuição fixa `KINEO_CREATOMATE_PLAN_CREDITS=` existe no repositório.
 *  6. 6 mutantes adversariais mortos (voltar para `30_000`, ignorar env, perder limiar 70%, mudar dia de virada, etc.).
 */

import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import vm from 'node:vm'

const require = createRequire(import.meta.url)
const ts = require('typescript')

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const QUOTA_PATH = join(ROOT, 'lib', 'creatomateQuota.ts')
const PROFILE_PATH = join(ROOT, 'lib', 'renderProfile.ts')
const ASPECT_PATH = join(ROOT, 'lib', 'aspect.ts')

const quotaSrc = readFileSync(QUOTA_PATH, 'utf8')
const profileSrc = readFileSync(PROFILE_PATH, 'utf8')
const aspectSrc = readFileSync(ASPECT_PATH, 'utf8')

function compileCjs(src, filename, deps) {
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: filename,
  })
  const mod = { exports: {} }
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: (id) => {
      if (id in deps) return deps[id]
      return require(id)
    },
    process,
    console,
    Date,
    Math,
    Number,
    Set,
    Promise,
    setTimeout,
    clearTimeout,
  }
  vm.runInNewContext(out.outputText, sandbox, { filename })
  return mod.exports
}

function loadQuotaModule(customQuotaSrc = quotaSrc, envOverrides = {}) {
  const saved = {}
  const keys = ['KINEO_CREATOMATE_PLAN_CREDITS', 'KINEO_CREATOMATE_CYCLE_DAY', 'KINEO_CREATOMATE_OVERHEAD_FACTOR', 'KINEO_RENDER_WIDTH', 'KINEO_RENDER_HEIGHT', 'KINEO_RENDER_FPS']
  for (const k of keys) {
    saved[k] = process.env[k]
    delete process.env[k]
  }
  for (const [k, v] of Object.entries(envOverrides)) {
    if (v === undefined) delete process.env[k]
    else process.env[k] = String(v)
  }
  try {
    const aspectMod = compileCjs(aspectSrc, ASPECT_PATH, {})
    const profileMod = compileCjs(profileSrc, PROFILE_PATH, { '@/lib/aspect': aspectMod })
    const quotaMod = compileCjs(customQuotaSrc, QUOTA_PATH, {
      '@/lib/renderProfile': profileMod,
    })
    return {
      ...quotaMod,
      restore: () => {
        for (const k of keys) {
          if (saved[k] === undefined) delete process.env[k]
          else process.env[k] = saved[k]
        }
      },
    }
  } catch (err) {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k]
      else process.env[k] = saved[k]
    }
    throw err
  }
}

function makeFakeDb(rows) {
  return {
    from(table) {
      assert.equal(table, 'videos')
      const chain = {
        select() { return chain },
        eq() { return chain },
        gte() { return chain },
        limit() { return Promise.resolve({ data: rows, error: null }) },
      }
      return chain
    },
  }
}

async function runSuite(src, { checkRepoHardcoding = true } = {}) {
  // 1. Constantes e comentários
  const mPlan = src.match(/const\s+DEFAULT_PLAN_CREDITS\s*=\s*([\d_]+)/)
  assert.ok(mPlan, 'DEFAULT_PLAN_CREDITS ausente')
  assert.equal(Number(mPlan[1].replace(/_/g, '')), 10000, 'DEFAULT_PLAN_CREDITS deve ser 10_000 (Growth 10K)')

  const mDay = src.match(/const\s+DEFAULT_CYCLE_DAY\s*=\s*(\d+)/)
  assert.ok(mDay, 'DEFAULT_CYCLE_DAY ausente')
  assert.equal(Number(mDay[1]), 10, 'DEFAULT_CYCLE_DAY deve permanecer 10')

  const mThresh = src.match(/const\s+THRESHOLDS\s*=\s*\[([^\]]+)\]/)
  assert.ok(mThresh, 'THRESHOLDS ausente')
  const thresholds = mThresh[1].split(',').map((x) => Number(x.trim()))
  assert.ok(thresholds.includes(70) && thresholds.includes(80) && thresholds.includes(95) && thresholds.includes(100), 'THRESHOLDS deve conter 70, 80, 95, 100')

  // 2. Execução real de readQuota sem env: ciclo atual (6.204 s → ~3.443 cr) NÃO dispara 70%
  const modDefault = loadQuotaModule(src)
  try {
    const now = new Date('2026-12-06T15:30:00Z')
    const start = modDefault.cycleStart(now)
    assert.equal(start.toISOString(), '2026-11-10T00:00:00.000Z', 'cycleStart deve cair em 10/11 para 06/12')

    const leituraAtual = await modDefault.readQuota(makeFakeDb([{ duration: 6204, duration_seconds: null }]), now)
    assert.ok(leituraAtual, 'readQuota retornou null')
    assert.equal(leituraAtual.planCredits, 10000, 'planCredits sem env deve ser 10.000')
    assert.ok(leituraAtual.estimatedCredits > 3300 && leituraAtual.estimatedCredits < 3600, `estimativa fora do esperado: ${leituraAtual.estimatedCredits}`)
    assert.ok(leituraAtual.percentUsed >= 33 && leituraAtual.percentUsed < 70, `com 6.204s deve ficar abaixo de 70%: ${leituraAtual.percentUsed.toFixed(2)}%`)

    // 3. Execução real ao cruzar 7.000 créditos (~12.700 s @ 1080x1920@24 × 1,115 ≈ 7.047 cr → 70,47% >= 70%)
    const leituraAlarme = await modDefault.readQuota(makeFakeDb([{ duration: 12700, duration_seconds: null }]), now)
    assert.ok(leituraAlarme, 'readQuota alarme retornou null')
    assert.equal(leituraAlarme.planCredits, 10000, 'planCredits do alarme deve ser 10.000')
    assert.ok(leituraAlarme.percentUsed >= 70 && leituraAlarme.percentUsed < 80, `12.700s deve cruzar exatamente o patamar de 70% em 10K: ${leituraAlarme.percentUsed.toFixed(2)}%`)
  } finally {
    modDefault.restore()
  }

  // 4. Env KINEO_CREATOMATE_PLAN_CREDITS continua prevalecendo se definida
  const modEnv = loadQuotaModule(src, { KINEO_CREATOMATE_PLAN_CREDITS: '25000' })
  try {
    const now = new Date('2026-12-06T15:30:00Z')
    const leituraEnv = await modEnv.readQuota(makeFakeDb([{ duration: 12700, duration_seconds: null }]), now)
    assert.ok(leituraEnv, 'readQuota com env retornou null')
    assert.equal(leituraEnv.planCredits, 25000, 'KINEO_CREATOMATE_PLAN_CREDITS deve prevalecer sobre o default')
    assert.ok(leituraEnv.percentUsed < 30, `com env=25000, 7.047 cr deve ficar < 30%: ${leituraEnv.percentUsed.toFixed(2)}%`)
  } finally {
    modEnv.restore()
  }

  // 5. Conferência do repositório: KINEO_CREATOMATE_PLAN_CREDITS= não fixada em arquivos de config/código
  if (checkRepoHardcoding) {
    const rootsToScan = ['app', 'lib', 'components', 'vercel.json', 'next.config.js']
    const hits = []
    const walk = (p) => {
      let st
      try { st = statSync(p) } catch { return }
      if (st.isDirectory()) {
        for (const name of readdirSync(p)) {
          if (name === 'node_modules' || name === '.next' || name === '.git') continue
          walk(join(p, name))
        }
      } else if (st.isFile() && st.size < 2_000_000) {
        const text = readFileSync(p, 'utf8')
        if (/KINEO_CREATOMATE_PLAN_CREDITS\s*=\s*\d+/.test(text)) hits.push(p)
      }
    }
    for (const rel of rootsToScan) walk(join(ROOT, rel))
    assert.equal(hits.length, 0, `KINEO_CREATOMATE_PLAN_CREDITS fixada no código/config: ${hits.join(', ')}`)
  }
}

let passed = 0
await runSuite(quotaSrc, { checkRepoHardcoding: true })
passed += 5
console.log('  ok  A1-A5 DEFAULT_PLAN_CREDITS=10_000, DEFAULT_CYCLE_DAY=10, 3.443 cr < 70%, 7.047 cr >= 70%, env override funciona e 0 hardcode no repo')

const mutants = [
  ['M1 volta DEFAULT_PLAN_CREDITS para 30_000', (s) => s.replace('const DEFAULT_PLAN_CREDITS = 10_000', 'const DEFAULT_PLAN_CREDITS = 30_000')],
  ['M2 volta DEFAULT_CYCLE_DAY para 1', (s) => s.replace('const DEFAULT_CYCLE_DAY = 10', 'const DEFAULT_CYCLE_DAY = 1')],
  ['M3 remove patamar de 70%', (s) => s.replace('const THRESHOLDS = [70, 80, 95, 100] as const', 'const THRESHOLDS = [80, 95, 100] as const')],
  ['M4 ignora env KINEO_CREATOMATE_PLAN_CREDITS', (s) => s.replace("intFromEnv('KINEO_CREATOMATE_PLAN_CREDITS', DEFAULT_PLAN_CREDITS, 100, 10_000_000)", 'DEFAULT_PLAN_CREDITS')],
  ['M5 sobe default para 20_000 (cega alarme 70% em 10K)', (s) => s.replace('const DEFAULT_PLAN_CREDITS = 10_000', 'const DEFAULT_PLAN_CREDITS = 20_000')],
  ['M6 troca DEFAULT_PLAN_CREDITS para 1_000 (falso positivo em 3.111 cr)', (s) => s.replace('const DEFAULT_PLAN_CREDITS = 10_000', 'const DEFAULT_PLAN_CREDITS = 1_000')],
]

let killed = 0
for (const [name, mutate] of mutants) {
  const mutated = mutate(quotaSrc)
  assert.notEqual(mutated, quotaSrc, `Mutante não alterou o fonte: ${name}`)
  let failed = false
  try {
    await runSuite(mutated, { checkRepoHardcoding: false })
  } catch {
    failed = true
  }
  assert.ok(failed, `Mutante SOBREVIVEU: ${name}`)
  killed++
  console.log(`  ok  mutante morto: ${name}`)
}

console.log(`\nResumo creatomate-alarme-10k-0612: ${passed} ok · 0 falha(s) · ${killed}/${mutants.length} mutantes mortos`)
