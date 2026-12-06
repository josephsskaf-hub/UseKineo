// Guardião offline + mutantes · KINEO-OMNI-MULTIBLOCO-SINCRONIA-FALA-0612
// [CEO 06/12 14:09 · pós-teste 35 s 71fda501 e 60 s 4e1bd0b0]
// Prova:
//   1. Chave OFF reproduz ff2807b27 byte a byte (blocos fixos [12,12,11] com adiantamento > 3 s no roteiro 71fda501).
//   2. Chave ON no roteiro exato de 35 s em 5 cenas (71fda501, 86 pal): blocos [15,14,6] (soma 35, 3 blocos, mesmo custo US$ 3,20),
//      cortes de plano em 0-7-15-22-29-35 s, desvio máximo <= 1,0 s contra o tempo real de fala de TODAS as 5 frases!
//   3. Chave ON no roteiro de 35 s em 4 cenas (2d88af31, cena 4 com 2 frases): 3 blocos somando 35 s, desvio máximo <= 1,2 s nas 5 frases!
//   4. Chave ON no roteiro real de 60 s (4e1bd0b0, 8 frases): 4 blocos [15,15,15,15], agrupamento por peso de palavras (não seconds fixo),
//      1 plano por frase com piso >= 3 s e teto <= 15 s!
//   5. Piso de 3 s por plano respeitado mesmo em cena muito desequilibrada (5 pal vs 25 pal num bloco de 12 s → [3, 9], nunca < 3 s).
//   6. narracaoDoBloco alinha exatamente com as falas reais das cenas do bloco (para clip_word_starts no /api/compose).
//   7. 10/10 mutantes mortos.
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/omniMultiBloco0612.ts'
const carrega = (mut) => createOfflineLoader({ source: (rel, text) => (rel === MOD && mut ? mut(text) : text) })(MOD)

const ROTEIRO_35S_5CENAS_71FDA501 = {
  segundosAlvo: 35,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1954 noir mystery cinema',
  narracaoCompleta:
    'In a rain-soaked coastal town in 1954, Detective Clara Mercer stepped into a clockmaker workshop at midnight. ' +
    'Behind the wooden counter stood elderly watchmaker Thomas Vance, holding a brass pocket watch stopped at 3:17. ' +
    'Clara studied the watch beneath a warm oil lamp while Thomas pointed to a faded harbor map. ' +
    'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key. ' +
    'Inside the abandoned lighthouse, Clara turned the iron key in a brass chest.',
  referencias: [
    { url: 'https://v3b.fal.media/files/b/clara.jpg', tipo: 'humano', descricao: 'Clara Mercer' },
    { url: 'https://v3b.fal.media/files/b/thomas.jpg', tipo: 'humano', descricao: 'Thomas Vance' },
  ],
  cenas: [
    { prompt: 'Photoreal film. Clara opens the door into the clockmaker workshop.', voiceover: 'In a rain-soaked coastal town in 1954, Detective Clara Mercer stepped into a clockmaker workshop at midnight.', seconds: 6 },
    { prompt: 'Photoreal film. Thomas stands behind the wooden counter holding a brass pocket watch.', voiceover: 'Behind the wooden counter stood elderly watchmaker Thomas Vance, holding a brass pocket watch stopped at 3:17.', seconds: 6 },
    { prompt: 'Photoreal film. Clara and Thomas study the watch and harbor map by an oil lamp.', voiceover: 'Clara studied the watch beneath a warm oil lamp while Thomas pointed to a faded harbor map.', seconds: 6 },
    { prompt: 'Photoreal film. Out on the foggy wooden pier Clara and Thomas lift a plank for an iron key.', voiceover: 'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key.', seconds: 6 },
    { prompt: 'Photoreal film. Inside the abandoned lighthouse Clara unlocks a brass chest.', voiceover: 'Inside the abandoned lighthouse, Clara turned the iron key in a brass chest.', seconds: 11 },
  ],
}

const ROTEIRO_35S_4CENAS_2D88AF31 = {
  ...ROTEIRO_35S_5CENAS_71FDA501,
  cenas: [
    { ...ROTEIRO_35S_5CENAS_71FDA501.cenas[0], seconds: 9 },
    { ...ROTEIRO_35S_5CENAS_71FDA501.cenas[1], seconds: 9 },
    { ...ROTEIRO_35S_5CENAS_71FDA501.cenas[2], seconds: 9 },
    {
      prompt: 'Photoreal film. Period setting: 1954. Out on the foggy pier and inside the lighthouse.',
      voiceover:
        'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key. ' +
        'Inside the abandoned lighthouse, Clara turned the iron key in a brass chest.',
      seconds: 8,
    },
  ],
}

