// KINEO-ADMIN-3-FILTROS-0112 — card compacto de 3 colunas, logo ACIMA do bloco de MRR na tela inicial do /admin (ordem do dono
// 01/12 23:04). Só mostra: os números chegam prontos do servidor (computeCeoData → lib/admin/tresFiltros0112), atrás da porta do
// /admin. Janela de 7 dias em destaque e a de 30 dias embaixo. Cada rótulo diz exatamente o que o número mede.
import type { Fracao, JanelaTF, TresFiltros as TresFiltrosData } from '@/lib/admin/tresFiltros0112'
import './tres-filtros.css'

const num1 = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
const pct = (f: Fracao) => (f.pct === null ? '—' : `${num1(f.pct)}%`)
const nota = (q: JanelaTF['qualidade']) => (q.media === null ? '—' : num1(q.media))

export default function TresFiltros({ dados }: { dados: TresFiltrosData | null }) {
  if (!dados) return null
  const [s, m] = dados.janelas
  if (!s || !m) return null
  const { metas } = dados
  const naMetaAtiv = s.ativacao.pct !== null && s.ativacao.pct >= metas.ativacaoPct
  const naMetaNota = s.qualidade.media !== null && s.qualidade.media >= metas.nota
  const naMetaConv = s.conversao.pct !== null && s.conversao.pct >= metas.conversaoMinPct
  return (
    <section className="tf-card" aria-label="Três filtros do funil · 7 dias, com 30 dias embaixo" data-admin-3-filtros="0112">
      <div className="tf-col">
        <h2>Ativação · conta → 1º filme em 24 h</h2>
        <p className="tf-big"><b>{pct(s.ativacao)}</b><span className={naMetaAtiv ? 'tf-ok' : 'tf-low'}>meta {metas.ativacaoPct}%</span></p>
        <p className="tf-frac">{s.ativacao.x}/{s.ativacao.y} contas novas com filme pronto até 24 h depois do cadastro</p>
        <p className="tf-30">30 dias: {pct(m.ativacao)} ({m.ativacao.x}/{m.ativacao.y})</p>
        <p className="tf-def">Contas criadas nos {s.dias} dias antes das últimas 24 h · sem contas internas</p>
      </div>
      <div className="tf-col">
        <h2>Qualidade do 1º filme · nota do revisor</h2>
        <p className="tf-big"><b>{nota(s.qualidade)}</b><span className={naMetaNota ? 'tf-ok' : 'tf-low'}>meta ≥ {num1(metas.nota)}</span></p>
        <p className="tf-frac">{s.qualidade.oitoOuMais}/{s.qualidade.notas} notas ≥ 8 ({s.qualidade.pct === null ? '—' : `${num1(s.qualidade.pct)}%`})</p>
        <p className="tf-30">30 dias: média {nota(m.qualidade)} · {m.qualidade.oitoOuMais}/{m.qualidade.notas} ≥ 8</p>
        <p className="tf-def">1º vídeo pronto de cada conta, quando é filme · notas dadas nos últimos {s.dias} dias</p>
      </div>
      <div className="tf-col">
        <h2>Conversão · 1º filme → pagante</h2>
        <p className="tf-big"><b>{pct(s.conversao)}</b><span className={naMetaConv ? 'tf-ok' : 'tf-low'}>meta {metas.conversaoMinPct}–{metas.conversaoMaxPct}%</span></p>
        <p className="tf-frac">{s.conversao.x}/{s.conversao.y} pagaram depois do 1º filme pronto</p>
        <p className="tf-30">30 dias: {pct(m.conversao)} ({m.conversao.x}/{m.conversao.y})</p>
        <p className="tf-def">1º filme nos últimos {s.dias} dias · {s.conversao.jaPagavamAntes} já pagavam antes e não contam</p>
      </div>
    </section>
  )
}
