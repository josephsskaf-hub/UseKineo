// TEMPORADA-2612 — a história pronta como a tela a conhece. Sem banco: este arquivo vai para o navegador.
export type Pronta = { id: string; titulo: string; linha: string; episodios: number; video: string; capa: string | null; /** O que está à venda agora: volta com o clique em comprar, e se mudou a pessoa vê de novo. */ versao: string | null }
/** O que a tela aceita da lista: nada além destes campos passa, e endereço que não é https não toca. */
export function lerProntas(x: unknown): Pronta[] {
  const l = (x as { historias?: unknown } | null)?.historias
  return Array.isArray(l) ? l.filter((h): h is Pronta => typeof h?.id === 'string' && typeof h.titulo === 'string' && typeof h.linha === 'string' && Number.isInteger(h.episodios) && typeof h.video === 'string' && h.video.startsWith('https://') && (h.capa === null || (typeof h.capa === 'string' && h.capa.startsWith('https://')))) : []
}
