/** Client presentation only. Financial authority stays with the server. */
export interface VideoQualityFailure {
  generationId: string
  reason: string
  refunded: boolean
  refundConfirmed: boolean
  claimReleased: boolean
  noDebit: boolean
  narrationSeconds?: number
  suggestedWords?: number
  canEdit: boolean
  retryable: false
}

/** Only offer edits after the same generation has a confirmed settlement. */
export function shortNarrationExit(failure: VideoQualityFailure | null, language: string) {
  if (failure?.reason !== 'narration_over_short_clip' || !failure.canEdit || !failure.refundConfirmed ||
      !failure.refunded || !failure.claimReleased || failure.noDebit) return null
  const message = shortNarrationCopy(language)
  if (failure.suggestedWords !== undefined) {
    const n = failure.suggestedWords
    const target = {
      pt: 'Tente usar cerca de ' + n + ' palavras no total.',
      es: 'Prueba con unas ' + n + ' palabras en total.',
      de: 'Versuche es mit insgesamt etwa ' + n + ' Wörtern.',
      fr: 'Visez environ ' + n + ' mots en tout.',
      it: 'Prova con circa ' + n + ' parole in tutto.',
      ru: 'Ориентир по числу слов: ' + n + '.',
      he: 'נסו להגיע לכ-' + n + ' מילים בסך הכול.',
      nl: 'Probeer het met ongeveer ' + n + ' woorden in totaal.',
      pl: 'Spróbuj zmieścić się w około ' + n + ' słowach.',
    }
    message.detail += ' ' + (Object.hasOwn(target, language) ? target[language as keyof typeof target] : 'Aim for about ' + n + ' words in total.')
  }
  if (failure.narrationSeconds !== undefined) {
    const seconds = new Intl.NumberFormat(['pt','es','fr','de','it','ru','he','nl','pl'].includes(language) ? language : 'en', { maximumFractionDigits: 1 }).format(failure.narrationSeconds)
    return { ...message, title: message.title + ' (' + seconds + ' s)' }
  }
  return message
}

function shortNarrationCopy(language: string) {
  switch (language) {
    case 'es': return { title: 'La narración supera los 15 segundos', detail: 'Prueba con una acción y un final breve.', settled: 'Te devolvimos los créditos.', edit: 'Editar la historia' }
    case 'de': return { title: 'Der Text dauert länger als 15 Sekunden', detail: 'Versuche es mit einer Handlung und einem kurzen Schluss.', settled: 'Deine Credits wurden zurückgebucht.', edit: 'Geschichte bearbeiten' }
    case 'fr': return { title: 'La narration dépasse 15 secondes', detail: 'Essayez une seule action et une fin courte.', settled: 'Vos crédits ont été remboursés.', edit: 'Modifier mon histoire' }
    case 'it': return { title: 'La narrazione supera i 15 secondi', detail: 'Prova una sola azione e un finale breve.', settled: 'I crediti sono stati restituiti.', edit: 'Modifica la storia' }
    case 'ru': return { title: 'Озвучка длиннее 15 секунд', detail: 'Попробуйте одно действие и короткий финал.', settled: 'Кредиты возвращены.', edit: 'Изменить историю' }
    case 'he': return { title: 'הקריינות ארוכה מ-15 שניות', detail: 'נסו פעולה אחת וסיום קצר.', settled: 'הקרדיטים שלכם הוחזרו.', edit: 'עריכת הסיפור' }
    case 'nl': return { title: 'De vertelling duurt langer dan 15 seconden', detail: 'Probeer één actie en een kort einde.', settled: 'Je credits zijn teruggezet.', edit: 'Mijn verhaal bewerken' }
    case 'pl': return { title: 'Narracja trwa dłużej niż 15 sekund', detail: 'Spróbuj jednej akcji i krótkiego zakończenia.', settled: 'Twoje kredyty wróciły.', edit: 'Edytuj moją historię' }
    case 'pt': return { title: 'A narração passou de 15 segundos', detail: 'Tente uma ação e um final curto.', settled: 'Seus créditos foram devolvidos.', edit: 'Editar história' }
    default: return { title: 'The narration ran over 15 seconds', detail: 'Try one action and a short ending.', settled: 'Your credits were returned.', edit: 'Edit my story' }
  }
}

const safeGenerationId = (value: unknown): string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{8,100}$/.test(value) ? value : ''

export function parseVideoQualityFailure(value: unknown, expectedGenerationId?: string): VideoQualityFailure | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const data = value as Record<string, unknown>
  if (data.qualityCheckFailed !== true && data.sceneRetryPending !== true) return null
  const expected = safeGenerationId(expectedGenerationId)
  const received = safeGenerationId(data.generationId)
  const identityMatches = !!received && (!expected || expected === received)
  const financialResult = identityMatches && data.sceneRetryPending !== true
  const refunded = financialResult && data.refunded === true
  const refundConfirmed = financialResult && data.refundConfirmed === true
  const claimReleased = financialResult && data.claimReleased === true
  const noDebit = financialResult && data.noDebit === true
  return {
    generationId: expected || received,
    reason: typeof data.reason === 'string' && /^[a-z0-9_:-]{1,80}$/i.test(data.reason) ? data.reason : 'quality_check_failed',
    refunded, refundConfirmed, claimReleased, noDebit,
    ...(financialResult && data.reason === 'narration_over_short_clip' && typeof data.suggestedWords === 'number' &&
      Number.isSafeInteger(data.suggestedWords) && data.suggestedWords > 0 && data.suggestedWords <= 80 ? { suggestedWords: data.suggestedWords } : {}),
    ...(financialResult && data.reason === 'narration_over_short_clip' && typeof data.narrationSeconds === 'number' &&
      data.narrationSeconds > 15.5 && data.narrationSeconds < 600 ? { narrationSeconds: data.narrationSeconds } : {}),
    canEdit: noDebit || (refunded && refundConfirmed && claimReleased),
    retryable: false,
  }
}

/** Never clear another tab's newer generation, even under the same user key. */
export function qualityFailureOwnsSnapshot(failure: VideoQualityFailure, value: unknown): boolean {
  if (!failure.canEdit || !value || typeof value !== 'object' || Array.isArray(value)) return false
  const snapshot = value as Record<string, unknown>
  const payload = snapshot.composePayload
  return !!payload && typeof payload === 'object' && !Array.isArray(payload) &&
    (payload as Record<string, unknown>).generationId === failure.generationId
}
