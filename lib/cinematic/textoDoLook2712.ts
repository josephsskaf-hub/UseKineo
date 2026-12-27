// ESTILO-MOSTRADO-2712 — o texto que decide o estilo do filme. Saiu de elencoTrava.ts sem mudar uma letra: lá ele vinha com 29 arquivos do servidor, e a tela não podia usar a mesma função.
// Módulo puro e pequeno: a rota e a caixa do Studio leem daqui, e a tela acende o estilo que o filme vai ter.
import { DRAWN_LOOK_PATTERNS, semEstiloNegado, deriveStyleAnchor } from '@/lib/cinematic/sceneStyle'
import { isPreviewStyleCue } from '@/lib/cinematic/characterVoiceAvailable'
import { comBlocosDaIdeia2712, formatoDoPedidoInteiro2612 } from '@/lib/cinematic/formatoInteiro2612' // KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612

const limpa = (s: string) => String(s ?? '').replace(/\s+/g, ' ').trim()

/**
 * O pedido de DESENHO explícito da ideia — só ele vira look (revisão de f009126dc). Da ideia NÃO valem o "animated"/"animation" solto
 * ("an animated debate about taxes" é um debate acalorado, não desenho), "black and white" nem "fairy tale": vale "3D animation",
 * "animated film/style", "cartoon", "Pixar", "anime", "desenho animado", "animación", "animação", "estilo animado"… O roteiro em si
 * continua lido pela régua de sempre (deriveStyleAnchor). Menção negada ("no cartoon") não conta.
 */
const PEDIDO_DE_DESENHO_RE: RegExp[] = [
  ...DRAWN_LOOK_PATTERNS.filter((re) => !/\(animated\|animation\|anime\|manga/.test(re.source)), // a lista da casa sem o padrão do "animated/animation" solto
  /\b(?:anime|manga|claymation|stop[- ]motion|dreamworks|2d animat(?:ed|ion)|comic book style)\b|\b(?:animated|animation)\s+(?:style|look|film|movie|series|short|cartoon)\b|\bin (?:an? )?(?:animated|animation) style\b/i,
  /(?<![\p{L}])(?:estilo animado|estilo de animación|estilo de animação|desenho 3d|dibujo 3d)(?![\p{L}])/iu,
]
export function pedidoDeDesenhoDaIdeia(ideiaOriginal: unknown): string {
  const ideia = typeof ideiaOriginal === 'string' ? semEstiloNegado(limpa(ideiaOriginal).slice(0, 600)) : ''
  if (!ideia) return ''
  return [...new Set(PEDIDO_DE_DESENHO_RE.map((re) => ideia.match(re)?.[0] ?? '').filter(Boolean))].join(', ')
}
/**
 * O texto que decide o look: o roteiro despachado + o pedido de desenho EXPLÍCITO da ideia de onde ele nasceu (body.original_idea, que o
 * Studio só manda quando o roteiro despachado é exatamente o que a ideia gerou). "Estilo animación cinematográfica 3D familiar" vivia só na
 * ideia: o roteiro estruturado em espanhol não citava estilo nenhum e o filme nascia fotorreal. Sem pedido explícito: o roteiro, byte a byte.
 */
export function textoDoLook(prompt: string, ideiaOriginal: unknown, pedidoInteiro?: unknown): string {
  // On checkout resume the entire original_idea can be a single normalized visual cue.
  if (isPreviewStyleCue(ideiaOriginal)) return `${prompt}\n${ideiaOriginal}`
  return comBlocosDaIdeia2712(textoComOEstiloDaIdeia(prompt, ideiaOriginal, pedidoInteiro), pedidoInteiro, ideiaOriginal) // JOGO-DE-BLOCOS-2712
}
function textoComOEstiloDaIdeia(prompt: string, ideiaOriginal: unknown, pedidoInteiro: unknown): string {
  const pedido = pedidoDeDesenhoDaIdeia(ideiaOriginal)
  if (!pedido) {
    // KINEO-FORMATO-DO-PEDIDO-INTEIRO-2612 — a tela corta a ideia em 600 letras; o estilo dito depois disso (ou numa forma fora da lista) entra aqui
    const inteiro = formatoDoPedidoInteiro2612(typeof pedidoInteiro === 'string' && pedidoInteiro.trim() ? pedidoInteiro : ideiaOriginal)
    return inteiro ? `${prompt}\n${inteiro}` : prompt
  }
  // pedido explícito que a régua do look não conhece ("estilo animado"): vai junto a forma que ela conhece (o desenho padrão da casa)
  return deriveStyleAnchor(pedido).look === 'photoreal' ? `${prompt}\n${pedido}, animated film` : `${prompt}\n${pedido}`
}
