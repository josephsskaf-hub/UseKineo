import assert from 'node:assert/strict'
import React from 'react'
import { world, read, USER, VIDEO, CAMPAIGN } from './test-support/upsell-filme15-harness-2610.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const service = 'lib/filmComplete/server.ts', page = 'app/film-complete/page.tsx'
const origin = 'https://local.invalid', minute = 60000, secret = 'offline-fixture'
const waiting = "Your film is next. We'll start it in a moment."
const refunded = "We couldn't start your film. Your credits are back in your account: start it again from here."

async function setup({ second = true, code = 503, overrides = {}, delay = 0, failures = 0, adjusted = false } = {}) {
  const w = world(overrides), s = w.service, db = w.db
  const claims = w.load('lib/cinematic/claim.ts')
  const initial = await s.createFilmCompleteIntent(db, USER, VIDEO, 'film_ready')
  const id = initial.id
  const row = () => w.tables.events.find(e => e.id === id)
  if (second) Object.assign(row().metadata, { surface: 'second_film', dispatch_prompt: initial.script, dispatch_engine: 'seedance', dispatch_script_mode: 'verbatim' })
  const load = () => s.loadFilmCompleteIntent(db, USER, id)
  const status = async () => s.filmCompleteStatus(db, await load())
  const ledger = w.tables.credit_debits = []
  const alerts = [], mails = [], refunds = [], attempts = [], starts = [], seals = []
  const original = w.io.fetch
  const io = {
    ...w.io,
    seal: (db, intent) => {
      seals.push(intent.generationId)
      return claims.sealPaidPreflight(db, secret, USER, intent.generationId, s.filmCompleteReserveCredits(intent))
    },
    reserve: async (_, { billingReference, userId, cost }) => {
      if (!ledger.some(d => d.render_id === billingReference)) ledger.push({ render_id: billingReference, user_id: userId, amount: cost,
        kind: 'video', created_at: new Date(w.now).toISOString(), refunded_at: null })
      return 'reserved'
    },
    release: async ref => {
      refunds.push(ref)
      if (refunds.length <= failures) {
        if (refunds.length === 1) throw new Error('refund unavailable')
        return 0
      }
      const debit = ledger.find(d => d.render_id === ref)
      if (!debit || debit.refunded_at) return 0
      debit.refunded_at = new Date(w.now).toISOString()
      return debit.amount
    },
    alert: async info => alerts.push(info.key),
    notify: async (_, intent, returned) => mails.push([intent.id, returned]),
    fetch: async (url, init) => {
      if (url.endsWith('/generate-script')) return original(url, init)
      const body = JSON.parse(init.body)
      attempts.push(body)
      if (w.responseStatus === 422) {
        const args = { db, secret, userId: USER, generationId: body.generationId, creditCost: ledger[0].amount,
          quality: 'cinematic_ai', engine: 'seedance', fingerprint: 'a'.repeat(64) }
        assert.equal((await claims.acquireCinematicClaim(args)).kind, 'acquired')
        assert.ok((await claims.releaseCinematicClaim({ ...args, reason: 'narration_too_short_no_charge' })).ok)
        w.tables.events.push({ user_id: USER, name: 'cinematic_dispatch_result', metadata: {
          generation_id: body.generationId, total_posts: 0, attempted: 0, accepted: 0, ambiguous: 0, provider_spend_possible: false,
        } })
        if (adjusted) w.tables.events.push({ user_id: USER, name: 'admin_credits_granted', created_at: new Date(w.now).toISOString(),
          metadata: { amount: ledger[0].amount } })
        return Response.json({ narrationTooShort: true }, { status: 422 })
      }
      if (w.responseStatus !== 200) return Response.json({ retry_after_ms: 900000 }, { status: w.responseStatus })
      const ref = s.filmCompleteBillingReference(USER, body.generationId)
      const debit = ledger.find(d => d.render_id === ref)
      if (!debit || debit.refunded_at) throw new Error('No live debit')
      starts.push(body)
      w.tables.events.push({ id: claims.cinematicClaimId(USER, body.generationId), user_id: USER, name: claims.CINEMATIC_CLAIM_EVENT, metadata: { status: 'settled' } })
      return Response.json({ ok: true })
    },
  }
  w.responseStatus = code
  w.pay()
  const paidAt = w.now - delay * minute
  const pay = () => s.settleFilmComplete(db, {
    id: 'cs_paid_fixture', payment_status: 'paid', mode: 'subscription', amount_total: 1,
    metadata: { ...s.filmCompleteCheckoutMetadata(initial), supabase_user_id: USER, tier: 'basic', billing: 'monthly', intent_campaign: CAMPAIGN },
  }, origin, paidAt, io)
  const launch = (_, order) => s.startFilmComplete(db, order, origin, io)
  const cron = () => s.retryPaidFilmCompleteIntents(db, origin, w.now, launch)
  const tab = async () => launch(db, await load())
  const restart = async token => s.restartFilmComplete(db, await load(), origin, token, io)
  await pay()
  assert.equal(ledger.length, 1)
  assert.equal(attempts.length, 1)
  if (code === 422) {
    assert.equal(row().metadata.http_status, 422)
    assert.equal((await status()).neverSubmitted, true)
  } else {
    assert.ok(Date.parse(row().metadata.retry_after_at) - w.now <= 3 * minute)
    assert.equal((await status()).waiting, true)
  }
  return { w, db, s, claims, row, load, id, ledger, alerts, mails, refunds, attempts, starts, seals, status, pay, launch, cron, tab, restart, io }
}

