import type { Landing } from '../fluxoPaisComprador'
import { rede, visitasDeGente } from './visitaDeGente0101'
import type { Sinal } from './agora'

export type PousoDoDia = Landing & { name: string; ip?: string | null }
export type DiaDoPublico = { dia: string; sem: number; com: number; criaram: number }
export type Publico = { dias: DiaDoPublico[]; taxaAnterior: number | null }

// As chaves ficam somente no servidor para não somar a mesma rede em dois dias.
export function contarDia(dia: string, fim: number, dados: { pousos: PousoDoDia[]; eventos: Sinal[]; casa: ReadonlySet<string>; novas: readonly string[] }) {
  const internas = new Set<string>(), logadas = new Set<string>()
  for (const v of dados.eventos) {
    if (!v.session_id || !v.user_id) continue
    if (dados.casa.has(v.user_id)) internas.add(v.session_id)
    else logadas.add(v.session_id)
  }
  const { sessoes, pessoas } = visitasDeGente(dados.pousos, fim, dados.eventos, internas)
  const redes = new Set<string>()
  for (const [id, p] of sessoes) if (p.user_id || logadas.has(id)) redes.add(rede(p))
  return { resumo: { dia, sem: pessoas.size - redes.size, com: redes.size, criaram: dados.novas.length }, chaves: [...pessoas.keys()] }
}

export function taxaDeCadastro(dias: DiaDoPublico[], pessoas = dias.reduce((n, d) => n + d.com + d.sem, 0)): number | null {
  const criaram = dias.reduce((n, d) => n + d.criaram, 0)
  return pessoas ? Math.round(100 * criaram / pessoas) : null
}
