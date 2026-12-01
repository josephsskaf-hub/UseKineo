// KINEO-REGUA-1O-FILME-0112 — guardião da régua de e-mail depois do 1º filme (D+0, D+1, D+3).
// Roda: npx tsx scripts/test-regua-1o-filme-0112.mjs
// Prova executando o módulo real: (1) interruptor POR ETAPA, nada sem a variável, "on" não liga nada
// (dono 01/12 ~19:15: "Só o D+3"); (2) janelas e regras de irmãs/checkout/descadastro; (3) preço lido de
// lib/checkoutPricing.ts (mutante de preço muda a carta); (4) nenhuma promessa retirada voltou; (5) a rota exige
// a variável + confirm=SEND + CRON_SECRET, reserva antes de enviar, manda List-Unsubscribe e responde em support@;
// (6) mutantes do interruptor morrem.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'

const R = await import('../lib/lifecycle/reguaPrimeiroFilme0112.ts')
const P = await import('../lib/checkoutPricing.ts')
let ok = 0
const t = (name, fn) => { fn(); ok++; console.log('ok', name) }

const H = 3_600_000
const base = {
  nowMs: 1_000 * H, firstFilmAtMs: 1_000 * H - 3 * H, paid: false, optedOut: false, mailboxOk: true, internal: false,
  checkoutSinceFilm: false, claimedSteps: new Set(), sisterEventsSinceFilm: new Set(), suppressed24h: false,
  enabledSteps: new Set(['d0', 'd1', 'd3']),
}
const at = (h, extra = {}, mod = R) => mod.decidirPasso({ ...base, firstFilmAtMs: base.nowMs - h * H, ...extra })
const lista = (v, mod = R) => [...mod.etapasLigadas(v)].sort().join(',')

t('interruptor por etapa: ausente, vazio, "on" ou palavra solta = nada ligado', () => {
  for (const v of [undefined, null, '', ' ', 'off', 'on', 'ON', 'true', '1', 'all', 'd2', 'd+3', 'D+3']) {
    assert.equal(lista(v), '', `"${v}" ligou alguma etapa`)
    assert.equal(R.reguaLigada(v), false)
  }
  assert.equal(lista('d3'), 'd3')
  assert.equal(lista(' D3 '), 'd3')
  assert.equal(lista('d0,d1,d3'), 'd0,d1,d3')
  assert.equal(lista('d3; on, all d1'), 'd1,d3')
  assert.equal(R.reguaLigada('d3'), true)
  assert.equal(R.REGUA_1O_FILME_SWITCH_ENV, 'KINEO_REGUA_1O_FILME_0112')
})

t('dono 01/12 "Só o D+3": com d3 só a carta D+3 é elegível; sem a variável nada sai', () => {
  const so3 = { enabledSteps: R.etapasLigadas('d3') }
  assert.deepEqual(at(3, so3), { skip: 'desligada', step: 'd0' })
  assert.deepEqual(at(30, so3), { skip: 'desligada', step: 'd1' })
  assert.deepEqual(at(80, so3), { step: 'd3' })
  const nada = { enabledSteps: R.etapasLigadas(undefined) }
  for (const h of [3, 30, 80]) assert.equal(at(h, nada).skip, 'desligada')
  // desligada decide antes de qualquer outra regra
  assert.equal(at(30, { ...so3, claimedSteps: new Set(['d1']) }).skip, 'desligada')
})

t('janelas: D+0 2–12 h, D+1 24–40 h, D+3 72–96 h, nada entre elas', () => {
  assert.deepEqual(at(1), { skip: 'fora_da_janela', step: null })
  assert.deepEqual(at(3), { step: 'd0' })
  assert.deepEqual(at(13), { skip: 'fora_da_janela', step: null })
  assert.deepEqual(at(30), { step: 'd1' })
  assert.deepEqual(at(50), { skip: 'fora_da_janela', step: null })
  assert.deepEqual(at(80), { step: 'd3' })
  assert.deepEqual(at(97), { skip: 'fora_da_janela', step: null })
})

t('sem reenvio: passo reservado nunca volta', () => {
  assert.equal(at(30, { claimedSteps: new Set(['d1']) }).skip, 'ja_reservado')
  assert.deepEqual(at(80, { claimedSteps: new Set(['d1']) }), { step: 'd3' })
  assert.equal(at(80, { claimedSteps: new Set(['d3']) }).skip, 'ja_reservado')
})

