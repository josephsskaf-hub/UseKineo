export const IMPULSO_FILM_SHARE_CAPTION = 'Made from one sentence with Kineo'
export const IMPULSO_FILM_SHARE_URL = 'https://www.usekineo.com/free?utm_source=film_share&utm_campaign=impulso&utm_medium=social'
export const IMPULSO_PUBLIC_FILM_CREATE_HREF = '/create/film?utm_source=film_share&utm_campaign=impulso&utm_medium=referral'

export const IMPULSO_FILM_SHARE_TEXT = `${IMPULSO_FILM_SHARE_CAPTION}\n${IMPULSO_FILM_SHARE_URL}`

export async function shareImpulsoFilm({
  nativeShare,
  copy,
}: {
  nativeShare?: (data: ShareData) => Promise<void>
  copy?: (text: string) => Promise<void>
}): Promise<'shared' | 'cancelled' | 'copied' | 'manual'> {
  if (nativeShare) {
    try {
      await nativeShare({ text: IMPULSO_FILM_SHARE_CAPTION, url: IMPULSO_FILM_SHARE_URL })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    }
  }
  try {
    if (copy) {
      await copy(IMPULSO_FILM_SHARE_TEXT)
      return 'copied'
    }
  } catch {
    // Clipboard permissions vary across browsers and embedded web views.
  }
  return 'manual'
}
