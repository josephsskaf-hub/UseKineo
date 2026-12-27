// REFAZER-PEDACO-2612 — o filme longo é feito de pedaços de até 15 s. Quando um só saiu errado, o dono refaz esse pedaço e a montagem volta com a mesma voz, a mesma legenda, a mesma música e os outros clipes.
// Um pedaço custa US$ 1,31; o filme de 60 s inteiro, US$ 5,24 mais as fotos. Só filme da própria conta do dono. O filme original e a Library ficam como estão: o novo é outra linha.
// Aqui só as regras; a rede, o banco e os arquivos ficam em app/api/admin/refazer-pedaco/route.ts.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { trocarClipe } from '@/lib/freeRedo/core'
import { fonteSemMarca } from '@/lib/copiaLimpa0712'

export const MODELOS_DO_PEDACO_2612: ReadonlySet<string> = new Set(['google/gemini-omni-flash/v1.2/text-to-video', 'google/gemini-omni-flash/v1.2/image-to-video', 'google/gemini-omni-flash/v1.2/reference-to-video'])
export const AJUSTE_MAX_2612 = 700, PROMPT_MAX_2612 = 6000

/** O pedido do pedaço, igual ao que foi, com o ajuste no fim do cabeçalho (antes dos planos). Nada mais muda: fotos de referência, duração e formato são os mesmos. */
export function pedidoDoPedaco2612(entrada: unknown, ajuste: unknown): { input: Record<string, unknown> } | { recusa: string } {
  if (!entrada || typeof entrada !== 'object' || Array.isArray(entrada)) return { recusa: 'sem_pedido_original' }
  const e = entrada as Record<string, unknown>, prompt = typeof e.prompt === 'string' ? e.prompt : '', a = typeof ajuste === 'string' ? ajuste.replace(/\s+/g, ' ').trim() : ''
  if (prompt.length < 20) return { recusa: 'sem_pedido_original' }
  if (!a || a.length > AJUSTE_MAX_2612) return { recusa: a ? 'ajuste_longo' : 'sem_ajuste' }
  const i = prompt.indexOf('\n'), novo = i < 0 ? `${prompt} ${a}` : `${prompt.slice(0, i)} ${a}${prompt.slice(i)}`
  return novo.length > PROMPT_MAX_2612 ? { recusa: 'pedido_longo' } : { input: { ...e, prompt: novo } }
}

/** A montagem com o clipe novo no lugar do antigo, sem a plaqueta da casa. */
export function montagemDoPedaco2612(source: Record<string, unknown>, antigo: string, novo: string): { source: Record<string, unknown> } | { recusa: string } {
  const r = trocarClipe(source, antigo, novo)
  if (!r.trocados) return { recusa: 'clipe_nao_esta_na_montagem' }
  return { source: fonteSemMarca(r.source)?.source ?? r.source }
}

/** A anotação da remontagem tem o mesmo id para o mesmo pedaço comprado: duas perguntas ao mesmo tempo, ou uma resposta que se perdeu, nunca mandam montar duas vezes. */
export const idDaRemontagem2612 = (dono: string, pedido: string): string => createHash('sha256').update(`refazer-pedaco:${dono}:${pedido}`).digest('hex').slice(0, 32).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/, '$1-$2-8$3-8$4-$5')

export type PassoDoPedaco2612 =
  | { passo: 'clipe'; video: string; render: string; bloco: number; modelo: string; pedido: string; antigo: string }
  | { passo: 'montagem'; video: string; render: string; bloco: number; montagem: string; clipe: string }
const assina = (segredo: string, dono: string, corpo: string): string => createHmac('sha256', segredo).update(JSON.stringify(['kineo:refazer-pedaco:v1', dono, corpo])).digest('base64url')
/** O passo seguinte viaja assinado no endereço: só quem pediu continua, e nada fica guardado no banco no meio do caminho. */
export function bilhete2612(segredo: string, dono: string, p: PassoDoPedaco2612): string { const corpo = Buffer.from(JSON.stringify(p)).toString('base64url'); return `${corpo}.${assina(segredo, dono, corpo)}` }
export function lerBilhete2612(segredo: string, dono: string, b: unknown): PassoDoPedaco2612 | null {
  const [corpo, sinal, ...resto] = typeof b === 'string' ? b.split('.') : []
  if (!segredo || !corpo || !sinal || resto.length) return null
  const certo = Buffer.from(assina(segredo, dono, corpo)), veio = Buffer.from(sinal)
  if (certo.length !== veio.length || !timingSafeEqual(certo, veio)) return null
  try { const p = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf8')) as PassoDoPedaco2612; return p && (p.passo === 'clipe' || p.passo === 'montagem') ? p : null } catch { return null }
}
