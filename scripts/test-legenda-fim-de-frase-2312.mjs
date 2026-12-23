#!/usr/bin/env node
// KINEO-LEGENDA-FIM-DE-FRASE-2312 — o bloco da legenda não atravessa o fim de uma frase do roteiro.
//   A · base (sem o conserto) reprova: com o Whisper sem pontuação num ponto, um bloco junta duas frases.
//   B · com o conserto: nenhum bloco atravessa, nos dois agrupadores (filme de 15 s e o de sempre).
//   C · nada mais muda: mesmas palavras, mesma ordem, mesmo tempo, mesmos cortes de cena.
//   D · abreviação, inicial, número, item de lista e reticências no meio da frase não cortam.
//   E · voz que não é o roteiro, desligado e entradas ruins: intacto.
//   F · as duas rotas usam a marca (prévia e versão limpa).
// Textos inventados para o teste. Offline, sem custo. Rodar: node scripts/test-legenda-fim-de-frase-2312.mjs
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const BASE = '555369814'
let falhas = 0, n = 0
const ok = (nome, c, extra = '') => { n++; if (!c) falhas++; console.log(`${c ? 'ok  ' : 'FALHA'} ${nome}${c || !extra ? '' : ` → ${extra}`}`) }
const deBase = (p) => execFileSync('git', ['show', `${BASE}:${p}`], { encoding: 'utf8' })
const env = { OPENAI_API_KEY: 'offline' }
const carregar = (velho) => {
  const load = createOfflineLoader({ env, source: (p, s) => { const q = p.replace(/\\/g, '/'); for (const f of ['lib/compose.ts', 'lib/filmes/faceless15.ts', 'lib/captionScriptSpelling.ts']) if (velho && q.endsWith(f)) return deBase(f); return s } })
  return { C: load('lib/compose.ts'), F: load('lib/filmes/faceless15.ts'), G: load('lib/captionScriptSpelling.ts') }
}
const novo = carregar(false), velho = carregar(true)

