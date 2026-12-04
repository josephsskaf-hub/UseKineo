'use client'
import { useState } from 'react'
import type { PurchaseDay } from '@/lib/admin/compraPorDia'
import AdminFunnelTable from './AdminFunnelTable'

type Scope = 'buyer' | 'all' | 'unknown'
const number = new Intl.NumberFormat('pt-BR')
const headings = ['Dia', 'Home · sessões com clique / com impressão', 'Checkouts por superfície', 'Toques registrados no checkout · mediana', 'Retornos · sessões com resposta / observadas']

export default function CompraPorDiaTabela({ days }: { days: PurchaseDay[] }) {
  const [scope, setScope] = useState<Scope>('buyer')
  return <details className="mt-4">
    <summary className="cursor-pointer font-semibold">Compra por dia de atividade</summary>
    <label className="my-3 inline-flex flex-wrap items-center gap-2 text-sm">
      País da visita
      <select className="rounded border px-2 py-1" style={{color:'var(--text)',background:'var(--card)'}}
        value={scope} onChange={e => setScope(e.target.value as Scope)}>
        <option value="buyer">País comprador</option><option value="all">Todos</option><option value="unknown">Sem país observado</option>
      </select>
    </label>
    <p className="mb-2 text-xs sm:hidden">Deslize a tabela para ver os toques e os motivos.</p>
    <div role="region" tabIndex={0} aria-label="Atividade da compra por dia, com rolagem horizontal" style={{overflowX:'auto'}}>
      <div style={{minWidth:820}}>
      <AdminFunnelTable><thead><tr>{headings.map(h => <th key={h} scope="col" className="p-2 text-left">{h}</th>)}</tr></thead>
        <tbody>{days.map(row => {
          const m = row[scope]
          return <tr key={row.day} style={{borderTop:'1px solid var(--border)'}}>
            <th scope="row" className="p-2 whitespace-nowrap">{row.day.slice(8)}/{row.day.slice(5,7)}{scope === 'buyer' && row.partial && ' · parcial'}</th>
            {scope === 'buyer' && row.countryUnavailable ? <td colSpan={4} className="p-2">País indisponível</td> : <>
              <td className="p-2">{m.clicked} / {m.shown}</td>
              <td className="p-2">{m.checkouts > 0 ? <details><summary className="cursor-pointer">{number.format(m.checkouts)} · ver superfícies</summary>
                <ul>{Object.entries(m.surfaces).map(([label,n]) => <li key={label}>{label} · {number.format(n)}</li>)}</ul></details> : '0'}</td>
              <td className="p-2">{m.median === null ? '—' : number.format(m.median)} <span className="whitespace-nowrap">({m.measured}/{m.checkouts} medidos)</span></td>
              <td className="p-2">{m.answered ? <details><summary className="cursor-pointer">{m.answered} / {m.returned} · motivos</summary>
                <ul>{Object.entries(m.reasons).map(([label,n]) => <li key={label}>{label} · {n}</li>)}</ul></details> : '0 / '+m.returned}</td>
            </>}
          </tr>
        })}</tbody></AdminFunnelTable>
      </div>
    </div>
    <p className="mt-2 text-xs">Dias de São Paulo. Home conta sessões de navegador distintas por sinal. Checkouts contam sessões Stripe distintas. Os toques registrados cobrem as escolhas de plano até Get ou o toque para retomar a compra. A confirmação intermediária fica fora da mediana.</p>
    <p className="mt-1 text-xs">Retorno é a volta do checkout ou a pergunta de saída exibida. Resposta exige motivo gravado com recibo. Esses eventos não identificam o pagamento final da tentativa.</p>
    <p className="mt-1 text-xs">O filtro usa o país no pouso da sessão ou, para o botão da home, o país registrado no próprio sinal. Contas e sessões internas identificadas, robôs marcados e pré-carregamentos ficam fora.</p>
  </details>
}
