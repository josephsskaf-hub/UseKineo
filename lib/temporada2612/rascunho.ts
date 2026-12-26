// TEMPORADA-2612 — a temporada escrita, com o que a pessoa mudou nela, fica no navegador, uma gaveta por conta, até existir o pedido (T2). A que ainda se escreve mora no
// servidor (nascer.ts); aqui fica só o número dela. Quem chega sem conta leva a ideia para dentro dela.
import { lerEscolhas, lerTemporada, renomear, IDEIA_MAX, type Escolhas, type Temporada } from './regras'

export type Rascunho = { ideia: string; escolhas: Escolhas; temporada: Temporada | null; /** As escolhas de que a temporada nasceu: mexer nas opções depois não muda a que já está escrita. */ feitaCom: Escolhas | null; /** O número da temporada que o servidor está escrevendo agora. */ escrevendo?: string | null; /** De que escrita do servidor veio a temporada que está aqui, talvez já mudada pela pessoa. */ origem?: string | null; /** A ideia que chegou de uma das portas (portas.ts), com as escolhas que vieram junto. A temporada antiga da conta não toma o lugar dela; e outra porta só a troca se a pessoa não mudou nada, nem o texto nem uma opção. */ daPorta?: DaPorta }
export type DaPorta = { ideia: string; escolhas: Escolhas }
/** O que a porta deixou continua como ela deixou? */
export const intactoDaPorta = (r: Pick<Rascunho, 'ideia' | 'escolhas' | 'daPorta'>): boolean => r.daPorta !== undefined && r.ideia === r.daPorta.ideia && JSON.stringify(lerEscolhas(r.escolhas)) === JSON.stringify(lerEscolhas(r.daPorta.escolhas))
const CHAVE = 'kineo:season-draft:v1', PRAZO = 30 * 24 * 3600_000, VISITANTE = 'visitor'
const gaveta = (conta: string | null) => CHAVE + ':' + (conta ?? VISITANTE)

const CAMPOS = ['ideia', 'escolhas', 'temporada', 'feitaCom', 'escrevendo', 'origem', 'daPorta'] as const
const igual = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
const mesmo = (a: Rascunho, b: Rascunho): boolean => CAMPOS.every(c => igual(a[c], b[c]))
const objeto = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
/** O que mudou aqui desde a `vista`, por cima do que está `la`. Desce até o campo: um episódio mudado aqui e outro lá ficam os dois. No mesmo campo, vale o daqui, que é o
 *  último que a pessoa escreveu. */
function juntar(aqui: unknown, vista: unknown, la: unknown): unknown {
  if (igual(aqui, vista)) return la ?? null
  if (igual(la, vista)) return aqui ?? null
  if (objeto(aqui) && objeto(vista) && objeto(la)) return Object.fromEntries([...new Set([...Object.keys(la), ...Object.keys(aqui)])].map(k => [k, juntar(aqui[k], vista[k], la[k])]))
  if (Array.isArray(aqui) && Array.isArray(vista) && Array.isArray(la) && aqui.length === vista.length && la.length === vista.length) return aqui.map((x, k) => juntar(x, vista[k], la[k]))
  return aqui ?? null
}
/** Nome trocado numa aba vale para a história inteira, também para o que a outra aba está mudando. */
function nomesJuntos(aqui: Temporada, vista: Temporada, la: Temporada): [Temporada, Temporada, Temporada] {
  for (let i = 0; i < vista.elenco.length; i++) {
    const antes = vista.elenco[i]?.nome, meu = aqui.elenco[i]?.nome, dela = la.elenco[i]?.nome
    if (!antes || !meu || !dela) continue
    if (meu !== antes) { la = renomear(la, i, meu); vista = renomear(vista, i, meu) } else if (dela !== antes) { aqui = renomear(aqui, i, dela); vista = renomear(vista, i, dela) }
  }
  return [aqui, vista, la]
}
function juntarRascunhos(aqui: Rascunho, vista: Rascunho, la: Rascunho): Rascunho {
  const r = juntar({ ...aqui, temporada: null }, { ...vista, temporada: null }, { ...la, temporada: null }) as unknown as Rascunho
  // Outra história tomou o lugar desta na outra aba: o que se mudava na antiga não entra na nova.
  if (!igual(la.origem, vista.origem) && igual(aqui.origem, vista.origem)) return { ...r, temporada: la.temporada, feitaCom: la.feitaCom, origem: la.origem ?? null }
  if (!igual(aqui.origem, vista.origem)) return { ...r, temporada: aqui.temporada, feitaCom: aqui.feitaCom, origem: aqui.origem ?? null }
  const t = aqui.temporada && vista.temporada && la.temporada ? nomesJuntos(aqui.temporada, vista.temporada, la.temporada) : [aqui.temporada, vista.temporada, la.temporada]
  return { ...r, temporada: juntar(t[0], t[1], t[2]) as Temporada | null }
}
/** `vista`: o rascunho como esta tela o viu por último, dela mesma ou da outra aba. Só vai para a gaveta o que a pessoa mudou NESTA tela desde então; o resto fica como está
 *  guardado, porque pode ser mudança da outra aba. Nada mudou aqui = nada se grava, e a outra aba não acorda. Devolve como ficou. */
export function guardarRascunho(conta: string | null, r: Rascunho, vista: Rascunho | null = null): { guardou: boolean; ficou: Rascunho } {
  try {
    if (vista && mesmo(r, vista)) return { guardou: true, ficou: vista }
    const la = ler(conta), ficou = la && vista ? juntarRascunhos(r, vista, la) : r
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
    return { ideia: r.ideia.slice(0, IDEIA_MAX), escolhas: lerEscolhas(r.escolhas), temporada, feitaCom: temporada ? lerEscolhas(r.feitaCom ?? r.escolhas) : null, escrevendo: numero(r.escrevendo), origem: temporada ? numero(r.origem) : null, ...(typeof r.daPorta?.ideia === 'string' && !temporada ? { daPorta: { ideia: r.daPorta.ideia.slice(0, IDEIA_MAX), escolhas: lerEscolhas(r.daPorta.escolhas) } } : {}) }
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
