// TEMPORADA-2612 (T2) — o pedido como a tela o conhece. Sem banco: este arquivo vai para o navegador.
export type EstadoDoEpisodio = 'waiting' | 'filming' | 'ready' | 'remaking' | 'paused' | 'stopped'
export type EpisodioMeu = { n: number; estado: EstadoDoEpisodio; titulo: string; linha: string; video: string | null; capa: string | null; legenda: string; hashtags: string[]; /** Pode ser refeito de graça agora. */ refaz: boolean }
export type PedidoMeu = { id: string; estado: 'active' | 'paused' | 'completed' | /** O pagamento voltou: não se grava mais nada. */ 'stopped'; nome: string; lingua: string; prontos: number; total: number; /** Quantos refeitos de graça ainda há. */ restam: number; episodios: EpisodioMeu[] }

const ESTADOS: readonly EstadoDoEpisodio[] = ['waiting', 'filming', 'ready', 'remaking', 'paused', 'stopped']
const texto = (v: unknown) => typeof v === 'string' ? v : ''
const https = (v: unknown): string | null => typeof v === 'string' && v.startsWith('https://') ? v : null
const inteiro = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 ? v as number : 0
/** O que a tela aceita do servidor. null = a resposta não serve. */
export function lerPedidos(x: unknown): PedidoMeu[] | null {
  const l = (x as { pedidos?: unknown } | null)?.pedidos
  if (!Array.isArray(l)) return null
  return l.flatMap((p): PedidoMeu[] => !p || typeof p.id !== 'string' || !Array.isArray(p.episodios) ? [] : [{
    id: p.id, estado: p.estado === 'paused' || p.estado === 'completed' || p.estado === 'stopped' ? p.estado : 'active', nome: texto(p.nome), lingua: texto(p.lingua), prontos: inteiro(p.prontos), total: inteiro(p.total), restam: inteiro(p.restam),
    episodios: p.episodios.flatMap((e: Record<string, unknown> | null): EpisodioMeu[] => !e || !Number.isInteger(e.n) ? [] : [{ n: e.n as number, estado: ESTADOS.includes(e.estado as EstadoDoEpisodio) ? e.estado as EstadoDoEpisodio : 'waiting', titulo: texto(e.titulo), linha: texto(e.linha), video: https(e.video), capa: https(e.capa), legenda: texto(e.legenda),
      hashtags: Array.isArray(e.hashtags) ? e.hashtags.filter((h): h is string => typeof h === 'string') : [], refaz: e.refaz === true }]),
  }])
}
/** Ainda há o que esperar? Pedido pronto ou parado não precisa ser perguntado de novo. */
export const andando = (p: PedidoMeu): boolean => p.estado === 'active' && p.episodios.some(e => e.estado !== 'ready')
