// KINEO-KLING4-16X9-SEM-H3-0612 [CEO 06/12 12:14 · SEM-H3-TOTAL-0612]
// Fecha a última porta residual de 16:9 <= 16 s onde uma recusa do Gemini Omni
// ainda caía no H3 16:9: agora cai no Kling 4 em 16:9 (síncrono no nascimento E
// assíncrono em /api/cinematic-clip-status via kling4_reserva 16:9).
// Schema fal confirmado (14/11): kling/v4/* tem 16:9 como aspecto nativo; i2v
// herda o aspecto 16:9 do start_image_url gerado pela rota.
// Módulo puro, sem I/O; chave nasce em 'internal' (OFF/cliente = origin/main byte a byte).

export const KLING4_16X9_RESERVA_0612_VERSAO = 'kling4-16x9-reserva-0612-v1'
export type ModoKling4Reserva16x9_0612 = 'off' | 'internal' | 'public'

/** Interruptor próprio (1 linha para reverter para 'off' = 12ea25985 byte a byte). */
export const KLING4_16X9_RESERVA_0612: ModoKling4Reserva16x9_0612 = 'internal'

export function kling4Reserva16x9Ligada0612(
  modo: ModoKling4Reserva16x9_0612,
  casaExata: boolean,
): boolean {
  return modo === 'public' || (modo === 'internal' && casaExata === true)
}

export type WireKling4Reserva = { model: string; input: Record<string, unknown> }

const KLING4_COM_ASPECTO = new Set([
  'kling/v4/text-to-video',
  'kling/v4/reference-to-video',
])

/**
 * Garante que NUNCA guardamos um payload Kling 4 vertical (9:16) como reserva
 * de um pedido 16:9. Aceita somente:
 *  - kling/v4/text-to-video ou reference-to-video com aspect_ratio === '16:9'
 *  - kling/v4/image-to-video com start_image_url https (herda o still 16:9) e sem aspect_ratio '9:16'
 */
export function validarReservaKling4_16x9_0612(
  wire: WireKling4Reserva | null | undefined,
): WireKling4Reserva | null {
  if (!wire || typeof wire !== 'object' || typeof wire.model !== 'string' || !wire.input || typeof wire.input !== 'object') {
    return null
  }
  const input = wire.input
  if (wire.model === 'kling/v4/image-to-video') {
    const start = input.start_image_url
    if (typeof start !== 'string' || !/^https:\/\/[^\s]+$/i.test(start)) return null
    if (input.aspect_ratio === '9:16') return null
    return { model: wire.model, input }
  }
  if (KLING4_COM_ASPECTO.has(wire.model) && input.aspect_ratio === '16:9') {
    return { model: wire.model, input }
  }
  return null
}