t('barreiras: pagante, descadastrado, casa, checkout, trava de 24 h', () => {
  assert.equal(at(80, { paid: true }).skip, 'pagante')
  assert.equal(at(80, { optedOut: true }).skip, 'descadastrado')
  assert.equal(at(80, { mailboxOk: false }).skip, 'sem_email')
  assert.equal(at(80, { internal: true }).skip, 'conta_da_casa')
  assert.equal(at(80, { checkoutSinceFilm: true }).skip, 'foi_ao_checkout')
  assert.equal(at(80, { suppressed24h: true }).skip, 'trava_24h')
})

t('irmãs: cada passo cede para a carta que já faz o papel dele', () => {
  assert.equal(at(3, { sisterEventsSinceFilm: new Set(['video_ready_email_sent']) }).skip, 'irma_ja_saiu')
  assert.equal(at(3, { sisterEventsSinceFilm: new Set(['pricing_view']) }).skip, 'irma_ja_saiu')
  assert.equal(at(30, { sisterEventsSinceFilm: new Set(['episode2_email_sent']) }).skip, 'irma_ja_saiu')
  assert.equal(at(30, { sisterEventsSinceFilm: new Set(['next_episode_wall_emailed_v1']) }).skip, 'irma_ja_saiu')
  assert.equal(at(80, { sisterEventsSinceFilm: new Set(['video_rescue_sent']) }).skip, 'irma_ja_saiu')
  // irmã de outro passo não cala este
  assert.deepEqual(at(80, { sisterEventsSinceFilm: new Set(['episode2_email_sent', 'pricing_view']) }), { step: 'd3' })
  assert.ok(R.REGUA_CHECKOUT_OWNER_EVENTS.includes('checkout_started'))
})

const site = 'https://www.usekineo.com'
const cartas = R.REGUA_STEPS.flatMap(step => [
  { step, country: 'US', c: R.montarCarta({ step, filmTitle: 'The <b>lost</b> lighthouse', country: 'US', siteUrl: site }) },
  { step, country: 'BR', c: R.montarCarta({ step, filmTitle: null, country: 'BR', siteUrl: site }) },
])

t('preço vem do código, nunca literal; Brasil vê a linha em reais do checkout', () => {
  const starter = P.formatCheckoutMoney('usd', P.TIER_PRICES.starter.usd)
  for (const { c, country } of cartas) {
    assert.ok(c.text.includes(starter), 'preço do Starter ausente')
    assert.ok(c.text.includes(`${P.TIER_CREDITS.basic} credits/mo`))
    assert.ok(c.text.includes(P.MONEY_BACK_GUARANTEE))
    assert.equal(c.text.includes('checkout is charged in BRL'), country === 'BR')
  }
  const src = readFileSync('lib/lifecycle/reguaPrimeiroFilme0112.ts', 'utf8')
  assert.ok(!/\$\s?\d/.test(src.replace(/\$\{[^}]*\}/g, '')), 'preço literal no módulo')
})

t('mutante: mudar TIER_PRICES muda a carta', () => {
  const antes = P.TIER_PRICES.starter.usd
  try {
    P.TIER_PRICES.starter.usd = 1234
    const c = R.montarCarta({ step: 'd3', filmTitle: null, country: 'US', siteUrl: site })
    assert.ok(c.text.includes('$12.34'))
  } finally { P.TIER_PRICES.starter.usd = antes }
})

t('promessas retiradas do texto do Gemini não voltam; crédito não é isca', () => {
  for (const { c } of cartas) {
    const all = (c.subject + ' ' + c.text).toLowerCase()
    for (const proibido of ['watermark', '1-click', 'one click', 'one-click', 'free credits', 'bonus credits', 'already saved', 'four 60', 'views', 'income', 'guaranteed', 'a person reads', 'we will suggest']) {
      assert.ok(!all.includes(proibido), `"${proibido}" voltou na carta ${c.subject}`)
    }
    assert.ok(!c.html.includes('<b>lost</b>'), 'título do cliente sem escape')
  }
})

