'use client'

// KINEO-PLACAR-FILME-GRATIS-1611 — CEO 16/11 (Semana 1 do plano de 30 dias): o placar do 1º filme grátis todo dia no /admin,
// sem ninguém rodar consulta. Fonte: a nota do REVISOR (o rótulo diz) e quantos ainda estão sem nota; ao lado, a nota automática
// "em prova", que só substitui a do revisor com ≥ 85% de acerto nos ruins e ≤ 10% de alarme falso (dono 13/11).
import { useEffect, useState } from 'react'
import { startVisiblePolling } from '@/lib/admin/visiblePolling'
import { engineLabelFor } from '@/lib/engineLabel'
import { BOM_DESDE, REGRA_ACERTO_PCT, REGRA_ALARME_PCT, RUIM_ABAIXO, fracao, nomeDefeito, type LinhaPlacar, type PlacarFilmeGratis as Dados } from '@/lib/admin/placarFilmeGratis'

const REFRESH_MS = 60_000
const CARD: React.CSSProperties = { background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14 }
const TH: React.CSSProperties = { fontSize: '0.56rem', letterSpacing: '0.05em', color: 'var(--muted2)', padding: '8px 8px', whiteSpace: 'nowrap' }
const TD: React.CSSProperties = { padding: '7px 8px', fontSize: '0.74rem', color: 'var(--text)', whiteSpace: 'nowrap' }
const num = (n: number | null) => (n === null ? '—' : n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }))
const motorCurto = (m: string) => engineLabelFor(m, m) ?? 'sem motor'

function corDaPct(pct: number | null, meta: number) {
  if (pct === null) return 'var(--muted2)'
  return pct >= meta ? '#5FD4A4' : pct >= meta / 2 ? '#FFD43B' : '#FF8787'
}

function tempo(min: number) {
  if (min < 1) return '< 1 min'
  if (min < 60) return min + ' min'
  return Math.floor(min / 60) + 'h' + String(min % 60).padStart(2, '0')
}

function Andamento({ dados }: { dados: Dados }) {
  const hoje = dados.dias[0]
  const fila = dados.fila
  if (!hoje || !fila) return null
  const coverage = hoje.filmes ? hoje.comNota / hoje.filmes : 0
  const wait = fila.esperaMin
  const label: React.CSSProperties = { fontSize: 12, fontWeight: 650, color: 'var(--muted2)' }
  const value: React.CSSProperties = { color: 'var(--text)', fontSize: 23, fontWeight: 750, lineHeight: 1.4, letterSpacing: '-0.025em' }
  const detail: React.CSSProperties = { fontSize: 12, color: 'var(--muted2)' }
  const cell: React.CSSProperties = { minWidth: 0, padding: '12px 14px', background: 'var(--card)' }
  return (
    <section aria-label="Andamento da revisão" style={{ fontVariantNumeric: 'tabular-nums' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,max(144px,24%)),1fr))', gap: 1, background: 'var(--border)', borderBlock: '1px solid var(--border)' }}>
        <div style={cell}>
          <div style={label}>Hoje · nota do revisor</div>
          <div style={value}>{num(hoje.media)} {hoje.comNota > 0 && hoje.semNota > 0 && <span style={{ ...detail, color: '#ffcb81', letterSpacing: 0 }}>Parcial</span>}</div>
          <div style={detail}>{hoje.filmes ? hoje.comNota + ' de ' + hoje.filmes + ' com nota' : 'Sem estreias hoje'}</div>
          {hoje.filmes > 0 && <div aria-hidden style={{ height: 4, marginTop: 8, background: 'var(--border)', borderRadius: 4 }}><div style={{ width: coverage * 100 + '%', background: '#65d7b1', height: '100%', borderRadius: 4 }} /></div>}
        </div>
        <div style={cell}>
          <div style={label}>Prévia automática</div>
          <div style={value}>{num(hoje.auto.media)}</div>
          <div style={detail}>{hoje.auto.julgados} de {hoje.filmes} hoje<br />Fora da média oficial</div>
        </div>
        <div style={cell}>
          <div style={label}>Na fila · 7 dias</div>
          <div style={value}>{fila.pendentes}</div>
          <div style={detail}>{fila.pendentes ? fila.comPrevia + ' com prévia disponível' : 'Sem notas pendentes'}</div>
        </div>
        <div style={cell}>
          <div style={label}>Maior espera · 7 dias</div>
          <div style={{ ...value, ...(wait !== null && wait >= 60 && { color: '#ffcb81' }) }}>{wait === null ? '—' : tempo(wait)}</div>
          <div style={detail}>Desde a entrega do vídeo</div>
        </div>
      </div>
      {(fila.divergenciasHoje > 0 || fila.semPreviaApos5min > 0) && (
        <div style={{ padding: '9px 14px', background: 'rgba(255,192,99,.06)', color: '#ffcb81', fontSize: 12, lineHeight: 1.6 }}>
          {fila.divergenciasHoje > 0 && <div>Hoje, prévia e revisor divergiram por 3 pontos ou mais em {fila.divergenciasHoje} {fila.divergenciasHoje === 1 ? 'filme' : 'filmes'}.</div>}
          {fila.semPreviaApos5min > 0 && <div>Sem prévia nem nota após 5 min nos últimos 7 dias · {fila.semPreviaApos5min} {fila.semPreviaApos5min === 1 ? 'filme' : 'filmes'}.</div>}
        </div>
      )}
    </section>
  )
}

