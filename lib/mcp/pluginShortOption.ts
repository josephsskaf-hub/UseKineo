import { checarFalaDoFilmeCurto } from '@/lib/durationByEngine'
import { parseUserScript } from '@/lib/scriptParser'
import { NARRATION_LANGUAGE_CODES, resolveNarrationLanguage } from '@/lib/textLanguage'
import { STUDIO_CANONICAL_ORIGIN } from '@/lib/mcp/studioLaunch'
import { durationsFor, estimateCredits, lengthsFor, STUDIO_IDEA_MAX_CHARS, STUDIO_SCRIPT_MAX_CHARS,
  type CreateVideoInput, type StudioBalance } from '@/lib/mcp/studioMcp'
import { FILM_ENGINES } from '@/lib/mcp/pluginTools'

type Fields = Record<string, unknown>

export function filmCorrection(args: Fields, paused: readonly string[]) {
  const idea = typeof args.idea === 'string' ? args.idea.trim() : ''
  const script = typeof args.script === 'string' ? args.script.trim() : ''
  if (!idea && !script || idea && script) return ['text_required', 'Send one idea or one exact narration on its own.']
  if (idea.length > STUDIO_IDEA_MAX_CHARS) return ['idea_too_long', `Ask for a shorter brief and resend it as idea in at most ${STUDIO_IDEA_MAX_CHARS} characters.`]
  if (script.length > STUDIO_SCRIPT_MAX_CHARS) return ['script_too_long', `Ask for a shorter narration and resend it as script in at most ${STUDIO_SCRIPT_MAX_CHARS} characters.`]
  const engine = FILM_ENGINES.find(e => e === (args.engine ?? 'seedance'))
  if (!engine || paused.includes(engine)) return [engine ? 'engine_paused' : 'invalid_engine',
    paused.includes('seedance') ? 'Check kineo_account and ask the person to choose an available engine before resending.' :
      'Ask whether to use Standard and resend with engine set to seedance if they agree.']
  if ('duration' in args && (typeof args.duration !== 'number' || !durationsFor(engine).includes(args.duration)))
    return ['invalid_duration', `Ask the person to choose a length and resend duration as ${durationsFor(engine).join(' or ')} seconds.`]
  if ('aspect' in args && (args.aspect !== '9:16' && args.aspect !== '16:9' || engine === 'hollywood' && args.aspect !== '9:16'))
    return ['invalid_aspect', 'Ask whether a vertical film works and resend with aspect set to 9:16 if they agree.']
  if ('language' in args && !(NARRATION_LANGUAGE_CODES as readonly unknown[]).includes(args.language))
    return ['invalid_language', 'Resend language as a two-letter code such as de for German or en for English.']
  if ('title' in args && (typeof args.title !== 'string' || args.title.length > 120)) return ['invalid_title', 'Resend with a title of up to 120 characters or leave it out.']
  return ['invalid_options', 'Resend just the idea or script and the supported film settings shown by kineo_account.']
}

// Only recognize an unsupported resolution to explain it. Never submit it.
export function resolutionRequest(args: Fields) {
  const fields = ['resolution', 'quality', 'aspect', 'engine', 'duration'].filter(key => args[key] === '1080p')
  if (!fields.length) return
  const copy = { ...args }
  for (const key of fields) delete copy[key]
  return copy
}

export function scriptExceedsShort(input: CreateVideoInput) {
  if (input.scriptMode !== 'verbatim') return false
  const narration = parseUserScript(input.prompt).narration
  const language = resolveNarrationLanguage(input.language, input.prompt).language
  return !checarFalaDoFilmeCurto({ engine: 'seedance', seconds: 15, verbatim: true, narration, language }).ok
}

export function shortOption(input: CreateVideoInput, balance: StudioBalance, paused: readonly string[],
  reason: string, credits: number, retryOf?: string) {
  const cost = estimateCredits('seedance', 15, balance.regra)
  if (!balance.canRender || balance.credits < cost || paused.includes('seedance') ||
      !lengthsFor('seedance', '9:16', balance.payingPlan).includes(15)) return
  const adapt = scriptExceedsShort(input)
  const needsBrief = adapt && input.prompt.length > STUDIO_IDEA_MAX_CHARS
  const text = needsBrief ? {} : input.scriptMode === 'verbatim' && !adapt ? { script: input.prompt } : { idea: input.prompt }
  const settings = { ...text, duration: 15, engine: 'seedance', aspect: '9:16', language: input.language,
    ...(input.title ? { title: input.title } : {}), ...(retryOf ? { retry_of: retryOf } : {}) }
  const plans_url = STUDIO_CANONICAL_ORIGIN + '/pricing'
  const lead = reason === 'resolution_unavailable' ? '1080p cannot be selected here.' :
    reason === 'no_balance' ? `This length uses ${credits} credits and this account has ${balance.credits}.` :
    'The requested settings are unavailable for this account.'
  const summary = lead + (reason === 'no_balance' ? ' That is enough for a 15-second film now.' :
    ` This account has enough credits for a 15-second film now.`) +
    ' Ask whether to make the 15-second version here, or open Kineo for plans.' +
    ` The alternative is vertical Standard (9:16) for ${cost} credits.` +
    (adapt ? ' Ask permission to let Kineo shorten the narration while keeping the story by sending idea instead of script.' : '') +
    (needsBrief ? ` First agree on a brief of at most ${STUDIO_IDEA_MAX_CHARS} characters and add it as idea.` : '') +
    ' Only after they choose it, request a new review without confirmation. Plans: ' + plans_url
  return { summary, data: { status: 'fits_shorter', reason, credits_available: balance.credits,
    ...(reason === 'no_balance' ? { credits_needed: credits } : {}), shorter_credits: cost,
    ...(needsBrief ? { shorter_settings: settings, needs_brief: true } : { shorter_args: settings }), plans_url } }
}
