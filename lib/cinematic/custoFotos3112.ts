import { PERSONAGEM_FOLHA_USD, PERSONAGEM_STILL_USD } from './folhaDePersonagem'
import { writeServerEvent } from '@/lib/serverEvents'

export const valorFotos3112 = (flux: number, nano: number) =>
  Math.round(1000 * (flux * PERSONAGEM_FOLHA_USD + nano * PERSONAGEM_STILL_USD))

// O ID da fila identifica a foto, inclusive quando o vídeo não chega a ser reservado.
export function contaFotos3112(id: { generationId: string; userId: string }, pais: string | null | false, etapa: 'inicio' | 'queda' = 'inicio') {
  const registrar = (tipo: 'flux' | 'nano' | 'qwen', valor: number) => async (requestId: string, estorno = false) => {
    const evento = { name: 'custo_fotos_3112', userId: id.userId, sessionId: id.generationId,
      path: etapa === 'inicio' ? '/api/generate-video-cinematic' : '/api/cinematic-clip-status',
      metadata: { etapa, request_id: requestId, pais_campanha: pais, flux: Number(tipo === 'flux'), nano: Number(tipo === 'nano'),
        ...(tipo === 'qwen' && { qwen: 1 }), fotos_milliusd: valor, ...(estorno && { estorno: true }) } }
    // Repetir apenas o recibo. O teto deduplica pelo ID devolvido pelo fornecedor.
    if (!await writeServerEvent(evento).catch(() => false)) await writeServerEvent(evento).catch(() => false)
  }
  return { flux: registrar('flux', valorFotos3112(1, 0)), nano: registrar('nano', valorFotos3112(0, 1)),
    qwen: registrar('qwen', 12), abertura: registrar('flux', 25) }
}
