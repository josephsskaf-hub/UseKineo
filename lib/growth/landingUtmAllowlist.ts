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
  'ponte_1012',
  'bio',
  'yt_related',
  'free_fast',
  'video_ready',
  'video_ready_next',
  'failure_recovery',
  'failure_recovery_footer',
  'trial_eve',
  'trial_eve_footer',
  'serie_submersa',
])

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
}
