// KINEO-FALA-15S-GRATIS-0212 — guardião da reescrita do roteiro NOSSO do filme grátis de 15 s que passa do que cabe em 15 s.
// Prova OFFLINE (sem OpenAI, sem fal, sem banco): EXECUTA o módulo real transpilado (lib/cinematic/fala15sGratis0212.ts, com a faixa real de
// lib/kling4TrialScript faixaDoKling4NoEscritor) e confere a fiação no escritor (app/api/generate-script/route.ts).
// Caso real (02/12, ideia "Flippy, a little adventurous fish, discovers a colorful coral reef with his fish friends."): 42 palavras na 1ª escrita,
// 36 na 2ª; a faixa do grátis em inglês é 31–32.
// Positivos, negativos (colado da pessoa, pago, 30/60 s, interruptor 'off', dentro da faixa), o laço de até 2 tentativas e MUTANTES que ficam vermelhos.
// VOLTA 2 (os 3 BLOQUEIA do revisor independente): (1) conta 'region_paid_only' com saldo 0 não entra — só admissão provada pelo perfil;
// (2) candidato de 31 palavras que NEGA a revelação ("flooded" → "never flooded") é recusado e o próximo fiel é adotado; (3) orçamento: 2ª
// chamada que estoura + evento lento de 4,5 s não seguram a rota — cada chamada aborta e a espera acaba no prazo, mesmo com transporte que
// ignora o sinal; o evento vai para depois da resposta ou espera no máximo o teto. Transporte SIMULADO: nenhuma chamada à OpenAI.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/fala15sGratis0212.ts'
const ROTA = 'app/api/generate-script/route.ts'
const rota = lf(fs.readFileSync(ROTA, 'utf8'))
const carrega = (mutar = null) => {
  const L = createOfflineLoader({ env: { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, globals: { setTimeout, clearTimeout, AbortController }, source: (rel, text) => (mutar && rel.replace(/\\/g, '/').endsWith(MOD) ? mutar(lf(text)) : text) })
  return { m: L(MOD), k: L('lib/kling4TrialScript.ts') }
}
const troca = (src, de, para) => { if (!src.includes(de)) throw new Error('mutante: trecho ausente — ' + de.slice(0, 80)); return src.replace(de, para) }

const SECOES = [{ label: 'HOOK', words: 10 }, { label: 'MICRO REWARD 1', words: 11 }, { label: 'MICRO REWARD 2', words: 10 }, { label: 'PAYOFF', words: 11 }]
// O caso do revisor (02/12): a resposta de antes diz que a água salgada INUNDOU a caixa da bateria.
const REV = 'Salt water flooded the battery box and made chlorine gas.'
const ORIG = `HOOK: [Pexels: submarine at sea] Why did a submarine battery explode in the middle of the ocean?\n\nMICRO REWARD 1: [Pexels: battery room] The crew heard a hiss below deck.\n\nMICRO REWARD 2: [Pexels: yellow gas] Then a yellow cloud filled the room.\n\nPAYOFF: [Pexels: engineers] Engineers found the cause. ${REV}`
const cand = (n, payoff = REV) => `HOOK: [Pexels: submarine at sea] n${n} Why did the battery explode?\n\nPAYOFF: [Pexels: engineers] ${payoff}`
const nDe = (t) => Number(String(t).match(/n(\d+)/)?.[1])
const versao = (t, extra = {}) => ({ script: t, palavras: nDe(t), pisoContado: nDe(t), estruturaIntacta: true, ...extra })
const H = (pais) => ({ get: (n) => (n === 'x-vercel-ip-country' ? pais : null) })
const ANTIGA = '2026-09-01T00:00:00Z'
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms))