async function render(t, click) {
  const ui = abrir({ comoNoNavegador: true, fontes: {
    [page]: read(page).replace('function FilmCompleteContent()', 'export function FilmCompleteContent()')
      .replace('const params = useSearchParams()', "const params = new URLSearchParams('intent=" + t.id + "')"),
    'components/InterfaceLanguage.tsx': "export const UiLabel=({children})=>children;export const useInterfaceLanguage=()=> 'en'",
    'lib/credits/regraNaTela2701.ts': "export const useRegraDaCompra=()=> 'filme'",
    'lib/growth/useWelcome20Deadline.ts': 'export const useWelcome20OfferLive=()=>false',
    'components/pricing/usePrimeiroMes.ts': 'export const useMetadeDeJaneiro=()=>false',
    'components/FilmReadyFullVersionUpsell.tsx': 'export default ()=>null',
    'components/growth/FilmPlanComparison0101.tsx': 'export default ()=>null',
  } })
  const posts = []
  globalThis.fetch = async (url, init) => {
    if (url.startsWith('/api/film-complete/status?')) return Response.json(await t.status())
    posts.push(url)
    const body = JSON.parse(init.body)
    assert.equal(body.intentId, t.id)
    return Response.json(body.restartId ? await t.restart(body.restartId) : await t.tab())
  }
  try {
    await ui.montar(React.createElement(ui.m(page).FilmCompleteContent))
    const main = () => ui.texto(ui.um((_, tag) => tag === 'main', 'film page'))
    assert.ok(main().includes(click ? refunded : waiting), main())
    assert.equal(ui.achar(p => p.href?.includes('checkout')).length, 0)
    if (click) {
      await ui.clicar((p, tag) => tag === 'button' && p.children === 'Start my film again', 'restart')
      assert.deepEqual(posts, ['/api/film-complete/start'])
    }
  } finally { await ui.desmontar() }
}

