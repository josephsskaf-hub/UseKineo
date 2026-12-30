// SAIDA-DA-PAREDE-2712 — quem pede um filme sem saldo vê os planos. Fechar sem pagar, apertar voltar ou recarregar dão no mesmo lugar: a caixa de onde o pedido saiu, com o texto, a duração, o estilo
// e os outros ajustes como estavam, e uma linha que diz o que falta. Só nesta aba, só para a mesma conta, por duas horas. Nada vai ao servidor.
import { leaveFilmForLibrary, takeLibraryFilmDraft } from './libraryFilmDraft'
import { validEditorFilmDraft } from './validEditorFilmDraft'
import type { GuestFilmDraft } from './publicEditor'

const CHAVE = 'kineo:pedido-da-caixa:v1', PRAZO = 2 * 3600_000, CAIXA = '/create/film'
type Guardado = { dono: string; em: number; pedido: string; busca: string; rascunho: GuestFilmDraft; /** Parou por falta de crédito, com este saldo. */ parou?: { saldo: number | null } }

// Sem acesso ao storage, a caixa local ainda distingue o texto digitado da direção de câmera.
let nestaPagina: Guardado | null = null
function ler(dono: string | null | undefined, editarExcesso = false): Guardado | null {
  try {
    const g = editarExcesso && nestaPagina ? nestaPagina : JSON.parse(window.sessionStorage.getItem(CHAVE) ?? 'null') as Guardado | null
    return dono && g?.dono === dono && Number.isFinite(g.em) && g.em <= Date.now() && Date.now() - g.em < PRAZO &&
      typeof g.pedido === 'string' && typeof g.busca === 'string' && typeof g.rascunho?.text === 'string' &&
      validEditorFilmDraft(editarExcesso ? { ...g.rascunho, text: '' } : g.rascunho) ? g : null
  } catch { return null }
}

/** O endereço da caixa, letra por letra: é por ele que ela reconhece o que é dela. Só sai o recibo de uma compra que já foi lido. */
function buscaDaCaixa(): string {
  const { pathname, search } = window.location
  if (pathname !== CAIXA) return ''
  if (!/[?&]checkout_return=/.test(search)) return search
  const q = new URLSearchParams(search)
  q.delete('checkout_return')
  return String(q) ? '?' + q : ''
}

/** O clique em gerar: a caixa guarda o que mandou, os ajustes como estavam e o endereço dela. */
export function guardarPedidoDaCaixa(dono: string, pedido: string, rascunho: GuestFilmDraft): void {
  try {
    nestaPagina = { dono, em: Date.now(), pedido: pedido.trim(), busca: buscaDaCaixa(), rascunho }
    window.sessionStorage.setItem(CHAVE, JSON.stringify(nestaPagina))
  } catch { /* a edição local ainda tem o pedido */ }
}

/** O pedido parou por falta de crédito. Devolve o endereço da caixa, que abre com tudo de volta. `daqui` = o pedido como o gerador o vê, para quem não passou pela caixa. null = a caixa não saberia abrir. */
export function pedidoParou(dono: string, pedido: string, daqui: GuestFilmDraft, saldo: number | null): string | null {
  const g = ler(dono), base = g?.pedido === pedido.trim() ? { ...g, rascunho: { ...g.rascunho, dialogue: daqui.dialogue } } : { dono, pedido: pedido.trim(), busca: '', rascunho: daqui }
  if (!validEditorFilmDraft(base.rascunho)) return null
  try {
    window.sessionStorage.setItem(CHAVE, JSON.stringify({ ...base, em: Date.now(), parou: { saldo } }))
    return leaveFilmForLibrary(dono, base.rascunho, undefined, base.busca) ? CAIXA + base.busca : null
  } catch { return null }
}

/** Volta para editar, sem marcar falta de crédito nem anexar a direção de câmera ao texto. */
export function rascunhoDoPedido(dono: string, pedido: string, editarExcesso = false): GuestFilmDraft | null {
  const g = ler(dono, editarExcesso)
  return g?.pedido === pedido.trim() ? g.rascunho : null
}

/** Este mesmo pedido já parou nesta aba? */
export const jaParou = (dono: string, pedido: string): boolean => { const g = ler(dono); return Boolean(g?.parou) && g!.pedido === pedido.trim() }

/** O texto que parou, e o saldo daquela hora, para a caixa dizer. */
export function oQueParou(dono: string | null | undefined): { texto: string; saldo: number | null } | null {
  const g = ler(dono)
  return g?.parou ? { texto: g.rascunho.text, saldo: g.parou.saldo ?? null } : null
}

/** O filme foi aceito: a próxima caixa abre limpa, também para quem pagou na própria janela dos planos. */
export function esquecerPedidoDaCaixa(dono: string): void {
  nestaPagina = null
  if (ler(dono)?.parou) takeLibraryFilmDraft(dono)
  try { window.sessionStorage.removeItem(CHAVE) } catch { /* sem armazenamento, nada foi guardado */ }
}