// Whisper sintético: palavras sem pontuação, sem pausa; só os fins de frase em `ouvidos` chegam marcados.
const whisper = (txt, ouvidos = []) => {
  let t = 0, fim = -1
  return txt.split(/\s+/).map((bruto) => {
    const word = bruto.replace(/[^\p{L}\p{M}\p{N}'.,-]|[.,]+$/gu, ''), start = +t.toFixed(3); t += 0.32
    if (/[.!?…।]["”»]*$/.test(bruto)) fim++
    return { word, start, end: +(t - 0.02).toFixed(3), ...(/[.!?…।]["”»]*$/.test(bruto) && ouvidos.includes(fim) ? { sentenceEnd: true } : {}) }
  })
}
const ROTEIROS = {
  en: 'The lamp went out at noon. Nobody touched the old switch. "Who is there?" asked the keeper. The door answered with a slow knock.',
  pt: 'O farol apagou ao meio-dia. Ninguém tocou na chave. O guarda perguntou: "Quem está aí?" A porta respondeu com uma batida.',
  es: 'El faro se apagó. ¿Quién tocó la llave? Nadie lo sabe todavía. La puerta respondió con un golpe lento.',
  hi: 'दीपक बुझ गया। किसी ने चाबी नहीं छुई। दरवाज़ा धीरे से खुला।',
  tr: 'Eski lamba dün öğlen aniden söndü. Kimse anahtara hiç dokunmadı. Kapı sabah yavaşça açıldı.',
}
const chave = (w) => novo.G.chaveDaPalavra(w)
const atravessa = (blocos, roteiro) => {
  const toks = roteiro.split(/\s+/); let k = 0; const maus = []
  for (const b of blocos) { const ws = b.text.split(/\s+/).filter((w) => chave(w)); ws.forEach((w, i) => { if (chave(toks[k]) !== chave(w)) maus.push(`ordem: ${w}`); if (i < ws.length - 1 && /[.!?…।]["”»]*$/.test(toks[k])) maus.push(b.text); k++ }) }
  if (k !== toks.length) maus.push(`palavras ${k}/${toks.length}`)
  return maus
}
const blocosF = (m, r, W) => m.F.agruparLegendaFaceless15(m.G.grafiaDoRoteiro(W, r), 99)
const blocosC = (m, r, W) => m.C.buildCaptionsFromWhisperWords(m.G.grafiaDoRoteiro(W, r), 99, 0, 4)

for (const [lg, r] of Object.entries(ROTEIROS)) {
  const W = whisper(r, [0])
  ok(`A ${lg}: a base atravessa a frase (defeito reproduzido)`, [[0], [1], [2]].some((o) => atravessa(blocosF(velho, r, whisper(r, o)), r).length > 0))
  ok(`B ${lg}: filme de 15 s não atravessa`, [[0], [1], [2]].every((o) => atravessa(blocosF(novo, r, whisper(r, o)), r).length === 0), atravessa(blocosF(novo, r, W), r).join(' | '))
  ok(`B ${lg}: agrupador de sempre não atravessa`, atravessa(blocosC(novo, r, W), r).length === 0, atravessa(blocosC(novo, r, W), r).join(' | '))
  ok(`B ${lg}: Whisper sem nenhuma pontuação também`, atravessa(blocosF(novo, r, whisper(r)), r).length === 0)
  const a = velho.G.grafiaDoRoteiro(W, r), d = novo.G.grafiaDoRoteiro(W, r)
  const sem = (ws) => JSON.stringify(ws.map(({ quebraLegenda, ...w }) => w))
  ok(`C ${lg}: palavras, tempo e sentenceEnd idênticos`, sem(a) === sem(d))
  ok(`C ${lg}: cortes de cena idênticos`, JSON.stringify(velho.C.sentenceStartTimes(a)) === JSON.stringify(novo.C.sentenceStartTimes(d)))
  const tempos = (bs) => JSON.stringify(bs.flatMap((b) => b.words.map((w) => [w.word, w.start, w.end])))
  ok(`C ${lg}: cada palavra na tela no mesmo tempo`, tempos(blocosF(velho, r, W)) === tempos(blocosF(novo, r, W)))
}
// Whisper que já pontua tudo: byte a byte
for (const [lg, r] of Object.entries(ROTEIROS)) {
  const W = whisper(r, [0, 1, 2, 3, 4])
  const limpo = (bs) => JSON.stringify(bs.map((b) => b.text))
  if (lg !== 'pt') ok(`C ${lg}: com o Whisper pontuando tudo, os mesmos blocos`, limpo(blocosF(velho, r, W)) === limpo(blocosF(novo, r, W)), `${limpo(blocosF(velho, r, W))} × ${limpo(blocosF(novo, r, W))}`)
}
const fecha = (t) => { const ts = t.split(/\s+/); return ts.filter((_, i) => novo.G.fechaFraseNoRoteiro(ts, i)).join(' ') }
for (const [t, e] of [
  ['Dr. Lee met Mr. Fox today. They left', 'today.'], ['The U.S. team won. Then', 'won.'], ['J. R. Stone ran. Fast', 'ran.'],
  ['Apollo No. 7 flew. Again', 'flew.'], ['No. Never again', 'No.'], ['It cost 3.5 million. Then', 'million.'], ['It was 1950. Then', '1950.'],
  ['1. Drink water. 2. Walk a lot. 3. Sleep', 'water. lot.'], ['He was… gone. Forever', 'gone.'], ['He waited... Then left', 'waited...'],
  ['She said: "Run!" Now', 'said: "Run!"'], ['Tip: drink more', ''], ['Remember this rule: drink more', 'rule:'], ['One line only.', ''],
]) ok(`D "${t}"`, fecha(t) === e, fecha(t))

const r = ROTEIROS.en
const outra = whisper('completely different words were spoken by some other person in this recording today')
ok('E outra fala: intacto', novo.G.marcarFimDeFraseDoRoteiro(outra, r) === outra)
const W = whisper(r)
ok('E desligado: intacto', novo.G.marcarFimDeFraseDoRoteiro(W, r, false) === W)
ok('E vazio e nulo não lançam', novo.G.marcarFimDeFraseDoRoteiro([], r).length === 0 && novo.G.marcarFimDeFraseDoRoteiro(null, r) === null && novo.G.marcarFimDeFraseDoRoteiro(W, null) === W)
ok('E ligado para todas as contas', novo.G.LEGENDA_FIM_DE_FRASE_2312 === true)

const rota = readFileSync('app/api/compose/route.ts', 'utf8'), limpa = readFileSync('app/api/compose/unlock/route.ts', 'utf8')
const iM = rota.indexOf('grafia.words = marcarFimDeFraseDoRoteiro(grafia.words, scaledScript)')
ok('F prévia: marca antes de legendaWords e depois do roteiro inteiro', iM > rota.indexOf('roteiroInteiroNaLegenda(grafia.words, scaledScript)') && iM < rota.indexOf('const legendaWords: WhisperWord[]') && iM > 0)
ok('F versão limpa: passa por grafiaDoRoteiro', (limpa.match(/grafiaDoRoteiro\(whisperWords, scaledScript\)/g) ?? []).length === 2)
console.log(`${n - falhas}/${n}`)
process.exit(falhas ? 1 : 0)
