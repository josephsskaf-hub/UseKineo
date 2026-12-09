// KINEO-FILME-NO-STRIPE-0912 — dono 09/12 17:45: "temos um fluxo ruim no pagamento agora entao, vamos arrumar".
// Medido pela CEO em 09/12 (14 dias): 30 pessoas abriram o Stripe, 2 pagaram, as 2 tinham filme pronto; 24 das 30 nunca voltaram.
// A página do Stripe mostrava só o raio azul genérico (CHECKOUT_VISUAL_PROOF) ao lado de "Kineo — Starter". A isca da casa é o
// filme pronto sobre o tema da pessoa: quem tem filme concluído passa a ver a miniatura DESSE filme e a linha
// 'Keep making films like "<título>"' antes do texto do plano. Preço, crédito e desconto não mudam: só imagem e texto do item.
//
// Este arquivo é PURO (sem rede, sem banco): o guardião scripts/test-pagamento-fluxo-0912.mjs o executa.
//
// Por que pode ir ao Stripe: é o filme da PRÓPRIA compradora, mostrado só a ela, a miniatura pública que o nosso bucket
// `renders` já serve (https://<projeto>.supabase.co/storage/v1/object/public/renders/...jpg). Nunca URL assinada, nunca host de
// fornecedor (a URL da fal expira), nunca o vídeo, nunca o prompt.

export const CHECKOUT_FILM_PROOF_0912_VERSION = 'checkout_film_proof_0912' as const

/** A chave. false = o item do Stripe volta a ser exatamente o da main (raio + texto do plano). */
export const CHECKOUT_FILM_PROOF_0912_LIGADO = true

/** Rótulo do filme na descrição: corta em ~40 caracteres. */
export const FILM_LABEL_MAX_0912 = 40

/** Caminho público do Supabase Storage. Só objeto público: `/object/sign/` (assinada) e `/object/authenticated/` ficam fora. */
const PUBLIC_STORAGE_PREFIX = '/storage/v1/object/public/'
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i

/** Host do nosso Supabase, lido de NEXT_PUBLIC_SUPABASE_URL. null se ausente ou inválido. */
export function supabaseStorageHost0912(supabaseUrl: string | null | undefined): string | null {
  if (!supabaseUrl) return null
  try {
    const u = new URL(supabaseUrl)
    if (u.protocol !== 'https:') return null
    return u.hostname.toLowerCase()
  } catch {
    return null
  }
}

/**
 * A miniatura só sai daqui se for: https, do host do NOSSO Supabase, objeto público do Storage, imagem, sem query string
 * (nenhum token/assinatura) e sem credencial na URL. Qualquer outra coisa = null (o item volta ao raio da casa).
 */
export function publicFilmThumbnailUrl0912(raw: unknown, supabaseUrl: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim()
  if (!value || value.length > 1500) return null
  const host = supabaseStorageHost0912(supabaseUrl)
  if (!host) return null
  let u: URL
  try {
    u = new URL(value)
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null
  if (u.hostname.toLowerCase() !== host) return null
  if (u.port || u.username || u.password) return null
  if (u.search || u.hash || value.includes('?') || value.includes('#')) return null
  if (!u.pathname.startsWith(PUBLIC_STORAGE_PREFIX)) return null
  if (!IMAGE_EXT.test(u.pathname)) return null
  return u.toString()
}

/** Título (ou tema) do filme em uma linha, sem aspas, cortado em ~40 caracteres. null se vazio. */
export function filmLabel0912(title: unknown, topic: unknown): string | null {
  for (const candidate of [title, topic]) {
    if (typeof candidate !== 'string') continue
    const line = candidate
      .split(/\r?\n/)[0]
      .replace(/["“”«»]/g, '')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    if (!line) continue
    if (line.length <= FILM_LABEL_MAX_0912) return line
    const cut = line.slice(0, FILM_LABEL_MAX_0912 - 1)
    const atSpace = cut.lastIndexOf(' ')
    return `${(atSpace >= 24 ? cut.slice(0, atSpace) : cut).replace(/[\s,.;:–—-]+$/, '')}…`
  }
  return null
}

export type FilmRow0912 = {
  title?: unknown
  topic?: unknown
  thumbnail_url?: unknown
  thumb_url?: unknown
}

export type CheckoutFilmProof0912 = {
  imageUrl: string
  label: string | null
  version: typeof CHECKOUT_FILM_PROOF_0912_VERSION
}

/**
 * Das linhas concluídas da pessoa (mais nova primeiro), a primeira com miniatura pública válida. null = sem filme ou sem
 * miniatura válida: o item do Stripe fica igual ao de hoje.
 */
export function resolveCheckoutFilmProof0912(
  rows: readonly FilmRow0912[] | null | undefined,
  supabaseUrl: string | null | undefined,
  ligado: boolean = CHECKOUT_FILM_PROOF_0912_LIGADO,
): CheckoutFilmProof0912 | null {
  if (!ligado || !Array.isArray(rows)) return null
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue
    const imageUrl = publicFilmThumbnailUrl0912(row.thumbnail_url, supabaseUrl) ?? publicFilmThumbnailUrl0912(row.thumb_url, supabaseUrl)
    if (!imageUrl) continue
    return { imageUrl, label: filmLabel0912(row.title, row.topic), version: CHECKOUT_FILM_PROOF_0912_VERSION }
  }
  return null
}

/**
 * A descrição do item: o filme dela na frente, o texto do plano de hoje depois. Sem filme (ou sem título), o texto do plano
 * fica idêntico. Não promete nada novo: só lembra o filme que ela já fez.
 */
export function filmProofDescription0912(proof: CheckoutFilmProof0912 | null, planDescription: string): string {
  if (!proof?.label) return planDescription
  return `Keep making films like "${proof.label}" · ${planDescription}`
}

/** As imagens do item: a miniatura do filme dela, ou o raio da casa de sempre. */
export function checkoutLineItemImages0912(proof: CheckoutFilmProof0912 | null, fallbackImageUrl: string): string[] {
  return [proof?.imageUrl ?? fallbackImageUrl]
}
