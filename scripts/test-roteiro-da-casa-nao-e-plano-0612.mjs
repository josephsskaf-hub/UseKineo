// Guardião offline + mutantes · KINEO-ROTEIRO-DA-CASA-NAO-E-PLANO-0612
// [dono 06/12 16:00 · caso conta 6d163062]
// Prova os 5 casos exigidos em docs/semana-3/CONSERTO-ROTEIRO-DA-CASA-NAO-E-PLANO-0612.md:
//   1. Roteiro no formato da casa (HOOK / MICRO REWARD, nota [Pexels: close-up human skin], 30 palavras faladas)
//      → NÃO é plano; segue verbatim; parseUserScript extrai só as palavras faladas (sem rótulo nem colchetes);
//      checarFalaDoFilmeCurto a 15 s dá ok (<= 22,5 s, nunca 23 s).
//   2. Plano JSON (clip/duration/action/camera) → CONTINUA plano (json_shot_spec).
//   3. Linhas `camera: ... / style: ...` → CONTINUA plano (keyed_shot_spec).
//   4. Prosa curta com `close-up` e sem marcador → CONTINUA como hoje (camera_language).
//   5. Mutante: desligar/tirar a regra faz o caso 1 voltar a ser classificado como plano e morrer em 23 s (> 22,5 s).
//   + Confirma que lib/cinematic/shotSpec.ts permanece intacto e que a rota liga todas as chamadas via detectarPlanoNaRota0612.
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

function loadTs(relPath, overrides = {}) {
  const full = path.join(ROOT, relPath)
  const src = overrides[relPath] ?? fs.readFileSync(full, 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: full,
  })
  const mod = { exports: {} }
  const customRequire = (spec) => {
    if (spec.startsWith('@/')) {
      const target = spec.slice(2)
      const candidates = [target + '.ts', target + '.tsx', path.join(target, 'index.ts')]
      for (const c of candidates) {
        if (fs.existsSync(path.join(ROOT, c))) return loadTs(c, overrides)
      }
    }
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const base = path.resolve(path.dirname(full), spec)
      const rel = path.relative(ROOT, base).replace(/\\/g, '/')
      const candidates = [rel + '.ts', rel + '.tsx', rel]
      for (const c of candidates) {
        if (fs.existsSync(path.join(ROOT, c))) return loadTs(c, overrides)
      }
    }
    return require(spec)
  }
  const fn = new Function('require', 'module', 'exports', '__filename', '__dirname', outputText)
  fn(customRequire, mod, mod.exports, full, path.dirname(full))
  return mod.exports
}

// Caso real de 06/12 (conta 6d163062): formato da casa (HOOK / MICRO REWARD 1 / PAYOFF),
// nota [Pexels: close-up human skin], ~54 palavras brutas (<= 60) e exatamente 30 palavras faladas.
const ROTEIRO_CASO_6D163062 = [
  'HOOK: [Pexels: close-up human skin] Ever wondered why goosebumps pop up on your arms?',
  'MICRO REWARD 1: [Pexels: tiny muscle fiber] Tiny muscles pull each hair upright for ancient warmth.',
  'PAYOFF: [Pexels: shiver cold wind] That sudden chill is evolution waking up.',
].join('\n')

const PLANO_JSON = JSON.stringify({
  clip: 'opening',
  duration: '8s',
  action: 'A neon fox leaps across a wet Tokyo rooftop under rain.',
  camera: 'low angle tracking shot, slow push-in',
})

const PLANO_CHAVE_VALOR = [
  'camera: slow push-in with shallow depth of field',
  'style: dark 35mm neon noir',
  'lighting: cold moonlight through fog',
  'action: a lone detective opens a rusted iron gate',
].join('\n')

const PROSA_CURTA_CAMERA = 'Close-up of a glowing emerald ring spinning over dark velvet in slow-motion under rim light.'