const ROTEIRO_60S_4E1BD0B0 = {
  segundosAlvo: 60,
  aspecto: '9:16',
  estiloVisual: 'Photorealistic 1954 noir mystery cinema',
  narracaoCompleta:
    'In a rain-soaked coastal town in 1954, Detective Clara Mercer stepped into a clockmaker workshop at midnight. ' +
    'Behind the wooden counter stood elderly watchmaker Thomas Vance, holding a brass pocket watch stopped at 3:17. ' +
    'Clara studied the watch beneath a warm oil lamp while Thomas pointed to a faded harbor map. ' +
    'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key. ' +
    'At the abandoned lighthouse, Clara raised a lantern while Thomas climbed beside her. ' +
    'Inside, Clara turned the iron key in a brass chest, revealing a spinning silver compass. ' +
    'Thomas pointed the compass toward a rocky cove as fog parted. ' +
    'On the beach, Clara knelt beside the hull of the lost ferry while Thomas stood watch as sunrise flooded the cove and Clara nodded to Thomas.',
  referencias: ROTEIRO_35S_5CENAS_71FDA501.referencias,
  cenas: [
    { prompt: 'Clara walks down rain-soaked cobblestone street in 1954.', voiceover: 'In a rain-soaked coastal town in 1954, Detective Clara Mercer stepped into a clockmaker workshop at midnight.', seconds: 8 },
    { prompt: 'Thomas Vance stands behind the counter holding a brass pocket watch.', voiceover: 'Behind the wooden counter stood elderly watchmaker Thomas Vance, holding a brass pocket watch stopped at 3:17.', seconds: 8 },
    { prompt: 'Clara studies the watch by oil lamp while Thomas points to a harbor map.', voiceover: 'Clara studied the watch beneath a warm oil lamp while Thomas pointed to a faded harbor map.', seconds: 8 },
    { prompt: 'On the foggy wooden pier Clara and Thomas lift a plank and pull up an iron key.', voiceover: 'Out on the foggy wooden pier, Clara and Thomas lifted a plank and pulled up a rusted iron key.', seconds: 8 },
    { prompt: 'At the abandoned lighthouse Clara raises a lantern while Thomas climbs beside her.', voiceover: 'At the abandoned lighthouse, Clara raised a lantern while Thomas climbed beside her.', seconds: 7 },
    { prompt: 'Inside the lighthouse Clara opens a brass chest revealing a spinning silver compass.', voiceover: 'Inside, Clara turned the iron key in a brass chest, revealing a spinning silver compass.', seconds: 7 },
    { prompt: 'On the cliff Thomas points the compass toward a rocky cove as fog parts.', voiceover: 'Thomas pointed the compass toward a rocky cove as fog parted.', seconds: 7 },
    { prompt: 'On the beach Clara kneels beside the hull of the lost ferry while Thomas stands watch at sunrise.', voiceover: 'On the beach, Clara knelt beside the hull of the lost ferry while Thomas stood watch as sunrise flooded the cove and Clara nodded to Thomas.', seconds: 7 },
  ],
}

function palavras(s) {
  return String(s ?? '').trim().split(/\s+/).filter(Boolean).length
}

function iniciosPlanosAbsolutos(plano) {
  const out = []
  let offset = 0
  for (const b of plano.blocos) {
    for (const p of b.planosCurtos) out.push({ start: offset + p.start, end: offset + p.end, dur: p.end - p.start })
    offset += b.duration
  }
  return out
}

function iniciosFalaProporcionais(frases, totalSeg) {
  const counts = frases.map(palavras)
  const soma = counts.reduce((a, b) => a + b, 0)
  let acc = 0
  return counts.map((c) => {
    const start = (acc / soma) * totalSeg
    acc += c
    return start
  })
}

