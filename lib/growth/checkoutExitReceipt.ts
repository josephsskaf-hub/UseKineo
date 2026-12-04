import { createHash } from 'node:crypto'
import { EVENTOS_SAIDA, MOTIVOS_DE_SAIDA, limpaTextoLivre } from './checkoutSaida3011'

/** Browser retries of an acknowledged-or-lost insert use the same row. Legacy events keep their original path. */
export function checkoutExitReceipt(name: string, metadata: Record<string, unknown>) {
  if (name !== EVENTOS_SAIDA.escolha && name !== EVENTOS_SAIDA.motivo) return null
  const { receipt_id: receipt, reason } = metadata
  if (typeof receipt !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(receipt) ||
    !MOTIVOS_DE_SAIDA.some(option => option === reason)) return null
  const text = name === EVENTOS_SAIDA.motivo && reason === 'outro' && typeof metadata.text === 'string'
    ? limpaTextoLivre(metadata.text) : ''
  const hex = createHash('sha256').update(['checkout-exit-v1', name, receipt.toLowerCase(), reason, text].join(':')).digest('hex')
  const id = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20, 32)].join('-')
  return { id, text }
}
