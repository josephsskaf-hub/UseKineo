import { SCRIPT_MAX_CHARS } from '@/lib/gptHandoff'
import { filmInHand } from '@/lib/mcp/pluginLatest0101'
import { filmCorrection, resolutionRequest, scriptExceedsShort, shortOption } from '@/lib/mcp/pluginShortOption'
import { filmGrantCountry } from '@/lib/mcp/pluginCountry'
import { confirmedSuspension } from '@/lib/safety/accountSuspension'
import { createHash } from 'node:crypto'
import { handleMcpMessage, jsonRpcError, type McpDeps, type McpTrace, type JsonRpcResponse } from '@/lib/mcp/kineoMcp'
import {
  STUDIO_TOOL_NAMES, STUDIO_LIST_MAX, STUDIO_IDEA_MAX_CHARS, TOOL_ACCOUNT, TOOL_CREATE, TOOL_LIST, TOOL_STATUS,
  estimateCredits, lengthsFor, limitDecision, studioEngineLabelDoPedido, validateCreateInput, type StudioToolResult,
} from '@/lib/mcp/studioMcp'
import { bearerFrom, matchesOauthClient } from '@/lib/mcp/studioOauth'
import { findByAccess, studioAdmin, touchToken } from '@/lib/mcp/studioOauthStore'
import { STUDIO_CANONICAL_ORIGIN } from '@/lib/mcp/studioLaunch'
import {
  studioAccount, studioBalance, studioCounts, studioCreateVideo, studioListVideos, studioRepeatedRequest,
  studioVideoStatus, recordStudioEvent, STUDIO_TOOL_EVENT, type StudioCtx,
} from '@/lib/mcp/studioTools'
import { inPluginFilm, inPluginReview, pluginPath, pluginReview, pluginFilmaEnabled } from '@/lib/mcp/pluginFilma'
import { canFilm, isPluginHost, reviewIdentity, pluginAllowsEmail, pluginAuthenticateHeader, pluginTokenScope } from '@/lib/mcp/pluginOauth'
import { pluginApproved, pluginQuote, pluginRequestKey, playbackReceipt, isPlaybackReceipt } from '@/lib/mcp/pluginConsent'
import { pluginEvent } from '@/lib/mcp/pluginEvents'
import { FILM_ENGINES, FILM_FIELDS, PLUGIN_INSTRUCTIONS, PLUGIN_VERSION, pluginTools } from '@/lib/mcp/pluginTools'
import {
  PLUGIN_CONFIRM_RESOURCE, PLUGIN_CONFIRM_URI, pluginConfirmContent, PLUGIN_PLAYER_RESOURCE, PLUGIN_PLAYER_URI,
  pluginPlayerContent, pluginPlayerMeta, pluginLibraryUrl,
} from '@/lib/mcp/pluginPlayer'

type Fields = Record<string, unknown>
type Reply = { response: JsonRpcResponse | null; trace: McpTrace; challenge?: string; suspended?: boolean }
type Outcome = { result: Fields; charged?: boolean; approvedJob?: string; motivo?: string }
const object = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v)
const own = (args: Fields, allowed: readonly string[]) => Object.keys(args).every(key => allowed.includes(key))

function answer(data: Fields, summary = '', meta?: Fields, error = false): Outcome {
  const text = (summary ? summary + '\n\n' : '') + JSON.stringify(data)
  return { result: { content: [{ type: 'text', text }], structuredContent: data, ...(meta ? { _meta: meta } : {}), ...(error ? { isError: true } : {}) } }
}
function fail(error: string, extra: Fields = {}, motivo = 'request_failed'): Outcome {
  return { ...answer({ error, ...extra }, error, undefined, true), motivo }
}
function insufficient(extra: Fields = {}) {
  const SUPPORT = STUDIO_CANONICAL_ORIGIN + pluginPath() + '/credits'
  return fail(`There are not enough credits for this film. Nothing was charged. Credit information: ${SUPPORT}`, { ...extra, information_url: SUPPORT })
}

