// PORTA-DO-FILME-2912 — o servidor chama a porta do filme em nome de quem já pagou (versão completa, temporada, pedido de desenho). O texto é
// nosso ou foi conferido na compra, e uma recusa ali deixaria a compra parada. A assinatura diz à porta que o pedido é da casa. Vale só para esta
// conta e este filme, e não muda preço, débito nem dono.
import { createHmac, timingSafeEqual } from 'node:crypto'

export const CABECALHO_DA_CASA_2912 = 'x-kineo-pedido-da-casa'

function assinatura(userId: string, generationId: string): string {
  const segredo = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
  return segredo && userId && generationId ? createHmac('sha256', segredo).update(`porta-do-filme:v1:${userId}:${generationId}`).digest('hex') : ''
}

export function cabecalhoDaCasa2912(userId: string, generationId: string): Record<string, string> {
  const a = assinatura(userId, generationId)
  return a ? { [CABECALHO_DA_CASA_2912]: a } : {}
}

export function pedidoDaCasa2912(valor: string | null, userId: string, generationId: string): boolean {
  const certa = assinatura(userId, generationId)
  if (!certa || !valor || !/^[0-9a-f]{64}$/.test(valor)) return false
  return timingSafeEqual(Buffer.from(valor, 'hex'), Buffer.from(certa, 'hex'))
}
