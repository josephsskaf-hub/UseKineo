// KINEO-CREDITO-POR-SEGUNDO-2612 — prova da mudança "um crédito, um segundo". Cada parte roda o código de verdade e traz contraprovas: o mesmo exame,
// com uma linha do código estragada de propósito, tem de acusar. Sem rede, sem banco de fora, sem chave.
// Uso: node scripts/test-credito-por-segundo-2612.mjs            (tudo)
//      node scripts/test-credito-por-segundo-2612.mjs regra      (só as partes cujo nome começa assim)
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const ler = (arquivo) => fs.readFileSync(arquivo, 'utf8').replace(/\r\n/g, '\n')
const partes = []
/** exame(m): m.load(opcoes) carrega o TypeScript do site e m.fonte(arquivo) lê o texto, os dois já com a contraprova aplicada. */
const parte = (nome, exame, contraprovas) => partes.push({ nome, exame, contraprovas })
function mundo(troca) {
  const aplica = (arquivo, texto) => {
    if (!troca || arquivo !== troca[1]) return texto
    assert.equal(texto.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`)
    return texto.replace(troca[2], () => troca[3])
  }
  return { load: (opcoes = {}) => createOfflineLoader({ ...opcoes, source: aplica }), fonte: (arquivo) => aplica(arquivo, ler(arquivo)) }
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

// ── quem roda ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const filtro = process.argv[2] ?? ''
const erros = []
let provas = 0
for (const { nome, exame, contraprovas } of partes.filter((p) => p.nome.startsWith(filtro))) {
  try { await exame(mundo()) } catch (e) { erros.push(nome); console.log(`FALHOU ${nome}: ${String(e?.stack ?? e).split('\n').slice(0, 6).join(' | ')}`); continue }
  let vivas = 0
  for (const troca of contraprovas) {
    let acusou = null
    try { await exame(mundo(troca)) } catch (e) { acusou = String(e?.message ?? e) }
    if (acusou === null) { vivas++; erros.push(`${nome}: ${troca[0]}`); console.log(`CONTRAPROVA VIVA ${nome}: ${troca[0]}`) }
    else if (/sem âncora única/.test(acusou)) { vivas++; erros.push(`${nome}: ${troca[0]}`); console.log(`CONTRAPROVA SEM ALVO ${nome}: ${acusou}`) }
    else provas++
  }
  if (!vivas) console.log(`ok ${nome} (${contraprovas.length} contraprovas)`)
}
if (erros.length) { console.log(`${erros.length} problema(s)`); process.exit(1) }
console.log(`crédito por segundo: tudo certo, ${provas} contraprovas acusadas`)
