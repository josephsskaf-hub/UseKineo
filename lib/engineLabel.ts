import { GEMINI_OMNI_NOME_PUBLICO_2511 } from './cinematic/geminiNaEsteiraChave2511'

// KINEO-SELO-MOTOR-2026-08-28 — pedido do fundador, na hora em que um
// Seedance de 25 caracteres saiu perfeito: "cada vídeo no My Videos tem que
// dizer qual motor foi usado — hoje a pessoa tem que adivinhar".
//
// Princípio da casa (Log de sacadas): SELO HONESTO É ATIVO DE MARCA — badge
// do motor = motor real, sempre. Este arquivo é a ÚNICA tradução de
// `videos.quality_mode` para nome público de motor; duplicar esse mapa numa
// tela seria plantar o dia em que um card mente o motor.
//
// Nomes públicos conforme o padrão de 15/08 (Veo 3.1, Kling 2.5, Kling 3
// ex-Hollywood, Seedance 1.5, Kineo 1 ex-Fast, MiniMax H3, Omni Flash,
// Avatar ex-AI Presenter).
const MAPA: Record<string, string> = {
  fast: 'Kineo 1',
  cinematic_ai: 'Seedance 1.5',
  cinematic_kling: 'Kling 2.5',
  cinematic_veo: 'Veo 3.1',
  cinematic_hollywood: 'Kling 3',
  cinematic_h3: 'MiniMax H3',
  cinematic_h3max: 'MiniMax H3 Max', // KINEO-H3MAX-2026-10-13
  cinematic_omni: 'Omni Flash',
  cinematic_s25: 'Seedance 2.5',
  cinematic_sora: 'Sora',
  avatar: 'Avatar',
  presenter: 'Avatar',
  // KINEO-ADS-V2-2026-09-28 — anúncio v2: as fotos do cliente animadas (Kling O3 / Seedance 2.0 / H3) e montadas.
  ads_v2: 'Studio Ads',
  // Tiers legados pré-vitrine: rodavam no mesmo pipeline do Kineo 1 com
  // stock — rotular como o motor real, não como o nome de tier morto.
  basic: 'Kineo 1',
  basic_ai: 'Kineo 1',
  pro: 'Kineo 1',
}

// KINEO-H3-TURBO-ABRE-0511 — o filme padrão vende na chave 'seedance' e quality 'cinematic_ai', mas anima no H3 Max Turbo: o selo vem do modelo
// que o claim assinado guarda. Filme antigo, reserva de texto, filme grátis e Kling 4 não entram: seguem com o selo de sempre.
const H3_TURBO_FAL_MODEL = 'minimax/h3-max-turbo/image-to-video'
const H3_TURBO_T2V_FAL_MODEL = 'minimax/h3-max-turbo/text-to-video' // KINEO-SEEDANCE-SAI-1111 — selo honesto: cena que rodou no H3 Turbo t2v
const OMNI_FAL_PREFIX = 'google/gemini-omni-flash/' // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 — selo honesto de filme padrão em blocos Omni
export function engineUsedDoFilmePadrao(claim: { quality?: unknown; falModels?: unknown; response?: Record<string, unknown> | null } | null | undefined): 'h3_max_turbo' | 'omni' | null {
  if (!claim || claim.quality !== 'cinematic_ai' || !Array.isArray(claim.falModels) || claim.falModels.length === 0) return null
  if (claim.response?.kling4_paid || claim.response?.kling4_trial) return null
  if (claim.falModels.every((m) => typeof m === 'string' && m.startsWith(OMNI_FAL_PREFIX))) return 'omni' // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612
  return claim.falModels.includes(H3_TURBO_FAL_MODEL) || claim.falModels.includes(H3_TURBO_T2V_FAL_MODEL) /* KINEO-SEEDANCE-SAI-1111 */ ? 'h3_max_turbo' : null
}

