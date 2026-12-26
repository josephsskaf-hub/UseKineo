// KINEO-PLANO-DO-GEMINI-2612 — o filme em blocos vai ao Gemini, mas cada plano nascia do texto curto do Kling 4: 410 letras de núcleo e 512 de teto.
// "picks up a green glass bottle" saía "picks up"; "stained with wet black ink" saía "stained". O Gemini recebe um texto por bloco e aceita 20 mil letras.
// Aqui ficam os números dele. A função que encurta é a mesma: sem estes números, o Kling 4 sai letra por letra como sempre.
// Só o TEXTO da câmera cresce. O filme é montado inteiro com o plano curto de sempre: elenco, correções, juiz e conferência não sabem que o maior existe. No último passo do envio, a linha que ninguém mudou é trocada pela maior.
// Ordem do plano do Gemini: meio, época e lugar; a ação inteira; a ficha; as proteções.
// Módulo puro, sem import: os montadores leem daqui.
export type ModoPlanoDoGemini2612 = 'off' | 'public'
/** 'off' = o plano do Gemini volta a ser o do Kling 4, byte a byte. */
export const PLANO_DO_GEMINI_2612: ModoPlanoDoGemini2612 = 'public'
export const PLANO_DO_GEMINI_2612_VERSAO = 'camera_inteira_2612_v8'
/** O núcleo do plano (meio, ação, ficha e proteção de texto), sem câmera nem boca. */
export const NUCLEO_DO_GEMINI_2612 = 1_300
/** O teto de um plano dentro do bloco. Cinco planos por bloco, no máximo: 8 mil letras de 20 mil. */
export const TETO_DO_PLANO_2612 = 1_600
/** A ficha e os rótulos de lugar, luz e produto. */
export const FICHA_DO_GEMINI_2612 = 600
export const ROTULO_DO_GEMINI_2612 = 180

/** A linha de um plano no pedido pronto e a que a substitui: a mesma cena, com a ação inteira. */
export interface TrocaDaCamera2612 { plano: number; de: string; para: string }
const LINHA = /^(\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s)(.*)$/u
/** Troca no pedido pronto cada linha que continua exatamente como saiu do montador. Linha que o juiz ou outra regra mudou não casa, e fica. `volta` = desfaz. */
export function comTextoDaCamera2612(prompt: string, trocas: readonly TrocaDaCamera2612[] | undefined, volta = false): string {
  if (!trocas?.length) return prompt
  let plano = -1
  return prompt.split('\n').map((linha) => {
    const m = LINHA.exec(linha)
    if (!m) return linha
    plano++
    const t = trocas.find((x) => x.plano === plano)
    return t && m[2] === (volta ? t.para : t.de) ? m[1] + (volta ? t.de : t.para) : linha
  }).join('\n')
}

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
