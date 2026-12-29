import { homeFilmDraftFromPath, GUEST_FILM_DRAFT_KEY_PREFIX } from '@/lib/create/homeFilmSignupReceipt'
import { buildSignupCreationPreview, type SignupCreationPreview } from '@/lib/growth/signupCreationPreview'

// KINEO-CADASTRO-RASCUNHO-0812 — o visitante escreve em /create/film e vai ao
// cadastro só com ?draft=<id>&volta=1 no redirect; o texto fica no navegador
// (saveGuestFilmDraft em lib/create/publicEditor.ts). Sem esta leitura o cartão
// "Your idea is waiting" sumia. Mesma chave e mesmo prazo de restoreFilm, para
// o cartão nunca prometer um rascunho que o editor não vai reabrir.
export { GUEST_FILM_DRAFT_KEY_PREFIX }
export const GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS = 2 * 3600_000

type StorageReader = Pick<Storage, 'getItem'>

/**
 * Prévia do rascunho guardado, só quando a URL não trouxe prova própria
 * (assim nunca há dois cartões) e só para rascunho com texto e com menos de 2 h.
 */
export function buildSignupGuestFilmPreview(
  nextDestination: string,
  urlProof: SignupCreationPreview | null,
  storage: StorageReader,
  now: number = Date.now(),
): SignupCreationPreview | null {
  if (urlProof) return null
  const draftId = homeFilmDraftFromPath(nextDestination)
  if (!draftId) return null
  try {
    const raw = storage.getItem(GUEST_FILM_DRAFT_KEY_PREFIX + draftId)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { draft?: { text?: unknown; verbatim?: unknown }; at?: unknown } | null
    const text = typeof parsed?.draft?.text === 'string' ? parsed.draft.text.trim() : ''
    if (!text) return null
    const at = parsed?.at
    if (typeof at !== 'number' || at > now || now - at >= GUEST_FILM_SIGNUP_PREVIEW_MAX_AGE_MS) return null
    return buildSignupCreationPreview(
      new URLSearchParams({
        prompt: text,
        ...(parsed?.draft?.verbatim === true ? { script_mode: 'verbatim' } : {}),
      }),
    )
  } catch {
    return null
  }
}
