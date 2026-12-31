// KINEO-BLOCO-PERDIDO-2612 — o filme em blocos só é entregue inteiro. Bloco que o motor confirmou que falhou é refeito UMA vez; falhou de novo, os créditos voltam.
//
// O caso (10/12): 2 dos 3 blocos falharam, a falha veio sem motivo, a política leu "desconhecida" e não refez; a montagem usou o bloco que sobrou e entregou 11,8 s de um filme de 35 s, com
// 37 s de voz. Decisão da CEO, 26/12: refaz só o bloco que faltou, uma vez, com falha confirmada pelo motor; envio sem resposta nunca ganha outro; filme com bloco faltando não sai, em nenhum caso.
//
// Nada aqui move crédito: a devolução é a do finalizador de sempre. Módulo puro.
import { vale2612, type ModoDaChave2612 } from '@/lib/cinematic/chaveCasa2612'

export type ModoBlocoPerdido2612 = ModoDaChave2612
/** 'off' = o de antes: o bloco não é refeito e o filme sai com os que ficaram prontos. */
export const BLOCO_PERDIDO_2612: ModoBlocoPerdido2612 = 'public'
export const BLOCO_PERDIDO_EVENTO_2612 = 'bloco_perdido_2612'
/** Quantas vezes o mesmo bloco pode ser refeito. */
export const REFAZ_BLOCO_MAX_2612 = 1

/** O claim assinado nasceu no despacho em blocos do Gemini? */
export function filmeEmBlocos2612(response: Record<string, unknown> | null | undefined, modo: ModoBlocoPerdido2612 = BLOCO_PERDIDO_2612): boolean {
  // 'casa': quem diz que o filme é da casa é o registro dele, assinado no nascimento; a consulta, o cron e o finalizador não precisam saber o e-mail
  if (!response || typeof response !== 'object' || !vale2612(modo, response.casa_2612 === true)) return false
  const marca = response.omni_multibloco_0612, modelo = response.fal_model
  return !!marca && typeof marca === 'object' && typeof modelo === 'string' && (modelo.startsWith('google/gemini-omni-flash/') || Array.isArray(response.vidu_blocos_3112) && /^(fal-ai\/vidu\/q4|kling\/v4)\//.test(modelo))
}

/** Falta algum bloco? Só o filme em blocos responde sim. */
export const faltaBloco2612 = (response: Record<string, unknown> | null | undefined, prontos: number, total: number): boolean => filmeEmBlocos2612(response) && prontos < total

/** O tamanho que o despacho aceita (OMNI_PROMPT_MAX_CHARS): o bloco refeito aceita o mesmo. */
export const LETRAS_DO_BLOCO_2612 = 20_000
/** O pedido assinado do bloco, conferido antes de qualquer gasto. null = não dá para reenviar. O prompt volta exato. */
export function pedidoDoBloco2612(response: Record<string, unknown> | null | undefined, index: number, model: string): { input: Record<string, unknown>; prompt: string } | null {
  const lista = response?.scene_fal_inputs, cru: unknown = Array.isArray(lista) ? lista[index] : null
  if (!cru || typeof cru !== 'object' || Array.isArray(cru)) return null
  const input = cru as Record<string, unknown>, { prompt, image_url: foto } = input
  if (typeof prompt !== 'string' || prompt.trim().length < 20 || prompt.length > LETRAS_DO_BLOCO_2612) return null
  return (model.endsWith('/image-to-video') ? typeof foto === 'string' && foto.startsWith('https://') : foto === undefined) ? { input, prompt } : null
}

export type RegraDoBloco2612 = { maximo: number; confirmadaBasta: boolean; todosOuNenhum: true; serve: (index: number, model: string) => boolean }
/** A regra de refazer deste filme. null = a de sempre. O limite de uma vez vale sempre; a falha sem motivo só basta quando algum bloco ficou pronto: com nenhum, o filme inteiro falhou, e comprar tudo de
 *  novo não é refazer "o que faltou". Todos ou nenhum: se um dos blocos que faltam não pode ser refeito (nem o pedido dele serve), o filme já não sai, e refazer os outros seria gasto à toa. */
export const regraDoBloco2612 = (response: Record<string, unknown> | null | undefined, prontos: number): RegraDoBloco2612 | null =>
  filmeEmBlocos2612(response) ? { maximo: REFAZ_BLOCO_MAX_2612, confirmadaBasta: prontos > 0, todosOuNenhum: true, serve: (index, model) => pedidoDoBloco2612(response, index, model) !== null } : null

/** O motivo de saldo escondido no corpo de um erro HTTP. Sem ele um 422 de "saldo esgotado" parecia recusa comum e ganhava outro envio. */
export function saldoNoErro2612(error: unknown): string {
  const corpo = (error as { body?: { detail?: unknown; message?: unknown; error?: unknown } } | null)?.body, texto = [corpo?.detail, corpo?.message, corpo?.error, (error as { message?: unknown } | null)?.message].filter((v): v is string => typeof v === 'string').map((v) => v.slice(0, 2000)).join(' ')
  return /exhausted balance|insufficient (?:funds|balance|credits)|user is locked|billing|payment required/i.test(texto) ? 'exhausted balance' : ''
}

// O relógio é do pedido deste bloco. Um irmão pronto ou refeito não altera seu prazo.
export function reservaDoBloco3112(model: string) {
  return model.startsWith('fal-ai/vidu/q4/') || model.startsWith('kling/v4/')
}
export function resultadoVazio3112(response: Record<string, unknown> | null | undefined, inicio: string | undefined,
  index: number, id: string, model: string) {
  if (!response?.ativar_vidu_3112 || !filmeEmBlocos2612(response) || !reservaDoBloco3112(model)) return false
  const h = response?.scene_retry_replacements
  const troca = Array.isArray(h) && h.find(t => t.index === index && t.new_request_id === id)
  const enviado = troca ? troca.enviado_em : Date.parse(inicio ?? '')
  return Number.isFinite(enviado) && Date.now() - enviado >= 480_000
}
