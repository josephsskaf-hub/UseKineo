import type { CountryFunnelRow } from '@/lib/admin/fluxoPaisComprador'
import type { PurchaseDay } from '@/lib/admin/compraPorDia'
import CompraPorDiaTabela from './CompraPorDiaTabela'
import AdminFunnelTable from './AdminFunnelTable'
import type { SecondFilmWindow } from '@/lib/admin/secondFilmWindow'

const columns = ['Dia', 'Sessões', 'Sessões da lista', 'País observado', 'Contas', 'Contas da lista', 'Contas / sessões', 'Filmes entregues', 'Contas que baixaram', 'Contas no checkout', 'Primeira assinatura paga']
const formatRate = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
export type BuyerGoal = { baseline:number | null; target:number | null; average:number | null }
export default function FluxoPaisCompradorTabela({ rows, cutoff, goal, purchaseDays, secondFilm }: { rows: CountryFunnelRow[]; cutoff: number; goal:BuyerGoal; purchaseDays?: PurchaseDay[]; secondFilm?:SecondFilmWindow }) {
  const end = new Intl.DateTimeFormat('pt-BR', { timeZone:'America/Sao_Paulo', dateStyle:'short', timeStyle:'short' }).format(cutoff)
  return <section aria-labelledby="pais-comprador-titulo" className="mx-4 sm:mx-6 mb-6 rounded-xl p-3" style={{ background:'var(--card)', border:'1px solid var(--border)', color:'var(--text)' }}>
    <h2 id="pais-comprador-titulo" className="font-bold">Fluxo de país comprador por dia</h2>
    <p className="text-xs my-2">21 dias de São Paulo · Corte em {end}. Dias recentes tiveram menos tempo para baixar, abrir checkout e assinar.</p>
    <dl className="flex flex-wrap gap-4 my-3 text-sm">
      <div><dt>Base · 04/12 inteiro</dt><dd>{goal.baseline ?? 'Pendente'}</dd></div>
      <div><dt>Alvo · 5 × base</dt><dd>{goal.target ?? 'Pendente'}</dd></div>
      <div><dt>Média · 7 dias completos</dt><dd>{goal.average === null ? 'Pendente' : formatRate.format(goal.average)}</dd></div>
    </dl>
    <p className="text-xs mb-2">Régua em sessões humanas observadas de países da lista por dia.</p>
    {purchaseDays && <CompraPorDiaTabela days={purchaseDays} />}
    {secondFilm && <section className="my-4"><h3 className="font-bold">Segundo filme entregue em até 72 horas</h3>
      <p className="text-xs my-2">Contas externas cujo primeiro filme foi entregue nos 21 dias e já teve 72 horas de observação. Aguardando a janela completar: {secondFilm.pending}.</p>
      {!!secondFilm.unknown && <p className="text-xs">Histórico sem horário de entrega confirmado: {secondFilm.unknown} conta(s) fora da comparação.</p>}
      <AdminFunnelTable><thead><tr><th>Grupo</th><th>Contas</th><th>Com segundo filme</th></tr></thead><tbody>
        {([['Todas','all'],['Viram sugestão','shown'],['Clicaram na sugestão','clicked']] as const).map(([label,key])=><tr key={key}><th scope="row">{label}</th><td>{secondFilm[key].accounts}</td><td>{secondFilm[key].second}</td></tr>)}
      </tbody></AdminFunnelTable></section>}
    <div role="region" tabIndex={0} aria-label="Fluxo diário, tabela com rolagem horizontal" style={{overflowX:'auto'}}>
      <AdminFunnelTable>
        <thead><tr>{columns.map(label => <th key={label} scope="col" className="p-2 text-right" style={{minWidth:72}}>{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.day} style={{borderTop:'1px solid var(--border)'}}>
          <th scope="row" className="p-2 whitespace-nowrap">{row.day.slice(8)}/{row.day.slice(5,7)}</th>
          {[row.visits,row.listedVisits ?? '—',row.observed+'/'+row.visits,row.accounts,row.cohort,row.rate === null ? '—' : formatRate.format(row.rate)+'%',row.films,row.downloads,row.checkouts,row.subscriptions].map((value,i) => <td key={i} className="p-2 text-right">{value}</td>)}
        </tr>)}</tbody>
      </AdminFunnelTable>
    </div>
    <p className="text-xs mt-2">País da visita disponível desde 03/12/2026 às 16h11. Esse dia é parcial. País observado mostra sessões com país conhecido sobre o total.</p>
    <p className="text-xs mt-1">Contas / sessões divide os cadastros externos pelas sessões externas do dia. As quatro últimas colunas acompanham os cadastros da lista pelo dia de entrada. Filmes são distintos. Cada conta entra uma vez por etapa.</p>
  </section>
}