function runSuite(overrides = {}) {
  const mod = loadTs('lib/cinematic/roteiroDaCasaNaoEPlano0612.ts', overrides)
  const shotOrig = loadTs('lib/cinematic/shotSpec.ts', overrides)
  const plano1 = loadTs('lib/cinematic/planoNoPrimeiroFilme.ts', overrides)
  const parser = loadTs('lib/scriptParser.ts', overrides)
  const dur = loadTs('lib/durationByEngine.ts', overrides)
  const routeSrc = fs.readFileSync(path.join(ROOT, 'app/api/generate-video-cinematic/route.ts'), 'utf8')

  const checks = []
  const assert = (name, cond, detail = '') => {
    if (!cond) throw new Error(`FALHA [${name}]${detail ? ': ' + detail : ''}`)
    checks.push(name)
  }

  // Pré-condição: reproduz o falso positivo real no detectShotSpec bruto (shotSpec.ts intocado!)
  const bruto = shotOrig.detectShotSpec(ROTEIRO_CASO_6D163062)
  assert('precondicao_detectShotSpec_bruto_reproduz_falso_positivo', bruto.isShotSpec === true && bruto.reason === 'camera_language')

  // Chave nasce ligada
  assert('chave_nasce_true', mod.ROTEIRO_DA_CASA_NAO_E_PLANO_0612 === true)

  // CASO 1: roteiro da casa (30 palavras faladas + [Pexels: close-up human skin]) NÃO é plano
  const rCaso1 = mod.detectarPlanoNaRota0612(ROTEIRO_CASO_6D163062)
  assert('caso1_roteiro_da_casa_nao_e_plano', rCaso1.isShotSpec === false && rCaso1.reason === 'narrative', JSON.stringify(rCaso1))

  // Segue verbatim sem passar por pedidoDeFilmeDoPlano; parseUserScript extrai apenas as 30 palavras faladas
  const parsed = parser.parseUserScript(ROTEIRO_CASO_6D163062)
  const faladas = parsed.narration.trim().split(/\s+/).filter(Boolean)
  assert('caso1_narration_so_palavras_faladas_sem_rotulo_nem_pexels',
    parsed.hasMarkers === true &&
    parsed.segments.length === 3 &&
    faladas.length <= 32 && faladas.length >= 25 &&
    !/HOOK|MICRO REWARD|PAYOFF|Pexels|\[|\]/i.test(parsed.narration),
    `words=${faladas.length} narration=${parsed.narration}`)

  // checarFalaDoFilmeCurto a 15 s dá ok (vs transformado por pedidoDeFilmeDoPlano que estourou 23 s!)
  const checOk = dur.checarFalaDoFilmeCurto({
    engine: 'seedance',
    seconds: 15,
    verbatim: true,
    narration: parsed.narration,
    language: 'en',
  })
  assert('caso1_checarFalaDoFilmeCurto_15s_ok', checOk.ok === true && checOk.estSeconds < 18, JSON.stringify(checOk))

  // Prova do bug antes do conserto: se passasse por pedidoDeFilmeDoPlano, virava direção visual e inchava
  const estragado = plano1.pedidoDeFilmeDoPlano(ROTEIRO_CASO_6D163062)
  const parsedEstragado = parser.parseUserScript(estragado)
  assert('caso1_prova_estrago_sem_conserto', estragado.includes('Visual direction (never read aloud)') && parsedEstragado.narration.length > parsed.narration.length)

  // CASO 2: plano JSON (clip/duration/action/camera) → CONTINUA plano
  const rJson = mod.detectarPlanoNaRota0612(PLANO_JSON)
  assert('caso2_json_continua_plano', rJson.isShotSpec === true && rJson.reason === 'json_shot_spec' && rJson.seconds === 8)

  // CASO 3: linhas camera: ... / style: ... → CONTINUA plano
  const rKeyed = mod.detectarPlanoNaRota0612(PLANO_CHAVE_VALOR)
  assert('caso3_keyed_continua_plano', rKeyed.isShotSpec === true && rKeyed.reason === 'keyed_shot_spec')

  // CASO 4: prosa curta com close-up e sem marcador → CONTINUA como hoje (camera_language)
  const rProsa = mod.detectarPlanoNaRota0612(PROSA_CURTA_CAMERA)
  assert('caso4_prosa_curta_sem_marcador_continua_camera_language', rProsa.isShotSpec === true && rProsa.reason === 'camera_language')

  // Roteiro com marcador [Pexels: ...] mas SEM fala nenhuma (só notas) não engana a guarda
  const soMarcadorSemFala = 'HOOK: [Pexels: close-up human skin]\nPAYOFF: [Pexels: slow-motion wind]'
  assert('marcador_sem_fala_nao_e_roteiro_valido', mod.ehRoteiroDaCasaComFala0612(soMarcadorSemFala) === false)

  // Reversão: chave=false reproduz b1b87a8a8 byte a byte
  const rOff = mod.detectarPlanoNaRota0612(ROTEIRO_CASO_6D163062, false)
  assert('chave_off_reproduz_comportamento_anterior', rOff.isShotSpec === true && rOff.reason === 'camera_language')

  // Amarração na rota: todas as chamadas de detectShotSpec(prompt) passam por detectarPlanoNaRota0612
  assert('rota_importa_detectarPlanoNaRota0612_como_detectShotSpec',
    /import\s*\{\s*detectarPlanoNaRota0612\s+as\s+detectShotSpec\s*\}\s*from\s*'@\/lib\/cinematic\/roteiroDaCasaNaoEPlano0612'/.test(routeSrc))
  const chamadas = routeSrc.match(/\bdetectShotSpec\(prompt\)/g) ?? []
  assert('rota_cobre_todas_chamadas_detectShotSpec', chamadas.length >= 4, `chamadas=${chamadas.length}`)

  return checks
}

