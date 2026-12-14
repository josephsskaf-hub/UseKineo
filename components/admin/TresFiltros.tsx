// ADMIN-REFERENCIAS-1212 · as referências e as metas vêm do cálculo do servidor.
// 30 dias incluem os últimos 7, por isso a referência não recebe seta de tendência.
import type { Fracao, JanelaTF, TresFiltros as TresFiltrosData } from '@/lib/admin/tresFiltros0112'
import './tres-filtros.css'

const num1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const raw = (f: Fracao) => f.y > 0 ? 100 * f.x / f.y : null
const pct = (f: Fracao) => (f.pct === null ? '—' : `${num1(f.pct)}%`)
const nota = (q: JanelaTF['qualidade']) => (q.media === null ? '—' : num1(q.media))

function Metric({name, value, display, target, goal, reference, children}: {
  name: string
  value: number | null
  display: string
  target: number
  goal: string
  reference: string
  children: React.ReactNode
}) {
  const hasValue = value != null && target > 0
  const reached = hasValue && value >= target
  return <details className="tf-col" data-target={hasValue ? reached ? 'reached' : 'below' : 'unknown'}>
    <summary>
      <span className="tf-metric">{name}</span>
      <b>{display}</b>
      <span className="tf-base">30 dias · {reference}</span>
      <span className="tf-goal">{reached && value!==target && '✓ '}{goal}</span>
      {hasValue && <span className="tf-track" aria-hidden="true">
        <span style={{width: Math.min(100, 100 * value / target) + '%'}} />
      </span>}
    </summary>
    <div className="tf-definition">{children}</div>
  </details>
}

export default function TresFiltros({ dados }: { dados: TresFiltrosData | null }) {
  if (!dados) return null
  const [s, m] = dados.janelas
  if (!s || !m) return null
  const { metas } = dados
  return (
    <section className="tf-report" aria-label="Três filtros do funil · 7 dias, com 30 dias embaixo" data-admin-3-filtros="0112">
      <div className="tf-title"><h2>Metas do funil</h2><span>Últimos {s.dias} dias</span></div>
      <div className="tf-card">
        <Metric name="1º filme em 24 h" value={raw(s.ativacao)} display={pct(s.ativacao)}
          target={metas.ativacaoPct} goal={`meta ${metas.ativacaoPct}%`} reference={pct(m.ativacao)}>
          <h3>Ativação · conta → 1º filme em 24 h</h3>
          <p>{s.ativacao.x}/{s.ativacao.y} contas novas com filme pronto até 24 h depois do cadastro</p>
          <p>30 dias: {pct(m.ativacao)} ({m.ativacao.x}/{m.ativacao.y})</p>
          <p>Contas criadas nos {s.dias} dias antes das últimas 24 h · sem contas internas</p>
        </Metric>
        <Metric name="Nota do 1º filme" value={s.qualidade.media} display={nota(s.qualidade)}
          target={metas.nota} goal={`meta ≥ ${num1(metas.nota)}`} reference={nota(m.qualidade)}>
          <h3>Qualidade do 1º filme · nota do revisor</h3>
          <p>{s.qualidade.oitoOuMais}/{s.qualidade.notas} notas ≥ 8 ({s.qualidade.pct === null ? '—' : `${num1(s.qualidade.pct)}%`})</p>
          <p>30 dias: média {nota(m.qualidade)} · {m.qualidade.oitoOuMais}/{m.qualidade.notas} ≥ 8</p>
          {dados.verificacaoPendente ? <p>Notas indisponíveis enquanto verificamos os bloqueios.</p> :
            <p>1º vídeo pronto de cada conta, quando é filme · notas dos últimos {s.dias} dias · sem contas bloqueadas</p>}
        </Metric>
        <Metric name="Pagaram após o 1º filme" value={raw(s.conversao)} display={pct(s.conversao)}
          target={metas.conversaoMinPct} goal={`meta ${metas.conversaoMinPct}–${metas.conversaoMaxPct}%`} reference={pct(m.conversao)}>
          <h3>Conversão · 1º filme → pagante</h3>
          <p>{s.conversao.x}/{s.conversao.y} pagaram depois do 1º filme pronto</p>
          <p>30 dias: {pct(m.conversao)} ({m.conversao.x}/{m.conversao.y})</p>
          <p>1º filme nos últimos {s.dias} dias · pagamentos anteriores ou simultâneos excluídos ({s.conversao.jaPagavamAntes})</p>
        </Metric>
      </div>
    </section>
  )
}
