// SEGUNDA-IDEIA-2812 — quem pede outro filme enquanto o anterior ainda está sendo feito e não tem crédito para ele. A ideia nova vai aos planos, no topo, com a
// frase de que o filme grátis continua sendo feito; quem repete a MESMA ideia fica na caixa e lê que aquele filme já está sendo feito. No navegador fica só a
// marca da ideia, nunca o texto. Módulo puro.
export type ModoSegundaIdeia2812 = 'off' | 'public'
/** 'off' = a tela de antes, byte a byte. */
export const SEGUNDA_IDEIA_2812: ModoSegundaIdeia2812 = 'public'
export const SEGUNDA_IDEIA_EVENTO = 'next_idea_during_wait'
export const MESMA_IDEIA_AVISO = 'This film is already being made. It will be in your Library in a few minutes. Write a new idea to make another one.'
const PREFIXO = 'kineo:idea-in-progress:1:'
/** O mesmo prazo de FILME_EM_CURSO_PRAZO_MS: um pedido mais velho que isso não está mais sendo feito. */
const VALE_MS = 30 * 60_000
/** A marca vale mais que o filme demora: quem diz que ele ainda está sendo feito é o servidor. */
const MARCA_VALE_MS = 60 * 60_000

type Gaveta = Pick<Storage, 'getItem' | 'setItem'>
const daqui = (): Gaveta | null => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }

/** Marca de 53 bits do texto, sem espaço sobrando nem maiúscula. O texto não volta dela. */
export function marcaDaIdeia(texto: string): string {
  const t = texto.normalize('NFKC').toLowerCase().replace(/[\s\u200b-\u200f\ufeff]+/g, ' ').trim()
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < t.length; i += 1) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return `${t.length}:${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`
}

/** Chamado quando o filme desta ideia é pedido ao servidor. */
export function guardarIdeiaDoFilme(dono: string | null | undefined, texto: string, agora: number, gaveta: Gaveta | null = daqui()): void {
  if (!dono || !texto.trim() || !gaveta) return
  try { gaveta.setItem(PREFIXO + dono, JSON.stringify({ m: marcaDaIdeia(texto), em: agora })) } catch { /* sem onde guardar: vale a pergunta ao servidor */ }
}

export type QualIdeia = 'mesma' | 'nova' | 'desconhecida'
/** Esta é a ideia do último filme que esta conta pediu neste navegador? Sem marca (outro aparelho, janela anônima) não há como saber, e nada muda para a pessoa. */
export function qualIdeia(dono: string | null | undefined, texto: string, agora: number, gaveta: Gaveta | null = daqui()): QualIdeia {
  if (!dono || !gaveta) return 'desconhecida'
  try {
    const g = JSON.parse(gaveta.getItem(PREFIXO + dono) ?? 'null') as { m?: unknown; em?: unknown } | null
    if (!g || typeof g.m !== 'string' || typeof g.em !== 'number' || agora - g.em < 0 || agora - g.em >= MARCA_VALE_MS) return 'desconhecida'
    return g.m === marcaDaIdeia(texto) ? 'mesma' : 'nova'
  } catch { return 'desconhecida' }
}

/** A resposta de /api/compose/active diz que um filme desta conta está sendo feito agora? Conta também o pedido que acabou de entrar. */
export function filmeSendoFeito(corpo: unknown, agora: number): boolean {
  const c = corpo as { state?: unknown; degraded?: unknown; started_at?: unknown; starting_at?: unknown } | null
  if (!c || typeof c !== 'object' || c.degraded === true) return false
  const recente = (v: unknown) => { const em = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(em) && agora - em < VALE_MS }
  return (c.state === 'rendering' && recente(c.started_at)) || (c.state !== 'failed' && recente(c.starting_at))
}

/** O que a página de planos pode dizer do filme grátis agora. null = nada a dizer. */
export function estadoDoFilmeGratis(corpo: unknown, agora: number): 'making' | 'ready' | null {
  if (filmeSendoFeito(corpo, agora)) return 'making'
  const c = corpo as { state?: unknown; degraded?: unknown; completed_at?: unknown } | null
  const em = c && typeof c === 'object' && c.degraded !== true && c.state === 'completed' && typeof c.completed_at === 'string' ? Date.parse(c.completed_at) : NaN
  return Number.isFinite(em) && agora - em < VALE_MS ? 'ready' : null
}

/** Uma volta da página de planos: o que dizer agora (null = o que já estava) e se ainda vale perguntar. Sem resposta, a frase dura no máximo dez minutos. */
export function voltaDoFilmeGratis(corpo: unknown, abertaHaMs: number, agora: number): { estado: 'making' | 'ready' | 'nada' | null; para: boolean } {
  if (!corpo) { const velha = abertaHaMs >= 10 * 60_000; return { estado: velha ? 'nada' : null, para: velha } }
  const estado = estadoDoFilmeGratis(corpo, agora) ?? 'nada'
  return { estado, para: estado !== 'making' || abertaHaMs >= VALE_MS }
}

/** Pergunta ao servidor, com prazo: a tela nunca fica presa esperando a resposta. */
export async function perguntarDoFilme(prazoMs = 4_000): Promise<unknown> {
  let relogio: ReturnType<typeof setTimeout> | undefined
  const corte = typeof AbortController === 'function' ? new AbortController() : null
  const leitura = fetch('/api/compose/active', { cache: 'no-store', credentials: 'same-origin', ...(corte ? { signal: corte.signal } : {}) }).then(r => (r.ok ? r.json() : null)).catch(() => null)
  const prazo = new Promise<null>(ok => { relogio = setTimeout(() => { corte?.abort(); ok(null) }, prazoMs) })
  try { return await Promise.race([leitura, prazo]) } finally { clearTimeout(relogio) }
}
