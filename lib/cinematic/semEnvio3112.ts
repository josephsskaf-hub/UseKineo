// The caller has confirmed release, no accepted video and zero POSTs.
// Missing timing for a long film is optional and does not prove why planning stopped.
export function semEnvio3112(p: {
  empty: boolean; speech?: string | null; trial?: string | null
  multi: boolean; planned: boolean; retired: boolean; noFallback: boolean
}) {
  const stop = (reason: string, error: string) => ({
    reason, before_submission: true, error: error + ' Nothing started. Your credits were returned.', refunded: true, retryable: false,
  })
  if (p.empty) return stop('empty_plan', "We couldn't split your idea into scenes. Describe one action per sentence.")
  switch (p.speech) {
    case 'narration_unmeasured_kling4':
    case 'narration_measure_timeout_kling4':
      return stop('voice_unmeasured', "We couldn't measure the narration. Check the spoken words and try again in a few minutes.")
    case 'narration_short_unscaled_kling4':
      return stop('voice_short', 'The narration is too short for this film. Add a sentence.')
    case 'narration_over_kling4_15s':
      return stop('voice_long', 'The narration runs past the clip. Shorten it or choose a longer film.')
  }
  if (p.multi && !p.planned || p.trial === 'fallback_plan_unavailable')
    return stop('scene_split_failed', "We couldn't divide the scenes into clips. Simplify the action or change the duration.")
  if (['cap', 'group_cap', 'chave_reserva', 'reservation_unavailable', 'unavailable', 'duplicate', 'teto_24h'].includes(p.trial ?? ''))
    return stop('reservation_unavailable', "We couldn't reserve a filming slot. Keep your idea and come back later.")
  if (p.retired) return stop('engine_unavailable', 'This engine is unavailable. Choose another engine.')
  if (p.trial === 'provider_not_submitted' || p.planned)
    return stop('submission_not_ready', "We couldn't prepare the video request. Save your idea and try later.")
  if (p.noFallback) return stop('no_compatible_plan', "We couldn't prepare a film with these settings. Change the duration or engine.")
  return stop('before_submission', "We couldn't send your scenes for filming. Save your idea and try later.")
}
