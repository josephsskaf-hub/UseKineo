import {
  DURATION_BUCKETS,
  FILM_NOTE_HOUR_MS,
  filmWaitingSignals,
  type ActiveEngineWindow,
  type DetailedScoreStats,
  type FilmNotes,
  type OrdinalDurationSegment,
} from '@/lib/admin/filmNotes'
import './film-note-cards.css'

const noteTime = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const reviewers = [
  ['gemini', 'Gemini'],
  ['auto', 'Automática · não validada'],
] as const

function waitingLabel(ms: number | null) {
  if (ms === null) return 'Aguardando · sem horário'
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'Aguardando há menos de 1 min'
  if (ms < FILM_NOTE_HOUR_MS) return `Aguardando há ${minutes} min`
  const hours = Math.floor(ms / FILM_NOTE_HOUR_MS)
  const remMinutes = Math.floor((ms % FILM_NOTE_HOUR_MS) / 60_000)
  return remMinutes > 0 ? `Aguardando há ${hours} h ${remMinutes} min` : `Aguardando há ${hours} h`
}

export default function FilmNoteCards({ notes, deliveredAt, now }: { notes?: FilmNotes; deliveredAt: string | null; now: number }) {
  if (!notes) return <span className="an-missing">Notas indisponíveis</span>
  const { waitingMs, overdue60m, divergent } = filmWaitingSignals(notes, deliveredAt, now)
  return (
    <span className="an-wrap" data-nota-atrasada={overdue60m || undefined}>
      <span className="an-cards">
        {reviewers.map(([key, title]) => {
          const note = notes[key]
          return (
            <span className="an-score" key={key} data-reviewer={key}>
              <span>{title}</span>
              <strong>{note ? number.format(note.score) : key === 'auto' && notes.autoUnavailable ? 'Indisponível' : 'Aguardando'}</strong>
              <small>{note ? note.at ? <time dateTime={note.at}>{noteTime.format(new Date(note.at))} BRT</time> : 'Hora sem registro' : key === 'auto' && notes.autoUnavailable ? 'Falha na leitura' : waitingLabel(waitingMs)}</small>
              {key === 'gemini' && divergent && <small className="an-warning">Diferença ≥ 3 da automática</small>}
            </span>
          )
        })}
      </span>
      {overdue60m && <span className="an-warning" data-alerta-60m="">Mais de 60 min sem nota do Gemini</span>}
    </span>
  )
}

export function FilmNoteStats({ windows }: { windows?: ActiveEngineWindow[] | null }) {
  return (
    <section className="an-summary" aria-labelledby="admin-notes-engine">
      <h3 id="admin-notes-engine">Notas por motor entregue</h3>
      <p>Filmes de contas externas concluídos no período. Só aparecem motores com filme entregue no período; H3 aparece em destaque de alerta quando ocorrer.</p>
      {!windows ? <p>Resumo indisponível.</p> : windows.map(window => (
        <section key={window.hours} aria-label={window.hours === 24 ? 'Últimas 24 h' : 'Últimos 7 dias'}>
          <h4>{window.hours === 24 ? 'Últimas 24 h' : 'Últimos 7 dias'}</h4>
          <table>
            <thead>
              <tr>
                <th scope="col">Motor entregue</th>
                <th scope="col">Filmes entregues</th>
                <th scope="col">Gemini</th>
              </tr>
            </thead>
            <tbody>{window.engines.length ? window.engines.map(row => (
              <tr key={row.engine ?? 'unknown'} data-h3-reserve={row.reserve || undefined}>
                <th scope="row">
                  <span>{row.engine ?? 'Motor sem recibo'}</span>
                  {row.reserve && <span className="an-h3-alert">Caiu no motor de reserva</span>}
                </th>
                <td><strong>{row.delivered}</strong> {row.delivered === 1 ? 'filme' : 'filmes'}</td>
                <td>
                  <strong>{row.gemini.count}</strong> {row.gemini.count === 1 ? 'avaliado' : 'avaliados'} · Média <strong>{row.gemini.mean === null ? '—' : number.format(row.gemini.mean)}</strong>
                  <br />
                  {row.gemini.eightPlus} com nota ≥ 8 · {row.gemini.ninePlus} com nota ≥ 9
                </td>
              </tr>
            )) : <tr><td colSpan={3}>Nenhum filme entregue neste período.</td></tr>}</tbody>
          </table>
        </section>
      ))}
    </section>
  )
}

function SummaryCell({ summary }: { summary: DetailedScoreStats }) {
  if (!summary.count) return <span className="an-cell-empty">—</span>
  return (
    <span className="an-cell-stat">
      <strong>{summary.mean === null ? '—' : number.format(summary.mean)}</strong> <small>(n {summary.count})</small>
      <br />
      <small>{summary.eightPlus} 8+ · {summary.ninePlus} 9+</small>
    </span>
  )
}

export function FilmOrdinalDurationStats({ segments }: { segments?: OrdinalDurationSegment[] | null }) {
  return (
    <section className="an-summary an-matrix" aria-labelledby="admin-notes-ordinal-duration">
      <h3 id="admin-notes-ordinal-duration">Nota por filme da conta e por duração</h3>
      <p>Notas do Gemini nos últimos 7 dias (contas externas), separadas entre contas grátis e assinantes pela ordem do filme na conta e duração entregue.</p>
      {!segments ? <p>Resumo indisponível.</p> : segments.map(segment => (
        <section key={segment.segment} aria-label={segment.label}>
          <h4>
            {segment.label}
            <span className="an-segment-total">
              {segment.total.count} {segment.total.count === 1 ? 'filme' : 'filmes'} · média {segment.total.mean === null ? '—' : number.format(segment.total.mean)} · {segment.total.eightPlus} com 8+ · {segment.total.ninePlus} com 9+
            </span>
          </h4>
          <div className="an-table-scroll" role="region" tabIndex={0} aria-label={`${segment.label}: nota por filme e duração`}>
            <table>
              <thead>
                <tr>
                  <th scope="col">Filme da conta</th>
                  {DURATION_BUCKETS.map(col => <th scope="col" key={col.key}>{col.label}</th>)}
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {segment.rows.map(row => (
                  <tr key={row.ordinal}>
                    <th scope="row">{row.label}</th>
                    {DURATION_BUCKETS.map(col => <td key={col.key}><SummaryCell summary={row.byDuration[col.key]} /></td>)}
                    <td><SummaryCell summary={row.total} /></td>
                  </tr>
                ))}
                <tr className="an-total-row">
                  <th scope="row">Total</th>
                  {DURATION_BUCKETS.map(col => <td key={col.key}><SummaryCell summary={segment.byDurationTotal[col.key]} /></td>)}
                  <td><SummaryCell summary={segment.total} /></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </section>
  )
}
