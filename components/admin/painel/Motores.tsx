'use client'
// KINEO-MOTORES-2812 — "Motores": a nota de cada motor que entregou, por tamanho do filme. Só desenha; as contas moram em lib/admin/painel/contas.ts.
import { detalhesDoMotor, tomDaNota, type TamanhoDoFilme } from '@/lib/admin/painel/contas'

const n = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const rumo = (dif: number) => (dif > 0 ? 'pn-sobe' : dif < 0 ? 'pn-desce' : 'pn-igual')

export default function Motores({ tamanhos }: { tamanhos: TamanhoDoFilme[] }) {
  return <ul className="pn-motores">{tamanhos.map(t => <li key={t.nome} data-vazio={t.motores.length ? undefined : true}>
    <h3>{t.nome}</h3>
    <div>{t.motores.length === 0 ? <p>nenhum filme</p> : t.motores.map(m => {
      const tom = tomDaNota(m)
      return <div className="pn-motor" key={m.motor} data-tom={tom}>
        <b>{m.motor}</b>
        <p>{detalhesDoMotor(m).map(d => <span key={d}>{d}</span>)}</p>
        <div className="pn-valor">
          {m.semana !== null && <span className={rumo(m.semana)} title="Últimos 7 dias contra os 7 anteriores"><em className="pn-dif">{m.semana === 0 ? 'igual' : `${m.semana > 0 ? '▲' : '▼'} ${n(Math.abs(m.semana))}`}</em></span>}
          {tom === 'pouco' && m.nota !== null && <small>poucos filmes</small>}
          <strong>{m.nota === null ? '—' : n(m.nota)}</strong>
        </div>
        {/* A nota mora entre 6 e 10: com a barra começando no zero, a diferença entre os motores sumiria. */}
        <div className="pn-trilho">{m.nota !== null && <i style={{ width: `${Math.min(100, Math.max(4, 100 * (m.nota - 6) / 4))}%` }} />}</div>
      </div>
    })}</div>
  </li>)}</ul>
}
