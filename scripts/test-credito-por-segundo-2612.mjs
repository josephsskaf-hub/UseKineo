// KINEO-CREDITO-POR-SEGUNDO-2612 — prova da mudança "um crédito, um segundo". Cada parte roda o código de verdade e traz contraprovas: o mesmo exame,
// com uma linha do código estragada de propósito, tem de acusar. Sem rede, sem banco de fora, sem chave.
// Uso: node scripts/test-credito-por-segundo-2612.mjs            (as cenas de todas as partes, e as contraprovas das leves. As das pesadas rodam pelo nome da parte)
//      node scripts/test-credito-por-segundo-2612.mjs regra      (só as partes cujo nome começa assim)
//      node scripts/test-credito-por-segundo-2612.mjs pedido 0   (só o exame), pedido 2/5 (só essa fatia das contraprovas), pedido montagem (só essa cena),
//      pedido montagem 0 (essa cena sem as contraprovas), pedido montagem 1/2 (só essa fatia das contraprovas dela). VER_CONTRAPROVAS=1 diz por que cada uma foi acusada.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { bancoDoCredito, cenasDoPedido } from './test-support/pedido-credito-2612.mjs'
import { ENV_FALSO, bancoFalso } from './test-support/rota-do-filme-2412.mjs'
import { telasDoCredito } from './test-support/telas-credito-2612.mjs'
import { cenasDosTrilhos } from './test-support/trilhos-credito-2612.mjs'
import { chamadaPorNome, compraEmOutraRegra, convertido, rpcDaRegra, trocaDeRegra } from './test-support/regra-no-banco-2612.mjs'
import { CONFERIR, DESFAZER, EU, MIGRACAO, OUTRA, bancoDoCredito as baseDoCredito, numaTransacao, precos } from './test-support/credito-banco-2612.mjs'
import ts from 'typescript'

