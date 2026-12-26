// Guardião offline + mutantes · KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612
// [CEO 06/12 13:20 · TESTE-60S-GEMINI-BLOCOS-0612 · DEFEITO 1]
// Prova no buildCreatomateSource REAL:
//   1. Reprodução do bug 4e1bd0b0 com chave OFF: duration=60, 4 blocos [15,15,15,15], voz 55,5 s →
//      TIKTOK-61 estica para 61,5 s e recicla clip 0 (Bloco 1) nos últimos ~2,14 s (5 vídeos no track 2).
//   2. Com chave ON + omniMultiBloco:true + voz 55,5 s (< 59,36 s útil):
//      totalDuration = 55,5 s (fim da voz veio primeiro), exatamente 4 vídeos [b1,b2,b3,b4], ZERO reciclagem do Bloco 1.
//   3. Com chave ON + omniMultiBloco:true + voz 60,5 s (> 59,36 s útil):
//      totalDuration = 59,36 s (fim da filmagem útil veio primeiro), exatamente 4 vídeos [b1,b2,b3,b4], ZERO reciclagem do Bloco 1.
//   4. Com chave ON + omniMultiBloco:true + 35 s [12,12,11] + voz 34,7 s (> 34,52 s útil):
//      totalDuration = 34,52 s, exatamente 3 vídeos [b1,b2,b3], ZERO flash de reciclagem no último 0,18 s.
//   5. Contrato preservado para H3 / Seedance / Kling / Veo (omniMultiBloco:false):
//      TIKTOK-61 segue esticando duration=60 / voz 55,5 s para 61,5 s (2527cb72b byte a byte).
//   6. Amarração em app/api/compose/route.ts passa omniMultiBloco: ehClaimOmniMultiBloco0612(...).
//   7. 8 mutantes reais mortos (8/8).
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

const CLIPS_4 = [
  'https://cdn.example/b1-rua-noite.mp4',
  'https://cdn.example/b2-oficina.mp4',
  'https://cdn.example/b3-pier-farol.mp4',
  'https://cdn.example/b4-praia.mp4',
]

const CLIPS_3 = [
  'https://cdn.example/b1-oficina.mp4',
  'https://cdn.example/b2-mapa.mp4',
  'https://cdn.example/b3-pier-farol.mp4',
]

const BASE_60S = {
  clipUrls: CLIPS_4,
  clipSeconds: [15, 15, 15, 15],
  voiceoverUrl: 'https://cdn.example/voice-60s.mp3',
  voiceoverScript: 'In 1954 Clara Mercer entered the workshop. Behind the counter stood Thomas Vance. Out on the foggy pier they found an iron key. On the beach sunrise flooded the cove and Clara nodded to Thomas.',
  sceneCaptions: ['Block 1', 'Block 2', 'Block 3', 'Block 4'],
  duration: 60,
  aspect: '9:16',
  quality: 'cinematic_ai',
  realAudioDuration: 55.5,
  kling4TrialEngine: null,
  seedanceShortFilm: false,
}

function videosTrack2(source) {
  return (source.elements ?? []).filter((e) => e && e.type === 'video' && e.track === 2)
}

