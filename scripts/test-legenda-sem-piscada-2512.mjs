#!/usr/bin/env node
// KINEO-LEGENDA-SEM-PISCADA-2512 — guardião: nenhum pedaço de legenda fica menos de 0,4 s na tela quando há vizinho da mesma frase que caiba.
//   D · o defeito do filme de teste: "paid for with the story" sai junto; e as outras causas (duas palavras no mesmo instante, última palavra colada no fim).
//   P · propriedades em 600 falas sorteadas (tempos e pontuação variados): mesmas palavras, mesma ordem, mesmos tempos; nunca atravessa fim de frase; nunca mais piscadas do que a versão de antes;
//       fala sem piscada sai byte a byte igual à de antes.
//   I · intocados: uso como tokenizador (1 e 2 palavras), frase curtíssima sozinha, número preso ao nome, negação inteira no pedaço dela.
//   M · contraprovas: cada pedaço da regra, quando quebrado, reprova.
// Offline, sem rede, sem custo. Rodar: node scripts/test-legenda-sem-piscada-2512.mjs · só o caso do defeito e as propriedades: MUTANTES=0
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'); process.chdir(RAIZ)
const BASE = '6de827b51', MIN = 0.4
const carrega = (troca) => createOfflineLoader({ env: { OPENAI_API_KEY: 'offline' }, source: (p, s) => { const q = p.replace(/\\/g, '/'); return troca ? troca(q, s) : s } })
const composeDeAntes = execFileSync('git', ['show', `${BASE}:lib/compose.ts`], { encoding: 'utf8', maxBuffer: 1 << 26 })
const antes = carrega((q, s) => (q.endsWith('lib/compose.ts') ? composeDeAntes : s))('lib/compose.ts')

// tempos de palavra: [palavra, início, fim, fim de frase?]
const W = (l) => l.map(([word, start, end, sentenceEnd]) => ({ word, start, end, ...(sentenceEnd ? { sentenceEnd: true } : {}) }))
const DEFEITO = W([['He', 28.25, 28.33], ['hands', 28.36, 28.52], ['it', 28.54, 28.7], ['back', 28.74, 29.1], ['repaired', 29.4, 29.95], ['for', 30.11, 30.15], ['free,', 30.16, 30.6], ['paid', 30.93, 30.96], ['for', 30.97, 31.04], ['with', 31.06, 31.2], ['the', 31.22, 31.45], ['story', 31.5, 31.8], ['behind', 31.83, 32.1], ['it.', 32.14, 32.6, true]])
const EMPATE = W([['Every', 0, 0.3], ['night', 0.32, 0.6], ['the', 0.62, 0.7], ['lamp', 0.72, 1.1], ['glows', 1.12, 1.5, true], ['He', 2, 2.2], ['walks', 2.2, 2.2], ['home', 2.2, 2.6], ['alone', 2.62, 3.1, true]])
const COLADA = W([['The', 0, 0.2], ['old', 0.22, 0.5], ['ship', 0.52, 0.9], ['came', 0.92, 1.3], ['home', 1.32, 1.34]])

const MUITO = W([['Very,', 0, 0.45], ['very,', 0.5, 0.95], ['fast.', 1, 1.25, true]])
const MUITO_ANTES = W([['It', 0, 0.1], ['ran', 0.12, 0.3], ['very,', 0.32, 0.8], ['very,', 0.85, 1.3], ['fast.', 1.35, 1.6, true]])
const ATRASO = W([['The', 0, 0.2], ['old', 0.22, 0.4], ['ship,', 0.42, 0.95], ['home.', 1, 1.45, true]])

const PAUSA = W([['He', 0, 0.3], ['waited', 0.3, 0.7], ['quietly,', 0.7, 1], ['gone.', 2.5, 2.7, true]]), PAUSA2 = W([['The', 0, 0.2], ['door', 0.2, 0.5], ['opened', 0.5, 0.9], ['and', 2.1, 2.2], ['vanished.', 2.22, 2.45, true]])
const OH = W([['Oh', 0, 0.06], ['wait!', 0.37, 1, true]])
const MISTO = W([['今、', 0, 0.18], ['New', 0.2, 0.43], ['York', 0.45, 0.68], ['City', 0.7, 0.98]]), MISTO2 = W([['AI،', 0, 0.18], ['عام', 0.2, 0.5], ['١٩٢٢', 0.52, 0.98]]), MISTO3 = W([['AI،', 0, 0.18], ['AI', 0.2, 0.3], ['عام', 0.32, 0.5], ['١٩٢٢', 0.52, 0.98]]), PURO = W([['今、', 0, 0.18], ['町は', 0.2, 0.6], ['静か', 0.62, 1.1]])

