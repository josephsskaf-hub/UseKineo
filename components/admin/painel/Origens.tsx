'use client'
// KINEO-ORIGENS-2812 — "De onde vêm as contas novas": uma linha por origem. Só desenha; as contas moram em lib/admin/painel/contas.ts.
import type { OrigemDasContas } from '@/lib/admin/painel/contas'

const n = (v: number) => v.toLocaleString('pt-BR')

export default function Origens({ linhas }: { linhas: OrigemDasContas[] }) {
  const maior = Math.max(1, ...linhas.map(l => l.semana))
  return <ul>{linhas.map(l => {
    const dif = l.semana - l.antes
    return <li className="pn-motor" key={l.nome}>
      <b>{l.nome}</b>
      <p><span>semana anterior: {n(l.antes)}</span><span>{n(l.compra)} de país que compra</span><span>últimas 24 h: {n(l.ultimas24h)}</span>{l.assinaram > 0 && <span className="pn-assinou">assinaram: {n(l.assinaram)}</span>}</p>
      <div className={`pn-valor ${dif > 0 ? 'pn-sobe' : dif < 0 ? 'pn-desce' : 'pn-igual'}`}>
        <em className="pn-dif">{dif === 0 ? 'igual' : `${dif > 0 ? '▲' : '▼'} ${n(Math.abs(dif))}`}</em><strong>{n(l.semana)}</strong>
      </div>
      <div className="pn-trilho"><i style={{ width: `${100 * l.semana / maior}%` }} /></div>
    </li>
  })}</ul>
}
