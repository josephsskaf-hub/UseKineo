// RECUSA-DIZ-A-VERDADE-3112. Shared by the studio and both server routes.
export const RECUSA_DIZ_A_VERDADE_3112: 'public' | 'off' = 'public'
export const recusaAtiva3112 = () => RECUSA_DIZ_A_VERDADE_3112 === 'public'
export const WRITER_MESSAGE_3112 = "Our writer couldn't turn this into a film. Tell us in one or two sentences who is in it and what happens."

export function origem3112(reason: unknown) {
  switch (reason) {
    case 'model_refused_topic': case 'declined_again': return 'writer'
    case 'content_moderation_blocked': case 'content_not_allowed': case 'sexual_content_refused': return 'moderation'
    default: return null
  }
}

// Only a transport error or an unavailable service permits raw input.
export function foraDoAr3112(status: number) {
  return status === 408 || status === 429 || status >= 500
}

export function mesmaIdeia3112(a: string, b: string) {
  const normal = (s: string) => s.trim().replace(/\s+/g, ' ')
  return normal(a) === normal(b)
}
