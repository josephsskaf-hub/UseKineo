// ASSINANTE-VOLTA-3012 — as mensagens que vão a quem assina, com as rotas de verdade rodando contra um banco e uma Resend de mentira.
//   parte 0: o e-mail de assinante parado (app/api/admin/send-subscriber-idle) sem novidade velha, sem promessa de minutos, abrindo a tela de filme, e com o corte no filme mais curto;
//   parte 1: a mensagem do Joseph a cada novo assinante (app/api/cron/send-subscriber-welcome).
// Cada contraprova repete a bateria inteira com um defeito plantado, e ela tem de acusar. Sem rede, sem banco, sem relógio de verdade.
// Uso: npx tsx scripts/test-assinante-volta-3012.mjs            (tudo)
//      MOSTRA=1 npx tsx scripts/test-assinante-volta-3012.mjs   (diz o que cada contraprova acusou)
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { BancoDeMentira3012, ResendDeMentira3012 } from './test-support/postgrest-de-mentira-3012.mjs'

const HORA = 3600_000, DIA = 24 * HORA
const BOAS_VINDAS = 'app/api/cron/send-subscriber-welcome/route.ts', PARADO = 'app/api/admin/send-subscriber-idle/route.ts'
const REGRA = 'lib/lifecycle/subscriberWelcome3012.ts', EM_DIA = 'lib/lifecycle/assinaturaEmDia3012.ts', TEXTO = 'lib/lifecycle/subscriberIdle.ts', FUSO = 'lib/lifecycle/horaDoPais3012.ts'
const CORTE = '2026-12-29T15:00:00Z'
const iso = (ms) => new Date(ms).toISOString()
const uuid = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`

// A cópia do texto aprovado, escrita aqui de novo de propósito: se alguém mexer numa letra lá, as duas deixam de ser iguais.
const ASSUNTO_APROVADO = 'How was your first film?'
const TEXTO_APROVADO = [
  'Hi,', '',
  "I'm Joseph, the founder of Kineo. Thank you for joining us.", '',
  'I wanted to ask you personally: did your first film come out the way you imagined?', '',
  "If there is anything you'd change, a face, a scene, the voice, the ending, just tell me in a line or two. We'll make you a new one, on us.", '',
  "When that first film was made, we didn't know you yet. Now we'd love to. Tell us what you like, and the next ones will feel more and more like yours.", '',
  'Thank you for trusting us with your stories.', '',
  'Joseph',
].join('\n')

/** Um mundo novo: relógio, banco, Resend, Stripe e Dodo de mentira, e as rotas de verdade (com uma linha estragada, na contraprova). */
function mundo({ agora, troca, env = {}, sessao = null }) {
  const relogio = { ms: Date.parse(agora) }, hora = () => relogio.ms
  const banco = new BancoDeMentira3012(hora), resend = new ResendDeMentira3012(hora), pausas = [], stripe = new Map(), dodo = new Map(), perguntas = []
  class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [relogio.ms])) } static now() { return relogio.ms } }
  const assinaturaNaStripe = (id, expandidos) => {
    const s = stripe.get(id) ?? {}
    if (s === 'fora_do_ar') throw new Error('stripe down')
    const cobranca = { amount_refunded: 0, refunded: false, disputed: false, ...s.cobranca }
    const inteiro = expandidos.includes('latest_invoice.payment_intent.latest_charge')
    return { id, status: 'active', latest_invoice: inteiro ? { amount_paid: 990, payment_intent: { latest_charge: cobranca }, ...s.fatura } : 'in_x', ...s.assinatura }
  }
  const source = (arquivo, fonte) => {
    if (!troca || troca[1] !== arquivo) return fonte
    assert.equal(fonte.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`)
    return fonte.replace(troca[2], () => troca[3])
  }
  const carrega = createOfflineLoader({
    source,
    env: { CRON_SECRET: 'segredo-do-cron', RESEND_API_KEY: 're_x', NEXT_PUBLIC_SUPABASE_URL: 'https://exemplo.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'x', STRIPE_SECRET_KEY: 'sk_test_x', DODO_API_KEY: 'd', DODO_API_KEY_TEST: 'd', ...env },
    mocks: {
      'next/server': { NextResponse: { json: (body, init) => ({ status: init?.status ?? 200, body: JSON.parse(JSON.stringify(body)) }) }, NextRequest: class {} },
      '@supabase/supabase-js': { createClient: () => banco },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: sessao } }) } }) },
      '@/lib/stripe': { stripe: { subscriptions: { retrieve: async (id, o) => { perguntas.push(id); await null; return assinaturaNaStripe(id, o?.expand ?? []) } } } },
    },
    globals: {
      Date: Relogio, Intl, AbortSignal, Headers, structuredClone,
      setTimeout: (f, ms) => { pausas.push(ms); relogio.ms += ms; queueMicrotask(f); return 0 },
      fetch: async (url, init) => {
        const u = String(url)
        if (u === 'https://api.resend.com/emails') return resend.envia(init)
        const caminho = /^https:\/\/(?:live|test)\.dodopayments\.com(\/.+)$/.exec(u)?.[1]
        if (!caminho) throw new Error('rede proibida no teste: ' + u)
        const r = dodo.get(caminho)
        return r === undefined ? { ok: false, status: 404, json: async () => ({}) } : { ok: true, status: 200, json: async () => r }
      },
    },
  })
  const chama = (rota) => (query = '?confirm=SEND', secreto = 'segredo-do-cron') => carrega(rota).GET({ nextUrl: new URL('https://exemplo.test/' + query), headers: new Headers(secreto ? { authorization: 'Bearer ' + secreto } : {}) })
  const w = { relogio, banco, resend, pausas, stripe, dodo, perguntas, carrega, boasVindas: chama(BOAS_VINDAS), parado: chama(PARADO) }
  let n = 0
  /** Uma pessoa: `pagou` e `filmes` são horas (ms ou texto); `perfil`, `compra` e `filme` mudam o que for preciso. */
  w.pessoa = ({ pagou = null, filmes = [], perfil = {}, compra = {}, filme = {} } = {}) => {
    const id = uuid(++n)
    banco.t.profiles.push({ id, email: `pessoa${n}@exemplo.test`, plan: 'starter', is_pro: true, has_paid: true, email_opted_out: false, last_country: null, signup_country: null, video_credits: 40, credit_rule: null, stripe_subscription_id: 'sub_' + n, paypal_subscription_id: null, dodo_subscription_id: null, paddle_subscription_id: null, created_at: '2026-10-01T00:00:00.000Z', ...perfil })
    if (pagou !== null) w.evento(id, compra.name ?? 'payment_success', pagou, { checkout_mode: 'subscription', tier: 'starter', card_trial: false, pack: null, kind: null, ...compra.metadata })
    for (const f of filmes) w.filme(id, f, filme)
    return id
  }
  w.evento = (user_id, name, em, metadata = {}, id) => { const e = { id: id ?? uuid(500_000 + ++n), user_id, name, path: null, session_id: null, created_at: iso(typeof em === 'string' ? Date.parse(em) : em), metadata }; banco.t.events.push(e); return e }
  w.filme = (user_id, em, o = {}) => { const k = ++n, f = { id: uuid(900_000 + k), user_id, title: 'A film', topic: 'A film', status: 'completed', quality_mode: 'cinematic_ai', platform: null, video_url: 'https://exemplo.test/v.mp4', final_video_url: null, render_id: 'r' + k, created_at: iso(typeof em === 'string' ? Date.parse(em) : em), ...o }; banco.t.videos.push(f); return f }
  w.carimbos = (id) => banco.t.events.filter((e) => e.name === 'subscriber_welcome_sent' && (!id || e.user_id === id))
  w.recebeu = () => resend.entregues.map((m) => m.to[0]).sort()
  w.emailDe = (id) => banco.t.profiles.find((p) => p.id === id).email
  return w
}
const so = async (w, ids, quando = 'agora') => { const r = await w.boasVindas(); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual(w.recebeu(), ids.map(w.emailDe).sort(), `quem recebeu (${quando}): ${JSON.stringify(r.body.skipped)}`); return r.body }

