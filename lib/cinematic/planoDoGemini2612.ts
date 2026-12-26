// KINEO-PLANO-DO-GEMINI-2612 — o filme em blocos vai ao Gemini, mas cada plano nascia do texto curto do Kling 4: 410 letras de núcleo e 512 de teto.
// "picks up a green glass bottle" saía "picks up"; "stained with wet black ink" saía "stained". O Gemini recebe um texto por bloco e aceita 20 mil letras.
// Aqui ficam os números dele. A função que encurta é a mesma: sem estes números, o Kling 4 sai letra por letra como sempre.
// Só o TEXTO da câmera cresce. Quem entra na cena (as referências, "as duas em primeiro plano") continua decidido pelo plano curto de sempre, que viaja junto como `resumo`.
// Ordem do plano do Gemini: meio, época e lugar; a ação inteira; a ficha; as proteções.
// Módulo puro, sem import: os montadores leem daqui.
export type ModoPlanoDoGemini2612 = 'off' | 'public'
/** 'off' = o plano do Gemini volta a ser o do Kling 4, byte a byte. */
export const PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'
export const PLANO_DO_GEMINI_2612_VERSAO = 'plano_do_gemini_2612_v6'
/** O núcleo do plano (meio, ação, ficha e proteção de texto), sem câmera nem boca. */
export const NUCLEO_DO_GEMINI_2612 = 1_300
/** O teto de um plano dentro do bloco. Cinco planos por bloco, no máximo: 8 mil letras de 20 mil. */
export const TETO_DO_PLANO_2612 = 1_600
/** A ficha e os rótulos de lugar, luz e produto. */
export const FICHA_DO_GEMINI_2612 = 600
export const ROTULO_DO_GEMINI_2612 = 180

export const planoDoGeminiLigado2612 = (modo: ModoPlanoDoGemini2612 = PLANO_DO_GEMINI_2612): boolean => modo === 'public'

const REPETIDAS = /^(?:photorealistic|ultra-detailed|dramatic cinematic lighting|cinematic lighting|smooth camera motion|)$/i
/** O que o cabeçalho do bloco e a frente do plano já dizem sai do fim da ação; a ação fica palavra por palavra. */
export function acaoLimpaDoGemini2612(acao: string, origemNaFrente = ''): string {
  let t = String(acao ?? '').replace(/\s*(?:The scene|This scene|It) is an? ?\.(?=\s|$)/gi, '') // o toco da frase da época, que já foi para a frente
  const origem = origemNaFrente.trim()
  if (origem) t = t.split(origem).join('').replace(/\s{2,}/g, ' ')
  const partes = t.trim().replace(/,(?:\s*,)+/g, ',').split(/,\s*/)
  while (partes.length > 1 && REPETIDAS.test(partes[partes.length - 1].replace(/[.\s]+$/, ''))) partes.pop()
  return partes.join(', ').trim().replace(/([.!?])\s+photorealistic$/i, '$1')
}
