import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import { CHANNEL_TAGS, DEFAULT_CHANNEL, isHandoffChannel, isHandoffToken } from '@/lib/gptHandoff'
import { findHandoff, markHandoffViewed, type GptHandoffRow } from '@/lib/gptHandoffStore'
import { handoffPreview } from '@/lib/gptHandoffPreview'
import { MAX_NEW_FILM_SECONDS } from '@/lib/create/publicFilmControls1112'
import { filmEntry, type GuestFilmDraft } from '@/lib/create/publicEditor'
import { motorDaCaixa } from '@/lib/growth/studioSimples'
import { linguaDoRoteiro } from '@/lib/linguaDoRoteiro'
import { limiteDoRoteiro } from '@/lib/create/roteiroLongo'
import { duracoesDoMotor } from '@/lib/create/duracoesDaCaixa'
import { Expired, HandoffNotice } from './HandoffNotice'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const metadata: Metadata = {
  title: 'Your script · Kineo',
  description: 'Open your saved script in the film editor.',
  referrer: 'strict-origin',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

// The editor owns the choices. Never shorten a draft to match the current balance.
function filmDraft(row: GptHandoffRow & { look?: string; style?: string }): GuestFilmDraft {
  const engine = motorDaCaixa(row.engine_hint)
  const entry = filmEntry({
    engine, duration: String(row.duration_sec), aspect: row.aspect,
    language: row.language?.toLowerCase().split(/[-_]/)[0], look: row.look ?? row.style,
    script_mode: 'verbatim',
  }, false, false)
  return {
    text: row.script, verbatim: entry.verbatim, engine, duration: entry.duration ?? MAX_NEW_FILM_SECONDS,
    aspect: entry.aspect, language: entry.language, linguaEscolhida: true, look: entry.look, dialogue: null,
  }
}

function exceedsFilm(draft: GuestFilmDraft) {
  const engine = motorDaCaixa(draft.engine) === 'hollywood' ? 'hollywood' : 'seedance'
  const language = linguaDoRoteiro({ texto: draft.text, motor: engine, hint: draft.language === 'auto' ? 'en' : draft.language, explicita: draft.language !== 'auto' }).language
  return !!limiteDoRoteiro({ script: draft.text, language, engine, duration: MAX_NEW_FILM_SECONDS,
    opcoes: duracoesDoMotor(engine), saldo: null, custo: () => 0 })
}

export default async function GoPage({ params, searchParams }: { params: { token: string }; searchParams?: { restore?: string | string[] } }) {
  const token = params.token
  if (!isHandoffToken(token)) notFound()
  const found = await findHandoff(token).catch(() => ({ status: 'unavailable' as const }))
  if (found.status === 'unavailable') return <Expired reason="unavailable" />
  if (found.status === 'missing') notFound()
  if (found.expired) return <Expired reason="expired" />

  const row = found.row
  const bot = handoffPreview(headers())
  const channel = isHandoffChannel(row.channel) ? row.channel : DEFAULT_CHANNEL
  const tags = CHANNEL_TAGS[channel]
  // A copy may arrive without any of the original cookies. Keep the first
  // passage's time across recoveries, rather than extending the window.
  const restore = searchParams?.restore
  const recovery = typeof restore === 'string' && /^(1|\d{13})$/.test(restore)
  const now = Date.now()
  const first = restore === '1' ? Date.parse(row.clicked_at || row.viewed_at || '') : Number(restore)
  const repeat = !bot && recovery && first <= now && now - first < 30 * 60_000
  let owner: string | null = null
  // A preview user agent can still be a signed-in person pressing the button.
  // Bind the tab copy to that account without counting a preview as a click.
  try { owner = (await createClient().auth.getUser()).data.user?.id ?? null } catch { /* visitor */ }
  if (!bot) {
    try { if (!repeat) await markHandoffViewed(token) } catch { /* the event is independent */ }
  }
  if (!repeat) try {
    await writeServerEvent({
      name: 'gpt_landing_viewed',
      path: '/go/[token]',
      sessionId: cookies().get('kineo_event_session_id')?.value ?? null,
      dedupeMinutes: 30,
      metadata: {
        token: row.token, channel, signed_in: Boolean(owner), bot,
        engine_hint: row.engine_hint, duration_sec: row.duration_sec, aspect: row.aspect,
        fit: row.fit, words: row.words, language: row.language, already_viewed: Boolean(row.viewed_at),
      },
    })
  } catch { /* tracking must not block the editor */ }

  const draft = filmDraft(row)
  const long = row.duration_sec > MAX_NEW_FILM_SECONDS || exceedsFilm(draft)
  return <HandoffNotice token={token} owner={owner} draft={draft} bot={bot} long={long}
    source={tags.utmSource} campaign={tags.intentCampaign} recovery={recovery} repeat={repeat} openedAt={repeat ? first : now} />
}
