import { ENGINE_RETIRED_REASON, engineRetired, type EngineRetirement } from '../engineLaunch'
import { engineLabelFor } from '../engineLabel'
import { FILME_15S_MOTOR_NOME_0212, FILME_15S_SEM_H3_0212, type ModoFilme15sSemH30212 } from './filme15sSemH30212'

/** Public offer for Standard. First-free and manually selected engines have their own copy. */
export function standardFilm15Offer(
  duration: number, aspect: string, mode: ModoFilme15sSemH30212 = FILME_15S_SEM_H3_0212,
  language: 'en' | 'pt' | 'fr' | 'de' = 'en',
): string | null {
  if (mode !== 'public' || duration !== 15 || aspect !== '9:16') return null
  const omni = engineLabelFor(null, 'omni')
  const backup = FILME_15S_MOTOR_NOME_0212 === omni ? engineLabelFor(null, 'kling4') : omni
  switch (language) {
    case 'pt': return `${FILME_15S_MOTOR_NOME_0212} primeiro, com ${backup} como reserva`
    case 'fr': return `${FILME_15S_MOTOR_NOME_0212} en premier, puis ${backup} en secours`
    case 'de': return `zuerst ${FILME_15S_MOTOR_NOME_0212}, bei Bedarf ${backup}`
    default: return `${FILME_15S_MOTOR_NOME_0212} first, with ${backup} as backup`
  }
}

/** Retired Film models retain their existing refusal and offer metadata outside the public short-film format. */
export function standardFilmRetirementOffer(
  retired: EngineRetirement | null, duration: number, aspect: string,
): EngineRetirement | null {
  const offer = standardFilm15Offer(duration, aspect)
  if (!retired || !offer) return retired
  return {
    ...retired,
    alternative: { ...retired.alternative, label: 'Standard' },
    message: `${retired.label} is no longer available for new films. Nothing was charged. Your existing ${retired.label} films stay in your library. Try Standard. For 15 seconds in 9:16 without a star photo: ${offer}.`,
  }
}

/** Presentation only. The cinematic API owns the refusal, retry and charge result. */
export function filmDispatchErrorMessage(
  status: number, body: unknown, duration: number, aspect: string, ui = 'en',
): string | undefined {
  if (!body || typeof body !== 'object') return undefined
  const result = body as Record<string, unknown>
  const message = typeof result.error === 'string' ? result.error : undefined
  if (status === 422 && duration === 15 && result.reason === 'film_engine_unavailable' &&
      result.freeAttemptUnavailable === true && result.charged === false && result.retryable === false) {
    switch (ui) {
      case 'pt': return 'O filme grátis está indisponível agora. Esta tentativa não usou créditos. Se seu primeiro filme não chegou, fale com o suporte da Kineo.'
      case 'es': return 'La película gratis no está disponible ahora. Este intento no usó créditos. Si no recibiste tu primera película, contacta con el equipo de Kineo.'
      case 'de': return 'Der Gratisfilm ist gerade nicht verfügbar. Dieser Versuch hat keine Credits verbraucht. Falls dein erster Film fehlt, melde dich beim Kineo-Support.'
      case 'fr': return 'Le film gratuit est indisponible pour le moment. Cet essai n’a utilisé aucun crédit. Si votre premier film n’est pas arrivé, contactez le support Kineo.'
      case 'it': return 'Il film gratuito non è disponibile al momento. Questo tentativo non ha usato crediti. Se non hai ricevuto il primo film, contatta l’assistenza Kineo.'
      default: return message
    }
  }
  if (status !== 410 || result.reason !== ENGINE_RETIRED_REASON || result.charged !== false) return message
  const retired = engineRetired(typeof result.engine === 'string' ? result.engine : null)
  const offer = standardFilmRetirementOffer(retired, duration, aspect)
  return offer && offer !== retired ? offer.message : message
}