async function bateria({ m, k }) {
  const falhas = []
  const ok = (cond, nome) => { if (!cond) falhas.push(nome) }
  const EN = k.faixaDoKling4NoEscritor('en', null)
  const PT = k.faixaDoKling4NoEscritor('pt', null)
  ok(EN.min === 31 && EN.max === 32, `faixa en real 31–32 (veio ${EN.min}–${EN.max})`)
  ok(m.FALA_15S_GRATIS_0212 === 'on', 'interruptor nasce on')
  ok(m.FALA_15S_GRATIS_EVENTO_0212 === 'gratis_fala_reescrita_0212', 'nome do evento')
  ok(m.FALA_15S_TENTATIVAS === 2, 'no máximo 2 tentativas')
  const base = { modo: 'on', faixaGratis: EN, pago: false, colado: false, segundosDoFilme: 15, admitido: true }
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
  ok(o.alvo === 31 && o.min === 31 && o.teto === 32, `orçamento en: alvo 31 (o piso), janela 31–32 = a faixa inteira (veio ${JSON.stringify(o)})`)
  ok(m.FALA_15S_CANDIDATOS_POR_CHAMADA === 3, '3 candidatos por chamada')
  const larga = { min: 20, max: 40 }
  const ol = m.orcamentoDaFala0212(larga)
  ok(m.segundosEstimados0212(ol.alvo, larga) <= 14.5 && m.segundosEstimados0212(ol.alvo, larga) >= 13.8, `faixa larga: alvo entre 13,8 e 14,5 s (veio ${ol.alvo})`)
  ok(ol.teto === 40 && ol.min === 20, `faixa larga: a janela é a faixa inteira (veio ${ol.min}–${ol.teto})`)
  // ── Adoção ──
  ok(m.reescritaServe0212({ palavras: 31, pisoContado: 31, estruturaIntacta: true, faixa: EN }) === true, 'adota 31 com estrutura inteira')
  ok(m.reescritaServe0212({ palavras: 32, pisoContado: 32, estruturaIntacta: true, faixa: EN }) === true, 'adota 32 (dentro da faixa, como o original de 32)')
  ok(m.reescritaServe0212({ palavras: 33, pisoContado: 33, estruturaIntacta: true, faixa: EN }) === false, 'recusa 33 (acima da faixa)')
  ok(m.reescritaServe0212({ palavras: 30, pisoContado: 30, estruturaIntacta: true, faixa: EN }) === false, 'recusa 30 (abaixo do piso)')
  ok(m.reescritaServe0212({ palavras: 31, pisoContado: 29, estruturaIntacta: true, faixa: EN }) === false, 'recusa piso contado pelo portão abaixo')
  ok(m.reescritaServe0212({ palavras: 31, pisoContado: 31, estruturaIntacta: false, faixa: EN }) === false, 'recusa estrutura quebrada (fim amputado)')
  // ── O pedido ──
  const p1 = m.pedidoDaFala0212({ palavras: 42, secoes: SECOES, faixa: EN, tentativa: 1 })
  ok(/Rewrite the WHOLE script/.test(p1) && /31 spoken words in total/.test(p1) && /never more than 32/.test(p1), 'pedido: roteiro inteiro, 31 palavras, nunca mais que 32')
  ok(/Do not cut the ending off/.test(p1) && /same concrete answer/.test(p1), 'pedido: nunca amputar, mesma resposta')
  ok(/HOOK: at most \d+ words; MICRO REWARD 1/.test(p1), 'pedido: orçamento por seção')
  const somaOrc = [...p1.matchAll(/at most (\d+) words/g)].reduce((s, x) => s + Number(x[1]), 0)
  ok(somaOrc === 31, `pedido: orçamento soma o alvo (veio ${somaOrc})`)
  const p2 = m.pedidoDaFala0212({ palavras: 42, secoes: SECOES, faixa: EN, tentativa: 2, anterior: 34 })
  ok(/last rewrite still had 34/.test(p2) && !/last rewrite/.test(p1), 'pedido: a 2ª tentativa diz a contagem da 1ª')
  // ── O laço (escritor e medida injetados) ──
  const roda = async (respostas, { prazos = [5000, 5000, 5000], medir = (t) => versao(t) } = {}) => {
    const chamadas = []; let i = 0, j = 0
    const r = await m.reescreverFala0212({ palavras: 42, secoes: SECOES, faixa: EN, original: ORIG, prazoMs: () => prazos[j++] ?? null,
      escrever: async (pedido) => { chamadas.push(pedido); const x = respostas[i++]; if (x instanceof Error) throw x; return Array.isArray(x) ? x.map((y) => (/^\d+$/.test(y) ? cand(y) : y)) : x }, medir })
    return { r, chamadas }
  }
  // cada resposta = a lista de candidatos de UMA chamada (n: 3)
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  let t = await roda([['31', '40', '50']])
  ok(t.r.script === cand(31) && t.r.relato.coube && t.r.relato.tentativas === 1 && t.chamadas.length === 1, 'laço: 1º candidato da 1ª chamada serve')
  ok(t.r.relato.segundos_antes > 15.5 && t.r.relato.segundos_depois <= 15 && t.r.relato.palavras_antes === 42 && t.r.relato.palavras_depois === 31, 'relato: segundos e palavras antes/depois')
  ok(igual(t.r.relato.palavras_por_tentativa, [[31]]) && igual(t.r.relato.candidatos_por_tentativa, [1]), 'relato: para no 1º que serve (1 medido)')
  t = await roda([['36', '34', '31']])
  ok(t.r.script === cand(31) && t.chamadas.length === 1 && igual(t.r.relato.palavras_por_tentativa, [[36, 34, 31]]) && igual(t.r.relato.candidatos_por_tentativa, [3]), 'laço: 1º e 2º não servem, o 3º serve na mesma chamada')
  t = await roda([['36', '32', '31']])
  ok(t.r.script === cand(32) && t.r.relato.palavras_depois === 32 && igual(t.r.relato.palavras_por_tentativa, [[36, 32]]), 'laço: reescrita de 32 em en é adotada (o primeiro que serve, não o menor)')
  t = await roda([['33', '33', '33'], ['33', '34', '35']])
  ok(t.r.script === null && t.chamadas.length === 2 && t.r.relato.motivo === 'nao_serve' && igual(t.r.relato.candidatos_por_tentativa, [3, 3]), 'laço: 33 nunca é adotado')
  t = await roda([['34', '36', '40'], ['35', '31']])
  ok(t.r.script === cand(31) && t.r.relato.tentativas === 2 && t.chamadas.length === 2 && /had 34 spoken words/.test(t.chamadas[1]) && igual(t.r.relato.palavras_por_tentativa, [[34, 36, 40], [35, 31]]), 'laço: 2ª chamada serve e leva a contagem mais perto do alvo')
  t = await roda([['34', '33', '35'], ['36', '37', '38'], ['31']])
  ok(t.r.script === null && t.chamadas.length === 2 && t.r.relato.motivo === 'nao_serve' && !t.r.relato.coube, 'laço: no máximo 2 chamadas, depois o de antes')
  t = await roda([['', '  ', '31']])
  ok(t.r.script === cand(31) && igual(t.r.relato.candidatos_por_tentativa, [1]), 'laço: candidato vazio é descartado, não medido')
  t = await roda([['31']], { prazos: [null] })
  ok(t.r.script === null && t.chamadas.length === 0 && t.r.relato.motivo === 'prazo', 'laço: sem tempo, nem chama')
  t = await roda([null, []])
  ok(t.r.script === null && t.r.relato.motivo === 'sem_texto' && igual(t.r.relato.candidatos_por_tentativa, [0, 0]), 'laço: resposta vazia = o de antes')
  t = await roda([new Error('timeout')])
  ok(t.r.script === null && t.r.relato.motivo === 'erro', 'laço: erro do modelo nunca lança')
  t = await roda([['31', '32', '31']], { medir: (x) => versao(x, { estruturaIntacta: false }) })
  ok(t.r.script === null, 'laço: versão amputada não entra')
  // ═══ VOLTA 2 · BLOQUEIA 1 — só quem VAI ganhar o filme grátis ═══
  const adm = m.admissaoDoGratis0212
  const regiao = { plan: 'free', has_paid: false, trial_status: 'region_paid_only', created_at: ANTIGA, trial_ends_at: null, trial_credits_used: 0 }
  ok(adm(regiao, H('IN')) === false && adm(regiao, H('US')) === false, "v2 adm: 'region_paid_only' com saldo 0 não entra (nem com IP de país da lista)")
  ok(m.reescritaSeAplica0212({ ...base, palavras: 33, admitido: adm(regiao, H('IN')) }) === false, 'v2 cenário do revisor 1: region_paid_only + 33 palavras = nenhuma chamada nova')
  const futuro = new Date(Date.now() + 3 * 86400e3).toISOString()
  ok(adm({ plan: 'free', has_paid: false, trial_status: 'active', trial_ends_at: futuro, trial_credits_used: 0, created_at: ANTIGA }, H(null)) === true, 'v2 adm: trial ativo entra')
  ok(adm({ plan: 'free', has_paid: false, trial_status: 'active', trial_ends_at: '2026-01-01T00:00:00Z', trial_credits_used: 0, created_at: ANTIGA }, H('IN')) === false, 'v2 adm: trial vencido fora da lista não entra')
  ok(adm({ plan: 'free', has_paid: false, trial_status: 'downgraded', created_at: ANTIGA }, H('US')) === true, 'v2 adm: cota semanal elegível (downgraded, país da lista) entra')
  ok(adm({ plan: 'free', has_paid: false, trial_status: 'downgraded', created_at: ANTIGA }, H('IN')) === false, 'v2 adm: cota semanal fora da lista não entra')
  ok(adm({ plan: 'free', has_paid: true, trial_status: 'active', trial_ends_at: futuro, trial_credits_used: 0 }, H('US')) === false, 'v2 adm: has_paid não entra')
  ok(adm({ plan: 'creator', has_paid: false, trial_status: 'active', trial_ends_at: futuro, trial_credits_used: 0 }, H('US')) === false, 'v2 adm: plano pago não entra')
  ok(adm(null, H('US')) === false && adm(undefined, null) === false, 'v2 adm: perfil ilegível não entra')
  ok(m.reescritaSeAplica0212({ ...base, palavras: 42, admitido: false }) === false && m.reescritaSeAplica0212({ ...base, palavras: 42, admitido: null }) === false, 'v2: admissão false/null = não')
  ok(m.reescritaPodeSeAplicar0212({ modo: 'on', faixaGratis: EN, pago: false, colado: false, segundosDoFilme: 15, palavras: 42 }) === true && m.reescritaPodeSeAplicar0212({ modo: 'off', faixaGratis: EN, pago: false, colado: false, segundosDoFilme: 15, palavras: 42 }) === false, "v2: o pré-teste sem admissão ('off' nem lê o perfil)")

  // ═══ VOLTA 2 · BLOQUEIA 2 — a revelação é a de antes, palavra por palavra ═══
  ok(m.revelacaoDoRoteiro0212(ORIG) === REV, 'v2 rev: a revelação é a última frase do PAYOFF (sem a pista)')
  const NEGADA = 'Salt water never flooded the battery box and made chlorine gas.'
  ok(m.revelacaoFiel0212(ORIG, cand(31, NEGADA)) === false && m.fielAoDeAntes0212(ORIG, cand(31, NEGADA)) === false, 'v2 rev: "never flooded" no lugar de "flooded" é recusado')
  ok(m.fielAoDeAntes0212(ORIG, cand(31)) === true, 'v2 rev: PAYOFF reduzido a frases inteiras com a mesma revelação serve')
  ok(m.fielAoDeAntes0212(ORIG, cand(31, 'Engineers found the cause. ' + REV)) === true, 'v2 rev: o PAYOFF inteiro de antes serve')
  ok(m.fielAoDeAntes0212(ORIG, cand(31, 'salt water flooded the battery box and made chlorine gas!')) === true, 'v2 rev: só caixa e pontuação final mudam')
  ok(m.fielAoDeAntes0212(ORIG, cand(31, 'Engineers found the cause.')) === false, 'v2 rev: sem a frase da revelação = recusado')
  ok(m.fielAoDeAntes0212(ORIG, cand(31, 'Salt water filled the battery box and made chlorine gas.')) === false, 'v2 rev: revelação reescrita (mesmo tamanho) = recusada')
  ok(m.fielAoDeAntes0212(ORIG, cand(31, 'The crew was lucky. ' + REV)) === false, 'v2 rev: frase nova no PAYOFF = recusada')
  ok(m.fielAoDeAntes0212(ORIG, cand(31, REV + ' Engineers found the cause.')) === false, 'v2 rev: frases fora de ordem (revelação deixa de ser a última) = recusado')
  ok(m.fielAoDeAntes0212(ORIG, cand(31).replace('Why did the battery explode?', 'It did not just explode.')) === false, 'v2 rev: negação nova fora do PAYOFF = recusado')
  ok(m.fielAoDeAntes0212(ORIG, cand(31).replace('Why did the battery explode?', 'Why did the battery... explode?')) === false, 'v2 rev: reticências novas = recusado (o MENOR do revisor)')
  ok(m.fielAoDeAntes0212(ORIG, 'sem cabeçalho nenhum') === false && m.fielAoDeAntes0212('sem PAYOFF', cand(31)) === false, 'v2 rev: sem PAYOFF de um lado = recusado')
  ok(m.semNegacaoNova0212('PAYOFF: A água inundou a caixa.', 'PAYOFF: A água não inundou a caixa.') === false, 'v2 neg pt: "não" novo')
  ok(m.semNegacaoNova0212('PAYOFF: El agua inundó la caja.', 'PAYOFF: El agua no inundó la caja.') === false, 'v2 neg es: "no" novo')
  ok(m.semNegacaoNova0212('PAYOFF: Woda zalała skrzynkę.', 'PAYOFF: Woda nie zalała skrzynki.') === false, 'v2 neg pl: "nie" novo')
  ok(m.semNegacaoNova0212('PAYOFF: Вода затопила отсек.', 'PAYOFF: Вода не затопила отсек.') === false, 'v2 neg ru: "не" novo')
  ok(m.semNegacaoNova0212('PAYOFF: The water flooded it.', "PAYOFF: The water didn't flood it.") === false, "v2 neg en: contração didn't")
  ok(m.semNegacaoNova0212('HOOK: It was not luck. PAYOFF: It never stopped.', 'PAYOFF: It never stopped.') === true, 'v2 neg: tirar negação junto com a frase pode')
  const pRev = m.pedidoDaFala0212({ palavras: 42, secoes: SECOES, faixa: EN, tentativa: 1, revelacao: REV })
  ok(pRev.includes('word for word: "' + REV + '"') && /never reword, negate or contradict/.test(pRev), 'v2 pedido: manda manter a revelação palavra por palavra')
  const orcPayoff = Number(pRev.match(/PAYOFF: at most (\d+) words/)?.[1])
  const somaRev = [...pRev.matchAll(/at most (\d+) words/g)].reduce((s, x) => s + Number(x[1]), 0)
  ok(orcPayoff >= 10 && somaRev === 31, `v2 pedido: orçamento do PAYOFF cabe a revelação (10 palavras) e soma o alvo (veio ${orcPayoff}, soma ${somaRev})`)
  t = await roda([['31', '31', '31']], { medir: (x) => versao(x) })
  ok(t.r.script === cand(31), 'v2 laço: candidato fiel é adotado')
  t = await roda([[cand(31, NEGADA), cand(32)]])
  ok(t.r.script === cand(32) && t.r.relato.recusados_por_fidelidade === 1 && t.r.relato.coube, 'v2 cenário do revisor 2: o de 31 que nega a revelação é recusado, o próximo fiel é adotado')
  ok(/word for word: "Salt water flooded the battery box and made chlorine gas\."/.test(t.chamadas[0]), 'v2 laço: o pedido real leva a revelação do original')
  t = await roda([[cand(31, NEGADA), cand(31, 'Engineers found the cause.')], [cand(32, NEGADA)]])
  ok(t.r.script === null && t.r.relato.motivo === 'nao_serve' && t.r.relato.recusados_por_fidelidade === 3, 'v2 laço: nenhum fiel = o roteiro de antes')

  // ═══ VOLTA 2 · BLOQUEIA 3 — orçamento do início ao retorno ═══
  ok(m.prazoDaReescrita0212(0, 35000) === 35000 && m.prazoDaReescrita0212(30000, 35000) === 22000 && m.prazoDaReescrita0212(41000, 35000) === 11000, 'v2 prazo: 30 s → 22 s; 41 s → 11 s (o revisor deu 27 e 16)')
  ok(m.prazoDaReescrita0212(42001, 35000) === null && m.prazoDaReescrita0212(NaN, 35000) === null, 'v2 prazo: sem 10 s úteis antes da reserva, não começa nem insiste')
  let pior = 0
  for (let d = 0; d <= 60000; d += 250) { const pz = m.prazoDaReescrita0212(d, 35000); if (pz !== null) pior = Math.max(pior, d + pz + m.FALA_15S_TETO_DO_EVENTO_MS) }
  ok(pior > 0 && pior <= 54000, `v2 prazo: o fim da reescrita + o teto do evento nunca passa de 54 s (veio ${pior})`)
  ok(m.FALA_15S_TETO_DO_EVENTO_MS <= 2000, 'v2 evento: teto curto')
  // cenário do revisor 3 em relógio simulado: 1ª reescrita a 30 s volta a 41 s sem servir; a 2ª estoura; o evento leva 4,5 s.
  {
    let v = 30000
    const r = await m.reescreverFala0212({ palavras: 42, secoes: SECOES, faixa: EN, original: ORIG, prazoMs: () => m.prazoDaReescrita0212(v, 35000),
      escrever: async (pedido, prazo) => { if (v === 30000) { v += 11000; return [cand(40), cand(40), cand(40)] } v += prazo; throw new Error('prazo_0212') }, medir: (x) => versao(x) })
    const ev = await m.gravarComTeto0212(() => espera(4500 / 50), 1500 / 50, null) // escala 1:50 do teto e do atraso
    if (ev === 'teto') v += m.FALA_15S_TETO_DO_EVENTO_MS
    ok(r.script === null && r.relato.motivo === 'prazo' && r.relato.tentativas === 2 && ev === 'teto' && v <= 54000, `v2 cenário do revisor 3: 2ª estoura + evento lento → volta em ${v} ms com o roteiro de antes (antes: 61620)`)
  }
  // transporte que IGNORA o sinal e responde tarde (o SDK 4.104 terminou de ler o JSON com o timer já limpo)
  {
    let sinal = null
    const t0 = Date.now()
    let erro = null
    try { await m.comPrazo0212((sig) => { sinal = sig; return espera(400).then(() => 'tarde') }, 60) } catch (e) { erro = e }
    const ms = Date.now() - t0
    ok(erro && erro.message === 'prazo_0212' && ms < 300 && sinal && sinal.aborted === true, `v2 cancelamento: a espera acaba no prazo e o sinal aborta (veio ${ms} ms, aborted ${sinal?.aborted})`)
    ok((await m.comPrazo0212(async () => 'cedo', 500)) === 'cedo', 'v2 cancelamento: resposta a tempo passa')
    const sinais = []
    const t1 = Date.now()
    const r = await m.reescreverFala0212({ palavras: 42, secoes: SECOES, faixa: EN, original: ORIG, prazoMs: () => 60,
      escrever: (pedido, prazo, sig) => { sinais.push(sig); return espera(400).then(() => [cand(31)]) }, medir: (x) => versao(x) })
    const ms1 = Date.now() - t1
    ok(r.script === null && r.relato.motivo === 'prazo' && ms1 < 350 && sinais.length === 1 && sinais[0]?.aborted === true, `v2 laço: chamada tardia não é adotada, o sinal chega ao escritor e aborta (veio ${ms1} ms)`)
  }
  // o evento: com waitUntil vai para depois da resposta; sem ele, espera no máximo o teto; erro nunca escapa
  {
    let adiados = 0
    ok((await m.gravarComTeto0212(() => espera(1000), 40, (p) => { adiados++ })) === 'adiado' && adiados === 1, 'v2 evento: com waitUntil, adiado')
    const t2 = Date.now()
    const ev = await m.gravarComTeto0212(() => espera(1200), 40, null)
    ok(ev === 'teto' && Date.now() - t2 < 400, 'v2 evento: sem waitUntil, espera só o teto')
    ok((await m.gravarComTeto0212(async () => true, 500, null)) === 'gravado', 'v2 evento: gravação rápida')
    ok((await m.gravarComTeto0212(() => { throw new Error('banco') }, 50, null)) === 'gravado' && (await m.gravarComTeto0212(() => Promise.reject(new Error('banco')), 50, null)) === 'gravado', 'v2 evento: erro nunca escapa')
  }

  // ── Fiação no escritor (o bloco novo, depois da apara, com as travas) ──
  const iApara = rota.indexOf('KINEO-K4-FAIXA-TETO-0511 apara: ')
  const iNovo = rota.indexOf('const caso0212 = {')
  ok(iApara > 0 && iNovo > iApara && iNovo < rota.indexOf('} // KINEO-PRIMEIRO-FILME-2026-10-13 — fim'), 'fiação: depois da apara, dentro do "sem 3ª chamada da história"')
  const bloco = rota.slice(iNovo - 200, rota.indexOf('} // KINEO-PRIMEIRO-FILME-2026-10-13 — fim'))
  ok(/const caso0212 = \{ modo: FALA_15S_GRATIS_0212, faixaGratis: faixaK4, pago: false, colado: colado\.pasted, segundosDoFilme: alvoSegundos, palavras: palavrasDoFilmeCurto\(script\) \}/.test(bloco) && /if \(faixaK4 && !faixaK4Pago && reescritaPodeSeAplicar0212\(caso0212\) && reescritaSeAplica0212\(\{ \.\.\.caso0212, admitido: await/.test(bloco), 'fiação: só a faixa do grátis, não pago, não colado, 15 s, e a admissão só é lida depois do resto')
  // ── VOLTA 2 · BLOQUEIA 1 na rota: a admissão vem do perfil (trial/cota semanal), nunca presumida ──
  ok(/\.from\('profiles'\)\.select\(`plan, has_paid, created_at, \$\{TRIAL_ENTITLEMENT_COLUMNS\}`\)\.eq\('id', user\.id\)\.maybeSingle\(\); return error \|\| !p \? null : admissaoDoGratis0212\(p as Parameters<typeof admissaoDoGratis0212>\[0\], req\.headers\)/.test(bloco), 'volta 2 fiação: admitido = admissaoDoGratis0212(perfil, país do pedido); ilegível = null')
  // ── VOLTA 2 · BLOQUEIA 2 na rota: o roteiro de antes vai ao laço (a revelação de referência) ──
  ok(/faixa: faixaK4, original: inteiro0212,/.test(bloco), 'volta 2 fiação: original = o roteiro inteiro de antes')
  // ── VOLTA 2 · BLOQUEIA 3 na rota: prazo com reserva, sinal no SDK, evento com teto ──
  ok(/prazoMs: \(\) => prazoDaReescrita0212\(Date\.now\(\) - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS\)/.test(bloco) && !/prazoDaNovaTentativa/.test(bloco), 'volta 2 fiação: prazo da reescrita com a reserva final')
  ok(/escrever: async \(pedido, prazo, signal\) =>/.test(bloco) && /\{ timeout: prazo, maxRetries: 0, signal \}/.test(bloco), 'volta 2 fiação: o sinal de cancelamento chega ao SDK')
  ok(/await gravarComTeto0212\(\(\) => writeServerEvent\(\{ name: FALA_15S_GRATIS_EVENTO_0212/.test(bloco) && !/await writeServerEvent\(\{ name: FALA_15S_GRATIS_EVENTO_0212/.test(bloco), 'volta 2 fiação: o evento novo não segura a resposta')
  ok(/aparaGuardaARevelacao\(inteiro0212, fim\.script\)/.test(bloco) && /truncatedSentences\(fim\.script\)\.length === 0/.test(bloco) && /looksLikeModelRefusal\(texto\)/.test(bloco), 'fiação: a régua da apara (revelação, frases inteiras, recusa)')
  ok(/name: FALA_15S_GRATIS_EVENTO_0212/.test(bloco) && /writeServerEvent\(/.test(bloco), 'fiação: evento novo pelo writeServerEvent')
  ok(/if \(r0212\.script !== null && fim0212\) \{ script = r0212\.script; fimDoFilmeCurto = fim0212 \}/.test(bloco), 'fiação: só troca o roteiro quando uma versão serviu')
  ok(/n: FALA_15S_CANDIDATOS_POR_CHAMADA, max_tokens: tokensDoRoteiro/.test(bloco) && /return \(c\.choices \?\? \[\]\)\.map\(\(ch\) => ch\?\.message\?\.content\?\.trim\(\) \?\? ''\)\.filter\(Boolean\)/.test(bloco), 'fiação: n: 3 e todos os candidatos voltam ao laço')
  ok(/name: 'script_written'/.test(rota) && /kling4_trim/.test(rota), 'eventos existentes continuam')
  ok((rota.match(/KINEO-FALA-15S-GRATIS-0212/g) ?? []).length >= 2, 'etiqueta no escritor')
  return falhas
}

const verde = await bateria(carrega())
if (verde.length) { console.error('VERMELHO no código real:\n - ' + verde.join('\n - ')); process.exit(1) }
const MUTANTES = [
  ['gatilho vira >= 15', (s) => troca(s, 'return s !== null && s > FALA_15S_GATILHO_SEGUNDOS', 'return s !== null && s > 15')],
  ['colado entra', (s) => troca(s, "if (a.modo !== 'on' || a.pago || a.colado ||", "if (a.modo !== 'on' || a.pago ||")],
  ['pago entra', (s) => troca(s, "if (a.modo !== 'on' || a.pago || a.colado ||", "if (a.modo !== 'on' || a.colado ||")],
  ["'off' não desliga", (s) => troca(s, "if (a.modo !== 'on' || ", 'if (')],
  ['30/60 s entram', (s) => troca(s, ' || a.segundosDoFilme !== FALA_15S_SEGUNDOS_DO_FILME', '')],
  ['janela volta a 15 s (recusa 32)', (s) => troca(s, '  const teto = faixa.max\n', '  const teto = Math.min(faixa.max, Math.max(faixa.min, Math.floor(15 * passo + 1e-9)))\n')],
  ['janela passa da faixa (adota 33)', (s) => troca(s, '  const teto = faixa.max\n', '  const teto = faixa.max + 1\n')],
  ['só o 1º candidato', (s) => troca(s, '.slice(0, FALA_15S_CANDIDATOS_POR_CHAMADA)', '.slice(0, 1)')],
  ['mede de trás para frente', (s) => troca(s, 'for (const texto of textos) {', 'for (const texto of [...textos].reverse()) {')],
  ['vazio é medido', (s) => troca(s, "typeof x === 'string' && x.trim().length > 0", "typeof x === 'string'")],
  ['n: 1 por chamada', (s) => troca(s, 'export const FALA_15S_CANDIDATOS_POR_CHAMADA = 3', 'export const FALA_15S_CANDIDATOS_POR_CHAMADA = 1')],
  ['abaixo do piso adota', (s) => troca(s, ' && a.palavras >= o.min', '').replace(' && a.pisoContado >= o.min', '')],
  ['estrutura ignorada', (s) => troca(s, 'if (!a.estruturaIntacta || !faixaValida(a.faixa)) return false', 'if (!faixaValida(a.faixa)) return false')],
  ['3 tentativas', (s) => troca(s, 'export const FALA_15S_TENTATIVAS = 2', 'export const FALA_15S_TENTATIVAS = 3')],
  ['prazo ignorado', (s) => troca(s, "if (prazo === null) { relato.motivo = 'prazo'; break }", '')],
  ['erro lança', (s) => troca(s, '} catch {\n    relato.motivo = \'erro\'\n  }', '} finally { /* nada */ }')],
  ['alvo abaixo do piso', (s) => troca(s, 'Math.min(teto, Math.max(faixa.min, Math.floor(FALA_15S_ALVO_MAX_SEGUNDOS', 'Math.min(teto, Math.max(0, Math.floor(FALA_15S_ALVO_MAX_SEGUNDOS')],
  ['pedido sem "não amputar"', (s) => troca(s, 'Do not cut the ending off and do not add', 'Do not add')],
  ['faixa inválida age', (s) => troca(s, '!!f && Number.isInteger(f.min) && Number.isInteger(f.max) && f.min > 0 && f.max >= f.min', '!!f')],
  // ── volta 2 ──
  ['v2 admissão ignorada', (s) => troca(s, '  if (a.admitido !== true) return false\n', '')],
  ['v2 region_paid_only entra', (s) => troca(s, 'if (perfil.trial_status === REGION_PAID_ONLY_TRIAL_STATUS) return false', 'if (perfil.trial_status === REGION_PAID_ONLY_TRIAL_STATUS) return true')],
  ['v2 has_paid entra', (s) => troca(s, '    if (perfil.has_paid === true) return false\n', '')],
  ['v2 sem cota semanal', (s) => troca(s, "return freeWeeklyFilmEligibility(perfil, paisDoRequest(cabecalhos), agora) === 'eligible'", 'return false')],
  ['v2 sem trial', (s) => troca(s, '    if (isTrialActive(perfil, agora)) return true\n', '')],
  ['v2 fidelidade ignorada', (s) => troca(s, 'if (!fielAoDeAntes0212(a.original, v.script)) { relato.recusados_por_fidelidade += 1; continue }', '')],
  ['v2 negação nova aceita', (s) => troca(s, 'if (n > (na.get(t) ?? 0)) return false', 'if (n < 0) return false')],
  ['v2 revelação sem a última frase', (s) => troca(s, "if (!nd[nd.length - 1] || nd[nd.length - 1] !== na[na.length - 1]) return false", 'if (!nd[nd.length - 1]) return false')],
  ['v2 frase nova no PAYOFF aceita', (s) => troca(s, '    if (i >= na.length) return false\n', '')],
  ['v2 reticências novas aceitas', (s) => troca(s, ' && reticencias0212(depois) <= reticencias0212(antes)', '')],
  ['v2 pedido sem a revelação', (s) => troca(s, 'const fiel = rev ? ', 'const fiel = false ? ')],
  ['v2 orçamento do PAYOFF ignora a revelação', (s) => troca(s, 'if (iPayoff >= 0 && palavrasDaRev > limites[iPayoff]', 'if (false && iPayoff >= 0 && palavrasDaRev > limites[iPayoff]')],
  ['v2 reserva volta a 3 s', (s) => troca(s, 'export const FALA_15S_RESERVA_FINAL_MS = 8_000', 'export const FALA_15S_RESERVA_FINAL_MS = 3_000')],
  ['v2 insiste sem 10 s', (s) => troca(s, 'prazo < FALA_15S_MENOR_PRAZO_MS) return null', 'prazo < 0) return null')],
  ['v2 sem corrida com o prazo', (s) => troca(s, 'return Promise.race([trabalho, prazo]).finally', 'return trabalho.finally')],
  ['v2 sem abort', (s) => troca(s, 'try { controle.abort() } catch { /* nada */ } ', '')],
  ['v2 sinal não chega ao escritor', (s) => troca(s, 'a.escrever(pedido, prazo, signal)', 'a.escrever(pedido, prazo, new AbortController().signal)')],
  ['v2 estouro vira erro', (s) => troca(s, "?.message === 'prazo_0212' ? 'prazo' : 'erro'", "?.message === 'outro' ? 'prazo' : 'erro'")],
  ['v2 evento sem teto', (s) => troca(s, "const r = await Promise.race([p.then(() => 'gravado' as const), new Promise<'teto'>((ok) => { timer = setTimeout(() => ok('teto'), Math.max(0, tetoMs)) })])", "const r = await p.then(() => 'gravado' as const)")],
  ['v2 evento não adia', (s) => troca(s, 'if (adiar) { try { adiar(p)', 'if (adiar && false) { try { adiar(p)')],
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