const caixa = (C, w, max = 4, fim = null) => C.buildCaptionsFromWhisperWords(w, fim ?? w.at(-1).end + 0.02, 0, max)
const piscadas = (l, fim) => l.filter((c, i) => (l[i + 1]?.words[0].start ?? fim - (i ? 0.15 : 0)) - c.words[0].start < MIN) // a tela atrasa 0,15 s cada pedaço depois do primeiro, e o último perde isso
const textos = (l) => l.map((c) => c.text.replace(/[.,]/g, ''))
let semente = 7; const sorte = () => (semente = (semente * 1103515245 + 12345) % 2147483648) / 2147483648
const VOC = 'the a of for with to in and he she it paid old lamp ship river quiet home found never not no war train 1936 three people gold watch opened slowly before every night story behind door'.split(' ')
function fala() {
  const n = 6 + Math.floor(sorte() * 26), out = []; let t = 0
  for (let i = 0; i < n; i++) {
    const p = VOC[Math.floor(sorte() * VOC.length)], r = sorte(), fimDeFrase = r > 0.88 || i === n - 1, virgula = !fimDeFrase && r > 0.78
    if (i && sorte() < 0.07) { const u = out[out.length - 1]; if (!u.sentenceEnd) { u.word = u.word.replace(/,$/, '') + ','; out.push({ word: u.word, start: +t.toFixed(3), end: +(t + 0.05).toFixed(3) }); t += 0.05 + sorte() * 0.06 } }
    const d = sorte() < 0.12 ? sorte() * 0.05 : 0.1 + sorte() * 0.35
    out.push({ word: p + (fimDeFrase ? '.' : virgula ? ',' : ''), start: +t.toFixed(3), end: +(t + d).toFixed(3), ...(fimDeFrase ? { sentenceEnd: true } : {}) })
    t += d + (fimDeFrase ? 0.1 + sorte() * 0.4 : virgula ? sorte() * 0.2 : sorte() < 0.1 ? 0.35 : sorte() * 0.06)
  }
  return out
}
semente = 7; const FALAS = Array.from({ length: 600 }, fala), ANTES = FALAS.map((w) => caixa(antes, w))