function Linha({ l, meta, forte }: { l: LinhaPlacar; meta: number; forte?: boolean }) {
  const peso = forte ? 800 : 500
  return (
    <tr style={{ borderTop: '1px solid var(--border)', background: forte ? 'rgba(255,255,255,0.03)' : undefined }}>
      <td style={{ ...TD, fontWeight: peso }}>{l.rotulo}</td>
      <td style={{ ...TD, textAlign: 'right', fontWeight: 800, color: corDaPct(l.pct, meta) }}>{l.pct === null ? '—' : `${l.pct}%`}</td>
      <td style={{ ...TD, textAlign: 'right', fontWeight: peso }}>{l.comNota ? `${l.oitoOuMais} de ${l.comNota}` : '—'}</td>
      <td style={{ ...TD, textAlign: 'right', fontWeight: peso }}>{l.filmes}</td>
      <td style={{ ...TD, textAlign: 'right', color: l.semNota ? '#FFD43B' : 'var(--muted2)' }}>{l.semNota}</td>
      <td style={{ ...TD, textAlign: 'right', fontWeight: peso }}>{num(l.media)}</td>
      <td style={{ ...TD, textAlign: 'right', color: 'var(--muted2)', borderLeft: '1px dashed var(--border)' }} title="Nota automática em prova: filmes julgados, quantos com 8 ou mais e a média">
        {l.auto.julgados ? `${l.auto.oitoOuMais} de ${l.auto.julgados} · ${num(l.auto.media)}` : '—'}
      </td>
      <td style={{ ...TD, color: 'var(--muted2)', fontSize: '0.68rem' }}>
        {l.defeitos.length ? l.defeitos.map((d) => <span key={d.codigo} title={d.codigo} style={{ marginRight: 8 }}>{nomeDefeito(d.codigo)} {d.n}</span>) : '—'}
      </td>
      <td style={{ ...TD, color: 'var(--muted2)', fontSize: '0.68rem' }}>
        {l.motores.length ? l.motores.map((m) => <span key={m.motor} title={`${m.filmes} filmes, ${m.comNota} com nota`} style={{ marginRight: 8 }}>{motorCurto(m.motor)} {m.oitoOuMais}/{m.comNota}</span>) : '—'}
      </td>
    </tr>
  )
}

