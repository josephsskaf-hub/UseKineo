import { PERSONAGEM_FOLHA_USD, PERSONAGEM_STILL_USD } from './folhaDePersonagem'
import { writeServerEvent } from '@/lib/serverEvents'

export const valorFotos3112 = (flux: number, nano: number) =>
  Math.round(1000 * (flux * PERSONAGEM_FOLHA_USD + nano * PERSONAGEM_STILL_USD))

// A reserva de vídeo vem separada. Cada etapa informa o total que gerou, inclusive as imagens descartadas.
export async function registrarFotos3112(id: { generationId: string; userId: string; paisCampanha?: string | null | false }, etapa: 'inicio' | 'queda', flux: number, nano: number, abertura?: { flux: number; qwen: number }) {
  const fotos_milliusd = valorFotos3112(flux, nano) + (abertura ? 12 * abertura.qwen + 25 * abertura.flux : 0)
  if (!fotos_milliusd) return
  await writeServerEvent({ name: 'custo_fotos_3112', userId: id.userId, sessionId: id.generationId,
    path: etapa === 'inicio' ? '/api/generate-video-cinematic' : '/api/cinematic-clip-status',
    metadata: { etapa, flux: flux + (abertura?.flux ?? 0), nano, ...(abertura && { qwen: abertura.qwen }), fotos_milliusd,
      ...(id.paisCampanha !== undefined && { pais_campanha: id.paisCampanha }) } }).catch(() => false)
}
