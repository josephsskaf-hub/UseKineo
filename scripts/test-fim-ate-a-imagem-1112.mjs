// KINEO-FIM-ATE-A-IMAGEM-1112 v2 — guardião offline [CEO 11/12 16:30 · revisão 16:55]. Caso real: filme de prova 44ec2f66 (Gemini Omni
// 15 + 9 + 11 s): a voz leu 96 palavras em 31,2 s e a montagem fechou o filme na voz (31,2 s para 35). A v1 esticava até a imagem útil e o
// planejador largava a âncora da fala (bloco 3 entrava 1,1 s depois da fala dele). v2: só o último bloco toca inteiro, as âncoras mandam e o
// planejador de verdade (planCappedClipTimeline) confere que nenhum bloco entra mais tarde. Tudo com o planejador e o buildCreatomateSource
// reais de lib/compose.ts. Zero rede, zero gasto.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD = 'lib/cinematic/omniFimAteAImagem1112.ts'
const COMPOSE = 'lib/compose.ts'
const carrega = (alvo, muts = {}) => createOfflineLoader({
  source: (rel, text) => { const t = text.replace(/\r\n/g, '\n'); return muts[rel] ? muts[rel](t) : t },
})(alvo)

const CLIPS = [15, 9, 11] // 44ec2f66
const TOL = 0.05
const entradas = (trechos, n) => { const o = new Array(n).fill(null); for (const t of trechos) if (o[t.clip] === null) o[t.clip] = t.time; return o }

// filme sintético do 44ec2f66: 96 palavras espalhadas por igual em 31,2 s; bloco 2 começa na palavra 46, bloco 3 na 69
const PALAVRAS = Array.from({ length: 96 }, (_, k) => (k === 45 || k === 68 ? `word${k}.` : `word${k}`))
const WHISPER = PALAVRAS.map((w, k) => ({ word: w, start: Math.round((k * 31.2 / 96) * 1000) / 1000, end: Math.round(((k + 0.9) * 31.2 / 96) * 1000) / 1000 }))
const BASE = {
  clipUrls: ['https://cdn.example/b1-cafe.mp4', 'https://cdn.example/b2-terminal.mp4', 'https://cdn.example/b3-portao.mp4'],
  clipSeconds: CLIPS,
  clipSpeech: { narrationWords: PALAVRAS, wordStarts: [0, 46, 69] },
  whisperWords: WHISPER,
  voiceoverUrl: 'https://cdn.example/voz-44ec2f66.mp3',
  voiceoverScript: PALAVRAS.join(' '),
  sceneCaptions: ['Bloco 1', 'Bloco 2', 'Bloco 3'],
  duration: 35,
  aspect: '9:16',
  quality: 'cinematic_ai',
  realAudioDuration: 31.2,
  kling4TrialEngine: null,
  seedanceShortFilm: false,
  fimDaCasa2612: true, omniMultiBloco: true,
}
const videos = (src) => (src.elements ?? []).filter((e) => e && e.type === 'video' && e.track === 2)

async function bateria(muts = {}) {
  const M = carrega(MOD, muts)
  const C = carrega(COMPOSE, muts)
  const P = C.planCappedClipTimeline
  const e = (voz, anchors, clips = CLIPS, extra = {}) => M.esticarAteAImagemOmni1112({ fimDaCasa2612: true, omniMultiBloco: true, totalDuration: voz, clipSeconds: clips, anchors, planejar: P, ...extra })
  const naFala = (r, anchors, clips = CLIPS) => { const d = entradas(P({ totalDuration: r.totalDuration, clipSeconds: clips, anchors, trimStart: 0.1, overlap: 0.06, naoReciclar: true }), clips.length); return d.every((t, i) => i === 0 || (t !== null && t <= anchors[i] + TOL)) }
  const r = {}
  // os três casos que a CEO mediu (16:55)
  const a1 = [0, 15, 22.58], r1 = e(31.2, a1)
  r.C1_ceo_31_2_ancoras_15_22_58 = r1.esticou && r1.totalDuration === 33.4 && naFala(r1, a1)
  const a2 = [0, 14.35, 21.93], r2 = e(31.2, a2)
  r.C2_44ec2f66_entradas_reais_32_7 = r2.esticou && r2.totalDuration === 32.7 && naFala(r2, a2)
  const a3 = [0, 13, 20], r3 = e(28, a3)
  r.C3_ceo_voz_28_ancoras_13_20 = r3.esticou && r3.totalDuration === 30.8 && naFala(r3, a3)
  // a prova do planejador: bloco do meio curto demais para a fala dele — esticar atrasaria a entrada → não estica
  const r4 = e(24, [0, 8, 16], [15, 5, 11])
  r.C4_atrasaria_bloco_nao_estica = !r4.esticou && r4.motivo === 'atrasaria_bloco' && r4.totalDuration === 24
  // portas
  r.C5_sem_ancoras_nao_estica = e(31.2, null).motivo === 'sem_ancoras' && !e(31.2, [0, 15]).esticou
  r.C6_voz_ja_cobre = e(33.4, a1).motivo === 'voz_ja_cobre'
  r.C7_rabo_max_5 = (() => { const x = e(18, [0, 10, 17]); return x.esticou && x.totalDuration === 23 && x.raboSegundos === 5 })() // sem o teto iria a 27,8 s
  r.C8_fora_do_multibloco_e_chave = !M.esticarAteAImagemOmni1112({ omniMultiBloco: false, totalDuration: 31.2, clipSeconds: CLIPS, anchors: a1, planejar: P }).esticou &&
    !e(31.2, a1, CLIPS, { modo: 'off' }).esticou && M.FIM_ATE_A_IMAGEM_1112 === 'public'
  // ponta a ponta no buildCreatomateSource real: 44ec2f66 com âncoras da fala
  const s = C.buildCreatomateSource({ ...BASE })
  const v = videos(s)
  const ancorasReais = C.clipSpeechAnchors({ narrationWords: PALAVRAS, wordStarts: [0, 46, 69], whisperWords: WHISPER, speechSeconds: 31.2 })
  r.C9_ponta_a_ponta_estica_e_sincroniza = s.duration > 31.2 && s.duration >= 32.5 && s.duration <= 34.52 &&
    v.length === 3 && JSON.stringify(v.map((x) => x.source)) === JSON.stringify(BASE.clipUrls) &&
    v.every((x, i) => i === 0 || x.time <= ancorasReais[i] + TOL)
  // sem a fala assinada (clipSpeech) o filme fica na voz, como antes
  const s2 = C.buildCreatomateSource({ ...BASE, clipSpeech: null })
  r.C10_sem_fala_assinada_fica_na_voz = s2.duration === 31.7 // KINEO-FOLGA-NO-FIM-2612 — a voz mais meio segundo
  return r
}