export function usePlacarFilmeGratis() {
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    let cancelado = false
    let current: AbortController | undefined
    const carregar = async (changed = false) => {
      current = new AbortController()
      const timeout = window.setTimeout(() => current?.abort(), 12_000)
      try {
        const r = await fetch('/api/admin/placar-filme-gratis', {
          cache: 'no-store', signal: current.signal,
          headers: changed ? { 'X-Admin-Read': 'changed' } : undefined,
        })
        if (!r.ok) throw Error('Placar indisponível')
        const d: Dados = await r.json()
        if (!cancelado) { setDados(d); setErro(false) }
      } catch {
        if (!cancelado) setErro(true)
      } finally {
        window.clearTimeout(timeout)
      }
    }
    const parar = startVisiblePolling(carregar, REFRESH_MS)
    window.addEventListener('kineo:film-notes', parar.refresh)
    return () => {
      cancelado = true
      window.removeEventListener('kineo:film-notes', parar.refresh)
      parar()
      current?.abort()
    }
  }, [])
  return { dados, erro }
}

export function PlacarFilmeGratis() {
  const { dados, erro } = usePlacarFilmeGratis()
  return <PlacarFilmeGratisTabela dados={dados} erro={erro} />
}

/** A tabela, sem leitura (a foto e o guardião usam esta). */
export function PlacarFilmeGratisTabela({ dados, erro }: { dados: Dados | null; erro: boolean }) {
  const a = dados?.semana.auto
  return (
    <div className="mb-3" style={{ ...CARD, minWidth: 0, overflow: 'hidden' }} data-testid="placar-filme-gratis">
      <div style={{ padding: '12px 14px', display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between' }}>
        <strong style={{ color:'var(--text)', fontSize: 15 }}>Qualidade do primeiro filme grátis</strong>
        {dados && <span style={{ fontSize: 12, color: 'var(--muted2)' }}>Leitura às {new Date(dados.geradoEm).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })} · Brasília</span>}
      </div>
      {erro && <div role="status" className="px-3 pb-3 text-xs" style={{ color: '#FF8787' }}>{dados ? 'Falha na atualização. Exibindo a última leitura disponível.' : 'Não consegui ler o placar.'}</div>}
      {!erro && !dados && <div className="px-3 pb-3 text-xs" style={{ color: 'var(--muted2)' }}>Carregando…</div>}
      {dados && <Andamento dados={dados} />}
      {dados && (
        <div style={{ overflowX: 'auto' }} tabIndex={0} role="region" aria-label="Notas por dia">
        <table className="w-full" style={{ borderCollapse: 'collapse', fontVariantNumeric: 'tabular-nums' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,0.04)' }}>
              {['Dia', '% com ≥ 8', 'Nota ≥ 8', '1ºs filmes', 'Sem nota', 'Média', 'Nota auto · em prova', '3 defeitos mais comuns', 'Por motor (≥ 8 / com nota)'].map((h, i) => (
                <th key={h} className="font-black uppercase" style={{ ...TH, textAlign: i === 0 || i >= 7 ? 'left' : 'right', borderLeft: i === 6 ? '1px dashed var(--border)' : undefined }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <Linha l={dados.semana} meta={dados.meta} forte />
            {dados.dias.map((d) => <Linha key={d.chave} l={d} meta={dados.meta} />)}
          </tbody>
        </table>
        </div>
      )}
      {a && (
        <p className="text-[10px]" style={{ color: 'var(--muted2)', padding: '8px 12px 12px', lineHeight: 1.5 }}>
          <b>Prévia automática em prova.</b> Nos últimos 7 dias identificou {fracao(a.ruinsPegos, a.ruins)} dos filmes abaixo de {RUIM_ABAIXO} e sinalizou incorretamente {fracao(a.alarmes, a.bons)} dos filmes com {num(BOM_DESDE)} ou mais.
          {' '}Critérios para adoção · acerto de pelo menos {REGRA_ACERTO_PCT}% e alarme falso de até {REGRA_ALARME_PCT}%. Período de 168 horas. Dias de Brasília. Contas externas no plano grátis hoje.
          {' '}<b>Meta · {dados?.meta ?? 70}% dos avaliados com nota 8 ou mais.</b>
        </p>
      )}
    </div>
  )
}
