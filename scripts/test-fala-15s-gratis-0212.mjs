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
// VOLTA 3 (os 2 BLOQUEIA, o DEVERIA e o MENOR do revisor): o POST REAL do escritor roda com relógio e transportes simulados
// (test-support/relogio-fala-15s-gratis-0212.mjs), contra a base desfeita pelo recibo e contra o 'off': (1) país fixado US + pedido DE não chama;
// (2a) leitura lenta do perfil e (2b) script_written lento não levam o POST perto de 60 s; (3) filme de região de quem já ganhou reescreve;
// (4) trocar os conteúdos sob os números das seções é recusado. 'off' = a base em resposta, leituras, chamadas, eventos e tempo.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { postarComRelogio } from './test-support/relogio-fala-15s-gratis-0212.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { semFala15sGratis0212, FALA_15S_GRATIS_0212_RECIBO } from './test-support/desfaz-fala-15s-gratis-0212.mjs'

const lf = (t) => String(t).replace(/\r\n/g, '\n')
const MOD = 'lib/cinematic/fala15sGratis0212.ts'
const ROTA = 'app/api/generate-script/route.ts'
const rota = lf(fs.readFileSync(ROTA, 'utf8'))
const carrega = (mutar = null, mutarRota = null, post = true) => {
  const L = createOfflineLoader({ env: { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, globals: { setTimeout, clearTimeout, AbortController }, source: (rel, text) => (mutar && rel.replace(/\\/g, '/').endsWith(MOD) ? mutar(lf(text)) : text) })
  return { m: L(MOD), k: L('lib/kling4TrialScript.ts'), mutar, mutarRota, post }
}
// A prova histórica usa o recibo original, com os hashes de entrada e
// saída da V4. O controle contemporâneo preserva as outras mudanças da rota,
// inclusive o escritor de três partes e o teto que a fala longa reutiliza.
const noGit = sha => lf(execFileSync('git', ['--no-pager','show','--no-ext-diff','--no-textconv',sha + ':' + ROTA],
  { encoding: 'utf8', maxBuffer: 8 << 20, cwd: new URL('../', import.meta.url) }))
const v4 = noGit('081a5a76b65e5fb69b0668e3e06a9be3c8c6617c')
assert.equal(semFala15sGratis0212(v4, ROTA), noGit('a7090a24a648183df9b14c93c4aec363abbeb23f'), 'recibo original de 02/12')
const trechos = FALA_15S_GRATIS_0212_RECIBO.scope[ROTA].hunks
assert.equal(trechos.length, 5)
const BASE_ROTA = trechos.reduce((r, h) => {
  const depois = h.after.replace('admitido: await admissaoComPrazo0212(', 'admitido: medir2512?.gratis === true || await admissaoComPrazo0212(')
  const antes = h.after.startsWith('import { FALA_15S_GRATIS_0212,')
    ? "import { gravarComTeto0212 } from '@/lib/cinematic/fala15sGratis0212'\n" : h.before
  assert.equal(r.split(depois).length, 2, 'trecho da reescrita ausente ou ambíguo no escritor atual')
  return r.replace(depois, () => antes)
}, rota)
const basesCache = new Map()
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

async function bateria({ m, k, mutar = null, mutarRota = null, post = true }) {
  const falhas = []
  const ok = (cond, nome) => { if (!cond) falhas.push(nome) }
  ok(lf(BASE_ROTA) !== rota && !BASE_ROTA.includes('KINEO-FALA-15S-GRATIS-0212'), 'v3: o recibo desfaz a rota de hoje até a base (sem nenhuma linha da entrega)')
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
  // volta 3: a admissão lê o que a rota do filme lê (leitoras injetadas) e usa as MESMAS funções canônicas
  const leit = (perfil, o = {}) => ({ perfil: async () => perfil, paisFixado: async () => o.fixado ?? { lido: true, pais: null }, filmesDaSemana: async () => (o.semana === undefined ? 0 : o.semana), concessaoDaRegiao: async () => (o.concessao === undefined ? false : o.concessao), filmesNaVida: async () => (o.vida === undefined ? 0 : o.vida) })
  const adm = (perfil, h, o) => m.admissaoDoGratis0212(leit(perfil, o), h)
  const regiao = { plan: 'free', has_paid: false, trial_status: 'region_paid_only', created_at: ANTIGA, trial_ends_at: null, trial_credits_used: 0 }
  ok((await adm(regiao, H('IN'))) === false && (await adm(regiao, H('US'))) === false, "v2 adm: 'region_paid_only' sem concessão gravada não entra (nem com IP de país da lista)")
  ok(m.reescritaSeAplica0212({ ...base, palavras: 33, admitido: await adm(regiao, H('IN')) }) === false, 'v2 cenário do revisor 1: region_paid_only + 33 palavras = nenhuma chamada nova')
  const futuro = new Date(Date.now() + 3 * 86400e3).toISOString()
  ok((await adm({ plan: 'free', has_paid: false, trial_status: 'active', trial_ends_at: futuro, trial_credits_used: 0, created_at: ANTIGA }, H(null))) === true, 'v2 adm: trial ativo entra')
  ok((await adm({ plan: 'free', has_paid: false, trial_status: 'active', trial_ends_at: '2026-01-01T00:00:00Z', trial_credits_used: 0, created_at: ANTIGA }, H('IN'))) === false, 'v2 adm: trial vencido fora da lista não entra')
  const sem = { plan: 'free', has_paid: false, trial_status: 'downgraded', created_at: ANTIGA }
  ok((await adm(sem, H('US'))) === true, 'v2 adm: cota semanal elegível (downgraded, país da lista, 1ª vez) entra')
  ok((await adm(sem, H('IN'))) === false, 'v2 adm: cota semanal fora da lista não entra')
  ok((await adm({ plan: 'free', has_paid: true, trial_status: 'active', trial_ends_at: futuro, trial_credits_used: 0 }, H('US'))) === false, 'v2 adm: has_paid não entra')
  ok((await adm({ plan: 'creator', has_paid: false, trial_status: 'active', trial_ends_at: futuro, trial_credits_used: 0 }, H('US'))) === false, 'v2 adm: plano pago não entra')
  ok((await adm(null, H('US'))) === false && (await adm(undefined, null)) === false, 'v2 adm: perfil ilegível não entra')
  // ═══ VOLTA 3 · BLOQUEIA 1 — o país FIXADO da cota semanal (a checagem da rota do filme, freeWeeklyCountryMatches) ═══
  ok((await adm(sem, H('DE'), { fixado: { lido: true, pais: 'US' } })) === false, 'v3 adm: fixado US + pedido DE = não (o cenário do revisor)')
  ok((await adm(sem, H('US'), { fixado: { lido: true, pais: 'US' } })) === true, 'v3 adm: fixado US + pedido US = sim (o controle)')
  ok((await adm(sem, H('US'), { fixado: { lido: false, pais: null } })) === false, 'v3 adm: leitura do país fixado falhou = não')
  ok((await adm(sem, H('US'), { semana: 1 })) === false && (await adm(sem, H('US'), { semana: null })) === false, 'v3 adm: filme da cota na semana (ou contagem ilegível) = não')
  // ═══ VOLTA 3 · DEVERIA — o filme de região de quem JÁ ganhou (regionFreeFilmEligibilityFor + regionFreeFilmAdmissible) ═══
  ok((await adm({ ...regiao, video_credits: 15 }, H('PK'), { concessao: true })) === true, 'v3 adm: region_paid_only com concessão gravada e nenhum filme = sim')
  ok((await adm(regiao, H('PK'), { concessao: true, vida: 1 })) === false && (await adm(regiao, H('PK'), { concessao: true, vida: null })) === false, 'v3 adm: região com filme feito (ou contagem ilegível) = não')
  ok((await adm(regiao, H('PK'), { concessao: null })) === false, 'v3 adm: concessão ilegível = não')
  ok((await adm({ ...regiao, has_paid: true }, H('PK'), { concessao: true })) === false, 'v3 adm: região que já pagou = não')
  ok((await m.admissaoDoGratis0212({ ...leit(sem), perfil: async () => { throw new Error('banco') } }, H('US'))) === false, 'v3 adm: leitura que lança = não')
  // o teto da leitura da admissão
  ok(m.tetoDaAdmissao0212(0) === 2500 && m.tetoDaAdmissao0212(44000) === 1000 && m.tetoDaAdmissao0212(46000) === 0 && m.tetoDaAdmissao0212(NaN) === 0, 'v3 teto da admissão: 2,5 s, nunca além do prazo absoluto')
  {
    const t0 = Date.now()
    const r = await m.admissaoComPrazo0212({ ...leit(sem), perfil: () => espera(400).then(() => sem) }, H('US'), m.FALA_15S_PRAZO_ABSOLUTO_MS - 60)
    ok(r === null && Date.now() - t0 < 300, `v3 admissão com prazo: leitura lenta = null no teto (veio ${r} em ${Date.now() - t0} ms)`)
    ok((await m.admissaoComPrazo0212(leit(sem), H('US'), 0)) === true && (await m.admissaoComPrazo0212(leit(sem), H('US'), 50000)) === null, 'v3 admissão com prazo: a tempo passa; depois do prazo absoluto nem lê')
  }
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
  ok(m.prazoDaReescrita0212(0, 35000) === 35000 && m.prazoDaReescrita0212(30000, 35000) === 13500 && m.prazoDaReescrita0212(33500, 35000) === 10000, 'v3 prazo: contra o prazo absoluto de 45 s menos 1,5 s (30 s → 13,5 s; 33,5 s → 10 s)')
  ok(m.prazoDaReescrita0212(33501, 35000) === null && m.prazoDaReescrita0212(NaN, 35000) === null, 'v3 prazo: sem 10 s úteis antes do prazo absoluto, não começa nem insiste')
  let pior = 0
  for (let d = 0; d <= 60000; d += 250) { const pz = m.prazoDaReescrita0212(d, 35000); if (pz !== null) pior = Math.max(pior, d + pz + m.tetoDoEvento0212(d + pz, 1)) }
  ok(pior > 0 && pior <= m.FALA_15S_PRAZO_ABSOLUTO_MS && m.FALA_15S_PRAZO_ABSOLUTO_MS <= 45000, `v3 prazo: o fim da reescrita + o teto do evento nunca passa de 45 s (veio ${pior})`)
  ok(m.FALA_15S_TETO_DO_EVENTO_MS <= 2000 && m.tetoDoEvento0212(0, 1) === 1500 && m.tetoDoEvento0212(44000, 1) === 1000 && m.tetoDoEvento0212(45000, 2) === 0 && m.tetoDoEvento0212(0, 0) === 0, 'v3 evento: teto curto, nunca além do prazo absoluto')
  ok(m.limiteDoEscrito0212(true) === 46500 && m.limiteDoEscrito0212(false) === null, 'v4 script_written: limite 45 s + 1,5 s sempre que a admissão foi lida (com ou sem chamada); sem leitura, o await de sempre')
  // cenário do revisor (volta 2) em relógio simulado: 1ª reescrita a 30 s volta a 41 s sem servir; não sobra 10 s para a 2ª; o evento leva 4,5 s.
  {
    let v = 30000
    const r = await m.reescreverFala0212({ palavras: 42, secoes: SECOES, faixa: EN, original: ORIG, prazoMs: () => m.prazoDaReescrita0212(v, 35000),
      escrever: async (pedido, prazo) => { if (v === 30000) { v += 11000; return [cand(40), cand(40), cand(40)] } v += prazo; throw new Error('prazo_0212') }, medir: (x) => versao(x) })
    const ev = await m.gravarComTeto0212(() => espera(4500 / 50), 1500 / 50, null) // escala 1:50 do teto e do atraso
    if (ev === 'teto') v += m.FALA_15S_TETO_DO_EVENTO_MS
    ok(r.script === null && r.relato.motivo === 'prazo' && r.relato.tentativas === 1 && ev === 'teto' && v <= 45000, `v3 cenário do revisor: 2ª não começa + evento lento → volta em ${v} ms com o roteiro de antes`)
  }
  // a espera do script_written: null = o await de sempre (mesmo erro); com limite, sai no limite e adia o resto
  {
    let erro = null
    try { await m.aguardarComLimite0212(null, 0, () => Promise.reject(new Error('igual'))) } catch (e) { erro = e }
    ok(erro?.message === 'igual', 'v3 aguardar: sem limite, o erro sai como saía')
    ok((await m.aguardarComLimite0212(null, 0, () => espera(80).then(() => 1), () => 0, null)) === 'gravado', 'v3 aguardar: sem limite, espera tudo')
    const t0 = Date.now(), adiados = []
    const r1 = await m.aguardarComLimite0212(100, t0, () => espera(1000), Date.now, null)
    ok(r1 === 'teto' && Date.now() - t0 < 600, `v3 aguardar: com limite, sai no limite (veio ${r1} em ${Date.now() - t0} ms)`)
    const r2 = await m.aguardarComLimite0212(60, Date.now(), () => espera(1000), Date.now, (p) => adiados.push(p))
    ok(r2 === 'adiado' && adiados.length === 1, 'v3 aguardar: com limite e waitUntil, o resto é adiado')
    ok((await m.aguardarComLimite0212(500, Date.now(), async () => true, Date.now, null)) === 'gravado', 'v3 aguardar: rápido grava')
  }
  // ═══ VOLTA 3 · MENOR — a ordem dos acontecimentos ═══
  {
    const S = (h, a, b, p) => `HOOK: [Pexels: x] ${h}\n\nMICRO REWARD 1: [Pexels: y] ${a}\n\nMICRO REWARD 2: [Pexels: z] ${b}\n\nPAYOFF: [Pexels: w] ${p}`
    const O = S('Why did the old lighthouse go dark on a clear night?', 'Engineers inspected the wires before dawn and found no broken glass.', 'The tower had no fuel leak and the keeper heard nothing.', 'The lighthouse went dark because salt water flooded the battery case.')
    const certo = S('Why did the lighthouse go dark?', 'Engineers tested the wires and found them intact.', 'The keeper checked the lantern silently.', 'The lighthouse went dark because salt water flooded the battery case.')
    const trocado = S('Why did the lighthouse go dark?', 'The keeper checked the lantern silently.', 'Engineers tested the wires and found them intact.', 'The lighthouse went dark because salt water flooded the battery case.')
    ok(m.ordemDosAcontecimentos0212(O, certo) === true && m.fielAoDeAntes0212(O, certo) === true, 'v3 ordem: os acontecimentos na ordem de antes = aceito')
    ok(m.ordemDosAcontecimentos0212(O, trocado) === false && m.fielAoDeAntes0212(O, trocado) === false, 'v3 ordem: conteúdos trocados sob os números (MR1 ↔ MR2) = recusado (o caso do revisor)')
    ok(m.ordemDosAcontecimentos0212(O, S('Why?', 'The lantern stayed quiet.', 'Nothing else.', 'x')) === true, 'v3 ordem: sem casamento claro, não reprova (na dúvida não age)')
    ok(m.ordemDosAcontecimentos0212(ORIG, cand(31)) === true, 'v3 ordem: candidato sem seções do meio passa')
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
  ok(/const caso0212 = \{ modo: FALA_15S_GRATIS_0212, faixaGratis: faixaK4, pago: false, colado: colado\.pasted, segundosDoFilme: alvoSegundos, palavras: palavrasDoFilmeCurto\(script\) \}/.test(bloco) && /const leAdmissao0212 = !!faixaK4 && !faixaK4Pago && reescritaPodeSeAplicar0212\(caso0212\) && prazoDaReescrita0212\(Date\.now\(\) - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS\) !== null/.test(bloco) && /if \(faixaK4 && leAdmissao0212 && reescritaSeAplica0212\(\{ \.\.\.caso0212, admitido: medir2512\?\.gratis === true \|\| await/.test(bloco), 'fiação: só a faixa do grátis, não pago, não colado, 15 s, e a admissão só é lida depois do resto')
  // ── VOLTA 2 · BLOQUEIA 1 na rota: a admissão vem do perfil (trial/cota semanal), nunca presumida ──
  ok(rota.includes("const medir2512 = body.medir_escritor !== null && typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email) ?"), 'a medição de grátis depende da conta da casa')
  ok(/leAdmissao0212 && reescritaSeAplica0212\(\{ \.\.\.caso0212, admitido: medir2512\?\.gratis === true \|\| await admissaoComPrazo0212\(leitorasDaAdmissao0212\(supabase, user\.id\), req\.headers, Date\.now\(\) - inicioDaRota\) \}\)/.test(bloco), 'volta 3 fiação: a admissão da rota do filme, com teto, só lida quando ainda há tempo para uma chamada')
  // volta 3: a rota do filme continua usando as MESMAS funções e a MESMA leitura do país fixado que a admissão do escritor espelha (deriva = vermelho)
  const cine = lf(fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'))
  const modSrc = lf(fs.readFileSync(MOD, 'utf8'))
  ok(cine.includes("if (!freeWeeklyCountryMatches({ firstRead: !primeiraVez.error, firstCountry: primeiraMeta && typeof primeiraMeta.country === 'string' ? primeiraMeta.country : null, country: paisDoRequest(req.headers) })) recentes = null")
    && cine.includes(".from('events').select('metadata').eq('user_id', user.id).in('name', [...FREE_WEEKLY_FILM_COUNTRY_EVENTS]).order('created_at', { ascending: true }).limit(1)")
    && modSrc.includes(".from('events').select('metadata').eq('user_id', userId).in('name', [...FREE_WEEKLY_FILM_COUNTRY_EVENTS]).order('created_at', { ascending: true }).limit(1)")
    && cine.includes('freeWeeklyAdmitted = freeWeeklyFilmAdmissible({ quality: costQuality, durationSeconds: duration, eligibility: semanal, recentSeedanceFilms: recentes })')
    && cine.includes('return regionFreeFilmAdmissible({ quality: costQuality, durationSeconds: duration, eligibility: elegivelRegiao, priorFilms: filmesAntes })')
    && cine.includes('const elegivelRegiao = regionFreeFilmEligibilityFor(profile, regionGrantOnRecord3110)')
    && cine.includes("regionFreeFilmNeedsGrantRead(profile) ? await readRegionFreeFilmGrantOnRecord(user.id) : false"), 'volta 3 fiação: a admissão do escritor espelha a da rota do filme (país fixado, cota, região)')
  ok(/await aguardarComLimite0212\(limiteDoEscrito0212Ms, inicioDaRota, async \(\) => \{[^\n]*\n    await writeServerEvent\(\{ \/\/ await: `void` antes do return morre na Vercel \(memória da casa\)\n      name: 'script_written',/.test(rota) && /limiteDoEscrito0212Ms = limiteDoEscrito0212\(leAdmissao0212\)/.test(bloco) && !/limiteDoEscrito0212\(r0212/.test(bloco), 'volta 3 fiação: o script_written de sempre, com limite só depois de uma chamada da reescrita')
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
  if (post) await bateriaDoPost(ok, m, mutar, mutarRota)
  return falhas
}

// ═══ VOLTA 3 — o POST REAL, relógio e transportes simulados (o ensaio do revisor) ═══
const L4 = (a, b, c, d) => ['HOOK: [Pexels: lighthouse night] ' + a, 'MICRO REWARD 1: [Pexels: electrical wires] ' + b, 'MICRO REWARD 2: [Pexels: lantern] ' + c, 'PAYOFF: [Pexels: flooded battery] ' + d].join('\n\n')
const FAROL_REV = 'The lighthouse went dark because salt water flooded the battery case.'
const FAROL = L4('Why did the old lighthouse go dark on a clear night?', 'Engineers inspected the wires before dawn and found no broken glass.', 'The tower had no fuel leak and the keeper heard nothing.', FAROL_REV)
const FAROL32 = L4('Why did the lighthouse suddenly go dark?', 'Engineers tested the wires and found them intact.', 'The keeper checked the lantern silently.', FAROL_REV)
const FAROL31 = FAROL32.replace(' suddenly', '')
const FAROL_SEM_PAYOFF = FAROL32.replace(FAROL_REV, 'The distant shadows slowly vanished while the night became even quieter.')
const FAROL_TROCADO = L4('Why did the lighthouse suddenly go dark?', 'The keeper checked the lantern silently.', 'Engineers tested the wires and found them intact.', FAROL_REV)
const TEMA = 'Explain why a lighthouse lost power when the battery case flooded.'
const PREP = [{ textos: [FAROL], atraso: 22000 }, { textos: [FAROL], atraso: 6000 }, { textos: [FAROL], atraso: 2000 }] // a 1ª escrita, a nova tentativa e a apara: 30 s
const ATRASADAS = [{ textos: [FAROL_SEM_PAYOFF], atraso: 11000 }, { textos: [FAROL31], atraso: 30000, ignoraSinal: true }]
const SEMANAL = { plan: 'free', has_paid: false, trial_status: 'downgraded', created_at: '2026-09-01T00:00:00Z', trial_ends_at: null }
const CASOS_DO_POST = {
  trial: { reescritas: [{ textos: [FAROL31] }] },
  semanalFixadoUSPedidoDE: { perfil: SEMANAL, pais: 'DE', paisFixado: 'US', reescritas: [{ textos: [FAROL31] }] },
  semanalFixadoUSPedidoUS: { perfil: SEMANAL, pais: 'US', paisFixado: 'US', reescritas: [{ textos: [FAROL31] }] },
  semanalComFilmeNaSemana: { perfil: SEMANAL, pais: 'US', paisFixado: 'US', filmesDaSemana: 1, reescritas: [{ textos: [FAROL31] }] },
  regiaoComConcessao: { perfil: { trial_status: 'region_paid_only', video_credits: 15, trial_ends_at: null }, pais: 'PK', concessao: true, reescritas: [{ textos: [FAROL31] }] },
  regiaoSemConcessao: { perfil: { trial_status: 'region_paid_only', video_credits: 0, trial_ends_at: null }, pais: 'PK', concessao: false, reescritas: [{ textos: [FAROL31] }] },
  medicaoExterna: { corpo: { medir_escritor: { gratis: true } }, perfil: { trial_status: 'region_paid_only', video_credits: 0, trial_ends_at: null }, pais: 'PK', concessao: false, reescritas: [{ textos: [FAROL31] }] },
  perfilLento: { legado: PREP, atrasoDoPerfil: 31500, reescritas: ATRASADAS },
  escritoLento: { legado: PREP, reescritas: ATRASADAS, atrasoDoEvento: { gratis_fala_reescrita_0212: 12000, script_written: 8500 } },
  escritoLentoComWaitUntil: { legado: PREP, reescritas: ATRASADAS, atrasoDoEvento: { gratis_fala_reescrita_0212: 12000, script_written: 8500 }, waitUntil: true },
  tudoLentoCedo: { legado: [{ textos: [FAROL], atraso: 5000 }], reescritas: [{ textos: [FAROL_SEM_PAYOFF], atraso: 34000 }, { textos: [FAROL31], atraso: 30000, ignoraSinal: true }], atrasoDoEvento: { gratis_fala_reescrita_0212: 20000, script_written: 20000 } },
  admissaoEsgotaEscritoLento: { legado: PREP, atrasoDoPerfil: 31500, reescritas: ATRASADAS, atrasoDoEvento: { script_written: 28000 } }, // o caso do revisor (volta 3): base 58 s, ON era 60,5 s
  semTempo: { legado: [{ textos: [FAROL], atraso: 34000 }], reescritas: [{ textos: [FAROL31] }], atrasoDoEvento: { script_written: 9000 } },
  conteudosTrocados: { reescritas: [{ textos: [FAROL_TROCADO] }] },
  trocadoDepoisCerto: { reescritas: [{ textos: [FAROL_TROCADO, FAROL32] }] },
}
// ═══ VOLTA 4 — a varredura do pior caso: cada admissão (rápida e negada · esgota o teto · lenta e admitida, com reescrita) × cada espera final
// (script_written de 0 a 40 s, com e sem waitUntil, e o forceAuthoring, que sai sem script_written) × o fim do escritor de antes (0, 20, 30, 33 s).
// A régua: ON ≤ max(base, 46,5 s) sempre; sem chamada de reescrita, ON ≤ base + 2,5 s; 'off' = a base. Só no código real (o tempo de mutante não paga).
export const PIOR_CASO_0212 = {}
async function varreduraDoPrazo(ok, LIMITE, FOLGA) {
  const ADMISSOES = {
    'rápida e negada (semanal US→DE)': { perfil: SEMANAL, pais: 'DE', paisFixado: 'US' },
    'esgota o teto de 2,5 s': { atrasoDoPerfil: 31500 },
    'lenta (2 s) e admitida + reescrita lenta': { atrasoDoPerfil: 2000, reescritas: [{ textos: [FAROL_SEM_PAYOFF], atraso: 11000 }, { textos: [FAROL31], atraso: 30000, ignoraSinal: true }] },
  }
  const ESPERAS = { 'script_written 0 s': 0, 'script_written 8,5 s': 8500, 'script_written 25 s': 25000, 'script_written 28 s': 28000, 'script_written 40 s': 40000 }
  for (const [na, adm] of Object.entries(ADMISSOES)) {
    for (const [ne, d] of [...Object.entries(ESPERAS).flatMap(([k, v]) => [[k, { ms: v, wu: false }], [k + ' + waitUntil', { ms: v, wu: true }]]), ['forceAuthoring (sem script_written)', { ms: 0, wu: false, force: true }]]) {
      let pior = null
      for (const fim of [0, 20000, 30000, 33000]) {
        const caso = { topic: TEMA, original: FAROL, legado: [{ textos: [FAROL], atraso: fim }], reescritas: [{ textos: [FAROL31] }], ...adm, atrasoDoEvento: { script_written: d.ms, gratis_fala_reescrita_0212: d.ms }, waitUntil: d.wu, ...(d.force ? { corpo: { forceAuthoring: true } } : {}) }
        const base = await postarComRelogio(caso, { rotaSrc: BASE_ROTA }), on = await postarComRelogio(caso), off = await postarComRelogio(caso, { off: true })
        const semChamada = on.modelo.every((c) => c.tipo !== 'reescrita')
        const bom = JSON.stringify(off) === JSON.stringify(base) && on.status === base.status && on.decorrido <= Math.max(base.decorrido, LIMITE) && (!semChamada || on.decorrido <= base.decorrido + FOLGA)
        ok(bom, `v4 varredura ${na} × ${ne} × escritor até ${fim} ms: ON ${on.decorrido} · base ${base.decorrido} · off = base ${JSON.stringify(off) === JSON.stringify(base)}`)
        if (!pior || on.decorrido - base.decorrido > pior.dif || (on.decorrido - base.decorrido === pior.dif && on.decorrido > pior.on)) pior = { dif: on.decorrido - base.decorrido, on: on.decorrido, base: base.decorrido, fim, maxOn: Math.max(pior?.maxOn ?? 0, on.decorrido) }
        else pior.maxOn = Math.max(pior.maxOn, on.decorrido)
      }
      PIOR_CASO_0212[`${na} × ${ne}`] = pior
    }
  }
  if (process.env.MOSTRAR_TEMPOS) for (const [k, v] of Object.entries(PIOR_CASO_0212)) console.log(`pior ${k}: ON−base ${v.dif} ms (ON ${v.on} · base ${v.base}, escritor até ${v.fim}) · maior ON ${v.maxOn}`)
}
async function bateriaDoPost(ok, m, mutar, mutarRota) {
  const LIMITE = m.FALA_15S_PRAZO_ABSOLUTO_MS + m.FALA_15S_FOLGA_FINAL_MS, FOLGA_DA_LEITURA = m.FALA_15S_TETO_DA_ADMISSAO_MS
  const r = {}
  for (const [nome, c] of Object.entries(CASOS_DO_POST)) {
    const caso = { topic: TEMA, original: FAROL, ...c }
    if (!basesCache.has(nome)) basesCache.set(nome, await postarComRelogio(caso, { rotaSrc: BASE_ROTA }))
    const base = basesCache.get(nome)
    const on = await postarComRelogio(caso, { mutar, mutarRota })
    const off = await postarComRelogio(caso, { mutar, mutarRota, off: true })
    r[nome] = { on, base }
    if (process.env.MOSTRAR_TEMPOS && !mutar && !mutarRota) console.log(`tempo ${nome}: base ${base.decorrido} · off ${off.decorrido} · on ${on.decorrido} ms · reescritas ${on.modelo.filter((c) => c.tipo === 'reescrita').length}`)
    ok(JSON.stringify(off) === JSON.stringify(base), `v3 POST ${nome}: 'off' = a base (resposta, leituras, chamadas, eventos, tempo)`)
    const semChamada = on.modelo.every((c) => c.tipo !== 'reescrita')
    ok(on.status === 200 && on.decorrido < 50000 && on.decorrido <= Math.max(base.decorrido, LIMITE) && (!semChamada || on.decorrido <= base.decorrido + FOLGA_DA_LEITURA), `v4 POST ${nome}: ON em ${on.decorrido} ms ≤ max(base ${base.decorrido}, ${LIMITE})${semChamada ? ` e ≤ base + ${FOLGA_DA_LEITURA} (sem chamada)` : ''}, longe de 60 s`)
  }
  const chamou = (x) => x.modelo.filter((c) => c.tipo === 'reescrita').length
  { const a = r.admissaoEsgotaEscritoLento; ok(a.base.decorrido === 58000 && chamou(a.on) === 0 && a.on.script === a.base.script && a.on.decorrido <= a.base.decorrido && a.on.decorrido <= LIMITE && a.on.escrito !== null, `v4 BLOQUEIA: admissão esgota o teto sem chamada + script_written lento → ON em ${a.on.decorrido} ms (base ${a.base.decorrido}; volta 3: 60500)`) }
  if (!mutar && !mutarRota) await varreduraDoPrazo(ok, LIMITE, FOLGA_DA_LEITURA)
  const adotou = (x) => typeof x.on.script === 'string' && x.on.script.includes('Why did the lighthouse go dark?') && !x.on.script.includes('old lighthouse')
  const ficou = (x) => x.on.script === x.base.script
  ok(chamou(r.trial.on) === 1 && adotou(r.trial) && r.trial.on.eventos.some((e) => e.name === 'gratis_fala_reescrita_0212'), 'v3 POST trial: reescreve e adota (o caminho feliz segue)')
  ok(r.trial.base.script.includes('old lighthouse'), 'v3 POST: na base, o roteiro longo fica (o defeito da obra)')
  // BLOQUEIA 1
  ok(chamou(r.semanalFixadoUSPedidoDE.on) === 0 && ficou(r.semanalFixadoUSPedidoDE) && r.semanalFixadoUSPedidoDE.on.leituras.some((l) => l.tabela === 'admin:events'), 'v3 BLOQUEIA 1: país fixado US + pedido DE = nenhuma chamada adicional, o roteiro de antes (o país fixado foi lido)')
  ok(chamou(r.semanalFixadoUSPedidoUS.on) === 1 && adotou(r.semanalFixadoUSPedidoUS), 'v3 BLOQUEIA 1 controle: fixado US + pedido US reescreve')
  ok(chamou(r.semanalComFilmeNaSemana.on) === 0 && ficou(r.semanalComFilmeNaSemana), 'v3: cota semanal já usada na semana = nenhuma chamada')
  // DEVERIA
  ok(chamou(r.regiaoComConcessao.on) === 1 && adotou(r.regiaoComConcessao), 'v3 DEVERIA: região de quem já ganhou (concessão gravada, saldo 15) reescreve')
  ok(chamou(r.regiaoSemConcessao.on) === 0 && ficou(r.regiaoSemConcessao), 'v3: região sem concessão = nenhuma chamada')
  ok(chamou(r.medicaoExterna.on) === 0 && ficou(r.medicaoExterna), 'medição de grátis de fora não ignora a admissão')
  // BLOQUEIA 2
  const pl = r.perfilLento, el = r.escritoLento, ew = r.escritoLentoComWaitUntil
  ok(pl.base.decorrido === 30000 && chamou(pl.on) === 0 && ficou(pl) && pl.on.decorrido <= pl.base.decorrido + FOLGA_DA_LEITURA, `v3 BLOQUEIA 2a: perfil lento (31,5 s) → ON em ${pl.on.decorrido} ms (base ${pl.base.decorrido}; antes da volta 3: 61500), o roteiro de antes`)
  ok(el.base.decorrido === 38500 && chamou(el.on) >= 1 && ficou(el) && el.on.decorrido <= LIMITE && el.on.escrito !== null, `v3 BLOQUEIA 2b: script_written lento depois da reescrita → ON em ${el.on.decorrido} ms (base ${el.base.decorrido}; antes da volta 3: 62000), o script_written foi gravado`)
  ok(ew.on.decorrido <= LIMITE && ew.on.adiados === 2 && ficou(ew), `v3 BLOQUEIA 2b com waitUntil: o evento novo e o resto do script_written vão para depois da resposta (adiados ${ew.on.adiados}, ${ew.on.decorrido} ms)`)
  ok(r.tudoLentoCedo.on.decorrido <= LIMITE && ficou(r.tudoLentoCedo) && r.tudoLentoCedo.on.modelo.filter((c) => c.tipo === 'reescrita').every((c) => (c.fim ?? 0) <= m.FALA_15S_PRAZO_ABSOLUTO_MS || c.sinal), `v3: tudo lento desde cedo → ON em ${r.tudoLentoCedo.on.decorrido} ms`)
  ok(JSON.stringify(r.semTempo.on) === JSON.stringify(r.semTempo.base), 'v3: sem tempo para uma chamada (34 s) = nem lê a admissão; ON = a base inteira')
  // MENOR
  ok(chamou(r.conteudosTrocados.on) >= 1 && ficou(r.conteudosTrocados), 'v3 MENOR: conteúdos trocados sob os números das seções = recusado, o roteiro de antes')
  ok(chamou(r.trocadoDepoisCerto.on) === 1 && r.trocadoDepoisCerto.on.script.includes('Why did the lighthouse suddenly go dark?') && r.trocadoDepoisCerto.on.script.indexOf('Engineers tested') > 0 && r.trocadoDepoisCerto.on.script.indexOf('Engineers tested') < r.trocadoDepoisCerto.on.script.indexOf('keeper checked'), 'v3 MENOR: o trocado é pulado e o candidato na ordem é adotado')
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
  ['v2 region_paid_only entra sem concessão', (s) => troca(s, 'regionFreeFilmNeedsGrantRead(perfil) ? await l.concessaoDaRegiao() : false', 'regionFreeFilmNeedsGrantRead(perfil) ? true : false')],
  ['v2 has_paid entra', (s) => troca(s, '    if (perfil.has_paid === true) return false\n', '')],
  ['v2 sem cota semanal', (s) => troca(s, 'return freeWeeklyFilmAdmissible({ quality: FREE_WEEKLY_FILM_QUALITY', 'return false && freeWeeklyFilmAdmissible({ quality: FREE_WEEKLY_FILM_QUALITY')],
  ['v2 sem trial', (s) => troca(s, '    if (isTrialActive(perfil, agora)) return true\n', '')],
  ['v2 fidelidade ignorada', (s) => troca(s, 'if (!fielAoDeAntes0212(a.original, v.script)) { relato.recusados_por_fidelidade += 1; continue }', '')],
  ['v2 negação nova aceita', (s) => troca(s, 'if (n > (na.get(t) ?? 0)) return false', 'if (n < 0) return false')],
  ['v2 revelação sem a última frase', (s) => troca(s, "if (!nd[nd.length - 1] || nd[nd.length - 1] !== na[na.length - 1]) return false", 'if (!nd[nd.length - 1]) return false')],
  ['v2 frase nova no PAYOFF aceita', (s) => troca(s, '    if (i >= na.length) return false\n', '')],
  ['v2 reticências novas aceitas', (s) => troca(s, ' && reticencias0212(depois) <= reticencias0212(antes)', '')],
  ['v2 pedido sem a revelação', (s) => troca(s, 'const fiel = rev ? ', 'const fiel = false ? ')],
  ['v2 orçamento do PAYOFF ignora a revelação', (s) => troca(s, 'if (iPayoff >= 0 && palavrasDaRev > limites[iPayoff]', 'if (false && iPayoff >= 0 && palavrasDaRev > limites[iPayoff]')],
  ['v3 reserva some', (s) => troca(s, 'export const FALA_15S_RESERVA_FINAL_MS = FALA_15S_TETO_DO_EVENTO_MS', 'export const FALA_15S_RESERVA_FINAL_MS = 0')],
  ['v2 insiste sem 10 s', (s) => troca(s, 'prazo < FALA_15S_MENOR_PRAZO_MS) return null', 'prazo < 0) return null')],
  ['v2 sem corrida com o prazo', (s) => troca(s, 'return Promise.race([trabalho, prazo]).finally', 'return trabalho.finally')],
  ['v2 sem abort', (s) => troca(s, 'try { controle.abort() } catch { /* nada */ } ', '')],
  ['v2 sinal não chega ao escritor', (s) => troca(s, 'a.escrever(pedido, prazo, signal)', 'a.escrever(pedido, prazo, new AbortController().signal)')],
  ['v2 estouro vira erro', (s) => troca(s, "?.message === 'prazo_0212' ? 'prazo' : 'erro'", "?.message === 'outro' ? 'prazo' : 'erro'")],
  ['v2 evento sem teto', (s) => troca(s, "const r = await Promise.race([p.then(() => 'gravado' as const), new Promise<'teto'>((ok) => { timer = setTimeout(() => ok('teto'), Math.max(0, tetoMs)) })])", "const r = await p.then(() => 'gravado' as const)")],
  ['v2 evento não adia', (s) => troca(s, 'if (adiar) { try { adiar(p)', 'if (adiar && false) { try { adiar(p)')],
  // ── volta 3 (o 4º campo = true roda também o POST com relógio; o 3º muta a rota) ──
  ['v3 país fixado ignorado (BLOQUEIA 1)', (s) => troca(s, '      if (!freeWeeklyCountryMatches({ firstRead: fixado.lido === true, firstCountry: fixado.pais, country: pais })) recentes = null\n', ''), null, true],
  ['v3 leitura do país fixado que falha vale', (s) => troca(s, 'firstRead: fixado.lido === true', 'firstRead: true'), null, false],
  ['v3 filmes da semana ignorados', (s) => troca(s, '      recentes = n\n', '      recentes = 0\n'), null, true],
  ['v3 região de quem ganhou fica de fora (DEVERIA)', (s) => troca(s, 'if (REGION_FREE_FILM_LIVE || concessao === true) {', 'if (false) {'), null, true],
  ['v3 região com filme feito entra', (s) => troca(s, "const filmesAntes = elegivelRegiao === 'eligible' ? await l.filmesNaVida() : null", 'const filmesAntes = 0'), null, false],
  ['v3 admissão sem teto (BLOQUEIA 2a)', (s) => troca(s, 'try { return await comPrazo0212(() => admissaoDoGratis0212(l, cabecalhos), teto) } catch { return null }', 'try { return await admissaoDoGratis0212(l, cabecalhos) } catch { return null }'), null, true],
  ['v3 teto da admissão vira 35 s', (s) => troca(s, 'export const FALA_15S_TETO_DA_ADMISSAO_MS = 2_500', 'export const FALA_15S_TETO_DA_ADMISSAO_MS = 35_000'), null, true],
  ['v3 prazo absoluto vira 58,5 s (BLOQUEIA 2b)', (s) => troca(s, 'export const FALA_15S_PRAZO_ABSOLUTO_MS = 45_000', 'export const FALA_15S_PRAZO_ABSOLUTO_MS = 58_500'), null, true],
  ['v3 script_written sem limite (BLOQUEIA 2b)', (s) => troca(s, 'return leuAdmissao === true ? FALA_15S_PRAZO_ABSOLUTO_MS + FALA_15S_FOLGA_FINAL_MS : null', 'return null'), null, true],
  ['v4 rota: limite só quando a reescrita chamou (o BLOQUEIA da volta 3)', null, (r) => troca(troca(r, '    limiteDoEscrito0212Ms = limiteDoEscrito0212(leAdmissao0212) //', '    //'), '      const inteiro0212 = inteiroDoK4.get(script) ?? script\n', '      const inteiro0212 = inteiroDoK4.get(script) ?? script\n      limiteDoEscrito0212Ms = limiteDoEscrito0212(true)\n'), true],
  ['v4 rota: sem limite nenhum no script_written', null, (r) => troca(r, 'limiteDoEscrito0212Ms = limiteDoEscrito0212(leAdmissao0212)', 'limiteDoEscrito0212Ms = limiteDoEscrito0212(false)'), true],
  ['v3 aguardar ignora o limite', (s) => troca(s, "const r = await Promise.race([p.then(() => 'gravado' as const), new Promise<'teto'>((ok) => { timer = setTimeout(() => ok('teto'), Math.max(0, inicio + limiteMs - agora())) })])", "const r = await p.then(() => 'gravado' as const)"), null, true],
  ['v3 aguardar sem limite vira void (OFF muda)', (s) => troca(s, "if (limiteMs === null) { await fazer(); return 'gravado' }", "if (limiteMs === null) { void fazer(); return 'gravado' }"), null, true],
  ['v3 evento passa do prazo absoluto', (s) => troca(s, 'return Math.max(0, Math.floor(Math.min(FALA_15S_TETO_DO_EVENTO_MS, sobra)))', 'return FALA_15S_TETO_DO_EVENTO_MS'), null, false],
  ['v3 ordem ignorada (MENOR)', (s) => troca(s, ' && ordemDosAcontecimentos0212(antes, depois) // volta 3', ' // volta 3'), null, true],
  ['v3 ordem invertida aceita', (s) => troca(s, '    if (j < ultimo) return false\n', ''), null, false],
  ['v3 rota: admissão lida sem tempo', null, (r) => troca(r, ' && prazoDaReescrita0212(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS) !== null // KINEO-FALA-15S-GRATIS-0212 volta 4', ' // KINEO-FALA-15S-GRATIS-0212 volta 4'), true],
  ['v3 rota: script_written sem o limite', null, (r) => troca(r, 'await aguardarComLimite0212(limiteDoEscrito0212Ms, inicioDaRota, async () => {', 'await aguardarComLimite0212(null, inicioDaRota, async () => {'), true],
  ['v3 rota: evento sem o teto do prazo', null, (r) => troca(r, ', tetoDoEvento0212(Date.now() - inicioDaRota, r0212.relato.tentativas))', ', 60_000)'), true],
  ['v4 evento sem chamada segura a resposta', (s) => troca(s, '  if (!(tentativas > 0)) return 0\n', ''), null, true],
]
let mortos = 0
process.on('unhandledRejection', () => {}) // um mutante pode soltar uma rejeição (o 'void' no lugar do await): conta como morto pela checagem, não derruba o guardião
for (const [nome, mutar, mutarRota = null, post = false] of MUTANTES) {
  let falhas
  try { falhas = await bateria(carrega(mutar, mutarRota, post)) } catch (e) { falhas = ['lançou: ' + (e instanceof Error ? e.message : String(e))] }
  if (falhas.length) mortos++
  if (!falhas.length) console.error(`MUTANTE VIVO: ${nome}`) // volta 3 (CEO): o aviso só sai para mutante que sobreviveu de verdade
  else if (process.env.MOSTRAR_MUTANTES) console.log(`morto: ${nome} ← ${falhas.slice(0, 3).join(' | ')}`)
}
console.log(`test-fala-15s-gratis-0212: ${mortos}/${MUTANTES.length} mutantes mortos; código real verde`)
if (mortos !== MUTANTES.length) process.exit(1)
