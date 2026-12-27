// ═══ KINEO-MCP-STUDIO-2010 — as tools do conector "Kineo Studio" e a despachante JSON-RPC (PURO) ══════════════
//
// Diferente do conector do diretório (lib/mcp/kineoMcp.ts, que NÃO renderiza), este é o conector que a pessoa adiciona
// por URL e que faz o filme de verdade na conta dela. Quatro tools:
//   kineo_account       — plano, saldo, motores com o preço em créditos por duração (read-only).
//   kineo_create_video  — pede o filme: valida aqui, confere o saldo, e o caminho REAL (deps.createVideo, em
//                         lib/mcp/studioTools.ts) chama o MESMO /api/generate-video-cinematic do site, autenticado como
//                         a pessoa — mesmas regras de plano, moderação, régua de voz, contrato de cena e cobrança.
//   kineo_video_status  — estado do pedido e, pronto, o link do filme.
//   kineo_list_videos   — os últimos filmes da pessoa.
//
// PURO: zero banco, zero rede, zero env. Tudo que toca o mundo chega por `StudioDeps`. Assim o guardião
// (scripts/test-mcp-studio-2010.mjs) executa a despachante com dependências falsas e prova: escopo do usuário,
// recusa sem saldo ANTES de chamar o caminho pago, teto por usuário, idempotência pela chave do cliente, anotações.
//
// NENHUM PREÇO DIGITADO: crédito por motor/duração vem de creditCostForDuration (a função que COBRA no site).
import { rotuloDoMotorNaData, H3_TURBO_ROTULO_DESDE } from '@/lib/gptHandoff' // KINEO-ROTULO-CHATGPT-H3-1411 — era: ENGINE_LABELS (o rótulo e o corte vêm da régua única)
import { FILME_15S_SEM_H3_0212, type ModoFilme15sSemH30212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-ROTULO-PORTA-15S-0212 — a chave da porta do filme padrão de 15 s
import { engineLabelFor } from '@/lib/engineLabel' // KINEO-ROTULO-PORTA-15S-0212 — o nome público de cada motor (selo honesto)
import { portaPublica15s0212, rotuloDaPorta15s0212, notaDaPorta15s0212 } from '@/lib/mcp/notaDaPorta15s0212' // KINEO-PLUGIN-MOTOR-HONESTO-0312 — módulo-folha (sem ciclo)
import { creditCostForDuration, type Quality } from '@/lib/credits/engineCost'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { supportedDurationsFor } from '@/lib/durationByEngine'
import { KLING4_PAID_LIVE } from '@/lib/kling4PaidPolicy' // KINEO-CONECTOR-K4-2910
import { KLING4_PAID_CREDITS } from '@/lib/kling4PaidPricing' // KINEO-CONECTOR-K4-2910
import { NARRATION_LANGUAGE_CODES } from '@/lib/textLanguage'
import {
  JSONRPC_INVALID_PARAMS,
  JSONRPC_INVALID_REQUEST,
  JSONRPC_METHOD_NOT_FOUND,
  jsonRpcError,
  negotiateProtocolVersion,
  type JsonRpcId,
  type JsonRpcResponse,
  type McpToolAnnotations,
} from '@/lib/mcp/kineoMcp'

export const STUDIO_SERVER_NAME = 'kineo-studio'
export const STUDIO_SERVER_TITLE = 'Kineo Studio'
export const STUDIO_SERVER_VERSION = '1.0.0'

export const STUDIO_INSTRUCTIONS =
  'Kineo Studio tools act on the signed-in person\'s own Kineo account. kineo_account shows the plan, credit balance and the credits each engine costs; ' +
  'kineo_create_video starts a real video render and spends that account\'s credits; it returns a job_id, and the film takes a few minutes, so call kineo_video_status with the job_id afterwards (about once a minute) until it is completed; ' +
  'kineo_list_videos lists recent films. Confirm the engine, length and credit cost with the person before calling kineo_create_video.'

// ─── Motores, formatos, durações ─────────────────────────────────────────────
export const STUDIO_ENGINES = ['seedance', 'kling', 'veo', 'hollywood', 'h3'] as const
export type StudioEngine = (typeof STUDIO_ENGINES)[number]
export const STUDIO_ENGINE_QUALITY: Readonly<Record<StudioEngine, Quality>> = {
  seedance: 'cinematic_ai',
  kling: 'cinematic_kling',
  veo: 'cinematic_veo',
  hollywood: 'cinematic_hollywood',
  h3: 'cinematic_h3',
}
export const STUDIO_DEFAULT_ENGINE: StudioEngine = 'seedance'
export const STUDIO_DURATIONS = [15, 30, 35, 60, 90] as const
/** O tamanho de quem não diz a duração: até aqui, se o saldo cobrir (KINEO-CONECTOR-TRAVA-2512). */
export const STUDIO_DEFAULT_DURATION = 35
/** Minutos, depois de o filme ficar pronto, em que o mesmo pedido sem chave do cliente ainda devolve esse filme. */
export const REPEAT_WINDOW_MINUTES = 10
export const STUDIO_FORMATS = ['film', 'product_ad', 'ugc_ad', 'kids_cartoon'] as const
export type StudioFormat = (typeof STUDIO_FORMATS)[number]
export const STUDIO_ASPECTS = ['9:16', '16:9'] as const
export const STUDIO_SCRIPT_MAX_CHARS = 6000
export const STUDIO_IDEA_MAX_CHARS = 2000
export const STUDIO_LIST_MAX = 20

// KINEO-ROTULO-CONECTOR-H3-1411 [CEO 14/11, item (d)] · KINEO-ROTULO-CHATGPT-H3-1411 — o rótulo e o corte moram agora em lib/gptHandoff.ts (ENGINE_LABELS e rotuloDoMotorNaData),
// a MESMA régua do app do ChatGPT e do conector: seedance = MiniMax H3 Turbo; filme de antes de 05/11 21:46 BRT = Seedance 1.5. Parâmetro e créditos iguais.
export function studioEngineLabel(engine: StudioEngine, criadoEm?: string | null): string {
  return rotuloDoMotorNaData(engine, criadoEm)
}

// ═══ KINEO-ROTULO-PORTA-15S-0212 [CEO 02/12: selo honesto com a porta 'public'] — o filme padrão de 15 s vertical ('seedance', formato film) entra na porta
// lib/cinematic/filme15sSemH30212: Gemini Omni Flash 1.2 primeiro, Kling 4.0 na queda, MiniMax H3 Turbo só como última reserva. Com a chave 'public', a oferta e o
// "render iniciado" dizem essa ordem; com 'internal' (só a casa) ou 'off', o texto é o de antes, byte a byte. O filme PRONTO leva o motor que o fez
// (videos.engine_used). Nomes de motor só de lib/engineLabel; o valor do parâmetro, as ferramentas e os créditos não mudam.
// KINEO-PLUGIN-MOTOR-HONESTO-0312 — portaPublica15s0212, rotuloDaPorta15s0212 e notaDaPorta15s0212 moraram aqui até 03/12; agora moram no módulo-folha
// lib/mcp/notaDaPorta15s0212.ts (o app do ChatGPT lê dali sem import circular) e são reexportadas daqui com o mesmo nome e a mesma saída.
export { portaPublica15s0212, rotuloDaPorta15s0212, notaDaPorta15s0212 }
/** O rótulo de um pedido NOVO (oferta e render iniciado): a ordem da porta quando ela vale para o pedido; senão, o de sempre. */
export function studioEngineLabelDoPedido(i: { engine: StudioEngine; seconds: number; aspect: string; format?: string | null }, modo: ModoFilme15sSemH30212 = FILME_15S_SEM_H3_0212): string {
  return portaPublica15s0212(i, modo) ? rotuloDaPorta15s0212() : studioEngineLabel(i.engine)
}
/**
 * O rótulo de um filme PRONTO: o motor que o fez (videos.engine_used). A reserva do filme grátis e da porta ('seedance15_fallback'/'seedance15_cap')
 * roda no H3 Turbo desde o corte (a mesma data da régua de lib/gptHandoff); antes dele, Seedance 1.5. Sem engine_used legível: a regra de antes (data de corte).
 */
export function studioEngineLabelDoFilme(engine: StudioEngine, criadoEm: string | null | undefined, engineUsed: string | null | undefined): string {
  const code = typeof engineUsed === 'string' ? engineUsed.trim().toLowerCase() : ''
  if (code === 'seedance15_fallback' || code === 'seedance15_cap') return Date.parse(criadoEm ?? '') >= H3_TURBO_ROTULO_DESDE ? engineLabelFor(null, 'h3_max_turbo') ?? 'Standard' : rotuloDoMotorNaData('seedance', criadoEm)
  return engineLabelFor(null, code || null) ?? studioEngineLabel(engine, criadoEm)
}

export function activeStudioEngines(pausedEngines: readonly string[]): StudioEngine[] {
  return STUDIO_ENGINES.filter((e) => e !== 'h3' && e !== 'veo' && !pausedEngines.includes(e))
}

export function durationsFor(engine: StudioEngine): number[] {
  // KINEO-CONECTOR-K4-2910 — Kling 4.0 pago só oferece 15/30/60; 35/90 a rota recusa (kling4_paid_duration_not_offered).
  if (engine === 'hollywood' && KLING4_PAID_LIVE) return Object.keys(KLING4_PAID_CREDITS).map(Number)
  const allowed = supportedDurationsFor(engine)
  return STUDIO_DURATIONS.filter((d) => allowed.includes(d) && (engine !== 'seedance' || (d >= 15 && d <= 60)))
}

/** Créditos que o site cobra deste motor nesta duração (conta paga/trial pagam igual). Sem número digitado. */
export function estimateCredits(engine: StudioEngine, seconds: number, regra?: RegraDoCredito): number {
  return creditCostForDuration(STUDIO_ENGINE_QUALITY[engine], true, seconds, regra) // KINEO-CREDITO-POR-SEGUNDO-2612 — a regra da conta; ausente = a de hoje (as páginas públicas)
}

// KINEO-CONECTOR-TRAVA-2512 — o que o site aceita para ESTE pedido: o Standard de 15 s só existe na vertical e, acima de 15 s, só com plano pago ativo.
export function lengthsFor(engine: StudioEngine, aspect: string, payingPlan?: boolean): number[] {
  return durationsFor(engine).filter((d) => engine !== 'seedance' || (d === 15 ? aspect === '9:16' : payingPlan !== false))
}
export type LengthOption = { engine: StudioEngine; aspect: string; duration: number; credits: number }
/** O filme mais longo que o saldo cobre (até `max`, quando vier). */
export function longestAffordable(engine: StudioEngine, aspect: string, bal: Pick<StudioBalance, 'credits' | 'payingPlan' | 'regra'>, max: number = Number.POSITIVE_INFINITY): LengthOption | null {
  const cabem = lengthsFor(engine, aspect, bal.payingPlan).filter((d) => d <= max && estimateCredits(engine, d, bal.regra) <= bal.credits)
  if (!cabem.length) return null
  const duration = Math.max(...cabem)
  return { engine, aspect, duration, credits: estimateCredits(engine, duration, bal.regra) }
}

// KINEO-ROTULO-PORTA-15S-0212 [revisão 03/12, achado 2] — a nota da OFERTA (notaDaPorta15s0212) mora em lib/mcp/notaDaPorta15s0212.ts desde 03/12 (KINEO-PLUGIN-MOTOR-HONESTO-0312).

/** Catálogo que kineo_account devolve: cada motor com o preço por duração. */
export function engineCatalog(pausedEngines: readonly string[], modo: ModoFilme15sSemH30212 = FILME_15S_SEM_H3_0212, regra?: RegraDoCredito): { engine: StudioEngine; label: string; note?: string; family: 'standard' | 'premium'; durations: { seconds: number; credits: number }[] }[] {
  return activeStudioEngines(pausedEngines).map((engine) => {
    const note = notaDaPorta15s0212(engine, modo) // KINEO-ROTULO-PORTA-15S-0212
    return {
      engine,
      label: studioEngineLabel(engine),
      ...(note ? { note } : {}), // KINEO-ROTULO-PORTA-15S-0212 — só com a porta 'public' e só no 'seedance'
      family: engine === 'hollywood' || engine === 'h3' ? 'premium' : 'standard',
      durations: durationsFor(engine).map((seconds) => ({ seconds, credits: estimateCredits(engine, seconds, regra) })),
    }
  })
}

/** Minutos que a pessoa deve esperar (ordem de grandeza medida no site: clássico ~3-6 min, premium ~8-15). */
export function estimatedMinutes(engine: StudioEngine, seconds: number): number {
  const premium = engine === 'hollywood' || engine === 'h3'
  const base = premium ? 8 : 3
  return base + Math.ceil(seconds / 20)
}

// ─── Tetos por usuário (o IP não serve: todo o Claude sai de 160.79.104.0/21) ─
export const TOOL_CALLS_PER_HOUR = 120
export const CREATES_PER_HOUR = 8
export const MAX_ACTIVE_JOBS = 2
/** Um job conta como "ativo" por até este tempo sem desfecho (o resgate do servidor fecha ou estorna antes disso). */
export const ACTIVE_JOB_WINDOW_MS = 30 * 60 * 1000

export type StudioCounts = { toolCallsLastHour: number; createsLastHour: number; activeJobs: number }
export type LimitDecision = { ok: true } | { ok: false; reason: 'tool_rate' | 'create_rate' | 'too_many_active'; message: string }

export function limitDecision(tool: string, counts: StudioCounts): LimitDecision {
  if (counts.toolCallsLastHour >= TOOL_CALLS_PER_HOUR) {
    return { ok: false, reason: 'tool_rate', message: `This Kineo account made ${TOOL_CALLS_PER_HOUR} connector calls in the last hour. Wait a few minutes and try again.` }
  }
  if (tool === TOOL_CREATE) {
    if (counts.createsLastHour >= CREATES_PER_HOUR) {
      return { ok: false, reason: 'create_rate', message: `This Kineo account already started ${CREATES_PER_HOUR} videos in the last hour from the connector. Wait before starting another one.` }
    }
    if (counts.activeJobs >= MAX_ACTIVE_JOBS) {
      return { ok: false, reason: 'too_many_active', message: `${MAX_ACTIVE_JOBS} videos from this connector are still rendering. Call kineo_video_status on them and start a new one when one finishes.` }
    }
  }
  return { ok: true }
}

// ─── Entrada de kineo_create_video ───────────────────────────────────────────
export type CreateVideoInput = {
  format: StudioFormat
  prompt: string
  scriptMode: 'verbatim' | 'ai'
  engine: StudioEngine
  duration: number
  language: string
  aspect: (typeof STUDIO_ASPECTS)[number]
  idempotencyKey: string | null
  title: string | null
  /** A pessoa não disse a duração: ela sai do saldo, e a chave do pedido não depende dela. */
  autoDuration?: boolean
  /** A pessoa quer mais um filme deste mesmo pedido. */
  makeAnother?: boolean
}
export type CreateValidation = { ok: true; value: CreateVideoInput } | { ok: false; error: string }

export function validateCreateInput(args: Record<string, unknown>, pausedEngines: readonly string[]): CreateValidation {
  const idea = typeof args.idea === 'string' ? args.idea.trim() : ''
  const script = typeof args.script === 'string' ? args.script.trim() : ''
  if (!idea && !script) return { ok: false, error: 'Send either idea (a topic or one-line brief) or script (the full narration).' }
  if (idea && script) return { ok: false, error: 'Send idea OR script, not both.' }
  if (idea.length > STUDIO_IDEA_MAX_CHARS) return { ok: false, error: `idea must be at most ${STUDIO_IDEA_MAX_CHARS} characters.` }
  if (script.length > STUDIO_SCRIPT_MAX_CHARS) return { ok: false, error: `script must be at most ${STUDIO_SCRIPT_MAX_CHARS} characters.` }
  const format = args.format === undefined ? 'film' : args.format
  if (typeof format !== 'string' || !(STUDIO_FORMATS as readonly string[]).includes(format)) {
    return { ok: false, error: `format must be one of ${STUDIO_FORMATS.join(', ')}.` }
  }
  const engineRaw = args.engine === undefined ? STUDIO_DEFAULT_ENGINE : args.engine
  if (typeof engineRaw !== 'string' || !(STUDIO_ENGINES as readonly string[]).includes(engineRaw)) {
    return { ok: false, error: `engine must be one of ${activeStudioEngines(pausedEngines).join(', ')}.` }
  }
  const engine = engineRaw as StudioEngine
  if (engine === 'h3' || engine === 'veo') return { ok: false, error: 'Engine retired. Use Standard or Kling. No credits charged.' }
  if (pausedEngines.includes(engine)) {
    const alt = activeStudioEngines(pausedEngines)
    return { ok: false, error: `${studioEngineLabel(engine)} (${engine}) is ${engine === 'kling' ? 'no longer available for new videos' : 'temporarily paused'}. Use ${alt.join(' or ')} instead.` } // KINEO-MOTORES-SAEM-0511
  }
  const allowed = durationsFor(engine)
  const autoDuration = args.duration === undefined
  const duration = autoDuration ? Math.max(...allowed.filter((d) => d <= STUDIO_DEFAULT_DURATION)) : Number(args.duration)
  if (!Number.isInteger(duration) || !allowed.includes(duration)) {
    return { ok: false, error: `duration for ${studioEngineLabel(engine)} must be one of ${allowed.join(', ')} seconds.` }
  }
  const languageRaw = args.language === undefined ? 'en' : args.language
  const language = typeof languageRaw === 'string' ? languageRaw.trim().toLowerCase().slice(0, 2) : ''
  if (!(NARRATION_LANGUAGE_CODES as readonly string[]).includes(language)) {
    return { ok: false, error: `language must be one of ${NARRATION_LANGUAGE_CODES.join(', ')}.` }
  }
  const aspect = args.aspect === undefined ? '9:16' : args.aspect
  if (typeof aspect !== 'string' || !(STUDIO_ASPECTS as readonly string[]).includes(aspect)) {
    return { ok: false, error: `aspect must be one of ${STUDIO_ASPECTS.join(', ')}.` }
  }
  if (engine === 'hollywood' && KLING4_PAID_LIVE && aspect !== '9:16') return { ok: false, error: 'Kling 4.0 requires 9:16. No credits charged.' }
  const modeRaw = args.script_mode
  if (modeRaw !== undefined && modeRaw !== 'verbatim' && modeRaw !== 'ai') return { ok: false, error: 'script_mode must be verbatim or ai.' }
  const scriptMode: 'verbatim' | 'ai' = modeRaw === 'verbatim' || modeRaw === 'ai' ? modeRaw : script ? 'verbatim' : 'ai'
  const keyRaw = args.idempotency_key
  if (keyRaw !== undefined && (typeof keyRaw !== 'string' || !/^[A-Za-z0-9_.:-]{8,120}$/.test(keyRaw))) {
    return { ok: false, error: 'idempotency_key must be 8-120 characters (letters, digits, - _ . :).' }
  }
  if (args.make_another !== undefined && typeof args.make_another !== 'boolean') return { ok: false, error: 'make_another must be true or false.' }
  const titleRaw = args.title
  if (titleRaw !== undefined && (typeof titleRaw !== 'string' || titleRaw.length > 120)) return { ok: false, error: 'title must be at most 120 characters.' }
  return {
    ok: true,
    value: {
      format: format as StudioFormat,
      prompt: script || idea,
      scriptMode,
      engine,
      duration,
      language,
      aspect: aspect as (typeof STUDIO_ASPECTS)[number],
      idempotencyKey: typeof keyRaw === 'string' ? keyRaw : null,
      title: typeof titleRaw === 'string' && titleRaw.trim() ? titleRaw.trim() : null,
      ...(autoDuration ? { autoDuration } : {}),
      ...(args.make_another === true ? { makeAnother: true } : {}),
    },
  }
}

// ─── As tools ────────────────────────────────────────────────────────────────
export const TOOL_ACCOUNT = 'kineo_account'
export const TOOL_CREATE = 'kineo_create_video'
export const TOOL_STATUS = 'kineo_video_status'
export const TOOL_LIST = 'kineo_list_videos'
export const STUDIO_TOOL_NAMES = [TOOL_ACCOUNT, TOOL_CREATE, TOOL_STATUS, TOOL_LIST] as const

export type StudioTool = {
  name: string
  title: string
  description: string
  inputSchema: Record<string, unknown>
  annotations: McpToolAnnotations
}

export function buildStudioTools(opts: { pausedEngines: readonly string[]; regra?: RegraDoCredito }): StudioTool[] {
  const catalog = engineCatalog(opts.pausedEngines, undefined, opts.regra)
  const engines = catalog.map((c) => c.engine)
  const priceLine = catalog
    .map((c) => `${c.engine} = ${c.label} (${c.durations.map((d) => `${d.seconds}s: ${d.credits} cr`).join(', ')})${c.note ? ` — ${c.note}` : ''}`) // KINEO-ROTULO-PORTA-15S-0212
    .join('; ')
  const lengths = Array.from(new Set(catalog.flatMap((c) => c.durations.map((d) => d.seconds)))).sort((a, b) => a - b) // só o que algum motor aceita
  const accountTitle = 'Get my Kineo plan, credits and engines'
  const createTitle = 'Create a video in my Kineo account'
  const statusTitle = 'Check a Kineo video job'
  const listTitle = 'List my recent Kineo videos'
  return [
    {
      name: TOOL_ACCOUNT,
      title: accountTitle,
      description:
        "Returns the signed-in person's Kineo plan, credit balance, whether they can render right now, and every available engine with the credits it costs per film length. " +
        'Read-only; call it before kineo_create_video to confirm the balance covers the chosen engine and length.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { title: accountTitle, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: TOOL_CREATE,
      title: createTitle,
      description:
        'Starts a REAL video render in the person\'s own Kineo account and spends their credits — the same rules, moderation and price as pressing Generate in Kineo Studio. ' +
        `Credits per engine and length: ${priceLine}. ` +
        'Send idea (a topic; Kineo writes the narration) or script (the exact narration, read verbatim). ' +
        'The call returns a job_id; the film itself takes several minutes, so tell the person it is rendering and call kineo_video_status with the job_id about once a minute until status is completed. ' +
        `Leave duration out to get the longest film up to ${STUDIO_DEFAULT_DURATION}s that the balance covers. ` +
        'If the balance does not cover the film, nothing is charged and the response says which length fits, with a link to the plans page. ' +
        `While the film of a request is being made, and up to ${REPEAT_WINDOW_MINUTES} minutes after it is ready, the same request returns the same job_id and is not charged again; with an idempotency_key that holds every time the key is sent. ` +
        'A request that ended without a film can be sent again once its credits are back. ' +
        'Set make_another to true only when the person asks for one more film from the same request: it is charged as a new film. ' +
        `Formats: film renders now; product_ad, ugc_ad and kids_cartoon are not available through the connector yet and return a Kineo Studio link instead of charging.`,
      inputSchema: {
        type: 'object',
        properties: {
          idea: { type: 'string', maxLength: STUDIO_IDEA_MAX_CHARS, description: 'Topic or one-line brief. Kineo writes a narration sized for the length and engine.' },
          script: { type: 'string', maxLength: STUDIO_SCRIPT_MAX_CHARS, description: 'The full narration, read exactly as written. Use idea OR script.' },
          format: { type: 'string', enum: [...STUDIO_FORMATS], default: 'film', description: 'film = narrated short film (available now). Other formats return a Studio link without charging.' },
          engine: { type: 'string', enum: engines, default: STUDIO_DEFAULT_ENGINE, description: `Video engine: ${catalog.map((c) => `${c.engine} = ${c.label}${c.note ? ` (${c.note})` : ''}`).join(', ')}. Use ${STUDIO_DEFAULT_ENGINE} unless the person names another.` },
          duration: { type: 'integer', enum: lengths, description: `Film length in seconds. Allowed per engine: ${catalog.map((c) => `${c.engine}: ${c.durations.map((d) => d.seconds).join('/')}`).join('; ')}. Leave it out to get the longest one, up to ${STUDIO_DEFAULT_DURATION}, that the balance covers.` },
          language: { type: 'string', enum: [...NARRATION_LANGUAGE_CODES], default: 'en', description: 'Narration language code.' },
          aspect: { type: 'string', enum: [...STUDIO_ASPECTS], default: '9:16', description: '9:16 vertical for Shorts/TikTok/Reels unless the person asks for widescreen (16:9). Use 9:16 for Kling 4.0.' },
          script_mode: { type: 'string', enum: ['verbatim', 'ai'], description: 'verbatim = narrate the script word for word (default when script is sent); ai = let Kineo structure the text (default for idea).' },
          title: { type: 'string', maxLength: 120, description: 'Optional short title for the person\'s library.' },
          idempotency_key: { type: 'string', minLength: 8, maxLength: 120, description: 'Client-chosen key for this request. Repeating it returns the same job instead of charging again; a new film needs a new key.' },
          make_another: { type: 'boolean', description: 'true only when the person asks for one more film from a request already sent. It is charged as a new film. If you send idempotency_key, send a new one with it.' },
        },
        additionalProperties: false,
      },
      annotations: { title: createTitle, readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true }, // gasta crédito; a repetição do pedido não gasta de novo
    },
    {
      name: TOOL_STATUS,
      title: statusTitle,
      description:
        'Returns the state of a video job started with kineo_create_video: processing (with elapsed minutes), completed (with the video URL and the library link), failed (credits returned) or refunded. ' +
        'Poll about once a minute; how long a film takes depends on the engine and the length.',
      inputSchema: {
        type: 'object',
        properties: { job_id: { type: 'string', minLength: 8, maxLength: 100, description: 'The job_id returned by kineo_create_video.' } },
        required: ['job_id'],
        additionalProperties: false,
      },
      annotations: { title: statusTitle, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    {
      name: TOOL_LIST,
      title: listTitle,
      description: `Lists the person's most recent Kineo videos (newest first, up to ${STUDIO_LIST_MAX}) with status, length, engine and video URL when ready. Read-only.`,
      inputSchema: {
        type: 'object',
        properties: { limit: { type: 'integer', minimum: 1, maximum: STUDIO_LIST_MAX, default: 5, description: 'How many videos to return.' } },
        additionalProperties: false,
      },
      annotations: { title: listTitle, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
  ]
}

// ─── Despachante ─────────────────────────────────────────────────────────────
export type StudioToolResult =
  | { ok: true; data: Record<string, unknown>; summary?: string }
  | { ok: false; error: string; details?: Record<string, unknown> }

/** `payingPlan`: plano pago ativo (false = o site só faz o Standard de 15 s para esta conta; ausente = não se sabe). */
export type StudioBalance = { credits: number; plan: string; canRender: boolean; reason?: string; payingPlan?: boolean; /** KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito da conta */ regra?: RegraDoCredito }

export type StudioDeps = {
  user: { id: string; email: string | null }
  pausedEngines: readonly string[]
  plansUrl: string
  /** Contagens para o teto por usuário; null = não deu para contar (create falha fechado, leituras seguem). */
  counts: (tool: string) => Promise<StudioCounts | null>
  balance: () => Promise<StudioBalance | null>
  /** KINEO-CREDITO-POR-SEGUNDO-2612 — a regra da conta, para a lista de preços da ferramenta; ausente = a de hoje. */
  creditRule?: () => Promise<RegraDoCredito>
  account: () => Promise<StudioToolResult>
  /** O mesmo pedido já gravado (null = é um pedido novo). Lido antes dos tetos e do saldo: repetir não é filme novo. */
  replay?: (input: CreateVideoInput) => Promise<StudioToolResult | null>
  createVideo: (input: CreateVideoInput, estimate: number) => Promise<StudioToolResult>
  videoStatus: (jobId: string) => Promise<StudioToolResult>
  listVideos: (limit: number) => Promise<StudioToolResult>
}

export type StudioTrace = { method: string | null; tool?: string; ok?: boolean; client?: string; protocol?: string; refused?: string; credits?: number; replayed?: boolean }

function toolText(result: Record<string, unknown>, isError: boolean, summary?: string): Record<string, unknown> {
  const json = JSON.stringify(result, null, 1)
  return { content: [{ type: 'text', text: summary ? `${summary}\n\n${json}` : json }], structuredContent: result, ...(isError ? { isError: true } : {}) }
}
function toolError(message: string, details?: Record<string, unknown>): Record<string, unknown> {
  return toolText({ error: message, ...(details ?? {}) }, true, message)
}

/** O saldo não cobre: quanto custa, quanto a pessoa tem, nada cobrado e o filme mais longo que cabe. O link dos planos vem por último. */
function noBalance(input: CreateVideoInput, estimate: number, bal: StudioBalance, plansUrl: string): Record<string, unknown> {
  const fit = bal.canRender
    ? longestAffordable(input.engine, input.aspect, bal) ?? longestAffordable(input.engine, '9:16', bal) ?? longestAffordable(STUDIO_DEFAULT_ENGINE, '9:16', bal)
    : null
  const cost = `This ${input.duration}-second film costs ${estimate} credits`
  const why = !bal.canRender && bal.reason ? `${bal.reason} ${cost}.` : `${cost} and the account has ${bal.credits}.`
  const send = fit ? [`duration ${fit.duration}`, ...(fit.engine !== input.engine ? [`engine ${fit.engine}`] : []), ...(fit.aspect !== input.aspect ? [`aspect ${fit.aspect}`] : [])].join(', ') : ''
  const fits = fit ? `The longest film this balance covers is ${fit.duration} seconds for ${fit.credits} credits (send ${send}).` : 'No film length fits this balance.'
  return toolError(`${why} Nothing was charged. ${fits} Plans with more credits: ${plansUrl}`, { plans_url: plansUrl, credits_needed: estimate, credits_available: bal.credits, plan: bal.plan, longest_that_fits: fit })
}

async function callStudioTool(name: string, args: Record<string, unknown>, deps: StudioDeps): Promise<{ result: Record<string, unknown>; ok: boolean; refused?: string; credits?: number; replayed?: boolean }> {
  const counts = await deps.counts(name)
  const limit = counts ? limitDecision(name, counts) : null
  if (limit && !limit.ok && limit.reason === 'tool_rate') return { ok: false, refused: limit.reason, result: toolError(limit.message) }
  if (!counts && name === TOOL_CREATE) {
    return { ok: false, refused: 'counts_unavailable', result: toolError('Kineo could not check this account\'s limits right now. Try again in a minute; nothing was charged.') }
  }

  if (name === TOOL_ACCOUNT) {
    if (Object.keys(args).length) return { ok: false, result: toolError('kineo_account accepts no arguments.') }
    const r = await safe(() => deps.account())
    return r.ok ? { ok: true, result: toolText(r.data, false, r.summary) } : { ok: false, result: toolError(r.error, r.details) }
  }
  if (name === TOOL_LIST) {
    const raw = args.limit === undefined ? 5 : Number(args.limit)
    if (!Number.isInteger(raw) || raw < 1 || raw > STUDIO_LIST_MAX) return { ok: false, result: toolError(`limit must be an integer from 1 to ${STUDIO_LIST_MAX}.`) }
    const r = await safe(() => deps.listVideos(raw))
    return r.ok ? { ok: true, result: toolText(r.data, false, r.summary) } : { ok: false, result: toolError(r.error, r.details) }
  }
  if (name === TOOL_STATUS) {
    const jobId = typeof args.job_id === 'string' ? args.job_id.trim() : ''
    if (!/^[A-Za-z0-9_-]{8,100}$/.test(jobId)) return { ok: false, result: toolError('job_id is required (the value returned by kineo_create_video).') }
    const r = await safe(() => deps.videoStatus(jobId))
    return r.ok ? { ok: true, result: toolText(r.data, false, r.summary) } : { ok: false, result: toolError(r.error, r.details) }
  }

  // kineo_create_video
  const v = validateCreateInput(args, deps.pausedEngines)
  if (!v.ok) return { ok: false, refused: 'invalid_input', result: toolError(v.error) }
  const input = v.value
  if (input.format !== 'film') {
    const studio = `${deps.plansUrl.replace(/\/pricing.*$/, '')}/studio?utm_source=claude_studio_connector&format=${input.format}`
    return {
      ok: false,
      refused: 'format_not_available',
      result: toolError(`${input.format} is not available through the connector yet. Nothing was charged. The person can make it in Kineo Studio: ${studio}`, { open_in_studio: studio, format: input.format }),
    }
  }
  // KINEO-CONECTOR-TRAVA-2512 — a repetição vem antes dos tetos e do saldo: não é filme novo, e o 1º filme já pode ter gasto os créditos.
  const known = await safe(async () => (deps.replay ? deps.replay(input) : null))
  if (known && !known.ok) return { ok: false, refused: typeof known.details?.reason === 'string' ? known.details.reason : 'replay_unavailable', result: toolError(known.error, known.details) }
  if (known) return { ok: true, replayed: true, result: toolText(known.data, false, known.summary) }
  if (limit && !limit.ok) return { ok: false, refused: limit.reason, result: toolError(limit.message) }
  const bal = await deps.balance()
  if (!bal) return { ok: false, refused: 'balance_unavailable', result: toolError('Kineo could not read this account\'s balance right now. Try again in a minute; nothing was charged.') }
  if (input.autoDuration) {
    const best = longestAffordable(input.engine, input.aspect, bal, STUDIO_DEFAULT_DURATION)
    input.duration = best?.duration ?? Math.min(input.duration, ...lengthsFor(input.engine, input.aspect, bal.payingPlan))
  }
  const estimate = estimateCredits(input.engine, input.duration, bal.regra)
  if (!bal.canRender || bal.credits < estimate) {
    return { ok: false, refused: 'no_balance', result: noBalance(input, estimate, bal, deps.plansUrl) }
  }
  const r = await safe(() => deps.createVideo(input, estimate))
  if (!r.ok) return { ok: false, refused: typeof r.details?.reason === 'string' ? r.details.reason : 'create_failed', result: toolError(r.error, r.details) }
  if (r.data.replayed === true) return { ok: true, replayed: true, result: toolText(r.data, false, r.summary) }
  if (r.data.parked === true) return { ok: true, result: toolText(r.data, false, r.summary) } // na fila: nada cobrado ainda
  const charged = typeof r.data.credits_charged === 'number' ? r.data.credits_charged : estimate
  const shorter = input.autoDuration && input.duration < STUDIO_DEFAULT_DURATION ? ` No length was given, so Kineo chose ${input.duration} seconds, the longest up to ${STUDIO_DEFAULT_DURATION} that this engine, account and balance allow.` : ''
  return { ok: true, credits: charged, result: toolText(r.data, false, r.summary ? `${r.summary}${shorter}` : r.summary) }
}

async function safe<T extends StudioToolResult | null>(fn: () => Promise<T>): Promise<T | StudioToolResult> {
  try {
    return await fn()
  } catch {
    return { ok: false, error: 'Kineo could not complete this request right now. Try again in a minute.' }
  }
}

/** Uma mensagem JSON-RPC → uma resposta (null = notificação, a rota devolve 202). A autenticação já aconteceu na rota. */
export async function handleStudioMessage(msg: unknown, deps: StudioDeps): Promise<{ response: JsonRpcResponse | null; trace: StudioTrace }> {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return { response: jsonRpcError(null, JSONRPC_INVALID_REQUEST, 'Invalid request: expected a JSON-RPC 2.0 object.'), trace: { method: null } }
  }
  const m = msg as Record<string, unknown>
  const hasId = 'id' in m && (typeof m.id === 'string' || typeof m.id === 'number')
  const id: JsonRpcId = hasId ? (m.id as string | number) : null
  const method = typeof m.method === 'string' ? m.method : null
  if (!method) {
    if ('result' in m || 'error' in m) return { response: null, trace: { method: null } }
    return { response: jsonRpcError(id, JSONRPC_INVALID_REQUEST, 'Invalid request: missing method.'), trace: { method: null } }
  }
  if (!hasId) return { response: null, trace: { method } }
  if (m.jsonrpc !== '2.0') return { response: jsonRpcError(id, JSONRPC_INVALID_REQUEST, 'Invalid request: jsonrpc must be "2.0".'), trace: { method } }
  const params = (m.params && typeof m.params === 'object' ? m.params : {}) as Record<string, unknown>

  switch (method) {
    case 'initialize': {
      const protocolVersion = negotiateProtocolVersion(params.protocolVersion)
      const clientInfo = (params.clientInfo && typeof params.clientInfo === 'object' ? params.clientInfo : {}) as Record<string, unknown>
      const client = [clientInfo.name, clientInfo.version].filter((v) => typeof v === 'string').join('/').slice(0, 80) || undefined
      return {
        response: {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion,
            capabilities: { tools: { listChanged: false } },
            serverInfo: { name: STUDIO_SERVER_NAME, title: STUDIO_SERVER_TITLE, version: STUDIO_SERVER_VERSION },
            instructions: STUDIO_INSTRUCTIONS,
          },
        },
        trace: { method, client, protocol: protocolVersion },
      }
    }
    case 'ping':
      return { response: { jsonrpc: '2.0', id, result: {} }, trace: { method } }
    case 'tools/list':
      return { response: { jsonrpc: '2.0', id, result: { tools: buildStudioTools({ pausedEngines: deps.pausedEngines, regra: await deps.creditRule?.() }) } }, trace: { method } }
    case 'tools/call': {
      const name = typeof params.name === 'string' ? params.name : ''
      if (!(STUDIO_TOOL_NAMES as readonly string[]).includes(name)) {
        return { response: jsonRpcError(id, JSONRPC_INVALID_PARAMS, `Unknown tool: ${name.slice(0, 64) || '(none)'}. Available: ${STUDIO_TOOL_NAMES.join(', ')}.`), trace: { method, tool: name.slice(0, 64) } }
      }
      if (params.arguments !== undefined && (!params.arguments || typeof params.arguments !== 'object' || Array.isArray(params.arguments))) {
        return { response: jsonRpcError(id, JSONRPC_INVALID_PARAMS, 'Tool arguments must be an object.'), trace: { method, tool: name, ok: false } }
      }
      const args = (params.arguments ?? {}) as Record<string, unknown>
      const { result, ok, refused, credits, replayed } = await callStudioTool(name, args, deps)
      return { response: { jsonrpc: '2.0', id, result }, trace: { method, tool: name, ok, refused, credits, ...(replayed ? { replayed } : {}) } }
    }
    case 'resources/list':
      return { response: { jsonrpc: '2.0', id, result: { resources: [] } }, trace: { method } }
    case 'resources/templates/list':
      return { response: { jsonrpc: '2.0', id, result: { resourceTemplates: [] } }, trace: { method } }
    case 'prompts/list':
      return { response: { jsonrpc: '2.0', id, result: { prompts: [] } }, trace: { method } }
    default:
      return { response: jsonRpcError(id, JSONRPC_METHOD_NOT_FOUND, `Method not found: ${method.slice(0, 64)}`), trace: { method: method.slice(0, 64) } }
  }
}
