// SAIDA-MARCADA-2512 — quem marca a saída continua assinante até o fim do período pago, e o site não ficava sabendo: o motivo que a pessoa escreve ficava só na Stripe. O aviso
// `customer.subscription.updated` já chega ao webhook; aqui ele vira um evento com a data, o motivo marcado e as palavras dela, e o /admin mostra enquanto ainda dá tempo de conversar.
// Só regra: o webhook grava, o painel lê. Não mexe em acesso, crédito, plano nem cobrança.
export const SAIDA_MARCADA_2512 = 'subscription_cancel_scheduled'
export const SAIDA_DESFEITA_2512 = 'subscription_cancel_undone'
export const SAIDA_MARCADA_VERSAO_2512 = 'saida_marcada_2512_v1'

type Assinatura = {
  id: string; cancel_at_period_end?: boolean | null; cancel_at?: number | null; current_period_end?: number | null; metadata?: Record<string, string> | null
  cancellation_details?: { comment?: string | null; feedback?: string | null } | null
}
const quando = (segundos: unknown): string | null => typeof segundos === 'number' && Number.isFinite(segundos) && segundos > 0 ? new Date(segundos * 1000).toISOString() : null
const marcada = (s: Assinatura): boolean => s.cancel_at_period_end === true || quando(s.cancel_at) !== null

/**
 * `antes` é o `previous_attributes` do aviso, que só traz o que mudou; `agora` é a assinatura lida ao vivo, que manda no estado. A pessoa marca a saída e escreve o motivo
 * depois, em outro aviso: os dois contam, e vale o mais novo. null = este aviso não fala de saída.
 */
export function saidaDaAssinatura2512(antes: unknown, agora: Assinatura): { nome: typeof SAIDA_MARCADA_2512 | typeof SAIDA_DESFEITA_2512; metadata: Record<string, unknown> } | null {
  const mudou = antes && typeof antes === 'object' ? antes : {}
  const mexeu = 'cancel_at_period_end' in mudou || 'cancel_at' in mudou
  if (!mexeu && !('cancellation_details' in mudou)) return null
  const base = { version: SAIDA_MARCADA_VERSAO_2512, source: 'stripe_webhook', subscription_ref: agora.id, tier: agora.metadata?.tier ?? null }
  if (!marcada(agora)) return mexeu ? { nome: SAIDA_DESFEITA_2512, metadata: base } : null
  const texto = (agora.cancellation_details?.comment ?? '').replace(/\s+/g, ' ').trim().slice(0, 600)
  return { nome: SAIDA_MARCADA_2512, metadata: { ...base, ends_at: quando(agora.cancel_at) ?? quando(agora.current_period_end), feedback: agora.cancellation_details?.feedback ?? null, comment: texto || null } }
}

export type AvisoDeSaida = { name: string; user_id: string | null; created_at: string; fim?: string | null; motivo?: string | null; texto?: string | null }
const MOTIVO: Readonly<Record<string, string>> = {
  too_expensive: 'está caro', missing_features: 'falta alguma coisa', switched_service: 'achou outra opção', unused: 'não usa', customer_service: 'atendimento',
  too_complex: 'difícil de usar', low_quality: 'qualidade', other: 'outro motivo',
}
/** Quem está de saída agora, pelo último aviso de cada conta. Saída desfeita ou já vencida não conta. */
export function deSaida2512(avisos: readonly AvisoDeSaida[], agora: number): Map<string, { fim: string | null; motivo: string | null; texto: string | null }> {
  const ultimo = new Map<string, AvisoDeSaida>()
  for (const a of avisos) { const antes = a.user_id ? ultimo.get(a.user_id) : null; if (a.user_id && (!antes || Date.parse(a.created_at) >= Date.parse(antes.created_at))) ultimo.set(a.user_id, a) }
  const saindo = new Map<string, { fim: string | null; motivo: string | null; texto: string | null }>()
  for (const [id, a] of ultimo) if (a.name === SAIDA_MARCADA_2512 && !(a.fim && Date.parse(a.fim) <= agora)) saindo.set(id, { fim: a.fim ?? null, motivo: a.motivo ? MOTIVO[a.motivo] ?? null : null, texto: a.texto ?? null })
  return saindo
}