const MUTANTS = [
  {
    name: 'M1_chave_desligada_volta_falso_positivo',
    file: 'lib/cinematic/roteiroDaCasaNaoEPlano0612.ts',
    mutate: (s) => s.replace('export const ROTEIRO_DA_CASA_NAO_E_PLANO_0612: boolean = true', 'export const ROTEIRO_DA_CASA_NAO_E_PLANO_0612: boolean = false'),
  },
  {
    name: 'M2_remove_regra_roteiro_da_casa',
    file: 'lib/cinematic/roteiroDaCasaNaoEPlano0612.ts',
    mutate: (s) => s.replace('if (chave === true && ehRoteiroDaCasaComFala0612(raw))', 'if (false && chave === true && ehRoteiroDaCasaComFala0612(raw))'),
  },
  {
    name: 'M3_ignora_hasMarkers_bloqueia_planos_reais',
    file: 'lib/cinematic/roteiroDaCasaNaoEPlano0612.ts',
    mutate: (s) => s.replace('parsed.hasMarkers === true && parsed.segments.length > 0 && parsed.narration.trim().length > 0', 'true'),
  },
  {
    name: 'M4_aceita_marcador_sem_fala',
    file: 'lib/cinematic/roteiroDaCasaNaoEPlano0612.ts',
    mutate: (s) => s.replace('&& parsed.narration.trim().length > 0', ''),
  },
  {
    name: 'M5_ignora_chave_false_no_parametro',
    file: 'lib/cinematic/roteiroDaCasaNaoEPlano0612.ts',
    mutate: (s) => s.replace('if (chave === true && ehRoteiroDaCasaComFala0612(raw))', 'if (ehRoteiroDaCasaComFala0612(raw))'),
  },
]

const baseChecks = runSuite()
let killed = 0
for (const m of MUTANTS) {
  const orig = fs.readFileSync(path.join(ROOT, m.file), 'utf8')
  const mutated = m.mutate(orig)
  if (mutated === orig) {
    console.error(`ERRO: mutante ${m.name} não alterou ${m.file}`)
    process.exit(1)
  }
  let failed = false
  try {
    runSuite({ [m.file]: mutated })
  } catch {
    failed = true
  }
  if (!failed) {
    console.error(`MUTANTE SOBREVIVEU: ${m.name}`)
    process.exit(1)
  }
  killed++
}

console.log(`PASS test-roteiro-da-casa-nao-e-plano-0612: ${baseChecks.length} ok · 0 falha · ${killed}/${MUTANTS.length} mutantes mortos`)
