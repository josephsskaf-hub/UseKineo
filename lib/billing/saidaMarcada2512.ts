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
/** As palavras da pessoa, sem e-mail nem telefone que ela tenha escrito no meio. */
const semContato = (t: string): string => t.replace(/[^\s@]+@[^\s@]+/g, '(e-mail)').replace(/\+?\d[\d\s().-]{6,}\d/g, '(número)').replace(/\s+/g, ' ').trim()
const marcada = (s: Assinatura): boolean => s.cancel_at_period_end === true || quando(s.cancel_at) !== null

/**
 * `antes` é o `previous_attributes` do aviso, que só traz o que mudou; `agora` é a assinatura lida ao vivo, que manda no estado. A pessoa marca a saída e escreve o motivo
 * depois, em outro aviso: os dois contam, e vale o mais novo. null = este aviso não fala de saída.
 */
export function saidaDaAssinatura2512(antes: unknown, agora: Assinatura, avisadoEm?: number | null): { nome: typeof SAIDA_MARCADA_2512 | typeof SAIDA_DESFEITA_2512; metadata: Record<string, unknown> } | null {
  const mudou = antes && typeof antes === 'object' ? antes : {}
  const mexeu = 'cancel_at_period_end' in mudou || 'cancel_at' in mudou
  if (!mexeu && !('cancellation_details' in mudou)) return null
  // `stripe_at` é a hora da Stripe: um aviso gravado com atraso não passa na frente de um mais novo.
  const base = { version: SAIDA_MARCADA_VERSAO_2512, source: 'stripe_webhook', subscription_ref: agora.id, tier: agora.metadata?.tier ?? null, stripe_at: quando(avisadoEm) }
  if (!marcada(agora)) return mexeu ? { nome: SAIDA_DESFEITA_2512, metadata: base } : null
  const texto = semContato(agora.cancellation_details?.comment ?? '').slice(0, 600)
  return { nome: SAIDA_MARCADA_2512, metadata: { ...base, ends_at: quando(agora.cancel_at) ?? quando(agora.current_period_end), feedback: agora.cancellation_details?.feedback ?? null, comment: texto || null } }
}

type Gravar = (e: { name: string; userId: string; path: string; metadata: Record<string, unknown> }) => Promise<boolean>
/** O registro no webhook: nunca lança e nunca segura a resposta à Stripe por mais que `prazoMs`. */
export async function registrarSaida2512(a: { evento: { created?: number; data: { previous_attributes?: unknown } }; assinatura: Assinatura; userId: string; gravar: Gravar; prazoMs?: number }): Promise<'nada' | 'gravou' | 'falhou'> {
  let relogio: ReturnType<typeof setTimeout> | undefined
  try {
    const saida = saidaDaAssinatura2512(a.evento.data.previous_attributes, a.assinatura, a.evento.created)
    if (!saida) return 'nada'
    const prazo = new Promise<boolean>((acabou) => { relogio = setTimeout(() => acabou(false), a.prazoMs ?? 1500) })
    return await Promise.race([a.gravar({ name: saida.nome, userId: a.userId, path: '/api/stripe/webhook', metadata: saida.metadata }), prazo]) ? 'gravou' : 'falhou'
  } catch { return 'falhou' } finally { if (relogio) clearTimeout(relogio) }
}

export type AvisoDeSaida = { name: string; user_id: string | null; created_at: string; ref?: string | null; stripe_em?: string | null; fim?: string | null; motivo?: string | null; texto?: string | null }
const MOTIVO: Readonly<Record<string, string>> = {
  too_expensive: 'está caro', missing_features: 'falta alguma coisa', switched_service: 'achou outra opção', unused: 'não usa', customer_service: 'atendimento',
  too_complex: 'difícil de usar', low_quality: 'qualidade', other: 'outro motivo',
}
/**
 * Quem está de saída agora, pelo último aviso da assinatura que a conta tem HOJE, na hora da Stripe. Aviso de uma assinatura anterior, saída desfeita ou já vencida não conta:
 * quem saiu do Creator e voltou no Studio não leva o motivo antigo.
 */
export function deSaida2512(avisos: readonly AvisoDeSaida[], agora: number, assinaturaDe: ReadonlyMap<string, string | null | undefined>): Map<string, { fim: string | null; motivo: string | null; texto: string | null }> {
  const ultimo = new Map<string, AvisoDeSaida>()
  const hora = (a: AvisoDeSaida) => Date.parse(a.stripe_em ?? a.created_at)
  for (const a of avisos) {
    if (!a.user_id || !a.ref || assinaturaDe.get(a.user_id) !== a.ref) continue
    const antes = ultimo.get(a.user_id)
    if (!antes || hora(a) >= hora(antes)) ultimo.set(a.user_id, a)
  }
  const saindo = new Map<string, { fim: string | null; motivo: string | null; texto: string | null }>()
  for (const [id, a] of ultimo) if (a.name === SAIDA_MARCADA_2512 && !(a.fim && Date.parse(a.fim) <= agora)) saindo.set(id, { fim: a.fim ?? null, motivo: a.motivo ? MOTIVO[a.motivo] ?? null : null, texto: a.texto ?? null })
  return saindo
}