export async function authenticate(headers: Headers) {
  const account = pluginReview.getStore()?.account
  if (account) return { ctx: account }
  const token = bearerFrom(headers.get('authorization'))
  if (!token) return { challenge: pluginAuthenticateHeader() }
  const db = studioAdmin()
  if (!db) return { unavailable: true }
  const row = await findByAccess(db, token)
  if (!row || row.revoked_at || !(Date.parse(row.access_expires_at) > Date.now())) return { challenge: pluginAuthenticateHeader('invalid_token') }
  if (!pluginTokenScope(row.scope) || !matchesOauthClient(row.client_id, true, inPluginReview(), inPluginFilm())) return { challenge: pluginAuthenticateHeader('insufficient_scope') }
  let email: string | null
  if (inPluginReview() || inPluginFilm()) {
    email = await reviewIdentity(db, row.user_id)
    if (!email) return { restricted: true }
  } else {
    const { data, error } = await db.from('profiles').select('email').eq('id', row.user_id).maybeSingle()
    if (error || !data) return { unavailable: true }
    email = typeof data.email === 'string' ? data.email : null
    if (!pluginAllowsEmail(email)) return { restricted: true }
  }
  const ctx: StudioCtx = {
    ...(inPluginFilm() ? { filmGrant: row.code_hash } : {}),
    db, userId: row.user_id, email, channel: 'chatgpt_plugin',
    origin: process.env.MCP_STUDIO_INTERNAL_ORIGIN || STUDIO_CANONICAL_ORIGIN, publicOrigin: STUDIO_CANONICAL_ORIGIN,
  }
  void touchToken(db, row.id).catch(() => {})
  return { ctx }
}

// Project only reviewed fields. Studio summaries and error messages can contain
// a pricing link, vendor URLs, raw API errors or instructions specific to Claude.
async function jobResult(ctx: StudioCtx, r: StudioToolResult, played?: unknown, args?: Fields): Promise<Outcome> {
  if (!r.ok) {
    const details = r.details ?? {}
    if (args && inPluginFilm() && details.open_in_kineo) {
      const notice = details.refunded ? 'Credits were returned. ' : details.uncharged ? 'Nothing was charged. ' : ''
      return openEditor(args, String(details.reason), notice, details.needed, details.balance)
    }
    if (inPluginFilm() && ['content_not_allowed', 'sexual_content_refused', 'real_person_blocked'].includes(String(details.reason))) {
      return fail('Kineo declined this content. Change the idea before requesting a new review.', { job_id: details.job_id }, String(details.reason))
    }
    if (details.reason === 'no_balance') return insufficient({ job_id: details.job_id })
    if (details.reason === 'plugin_quote_changed') return fail('Duration or credit cost changed. Use this job_id as retry_of for a new review.', { job_id: details.job_id })
    if (typeof details.job_id === 'string') {
      return fail('Check kineo_video_status for this attempt before starting another film.', {
        job_id: details.job_id, refund_pending: details.refund_pending, refund_confirmed: details.refund_confirmed,
      })
    }
    return fail('Kineo could not verify the request. Check the account and try again later.')
  }
  const d = r.data
  const job = String(d.job_id)
  const url = pluginLibraryUrl(d.video_id)
  const data = {
    job_id: job, status: d.status, stage: d.stage, duration_seconds: d.duration_seconds, engine: d.engine_label ?? d.engine,
    credits_charged: d.credits_charged, replayed: d.replayed, refund_pending: d.refund_pending, refund_confirmed: d.refund_confirmed,
    library_url: url, poll_after_seconds: d.poll_after_seconds, parked: d.parked,
  }
  if (d.status === 'completed') {
    const meta = pluginPlayerMeta(d, ctx.userId, playbackReceipt(ctx.userId, job))
    // Same dedupe key as the delivery hook, covering hosts without waitUntil.
    if (d.channel === 'chatgpt_plugin') await pluginEvent('filmed', ctx.userId, { job_id: job })
    if ('kineoPlayer' in meta && isPlaybackReceipt(ctx.userId, job, played)) {
      await pluginEvent('viewed', ctx.userId, { job_id: job })
    }
    return answer(data, `Your film is ready. Open in Kineo: ${url}`, meta)
  }
  const message = d.status === 'processing'
    ? d.parked ? 'The film is queued. Credits are used only when rendering starts.' : 'Check kineo_video_status with this job_id in about a minute.'
    : d.refund_pending ? 'This attempt stopped. Credit return is still pending.'
    : d.status === 'refunded' || d.refund_confirmed ? 'Credits were returned. To review a new attempt use this job_id as retry_of.'
    : d.status === 'failed' ? 'This attempt stopped. Check your balance before requesting a new review with retry_of.'
    : 'Check the film in your Kineo library before trying again.'
  return answer(data, message)
}

