// KINEO-FALA-15S-GRATIS-0212 — guardião da reescrita do roteiro NOSSO do filme grátis de 15 s que passa do que cabe em 15 s.
// Prova OFFLINE (sem OpenAI, sem fal, sem banco): EXECUTA o módulo real transpilado (lib/cinematic/fala15sGratis0212.ts, com a faixa real de
// lib/kling4TrialScript faixaDoKling4NoEscritor) e confere a fiação no escritor (app/api/generate-script/route.ts).
// Caso real (02/12, ideia "Flippy, a little adventurous fish, discovers a colorful coral reef with his fish friends."): 42 palavras na 1ª escrita,
// 36 na 2ª; a faixa do grátis em inglês é 31–32.
// Positivos, negativos (colado da pessoa, pago, 30/60 s, interruptor 'off', dentro da faixa), o laço de até 2 tentativas e MUTANTES que ficam vermelhos.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/fala15sGratis0212.ts'
const ROTA = 'app/api/generate-script/route.ts'
const rota = lf(fs.readFileSync(ROTA, 'utf8'))
const carrega = (mutar = null) => {
  const L = createOfflineLoader({ source: (rel, text) => (mutar && rel.replace(/\\/g, '/').endsWith(MOD) ? mutar(lf(text)) : text) })
  return { m: L(MOD), k: L('lib/kling4TrialScript.ts') }
}
const troca = (src, de, para) => { if (!src.includes(de)) throw new Error('mutante: trecho ausente — ' + de.slice(0, 80)); return src.replace(de, para) }

const SECOES = [{ label: 'HOOK', words: 10 }, { label: 'MICRO REWARD 1', words: 11 }, { label: 'MICRO REWARD 2', words: 10 }, { label: 'PAYOFF', words: 11 }]
const versao = (palavras, extra = {}) => ({ script: `roteiro-${palavras}`, palavras, pisoContado: palavras, estruturaIntacta: true, ...extra })

