// ═══════════════════════════════════════════════════════════════════════════
// LANDING-UTM-CAMPAIGN-1012 (VOLTA kineo 3d 10/12 20:59) — Lista fechada de
// `utm_medium` e `utm_campaign` aceitos em `landing_session_started`.
//
// POR QUE LISTA FECHADA E NÃO REGEX LIVRE:
//   Uma regex de slug (`^[a-z0-9_-]+$`) ainda admite nome em slug (`john-doe`),
//   telefone em dígitos (`5511999998888`) e UUID (`550e8400-...`), violando
//   "nada de PII" no evento de pouso. Fonte única usada tanto no cliente
//   (`components/SourceCapture.tsx`) quanto no coletor do servidor
//   (`app/api/events/route.ts`) antes da gravação no banco.
// ═══════════════════════════════════════════════════════════════════════════

export const CHATGPT_BUSINESS_AGENT_SOURCE = 'chatgpt_business_agent'
export const CHATGPT_BUSINESS_AGENT_CAMPAIGN = 'kineo_chatgpt_business_agent'

/** Identifica um link marcado da campanha. A etiqueta pode ser copiada. */
export function isChatgptBusinessAgentLanding(source: unknown, campaign: unknown): boolean {
  return source === CHATGPT_BUSINESS_AGENT_SOURCE && campaign === CHATGPT_BUSINESS_AGENT_CAMPAIGN
}

/** Mantém as outras atribuições e remove os campos reservados de uma marca incompleta. */
export function removeIncompleteBusinessAgentTag(params: URLSearchParams): URLSearchParams {
  if (isChatgptBusinessAgentLanding(params.get('utm_source'), params.get('utm_campaign'))) return params
  if (params.get('utm_source') === CHATGPT_BUSINESS_AGENT_SOURCE) params.delete('utm_source')
  if (params.get('utm_campaign') === CHATGPT_BUSINESS_AGENT_CAMPAIGN) params.delete('utm_campaign')
  if (params.get('intent_campaign') === CHATGPT_BUSINESS_AGENT_CAMPAIGN) params.delete('intent_campaign')
  return params
}

export const APPROVED_LANDING_UTM_MEDIUMS: ReadonlySet<string> = new Set([
  'dm',
  'social',
  'video',
  'video_desc',
  'email',
  'referral',
  'cpc',
  'organic',
])

export const APPROVED_LANDING_UTM_CAMPAIGNS: ReadonlySet<string> = new Set([
  // Dia do Impulso (11/12 e repetição 15–16/12)
  'impulso',
  // Tarefa kineo-youtube-3-por-dia (11 a 24/12) mede por utm_campaign=misterio_1012; fora da lista o rótulo virava null.
  'misterio_1012',
  // Ponte (Instagram DM / Bio / YouTube / marca-d'água)
  'ponte_1012',
  // Seven edited cuts of the same public episode. Only fixed day labels.
  'tico_1612_d1', 'tico_1612_d2', 'tico_1612_d3', 'tico_1612_d4',
  'tico_1612_d5', 'tico_1612_d6', 'tico_1612_d7',
  'radio_1212',
  'bio',
  'yt_related',
  'free_fast',
  'serie_submersa',
  // E-mails de entrega / falha / véspera do trial (PONTE-LINKS c)
  'video_ready',
  'video_ready_next',
  'failure_recovery',
  'failure_recovery_footer',
  'trial_eve',
  'trial_eve_footer',
  // Google Search Ads (lib/growth/googleAdsTeste0111.ts)
  'gs_kling4',
  'gs_seedance',
  'gs_veo',
  // Plugin ChatGPT / Conector Claude / handoff IA (lib/gptHandoff.ts)
  'kineo_chatgpt_plugin',
  CHATGPT_BUSINESS_AGENT_CAMPAIGN,
  'kineo_claude_connector',
  'kineo_gpt_store',
  'kineo_assistant_link',
  'kineo_paste_page',
  // E-mails de recuperação de checkout / cartão e ciclo do trial
  'checkout_recovery',
  'checkout_hot_nudge',
  'card_declined',
  'card_declined_retry',
  'card_declined_pack',
  'trial_d0',
  'trial_ending',
  'trial_ending_failed_by_us',
  'trial_ending_stalled',
  'trial_downgraded_loss',
  'trial_loss_burned_film',
  'trial_loss_burned_film_library',
  'trial_1usd_loss',
  'trial_1usd_loss_burned',
  'trial_offer_d5',
  'trial_offer_d5_library',
  'trial_1usd_d5',
  'trial_offer_d10',
  'trial_offer_d10_library',
  'trial_1usd_d10',
  'trial_extended',
])

