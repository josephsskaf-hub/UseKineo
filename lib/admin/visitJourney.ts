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
  nav_item_clicked: 'Tocou no menu', visit_tab_hidden: 'Aba ficou oculta',
  image_result_seen: 'Recebeu uma imagem', image_downloaded: 'Pediu o download da imagem',
  image_to_video_clicked: 'Escolheu transformar imagem em vídeo',
  pricing_view: 'Viu preços', inline_pricing_checkout_clicked: 'Tocou para abrir checkout',
  upgrade_modal_opened: 'Abriu opções de plano', mrr_idea_entered: 'Preencheu a ideia',
  generate_started: 'Iniciou geração', video_generation_started: 'Iniciou geração de vídeo',
  clip_generate_clicked: 'Pediu um clipe', next_episode_requested: 'Pediu outro episódio',
  video_downloaded: 'Pediu o download do vídeo', film_feedback: 'Avaliou o filme',
}))
const modelLabels = new Map<string, string>(IMG_ENGINES.map(engine => [engine.key, engine.name]))

// Input is newest first. Never join tabs by account alone or infer a visit
// from a server-side generation_id. The tracker stamps browser rows is_bot=false.
export function visitJourney(rows: readonly VisitEvent[], userId: string): VisitJourney | null {
  let hidden = false
  const kept: { at: string; page: string; action?: string; name: string }[] = []
  // A hidden notification may arrive after the other tab came to the front.
  const active = rows.find(row => row.user_id === userId && row.session_id &&
    String(row.is_bot) === 'false' && row.name !== 'visit_tab_hidden' && visitPage(row.path) &&
    typeof row.metadata?.visit_document === 'string' && /^[a-f0-9-]{36}$/i.test(row.metadata.visit_document))
  if (!active) return null
  for (const row of rows) {
    if (row.user_id !== userId || row.session_id !== active.session_id || String(row.is_bot) !== 'false' ||
        row.metadata?.visit_document !== active.metadata?.visit_document) continue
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
    if (changed || event.name === 'visit_page_seen' && hidden) {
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