const casos = []
const caso = (nome, fn, grande = false) => casos.push([nome, fn, grande])

// ══ parte 1 ═════════════════════════════════════════════════════════════════════════════════════════════════════════
const PAGOU = '2026-12-30T10:00:00Z', FILMOU = '2026-12-30T11:00:00Z' // 3 h depois do filme = 14:00

caso('o texto e o assunto são os aprovados, letra por letra, e nada mais vai no e-mail', async (m) => {
  assert.equal(createHash('sha256').update(TEXTO_APROVADO).digest('hex'), 'c8795e580b73e40c3556081179236377f211808fc27167b1000e842f7d7fdf79', 'a cópia do teste mudou')
  const w = m({ agora: '2026-12-30T14:00:00Z' }), id = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  await so(w, [id])
  const [{ corpo, headers, chave }] = w.resend.pedidos
  assert.equal(corpo.text, TEXTO_APROVADO); assert.equal(corpo.subject, ASSUNTO_APROVADO)
  assert.deepEqual(Object.keys(corpo).sort(), ['from', 'headers', 'reply_to', 'subject', 'text', 'to'], 'só texto: sem html, sem anexo, sem cópia')
  assert.doesNotMatch(corpo.text, /[—–]|https?:|unsubscribe|usekineo/i, 'o corpo não leva link, rodapé nem travessão')
  assert.match(corpo.headers['List-Unsubscribe'], /^<https:\/\/www\.usekineo\.com\/api\/unsubscribe\?u=.+&t=.+>, <mailto:/); assert.equal(corpo.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
  assert.ok(corpo.headers['List-Unsubscribe'].includes(encodeURIComponent(id)), 'o descadastro é o desta pessoa')
  assert.ok(chave.includes(id) && chave.length <= 256); assert.equal(headers.Authorization, 'Bearer re_x')
  // o mesmo remetente do e-mail de assinante parado, conferido no envio dele
  const p = m({ agora: '2026-12-30T14:40:00Z' }); p.pessoa({ filmes: ['2026-12-01T10:00:00Z'] }); await p.parado()
  assert.equal(p.resend.pedidos.length, 1); assert.equal(corpo.from, p.resend.pedidos[0].corpo.from); assert.equal(corpo.reply_to, p.resend.pedidos[0].corpo.reply_to)
  assert.match(corpo.from, /^Joseph at Kineo <joseph@usekineo\.com>$/); assert.equal(corpo.reply_to, 'joseph@usekineo.com')
})

caso('3 h depois do primeiro filme feito depois de pagar, nem um minuto antes', async (m) => {
  const w = m({ agora: '2026-12-30T13:59:59Z' }), id = w.pessoa({ pagou: PAGOU, filmes: ['2026-12-20T10:00:00Z', FILMOU, '2026-12-30T13:30:00Z'] })
  assert.equal((await so(w, [])).skipped.filme_recente, 1)
  w.relogio.ms = Date.parse('2026-12-30T14:00:00Z'); await so(w, [id]) // conta do primeiro filme depois de pagar, não do último nem do de antes
  assert.deepEqual(w.carimbos(id)[0].metadata, { plan: 'starter', days_since_payment: 0, situation: 'new_film' })
})

caso('sem filme novo em 24 h, fala do que já existia; sem filme na vida, não manda; filme de depois ainda dispara', async (m) => {
  const w = m({ agora: '2026-12-31T09:59:00Z' }), comAntigo = w.pessoa({ pagou: PAGOU, filmes: ['2026-12-20T10:00:00Z'] }), semNada = w.pessoa({ pagou: PAGOU })
  const r = await so(w, []); assert.equal(r.skipped.esperando_filme, 1); assert.equal(r.skipped.sem_filme, 1)
  w.relogio.ms = Date.parse('2026-12-31T10:00:00Z'); await so(w, [comAntigo])
  assert.deepEqual(w.carimbos(comAntigo)[0].metadata, { plan: 'starter', days_since_payment: 1, situation: 'earlier_film' })
  w.relogio.ms = Date.parse('2027-01-20T10:00:00Z'); await so(w, [comAntigo], '20 dias depois, sem filme')
  w.filme(semNada, '2027-01-20T10:00:00Z'); w.relogio.ms = Date.parse('2027-01-20T13:00:00Z'); await so(w, [comAntigo, semNada], '3 h depois do primeiro filme da vida')
  assert.equal(w.carimbos(semNada)[0].metadata.days_since_payment, 21)
})

caso('quem recebe: só assinatura paga em dia, comprada depois do corte, de gente de fora que não saiu da lista', async (m) => {
  const w = m({ agora: '2026-12-30T15:00:00Z' }), f = { filmes: [FILMOU] }, sim = []
  const p = (nome, o, vai) => { const id = w.pessoa({ pagou: PAGOU, ...f, ...o }); if (vai) sim.push(id); return [nome, id] }
  p('normal', {}, true)
  sim.push(w.pessoa({ pagou: CORTE, ...f })); w.pessoa({ pagou: '2026-12-29T14:59:59Z', ...f }) // o corte vale no próprio instante
  for (const plan of ['basic', 'pro', 'business']) p(plan, { perfil: { plan } }, true)
  p('plano grátis', { perfil: { plan: 'free', is_pro: false, stripe_subscription_id: null } })
  p('teste de um dólar', { perfil: { plan: 'basic_trial' } })
  p('cortesia', { perfil: { is_pro: false, stripe_subscription_id: null } }); p('cortesia de quem tem um vínculo antigo', { perfil: { is_pro: false } })
  p('sem vínculo com caixa nenhum', { perfil: { stripe_subscription_id: null } })
  p('nunca pagou', { perfil: { has_paid: false } })
  p('saiu da lista', { perfil: { email_opted_out: true } })
  p('sem e-mail', { perfil: { email: null } }); p('endereço quebrado', { perfil: { email: 'sem-arroba' } })
  p('conta da casa', { perfil: { email: 'joseph+cliente@exemplo.test' } }); p('conta de teste', { perfil: { email: 'teste9@exemplo.test' } })
  const [, trancada] = p('conta trancada', {}); w.banco.trancadas.add(trancada)
  const apagada = w.pessoa({ pagou: PAGOU, ...f }); w.banco.t.profiles = w.banco.t.profiles.filter((x) => x.id !== apagada)
  // compra que não é assinatura
  p('pacote', { compra: { metadata: { checkout_mode: 'payment', pack: 'topup40' } } }); p('pedido de empresa', { compra: { metadata: { checkout_mode: 'payment', kind: 'dfy' } } })
  p('entrada do teste de um dólar', { compra: { metadata: { card_trial: true } } })
  p('renovação sem a compra registrada', { compra: { name: 'subscription_invoice_paid', metadata: { billing_reason: 'subscription_cycle' } } })
  // assinou antes, saiu e voltou agora: não é novo
  const voltou = w.pessoa({ pagou: '2026-08-10T10:00:00Z', ...f }); w.evento(voltou, 'payment_success', PAGOU, { checkout_mode: 'subscription' })
  const antiga = w.pessoa({ pagou: null, ...f }); w.evento(antiga, 'payment_success', '2026-06-20T10:00:00Z', {}); w.evento(antiga, 'payment_success', PAGOU, { checkout_mode: 'subscription' }) // a linha de junho não diz o que era
  // comprou pacote antes e assinou agora: é assinante novo
  const doPacote = w.pessoa({ pagou: PAGOU, ...f }); w.evento(doPacote, 'payment_success', '2026-09-13T10:00:00Z', { checkout_mode: 'payment', pack: 'topup120' }); sim.push(doPacote)
  // o teste de um dólar que virou assinatura
  const virou = w.pessoa({ pagou: '2026-12-29T16:00:00Z', compra: { metadata: { card_trial: true } }, ...f }); w.evento(virou, 'subscription_invoice_paid', PAGOU, { billing_reason: 'subscription_cycle', trial_conversion: true }); sim.push(virou)
  // clipe, anúncio, filme que falhou e filme sem arquivo não são filme pronto
  for (const filme of [{ quality_mode: 'clip' }, { quality_mode: 'ads_v2' }, { status: 'failed', published_via: 'quarantine' }, { platform: 'Studio Ads' }, { video_url: null, final_video_url: null }]) w.pessoa({ pagou: PAGOU, ...f, filme })
  const r = await so(w, sim); assert.equal(r.skipped.sem_filme, 5); assert.equal(r.skipped.conta_apagada, 1); assert.equal(r.skipped.conta_trancada, 1); assert.equal(r.skipped.conta_da_casa, 2)
})

caso('os quatro caixas: em dia recebe; encerrada, em atraso, devolvida ou contestada não; caixa mudo espera', async (m) => {
  const w = m({ agora: '2026-12-30T15:00:00Z' }), f = { pagou: PAGOU, filmes: [FILMOU] }, sim = []
  const semStripe = { stripe_subscription_id: null }
  // Stripe
  const naStripe = (estado) => { const id = w.pessoa(f); w.stripe.set(w.banco.t.profiles.at(-1).stripe_subscription_id, estado); return id }
  sim.push(naStripe({})); sim.push(naStripe({ fatura: { amount_paid: 0, payment_intent: null } }))
  sim.push(naStripe({ assinatura: { cancel_at_period_end: true } })) // marcou a saída para o fim do mês: ainda é assinante
  naStripe({ assinatura: { status: 'canceled' } }); naStripe({ assinatura: { status: 'past_due' } }); naStripe({ cobranca: { amount_refunded: 990, refunded: true } }); naStripe({ cobranca: { amount_refunded: 100 } }); naStripe({ cobranca: { disputed: true } })
  const muda = naStripe('fora_do_ar'); naStripe({ fatura: { payment_intent: 'pi_x' } })
  // PayPal
  const noPaypal = (k) => w.pessoa({ ...f, perfil: { ...semStripe, paypal_subscription_id: 'I-' + k }, compra: { metadata: { provider: 'paypal', payment_id: 'sale:S' + k } } })
  const { paymentEventId } = w.carrega('lib/payments/alternative.ts')
  sim.push(noPaypal(1)); noPaypal(2); w.evento(null, 'alternative_payment_reversed', PAGOU, {}, paymentEventId('paypal', 'reversal:sale:S2')); noPaypal(3); w.evento(null, 'alternative_payment_reversed', PAGOU, {}, paymentEventId('paypal', 'reversal:subscription:I-3'))
  // Dodo
  const naDodo = (k, assinatura, pagamento) => { const id = w.pessoa({ ...f, perfil: { ...semStripe, dodo_subscription_id: 'd' + k }, compra: { metadata: { rail: 'dodo', dodo_payment_id: 'p' + k } } }); if (assinatura) w.dodo.set('/subscriptions/d' + k, assinatura); if (pagamento) w.dodo.set('/payments/p' + k, pagamento); return id }
  sim.push(naDodo(1, { status: 'active' }, { refunds: [], disputes: [], refund_status: null })); sim.push(naDodo(2, { status: 'active' }, { refunds: [{ status: 'failed' }], disputes: [] }))
  naDodo(3, { status: 'cancelled' }, { refunds: [], disputes: [] }); naDodo(4, { status: 'active' }, { refunds: [{ status: 'succeeded' }], disputes: [] }); naDodo(5, { status: 'active' }, { refunds: [], disputes: [{}] }); naDodo(6, { status: 'active' }); naDodo(7, { status: 'active' }, { refunds: [], disputes: [], refund_status: 'full' })
  // Apple
  const naApple = (k, o = {}) => { const id = w.pessoa({ ...f, perfil: semStripe, compra: { metadata: { rail: 'apple', renewal: false } } }); w.banco.t.apple_subscriptions.push({ environment: 'Production', original_transaction_id: 'o' + k, user_id: id, status: 'active', expires_at: '2027-01-30T10:00:00Z', grace_until: null, ...o }); return id }
  sim.push(naApple(1)); naApple(2, { status: 'expired' }); naApple(3, { environment: 'Sandbox' }); const voltouDinheiro = naApple(4); w.evento(voltouDinheiro, 'apple_refund', FILMOU, { environment: 'Production' }); const soTeste = naApple(5); w.evento(soTeste, 'apple_refund', FILMOU, { environment: 'Sandbox' }); sim.push(soTeste)
  const r = await so(w, sim); assert.equal(r.skipped.caixa_nao_respondeu, 3); assert.equal(r.skipped.encerrada_ou_devolvida, 12); assert.equal(r.skipped.nao_assina, 2)
  assert.equal(w.carimbos().length, sim.length, 'quem não recebeu ficou sem carimbo')
  w.stripe.clear(); w.relogio.ms += HORA
  const depois = await w.boasVindas(); assert.ok(w.recebeu().includes(w.emailDe(muda)), 'a hora seguinte pergunta de novo: ' + JSON.stringify(depois.body.skipped))
})

caso('filme devolvido tem mensagem própria: espera o próximo filme bom', async (m) => {
  const w = m({ agora: '2026-12-31T15:00:00Z' }), pelaNota = w.pessoa({ pagou: PAGOU, filmes: ['2026-12-20T10:00:00Z'] }), peloCredito = w.pessoa({ pagou: PAGOU })
  const ruim = w.filme(pelaNota, FILMOU); w.banco.t.quality_receipts_2712.push({ video_id: ruim.id, user_id: pelaNota, render_id: ruim.render_id, credits: 10, returned_at: FILMOU })
  const outro = w.filme(peloCredito, FILMOU); w.banco.t.credit_debits.push({ render_id: outro.render_id, user_id: peloCredito, kind: 'film', amount: 10, created_at: FILMOU, refunded_at: FILMOU }, { render_id: 'outro', user_id: peloCredito, kind: 'film', amount: 10, created_at: FILMOU, refunded_at: null })
  assert.equal((await so(w, [])).skipped.filme_devolvido, 2)
  w.filme(pelaNota, '2026-12-31T15:00:00Z'); w.relogio.ms = Date.parse('2026-12-31T17:59:00Z'); await so(w, [], 'o filme bom ainda é novo')
  w.relogio.ms = Date.parse('2026-12-31T18:00:00Z'); await so(w, [pelaNota]); assert.equal(w.carimbos(pelaNota)[0].metadata.situation, 'new_film')
})

caso('de noite no país da pessoa, espera as 8h; país desconhecido não espera', async (m) => {
  const { horaNoPais, noiteNoPais, PAISES_COM_FUSO } = m({ agora: PAGOU }).carrega(FUSO), ms = (s) => Date.parse(s)
  for (const pais of PAISES_COM_FUSO) { assert.match(pais, /^[A-Z]{2}$/); assert.ok(Number.isInteger(horaNoPais(pais, ms(PAGOU))), pais) }
  assert.ok(PAISES_COM_FUSO.length > 100)
  assert.deepEqual(['US', 'BR', 'GB', 'DE', 'IL', 'QA', 'IN', 'JP', 'AU', 'CO', 'us', ' br '].map((p) => horaNoPais(p, ms('2026-12-30T12:00:00Z'))), [7, 9, 12, 13, 14, 15, 17, 21, 23, 7, 7, 9])
  assert.deepEqual(['US', 'GB', 'DE', 'AU'].map((p) => horaNoPais(p, ms('2026-07-01T12:00:00Z'))), [8, 13, 14, 22]) // horário de verão
  assert.deepEqual([null, undefined, '', 'ZZ', 'T1', 'constructor', 7].map((p) => horaNoPais(p, ms(PAGOU))), Array(7).fill(null)); assert.equal(noiteNoPais('ZZ', ms('2026-12-30T03:00:00Z')), false)
  assert.deepEqual(['2026-12-30T00:59:00Z', '2026-12-30T01:00:00Z', '2026-12-30T10:59:59Z', '2026-12-30T11:00:00Z'].map((s) => noiteNoPais('BR', ms(s))), [false, true, true, false]) // 21:59, 22:00, 7:59 e 8:00 em São Paulo
  const w = m({ agora: '2026-12-31T00:11:00Z' }), f = { pagou: PAGOU, filmes: ['2026-12-30T21:00:00Z'] }
  const brasil = w.pessoa({ ...f, perfil: { last_country: 'BR' } }), londres = w.pessoa({ ...f, perfil: { last_country: 'GB' } }), semPais = w.pessoa(f), mudou = w.pessoa({ ...f, perfil: { last_country: 'BR', signup_country: 'GB' } }), soCadastro = w.pessoa({ ...f, perfil: { signup_country: 'GB' } })
  assert.equal((await so(w, [brasil, semPais, mudou], '21h em São Paulo, meia-noite em Londres')).skipped.noite_no_pais, 2)
  w.relogio.ms = ms('2026-12-31T07:11:00Z'); await so(w, [brasil, semPais, mudou], '7h em Londres'); w.relogio.ms = ms('2026-12-31T08:11:00Z'); await so(w, [brasil, semPais, mudou, londres, soCadastro], '8h em Londres')
})

caso('uma vez por pessoa, para sempre: rodada depois de rodada, e duas ao mesmo tempo', async (m) => {
  const w = m({ agora: '2026-12-30T14:00:00Z' }), id = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] }), anotada = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  w.evento(anotada, 'subscriber_welcome_sent', '2026-12-30T12:00:00Z', { by: 'casa' }) // a casa escreveu à mão e anotou
  const [a, b] = await Promise.all([w.boasVindas(), w.boasVindas()])
  assert.equal(a.body.sent + b.body.sent, 1); assert.equal(w.resend.pedidos.length, 1, 'uma chamada só à Resend'); assert.ok([a, b].some((r) => r.body.batch[0]?.outcome === 'already_claimed'), 'as duas rodadas se cruzaram de verdade')
  assert.equal(w.carimbos(id).length, 1)
  for (const quando of ['2026-12-30T15:00:00Z', '2027-02-01T15:00:00Z', '2028-02-01T15:00:00Z']) { w.relogio.ms = Date.parse(quando); w.filme(id, w.relogio.ms - 4 * HORA); await so(w, [id], quando) }
  assert.equal(w.resend.pedidos.length, 1)
})

