// TEMPORADA-2612 — a temporada escrita, com o que a pessoa mudou nela, fica no navegador, uma gaveta por conta, até existir o pedido (T2). A que ainda se escreve mora no
// servidor (nascer.ts); aqui fica só o número dela. Quem chega sem conta leva a ideia para dentro dela.
import { lerEscolhas, lerTemporada, IDEIA_MAX, type Escolhas, type Temporada } from './regras'

export type Rascunho = { ideia: string; escolhas: Escolhas; temporada: Temporada | null; /** As escolhas de que a temporada nasceu: mexer nas opções depois não muda a que já está escrita. */ feitaCom: Escolhas | null; /** O número da temporada que o servidor está escrevendo agora. */ escrevendo?: string | null }
const CHAVE = 'kineo:season-draft:v1', PRAZO = 30 * 24 * 3600_000, VISITANTE = 'visitor'
const gaveta = (conta: string | null) => CHAVE + ':' + (conta ?? VISITANTE)

export function guardarRascunho(conta: string | null, r: Rascunho): boolean {
  try { localStorage.setItem(gaveta(conta), JSON.stringify({ ...r, at: Date.now() })); return true } catch { return false }
}
function ler(conta: string | null): Rascunho | null {
  try {
    const r = JSON.parse(localStorage.getItem(gaveta(conta)) ?? 'null')
    if (!r || typeof r.ideia !== 'string' || !Number.isFinite(r.at) || Date.now() - r.at > PRAZO) return null
    const temporada = lerTemporada(r.temporada, true)
    return { ideia: r.ideia.slice(0, IDEIA_MAX), escolhas: lerEscolhas(r.escolhas), temporada, feitaCom: temporada ? lerEscolhas(r.feitaCom ?? r.escolhas) : null, escrevendo: typeof r.escrevendo === 'string' && /^[0-9a-f-]{36}$/i.test(r.escrevendo) ? r.escrevendo : null }
  } catch { return null }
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
