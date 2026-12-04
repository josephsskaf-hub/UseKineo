import type { CountryFunnelRow } from '@/lib/admin/fluxoPaisComprador'
import AdminFunnelTable from './AdminFunnelTable'

const columns = ['Dia', 'Sessões', 'Sessões da lista', 'País observado', 'Contas', 'Contas da lista', 'Contas / sessões', 'Filmes entregues', 'Contas que baixaram', 'Contas no checkout', 'Primeira assinatura paga']
const formatRate = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
export default function FluxoPaisCompradorTabela({ rows, cutoff }: { rows: CountryFunnelRow[]; cutoff: number }) {
  const end = new Intl.DateTimeFormat('pt-BR', { timeZone:'America/Sao_Paulo', dateStyle:'short', timeStyle:'short' }).format(cutoff)
  return <section aria-labelledby="pais-comprador-titulo" className="mx-4 sm:mx-6 mb-6 rounded-xl p-3" style={{ background:'var(--card)', border:'1px solid var(--border)', color:'var(--text)' }}>
    <h2 id="pais-comprador-titulo" className="font-bold">Fluxo de país comprador por dia</h2>
    <p className="text-xs my-2">21 dias de São Paulo · Corte em {end}. Dias recentes tiveram menos tempo para baixar, abrir checkout e assinar.</p>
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
