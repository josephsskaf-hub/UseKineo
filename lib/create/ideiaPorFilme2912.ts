import { saveCartoonReturn, type CartoonReturnDraft } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { leaveFilmForLibrary } from './libraryFilmDraft'
import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

// A espera também abre em outra aba. O texto sai deste registro só para o editor
// da mesma conta, mediante a referência da geração que o servidor recusou.
const PREFIXO = 'kineo:ideia-por-filme:2912:'
const PRAZO = 2 * 60 * 60_000
type Id = string | null | undefined
type Ideia = { tipo: 'film'; pedido: GuestFilmDraft } | { tipo: 'cartoon'; pedido: CartoonReturnDraft }
type Registro = Ideia & { dono: string; geracao: string; em: number }

function chave(dono: Id, geracao: Id) {
  return dono && geracao && /^[A-Za-z0-9_-]{8,100}$/.test(geracao) ? PREFIXO + JSON.stringify([dono, geracao]) : null
}

function ler(id: string): Registro | null {
  try {
    const r = JSON.parse(localStorage.getItem(id) ?? 'null') as Registro | null
    if (!r) return null
    if (chave(r.dono, r.geracao) !== id || !Number.isFinite(r.em) || r.em > Date.now() || Date.now() - r.em >= PRAZO) {
      localStorage.removeItem(id)
      return null
    }
    if (r.tipo === 'film' && validEditorFilmDraft(r.pedido) && r.pedido.text.trim()) return r
    if (r.tipo === 'cartoon' && typeof r.pedido?.idea === 'string' && typeof r.pedido.script === 'string' &&
        r.pedido.script.trim() && typeof r.pedido.caption === 'string' && typeof r.pedido.captions === 'boolean' &&
        r.pedido.activeGeneration === undefined && r.pedido.deliveredVideo === undefined) return r
  } catch { /* Sem um registro válido, continuam a Biblioteca e o suporte. */ }
  return null
}

function guardar(dono: Id, geracao: Id, ideia: Ideia) {
  const id = chave(dono, geracao)
  if (!id) return false
  try {
    // Repetir a mesma submissão não troca a ideia nem estende a validade.
    if (ler(id)) return true
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXO)) ler(k)
    localStorage.setItem(id, JSON.stringify({ dono, geracao, em: Date.now(), ...ideia }))
    return !!ler(id)
  } catch { return false }
}

export function guardarIdeiaDoFilme(dono: Id, geracao: Id, pedido: GuestFilmDraft) {
  return guardar(dono, geracao, { tipo: 'film', pedido })
}

export function guardarIdeiaDoDesenho(dono: Id, geracao: Id, pedido: CartoonReturnDraft) {
  return guardar(dono, geracao, { tipo: 'cartoon', pedido })
}

export function lerIdeiaDoFilme(dono: Id, geracao: Id): GuestFilmDraft | null {
  const id = chave(dono, geracao), r = id && ler(id)
  return r && r.tipo === 'film' ? r.pedido : null
}

export function temIdeiaDoFilme(dono: Id, geracao: Id) {
  const id = chave(dono, geracao)
  return !!id && !!ler(id)
}

/** Só prepara uma edição. O identificador novo não retoma o render antigo nem dispara um pedido. */
export function editarIdeiaDoFilme(dono: Id, geracao: Id): string | null {
  const id = chave(dono, geracao), r = id && ler(id)
  if (!dono || !r) return null
  try {
    const ref = crypto.randomUUID()
    if (r.tipo === 'film') {
      return leaveFilmForLibrary(dono, r.pedido, ref, '') ? '/create/film?checkout_return=' + ref : null
    }
    // A história importada pode ter apenas roteiro, sem a etapa de ideia.
    const stage = r.pedido.idea.trim() || r.pedido.ideaId ? 'idle' : 'review'
    return saveCartoonReturn(ref, dono, { ...r.pedido, stage }) ? '/create/cartoon?resume=1&draft=' + ref : null
  } catch { return null }
}
