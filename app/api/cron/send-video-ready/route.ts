import { readAll } from '@/lib/supabase/readAll'
import { sendReadyOnce } from '@/lib/lifecycle/sendReadyOnce1012'
import { chaveDoFilme } from '@/lib/growth/filmePorEmail3012'
import { emailFilme2412, idDoEnvio, VOLTA_EMAIL_3012 } from '@/lib/growth/emailFilmePronto2412'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { freshFetch } from '@/lib/lifecycle/freshFetch'
import { emailFooterHtml, emailFooterText, unsubscribeHeaders } from '@/lib/emailSuppression'
import { loadLifecycleSuppression } from '@/lib/lifecycle/suppression'
import { LIFECYCLE_SKIP_STAMP } from '@/lib/lifecycle/skipStamp'
import { videoReadyFooterFromRows, isSubscriberProfile, type VideoReadyFooter, type ReadyProfileRow } from '@/lib/lifecycle/videoReadyFooter'
import { numerosDoRodape } from '@/lib/credits/filmeNaCompra2612' // KINEO-CREDITO-VITRINE-2612
import { regrasDe, regrasParaTexto } from '@/lib/credits/regraDaConta2701' // KINEO-CREDITO-VITRINE-2612
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-VITRINE-2612
import { garantirPacote } from '@/lib/publishPackServer'
import { packEmailHtml, packEmailText } from '@/lib/publishPackEmail'
import { publishHref, unpublishHref } from '@/lib/videoShareLink'
import { feedbackRowHtml, feedbackRowText } from '@/lib/filmFeedback' // KINEO-FEEDBACK-DO-FILME-2026-09-16
import type { PacoteDePublicacao } from '@/lib/publishPack'
import { film60UpsellEligible } from '@/lib/growth/filmReady60s'
import { filmCompleteEmail } from '@/lib/growth/filmCompleteCopy'
import { FILM_COMPLETE_VERSION } from '@/lib/growth/filmComplete'
import { emailFilmeHref, videoIdValido } from '@/lib/growth/emailFilmePronto' // KINEO-FILME-PRONTO-0912 — o link do lembrete abre a revelação do filme

// send-video-ready — Medida 6 do PLANO-SEMANA-2026-08-03 (Bloco B, gerar→baixar).
//
// The measured funnel (03/08): only 30% of people who generate a video ever
// download it. A big slice closes the tab during the 3-7 min render and never
// comes back — the video sits in /history and nobody tells them. This cron
// runs every 30 min and sends ONE email ("Your video is ready 🎬") with the
// thumbnail and a direct link, for videos completed 30min-24h ago that the
// user never downloaded.
//
// Guard rails (same as the other lifecycle jobs):
// - max 1 per user EVER (profiles.video_ready_sent_at). Pulo por atributo
//   IRREVERSIVEL carimba LIFECYCLE_SKIP_STAMP, que a supressao de 24h ignora.
// - 24h cross-suppression via lib/lifecycle/suppression.ts (fail-closed)
// - KINEO_LIFECYCLE_EMAILS_ENABLED gate, CRON_SECRET fail-closed
// - skips test/founder accounts and opted-out users
// - paid users ARE included: this is delivery, not a sales pitch
//
// Metric: video_ready_sent_at → video_downloaded / video_ready_viewed same day.
// Companion instrumentation: the video_ready_viewed event (MEDIDA 4) tells us
// how big the "never came back" slice really is.

export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? ''
const LIFECYCLE_EMAILS_ENABLED = process.env.KINEO_LIFECYCLE_EMAILS_ENABLED === 'true'
const FROM_EMAIL = 'Kineo Team <hello@usekineo.com>'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.usekineo.com'