async function timeout(options = {}, ui = false) {
  const t = await setup(options)
  if (ui) await render(t, false)
  const initial = await t.load()
  for (let n = 1; n <= 29; n++) {
    t.w.now += minute
    await t.cron()
  }
  assert.equal(t.refunds.length, 0)
  assert.ok(t.attempts.length >= 10)
  const stale = await t.load()
  t.w.now += minute
  t.w.responseStatus = 200
  await Promise.all([t.tab(), t.tab(), t.cron(), t.pay()])
  t.w.now += minute
  await t.cron()
  await t.launch(t.db, stale)
  assert.equal(t.starts.length, 0)
  assert.equal(t.seals.length, 1)
  assert.deepEqual(t.refunds, [t.ledger[0].render_id])
  assert.deepEqual(t.mails, [[t.id, true]])
  assert.equal(t.alerts.length, 1)
  const closed = await t.status()
  assert.equal(closed.restartId, initial.generationId)
  assert.equal(closed.refunded, true)
  const late = await t.claims.acquireCinematicClaim({ db: t.db, secret, userId: USER, generationId: initial.generationId,
    creditCost: t.ledger[0].amount, quality: 'cinematic_ai', engine: 'seedance', fingerprint: 'b'.repeat(64) })
  assert.ok(['released', 'conflict'].includes(late.kind))
  await t.restart('wrong-attempt')
  assert.equal(t.starts.length, 0)
  if (ui) await render(t, true)
  await Promise.all([t.restart(closed.restartId), t.restart(closed.restartId), t.cron()])
  assert.notEqual(t.row().metadata.generation_id, initial.generationId)
  await t.pay()
  assert.equal(t.starts.length, 1)
  assert.equal(t.starts[0].prompt, t.attempts[0].prompt)
  assert.notEqual(t.starts[0].generationId, initial.generationId)
  assert.equal(t.ledger.length, 2)
  assert.equal(t.ledger.filter(d => !d.refunded_at).length, 1)
  assert.equal(t.ledger[1].amount, t.ledger[0].amount)
  assert.equal((await t.status()).state, 'processing')
}
await timeout({}, true)
await timeout({ second: false, code: 429, delay: 7 })
for (const second of [false, true]) {
  const t = await setup({ second })
  for (let i = 1; i <= 10; i++) { t.w.now += minute; await t.cron() }
  t.w.responseStatus = 200
  t.w.now += 2 * minute
  await Promise.all([t.cron(), t.tab(), t.tab()])
  t.w.now += 31 * minute
  await t.cron()
  assert.deepEqual([t.starts.length, t.ledger.length, t.refunds.length, t.alerts.length, t.mails.length], [1, 1, 0, 0, 0])
  const old = await setup({ second })
  delete old.row().metadata.first_refusal_at
  old.w.now += 72 * 60 * minute
  await old.cron()
  assert.equal(old.refunds.length, 1)
  assert.equal(old.mails.length, 1)
  old.w.responseStatus = 200
  await old.restart((await old.status()).restartId)
  assert.equal(old.starts.length, 1)
}
{
  const interrupted = await setup()
  interrupted.row().metadata.state = 'failed'
  interrupted.w.now += 72 * 60 * minute
  await interrupted.cron()
  await interrupted.cron()
  assert.equal(interrupted.refunds.length, 1)
  assert.equal(interrupted.mails.length, 1)
}
{
  const t = await setup()
  const order = await t.load()
  const input = { db: t.db, secret, userId: USER, generationId: order.generationId,
    creditCost: t.ledger[0].amount, quality: 'cinematic_ai', engine: 'seedance', fingerprint: 'c'.repeat(64) }
  const live = await t.claims.acquireCinematicClaim(input)
  assert.equal(live.kind, 'acquired')
  assert.equal(await t.io.seal(t.db, order), false, 'a live worker cannot be closed')
  assert.ok(await t.claims.pausePaidPreflight(t.db, secret, live.claim))
  t.w.now += 31 * minute
  await t.cron()
  assert.equal(t.refunds.length, 1)
  assert.equal((await t.claims.acquireCinematicClaim({ ...input, resumePaidPreflight: true })).kind, 'released')
}
{
  const t = await setup()
  const release = t.io.release
  t.io.release = async () => 0
  t.w.now += 31 * minute
  await t.cron()
  assert.equal((await t.status()).restartId, undefined)
  assert.equal(t.mails.length, 0)
  t.io.release = release
  t.w.now += minute
  await t.cron()
  assert.equal(t.mails.length, 1)
  const mail = []
  const send = createOfflineLoader({ env: { RESEND_API_KEY: 'fixture' }, globals: {
    AbortSignal, fetch: async (_, init) => { mail.push(init); return { ok: true } },
  }, mocks: {
    '@/lib/emailSuppression': { emailFooterHtml: () => '', emailFooterText: () => '', unsubscribeHeaders: () => ({}) },
    '@/lib/admin/filmNotesRead': { readBlockedUserIds: async () => new Set() },
    '@/lib/billing/renewalFailedEmail': { isDeliverableEmail: () => true },
  } })('lib/filmComplete/startFailureEmail').sendStartFailure
  const intent = { ...await t.load(), language: 'en' }
  await send(t.db, intent, true)
  t.w.tables.profiles[0].email_opted_out = true
  await send(t.db, intent, true)
  assert.equal(mail.length, 1)
  assert.ok(JSON.parse(mail[0].body).text.includes(refunded))
  assert.ok(JSON.parse(mail[0].body).html.includes('/film-complete?intent=' + t.id))
  assert.ok(mail[0].headers['Idempotency-Key'].includes(intent.generationId))
}
async function refused(second, overrides = {}) {
  const t = await setup({ second, code: 422, failures: 2, overrides })
  const m = () => t.row().metadata
  assert.equal(t.refunds.length, 1)
  assert.equal(t.ledger[0].refunded_at, null)
  assert.ok(!m().reserve_checked_at)
  if (!second) m().reserve_checked_at = new Date(t.w.now).toISOString() // previous reconciliation
  await t.cron()
  assert.equal(t.refunds.length, 1)
  t.w.now += minute
  await Promise.all([t.cron(), t.cron(), t.tab()])
  assert.equal(t.refunds.length, 2)
  assert.equal(t.ledger[0].refunded_at, null)
  assert.ok(!m().reserve_checked_at)
  assert.equal(t.mails.length, 0)
  t.w.now += minute
  await t.cron()
  assert.equal(t.refunds.length, 2)
  t.w.now += minute
  await Promise.all([t.tab(), t.cron(), t.cron()])
  t.w.now += 60 * minute
  await t.cron()
  assert.deepEqual(t.refunds, Array(3).fill(t.ledger[0].render_id))
  assert.ok(t.ledger[0].refunded_at && m().reserve_checked_at)
  assert.equal(t.alerts.length, 1)
  assert.deepEqual(t.mails, [[t.id, true]])
  assert.equal(t.attempts.length, 1)
  assert.equal((await t.status()).refunded, true)
}
for (const second of [false, true]) await refused(second)
{
  const t = await setup({ code: 422, adjusted: true })
  for (let n = 0; n < 3; n++) { t.w.now += 10 * minute; await t.cron() }
  assert.deepEqual([t.refunds.length, t.mails.length, t.alerts.length], [0, 0, 1])
  assert.ok(!t.row().metadata.reserve_checked_at)
}