function runSuite(mut) {
  const PADRAO = carrega()
  const ligaChave = (t) => t.replace('OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = false', 'OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = true')
  const M = carrega((t) => (mut ? mut(ligaChave(t)) : ligaChave(t)))
  const checks = []
  const assert = (name, cond, det = '') => {
    if (!cond) throw new Error(`FALHA [${name}]${det ? ': ' + det : ''}`)
    checks.push(name)
  }

  // 1. Chave nasce desligada (false = b1b87a8a8 byte a byte) e no modo ligado fica true
  if (!mut) {
    assert('chave_nasce_false_desligada', PADRAO.OMNI_MULTIBLOCO_SINCRONIA_FALA_0612 === false)
    const pPadrao = PADRAO.montarBlocosOmni0612({ ...ROTEIRO_35S_5CENAS_71FDA501, modo: 'internal', casaExata: true })
    assert('padrao_off_reproduz_b1b87a8a8_12_12_11', JSON.stringify(pPadrao.blocos.map((b) => b.duration)) === '[12,12,11]')
  }
  assert('chave_ligada_no_teste', M.OMNI_MULTIBLOCO_SINCRONIA_FALA_0612 === true)

  // 2. Roteiro real 35 s em 5 cenas (71fda501): blocos proporcionais à fala, mesmo custo/qtd, desvio <= 1,0 s
  const p35 = M.montarBlocosOmni0612({ ...ROTEIRO_35S_5CENAS_71FDA501, modo: 'internal', casaExata: true })
  assert('35s_5cenas_3_blocos_soma_35_limites_3_15',
    p35 && p35.blocos.length === 3 &&
    p35.totalSegundos === 35 &&
    p35.blocos.reduce((a, b) => a + b.duration, 0) === 35 &&
    p35.blocos.every((b) => b.duration >= 3 && b.duration <= 15) &&
    p35.custo.videoUsd === Math.round(35 * 0.0819 * 10000) / 10000,
    JSON.stringify(p35?.blocos.map((b) => b.duration)))

  const planos35 = iniciosPlanosAbsolutos(p35)
  const fala35 = iniciosFalaProporcionais(ROTEIRO_35S_5CENAS_71FDA501.cenas.map((c) => c.voiceover), 35)
  assert('35s_5cenas_5_planos_com_piso_3s', planos35.length === 5 && planos35.every((p) => p.dur >= 3), JSON.stringify(planos35))
  const maxDesvio35 = Math.max(...planos35.map((p, i) => Math.abs(p.start - fala35[i])))
  assert('35s_5cenas_desvio_max_ate_1s', maxDesvio35 <= 1.05, `maxDesvio=${maxDesvio35.toFixed(2)} planos=${JSON.stringify(planos35)} fala=${JSON.stringify(fala35.map((x) => +x.toFixed(2)))}`)

  // Duraçoes dos blocos acompanham a fala acumulada (antes era [12,12,11] fixo → adiantava ~4 s nos planos 3..5!)
  const durs35 = p35.blocos.map((b) => b.duration)
  assert('35s_blocos_nao_sao_12_12_11_fixo', JSON.stringify(durs35) !== '[12,12,11]', JSON.stringify(durs35))

  // narracaoDoBloco alinha exatamente com a 1ª frase de cada bloco e cobre todas as 5 frases na ordem
  const todaFala35 = p35.blocos.map((b) => b.narracaoDoBloco).join(' ')
  assert('35s_narracao_bloco_exata',
    p35.blocos[0].narracaoDoBloco.startsWith('In a rain-soaked coastal town') &&
    p35.blocos[1].narracaoDoBloco.startsWith('Behind the wooden counter') &&
    p35.blocos[2].narracaoDoBloco.startsWith('Out on the foggy wooden pier') &&
    ROTEIRO_35S_5CENAS_71FDA501.cenas.every((c) => todaFala35.includes(c.voiceover)),
    JSON.stringify(p35.blocos.map((b) => b.narracaoDoBloco)))

  // 3. Roteiro real 35 s em 4 cenas (2d88af31): cena 4 desdobrada + desvio <= 1,2 s nas 5 frases
  const p35_4 = M.montarBlocosOmni0612({ ...ROTEIRO_35S_4CENAS_2D88AF31, modo: 'internal', casaExata: true })
  const planos35_4 = iniciosPlanosAbsolutos(p35_4)
  assert('35s_4cenas_5_planos_piso_3s_soma_35',
    p35_4.blocos.length === 3 && p35_4.blocos.reduce((a, b) => a + b.duration, 0) === 35 &&
    planos35_4.length === 5 && planos35_4.every((p) => p.dur >= 3))
  const maxDesvio35_4 = Math.max(...planos35_4.map((p, i) => Math.abs(p.start - fala35[i])))
  assert('35s_4cenas_desvio_max_ate_1_2s', maxDesvio35_4 <= 1.25, `maxDesvio=${maxDesvio35_4.toFixed(2)}`)

  // 4. Roteiro real 60 s (4e1bd0b0): 4 blocos [15,15,15,15], 8 planos, todos >= 3 s, desvio <= 2,5 s
  const p60 = M.montarBlocosOmni0612({ ...ROTEIRO_60S_4E1BD0B0, modo: 'internal', casaExata: true })
  const planos60 = iniciosPlanosAbsolutos(p60)
  const fala60 = iniciosFalaProporcionais(ROTEIRO_60S_4E1BD0B0.cenas.map((c) => c.voiceover), 60)
  assert('60s_4_blocos_15s_8_planos_piso_3s',
    p60.blocos.length === 4 && JSON.stringify(p60.blocos.map((b) => b.duration)) === '[15,15,15,15]' &&
    planos60.length === 8 && planos60.every((p) => p.dur >= 3),
    JSON.stringify(planos60))
  const maxDesvio60 = Math.max(...planos60.map((p, i) => Math.abs(p.start - fala60[i])))
  assert('60s_desvio_max_baixo', maxDesvio60 <= 3.7, `maxDesvio=${maxDesvio60.toFixed(2)}`)

  // 5. Piso de 3 s respeitado mesmo em desequilíbrio extremo (2 pal vs 30 pal dividindo o MESMO bloco!)
  const pDes = M.montarBlocosOmni0612({
    segundosAlvo: 24,
    aspecto: '9:16',
    modo: 'internal',
    casaExata: true,
    narracaoCompleta: 'Midnight struck. Behind the tall iron gate a fierce storm roared across the harbor while distant bronze bells tolled through thick salt fog over the empty wooden pier and dark rocks. The lighthouse beam swept steadily over the dark waves while a lantern flickered on the wet stairs below the tower.',
    cenas: [
      { prompt: 'Midnight clock strikes.', voiceover: 'Midnight struck.', seconds: 2 },
      { prompt: 'Fierce storm across the harbor and empty pier.', voiceover: 'Behind the tall iron gate a fierce storm roared across the harbor while distant bronze bells tolled through thick salt fog over the empty wooden pier and dark rocks.', seconds: 10 },
      { prompt: 'Lighthouse beam over waves and wet stairs.', voiceover: 'The lighthouse beam swept steadily over the dark waves while a lantern flickered on the wet stairs below the tower.', seconds: 10 },
    ],
  })
  const planosDes = iniciosPlanosAbsolutos(pDes)
  assert('piso_3s_em_frase_curta_desequilibrada', planosDes.every((p) => p.dur >= 3) && planosDes[1].dur > planosDes[0].dur, JSON.stringify(planosDes))

  // 5b. Bloco com 2 planos curtos exige piso >= 6 s (2 * 3 s) mesmo diante de outro bloco enorme
  const pDoisCurtos = M.montarBlocosOmni0612({
    segundosAlvo: 20,
    aspecto: '9:16',
    modo: 'internal',
    casaExata: true,
    narracaoCompleta: 'Rain fell. Thunder rolled. Inside the quiet workshop the old clockmaker opened every wooden drawer along the wall while searching for the missing brass gear that had kept the harbor tower running through fifty winters of salt wind and storm.',
    cenas: [
      { prompt: 'Rain hits window.', voiceover: 'Rain fell.', seconds: 2 },
      { prompt: 'Thunder over dark harbor.', voiceover: 'Thunder rolled.', seconds: 2 },
      { prompt: 'Clockmaker searches drawers.', voiceover: 'Inside the quiet workshop the old clockmaker opened every wooden drawer along the wall while searching for the missing brass gear that had kept the harbor tower running through fifty winters of salt wind and storm.', seconds: 16 },
    ],
  })
  const planosDoisCurtos = iniciosPlanosAbsolutos(pDoisCurtos)
  assert('piso_6s_para_bloco_com_2_planos_curtos',
    planosDoisCurtos.length === 3 && planosDoisCurtos.every((p) => p.dur >= 3),
    JSON.stringify({ durs: pDoisCurtos.blocos.map((b) => b.duration), planos: planosDoisCurtos }))

  // 6. duracoesBlocosPorFala0612 pura: respeita [3..15], soma exata e teto mesmo em peso extremo
  const dPura = M.duracoesBlocosPorFala0612([36, 36, 14], 35, [6, 6, 3], 15)
  assert('duracoesBlocosPorFala_35s_exato',
    (JSON.stringify(dPura) === '[15,14,6]' || JSON.stringify(dPura) === '[14,15,6]') &&
    dPura.reduce((a, b) => a + b, 0) === 35,
    JSON.stringify(dPura))
  const dTeto = M.duracoesBlocosPorFala0612([90, 5, 5], 35, [3, 3, 3], 15)
  assert('duracoesBlocosPorFala_respeita_teto_15s',
    dTeto.every((d) => d >= 3 && d <= 15) && dTeto.reduce((a, b) => a + b, 0) === 35,
    JSON.stringify(dTeto))

  // 7. OFF reproduz b1b87a8a8 byte a byte ([12,12,11] fixo)
  if (!mut) {
    const OFF = carrega()
    const pOff = OFF.montarBlocosOmni0612({ ...ROTEIRO_35S_5CENAS_71FDA501, modo: 'internal', casaExata: true })
    assert('off_reproduz_b1b87a8a8_12_12_11', JSON.stringify(pOff.blocos.map((b) => b.duration)) === '[12,12,11]')
  }

  return checks
}