/** Video must be at least this old — give the in-app flow time to win first. */
const MIN_AGE_MS = 30 * 60 * 1000
/** And no older than this — never email about a stale backlog. */
const MAX_AGE_MS = 24 * 60 * 60 * 1000
// ═══ sprint-assinaturas #26 (02/09) — ESTE ERA O 3º E-MAIL DE "VÍDEO PRONTO"
// E O ÚNICO QUE NÃO OLHAVA A PESSOA. Medido (14d, externos, 98 envios):
//   · 80 dos 98 JÁ TINHAM VISTO a tela de vídeo pronto no app
//     (`video_ready_viewed`) antes do e-mail — e liam "if you closed the tab,
//     no harm done";
//   · 8 tinham clicado em download (`video_download_clicked` /
//     `video_download_manual_link_clicked`) — o cron só olhava
//     `video_downloaded`, que o link manual não emite;
//   · 15 já tinham recebido o "Your video is ready" do cron de resgate;
//   · 69 sem saldo para o próximo vídeo, 28 trial com saldo, 1 assinante —
//     e o e-mail não pedia nada a nenhum deles;
//   · efeito: 2 downloads, 8 segundos vídeos, 2 checkouts.
// Regras novas: (1) clique em download conta como baixado; (2) se outro
// "vídeo pronto" saiu há menos de READY_EMAIL_GAP_MS, espera (não carimba —
// a janela de 24h ainda alcança); (3) quem JÁ VIU o filme recebe a copy de
// quem viu ("it's saved, here's the MP4") — nunca "closed the tab"; (4) todo
// envio leva o rodapé por situação do #24 (assinante = episódio 2 sem preço;
// trial com saldo = episódio 2 antes do plano; sem saldo = plano medido em
// filmes como este); (5) carimbo `video_ready_nudge_sent` em `events` com
// saw_ready_screen/footer/subscriber/cost/credits_remaining — antes só a
// coluna do perfil, sem como medir o que cada um leu.
/** Outro e-mail de "vídeo pronto" (rota de status / cron de resgate) mais novo
 *  que isto = ainda não é hora do 2º toque. */
const READY_EMAIL_GAP_MS = 6 * 60 * 60 * 1000
const DOWNLOAD_EVENTS = ['video_downloaded', 'video_download_clicked', 'video_download_manual_link_clicked'] as const
const SEEN_EVENT = 'video_ready_viewed'
const READY_EMAIL_EVENTS = ['video_ready_email_sent', 'stranded_ready_sent', 'stranded_fast_ready_sent'] as const
const NUDGE_EVENT = 'video_ready_nudge_sent'

function isTestEmail(email: string): boolean {
  const e = email.toLowerCase()
  return (
    e.startsWith('josephsskaf') ||
    e.startsWith('josephskaf') ||
    e.endsWith('@shortsforgeai.com') ||
    e.startsWith('test') ||
    e.includes('mailinator') ||
    e.startsWith('smoketest')
  )
}

// Fail-closed cron auth (KINEO-CRON-FAILCLOSED-2026-07-27 pattern).
function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET
  if (!cronSecret) return false
  const auth = req.headers.get('authorization')
  return auth === `Bearer ${cronSecret}`
}

interface ReadyVideo {
  id: string | null
  renderId?: string | null
  title: string | null
  /** KINEO-PACOTE-DE-PUBLICACAO-2026-09-06 — o conteudo real do filme mora
   *  aqui; `title` ja caia para `topic` quando vazio, mas o escritor do
   *  pacote quer os DOIS (o titulo e curto, o topic e o filme). */
  topic: string | null
  thumb: string | null
  creditsUsed: number | null
  duration: number | null
  /** KINEO-VERSAO-60S-2026-10-13 — o motor do filme (cinematic_ai = Seedance 1.5): decide a oferta da versão de 60 s. */
  qualityMode: string | null
}

interface EmailContext {
  /** A pessoa já abriu a tela de vídeo pronto no app (video_ready_viewed). */
  sawIt: boolean
  footer: VideoReadyFooter
  /** KINEO-PACOTE-DE-PUBLICACAO-2026-09-06 — null e o caminho NORMAL, nao um
   *  erro: sem pacote o e-mail sai byte a byte como saia antes desta peca. */
  pack?: PacoteDePublicacao | null
  /** KINEO-VERSAO-60S-2026-10-13 — conta que não paga + filme curto do Seedance: o bloco "versão de 60 s" entra. */
  film60?: boolean
  /** KINEO-CREDITO-VITRINE-2612 — a regra do presente por opinião nesta conta. */
  presente?: RegraDoCredito
}

