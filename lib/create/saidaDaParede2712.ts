// SAIDA-DA-PAREDE-2712 — quem pede um filme sem saldo vê os planos. Fechar sem pagar, apertar voltar ou recarregar dão no mesmo lugar: a caixa de onde o pedido saiu, com o texto, a duração, o estilo
// e os outros ajustes como estavam, e uma linha que diz o que falta. Só nesta aba, só para a mesma conta, por duas horas. Nada vai ao servidor, e nenhum preço mora aqui: quem chama traz a função que cobra.
import { leaveFilmForLibrary, takeLibraryFilmDraft } from './libraryFilmDraft'
import { MOTOR_PADRAO } from './motorOpcional'
import { validEditorFilmDraft, type GuestFilmDraft } from './publicEditor'

const CHAVE = 'kineo:pedido-da-caixa:v1', PRAZO = 2 * 3600_000, CAIXA = '/create/film'
type Guardado = { dono: string; em: number; pedido: string; busca: string; rascunho: GuestFilmDraft; /** Parou por falta de crédito, com este saldo. */ parou?: { saldo: number | null } }

function ler(dono: string | null | undefined): Guardado | null {
  try {
    const g = JSON.parse(window.sessionStorage.getItem(CHAVE) ?? 'null') as Guardado | null
    return dono && g?.dono === dono && Number.isFinite(g.em) && g.em <= Date.now() && Date.now() - g.em < PRAZO &&
      typeof g.pedido === 'string' && typeof g.busca === 'string' && validEditorFilmDraft(g.rascunho) ? g : null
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
  try { window.sessionStorage.setItem(CHAVE, JSON.stringify({ dono, em: Date.now(), pedido: pedido.trim(), busca: buscaDaCaixa(), rascunho })) } catch { /* sem armazenamento, a volta leva o texto no endereço */ }
}

/** O pedido parou por falta de crédito. Devolve o endereço da caixa, que abre com tudo de volta. `daqui` = o pedido como o gerador o vê, para quem não passou pela caixa. null = a caixa não saberia abrir. */
export function pedidoParou(dono: string, pedido: string, daqui: GuestFilmDraft, saldo: number | null): string | null {
  const g = ler(dono), base = g?.pedido === pedido.trim() ? g : { dono, pedido: pedido.trim(), busca: '', rascunho: daqui }
  if (!validEditorFilmDraft(base.rascunho)) return null
  try {
    window.sessionStorage.setItem(CHAVE, JSON.stringify({ ...base, em: Date.now(), parou: { saldo } }))
    return leaveFilmForLibrary(dono, base.rascunho, undefined, base.busca) ? CAIXA + base.busca : null
  } catch { return null }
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
  if (ler(dono)?.parou) takeLibraryFilmDraft(dono)
  try { window.sessionStorage.removeItem(CHAVE) } catch { /* sem armazenamento, nada foi guardado */ }
}

export type FilmeQueCabe = { motor: string; duracao: number; custo: number }
/** O filme mais parecido com o pedido que o saldo de agora paga: o mesmo motor, mais curto; senão, o Standard até a mesma duração. `serve` recusa o que não comporta o texto dela. */
export function filmeQueCabe(f: { saldo: number; motor: string; duracao: number; duracoes: (motor: string) => readonly number[]; custo: (motor: string, segundos: number) => number; serve?: (motor: string, segundos: number) => boolean }): FilmeQueCabe | null {
  for (const motor of f.motor === MOTOR_PADRAO ? [MOTOR_PADRAO] : [f.motor, MOTOR_PADRAO]) {
    for (const duracao of [...f.duracoes(motor)].sort((a, b) => b - a)) {
      if (duracao > f.duracao || (duracao === f.duracao && motor === f.motor)) continue
      const custo = f.custo(motor, duracao)
      if (custo > 0 && custo <= f.saldo && (f.serve?.(motor, duracao) ?? true)) return { motor, duracao, custo }
    }
  }
  return null
}
