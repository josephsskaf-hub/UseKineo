// TEMPORADA-2612 — o filme que a pessoa já fez é o piloto da temporada dela. Puro: do que o servidor leu do filme sai quem continua na história, e como cada um é.
// A aparência nunca vem do navegador nem do escritor: vem da ficha gravada quando o filme foi feito. A pessoa pode trocar o nome; `doFilme` guarda como a ficha o chama,
// e é por ele que o rosto certo chega a cada episódio.
import type { HerancaDoPersonagem0612 } from '@/lib/cinematic/herancaPersonagem0612'
import { LIMITES, renomear, temFamoso, VISUAIS, type Personagem, type Temporada, type Visual } from './regras'

export type DoFilme = { /** Como a ficha o chama: "Pip", ou "the old fisherman". */ ficha: string; /** O nome dele, quando a ficha tem um. */ nome: string | null; aparencia: string; roupa: string }
export type FilmePiloto = { video: string; visual: Visual; gente: DoFilme[]; /** O que o filme já contou. */ contado: string; /** A foto do personagem principal existe: só com ela se pode dizer que é o mesmo personagem. */ foto: boolean }
/** Os dois da ficha do filme: é também quantas fotos o motor recebe. */
const NO_MAXIMO = 2, CONTADO_MAX = 900

const raso = (t: string) => t.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
const cabe = (t: string, n: number): string => { const x = t.replace(/\s+/g, ' ').replace(/^[\s,;:.]+|[\s,;:]+$/g, ''); if (x.length <= n) return x; const c = x.slice(0, n + 1), i = Math.max(c.lastIndexOf(','), c.lastIndexOf(' ')); return c.slice(0, i > n * 0.6 ? i : n).replace(/[\s,;:]+$/, '') }
/** "the man" é um papel; "Pip" é um nome. */
const nomeProprio = (f: string): string | null => !/^(?:the|a|an)\s/i.test(f) && !/^\p{Ll}/u.test(f) && f.length <= LIMITES.personagem ? f : null
const semNome = (ficha: string, canonica: string): string => raso(canonica).startsWith(raso(ficha)) ? canonica.slice(ficha.length) : canonica

/** Quem continua na temporada. null = não há personagem que se possa trazer, e o elenco nasce no episódio 1. */
export function lerFilmePiloto(h: HerancaDoPersonagem0612 | null, contado: string): FilmePiloto | null {
  if (!h) return null
  const l = [...h.fichas].sort((a, b) => Number(b.protagonista) - Number(a.protagonista)), gente: DoFilme[] = []
  for (const f of l) {
    // Famoso não volta. Se é o principal, a história também não pode ser a dele.
    if (temFamoso(f.nome + '. ' + f.canonica)) { if (f === l[0]) return null; continue }
    const [corpo, ...resto] = semNome(f.nome, f.canonica).replace(/;\s*appearance anchors:/gi, ',').split(/[,;]?\s*(?:and\s+)?\b(?:wearing|wears|dressed in)\s+/i), aparencia = cabe(corpo, LIMITES.visual)
    if (!aparencia) { if (f === l[0]) return null; continue }
    gente.push({ ficha: f.nome, nome: nomeProprio(f.nome), aparencia, roupa: cabe(resto.join(', '), LIMITES.visual) || (f.tipo === 'humano' ? 'the same everyday clothes in every scene' : 'nothing, only its own natural look') })
    if (gente.length === NO_MAXIMO) break
  }
  if (!gente.length) return null
  return { video: h.origemVideoId, visual: VISUAIS.find(v => v === h.style?.look) ?? 'photoreal', gente, contado: cabe(contado, CONTADO_MAX), foto: h.referencias.some(r => raso(r.nome) === raso(gente[0].ficha)) }
}

