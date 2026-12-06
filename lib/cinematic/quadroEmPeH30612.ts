// KINEO-QUADRO-EM-PE-H3-0612 [Missão 10x · 06/12: 0512-1846 Mary Celeste + 0512-1029 TAMR SAUDI]:
// O H3 Max Turbo (t2v e i2v) não aceita negative_prompt no schema da fal; quando o clipe perde referência de gravidade,
// tomba 90° de lado (horizonte vertical) por até 5 s inteiros. Este helper puro prefixa orientação positiva
// ("Camera upright, level horizontal horizon.") no prompt enviado ao H3 Max Turbo, sem tocar em nenhum outro motor e sem
// duplicar se o prompt já carregar a orientação. Chave desligada = origin/main 0982cde96 byte a byte.

export const MARCA_QUADRO_EM_PE_H3_0612 = 'KINEO-QUADRO-EM-PE-H3-0612'
export const QUADRO_EM_PE_H3_0612: boolean = true
export const PREFIXO_H3_EM_PE_0612 = 'Camera upright, level horizontal horizon.'

const H3_TURBO_MODELOS_0612 = new Set([
  'minimax/h3-max-turbo/text-to-video',
  'minimax/h3-max-turbo/image-to-video',
])

const JA_TEM_HORIZONTE_EM_PE_0612 = /\b(?:camera upright|level horizontal horizon|upright camera)\b/i

/** Aplica orientação positiva de câmera em pé só nos endpoints H3 Max Turbo (t2v/i2v). OFF = prompt byte a byte. */
export function promptH3EmPe0612(model: string, prompt: string): string {
  if (!QUADRO_EM_PE_H3_0612) return prompt
  if (!H3_TURBO_MODELOS_0612.has(model)) return prompt
  const limpo = typeof prompt === 'string' ? prompt.trim() : ''
  if (!limpo) return prompt
  if (JA_TEM_HORIZONTE_EM_PE_0612.test(limpo)) return prompt
  return `${PREFIXO_H3_EM_PE_0612} ${limpo}`
}