async function protectedOrder(scenario, overrides = {}) {
  const t = await setup({ overrides })
  const { generationId } = await t.load()
  const event = (name, metadata = {}) => t.w.tables.events.push({ name, user_id: USER, session_id: generationId, metadata, created_at: new Date(t.w.now).toISOString() })
  const video = () => t.w.tables.videos.push({ id: 'other', user_id: USER, render_id: 'other-render', status: 'completed',
    video_url: 'https://local.invalid/saved', created_at: new Date(t.w.now).toISOString() })
  t.row().metadata.state = 'failed'
  if (scenario === 'delivered') { event('compose_submission_claim', { render_id: 'other-render' }); video() }
  if (scenario === 'alternate') video()
  if (scenario === 'grant') event('admin_credits_granted', { amount: t.ledger[0].amount })
  if (scenario === 'refunded') t.ledger[0].refunded_at = new Date(t.w.now).toISOString()
  if (scenario === 'rescue') event('rescued_film_persisted')
  if (scenario === 'dispatch') event('cinematic_dispatch_result', { generation_id: generationId, total_posts: 1 })
  if (scenario === 'amount') t.ledger[0].amount++
  if (scenario === 'missing') t.ledger.pop()
  if (scenario === 'unverified') {
    await t.io.seal(t.db, await t.load())
    t.w.tables.events.find(e => e.id === t.claims.cinematicClaimId(USER, generationId)).metadata.authority = 'invalid'
  }
  const prior = structuredClone(t.ledger)
  for (let i = 0; i < 3; i++) { t.w.now += 72 * 60 * minute; await t.cron() }
  assert.equal(t.refunds.length, 0, scenario)
  assert.equal(t.mails.length, 0, scenario)
  assert.deepEqual(t.ledger, prior)
  const resolved = ['delivered', 'refunded'].includes(scenario)
  assert.equal(!!t.row().metadata.reserve_checked_at, resolved, scenario)
  assert.equal(t.alerts.length, resolved ? 0 : 1, scenario)
}
for (const scenario of ['delivered', 'alternate', 'grant', 'refunded', 'rescue', 'dispatch', 'amount', 'missing', 'unverified']) await protectedOrder(scenario)
for (const [before, after, scenario] of [
  ['!compose && isPaidPreflightRelease', 'false && isPaidPreflightRelease'],
  ['2 ** (attempts - 1)', '1'],
  ['if (prior.data?.length) return', ''],
  ['grant.data?.length || ', '', 'grant'],
  [' || videos.data?.length', '', 'alternate'],
  ["if (observed.state === 'completed')", 'if (false)', 'delivered'],
  ['if (debit?.refunded_at)', 'if (false)', 'refunded'],
  ["if (!sealed) return 'claim_unverified'", '', 'unverified'],
]) {
  assert.ok(read(service).includes(before))
  const overrides = { [service]: read(service).replace(before, after) }
  await assert.rejects(scenario ? protectedOrder(scenario, overrides) : refused(false, overrides), { code: 'ERR_ASSERTION' }, before)
}
for (const [before, after] of [
  ['START_WINDOW = 30', 'START_WINDOW = 31'],
  ['text(m.first_refusal_at) || ', ''],
  ['if (!await replaceOrder(db, intent, owned)) return', 'await replaceOrder(db, intent, owned)'],
  ['await devolverReserva(intent, io) > 0', 'true'],
  ['await io.notify?.(db, current', 'await Promise.resolve(db, current'],
  ['generationFor(intent.id, restart)', 'intent.generationId'],
]) {
  assert.ok(read(service).includes(before))
  await assert.rejects(timeout({ overrides: { [service]: read(service).replace(before, after) } }), { code: 'ERR_ASSERTION' }, before)
}
console.log('Paid film timeout, concurrent tabs, signed 422, retry, stale checks, manual adjustments, delivery, email and restart passed with counterexamples')
