// ASSINANTE-VOLTA-3012 — o mundo onde as mensagens a quem assina são testadas: relógio, banco, Resend, Stripe, Dodo e escritor de mentira, e as rotas de verdade (com uma linha
// estragada, na contraprova). Usado por scripts/test-assinante-volta-3012.mjs e scripts/test-assinante-episodio-3012.mjs.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './offline-ts-loader.mjs'
import { BancoDeMentira3012, ResendDeMentira3012 } from './postgrest-de-mentira-3012.mjs'

export const HORA = 3600_000, DIA = 24 * HORA
export const BOAS_VINDAS = 'app/api/cron/send-subscriber-welcome/route.ts', PARADO = 'app/api/admin/send-subscriber-idle/route.ts', PORTA = 'app/api/email/next-episode/route.ts'
export const EPISODIO = 'lib/lifecycle/subscriberEpisode3012.ts', EPISODIO_SERVIDOR = 'lib/lifecycle/subscriberEpisodeServer3012.ts'
export const iso = (ms) => new Date(ms).toISOString()
export const uuid = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`
const quando = (em) => (typeof em === 'string' ? Date.parse(em) : em)
const SEGREDO = 'x', INTERRUPTOR = "SUBSCRIBER_EPISODE_3012 = 'all'"
/** Prazo de desistência não é pausa: só vence quando o teste manda. */
const PRAZO_MS = 5000

export function mundo({ agora, troca, env = {}, sessao = null, chave = 'off' }) {
  const relogio = { ms: Date.parse(agora) }, hora = () => relogio.ms
  const banco = new BancoDeMentira3012(hora), resend = new ResendDeMentira3012(hora), pausas = [], stripe = new Map(), dodo = new Map(), perguntas = [], openai = [], registro = [], anota = (...a) => { registro.push(a.map(String).join(' ')) }
  const w = { relogio, banco, resend, pausas, stripe, dodo, perguntas, openai, registro, sessao, prazosVencem: false, leitor: () => ({ real_person: false, child_in_distress: false, grief: false, invented_story: true }), conferente: () => ({ film: 'ok', title: 'ok', line: 'ok' }), escritor: () => null }
  class Relogio extends Date { constructor(...a) { super(...(a.length ? a : [relogio.ms])) } static now() { return relogio.ms } }
  const assinaturaNaStripe = (id, expandidos) => {
    const s = stripe.get(id) ?? {}
    if (s === 'fora_do_ar') throw new Error('stripe down')
    const cobranca = { amount_refunded: 0, refunded: false, disputed: false, ...s.cobranca }
    const inteiro = expandidos.includes('latest_invoice.payment_intent.latest_charge')
    return { id, status: 'active', latest_invoice: inteiro ? { amount_paid: 990, payment_intent: { latest_charge: cobranca }, ...s.fatura } : 'in_x', ...s.assinatura }
  }
  const source = (arquivo, fonte) => {
    if (arquivo === EPISODIO && chave !== 'all') { assert.equal(fonte.split(INTERRUPTOR).length, 2, 'o interruptor mudou de forma'); fonte = fonte.replace(INTERRUPTOR, `SUBSCRIBER_EPISODE_3012 = '${chave}'`) }
    if (!troca || troca[1] !== arquivo) return fonte
    assert.equal(fonte.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`)
    return fonte.replace(troca[2], () => troca[3])
  }
  /** O escritor da casa, a leitura do tema (`leitor`) e a do texto que vai assinado (`conferente`) falam com o mesmo endereço; quem pergunta se conhece pela primeira linha. Devolver número = erro HTTP; 'lanca' = rede caiu; 'mudo' = nunca responde. */
  const responde = async (init) => {
    const corpo = JSON.parse(init.body), sistema = corpo.messages[0].content, dados = JSON.parse(corpo.messages[1].content), quem = sistema.startsWith('You check the text') ? 'leitor' : sistema.startsWith('You check three short texts') ? 'conferente' : 'escritor'
    openai.push({ quem, corpo, dados })
    await null
    const r = w[quem](dados)
    if (r === 'mudo') return new Promise(() => {})
    if (r === 'lanca') throw new TypeError('fetch failed')
    if (typeof r === 'number') return { ok: false, status: r, json: async () => ({}) }
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: r?.message ?? { content: typeof r === 'string' ? r : JSON.stringify(r) } }] }) }
  }
  const carrega = createOfflineLoader({
    source,
    env: { CRON_SECRET: 'segredo-do-cron', RESEND_API_KEY: 're_x', NEXT_PUBLIC_SUPABASE_URL: 'https://exemplo.supabase.co', SUPABASE_SERVICE_ROLE_KEY: SEGREDO, STRIPE_SECRET_KEY: 'sk_test_x', DODO_API_KEY: 'd', DODO_API_KEY_TEST: 'd', OPENAI_API_KEY: 'oa', ...env },
    mocks: {
      'next/server': { NextResponse: { json: (body, init) => ({ status: init?.status ?? 200, body: JSON.parse(JSON.stringify(body)) }), redirect: (url, status) => ({ status, location: String(url) }) }, NextRequest: class {} },
      'next/headers': { cookies: () => ({ get: () => undefined }) },
      '@supabase/supabase-js': { createClient: () => banco },
      '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: w.sessao } }) } }) },
      '@/lib/stripe': { stripe: { subscriptions: { retrieve: async (id, o) => { perguntas.push(id); await null; return assinaturaNaStripe(id, o?.expand ?? []) } } } },
    },
    globals: {
      Date: Relogio, Intl, AbortSignal, Headers, structuredClone, console: { log: anota, warn: anota, error: anota },
      setTimeout: (f, ms) => { if (ms >= PRAZO_MS && !w.prazosVencem) return 0; pausas.push(ms); relogio.ms += ms; queueMicrotask(f); return 0 },
      fetch: async (url, init) => {
        const u = String(url)
        if (u === 'https://api.resend.com/emails') return resend.envia(init)
        if (u === 'https://api.openai.com/v1/chat/completions') return responde(init)
        const caminho = /^https:\/\/(?:live|test)\.dodopayments\.com(\/.+)$/.exec(u)?.[1]
        if (!caminho) throw new Error('rede proibida no teste: ' + u)
        const r = dodo.get(caminho)
        return r === undefined ? { ok: false, status: 404, json: async () => ({}) } : { ok: true, status: 200, json: async () => r }
      },
    },
  })
  const chama = (rota) => (query = '?confirm=SEND', secreto = 'segredo-do-cron') => carrega(rota).GET({ nextUrl: new URL('https://exemplo.test/' + query), headers: new Headers(secreto ? { authorization: 'Bearer ' + secreto } : {}) })
  Object.assign(w, { carrega, boasVindas: chama(BOAS_VINDAS), parado: chama(PARADO) })
  /** Abre um link do e-mail como a pessoa `id` (null = deslogada). */
  w.abre = (url, id, agente = 'Mozilla/5.0') => { w.sessao = id ? { id, email: 'pessoa@exemplo.test' } : null; return carrega(PORTA).GET({ nextUrl: new URL(url), headers: new Headers(agente ? { 'user-agent': agente } : {}) }) }
  let n = 0
  /** Uma pessoa: `pagou` e `filmes` são horas (ms ou texto); `perfil`, `compra` e `filme` mudam o que for preciso. */
  w.pessoa = ({ pagou = null, filmes = [], perfil = {}, compra = {}, filme = {} } = {}) => {
    const id = uuid(++n)
    banco.t.profiles.push({ id, email: `pessoa${n}@exemplo.test`, plan: 'starter', is_pro: true, has_paid: true, email_opted_out: false, last_country: null, signup_country: null, video_credits: 40, credit_rule: null, stripe_subscription_id: 'sub_' + n, paypal_subscription_id: null, dodo_subscription_id: null, paddle_subscription_id: null, created_at: '2026-10-01T00:00:00.000Z', ...perfil })
    if (pagou !== null) w.evento(id, compra.name ?? 'payment_success', pagou, { checkout_mode: 'subscription', tier: 'starter', card_trial: false, pack: null, kind: null, ...compra.metadata })
    for (const f of filmes) w.filme(id, f, filme)
    return id
  }
  w.evento = (user_id, name, em, metadata = {}, id, session_id = null) => { const e = { id: id ?? uuid(500_000 + ++n), user_id, name, path: null, session_id, created_at: iso(quando(em)), metadata }; banco.t.events.push(e); return e }
  w.filme = (user_id, em, o = {}) => { const k = ++n, f = { id: uuid(900_000 + k), user_id, title: 'A film', topic: 'A film', status: 'completed', quality_mode: 'cinematic_ai', platform: null, video_url: 'https://exemplo.test/v.mp4', final_video_url: null, render_id: 'r' + k, created_at: iso(quando(em)), ...o }; banco.t.videos.push(f); return f }
  /** O recibo assinado do filme, como a casa grava: o pedido de montagem que aponta para o nascimento, os dois com a assinatura do servidor. `resposta` muda o que o filme foi; `look` é a cara dele; `modelo`, quem filmou. */
  w.recibo = (f, { look = 'photoreal', modelo = 'casa/filme', ...resposta } = {}, custo = 10) => {
    const montagem = carrega('lib/composeClaim.ts'), nascimento = carrega('lib/cinematic/claim.ts'), userId = f.user_id, generationId = 'geracao-' + f.id, quality = f.quality_mode, em = f.created_at
    const id = nascimento.cinematicClaimId(userId, generationId), response = { generationId, quality, fal_request_ids: ['p1'], fal_model: modelo, duration: 15, requested_duration: 15, language: 'en', aspect: '9:16', ...(look ? { quality_snapshot: { version: 'film_quality_2910_v1', sourceGenerationId: generationId, characters: [], style: { look, suffix: 's', lookPhrase: 'p' }, characterReferences: [], approvedStills: [], missing: [] } } : {}), ...resposta }
    const claim = { claimId: id, userId, generationId, status: 'settled', fingerprint: 'a'.repeat(64), creditCost: custo, quality, engine: 'casa/filme', falRequestIds: ['p1'], falModels: [modelo], authorizedCompletedUrls: ['https://exemplo.test/p1.mp4'], responseHash: nascimento.cinematicValueHash(response), resolutionReason: 'provider_submitted_and_debited', resolutionReference: 'cinematic-' + id }
    banco.t.events.push({ id, user_id: userId, name: nascimento.CINEMATIC_CLAIM_EVENT, path: nascimento.CINEMATIC_CLAIM_PATH, session_id: generationId, created_at: em, metadata: { generation_id: generationId, status: 'settled', fingerprint: claim.fingerprint, credit_cost: custo, quality, engine: claim.engine, fal_request_ids: claim.falRequestIds, fal_models: claim.falModels, authorized_completed_urls: claim.authorizedCompletedUrls, response, response_hash: claim.responseHash, resolution_reason: claim.resolutionReason, resolution_reference: claim.resolutionReference, authority: nascimento.signCinematicClaim(SEGREDO, claim) } })
    const composeId = montagem.composeClaimId(userId, generationId)
    banco.t.events.push({ id: composeId, user_id: userId, name: montagem.COMPOSE_CLAIM_EVENT, path: montagem.COMPOSE_CLAIM_PATH, session_id: generationId, created_at: em, metadata: { status: 'done', generation_id: generationId, render_id: f.render_id, quality, cost: custo, authority: montagem.signComposeClaim(SEGREDO, { claimId: composeId, userId, generationId, status: 'done', renderId: f.render_id, quality, cost: custo }) } })
    return f
  }
  w.carimbos = (id, name = 'subscriber_welcome_sent') => banco.t.events.filter((e) => e.name === name && (!id || e.user_id === id))
  w.recebeu = () => resend.entregues.map((m) => m.to[0]).sort()
  w.emailDe = (id) => banco.t.profiles.find((p) => p.id === id).email
  return w
}