const semMarca = ({ doFilme: _, ...p }: Personagem): Personagem => p
/** `quem` com os nomes escritos como no elenco: "Jose" é o José. A gravação procura pela grafia exata, e o que não acha fica fora da cena. */
const comNomesDoElenco = (t: Temporada, sempre: string | null = null): Temporada => ({ ...t, episodios: t.episodios.map(e => { const quem = [...new Set([...(sempre ? [sempre] : []), ...e.quem.map(n => t.elenco.find(p => p.nome === n)?.nome ?? t.elenco.find(p => raso(p.nome) === raso(n))?.nome ?? n)])]; return quem.join('|') === e.quem.join('|') || (sempre && e.quem.includes(sempre) && quem.length === e.quem.length && e.quem.every(n => quem.includes(n))) ? e : { ...e, quem } }) })
export const semFilme = (t: Temporada): Temporada => t.elenco.some(p => p.doFilme !== undefined) ? { ...t, elenco: t.elenco.map(semMarca) } : t
/** Antes de cobrar, para a história sem filme. */
export const nomesConferidos = (t: Temporada): Temporada => comNomesDoElenco(t)
const veste = (p: Personagem, g: DoFilme): Personagem => ({ ...semMarca(p), aparencia: g.aparencia, roupa: g.roupa, doFilme: g.ficha })
/** Depois de cada escrita: os do filme são os primeiros do elenco, com o nome que já tinham e a aparência da ficha. O escritor só escolhe o nome de quem não tinha. */
export function fixarElenco(t: Temporada, f: FilmePiloto): Temporada {
  let r = semFilme(t)
  f.gente.forEach((g, i) => {
    let k = g.nome ? r.elenco.findIndex((p, n) => n >= i && raso(p.nome) === raso(g.nome!)) : -1
    if (k < 0) k = i
    if (k >= r.elenco.length) return
    if (g.nome) r = renomear(r, k, g.nome)
    const elenco = [...r.elenco], [p] = elenco.splice(k, 1)
    elenco.splice(i, 0, veste(p, g))
    r = { ...r, elenco }
  })
  return r
}
/** Antes de cobrar: a história chegou do navegador. Quem é do filme volta a ser como a ficha diz, e o principal está em todo episódio, porque a foto dele vai em todos. null = ele
 *  não está mais no elenco. */
export function imporElenco(t: Temporada, f: FilmePiloto): Temporada | null {
  const dono = new Map<number, DoFilme>()
  for (const g of f.gente) {
    let k = t.elenco.findIndex((p, n) => !dono.has(n) && p.doFilme === g.ficha)
    if (k < 0) k = t.elenco.findIndex((p, n) => !dono.has(n) && p.doFilme === undefined && raso(p.nome) === raso(g.ficha))
    if (k >= 0) dono.set(k, g); else if (g === f.gente[0]) return null
  }
  const principal = t.elenco[[...dono].find(([, g]) => g === f.gente[0])![0]].nome
  return comNomesDoElenco({ ...t, elenco: t.elenco.map((p, n) => { const g = dono.get(n); return g ? veste(p, g) : semMarca(p) }) }, principal)
}

/** Como cada um do filme se chama agora: [na ficha, na temporada]. */
export type NomesDoFilme = readonly (readonly [string, string])[]
export function nomesDoFilme(historia: unknown): NomesDoFilme {
  const l = (historia as { elenco?: unknown } | null)?.elenco
  return Array.isArray(l) ? l.flatMap((p): [string, string][] => typeof p?.doFilme === 'string' && p.doFilme && typeof p.nome === 'string' && p.nome.trim() ? [[p.doFilme, p.nome.trim()]] : []) : []
}
/** A ficha e a foto do filme, com o nome que a pessoa tem na temporada: o roteiro diz "Tomas", e a ficha dizia "the old fisherman". Quem não está na lista não entra em cena. */
export function herancaComNomes<T extends HerancaDoPersonagem0612 | null>(h: T, nomes: NomesDoFilme): T {
  if (!h || !nomes.length) return h
  const novo = new Map(nomes.map(([a, b]) => [raso(a), b]))
  const fichas = h.fichas.flatMap(f => { const n = novo.get(raso(f.nome)); return n ? [{ ...f, nome: n, nucleo: n, canonica: n + ', ' + semNome(f.nome, f.canonica).replace(/^[\s,;:]+/, '') }] : [] })
  const referencias = h.referencias.flatMap(r => { const n = novo.get(raso(r.nome)), f = fichas.find(x => x.nome === n); return n && f ? [{ ...r, nome: n, descricao: f.canonica }] : [] })
  return { ...h, fichas, referencias, characterSheet: fichas.map(f => f.canonica).join('; ') || null, temFotoReferencia: referencias.length > 0 }
}
