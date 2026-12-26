// KINEO-BLOCO-PERDIDO-2612 — o filme em blocos só é entregue inteiro. Bloco que o motor confirmou que falhou é refeito UMA vez; falhou de novo, os créditos voltam.
//
// O caso (10/12): 2 dos 3 blocos falharam, a falha veio sem motivo, a política leu "desconhecida" e não refez; a montagem usou o bloco que sobrou e entregou 11,8 s de um filme de 35 s, com
// 37 s de voz. Decisão da CEO, 26/12: refaz só o bloco que faltou, uma vez, com falha confirmada pelo motor; envio sem resposta nunca ganha outro; filme com bloco faltando não sai, em nenhum caso.
//
// Nada aqui move crédito: a devolução é a do finalizador de sempre. Módulo puro.
export type ModoBlocoPerdido2612 = 'off' | 'public'
/** 'off' = o de antes: o bloco não é refeito e o filme sai com os que ficaram prontos. */
export const BLOCO_PERDIDO_2612: ModoBlocoPerdido2612 = 'public'
export const BLOCO_PERDIDO_EVENTO_2612 = 'bloco_perdido_2612'
/** Quantas vezes o mesmo bloco pode ser refeito. */
export const REFAZ_BLOCO_MAX_2612 = 1

/** O claim assinado nasceu no despacho em blocos do Gemini? */
export function filmeEmBlocos2612(response: Record<string, unknown> | null | undefined, modo: ModoBlocoPerdido2612 = BLOCO_PERDIDO_2612): boolean {
  if (modo !== 'public' || !response || typeof response !== 'object') return false
  const marca = response.omni_multibloco_0612, modelo = response.fal_model
  return !!marca && typeof marca === 'object' && typeof modelo === 'string' && modelo.startsWith('google/gemini-omni-flash/')
}

/** Falta algum bloco? Só o filme em blocos responde sim. */
export const faltaBloco2612 = (response: Record<string, unknown> | null | undefined, prontos: number, total: number): boolean => filmeEmBlocos2612(response) && prontos < total

/** A regra de refazer deste filme. null = a de sempre. Com nenhum bloco pronto vale a de sempre: ali o filme inteiro falhou, e refazer tudo não é refazer "o que faltou". */
export const regraDoBloco2612 = (response: Record<string, unknown> | null | undefined, prontos: number): { maximo: number; confirmadaBasta: true } | null =>
  filmeEmBlocos2612(response) && prontos > 0 ? { maximo: REFAZ_BLOCO_MAX_2612, confirmadaBasta: true } : null