caso('envio que falha não fica como enviado, e a hora seguinte tenta de novo', async (m) => {
  for (const desfecho of [500, 429, 422, 'lanca']) {
    const w = m({ agora: '2026-12-30T14:00:00Z' }), id = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] }), segundo = w.pessoa({ pagou: PAGOU, filmes: ['2026-12-30T11:00:01Z'] })
    w.resend.responde = ({ chave }) => (chave.includes(id) ? desfecho : 'ok')
    w.relogio.ms += 1000
    const r = await so(w, [segundo], 'um falhou, o outro não paga por isso'); assert.equal(r.failed, 1)
    // Recusa certa solta a reserva. Erro do servidor dela ou tempo esgotado pode ter saído: a reserva fica.
    if (desfecho === 429 || desfecho === 422) assert.equal(w.carimbos(id).length, 0, 'recusa certa: ' + desfecho)
    else { assert.equal(w.carimbos(id).length, 1, 'na dúvida a reserva fica: ' + desfecho); assert.equal(w.carimbos(id)[0].metadata.status, 'claimed') }
    assert.equal(w.banco.t.email_send_log.filter((l) => l.user_id === id && l.ok === false).length, 1)
    w.resend.responde = () => 'ok'; w.relogio.ms += HORA; await so(w, [id, segundo], 'a hora seguinte'); assert.equal(w.carimbos(id)[0].metadata.status, undefined)
  }
})

