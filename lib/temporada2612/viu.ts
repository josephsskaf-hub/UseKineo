// TEMPORADA-2612 — quem viu o preço da temporada. É o denominador da régua combinada com o dono: pessoas de país comprador que viram o preço depois do piloto. Este arquivo vai
// para o navegador; quem grava é o servidor (app/api/temporada/viu).
import { LUGARES, type Lugar } from './portas'
/** Quanto do piloto a pessoa viu nesta visita: metade dele tocando na tela, sem som ou com som. */
export type Piloto = 'none' | 'muted' | 'sound'
export const PILOTOS: readonly Piloto[] = ['none', 'muted', 'sound']
export const EVENTO_PRECO_VISTO = 'season_price_seen'
export const maisPiloto = (a: Piloto, b: Piloto): Piloto => PILOTOS.indexOf(a) >= PILOTOS.indexOf(b) ? a : b
/** Trechos distintos do piloto, em segundos. Ver o mesmo pedaço duas vezes não soma. */
export type Trechos = readonly (readonly [number, number])[]
export function cobrir(l: Trechos, a: number, b: number): Trechos {
  if (!(b > a)) return l
  const fora = l.filter(([x, y]) => y < a || x > b), toca = l.filter(([x, y]) => !(y < a || x > b))
  return [...fora, [Math.min(a, ...toca.map(t => t[0])), Math.max(b, ...toca.map(t => t[1]))] as const]
}
export const segundosDe = (l: Trechos): number => l.reduce((s, [a, b]) => s + b - a, 0)

/** O botão com o preço precisa ficar este tempo na tela: passar rolando não é ver. */
export const VER_MS = 1_000

/** Na página da temporada (a história pronta, ou a dela) ou numa das portas. */
export type Onde = 'story' | 'season' | Lugar
export type Vista = { onde: Onde; episodios: number; historia: string | null; piloto: Piloto; /** A oferta era da história do filme dela. */ filme?: boolean }
const ONDE: readonly Onde[] = ['story', 'season', ...LUGARES]
export function lerVista(x: unknown, tamanhos: readonly number[]): Vista | null {
  const b = x as Partial<Record<keyof Vista, unknown>> | null
  if (!b || !ONDE.includes(b.onde as Onde) || typeof b.episodios !== 'number' || !tamanhos.includes(b.episodios) || !PILOTOS.includes(b.piloto as Piloto)) return null
  const historia = b.onde === 'story' && typeof b.historia === 'string' && /^[a-z0-9-]{2,60}$/.test(b.historia) ? b.historia : null
  return b.onde === 'story' && !historia ? null : { onde: b.onde as Onde, episodios: b.episodios, historia, piloto: b.piloto as Piloto, ...(b.filme === true ? { filme: true } : {}) }
}

const contou = new Set<string>()
/** Uma vez por visita para cada nível do piloto; o servidor guarda uma por dia. Medir nunca atrapalha a compra. */
export function contarPreco(conta: string | null, v: Vista): void {
  const k = [conta ?? '', v.onde, v.piloto].join('|')
  if (contou.has(k)) return
  contou.add(k)
  void fetch('/api/temporada/viu', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) }).then(r => { if (!r.ok) contou.delete(k) }).catch(() => { contou.delete(k) })
}
