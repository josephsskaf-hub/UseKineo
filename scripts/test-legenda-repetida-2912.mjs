// LEGENDA-REPETIDA-2912 — a segunda frase que começa com a palavra que fechou a primeira ("a girl named Luna. Luna loved the sea") vai inteira à tela.
// O gaguejo de verdade ("it | it works", sem ponto no meio) continua fora. Offline: executa a função real de lib/compose.ts.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const carrega = (troca) => createOfflineLoader({ env: { OPENAI_API_KEY: 'offline' }, source: (p, s) => (troca && p.replace(/\\/g, '/').endsWith('lib/compose.ts') ? troca(s.replace(/\r\n/g, '\n')) : s) })('lib/compose.ts')
const W = (l) => l.map(([word, start, end, sentenceEnd]) => ({ word, start, end, ...(sentenceEnd ? { sentenceEnd: true } : {}) }))
const tela = (C, w, max = 4) => C.buildCaptionsFromWhisperWords(w, w.at(-1).end + 0.3, 0, max)
const textos = (c) => c.map((x) => x.text)
const faladas = (c) => c.flatMap((x) => x.words.map((w) => w.word))
const luna = (a, b, fim) => W([['named', 0, 0.45], [a, 0.45, 0.95, fim], [b, 1.3, 1.7], ['loved', 1.7, 2], ['the', 2, 2.2], ['sea.', 2.2, 2.8, true]])

export function prova(C) {
  let n = 0
  const ok = (v, m) => { assert.ok(v, m); n++ }
  // 1. fim de frase pela marca do roteiro, ou pela pontuação colada na palavra, em várias escritas
  for (const [a, b, fim] of [['Luna', 'Luna', true], ['Luna.', 'Luna', false], ['Luna!”', 'Luna', false], ['wait…', 'Wait', false], ['Анна.', 'Анна', false], ['露娜。', '露娜', false], ['نور؟', 'نور', false]]) {
    const w = luna(a, b, fim), c = tela(C, w)
    ok(faladas(c).join('|') === w.map((x) => x.word).join('|'), `${a} ${b}: nenhuma palavra falada some da legenda: ${textos(c).join(' / ')}`)
    const segundo = c.find((x) => x.words[0].start >= 1.3)
    ok(segundo?.words[0].word === b && segundo.words[0].start === 1.3, `${a} ${b}: a segunda frase começa pelo nome, no tempo em que ele é falado`)
  }
  // 2. o gaguejo de verdade continua fora
  const gago = W([['I', 0, 0.3], ['really', 0.3, 0.7], ['think', 0.7, 1.1], ['it', 1.1, 1.5], ['it', 1.55, 1.9], ['works', 1.9, 2.3], ['well', 2.3, 2.7], ['here.', 2.7, 3.2, true]])
  ok(faladas(tela(C, gago)).join(' ') === 'I really think it works well here.', 'sem ponto no meio, a repetição é gaguejo: ' + textos(tela(C, gago)).join(' / '))
  // 3. fala sem repetição: nada muda; e o uso como tokenizador (1 e 2 palavras) também não
  const comum = W([['The', 0, 0.3], ['old', 0.3, 0.6], ['ship', 0.6, 1], ['came', 1, 1.4], ['home.', 1.4, 2, true], ['Nobody', 2.3, 2.8], ['waved.', 2.8, 3.4, true]])
  ok(faladas(tela(C, comum)).length === 7, 'fala comum inteira')
  ok(faladas(tela(C, luna('Luna', 'Luna', true), 2)).filter((x) => x === 'Luna').length === 1, 'o uso com duas palavras fica como era')
  return n
}

const total = prova(carrega())
const mutantes = [
  ['sem a regra', " && !doTexto &&", ' &&'],
  ['só a marca do roteiro', "|| /[.!?…؟。！？]", "|| /[\\u0000]"],
  ['só a pontuação colada', 'prevGroup?.[prevGroup.length - 1]?.sentenceEnd === true', 'prevGroup?.[prevGroup.length - 1]?.sentenceEnd === 0'],
  ['todo gaguejo vira texto', 'const doTexto = maxWords > 2 && (', 'const doTexto = maxWords > 2 && (true || '],
  ['o tokenizador muda junto', 'const doTexto = maxWords > 2 && (', 'const doTexto = ('],
]
for (const [nome, de, para] of mutantes) {
  let caiu = false
  const C = carrega((s) => { assert.equal(s.split(de).length, 2, 'a contraprova muda um lugar só: ' + nome); return s.replace(de, () => para) })
  try { prova(C) } catch (e) { if (e?.code !== 'ERR_ASSERTION') throw e; caiu = true }
  assert.ok(caiu, 'a contraprova tem de reprovar: ' + nome)
}
console.log(`Legenda repetida: ${total} conferências, ${mutantes.length}/${mutantes.length} contraprovas`)