caso('falha no meio: rodada que morre, resposta que se perde e gravação que não entra nunca viram duas mensagens', async (m) => {
  // a resposta se perdeu depois de a mensagem sair
  const w = m({ agora: '2026-12-30T14:00:00Z' }), id = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  w.resend.responde = () => 'entrega_e_lanca'; await so(w, [id]); assert.equal(w.carimbos(id)[0]?.metadata.status, 'claimed')
  w.resend.responde = () => 'ok'; w.relogio.ms += HORA; await so(w, [id], 'a repetição não sai de novo'); assert.equal(w.resend.pedidos.length, 2); assert.equal(w.carimbos(id)[0].metadata.status, undefined); assert.equal(w.resend.entregues.length, 1)
  // saiu, a resposta se perdeu, e as horas seguintes também não responderam: depois das 23 h ninguém tenta de novo, e o de parado não vai no mesmo dia
  const q = m({ agora: '2027-01-05T12:00:00Z' }), alguem = q.pessoa({ pagou: '2027-01-04T09:00:00Z', filmes: ['2026-12-20T10:00:00Z'] })
  q.resend.responde = () => 'entrega_e_lanca'; await so(q, [alguem]); q.resend.responde = () => 'ok'; await q.parado(); assert.equal(q.resend.entregues.length, 1, 'o de parado espera')
  q.relogio.ms += 25 * HORA; await q.boasVindas(); await q.parado(); assert.equal(q.resend.entregues.length, 1, 'na dúvida, uma mensagem só')
  // saiu, e a linha não fechou
  const x = m({ agora: '2026-12-30T14:00:00Z' }), ele = x.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  x.banco.falha = ({ tabela, acao }) => (tabela === 'events' && acao === 'update' ? {} : null); await so(x, [ele]); assert.equal(x.carimbos(ele)[0].metadata.status, 'claimed')
  x.banco.falha = () => null; x.relogio.ms += 20 * 60_000; await so(x, [ele], 'ainda pode ser uma rodada viva'); assert.equal(x.resend.pedidos.length, 1)
  x.relogio.ms += 40 * 60_000; await so(x, [ele], 'a hora seguinte fecha a linha'); assert.equal(x.carimbos(ele).length, 1); assert.equal(x.carimbos(ele)[0].metadata.status, undefined); assert.equal(x.resend.entregues.length, 1)
  // a rodada morreu entre a reserva e o envio: a seguinte manda, e só uma entre duas
  const y = m({ agora: '2026-12-30T15:30:00Z' }), ela = y.pessoa({ pagou: PAGOU, filmes: [FILMOU] }), { onceId } = y.carrega(EM_DIA)
  y.evento(ela, 'subscriber_welcome_sent', '2026-12-30T14:11:00Z', { plan: 'starter', status: 'claimed', claimed_at: '2026-12-30T14:11:00.000Z' }, onceId('subscriber_welcome_sent', ela))
  const duas = await Promise.all([y.boasVindas(), y.boasVindas()]); assert.equal(duas[0].body.sent + duas[1].body.sent, 1); assert.equal(y.resend.pedidos.length, 1); assert.equal(y.carimbos(ela).length, 1); assert.equal(y.carimbos(ela)[0].metadata.status, undefined)
  // reserva sem desfecho há mais de 23 h: a Resend já esqueceu a chave, e na dúvida ninguém recebe duas
  const z = m({ agora: '2026-12-31T14:00:00Z' }), velha = z.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); z.evento(velha, 'subscriber_welcome_sent', '2026-12-30T14:11:00Z', { status: 'claimed', claimed_at: '2026-12-30T14:11:00.000Z' }); await so(z, [])
  // sem conseguir reservar, nada sai
  const v = m({ agora: '2026-12-30T14:00:00Z' }); v.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); v.banco.falha = ({ tabela, acao, dados }) => (tabela === 'events' && acao === 'insert' && dados.name === 'subscriber_welcome_sent' ? { code: '57014' } : null)
  assert.equal((await so(v, [])).failed, 1); assert.equal(v.resend.pedidos.length, 0)
})