async function create(ctx: StudioCtx, args: Fields, paused: readonly string[], limit?: string): Promise<Outcome> {
  const resolution = inPluginFilm() ? resolutionRequest(args) : undefined
  if (resolution) args = resolution
  const invalid = (message: string) => {
    if (!inPluginFilm()) return fail(message)
    const [reason, guidance] = filmCorrection(args, paused)
    return fail(guidance, { reason }, reason)
  }
  if (!own(args, [...FILM_FIELDS, 'confirmed', 'confirmation']) ||
      ['idea', 'script', 'engine', 'language', 'title', 'aspect', 'confirmation'].some(k => k in args && typeof args[k] !== 'string') ||
      ('confirmed' in args && typeof args.confirmed !== 'boolean') ||
      ('duration' in args && !Number.isSafeInteger(args.duration)) ||
      ('engine' in args && !FILM_ENGINES.some(e => e === args.engine)) ||
      ('language' in args && !/^[a-z]{2}$/.test(String(args.language)))) return invalid('Invalid film options. Send an idea or a script and the requested settings.')
  const validated = validateCreateInput({ duration: 15, ...args }, paused)
  if (!validated.ok) return invalid(validated.error)
  const input: typeof validated.value & { retryOf?: string } = validated.value
  if ('retry_of' in args) {
    if (typeof args.retry_of !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(args.retry_of)) return fail('Invalid prior job_id.', {}, 'invalid_retry')
    const previous = await studioVideoStatus(ctx, args.retry_of)
    if (!previous.ok || previous.data.channel !== 'chatgpt_plugin' ||
        !['failed', 'refunded'].includes(String(previous.data.status)) || previous.data.refund_pending || previous.data.review_required) {
      return fail('A new attempt requires a closed film request with no pending credit return.', {}, 'retry_unavailable')
    }
    input.retryOf = args.retry_of
  }
  input.idempotencyKey = pluginRequestKey(ctx.userId, input)
  const existing = resolution ? undefined : await studioRepeatedRequest(ctx, input)
  if (existing) return jobResult(ctx, existing, undefined, args)
  if (limit) return fail(limit, {}, 'account_limit')
  const balance = await studioBalance(ctx)
  if (!balance) return fail('The credit balance could not be checked. Nothing was charged.', {}, 'balance_unavailable')
  const credits = estimateCredits(input.engine, input.duration, balance.regra)
  if (inPluginFilm()) {
    const reason = resolution ? 'resolution_unavailable' :
      balance.credits < credits ? 'no_balance' :
      !lengthsFor(input.engine, input.aspect, balance.payingPlan).includes(input.duration) ? 'duration_unavailable' : ''
    if (reason && (resolution || input.duration > 15 || input.aspect !== '9:16')) {
      const offer = shortOption(input, balance, paused, reason, credits, input.retryOf)
      if (offer) return answer(offer.data, offer.summary)
    }
    if (resolution) return openEditor(args, 'resolution_unavailable', '1080p cannot be selected here. ')
  }
  if (!balance.canRender || balance.credits < credits) {
    if (inPluginFilm()) return withFilm(ctx, openEditor(args, 'no_balance', 'Nothing was charged. ', credits, balance.credits))
    return insufficient({ credits_needed: credits, credits_available: balance.credits })
  }
  if (inPluginFilm() && input.engine === 'hollywood' && !balance.hollywoodAllowed) {
    return openEditor(args, 'plan_studio_engine', 'Nothing was charged. ')
  }
  if (!lengthsFor(input.engine, input.aspect, balance.payingPlan).includes(input.duration)) {
    if (inPluginFilm()) return openEditor(args, 'duration_unavailable', 'Nothing was charged. ')
    return fail('This length and frame shape are unavailable for the account. Try 15 seconds in 9:16.')
  }
  if (inPluginFilm() && input.engine === 'seedance' && input.duration === 15 && scriptExceedsShort(input)) {
    return fail(`Ask whether Kineo may shorten the narration while keeping the story, then resend a brief of up to ${STUDIO_IDEA_MAX_CHARS} characters as idea instead of script for a new review.`,
      { reason: 'script_too_long_for_short_film' }, 'script_too_long_for_short_film')
  }
  if (!args.confirmed && args.confirmation === undefined) {
    const { quote, confirmation } = pluginQuote(ctx.userId, input, credits)
    const engine = studioEngineLabelDoPedido({ ...input, seconds: input.duration })
    const reference = quote.split('.')[4].slice(0, 8)
    const confirm_url = STUDIO_CANONICAL_ORIGIN + pluginPath() + '/confirm?quote=' + quote
    const common = { duration_seconds: input.duration, credits, engine, reference }
    const clean = Object.fromEntries(FILM_FIELDS.filter(k => k in args).map(k => [k, args[k]]))
    const settings = { ...clean, duration: input.duration, engine: input.engine, aspect: input.aspect, language: input.language }
    return answer({ status: 'confirmation_required', ...common, quote, confirm_url },
      (inPluginFilm() ? `Review ${reference}: ${input.duration} seconds, ${engine}, ${input.aspect}, ${input.language}, ${credits} credits. Nothing has been spent. Approve on the card or open this link yourself to review: ${confirm_url} After web approval, return here and say “I approved ${reference}”. Only then resend the same request with confirmed true and the quote as confirmation.` :
      `Review ${reference}: ${input.duration} seconds, ${engine}, ${credits} credits. Nothing has been spent. Approve on the card or review in Kineo: ${confirm_url} Then return here to start the approved film.`),
      { kineoConfirm: { ...common, args: settings, confirmation } })
  }
  if (args.confirmed !== true || typeof args.confirmation !== 'string' || args.confirmation.length > 256 ||
      !await pluginApproved(ctx.db, ctx.userId, input, credits, args.confirmation)) {
    return fail('Approval is missing, expired or does not match the film and credit cost. Request a new review. Nothing was charged.', {}, 'approval_invalid')
  }
  if (inPluginFilm()) ctx.filmCountry = await filmGrantCountry(ctx.db, ctx.userId, ctx.filmGrant)
  const r = await studioCreateVideo(ctx, input, credits)
  const outcome = await jobResult(ctx, r, undefined, args)
  const data = r.ok ? r.data : r.details
  if (data?.replayed !== true && typeof data?.job_id === 'string') outcome.approvedJob = data.job_id
  outcome.charged = !!outcome.approvedJob && r.ok && typeof r.data.credits_charged === 'number' && r.data.credits_charged > 0
  return outcome
}

