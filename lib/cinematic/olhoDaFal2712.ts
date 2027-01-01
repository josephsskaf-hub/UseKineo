// OLHO-QUE-ENXERGA-2712 — um leitor de imagem pela fal, sem a conta da OpenAI: o mesmo roteador que a rede de SEM-CREDITO-2512 já usa. O conferente das fotos lê hoje pelo gpt-4o-mini, que sai do ar em 14/01, reprova foto
// boa por "estilo" e não vê a foto deitada nem duas cenas coladas. Aqui fica só a chamada; quem pergunta e quem decide moram em outro arquivo. Um POST, sem repetir: falhou, `conteudo` vem null e quem chamou decide.
import { ROTEADOR_DA_FAL_2512 } from '@/lib/semCreditoOpenAI2512'

export type Pensa2712 = 'none' | 'minimal' | 'low'
/** Os leitores aceitos: o mínimo que o fornecedor deixa cada um pensar, e o dólar por token (catálogo público do roteador, 27/12). O 3.6 e o 3.7 ficam fora porque saem do ar em 28/01. */
export const LEITORES_2712 = {
  'google/gemini-3.5-flash-lite': { pensa: 'minimal', entrada: 0.3e-6, saida: 2.5e-6 },
  'google/gemini-3.1-flash-lite': { pensa: 'none', entrada: 0.25e-6, saida: 1.5e-6 },
  'google/gemini-3.8-flash': { pensa: 'low', entrada: 0.825e-6, saida: 4.125e-6 },
  'openai/gpt-6-luna': { pensa: 'none', entrada: 0.1e-6, saida: 0.5e-6 },
  'openai/gpt-4o-mini': { pensa: null, entrada: 0.15e-6, saida: 0.6e-6 },
} as const satisfies Record<string, { pensa: Pensa2712 | null; entrada: number; saida: number }>
export type Leitor2712 = keyof typeof LEITORES_2712
export const ehLeitor2712 = (v: unknown): v is Leitor2712 => typeof v === 'string' && Object.prototype.hasOwnProperty.call(LEITORES_2712, v)

export interface PedidoDoOlho2712 { leitor: Leitor2712; sistema: string; texto: string; imagem: string; /** a imagem de referência de quem está na foto: vai depois dela, numerada */ referencias?: readonly string[]; detalhe: 'low' | 'high' | 'auto'; pensa: Pensa2712 | null; maxTokens: number }
export interface Olhada2712 { conteudo: string | null; usd: number; ms: number; status: number | null; tokens: { entrada: number; saida: number } | null; erro: string | null }
type Resposta = { error?: { message?: unknown } | null; choices?: Array<{ finish_reason?: unknown; message?: { content?: unknown } }>; usage?: { cost?: unknown; prompt_tokens?: unknown; completion_tokens?: unknown } }
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)

export async function olharPelaFal2712(p: PedidoDoOlho2712 & { tempos?: readonly number[] }, deps: { fetchImpl?: typeof fetch; chave?: string; timeoutMs?: number; agora?: () => number } = {}): Promise<Olhada2712> {
  const agora = deps.agora ?? Date.now, t0 = agora(), chave = deps.chave ?? process.env.FAL_KEY, nada = { conteudo: null, usd: 0, ms: 0, status: null, tokens: null, erro: null }
  if (!chave) return { ...nada, erro: 'sem_chave' }
  const imagens = [p.imagem, ...(p.referencias ?? [])], tempos = p.tempos
  if (tempos && (tempos.length !== imagens.length || imagens.some((_, i) =>
    !Number.isFinite(tempos[i]) || tempos[i] < 0 || (i > 0 && tempos[i] <= tempos[i - 1])))) return { ...nada, erro: 'tempo_invalido' }
  const ctrl = new AbortController(), relogio = setTimeout(() => ctrl.abort(), deps.timeoutMs ?? 9_000)
  const foto = (url: string) => ({ type: 'image_url', image_url: { url, detail: p.detalhe } })
  const rotulo = (i: number) => ({ type: 'text', text: tempos ? `t=${tempos[i]}s` : `PICTURE ${i + 1}:` })
  try {
    const r = await (deps.fetchImpl ?? fetch)(ROTEADOR_DA_FAL_2512, { method: 'POST', signal: ctrl.signal, cache: 'no-store', headers: { 'content-type': 'application/json', authorization: `Key ${chave}` }, body: JSON.stringify({
      model: p.leitor, temperature: 0, max_tokens: p.maxTokens, response_format: { type: 'json_object' }, ...(p.pensa ? { reasoning: { effort: p.pensa } } : {}),
      messages: [{ role: 'system', content: p.sistema }, { role: 'user', content: [{ type: 'text', text: p.texto }, ...(tempos || imagens.length > 1 ? imagens.flatMap((url, i) => [rotulo(i), foto(url)]) : [foto(p.imagem)])] }],
    }) })
    const cru = await r.text(), c = (() => { try { return JSON.parse(cru) as Resposta } catch { return null } })(), entrada = numero(c?.usage?.prompt_tokens), saida = numero(c?.usage?.completion_tokens), preco = LEITORES_2712[p.leitor]
    const conta = { usd: numero(c?.usage?.cost) ?? (entrada !== null && saida !== null ? entrada * preco.entrada + saida * preco.saida : 0), ms: agora() - t0, status: r.status, tokens: entrada !== null && saida !== null ? { entrada, saida } : null }
    // o roteador às vezes responde 200 com o erro no corpo
    const um = c?.choices?.[0], dito = um?.message?.content, serve = r.ok && !c?.error && um?.finish_reason !== 'error' && typeof dito === 'string' && dito.trim() !== ''
    return serve ? { conteudo: (dito as string).trim(), ...conta, erro: null } : { conteudo: null, ...conta, erro: `${r.ok ? 'sem_resposta' : 'http_' + r.status}: ${cru.slice(0, 240)}` }
  } catch (e) {
    return { ...nada, ms: agora() - t0, erro: ctrl.signal.aborted ? 'prazo' : `rede: ${String((e as { message?: unknown } | null)?.message ?? '').slice(0, 120)}` }
  } finally { clearTimeout(relogio) }
}

