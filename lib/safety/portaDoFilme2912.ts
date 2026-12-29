// PORTA-DO-FILME-2912 — a recusa por conteúdo na porta do filme (pura, sem import).
//
// O app do iPhone, os conectores e quem manda o roteiro pronto chegam direto a /api/generate-video-cinematic, sem o roteirista e a análise do
// site no caminho. Duas falhas: a régua completa do texto só olhava as frases da tela; e, quando o roteirista recusava a ideia pelo conteúdo,
// a rota lia a recusa como tropeço técnico e seguia com o texto cru.
//
// Agora a régua vale na porta, para todo pedido novo, e a recusa do roteirista chega à pessoa. A recusa do MODELO ("não consigo escrever isto")
// também sai para história comum e briefing longo: sozinha ela não barra. Barra quando o moderador marcou o mesmo texto: dois sinais.

export type EscritaRecusada2912 = { status: number; reason: string | null; error: string | null }

const PELA_REGRA = new Set(['content_not_allowed', 'sexual_content_refused'])
export const FRASE_DA_PORTA_2912 = 'This idea can’t be filmed on Kineo. Change it and try again. Nothing was charged.'

/** O texto que a pessoa mandou: o pedido e a ideia original, sem repetir. */
export function textoDaPorta2912(prompt: unknown, ideia: unknown): string {
  const a = typeof prompt === 'string' ? prompt.trim() : ''
  const b = typeof ideia === 'string' ? ideia.trim() : ''
  return !b || a.includes(b) ? a : !a || b.includes(a) ? b : `${b}\n${a}`
}

/** Uma resposta 4xx do roteirista. Sucesso, tempo esgotado e erro do servidor não são recusa. */
export function lerRecusaDoEscritor2912(status: number, json: unknown): EscritaRecusada2912 | null {
  if (!(status >= 400 && status < 500)) return null
  const c = (json && typeof json === 'object' ? json : {}) as Record<string, unknown>
  return { status, reason: typeof c.reason === 'string' ? c.reason : null, error: typeof c.error === 'string' && c.error.trim() ? c.error.trim() : null }
}

export function recusaPorConteudo2912(escrita: EscritaRecusada2912 | null, marcado: boolean): { status: number; corpo: { error: string; reason: string; content_refused: true; retryable: false; charged: false } } | null {
  if (!escrita) return null
  const regra = escrita.reason !== null && PELA_REGRA.has(escrita.reason)
  if (!regra && !(escrita.reason === 'model_refused_topic' && marcado)) return null
  return { status: escrita.status, corpo: { error: regra && escrita.error ? escrita.error : FRASE_DA_PORTA_2912, reason: regra ? escrita.reason! : 'content_not_allowed', content_refused: true, retryable: false, charged: false } }
}