/** A bateria limpa, e depois uma vez para cada defeito plantado: todo defeito tem de ser acusado. `grande` = também os casos de mais de 1.000 linhas. */
export async function provar({ casos, contraprovas, extra = {} }) {
  // Defeitos vizinhos costumam ser acusados pelo mesmo caso: o que pegou o anterior roda primeiro. Quem não é pego por ele passa pela bateria inteira.
  let palpite = null
  const bateria = async (troca, grande) => {
    const m = Object.assign((o) => mundo({ ...extra, ...o, troca }), { grande })
    for (const c of [...(palpite ? [palpite] : []), ...casos.filter((c) => c !== palpite)]) { const [nome, fn, soGrande] = c; if (soGrande && !grande) continue; try { await fn(m) } catch (e) { e.caso = nome; palpite = c; throw e } }
  }
  const inicio = Date.now()
  await bateria(null, true)
  console.log(`PASS ${casos.length} casos, com as rotas de verdade`)
  let sobreviveram = 0
  for (const troca of contraprovas) {
    let acusou = null
    try { await bateria(troca, troca[4] === 'grande') } catch (e) { acusou = e; if (/sem âncora única/.test(e.message)) throw e }
    if (!acusou) { sobreviveram++; console.log('SOBREVIVEU: ' + troca[0]) } else if (process.env.MOSTRA) console.log(`pego: ${troca[0]}  ←  ${acusou.caso}: ${String(acusou.message).split('\n')[0].slice(0, 110)}`)
  }
  console.log(`contraprovas: ${contraprovas.length - sobreviveram}/${contraprovas.length} pegas · ${Math.round((Date.now() - inicio) / 100) / 10} s`)
  if (sobreviveram) process.exit(1)
  console.log('OK')
}