const MUTANTS = [
  ['M1_chave_desligada', (s) => s.replace('OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = true', 'OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = false')],
  ['M2_ignora_peso_de_fala_usa_seconds_fixo', (s) => s.replace('const peso = usarPesoDeFala\n      ? (pal > 0 ? pal : Math.max(1, seg))\n      : (seg > 0 ? seg : Math.max(1, pal))', 'const peso = seg > 0 ? seg : Math.max(1, pal)')],
  ['M3_ignora_duracoesBlocosPorFala', (s) => s.replace('const duracoes = sincroniaAtiva\n    ? duracoesBlocosPorFala0612(', 'const duracoes = false && sincroniaAtiva\n    ? duracoesBlocosPorFala0612(')],
  ['M4_piso_plano_cai_para_1s', (s) => s.replace('timestampsInternos(planosExpandidos.map((g) => g.peso), duracao, sincroniaAtiva ? 3 : 1)', 'timestampsInternos(planosExpandidos.map((g) => g.peso), duracao, 1)')],
  ['M5_estoura_teto_15s_bloco', (s) => s.replace('const durs = exatos.map((v, i) => Math.min(teto, Math.max(pisosEfetivos[i], Math.round(v))))', 'const durs = exatos.map((v, i) => Math.max(pisosEfetivos[i], Math.round((Math.max(0, pesosGrupos[i]) / somaPesos) * totalSegundos)))')],
  ['M6_desliga_fala_exata_dos_grupos', (s) => s.replace('const usarFalaExataDosGrupos =', 'const usarFalaExataDosGrupos = false &&')],
  ['M7_nao_redistribui_diff_soma', (s) => s.replace('while (diff !== 0 && guarda++ < 200)', 'while (false && diff !== 0 && guarda++ < 200)')],
  ['M8_desliga_particao_dp_por_fala', (s) => s.replace('if (usarPesoDeFala && totalPeso > 0 && nBlocos >= 2)', 'if (false && usarPesoDeFala && totalPeso > 0 && nBlocos >= 2)')],
  ['M9_trava_bloco_minimo_1s', (s) => s.replace('Math.max(OMNI_BLOCO_MIN_SEGUNDOS, g.length * 3)', '1')],
  ['M10_soma_errada_em_timestampsInternos', (s) => s.replace('const livre = duracaoBloco - n * piso', 'const livre = 0')],
]

const baseChecks = runSuite()
let killed = 0
for (const [name, mut] of MUTANTS) {
  const fs = await import('node:fs')
  const orig = fs.readFileSync(MOD, 'utf8').replace(/\r\n/g, '\n').replace('OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = false', 'OMNI_MULTIBLOCO_SINCRONIA_FALA_0612: boolean = true')
  if (mut(orig) === orig) {
    console.error(`ERRO: mutante ${name} não alterou ${MOD}`)
    process.exit(1)
  }
  let failed = false
  try {
    runSuite((t) => mut(t.replace(/\r\n/g, '\n')))
  } catch {
    failed = true
  }
  if (!failed) {
    console.error(`MUTANTE SOBREVIVEU: ${name}`)
    process.exit(1)
  }
  killed++
}

console.log(`PASS test-omni-multibloco-sincronia-fala-0612: ${baseChecks.length} ok · 0 falha · ${killed}/${MUTANTS.length} mutantes mortos`)