const ler = (arquivo) => fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n')
const partes = []
/** exame(m, cena): m.load(opcoes) carrega o TypeScript do site e m.fonte(arquivo) lê o texto, os dois já com a contraprova aplicada. `cena` = só aquele pedaço. */
const parte = (nome, exame, contraprovas) => partes.push({ nome, exame, contraprovas })
function mundo(troca) {
  const aplica = (arquivo, texto) => {
    if (!troca || arquivo !== troca[1]) return texto
    assert.equal(texto.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`)
    return texto.replace(troca[2], () => troca[3])
  }
  return { load: (opcoes = {}) => createOfflineLoader({ ...opcoes, source: aplica }), loadCom: (muda, opcoes = {}) => createOfflineLoader({ ...opcoes, source: (a, t) => muda(a, aplica(a, t)) }), fonte: (arquivo) => aplica(arquivo, ler(arquivo)), source: aplica }
}

const REGRA = 'lib/credits/regraDoCredito2701.ts', CUSTO = 'lib/credits/engineCost.ts'
const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0) // meia-noite em Nova York (UTC-5 em janeiro)

// ── 1. a regra: quem nasce em qual, e como se lê ────────────────────────────────────────────────────────────────────────────────
parte('regra', ({ load }) => {
  const R = load()(REGRA)
  assert.equal(R.VIRADA_DO_CREDITO_2701_MS, VIRADA)
  assert.equal(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'short', timeStyle: 'medium' }).format(R.VIRADA_DO_CREDITO_2701_MS), '1/1/27, 12:00:00 AM')
  // antes da virada nada muda, para ninguém; a partir dela, só quem chega
  for (const antes of [0, Date.UTC(2026, 11, 26), VIRADA - 60_000, VIRADA - 1]) assert.equal(R.regraDeQuemChega(antes), 'filme', String(antes))
  for (const depois of [VIRADA, VIRADA + 1, Date.UTC(2027, 5, 1)]) assert.equal(R.regraDeQuemChega(depois), 'segundo', String(depois))
  for (const ilegivel of [NaN, undefined, null, Date.parse('x')]) assert.equal(R.regraDeQuemChega(ilegivel), 'filme', String(ilegivel))
  // a chave desligada: ninguém mais nasce em 'segundo', em data nenhuma, e quem já está nela continua lendo 'segundo'
  assert.equal(R.regraDeQuemChega(VIRADA + 1, false), 'filme')
  assert.equal(R.lerRegraDoCredito('segundo'), 'segundo')
  for (const x of [null, undefined, '', 'filme', 'Segundo', 'segundo ', 'SEGUNDO', true, 1, {}, ['segundo'], { credit_rule: 'segundo' }]) assert.equal(R.lerRegraDoCredito(x), 'filme', JSON.stringify(x))
  // a virada é uma publicação: pede a data e uma versão do site montada depois dela. Sem a hora da montagem (teste, script solto) vale só a data
  const montada = (hora) => load({ env: { KINEO_MONTADA_EM_MS: String(hora) } })(REGRA), ANO = 365 * 86_400_000
  for (const [hora, agora, certa] of [[VIRADA - ANO, VIRADA - 1, 'filme'], [VIRADA - 1, VIRADA - 1, 'filme'], [VIRADA - 1, VIRADA, 'filme'], [VIRADA - 1, VIRADA + ANO, 'filme'], [VIRADA, VIRADA - 1, 'filme'], [VIRADA, VIRADA, 'segundo'], [VIRADA + ANO, VIRADA + ANO, 'segundo']]) { assert.equal(montada(hora).regraDeQuemChega(agora), certa, JSON.stringify([hora - VIRADA, agora - VIRADA])); assert.equal(montada(hora).regraDeQuemChega(agora, false), 'filme') }
  for (const torta of ['', 'x', '0', '1798779600', VIRADA + '.5', ' ' + (VIRADA - 1)]) { assert.equal(montada(torta).regraDeQuemChega(VIRADA), 'segundo', torta); assert.equal(montada(torta).regraDeQuemChega(VIRADA - 1), 'filme', torta) }
  // o caixa: a conta que a página mostrou. Sem essa prova, null: nada é cobrado antes de mostrar a de hoje
  const DOIS_DIAS = 48 * 3_600_000; assert.equal(R.ABA_ANTIGA_VALE_MS, DOIS_DIAS)
  for (const marca of ['segundo', 'filme', null, undefined, '', 'Segundo', 'filme,segundo']) {
    assert.equal(R.regraNoCaixa(VIRADA - 1, marca), 'filme'); for (const agora of [VIRADA - 1, VIRADA, VIRADA + ANO]) assert.equal(montada(VIRADA - 1).regraNoCaixa(agora, marca), 'filme')
    for (const agora of [VIRADA, VIRADA + DOIS_DIAS - 1, VIRADA + DOIS_DIAS, VIRADA + ANO]) for (const r of [R, montada(VIRADA)]) assert.equal(r.regraNoCaixa(agora, marca), marca === 'segundo' ? 'segundo' : marca === 'filme' && agora < VIRADA + DOIS_DIAS ? 'filme' : null, JSON.stringify([agora - VIRADA, marca]))
  }
  // o carimbo: em 'filme' não vai nada, e é isso que deixa tudo o que sai antes da virada igual ao de hoje
  assert.equal(JSON.stringify(R.carimboDaRegra('filme')), '{}'); assert.equal(JSON.stringify(R.carimboDaRegra('segundo')), '{"credit_rule":"segundo"}')
  // a cota: só o Starter muda
  const { TIER_CREDITS } = load()('lib/checkoutPricing.ts')
  assert.deepEqual([TIER_CREDITS.starter, TIER_CREDITS.basic, TIER_CREDITS.pro, TIER_CREDITS.business], [40, 150, 320, 500])
  for (const t of Object.keys(TIER_CREDITS)) { assert.equal(R.creditosDoPlano(t, 'filme'), TIER_CREDITS[t], t); assert.equal(R.creditosDoPlano(t, 'segundo'), t === 'starter' ? 60 : TIER_CREDITS[t], t) }
  // a assinatura sem carimbo segue a conta de hoje, inclusive a cota antiga de quem pagou outro preço (470 do Studio de US$ 59)
  for (const m of [null, undefined, {}, { credit_rule: 'filme' }, { credit_rule: 'outra' }]) { assert.equal(R.cotaDaAssinatura('pro', m, 470), 470); assert.equal(R.cotaDaAssinatura('starter', m, 40), 40) }
  assert.equal(R.cotaDaAssinatura('starter', { credit_rule: 'segundo' }, 40), 60); assert.equal(R.cotaDaAssinatura('basic', { credit_rule: 'segundo' }, 150), 150)
}, [
  ['a virada adianta uma hora', REGRA, '2027-01-01T05:00:00Z', '2027-01-01T04:00:00Z'],
  ['a virada na meia-noite de Londres', REGRA, '2027-01-01T05:00:00Z', '2027-01-01T00:00:00Z'],
  ['a virada só vale um instante depois', REGRA, 'quandoMs >= VIRADA', 'quandoMs > VIRADA'],
  ['a chave desligada não desliga', REGRA, 'return ligado && quandoMs', 'return quandoMs'],
  ['a versão de antes vira com o relógio', REGRA, ' && !montadaAntesDaVirada()', ''],
  ['a versão montada no instante da virada fica na de antes', REGRA, 'Number(montadaEm) < VIRADA', 'Number(montadaEm) <= VIRADA'],
  ['hora torta vale como versão de antes', REGRA, '/^\\d{13}$/.test(montadaEm) && ', ''],
  ['a aba de antes vale um instante a mais', REGRA, 'agoraMs < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS', 'agoraMs <= VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS'],
  ['qualquer texto vira segundo', REGRA, "return valor === 'segundo' ? 'segundo' : 'filme'", "return valor ? 'segundo' : 'filme'"],
  ['o carimbo sai também em filme', REGRA, "? { credit_rule: 'segundo' } : {}", "? { credit_rule: 'segundo' } : { credit_rule: 'filme' as never }"],
  ['o Starter fica com 40', REGRA, 'STARTER_CREDITOS_POR_SEGUNDO_2701 = 60', 'STARTER_CREDITOS_POR_SEGUNDO_2701 = 40'],
  ['todo plano ganha 60', REGRA, "regra === 'segundo' && tier === 'starter' ?", "regra === 'segundo' ?"],
  ['a cota antiga some', REGRA, ': contaDeHoje', ': creditosDoPlano(tier, regra)'],
])

// ── 2. o preço do filme ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// A tabela de hoje, tirada da main a57672199 antes da mudança (conta paga, sem a chave do Kling 4 pago).
const SEGUNDOS = [8, 10, 15, 16, 30, 35, 45, 60, 75, 90, 180, 240]
const HOJE = {
  fast: [1, 1, 2, 2, 3, 3, 4, 5, 7, 8, 15, 15], basic: [2, 2, 2, 3, 4, 5, 6, 8, 10, 12, 24, 24], basic_ai: [2, 2, 2, 3, 4, 5, 6, 8, 10, 12, 24, 24], pro: [2, 2, 3, 3, 5, 6, 8, 10, 13, 15, 30, 30],
  cinematic_ai: [6, 6, 10, 10, 18, 21, 27, 35, 44, 53, 105, 105], cinematic_kling: [13, 13, 19, 20, 38, 44, 57, 75, 94, 113, 225, 225], cinematic_veo: [17, 17, 25, 27, 50, 59, 75, 100, 125, 150, 300, 300],
  cinematic_sora: [17, 17, 25, 27, 50, 59, 75, 100, 125, 150, 300, 300], cinematic_hollywood: [25, 25, 38, 40, 75, 88, 113, 150, 188, 225, 450, 450], cinematic_h3: [8, 8, 12, 12, 23, 27, 34, 45, 57, 68, 135, 135],
  cinematic_h3max: [10, 10, 15, 16, 30, 35, 45, 60, 75, 90, 180, 180], cinematic_omni: [25, 25, 38, 40, 75, 88, 113, 150, 188, 225, 450, 450], cinematic_s25: [25, 25, 38, 40, 75, 88, 113, 150, 188, 225, 450, 450],
  avatar: [19, 19, 28, 30, 55, 65, 83, 110, 138, 165, 330, 330], presenter: [12, 12, 18, 19, 35, 41, 53, 70, 88, 105, 210, 210],
}
const POR_SEGUNDO = [10, 10, 15, 16, 30, 35, 45, 60, 75, 90, 180, 180]
parte('custo', ({ load }) => {
  const { creditCostForDuration: custo } = load()(CUSTO)
  for (const [q, tabela] of Object.entries(HOJE)) SEGUNDOS.forEach((s, i) => {
    for (const pago of [true, false]) {
      const hoje = q === 'fast' && !pago ? 0 : tabela[i]
      assert.equal(custo(q, pago, s), hoje, `${q} ${s} s sem dizer a regra`)
      assert.equal(custo(q, pago, s, 'filme'), hoje, `${q} ${s} s em 'filme'`)
      assert.equal(custo(q, pago, s, 'segundo'), q === 'cinematic_ai' ? POR_SEGUNDO[i] : hoje, `${q} ${s} s em 'segundo'`)
    }
  })
  assert.equal(custo('cinematic_ai', true, 15.2, 'segundo'), 16, 'arredonda para cima'); assert.equal(custo('cinematic_ai', true, NaN, 'segundo'), 60, 'duração ilegível vale 60 s, como hoje')
  // o que cabe em cada plano, com os números que o dono aprovou
  const { creditosDoPlano } = load()(REGRA), cabem = (t, r) => [15, 30, 60].map((s) => Math.floor(creditosDoPlano(t, r) / custo('cinematic_ai', true, s, r)))
  assert.deepEqual([cabem('starter', 'filme'), cabem('starter', 'segundo')], [[4, 2, 1], [4, 2, 1]]); assert.deepEqual([cabem('basic', 'filme'), cabem('basic', 'segundo')], [[15, 8, 4], [10, 5, 2]]); assert.deepEqual([cabem('pro', 'filme'), cabem('pro', 'segundo')], [[32, 17, 9], [21, 10, 5]])
  // a imagem em 1080p segue sendo o dobro, e a conta assinada fecha nas duas regras, também no filme que encurtou
  const H = load()('lib/create/hd1080Filme2412.ts')
  for (const r of ['filme', 'segundo']) {
    const p = (s) => custo('cinematic_ai', true, s, r)
    for (const s of [30, 60]) { assert.equal(H.sobretaxaHd1080_2412(p(s), s, true), p(s)); assert.equal(H.sobretaxaAssinadaDoHd1080_2412({ ...H.reciboDoHd1080_2412(p(s) * 2, s, s, p), duration: s }, p(s) * 2), p(s), `${r} ${s}`) }
    assert.equal(p(60) * 2 - H.sobretaxaAssinadaDoHd1080_2412({ ...H.reciboDoHd1080_2412(p(60) * 2, 60, 35, p), duration: 35 }, p(60) * 2), p(35), `${r}: encurtou de 60 para 35 s`)
  }
  // o Kling 4 pago não muda, com a chave dele ligada
  const comKling4 = load({ env: { KLING4_PAID_LIVE: 'true' } })(CUSTO).creditCostForDuration
  for (const r of ['filme', 'segundo']) assert.deepEqual([15, 30, 60].map((s) => comKling4('cinematic_hollywood', true, s, r)), [45, 80, 150], r)
}, [
  ['quem não diz a regra cai em segundo', CUSTO, "regra: 'filme' | 'segundo' = 'filme'", "regra: 'filme' | 'segundo' = 'segundo'"],
  ['os outros motores também mudam', CUSTO, "if (quality === 'cinematic_ai' && regra === 'segundo') return", "if (regra === 'segundo') return"],
  ['arredonda para baixo', CUSTO, "regra === 'segundo') return Math.ceil(clamped)", "regra === 'segundo') return Math.floor(clamped)"],
  ['o filme de 15 s segue a 10', CUSTO, "if (quality === 'cinematic_ai' && regra === 'segundo') return", "if (quality === 'cinematic_ai' && regra === 'segundo' && seconds !== 15) return"],
  ['a conta de segundo vaza para filme', CUSTO, "if (quality === 'cinematic_ai' && regra === 'segundo') return", "if (quality === 'cinematic_ai') return"],
])

// ── 3. o caixa ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A abertura da sessão, a compra (logada e sem login), a renovação e a troca de plano, com as rotas de verdade: scripts/test-support/caixa-credito-2612.mjs.
parte('caixa', () => { try { execFileSync(process.execPath, ['--max-old-space-size=900', 'scripts/test-compra-sem-login-2026-10-06.mjs', '--credito-por-segundo-2612', ...(!filtro || pedaco === '0' ? ['--contraprovas=0'] : [])], { encoding: 'utf8', stdio: 'pipe' }) } catch (e) { throw new Error(String(e.stdout ?? '') + String(e.stderr ?? e.message)) } }, [])

/** Banco de mentira: tabelas em memória, só com o que estas rotas usam. `falhas` = quantas leituras da regra ainda dão erro; `semColuna` = a migração não rodou. */
function banco(tabelas, { falhas = 0, semColuna = false } = {}) {
  const escritas = []
  return { tabelas, escritas, rpc: rpcDaRegra(() => tabelas.profiles, () => (tabelas.events ??= [])), from(t) {
    const onde = []; let muda = null, cols = ''
    const roda = () => {
      const pedeRegra = t === 'profiles' && /credit_rule/.test(cols)
      if (pedeRegra) { if (semColuna) return { data: null, error: { code: '42703' } }; if (falhas > 0) { falhas--; return { data: null, error: { code: '57014', message: 'timeout' } } } }
      const l = (tabelas[t] ??= []).filter((x) => onde.every((f) => f(x)))
      if (muda && l.length) { l.forEach((x) => Object.assign(x, muda)); escritas.push([t, muda]) }
      return { data: l.map((x) => ({ ...x, ...(pedeRegra ? { credit_rule: x.credit_rule ?? null } : {}) })), error: null }
    }
    const um = async () => { const r = roda(); return r.error ? r : { data: r.data[0] ?? null, error: null } }
    const q = { select: (c) => { if (!muda) cols = c; return q }, eq: (c, v) => (onde.push((x) => (x[c] ?? null) === v), q), is: (c, v) => (onde.push((x) => (x[c] ?? null) === v), q), in: (c, vs) => (onde.push((x) => vs.includes(x[c])), q),
      not: (c, op, v) => { assert.equal(op, 'is'); assert.equal(v, null); onde.push(x => x[c] != null); return q },
      order: () => q, limit: () => q, range: () => q, update: (p) => { muda = p; return q }, insert: async (r) => { (tabelas[t] ??= []).push(r); escritas.push([t, r]); return { data: null, error: null } }, single: um, maybeSingle: um, then: (a, b) => Promise.resolve(roda()).then(a, b) }
    return q
  } }
}
/** Os filtros que só o filme da semana usa (datas, contagem, metadata->>), por cima do banco de mentira. */
const comFiltros = (db) => (t) => {
  const q = db.from(t), campo = (x, c) => (c.includes('->>') ? x.metadata?.[c.split('->>')[1]] : x[c]), onde = []; let conta = false, limite = Infinity, muda = null
  const linhas = () => (db.tabelas[t] ?? []).filter((x) => onde.every((f) => f(x))).slice(0, limite)
  const p = { select: (_c, o) => { conta ||= Boolean(o?.count); return p }, update: (v) => { muda = v; return p }, eq: (c, v) => (onde.push((x) => campo(x, c) === v), p), neq: (c, v) => (onde.push((x) => campo(x, c) !== v), p), in: (c, vs) => (onde.push((x) => vs.includes(campo(x, c))), p), gte: (c, v) => (onde.push((x) => campo(x, c) >= v), p), lt: (c, v) => (onde.push((x) => campo(x, c) < v), p), lte: (c, v) => (onde.push((x) => campo(x, c) <= v), p), not: () => p, order: () => p, range: () => p, limit: (n) => { limite = n; return p },
    maybeSingle: async () => { const l = linhas()[0]; return { data: l ? { ...l, credit_rule: l.credit_rule ?? null } : null, error: null } }, insert: (r) => q.insert(r), then: (a, b) => { const l = linhas(); if (muda) l.forEach((x) => Object.assign(x, muda)); return Promise.resolve({ data: l, error: null, count: conta ? l.length : null }).then(a, b) } }
  return p
}
const pessoa = (marca = {}) => ({ id: '00000000-0000-4000-8000-00000000000a', email: 'a@exemplo.test', plan: 'free', is_pro: false, video_credits: 15, ...marca })
const U = pessoa().id, CHAVES = { NEXT_PUBLIC_SUPABASE_URL: 'x', SUPABASE_SERVICE_ROLE_KEY: 'y', CRON_SECRET: 'z' }

// ── 3a. ler a regra: só a coluna vazia de uma conta lida é a conta de hoje ───────────────────────────────────────────────────────
const CONTA = 'lib/credits/regraDaConta2701.ts', LIDO = 'lib/payments/sobreOLido.ts'
/** Quem cobra, concede ou reserva: para e tenta de novo sem conseguir ler. E quem só mostra: a regra de quem chega. */
// Fast lê a regra para validar o custo antes do débito na revisão paga e também para exibir a sugestão de duração.
const QUEM_COBRA = ['app/api/generate-video-fast/route.ts', 'app/api/generate-video-cinematic/route.ts', 'app/api/stripe/webhook/route.ts', 'app/api/stripe/change-plan/route.ts', 'app/api/cron/annual-credit-refill/route.ts', 'app/api/dodo/checkout/route.ts', 'app/api/paypal/checkout/route.ts', 'lib/billing/annualSwitchCore.ts', 'lib/billing/starterRescueServer.ts', 'lib/billing/trocaBusiness.ts', 'app/api/first-film-redo/route.ts', 'app/api/cron/apple-annual-refill/route.ts', 'lib/payments/grant.ts', 'lib/payments/paypal.ts', 'lib/paypal.ts', 'lib/payments/apple/server.ts', 'lib/filmComplete/server.ts', 'lib/reverseTrial.ts', 'lib/freeWeeklyFilmGrant.ts', 'lib/kidsVenda/cron.ts', 'lib/serieAuto/cron.ts', 'lib/mcp/studioTools.ts',
  'lib/perrengue/money.ts', // concede um filme de 15 s na regra da conta
  'app/api/cron/cliente-fantasma/route.ts'] // o ensaio diário lê a regra da conta da casa e para se não souber; não cobra
const QUEM_MOSTRA = ['app/(dashboard)/studio/create/page.tsx', 'app/api/generate-video-fast/route.ts', 'app/api/gpt/handoff/go/route.ts', 'app/api/mcp/studio/route.ts', 'app/api/next-action/route.ts', 'app/api/season/route.ts', 'lib/billing/loadCreditBalanceNotice.ts', 'lib/library/libraryEpisode2Server.ts', 'lib/lifecycle/subscriberEpisodeServer3012.ts']
// A revelação só decide se mostra a caixa. Sem a regra gravada, não oferece o segundo filme.
const MOSTRA_GRAVADA = 'app/(dashboard)/studio/film-ready/page.tsx'
// A rota valida a elegibilidade antes de preparar o roteiro. O débito pertence ao início do filme pago.
const VALIDA_SEGUNDO = 'app/api/film-complete/second/route.ts'
parte('leitura', async ({ load, fonte }) => {
  const responde = (r) => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => { if (r instanceof Error) throw r; return r } }) }) }) }), linha = (credit_rule) => ({ data: { credit_rule, plan: 'free', is_pro: false }, error: null })
  const relogio = (quando) => class extends Date { constructor(...a) { if (a.length) super(...a); else super(quando) } static now() { return quando } }
  const { regraDaConta, contaNaCompra, porContaNaRegra, regraNoCaixaDaConta } = load()(CONTA), DEPOIS = VIRADA + 90 * 86_400_000
  for (const [r, regra] of [[linha(null), 'filme'], [linha('filme'), 'filme'], [linha('segundo'), 'segundo']]) { assert.equal(await regraDaConta(responde(r), U), regra); assert.deepEqual({ ...await contaNaCompra(responde(r), U) }, { regra, assina: false }) }
  const naoLeu = [{ data: null, error: { code: '42703' } }, { data: null, error: { code: 'PGRST204' } }, { data: null, error: { code: '57014' } }, { data: linha('segundo').data, error: { code: 'x' } }, { data: {}, error: null }, linha('outra'), linha(''), linha(true), new Error('fora do ar')]
  for (const r of naoLeu) { const b = responde(r), nome = JSON.stringify(r); assert.equal(await regraDaConta(b, U), null, nome); assert.equal(await contaNaCompra(b, U), null, nome); for (const compra of ['filme', 'segundo']) await assert.rejects(porContaNaRegra(b, U, compra, {}), /credit_rule_unavailable/, nome); for (const marca of ['segundo', null]) assert.equal(await regraNoCaixaDaConta(b, U, DEPOIS, marca), 'sem_ler', nome); assert.equal(await regraNoCaixaDaConta(b, U, VIRADA - 1, null), 'filme', 'antes da virada a conta nem é lida') }
  const semConta = responde({ data: null, error: null }); assert.equal(await regraDaConta(semConta, U), null, 'conta que não existe'); assert.equal(await contaNaCompra(semConta, U), 'ausente'); await assert.rejects(porContaNaRegra(semConta, U, 'segundo', {}), /credit_rule_unavailable/); assert.equal(await regraNoCaixaDaConta(semConta, U, DEPOIS, 'segundo'), 'segundo')
  // o caixa da Dodo e do PayPal: quem já assina, pela conta; quem chega, pela marca da página; a aba de antes, por filme
  const assina = (credit_rule, is_pro) => responde({ data: { credit_rule, is_pro }, error: null }); for (const [conta, marca, vale] of [[assina(null, true), 'segundo', 'filme'], [assina(null, true), null, 'filme'], [assina('segundo', true), 'outra', 'segundo'], [assina(null, false), 'segundo', 'segundo'], [assina(null, false), 'filme', null], [assina('segundo', false), null, null]]) assert.equal(await regraNoCaixaDaConta(conta, U, DEPOIS, marca), vale)
  assert.equal(await regraNoCaixaDaConta(assina('segundo', true), U, VIRADA + 3_600_000, 'filme'), 'filme')
  // a conta só anda para a frente: compra por filme, ou conta que já está em 'segundo', só lê
  const naoChama = (b) => ({ ...b, rpc: async () => { throw new Error('chamou o banco') } }); assert.equal(await porContaNaRegra(naoChama(assina('segundo')), U, 'filme', {}), 'segundo'); assert.equal(await porContaNaRegra(naoChama(assina('segundo')), U, 'segundo', {}), 'segundo'); assert.equal(await porContaNaRegra(naoChama(assina(null)), U, 'filme', {}), 'filme')
  for (const [r, certo] of [[{ data: { rule: 'segundo' }, error: null }, true], [{ data: { rule: 'filme' }, error: null }, false], [{ data: null, error: null }, false], [{ data: { rule: 'segundo' }, error: { code: 'x' } }, false]]) { const p = porContaNaRegra({ ...assina(null), rpc: async () => r }, U, 'segundo', {}); if (certo) assert.equal(await p, 'segundo'); else await assert.rejects(p, /credit_rule_unavailable/) }
  // vendida por filme numa conta por segundo entra convertida; em qualquer outro par, como foi vendida
  const { creditosNaRegra, cotaNaConta } = load()(REGRA); assert.deepEqual([40, 150, 320, 470, 500, 0].map((c) => creditosNaRegra(c, 'filme', 'segundo')), [69, 258, 549, 806, 858, 0]); for (const [da, na] of [['filme', 'filme'], ['segundo', 'segundo'], ['segundo', 'filme']]) assert.equal(creditosNaRegra(40, da, na), 40)
  assert.deepEqual([cotaNaConta('starter', {}, 40, 'segundo'), cotaNaConta('starter', { credit_rule: 'segundo' }, 40, 'segundo'), cotaNaConta('starter', null, 40, 'filme'), cotaNaConta('pro', {}, 470, 'segundo')], [69, 60, 40, 806])
  // a tela, sem ler, mostra a regra de quem chega
  for (const [quando, regra] of [[VIRADA - 1, 'filme'], [VIRADA, 'segundo']]) { const { regraParaMostrar } = load({ globals: { Date: relogio(quando) } })(CONTA); assert.equal(await regraParaMostrar(responde(naoLeu[0]), U), regra); assert.equal(await regraParaMostrar(responde(linha('filme')), U), 'filme'); assert.equal(await regraParaMostrar(responde(linha('segundo')), U), 'segundo') }
  // já assina: a mesma régua na tela e na compra
  const { jaAssina, regraNaCompra } = load()(REGRA); for (const [c, sim] of [[{}, false], [{ plan: 'free' }, false], [{ plan: ' Free ' }, false], [{ plan: null, is_pro: false }, false], [{ plan: 'free', is_pro: true }, true], [{ plan: 'starter', is_pro: true }, true], [{ plan: 'starter' }, false], [{ plan: 'creator_trial', is_pro: false }, false]]) assert.equal(jaAssina(c), sim, JSON.stringify(c))
  for (const conta of ['filme', 'segundo']) for (const aberta of ['filme', 'segundo']) assert.deepEqual([regraNaCompra({ regra: conta, assina: true }, aberta), regraNaCompra({ regra: conta, assina: false }, aberta)], [conta, aberta])
  // nenhum lugar que cobra ou concede troca "não li" por uma regra, e quem só mostra usa a leitura de mostrar
  const todos = [...execFileSync('git', ['ls-files', 'app', 'lib', 'components'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((a) => /\.tsx?$/.test(a) && a !== CONTA)]
  const usa = (re) => todos.filter((a) => re.test(ler(a))).sort()
  assert.deepEqual(usa(/\b(?:regraDaConta|regraGravada|contaNaCompra|porContaNaRegra|regraDoFilmeNovo|regraNoCaixaDaConta|paypalQuotaFor|cotaDaRenovacaoApple)\(/), [...QUEM_COBRA, MOSTRA_GRAVADA, VALIDA_SEGUNDO].sort(), 'lugar novo que lê a regra: diga aqui se ele cobra ou só mostra'); assert.deepEqual(usa(/\bregraParaMostrar\(/), [...QUEM_MOSTRA].sort())
  assert.match(fonte(MOSTRA_GRAVADA), /const rule = regraGravada\(perfil\?\.credit_rule\)\s+if \(rule && !retry && .*secondEligible\(.*rule\)\) \{\s+film\.second = true/)
  assert.doesNotMatch(fonte(MOSTRA_GRAVADA), /\b(?:debitVideoCredits|porContaNaRegra|regraNoCaixaDaConta|contaNaCompra)\(|\.(?:insert|update|rpc)\(/)
  assert.match(fonte(VALIDA_SEGUNDO), /const rule = regraGravada\(p\?\.credit_rule\)\s+if \(profile\.error \|\| !p \|\| !rule .*return reply\(\{\}, 403\)[\s\S]*if \(!secondEligible\(.*rule\)\) return reply\(\{\}, 409\)/)
  assert.doesNotMatch(fonte(VALIDA_SEGUNDO), /\b(?:debitVideoCredits|porContaNaRegra|settleFilmComplete|startFilmComplete)\(|\.rpc\(/)
  // o registro da troca nasce só no banco: a porta pública de eventos recusa os nomes que o servidor lê
  const soServidor = /const SERVER_ONLY_EVENTS = new Set\(\[([\s\S]*?)\n\]\)/.exec(fonte('app/api/events/route.ts'))?.[1] ?? ''; for (const nome of ['credit_rule_changed', 'credit_rule_refund_converted', 'two_active_subscriptions', 'second_subscription_ended']) assert.ok(soServidor.includes(`'${nome}'`), nome)
  for (const a of [...QUEM_COBRA, ...QUEM_MOSTRA]) assert.ok(!/(?:regraDaConta|regraGravada|contaNaCompra|regraDoFilmeNovo|regraNoCaixaDaConta)\([^\n]*\)\)?\s*(?:\?\?|\|\|)/.test(fonte(a)), a + ': leitura que falhou virou uma regra')
}, [
  ['coluna que falta vira a conta de hoje', CONTA, "return error || !data ? null : regraGravada(data.credit_rule)", "return error?.code === '42703' ? 'filme' : error || !data ? null : regraGravada(data.credit_rule)"],
  ['conta que não existe vira a conta de hoje', CONTA, "return error || !data ? null : regraGravada(data.credit_rule)", "return error ? null : regraGravada(data?.credit_rule ?? null)"],
  ['resposta sem o campo vira a conta de hoje', CONTA, "valor === null || valor === 'filme' ?", "valor == null || valor === 'filme' ?"],
  ['qualquer texto vira a conta de hoje', CONTA, ": valor === 'segundo' ? 'segundo' : null)", ": valor === 'segundo' ? 'segundo' : 'filme')"],
  ['a compra de uma conta que não existe segue', CONTA, "    if (!data) return 'ausente'\n", "    if (!data) return { regra: 'filme', assina: false }\n"],
  ['a tela sem leitura mostra sempre a conta de hoje', CONTA, '?? regraDeQuemChega(Date.now())', "?? 'filme'"],
  ['a revelação oferece sem conhecer a regra', MOSTRA_GRAVADA, 'if (rule && !retry &&', 'if (!retry &&'],
  ['a rota prepara o segundo filme sem conhecer a regra', VALIDA_SEGUNDO, '!p || !rule ||', '!p ||'],
  ['o filme volta a escolher uma regra no escuro', 'lib/filmComplete/server.ts', '  return regraDaConta(conta, userId)\n', "  return (await regraDaConta(conta, userId)) ?? 'filme'\n"],
  ['o navegador pode criar o registro da troca', 'app/api/events/route.ts', "  'credit_rule_changed', 'credit_rule_refund_converted', // KINEO", "  'credit_rule_refund_converted', // KINEO"],
  ['quem já assina muda de regra comprando de novo', REGRA, 'return conta.assina ? conta.regra : aberta', 'return aberta'],
  ['a compra por filme leva a conta de volta', CONTA, "if (atual === 'segundo' || daCompra === 'filme') return atual", 'if (atual === daCompra) return atual'],
  ['a compra segue sem o banco confirmar a troca', CONTA, "if (error || data?.rule !== 'segundo') throw", 'if (error) throw'],
  ['o caixa não olha quem já assina', CONTA, "return conta !== 'ausente' && conta.assina ? conta.regra : daPagina", 'return daPagina'],
  ['o caixa abre sem ler a conta', CONTA, "  if (!conta) return 'sem_ler'\n", '  if (!conta) return daPagina\n'],
  ['a cota por filme entra sem conversão', REGRA, "return da === 'filme' && na === 'segundo' && creditos > 0 ? Math.ceil((creditos * 60) / 35) : creditos", 'return creditos'],
])

// ── 3b. comprar e renovar por PayPal, Dodo e Apple: scripts/test-support/trilhos-credito-2612.mjs ─────────────────────────────────
const DODO = 'lib/payments/grant.ts', DODO_CAT = 'lib/dodoCatalog.ts', DODO_CAIXA = 'app/api/dodo/checkout/route.ts', DODO_AVISO = 'app/api/dodo/webhook/route.ts', PAYPAL = 'lib/paypal.ts', PAYPAL_CAIXA = 'app/api/paypal/checkout/route.ts', PAYPAL_VENDA = 'lib/payments/paypal.ts', PAGAMENTO = 'lib/payments/alternative.ts', APPLE = 'lib/payments/apple/apply.ts', APPLE_SRV = 'lib/payments/apple/server.ts', APPLE_ANO = 'app/api/cron/apple-annual-refill/route.ts', DODO_SELO = 'lib/payments/dodoRegra2612.ts'
const APPLE_LIB = { '@apple/app-store-server-library': { Environment: {}, SignedDataVerifier: class {}, VerificationException: class extends Error {}, VerificationStatus: {} } }
parte('trilhos', async (m, cena) => {
  for (const [nome, f] of Object.entries(cenasDosTrilhos)) if (!cena || cena === nome) { try { await f(m) } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } }
  if (cena && cena !== 'anoDaApple') return
  // a recarga mensal do anual da Apple: a cota da regra com que a assinatura foi vendida, na unidade da conta; sem ler, fica para a próxima rodada
  for (const [marca, cota, opcoes, vendida] of [[{ credit_rule: 'segundo' }, 60], [{ credit_rule: 'segundo' }, 69, {}, 'filme'], [{}, 40], [{}, null, { semColuna: true }]]) { const unidade = marca.credit_rule ?? 'filme'
    const inicio = new Date(Date.now() - 40 * 86_400_000).toISOString(), fim = new Date(Date.now() + 300 * 86_400_000).toISOString(), pedidos = []
    const db = Object.assign(banco({ profiles: [pessoa(marca)], apple_subscriptions: [{ environment: 'Production', original_transaction_id: 'o', product_id: 'com.usekineo.app.starter.yearly', yearly: true, status: 'active', period_started_at: inicio, expires_at: fim, grace_until: null, last_transaction_id: 't', user_id: U, credit_rule: vendida ?? null }] }, opcoes), { rpc: async (nome, a) => { pedidos.push([nome, a.p_credits, a.p_unit]); return { data: { state: 'granted' }, error: null } } })
    const rota = m.load({ mocks: { ...APPLE_LIB, 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) } }, '@supabase/supabase-js': { createClient: () => db } }, env: CHAVES })(APPLE_ANO)
    const r = await rota.GET({ headers: { get: () => 'Bearer z' }, nextUrl: new URL('https://x.test/?confirm=SEND') })
    assert.equal(r.status, cota ? 200 : r.status); assert.equal(JSON.stringify(pedidos), JSON.stringify(cota ? [['apple_refill_month_2712', cota, unidade]] : []), 'recarga do anual da Apple'); if (!cota) assert.match(JSON.stringify(r.body), /credit_rule_unavailable/)
  }
}, [
  ['o caixa da Dodo abre sem a regra', DODO_CAIXA, '...(tier ? regraNoMetadataDodo(user.id, sku, regraDoCredito) : {}),', '', 'porEscrito'],
  ['o caixa da Dodo não escreve a regra de hoje', DODO_CAIXA, '...(tier ? regraNoMetadataDodo(user.id, sku, regraDoCredito) : {}),', "...(tier && regraDoCredito === 'segundo' ? regraNoMetadataDodo(user.id, sku, regraDoCredito) : {}),", 'trocaDeVersao'],
  ['o começo da compra não diz a regra', DODO_CAIXA, '        ...(tier ? { credit_rule: regraDoCredito } : {}), // KINEO', '        // KINEO', 'porEscrito'],
  ['a Dodo não olha quem já assina', DODO_CAIXA, "await regraNoCaixaDaConta(supabase, user.id, Date.now(), req.nextUrl.searchParams.get('cr'))", "regraNoCaixa(Date.now(), req.nextUrl.searchParams.get('cr'))", 'assinante'],
  ['o PayPal não olha quem já assina', PAYPAL_CAIXA, "await regraNoCaixaDaConta(supabase, user.id, Date.now(), req.nextUrl.searchParams.get('cr'))", "regraNoCaixa(Date.now(), req.nextUrl.searchParams.get('cr'))", 'assinante'],
  ['o selo da Dodo não confere', DODO_SELO, 'if (segredo && veio.length === certo.length && timingSafeEqual(veio, certo) && noPrazo)', 'if (noPrazo)', 'seloDaDodo'],
  ['o selo da Dodo vale para sempre', DODO_SELO, ' && timingSafeEqual(veio, certo) && noPrazo)', ' && timingSafeEqual(veio, certo))', 'seloDaDodo'],
  ['o selo da Dodo não prende a conta', DODO_SELO, '${conta}:${sku}:${regra}:${abertaEm}', '${sku}:${regra}:${abertaEm}', 'seloDaDodo'],
  ['o selo da Dodo não prende a regra', DODO_SELO, '${conta}:${sku}:${regra}:${abertaEm}', '${conta}:${sku}:${abertaEm}', 'seloDaDodo'],
  ['sem segredo no servidor qualquer selo vale', DODO_SELO, 'if (segredo && veio', 'if (veio', 'seloDaDodo'],
  ['o painel do admin não explica o saldo convertido', 'lib/admin/ledgerGrants.ts', "  'credit_rule_changed', 'credit_rule_refund_converted', // KINEO", "  'credit_rule_refund_converted', // KINEO", 'chega'],
  ['o caixa da Dodo anuncia a cota de hoje', DODO_CAIXA, 'dodoSkuCredits(sku, regraDoCredito)', 'dodoSkuCredits(sku)', 'porEscrito'],
  ['o aviso da Dodo só olha a data', DODO_AVISO, "regraDaAssinaturaDodo((campo) => dodoMetadataString(data, campo), str(data, 'created_at'))", "regraDaAssinaturaDodo(() => null, str(data, 'created_at'))", 'trocaDeVersao'],
  ['o carimbo da Dodo vale também antes da virada', DODO_CAT, '  if (criada < VIRADA_DO_CREDITO_2701_MS) return \'filme\'\n', '', 'carimboDaDodo'],
  ['sem carimbo, a Dodo vende sempre na conta de hoje', DODO_CAT, "criada < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS + DIA_MS ? 'filme' : regraDeQuemChega(criada)", "'filme'", 'carimboDaDodo'],
  ['a página da Dodo aberta por uma versão de antes vende na regra nova', DODO_CAT, "criada < VIRADA_DO_CREDITO_2701_MS + ABA_ANTIGA_VALE_MS + DIA_MS ? 'filme' : regraDeQuemChega(criada)", 'regraDeQuemChega(criada)', 'carimboDaDodo'],
  ['a Dodo esquece a aba de antes da virada', DODO_CAT, ' + ABA_ANTIGA_VALE_MS + DIA_MS', ' + DIA_MS', 'carimboDaDodo'],
  ['o caixa da Dodo abre sem a prova', DODO_CAIXA, "  if (!regraDoCredito || regraDoCredito === 'sem_ler') {", "  if (regraDoCredito === 'sem_ler') {", 'prova'],
  ['o caixa da Dodo abre sem ler a conta', DODO_CAIXA, "  if (!regraDoCredito || regraDoCredito === 'sem_ler') {", '  if (!regraDoCredito) {', 'assinante'],
  ['o caixa do PayPal abre sem a prova', PAYPAL_CAIXA, "  if (!regraDoCredito || regraDoCredito === 'sem_ler') return", "  if (regraDoCredito === 'sem_ler') return", 'prova'],
  ['o caixa do PayPal abre sem ler a conta', PAYPAL_CAIXA, "  if (!regraDoCredito || regraDoCredito === 'sem_ler') return", '  if (!regraDoCredito) return', 'assinante'],
  ['o login do PayPal perde a prova', 'lib/paypalCheckoutIntent.ts', '&billing=${billing}${conta}&resumed=1`', '&billing=${billing}&resumed=1`', 'prova'],
  ['a 1ª cobrança da Dodo conta como mês novo', DODO_CAT, " && !(agoraMs - Date.parse(criadaEm ?? '') < 20 * DIA_MS)", '', 'chega'],
  ['a renovação da Dodo conta como compra', DODO_CAT, '< 20 * DIA_MS)', '< 40 * DIA_MS)', 'renova'],
  ['a Dodo ignora a regra da compra', DODO, '{ credit_rule: input.regra }', '{}', 'chega'],
  ['a Dodo ignora a unidade da conta', DODO, 'creditosDoTrilhoAlternativo0812(input.tier, input.valorPagoUsdMinor), conta)', "creditosDoTrilhoAlternativo0812(input.tier, input.valorPagoUsdMinor), 'filme')", 'renova'],
  ['a Dodo soma por cima de outra regra', DODO, '      credit_rule: row.credit_rule,\n    }).select', '    }).select', 'regraNoMeio'],
  ['a renovação da Dodo grava por cima de outra regra', DODO, ".eq('id', input.userId), { credit_rule: current?.credit_rule })", ".eq('id', input.userId), {})", 'noMesmoInstante'],
  ['a renovação da Dodo não leva a conta para a regra dela', DODO, "): Promise<GrantResult> {\n  await levaParaARegra(admin, input) // KINEO-CREDITO-POR-SEGUNDO-2612\n  const { data: current, error: readErr } = await admin\n    .from('profiles')\n    .select('video_credits, credit_rule')", "): Promise<GrantResult> {\n  const { data: current, error: readErr } = await admin\n    .from('profiles')\n    .select('video_credits, credit_rule')", 'renova'],
  ['o plano indiano entra sem conversão', DODO, "creditosNaRegra(input.credits, 'filme', regraDaLinha(row, input.userId))", 'input.credits', 'porFilmeNaConta'],
  ['a Dodo apaga o que aconteceu no meio', LIDO, 'return Object.entries(lido).reduce(', 'return Object.entries({}).reduce(', 'noMesmoInstante'],
  ['o caixa do PayPal abre sem a regra', PAYPAL_CAIXA, 'paypalCustomId(user.id, regraDoCredito)', 'user.id', 'chega'],
  ['o PayPal carimba também a conta de hoje', PAYPAL, "return regra === 'segundo' ? `${userId}|segundo` : userId", 'return `${userId}|${regra}`', 'porEscrito'],
  ['a venda do PayPal ignora a regra da compra', PAYPAL_VENDA, 'valorPagoUsdMinor, regra)\n    },', 'valorPagoUsdMinor)\n    },', 'chega'],
  ['o registro da venda do PayPal diz outra cota', PAYPAL_VENDA, 'await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor, regra),', 'await paypalQuotaFor(db, userId, mapped.tier, valorPagoUsdMinor),', 'chega'],
  ['o registro da venda do PayPal não converte', PAYPAL, "const conta = regra === 'segundo' ? regra : await regraDaConta(admin, userId)", 'const conta = regra', 'porFilmeNaConta'],
  ['o PayPal não leva a conta para a regra da compra', PAYPAL, "  await porContaNaRegra(admin, userId, regra, { source: 'paypal', reference: subscriptionId })\n    .catch(() => { throw new GrantNotAppliedError('payment_profile_unavailable') })\n", '', 'chega'],
  ['o PayPal ignora a unidade da conta', PAYPAL, 'cotaDoPaypal(tier, valorPagoUsdMinor, regra, regraDaLinha(profile))\n    return {\n      is_pro', 'cotaDoPaypal(tier, valorPagoUsdMinor, regra, regra)\n    return {\n      is_pro', 'renova'],
  ['o PayPal grava por cima do que aconteceu no meio', PAGAMENTO, 'sobreOLido(db.from(\'profiles\').update(build(profile)).eq(\'id\', userId), {', '((q: any, _lido: unknown) => q)(db.from(\'profiles\').update(build(profile)).eq(\'id\', userId), {', 'noMesmoInstante'],
  ['o PayPal soma por cima de outra regra', PAGAMENTO, ', credit_rule: profile.credit_rule,', ',', 'regraNoMeio'],
  ['o PayPal pede uma coluna que a conta não tem', PAGAMENTO, 'paypal_subscription_id,credit_rule\')', 'paypal_subscription_id,credit_rule,updated_at\')', 'chega'],
  ['a promoção não reconhece quem comprou na regra nova', 'lib/kling4PromoServer.ts', 'readPaypalCustomId(sub.custom_id).userId !== userId', 'sub.custom_id !== userId', 'donoNoPaypal'],
  ['a falha do PayPal prende a venda', PAYPAL, "\n    .catch(() => { throw new GrantNotAppliedError('payment_profile_unavailable') })\n", '\n', 'semLer'],
  ['a compra pela Apple segue a conta', APPLE_SRV, 'volta ?? decidida ?? regraNaApple(conta, Date.parse(t.soldAt))', 'conta.regra', 'chega'],
  ['a Apple vende pela hora em que o aviso chega', APPLE_SRV, 'regraNaApple(conta, Date.parse(t.soldAt))', 'regraNaApple(conta, Date.now())', 'trocaDeVersao'],
  ['a compra da véspera entregue depois segue a conta de agora', REGRA, "  if (compradaEmMs < VIRADA_DO_CREDITO_2701_MS) return 'filme'\n  return regraNaCompra(conta, regraNoCaixa(compradaEmMs", '  return regraNaCompra(conta, regraNoCaixa(compradaEmMs', 'marcaDaApple'],
  ['a Apple vira com a data seca, sem as 48 horas da tela antiga', REGRA, "regraNoCaixa(compradaEmMs, conta.regra) ?? 'segundo'", "'segundo'", 'chega'],
  ['a venda da Apple não registra a regra', APPLE, '    ...carimboDaRegra(rule), // KINEO-CREDITO-POR-SEGUNDO-2612\n', '', 'trocaDeVersao'],
  ['a renovação que chega primeiro conta pela hora dela', APPLE, "tx.transactionReason === 'RENEWAL' ? iso(tx.originalPurchaseDate) ?? started : started", 'started', 'trocaDeVersao'],
  ['a renovação da Apple ignora a marca', APPLE_SRV, "marca === 'filme' ? 'filme' : conta", 'conta', 'renova'],
  ['a compra da Apple não diz como foi vendida', APPLE_SRV, 'p_sold_by: regra } }', 'p_sold_by: null } }', 'marcaDaApple'],
  ['a renovação da Apple muda a marca', APPLE_SRV, 'noBanco: { p_unit: conta.regra, p_sold_by: null } }', "noBanco: { p_unit: conta.regra, p_sold_by: 'segundo' } }", 'marcaDaApple'],
  ['a compra da Apple não diz em que unidade contou', APPLE_SRV, 'noBanco: { p_unit: unidade,', "noBanco: { p_unit: 'segundo',", 'marcaDaApple'],
  ['a concessão da Apple vai sem a marca', APPLE_SRV, "chamar('grant_apple_purchase_2612', { ...args, p_credits: c.creditos, ...c.noBanco })", 'chamar(name, args)', 'marcaDaApple'],
  ['a conta que mudou no meio espera outro aviso', APPLE_SRV, "if (feita.state !== 'changed') return feita", 'if (feita) return feita', 'marcaDaApple'],
  ['uma variável do servidor volta a decidir a compra pela Apple', 'lib/payments/apple/chave.ts', '  return COMPRA_PELA_APPLE_LIGADA\n', "  return process.env.KINEO_APPLE_PURCHASE === 'enabled'\n", 'appleDesligada'],
  ['a renovação do site olha o ambiente direto', 'lib/credits/renewalBalance.ts', 'return applePurchaseEnabled() ?', "return process.env.KINEO_APPLE_PURCHASE === 'enabled' ?", 'appleDesligada'],
  ['a conta apagada prende o aviso da Apple', APPLE_SRV, "  if (conta === 'ausente') return { creditos: product.credits, regra: 'filme', noBanco: { p_unit: 'filme', p_sold_by: null } } // a função do banco responde 'orphan' e nada é concedido\n", "  if (conta === 'ausente') throw new Error('credit_rule_unavailable')\n", 'appleQueNaoConcede'],
  ['a Apple ignora a cota da regra', APPLE_SRV, 'p_credits: c.creditos, ', '', 'marcaDaApple'],
  ['o anual da Apple ignora a regra', APPLE_ANO, 'p_credits: cota.creditos, p_unit', 'p_credits: product.credits, p_unit', 'anoDaApple'],
  ['o anual da Apple ignora a marca da assinatura', APPLE_SRV, 'cotaVendida(product, vendidaPor(linha.credit_rule, conta), conta)', 'cotaVendida(product, conta, conta)', 'anoDaApple'],
  ['a tela mostra a conta, e não a compra', 'lib/credits/regraNaTelaServer2701.ts', 'compra: regraNaCompra({ regra: conta, assina: jaAssina(data) }, deQuemChega)', 'compra: conta', 'tela'],
  ['quem já assina muda de regra comprando em outro caixa', REGRA, 'return conta.assina ? conta.regra : aberta', 'return aberta', 'tela'],
])

// ── 3c. a assinatura no resto do ano: recarga mensal do anual, troca para o anual, Business e resgate para o Starter ──────────────
// A cota é a da regra com que a assinatura foi vendida, e entra na unidade da conta. [a assinatura, a conta, a cota do Starter]: vendida por filme numa conta que passou para 'segundo', 40 viram 69
const RECARGA = 'app/api/cron/annual-credit-refill/route.ts', ANUAL = 'lib/billing/annualSwitch.ts', ANUAL_GRAVA = 'lib/billing/annualSwitchCore.ts', BUSINESS = 'lib/billing/trocaBusiness.ts', RESGATE = 'lib/billing/starterRescueServer.ts'
parte('assinatura', async ({ load, loadCom }) => {
  const S = { credit_rule: 'segundo' }, meia = (db, faz) => { const from = db.from; let vez = 1; db.from = (t) => { const q = from(t); if (t !== 'profiles') return q; const update = q.update; q.update = (p) => { if (vez-- > 0) faz(db.tabelas.profiles[0]); return update(p) }; return q } }
  for (const [marca, naConta, cota] of [[{}, {}, 40], [S, S, 60], [{}, S, 69]]) {
    const nome = JSON.stringify([marca, naConta]), converte = (n) => (marca === S || naConta !== S ? n : Math.ceil(n * 60 / 35)), daRegra = marca === S ? 60 : 40
    const inicio = Math.floor((Date.now() - 40 * 86_400_000) / 1000), sub = { id: 'sub_a', currency: 'usd', current_period_start: inicio, metadata: { tier: 'starter', supabase_user_id: U, ...marca }, items: { data: [{ price: { recurring: { interval: 'year' }, unit_amount: load()('lib/checkoutPricing.ts').ANNUAL_PRICES.starter.usd, currency: 'usd' } }] } }
    const recarga = async (db) => { const rota = load({ mocks: { 'next/server': { NextResponse: { json: (b, k) => ({ body: b, status: k?.status ?? 200 }) } }, '@supabase/supabase-js': { createClient: () => db }, '@/lib/stripe': { stripe: { subscriptions: { list: async function* () { yield sub } } } } }, env: CHAVES })(RECARGA); return (await rota.GET({ headers: { get: () => 'Bearer z' }, nextUrl: new URL('https://x.test/?confirm=SEND') })).body }
    const db = banco({ profiles: [pessoa({ plan: 'starter', video_credits: 3, stripe_subscription_id: 'sub_a', credit_rule: null, ...naConta })] }), r = await recarga(db); assert.equal(db.tabelas.profiles[0].video_credits, cota, 'recarga do anual ' + nome); assert.deepEqual([...r.granted.map((g) => g.credits), db.tabelas.events[0].metadata.credits], [cota, cota], nome)
    // troca do mensal para o anual: os três números da oferta são a cota da assinatura, e o que entra na conta é na unidade dela
    const troca = load()(ANUAL).annualSwitchCredits('starter', 900, 7600, 'usd', { tier: 'starter', ...marca }); assert.deepEqual([troca.perMonthToday, troca.perMonthAfter, troca.same], [daRegra, daRegra, true], nome)
    const A = loadCom((a, x) => (a === ANUAL_GRAVA ? x + '\nexport const paraOTeste = { recordSwitch, finishPendingGrant }\n' : x), { mocks: { '@/lib/stripe': { stripe: {} } } })(ANUAL_GRAVA).paraOTeste, pedido = (admin) => ({ admin, userId: U, ledgerId: 'razao', tier: 'starter', customerId: 'cus', subscriptionId: 'sub_a', path: '/x', quota: daRegra, soldBy: marca.credit_rule ?? 'filme', eventMetadata: {} })
    { const d = banco({ profiles: [pessoa({ plan: 'starter', video_credits: 3, credit_rule: null, ...naConta })] }), feito = await A.recordSwitch(pedido(d)); assert.deepEqual([feito.credits_granted, feito.credits_after, d.tabelas.profiles[0].video_credits], [true, cota, cota], nome); const m = d.tabelas.events[0].metadata; assert.deepEqual([m.credits_quota, m.credit_rule], [cota, naConta.credit_rule], nome) }
    // a subida (SUBIDA-MES-NOVO-2612): o número que a tela prometeu fica na regra da assinatura, e entra na unidade da conta. Sem o número, vale a diferença entre as cotas (500 − 40 = 460; 500 − 60 = 440)
    const B = load()(BUSINESS), meta = B.businessUpgradeMetadata({ tier: 'starter', ...marca }, 'starter', 'business', '2027-02-01T00:00:00.000Z', 500 - daRegra)
    assert.deepEqual([meta.business_upgrade_credits, meta.plan_credits, meta.credit_rule], [String(500 - daRegra), '500', marca.credit_rule])
    const decide = B.businessUpgradeGrantDecision({ billingReason: 'subscription_update', invoice: { created: Date.parse('2027-02-01T00:01:00Z') / 1000 }, subscription: { id: 'sub_b', metadata: meta } }); assert.deepEqual([decide.grant, decide.upgrade.credits, decide.upgrade.soldBy], [true, 500 - daRegra, marca.credit_rule ?? 'filme'])
    for (const [escrito, da] of [[undefined, 500 - daRegra], ['9999', 500]]) assert.equal(B.businessUpgradeGrantDecision({ billingReason: 'subscription_update', invoice: { created: Date.parse('2027-02-01T00:01:00Z') / 1000 }, subscription: { id: 'sub_b', metadata: { ...meta, business_upgrade_credits: escrito } } }).upgrade.credits, da)
    const naSubida = (mais) => { const d = banco({ profiles: [pessoa({ plan: 'starter', is_pro: true, stripe_subscription_id: 'sub_b', stripe_customer_id: 'cus_b', credit_rule: null, ...mais })], events: [], stripe_events: [] }); d.rpc = rpcDaRegra(() => d.tabelas.profiles, () => d.tabelas.events, () => d.tabelas.stripe_events); return d }
    const sobe = (d) => B.applyBusinessUpgradeGrant(d, { userId: U, subscription: { id: 'sub_b', customer: 'cus_b', metadata: meta }, upgrade: decide.upgrade, invoice: { id: 'in_b', amount_paid: 100, currency: 'usd' }, path: '/x' }), dB = naSubida({ video_credits: 5, ...naConta }), entra = converte(500 - daRegra); assert.equal((await sobe(dB)).status, 'granted'); assert.deepEqual([dB.tabelas.profiles[0].video_credits, dB.tabelas.profiles[0].plan, dB.tabelas.profiles[0].credit_rule], [5 + entra, 'business', naConta.credit_rule ?? null], 'Business ' + nome); assert.equal(dB.tabelas.events[0].metadata.credits_delta, entra); assert.equal((await sobe(dB)).status, 'already_granted'); assert.equal(dB.tabelas.profiles[0].video_credits, 5 + entra)
    assert.equal(B.businessDowngradePhaseMetadata('starter', 'a', 'b', marca.credit_rule ?? 'filme').plan_credits, String(daRegra))
    // resgate para o Starter depois da renovação recusada
    const R = load({ mocks: { '@/lib/stripe': { stripe: {} }, '@/lib/serverEvents': { writeServerEvent: async () => true } } })(RESGATE), resgata = (d) => R.applyStarterRescueGrant(d, { userId: U, subscriptionId: 'sub_c', customerId: 'cus_c', invoiceId: 'in_c', amountPaid: 900, currency: 'usd', billingReason: 'subscription_update', metadata: { tier: 'starter', ...marca }, path: '/x' })
    const db2 = banco({ profiles: [pessoa({ plan: 'pro', video_credits: 1, stripe_subscription_id: 'sub_c', stripe_customer_id: 'cus_c', credit_rule: null, ...naConta })] }); await resgata(db2); assert.equal(db2.tabelas.profiles[0].video_credits, cota, 'resgate ' + nome)
    // outra compra muda a conta entre a leitura e a gravação, com o saldo em zero: nada entra na unidade errada. Quem pode tenta de novo, e o resto fica para o reenvio
    if (naConta === S) continue
    const vira = (l) => { l.credit_rule = 'segundo' }, zerada = (mais) => { const d = banco({ profiles: [pessoa({ plan: 'starter', video_credits: 0, credit_rule: null, ...mais })] }); meia(d, vira); return d }, saldo = (d) => d.tabelas.profiles[0].video_credits
    { const d = zerada({ stripe_subscription_id: 'sub_a' }), a = await recarga(d); assert.deepEqual([saldo(d), a.granted.length, a.skipped[0].why], [0, 0, 'account_changed']); await recarga(d); assert.equal(saldo(d), 69, 'a rodada seguinte da recarga') }
    { const d = zerada({}), a = await A.recordSwitch(pedido(d)); assert.deepEqual([saldo(d), a.credits_granted, a.profile_updated], [0, false, false]); const b = await A.finishPendingGrant({ admin: d, userId: U, ledgerId: 'razao', record: d.tabelas.events[0].metadata, customerId: 'cus', subscriptionId: 'sub_a' }); assert.deepEqual([saldo(d), b.credits_granted], [0, false], 'o razão pendente é da unidade antiga') }
    { const d = naSubida({ video_credits: 0 }), rpc = d.rpc; let vez = 1; d.rpc = (n, a) => { if (vez-- > 0) vira(d.tabelas.profiles[0]); return rpc(n, a) }; assert.equal((await sobe(d)).status, 'granted'); assert.equal(saldo(d), 789, 'a subida lê de novo') }
    { const d = zerada({ plan: 'pro', stripe_subscription_id: 'sub_c', stripe_customer_id: 'cus_c' }); await assert.rejects(resgata(d), /starter rescue grant failed/); assert.equal(saldo(d), 0); await resgata(d); assert.equal(saldo(d), 69, 'o reenvio do resgate') }
  }
  // a conta cuja regra não se lê não recebe nada
  for (const estranha of ['outra', undefined]) { const d = banco({ profiles: [{ ...pessoa({ plan: 'starter', video_credits: 5 }), credit_rule: estranha ?? 'x' }] }); await assert.rejects(load()(BUSINESS).applyBusinessUpgradeGrant(d, { userId: U, subscription: { id: 's', customer: 'c', metadata: { tier: 'business' } }, upgrade: { from: 'starter', to: 'business', credits: 460, soldBy: 'filme', upgradeAt: 'x', key: 'k', ledgerId: 'l' }, path: '/x' }), /credit rule unknown/); assert.equal(d.tabelas.profiles[0].video_credits, 5) }
}, [
  ['a recarga do anual ignora o carimbo', RECARGA, "cotaDaAssinatura(tier, sub.metadata, annualRefillCredits(tier, yearly.price?.unit_amount ?? null, yearly.price?.currency ?? sub.currency ?? 'usd'))", "annualRefillCredits(tier, yearly.price?.unit_amount ?? null, yearly.price?.currency ?? sub.currency ?? 'usd')"],
  ['a recarga do anual entra sem conversão', RECARGA, 'creditosNaRegra(cota, lerRegraDoCredito(sub.metadata?.credit_rule), conta)', 'cota'],
  ['a recarga do anual grava por cima de outra regra', RECARGA, ".eq('id', userId), { credit_rule: profile.credit_rule })", ".eq('id', userId), {})"],
  ['a troca para o anual ignora o carimbo', ANUAL, 'cotaDaAssinatura(tier, metadata, annualRefillCredits(tier, annualMinor, currency))', 'annualRefillCredits(tier, annualMinor, currency)'],
  ['a troca para o anual entra sem conversão', ANUAL_GRAVA, 'creditosNaRegra(input.quota, input.soldBy, conta)', 'input.quota'],
  ['a troca para o anual grava por cima de outra regra', ANUAL_GRAVA, ".eq('id', input.userId), { credit_rule: fresh.credit_rule })", ".eq('id', input.userId), {})"],
  ['a troca para o anual termina um razão de outra unidade', ANUAL_GRAVA, '{ credit_rule: input.record.credit_rule ?? null })', '{})'],
  ['o Business soma pela conta de hoje', BUSINESS, 'cota - creditosDoPlano(from, soldBy)', "cota - creditosDoPlano(from, 'filme')"],
  ['o Business entra sem conversão', BUSINESS, 'creditosNaRegra(upgrade.credits, upgrade.soldBy, regra)', 'upgrade.credits'],
  ['a descida do Business anuncia a cota de hoje', BUSINESS, 'plan_credits: String(creditosDoPlano(target, regra))', "plan_credits: String(creditosDoPlano(target, 'filme'))"],
  ['o resgate concede a cota de hoje', RESGATE, "cotaNaConta('starter', input.metadata, ", "cotaNaConta('starter', {}, "],
  ['o resgate entra sem conversão', RESGATE, "creditosDoPlano('starter', 'filme'), conta)", "creditosDoPlano('starter', 'filme'), 'filme')"],
  ['o resgate grava por cima de outra regra', RESGATE, ".eq('id', input.userId), { credit_rule: profile.credit_rule })", ".eq('id', input.userId), {})"],
])

// ── 4. o banco: as colunas, a troca de regra, a unidade da cobrança, o crédito que volta e a compra em outra regra, num Postgres em memória ───────────────
// A conta, a tranca de 22/12, a compra da Apple e as funções de débito e estorno são as do banco no ar; a migração roda por cima. PGlite é obrigatório: esta prova nunca é pulada. O que
// pede duas conexões ao mesmo tempo está em scripts/test-credito-conversao-banco-2612.mjs.
async function postgres(opcoes) {
  const onde = process.env.KINEO_PGLITE_PATH
  const { PGlite } = await import(onde ? pathToFileURL(onde + '/dist/index.js').href : '@electric-sql/pglite')
  const pg = new PGlite(); for (const sql of baseDoCredito(opcoes)) await pg.exec(sql)
  const q = async (sql, v) => (await pg.query(sql, v)).rows, roda = (sql) => pg.exec(numaTransacao(sql)).catch(async (e) => { await pg.exec('rollback'); throw e })
  /** Um comando com a chave de quem está logado (ou com a do servidor), como o site faz. */
  const como = async (papel, sql) => { await pg.exec('begin'); try { await pg.exec(`set local role ${papel}; select set_config('request.jwt.claim.sub', '${EU}', true)`); const r = await pg.query(sql); await pg.exec('commit'); return r.rows } catch (e) { await pg.exec('rollback'); throw e } }
  const conta = async (id = EU) => (await q('select credit_rule r, video_credits v from public.profiles where id = $1', [id]))[0], regra = async (id = EU) => (await conta(id)).r
  const saldo = (v, r = null, id = EU) => q('update public.profiles set video_credits = $1, credit_rule = $2 where id = $3', [v, r, id])
  const poe = async (r = 'segundo', meta = {}, id = EU) => (await q(...chamadaPorNome('set_credit_rule_2612', { p_user: id, p_rule: r, p_meta: meta })))[0].n
  const debita = (ref, custo, id = EU) => q('select public.debit_video_credits_service($1, $2, $3) n', [ref, custo, id]).then((r) => r[0].n), estorna = (ref) => q('select public.refund_render_credits($1) n', [ref]).then((r) => r[0].n)
  const encurta = (ref, entregue, id = EU) => q('select public.adjust_cinematic_price_2512($1, $2, $3) n', [ref, id, entregue]).then((r) => r[0].n), unidade = async (ref) => (await q('select credit_rule r from public.credit_debits where render_id = $1', [ref]))[0]?.r
  const registros = async (nome = 'credit_rule_changed') => (await q('select metadata m from public.events where name = $1 order by created_at, id', [nome])).map((x) => x.m), confere = async () => (await q(ler(CONFERIR))).map((x) => x.estado)
  return { pg, q, roda, como, conta, regra, saldo, poe, debita, estorna, encurta, unidade, registros, confere }
}
const ANTES = [...Array(8).fill('falta'), 'certo', 'falta', 'falta', ...Array(6).fill('0')], DEPOIS = [...Array(11).fill('certo'), ...Array(6).fill('0')], comSegundo = (n) => [...DEPOIS.slice(0, 11), String(n), ...DEPOIS.slice(12)]
const cenasDoBanco = {
  // as colunas: ninguém muda com a migração, a pessoa não escolhe a própria regra, e só os valores certos entram
  coluna: async ({ fonte }) => {
    const b = await postgres(), { roda, como, regra } = b; assert.deepEqual(await b.confere(), ANTES, 'antes da migração'); await b.debita('cinematic-velho', 5)
    await roda(fonte(MIGRACAO)); assert.equal(await regra(), null, 'ninguém muda com a migração'); await roda(fonte(MIGRACAO)); assert.equal(await regra(), null, 'rodar de novo não muda nada'); assert.deepEqual(await b.confere(), DEPOIS, 'depois da migração'); assert.deepEqual(await b.registros(), []); assert.equal(await b.unidade('cinematic-velho'), null)
    // a pessoa não escolhe a própria regra: nem sozinha, nem junto de um campo que ela pode mudar, nem depois de o servidor gravar
    await como('authenticated', `update public.profiles set credit_rule = 'segundo', name = 'Ana' where id = '${EU}'`); assert.deepEqual(await b.q('select name, credit_rule r from public.profiles where id = $1', [EU]), [{ name: 'Ana', r: null }], 'só o campo dela muda')
    await como('service_role', `update public.profiles set credit_rule = 'segundo' where id = '${EU}'`); assert.equal(await regra(), 'segundo', 'o servidor grava')
    for (const v of ["'filme'", 'null', "'outra'"]) { await como('authenticated', `update public.profiles set credit_rule = ${v} where id = '${EU}'`); assert.equal(await regra(), 'segundo', v) }
    await como('authenticated', `update public.profiles set credit_rule = 'segundo' where id = '${OUTRA}'`); assert.equal(await regra(OUTRA), null, 'nem a de outra pessoa')
    await assert.rejects(como('anon', `insert into public.profiles (id, credit_rule) values ('${EU}', 'filme')`), /permission denied/); await assert.rejects(como('authenticated', `insert into public.profiles (id, credit_rule) values ('${EU}', 'filme')`), /permission denied/)
    assert.deepEqual(await como('authenticated', 'select id, credit_rule from public.profiles'), [{ id: EU, credit_rule: 'segundo' }], 'ela lê só a própria')
    for (const v of ["'outra'", "''", "'Segundo'"]) { await assert.rejects(como('service_role', `update public.profiles set credit_rule = ${v} where id = '${OUTRA}'`), /profiles_credit_rule_2612/, v); await assert.rejects(como('service_role', `update public.credit_debits set credit_rule = ${v}`), /credit_debits_credit_rule_2612/, v) }
    await como('service_role', `update public.profiles set credit_rule = 'filme' where id = '${OUTRA}'`); assert.equal(await regra(OUTRA), 'filme')
    // sem a tranca de 22/12 a migração não entra pela metade; e se o ajuste de preço do banco já for outro, também não
    const semTranca = await postgres({ tranca: false }); await assert.rejects(semTranca.roda(fonte(MIGRACAO)), /guard is not in place/); await assert.rejects(semTranca.regra(), /credit_rule/)
    const semApple = await postgres(); await semApple.pg.exec('drop function public.apple_settle(uuid)'); await assert.rejects(semApple.roda(fonte(MIGRACAO)), /Apple purchase tables are not in place/); await assert.rejects(semApple.regra(), /credit_rule/)
    const outroAjuste = await postgres(); await outroAjuste.pg.exec("create or replace function public.adjust_cinematic_price_2512(p_render text, p_user uuid, p_delivered integer, p_meta jsonb default '{}'::jsonb) returns integer language sql as 'select 1'"); await assert.rejects(outroAjuste.roda(fonte(MIGRACAO)), /adjust_cinematic_price_2512 changed/); await assert.rejects(outroAjuste.regra(), /credit_rule/); assert.equal(await outroAjuste.encurta('x', 1), 1)
  },
  // a troca de regra, num sentido só: o saldo que a conta já tinha vale pelo menos os mesmos filmes, em qualquer tamanho; repetir não muda nada, e ninguém volta
  troca: async ({ fonte, load }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); const { creditCostForDuration: custo } = load()(CUSTO), tabela = precos(custo, [10, 15, 16, 20, 30, 35, 45, 60, 75, 90, 120, 180]), dados = { profiles: [], events: [] }
    assert.deepEqual(precos(custo), [[15, 10, 15], [30, 18, 30], [35, 21, 35], [45, 27, 45], [60, 35, 60], [90, 53, 90]])
    for (let v = 0; v <= 500; v++) dados.profiles.push({ id: `00000000-0000-4000-9000-${String(v).padStart(12, '0')}`, video_credits: v })
    for (const v of [null, -3, 501, 1306, 99_999, 100_000_000]) dados.profiles.push({ id: `00000000-0000-4000-a000-${String(dados.profiles.length).padStart(12, '0')}`, video_credits: v })
    await b.pg.exec(`insert into auth.users (id) values ${dados.profiles.map((p) => `('${p.id}')`).join()}; update public.profiles p set video_credits = v.c from (values ${dados.profiles.map((p) => `('${p.id}'::uuid, ${p.video_credits ?? 'null'}::integer)`).join()}) as v (id, c) where p.id = v.id`)
    const antes = dados.profiles.map((p) => p.video_credits), dublê = trocaDeRegra(() => dados.profiles, () => dados.events)
    // compra por filme não muda ninguém; por segundo muda uma vez; repetir, ou comprar por filme depois, não muda de novo
    for (const [volta, compra] of ['filme', 'segundo', 'segundo', 'filme', 'segundo'].entries()) {
      const daFuncao = await b.q(`select id, public.set_credit_rule_2612(id, '${compra}', '{"source":"stripe"}') n from public.profiles where id::text ~ '-[9a]000-' order by id`), doDuble = dados.profiles.map((p) => dublê({ p_user: p.id, p_rule: compra, p_meta: { source: 'stripe' } }).data)
      assert.equal(daFuncao.length, antes.length); daFuncao.forEach((x, k) => { assert.deepEqual(x.n, doDuble[k], `volta ${volta}, saldo ${antes[k]}: a função e o dublê`); assert.equal(x.n.changed, volta === 1); assert.equal(x.n.rule, volta === 0 ? 'filme' : 'segundo') })
    }
    const depois = await b.q("select id, video_credits v, credit_rule r from public.profiles where id::text ~ '-[9a]000-' order by id"); let provas = 0
    depois.forEach((x, k) => { const a = Math.max(0, antes[k] ?? 0), d = Math.max(0, x.v ?? 0); assert.equal(x.r, 'segundo'); if (!(antes[k] > 0)) assert.equal(x.v, antes[k], 'saldo vazio ou devedor fica como está'); else assert.equal(x.v, Math.ceil(a * 60 / 35)); for (const [s, hoje, nova] of tabela) { provas++; assert.ok(Math.floor(d / nova) >= Math.floor(a / hoje), `${a} créditos faziam ${Math.floor(a / hoje)} filmes de ${s} s; ${d} fazem ${Math.floor(d / nova)}`) } })
    assert.ok(provas > 6000); const reg = await b.registros(); assert.equal(reg.length, antes.length, 'um registro por conta'); assert.deepEqual(reg.find((m) => m.before === 35), { source: 'stripe', from: 'filme', to: 'segundo', before: 35, own: 35, after: 60 })
    assert.deepEqual(await b.poe('segundo', {}, '00000000-0000-4000-8000-0000000000ff'), { changed: false, rule: null }, 'conta que não existe'); for (const [u, r] of [[null, 'segundo'], [EU, null], [EU, 'outra']]) await assert.rejects(b.q('select public.set_credit_rule_2612($1, $2)', [u, r]), /invalid input/)
    // quem chama
    for (const papel of ['anon', 'authenticated']) for (const f of [`select public.set_credit_rule_2612('${EU}', 'segundo')`, "select public.grant_purchase_2612(null, null, null, null, null, null, null, null, null)", 'select public.credit_rule_refund_2612()', 'select public.credit_rule_charge_2612()', "select public.credit_rule_back_2612('x', null, null, 0, 1)"]) await assert.rejects(b.como(papel, f), /permission denied/, papel + f)
    for (const f of ['select public.credit_rule_refund_2612()', 'select public.credit_rule_charge_2612()', "select public.credit_rule_back_2612('x', null, null, 0, 1)"]) await assert.rejects(b.como('service_role', f), /permission denied/, f)
    await b.saldo(35); await b.como('service_role', `select public.set_credit_rule_2612('${EU}', 'segundo', '{}')`); assert.deepEqual(await b.conta(), { r: 'segundo', v: 60 }); assert.deepEqual(await b.confere(), comSegundo(antes.length + 1))
  },
  // cada cobrança guarda a unidade do saldo no instante do débito, e o estorno compara com ela
  unidade: async ({ fonte }) => {
    const b = await postgres(), saldo = async () => (await b.conta()).v; await b.roda(fonte(MIGRACAO))
    // vale para tudo que debita: a pessoa tinha 35, gastou 2 numa imagem, o saldo virou 57, e os 2 voltam convertidos
    await b.saldo(35); await b.debita('image-1', 2); assert.equal(await b.unidade('image-1'), null, 'vazia = por filme'); await b.poe(); assert.equal(await saldo(), 57); assert.equal(await b.estorna('image-1'), 2, 'o estorno diz o que foi cobrado'); assert.equal(await saldo(), 57 + 4)
    // cobrada depois da troca: volta o que saiu, mesmo que a hora dela pareça de antes
    await b.saldo(35); await b.poe(); await b.debita('cinematic-1', 60); assert.equal(await b.unidade('cinematic-1'), 'segundo'); await b.q("update public.credit_debits set created_at = created_at - interval '1 day' where render_id = 'cinematic-1'"); assert.equal(await b.estorna('cinematic-1'), 60); assert.equal(await saldo(), 60, 'nunca 103')
    // vale o preço que a pessoa viu: 30 s por 18, e a conta muda antes do débito: debita 18, uma vez, e devolve 18
    await b.saldo(35); await b.poe(); assert.equal(await b.debita('cinematic-2', 18), 42); assert.equal(await b.debita('cinematic-2', 18), 42, 'uma vez só'); assert.equal(await b.unidade('cinematic-2'), 'segundo'); assert.equal(await b.estorna('cinematic-2'), 18); assert.equal(await saldo(), 60)
    // quem não mudou, quem nasceu na regra nova e o crédito de avatar: o de sempre
    for (const r of [null, 'filme', 'segundo']) { await b.saldo(50, r); await b.debita('clip-' + r, 20); assert.equal(await b.unidade('clip-' + r), r === 'segundo' ? r : null); await b.estorna('clip-' + r); assert.equal(await saldo(), 50, String(r)) }
    await b.saldo(50); await b.q("insert into public.credit_debits (render_id, user_id, kind, amount) values ('avatar-9', $1, 'avatar', 1)", [EU]); await b.poe(); const s = await saldo(); await b.estorna('avatar-9'); assert.equal(await saldo(), s); assert.equal((await b.q('select avatar_credits a from public.profiles where id = $1', [EU]))[0].a, 1)
    // episódio de temporada sai da reserva da temporada e volta para ela
    await b.saldo(50); await b.q("insert into public.credit_debits (render_id, user_id, kind, amount) values ('cinematic-t', $1, 'video', 18)", [EU]); await b.q("insert into public.season_charges values ('cinematic-t')"); await b.poe(); const st = await saldo(); assert.equal(await b.estorna('cinematic-t'), 18); assert.equal(await saldo(), st); assert.equal(await b.encurta('cinematic-t', 10), 0)
  },
  // o crédito que volta: o mesmo valor de uso, uma vez, inteiro ou em partes, com a troca antes, no meio ou depois; e uma falha desfaz a volta inteira
  volta: async ({ fonte, load }) => {
    const b = await postgres(), saldo = async () => (await b.conta()).v, extras = async (ref) => (await b.registros('credit_rule_refund_converted')).filter((m) => m.billing_reference === ref).map((m) => [m.start, m.refunded, m.added, ...(m.with_balance ? ['com o saldo'] : [])]); await b.roda(fonte(MIGRACAO)); let f = 0; const nova = () => 'cinematic-v' + ++f
    // sem o filme no meio, 100 créditos virariam 172. Com um filme de 60 s no meio que falha depois, dá no mesmo
    let r = nova(); await b.saldo(100); assert.equal(await b.debita(r, 35), 65); await b.poe(); assert.equal(await saldo(), convertido(65)); assert.equal(await b.estorna(r), 35); assert.equal(await saldo(), convertido(65) + 60); assert.ok(convertido(65) + 60 >= convertido(100))
    assert.equal(await b.estorna(r), 0); assert.equal(await saldo(), convertido(65) + 60, 'uma vez só'); assert.deepEqual(await extras(r), [[0, 35, 25]]); assert.equal(load()('lib/admin/ledgerGrants.ts').ledgerGrantDelta('credit_rule_refund_converted', (await b.registros('credit_rule_refund_converted'))[0]), 25, 'e o painel do admin explica o saldo')
    // filme encurtado. 35 em 17 + 18 devolve 60, nunca 61, com a troca antes do parcial; o pedido repetido não devolve de novo
    r = nova(); await b.saldo(35); await b.debita(r, 35); await b.poe(); assert.equal(await b.encurta(r, 18), 17); assert.equal(await saldo(), 30); assert.equal(await b.encurta(r, 18), 0); assert.equal(await b.estorna(r), 18); assert.equal(await saldo(), 60); assert.equal(await b.estorna(r), 0); assert.equal(await b.encurta(r, 18), 0); assert.equal(await saldo(), 60); assert.deepEqual(await extras(r), [[0, 17, 13], [17, 18, 12]])
    // 60 s para 35 s: 14 de volta depois da troca, e o resto na falha do fim: 24 + 36 = 60
    r = nova(); await b.saldo(35); await b.debita(r, 35); await b.poe(); assert.equal(await b.encurta(r, 21), 14); assert.equal(await saldo(), 24); await b.estorna(r); assert.equal(await saldo(), 60)
    // a troca no meio: o parcial entrou no saldo antes dela e foi convertido com ele; o resto continua dali, e fecha a conta do total
    const contaNova = async (v) => { const id = `00000000-0000-4000-c000-${String(++f).padStart(12, '0')}`; await b.q('insert into auth.users (id) values ($1)', [id]); await b.saldo(v, null, id); return id }, de = async (id) => (await b.conta(id)).v
    { const id = await contaNova(35); r = nova(); await b.debita(r, 35, id); await b.encurta(r, 18, id); assert.equal(await de(id), 17); await b.poe('segundo', {}, id); assert.equal(await de(id), 30); await b.estorna(r); assert.equal(await de(id), 60); assert.deepEqual(await extras(r), [[17, 18, 12, 'com o saldo']]) }
    // com outro saldo na conta, e com vários filmes assim: dá sempre o que daria se tudo tivesse voltado antes da troca, sem perder nem ganhar no arredondamento
    for (let tinha = 0; tinha < 35; tinha++) { const conta = await contaNova(tinha + 106), refs = [nova(), nova(), nova()], filmes = [[35, 18], [18, 5], [53, 27]]; for (const [k, ref] of refs.entries()) { await b.debita(ref, filmes[k][0], conta); await b.encurta(ref, filmes[k][1], conta) } await b.poe('segundo', {}, conta); for (const ref of refs) await b.estorna(ref); assert.equal((await b.conta(conta)).v, Math.ceil((tinha + 106) * 60 / 35), 'três filmes com a troca no meio, sobre ' + tinha) }
    // a troca depois de tudo: nada a completar
    r = nova(); await b.saldo(35); await b.debita(r, 35); await b.encurta(r, 21); await b.estorna(r); assert.equal(await saldo(), 35); await b.poe(); assert.equal(await saldo(), 60); assert.deepEqual(await extras(r), [])
    // toda cobrança e toda divisão: a soma das voltas é a conversão do total, e nunca faltam filmes
    for (const cobrado of [10, 18, 21, 27, 35, 53, 70]) for (const entregue of [1, 7, Math.floor(cobrado / 2), cobrado - 1]) { r = nova(); await b.saldo(cobrado); await b.debita(r, cobrado); await b.poe(); await b.encurta(r, entregue); await b.estorna(r); assert.equal(await saldo(), Math.ceil(cobrado * 60 / 35), `${cobrado} em ${cobrado - entregue} + ${entregue}`) }
    // cobrado na regra nova e encurtado: volta igual. Quem nunca mudou, também
    for (const regra of ['segundo', null]) { r = nova(); await b.saldo(60, regra); await b.debita(r, 60); assert.equal(await b.encurta(r, 35), 25); await b.estorna(r); assert.equal(await saldo(), 60, String(regra)); assert.deepEqual(await extras(r), []) }
    // uma falha na conta do que falta desfaz a volta inteira, e pedir de novo termina: no estorno inteiro e no parcial
    await b.pg.exec("create function public.quebra() returns trigger language plpgsql as $q$ begin if new.name = 'credit_rule_refund_converted' then raise exception 'sem registro'; end if; return new; end $q$; create trigger quebra before insert on public.events for each row execute function public.quebra()")
    r = nova(); await b.saldo(35); await b.debita(r, 35); await b.poe(); await assert.rejects(b.encurta(r, 18), /sem registro/); assert.equal(await saldo(), 0); assert.equal((await b.q("select count(*)::int n from public.events where metadata->>'billing_reference' = $1", [r]))[0].n, 0, 'o registro do parcial não fica'); await assert.rejects(b.estorna(r), /sem registro/); assert.equal(await saldo(), 0); assert.equal((await b.q('select refunded_at x from public.credit_debits where render_id = $1', [r]))[0].x, null, 'a cobrança não fica marcada')
    await b.pg.exec('drop trigger quebra on public.events'); assert.equal(await b.encurta(r, 18), 17); assert.equal(await b.estorna(r), 18); assert.equal(await saldo(), 60)
  },
  // a compra da Stripe: a função e o dublê dos outros testes dão o mesmo, na regra da conta ou em outra, e a mesma sessão nunca concede duas vezes
  // a subida de plano (SUBIDA-MES-NOVO-2612) entra por esta mesma função: o módulo de verdade sobre o banco de verdade. Uma vez por troca, com um filme no meio, na unidade da conta, e nunca por cima de
  // outra assinatura. Se a marca não grava, nada grava, e o aviso seguinte entrega
  subida: async ({ fonte, load }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); const M = load()('lib/billing/trocaBusiness.ts'); let noMeio = null
    const db = { rpc: async (nome, a) => { if (noMeio) { const f = noMeio; noMeio = null; await f() } try { return { data: (await b.q(...chamadaPorNome(nome, a)))[0].n, error: null } } catch (e) { return { data: null, error: { message: e.message } } } },
      from: (t) => ({ select: (cols) => ({ eq: (k, v) => ({ maybeSingle: async () => ({ data: (await b.q(`select ${cols} from public.${t} where ${k} = $1`, [v]))[0] ?? null, error: null }) }) }), insert: async (l) => { await b.q(`insert into public.${t} (id, name, user_id, path, metadata) values ($1, $2, $3, $4, $5)`, [l.id, l.name, l.user_id, l.path, JSON.stringify(l.metadata)]); return { error: null } } }) }
    const conta = async () => (await b.q('select plan p, video_credits v, credit_rule r, stripe_subscription_id s, is_pro i, cinematic_tokens t from public.profiles where id = $1', [EU]))[0], abre = async (regra, saldo = 60) => { await b.q("delete from public.events where user_id = $1", [EU]); await b.q("update public.profiles set plan = 'starter', is_pro = true, stripe_subscription_id = 'sub_1', stripe_customer_id = 'cus_1', cinematic_tokens = 0 where id = $1", [EU]); await b.saldo(saldo, regra) }
    let n = 0; const troca = (para, marca, credits) => { const at = new Date(Date.UTC(2027, 0, 5, 12, ++n)).toISOString(), sub = { id: 'sub_1', customer: 'cus_1', metadata: M.businessUpgradeMetadata({ tier: 'starter', ...marca }, 'starter', para, at, credits) }, upgrade = M.chargedUpgrade(sub); return Object.assign(async () => ({ ...(await M.applyBusinessUpgradeGrant(db, { userId: EU, subscription: sub, upgrade, invoice: { id: 'in_' + n, amount_paid: 1450, currency: 'usd' }, path: '/x' })) }), { linha: upgrade.ledgerId }) }
    for (const [regra, marca, para, credits, entra] of [[null, {}, 'basic', 110, 110], ['segundo', { credit_rule: 'segundo' }, 'pro', 260, 260], ['segundo', {}, 'business', 460, 789]]) {
      await abre(regra); const entrega = troca(para, marca, credits), nome = JSON.stringify([regra, marca, para]); assert.deepEqual(await entrega(), { status: 'granted', creditsBefore: 60, creditsAfter: 60 + entra }, nome); const depois = { p: para, v: 60 + entra, r: regra, s: 'sub_1', i: true, t: para === 'pro' ? 1 : 0 }; assert.deepEqual(await conta(), depois, nome); await b.q('update public.profiles set video_credits = video_credits - 30 where id = $1', [EU]); assert.equal((await entrega()).status, 'already_granted'); assert.deepEqual((await b.registros('business_upgrade_credits_granted')).map((m) => [m.credits_delta, m.to, m.credits_granted]), [[entra, para, true]]); await b.q('delete from public.events where user_id = $1', [EU]); assert.equal((await entrega()).status, 'already_granted', 'sem o registro, a marca da função segura'); assert.equal((await conta()).v, 30 + entra, nome + ': o aviso de novo') }
    // a subida para o Business que a versão de antes concedeu, com a linha dela em `events`: o aviso que volta não soma de novo, com ou sem filme no meio
    for (const gasto of [0, 35]) { await abre(null, 500); const velha = troca('business', {}, 460); await b.q("insert into public.events (id, name, user_id, metadata) values ($1, 'business_upgrade_credits_granted', $2, $3)", [velha.linha, EU, JSON.stringify({ credits_before: 40, credits_after: 500, credits_granted: true })]); if (gasto) await b.debita('cinematic-velha', gasto); assert.equal((await velha()).status, 'already_granted'); assert.equal((await conta()).v, 500 - gasto) }
    // um filme cobrado entre a leitura e a gravação; a conta em outra assinatura; e o banco que não grava a marca
    await abre(null, 100); noMeio = () => b.debita('cinematic-meio', 35); assert.deepEqual(await troca('basic', {}, 110)(), { status: 'granted', creditsBefore: 65, creditsAfter: 175 }); await abre(null); await b.q("update public.profiles set stripe_subscription_id = 'sub_2' where id = $1", [EU]); assert.deepEqual(await troca('basic', {}, 110)(), { status: 'other_subscription' }); assert.equal((await conta()).v, 60)
    await abre(null); const entrega = troca('basic', {}, 110); await b.pg.exec("create function public.quebra() returns trigger language plpgsql as $q$ begin raise exception 'sem marca'; end $q$; create trigger quebra before insert on public.stripe_events for each row execute function public.quebra()"); await assert.rejects(entrega(), /sem marca/); assert.deepEqual([await conta(), await b.registros('business_upgrade_credits_granted')], [{ p: 'starter', v: 60, r: null, s: 'sub_1', i: true, t: 0 }, []], 'nem o plano, nem o crédito, nem o registro'); await b.pg.exec('drop trigger quebra on public.stripe_events'); assert.equal((await entrega()).status, 'granted'); assert.deepEqual([(await conta()).p, (await conta()).v], ['basic', 170])
  },
  compra: async ({ fonte }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); const COLS = 'video_credits, stripe_subscription_id, plan, is_pro, credit_rule', linha = async () => (await b.q(`select ${COLS} from public.profiles where id = $1`, [EU]))[0]
    const dados = { profiles: [{ id: EU, video_credits: 100, stripe_subscription_id: null, plan: 'free', is_pro: false, credit_rule: null }], events: [], stripe_events: [] }, dublê = compraEmOutraRegra(() => dados.profiles, () => dados.events, () => dados.stripe_events), doDuble = () => Object.fromEntries(COLS.split(', ').map((c) => [c, dados.profiles[0][c] ?? null])), copiaDe = (x) => JSON.parse(JSON.stringify(x))
    const compra = async (o = {}) => { const a = { p_user: EU, p_seen: await linha(), p_rule: 'segundo', p_session: 's1', p_subscription: 'sub1', p_customer: 'cus', p_plan: 'starter', p_credits: 60, p_tokens: 0, ...o }, n = (await b.q(...chamadaPorNome('grant_purchase_2612', a)))[0].n; assert.deepEqual(n, dublê(a).data, 'a função e o dublê'); assert.deepEqual(await linha(), doDuble()); return n }
    await b.saldo(100); await b.q("update public.profiles set plan = 'free', is_pro = false where id = $1", [EU]); assert.deepEqual(await linha(), doDuble())
    // a compra na regra em que a conta já está: só soma, sem registro de troca. O aviso de novo não soma, nem com outro plano na conta
    { const antes = copiaDe(dados); assert.deepEqual(await compra({ p_rule: 'filme', p_session: 's0', p_subscription: 'sub0', p_plan: 'basic', p_credits: 150 }), { state: 'granted', before: 100, after: 250 }); assert.deepEqual(await linha(), { video_credits: 250, stripe_subscription_id: 'sub0', plan: 'basic', is_pro: true, credit_rule: null }); assert.deepEqual(await b.registros(), [])
      await b.q("update public.profiles set plan = 'pro' where id = $1", [EU]); dados.profiles[0].plan = 'pro'; assert.deepEqual(await compra({ p_rule: 'filme', p_session: 's0', p_subscription: 'sub0', p_plan: 'basic', p_credits: 150 }), { state: 'already', before: 250, after: 250 }); assert.equal((await linha()).plan, 'pro')
      await b.q('delete from public.stripe_events'); await b.q("update public.profiles set video_credits = 100, plan = 'free', is_pro = false, stripe_subscription_id = null, stripe_customer_id = null, has_paid = false where id = $1", [EU]); Object.assign(dados, antes); assert.deepEqual(await linha(), doDuble()) }
    // a conta mudou desde a leitura, em qualquer das cinco colunas: nada é gravado
    const lida = await linha(); for (const [c, v] of [['video_credits', 99], ['stripe_subscription_id', 'outra'], ['plan', 'pro'], ['is_pro', true], ['credit_rule', 'segundo']]) assert.deepEqual(await compra({ p_seen: { ...lida, [c]: v } }), { state: 'changed' }, c)
    { const { plan: _p, ...faltando } = lida; assert.deepEqual(await compra({ p_seen: faltando }), { state: 'changed' }, 'leitura incompleta') } assert.equal((await b.q('select count(*)::int n from public.stripe_events'))[0].n, 0)
    // a compra por segundo: 100 viram 172, mais 60, tudo junto, com a marca da sessão
    assert.deepEqual(await compra(), { state: 'granted', before: 100, after: 232 }); assert.deepEqual(await b.registros(), [{ source: 'stripe', reference: 's1', from: 'filme', to: 'segundo', before: 100, own: 100, after: 172 }]); assert.deepEqual((await b.q('select id from public.stripe_events')).map((x) => x.id), ['checkout_fulfilled:s1']); assert.deepEqual((await b.q('select stripe_customer_id c, has_paid h, cinematic_tokens t from public.profiles where id = $1', [EU]))[0], { c: 'cus', h: true, t: 0 })
    for (let k = 0; k < 2; k++) assert.deepEqual(await compra(), { state: 'already', before: 232, after: 232 }, 'o mesmo aviso de novo')
    // a compra por filme numa conta por segundo: a cota já vem convertida, e a conta não volta
    assert.deepEqual(await compra({ p_rule: 'filme', p_session: 's2', p_subscription: 'sub2', p_plan: 'basic', p_credits: 258, p_tokens: 1 }), { state: 'granted', before: 232, after: 490 }); assert.equal((await linha()).credit_rule, 'segundo'); assert.equal((await b.registros()).length, 1)
    // outra sessão da mesma assinatura já marcada como concedida
    await b.q("insert into public.stripe_events (id) values ('checkout_granted:sub3')"); dados.stripe_events.push({ id: 'checkout_granted:sub3' }); assert.deepEqual(await compra({ p_session: 's3', p_subscription: 'sub3' }), { state: 'already', before: 490, after: 490 })
    assert.deepEqual(await compra({ p_user: '00000000-0000-4000-8000-0000000000ff', p_session: 's4' }), { state: 'missing' }); for (const o of [{ p_user: null }, { p_rule: 'outra' }, { p_session: '' }, { p_subscription: null }, { p_customer: '' }, { p_plan: null }, { p_credits: -1 }, { p_credits: null }, { p_tokens: null }]) { const a = { p_user: EU, p_seen: lida, p_rule: 'segundo', p_session: 's9', p_subscription: 'sub9', p_customer: 'cus', p_plan: 'starter', p_credits: 60, p_tokens: 0, ...o }; await assert.rejects(b.q('select public.grant_purchase_2612($1, $2, $3, $4, $5, $6, $7, $8, $9)', [a.p_user, JSON.stringify(a.p_seen), a.p_rule, a.p_session, a.p_subscription, a.p_customer, a.p_plan, a.p_credits, a.p_tokens]), /invalid input/, JSON.stringify(o)) }
    // se a marca da sessão não grava, nada da compra fica: nem a regra, nem o saldo, nem o vínculo
    await b.saldo(50); await b.pg.exec("create function public.quebra() returns trigger language plpgsql as $q$ begin raise exception 'sem marca'; end $q$; create trigger quebra before insert on public.stripe_events for each row execute function public.quebra()"); const antes = await linha(), n = (await b.registros()).length
    await assert.rejects(b.q('select public.grant_purchase_2612($1, $2, $3, $4, $5, $6, $7, $8, $9)', [EU, JSON.stringify(antes), 'segundo', 's5', 'sub5', 'cus', 'starter', 60, 0]), /sem marca/); assert.deepEqual(await linha(), antes); assert.equal((await b.registros()).length, n)
  },
  // com a compra pela Apple no banco: a conversão passa pelos gatilhos dela, e as assinaturas que a conta já tinha ficam marcadas como vendidas por filme
  comApple: async ({ fonte }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); await b.saldo(40); const marcas = async () => (await b.q('select original_transaction_id o, credit_rule r from public.apple_subscriptions order by 1')).map((x) => [x.o, x.r]), aplica = (t, o, tier, motivo, c, u = EU) => b.q("select public.apple_apply_transaction($1, 'Production', $2, $3, 'p', $4, false, $5, $6, now() - interval '1 minute', now() + interval '30 days', now()) n", [u, t, o, tier, motivo, c]).then((x) => x[0].n)
    await b.q("insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, balance_before, balance_after, remaining) values ('Production/t/0', 'Production', 't', 'o', $1, 'starter', 'add', 40, 0, 40, 30)", [EU]); await b.poe(); assert.deepEqual(await b.conta(), { r: 'segundo', v: convertido(10) + convertido(30) }); assert.equal((await b.q('select remaining n from public.apple_grants'))[0].n, convertido(30), 'dos 40, 30 eram dela')
    const n = await aplica('t2', 'o2', 'starter', 'PURCHASE', 60); assert.deepEqual([n.state, n.after], ['granted', convertido(10) + convertido(30) + 60]); assert.deepEqual(await marcas(), [['o2', null]], 'comprada depois da troca: a regra da conta')
    await b.saldo(10, null, OUTRA); await aplica('t3', 'o3', 'starter', 'PURCHASE', 40, OUTRA); await b.poe('filme', {}, OUTRA); assert.deepEqual(await marcas(), [['o2', null], ['o3', null]]); await b.poe('segundo', {}, OUTRA); assert.deepEqual(await marcas(), [['o2', null], ['o3', 'filme']], 'a que ela já tinha, e só a dela')
    await assert.rejects(b.q("update public.apple_subscriptions set credit_rule = 'segundo'"), /apple_subscriptions_credit_rule_2612/)
  },
  // o que no saldo é de uma compra da Apple muda de unidade junto com ele, cada compra pela própria conversão, para cima. Um reembolso depois da troca tira exatamente o que aquela compra vale, desfeito
  // devolve o mesmo, e em qualquer ordem o que fica nunca é menos que a conversão do resto, nem mais que a soma das partes que ficaram
  appleReembolso: async ({ fonte }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); let hora = 0
    const compra = (t, c, o = 'o', tier = 'starter', u = EU) => b.q("select public.apple_apply_transaction($1, 'Production', $2, $3, 'p', $4, false, 'PURCHASE', $5, now() - interval '1 hour' + $6 * interval '1 second', now() + interval '30 days', now()) n", [u, t, o, tier, c, ++hora]).then((x) => { assert.equal(x[0].n.state, 'granted', t); return x[0].n.after })
    const decide = (f) => (t, o = 'o') => b.q(`select public.${f}('Production', $1, $2, now() + $3 * interval '1 second') n`, [t, o, ++hora]).then((x) => x[0].n.credits), reembolsa = decide('apple_revert_transaction'), desfaz = decide('apple_restore_transaction')
    const partes = async (u = EU) => (await b.q('select remaining r, returnable v from public.apple_grants where user_id = $1 order by n', [u])).map((x) => [x.r, x.v]), saldo = async () => (await b.conta()).v, gasta = (n) => b.q('update public.profiles set video_credits = video_credits - $1 where id = $2', [n, EU])
    const nova = async (v) => { for (const t of ['apple_grants', 'apple_subscriptions', 'apple_decisions', 'apple_track_misses']) await b.q('delete from public.' + t); await b.q("update public.profiles set plan = 'free', is_pro = false, video_credits = $1, credit_rule = null where id = $2", [v, EU]) }
    // só da Apple: 40 viram 69, o reembolso leva os 69, e desfeito devolve os 69, quantas vezes for
    await nova(0); await compra('t1', 40); await b.poe(); assert.deepEqual([await saldo(), await partes()], [69, [[69, 0]]]); for (let k = 0; k < 2; k++) { assert.equal(await reembolsa('t1'), 69); assert.deepEqual([await saldo(), await partes()], [0, [[0, 69]]]); assert.equal(await desfaz('t1'), 69); assert.deepEqual([await saldo(), await partes()], [69, [[69, 0]]]) }
    // a troca não acontece de novo, nem numa compra por filme
    for (const r of ['segundo', 'filme']) { await b.poe(r); assert.deepEqual([await saldo(), await partes()], [69, [[69, 0]]], r) }
    // reembolsada antes da troca e desfeita depois: volta o que os 40 valem agora
    await nova(0); await compra('t1', 40); assert.equal(await reembolsa('t1'), 40); await b.poe(); assert.deepEqual([await saldo(), await partes()], [0, [[0, 69]]]); assert.equal(await desfaz('t1'), 69); assert.deepEqual([await saldo(), await partes()], [69, [[69, 0]]])
    // com crédito de outra origem, e uma parte já gasta: o que não é dela fica inteiro
    for (const [outros, gasto] of [[100, 10], [2, 0], [1, 0], [0, 25], [60, 40]]) { await nova(outros); await compra('t1', 40); await gasta(gasto); await b.poe(); const todo = convertido(outros) + convertido(40 - gasto); assert.equal(await saldo(), todo); await reembolsa('t1'); assert.equal(await saldo(), convertido(outros), JSON.stringify([outros, gasto])); await desfaz('t1'); assert.equal(await saldo(), todo) }
    // duas compras intactas, 40 e 150, nas duas ordens, com o saldo conferido a cada reembolso e a cada volta: devolvida a de 40 fica o que 150 valem, devolvida a de 150 fica o que 40 valem
    for (const [outros, a, c] of [[0, 40, 150], [5, 10, 20], [0, 40, 40], [3, 1, 1]]) for (const ordem of [['t1', 't2'], ['t2', 't1']]) for (const volta of [['t1', 't2'], ['t2', 't1']]) {
      await nova(outros); await compra('t1', a, 'o1'); await compra('t2', c, 'o2'); await b.poe(); const vale = { t1: convertido(a), t2: convertido(c) }, cru = { t1: a, t2: c }, fora = new Set(), confere = async (nome) => { const ficam = ['t1', 't2'].filter((t) => !fora.has(t)), s = await saldo(), diz = JSON.stringify([outros, a, c, ordem, volta, nome]); assert.equal(s, convertido(outros) + ficam.reduce((n, t) => n + vale[t], 0), diz); assert.ok(s >= convertido(outros + ficam.reduce((n, t) => n + cru[t], 0)), 'nunca menos que a conversão do resto: ' + diz); assert.deepEqual(await partes(), ['t1', 't2'].map((t) => (fora.has(t) ? [0, vale[t]] : [vale[t], 0])), diz) }
      await confere('trocou'); for (const t of ordem) { assert.equal(await reembolsa(t, t.replace('t', 'o')), vale[t]); fora.add(t); await confere('reembolso ' + t) } for (const t of volta) { assert.equal(await desfaz(t, t.replace('t', 'o')), vale[t]); fora.delete(t); await confere('volta ' + t) }
      if (outros === 0 && a === 40 && c === 150) { assert.equal(await saldo(), 327); await reembolsa('t1', 'o1'); assert.equal(await saldo(), 258); assert.equal(await saldo(), convertido(150)); await desfaz('t1', 'o1'); await reembolsa('t2', 'o2'); assert.equal(await saldo(), 69); assert.equal(await saldo(), convertido(40)) }
    }
    // muitas compras sorteadas, gasto antes e depois da troca, reembolsos e voltas em qualquer ordem: o saldo é sempre a soma do que ficou, parte por parte, e nenhuma volta dá mais do que saiu
    { let s = 7; const sorte = (n) => ((s = (s * 48271) % 2147483647) % n)
      for (let caso = 0; caso < 40; caso++) {
        const outros = sorte(4) ? sorte(70) : 0, n = 1 + sorte(4); await nova(outros); const g = []; for (let k = 0; k < n; k++) { const c = 1 + sorte(150); await compra('t' + k, c, 'o' + k); g.push({ t: 't' + k, o: 'o' + k, tem: c, volta: 0 }) }
        let livre = outros; const paga = async (total) => { let falta = Math.min(total, livre + g.reduce((x, y) => x + y.tem, 0)); if (falta) await gasta(falta); for (const x of g) { const sai = Math.min(x.tem, falta); x.tem -= sai; falta -= sai } livre -= falta }; await paga(sorte(3) ? 0 : sorte(90)); if (sorte(3) === 0) { const x = g[sorte(n)]; await reembolsa(x.t, x.o); x.volta = x.tem; x.tem = 0; x.fora = true }
        await b.poe(); livre = convertido(livre); for (const x of g) { x.tem = convertido(x.tem); x.volta = convertido(x.volta) } const confere = async (nome) => assert.deepEqual([await saldo(), await partes()], [livre + g.reduce((x, y) => x + y.tem, 0), g.map((x) => [x.tem, x.volta])], JSON.stringify([caso, nome, outros, g])); await confere('trocou')
        for (let k = 0; k < 9; k++) { const x = g[sorte(n)]; if (sorte(4) === 0) await paga(sorte(60)); else if (x.fora) { assert.equal(await desfaz(x.t, x.o), x.volta); Object.assign(x, { tem: x.volta, volta: 0, fora: false }) } else { assert.equal(await reembolsa(x.t, x.o), x.tem); Object.assign(x, { volta: x.tem, tem: 0, fora: true }) } await confere(k) }
      } }
    // o que está anotado como dela passa do saldo (alguém o regravou por fora): vale o saldo, e as partes não passam dele
    await nova(0); await compra('t1', 40, 'o1'); await compra('t2', 20, 'o2'); await b.pg.exec("begin; select set_config('kineo.apple_write', '1', true); update public.profiles set video_credits = 30 where id = '" + EU + "'; commit"); await b.poe(); assert.deepEqual([await saldo(), await partes()], [convertido(10) + convertido(20), [[convertido(10), 0], [convertido(20), 0]]]); for (const k of [1, 2]) await reembolsa('t' + k, 'o' + k); assert.equal(await saldo(), 0)
    // o ano pago de uma vez: vários meses na mesma compra, e o que volta é a conversão da soma
    await nova(0); const meses = (r, v) => b.q("insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, remaining, returnable, reverted_at) select 'Production/a/' || m, 'Production', 'a', 'o', $1, 'starter', 'set', 40, $2, $3, case when $3 > 0 then now() end from generate_series(0, 1) m", [EU, r, v])
    await meses(0, 2); await b.q("insert into public.apple_grants (key, environment, transaction_id, original_transaction_id, user_id, plan, mode, credits, returnable, reverted_at) values ('Production/z/0', 'Production', 'z', 'oz', $1, 'starter', 'add', 40, 3, now())", [EU]); await b.poe(); assert.deepEqual((await partes()).map((x) => x[1]), [4, 3, 6], 'por compra: 4 viram 7, e os 3 da outra viram 6'); assert.equal(await desfaz('a'), convertido(4)); assert.equal(await saldo(), convertido(4))
    await nova(24); await meses(10, 0); await b.poe(); assert.deepEqual([await saldo(), (await partes()).map((x) => x[0])], [42, [18, 17]]); await reembolsa('a'); assert.equal(await saldo(), convertido(4))
    // um gasto que ainda não tinha saído das compras dela sai antes, na unidade em que foi feito
    await nova(0); await compra('t1', 40); await b.pg.exec("begin; select set_config('kineo.apple_write', '1', true); update public.profiles set video_credits = 35 where id = '" + EU + "'; insert into public.apple_track_misses (user_id, spent) values ('" + EU + "', 5); commit"); assert.deepEqual(await partes(), [[40, 0]]); await b.poe(); assert.deepEqual([await saldo(), await partes(), (await b.q('select count(*)::int n from public.apple_track_misses'))[0].n], [60, [[60, 0]], 0]); await reembolsa('t1'); assert.equal(await saldo(), 0)
    // trocar de plano na Apple depois da troca de regra: sai o que sobrou da cota antiga, entra a nova
    await nova(0); await compra('t1', 40); await b.poe(); assert.equal(await compra('t2', 150, 'o', 'basic'), 150)
    // as compras de outra pessoa não mudam
    await b.saldo(0, null, OUTRA); await nova(0); await compra('t9', 40, 'o9', 'starter', OUTRA); await compra('t1', 40); await b.poe(); assert.deepEqual([await partes(OUTRA), await b.conta(OUTRA)], [[[40, 0]], { r: null, v: 40 }]); await b.q('delete from public.apple_grants where user_id = $1', [OUTRA])
    // pela compra na Stripe, na mesma transação dela: se a marca da sessão não grava, nada muda
    await nova(0); await compra('t1', 40); const vista = (await b.q('select video_credits, stripe_subscription_id, plan, is_pro, credit_rule from public.profiles where id = $1', [EU]))[0], paga = (s) => b.q(...chamadaPorNome('grant_purchase_2612', { p_user: EU, p_seen: vista, p_rule: 'segundo', p_session: s, p_subscription: 'sub', p_customer: 'cus', p_plan: 'starter', p_credits: 60, p_tokens: 0 }))
    await b.pg.exec("create function public.quebra() returns trigger language plpgsql as $q$ begin raise exception 'sem marca'; end $q$; create trigger quebra before insert on public.stripe_events for each row execute function public.quebra()"); await assert.rejects(paga('s1'), /sem marca/); assert.deepEqual([await b.conta(), await partes()], [{ r: null, v: 40 }, [[40, 0]]]); await b.pg.exec('drop trigger quebra on public.stripe_events')
    assert.deepEqual((await paga('s1'))[0].n, { state: 'granted', before: 40, after: 129 }); assert.equal(await reembolsa('t1'), 69); assert.equal(await saldo(), 60, 'fica a cota da Stripe')
  },
  // um filme que já tinha voltado em parte antes da troca, com uma compra da Apple no mesmo saldo. O resto dele continua da parte que não é da Apple: o fim é o mesmo com a troca, o reembolso e o resto
  // em qualquer ordem, e é a conversão exata do que a pessoa tinha sem a Apple
  appleEstorno: async ({ fonte }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); let n = 0; const ORDENS = ['TAF', 'TFA', 'ATF', 'AFT', 'FTA', 'FAT']
    for (const [livre, filmes, apple] of [[2, [[35, 18]], 5], [0, [[35, 18]], 40], [1, [[18, 11]], 7], [7, [[53, 27]], 150], [0, [[10, 1]], 1], [3, [[35, 18], [18, 5]], 24]]) for (const ordem of ORDENS) {
      const id = (await b.q("insert into auth.users (id) values (gen_random_uuid()) returning id"))[0].id, t = 'e' + ++n, tudo = livre + filmes.reduce((s, [cobrado]) => s + cobrado, 0), saldo = async () => (await b.conta(id)).v; await b.saldo(tudo, null, id)
      const refs = []; for (const [k, [cobrado, entregue]] of filmes.entries()) { const ref = `cinematic-${t}-${k}`; refs.push(ref); await b.debita(ref, cobrado, id); assert.equal(await b.encurta(ref, entregue, id), cobrado - entregue) }
      await b.q("select public.apple_apply_transaction($1, 'Production', $2, $2, 'p', 'starter', false, 'PURCHASE', $3, now(), now() + interval '30 days', now())", [id, t, apple]); const passo = { T: () => b.poe('segundo', {}, id), A: () => b.q("select public.apple_revert_transaction('Production', $1, $1, now() + interval '1 second')", [t]), F: async () => { for (const ref of refs) assert.ok((await b.estorna(ref)) > 0) } }
      for (const p of ordem) await passo[p](); assert.equal(await saldo(), convertido(tudo), JSON.stringify([livre, filmes, apple, ordem])); await b.q("select public.apple_restore_transaction('Production', $1, $1, now() + interval '2 seconds')", [t]); assert.equal(await saldo(), convertido(tudo) + convertido(apple), 'o reembolso desfeito: ' + ordem)
    }
  },
  // a marca da assinatura da Apple entra com a concessão, na mesma transação: só a compra que o banco acabou de conceder a muda. A atrasada, a repetida, a recusada e a renovação deixam a que está, e
  // crédito contado na unidade errada não entra
  appleMarca: async ({ fonte }) => {
    const b = await postgres(); await b.roda(fonte(MIGRACAO)); const HORA_PG = (h) => `now() + ${h} * interval '1 hour'`
    const concede = (t, { o = 'o', motivo = 'PURCHASE', c = 60, de = 0, ate = 720, unidade = 'segundo', oferta = 'segundo', u = EU } = {}) => b.q(`select public.grant_apple_purchase_2612($1, 'Production', $2, $3, 'p', 'starter', false, $4, $5, ${HORA_PG(de)}, ${HORA_PG(ate)}, now(), $6, $7) n`, [u, t, o, motivo, c, unidade, oferta]).then((x) => x[0].n), estado = (n) => [n.state, n.reason ?? null]
    const marca = async (o = 'o') => (await b.q('select credit_rule r from public.apple_subscriptions where original_transaction_id = $1', [o]))[0]?.r, tudo = async () => JSON.stringify([await b.conta(), await b.q('select original_transaction_id o, credit_rule r, period_started_at p, last_transaction_id t from public.apple_subscriptions order by 1'), await b.q('select key, credits from public.apple_grants order by n')])
    // a conta por segundo: comprada por filme fica marcada, a renovação não mexe, e comprar de novo por segundo tira
    await b.saldo(0, 'segundo'); assert.deepEqual(estado(await concede('f1', { de: -5, c: 69, oferta: 'filme' })), ['granted', null]); assert.equal(await marca(), 'filme'); assert.deepEqual(estado(await concede('f2', { motivo: 'RENEWAL', de: -4, c: 69, oferta: null })), ['granted', null]); assert.equal(await marca(), 'filme', 'a renovação deixa')
    // uma compra por segundo que nunca entrou, ainda no prazo, de um período mais velho que o de agora: recusada, e nada muda. A repetida e a de outra conta também não mudam nada
    let antes = await tudo(); assert.deepEqual(estado(await concede('s0', { de: -9 })), ['recorded', 'late']); assert.equal(await tudo(), antes, 'atrasada'); for (const oferta of ['segundo', 'filme', null]) { assert.deepEqual(estado(await concede('f2', { oferta })), ['already_granted', null]); assert.equal(await tudo(), antes, 'repetida') } await b.saldo(0, 'segundo', OUTRA); assert.deepEqual(estado(await concede('s1', { u: OUTRA })), ['other_account', null]); assert.equal(await tudo(), antes, 'de outra conta')
    assert.deepEqual(estado(await concede('s2', { de: -3 })), ['granted', null]); assert.equal(await marca(), null, 'comprada por segundo'); antes = await tudo(); assert.deepEqual(estado(await concede('f0', { de: -8, c: 69, oferta: 'filme' })), ['recorded', 'late']); assert.equal(await tudo(), antes, 'e o contrário')
    // reembolsada antes de chegar: a concessão está bloqueada, e a marca não muda
    await b.q("select public.apple_revert_transaction('Production', 'f9', 'o', now())"); antes = await tudo(); assert.deepEqual(estado(await concede('f9', { de: -2, c: 69, oferta: 'filme' })), ['recorded', 'refunded']); assert.equal(await tudo(), antes)
    // a conta por filme não marca: quem marca é a troca de regra, quando ela vier
    await b.saldo(0, null, OUTRA); assert.deepEqual(estado(await concede('t1', { o: 'o3', c: 40, unidade: 'filme', oferta: 'filme', u: OUTRA })), ['granted', null]); assert.equal(await marca('o3'), null); await b.poe('segundo', {}, OUTRA); assert.equal(await marca('o3'), 'filme'); assert.deepEqual(estado(await concede('t1', { o: 'o3', c: 69, oferta: 'filme', u: OUTRA })), ['already_granted', null]); assert.equal(await marca('o3'), 'filme')
    // os créditos foram contados na regra de antes, e a conta já mudou (ou o contrário): nada entra
    antes = await tudo(); for (const unidade of ['filme']) assert.deepEqual(await concede('s3', { de: -1, unidade }), { state: 'changed' }); assert.equal(await tudo(), antes); await b.saldo(5, null); assert.deepEqual(await concede('s3', { de: -1 }), { state: 'changed' }); assert.deepEqual(await b.conta(), { r: null, v: 5 })
    assert.deepEqual(estado(await concede('x', { u: '00000000-0000-4000-8000-0000000000ff' })), ['orphan', null]); for (const o of [{ unidade: null }, { unidade: 'outra' }, { oferta: 'outra' }]) await assert.rejects(concede('y', o), /invalid input/, JSON.stringify(o))
    // a marca não gravou: a concessão também não fica
    await b.saldo(0, 'segundo'); await b.pg.exec("create function public.quebra() returns trigger language plpgsql as $q$ begin raise exception 'sem marca'; end $q$; create trigger quebra before update of credit_rule on public.apple_subscriptions for each row execute function public.quebra()"); antes = await tudo(); await assert.rejects(concede('s4', { de: -1 }), /sem marca/); assert.equal(await tudo(), antes)
  },
  // a conferência: com o uso normal as linhas de contagem ficam em zero, e cada uma acusa o estado que ela vigia
  conferencia: async ({ fonte }) => {
    const b = await postgres(), linhas = async () => (await b.confere()).slice(11).join(' '); await b.roda(fonte(MIGRACAO))
    await b.saldo(100); await b.debita('cinematic-1', 35); await b.debita('cinematic-2', 35); await b.debita('image-1', 2); await b.debita('cinematic-t', 18); await b.q("insert into public.season_charges values ('cinematic-t')"); await b.encurta('cinematic-1', 18); await b.poe('segundo', { source: 'stripe' }); await b.encurta('cinematic-2', 18)
    for (const r of ['cinematic-1', 'cinematic-2', 'image-1', 'cinematic-t']) await b.estorna(r); await b.debita('cinematic-3', 60); await b.estorna('cinematic-3'); await b.saldo(9, null, OUTRA); await b.debita('clip-1', 7, OUTRA); await b.estorna('clip-1'); assert.equal(await linhas(), '1 0 0 0 0 0')
    const comErro = async (sql, espera) => { await b.pg.exec('begin'); await b.pg.exec(sql); const l = await linhas(); await b.pg.exec('rollback'); assert.equal(l, espera, sql) }
    await comErro(`insert into public.events (user_id, name) values ('${EU}', 'credit_rule_changed')`, '1 1 0 0 0 0'); await comErro(`insert into public.events (user_id, name) values ('${OUTRA}', 'credit_rule_changed')`, '1 0 1 0 0 0')
    await comErro("update public.credit_debits set credit_rule = 'segundo' where render_id = 'clip-1'", '1 0 0 1 0 0'); await comErro("update public.events set metadata = metadata || '{\"added\": 99}' where name = 'credit_rule_refund_converted' and metadata->>'billing_reference' = 'image-1'", '1 0 0 0 1 0')
    await comErro("delete from public.events where name = 'credit_rule_refund_converted' and metadata->>'billing_reference' = 'image-1'", '1 0 0 0 0 1')
    await comErro('drop trigger credit_rule_charge_2612 on public.credit_debits; alter table public.credit_debits disable trigger credit_rule_refund_2612', '1 0 0 0 0 0'); await b.pg.exec('alter table public.credit_debits disable trigger credit_rule_charge_2612'); assert.equal((await b.confere())[5], 'falta', 'gatilho desligado')
  },
  // desfazer: recusa com gente na regra nova e, sem ninguém, tira tudo e devolve o ajuste de preço de antes; pode rodar de novo, e a conta e o estorno seguem como antes
  desfazer: async ({ fonte }) => {
    const corpo = async (b) => (await b.q("select md5(replace(prosrc, E'\\r', '')) m from pg_proc where proname in ('adjust_cinematic_price_2512', 'refund_render_credits', 'debit_video_credits_service', 'add_video_credits') order by proname")).map((x) => x.m)
    const b = await postgres(), noAr = await corpo(b); await b.roda(fonte(MIGRACAO)); assert.notDeepEqual(await corpo(b), noAr); await b.saldo(35); await b.poe(); await assert.rejects(b.roda(fonte(DESFAZER)), /accounts on the per-second rule/); assert.deepEqual(await b.conta(), { r: 'segundo', v: 60 }); assert.deepEqual(await b.confere(), comSegundo(1), 'recusou inteiro')
    // fora de uma transação, comando a comando, também é tudo ou nada
    await assert.rejects(b.pg.exec(fonte(DESFAZER)), /accounts on the per-second rule/); assert.equal(await b.regra(), 'segundo'); await b.q("delete from public.events where name = 'credit_rule_changed'")
    await b.saldo(60, null); await b.debita('cinematic-1', 35); await b.debita('cinematic-2', 10); await b.pg.exec(fonte(DESFAZER)); await assert.rejects(b.regra(), /credit_rule/); assert.deepEqual(await b.confere(), ANTES); assert.deepEqual(await b.q("select proname from pg_proc where proname in ('set_credit_rule_2612', 'grant_purchase_2612', 'grant_apple_purchase_2612') or proname ~ '^credit_rule_'"), [], 'nenhuma função desta mudança fica'); assert.deepEqual(await corpo(b), noAr, 'as funções de crédito são as do ar'); await b.roda(fonte(DESFAZER)); assert.deepEqual(await corpo(b), noAr)
    assert.equal(await b.encurta('cinematic-1', 21), 14); assert.equal(await b.estorna('cinematic-1'), 21); assert.equal((await b.q('select video_credits v from public.profiles where id = $1', [EU]))[0].v, 50); await b.roda(fonte(MIGRACAO)); assert.equal(await b.regra(), null, 'e a migração entra outra vez'); assert.equal(await b.estorna('cinematic-2'), 10); assert.deepEqual(await b.confere(), DEPOIS)
    // se alguém mudou o ajuste de preço depois, o desfazer não apaga a mudança
    await b.pg.exec("create or replace function public.adjust_cinematic_price_2512(p_render text, p_user uuid, p_delivered integer, p_meta jsonb default '{}'::jsonb) returns integer language sql as 'select 1'"); await assert.rejects(b.pg.exec(fonte(DESFAZER)), /adjust_cinematic_price_2512 changed/); assert.equal(await b.regra(), null)
  },
}
const SALDO_NOVO = 'then ceil((video_credits - v_da_apple)::numeric * 60 / 35)::integer + (select coalesce(sum(remaining), 0) from public.apple_grants where user_id = p_user)::integer', A_MAIS = '(ceil((v_inicio + p_back)::numeric * 60 / 35) - ceil(v_inicio::numeric * 60 / 35))::integer - p_back'
parte('banco', async (m, cena) => { for (const [nome, f] of Object.entries(cenasDoBanco)) if (!cena || cena === nome) { try { await f(m) } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } } }, [
  ['qualquer texto entra na regra da conta', MIGRACAO, "add constraint profiles_credit_rule_2612 check (credit_rule is null or credit_rule in ('filme', 'segundo'))", 'add constraint profiles_credit_rule_2612 check (true)', 'coluna'],
  ['qualquer texto entra na unidade da cobrança', MIGRACAO, "add constraint credit_debits_credit_rule_2612 check (credit_rule is null or credit_rule in ('filme', 'segundo'))", 'add constraint credit_debits_credit_rule_2612 check (true)', 'coluna'],
  ['a migração entra sem a tranca', MIGRACAO, "raise exception 'credit_rule: the profiles guard is not in place, nothing was changed'", "raise notice 'segue'", 'coluna'],
  ['a migração entra sem as compras da Apple', MIGRACAO, "if to_regclass('public.apple_grants') is null or to_regprocedure('public.apple_settle(uuid)') is null or", 'if false and', 'coluna'],
  ['a migração apaga outro ajuste de preço', MIGRACAO, "    raise exception 'adjust_cinematic_price_2512 changed since this migration was written: %', v_adjust;\n", '    null;\n', 'coluna'],
  ['a regra nasce em segundo para todos', MIGRACAO, 'alter table public.profiles add column if not exists credit_rule text;', "alter table public.profiles add column if not exists credit_rule text default 'segundo';", 'coluna'],
  ['o saldo antigo não é convertido', MIGRACAO, SALDO_NOVO, 'then video_credits', 'troca'],
  ['a conversão arredonda para baixo', MIGRACAO, 'then ceil((video_credits - v_da_apple)::numeric * 60 / 35)', 'then floor((video_credits - v_da_apple)::numeric * 60 / 35)', 'troca'],
  ['a conversão usa o filme de 15 s', MIGRACAO, 'then ceil((video_credits - v_da_apple)::numeric * 60 / 35)', 'then ceil((video_credits - v_da_apple)::numeric * 15 / 10)', 'troca'],
  ['chamar de novo converte de novo', MIGRACAO, "if v_regra = 'segundo' or p_rule = 'filme' then", "if p_rule = 'filme' then", 'troca'],
  ['compra por filme também converte', MIGRACAO, "if v_regra = 'segundo' or p_rule = 'filme' then", "if v_regra = 'segundo' then", 'troca'],
  ['a troca não deixa registro', MIGRACAO, "values (p_user, 'credit_rule_changed',", "values (p_user, 'outro_nome',", 'troca'],
  ['qualquer pessoa troca a regra', MIGRACAO, 'revoke all on function public.set_credit_rule_2612(uuid, text, jsonb) from public, anon, authenticated;', '', 'troca'],
  ['qualquer pessoa concede uma compra', MIGRACAO, 'revoke all on function public.grant_purchase_2612(uuid, jsonb, text, text, text, text, text, integer, integer) from public, anon, authenticated;', '', 'troca'],
  ['qualquer pessoa chama a conta da volta', MIGRACAO, 'revoke all on function public.credit_rule_back_2612(text, uuid, text, integer, integer) from public, anon, authenticated, service_role;', '', 'troca'],
  ['a cobrança não guarda a unidade', MIGRACAO, "  if v_regra = 'segundo' then\n    update public.credit_debits", '  if false then\n    update public.credit_debits', 'unidade'],
  ['toda cobrança fica por segundo', MIGRACAO, "  if v_regra = 'segundo' then\n    update public.credit_debits", '  if true then\n    update public.credit_debits', 'unidade'],
  ['só o filme volta convertido', MIGRACAO, "when (old.refunded_at is null and new.refunded_at is not null and new.kind = 'video' and new.amount > 0)", "when (old.refunded_at is null and new.refunded_at is not null and new.render_id like 'cinematic-%' and new.amount > 0)", 'unidade'],
  ['o crédito de avatar vira saldo de filme', MIGRACAO, "when (old.refunded_at is null and new.refunded_at is not null and new.kind = 'video' and new.amount > 0)", 'when (old.refunded_at is null and new.refunded_at is not null and new.amount > 0)', 'unidade'],
  ['o episódio de temporada vira saldo', MIGRACAO, ' or exists (select 1 from public.season_charges where render_id = p_render) then', ' then', 'unidade'],
  ['quem nunca mudou de regra ganha no estorno', MIGRACAO, "  if v_regra is distinct from 'segundo' then\n    return 0;\n  end if;\n", '', 'unidade'],
  ['o crédito antigo volta valendo menos', MIGRACAO, A_MAIS, '0', 'volta'],
  ['todo estorno volta multiplicado', MIGRACAO, "if p_unit = 'segundo' or coalesce(p_back, 0) <= 0 or", 'if coalesce(p_back, 0) <= 0 or', 'volta'],
  ['cada parte arredonda sozinha', MIGRACAO, A_MAIS, 'ceil(p_back::numeric * 60 / 35)::integer - p_back', 'volta'],
  ['o parcial volta sem conversão', MIGRACAO, '  perform public.credit_rule_back_2612(p_render, p_user, v_unidade, 0, v_back);\n', '', 'volta'],
  ['o parcial não olha a unidade da cobrança', MIGRACAO, 'credit_rule_back_2612(p_render, p_user, v_unidade, 0, v_back)', "credit_rule_back_2612(p_render, p_user, null, 0, v_back)", 'volta'],
  ['o que voltou antes da troca não conta com o saldo', MIGRACAO, '    v_com_o_saldo := true;\n    v_inicio := coalesce(', '    v_com_o_saldo := true;\n    v_inicio := coalesce(p_already,', 'volta'],
  ['cada filme recomeça do saldo da troca', MIGRACAO, "metadata->>'with_balance' = 'true'),", "metadata->>'with_balance' = 'nunca'),", 'volta'],
  ['a diferença do filme encurtado volta duas vezes', MIGRACAO, 'new.credit_rule, v_ja_voltou, new.amount - v_ja_voltou)', 'new.credit_rule, 0, new.amount)', 'volta'],
  ['uma falha na conta da volta vira só um aviso', MIGRACAO, "  perform public.credit_rule_back_2612(new.render_id, new.user_id, new.credit_rule, v_ja_voltou, new.amount - v_ja_voltou);\n  return null;\n", "  perform public.credit_rule_back_2612(new.render_id, new.user_id, new.credit_rule, v_ja_voltou, new.amount - v_ja_voltou);\n  return null;\nexception when others then\n  raise warning '%', sqlerrm;\n  return null;\n", 'volta'],
  ['a subida entra na conta por segundo sem conversão', BUSINESS, 'creditosNaRegra(upgrade.credits, upgrade.soldBy, regra)', 'upgrade.credits', 'subida'],
  ['a subida que a versão de antes concedeu entra de novo', BUSINESS, 'await grantInTheLedger(db, upgrade, conta)', "'none'", 'subida'],
  ['a mesma subida entra duas vezes no banco', MIGRACAO, "where id in ('checkout_fulfilled:' || p_session, 'checkout_granted:' || p_subscription)", "where id = 'checkout_granted:' || p_subscription", 'subida'],
  ['a compra grava por cima do que mudou', MIGRACAO, "  if not p_seen @> to_jsonb(v_conta) then\n    return jsonb_build_object('state', 'changed');\n  end if;\n", '', 'compra'],
  ['a mesma sessão concede de novo', MIGRACAO, "where id in ('checkout_fulfilled:' || p_session, 'checkout_granted:' || p_subscription)", "where id = 'checkout_granted:' || p_subscription", 'compra'],
  ['a assinatura já concedida concede de novo', MIGRACAO, "where id in ('checkout_fulfilled:' || p_session, 'checkout_granted:' || p_subscription)", "where id = 'checkout_fulfilled:' || p_session", 'compra'],
  ['a compra não muda a regra da conta', MIGRACAO, "  perform public.set_credit_rule_2612(p_user, p_rule, jsonb_build_object('source', 'stripe', 'reference', p_session));\n", '', 'compra'],
  ['a compra não marca a sessão', MIGRACAO, "  insert into public.stripe_events (id) values ('checkout_fulfilled:' || p_session);\n", '', 'compra'],
  ['a assinatura da Apple que já existia fica sem marca', MIGRACAO, "  update public.apple_subscriptions set credit_rule = 'filme' where user_id = p_user and credit_rule is null;\n", '', 'comApple'],
  ['o resto do estorno conta com o que era da Apple', MIGRACAO, "(select (metadata->>'own')::integer from", "(select greatest((metadata->>'before')::integer, 0) from", 'appleEstorno'],
  ['o que é da Apple fica na unidade de antes', MIGRACAO, 'set remaining = x.fica, returnable = x.volta', 'set returnable = x.volta', 'appleReembolso'],
  ['o que a Apple pode devolver fica na unidade de antes', MIGRACAO, 'set remaining = x.fica, returnable = x.volta', 'set remaining = x.fica', 'appleReembolso'],
  ['as compras da Apple arredondam juntas', MIGRACAO, 'window compra as (partition by environment, transaction_id order by n)', 'window compra as (order by n)', 'appleReembolso'],
  ['o saldo converte sem olhar as partes', MIGRACAO, SALDO_NOVO, 'then ceil(video_credits::numeric * 60 / 35)::integer', 'appleReembolso'],
  ['cada mês que ficou arredonda sozinho', MIGRACAO, 'ceil(ate::numeric * 60 / 35) - ceil((ate - remaining)::numeric * 60 / 35)', 'ceil(remaining::numeric * 60 / 35)', 'appleReembolso'],
  ['o que é da Apple passa do saldo', MIGRACAO, "  perform public.apple_spend(p_user, (select (sum(remaining) - greatest(coalesce(v_antes, 0), 0))::integer from public.apple_grants where user_id = p_user));\n", '', 'appleReembolso'],
  ['a compra atrasada da Apple muda a marca', MIGRACAO, "if v_feita->>'state' = 'granted' and p_sold_by is not null then", 'if p_sold_by is not null then', 'appleMarca'],
  ['a compra repetida da Apple muda a marca', MIGRACAO, "if v_feita->>'state' = 'granted' and p_sold_by is not null then", "if v_feita->>'state' in ('granted', 'already_granted') and p_sold_by is not null then", 'appleMarca'],
  ['a marca da Apple entra em conta por filme', MIGRACAO, "case when p_sold_by = 'filme' and p_unit = 'segundo' then 'filme' end", "nullif(p_sold_by, 'segundo')", 'appleMarca'],
  ['a renovação da Apple limpa a marca', MIGRACAO, "if v_feita->>'state' = 'granted' and p_sold_by is not null then", "if v_feita->>'state' = 'granted' then", 'appleMarca'],
  ['crédito da Apple contado na regra de antes entra', MIGRACAO, '  if found and v_regra <> p_unit then', '  if false then', 'appleMarca'],
  ['cada mês devolvido arredonda sozinho', MIGRACAO, 'ceil(tirado::numeric * 60 / 35) - ceil((tirado - returnable)::numeric * 60 / 35)', 'ceil(returnable::numeric * 60 / 35)', 'appleReembolso'],
  ['o gasto por descontar fica para depois', MIGRACAO, '  perform public.apple_settle(p_user);\n', '', 'appleReembolso'],
  ['a troca muda as compras da Apple de outra pessoa', MIGRACAO, 'from public.apple_grants where user_id = p_user\n                  window', 'from public.apple_grants\n                  window', 'appleReembolso'],
  ['a troca marca a assinatura da Apple de outra pessoa', MIGRACAO, "set credit_rule = 'filme' where user_id = p_user and credit_rule is null;", "set credit_rule = 'filme' where credit_rule is null;", 'comApple'],
  ['o desfazer apaga a regra de quem comprou', DESFAZER, "raise exception 'credit_rule: there are accounts on the per-second rule, nothing was changed'", "raise notice 'segue'", 'desfazer'],
  ['o desfazer deixa a compra da Apple para trás', DESFAZER, '  drop function if exists public.grant_apple_purchase_2612(uuid, text, text, text, text, text, boolean, text, integer, timestamptz, timestamptz, timestamptz, text, text);\n', '', 'desfazer'],
  ['o desfazer deixa os gatilhos para trás', DESFAZER, '  drop trigger if exists credit_rule_charge_2612 on public.credit_debits;\n  drop trigger if exists credit_rule_refund_2612 on public.credit_debits;\n  drop function if exists public.credit_rule_charge_2612();\n  drop function if exists public.credit_rule_refund_2612();\n', '', 'desfazer'],
  ['o desfazer apaga um ajuste de preço mais novo', DESFAZER, "    raise exception 'adjust_cinematic_price_2512 changed since this file was written, nothing was changed: %', v_adjust;\n", '    null;\n', 'desfazer'],
])

// ── 5. a regra anda presa ao pedido: as rotas inteiras ───────────────────────────────────────────────────────────────────────────
const ROTA = 'app/api/generate-video-cinematic/route.ts', MONTA = 'app/api/compose/route.ts', FILA = 'app/api/cron/resume-parked-renders/route.ts', COMPLETA = 'lib/filmComplete/server.ts'
parte('pedido', async (m, cena) => { for (const [nome, f] of Object.entries(cenasDoPedido)) if (!cena || cena === nome) { try { await f({ ...m, credito: bancoDoCredito }) } catch (e) { e.message = `cena "${nome}": ${e.message}`; throw e } } }, [
  ['a rota cobra pela tabela de hoje', ROTA, 'custoPorDuracao(quality, pago, segundos, regraDoCredito)', 'custoPorDuracao(quality, pago, segundos)', 'preco'],
  ['o filme grátis da conta nova sai pela tabela de hoje', ROTA, 'custoPorDuracao(quality, pago, segundos, regraDoCredito)', 'custoPorDuracao(quality, pago, segundos)', 'filmeGratis'],
  ['a resposta assinada sai sem a regra', ROTA, 'response = { ...response, ...carimboDaRegra(regraDoCredito) }', 'response = { ...response }', 'preco'],
  ['a resposta de hoje ganha um campo novo', ROTA, 'response = { ...response, ...carimboDaRegra(regraDoCredito) }', 'response = { ...response, credit_rule: regraDoCredito }', 'preco'],
  ['sem ler a regra, cobra no escuro', ROTA, 'if (!regraLida2612) return', 'if (false as boolean) return', 'semLer'],
  ['a repetição pergunta a regra à conta', ROTA, 'pedido2412?.response ? lerRegraDoCredito(pedido2412.response.credit_rule) : ', '', 'repete'],
  ['o pedido pendente muda de preço', ROTA, 'if (pelaOutra === pedido2412.creditCost) cost = pelaOutra', 'if (false as boolean) cost = pelaOutra', 'pendente'],
  ['a diferença do filme encurtado sai pela tabela de hoje', ROTA, 'const precoEntregue = creditCostForDuration(costQuality, true, duration)', 'const precoEntregue = custoPorDuracao(costQuality, true, duration)', 'encurta'],
  ['a fila guarda o filme sem a regra', ROTA, '...carimboDaRegra(regraDoCredito) /* KINEO-CREDITO-POR-SEGUNDO-2612 — a retomada cobra pela regra deste pedido */, ', '', 'fila'],
  ['a retomada ignora a regra do pedido', ROTA, 'regraDaFila2612 ? lerRegraDoCredito(regraDaFila2612) : ', '', 'fila'],
  ['o robô não diz a regra', FILA, "'x-kineo-service-credit-rule': regra, ", '', 'fila'],
  ['o cabeçalho vale para qualquer um', ROTA, "isServiceJob ? req.headers.get('x-kineo-service-credit-rule') : null", "req.headers.get('x-kineo-service-credit-rule')", 'cabecalho'],
  ['a montagem confere pela tabela de hoje', MONTA, 'lerRegraDoCredito(cinematicBirthClaim?.response?.credit_rule))', "'filme')", 'montagem'],
  ['a montagem confere sempre por segundo', MONTA, 'lerRegraDoCredito(cinematicBirthClaim?.response?.credit_rule))', "'segundo')", 'montagem'],
  ['o episódio da temporada sai assinado pela regra da conta', ROTA, "if (episodioPago2612) regraDoCredito = 'filme'", 'if (false as boolean) regraDoCredito = \'filme\'', 'temporada'],
  ['a versão completa reserva pela tabela de hoje', COMPLETA, 'cost: filmCompleteReserveCredits(intent) })', 'cost: FILM_COMPLETE_RESERVE_CREDITS })', 'completa'],
  ['a versão completa pega a regra da conta', ROTA, 'await regraDoFilmeNovo(supabase, user.id, generationId, (body as unknown as Record<string, unknown>).film_complete_id)', 'await regraDoFilmeNovo(supabase, user.id, generationId, undefined)', 'completaMudou'],
  ['o pedido pago vale para qualquer filme', COMPLETA, 'intent.generationId === generationId && text(intent.metadata.paid_session_id)) return lerRegraDoCredito', 'text(intent.metadata.paid_session_id)) return lerRegraDoCredito', 'completaMudou'],
  ['o pedido que ninguém pagou vale', COMPLETA, ' && text(intent.metadata.paid_session_id)) return lerRegraDoCredito', ') return lerRegraDoCredito', 'completaMudou'],
  ['sem ler o pedido pago, vale a regra da conta', COMPLETA, '    } catch { return null }\n  }\n  return regraDaConta(', '    } catch { /* segue */ }\n  }\n  return regraDaConta(', 'completaMudou'],
  ['a regra da compra não fica no pedido da versão completa', COMPLETA, '...carimboDaRegra(lerRegraDoCredito(session.metadata?.credit_rule)) /* KINEO-CREDITO-POR-SEGUNDO-2612 */ } })', '} })', 'completa'],
])

// ── 5b. o conector do Claude e o pedido infantil: dizem e separam o que a rota do filme vai cobrar daquela conta ─────────────────
const CONECTOR = 'lib/mcp/studioMcp.ts', FERRAMENTAS = 'lib/mcp/studioTools.ts', INFANTIL = 'lib/kidsVenda/cron.ts', ESTADO = 'app/api/compose/status/[renderId]/route.ts'
parte('chamadores', async ({ load, fonte }) => {
  const soltos = { globals: { Response, AbortSignal, AbortController, setTimeout, clearTimeout, URL, Headers }, env: ENV_FALSO, evaluationTimeoutMs: 60_000 }
  for (const [marca, de15, de30] of [[null, 10, 18], ['segundo', 15, 30]]) {
    const conta = (saldo) => bancoFalso({ profiles: [{ id: U, email: 'a@exemplo.test', plan: 'creator', has_paid: true, video_credits: saldo, credit_rule: marca }], events: [], mcp_studio_jobs: [] }, {}, { id: U })
    const L = load({ ...soltos, mocks: { '@/lib/mcp/studioSession': { mintUserSession: async () => ({ ok: false, error: 'x' }) }, '@/lib/plan': { fetchUserPlan: async () => ({ tier: 'creator' }) }, '@/app/api/admin/_shared/mrr': { isPayingPlan: () => true } } })
    const T = L(FERRAMENTAS), M = L(CONECTOR), ctx = (saldo) => ({ db: conta(saldo), userId: U, email: 'a@exemplo.test', origin: 'https://x.test', publicOrigin: 'https://x.test' })
    // o que a pessoa lê: a conta e a lista de ferramentas
    const lida = await T.studioAccount(ctx(100), []); assert.equal(lida.data.engines.find((e) => e.engine === 'seedance').durations.find((d) => d.seconds === 15).credits, de15); assert.match(lida.data.note, new RegExp(`film costs ${de15} credits`)); assert.match(lida.data.note, marca ? /^A Standard film costs one credit per second; every other engine has a set price for each length\. A 15-second / : /^Credits are per film: the engine and the length decide the price\. A 15-second /); assert.equal(/per film:/.test(lida.data.note), !marca, 'a frase é a da conta de quem pergunta')
    const pedidos = [], fala = (saldo, args, nome = 'kineo_create_video') => M.handleStudioMessage(nome === 'lista' ? { jsonrpc: '2.0', id: 1, method: 'tools/list' } : { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: nome, arguments: args } }, { user: { id: U, email: 'a' }, pausedEngines: [], plansUrl: 'https://x.test/pricing', counts: async () => ({ toolCallsLastHour: 0, createsLastHour: 0, activeJobs: 0 }), balance: () => T.studioBalance(ctx(saldo)), creditRule: async () => marca ?? 'filme', account: async () => lida, createVideo: async (i, custo) => { pedidos.push([i.duration, custo]); return { ok: true, data: {} } }, videoStatus: async () => lida, listVideos: async () => lida })
    assert.match(JSON.stringify((await fala(0, {}, 'lista')).response), new RegExp(`15s: ${de15} cr, 30s: ${de30} cr`))
    // o que ela pode pedir: 12 créditos pagam 15 s só na regra de hoje; sem dizer o tamanho, sai o maior que cabe pela regra dela
    const curto = await fala(12, { idea: 'a baker', duration: 15 }); assert.equal(curto.trace.ok, marca === null, JSON.stringify(curto.response).slice(0, 300)); if (marca) assert.match(JSON.stringify(curto.response), /costs 15 credits and the account has 12/)
    await fala(32, { idea: 'a baker' }); assert.deepEqual(pedidos.at(-1), marca ? [30, 30] : [35, 21])
    // o pedido infantil financia o preço da conta dona do pedido, na duração do pedido
    const pedido = { id: '44444444-4444-4444-8444-444444444444', user_id: U, kind: 'pack', status: 'active', videos_total: 1, videos_delivered: 0, duration: 15, language: 'en', character: 'leo', theme: 'colors', cycle_index: 0, cycle_credits_funded: 0, next_run_at: null, created_at: new Date().toISOString() }
    const K = load({ ...soltos, globals: { ...soltos.globals, crypto: globalThis.crypto }, mocks: { '@/lib/autopilot/session': { mintUserSession: async () => ({ cookie: 'x' }), callAsUser: async ({ path }) => (path.includes('story') ? { ok: true, status: 200, body: { script: 'Leo counts the red apples.' } } : { ok: true, status: 200, body: { credits_charged: 1 } }) }, '@/lib/serverEvents': { writeServerEvent: async () => true } } })
    const { KIDS_ORDERS_TABLE, KIDS_RUNS_TABLE } = K('lib/kidsVenda/server.ts'), t = { [KIDS_ORDERS_TABLE]: [{ ...pedido, duration: 35 }, pedido], [KIDS_RUNS_TABLE]: [], events: [], videos: [], credit_debits: [], profiles: [{ id: U, email: 'a@exemplo.test', video_credits: 0, credit_rule: marca }] }
    t[KIDS_ORDERS_TABLE][0].id = '55555555-5555-4555-8555-555555555555'
    const r = await K(INFANTIL).kidsPass({ db: bancoFalso(t, {}, { id: U }), baseUrl: 'https://x.test', deadline: Date.now() + 600_000, sessions: new Map() })
    assert.equal(r.dispatch.started, 2, JSON.stringify(r)); assert.deepEqual(t[KIDS_RUNS_TABLE].map((x) => x.credits_funded).sort((a, b) => a - b), marca ? [15, 35] : [10, 21]); assert.equal(t.profiles[0].video_credits, marca ? 50 : 31)
    // sem ler a regra da conta, o pedido infantil espera a próxima passada: nada é financiado
    { const semRegra = { [KIDS_ORDERS_TABLE]: [structuredClone(pedido)], [KIDS_RUNS_TABLE]: [], events: [], videos: [], credit_debits: [], profiles: [{ id: U, email: 'a@exemplo.test', video_credits: 0 }] }, x = await K(INFANTIL).kidsPass({ db: bancoFalso(semRegra, {}, { id: U }), baseUrl: 'https://x.test', deadline: Date.now() + 600_000, sessions: new Map() }); assert.deepEqual([x.dispatch.started, x.dispatch.skipped, semRegra[KIDS_RUNS_TABLE].length, semRegra.profiles[0].video_credits], [0, 1, 0, 0]) }
  }
  // a rota de roteiro: a recusa que anuncia os planos só chega a quem não assina, com os créditos de quem chega agora, dos dois lados da virada. Quem assina passa, nas duas regras
  for (const [quando, texto] of [[VIRADA - 1, /Starter \(\$9(?:\.00)?\/mo, 40 credits\)/], [VIRADA, /Starter \(\$9(?:\.00)?\/mo, 60 credits\)/]]) for (const [perfil, recusa] of [[{ is_pro: false, credit_rule: null }, true], [{ is_pro: null, credit_rule: 'segundo' }, true], [{ is_pro: true, credit_rule: null }, false], [{ is_pro: true, credit_rule: 'segundo' }, false]]) {
    const passou = [], relogio = class extends Date { constructor(...a) { if (a.length) super(...a); else super(quando) } static now() { return quando } }, db = bancoFalso({ profiles: [{ id: U, generations_used: 3, ...perfil }] }, {}, { id: U, email: 'a@exemplo.test' })
    const rota = load({ globals: { Date: relogio }, env: { OPENAI_API_KEY: 'x' }, mocks: { 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) } }, '@/lib/supabase/server': { createClient: () => db }, '@/lib/openai': { openai: { chat: { completions: { create: async () => { passou.push(1); throw new Error('quota') } } } }, buildGenerationPrompt: () => 'x', buildSingleVideoPrompt: () => 'x' } } })('app/api/generate/route.ts')
    const r = await rota.POST({ json: async () => ({ niche: 'history' }) }), nome = JSON.stringify([quando - VIRADA, perfil]); assert.equal(r.status, recusa ? 402 : 503, nome); assert.equal(passou.length, recusa ? 0 : 1, nome); if (recusa) assert.match(r.body.error, texto, nome); else assert.doesNotMatch(r.body.error, /credits/, nome)
  }
  // o estado só calcula preço quando o pedido não tem o custo gravado; aí a regra é a assinada no filme
  assert.ok(fonte(ESTADO).includes('const cost = intentCost ?? creditCostForDuration(quality, fastIsPaidUser, duration, lerRegraDoCredito(prepaidCinematicClaim?.response?.credit_rule))'))
}, [
  ['o conector confere o saldo pela tabela de hoje', CONECTOR, 'const estimate = estimateCredits(input.engine, input.duration, bal.regra)', 'const estimate = estimateCredits(input.engine, input.duration)'],
  ['o conector escolhe o tamanho pela tabela de hoje', CONECTOR, 'estimateCredits(engine, d, bal.regra) <= bal.credits', 'estimateCredits(engine, d) <= bal.credits'],
  ['a lista de ferramentas mostra o preço de hoje', CONECTOR, 'regra: await deps.creditRule?.()', 'regra: undefined'],
  ['a conta no conector mostra o preço de hoje', FERRAMENTAS, ': pausedEngines, undefined, regra)', ': pausedEngines)'],
  ['a conta no conector diz a frase da outra regra', FERRAMENTAS, "regra === 'segundo' ? 'A Standard film costs", "false ? 'A Standard film costs"],
  ['a recusa do roteiro aparece para quem assina', 'app/api/generate/route.ts', 'if (!isTopicMode && !isPro && generationsUsed >= FREE_LIMIT)', 'if (!isTopicMode && generationsUsed >= FREE_LIMIT)'],
  ['a recusa do roteiro anuncia sempre a conta de antes', 'app/api/generate/route.ts', "import { TIER_CREDITS } from '@/lib/credits/vitrine2701'", "import { TIER_CREDITS } from '@/lib/checkoutPricing'"],
  ['o pedido infantil financia pela tabela de hoje', INFANTIL, "creditCostForDuration('cinematic_ai', true, order.duration, regra)", "creditCostForDuration('cinematic_ai', true, order.duration)"],
  ['o estado calcula sem a regra', ESTADO, ', lerRegraDoCredito(prepaidCinematicClaim?.response?.credit_rule))', ')'],
])

// ── 6. a conta grátis: criada depois da virada nasce na regra nova, com o preço do filme grátis de 15 s ─────────────────────────
const TESTE = 'lib/reverseTrial.ts', OFERTA = 'lib/freeTierOffer.ts', SEMANA = 'lib/freeWeeklyFilmGrant.ts', REFAZER = 'lib/growth/refazerPrimeiroFilme.ts'
parte('gratis', async ({ load }) => {
  const relogio = (quando) => class extends Date { constructor(...a) { if (a.length) super(...a); else super(quando) } static now() { return quando } }
  const naVersao = (montada) => (quando, conta, opcoes) => { const db = banco({ profiles: [conta], events: [] }, opcoes); return { db, L: load({ mocks: { '@supabase/supabase-js': { createClient: () => db } }, env: { ...CHAVES, KINEO_REVERSE_TRIAL_ENABLED: 'true', ...(montada ? { KINEO_MONTADA_EM_MS: String(montada) } : {}) }, globals: { Date: relogio(quando), Response, crypto: globalThis.crypto } }) } }
  const nova = (marca = {}) => ({ ...pessoa({ video_credits: 0, trial_status: null, has_paid: false, trial_credits_used: 0, trial_credits_granted: 0 }), ...marca })
  // o último número é a hora em que a versão do site foi montada: na de antes da virada, a conta nasce como hoje, mesmo com o relógio já em janeiro
  for (const [criada, cota, regra, montada] of [[VIRADA - 1, 10, undefined], [VIRADA, 15, 'segundo'], [VIRADA + 40 * 86_400_000, 15, 'segundo'], [VIRADA + 120_000, 10, undefined, VIRADA - 1], [VIRADA + 40 * 86_400_000, 10, undefined, VIRADA - 86_400_000], [VIRADA + 600_000, 15, 'segundo', VIRADA]]) {
    const mundoGratis = naVersao(montada), custo15 = load()(CUSTO).creditCostForDuration('cinematic_ai', true, 15, regra ?? 'filme'), quando = criada + 60_000, iso = new Date(criada).toISOString()
    // cadastro que dá o filme na hora, ou que o deixa a um clique: nos dois, a conta recebe o preço exato do filme grátis dela
    const { db, L } = mundoGratis(quando, nova()), T = L(TESTE), daCarta = () => L(CONTA).regraDoNascimento(db, U, L(REGRA).regraDeQuemChega(criada)); assert.equal(await daCarta(), regra ?? 'filme', 'a carta que sai antes do crédito já diz o que vai entrar')
    const r = await T.maybeActivateReverseTrial({ userId: U, email: 'a@example.org', userCreatedAt: iso, country: 'US' }); assert.equal(await daCarta(), regra ?? 'filme', 'e a que sai depois, o que entrou')
    if (r.reason === 'on_request') { assert.equal(db.tabelas.profiles[0].credit_rule, regra); assert.equal((await T.claimOnRequestTrial(U)).claimed, true) } else assert.equal(r.activated, true, r.reason)
    const c = db.tabelas.profiles[0]; assert.deepEqual([c.trial_status, c.video_credits, c.trial_credits_granted, c.credit_rule], ['active', cota, cota, regra], iso); assert.equal(c.video_credits - custo15, 0, 'o filme grátis zera a conta')
    assert.equal(db.tabelas.events.find((e) => e.name === 'trial_credits_granted').metadata.credits, cota); assert.equal(T.isTrialActive({ ...c, trial_credits_used: cota }), false, 'e encerra o teste')
    // o clique para pedir o filme, na conta que nasceu sem ele; sem conseguir ler a regra, nada é dado
    const p = mundoGratis(quando, nova({ trial_status: 'on_request', credit_rule: regra })); assert.equal((await p.L(TESTE).claimOnRequestTrial(U)).claimed, true); assert.deepEqual([p.db.tabelas.profiles[0].video_credits, p.db.tabelas.profiles[0].trial_credits_granted], [cota, cota])
    for (const semLer of [{ falhas: 1 }, { semColuna: true }]) { const cego = mundoGratis(quando, nova({ trial_status: 'on_request', credit_rule: regra }), semLer); assert.deepEqual([(await cego.L(TESTE).claimOnRequestTrial(U)).reason, cego.db.tabelas.profiles[0].video_credits], ['read_error', 0]) }
    // quem não ganha filme grátis também nasce marcado, para a tela dizer o preço certo
    for (const [email, pais, status] of [['a@mailinator.com', 'US', 'blocked'], ['a@example.org', 'NG', 'region_paid_only']]) { const s = mundoGratis(quando, nova()); await s.L(TESTE).maybeActivateReverseTrial({ userId: U, email, userCreatedAt: iso, country: pais }); assert.deepEqual([s.db.tabelas.profiles[0].trial_status, s.db.tabelas.profiles[0].credit_rule], [status, regra], status) }
    // quem comprou sem conta, numa sessão aberta antes da virada, e só entra depois dela, fica com a regra da compra
    for (const email of ['a@mailinator.com', 'a@example.org']) { const s = mundoGratis(quando, { ...nova(), plan: 'starter', has_paid: true, is_pro: true, video_credits: 40 }); await s.L(TESTE).maybeActivateReverseTrial({ userId: U, email, userCreatedAt: iso, country: 'US' }); assert.deepEqual([s.db.tabelas.profiles[0].credit_rule, s.db.tabelas.profiles[0].video_credits], [undefined, 40], email) }
    // o filme grátis da semana completa até o preço dele, sem acumular
    const antiga = nova({ trial_status: 'expired', credit_rule: regra, video_credits: 3, created_at: new Date(criada - 40 * 86_400_000).toISOString() })
    const s = mundoGratis(quando, antiga); s.db.tabelas.events.push({ id: 'e0', user_id: U, name: 'free_weekly_film_granted', created_at: new Date(quando - 9 * 86_400_000).toISOString(), metadata: { country: 'US' } })
    assert.equal(s.L('lib/freeWeeklyFilm.ts').freeWeeklyTopUp(3, regra), cota - 3); assert.equal(s.L('lib/freeWeeklyFilm.ts').freeWeeklyTopUp(cota, regra), 0)
    const semana = await s.L(SEMANA).grantFreeWeeklyFilm(Object.assign(Object.create(s.db), { from: comFiltros(s.db) }), async () => true, { userId: U, country: 'US', now: quando }); assert.deepEqual([semana.reason, semana.granted, s.db.tabelas.profiles[0].video_credits], ['granted', cota - 3, cota])
    { const c = mundoGratis(quando, { ...antiga, video_credits: 3 }); c.db.tabelas.events.push({ id: 'e0', user_id: U, name: 'free_weekly_film_granted', created_at: new Date(quando - 9 * 86_400_000).toISOString(), metadata: { country: 'US' } }); const de = comFiltros(c.db); let achou = 0
      const nada = await c.L(SEMANA).grantFreeWeeklyFilm(Object.assign(Object.create(c.db), { from: (t) => { const q = de(t), select = q.select; q.select = (cols, o) => (cols === 'credit_rule' ? (achou++, { eq: () => ({ maybeSingle: async () => ({ data: null, error: { code: '42703' } }) }) }) : select(cols, o)); return q } }), async () => true, { userId: U, country: 'US', now: quando }); assert.deepEqual([nada.reason, nada.granted, c.db.tabelas.profiles[0].video_credits, achou], ['rule_read_failed', 0, 3, 1], 'sem ler a regra, o filme da semana não recarrega') }
  }
  // conta de antes da virada que só entra depois dela continua na regra de hoje
  { const { db, L } = naVersao()(VIRADA + 3_600_000, nova()); const T = L(TESTE), r = await T.maybeActivateReverseTrial({ userId: U, email: 'a@example.org', userCreatedAt: new Date(VIRADA - 3_600_000).toISOString(), country: 'US' }); if (r.reason === 'on_request') await T.claimOnRequestTrial(U); assert.deepEqual([db.tabelas.profiles[0].video_credits, db.tabelas.profiles[0].credit_rule], [10, undefined]) }
  // refazer o 1º filme devolve o que ele custa na regra da conta, até o mês do Starter dela
  const { creditosDoRefazer: volta } = load()(REFAZER)
  assert.deepEqual([volta(0), volta(9, 'cinematic_ai'), volta(10, 'cinematic_ai'), volta(35, 'cinematic_ai'), volta(150, 'cinematic_hollywood')], [10, 10, 10, 35, 40])
  assert.deepEqual([volta(0, null, 'segundo'), volta(10, 'cinematic_ai', 'segundo'), volta(15, 'cinematic_ai', 'segundo'), volta(60, 'cinematic_ai', 'segundo'), volta(150, 'cinematic_hollywood', 'segundo'), volta(5, 'clip', 'segundo')], [15, 15, 15, 60, 60, 5])
}, [
  ['a conta nova nasce sem a marca', TESTE, '          ...marcaDaRegra, // KINEO-CREDITO-POR-SEGUNDO-2612 — na MESMA escrita do crédito\n', ''],
  ['a conta nova recebe 10', OFERTA, "return regra === 'segundo' ? creditCostForDuration('cinematic_ai', true, TRIAL_FREE_FILM_SECONDS, regra) : TRIAL_GRANT_CREDITS_COPY", 'return TRIAL_GRANT_CREDITS_COPY'],
  ['a conta nova nasce pelo relógio, e não pela versão do site', REGRA, ' && !montadaAntesDaVirada()', ''],
  ['a regra da conta sai da hora do login', TESTE, 'regraDeQuemChega(createdAt)', 'regraDeQuemChega(Date.now())'],
  ['a conta barrada nasce sem a marca', TESTE, "update(marcaDaRegra).eq('id', args.userId).eq('plan', 'free')", "update({}).eq('id', args.userId).eq('plan', 'free')"],
  ['o primeiro acesso troca a regra de quem já comprou', TESTE, "update(marcaDaRegra).eq('id', args.userId).eq('plan', 'free')", "update(marcaDaRegra).eq('id', args.userId)"],
  ['a conta de país pago nasce sem a marca', TESTE, '{ trial_status: REGION_PAID_ONLY_TRIAL_STATUS, ...marcaDaRegra }', '{ trial_status: REGION_PAID_ONLY_TRIAL_STATUS }'],
  ['o pedido do filme ignora a regra da conta', TESTE, 'const creditoInicial = creditosDaContaNova(regraDoCredito)\n    for', "const creditoInicial = creditosDaContaNova('filme')\n    for"],
  ['o filme da semana completa pela tabela de hoje', SEMANA, 'freeWeeklyTopUp(balance, regra)', 'freeWeeklyTopUp(balance)'],
  ['refazer devolve 10 na regra nova', REFAZER, "if (regra === 'segundo') {", "if (regra === 'segundo' && (false as boolean)) {"],
])

// ── 7. as telas: planos, home, Studio, desenho e conta com a regra certa ─────────────────────────────────────────────────────────
const LEITOR = 'lib/credits/regraNaTelaServer2701.ts', PLANOS = 'app/pricing/PricingClient.tsx', LAYOUT = 'app/(dashboard)/layout.tsx', CRIAR = 'app/create/[tab]/page.tsx', PAGINA_DE_PLANOS = 'app/pricing/page.tsx'
const TELA_DE_HOJE = { conta: 'filme', compra: 'filme' }, TELA_NOVA = { conta: 'segundo', compra: 'segundo' }, ANTIGA_COMPRANDO = { conta: 'filme', compra: 'segundo' }
/** As contas que uma tela faz. Nestes arquivos, toda chamada delas leva a regra, ou usa o gancho que já a carrega. */
const CONTAS_DE_TELA = new Set(['creditosPorFilme', 'filmesPorTamanho', 'contaDeFilmes', 'alternativasDoPlano', 'planValueForPage', 'twoProductsModelForPage', 'cartoonPlans', 'precoDoGenerate', 'custoDoMotor', 'custoNoBotao', 'kidsCartoonCost', 'creditsPerReferenceVideo', 'videosPerMonth', 'filmsAndScenes', 'filmsOn', 'imagesFor', 'nanoBananasFor', 'voiceoversFor', 'bestCostPerFilm', 'conversionPlan', 'filmsLikeThis', 'getPostVideoCapacity', 'mrrFilmCapacity', 'calculatePlanFit', 'calculateLimitPurchaseFit', 'firstPurchaseCredits', 'cleanUpsellOffer', 'cleanUpsellFilmCost', 'filmCompleteCopy', 'filmCompleteStarterNumbers', 'filmReadyStarterFilmsLine', 'sameFilmCopy', 'readyCreditsLine', 'decideTrialBalanceBridge', 'decideTrialRepeatBeforeCheckout', 'selectedEpisodeOffer', 'starterMonthlyTerms', 'describeSeedanceMix', 'planLimitFor', 'planCapacityLine', 'seasonGuide', 'firstFilmOffer', 'repeatFilmCredits', 'custoDoEpisodio', 'serieEpisodeCost'])
const TELAS = [PLANOS, 'app/KineoLanding.tsx', 'app/(dashboard)/generate/GenerateClient.tsx', 'app/(dashboard)/studio/StudioClient.tsx', 'app/(dashboard)/studio/create/page.tsx', 'app/(dashboard)/account/AccountClient.tsx', 'app/(dashboard)/history/HistoryClient.tsx', 'app/checkout/cancelled/page.tsx', 'app/film-complete/page.tsx',
  'app/api/next-action/route.ts', 'app/api/season/route.ts', 'app/api/generate-video-fast/route.ts', 'app/api/gpt/handoff/go/route.ts', 'lib/library/libraryEpisode2Server.ts', 'lib/library/seasonGuide.ts', 'lib/billing/loadCreditBalanceNotice.ts', 'lib/growth/mrrFirstFilm.ts', 'components/MrrFirstFilm.tsx', 'components/library/LibraryCinema0912.tsx', 'lib/serieAuto/serieAuto.ts', 'lib/serieAuto/cron.ts',
  ...['pricing/PlanoEmCartas', 'pricing/CreditosPorMotor', 'pricing/PlanValueStage', 'pricing/PlanFilmExample', 'pricing/PricingPlanEntry', 'homeZero/Planos', 'homeZero/TamanhoDoFilme', 'studio/StudioSimples', 'create/StudioNaMoldura', 'fluxoA/FilmeNoFluxo', 'fluxoA/CartoonNoFluxo', 'kidsCartoon/KidsCartoonTemplate', 'kidsCartoon/CartoonPlanDialog', 'AccountPanel', 'billing/SubscriberUpgradeNudge', 'CreditsTopupModal', 'CreditMinutesSummary', 'WelcomeOfferModal', 'ExitIntentOffer', 'PricingCards', 'TrialDowngradeModal', 'checkout/VoltaDosPlanos', 'checkout/ValorNoCheckout', 'offers/ConversionUpgrade', 'offers/ContinuationCreditModal', 'growth/PlanFitCard', 'growth/MrrEpisodeValue', 'growth/RecurringPlanValue', 'growth/SameFilmDownloadOffer', 'FilmReadyFullVersionUpsell'].map((c) => `components/${c}.tsx`)]
/** O que não depende da regra: outro motor, ou oferta que não está à venda. */
const SEM_REGRA = /^'(?:cinematic_hollywood|presenter|fast|studioLead)'?|INTRO_CREDITS|TOPUP_CREDITS|CARD_TRIAL|, 'fast'\)?$|'cinematic_hollywood'$/
parte('telas', async (m) => {
  const relogio = (quando) => class extends Date { constructor(...a) { if (a.length) super(...a); else super(quando) } static now() { return quando } }
  const bancoDaTela = (perfil, erro = null) => { const p = {}; for (const f of ['select', 'eq', 'is', 'in', 'order', 'limit', 'gte', 'not']) p[f] = () => p; p.maybeSingle = p.single = async () => ({ data: erro ? null : perfil, error: erro }); p.then = (a, b) => Promise.resolve({ data: perfil ? [perfil] : [], error: erro, count: 0 }).then(a, b); return { auth: { getUser: async () => ({ data: { user: perfil ? { id: U, email: 'a@exemplo.test' } : null }, error: null }) }, from: () => p } }
  // o servidor decide as duas regras de cada tela
  const conta = (credit_rule, plan = 'free', is_pro = false) => ({ id: U, credit_rule, plan, is_pro })
  for (const [quando, perfil, regras, erro] of [
    [VIRADA - 1, null, TELA_DE_HOJE], [VIRADA - 1, conta(null), TELA_DE_HOJE], [VIRADA - 1, conta(null, 'basic', true), TELA_DE_HOJE], [VIRADA - 1, conta(null), TELA_DE_HOJE, { code: '42703' }],
    [VIRADA, null, TELA_NOVA], [VIRADA, conta(null), ANTIGA_COMPRANDO], [VIRADA, conta('segundo'), TELA_NOVA], [VIRADA, conta(null, 'basic', true), TELA_DE_HOJE], [VIRADA, conta('filme', 'pro'), ANTIGA_COMPRANDO] /* plano de cortesia: sem assinatura, compra como quem chega */, [VIRADA, conta('segundo', 'starter', true), TELA_NOVA], [VIRADA, conta(null), TELA_NOVA, { code: '57014' }]]) {
    const db = bancoDaTela(perfil, erro), ler = m.load({ mocks: { '@/lib/supabase/server': { createClient: () => db } }, globals: { Date: relogio(quando) } })(LEITOR).regrasNaTela, nome = JSON.stringify([quando - VIRADA, perfil, erro])
    assert.deepEqual({ ...await ler() }, regras, nome); assert.deepEqual({ ...await ler(db, perfil && { id: U }) }, regras, nome)
  }
  // as telas de verdade
  const trocas = Object.fromEntries([...TELAS, 'components/pricing/TwoProductsPricing.tsx', 'lib/marketingPrice.ts', 'lib/contaDeFilmes.ts', 'lib/create/filmNaMoldura.ts', 'lib/credits/regraNaTela2701.ts', LEITOR, PAGINA_DE_PLANOS, 'app/page.tsx', LAYOUT, CRIAR, 'app/checkout/cancelled/layout.tsx', 'app/film-complete/layout.tsx'].map((a) => [a, m.fonte(a)]))
  process.env.KINEO_REVERSE_TRIAL_ENABLED = 'true'
  // tela sem página em volta usa a regra do que é público (lib/credits/regraDaVitrine2612.ts). Aqui ela é escolhida, para o exame valer em qualquer dia: primeiro a de quem chega depois
  globalThis.kineoRegraDaVitrine = 'segundo'; { const d = telasDoCredito(trocas); for (const tela of ['planos', 'home', 'studio', 'desenho']) assert.equal(d[tela](null), d[tela](TELA_NOVA), `${tela}: sem página em volta, a regra de quem chega`) }
  globalThis.kineoRegraDaVitrine = 'filme'
  const t = telasDoCredito(trocas), uso = telasDoCredito(trocas, 'tab=usage')
  const cartoes = { filme: ['4 films a month 15 seconds, 10 credits each', '15 films a month 15 seconds, 10 credits each', '32 films a month 15 seconds, 10 credits each', '40 credits every month'], segundo: ['4 films a month 15 seconds, 15 credits each', '10 films a month 15 seconds, 15 credits each', '21 films a month 15 seconds, 15 credits each', '60 credits every month'] }
  const mostra = (texto, frases, nome) => frases.forEach((f) => assert.ok(texto.includes(f), `${nome}: falta "${f}"`))
  for (const tela of ['planos', 'home', 'studio', 'desenho']) assert.equal(t[tela](TELA_DE_HOJE), t[tela](null), `${tela}: a regra de hoje é a tela de hoje`)
  assert.equal(uso.conta(TELA_DE_HOJE), uso.conta(null)); assert.equal(t.textosDaHome('filme'), t.textosDaHome())
  for (const tela of ['planos', 'home']) { mostra(t[tela](TELA_DE_HOJE), cartoes.filme, tela); for (const v of [TELA_NOVA, ANTIGA_COMPRANDO]) mostra(t[tela](v), cartoes.segundo, tela) }
  mostra(t.planos(TELA_DE_HOJE), ['A 15-second standard film costs 10 credits', 'Standard = 35 credits, Kling 4.0 = 150', 'Creator includes 150 (≈4 standard films)', '7 AI cartoons · 35 s', '(10 free credits'], 'planos')
  mostra(t.planos(TELA_NOVA), ['A 15-second standard film costs 15 credits', 'Standard = 60 credits, Kling 4.0 = 150', 'Starter includes 60 credits/month (≈1 standard film)', 'Creator includes 150 (≈2 standard films)', '4 AI cartoons · 35 s', '(15 free credits', 'Standard · 60 s 1 2 5'], 'planos')
  mostra(t.textosDaHome('segundo'), ['≈ 2 finished films', '≈ 5 finished films', 'Starter at $9.00 for 60 credits', 'New accounts get 15 credits'], 'home'); mostra(t.textosDaHome('filme'), ['≈ 4 finished films', 'Starter at $9.00 for 40 credits', 'New accounts get 10 credits'], 'home')
  // o botão mostra o preço desta conta: a antiga continua na dela, mesmo com os planos já na regra nova
  assert.equal(t.studio(ANTIGA_COMPRANDO), 'Generate 35 for 60 s'); assert.equal(t.studio(TELA_NOVA), 'Generate 60 for 60 s'); assert.equal(t.desenho(ANTIGA_COMPRANDO), 'Make 21 for 35 s'); assert.equal(t.desenho(TELA_NOVA), 'Make 35 for 35 s')
  mostra(uso.conta(TELA_DE_HOJE), ['Monthly allowance 40', 'Creator 4 AI films / month · 150 credits'], 'conta'); mostra(uso.conta(ANTIGA_COMPRANDO), ['Monthly allowance 40', 'Creator 2 AI films / month'], 'conta'); mostra(uso.conta(TELA_NOVA), ['Monthly allowance 60', 'Starter 1 AI film / month · 60 credits', 'Creator 2 AI films / month · 150 credits', 'Studio 5 AI films / month · 320 credits'], 'conta')
  { const { filmesPorTamanho, contaDeFilmes } = t.carrega('lib/contaDeFilmes'), tabela = (regra, creditos) => creditos.map((c) => [15, 30, 60].map((s) => filmesPorTamanho(c, s, regra))); assert.deepEqual(tabela('segundo', [60, 150, 320]), [[4, 2, 1], [10, 5, 2], [21, 10, 5]], 'os números aprovados'); assert.deepEqual(tabela(undefined, [40, 150, 320]), [[4, 2, 1], [15, 8, 4], [32, 17, 9]]); assert.deepEqual([contaDeFilmes(320, 'segundo').padrao60, contaDeFilmes(320, 'segundo').kling60, contaDeFilmes(320).kling60], [5, 2, 2]) }
  // cada página entrega a regra lida no servidor
  const { RegrasDoCredito } = t.carrega('lib/credits/regraNaTela2701'), acha = (e) => (!e || typeof e !== 'object' ? null : e.type === RegrasDoCredito ? e.props.valor : [e.props?.children].flat(9).map(acha).find(Boolean) ?? null)
  const semLer = { conta: 'segundo', compra: 'segundo' }, paginas = telasDoCredito(trocas, '', { '@/lib/supabase/server': { __esModule: true, createClient: () => bancoDaTela(conta('segundo', 'starter', true)) }, 'next/headers': { __esModule: true, headers: () => new Headers(), cookies: () => ({ get: () => undefined, getAll: () => [] }) } })
  const achaNela = (e, R = paginas.carrega('lib/credits/regraNaTela2701').RegrasDoCredito) => (!e || typeof e !== 'object' ? null : e.type === R ? e.props.valor : [e.props?.children].flat(9).map((x) => achaNela(x, R)).find(Boolean) ?? null)
  assert.deepEqual({ ...achaNela(await paginas.carrega('app/page').default({ searchParams: {} })) }, semLer, 'home'); assert.deepEqual({ ...achaNela(await paginas.carrega('app/(dashboard)/layout').default({ children: null })) }, semLer, 'telas de dentro')
  assert.deepEqual({ ...achaNela(await paginas.carrega('app/create/[tab]/page').default({ params: { tab: 'film' }, searchParams: {} })) }, semLer, 'criar'); { const p = paginas.carrega('app/pricing/page').default({ searchParams: {} }); assert.deepEqual({ ...achaNela(await p.type(p.props)) }, semLer, 'planos') }
  for (const l of ['app/checkout/cancelled/layout', 'app/film-complete/layout']) assert.deepEqual({ ...achaNela(await paginas.carrega(l).default({ children: null })) }, semLer, l)
  void acha
  // página pública não usa a peça do painel logado: o Next guarda uma lista de arquivos por peça, e a página baixaria o painel inteiro (app/CascaDaHome.tsx)
  for (const [tela, fachada] of [['app/page.tsx', 'CascaDaHome'], [PAGINA_DE_PLANOS, 'RegrasDosPlanos'], ['app/checkout/cancelled/layout.tsx', 'RegrasDoCancelado'], ['app/film-complete/layout.tsx', 'RegrasDaVersaoCompleta']])
    assert.ok(m.fonte(tela).includes(`import { RegrasDoCredito } from './${fachada}'`), `${tela}: a peça do painel`)
  // e nenhuma conta de tela ficou sem a regra
  for (const arquivo of TELAS) {
    const fonte = ts.createSourceFile(arquivo, m.fonte(arquivo), ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX), gancho = /useCustoDoFilme\(\)/.test(fonte.text), faltas = []
    const olha = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression)) {
        const nome = n.expression.text, args = n.arguments.map((a) => a.getText(fonte)).join(', ')
        if (CONTAS_DE_TELA.has(nome) && !/regra|Regra/.test(args) && !SEM_REGRA.test(args) && !(nome === 'custoDoMotor' && gancho)) faltas.push(`${nome}(${args.slice(0, 60)})`)
        if (nome === 'creditCostForDuration' && !gancho && !/regra|Regra/.test(args)) faltas.push(`${nome}(${args.slice(0, 60)})`)
      }
      if (ts.isImportSpecifier(n) && n.name.text === 'TIER_CREDITS' && !['app/(dashboard)/account/AccountClient.tsx', 'components/AccountPanel.tsx', 'components/pricing/PlanValueStage.tsx', 'components/offers/ContinuationCreditModal.tsx', 'components/FilmReadyFullVersionUpsell.tsx'].includes(arquivo)) faltas.push('TIER_CREDITS sem regra')
      ts.forEachChild(n, olha)
    }
    olha(fonte); assert.deepEqual(faltas, [], `${arquivo}: conta de tela sem a regra`)
  }
}, [
  ['quem já assina vê os planos pela regra nova', LEITOR, 'compra: regraNaCompra({ regra: conta, assina: jaAssina(data) }, deQuemChega)', 'compra: deQuemChega'],
  ['a conta antiga vê o próprio preço pela regra nova', LEITOR, 'const conta = lerRegraDoCredito(data.credit_rule)', 'const conta = deQuemChega'],
  ['o cartão de planos conta filmes pela tabela de hoje', 'components/pricing/PlanoEmCartas.tsx', 'props.segundos, useRegraDaCompra())', 'props.segundos)'],
  ['os planos da home contam filmes pela tabela de hoje', 'components/homeZero/Planos.tsx', 'tamanho, regra)', 'tamanho)'],
  ['o preço de cada filme na home é o de hoje', 'components/homeZero/TamanhoDoFilme.tsx', 'creditosPorFilme(segundos, regra)', 'creditosPorFilme(segundos)'],
  ['o Starter aparece com 40 na regra nova', 'lib/credits/regraNaTela2701.ts', 'return creditosDosPlanos(useRegraDaCompra())', "return creditosDosPlanos('filme')"],
  ['o botão do Studio mostra o preço de hoje', 'lib/create/filmNaMoldura.ts', 'f.duracao, f.regra) :', 'f.duracao) :'],
  ['o botão do desenho mostra o preço da compra, não o da conta', 'components/kidsCartoon/KidsCartoonTemplate.tsx', "import { useRegraDaConta } from '@/lib/credits/regraNaTela2701'", "import { useRegraDaCompra as useRegraDaConta } from '@/lib/credits/regraNaTela2701'"],
  ['a conta mostra a cota do plano pela regra da compra', 'app/(dashboard)/account/AccountClient.tsx', 'planLimitFor(tier, regraDaConta)', 'planLimitFor(tier, regraDaCompra)'],
  ['a página de planos não entrega a regra', PAGINA_DE_PLANOS, 'const plans = <PlanosNaRegra>{pagina}</PlanosNaRegra>', 'const plans = <>{pagina}</>'],
  ['a tela de criar não entrega a regra', CRIAR, '<RegrasDoCredito valor={await regrasNaTela()}>', '<RegrasDoCredito valor={{ conta: "filme", compra: "filme" }}>'],
  ['as telas de dentro não entregam a regra', LAYOUT, 'valor={await regrasNaTela(supabase, user)}', "valor={{ conta: 'filme', compra: 'filme' }}"],
  ['a página de planos usa a peça do painel logado', PAGINA_DE_PLANOS, "from './RegrasDosPlanos'", "from '@/lib/credits/regraNaTela2701'"],
  ['o aviso de saldo baixo usa o preço de hoje', 'lib/billing/loadCreditBalanceNotice.ts', 'creditCostForDuration(quality, true, film.duration, regra)', 'creditCostForDuration(quality, true, film.duration)'],
  ['uma conta do filme pronto fica sem a regra', 'app/(dashboard)/generate/GenerateClient.tsx', 'kineo1Allowed: kineo1Shown, regra: regraDaCompra })', 'kineo1Allowed: kineo1Shown })'],
])

// ── quem roda ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const [, , filtro = '', pedaco = 'tudo', daCena = ''] = process.argv, FATIA = /^([1-9])\/([1-9])$/
const soCena = pedaco !== 'tudo' && pedaco !== '0' && !FATIA.test(pedaco) ? pedaco : undefined, fatia = FATIA.exec(soCena ? daCena : pedaco)?.slice(1).map(Number)
/** As contraprovas destas partes levam minutos. Sem argumento, a bateria roda só as cenas delas: caixa, trilhos, banco, pedido 1/4, 2/4, 3/4 e 4/4 vão em linhas próprias. */
const PESADAS = ['caixa', 'trilhos', 'banco', 'pedido']
const erros = []
let provas = 0
for (const { nome, exame, contraprovas } of partes.filter((p) => p.nome.startsWith(filtro))) {
  if (!fatia) try { await exame(mundo(), soCena) } catch (e) { erros.push(nome); console.log(`FALHOU ${nome}: ${String(e?.stack ?? e).split('\n').slice(0, 6).join(' | ')}`); continue }
  let vivas = 0
  const provar = pedaco === '0' || daCena === '0' || (!filtro && PESADAS.includes(nome)) ? [] : contraprovas.filter((t) => !soCena || t[4] === soCena).filter((_, i) => !fatia || i % fatia[1] === fatia[0] - 1)
  for (const troca of provar) {
    let acusou = null
    try { await exame(mundo(troca), troca[4]) } catch (e) { acusou = String(e?.message ?? e) }
    if (process.env.VER_CONTRAPROVAS) console.log(`· ${nome}: ${troca[0]} → ${String(acusou).replace(/\s+/g, ' ').slice(0, 170)}`)
    if (acusou === null) { vivas++; erros.push(`${nome}: ${troca[0]}`); console.log(`CONTRAPROVA VIVA ${nome}: ${troca[0]}`) }
    else if (/sem âncora única/.test(acusou)) { vivas++; erros.push(`${nome}: ${troca[0]}`); console.log(`CONTRAPROVA SEM ALVO ${nome}: ${acusou}`) }
    else provas++
  }
  if (!vivas) console.log(`ok ${nome} (${provar.length} contraprovas)`)
}
if (erros.length) { console.log(`${erros.length} problema(s)`); process.exit(1) }
console.log(`crédito por segundo: tudo certo, ${provas} contraprovas acusadas${filtro ? '' : `. As de ${PESADAS.join(', ')} rodam pelo nome da parte`}`)