caso('leitura que falha derruba a rodada antes de qualquer envio', async (m) => {
  { const w = m({ agora: '2026-12-30T14:00:00Z' }); w.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); w.banco.auth = { admin: { getUserById: async () => ({ data: { user: null }, error: { status: 503 } }) } }
    const r = await w.boasVindas(); assert.equal(r.status, 500, 'cadastro fora do ar'); assert.equal(w.resend.pedidos.length, 0) }
  for (const alvo of ['events', 'profiles', 'videos', 'quality_receipts_2712', 'credit_debits', 'apple_subscriptions']) {
    const w = m({ agora: '2026-12-30T14:00:00Z' }); w.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); w.banco.falha = ({ tabela, acao }) => (tabela === alvo && acao === 'select' ? {} : null)
    const r = await w.boasVindas(); assert.equal(r.status, 500, alvo); assert.equal(w.resend.pedidos.length, 0); assert.equal(w.banco.escritas.length, 0)
  }
})

caso('no máximo 20 por rodada, os que esperam há mais tempo primeiro, com a pausa de 700 ms', async (m) => {
  const w = m({ agora: '2026-12-30T15:00:00Z' }), ids = Array.from({ length: 23 }, (_, i) => w.pessoa({ pagou: PAGOU, filmes: [Date.parse(FILMOU) + (23 - i) * 60_000] }))
  const r = await so(w, ids.slice(3)); assert.equal(r.sent, 20); assert.equal(r.remaining, 3); assert.deepEqual(new Set(w.pausas), new Set([700])); assert.equal(w.pausas.length, 20)
  assert.deepEqual(w.resend.entregues.map((e) => e.to[0]), ids.slice(3).reverse().map(w.emailDe))
  w.relogio.ms += HORA; await so(w, ids, 'a rodada seguinte'); const cinco = m({ agora: '2026-12-30T15:00:00Z' }); for (let i = 0; i < 9; i++) cinco.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  assert.equal((await cinco.boasVindas('?confirm=SEND&limit=5')).body.sent, 5); assert.equal((await cinco.boasVindas('?confirm=SEND&limit=500')).body.sent, 4)
})

caso('mais de 1.000 linhas: a pessoa que está no fim da lista é encontrada, e quem já recebeu não recebe de novo', async (m) => {
  const w = m({ agora: '2026-12-31T15:00:00Z' }), ids = []
  for (let i = 0; i < 1300; i++) { const id = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); ids.push(id); w.evento(id, 'subscriber_welcome_sent', '2026-12-30T15:00:00Z', { plan: 'starter' }) }
  const nova = w.pessoa({ pagou: '2026-12-31T10:00:00Z' }); for (let i = 0; i < 1100; i++) w.filme(nova, Date.parse('2026-12-31T14:00:00Z') + i * 1000) // muitos filmes: o primeiro só aparece lendo todos em ordem
  w.banco.t.videos.at(-1).created_at = '2026-12-31T11:00:00.000Z'
  w.banco.t.events.reverse(); assert.equal((await so(w, [nova])).skipped.ja_recebeu, 1300)
}, true)

caso('sem confirm=SEND é só leitura; sem o segredo ninguém entra; a resposta não traz endereço', async (m) => {
  const w = m({ agora: '2026-12-30T15:00:00Z' }), id = w.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  for (const q of ['', '?confirm=send', '?confirm=1', '?dry=1']) { const r = await w.boasVindas(q); assert.equal(r.body.mode, 'DRY_RUN'); assert.deepEqual(r.body.next_batch, [{ user: id.slice(0, 8), plan: 'starter', situation: 'new_film', days: 0, outcome: 'would_send' }]) }
  assert.equal(w.banco.escritas.length, 0); assert.equal(w.resend.pedidos.length, 0)
  for (const errado of [null, 'outro', '']) assert.equal((await w.boasVindas('?confirm=SEND', errado)).status, 403)
  const semSegredo = m({ agora: '2026-12-30T15:00:00Z', env: { CRON_SECRET: undefined } }); semSegredo.pessoa({ pagou: PAGOU, filmes: [FILMOU] })
  for (const s of ['segredo-do-cron', 'undefined', null]) assert.equal((await semSegredo.boasVindas('?confirm=SEND', s)).status, 403)
  const estranho = m({ agora: '2026-12-30T15:00:00Z', sessao: { email: 'alguem@exemplo.test' } }); estranho.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); assert.equal((await estranho.boasVindas('?confirm=SEND', null)).status, 403); assert.equal(estranho.resend.pedidos.length + semSegredo.resend.pedidos.length, 0)
  const r = await w.boasVindas(), email = w.emailDe(id); assert.ok(!JSON.stringify(r.body).includes(email) && !JSON.stringify(r.body).includes(id)); assert.ok(!JSON.stringify(w.banco.t.events).includes(email), 'nenhum evento guarda o endereço')
  assert.deepEqual(Object.keys(w.carimbos(id)[0].metadata).sort(), ['days_since_payment', 'plan', 'situation']); assert.equal((await m({ agora: '2026-12-30T15:00:00Z', env: { RESEND_API_KEY: '' } }).boasVindas()).status, 503)
})

