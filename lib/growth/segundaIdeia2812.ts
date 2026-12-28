// SEGUNDA-IDEIA-2812 — quem pede outro filme enquanto o anterior ainda está sendo feito e não tem crédito para ele. A ideia nova vai aos planos, no topo, com a
// frase de que o filme grátis continua sendo feito; quem repete a MESMA ideia fica na caixa e lê que aquele filme já está sendo feito. No navegador fica só a
// marca da ideia, nunca o texto. Módulo puro.
export type ModoSegundaIdeia2812 = 'off' | 'public'
/** 'off' = a tela de antes, byte a byte. */
export const SEGUNDA_IDEIA_2812: ModoSegundaIdeia2812 = 'public'
export const SEGUNDA_IDEIA_EVENTO = 'next_idea_during_wait'
export const MESMA_IDEIA_AVISO = 'This film is already being made. It will be in your Library in a few minutes. Write a new idea to make another one.'
const PREFIXO = 'kineo:idea-in-progress:1:'
/** O mesmo prazo de FILME_EM_CURSO_PRAZO_MS: depois dele nenhuma marca segura ninguém. */
const VALE_MS = 30 * 60_000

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

/** Chamado quando a ideia segue para virar filme. */
export function guardarIdeiaDoFilme(dono: string | null | undefined, texto: string, agora: number, gaveta: Gaveta | null = daqui()): void {
  if (!dono || !texto.trim() || !gaveta) return
  try { gaveta.setItem(PREFIXO + dono, JSON.stringify({ m: marcaDaIdeia(texto), em: agora })) } catch { /* sem onde guardar: vale a pergunta ao servidor */ }
}

/** Esta é a ideia do último filme pedido por esta conta neste navegador? Sem marca, ou com marca velha, a resposta é não. */
export function ehAMesmaIdeia(dono: string | null | undefined, texto: string, agora: number, gaveta: Gaveta | null = daqui()): boolean {
  if (!dono || !gaveta) return false
  try {
    const g = JSON.parse(gaveta.getItem(PREFIXO + dono) ?? 'null') as { m?: unknown; em?: unknown } | null
    return Boolean(g) && typeof g!.em === 'number' && agora - g!.em >= 0 && agora - g!.em < VALE_MS && g!.m === marcaDaIdeia(texto)
  } catch { return false }
}

/** A resposta de /api/compose/active diz que um filme desta conta está sendo feito agora? Conta também o pedido que acabou de entrar. */
export function filmeSendoFeito(corpo: unknown, agora: number): boolean {
  const c = corpo as { state?: unknown; degraded?: unknown; started_at?: unknown; starting_at?: unknown } | null
  if (!c || typeof c !== 'object' || c.degraded === true) return false
  const recente = (v: unknown) => { const em = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isFinite(em) && agora - em < VALE_MS }
  return (c.state === 'rendering' && recente(c.started_at)) || (c.state !== 'failed' && recente(c.starting_at))
}