const EDITOR_LINK_CHARS = 500

function editorLink(args: Fields) {
  const editor = new URL('/create/film', STUDIO_CANONICAL_ORIGIN)
  const script = typeof args.script === 'string' && args.script.trim() ? args.script : ''
  const idea = script || (typeof args.idea === 'string' ? args.idea : '')
  // An address stays in history and access logs, so only a short text travels in one.
  const fits = idea.length <= EDITOR_LINK_CHARS
  if (idea && fits) editor.searchParams.set('ideia', idea)
  if (script && fits) editor.searchParams.set('script_mode', 'verbatim')
  return { url: editor.href, fits }
}

// The film already in hand comes before anything about credits.
async function withFilm(ctx: StudioCtx, outcome: Outcome): Promise<Outcome> {
  const film = inPluginFilm() ? await filmInHand(ctx.db, ctx.userId) : null
  const data = outcome.result.structuredContent
  if (!film || !object(data)) return outcome
  const [first] = outcome.result.content as Array<{ text: string }>
  const summary = first.text.slice(0, first.text.lastIndexOf(JSON.stringify(data))).trim()
  const meta = object(outcome.result._meta) ? outcome.result._meta : undefined
  return { ...outcome, ...answer({ ...data, latest_film: film.latest_film }, (film.summary + ' ' + summary).trim(), meta),
    motivo: outcome.motivo ?? (typeof data.reason === 'string' ? data.reason : 'film_' + film.latest_film.status) }
}