// ═══ A sonda (app/api/admin/sonda-olho): só o fundador, uma imagem nossa por vez, com teto de dinheiro ═══
export const TETO_USD_2712 = 0.3
/** O mais caro que uma olhada pode sair, para o teto nunca ser passado pela última. */
export const RESERVA_USD_2712 = 0.012
const texto = (v: unknown, de: number, ate: number): string | null => (typeof v === 'string' && v.trim().length >= de && v.length <= ate ? v.trim() : null)
/** A imagem que a fal fez para um filme nosso. Endereço de fora não vai a ninguém. */
function daNossaFal(v: unknown): string | null {
  try { const u = new URL(String(v)); return u.protocol === 'https:' && !u.port && !u.username && /^v\d+[a-z]?\.fal\.media$/.test(u.hostname) && u.pathname.startsWith('/files/') ? u.href : null } catch { return null }
}
/** Uma imagem nossa montada no navegador (girada, ou duas coladas), dentro do pedido: só JPEG ou PNG de verdade, até 1,5 MB. Vai ao leitor e não fica em lugar nenhum. */
export const EMBUTIDA_MAX_BYTES_2712 = 1_500_000
function embutida(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > Math.ceil(EMBUTIDA_MAX_BYTES_2712 / 3) * 4 + 30) return null
  const m = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v)
  return m && m[2].length % 4 === 0 && m[2].startsWith(m[1] === 'jpeg' ? '/9j/' : 'iVBORw0KGgo') ? v : null // os primeiros bytes de cada formato
}
/** `gasto` = o que quem chama já somou: o servidor guarda a conta dele, mas cada pedido pode cair num servidor diferente. */
export function lerPedidoDoOlho2712(b: unknown): (PedidoDoOlho2712 & { gasto: number }) | null {
  const o = b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : null
  if (!o || !ehLeitor2712(o.leitor)) return null
  const sistema = texto(o.sistema, 40, 9_000), pergunta = texto(o.texto, 1, 2_000), imagem = daNossaFal(o.imagem) ?? embutida(o.imagem), gasto = numero(o.gasto), maxTokens = o.max_tokens ?? 900
  const detalhe = o.detalhe ?? 'high', pensa = o.pensa === undefined ? LEITORES_2712[o.leitor].pensa : o.pensa
  const refs = o.referencias === undefined ? [] : Array.isArray(o.referencias) && o.referencias.length <= 2 ? o.referencias.map(daNossaFal) : [null] // até duas folhas de personagem, só da nossa fal
  if (!sistema || !pergunta || !imagem || refs.includes(null) || gasto === null || !Number.isInteger(maxTokens) || (maxTokens as number) < 50 || (maxTokens as number) > 1_500) return null
  if ((detalhe !== 'low' && detalhe !== 'high' && detalhe !== 'auto') || (pensa !== null && pensa !== 'none' && pensa !== 'minimal' && pensa !== 'low')) return null
  return { leitor: o.leitor, sistema, texto: pergunta, imagem, ...(refs.length ? { referencias: refs as string[] } : {}), detalhe, pensa, maxTokens: maxTokens as number, gasto }
}
export const cabeNoTeto2712 = (gasto: number): boolean => gasto + RESERVA_USD_2712 <= TETO_USD_2712