function escapeHtmlText(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// ═══ KINEO-PORTA-CHATGPT-2026-09-07 — UM montador de link para este e-mail ═
// O padrao de UTM da carta (utm_source=lifecycle & utm_medium=email &
// utm_campaign=<campanha>) e o que lib/lifecycle/emailReturnDoor.ts reconhece
// como "e-mail nosso" (OUR_EMAIL_UTM_SOURCES = {'lifecycle'}). Antes ele
// vivia digitado no meio do template; agora o link de historico e a porta do
// /chatgpt saem da MESMA funcao, e um segundo padrao nao pode nascer aqui.
function lifecycleUrl(path: string, campaign: string): string {
  return `${APP_URL}${path}?utm_source=lifecycle&utm_medium=email&utm_campaign=${campaign}`
}
/** A campanha da porta /chatgpt neste e-mail. Uma so (sem `_seen`): a chegada
 *  em `chatgpt_page_viewed` se le por igualdade, e `video_ready_nudge_sent` ja
 *  guarda saw_ready_screen para quem quiser cruzar. */
const CHATGPT_DOOR_CAMPAIGN = 'video_ready_chatgpt'

function buildEmail(userId: string, video: ReadyVideo, ctx: EmailContext) {
  const url = lifecycleUrl('/history', `video_ready${ctx.sawIt ? '_seen' : ''}`)
  // KINEO-FILME-PRONTO-0912 [dono 09/12] — o link deste lembrete abria a Library solta (/history, sem filme nenhum). Com o id do
  // filme, ele passa pela rota que conta o clique e abre a revelação DESTE filme, com a oferta (from=nudge separa do e-mail de
  // entrega). Sem id válido, o link de antes. O texto do e-mail não muda: só o link.
  const filmUrl = videoIdValido(video.id) ? emailFilmeHref(APP_URL, video.id, 'nudge') : url
  const title = (video.title ?? '').trim()
  const safeTitle = escapeHtmlText(title)

  // Quem JÁ VIU o filme não "fechou a aba": viu e não baixou. A frase certa é
  // onde ele está e o que vem depois — o rodapé por situação faz o pedido.
  const headlineText = ctx.sawIt
    ? title
      ? `"${title}" is saved in your library — private, and the MP4 is one click away.`
      : 'Your video is saved in your library — private, and the MP4 is one click away.'
    : title
      ? `"${title}" is done rendering and waiting for you.`
      : 'Your video is done rendering and waiting for you.'
  const headlineHtml = ctx.sawIt
    ? title
      ? `<strong>&ldquo;${safeTitle}&rdquo;</strong> is saved in your library &mdash; private, and the MP4 is one click away.`
      : '<strong>Your video is saved in your library</strong> &mdash; private, and the MP4 is one click away.'
    : title
      ? `<strong>&ldquo;${safeTitle}&rdquo;</strong> is done rendering and waiting for you.`
      : '<strong>Your video is done rendering</strong> and waiting for you.'
  const closingText = ctx.sawIt
    ? 'Everything you generate stays in your library. Ready for the next one? usekineo.com/studio'
    : 'It only took a few minutes to render, so if you closed the tab, no harm done. Everything you generate stays in your library.'
  const closingHtml = ctx.sawIt
    ? `Everything you generate stays in your library. Ready for the next one? <a href="${lifecycleUrl('/studio', 'video_ready_next')}" style="color:#2997ff;">usekineo.com/studio</a>`
    : 'It only took a few minutes to render, so if you closed the tab, no harm done. Everything you generate stays in your library.'

  // ═══ KINEO-PACOTE-DE-PUBLICACAO-2026-09-06 ═══════════════════════════════
  // O filme so vira anuncio se a pessoa PUBLICAR, e hoje ela baixa o MP4 e
  // fica sozinha com a parte chata: titulo, descricao, hashtags, comentario.
  // Este bloco entrega o pacote pronto para colar, no formato que o proprio
  // fundador usa todo dia. A linha de credito ("Made with AI at usekineo.com")
  // e visivel e editavel — e um texto sugerido, nao uma marca escondida.
  //
  // `ctx.pack` nulo e o caminho NORMAL (sem chave, modelo fora do ar, filme
  // sem tema). Nesse caso as duas variaveis sao string vazia e o e-mail sai
  // BYTE A BYTE como saia antes desta peca.
  //
  // KINEO-PACOTE-NA-ENTREGA-2026-09-07 — a marcacao saiu daqui para
  // lib/publishPackEmail.ts: o e-mail de ENTREGA (rota de status, 44x o
  // alcance deste cron) passou a mostrar o mesmo pacote, e dois templates da
  // mesma peca e a classe de erro que a casa ja pagou. Tema claro = o deste
  // e-mail; o de entrega usa o escuro. `null` => '' nos dois.
  const packText = packEmailText(ctx.pack)
  const packHtml = packEmailHtml(ctx.pack, { theme: 'light' })

  // ═══ KINEO-CONSENTIMENTO-DE-PARTILHA-2026-09-06 (#27) ════════════════════
  // Até hoje este e-mail dizia, duas vezes, "your video is private by default"
  // e parava aí: a única forma de mostrar o filme a alguém era mandar o MP4
  // por anexo. O pacote acima já escreve o anúncio da casa ("made with
  // usekineo.com") — faltava a vitrine onde pendurá-lo.
  // O link publica UM filme, o dele, com o consentimento carimbado no banco; o
  // segundo link despublica. Sem segredo no ambiente, `sharePublishHref` é
  // null e o e-mail sai byte a byte como saía antes desta peça.
  const shareHref = video.id ? publishHref(video.id, APP_URL, 'video_ready_email') : null
  const shareUndoHref = video.id ? unpublishHref(video.id, APP_URL, 'video_ready_email') : null
  const shareText = shareHref
    ? `
── SHARE IT ──
Want a link you can send to anyone (or post)? This makes a public page for this
one video, with the player on it: ${shareHref}
Changed your mind? One click puts it back to private: ${shareUndoHref}
──────────────
`
    : ''
  const shareHtml = shareHref
    ? `<div style="border:1px solid #e6e8ec;border-radius:12px;padding:16px;margin:0 0 16px;">
  <p style="margin:0 0 8px;font-weight:bold;font-size:15px;">Want a link instead of a file? 🔗</p>
  <p style="margin:0 0 14px;color:#475569;font-size:14px;">One click makes a public page for <em>this one video</em> &mdash; a real link you can text, post, or put in a bio. The page is public, so search engines can find it too. Nothing else in your library changes, and you can make it private again any time.</p>
  <p style="margin:0 0 10px;"><a href="${shareHref}" style="display:inline-block;background:#111;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:10px 22px;border-radius:10px;">Create my shareable link &rarr;</a></p>
  <p style="margin:0;font-size:12px;color:#8a8a8a;">Changed your mind? <a href="${shareUndoHref}" style="color:#8a8a8a;">Make it private again</a> &mdash; also one click.</p>
</div>`
    : ''

  // ═══ KINEO-PORTA-CHATGPT-2026-09-07 — a porta do proximo episodio ════════
  // Medido (7d, pessoas distintas): este e-mail alcanca 120; a faixa de
  // temporada do app, 2. A pagina /chatgpt (prompt da casa → roteiro colado de
  // volta → Studio preenchido) nascia sem porta nenhuma. O bloco e
  // INCONDICIONAL: sai em todo envio, para que o denominador seja o proprio
  // `video_ready_nudge_sent`. Nao muda assunto, destinatario nem cadencia.
  const chatgptUrl = lifecycleUrl('/chatgpt', CHATGPT_DOOR_CAMPAIGN)
  const chatgptText = `
── NEXT EPISODE ──
Write the next episode with ChatGPT (or Claude, or Gemini) — grab our prompt, paste the script back, and Kineo turns it into a film: ${chatgptUrl}
──────────────────
`
  const chatgptHtml = `<div style="border:1px solid #e6e8ec;border-radius:12px;padding:16px;margin:0 0 16px;">
  <p style="margin:0 0 8px;font-weight:bold;font-size:15px;">Next episode? Let ChatGPT write it ✍️</p>
  <p style="margin:0 0 14px;color:#475569;font-size:14px;">Write the next episode with ChatGPT (or Claude, or Gemini) &mdash; grab our prompt, paste the script back here, and Kineo turns it into a film.</p>
  <p style="margin:0;"><a href="${chatgptUrl}" style="display:inline-block;background:#111;color:#ffffff;text-decoration:none;font-weight:bold;font-size:14px;padding:10px 22px;border-radius:10px;">Get the prompt &rarr;</a></p>
</div>`

  // KINEO-UPSELL-FILME15-2610 — same 35 s offer as the immediate delivery email and the result screen.
  // Without a saved film id there is no offer: opening an empty checkout would lose the person's film.
  const film60 = ctx.film60 && video.id ? filmCompleteEmail({ appUrl: APP_URL, videoId: video.id }) : null
  const film60Text = film60?.text ?? ''
  const film60Html = film60?.html ?? ''

  const text = `Hey,

${headlineText}

Watch it and grab the download here: ${filmUrl}

Your video is private by default. Download the MP4 if you want to send it directly.
${film60Text}${shareText}${packText}${feedbackRowText(video.id, APP_URL, 'video_ready_email', ctx.presente)}${chatgptText}
${closingText}

Kineo Team
usekineo.com`

  const thumbHtml = video.thumb
    ? `<p style="margin:0 0 14px;"><a href="${filmUrl}"><img src="${video.thumb}" alt="Your video" width="180" style="display:block;border-radius:12px;max-width:180px;" /></a></p>`
    : ''

  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.6;max-width:480px;">
  <p style="margin:0 0 14px;">Hey,</p>
  <p style="margin:0 0 14px;">${headlineHtml}</p>
  ${thumbHtml}
  <p style="margin:0 0 24px;"><a href="${filmUrl}" style="display:inline-block;background:${film60 ? 'transparent' : '#2997ff'};color:${film60 ? '#176dbb' : '#ffffff'};border:${film60 ? '1px solid #cbd5e1' : 'none'};text-decoration:none;font-weight:bold;font-size:15px;padding:12px 26px;border-radius:10px;">${ctx.sawIt ? 'Download the MP4' : 'Watch &amp; download'} &rarr;</a></p>
  <p style="margin:0 0 14px;color:#475569;font-size:14px;">Your video is private by default. Download the MP4 if you want to send it directly.</p>
  ${film60Html}
  ${shareHtml}
  ${packHtml}
  ${feedbackRowHtml(video.id, APP_URL, 'video_ready_email', 'light', ctx.presente)}
  <!-- rodapé do #24 foi desenhado para fundo escuro (strong em #fff): cartão escuro aqui, senão o saldo some no branco -->
  <div style="background:#161618;color:#fff;padding:4px 20px 20px;border-radius:12px;margin:0 0 14px">${ctx.footer.html}</div>
  ${chatgptHtml}
  <p style="margin:0 0 14px;">${closingHtml}</p>
  <p style="margin:0 0 2px;">Kineo Team</p>
  <p style="margin:0;"><a href="https://www.usekineo.com" style="color:#2997ff;">usekineo.com</a></p>
</div>
${emailFooterHtml(userId)}`

  const subject = ctx.sawIt
    ? title
      ? `Your film "${title.length > 48 ? `${title.slice(0, 45).trimEnd()}…` : title}" is saved — MP4 inside`
      : 'Your film is saved — MP4 inside'
    : 'Your video is ready 🎬'

  return { subject, text: `${text}${emailFooterText(userId)}`, html }
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!LIFECYCLE_EMAILS_ENABLED) {
    return NextResponse.json({ paused: true, sent: 0, reason: 'lifecycle_email_gate' })
  }
  if (!RESEND_API_KEY) {
    console.error('[send-video-ready] RESEND_API_KEY not set')
    return NextResponse.json({ error: 'Email service not configured' }, { status: 500 })
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: 'Supabase service env missing' }, { status: 500 })
  }
  const admin = createAdminClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    // KINEO-LIFECYCLE-FRESH-READ-2026-08-05 — leitura de cron nunca vem de
    // cache. O reenvio triplo do send-cap-hit nasceu disso; este job lia pelo
    // mesmo caminho. Ver lib/lifecycle/freshFetch.ts.
    global: { fetch: freshFetch },
  })

  const now = Date.now()
  const newest = new Date(now - MIN_AGE_MS).toISOString()
  const oldest = new Date(now - MAX_AGE_MS).toISOString()

  // Completed videos in the 30min-24h window (small volume: dozens/day).
  const { data: readyVideos, error: videosErr } = await readAll(() => admin
    .from('videos')
    .select('id, user_id, render_id, title, topic, thumbnail_url, thumb_url, created_at, credits_used, duration, quality_mode')
    .eq('status', 'completed')
    .gte('created_at', oldest)
    .lte('created_at', newest)
    .order('created_at', { ascending: false }), { route: '/api/cron/send-video-ready', table: 'videos' })

  if (videosErr) {
    console.error('[send-video-ready] videos query error:', videosErr.message)
    return NextResponse.json({ error: videosErr.message }, { status: 500 })
  }

  // Newest ready video per user (for thumbnail/title) + earliest window start
  // (to check downloads AFTER the video existed).
  const perUser = new Map<string, ReadyVideo & { earliest: string }>()
  for (const row of readyVideos ?? []) {
    const id = row.user_id as string | null
    if (!id) continue
    // KINEO-ADS-V2-2026-09-28 — o anúncio v2 (quality_mode 'ads_v2') não é um Short: a carta genérica "seu vídeo ficou
    // pronto" (e o rodapé de anúncio de 35 s) mentiria. Filtro no JS, não .neq: .neq('quality_mode', …) no PostgREST
    // também derruba as linhas com quality_mode NULO (NULL <> x é NULL), e elas são filmes de verdade.
    if ((row as { quality_mode?: string | null }).quality_mode === 'ads_v2') continue
    const existing = perUser.get(id)
    if (!existing) {
      perUser.set(id, {
        renderId: row.render_id as string | null,
        id: (row.id as string | null) ?? null,
        title: (row.title as string | null) ?? (row.topic as string | null),
        topic: (row.topic as string | null) ?? null,
        thumb: (row.thumb_url as string | null) ?? (row.thumbnail_url as string | null),
        creditsUsed: typeof row.credits_used === 'number' ? (row.credits_used as number) : null,
        duration: typeof row.duration === 'number' ? (row.duration as number) : null,
        qualityMode: (row as { quality_mode?: string | null }).quality_mode ?? null,
        earliest: row.created_at as string,
      })
    } else if ((row.created_at as string) < existing.earliest) {
      existing.earliest = row.created_at as string
    }
  }

  if (perUser.size === 0) {
    return NextResponse.json({ sent: 0, skipped: 0, total: 0 })
  }

  // Anyone who downloaded (or CLICKED download — the manual link never emits
  // `video_downloaded`) since their oldest ready video doesn't need this
  // nudge. The same read also tells us who already SAW the ready screen and
  // who already got another "video is ready" e-mail (status route / rescue
  // cron). One query, fail-closed: an error here means no e-mail this run.
  const candidateIds = Array.from(perUser.keys())
  const { data: signals, error: dlErr } = await readAll(() => admin
    .from('events')
    .select('user_id, name, created_at, video_id:metadata->>video_id')
    .in('name', [...DOWNLOAD_EVENTS, SEEN_EVENT, ...READY_EMAIL_EVENTS])
    .in('user_id', candidateIds)
    .gte('created_at', oldest), { route: '/api/cron/send-video-ready', table: 'events' })

  if (dlErr) {
    console.error('[send-video-ready] signals query error:', dlErr.message)
    return NextResponse.json({ error: dlErr.message }, { status: 500 })
  }

  const sawIt = new Set<string>()
  let uncertainView = false
  const lastReadyEmailMs = new Map<string, number>()
  const downloadSet = new Set<string>(DOWNLOAD_EVENTS)
  const readyEmailSet = new Set<string>(READY_EMAIL_EVENTS)
  for (const row of signals ?? []) {
    const id = row.user_id as string | null
    const name = row.name as string | null
    if (!id || !name) continue
    const entry = perUser.get(id)
    if (!entry) continue
    const at = row.created_at as string
    if (downloadSet.has(name)) {
      if (at >= entry.earliest) perUser.delete(id)
      continue
    }
    if (name === SEEN_EVENT) {
      // Only the copy depends on a view. Download and notification suppression stay account-wide.
      if (row.video_id != null && (!videoIdValido(row.video_id) || !videoIdValido(entry.id))) {
        uncertainView = true
        perUser.delete(id)
        continue
      }
      if (at >= entry.earliest && (row.video_id == null || row.video_id === entry.id)) sawIt.add(id)
      continue
    }
    if (readyEmailSet.has(name)) {
      const ms = Date.parse(at)
      if (Number.isFinite(ms)) lastReadyEmailMs.set(id, Math.max(lastReadyEmailMs.get(id) ?? 0, ms))
    }
  }

  if (perUser.size === 0) {
    return NextResponse.json({ sent: 0, skipped: 0, total: 0, all_downloaded: !uncertainView })
  }

  const { data: candidates, error } = await readAll(() => admin
    .from('profiles')
    .select('id, email, video_ready_sent_at, has_paid, plan, video_credits')
    .in('id', Array.from(perUser.keys()))
    .is('video_ready_sent_at', null)
    .eq('email_opted_out', false), { route: '/api/cron/send-video-ready', table: 'profiles' })

  if (error) {
    console.error('[send-video-ready] profiles query error:', error.message)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const suppression = await loadLifecycleSuppression(
    admin,
    (candidates ?? []).map((u) => u.id as string),
  )

  const lerRegra = await regrasParaTexto(admin, (candidates ?? []).map((u) => u.id as string), now) // KINEO-CREDITO-VITRINE-2612
  let sent = 0
  let skipped = 0
  let suppressed = 0
  let deferredRecentReady = 0

  for (const u of candidates ?? []) {
    // Suppressed = another lifecycle email in the last 24h. NOT stamped — the
    // video is still in their library on the next run.
    if (suppression.isSuppressed(u.id as string)) {
      suppressed++
      continue
    }

    const email = u.email?.trim()

    // Test accounts never get lifecycle mail. Stamp so the row is never
    // reconsidered (same pattern as the other jobs).
    if (!email || isTestEmail(email)) {
      skipped++
      // Sentinela de pulo (KINEO-SKIP-STAMP-2026-08-05): nunca reconsiderada,
      // e sem calar os outros jobs de ciclo de vida por 24h.
      await admin
        .from('profiles')
        .update({ video_ready_sent_at: LIFECYCLE_SKIP_STAMP })
        .eq('id', u.id)
      continue
    }

    const video = perUser.get(u.id as string)
    if (!video) continue

    // Outro "vídeo pronto" saiu há menos de 6h (rota de status no segundo em
    // que o filme nasceu, ou o cron de resgate): ainda não é hora do 2º toque.
    // Não carimba — a janela de 24h ainda alcança nas próximas rodadas.
    const lastReady = lastReadyEmailMs.get(u.id as string)
    if (typeof lastReady === 'number' && now - lastReady < READY_EMAIL_GAP_MS) {
      deferredRecentReady++
      continue
    }

    const prof: ReadyProfileRow = { has_paid: u.has_paid as boolean | null, plan: u.plan as string | null, video_credits: u.video_credits as number | null }
    // A supressão por horário não cobre uma reserva sem recibo. Com render,
    // esta última tentativa também disputa a mesma chave da entrega imediata.
    const simple = Boolean(video.renderId) && !isSubscriberProfile(prof)
    const chave = simple && video.id ? chaveDoFilme(video.id, u.id) : null
    const notice = chave ? emailFilme2412({
      appUrl: APP_URL, videoId: video.id, title: video.title, topic: video.topic,
      frameUrl: video.thumb, depois: '', chave,
    }) : null
    if (simple && !notice) { skipped++; continue }
    const regras = regrasDe(lerRegra, u.id as string, isSubscriberProfile(prof), now) // KINEO-CREDITO-VITRINE-2612
    const footer = videoReadyFooterFromRows(prof, { title: video.title, topic: null, credits_used: video.creditsUsed, duration: video.duration }, APP_URL, numerosDoRodape({ custo: video.creditsUsed, qualidade: video.qualityMode, segundos: video.duration }, regras))
    // ═══ KINEO-PACOTE-DE-PUBLICACAO-2026-09-06 ═════════════════════════════
    // FALHA ABERTA, e isto nao e formalidade: este cron e o unico aviso de que
    // o filme ficou pronto. `garantirPacote` ja devolve null em todo caminho
    // de erro; o try/catch aqui e a segunda rede, para que nem um lancamento
    // inesperado (rede, JSON gigante) impeca alguem de receber o e-mail.
    // Custo: uma chamada de gpt-4o-mini por filme NOVO (~US$ 0,0003), gravada
    // e reusada — o segundo e-mail do mesmo filme nao paga de novo.
    let pack = null
    // KINEO-PACOTE-OBSERVAVEL-2026-09-06 — em 06/09, `publish_pack_written`
    // estava em ZERO com 42 e-mails de "filme pronto" enviados em 24h, e nao
    // havia UMA linha no banco dizendo por que. O motivo agora sobe junto.
    let motivoPack: string | null = null
    if (!simple) try {
      pack = await garantirPacote(
        admin,
        u.id as string,
        { id: video.id, title: video.title, topic: video.topic },
        // O credito da casa so entra no pacote de quem NAO assina — mesma regra
        // de `buildBrandedYouTubeDescription`. `isSubscriberProfile` e o mesmo
        // predicado que o rodape deste e-mail ja usa; nao redigitei nenhum.
        {
          isFreePlan: !isSubscriberProfile(prof),
          onFalha: (motivo) => { motivoPack = motivo },
        },
      )
    } catch (e) {
      motivoPack = 'excecao_no_cron'
      console.warn('[send-video-ready] publish pack failed:', e instanceof Error ? e.message : String(e))
    }
    // Uma linha por e-mail SEM pacote, com o nome da porta que fechou. Nao
    // bloqueia nada: `await` num insert que ja engole o proprio erro.
    if (!pack && !simple) {
      try {
        await admin.from('events').insert({
          user_id: u.id as string,
          name: 'publish_pack_unavailable',
          session_id: typeof video.id === 'string' ? video.id.slice(0, 64) : null,
          path: '/api/cron/send-video-ready',
          metadata: {
            reason: motivoPack ?? 'desconhecido',
            has_topic: Boolean(typeof video.topic === 'string' && video.topic.trim()),
            has_title: Boolean(typeof video.title === 'string' && video.title.trim()),
          },
        })
      } catch { /* observar nunca pode impedir o e-mail */ }
    }
    // KINEO-VERSAO-60S-2026-10-13 — mesma régua da tela: não pagante (has_paid=false + plano que não é assinatura) e
    // filme curto do Seedance 1.5 (quality_mode cinematic_ai, < 35 s). Não muda quem recebe nem a frequência.
    const film60 = film60UpsellEligible({ plan: prof.plan, hasPaid: prof.has_paid, quality: video.qualityMode, seconds: video.duration, delivered: true })
    const ctx: EmailContext = { sawIt: sawIt.has(u.id as string), footer, pack, film60, presente: regras.presente }
    const { subject, text, html } = notice ?? buildEmail(u.id, video, ctx)
    try {
      const post = async (key?: string) => await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          ...(key ? { 'Idempotency-Key': key } : {}),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [email],
          reply_to: 'support@usekineo.com',
          ...(notice ?? {
            subject,
            text,
            html,
            headers: unsubscribeHeaders(u.id),
          }),
        }),
      })
      const res = video.renderId ? await sendReadyOnce(admin, u.id, video.renderId, post) : await post()
      if (!res) { skipped++; continue }

      if (res.ok) {
        sent++
        await admin
          .from('profiles')
          .update({ video_ready_sent_at: new Date().toISOString() })
          .eq('id', u.id)
        // Carimbo legível: o que ESTA pessoa leu (antes só a coluna do perfil).
        try {
          await admin.from('events').insert(notice ? {
            user_id: u.id, name: 'video_ready_email_sent', path: '/api/cron/send-video-ready',
            metadata: {
              render_id: video.renderId, video_id: video.id, source_video_id: video.id,
              subscriber: false, email_version: VOLTA_EMAIL_3012, aviso_curto: VOLTA_EMAIL_3012,
              resend_id: await idDoEnvio(res), publish_pack: false, film15_full_offer: false,
            },
          } : {
            user_id: u.id,
            name: NUDGE_EVENT,
            path: '/api/cron/send-video-ready',
            metadata: {
              video_id: video.id,
              saw_ready_screen: ctx.sawIt,
              footer: footer.kind,
              // va-r5 — mesmo carimbo do e-mail de entrega: o `kind` nao separa
              // a versao COM a porta de $1 da versao sem ela.
              trial_door: footer.trialDoor,
              // sprint16h-f X — mesmo carimbo do W (status e stranded): a linha do
              // Studio Ads entrou neste e-mail? O `prof.plan` ja vinha do select.
              ads_line: footer.adsLine,
              has_paid: typeof prof.has_paid === 'boolean' ? prof.has_paid : null,
              subscriber: isSubscriberProfile(prof),
              cost: video.creditsUsed,
              credits_remaining: prof.video_credits ?? null,
              second_touch: typeof lastReady === 'number',
              // KINEO-PACOTE-DE-PUBLICACAO-2026-09-06 — o denominador da peca.
              // Sem isto, "ninguem publicou" e indistinguivel de "ninguem
              // recebeu o pacote", que foi o erro que a casa ja cometeu com a
              // porta do episodio 2 (memoria `remedio-nunca-apertado`).
              publish_pack: !!ctx.pack,
              // Retain the historic nudge field; the versioned field below identifies the current 35 s offer.
              film60_offer: !!ctx.film60,
              film15_full_offer: Boolean(ctx.film60 && video.id),
              film15_offer_version: ctx.film60 && video.id ? FILM_COMPLETE_VERSION : null,
              source_video_id: ctx.film60 ? video.id : null,
            },
          })
        } catch (e) {
          console.warn('[send-video-ready] nudge stamp failed:', e instanceof Error ? e.message : String(e))
        }
        console.log(`[send-video-ready] sent to ${email} (saw=${ctx.sawIt} footer=${notice ? 'none' : footer.kind})`)
      } else {
        console.error('[send-video-ready] resend failed', res.status)
        // not stamped — retried on the next half-hour run
      }
    } catch (err) {
      console.error(`[send-video-ready] error for ${email}:`, err)
    }
  }

  return NextResponse.json({
    sent,
    skipped,
    total: (candidates ?? []).length,
    suppressed_recent_lifecycle: suppressed,
    deferred_recent_ready_email: deferredRecentReady,
    suppression_degraded: suppression.degraded,
  })
}