/** Normaliza um `utm_source` de URL para rótulo curto e comparável. */
export function normalizedUtmSource(raw: string | null): string | null {
  const token = (raw ?? '').trim().toLowerCase().slice(0, 80)
  return token || null
}

// The browser accepts free-form UTM labels. Validate the channel before using
// its original landing spelling (e.g. chatgpt.com). A slug alone can be PII.
const ARRIVAL_CHANNELS = new Set([
  'chatgpt.com', 'chat.openai.com', 'theresanaiforthat.com', 'google.com', 'instagram.com',
  'youtube.com', 'facebook.com', 'tiktok.com', 'claude.ai', 'perplexity.ai', 'gemini.google.com',
  'chatgpt', 'openai', 'chatgpt_plugin', CHATGPT_BUSINESS_AGENT_SOURCE,
  'claude', 'claude_connector', 'claude_studio_connector', 'perplexity', 'gemini', 'copilot',
  'google', 'google-keep', 'gmail', 'bing', 'bing.com', 'microsoft', 'duckduckgo', 'yahoo',
  'instagram', 'ig', 'facebook', 'fb', 'meta', 'tiktok', 'youtube', 'x', 'twitter', 'linkedin',
  'reddit', 'pinterest', 'whatsapp', 'telegram', 'threads', 'taaft', 'producthunt', 'affiliate',
  'claude_guide', 'generate_in_claude', 'partners', 'badge', 'widget', 'video_ready', 'winback_email',
  'share', 'watermark', 'kineo_user', 'film_share', 'owner_share', 'email', 'lifecycle', 'newsletter',
])

export function allowedArrivalUtmSource(raw: string | null): string | null {
  const token = normalizedUtmSource(raw)
  return token && ARRIVAL_CHANNELS.has(token) ? token : null
}

export function allowedLandingUtmMedium(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const token = raw.trim().toLowerCase()
  return APPROVED_LANDING_UTM_MEDIUMS.has(token) ? token : null
}

export function allowedLandingUtmCampaign(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const token = raw.trim().toLowerCase()
  return APPROVED_LANDING_UTM_CAMPAIGNS.has(token) ? token : null
}

/**
 * Validação no coletor `/api/events` antes de gravar `landing_session_started`:
 * só passam rótulos da lista fechada aprovada. Qualquer valor fora da lista
 * (nome em slug, telefone, UUID, e-mail, HTML, superfície interna) vira `null`.
 */
export function sanitizarUtmPouso(
  eventName: string,
  metadata: Record<string, unknown>,
): void {
  if (eventName !== 'landing_session_started') return
  const hasInternalSurface =
    typeof metadata.surface === 'string' && metadata.surface.trim().length > 0
  if ('utm_medium' in metadata) {
    metadata.utm_medium = hasInternalSurface
      ? null
      : allowedLandingUtmMedium(metadata.utm_medium)
  }
  if ('utm_campaign' in metadata) {
    metadata.utm_campaign = hasInternalSurface
      ? null
      : allowedLandingUtmCampaign(metadata.utm_campaign)
  }
  // A dupla separa o link da campanha de um referrer genérico do ChatGPT.
  if (!hasInternalSurface && isChatgptBusinessAgentLanding(metadata.utm_source, metadata.utm_campaign)) {
    metadata.source = CHATGPT_BUSINESS_AGENT_SOURCE
  } else {
    if (metadata.source === CHATGPT_BUSINESS_AGENT_SOURCE) metadata.source = metadata.referrer_host ?? null
    if (metadata.utm_source === CHATGPT_BUSINESS_AGENT_SOURCE) metadata.utm_source = null
    if (metadata.utm_campaign === CHATGPT_BUSINESS_AGENT_CAMPAIGN) metadata.utm_campaign = null
  }
}
