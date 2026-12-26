// TEMPORADA-2612 — por onde se chega à temporada: a caixa de Film, a Library e a página de planos. Um lugar por pessoa por visita, o primeiro em que ela entrar; os outros ficam como
// são até a visita seguinte. Este arquivo vai para o navegador.
import { temporadaVisivel2612, type ModoTemporada2612 } from './release'
import type { Preco } from './precos'
import type { Visual } from './regras'

export type Lugar = 'box' | 'library' | 'plans'
export const LUGARES: readonly Lugar[] = ['box', 'library', 'plans']
/** Uma chave por porta: abrem uma de cada vez. Nenhuma abre com a venda fechada (TEMPORADA_2612). */
export const PORTAS_DA_TEMPORADA_2612: Readonly<Record<Lugar, ModoTemporada2612>> = { box: 'internal', library: 'internal', plans: 'internal' }
export const portaAberta2612 = (lugar: Lugar, email: string | null | undefined, portas: Readonly<Record<Lugar, ModoTemporada2612>> = PORTAS_DA_TEMPORADA_2612): boolean => temporadaVisivel2612(email) && temporadaVisivel2612(email, portas[lugar])

/** O tamanho que as portas mostram. O preço dele vem da tabela única. */
export const EPISODIOS_NA_PORTA = 8
/** O que a pessoa leva para a página da temporada: a história do último filme dela, com a língua, o visual e o filme. */
export type HistoriaDela = { ideia: string; lingua?: string; visual?: Visual; /** O filme que vira piloto. null = ele não tem personagem que se possa trazer. */ filme: string | null; /** A foto do personagem existe: só assim se diz "o mesmo personagem". */ mesmo: boolean }
export type Oferta = { episodios: number; preco: Preco; historia: HistoriaDela | null }
export function lerOferta(x: unknown): Oferta | null {
  const o = x as Oferta | null | undefined, p = o?.preco, h = o?.historia
  if (!o || !Number.isInteger(o.episodios) || typeof p?.texto !== 'string' || !p.texto || !Number.isInteger(p.centavos) || p.centavos <= 0) return null
  return h === null || (typeof h?.ideia === 'string' && h.ideia.trim() && (h.filme === null || typeof h.filme === 'string') && typeof h.mesmo === 'boolean') ? o : null
}

const VISITA_MS = 30 * 60_000, DESCANSO_MS = 24 * 3600_000, gaveta = (conta: string) => 'kineo:season-door:v1:' + conta
type Guardado = { lugar?: Lugar; visto?: number; descansa?: number }
const ler = (conta: string): Guardado => { try { const g = JSON.parse(localStorage.getItem(gaveta(conta)) ?? '{}'); return g && typeof g === 'object' ? g : {} } catch { return {} } }
const guardar = (conta: string, g: Guardado) => { try { localStorage.setItem(gaveta(conta), JSON.stringify(g)) } catch { /* sem armazenamento, vale só esta tela */ } }
/** É a vez deste lugar? O primeiro que tem o que oferecer fica com a visita. */
export function minhaVez(conta: string, lugar: Lugar, agora = Date.now()): boolean {
  const g = ler(conta)
  if (typeof g.descansa === 'number' && g.descansa > agora) return false
  if (g.lugar && g.lugar !== lugar && typeof g.visto === 'number' && agora - g.visto < VISITA_MS) return false
  guardar(conta, { lugar, visto: agora })
  return true
}
/** Clicou ou fechou: a oferta volta só no dia seguinte, em qualquer lugar. */
export const descansar = (conta: string, agora = Date.now()): void => guardar(conta, { ...ler(conta), descansa: agora + DESCANSO_MS })
