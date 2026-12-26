// QUEM-E-2612 — quantas pessoas passaram pelo site com cadastro e quantas sem, por dia.
// Pedido do Joseph em 26/12/2026: "existem pessoas no site que tem cadastro e pessoas no site que não tem cadastro. A gente consegue monitorar esse número?"
// Com cadastro: conta que apareceu no dia, uma vez por conta. Sem cadastro: pessoa que chegou e saiu sem conta, uma vez por rede no dia: quem volta ou abre
// outra aba não conta de novo, e quem já apareceu com conta naquele dia não vira visitante. Robô, país de visita automática e as nossas contas ficam fora.
// Módulo puro: quem lê o banco é leitura.ts.
import { firstHumanLandings, type Landing } from '../fluxoPaisComprador'
import { visitaSuspeita } from './paisQueCompra'

export type PousoDoDia = Landing & { ip?: string | null }
export type VisitaComConta = { user_id: string; session_id: string | null; ip?: string | null }
export type DiaDoPublico = { dia: string; sem: number; com: number; criaram: number }
export type Publico = { dias: DiaDoPublico[] }

export function contarDia(dia: string, fim: number, dados: { pousos: PousoDoDia[]; comConta: VisitaComConta[]; casa: ReadonlySet<string>; novas: readonly string[] }): DiaDoPublico {
  const contas = new Set(dados.novas), sessoes = new Set<string>(), redes = new Set<string>()
  for (const v of dados.comConta) {
    if (!dados.casa.has(v.user_id)) contas.add(v.user_id)
    if (v.session_id) sessoes.add(v.session_id)
    if (v.ip) redes.add(v.ip)
  }
  const sem = new Set<string>()
  for (const [sessao, p] of firstHumanLandings(fim, dados.pousos, sessoes)) {
    if (p.user_id || visitaSuspeita(p.country) || (p.ip && redes.has(p.ip))) continue
    sem.add(p.ip || 's:' + sessao)
  }
  return { dia, sem: sem.size, com: contas.size, criaram: dados.novas.length }
}

/** De cada 100 pessoas que chegaram sem cadastro, quantas criaram a conta. Sem ninguém para contar, sem número. */
export function taxaDeCadastro(dias: Pick<DiaDoPublico, 'sem' | 'criaram'>[]): number | null {
  const criaram = dias.reduce((t, d) => t + d.criaram, 0), chegaram = criaram + dias.reduce((t, d) => t + d.sem, 0)
  return chegaram ? Math.round(100 * criaram / chegaram) : null
}
