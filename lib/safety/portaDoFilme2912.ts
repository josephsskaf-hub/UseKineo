// PORTA-DO-FILME-2912 — a régua do texto na porta do filme.
//
// O app do iPhone, os conectores e quem manda o roteiro pronto chegam direto a /api/generate-video-cinematic, sem o roteirista e a análise do
// site no caminho. Aqui a régua completa vale para todo pedido novo, e a recusa do roteirista pelo conteúdo chega à pessoa em vez de virar
// tropeço técnico. A medição histórica e a chave off usam dois sinais. A porta pública também respeita a recusa do escritor sozinho.
//
// Quem não é julgado de novo: a reconexão com um filme que o servidor já aceitou, o serviço que retoma um filme parado e o pedido da casa em
// nome de quem já pagou (./pedidoDaCasa2912).
import { foraDoAr3112, origem3112, WRITER_MESSAGE_3112 } from './recusa3112'
import type { TopicVerdict } from './topicModeration'

export type EscritaRecusada2912 = { status: number; reason: string | null; error: string | null; category?: string; sol?: string }
export type VeredictoDaPorta2912 = { ok: true; marcado: boolean } | { ok: false; status: number; reason: string; category: string; message: string }

const PELA_REGRA = new Set(['content_not_allowed', 'sexual_content_refused'])
export const FRASE_DA_PORTA_2912 = 'This idea can’t be filmed on Kineo. Change it and try again. Nothing was charged.'
/** O motor de vídeo recusou o conteúdo depois do débito, e o crédito já voltou. O app do iPhone mostra esta frase; o site tem a dele. */
export const MOTOR_RECUSOU_2912 = { content_refused: true, error: 'The film engine did not accept this story because of its content. Change it and try again.' } as const

/** O moderador lê até 8.000 letras por vez. Os pedaços se sobrepõem, para uma frase cortada não escapar. */
export const PEDACO_2912 = 7_600
const SOBRA_2912 = 300
/** O dobro do teto do pedido (12.000). Com ele, um pedido no limite de tudo faz no máximo oito leituras. */
export const IDEIA_MAXIMA_2912 = 24_000
export function pedacos2912(texto: string): string[] {
  const t = texto.trim(), r: string[] = []
  for (let i = 0; i < t.length; i += PEDACO_2912 - SOBRA_2912) {
    r.push(t.slice(i, i + PEDACO_2912))
    if (i + PEDACO_2912 >= t.length) break
  }
  return r
}

const limpo = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
/** O pedido primeiro, depois a ideia original quando ela diz outra coisa. */
export function textosDaPorta2912(prompt: unknown, ideia: unknown): string[] {
  const a = limpo(prompt), b = limpo(ideia)
  return [a, a.includes(b) ? '' : b].filter(Boolean).flatMap(pedacos2912)
}

type Moderar = (args: { entry: 'generate-video-cinematic'; userId: string | null; text: string; language?: string | null; meta?: Record<string, unknown> }) => Promise<TopicVerdict>
/**
 * Tudo o que a pessoa mandou, em paralelo. As descrições de cena vêm do nosso planejador quando o pedido sai do site: ali a violência de uma
 * história de guerra ou de crime não barra (o motor de imagem tem a trava dele); o resto barra igual.
 */
export async function conferirPorta2912(p: { prompt: unknown; ideia: unknown; cenas: readonly string[]; userId: string | null; language?: string | null }, moderar: Moderar): Promise<VeredictoDaPorta2912> {
  const textos = textosDaPorta2912(p.prompt, p.ideia), cenas = pedacos2912(p.cenas.map(limpo).filter(Boolean).join('\n'))
  const base = { entry: 'generate-video-cinematic' as const, userId: p.userId, language: p.language }
  const r = await Promise.all([...textos.map((text) => moderar({ ...base, text, meta: { door: 'film' } })), ...cenas.map((text) => moderar({ ...base, text, meta: { door: 'film_scenes' } }))])
  for (const [i, v] of r.entries()) {
    if (!v.ok && !(i >= textos.length && v.category === 'graphic_violence')) return { ok: false, status: v.status, reason: v.reason, category: v.category, message: v.message }
  }
  return { ok: true, marcado: r.slice(0, textos.length).some((v) => v.ok && v.flagged === true) }
}

/** Uma resposta 4xx do roteirista. Sucesso, tempo esgotado e erro do servidor não são recusa. */
export function lerRecusaDoEscritor2912(status: number, json: unknown): EscritaRecusada2912 | null {
  if (!(status >= 400 && status < 500)) return null
  const c = (json && typeof json === 'object' ? json : {}) as Record<string, unknown>
  return { status, ...(typeof c.category === 'string' && { category: c.category }), ...(typeof c.sol === 'string' && { sol: c.sol }),
    reason: typeof c.reason === 'string' ? c.reason : null, error: typeof c.error === 'string' && c.error.trim() ? c.error.trim() : null }
}

// The 2912 two-signal rule remains available for historical measurements and off.
// A failed optional list rewrite must not erase a refusal either.
export function pararEscrita3112(escrita: EscritaRecusada2912 | null, resultado: { outcome: string; motivo: string | null }, dialogo: unknown) {
  const origem = origem3112(escrita?.reason)
  if (escrita && origem) {
    const writer = origem === 'writer'
    return { status: escrita.status, corpo: {
      error: writer ? WRITER_MESSAGE_3112 : escrita.error || FRASE_DA_PORTA_2912,
      reason: writer ? 'model_refused_topic' : escrita.reason!,
      ...(escrita.category && { category: escrita.category }),
      ...(escrita.sol && { sol: escrita.sol }),
      content_refused: true, retryable: false, charged: false,
    } }
  }
  if (resultado.outcome !== 'fallback') return null
  const motivo = resultado.motivo ?? ''
  const http = /^writer_http_(\d+)$/.exec(motivo)
  if (motivo === 'writer_threw' || motivo === 'writer_http_none' || (http && foraDoAr3112(Number(http[1])))) return null
  if (dialogo) return { status: 422, corpo: { reason: 'dialogue_not_possible', dialogueUnavailable: dialogo,
    error: "We couldn't write the dialogue. Review the speakers and their lines.", charged: false, retryable: false } }
  return { status: escrita?.status ?? 422, corpo: { reason: 'script_not_ready',
    error: "We couldn't fit the script to this film. Simplify the idea or choose another duration.", charged: false, retryable: false } }
}

export function recusaPorConteudo2912(escrita: EscritaRecusada2912 | null, marcado: boolean): { status: number; corpo: { error: string; reason: string; content_refused: true; retryable: false; charged: false } } | null {
  if (!escrita) return null
  const regra = escrita.reason !== null && PELA_REGRA.has(escrita.reason)
  if (!regra && !(escrita.reason === 'model_refused_topic' && marcado)) return null
  return { status: escrita.status, corpo: { error: regra && escrita.error ? escrita.error : FRASE_DA_PORTA_2912, reason: regra ? escrita.reason! : 'content_not_allowed', content_refused: true, retryable: false, charged: false } }
}