function provas(C) {
  const e = [], ok = (c, m) => { if (!c) e.push(m) }
  const d = textos(caixa(C, DEFEITO))
  ok(d.some((t) => /^paid for with the story$/i.test(t)), `D "paid" sozinha: ${d.join(' | ')}`)
  ok(piscadas(caixa(C, DEFEITO), 32.62).length === 0, 'D o filme de teste ainda pisca')
  ok(piscadas(caixa(antes, DEFEITO), 32.62).length === 1, 'D o caso deixou de provar o defeito na versão de antes')
  ok(piscadas(caixa(C, EMPATE), 3.12).length === 0, `D duas palavras no mesmo instante: ${textos(caixa(C, EMPATE)).join(' | ')}`)
  for (const [w, fim, nome] of [[MUITO, 1.25, 'Very, very, fast'], [MUITO_ANTES, 1.6, 'It ran very, very, fast']]) { const l = caixa(C, w, 4, fim).flatMap((c) => c.words.map((x) => x.word)); ok(l.length === w.length, `D "${nome}" perdeu palavra: ${l.join(' ')}`) }
  { const l = caixa(C, ATRASO, 4, 1.45), u = l.at(-1); ok(u.duration >= MIN, `D o último pedaço fica só ${u.duration} s na tela`); ok(caixa(antes, ATRASO, 4, 1.45).at(-1).duration < MIN, 'D o caso do atraso deixou de provar o defeito') }
  for (const [w, fim] of [[PAUSA, 2.75], [PAUSA2, 2.48]]) for (const c of caixa(C, w, 4, fim)) c.words.forEach((x, i) => { if (i) ok(x.start - c.words[i - 1].end < MIN, `D "${x.word}" aparece ${(x.start - c.time).toFixed(1)} s antes de ser dita: ${c.text}`) })
  ok(caixa(C, OH, 4, 1.02).length === 2, `D juntou por cima de 0,31 s de silêncio: ${textos(caixa(C, OH, 4, 1.02)).join(' | ')}`)
  { const l = caixa(C, MISTO, 4, 1).map((c) => c.text).join('|'); ok(/New York City/.test(l), `D alfabetos misturados perderam o espaço: ${l}`) }
  { const l = caixa(C, MISTO2, 4, 1); ok(!l.some((c) => /AI/.test(c.text) && /عام/.test(c.text)), `D latim e árabe no mesmo pedaço: ${l.map((c) => c.text).join('|')}`) }
  { const n = caixa(C, MISTO3, 4, 1), a = caixa(antes, MISTO3, 4, 1); ok(JSON.stringify(n) === JSON.stringify(a), `D repetida na emenda: ${n.map((c) => c.text).join('|')}`) }
  { const l = caixa(C, PURO, 4, 1.12).map((c) => c.text); ok(l.length === 1 && l[0].includes('今、町は'), `D japonês com japonês deveria juntar: ${l.join('|')}`) }
  ok(textos(caixa(C, COLADA, 4, 1.36)).length === 1, `D última palavra colada no fim: ${textos(caixa(C, COLADA, 4, 1.36)).join(' | ')}`)
  let sararam = 0, eram = 0, ficaram = 0, cruzou = 0, piorou = 0, mexeuEmBoa = 0, perdeu = 0, grande = 0, partiuNao = 0, soltoNumero = 0, cruzouPausa = 0
  FALAS.forEach((w, k) => {
    const a = ANTES[k], n = caixa(C, w), fim = w.at(-1).end + 0.02, pa = piscadas(a, fim), pn = piscadas(n, fim)
    eram += pa.length; ficaram += pn.length
    if (pn.length > pa.length) piorou++
    if (!pa.length && JSON.stringify(a) !== JSON.stringify(n)) mexeuEmBoa++
    // palavras: as mesmas, na ordem e no tempo (a trava do gaguejo já tirava a repetida na emenda; juntar pedaços só pode devolver palavra falada)
    const seqN = n.flatMap((c) => c.words), falada = w.map((x) => `${x.word}@${x.start}`), daN = seqN.map((x) => `${x.word}@${x.start}`)
    let j = 0; for (const x of daN) { while (j < falada.length && falada[j] !== x) j++; j++ } if (j > falada.length || daN.length < a.flatMap((c) => c.words).length) perdeu++
    for (const c of n) {
      const meio = c.words.slice(0, -1).filter((x) => w.find((y) => y.start === x.start && y.word === x.word)?.sentenceEnd)
      if (meio.length) cruzou++
      c.words.forEach((x, i) => { if (i && x.start - c.words[i - 1].end >= 0.28 && !a.some((y) => y.words.some((z, m) => m && z.start === x.start))) cruzouPausa++ })
      if (c.words.length > 5 && !a.some((x) => x.text === c.text)) grande++
    }
    // pedaço da negação de antes continua inteiro em algum pedaço de agora
    for (const c of a) if (c.words.length > 4 && !n.some((x) => x.text.includes(c.text))) partiuNao++
    n.forEach((c, i) => { if (/^\d/.test(c.words[0].word) && n[i - 1] && !a.some((x) => x.words[0].start === c.words[0].start)) soltoNumero++ })
    if (pn.length < pa.length) sararam++
  })
  ok(eram > 150, `P poucas piscadas sorteadas (${eram})`)
  ok(ficaram <= eram * 0.4, `P piscadas: eram ${eram}, ficaram ${ficaram}`)
  ok(!piorou, `P ${piorou} fala(s) com mais piscadas do que antes`); ok(!mexeuEmBoa, `P ${mexeuEmBoa} fala(s) sem piscada saíram diferentes`)
  ok(!perdeu, `P ${perdeu} fala(s) perderam palavra, ordem ou tempo`); ok(!cruzou, `P ${cruzou} pedaço(s) atravessam o fim da frase`)
  ok(!cruzouPausa, `P ${cruzouPausa} palavra(s) aparecem depois de uma pausa no mesmo pedaço`)
  ok(!grande, `P ${grande} pedaço(s) passam do teto`); ok(!partiuNao, `I ${partiuNao} pedaço(s) da negação partidos`); ok(!soltoNumero, `I ${soltoNumero} número(s) soltos do nome`)
  // I
  for (const m of [1, 2]) ok(FALAS.slice(0, 60).every((w) => JSON.stringify(caixa(C, w, m)) === JSON.stringify(caixa(antes, w, m))), `I o uso com ${m} palavra(s) mudou`)
  const curta = W([['Why?', 0, 0.2, true], ['He', 0.22, 0.4], ['left', 0.42, 0.9], ['town.', 0.92, 1.4, true]])
  ok(textos(caixa(C, curta))[0] === 'Why?', `I a pergunta curta foi colada na frase seguinte: ${textos(caixa(C, curta)).join(' | ')}`)
  const larga = W([["Unquestionably,", 0, 0.2], ["extraordinary", 0.22, 0.9], ["international", 0.92, 1.6], ["telecommunications", 1.62, 2.4, true]])
  ok(caixa(C, larga).length === 2, `I o pedaço passou das linhas da pílula: ${textos(caixa(C, larga)).join(" | ")}`)
  C.__conta = { eram, ficaram, sararam }
  return e
}
const C = carrega(null)('lib/compose.ts'), e = provas(C)
if (e.length) { console.log('FAIL\n' + e.join('\n')); process.exit(1) }
if (process.env.MUTANTES === '0') { console.log('ok (sem contraprovas)', JSON.stringify(C.__conta)); process.exit(0) }
const LIB = 'lib/legendaSemPiscada2512.ts', K = 'lib/compose.ts'
const MUT = [
  ['a regra desligada', K, 'if (maxWords > 2) groups.splice(0', 'if (false) groups.splice(0'],
  ['vale também para o tokenizador', K, 'if (maxWords > 2) groups.splice(0', 'if (maxWords > 0) groups.splice(0'],
  ['mínimo quase zero', LIB, 'PISCADA_MINIMA_S_2512 = 0.4', 'PISCADA_MINIMA_S_2512 = 0.03'],
  ['atravessa a frase para a frente', LIB, '!repetida(i) && !fechaAFrase(g[i]) &&', '!repetida(i) &&'],
  ['atravessa a frase para trás', LIB, '!repetida(i - 1) && !fechaAFrase(antes) &&', '!repetida(i - 1) &&'],
  ['sem teto de palavras', LIB, 'p.length <= a.maxPalavras + 1 && a.cabe(p)', 'a.cabe(p)'],
  ['teto sem a palavra a mais', LIB, 'p.length <= a.maxPalavras + 1 &&', 'p.length <= a.maxPalavras &&'],
  ['não junta com o anterior', LIB, "if (antes?.length &&", "if (false && antes?.length &&"],
  ['não junta com o seguinte', LIB, 'if (depois?.length && !repetida(i)', 'if (false && !repetida(i)'],
  ['a repetida perde a vez', LIB, 'depois?.length && !repetida(i) &&', 'depois?.length &&'],
  ['a repetida de trás perde a vez', LIB, 'antes?.length && !repetida(i - 1) &&', 'antes?.length &&'],
  ['esquece a repetida da emenda', LIB, ' && (y.length < 2 || !a.igual(x[x.length - 1].word, y[0].word) || a.combina(x, y.slice(1)))', ''],
  ['junta por cima da pausa', LIB, 'y[0].start - x[x.length - 1].end < a.pausa && ', ''],
  ['não olha a emenda para a frente', LIB, 'emendam(g[i], depois) && ', ''],
  ['não olha a emenda para trás', LIB, 'emendam(antes, g[i]) && ', ''],
  ['esquece o espaço', K, '(j === `${a} ${b}` || j === a + b) && ', ''],
  ['esquece o sentido da leitura', K, ' && (textDirectionOf(a) ?? ACTIVE_CAPTION_RTL) === (textDirectionOf(b) ?? ACTIVE_CAPTION_RTL)', ''],
  ['só aceita com espaço', K, '(j === `${a} ${b}` || j === a + b)', '(j === `${a} ${b}`)'],
  ['esquece o atraso do último', LIB, '(i > 0 ? a.atraso : 0)', '0'],
  ['perde o pedaço juntado', LIB, 'g.splice(i, 2, [...g[i], ...depois])', 'g.splice(i, 2, [...depois])'],
  ['para na primeira piscada', LIB, 'mudou = true; i--; continue }', 'mudou = true; break }'],
  ['ignora a pílula cheia', LIB, '+ 1 && a.cabe(p)', '+ 1'],
  ['troca a ordem', LIB, '[...antes, ...g[i]]); mudou', '[...g[i], ...antes]); mudou'],
]
let vivos = []
for (const [nome, arq, de, para] of MUT) {
  let trocou = false
  const M = carrega((q, s) => { if (!q.endsWith(arq)) return s; if (s.split(de).length !== 2) throw new Error('alvo da contraprova: ' + nome); trocou = true; return s.replace(de, () => para) })
  let r; try { r = provas(M('lib/compose.ts')) } catch (x) { if (/alvo da contraprova/.test(x.message)) throw x; r = ['quebrou'] }
  if (!trocou || !r.length) vivos.push(nome)
}
if (vivos.length) { console.log('FAIL contraprovas vivas: ' + vivos.join(' · ')); process.exit(1) }
console.log(`ok: legenda sem piscada (${JSON.stringify(C.__conta)}; ${MUT.length}/${MUT.length} contraprovas reprovadas)`)