async function bateria({ m, k }) {
  const falhas = []
  const ok = (cond, nome) => { if (!cond) falhas.push(nome) }
  const EN = k.faixaDoKling4NoEscritor('en', null)
  const PT = k.faixaDoKling4NoEscritor('pt', null)
  ok(EN.min === 31 && EN.max === 32, `faixa en real 31–32 (veio ${EN.min}–${EN.max})`)
  ok(m.FALA_15S_GRATIS_0212 === 'on', 'interruptor nasce on')
  ok(m.FALA_15S_GRATIS_EVENTO_0212 === 'gratis_fala_reescrita_0212', 'nome do evento')
  ok(m.FALA_15S_TENTATIVAS === 2, 'no máximo 2 tentativas')
  const base = { modo: 'on', faixaGratis: EN, pago: false, colado: false, segundosDoFilme: 15 }
  // ── Positivos: o caso real (42 e 36 palavras) e o 1º acima do teto (33) ──
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42 }) === true, 'positivo: 42 palavras (Flippy, 1ª escrita)')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 36 }) === true, 'positivo: 36 palavras (Flippy, 2ª escrita)')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 33 }) === true, 'positivo: 33 palavras (1 acima do teto)')
  ok(m.reescritaSeAplica0212({ ...base, faixaGratis: PT, palavras: 40 }) === true, 'positivo: pt 40 palavras')
  // ── Negativos ──
  ok(m.reescritaSeAplica0212({ ...base, palavras: 32 }) === false, 'negativo: dentro da faixa (32)')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 31 }) === false, 'negativo: no piso (31)')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42, colado: true }) === false, 'negativo: texto colado da pessoa')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42, pago: true }) === false, 'negativo: filme pago')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 90, segundosDoFilme: 30 }) === false, 'negativo: 30 s')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 160, segundosDoFilme: 60 }) === false, 'negativo: 60 s')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42, modo: 'off' }) === false, "negativo: interruptor 'off'")
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42, faixaGratis: null }) === false, 'negativo: sem faixa do grátis')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42, faixaGratis: { min: 40, max: 30 } }) === false, 'na dúvida não age: faixa inválida')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 41.5 }) === false, 'na dúvida não age: contagem não inteira')
  // ── A régua em segundos ──
  const s31 = m.segundosEstimados0212(31, EN), s32 = m.segundosEstimados0212(32, EN), s33 = m.segundosEstimados0212(33, EN)
  ok(s31 <= 15 && s31 > 14.5, `31 palavras ≤ 15 s (veio ${s31})`)
  ok(s32 > 15 && s32 <= 15.5, `32 palavras entre 15 e 15,5 s (veio ${s32})`)
  ok(s33 > 15.5, `33 palavras acima de 15,5 s (veio ${s33})`)
  const o = m.orcamentoDaFala0212(EN)
  ok(o.alvo === 31 && o.min === 31 && o.teto === 31, `orçamento en alvo/min/teto 31 (veio ${JSON.stringify(o)})`)
  ok(m.segundosEstimados0212(o.teto, EN) <= m.FALA_15S_TETO_SEGUNDOS, 'teto do orçamento nunca acima de 15 s')
  const larga = { min: 20, max: 40 }
  const ol = m.orcamentoDaFala0212(larga)
  ok(m.segundosEstimados0212(ol.alvo, larga) <= 14.5 && m.segundosEstimados0212(ol.alvo, larga) >= 13.8, `faixa larga: alvo entre 13,8 e 14,5 s (veio ${ol.alvo})`)
  ok(ol.teto === 39 && m.segundosEstimados0212(ol.teto, larga) <= 15 && m.segundosEstimados0212(ol.teto + 1, larga) > 15, `faixa larga: teto = o que cabe em 15 s (veio ${ol.teto})`)
  // ── Adoção ──
  ok(m.reescritaServe0212({ palavras: 31, pisoContado: 31, estruturaIntacta: true, faixa: EN }) === true, 'adota 31 com estrutura inteira')
  ok(m.reescritaServe0212({ palavras: 32, pisoContado: 32, estruturaIntacta: true, faixa: EN }) === false, 'recusa 32 (acima de 15 s)')
  ok(m.reescritaServe0212({ palavras: 30, pisoContado: 30, estruturaIntacta: true, faixa: EN }) === false, 'recusa 30 (abaixo do piso)')
  ok(m.reescritaServe0212({ palavras: 31, pisoContado: 29, estruturaIntacta: true, faixa: EN }) === false, 'recusa piso contado pelo portão abaixo')
  ok(m.reescritaServe0212({ palavras: 31, pisoContado: 31, estruturaIntacta: false, faixa: EN }) === false, 'recusa estrutura quebrada (fim amputado)')
  // ── O pedido ──
  const p1 = m.pedidoDaFala0212({ palavras: 42, secoes: SECOES, faixa: EN, tentativa: 1 })
  ok(/Rewrite the WHOLE script/.test(p1) && /31 spoken words in total/.test(p1) && /never more than 31/.test(p1), 'pedido: roteiro inteiro, 31 palavras')
  ok(/Do not cut the ending off/.test(p1) && /same concrete answer/.test(p1), 'pedido: nunca amputar, mesma resposta')
  ok(/HOOK: at most \d+ words; MICRO REWARD 1/.test(p1), 'pedido: orçamento por seção')
  const somaOrc = [...p1.matchAll(/at most (\d+) words/g)].reduce((s, x) => s + Number(x[1]), 0)
  ok(somaOrc === 31, `pedido: orçamento soma o alvo (veio ${somaOrc})`)
  const p2 = m.pedidoDaFala0212({ palavras: 42, secoes: SECOES, faixa: EN, tentativa: 2, anterior: 34 })
  ok(/last rewrite still had 34/.test(p2) && !/last rewrite/.test(p1), 'pedido: a 2ª tentativa diz a contagem da 1ª')
  // ── O laço (escritor e medida injetados) ──
  const roda = async (respostas, { prazos = [5000, 5000, 5000], medir = (t) => versao(Number(t)) } = {}) => {
    const chamadas = []; let i = 0, j = 0
    const r = await m.reescreverFala0212({ palavras: 42, secoes: SECOES, faixa: EN, prazoMs: () => prazos[j++] ?? null,
      escrever: async (pedido) => { chamadas.push(pedido); const x = respostas[i++]; if (x instanceof Error) throw x; return x }, medir })
    return { r, chamadas }
  }
  let t = await roda(['31'])
  ok(t.r.script === 'roteiro-31' && t.r.relato.coube && t.r.relato.tentativas === 1 && t.chamadas.length === 1, 'laço: 1ª tentativa serve')
  ok(t.r.relato.segundos_antes > 15.5 && t.r.relato.segundos_depois <= 15 && t.r.relato.palavras_antes === 42 && t.r.relato.palavras_depois === 31, 'relato: segundos e palavras antes/depois')
  t = await roda(['34', '31'])
  ok(t.r.script === 'roteiro-31' && t.r.relato.tentativas === 2 && t.chamadas.length === 2 && /34/.test(t.chamadas[1]), 'laço: 2ª tentativa serve')
  t = await roda(['34', '33', '31'])
  ok(t.r.script === null && t.chamadas.length === 2 && t.r.relato.motivo === 'nao_serve' && !t.r.relato.coube, 'laço: no máximo 2 tentativas, depois o de antes')
  t = await roda(['31'], { prazos: [null] })
  ok(t.r.script === null && t.chamadas.length === 0 && t.r.relato.motivo === 'prazo', 'laço: sem tempo, nem chama')
  t = await roda([null, null])
  ok(t.r.script === null && t.r.relato.motivo === 'sem_texto', 'laço: resposta vazia = o de antes')
  t = await roda([new Error('timeout')])
  ok(t.r.script === null && t.r.relato.motivo === 'erro', 'laço: erro do modelo nunca lança')
  t = await roda(['31'], { medir: () => versao(31, { estruturaIntacta: false }) })
  ok(t.r.script === null, 'laço: versão amputada não entra')
  // ── Fiação no escritor (o bloco novo, depois da apara, com as travas) ──
  const iApara = rota.indexOf('KINEO-K4-FAIXA-TETO-0511 apara: ')
  const iNovo = rota.indexOf('reescritaSeAplica0212({')
  ok(iApara > 0 && iNovo > iApara && iNovo < rota.indexOf('} // KINEO-PRIMEIRO-FILME-2026-10-13 — fim'), 'fiação: depois da apara, dentro do "sem 3ª chamada da história"')
  const bloco = rota.slice(iNovo - 200, rota.indexOf('} // KINEO-PRIMEIRO-FILME-2026-10-13 — fim'))
  ok(/if \(faixaK4 && !faixaK4Pago && reescritaSeAplica0212\(\{ modo: FALA_15S_GRATIS_0212, faixaGratis: faixaK4, pago: false, colado: colado\.pasted, segundosDoFilme: alvoSegundos, palavras: palavrasDoFilmeCurto\(script\) \}\)\)/.test(bloco), 'fiação: só a faixa do grátis, não pago, não colado, 15 s')
  ok(/aparaGuardaARevelacao\(inteiro0212, fim\.script\)/.test(bloco) && /truncatedSentences\(fim\.script\)\.length === 0/.test(bloco) && /looksLikeModelRefusal\(texto\)/.test(bloco), 'fiação: a régua da apara (revelação, frases inteiras, recusa)')
  ok(/name: FALA_15S_GRATIS_EVENTO_0212/.test(bloco) && /await writeServerEvent/.test(bloco), 'fiação: evento novo pelo writeServerEvent')
  ok(/if \(r0212\.script !== null && fim0212\) \{ script = r0212\.script; fimDoFilmeCurto = fim0212 \}/.test(bloco), 'fiação: só troca o roteiro quando uma versão serviu')
  ok(/name: 'script_written'/.test(rota) && /kling4_trim/.test(rota), 'eventos existentes continuam')
  ok((rota.match(/KINEO-FALA-15S-GRATIS-0212/g) ?? []).length >= 2, 'etiqueta no escritor')
  return falhas
}

