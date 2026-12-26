// TEMPORADA-2612 — a temporada escrita, com o que a pessoa mudou nela, fica no navegador, uma gaveta por conta, até existir o pedido (T2). A que ainda se escreve mora no
// servidor (nascer.ts); aqui fica só o número dela. Quem chega sem conta leva a ideia para dentro dela.
import { lerEscolhas, lerTemporada, IDEIA_MAX, type Escolhas, type Temporada } from './regras'

export type Rascunho = { ideia: string; escolhas: Escolhas; temporada: Temporada | null; /** As escolhas de que a temporada nasceu: mexer nas opções depois não muda a que já está escrita. */ feitaCom: Escolhas | null; /** O número da temporada que o servidor está escrevendo agora. */ escrevendo?: string | null; /** De que escrita do servidor veio a temporada que está aqui, talvez já mudada pela pessoa. */ origem?: string | null }
const CHAVE = 'kineo:season-draft:v1', PRAZO = 30 * 24 * 3600_000, VISITANTE = 'visitor'
const gaveta = (conta: string | null) => CHAVE + ':' + (conta ?? VISITANTE)

const CAMPOS = ['ideia', 'escolhas', 'temporada', 'feitaCom', 'escrevendo', 'origem'] as const
const igual = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const mesmo = (a: Rascunho, b: Rascunho): boolean => CAMPOS.every(c => igual(a[c], b[c]))
/** `vista`: o rascunho como esta tela o viu por último, dela mesma ou da outra aba. Só vai para a gaveta o que a pessoa mudou NESTA tela desde então; o resto fica como está
 *  guardado, porque pode ser mudança da outra aba. Nada mudou aqui = nada se grava, e a outra aba não acorda. Devolve como ficou. */
export function guardarRascunho(conta: string | null, r: Rascunho, vista: Rascunho | null = null): { guardou: boolean; ficou: Rascunho } {
  try {
    if (vista && mesmo(r, vista)) return { guardou: true, ficou: vista }
    const la = ler(conta), ficou = la && vista ? Object.fromEntries(CAMPOS.map(c => [c, (igual(r[c], vista[c]) ? la[c] : r[c]) ?? null])) as unknown as Rascunho : r
    if (!la || !mesmo(ficou, la)) localStorage.setItem(gaveta(conta), JSON.stringify({ ...ficou, at: Date.now() }))
    return { guardou: true, ficou }
  } catch { return { guardou: false, ficou: r } }
}
const numero = (v: unknown): string | null => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v) ? v : null
function ler(conta: string | null): Rascunho | null {
  try {
    const r = JSON.parse(localStorage.getItem(gaveta(conta)) ?? 'null')
    if (!r || typeof r.ideia !== 'string' || !Number.isFinite(r.at) || Date.now() - r.at > PRAZO) return null
    const temporada = lerTemporada(r.temporada, true)
    return { ideia: r.ideia.slice(0, IDEIA_MAX), escolhas: lerEscolhas(r.escolhas), temporada, feitaCom: temporada ? lerEscolhas(r.feitaCom ?? r.escolhas) : null, escrevendo: numero(r.escrevendo), origem: temporada ? numero(r.origem) : null }
  } catch { return null }
}
/** Outra aba mudou o rascunho desta conta. Devolve como parar de ouvir. */
export function aoMudarNoutraAba(conta: string | null, faz: (r: Rascunho) => void): () => void {
  const ouve = (e: StorageEvent) => { if (e.key !== gaveta(conta)) return; const r = ler(conta); if (r) faz(r) }
  window.addEventListener('storage', ouve)
  return () => window.removeEventListener('storage', ouve)
}
/** O da conta. Sem um, o que a pessoa escreveu antes de entrar passa para ela. */
export function rascunhoGuardado(conta: string | null): Rascunho | null {
  const dela = ler(conta)
  if (conta === null) return dela
  const antes = ler(null)
  if (!antes) return dela
  try { localStorage.removeItem(gaveta(null)) } catch { /* sem armazenamento */ }
  if (dela?.temporada) return dela
  guardarRascunho(conta, antes)
  return antes
}