const fonte = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const troca = (rel, de, para) => ({ [rel]: (s) => { if (s.split(de).length !== 2) throw new Error(`âncora do mutante ausente: ${de.slice(0, 70)}`); return s.replace(de, para) } })
const MUTANTES = {
  M1_chave_off: troca(MOD, "FIM_ATE_A_IMAGEM_1112: ModoFimAteAImagem1112 = 'public'", "FIM_ATE_A_IMAGEM_1112: ModoFimAteAImagem1112 = 'off'"),
  M2_v1_imagem_inteira: troca(MOD, 'Math.min(util, entradaUltimo + caps[n - 1], voz + RABO_MAX_1112)', 'Math.min(util, voz + RABO_MAX_1112)'),
  M3_sem_teto_de_rabo: troca(MOD, 'Math.min(util, entradaUltimo + caps[n - 1], voz + RABO_MAX_1112)', 'Math.min(util, entradaUltimo + caps[n - 1])'),
  M4_sem_prova_do_planejador: troca(MOD, '    if (d > limite) return fica(\'atrasaria_bloco\', entradaUltimo)\n', ''),
  M5_estica_sem_ancoras: troca(MOD, "  if (!Array.isArray(anc) || anc.length !== clips.length || !anc.every((t) => typeof t === 'number' && Number.isFinite(t) && t >= 0)) return fica('sem_ancoras')\n", ''),
  M6_compose_sem_ancoras: troca(COMPOSE, 'anchors: ancorasAteAImagem1112, planejar: planCappedClipTimeline', 'anchors: null, planejar: planCappedClipTimeline'),
  M7_compose_nao_aplica: troca(COMPOSE, '    totalDuration = ateAImagem1112.totalDuration\n', ''),
  M8_sem_tolerancia_zero: troca(MOD, 'TOLERANCIA_ENTRADA_1112 = 0.05', 'TOLERANCIA_ENTRADA_1112 = 5'),
}

console.log('KINEO-FIM-ATE-A-IMAGEM-1112 v2 — base')
for (const [k, v] of Object.entries(await bateria())) checa(k, v === true)
// a ordem na montagem: depois do fim 0612, antes do TIKTOK-61
const comp = fonte(COMPOSE)
const iF = comp.indexOf('const fimOmniMultiBloco0612 = limitarFimOmniMultiBloco0612(')
const iE = comp.indexOf('const ateAImagem1112 = esticarAteAImagemOmni1112(')
const iT = comp.indexOf('TIKTOK-61: total ${totalDuration}s abaixo do piso')
checa('ordem_fim0612_esticao_tiktok61', iF > 0 && iE > iF && iT > iE)
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let morreu
  try { morreu = Object.values(await bateria(muts)).some((v) => v !== true) } catch (err) { morreu = !/âncora do mutante ausente/.test(String(err?.message)); if (!morreu) console.log('  ' + err.message) }
  if (morreu) mortos++
  checa(`${nome} morre`, morreu)
}
console.log(`\nResumo test-fim-ate-a-imagem-1112: ${ok} ok, ${falhas.length} falha(s) · mutantes mortos ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(' | ')); process.exit(1) }