const verde = await bateria(carrega())
if (verde.length) { console.error('VERMELHO no código real:\n - ' + verde.join('\n - ')); process.exit(1) }
const MUTANTES = [
  ['gatilho vira >= 15', (s) => troca(s, 'return s !== null && s > FALA_15S_GATILHO_SEGUNDOS', 'return s !== null && s > FALA_15S_TETO_SEGUNDOS')],
  ['colado entra', (s) => troca(s, "if (a.modo !== 'on' || a.pago || a.colado ||", "if (a.modo !== 'on' || a.pago ||")],
  ['pago entra', (s) => troca(s, "if (a.modo !== 'on' || a.pago || a.colado ||", "if (a.modo !== 'on' || a.colado ||")],
  ["'off' não desliga", (s) => troca(s, "if (a.modo !== 'on' || ", 'if (')],
  ['30/60 s entram', (s) => troca(s, ' || a.segundosDoFilme !== FALA_15S_SEGUNDOS_DO_FILME', '')],
  ['teto acima de 15 s', (s) => troca(s, 'Math.floor(FALA_15S_TETO_SEGUNDOS * passo + 1e-9)', 'Math.floor(FALA_15S_GATILHO_SEGUNDOS * passo + 1e-9)')],
  ['abaixo do piso adota', (s) => troca(s, ' && a.palavras >= o.min', '').replace(' && a.pisoContado >= o.min', '')],
  ['estrutura ignorada', (s) => troca(s, 'if (!a.estruturaIntacta || !faixaValida(a.faixa)) return false', 'if (!faixaValida(a.faixa)) return false')],
  ['3 tentativas', (s) => troca(s, 'export const FALA_15S_TENTATIVAS = 2', 'export const FALA_15S_TENTATIVAS = 3')],
  ['prazo ignorado', (s) => troca(s, "if (prazo === null) { relato.motivo = 'prazo'; break }", '')],
  ['erro lança', (s) => troca(s, '} catch {\n    relato.motivo = \'erro\'\n  }', '} finally { /* nada */ }')],
  ['alvo abaixo do piso', (s) => troca(s, 'Math.min(teto, Math.max(faixa.min, Math.floor(FALA_15S_ALVO_MAX_SEGUNDOS', 'Math.min(teto, Math.max(0, Math.floor(FALA_15S_ALVO_MAX_SEGUNDOS')],
  ['pedido sem "não amputar"', (s) => troca(s, 'Do not cut the ending off and do not add', 'Do not add')],
  ['faixa inválida age', (s) => troca(s, '!!f && Number.isInteger(f.min) && Number.isInteger(f.max) && f.min > 0 && f.max >= f.min', '!!f')],
]
let mortos = 0
for (const [nome, mutar] of MUTANTES) {
  let falhas
  try { falhas = await bateria(carrega(mutar)) } catch (e) { falhas = ['lançou: ' + (e instanceof Error ? e.message : String(e))] }
  if (falhas.length) mortos++
  else console.error(`MUTANTE VIVO: ${nome}`)
}
console.log(`test-fala-15s-gratis-0212: ${mortos}/${MUTANTES.length} mutantes mortos; código real verde`)
if (mortos !== MUTANTES.length) process.exit(1)
