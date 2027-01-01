import { semCenarioFixo3112 } from './cenarioFixo3112'

type Chave = 'off' | 'internal' | 'public'
export const RESERVA_VIDU_3112: Chave = 'public'
export const VIDU_REF = 'fal-ai/vidu/q4/reference-to-video'
export const VIDU_INICIAL = 'fal-ai/vidu/q4/image-to-video'
export const ehVidu3112 = (m: unknown) => m === VIDU_REF || m === VIDU_INICIAL

export function acessoVidu3112(casa: boolean, corpo: unknown, chave: Chave = RESERVA_VIDU_3112) {
  const b = corpo as { como_cliente?: unknown; reserva_vidu_3112?: unknown; reserva_forcada_3112?: unknown }
  const ativo = chave === 'public' || chave === 'internal' && casa &&
    (b.como_cliente !== true || b.reserva_vidu_3112 === true)
  return { ativo, forcado: ativo && casa && b.reserva_forcada_3112 === true }
}

// O /status precisa tanto do pedido real para repetir o Omni quanto do texto anterior para o Vidu.
export function entradaVidu0101(entrada: unknown, marca: Record<string, unknown>) {
  return marca.som_de_cena_0101 === true && typeof marca.prompt_vidu_0101 === 'string' && entrada && typeof entrada === 'object'
    ? { ...entrada, prompt: marca.prompt_vidu_0101 } : entrada
}

export type PedidoVidu = { model: string; input: Record<string, unknown> }
type Traducao = { ok: true; pedido: PedidoVidu } | { ok: false; motivo: string }
function https(u: unknown) {
  if (typeof u !== 'string' || !/^https:\/\/[^/\s]/i.test(u) || /\s/.test(u)) return false
  try { return !!new URL(u).hostname } catch { return false }
}

// A troca das citações também pode ultrapassar o teto. Em ambos os casos
// sai primeiro a cláusula opcional, sem truncar a ação nem alterar o Omni.
export function traduzirVidu3112(entrada: unknown): Traducao {
  const pedido = (entrada ?? {}) as Record<string, unknown>
  const resultado = traduzirPedido(pedido)
  if (resultado.ok || resultado.motivo !== 'texto' || typeof pedido.prompt !== 'string') return resultado
  const prompt = semCenarioFixo3112(pedido.prompt)
  return prompt === pedido.prompt ? resultado : traduzirPedido({ ...pedido, prompt })
}

function traduzirPedido(entrada: Record<string, unknown>): Traducao {
  const { prompt, duration, aspect_ratio, image_urls, image_url, end_image_url } = entrada
  const nao = (motivo: string): Traducao => ({ ok: false, motivo })
  if (typeof duration !== 'number' || !Number.isInteger(duration) || duration < 3 || duration > 16) return nao('duracao')
  if (aspect_ratio !== '9:16' && aspect_ratio !== '16:9' && !(image_url && aspect_ratio === undefined)) return nao('proporcao')
  if (typeof prompt !== 'string' || !prompt.trim() || [...prompt].length > 5000) return nao('texto')
  const fotos = image_urls === undefined ? [] : image_urls
  if (!Array.isArray(fotos) || fotos.length > 12 || !fotos.every(https) || end_image_url !== undefined ||
      image_url !== undefined && (!https(image_url) || fotos.length)) return nao('foto')
  if (/@(?:reference_image|image\d)|<(?:(?:FIRST|LAST)_FRAME|VIDEO_REF_)/i.test(prompt)) return nao('citacao')
  const citadas = new Set<number>()
  const texto = prompt.replace(/<IMAGE_REF_(0|[1-9]\d*)>|\b(first|second) reference image\b/gi, (_, n, ord) => {
    const i = ord ? (ord.toLowerCase() === 'first' ? 0 : 1) : Number(n)
    citadas.add(i)
    return '[@reference_image_' + (i + 1) + ']'
  })
  if (/<\s*image_ref|(?:third|fourth|fifth|\d+(?:st|nd|rd|th)?) reference image\b/i.test(texto) ||
      citadas.size !== fotos.length || fotos.some((_, i) => !citadas.has(i))) return nao('citacao')
  if ([...texto].length > 5000) return nao('texto')
  if (!image_url && !fotos.length) return nao('foto')
  const base = { audio: false, prompt: texto, duration, resolution: '720p' }
  return { ok: true, pedido: image_url
    ? { model: VIDU_INICIAL, input: { ...base, image_url } }
    : { model: VIDU_REF, input: { ...base, reference_image_urls: [...fotos], aspect_ratio } } }
}

export type MarcaVidu = {
  caminho: 'onda' | 'forcado' | 'queda' | 'corrida' | 'bloco'
  inicio: number
  segundos: number
  omni: number
  vidu: boolean
  kling: boolean
  cost_usd: number
  motivo?: string
  id?: string
  recusaKling?: boolean
  recusaVidu?: boolean
  limiteMilliusd?: number
  fim?: 'ok' | 'falha_tecnica' | 'conteudo' | 'cancelado'
  troca?: string
  troca_em?: number
  bloco?: number
}
export function custoVidu3112(m: Omit<MarcaVidu, 'cost_usd'>): MarcaVidu {
  // O razão só aceita 2355 (Vidu sozinho) ou 3584 (combinações).
  // Vidu + Kling, com ou sem Omni, ultrapassa 3584. Preservar aqui o custo dos envios, sem tokens.
  return { ...m, cost_usd: m.segundos * (819 * m.omni + (m.vidu ? 950 : 0) + (m.kling ? 1570 : 0)) / 10000 }
}
export function cabeEnvio3112(m: MarcaVidu, motor: 'kling' | 'omni') {
  if (m.limiteMilliusd === undefined) return true
  const total = custoVidu3112({ ...m, kling: motor === 'kling' || m.kling, omni: m.omni + Number(motor === 'omni') })
  return Math.round(total.cost_usd * 10000) <= m.limiteMilliusd * 10
}

export function dadosVidu3112(m: MarcaVidu, agora: number) {
  return { caminho: m.caminho, traduziu: !m.motivo || !['foto','texto','citacao','proporcao','duracao'].includes(m.motivo),
    motivo: m.motivo ?? null, bloco: m.bloco ?? null, segundos: m.segundos, fim: m.fim ?? null,
    segundos_ate_pronto: m.fim === 'ok' ? Math.max(0, agora - m.inicio) / 1000 : null,
    caiu_no_kling: m.kling, ...(m.recusaVidu && { recusa_vidu: true }), cost_usd: m.cost_usd, omni_envios: m.omni }
}
