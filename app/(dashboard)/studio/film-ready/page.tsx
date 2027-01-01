// KINEO-FILME-PRONTO-0912 [dono 09/12] — a REVELAÇÃO do filme pronto, aberta pelo link do e-mail de filme pronto.
//
// POR QUÊ: auditoria 09/12, item 2 — 18 de 47 pessoas (humano, país comprador, 14 dias) nunca viram o próprio filme pronto;
// 17 delas receberam o e-mail, e o link abria a Library (a entrega: /history com o player; o lembrete: /history sem filme
// nenhum), sem a oferta da tela de pronto. Aqui o filme toca grande (a mesma estreia da tela de criação, PremiereResult) e,
// embaixo, a MESMA oferta da tela de pronto, decidida pelas MESMAS funções puras (film60UpsellEligible e a régua do
// decideFilmDeliveryOffer: versão completa para o filme curto grátis; planos para quem não paga; nada para quem assina).
//
// Só leitura: o filme e o perfil são lidos com a sessão da própria pessoa (RLS) e filtrados pelo user.id. Filme de outra
// conta, apagado ou não pronto: a tela diz isso e leva à Library. Nada é gerado nem cobrado aqui.
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { paisDaListaConfirmado, paisDoRequest } from '@/lib/freeFilmPolicy'
import { contaDaCasaExata } from '@/lib/internalAccounts'
import { secondEligible, secondEnabled } from '@/lib/growth/segundoFilme0101'
import { regraGravada } from '@/lib/credits/regraDaConta2701'
import { EPISODIO_ESCRITO_EVENT, lerGravado, memoriaAindaVale } from '@/lib/nextEpisodeMemoria'
import { sameFilmReleased } from '@/lib/growth/ofertaMesmoFilme0712'
import { createClient } from '@/lib/supabase/server'
import { videoIdValido, emailFilmeOrigemValida } from '@/lib/growth/emailFilmePronto'
import { ofertaDaRevelacao, type OfertaDaRevelacao } from '@/lib/growth/ofertaDaRevelacao0912'
import { REVELACAO_PATH } from '@/lib/growth/filmeProntoAviso0912'
import FilmReadyReveal from './FilmReadyReveal'

export const metadata = { title: 'Your film is ready — Kineo', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

type Search = Record<string, string | string[] | undefined>
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null

export default async function FilmReadyPage({ searchParams }: { searchParams: Search }) {
  const raw = um(searchParams.v)
  const videoId = videoIdValido(raw) ? raw : null
  const from = emailFilmeOrigemValida(um(searchParams.from)) ?? (um(searchParams.utm_source) === 'video_ready_email' ? 'delivery' : null)

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(searchParams)) { const x = um(v); if (x) qs.set(k, x) }
    redirect(`/login?redirect=${encodeURIComponent(`${REVELACAO_PATH}${qs.size ? `?${qs.toString()}` : ''}`)}`)
  }

  let film: import('./FilmReadyReveal').FilmeDaRevelacao | null = null
  let oferta: OfertaDaRevelacao = 'none'
  let retryOwner: string | null = null
  const retry = um(searchParams.cancelled) === 'wm'
  if (videoId) {
    const [{ data: v }, { data: p }] = await Promise.all([
      supabase.from('videos')
        .select('id, video_url, thumbnail_url, title, topic, status, quality_mode, duration, render_id')
        .eq('id', videoId).eq('user_id', user.id).maybeSingle(),
      supabase.from('profiles').select('has_paid, plan, video_credits, credit_rule').eq('id', user.id).maybeSingle(),
    ])
    const row = v as { render_id?: string; id: string; video_url: string | null; thumbnail_url: string | null; title: string | null; topic: string | null; status: string | null; quality_mode: string | null; duration: number | null } | null
    if (row && row.status === 'completed' && typeof row.video_url === 'string' && row.video_url.startsWith('https://')) {
      const titulo = (row.title ?? '').trim() || (row.topic ?? '').split('\n')[0].trim().slice(0, 120) || 'Your film'
      film = { id: row.id, url: row.video_url, poster: row.thumbnail_url, title: titulo, seconds: typeof row.duration === 'number' ? row.duration : null }
      if (!retry && row.render_id) {
        const { settingsForRender } = await import('@/lib/library/episodeLookServer')
        const settings = await settingsForRender(user.id, row.render_id)
        if (settings?.voiceMode === 'characters') film.settings = settings
      }
      const perfil = p as { has_paid?: unknown; plan?: unknown; video_credits?: unknown; credit_rule?: unknown } | null
      if (retry && perfil?.plan === 'free' && perfil.has_paid === false &&
          sameFilmReleased(contaDaCasaExata(user.email)) && paisDaListaConfirmado(paisDoRequest(headers()))) {
        retryOwner = user.id
      }
      oferta = ofertaDaRevelacao({ plan: perfil?.plan, hasPaid: perfil?.has_paid, quality: row.quality_mode, seconds: row.duration, delivered: true })
      const rule = regraGravada(perfil?.credit_rule)
      if (rule && !retry && secondEnabled(contaDaCasaExata(user.email)) && secondEligible(perfil?.plan, perfil?.has_paid, perfil?.video_credits, true, false, rule)) {
        film.second = true
        try {
          const { filmCompleteAdmin } = await import('@/lib/filmComplete/server')
          const saved = await filmCompleteAdmin()?.from('events').select('metadata,created_at')
            .eq('name', EPISODIO_ESCRITO_EVENT).eq('session_id', row.id).eq('user_id', user.id)
            .order('created_at', { ascending: false }).limit(1).maybeSingle()
          if (saved?.data && memoriaAindaVale(saved.data.created_at, Date.now())) film.suggestion = lerGravado(saved.data.metadata)?.title
        } catch { /* The title still provides a starting point. */ }
      }
    }
  }

  const campaign = um(searchParams.intent_campaign)
  return <FilmReadyReveal film={film} actor={user.id} requestedId={videoId} oferta={retry ? 'none' : oferta} from={retry ? null : from}
    retryOwner={retryOwner} campaign={campaign && /^[A-Za-z0-9._~-]{1,100}$/.test(campaign) ? campaign : null} />
}
