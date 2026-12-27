// KINEO-HD1080-2412 — "O dobro dos créditos" (dono, 24/12/2026): o assinante pode pedir a imagem do filme em 1080p de origem.
// Módulo puro, o mesmo na tela, na cobrança e na montagem: quem pode, em qual filme cabe e quanto custa.
// Só nos filmes que saem em blocos do Gemini Omni (17 a 60 s, narrados). Ali ou todos os blocos saem em 1080p ou o filme inteiro é estornado,
// então ninguém paga o dobro e recebe 720p. O de 15 s tem reserva em outro motor, sem 1080p: fica de fora.
export type ModoHd1080_2412 = 'off' | 'internal' | 'public'
/** 'internal' = só a conta da casa · 'public' = todo assinante · 'off' = a opção some e o servidor recusa. */
export const HD1080_FILME_2412: ModoHd1080_2412 = 'public'
export const HD1080_MIN_SEGUNDOS = 17
export const HD1080_MAX_SEGUNDOS = 60
/** As durações que a tela oferece. A montagem só aceita estas: um pedido feito à mão com 55 s seria cobrado aqui e recusado lá. */
export const HD1080_DURACOES: readonly number[] = [30, 35, 45, 60]

export function hd1080Aberto2412(conta: { pagante: boolean; casa: boolean }, modo: ModoHd1080_2412 = HD1080_FILME_2412): boolean {
  return modo !== 'off' && (conta.casa || (modo === 'public' && conta.pagante))
}

export interface FilmeHd1080_2412 { standard: boolean; segundos: number; formato: string; narrador: boolean; estrela: boolean }

export function hd1080Cabe2412(f: FilmeHd1080_2412): boolean {
  return f.standard && f.narrador && !f.estrela && (f.formato === '9:16' || f.formato === '16:9') &&
    HD1080_DURACOES.includes(f.segundos)
}

/** O que se soma ao preço do filme: o próprio preço, então o total é o dobro. */
export function sobretaxaHd1080_2412(precoDoFilme: number, segundos: number, ligado: boolean): number {
  return ligado && segundos >= HD1080_MIN_SEGUNDOS && segundos <= HD1080_MAX_SEGUNDOS ? precoDoFilme : 0
}

export type DecisaoHd1080_2412 = { ok: true; ligado: boolean } | { ok: false; erro: string; motivo: string }

/** Pedido que não pode ser atendido é recusado antes de cobrar. Nunca vira 720p em silêncio. */
export function decidirHd1080_2412(pedido: unknown, aberto: boolean, filme: FilmeHd1080_2412): DecisaoHd1080_2412 {
  if (pedido !== true) return { ok: true, ligado: false }
  if (!aberto) return { ok: false, motivo: 'hd_1080_not_available', erro: 'The sharper 1080p picture is not available on this account. Choose the standard picture and try again. Nothing was charged.' }
  if (!hd1080Cabe2412(filme)) return { ok: false, motivo: 'hd_1080_film_not_supported', erro: 'The sharper 1080p picture works on narrated Standard films of 30 to 60 seconds, in 9:16 or 16:9. Change the film or choose the standard picture. Nothing was charged.' }
  return { ok: true, ligado: true }
}

/**
 * O que vai assinado no pedido de um filme em 1080p. O débito guarda o preço da duração cobrada; se o roteiro encurtou o filme depois, a
 * diferença já voltou em créditos e o recibo diz qual filme saiu e quanto ele custa. Encurtado abaixo do mínimo = imagem padrão: a sobretaxa
 * toda voltou e o recibo não assina 1080p.
 */
export function reciboDoHd1080_2412(cobrado: number, segundosCobrados: number, segundosEntregues: number, precoDoFilme: (segundos: number) => number): Record<string, unknown> {
  return {
    ...(sobretaxaHd1080_2412(1, segundosEntregues, true) > 0 ? { hd_1080_sobretaxa_cr: sobretaxaHd1080_2412(precoDoFilme(segundosCobrados), segundosCobrados, true) } : {}),
    ...(segundosEntregues < segundosCobrados ? { filme_encurtado_2412: { cobrado_cr: cobrado, segundos: segundosEntregues, preco_cr: precoDoFilme(segundosEntregues) } } : {}),
  }
}

/**
 * O que foi cobrado além do preço do filme, lido do recibo assinado. Filme encurtado: a conta fecha com a duração que saiu, e a montagem usa
 * essa duração. Sem encurtar, só vale se for exatamente metade do que foi cobrado; qualquer outra coisa = 0, e a montagem recusa.
 */
export function sobretaxaAssinadaDoHd1080_2412(response: Record<string, unknown> | null | undefined, creditCost: number): number {
  const curto = response?.filme_encurtado_2412 as { cobrado_cr?: unknown; segundos?: unknown; preco_cr?: unknown } | null | undefined
  if (curto) {
    const preco = curto.preco_cr
    return curto.cobrado_cr === creditCost && curto.segundos === response?.duration && typeof preco === 'number' && Number.isInteger(preco) && preco > 0 && preco < creditCost ? creditCost - preco : 0
  }
  const v = response?.hd_1080_sobretaxa_cr
  return typeof v === 'number' && Number.isInteger(v) && v > 0 && v * 2 === creditCost ? v : 0
}