function runSuite(overrides = {}) {
  const fim = loadTs('lib/cinematic/omniMultiBlocoFim0612.ts', overrides)
  const compose = loadTs('lib/compose.ts', overrides)
  const composeRouteSrc = fs.readFileSync(path.join(ROOT, 'app/api/compose/route.ts'), 'utf8')

  const checks = []
  const assert = (name, cond, detail = '') => {
    if (!cond) throw new Error(`FALHA [${name}]${detail ? ': ' + detail : ''}`)
    checks.push(name)
  }

  // 1. Chave nasce ligada (true) e fórmula útil exata
  assert('chave_nasce_true', fim.OMNI_MULTIBLOCO_FIM_SEM_RECICLAR_0612 === true)
  assert('util_4x15_exato_59_36', fim.duracaoUtilFilmagemOmni0612([15, 15, 15, 15]) === 59.36)
  assert('util_35s_exato_34_52', fim.duracaoUtilFilmagemOmni0612([12, 12, 11]) === 34.52)
  assert('util_invalido_null', fim.duracaoUtilFilmagemOmni0612([]) === null && fim.duracaoUtilFilmagemOmni0612(null) === null)

  // 2. OFF (ativo:false) = 2527cb72b byte a byte; ON retorna bloqueiaTikTok61 + naoReciclar
  const rOff = fim.limitarFimOmniMultiBloco0612({ ativo: false, fimDaCasa2612: true, omniMultiBloco: true, totalDuration: 61.5, clipSeconds: [15, 15, 15, 15] })
  assert('off_preserva_comportamento_antigo', rOff.totalDuration === 61.5 && rOff.bloqueiaTikTok61 === false && rOff.naoReciclar === false)
  const rOnCurto = fim.limitarFimOmniMultiBloco0612({ fimDaCasa2612: true, omniMultiBloco: true, totalDuration: 55.5, clipSeconds: [15, 15, 15, 15] })
  const rOnLongo = fim.limitarFimOmniMultiBloco0612({ fimDaCasa2612: true, omniMultiBloco: true, totalDuration: 61.5, clipSeconds: [15, 15, 15, 15] })
  assert('on_retorna_naoReciclar_e_corte_correto', rOnCurto.naoReciclar === true && rOnCurto.totalDuration === 55.5 && rOnCurto.cortouNaFilmagem === false && rOnLongo.naoReciclar === true && rOnLongo.totalDuration === 59.36 && rOnLongo.cortouNaFilmagem === true)

  // 3. Reprodução do bug 4e1bd0b0 sem a flag omniMultiBloco (ex.: H3/Seedance legado): TIKTOK-61 continua 61,5 s!
  const legado60 = compose.buildCreatomateSource({ ...BASE_60S, omniMultiBloco: false })
  assert('legado_preserva_tiktok_61_5', legado60.duration === 61.5, `duration=${legado60.duration}`)

  // 4. CONSERTO 1 (4e1bd0b0 real: 60 s, 4 blocos [15,15,15,15], voz 55,5 s < 59,36 s útil):
  //    termina no fim da voz (55,5 s), 4 clipes em ordem [b1,b2,b3,b4], ZERO reciclagem do Bloco 1!
  const omni60VozCurta = compose.buildCreatomateSource({ ...BASE_60S, fimDaCasa2612: true, omniMultiBloco: true, realAudioDuration: 55.5 })
  const v60Curta = videosTrack2(omni60VozCurta)
  assert('omni_60s_voz_55_5_termina_meio_segundo_depois', omni60VozCurta.duration === 56 /* KINEO-FOLGA-NO-FIM-2612 */, `duration=${omni60VozCurta.duration}`)
  assert('omni_60s_voz_55_5_zero_reciclagem', v60Curta.length === 4 && JSON.stringify(v60Curta.map((v) => v.source)) === JSON.stringify(CLIPS_4), `sources=${JSON.stringify(v60Curta.map((v) => v.source))}`)

  // 5. CONSERTO 2 (60 s, 4 blocos [15,15,15,15], voz 60,5 s > 59,36 s útil):
  //    KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412: a imagem toca um pouco mais devagar e o filme acaba DEPOIS da última palavra, 4 clipes em ordem, ZERO reciclagem do Bloco 1!
  const omni60VozLonga = compose.buildCreatomateSource({ ...BASE_60S, fimDaCasa2612: true, omniMultiBloco: true, realAudioDuration: 60.5 })
  const v60Longa = videosTrack2(omni60VozLonga)
  assert('omni_60s_voz_60_5_inteira_com_respiro', omni60VozLonga.duration === 61 /* KINEO-FOLGA-NO-FIM-2612 */ && v60Longa.every((v) => Number.parseFloat(v.speed) >= 80 && Number.parseFloat(v.speed) < 100), `duration=${omni60VozLonga.duration}`)
  assert('omni_60s_voz_60_5_zero_reciclagem', v60Longa.length === 4 && JSON.stringify(v60Longa.map((v) => v.source)) === JSON.stringify(CLIPS_4), `sources=${JSON.stringify(v60Longa.map((v) => v.source))}`)

  // 6. CONSERTO 3 (35 s, 3 blocos [12,12,11], voz 34,7 s > 34,52 s útil):
  //    a voz inteira mais 0,3 s, 3 clipes em ordem, ZERO flash de reciclagem no último 0,18 s!
  const omni35 = compose.buildCreatomateSource({
    ...BASE_60S,
    clipUrls: CLIPS_3,
    clipSeconds: [12, 12, 11],
    sceneCaptions: ['B1', 'B2', 'B3'],
    duration: 35,
    realAudioDuration: 34.7,
    fimDaCasa2612: true, omniMultiBloco: true,
  })
  const v35 = videosTrack2(omni35)
  assert('omni_35s_voz_inteira_zero_flash', omni35.duration === 35.2 /* KINEO-FOLGA-NO-FIM-2612 */ && v35.every((v) => Number.parseFloat(v.speed) >= 80 && Number.parseFloat(v.speed) < 100) && v35.length === 3 && JSON.stringify(v35.map((v) => v.source)) === JSON.stringify(CLIPS_3), `dur=${omni35.duration} n=${v35.length}`)

  // 7. Cinturão de segurança: planCappedClipTimeline com naoReciclar:true NUNCA recicla clip 0 mesmo se total > soma(caps)
  const slotsSemReciclar = compose.planCappedClipTimeline({
    totalDuration: 65,
    clipSeconds: [15, 15, 15, 15],
    trimStart: 0.1,
    overlap: 0.06,
    naoReciclar: true,
  })
  assert('planCapped_naoReciclar_nunca_volta_clip_0', slotsSemReciclar.length === 4 && slotsSemReciclar.every((s, i) => s.clip === i))

  // 8. planCappedClipTimeline sem naoReciclar preserva comportamento antigo para outros motores
  const slotsLegado = compose.planCappedClipTimeline({
    totalDuration: 61.5,
    clipSeconds: [15, 15, 15, 15],
    trimStart: 0.1,
    overlap: 0.06,
  })
  assert('planCapped_legado_preserva_reuso', slotsLegado.length === 5 && slotsLegado[4].clip === 0)

  // 9. Amarração em app/api/compose/route.ts
  assert('compose_route_passa_omniMultiBloco', /omniMultiBloco:\s*ehClaimOmniMultiBloco0612\(cinematicBirthClaim\?\.response\)/.test(composeRouteSrc))

  return checks
}

