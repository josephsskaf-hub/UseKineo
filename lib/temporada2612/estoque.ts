// TEMPORADA-2612 (T2) — as histórias prontas e o pedido. O que sai daqui para a tela é título, linha e piloto: o resto da história é o que está à venda.
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Pronta } from './prontas'
import { TAMANHOS, type Escolhas, type Temporada } from './regras'
import { comOFilmeDela } from './filmeDela'
import { creditosPorEpisodio, lerPedido, ORDERS, STORIES } from './pedido'

const NO_MAXIMO = 6
/** As que estão à venda, na ordem do estoque. Vendida sai na hora; pedido cancelado devolve. Sem as tabelas, ou sem leitura, a lista é vazia. */
export async function historiasProntas(db: SupabaseClient | null): Promise<Pronta[]> {
  if (!db) return []
  try {
    const [h, v] = await Promise.all([
      db.from(STORIES).select('id, title, line, pilot_url, pilot_poster, version, episodes:bible->episodios').eq('active', true).order('position', { ascending: true }).range(0, 49),
      db.from(ORDERS).select('story_id').not('story_id', 'is', null).neq('status', 'cancelled').range(0, 999)])
    // Sem saber quais foram vendidas, nenhuma aparece: a mesma história não se vende duas vezes.
    if (h.error || v.error) return []
    const vendidas = new Set(((v.data ?? []) as { story_id: string }[]).map(x => x.story_id))
    return ((h.data ?? []) as { id: string; title: string; line: string; pilot_url: string | null; pilot_poster: string | null; version?: string | null; episodes: unknown }[]).filter(x => !vendidas.has(x.id) && x.pilot_url?.startsWith('https://') && Array.isArray(x.episodes)).slice(0, NO_MAXIMO)
      .map(x => ({ id: x.id, titulo: x.title, linha: x.line, episodios: (x.episodes as unknown[]).length, video: x.pilot_url!, capa: x.pilot_poster, versao: x.version ?? null }))
  } catch { return [] }
}

/** O que se pede: a história pronta, ou a que a pessoa escreveu. A mesma conferência serve ao ensaio da casa e à compra. */
export type Conteudo = { ok: true; tipo: 'pronta'; historia: string } | { ok: true; tipo: 'dela'; temporada: Temporada; escolhas: Escolhas; episodios: number; piloto: string | null } | { ok: false; motivo: 'season' | 'voice' }
export function conteudoDoPedido(x: { historia?: unknown; temporada?: unknown; escolhas?: unknown; piloto?: unknown }): Conteudo {
  if (typeof x.historia === 'string' && x.historia) return { ok: true, tipo: 'pronta', historia: x.historia }
  const n = Array.isArray((x.temporada as { episodios?: unknown } | null)?.episodios) ? (x.temporada as { episodios: unknown[] }).episodios.length : 0, lido = lerPedido({ bible: x.temporada, choices: x.escolhas, episodes_total: n })
  if (!lido || !(TAMANHOS as readonly number[]).includes(n)) return { ok: false, motivo: 'season' }
  if (lido.escolhas.voz === 'personagens') return { ok: false, motivo: 'voice' }
  return { ok: true, tipo: 'dela', temporada: lido.temporada, escolhas: lido.escolhas, episodios: n, piloto: typeof x.piloto === 'string' && x.piloto ? x.piloto : lido.escolhas.filme ?? null }
}

export type PedidoNovo = { ok: true; id: string; /** Quantos episódios a fila pode gravar agora: o que está no banco, não o que foi pedido. */ abertos: number } | { ok: false; motivo: 'story_sold' | 'story_unavailable' | 'face' | 'photo' | 'season' | 'voice' | 'key' | 'database' }
/** Cria o pedido: história pronta (`historia`), ou a que a pessoa escreveu, com ou sem um piloto já gravado dela. Tudo o que vale dinheiro é conferido no banco. */
export async function criarPedido(db: SupabaseClient, conta: string, x: { historia?: unknown; temporada?: unknown; escolhas?: unknown; piloto?: unknown; abertos?: number; /** A mesma chave devolve o mesmo pedido: a resposta pode se perder, os filmes não podem dobrar. */ chave: unknown }): Promise<PedidoNovo> {
  if (typeof x.chave !== 'string' || !/^[\w-]{8,100}$/.test(x.chave)) return { ok: false, motivo: 'key' }
  const base = { user_id: conta, request_key: x.chave, credits_per_episode: creditosPorEpisodio(), ...(x.abertos ? { episodes_open: x.abertos } : {}) }
  const lido = conteudoDoPedido(x)
  if (!lido.ok) return lido
  const c = lido.tipo === 'dela' ? await comOFilmeDela(db, conta, lido) : lido
  if (!c) return { ok: false, motivo: 'face' }
  // A mesma recusa da compra (app/api/temporada/comprar): a fila só sabe tirar rosto de um filme gravado. Sem ele, sairia outra pessoa no lugar dela.
  if (c.tipo === 'dela' && c.escolhas.elenco === 'minha_foto' && !c.piloto) return { ok: false, motivo: 'photo' }
  const p = c.tipo === 'pronta' ? { ...base, story_id: c.historia } : { ...base, bible: c.temporada, choices: c.escolhas, language: c.escolhas.lingua, episodes_total: c.episodios, ...(c.piloto ? { face_video_id: c.piloto } : {}) }
  const { data, error } = await db.rpc('season_create_order_2612', { p })
  if (!error && typeof data === 'string') {
    const o = await db.from(ORDERS).select('episodes_open').eq('id', data).eq('user_id', conta).maybeSingle(), abertos = (o.data as { episodes_open?: number } | null)?.episodes_open
    return o.error || typeof abertos !== 'number' ? { ok: false, motivo: 'database' } : { ok: true, id: data, abertos }
  }
  const m = error?.message ?? ''
  if (error) console.error('[temporada] order:', m)
  return { ok: false, motivo: /season_story_sold|season_orders_story_unique/.test(m) ? 'story_sold' : /season_story_unavailable|season_pilot_not_ready/.test(m) ? 'story_unavailable' : /season_face_not_yours/.test(m) ? 'face' : /season_request_mismatch/.test(m) ? 'key' : /season_orders_bible_size/.test(m) ? 'season' : 'database' }
}
