import { FILM_NOTE_HOUR_MS, filmNoteSignals, type FilmNotes, type FilmNoteWindow } from '@/lib/admin/filmNotes'
import './film-note-cards.css'

const noteTime = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })
const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const reviewers = [
  ['gemini', 'Gemini'],
  ['claude', 'Claude'],
  ['auto', 'Automática · não validada'],
] as const

function waitingLabel(ms: number | null) {
  if (ms === null) return 'Entrega sem horário'
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return 'Há menos de 1 min'
  if (ms < FILM_NOTE_HOUR_MS) return `Há ${minutes} min`
  return `Há ${Math.floor(ms / FILM_NOTE_HOUR_MS)} h`
}

export default function FilmNoteCards({ notes, deliveredAt, now }: { notes?: FilmNotes; deliveredAt: string | null; now: number }) {
  if (!notes) return <span className="an-missing">Notas indisponíveis</span>
  const { waitingMs, overdue, divergent } = filmNoteSignals(notes, deliveredAt, now)
  return (
    <span className="an-wrap" data-nota-atrasada={overdue || undefined}>
      <span className="an-cards">
        {reviewers.map(([key, title]) => {
          const note = notes[key]
          return (
            <span className="an-score" key={key} data-reviewer={key}>
              <span>{title}</span>
              <strong>{note ? number.format(note.score) : key === 'auto' && notes.autoUnavailable ? 'Indisponível' : 'Aguardando'}</strong>
              <small>{note ? note.at ? <time dateTime={note.at}>{noteTime.format(new Date(note.at))} BRT</time> : 'Hora sem registro' : key === 'auto' && notes.autoUnavailable ? 'Falha na leitura' : waitingLabel(waitingMs)}</small>
              {key !== 'auto' && divergent.includes(key) && <small className="an-warning">Diferença ≥ 3 da automática</small>}
            </span>
          )
        })}
      </span>
      {overdue && <span className="an-warning">Mais de 6 h sem nota de revisor</span>}
    </span>
  )
}

export function FilmNoteStats({ windows }: { windows?: FilmNoteWindow[] | null }) {
  return (
    <section className="an-summary" aria-labelledby="admin-notes-engine">
      <h3 id="admin-notes-engine">Notas por motor entregue</h3>
      <p>Filmes de contas externas concluídos no período. Uma nota por filme e revisor. Claude está desligado desde 01/12, com histórico preservado.</p>
      {!windows ? <p>Resumo indisponível.</p> : windows.map(window => (
        <section key={window.hours} aria-label={window.hours === 24 ? 'Últimas 24 h' : 'Últimos 7 dias'}>
          <h4>{window.hours === 24 ? 'Últimas 24 h' : 'Últimos 7 dias'}</h4>
          <table>
            <thead><tr><th scope="col">Motor</th><th scope="col">Gemini</th><th scope="col">Claude</th></tr></thead>
            <tbody>{window.engines.length ? window.engines.map(row => (
              <tr key={row.engine ?? 'unknown'}>
                <th scope="row">{row.engine ?? 'Motor sem recibo'}</th>
                {[row.gemini, row.claude].map((stats, i) => (
                  <td key={i}><strong>{stats.count}</strong> {stats.count === 1 ? 'filme' : 'filmes'}<br />Média {stats.mean === null ? '—' : number.format(stats.mean)}<br />{stats.eightPlus} com nota ≥ 8</td>
                ))}
              </tr>
            )) : <tr><td colSpan={3}>Nenhuma nota de revisor neste período.</td></tr>}</tbody>
          </table>
        </section>
      ))}
    </section>
  )
}