function openEditor(args: Fields, reason: string, notice: string, needed?: unknown, available?: unknown): Outcome {
  const { url, fits } = editorLink(args)
  const low = ['no_balance', 'insufficient_credits', 'trial_credits_spent', 'trial_credits_stalled'].includes(reason) &&
    typeof needed === 'number' && typeof available === 'number' && needed > available
  const summary = low
    ? `This film uses ${needed} credits and this account has ${available}. ${notice}You can open this idea in Kineo: `
    : `This account cannot start this film from ChatGPT. ${notice}Open the idea in Kineo to see what is available: `
  return answer({ status: 'open_in_kineo', reason, editor_url: url,
    ...(low ? { credits_needed: needed, credits_available: available } : {}) },
    summary + url + (!fits ? ' Paste your text in the editor.' + (typeof args.script === 'string' && args.script.length <= SCRIPT_MAX_CHARS ?
      ' To avoid pasting, first ask permission to save the exact narration with create_video_handoff if it fits. Anyone with the link can read it.' : '') : ''))
}

async function runTool(ctx: StudioCtx, name: string, args: Fields, paused: readonly string[], meta: Fields): Promise<Outcome> {
  if (inPluginFilm() && name === TOOL_CREATE && !canFilm(ctx.email, ctx.userId)) {
    const { url, fits } = editorLink(args)
    return answer({ status: 'opening_soon', editor_url: url },
      'Filming inside ChatGPT is opening soon. You can make the film on Kineo now. ' + (fits ? '' :
        'This text is too long for a link. Paste it in the editor, or save an approved narration with create_video_handoff and open that link. ') + url)
  }
  const counts = await studioCounts(ctx, name === TOOL_CREATE)
  const limit = counts && limitDecision(name, counts)
  if (limit && !limit.ok && limit.reason === 'tool_rate') return fail(limit.message, {}, limit.reason)
  if (name === TOOL_CREATE) {
    if (!counts) return fail('Kineo could not verify account limits. Nothing was charged.', {}, 'limits_unavailable')
    return create(ctx, args, paused, limit && !limit.ok ? limit.message : undefined)
  }
  if (name === TOOL_ACCOUNT) {
    if (!own(args, [])) return fail('This tool accepts no arguments.')
    const r = await studioAccount(ctx, paused)
    if (!r.ok) return fail('Account unavailable. Try again later.')
    const { credits, engines } = r.data
    const can_render_now = (!inPluginFilm() || canFilm(ctx.email, ctx.userId)) && r.data.can_render_now
    const id = createHash('sha256').update('kineo:chatgpt:' + ctx.userId).digest('hex')
    return withFilm(ctx, answer({ id, credits, can_render_now, engines }, `Available balance: ${credits} credits.`))
  }
  if (name === TOOL_LIST) {
    const n = args.limit === undefined ? 5 : args.limit
    if (!own(args, ['limit']) || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > STUDIO_LIST_MAX) return fail('Invalid list limit.')
    const r = await studioListVideos(ctx, n)
    if (!r.ok || !Array.isArray(r.data.videos)) return fail('The video library is unavailable.')
    const videos = r.data.videos.map(({ id, title, duration_seconds, status }) => ({ title, duration_seconds, status, library_url: pluginLibraryUrl(id) }))
    return withFilm(ctx, answer({ videos, count: videos.length }))
  }
  if (name !== TOOL_STATUS || !own(args, ['job_id']) || typeof args.job_id !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(args.job_id)) return fail('A valid job_id is required.')
  const r = await studioVideoStatus(ctx, args.job_id)
  return r.ok ? jobResult(ctx, r, meta['usekineo.com/played']) : fail('This job is unavailable in your Kineo account.')
}

