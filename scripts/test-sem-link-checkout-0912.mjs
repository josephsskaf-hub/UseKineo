#!/usr/bin/env node
// ═══ GUARDIÃO — KINEO-SEM-LINK-CHECKOUT-0912 (o Link da Stripe não intercepta mais o caixa) ═════════════════════════════
//
// O que ele protege:
//   A. todo `stripe.checkout.sessions.create` do cliente único (lib/stripe.ts) sai com wallet_options[link][display]=never,
//      provado com o SDK REAL da Stripe (serialização de verdade) e um HttpClient falso que só grava o pedido — sem rede;
//   B. nenhum outro meio é tocado: o pedido não ganha payment_method_types, allowed/excluded_payment_method_types nem
//      payment_method_configuration (Pix/Boleto em BRL, UPI, carteiras seguem vindo do painel) e os demais campos
//      (mode, moeda, customer, metadata) chegam iguais;
//   C. a chave de idempotência ganha o sufixo :sem-link-0912 (chave antiga ≤ 24 h não colide) e nunca passa de 255;
//   D. se a Stripe recusar wallet_options, a sessão sai na hora SEM ele, com a chave e os parâmetros de antes (nunca pior
//      que hoje); outro erro (ex.: "cannot combine currencies", que a rota usa para refazer o cliente) volta intacto;
//   E. quem já passa wallet_options decide; instalar duas vezes não empilha sufixo;
//   F. lib/stripe.ts instala o embrulho no cliente; não existe outro `new Stripe(` em app/ ou lib/ (ninguém escapa);
//   G. 'link' não volta por outro caminho: nenhum checkout do repo manda `payment_method_types`/`allowed_payment_method_types`
//      com 'link' nem `wallet_options` com display 'auto'.
// No fim, mutantes em memória provam que cada trava morde.
//
// Rodar: node scripts/test-sem-link-checkout-0912.mjs   (offline: sem rede, sem banco, sem custo)
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { createHash } from 'node:crypto'
import Stripe from 'stripe'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const raiz = process.cwd()
const lf = (s) => s.replace(/\r\n/g, '\n')
const ler = (rel) => lf(readFileSync(join(raiz, rel), 'utf8'))
const HELPER = 'lib/stripe/checkoutSemLink.ts'
const CLIENTE = 'lib/stripe.ts'
const sha = (s) => createHash('sha256').update(s).digest('hex')

// ── HttpClient falso para o SDK real ─────────────────────────────────────────────────────────────────────────────────
class Resposta extends Stripe.HttpClientResponse {
  constructor(status, corpo) { super(status, { 'request-id': 'req_teste' }); this.corpo = corpo }
  getRawResponse() { return {} }
  toStream() { throw new Error('stream não usado') }
  toJSON() { return Promise.resolve(this.corpo) }
}
class ClienteFalso extends Stripe.HttpClient {
  constructor(roteiro) { super(); this.roteiro = roteiro; this.pedidos = [] }
  getClientName() { return 'falso' }
  makeRequest(host, port, path, method, headers, requestData) {
    const corpo = new URLSearchParams(requestData || '')
    this.pedidos.push({ path, method, headers, corpo })
    const r = this.roteiro(corpo, this.pedidos.length)
    return Promise.resolve(new Resposta(r.status, r.corpo))
  }
}
const ok200 = () => ({ status: 200, corpo: { id: 'cs_test_ok', object: 'checkout.session', url: 'https://checkout.stripe.com/c/pay/cs_test_ok' } })
const recusaWallet = (corpo) => corpo.has('wallet_options[link][display]')
  ? { status: 400, corpo: { error: { type: 'invalid_request_error', message: 'Received unknown parameter: wallet_options', param: 'wallet_options' } } }
  : ok200()
const recusaMoeda = () => ({ status: 400, corpo: { error: { type: 'invalid_request_error', message: 'You cannot combine currencies on a single customer.' } } })

const PARAMS_BRL = () => ({
  mode: 'subscription',
  customer: 'cus_teste',
  line_items: [{ quantity: 1, price_data: { currency: 'brl', unit_amount: 4900, recurring: { interval: 'month' }, product_data: { name: 'Starter' } } }],
  success_url: 'https://www.usekineo.com/ok',
  cancel_url: 'https://www.usekineo.com/pricing',
  metadata: { tier: 'starter', settlement_currency: 'brl' },
})

