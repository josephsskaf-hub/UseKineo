// IDEIA-DA-ABA-2512 — o que a pessoa escreveu fica nesta aba até virar filme ou ela apagar: recarregar, abrir os planos ou trocar de tela não some com a ideia.
import { GUEST_FILM_DRAFT_KEY_PREFIX } from '@/lib/growth/signupGuestFilmPreview'

// Só nesta aba, só para quem escreveu (a mesma conta, ou visitante) e por um dia. O texto nunca vai ao endereço nem ao servidor.
const CHAVE = 'kineo:ideia-da-aba', PRAZO = 24 * 3600_000

export type IdeiaDaAba = {
  tela: 'home' | 'film' | 'cartoon'
  texto: string
  /** A ideia que veio no link, quando houve. A mesma chegada devolve o que a pessoa editou; outra chegada traz a ideia nova. */
  base?: string
  /** Só esta volta do login pode retomar as edições da conta. */
  retomada?: string
  /** O que a própria tela sabe ler de volta. */
  ajustes?: unknown
}

/** Caixa vazia só apaga o que é da própria conta: quem entrou depois na mesma aba não leva embora o rascunho de quem saiu. */
function minha(dono: string | null): boolean {
  try { return JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')?.dono === dono } catch { return true }
}

export function guardarIdeiaDaAba(dono: string | null, ideia: IdeiaDaAba): void {
  try {
    if (!ideia.texto.trim()) { if (minha(dono)) sessionStorage.removeItem(CHAVE); return }
    sessionStorage.setItem(CHAVE, JSON.stringify({ ...ideia, dono, em: Date.now() }))
    // A cópia do visitante só sai depois de a aba guardar o texto para o dono.
    if (dono && ideia.retomada) sessionStorage.removeItem(GUEST_FILM_DRAFT_KEY_PREFIX + ideia.retomada)
  } catch { /* sem armazenamento, a caixa segue como antes */ }
}

export function ideiaDaAba(dono: string | null, base = '', retomada?: string): IdeiaDaAba | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')
    if (!v || v.dono !== dono || typeof v.texto !== 'string' || !v.texto.trim() || !['home', 'film', 'cartoon'].includes(v.tela)) return null
    if (!Number.isFinite(v.em) || v.em > Date.now() || Date.now() - v.em > PRAZO) return null
    if (retomada && (!dono || v.retomada !== retomada)) return null
    if (base.trim() && (v.base ?? '').trim() !== base.trim()) return null
    return { tela: v.tela, texto: v.texto, base: v.base, retomada: v.retomada, ajustes: v.ajustes }
  } catch { return null }
}

/** A pessoa escreveu outra coisa nesta aba depois daquele instante? A ideia mais nova vence o rascunho guardado antes de pagar. */
export function ideiaMaisNova2912(dono: string | null, textos: string[], desde: unknown): boolean {
  const v = ideiaDaAba(dono)
  if (!v || typeof desde !== 'number' || textos.some(t => t.trim() === v.texto.trim())) return false
  try { return JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null')?.em > desde } catch { return false }
}

/** O filme foi aceito: a próxima caixa abre limpa. */
export function esquecerIdeiaDaAba(): void {
  try { sessionStorage.removeItem(CHAVE) } catch { /* sem armazenamento, nada foi guardado */ }
}