caso('as duas mensagens nunca no mesmo dia: 72 h sem o de parado depois desta, 24 h sem esta depois do de parado', async (m) => {
  const w = m({ agora: '2027-01-05T14:00:00Z' }), id = w.pessoa({ pagou: '2027-01-04T09:00:00Z', filmes: ['2026-12-20T10:00:00Z'] })
  const antes = w.evento(id, 'subscriber_idle_sent', '2027-01-04T14:40:00Z'); assert.equal((await so(w, [])).skipped.recebeu_o_parado_hoje, 1)
  w.relogio.ms = Date.parse('2027-01-05T14:41:00Z'); await so(w, [id]); w.banco.t.events = w.banco.t.events.filter((e) => e !== antes) // sem ele, só as 72 h seguram o e-mail de parado
  const p = async (quando) => { w.relogio.ms = Date.parse(quando); w.banco.t.email_send_log = []; const n = w.resend.entregues.length; const r = await w.parado(); assert.equal(r.status, 200); return w.resend.entregues.length - n }
  assert.equal(await p('2027-01-07T14:40:00Z'), 0, '48 h depois'); assert.equal(await p('2027-01-08T14:40:00Z'), 0, '71 h e 59 min depois'); assert.equal(await p('2027-01-09T14:40:00Z'), 1, 'no quarto dia volta ao normal')
})

caso('a agenda, a lista de carimbos e as peças que as outras rotas leem', async (m) => {
  const crons = JSON.parse(readFileSync('vercel.json', 'utf8')).crons, meu = crons.filter((c) => c.path.startsWith('/api/cron/send-subscriber-welcome'))
  assert.equal(meu.length, 1); assert.equal(meu[0].path, '/api/cron/send-subscriber-welcome?confirm=SEND'); assert.match(meu[0].schedule, /^\d{1,2} \* \* \* \*$/, 'de hora em hora')
  const w = m({ agora: PAGOU }); assert.ok(w.carrega('lib/lifecycle/emailEvents.ts').LIFECYCLE_EMAIL_EVENT_NAMES.includes(w.carrega(REGRA).WELCOME_STAMP))
  const rota = w.carrega(BOAS_VINDAS); assert.equal(rota.dynamic, 'force-dynamic'); assert.equal(rota.fetchCache, 'force-no-store')
  // o mesmo carimbo segura as outras cartas da casa por 24 h
  const s = m({ agora: '2026-12-30T14:00:00Z' }), id = s.pessoa({ pagou: PAGOU, filmes: [FILMOU] }); await s.boasVindas(); s.banco.t.email_send_log = []; const sup = await s.carrega('lib/lifecycle/suppression.ts').loadLifecycleSuppression(s.banco, [id]); assert.equal(sup.isSuppressed(id), true); assert.equal(sup.degraded, false)
})