function arquivosTs(dir) {
  const out = []
  for (const nome of readdirSync(join(raiz, dir))) {
    const rel = `${dir}/${nome}`
    const st = statSync(join(raiz, rel))
    if (st.isDirectory()) { if (nome !== 'node_modules') out.push(...arquivosTs(rel)) }
    else if (/\.tsx?$/.test(nome)) out.push(rel)
  }
  return out
}
const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`])\/\/.*$/, '$1')).join('\n')

// ── a suíte (recebe um transformador de fonte para os mutantes) ─────────────────────────────────────────────────────
async function suite(transform = null, extraFontes = {}) {
  let ok = 0
  const falhas = []
  const check = (nome, cond) => { if (cond === true) ok++; else falhas.push(nome) }
  const fonte = (rel, txt) => (transform ? transform(rel, txt) : txt)
  const load = createOfflineLoader({ source: transform ?? undefined })
  const H = load(HELPER)

  async function mundo(roteiro, avisos = []) {
    const http = new ClienteFalso(roteiro)
    const s = new Stripe('sk_test_offline', { apiVersion: '2024-06-20', httpClient: http, maxNetworkRetries: 0, telemetry: false })
    H.instalarCheckoutSemLink(s.checkout.sessions, sha, (m) => avisos.push(m))
    return { s, http, avisos }
  }

  // A + B + C — caminho feliz
  {
    const { s, http } = await mundo(ok200)
    const params = PARAMS_BRL()
    const antes = JSON.stringify(params)
    const sess = await s.checkout.sessions.create(params, { idempotencyKey: 'kineo-sub-v6:abc' })
    const p = http.pedidos[0]
    check('A1 um pedido só', http.pedidos.length === 1)
    check('A2 POST /v1/checkout/sessions', p?.method === 'POST' && p?.path === '/v1/checkout/sessions')
    check('A3 wallet_options[link][display]=never', p?.corpo.get('wallet_options[link][display]') === 'never')
    check('A4 sessão devolvida', sess?.id === 'cs_test_ok')
    check('B1 sem payment_method_types', ![...(p?.corpo.keys() ?? [])].some((k) => k.startsWith('payment_method_types')))
    check('B2 sem allowed/excluded/configuration', ![...(p?.corpo.keys() ?? [])].some((k) => /^(allowed_payment_method_types|excluded_payment_method_types|payment_method_configuration)/.test(k)))
    check('B3 campos iguais', p?.corpo.get('mode') === 'subscription' && p?.corpo.get('customer') === 'cus_teste'
      && p?.corpo.get('line_items[0][price_data][currency]') === 'brl' && p?.corpo.get('metadata[settlement_currency]') === 'brl')
    check('B4 nenhum outro campo novo', [...(p?.corpo.keys() ?? [])].filter((k) => k.startsWith('wallet_options')).length === 1)
    check('B5 params do chamador não mutados', JSON.stringify(params) === antes)
    const chave = p?.headers['Idempotency-Key'] ?? p?.headers['idempotency-key']
    check('C1 sufixo na chave', chave === 'kineo-sub-v6:abc:sem-link-0912')
  }
  // C2 — chave longa vira hash ≤ 255
  {
    const { s, http } = await mundo(ok200)
    await s.checkout.sessions.create(PARAMS_BRL(), { idempotencyKey: 'k'.repeat(250) })
    const chave = http.pedidos[0]?.headers['Idempotency-Key']
    check('C2 chave ≤ 255', typeof chave === 'string' && chave.length <= 255 && chave.startsWith('kineo-sl:'))
  }
  // C3 — sem idempotencyKey segue sem
  {
    const { s, http } = await mundo(ok200)
    await s.checkout.sessions.create(PARAMS_BRL())
    check('C3 sem chave continua sem chave', http.pedidos[0]?.headers['Idempotency-Key'] === undefined && http.pedidos[0]?.corpo.get('wallet_options[link][display]') === 'never')
  }
  // D — Stripe recusa wallet_options → refaz sem ele, chave original
  {
    const { s, http, avisos } = await mundo(recusaWallet)
    let sess = null, erro = null
    try { sess = await s.checkout.sessions.create(PARAMS_BRL(), { idempotencyKey: 'kineo-sub-v6:def' }) } catch (e) { erro = e }
    check('D1 sessão sai mesmo com recusa', !erro && sess?.id === 'cs_test_ok')
    check('D2 dois pedidos', http.pedidos.length === 2)
    check('D3 2º pedido sem wallet_options', http.pedidos[1] && !http.pedidos[1].corpo.has('wallet_options[link][display]'))
    check('D4 2º pedido com a chave de antes', http.pedidos[1]?.headers['Idempotency-Key'] === 'kineo-sub-v6:def')
    check('D5 aviso no log', avisos.length === 1)
  }
  // D6 — outro erro volta intacto (a rota depende da mensagem "cannot combine currencies")
  {
    const { s, http } = await mundo(recusaMoeda)
    let erro = null
    try { await s.checkout.sessions.create(PARAMS_BRL(), { idempotencyKey: 'x' }) } catch (e) { erro = e }
    check('D6 erro de moeda volta intacto', erro?.type === 'StripeInvalidRequestError' && /cannot combine currencies/.test(erro?.message) && http.pedidos.length === 1)
  }
  // E — escolha explícita do chamador e instalação dupla
  {
    const { s, http } = await mundo(ok200)
    await s.checkout.sessions.create({ ...PARAMS_BRL(), wallet_options: { link: { display: 'auto' } } }, { idempotencyKey: 'y' })
    check('E1 chamador decide', http.pedidos[0]?.corpo.get('wallet_options[link][display]') === 'auto')
    H.instalarCheckoutSemLink(s.checkout.sessions, sha)
    await s.checkout.sessions.create(PARAMS_BRL(), { idempotencyKey: 'z' })
    check('E2 instalar 2× não empilha sufixo', http.pedidos[1]?.headers['Idempotency-Key'] === 'z:sem-link-0912')
  }
  // F — lib/stripe.ts instala no cliente único
  {
    const chamadas = []
    class StripeFalsa { constructor() { this.checkout = { sessions: { create: async (p, o) => { chamadas.push({ p, o }); return { id: 'cs_x' } } } } } }
    const loadC = createOfflineLoader({ source: transform ?? undefined, mocks: { stripe: { __esModule: true, default: StripeFalsa } } })
    let cli = null
    try { cli = loadC(CLIENTE) } catch { cli = null }
    try { await cli?.stripe?.checkout?.sessions?.create(PARAMS_BRL(), { idempotencyKey: 'w' }) } catch { /* conta como falha abaixo */ }
    check('F1 lib/stripe.ts esconde o Link', chamadas[0]?.p?.wallet_options?.link?.display === 'never')
    check('F2 lib/stripe.ts põe o sufixo', chamadas[0]?.o?.idempotencyKey === 'w:sem-link-0912')
    const outros = [...arquivosTs('app'), ...arquivosTs('lib')].filter((rel) => rel !== CLIENTE && /new Stripe\(/.test(semComentarios(fonte(rel, ler(rel)))))
    check(`F3 nenhum outro new Stripe( em app/lib (${outros.join(', ')})`, outros.length === 0)
  }
  // G — 'link' não volta por outro caminho
  {
    const arquivos = [...arquivosTs('app'), ...arquivosTs('lib')]
    const textos = arquivos.map((rel) => [rel, semComentarios(fonte(rel, ler(rel)))]).concat(Object.entries(extraFontes))
    const comCreate = textos.filter(([, t]) => /checkout\.sessions\.create/.test(t))
    check('G0 achou os pontos de criação (≥ 6 arquivos)', comCreate.length >= 6)
    const listaComLink = textos.filter(([, t]) => /(payment_method_types|allowed_payment_method_types)\s*:\s*\[[^\]]*['"]link['"]/.test(t))
    check(`G1 nenhuma lista de meios com 'link' (${listaComLink.map(([r]) => r).join(', ')})`, listaComLink.length === 0)
    const pmtFixo = comCreate.filter(([, t]) => /\bpayment_method_types\s*:/.test(t))
    check(`G2 nenhum payment_method_types fixo no checkout (${pmtFixo.map(([r]) => r).join(', ')})`, pmtFixo.length === 0)
    const walletAuto = textos.filter(([, t]) => /wallet_options[\s\S]{0,80}display\s*:\s*['"]auto['"]/.test(t))
    check(`G3 nenhum wallet_options auto (${walletAuto.map(([r]) => r).join(', ')})`, walletAuto.length === 0)
  }
  return { ok, falhas }
}

// ── rodada real ──────────────────────────────────────────────────────────────────────────────────────────────────────
const real = await suite()
if (real.falhas.length) {
  console.error(`FALHOU (${real.falhas.length}):\n - ${real.falhas.join('\n - ')}`)
  process.exit(1)
}
console.log(`ok: ${real.ok} checagens na fonte real`)

// ── mutantes: cada um TEM de derrubar a suíte ────────────────────────────────────────────────────────────────────────
const troca = (alvo, de, para) => (rel, txt) => {
  if (rel !== alvo) return txt
  if (!txt.includes(de)) throw new Error(`mutante não aplicou em ${alvo}: ${de}`)
  return txt.replace(de, para)
}
const mutantes = [
  ['Link volta a aparecer (display auto)', troca(HELPER, "LINK_DISPLAY_NO_CHECKOUT = 'never'", "LINK_DISPLAY_NO_CHECKOUT = 'auto'")],
  ['embrulho não põe wallet_options', troca(HELPER, 'return { ...params, wallet_options: { link: { display: LINK_DISPLAY_NO_CHECKOUT } } }', 'return params')],
  ['sem sufixo na chave', troca(HELPER, "SUFIXO_IDEMPOTENCIA_SEM_LINK = ':sem-link-0912'", "SUFIXO_IDEMPOTENCIA_SEM_LINK = ''")],
  ['sem recuo quando a Stripe recusa', troca(HELPER, 'if (!stripeRecusouWalletOptions(err)) throw err', 'throw err')],
  ['recuo engole qualquer erro', troca(HELPER, 'if (!stripeRecusouWalletOptions(err)) throw err', 'if (false) throw err')],
  ['lib/stripe.ts sem instalar', troca(CLIENTE, 'instalarCheckoutSemLink(stripe.checkout.sessions,', 'void (stripe.checkout.sessions,')],
  ['embrulho troca os meios por cartão+link', troca(HELPER, 'wallet_options: { link: { display: LINK_DISPLAY_NO_CHECKOUT } } }', "payment_method_types: ['card', 'link'], wallet_options: { link: { display: LINK_DISPLAY_NO_CHECKOUT } } }")],
]
const mutanteFontes = [
  ['rota manda payment_method_types com link', { 'app/api/stripe/checkout/route.ts#mutante': "stripe.checkout.sessions.create({ payment_method_types: ['card', 'link'] })" }],
  ['rota manda wallet_options auto', { 'lib/stripe/x.ts#mutante': "stripe.checkout.sessions.create({ wallet_options: { link: { display: 'auto' } } })" }],
]
let vivos = 0
for (const [nome, t] of mutantes) {
  const r = await suite(t)
  if (r.falhas.length === 0) { vivos++; console.error(`MUTANTE VIVO: ${nome}`) } else console.log(`mutante morto: ${nome} (${r.falhas[0]})`)
}
for (const [nome, extra] of mutanteFontes) {
  const r = await suite(null, extra)
  if (r.falhas.length === 0) { vivos++; console.error(`MUTANTE VIVO: ${nome}`) } else console.log(`mutante morto: ${nome} (${r.falhas[0]})`)
}
if (vivos) { console.error(`${vivos} mutante(s) vivo(s)`); process.exit(1) }
console.log(`PASS — ${real.ok} checagens, ${mutantes.length + mutanteFontes.length} mutantes mortos`)

// C9 — build da Vercel (f6766631e) falhou: lib/stripe.ts entra no bundle do navegador; nada de "node:" nele nem no embrulho
{
  const fsB = await import('node:fs')
  for (const f of ['lib/stripe.ts', 'lib/stripe/checkoutSemLink.ts']) {
    const src = fsB.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
    if (/from\s+['"]node:|require\(\s*['"]node:/.test(src)) { console.error('FALHA C9: import node: em ' + f); process.exit(1) }
  }
  console.log('ok C9 sem import node: no cliente da Stripe')
}