const MUTANTS = [
  {
    name: 'M1_chave_desligada',
    file: 'lib/cinematic/omniMultiBlocoFim0612.ts',
    mutate: (s) => s.replace('export const OMNI_MULTIBLOCO_FIM_SEM_RECICLAR_0612: boolean = true', 'export const OMNI_MULTIBLOCO_FIM_SEM_RECICLAR_0612: boolean = false'),
  },
  {
    name: 'M2_ignora_guarda_omniMultiBloco',
    file: 'lib/cinematic/omniMultiBlocoFim0612.ts',
    mutate: (s) => s.replace('if (!ativo || args.omniMultiBloco !== true)', 'if (!ativo)'),
  },
  {
    name: 'M3_nao_bloqueia_tiktok61',
    file: 'lib/cinematic/omniMultiBlocoFim0612.ts',
    mutate: (s) => s.replace(/bloqueiaTikTok61: true/g, 'bloqueiaTikTok61: false'),
  },
  {
    name: 'M4_nao_corta_quando_voz_maior_que_filmagem',
    file: 'lib/cinematic/omniMultiBlocoFim0612.ts',
    mutate: (s) => s.replace('if (util !== null && util > 0 && args.totalDuration > util)', 'if (false && util !== null && util > 0 && args.totalDuration > util)'),
  },
  {
    name: 'M5_perde_naoReciclar_true',
    file: 'lib/cinematic/omniMultiBlocoFim0612.ts',
    mutate: (s) => s.replace(/naoReciclar: true/g, 'naoReciclar: false'),
  },
  {
    name: 'M6_esquece_trim_overlap_na_util',
    file: 'lib/cinematic/omniMultiBlocoFim0612.ts',
    mutate: (s) => s.replace('soma += Math.max(0.5, floor3(s - Math.max(0, trimStart) - Math.max(0, overlap)))', 'soma += s'),
  },
  {
    name: 'M7_compose_ignora_naoReciclar_no_loop',
    file: 'lib/compose.ts',
    mutate: (s) => s.replace('while (!input.naoReciclar && cursor < total - 0.001 && r < 400)', 'while (cursor < total - 0.001 && r < 400)'),
  },
  {
    name: 'M8_compose_ignora_bloqueiaTikTok61',
    file: 'lib/compose.ts',
    mutate: (s) => s.replace('if (!hasAvatar && !fimOmniMultiBloco0612.bloqueiaTikTok61 && typeof duration === \'number\' && duration >= 60 && totalDuration < 61.5)', 'if (!hasAvatar && typeof duration === \'number\' && duration >= 60 && totalDuration < 61.5)'),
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

console.log(`PASS test-omni-multibloco-fim-sem-reciclar-0612: ${baseChecks.length} ok · 0 falha · ${killed}/${MUTANTS.length} mutantes mortos`)
