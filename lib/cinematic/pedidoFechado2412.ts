// PEDIDO-FECHADO-2412 — a tela reconecta com o MESMO número de pedido quando a rede cai ou a aba dorme. Se nesse meio-tempo o servidor recusou e
// devolveu o crédito, a pessoa recebia "safely closed" no lugar do motivo, e a tela não tinha como oferecer a saída certa.
// Puro: só traduz o motivo assinado no registro. Não cobra, não devolve, não despacha.

export interface PedidoFechado { generationId: string; resolutionReason: string }
export interface RespostaDoPedidoFechado { status: number; body: Record<string, unknown> }

/** Fechado por falta de saldo: quem responde é o portão de saldo de sempre, com o número de agora. */
export function fechadoPorSaldo(motivo: string): boolean {
  return motivo === 'insufficient_available_credits' || motivo === 'upfront_debit_rejected'
}

/** A resposta que a pessoa teria lido se a conexão não tivesse caído. O estorno só é afirmado quando o registro assinado o confirma (`_refunded`). */
export function respostaDoPedidoFechado({ generationId, resolutionReason: motivo }: PedidoFechado): RespostaDoPedidoFechado {
  const devolvido = motivo.endsWith('_refunded')
  if (motivo === 'narration_over_short_clip_refunded') {
    return { status: 422, body: { generationId, qualityCheckFailed: true, reason: 'narration_over_short_clip', retryable: false, refunded: true, refundConfirmed: true, claimReleased: true,
      scenePosts: 0, error: 'The narration went over 15 seconds. Keep one action and a short ending. Your credits were returned.' } }
  }
  if (devolvido && motivo.startsWith('provider_')) {
    return { status: 503, body: { generationId, queued: true, refunded: true, reason: motivo.replace(/_refunded$/, ''),
      error: 'Our video provider could not finish this film. This is on our side, not yours. Your credits were refunded automatically. Please try again in a few minutes.' } }
  }
  if (devolvido) return { status: 409, body: { generationId, refunded: true, error: 'That attempt was closed and no film was made. Your credits were returned. Press Retry to start a new one.' } }
  // Só `_no_charge` e `film_engine_unavailable` provam que nada foi cobrado; os outros motivos não afirmam nada sobre dinheiro.
  if (motivo.endsWith('_no_charge') || motivo === 'film_engine_unavailable') {
    return { status: 409, body: { generationId, charged: false, error: 'That attempt was closed and no film was made. Nothing was charged. Press Retry to start a new one.' } }
  }
  return { status: 409, body: { generationId, error: 'That attempt was closed and no film was made. Press Retry to start a new one.' } }
}

/** A função do servidor vive até 300 s. Um pedido aberto há menos que isso ainda está se resolvendo; mais velho, valem os portões de sempre. */
export const PEDIDO_VIVO_MS = 330_000
export function pedidoAindaVivo(startedAt: string, agora: number): boolean {
  const idade = agora - Date.parse(startedAt)
  return Number.isFinite(idade) && idade < PEDIDO_VIVO_MS
}