import { MOTORES_0201 } from './cinematic/motorPadrao0201'
const deliveredLabels: Record<string, string> = {
  ...Object.fromEntries(Object.entries(MOTORES_0201).map(([k, m]) => [k, m.nome])),
  omni: GEMINI_OMNI_NOME_PUBLICO_2511, s25: 'Seedance 2.5', sora: 'Sora', avatar: 'Avatar',
  h3_max_reference: 'MiniMax H3 Max', h3_max: 'MiniMax H3 Max', h3: 'MiniMax H3', kineo1: 'Kineo 1', kling25: 'Kling 2.5',
  vidu_q4: 'Vidu Q4', kling4: 'Kling 4.0', kling3: 'Kling 3',
  h3_max_turbo: 'MiniMax H3 Turbo', // KINEO-H3-TURBO-ABRE-0511
  seedance15_fallback: 'Seedance 1.5', seedance15_cap: 'Seedance 1.5',
  seedance: 'Seedance 1.5', seedance2: 'Seedance 2', veo31: 'Veo 3.1',
}
const receiptAlias = (code: string) => code === 'gemini_omni_flash' ? 'omni' : code === 'seedance15' ? 'seedance' : code
const knownLabel = (code: string) => Object.prototype.hasOwnProperty.call(deliveredLabels, code) ? deliveredLabels[code] : null

/** Only a known receipt, including a list of distinct verified engines, can be persisted or exposed as actual. */
export function recordedFilmEngine(value?: string | null): string | null {
  const code = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (!code) return null
  if (knownLabel(code)) return code
  if (!code.startsWith('mixed:')) return null
  const codes = code.slice(6).split(',')
  const labels = codes.map(knownLabel)
  return codes.length > 1 && labels.every(Boolean) && new Set(labels).size === codes.length ? 'mixed:' + codes.sort().join(',') : null
}

// Decode provider aliases only when reading. The persistence validator above stays unchanged.
function displayedFilmEngine(value?: string | null) {
  const raw = typeof value === 'string' ? value.trim().toLowerCase() : ''
  const alias = raw.startsWith('mixed:') ? 'mixed:' + raw.slice(6).split(',').map(receiptAlias).join(',') : receiptAlias(raw)
  return recordedFilmEngine(alias)
}

export function engineLabelFor(qualityMode: string | null | undefined, engineUsed?: string | null): string | null {
  const actual = displayedFilmEngine(engineUsed)
  if (actual?.startsWith('mixed:')) return 'Multiple engines · ' + actual.slice(6).split(',').map(knownLabel).join(' + ')
  if (actual) return knownLabel(actual)
  const quality = typeof qualityMode === 'string' ? qualityMode.trim().toLowerCase() : ''
  return quality && Object.prototype.hasOwnProperty.call(MAPA, quality) ? MAPA[quality] : null
}

export type FilmEngineEvent = { engine_used?: unknown; motor_real?: unknown; motores?: unknown }

export function isLegacyFreeFilmFallback(code: string | null) {
  return code === 'seedance15_fallback' || code === 'seedance15_cap'
}

/** A cost marker can retain a legacy code after a different provider delivered the film. */
export function verifiedFilmEngine(videoCode: string | null | undefined, event?: FilmEngineEvent) {
  const video = displayedFilmEngine(videoCode)
  if (video && !isLegacyFreeFilmFallback(video)) return video

  const eventCode = typeof event?.engine_used === 'string' ? displayedFilmEngine(event.engine_used) : null
  if (isLegacyFreeFilmFallback(eventCode)) {
    const real = typeof event?.motor_real === 'string' ? displayedFilmEngine(event.motor_real) : null
    return real === 'h3_max_turbo' || real === 'seedance' ? real : null
  }
  return eventCode
}

/** A quality selects a workflow. It does not identify the provider that delivered a film. */
export function requestedFilmModeLabel(quality: string) {
  return quality === 'cinematic_ai' ? 'Filme padrão' : engineLabelFor(quality)
}

// KINEO-RESERVA-H3-0611 — a reserva do filme grátis leva o selo do motor que rodou de verdade. Kling 4 entregue não entra.
export function engineDaReservaDoGratis(claim: { falModels?: unknown; response?: Record<string, unknown> | null } | null | undefined): 'h3_max_turbo' | null {
  const teste = claim?.response?.kling4_trial as { engine_used?: unknown } | undefined
  if (!teste || (teste.engine_used !== 'seedance15_fallback' && teste.engine_used !== 'seedance15_cap')) return null
  return Array.isArray(claim?.falModels) && (claim.falModels.includes('minimax/h3-max-turbo/image-to-video') || claim.falModels.includes(H3_TURBO_T2V_FAL_MODEL) /* KINEO-SEEDANCE-SAI-1111 */) ? 'h3_max_turbo' : null
}
