// KINEO-SHARE-LIBRARY-0912 — dono 09/12: "melhora o botao share, deixa ele mais atualizados aos lugares que podemos mandar hoje".
//
// O botão antigo chamava navigator.share com `/history#v-<id>`: a Library DO DONO. Quem recebia o link caía no login e não
// via filme nenhum. Agora são dois caminhos honestos:
//   1. POSTAR o vídeo (onde Shorts vivem hoje): TikTok, YouTube Shorts, Instagram Reels. Essas redes não aceitam link de
//      vídeo de fora; a pessoa sobe o MP4. O botão baixa o MP4 e abre a página de envio da rede (ele não posta sozinho).
//   2. MANDAR O LINK: só da página pública /v/<id>, que existe apenas depois do clique explícito da pessoa
//      (POST /api/video/visibility → videos.published_at). Sem página publicada, nenhum link sai.
// Funções puras: testadas em scripts/test-share-library-0912.mjs.

export type PostDestino = {
  id: 'tiktok' | 'youtube' | 'instagram'
  label: string
  color: string
  uploadUrl: string
}

/** Página de envio de cada rede. O botão baixa o MP4 e abre esta página; quem posta é a pessoa. */
export const POST_DESTINOS: readonly PostDestino[] = [
  { id: 'tiktok', label: 'TikTok', color: '#ff0050', uploadUrl: 'https://www.tiktok.com/tiktokstudio/upload' },
  { id: 'youtube', label: 'YouTube Shorts', color: '#ff0033', uploadUrl: 'https://www.youtube.com/upload' },
  { id: 'instagram', label: 'Instagram Reels', color: '#e1306c', uploadUrl: 'https://www.instagram.com/' },
] as const

export type LinkDestinoId =
  | 'whatsapp'
  | 'telegram'
  | 'x'
  | 'facebook'
  | 'linkedin'
  | 'reddit'
  | 'threads'
  | 'bluesky'
  | 'email'

export type LinkDestino = { id: LinkDestinoId; label: string; color: string }

export const LINK_DESTINOS: readonly LinkDestino[] = [
  { id: 'whatsapp', label: 'WhatsApp', color: '#25d366' },
  { id: 'telegram', label: 'Telegram', color: '#2aabee' },
  { id: 'x', label: 'X', color: '#e7e9ea' },
  { id: 'facebook', label: 'Facebook', color: '#1877f2' },
  { id: 'linkedin', label: 'LinkedIn', color: '#0a66c2' },
  { id: 'reddit', label: 'Reddit', color: '#ff4500' },
  { id: 'threads', label: 'Threads', color: '#c9c9c9' },
  { id: 'bluesky', label: 'Bluesky', color: '#1185fe' },
  { id: 'email', label: 'Email', color: '#aeb3b8' },
] as const

const e = encodeURIComponent

/** Texto que acompanha o link. Diz o que é, sem prometer nada. */
export function shareText(title: string | null | undefined): string {
  const t = (title ?? '').trim().replace(/\s+/g, ' ')
  const curto = t.length > 90 ? `${t.slice(0, 87).trimEnd()}…` : t
  return curto ? `${curto} — an AI film I made with Kineo` : 'An AI film I made with Kineo'
}

/** URL de compartilhamento de cada rede para um link PÚBLICO (/v/<id>). Só é chamada com a página publicada. */
export function buildLinkShareHref(dest: LinkDestinoId, url: string, text: string): string {
  switch (dest) {
    case 'whatsapp':
      return `https://wa.me/?text=${e(`${text} ${url}`)}`
    case 'telegram':
      return `https://t.me/share/url?url=${e(url)}&text=${e(text)}`
    case 'x':
      return `https://x.com/intent/post?text=${e(text)}&url=${e(url)}`
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}`
    case 'reddit':
      return `https://www.reddit.com/submit?url=${e(url)}&title=${e(text)}`
    case 'threads':
      return `https://www.threads.com/intent/post?text=${e(`${text} ${url}`)}`
    case 'bluesky':
      return `https://bsky.app/intent/compose?text=${e(`${text} ${url}`)}`
    case 'email':
      return `mailto:?subject=${e(text)}&body=${e(`${text}\n\n${url}`)}`
  }
}

/** O link só pode apontar para a página pública. Nunca para /history (a Library do dono). */
export function isShareableFilmUrl(url: string): boolean {
  try {
    const u = new URL(url)
    return /^\/v\/[0-9a-f-]{36}$/i.test(u.pathname)
  } catch {
    return false
  }
}
