import { randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { SubscriberRow } from '@/lib/lifecycle/assinaturaEmDia3012'
import { planBase } from '@/app/api/admin/_shared/mrr'
import { loadSettledCinematicClaimForRender, loadVerifiedCinematicClaim, releaseCinematicClaim, cinematicClaimId } from '@/lib/cinematic/claim'
import { COMPOSE_CLAIM_EVENT, composeClaimId } from '@/lib/composeClaim'
import { FILM_SOURCE_EVENT, verifyFilmSource } from './core'
import { recuperarIdeiaDoEscritor, PEDIDO_INTEIRO_MAX_CHARS_2512 } from '@/lib/cinematic/ideiaDoEscritor1311'
import { authorizeTake, takeWriters } from './take2Dispatch'
import { qualityFromStoredBirth } from '@/lib/filmComplete/server'
import { filmQualityWriterDirection } from '@/lib/filmComplete/qualityInheritance'
import { settingsFromDelivery } from '@/lib/library/episodeLookServer'
import { liveAppleAccounts, PURCHASE_EVENTS, SUBSCRIBER_COLUMNS, subscriptionMoneyHere, isSubscriptionPurchase, railsOf } from '@/lib/lifecycle/assinaturaEmDia3012'
import { WINDOW, slots, eligibleFilm, canRemake, DAILY_CENTS, DAY, MONTHLY, reserveCents, rewrite, type TakeState } from './take2'

const path = '/api/take2'
const table = 'take2_runs'
const hidden: TakeState = { state: 'hidden' }
const text = (v: unknown) => typeof v === 'string' ? v.trim() : ''
type Run = { generation: string; state: string; owner_id: string; original: string; started: string; result: string | null }
export async function record(db: SupabaseClient, owner: string, video: string, event: string, extra = {}) {
  await db.from('events').insert({ name: 'take2_' + event, user_id: owner, path, metadata: { video_id: video, ...extra } })
}

async function finish(db: SupabaseClient, run: Run, state: 'ready' | 'failed' | 'refused', result?: string) {
  const { data, error } = await db.from(table).update({ state, result: result ?? null, finished: new Date().toISOString() })
    .eq('generation', run.generation).eq('state', run.state).select('generation').maybeSingle()
  if (error || !data) return false
  await record(db, run.owner_id, run.original, state, { generation_id: run.generation, result })
  return true
}

type Deliver = (owner: string, render: string) => Promise<void>
async function reconcile(db: SupabaseClient, run: Run, deliver?: Deliver): Promise<boolean> {
  const { generation, owner_id: owner } = run
  const age = Date.now() - Date.parse(run.started)
  const fail = async () => {
    if (!await finish(db, run, 'failed')) return false
    if (age > 3 * 60 * 60_000) await record(db, owner, run.original, 'stuck', { generation_id: generation, state: run.state })
    return true
  }
  const stale = age > 60 * 60_000
  if (!stale && run.state === 'writing') return false
  const identity = { db, secret: process.env.SUPABASE_SERVICE_ROLE_KEY!, userId: owner, generationId: generation }
  const birth = await loadVerifiedCinematicClaim(identity)
  if (!birth.ok) return false
  const { data: compose, error } = await db.from('events').select('metadata').eq('name', COMPOSE_CLAIM_EVENT)
    .eq('user_id', owner).eq('id', composeClaimId(owner, generation)).maybeSingle()
  if (error) return false
  const render = compose?.metadata?.render_id
  const claim = birth.claim
  if (render) {
    const { data: v, error: unavailable } = await db.from('videos').select('id,status,video_url,published_via')
      .eq('user_id', owner).eq('render_id', render).maybeSingle()
    if (unavailable) return false
    if (v?.status === 'completed' && v.video_url && v.published_via !== 'quarantine') return finish(db, run, 'ready', v.id)
    if (v?.published_via === 'quarantine') return fail()
    if (stale && (claim?.status !== 'released' || claim.resolutionReason === 'provider_abandoned_refunded')) {
      // Missing local delivery is not proof that a submitted render died.
      const { pollCreatomateRender } = await import('@/lib/compose')
      const state = await pollCreatomateRender(render).catch(e => [404, 410].includes(e?.status) ? { status:'missing' } : null)
      if (state?.status === 'succeeded' && deliver && claim?.response?.take2_0201 === true) {
        const proof = await loadSettledCinematicClaimForRender({ db, secret: identity.secret, userId: owner, renderId: render })
        if (proof.ok && proof.claim?.generationId === generation) {
          await deliver(owner, render)
          return reconcile(db, run)
        }
      }
      if (!state || !['missing','failed','cancelled'].includes(state.status)) return false
    }
  }
  if (claim?.status === 'released') return fail()
  if (!stale) return false
  if (!render && claim) {
    // A submitted scene can still be assembled by finish-stranded-renders.
    const since = Date.parse(claim.startedAt) || Date.parse(run.started)
    if (compose?.metadata?.status === 'pending' || claim.status === 'settled' || claim.falRequestIds.some(Boolean) || claim.response?.submission_uncertain) {
      if (Date.now() - since < 20 * 60 * 60_000) return false
      if (claim.authorizedCompletedUrls.some(Boolean)) return false
      const { fal } = await import('@fal-ai/client')
      const alive = await Promise.all(claim.falRequestIds.map(async (requestId, i) => {
        if (!requestId) return false
        try {
          const job = await fal.queue.status(claim.falModels[i], { requestId, logs: false, abortSignal: AbortSignal.timeout(4000) })
          const result = job as { request_id?: string; status?: string; error?: unknown }
          return result.request_id !== requestId || !(result.status === 'FAILED' || result.status === 'COMPLETED' && result.error)
        } catch (e) { return ![404, 410].includes((e as { status?: number })?.status ?? 0) }
      }))
      if (alive.some(Boolean)) return false
    }
  }
  if (claim) {
    const closed = await releaseCinematicClaim({ ...identity, reason: claim.status === 'settled' ?
      'provider_abandoned_refunded' : 'take2_dispatch_expired', reference: claim.resolutionReference })
    if (!closed.ok) return false
  }
  return fail()
}

export async function reconcileTakes(db: SupabaseClient, deliver?: Deliver) {
  const { data } = await db.from(table).select('*').in('state', ['writing','filming']).limit(50)
  for (const run of data ?? []) await reconcile(db, run, deliver).catch(() => false)
}

async function subscription(db: SupabaseClient, owner: string, now: number) {
  const { data } = await db.from('profiles').select(SUBSCRIBER_COLUMNS + ', plan_expires_at').eq('id', owner).maybeSingle()
  const p = data as unknown as (SubscriberRow & { plan_expires_at: string | null }) | null
  if (!p?.has_paid || !p.is_pro || !MONTHLY[planBase(p.plan)] || /trial|pilot/.test(p.plan ?? '')) return
  const apple = (await liveAppleAccounts(db, [owner], now, path)).has(owner)
  if (p.paypal_subscription_id) {
    const id = p.paypal_subscription_id
    const { fetchPaypalResource } = await import('@/lib/payments/paypal')
    const live = await fetchPaypalResource('/v1/billing/subscriptions/' + encodeURIComponent(id)).catch(() => null)
    if (live?.id !== id || live.status !== 'ACTIVE' || (p.plan_expires_at && !(Date.parse(p.plan_expires_at) > now))) {
      p.paypal_subscription_id = null
    }
  }
  if (!railsOf(p, apple).length) return
  const { data: paid } = await db.from('events').select('id,user_id,name,metadata,created_at').eq('user_id',owner)
    .in('name', [...PURCHASE_EVENTS]).order('created_at', { ascending: false })
  const purchases = (paid ?? []).filter(isSubscriptionPurchase)
  if (!purchases.length || await subscriptionMoneyHere(db, p, purchases, { alive: apple, refunded: false }, path) !== 'sim') return
  return { plan: planBase(p.plan), purchases }
}

type Edit = { change: string; category: string | null; req: NextRequest }
export async function take(db: SupabaseClient, owner: string, video: string, edit?: Edit): Promise<TakeState> {
  const now = Date.now()
  const { data: runs, error } = await db.from(table).select('*').eq('owner_id', owner)
    .or('original.eq.' + video + ',result.eq.' + video).order('started', { ascending: false })
  if (error || !runs) return hidden
  if (runs.some(r => r.result === video)) return { state: 'version' }
  const last = (runs.find(r => r.state === 'ready') ?? runs[0]) as Run | undefined
  if (last && ['writing','filming'].includes(last.state)) {
    if (await reconcile(db, last)) return take(db, owner, video)
    return { state: 'working' }
  }
  if (last?.state === 'ready') return { state: 'ready', video: last.result! }
  const { data: v } = await db.from('videos').select('id,user_id,created_at,render_id,status,video_url,credits_used,topic,script,duration,published_via')
    .eq('user_id', owner).eq('id', video).maybeSingle()
  const extension = runs.find(r => r.state === 'extended')
  const ready = Date.parse(v?.created_at)
  const until = ready + DAY * (extension ? 2 : 1)
  if (!v?.render_id || !(v.credits_used > 0) || now > until || v.published_via === 'quarantine') return hidden
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const proof = await loadSettledCinematicClaimForRender({ db, secret, userId: owner, renderId: v.render_id })
  if (!proof.ok || proof.claim?.status !== 'settled' || !proof.claim.response) return hidden
  const claim = proof.claim, r = proof.claim.response, gen = claim.generationId
  const ref = 'cinematic-' + cinematicClaimId(owner, gen)
  const [payment, gift, source, sub] = await Promise.all([
    db.from('credit_debits').select('amount,refunded_at,created_at').eq('kind','video').eq('user_id', owner).eq('render_id', ref).maybeSingle(),
    db.from('events').select('id').eq('name','film_gifted_2612').eq('user_id',owner).eq('metadata->>video_id',video).limit(1),
    db.from('events').select('metadata').eq('name',FILM_SOURCE_EVENT).eq('user_id',owner).eq('metadata->>render_id',v.render_id).limit(1).maybeSingle(),
    subscription(db, owner, now),
  ])
  const debit = payment.data
  if (!sub || !debit || gift.error || !sub.purchases.some(e => Date.parse(e.created_at) <= Date.parse(debit.created_at))) return hidden
  const { data: used, error: incomplete } = await db.from(table).select('started').eq('owner_id',owner)
    .gt('started',new Date(now - WINDOW).toISOString()).in('state',['writing','filming','ready'])
  if (incomplete || !used) return hidden
  const quota = slots(used.map(row => Date.parse(row.started)), MONTHLY[sub.plan], now)
  const seconds = Number(r.duration ?? v.duration)
  const film = { active: true, plan: sub.plan, owner: v.user_id, viewer: owner, now, ready,
    extended: !!extension, completed: v.status === 'completed' && !!v.video_url, quarantined: v.published_via === 'quarantine',
    gift: !!gift.data?.length, generation: gen, debit: debit.amount, refunded: debit.refunded_at != null,
    free: r.freeTrial === true || !!r.kling4_trial || r.take2_0201 === true || claim.creditCost <= 0, used: false, count: used.length, seconds, hd1080: !!r.hd_1080_sobretaxa_cr }
  if (!eligibleFilm(film)) return hidden
  if (!canRemake(film)) return { state: 'limit', ...quota }
  const info = { ...quota, until }
  if (extension && Math.floor((now - 10800000) / DAY) === Math.floor((Date.parse(extension.started) - 10800000) / DAY)) return { state: 'full', ...info }
  if (!edit) return { state: last && ['failed','refused'].includes(last.state) ? 'failed' : 'available', ...info }

  const generation = 'take2-' + randomUUID()
  const { data: state, error: refused } = await db.rpc('reserve_take2_0201', { p_owner: owner, p_video: video, p_generation: generation,
    p_debit: ref, p_cents: reserveCents(seconds, film.hd1080), p_daily: DAILY_CENTS })
  if (refused) throw new Error('reservation')
  if (state !== 'writing') {
    await record(db, owner, video, 'refused', { reason: state })
    return take(db, owner, video)
  }
  const run: Run = { original: video, owner_id: owner, generation, started: new Date().toISOString(), result: null, state }
  try {
    await record(db, owner, video, 'requested', { category: edit.category, letters: Array.from(edit.change).length })
    const stored = verifyFilmSource(secret, owner, v.render_id, source.data?.metadata)
    const settings = settingsFromDelivery(claim)
    const snapshot = await qualityFromStoredBirth(db, owner, gen, r)
    const language = text(r.language) || 'en'
    const engine = claim.engine === 'kling4-paid-v1' ? 'hollywood' : claim.engine
    const original = await recuperarIdeiaDoEscritor(owner, r.prompt, { agoraMs: Date.parse(debit.created_at), maxChars: PEDIDO_INTEIRO_MAX_CHARS_2512 })
    const idea = original || text(r.original_idea) || text(v.topic) || text(r.prompt)
    const script = text(r.voiceover_script) || text(v.script) || text(r.prompt)
    const visuals = [r.scene_prompts, r.scenes, r.scene_captions].filter(Array.isArray).flat().map(text).filter(Boolean).join(' ')
    const target = edit.change.split(':',1)[0].trim()
    const inherited = { ...snapshot }
    if (target === 'The style') { inherited.style = null; inherited.styleSheet = null }
    if (target === 'The place') { inherited.environmentSheet = null; inherited.environmentUrl = null }
    if (target === 'The person') {
      inherited.characters = []; inherited.characterReferences = []; inherited.characterSheet = null; inherited.portraitUrl = null
    }
    inherited.approvedStills = []
    const scene = [visuals.slice(0,1500), filmQualityWriterDirection(inherited).slice(0,1200), text(r.prompt).slice(0,800)].join(' ')
    const headers = { 'content-type': 'application/json', cookie: edit.req.headers.get('cookie') ?? '' }
    const request = (name: string, body: object) => new NextRequest(new URL('/api/' + name,edit.req.url), { method: 'POST', headers, body: JSON.stringify(body) })
    const writer = await import('@/app/api/generate-script/route')
    const task = request('generate-script',{ topic: idea,
      targetSeconds: seconds, engine, language, language_chosen: true, forceAuthoring: true, voice_mode: settings?.voiceMode })
    takeWriters.set(task, rewrite({ idea, script, scene, change: edit.change, language, seconds }))
    const written = await writer.POST(task)
    const result = written.ok ? await written.json() : null
    const prompt = text(result?.script)
    if (!prompt || result.stillShort || (result.targetSeconds && Number(result.targetSeconds) !== seconds)) {
      await finish(db, run, written.status === 422 || written.status === 403 ? 'refused' : 'failed')
      return { state: 'failed', ...info }
    }
    const renderer = await import('@/app/api/generate-video-cinematic/route')
    const req = request('generate-video-cinematic',{ generationId: generation, prompt, original_idea: idea, script_mode: 'verbatim',
      language, duration: seconds, allow_shorter_duration: false, engine, hd_1080: film.hd1080, look: target === 'The style' ? undefined : settings?.look,
      look_source: 'create_film', voice_mode: settings?.voiceMode,
      aspect: settings?.aspect ?? (stored.ok && Number(stored.source.width) > Number(stored.source.height) ? '16:9' : '9:16') })
    const lock = await db.from(table).update({ state: 'filming' }).eq('generation',generation).eq('state','writing').select('generation').single()
    if (!lock.data) throw new Error('reservation')
    run.state = 'filming'
    authorizeTake(req, { generation, owner, seconds, quality: claim.quality,
      snapshot: inherited, voice: target === 'The voice' ? undefined : r.narration_voice })
    const response = await renderer.POST(req)
    if (!response.ok) {
      const saved = await loadVerifiedCinematicClaim({ db, secret, userId: owner, generationId: generation })
      if (saved.ok && (!saved.claim || saved.claim.status === 'released')) {
        await finish(db,run,response.status === 422 || response.status === 403 ? 'refused' : 'failed')
        return { state: 'failed', ...info }
      }
    }
    return { state: 'working' }
  } catch {
    if (run.state === 'filming') return { state: 'working' }
    await finish(db,run,'failed')
    return { state: 'failed', ...info }
  }
}
