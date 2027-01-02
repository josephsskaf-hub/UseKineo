import { readyFilmId } from '@/lib/growth/firstFilmReadyGate1012'

export type FilmeDoAviso = { id: string; title: string | null; src: string; poster: string | null; readyAt: number }

// Só a resposta da conta fornece filmes. O navegador pode apenas retirar ids da lista.
export function filmesDoAviso(data: Record<string, unknown>): FilmeDoAviso[] {
  const rows = Array.isArray(data.pendentes) ? data.pendentes : [{
    id: data.video_id, title: data.title, src: data.video_url, poster: data.thumbnail_url,
    readyAt: Date.parse(String(data.completed_at)),
  }]
  const unique = new Map<string, FilmeDoAviso>()
  for (const row of rows) {
    const id = readyFilmId(row?.id)
    if (!id || !Number.isFinite(row.readyAt) || typeof row.src !== 'string' || !row.src.startsWith('https://')) continue
    unique.set(id, { id, src: row.src, readyAt: row.readyAt, title: typeof row.title === 'string' ? row.title : null,
      poster: typeof row.poster === 'string' ? row.poster : null })
  }
  return [...unique.values()].sort((a, b) => b.readyAt - a.readyAt)
}

const memory = new Set<string>()
export const mudouAviso = 'kineo:aviso-unico:0201'
export const chaveAviso = (actor: string, id: string) => mudouAviso + ':' + actor + ':' + id

export function dispensado(actor: string, id: string) {
  const key = chaveAviso(actor, id)
  try {
    return memory.has(key) || localStorage.getItem(key) === '1' ||
      localStorage.getItem('kineo:film-return:' + actor) === id ||
      localStorage.getItem('kineo:home-ready:' + actor) === id
  } catch { return memory.has(key) }
}

export function dispensarAvisos(actor: string, films: readonly FilmeDoAviso[]) {
  for (const { id } of films) {
    const key = chaveAviso(actor, id)
    memory.add(key)
    try { localStorage.setItem(key, '1') } catch { /* ainda vale nesta aba */ }
  }
  window.dispatchEvent(new Event(mudouAviso))
}