t('rota: variável + confirm + CRON_SECRET, só etapas da variável, reserva antes do envio, 1 clique, support@', () => {
  const r = readFileSync('app/api/cron/send-regua-primeiro-filme/route.ts', 'utf8')
  assert.ok(r.includes('const envSteps = etapasLigadas(process.env[REGUA_1O_FILME_SWITCH_ENV])'))
  assert.match(r, /const send = ligada && viaCron && req\.nextUrl\.searchParams\.get\('confirm'\) === 'SEND'/)
  assert.ok(r.includes('const enabledSteps = send ? envSteps :'), 'envio não usa só a variável')
  assert.ok(r.includes('if (!envSteps.has(t.step)) { pulados++; continue }'), 'segunda trava no laço de envio sumiu')
  assert.ok(/suppressed24h: suppression\.isSuppressed\(userId\),\s+enabledSteps,/.test(r), 'decisão sem a lista de etapas')
  assert.ok(r.indexOf('if (!envSteps.has(t.step))') < r.indexOf('REGUA_1O_FILME_CLAIM_EVENT, path: ROUTE'), 'trava depois da reserva')
  assert.ok(r.includes('unsubscribeHeaders(t.userId)') && r.includes('emailFooterHtml(t.userId)'))
  assert.ok(r.includes('email_opted_out'))
  assert.ok(r.includes('loadLifecycleSuppression'))
  assert.ok(r.indexOf('REGUA_1O_FILME_CLAIM_EVENT, path: ROUTE') < r.indexOf("fetch('https://api.resend.com/emails'"), 'reserva depois do envio')
  assert.ok(r.includes("'Idempotency-Key'"))
  assert.ok(r.includes("const REPLY_TO = 'support@usekineo.com'"), 'Reply-To fora da caixa que recebe (hello@ não existe)')
  const ev = readFileSync('lib/lifecycle/emailEvents.ts', 'utf8')
  assert.ok(ev.includes(`'${R.REGUA_1O_FILME_SENT_EVENT}'`), 'carimbo fora da trava de 24 h da casa')
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'))
  assert.ok(vercel.crons.some(c => c.path === '/api/cron/send-regua-primeiro-filme?confirm=SEND'))
})

// ── mutantes do interruptor: cada um precisa morrer ──────────────────────────────────────────────────────────────
const src = readFileSync('lib/lifecycle/reguaPrimeiroFilme0112.ts', 'utf8')
const linhaDesligada = /^[ \t]*if \(!f\.enabledSteps\.has\(step\)\) return \{ skip: 'desligada', step \}\r?\n/m
const mutantes = [
  ['decisão ignora a lista', s => s.replace(linhaDesligada, '')],
  ['"on" liga tudo', s => s.replace('const out = new Set<ReguaStep>()', "const out = new Set<ReguaStep>((raw ?? '').trim() === 'on' ? REGUA_STEPS : [])")],
  ['variável ausente liga tudo', s => s.replace(/return out(\r?\n)\}/, 'return out.size ? out : new Set(REGUA_STEPS)$1}')],
  ['d1 entra junto com d3', s => s.replace('if ((REGUA_STEPS as readonly string[]).includes(token)) out.add(token as ReguaStep)', "if ((REGUA_STEPS as readonly string[]).includes(token)) { out.add(token as ReguaStep); if (token === 'd3') out.add('d1') }")],
]
let mortos = 0
for (const [i, [nome, mut]] of mutantes.entries()) {
  const m = mut(src)
  assert.notEqual(m, src, `mutante "${nome}" não aplicou`)
  const arq = `lib/lifecycle/.mutante-regua-${i}.ts`
  writeFileSync(arq, m)
  try {
    const M = await import(`../${arq}`)
    const so3 = { enabledSteps: M.etapasLigadas('d3') }
    const morreu = lista('on', M) !== '' || lista(undefined, M) !== '' || lista('d3', M) !== 'd3'
      || !('skip' in at(30, so3, M)) || !('skip' in at(3, so3, M))
    assert.ok(morreu, `mutante "${nome}" sobreviveu`)
    mortos++
  } finally { unlinkSync(arq) }
}
console.log(`ok mutantes do interruptor: ${mortos}/${mutantes.length} mortos`)
ok++

console.log(`\n${ok} verificações passaram — KINEO-REGUA-1O-FILME-0112`)
