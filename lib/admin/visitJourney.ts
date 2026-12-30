import { visitPage } from '../visitPage'
import { IMG_ENGINES } from '../imageModels'

export interface VisitEvent {
  user_id: string | null
  session_id: string | null
  created_at: string
  name: string
  path: string | null
  is_bot?: string | null
  metadata?: Record<string, unknown> | null
}
export type VisitStep = { at: string; page: string; action: string }
export type VisitJourney = { last: string; page: string; hidden: boolean; steps: VisitStep[] }
const actions = new Map(Object.entries({
  example_film_shown: 'Viu o filme de exemplo', example_film_sound: 'Ouviu o filme de exemplo',
  nav_item_clicked: 'Tocou no menu', visit_tab_hidden: 'Aba ficou oculta',
  image_result_seen: 'Recebeu uma imagem', image_downloaded: 'Pediu o download da imagem',
  image_to_video_clicked: 'Escolheu transformar imagem em vídeo',
  visit_credit_offer_visible: 'Oferta de créditos exibida',
  pricing_view: 'Viu preços', inline_pricing_checkout_clicked: 'Tocou para abrir checkout',
  film_credit_plans_opened: 'Abriu os planos para filmar', second_film_plans_opened: 'Abriu os planos para o segundo filme', upgrade_modal_opened: 'Abriu opções de plano', mrr_idea_entered: 'Preencheu a ideia',
  generate_started: 'Iniciou geração', video_generation_started: 'Iniciou geração de vídeo',
  clip_generate_clicked: 'Pediu um clipe', next_episode_requested: 'Pediu outro episódio',
  video_downloaded: 'Pediu o download do vídeo', film_feedback: 'Avaliou o filme',
}))
const modelLabels = new Map<string, string>(IMG_ENGINES.map(engine => [engine.key, engine.name]))

// Input is newest first. Never join tabs by account alone or infer a visit
// from a server-side generation_id. The tracker stamps browser rows is_bot=false.
function browserDocument(row: VisitEvent, userId: string) {
  const id = row.metadata?.visit_document
  return row.user_id === userId && row.session_id && String(row.is_bot) === 'false' &&
    typeof id === 'string' && /^[a-f0-9-]{36}$/i.test(id) && visitPage(row.path)
    ? JSON.stringify([row.session_id, id]) : null
}

export function visitJourney(rows: readonly VisitEvent[], userId: string): VisitJourney | null {
  // A delayed hide in another tab does not change the live tab.
  const active = rows.find(row => row.name !== 'visit_tab_hidden' && browserDocument(row, userId))
  if (!active) return null
  const document = browserDocument(active, userId)
  return documentJourney(rows.filter(row => browserDocument(row, userId) === document))
}

function documentJourney(rows: readonly VisitEvent[], history = false): VisitJourney | null {
  let hidden = false
  const kept: { at: string; page: string; action?: string; name: string }[] = []
  for (const row of rows) {
    const page = visitPage(row.path)
    if (!page) continue
    let action = actions.get(row.name)
    if (row.name === 'image_result_seen') {
      const model = modelLabels.get(String(row.metadata?.model))
      if (model) action += ' · ' + model
    }
    kept.push({ at: row.created_at, page, action, name: row.name })
  }
  if (!kept.length) return null
  const latest = kept[0]
  const steps: VisitStep[] = []
  let previous = ''
  for (const event of kept.reverse()) {
    const changed = event.page !== previous
    const returning = event.name === 'visit_page_seen' && hidden
    if (history && returning) steps.push({ at: event.at, page: event.page, action: 'Voltou à aba' })
    else if (changed || returning) {
      steps.push({ at: event.at, page: event.page, action: 'Página observada' })
      hidden = false
    }
    if (event.action) steps.push({ at: event.at, page: event.page, action: event.action })
    if (event.name === 'visit_tab_hidden') hidden = true
    if (event.name === 'visit_page_seen' || event.name === 'visit_active_heartbeat') hidden = false
    previous = event.page
  }
  return { last: latest.at, page: latest.page, hidden, steps }
}

export function finalPaths(visitors: readonly { journey?: VisitJourney | null }[]) {
  const counts = new Map<string, number>()
  for (const { journey } of visitors) {
    if (!journey) continue
    const pages = journey.steps.filter(step => step.action === 'Página observada').map(step => step.page)
    const distinct = pages.filter((page, index) => index === 0 || pages[index - 1] !== page)
    const path = distinct.slice(-2).join(' → ')
    if (path) counts.set(path, (counts.get(path) ?? 0) + 1)
  }
  return [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

export type VisitHistoryEntry = VisitJourney & { first: string; entryPage: string; label: string }

export function visitHistory(rows: readonly VisitEvent[], userId: string, day: string): VisitHistoryEntry[] {
  const window = visitDayWindow(day)
  if (!window) return []
  const documents = new Map<string, VisitEvent[]>()
  for (const row of rows) {
    const key = browserDocument(row, userId)
    const at = Date.parse(row.created_at)
    if (!key || !(at >= window.start && at < window.end)) continue
    const sameDocument = documents.get(key) ?? []
    sameDocument.push(row)
    documents.set(key, sameDocument)
  }

  const ordered = [...documents.values()].map(events => [...events].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)))
    .sort((a, b) => Date.parse(a[a.length - 1].created_at) - Date.parse(b[b.length - 1].created_at))
  const sessions = new Set<string | null>()
  return ordered.flatMap(events => {
    const first = events[events.length - 1]
    const journey = documentJourney(events, true)
    if (!journey || events.every(event => event.name === 'visit_tab_hidden')) return []
    const label = sessions.has(first.session_id) ? 'Outro trecho da mesma sessão' : 'Sessão observada'
    sessions.add(first.session_id)
    return [{ ...journey, first: first.created_at, entryPage: visitPage(first.path)!, label }]
  })
}

const brtDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
export const visitDayInBrasilia = (date: Date) => brtDay.format(date)

export function visitDayWindow(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < '2026-01-01') return null
  const start = Date.parse(day + 'T00:00:00-03:00')
  if (!Number.isFinite(start) || visitDayInBrasilia(new Date(start)) !== day) return null
  return { start, end: start + 24 * 60 * 60_000 }
}