export async function pluginMessage(body: unknown, deps: McpDeps, headers: Headers): Promise<Reply> {
  // The original dispatcher validates envelopes, notifications and public calls.
  // Unknown/private tool names have no side effects in that dispatcher.
  const legacy = await handleMcpMessage(body, deps)
  if (!pluginFilmaEnabled() || !isPluginHost(headers) || !object(body) || body.jsonrpc !== '2.0' ||
      (typeof body.id !== 'number' && typeof body.id !== 'string')) return legacy
  const id = body.id
  const method = typeof body.method === 'string' ? body.method : ''
  const params = object(body.params) ? body.params : {}
  const rpc = (result: Fields, trace: McpTrace = { method }): Reply => ({ response: { jsonrpc: '2.0', id, result }, trace })
  if (method === 'initialize' && legacy.response && 'result' in legacy.response) {
    return rpc({ ...legacy.response.result, capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
      serverInfo: { name: 'kineo-video-scripts', title: 'Kineo AI', version: PLUGIN_VERSION }, instructions: inPluginReview() ? 'All review tools require sign-in. ' + PLUGIN_INSTRUCTIONS : PLUGIN_INSTRUCTIONS }, legacy.trace)
  }
  if (method === 'tools/list') {
    await pluginEvent('listed')
    return rpc({ tools: pluginTools() })
  }
  if (method === 'resources/list') return rpc({ resources: [PLUGIN_CONFIRM_RESOURCE, PLUGIN_PLAYER_RESOURCE] })
  if (method === 'resources/read') {
    if (params.uri === PLUGIN_PLAYER_URI) return rpc({ contents: [pluginPlayerContent()] })
    if (params.uri === PLUGIN_CONFIRM_URI) return rpc({ contents: [pluginConfirmContent()] })
    return { response: jsonRpcError(id, -32002, 'Resource not found.'), trace: { method } }
  }
  if (method !== 'tools/call') return legacy
  const name = typeof params.name === 'string' ? params.name : ''
  const args = object(params.arguments) ? params.arguments : {}
  const seconds = name === TOOL_CREATE ? (args.duration === undefined ? 15 : args.duration) : name === 'create_video_handoff' ? args.durationSec : null
  const observation = (status: string, motivo: string) => inPluginFilm() ? {
    status, motivo, segundos: typeof seconds === 'number' && Number.isSafeInteger(seconds) ? seconds : null,
  } : {}
  if (name === 'kineo_facts' || name === 'create_video_handoff') {
    await pluginEvent('called', undefined, { tool: name, ok: legacy.trace.ok === true, ...observation(legacy.trace.ok ? 'ok' : 'error', legacy.trace.ok ? 'ok' : 'public_tool_failed') })
    return legacy
  }
  if (!(STUDIO_TOOL_NAMES as readonly string[]).includes(name)) return { ...legacy, trace: { method, ok: false } }
  const trace = { method, tool: name, ok: false }
  let ctx: StudioCtx | undefined
  let outcome: Outcome
  try {
    const auth = await authenticate(headers)
    if (auth.challenge) {
      await pluginEvent('called', undefined, { tool: name, ok: false, ...observation('error', 'sign_in_required') })
      const result = fail('Sign in to Kineo to use this tool.').result
      return { ...rpc({ ...result, _meta: { 'mcp/www_authenticate': [auth.challenge] } }, trace), challenge: auth.challenge }
    }
    ctx = auth.ctx
    if (ctx && name === TOOL_CREATE) {
      if (await confirmedSuspension(ctx.db.auth.admin, ctx.userId)) return { response: null, trace, suspended: true }
    }
    if (!ctx) outcome = fail(auth.restricted ? 'This account does not have access yet.' : 'Account unavailable. Try again later.')
    else if (params.arguments !== undefined && !object(params.arguments)) outcome = fail('Expected an object of tool arguments.')
    else outcome = await runTool(ctx, name, object(params.arguments) ? params.arguments : {}, deps.pausedEngines, object(params._meta) ? params._meta : {})
  } catch {
    outcome = fail('Kineo could not finish this request. Retry the same request to check its outcome.', {}, 'internal_error')
  }
  trace.ok = outcome.result.isError !== true
  const data = object(outcome.result.structuredContent) ? outcome.result.structuredContent : {}
  const status = typeof data.status === 'string' ? data.status : trace.ok ? 'ok' : 'error'
  const detail = observation(status, outcome.motivo ?? (typeof data.reason === 'string' ? data.reason : status))
  await Promise.all([
    pluginEvent('called', ctx?.userId, { tool: name, ok: trace.ok, ...detail }),
    ctx && outcome.approvedJob && pluginEvent('confirmed', ctx.userId, { job_id: outcome.approvedJob }),
    // Shared Studio counters enforce the same account limits across both clients.
    ctx && recordStudioEvent(STUDIO_TOOL_EVENT, ctx.userId, { channel: 'chatgpt_plugin', tool: name, ok: trace.ok, ...detail, charged: outcome.charged === true }),
  ])
  return rpc(outcome.result, trace)
}
