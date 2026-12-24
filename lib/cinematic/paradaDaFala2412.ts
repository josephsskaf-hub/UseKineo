// KINEO-DIALOGO-VIRA-FALA-2412 — a fala falhou DEPOIS do débito (a imagem de quem fala não saiu, ou o motor recusou a referência no envio). Quem pediu
// personagens falando e sabe escolher (dialogue_or_ask) nunca recebe o narrador no lugar: o filme para antes do motor, o crédito volta pelo estorno de
// sempre e a tela faz a mesma pergunta. Sem o campo, ou na conta da casa, nada disto existe (null) e o filme segue como antes. Puro: a rota passa o estorno.
import type { RazaoDaTela2412 } from '@/lib/create/dialogoIndisponivel'

export type RespostaDaParada2412 = { status: 422 | 503; soltou: boolean; evento: Record<string, unknown>; corpo: Record<string, unknown> }
export type FalaExigida2412 = { motivo: string | null; parada: Promise<RespostaDaParada2412> | null }

export function falaExigidaNoPedido2412(body: unknown, casa: boolean): FalaExigida2412 | null {
  const b = (body ?? {}) as { dialogue_or_ask?: unknown; voice_mode?: unknown }
  return b.dialogue_or_ask === true && b.voice_mode === 'characters' && !casa ? { motivo: null, parada: null } : null
}

/** O que a tela diz. O que a pessoa pode mudar tem a frase própria; a falha nossa ou do motor é "não deu desta vez". */
export function razaoDaParada2412(motivo: string | null | undefined): RazaoDaTela2412 {
  switch (motivo) {
    case 'lingua': return 'language'
    case 'fala_longa': case 'narration_over_kling4_15s': return 'long'
    case 'fala_com_pessoa_real': case 'falante_conhecido': case 'figura_conhecida': case 'duas_figura_conhecida': return 'known'
    case 'falante_menor': case 'desenho_menor': case 'duas_menor': return 'minor'
    case 'nao_humano': case 'duas_nao_humano': return 'animal'
    case 'estilizado': case 'duas_estilizado': return 'style'
    case 'duas_tres_ou_mais': return 'crowd'
    default: return 'engine'
  }
}

/** O envio de quem exige fala: ou o pedido falado é aceito, ou é recusa (a reserva do motor volta). O pedido narrado de reserva não existe aqui. */
export async function enviarSoFalado2412<T>(exigida: FalaExigida2412, a: { antes: () => Promise<void>; tentar: () => Promise<T | null>; recusouNoEnvio: () => boolean; recusa: () => Error }): Promise<T> {
  await a.antes()
  const job = await a.tentar()
  if (job) return job
  exigida.motivo = a.recusouNoEnvio() ? 'gemini_recusou_no_envio' : 'sem_gemini'
  throw a.recusa()
}

const SOLTA = 'dialogue_not_possible'
/** Quantas paradas destas cabem em 15 min: as imagens de quem fala já foram feitas, então repetir sem fim teria custo. O narrador nunca é barrado por isto. */
export const PARADAS_LIMITE_2412 = 4
export const paradasDaFala2412 = (pedidos: readonly { metadata?: unknown }[] | null | undefined): number => (pedidos ?? []).filter(({ metadata }) => {
  const m = (metadata ?? {}) as Record<string, unknown>
  return m.status === 'released' && typeof m.authority === 'string' && /^[a-f0-9]{64}$/i.test(m.authority) && m.resolution_reason === `${SOLTA}_refunded`
}).length

/** Para o filme UMA vez: a 2ª chamada devolve a mesma resposta, sem outro estorno e sem outro evento. `soltar` é o releaseBirthClaim da rota, que só solta
 *  depois de confirmar o estorno. `ambiguo` = o motor pode ter recebido o pedido: o motivo é o de sempre (provider_rejected), que conta no resfriamento. */
export function pararSemFala2412(exigida: FalaExigida2412, a: {
  motivo: string; detalhe?: string | null; ambiguo?: boolean; cobrado: boolean; generationId: string; versao: string
  soltar: (motivo: string) => Promise<boolean>; registrar: (evento: Record<string, unknown>) => Promise<unknown>
}): Promise<RespostaDaParada2412> {
  exigida.parada ??= (async () => {
    const soltou = await a.soltar(a.ambiguo ? 'provider_rejected' : SOLTA).catch(() => false)
    const razao = razaoDaParada2412(a.detalhe && razaoDaParada2412(a.detalhe) !== 'engine' ? a.detalhe : a.motivo), refunded = a.cobrado && soltou
    const evento = { generation_id: a.generationId, versao: a.versao, razao, motivo: a.motivo, ...(a.detalhe ? { detalhe: a.detalhe } : {}), etapa: 'depois_do_debito', refunded, claim_released: soltou }
    await a.registrar(evento).catch(() => false)
    return { status: soltou ? 422 : 503, soltou, evento, corpo: {
      error: !soltou ? 'The characters could not talk in this film, so we stopped it. Your automatic credit refund is still being confirmed.'
        : refunded ? 'The characters could not talk in this film, so we stopped it. Your credits were returned.' : 'The characters cannot speak in this film. Nothing was charged.',
      reason: SOLTA, dialogueUnavailable: razao, generationId: a.generationId, refunded, refundConfirmed: refunded, claimReleased: soltou, retryable: false } }
  })()
  return exigida.parada
}
