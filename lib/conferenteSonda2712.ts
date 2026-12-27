// CONFERENTE-DO-PEDIDO-2712 — a sonda do conferente (app/api/admin/sonda-conferente): em filmes já feitos, pelos textos gravados. Entra número de filme, sai número: nenhuma palavra do pedido, do roteiro ou do texto
// do motor sai daqui. Módulo puro.
import { LEITORES_2712, type Leitor2712 } from '@/lib/cinematic/olhoDaFal2712'
import type { Relato2712 } from '@/lib/conferenteDoPedido2712'

export type Grupo2712 = 'defeito' | 'bom'
export const FILMES_POR_VEZ_2712 = 40
/** O gasto somado que a sonda aceita, e o mais caro que uma leitura pode sair. */
export const TETO_USD_CONFERENTE_2712 = 0.3
export const RESERVA_USD_CONFERENTE_2712 = 0.02
/** A leitura espera mais que no filme de verdade: o prazo é uma das coisas que se medem (`ate_4s`). */
export const PRAZO_DA_SONDA_2712_MS = 12_000
export interface PedidoDaSondaDoConferente2712 { leitor: Leitor2712; filmes: Array<{ id: string; grupo: Grupo2712 }>; gasto: number; prazoMs: number; pensa: 'none' | 'minimal' | 'low' | null }
const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
export function lerPedidoDaSonda2712(b: unknown): PedidoDaSondaDoConferente2712 | null {
  const o = b && typeof b === 'object' && !Array.isArray(b) ? b as Record<string, unknown> : null, leitor = o?.leitor, gasto = numero(o?.gasto), prazoMs = o?.prazo_ms ?? PRAZO_DA_SONDA_2712_MS
  if (!o || typeof leitor !== 'string' || !Object.prototype.hasOwnProperty.call(LEITORES_2712, leitor) || gasto === null || !Number.isInteger(prazoMs) || (prazoMs as number) < 1_000 || (prazoMs as number) > 20_000) return null
  const pensa = o.pensa === undefined ? LEITORES_2712[leitor as Leitor2712].pensa : o.pensa
  if ((pensa !== null && pensa !== 'none' && pensa !== 'minimal' && pensa !== 'low') || !Array.isArray(o.filmes) || !o.filmes.length || o.filmes.length > FILMES_POR_VEZ_2712) return null
  const filmes = o.filmes.map((f) => { const x = f && typeof f === 'object' ? f as Record<string, unknown> : {}; return typeof x.id === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x.id) && (x.grupo === 'defeito' || x.grupo === 'bom') ? { id: x.id.toLowerCase(), grupo: x.grupo as Grupo2712 } : null })
  return filmes.every((f) => f !== null) && new Set(filmes.map((f) => f!.id)).size === filmes.length ? { leitor: leitor as Leitor2712, filmes: filmes as PedidoDaSondaDoConferente2712['filmes'], gasto, prazoMs: prazoMs as number, pensa } : null
}

/** A fala de cada plano: uma por parte do roteiro quando os números batem (`grupos` = as partes de cada cena dividida); senão, a do filme inteiro em todos. */
export function falasDosPlanos2712(partes: readonly string[], grupos: unknown, planos: number, inteira: string): Array<{ fala: string; junta?: boolean }> {
  const lidos = Array.isArray(grupos) ? grupos.flat().filter((n): n is number => Number.isInteger(n)) : []
  const porParte = lidos.length === planos && lidos.every((n) => typeof partes[n] === 'string') ? lidos.map((n) => partes[n]) : partes.length === planos ? [...partes] : null
  return porParte ? porParte.map((fala) => ({ fala })) : Array.from({ length: planos }, () => ({ fala: inteira, junta: true }))
}

export type EstadoDaLinha2712 = 'lido' | 'sem_filme' | 'sem_texto' | 'sem_resposta' | 'sem_verba'
export interface LinhaDaSonda2712 { id: string; grupo: Grupo2712; estado: EstadoDaLinha2712; erro: string | null; pedido: 'ideia' | 'roteiro' | null; ingles: boolean | null; planos: number; fala_por_plano: boolean; itens: number; descartadas: number; acusacoes: Relato2712['acusacoes']; mudaria: number[]; ms: number; usd: number }
export const linhaDaSonda2712 = (f: { id: string; grupo: Grupo2712 }, x: { estado: EstadoDaLinha2712; erro?: string | null; fala_por_plano?: boolean; mudaria?: number[] }, r: Relato2712 | null = null): LinhaDaSonda2712 => ({
  id: f.id.slice(0, 8), grupo: f.grupo, estado: x.estado, erro: x.erro ?? r?.erro ?? null, pedido: r?.pedido ?? null, ingles: r?.ingles ?? null, planos: r?.planos ?? 0, fala_por_plano: x.fala_por_plano === true, itens: r?.itens ?? 0, descartadas: r?.descartadas ?? 0,
  acusacoes: r?.acusacoes ?? [], mudaria: x.mudaria ?? [], ms: r?.ms ?? 0, usd: r?.usd ?? 0,
})
/** O resumo que decide: filmes acusados em cada grupo, e quantas acusações têm o que pôr no lugar. `so_do_pedido` = sem contar o que veio só da fala. */
export function resumoDaSonda2712(linhas: readonly LinhaDaSonda2712[]) {
  const de = (grupo: Grupo2712) => {
    const l = linhas.filter((x) => x.grupo === grupo), lidos = l.filter((x) => x.estado === 'lido'), a = lidos.flatMap((x) => x.acusacoes)
    return { filmes: l.length, lidos: lidos.length, acusados: lidos.filter((x) => x.acusacoes.length).length, acusados_so_do_pedido: lidos.filter((x) => x.acusacoes.some((y) => y.fonte === 'pedido')).length, mudaria: lidos.filter((x) => x.mudaria.length).length,
      acusacoes: a.length, com_frase_pronta: a.filter((x) => x.pronta).length, faltas: a.filter((x) => x.como === 'falta').length, contradicoes: a.filter((x) => x.como === 'contradiz').length }
  }
  const ms = linhas.filter((x) => x.estado === 'lido').map((x) => x.ms).sort((a, b) => a - b)
  return { defeito: de('defeito'), bom: de('bom'), ms_medio: ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length) : 0, ms_maior: ms.at(-1) ?? 0, ate_4s: ms.filter((x) => x <= 4_000).length, usd: Math.round(linhas.reduce((n, x) => n + x.usd, 0) * 1e6) / 1e6 }
}
