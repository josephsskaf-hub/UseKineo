'use client'
// KINEO-MOTORES-2812 — "Motores": a nota de cada motor que entregou, por tamanho do filme. Só desenha; as contas moram em lib/admin/painel/contas.ts.
import { detalhesDoMotor, tomDaNota, type TamanhoDoFilme } from '@/lib/admin/painel/contas'
import { Comparacao } from './Comparacao'

const n = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export default function Motores({ tamanhos }: { tamanhos: TamanhoDoFilme[] }) {
  return <ul className="pn-motores">{tamanhos.map(t => <li key={t.nome} data-vazio={t.motores.length ? undefined : true}>
    <h3>{t.nome}</h3>
    <div>{t.motores.length === 0 ? <p>nenhum filme</p> : t.motores.map(m => {
      const tom = tomDaNota(m)
      return <div className="pn-motor" key={m.motor} data-tom={tom}>
        <b>{m.motor}</b>
        <p>{detalhesDoMotor(m).map(d => <span key={d}>{d}</span>)}</p>
        <div className="pn-valor">
          {tom === 'pouco' && m.nota !== null && <small>poucos filmes</small>}
          <strong>{m.nota === null ? 'N/D' : n(m.nota)}</strong>
        </div>
        {m.semana != null && m.notaSemana != null && m.notaAntes != null && <div className="pn-motor-semana">
          Últimos 7 dias: {n(m.notaSemana)} <Comparacao agora={m.notaSemana} antes={m.notaAntes} formato="nota" />
        </div>}
        {/* A nota mora entre 6 e 10: com a barra começando no zero, a diferença entre os motores sumiria. */}
        <div className="pn-trilho">{m.nota !== null && <i style={{ width: `${Math.min(100, Math.max(4, 100 * (m.nota - 6) / 4))}%` }} />}</div>
      </div>
    })}</div>
  </li>)}</ul>
}
