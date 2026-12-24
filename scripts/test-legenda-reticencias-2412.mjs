#!/usr/bin/env node
// KINEO-LEGENDA-RETICENCIAS-2412 — as reticências no meio da frase também separam a legenda, com os tempos do filme do farol (conta da casa).
// Offline, sem custo.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/captionScriptSpelling.ts'
const FAROL = 'A lighthouse keeper sees an impossible light in the sea... At midnight, he flashes his beacon into the dark waters. Suddenly, a distant light answers back... from the open ocean. No ships were near, yet the light mirrored his every move... a haunting maritime mystery.'
// O começo de cada palavra, lido da legenda que foi ao ar (vídeo a3bc0595); só a última é estimada.
const T = [0, .32, .58, .88, 1.24, 1.48, 1.94, 2.26, 2.42, 2.62, 3.44, 3.56, 4.38, 4.52, 4.78, 5.24, 5.38, 5.68, 6, 6.2, 7.32, 7.56, 7.76, 8, 8.3, 8.58, 9.06, 9.36, 9.58, 9.78, 11.02, 11.24, 11.44, 11.78, 12.38, 12.58, 12.78, 13, 13.3, 13.56, 13.9, 14.52, 15.02, 15.6, 15.9]
const FIM_DA_FALA = 17.16
const limpa = (w) => w.replace(/^[^\p{L}\p{N}$]+|[^\p{L}\p{N}]+$/gu, '')
const palavras = (r, t = null) => { const ws = r.split(/\s+/).map(limpa).filter(Boolean); return ws.map((word, i) => ({ word, start: t ? t[i] : +(i * .32).toFixed(2), end: t ? t[i + 1] ?? 16.1 : +(i * .32 + .3).toFixed(2), ...(i === ws.length - 1 ? { sentenceEnd: true } : {}) })) }

function confere(troca = (s) => s) {
  const load = createOfflineLoader({ env: { OPENAI_API_KEY: 'offline' }, source: (p, s) => (p.replace(/\\/g, '/').endsWith(MOD) ? troca(s.replace(/\r\n/g, '\n')) : s) })
  const G = load(MOD), F = load('lib/filmes/faceless15.ts'), C = load('lib/compose.ts')
  const quinze = (r, t) => F.agruparLegendaFaceless15(G.grafiaDoRoteiro(palavras(r, t), r), t ? FIM_DA_FALA : 99, undefined, 'en')
  const textos = (r, t) => quinze(r, t).map((b) => b.text.toUpperCase())

  const farol = quinze(FAROL, T), linhas = farol.map((b) => b.text.toUpperCase())
  assert.ok(linhas.includes('HIS EVERY MOVE') && linhas.at(-1) === 'A HAUNTING MARITIME MYSTERY', linhas.join(' | '))
  assert.ok(!linhas.some((l) => /BACK FROM|MOVE A/.test(l)))
  assert.equal(farol.at(-1).words[0].start, 14.52, 'o último bloco só entra quando a fala chega nele')
  assert.equal(linhas.join(' '), palavras(FAROL).map((w) => w.word.toUpperCase()).join(' '), 'nenhuma palavra some ou troca de lugar')
  assert.equal(farol.flatMap((b) => b.words.map((w) => w.start)).join(), T.join(), 'cada palavra no mesmo tempo')
  const longo = C.buildCaptionsFromWhisperWords(G.grafiaDoRoteiro(palavras(FAROL, T), FAROL), FIM_DA_FALA, 0, 4).map((c) => c.text.toUpperCase())
  assert.equal(longo.at(-1), 'A HAUNTING MARITIME MYSTERY', 'o agrupador dos outros filmes também')

  // O corte de cena e o gancho não leem esta marca
  assert.ok(!G.grafiaDoRoteiro(palavras(FAROL, T), FAROL).slice(0, -1).some((w) => w.sentenceEnd))

  const junta = (r, bloco) => assert.ok(textos(r).includes(bloco), `${bloco} em ${textos(r).join(' | ')}`)
  junta('He was using... a $100 bill as bait.', 'HE WAS USING')
  junta('He whispers low as the storm rolls in... and the light blazes to life.', 'AS THE STORM ROLLS IN')
  junta('Preta chora de saudade… até ouvir o assobio.', 'PRETA CHORA DE SAUDADE')

  // Onde não sobra bloco de verdade, continua junto
  const fecha = (r) => { const ts = r.split(/\s+/); return ts.filter((_, i) => G.fechaFraseNoRoteiro(ts, i)).join(' ') }
  for (const [r, quer] of [
    ['He was… gone. Forever', 'gone.'], ['Wait... what was that noise', ''], ['But then, wait... what was that', ''], ['It was a... strange old door', ''],
    ['She opened the... wrong old door', ''], ['Everything stopped... silence, then rain', ''], ['He waited there... Then left', 'there...'], ['It ends here...', ''],
  ]) assert.equal(fecha(r), quer, r)
}
confere()

const mutantes = [
  ['desligado', 'LEGENDA_RETICENCIAS_2412: boolean = true', 'LEGENDA_RETICENCIAS_2412: boolean = false'],
  ['uma palavra antes', 'if (!LEGENDA_RETICENCIAS_2412 || i === 0 ||', 'if (!LEGENDA_RETICENCIAS_2412 ||'],
  ['vírgula logo antes', 'PAUSA_2412.test(tokens[i - 1]) || ', ''],
  ['uma palavra depois', ' || PAUSA_2412.test(tokens[i + 1])', ''],
  ['artigo pendurado', "return !PENDURADA_2412.has(tokens[i].toLowerCase().replace(/[^\\p{L}\\p{N}']/gu, ''))", 'return true'],
]
for (const [nome, a, b] of mutantes) {
  let vivo = true
  try { confere((s) => { assert.ok(s.includes(a), 'mutante sem alvo: ' + nome); return s.replace(a, () => b) }) } catch (e) { if (/sem alvo/.test(e.message)) throw e; vivo = false }
  assert.ok(!vivo, 'mutante vivo: ' + nome)
}
console.log(`PASS legenda nas reticências · ${mutantes.length}/${mutantes.length} mutantes mortos`)