// ══ parte 0 ═════════════════════════════════════════════════════════════════════════════════════════════════════════
caso('assinante parado: sem novidade velha, sem promessa de minutos, sem travessão, e o resto da carta de pé', async (m) => {
  const w = m({ agora: '2026-12-30T14:40:00Z' }); w.pessoa({ filmes: [], perfil: { plan: 'basic', video_credits: 150 } }); const comFilme = w.pessoa({ filmes: ['2026-12-20T10:00:00Z'], filme: { title: 'HOOK: The lighthouse keeper\nline two' }, perfil: { video_credits: 35 } })
  const r = await w.parado(); assert.equal(r.body.sent, 2); const nunca = w.resend.pedidos[0].corpo, dele = w.resend.pedidos[1].corpo
  for (const e of [nunca, dele]) for (const corpo of [e.text.split('\n\n—\n')[0], e.html.split('<div style="max-width:560px')[0], e.subject]) {
    assert.doesNotMatch(corpo, /what changed|lyria|minimax|kling|nano banana|voice model|soundtrack|image studio|\bminutes?\b|—|–/i); assert.doesNotMatch(corpo, /undefined|NaN|null/)
  }
  assert.match(nunca.text, /So here are three you can start with one click:\n\n1\. /); assert.match(nunca.html, /So here are three you can start with one click:<\/p>\n  <ol/); assert.match(nunca.text, /you haven't made a video yet, and you have 150 credits/)
  assert.match(dele.text, /your last video was 10 days ago, and you have 35 credits sitting unused\. That's 1 full AI film, or 3 short 15-second ones\./); assert.match(dele.text, /1\. Part 2 of "The lighthouse keeper"\n/)
  assert.match(dele.text, /hit reply and tell me\. It lands with me, not a bot\.\n\nJoseph\nusekineo\.com/); assert.match(dele.html, /hit reply and tell me\. It lands with me, not a bot\.<\/p>/); assert.match(dele.text, /Unsubscribe: https/); assert.match(dele.headers['List-Unsubscribe'], new RegExp(comFilme))
})

caso('assinante parado: os três links abrem a tela de filme de hoje, na duração que o saldo paga', async (m) => {
  const { creditCostForDuration } = m({ agora: PAGOU }).carrega('lib/credits/engineCost.ts')
  const esperado = { 10: 15, 17: 15, 18: 30, 21: 35, 26: 35, 27: 45, 34: 45, 35: 60, 400: 60 }
  for (const [credito, segundos] of Object.entries(esperado)) {
    const w = m({ agora: '2026-12-30T14:40:00Z' }); w.pessoa({ filmes: ['2026-12-20T10:00:00Z'], perfil: { video_credits: Number(credito) } }); await w.parado()
    const e = w.resend.pedidos[0].corpo, noTexto = e.text.match(/https:\/\/www\.usekineo\.com\/[^\s]+/g).filter((u) => u.includes('utm_campaign')), noHtml = [...e.html.matchAll(/<li[^>]*><a href="([^"]+)"/g)].map((x) => x[1])
    assert.equal(noTexto.length, 3); assert.deepEqual(noHtml, noTexto)
    const { filmParamsSupported } = w.carrega('lib/create/entry.ts')
    for (const u of noTexto.map((x) => new URL(x))) {
      const q = Object.fromEntries(u.searchParams); assert.equal(u.pathname, '/create/film'); assert.equal(filmParamsSupported(q, { arrival: true }), true, 'a tela nova aceita o link inteiro, sem desviar para a antiga: ' + u)
      assert.equal(Number(q.duration), segundos, credito + ' créditos'); assert.ok(creditCostForDuration('cinematic_ai', true, Number(q.duration)) <= Number(credito)); assert.equal(q.utm_campaign, 'subscriber_idle'); assert.equal(q.utm_medium, 'email'); assert.equal(q.utm_source, 'lifecycle'); assert.ok(q.prompt.length > 20)
    }
  }
})

caso('assinante parado: recebe quem paga o filme mais curto da própria conta, na regra de crédito dela', async (m) => {
  const frase = (w) => w.resend.pedidos.map((p) => [Number(/you have (\d+) credits/.exec(p.corpo.text)[1]), /sitting unused\. (.+)/.exec(p.corpo.text)[1]])
  const w = m({ agora: '2026-12-30T14:40:00Z' }); for (const c of [0, 9, 10, 20, 34, 35, null]) w.pessoa({ filmes: ['2026-12-20T10:00:00Z'], perfil: { video_credits: c } })
  await w.parado(); assert.deepEqual(frase(w), [[35, "That's 1 full AI film, or 3 short 15-second ones."], [34, "That's 3 short 15-second films."], [20, "That's 2 short 15-second films."], [10, "That's 1 short 15-second film."]])
  // depois da virada, a conta por segundo precisa de 15; a que já assinava continua em 10
  const d = m({ agora: '2027-01-10T14:40:00Z' }); for (const [c, credit_rule] of [[14, 'segundo'], [15, 'segundo'], [60, 'segundo'], [10, null], [9, null]]) d.pessoa({ filmes: ['2026-12-20T10:00:00Z'], perfil: { video_credits: c, credit_rule } })
  await d.parado(); assert.deepEqual(frase(d), [[60, "That's 1 full AI film, or 4 short 15-second ones."], [15, "That's 1 short 15-second film."], [10, "That's 1 short 15-second film."]])
  assert.deepEqual(d.resend.pedidos.map((p) => new URL(/https:\S+create\S+/.exec(p.corpo.text)[0]).searchParams.get('duration')), ['60', '15', '15'])
})

caso('assinante parado: quem recebe não mudou no resto (3 dias, atividade, 30 dias, casa, lista, mais de 1.000 contas)', async (m) => {
  const w = m({ agora: '2026-12-30T14:40:00Z' }), velho = '2026-12-20T10:00:00Z'
  for (let i = 0; i < (m.grande ? 1200 : 3); i++) w.pessoa({ perfil: { email_opted_out: true } })
  const sim = [w.pessoa({ filmes: [velho] }), w.pessoa({ filmes: ['2026-12-27T14:40:00Z'] }), w.pessoa({})]
  w.pessoa({ filmes: ['2026-12-27T14:41:00Z'] }); const ativo = w.pessoa({ filmes: [velho] }); w.evento(ativo, 'page_view', '2026-12-29T14:41:00Z'); const avisado = w.pessoa({ filmes: [velho] }); w.evento(avisado, 'subscriber_idle_sent', '2026-12-01T14:41:00Z')
  w.pessoa({ filmes: [velho], perfil: { email: 'joseph+x@exemplo.test' } }); w.pessoa({ filmes: [velho], perfil: { plan: 'free' } }); w.pessoa({ filmes: [velho], perfil: { stripe_subscription_id: null } }); w.pessoa({ filmes: [velho], perfil: { has_paid: false } })
  const seco = await w.parado('?limit=20'); assert.equal(seco.body.mode, 'DRY_RUN'); assert.equal(seco.body.targets, 3); assert.equal(w.banco.escritas.length, 0)
  const r = await w.parado(); assert.equal(r.body.sent, 3); assert.deepEqual(w.recebeu(), sim.map(w.emailDe).sort()); assert.equal((await w.parado('?confirm=SEND', null)).status, 403)
})

/** `grande` = também os casos de mais de 1.000 linhas (a bateria limpa e as contraprovas marcadas com eles). */
async function bateria(troca, grande) {
  const m = Object.assign((o) => mundo({ ...o, troca }), { grande })
  for (const [nome, fn, soGrande] of casos) { if (soGrande && !grande) continue; try { await fn(m) } catch (e) { e.caso = nome; throw e } }
}

const CONTRAPROVAS = [
  // parte 1
  ['uma palavra do texto muda', REGRA, 'Thank you for joining us.', 'Thanks for joining us.'],
  ['o assunto ganha um ponto', REGRA, "WELCOME_SUBJECT = 'How was your first film?'", "WELCOME_SUBJECT = 'How was your first film'"],
  ['espera 2 h em vez de 3', REGRA, 'WELCOME_AFTER_FILM_MS = 3 * HORA', 'WELCOME_AFTER_FILM_MS = 2 * HORA'],
  ['conta do último filme, não do primeiro', REGRA, '.sort((a, b) => a - b)[0]', '.sort((a, b) => b - a)[0]'],
  ['o filme de antes de pagar vale como novo', REGRA, 'f.filmsMs.filter((t) => t >= pagou)', 'f.filmsMs.filter((t) => t >= 0)'],
  ['manda para quem nunca filmou', REGRA, "if (!f.filmsMs.some((t) => t < pagou)) return espera('sem_filme')", ''],
  ['não espera as 24 h sem filme', REGRA, 'WELCOME_NO_NEW_FILM_MS = 24 * HORA', 'WELCOME_NO_NEW_FILM_MS = 1 * HORA'],
  ['assinante de antes do corte recebe', REGRA, '|| pagou < WELCOME_SINCE_MS', ''],
  ['sai de madrugada', REGRA, "if (noiteNoPais(f.country, f.nowMs)) return espera('noite_no_pais')", ''],
  ['a noite acaba às 7h', FUSO, 'NOITE_ACABA = 8', 'NOITE_ACABA = 7'],
  ['país desconhecido espera para sempre', FUSO, 'return hora !== null && (', 'return hora === null || ('],
  ['no mesmo dia do e-mail de parado', REGRA, "return espera('recebeu_o_parado_hoje')", 'void 0'],
  ['filme devolvido vale como filme bom', BOAS_VINDAS, 'devolvidos.has(f.id) || ', ''],
  ['crédito devolvido vale como filme bom', BOAS_VINDAS, ' || (f.render_id !== null && estornados.has(f.render_id))', ''],
  ['tempo esgotado solta a reserva', BOAS_VINDAS, "/^resend_4\\d\\d$/.test(desfecho) && !/^resend_4(?:08|09)$/.test(desfecho)", 'true'],
  ['cadastro fora do ar deixa passar', BOAS_VINDAS, 'agora, true)', 'agora, false)'],
  ['quem saiu da lista recebe', EM_DIA, "if (p.email_opted_out === true) return 'saiu_da_lista'", ''],
  ['conta da casa recebe', EM_DIA, "if (isInternalEmail(p.email)) return 'conta_da_casa'", ''],
  ['teste de um dólar vale como assinante', EM_DIA, '!isPayingPlan(p.plan) || ', ''],
  ['cortesia vale como assinante', EM_DIA, "p.is_pro !== true || ", ''],
  ['pacote avulso vale como assinatura', EM_DIA, "m.checkout_mode !== 'payment' && !m.pack && m.kind !== 'dfy' && ", ''],
  ['renovação antiga vale como compra nova', EM_DIA, 'isSubscriptionPurchase(e) && !ehRenovacao(e)', 'isSubscriptionPurchase(e)'],
  ['quem voltou a assinar vale como novo', EM_DIA, 'Date.parse(a.created_at) - Date.parse(b.created_at)', 'Date.parse(b.created_at) - Date.parse(a.created_at)'],
  ['a devolução da Stripe não é vista', EM_DIA, "volta === null ? 'em_dia' : volta === 'nao_sei' ? 'sem_ler' : 'devolvida'", "'em_dia'"],
  ['a cobrança não vem na resposta da Stripe', EM_DIA, "['latest_invoice.payment_intent.latest_charge']", "['latest_invoice']"],
  ['cobrança em atraso vale como em dia', EM_DIA, "if (!stripeSubscriptionIsCurrent(sub.status)) return 'parada'", "if (sub.status === 'canceled') return 'parada'"],
  ['caixa mudo vale como sim', EM_DIA, ".catch((): RailState => 'sem_ler')", ".catch((): RailState => 'em_dia')"],
  ['a devolução do PayPal não é vista', EM_DIA, "? 'devolvida' : 'em_dia'\n}", "? 'em_dia' : 'em_dia'\n}"],
  ['a devolução da Dodo não é vista', EM_DIA, 'p.refund_status || voltou || ', ''],
  ['a devolução da Apple não é vista', EM_DIA, "apple.refunded ? 'devolvida' : 'em_dia'", "'em_dia'"],
  ['compra de teste da Apple vale', EM_DIA, ".eq('environment', 'Production')", ''],
  ['envia sem reservar', BOAS_VINDAS, "return !error ? { id, claimedAt } : error.code === '23505' ? 'de_outra' : 'falhou'", 'return { id, claimedAt }'],
  ['a reserva não tem id fixo', BOAS_VINDAS, 'const id = onceId(STAMP, a.p.id)', 'const id = onceId(STAMP, a.p.id + Math.random())'],
  ['a falha fica como enviada', BOAS_VINDAS, "await admin.from('events').delete().eq('id', reserva.id).eq('metadata->>claimed_at', reserva.claimedAt)", 'void 0'],
  ['sem chave de idempotência fixa', BOAS_VINDAS, '`${CAMPAIGN}/${p.id}`', '`${CAMPAIGN}/${p.id}/${Date.now()}`'],
  ['a reserva morta nunca é retomada', REGRA, "? 'retomar' : 'fechado'", "? 'fechado' : 'fechado'"],
  ['retoma uma rodada que ainda está viva', REGRA, 'WELCOME_CLAIM_STALE_MS = 30 * 60_000', 'WELCOME_CLAIM_STALE_MS = 60_000'],
  ['retoma depois de a Resend esquecer a chave', REGRA, 'WELCOME_CLAIM_RESUME_MS = 23 * HORA', 'WELCOME_CLAIM_RESUME_MS = 99 * HORA'],
  ['duas rodadas retomam a mesma reserva', BOAS_VINDAS, ".eq('metadata->>claimed_at', String(a.stamp.metadata?.claimed_at))", ''],
  ['passa de 20 por rodada', REGRA, 'WELCOME_MAX_PER_RUN = 20', 'WELCOME_MAX_PER_RUN = 50'],
  ['sem pausa entre envios', BOAS_VINDAS, 'const PAUSE_MS = 700', 'const PAUSE_MS = 0'],
  ['envia sem confirm=SEND', BOAS_VINDAS, "const envia = req.nextUrl.searchParams.get('confirm') === 'SEND'", 'const envia = true'],
  ['o ensaio grava a corrida', BOAS_VINDAS, "  if (!envia) return NextResponse.json({ mode: 'DRY_RUN'", "  if (!envia) await registrarCorrida(admin, corridaAbortada(CAMPAIGN, 'DRY_RUN', 'erro'))\n  if (!envia) return NextResponse.json({ mode: 'DRY_RUN'"],
  ['sem o segredo, o cron entra', BOAS_VINDAS, 'if (!cronSecret) return false', 'if (!cronSecret) return true'],
  ['o evento guarda o endereço', BOAS_VINDAS, 'situation: a.situation }\n    const reserva', 'situation: a.situation, to: a.p.email }\n    const reserva'],
  ['só as primeiras 1.000 linhas', 'lib/supabase/readAll.ts', 'if (data.length < POSTGREST_PAGE_SIZE) return', 'if (data.length <= POSTGREST_PAGE_SIZE) return', 'grande'],
  ['conta trancada recebe', BOAS_VINDAS, 'alvos.filter((a) => !trancadas.has(a.p.id))', 'alvos.filter(() => true)'],
  ['um rodapé entra no corpo', BOAS_VINDAS, 'text: WELCOME_TEXT,', "text: WELCOME_TEXT + '\\n\\nUnsubscribe: https://www.usekineo.com',"],
  ['sai sem o cabeçalho de descadastro', BOAS_VINDAS, ', headers: unsubscribeHeaders(p.id) })', ' })'],
  // parte 0
  ['a novidade velha volta', TEXTO, "If something got in your way last time (a render that failed, a result you didn't like, anything), hit reply and tell me. It lands with me, not a bot.\n\nJoseph", "What changed since you were last here: a new voice model.\n\nIf something got in your way last time (a render that failed, a result you didn't like, anything), hit reply and tell me. It lands with me, not a bot.\n\nJoseph"],
  ['a promessa de minutos volta só no HTML', TEXTO, 'you can start with one click:</p>', 'you can start with one click, ready in about 3 minutes:</p>'],
  ['o link volta à tela antiga', TEXTO, '`${APP}/create/film?${q.toString()}`', '`${APP}/studio?${q.toString()}`'],
  ['o link pede sempre 60 s', TEXTO, 'const duration = duracaoQueCabe(t.credits, t.regra)', 'const duration = 60'],
  ['o corte volta ao filme de 60 s', PARADO, 's.credits >= menorFilme(lerRegra(s.id))', 's.credits >= 35'],
  ['o corte ignora a regra da conta', PARADO, 'menorFilme(lerRegra(s.id))', "menorFilme('filme')"],
  ['recebe quem não paga filme nenhum', PARADO, 's.credits >= menorFilme(lerRegra(s.id))', 's.credits > 0'],
  ['o de parado sai 1 dia depois da de boas-vindas', REGRA, 'WELCOME_QUIET_HOURS = 72', 'WELCOME_QUIET_HOURS = 24'],
  ['o de parado não olha a de boas-vindas', PARADO, ' && !boasVindas.has(s.id)', ''],
]

const inicio = Date.now()
await bateria(null, true)
console.log(`PASS ${casos.length} casos, com as rotas de verdade`)
let sobreviveram = 0
for (const troca of CONTRAPROVAS) {
  let acusou = null
  try { await bateria(troca, troca[4] === 'grande') } catch (e) { acusou = e; if (/sem âncora única/.test(e.message)) throw e }
  if (!acusou) { sobreviveram++; console.log('SOBREVIVEU: ' + troca[0]) } else if (process.env.MOSTRA) console.log(`pego: ${troca[0]}  ←  ${acusou.caso}: ${String(acusou.message).split('\n')[0].slice(0, 110)}`)
}
console.log(`contraprovas: ${CONTRAPROVAS.length - sobreviveram}/${CONTRAPROVAS.length} pegas · ${Math.round((Date.now() - inicio) / 100) / 10} s`)
if (sobreviveram) process.exit(1)
console.log('OK')
