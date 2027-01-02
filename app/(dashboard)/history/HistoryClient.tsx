'use client'

import Take2 from '@/components/video/Take2'

import ReportFilm from '@/components/ReportFilm'
import { KineoBoltText } from '@/components/KineoBolt'
import FilmShelf, { FirstFilmShelf } from '@/components/library/FilmShelf'
import type { LibraryFilm } from '@/lib/growth/libraryFilmShelf'
import { depoisDePagar } from '@/lib/ui/interface/depoisDePagar'
import { UiLabel, useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
// KINEO-DOWNLOAD-OFERTA-2810 — "Remove watermark + HD" no instante do download, também na estante (/library, /history).
import { VerifiedCleanCopy } from '@/components/growth/SameFilmDownloadOffer'
import { CleanDownloadUpsellCard, DownloadUpsellCard } from '@/components/growth/DownloadUpsell'
import { useKling4PaidAvailability } from '@/components/Kling4PaidNotice'
import { cleanLibraryFilmQuality, cleanUpsellFilmCost, cleanUpsellOffer, trialCanAffordAnotherCleanFilm } from '@/lib/growth/funil2Pricing0112'
import { useCreditosDosPlanos, useRegraDaCompra, useRegraDaConta } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import {
  DOWNLOAD_UPSELL_CHECKOUT_PATH,
  DOWNLOAD_UPSELL_ONE_TIME_CHECKOUT_PATH,
  DOWNLOAD_UPSELL_VERSION,
  cleanDownloadUpsellCopy,
  decideCleanDownloadUpsell,
  decideDownloadUpsell,
  readConfirmedFreeOfferAccount,
  downloadUpsellCopy,
  libraryFilmCarriesWatermark,
  recallRebuildInputs,
  type DownloadUpsellOption,
  type DownloadUpsellSurface,
} from '@/lib/growth/downloadUpsell'
import { FavoriteButton, LibraryOrganization, libraryFormat, organizeAssets, useLibraryOrganization } from '@/components/LibraryOrganization'
import ControlIcon from '@/components/ControlIcon'
import { FilmVersionPicker, ExpandableFilmTitle, ManualCopyDialog } from '@/components/DeliveryControls'
import { downloadOutcomeMessage, filmSource, type FilmVersion } from '@/lib/ui/deliveryRefinement'
import PostFilmCreatorOffer from '@/components/PostFilmCreatorOffer'
import FilmPreviewDialog from '@/components/FilmPreviewDialog'
import { readyFilmId, rememberReadyView } from '@/lib/growth/firstFilmReadyGate1012'

// Push #323 - My Videos: show first frame via preload=metadata; no more black cards

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { LIBRARY_EDITION_CSS } from '@/components/siteNovo/libraryShellStyle'
import { trackCheckoutClick } from '@/lib/trackClick'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { EMAIL_FILME_LANDED_EVENT, EMAIL_FILME_UTM_SOURCE, EMAIL_FILME_VERSION } from '@/lib/growth/emailFilmePronto' // KINEO-EMAIL-FILME-NA-PAGINA-1111
import { trackCleanOfferAfterDownload } from '@/lib/growth/deliveryOfferAnalytics'
import { downloadVideoFile } from '@/lib/videoDownload'
import { engineLabelFor } from '@/lib/engineLabel' // KINEO-CARD-COM-MOTOR-2026-09-16
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { buildStudioSeriesReviewHref } from '@/lib/navigation/studioSeriesReview'
import { reviewVideoRetryHref } from '@/lib/navigation/reviewVideoRetry'
import { useSeriesDoorSeen } from '@/lib/seriesDoorImpressions'
import { abrirProximoEpisodio, proximoEpisodioOcupado, useProximoEpisodioEmVoo, useProximoEpisodioVisto, ROTULO_ESPERANDO } from '@/lib/proximoEpisodioCliente' // KINEO-PROXIMO-EPISODIO-0111 — "Next episode" abre o Studio com a ficha do personagem, no mesmo motor/duração
import {
  buildPublicVideoSharePath,
  buildPublishedVideoSharePath, // KINEO-LACO-VIRAL-2026-09-17
  PUBLIC_VIDEO_SHARE_VERSION,
  PUBLIC_VIDEO_SHARING_ENABLED,
  VIRAL_LOOP_VERSION,
} from '@/lib/videoShare'
import { FreeTierCopy } from '@/components/FreeTierOfferProvider'
import AffiliateMomentumCard from '@/components/AffiliateMomentumCard'
// KINEO-HISTORICO-RENDER-VIVO-2026-09-04 (#10) — o render que ainda esta no
// motor NAO tem linha em `videos` (a linha nasce no fim, no compose). Sem
// este cartao esta tela recebia a promessa do #9 ("the film saves to My
// Videos on its own") e mostrava a lista velha — ou "No videos yet".
import HistoryActiveRenderCard from '@/components/HistoryActiveRenderCard'
import {
  isAffiliateMomentumEligible,
  isHistorySubscriptionOfferEligible,
} from '@/lib/affiliateActivation'
import { resolveHistoryMilestoneMode } from '@/lib/growth/historyMilestone'
// KINEO-PRICING-V6-2026-08-19 — esta tela vendia Starter com "$9.90/month" e
// "60 credits" DIGITADOS em três lugares, e os três estavam errados no dia
// seguinte ao reprice. USD fixo aqui (o checkout re-resolve a moeda pelo IP no
// servidor), mas nunca mais um dígito à mão.
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import { monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { precoDoMes } from '@/lib/billing/precoDoMes3012'
import { MONEY_BACK_GUARANTEE, PACK_CREDITS, coercePriceRegion, formatCheckoutMoney, getTierPrice, packPriceLabel, type PriceRegion } from '@/lib/checkoutPricing'
import {
  HISTORY_REFERRAL_MISSION_VARIANT,
  historyReferralMissionCopy,
  normalizeReferralInviteUrl,
  normalizeReferralRewardCredits,
} from '@/lib/historyReferralMission'
import {
  createHistoryFirstVideoOfferDwellController,
  createHistoryFirstVideoOfferRecorder,
  HISTORY_FIRST_VIDEO_OFFER_DWELL_MS,
  HISTORY_FIRST_VIDEO_OFFER_RETRY_DELAY_MS,
  HISTORY_FIRST_VIDEO_OFFER_VISIBLE_RATIO,
  shouldDwellOnHistoryFirstVideoOffer,
} from '@/lib/growth/historyFirstVideoOfferHumanView'
import FreeRedoFilmButton from '@/components/video/FreeRedoFilmButton' // KINEO-META95-REFAZER-1910 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — "Refazer uma cena (grátis, 1×)"


interface Video {
  id: string
  video_url: string
  thumbnail_url: string | null
  topic: string | null
  youtube_description: string | null
  hashtags: string[] | null
  status: string
  quality_mode: string | null
  engine_used?: string | null
  credits_used: number | null
  refundConfirmed?: boolean
  created_at: string
  // KINEO-ENHANCE-VISIVEL-2026-08-17 (fundador: "como eu sei que virou HD?")
  enhanced_url?: string | null
  enhance_request_id?: string | null
  // KINEO-CARD-QUADRANTE-2026-09-16 — duração medida e plataforma (enquadramento) para o quadrante do card
  duration?: number | null
  platform?: string | null
  // KINEO-LACO-VIRAL-2026-09-17 — a página pública existe? (videos.published_at, carimbado só por decisão da pessoa)
  published_at?: string | null
}

// KINEO-CARD-BONITO-2026-09-16 — pedido do fundador ("melhora o botão… do jeito mais bonito possível"). Padrão das
// bibliotecas de vídeo do mercado (HeyGen, InVideo, Runway, Higgsfield, CapCut): UMA ação primária cheia e forte
// (Download), as secundárias como chip ícone-sobre-nome numa linha (HD, 4K, Share, YouTube, Title), cada uma com
// tooltip, e o motor no selo da linha de cima. Nada de ícone sem nome. Cor por semântica: azul = baixar/compartilhar,
// verde = pronto, roxo = 4K, vermelho = YouTube, cinza = privado.
// KINEO-CARD-SOFISTICADO-2026-09-16 — 2ª rodada (fundador: "botões maiores e mais sofisticados"): cards de 210 px,
// primária de 42 px com ícone SVG, chips de 38 px em duas colunas com ícone SVG + nome, vidro escuro com borda fina,
// brilho no hover (classe .kc-btn). Emoji fora: ícone é traço, não figurinha.
function chipStyle(cor: string, ativo: boolean, cursor: string = 'pointer') {
  return {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 0, minHeight: 38,
    padding: '0 8px', borderRadius: 10,
    background: ativo ? 'var(--accent-soft)' : 'var(--card2)',
    border: `1px solid ${ativo ? cor + '8c' : 'var(--border)'}`,
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.07)',
    color: 'var(--text2)', fontSize: '12px', fontWeight: 700, letterSpacing: '0.01em',
    lineHeight: 1.1, cursor, textDecoration: 'none', whiteSpace: 'nowrap' as const, overflow: 'hidden', textOverflow: 'ellipsis',
  }
}
const ICO = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
const IcoDown = () => (<svg {...ICO} width={17} height={17}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M4 21h16" /></svg>)
const IcoSpark = () => (<svg {...ICO}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></svg>)
const IcoCheck = () => (<svg {...ICO}><path d="m5 12 4.5 4.5L19 7" /></svg>)
const Ico4K = () => (<svg {...ICO} strokeWidth={1.8}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M8 9v6M6 13h4M14 9v6M17 9l-3 3 3 3" /></svg>)
const IcoLock = () => (<svg {...ICO}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>)
const IcoLink = () => (<svg {...ICO}><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>)
const IcoPlay = () => (<svg {...ICO} fill="currentColor" stroke="none"><path d="M7 4.5v15l12-7.5z" /></svg>)
const IcoList = () => (<svg {...ICO}><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></svg>)

function isWatermarkedFastAsset(video: Video): boolean {
  return video.quality_mode === 'fast' && Number(video.credits_used ?? 0) === 0
}

// KINEO-UI-DIARIO-2026-08-17 (roadmap Higgsfield, item 23) — O PESO SEGUE O
// OLHAR, NAO O PAGELOAD.
//
// Antes: os 100 cards montavam `<video preload="metadata">` de uma vez. Medido
// no DOM de producao hoje, com a conta do fundador: **100 <video>, preload
// "metadata" declarado em 100/100, poster em 0/100, 91 abaixo da dobra** — e o
// bucket `renders` guarda **1.027 arquivos de 29,4 MB em media**. Sao 91
// requisicoes de metadados a objetos de ~29 MB que ninguem vai olhar naquela
// tela. `<video>` nao tem `loading="lazy"`: quem nao gasta o byte e quem nao
// monta o elemento.
//
// NAO REPETIR O ERRO DE MEDICAO QUE ESTE COMENTARIO QUASE CONGELOU: a leitura
// de 14/08 dizia "`readyState 0` e `networkState 2` em 100/100 dois segundos
// depois do load" e concluia starvation de conexao. Refeito hoje, e falso — a
// aba estava em `visibilityState: "hidden"`, e o Chrome **congela o preload de
// midia em aba de fundo**. Prova: um `load()` explicito num card VISIVEL na
// viewport, com a aba escondida, ficou 5 s em `readyState 0` e 0 byte, enquanto
// um `fetch` com `Range` no MESMO arquivo respondeu **206 na hora**. A rede e o
// CDN estavam livres; o elemento de midia e que estava suspenso. Toda medicao
// de `<video>`/`loading="lazy"` tem que ler `document.visibilityState` antes de
// acreditar em si mesma.
//
// Depois: o <video> so MONTA quando o card entra no viewport (rootMargin 300px,
// entao ele chega pintado, nao pintando na frente da pessoa). Ate la o box e um
// gradiente da marca — nunca o preto de antes.
//
// O QUE ESTE ITEM NAO FAZ, E POR QUE: o backlog mandava usar `thumbnail_url`
// como `poster` ("o asset ja esta pago", commit #320). MEDIDO NO BANCO HOJE:
// `select count(thumbnail_url) from videos` = **0 de 1129** — a coluna existe,
// e lida em 4 telas (`/library`, `/my-videos`, `/studio`, `/generate`) e nunca
// foi gravada uma vez. Nao ha poster para pedir. Por isso o primeiro frame
// continua vindo do proprio MP4 (`preload="metadata"`), so que agora sob
// demanda. Gerar a thumbnail e trabalho de pipeline, nao de sprint de UI: fica
// registrado como dependencia no backlog.
//
// Save-Data e 2g: nao montam nada — o gradiente fica, zero byte de MP4.
// prefers-reduced-motion: o crossfade morre sozinho pelo `0.01ms !important`
// global do `globals.css` (regra `!important` de folha vence `style` inline);
// o frame continua aparecendo, so que sem transicao.
function HistoryCardFrame({ src, poster }: { src: string; poster?: string }) {
  const boxRef = useRef<HTMLDivElement | null>(null)
  const [armed, setArmed] = useState(false)
  const [painted, setPainted] = useState(false)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string }
    }
    const conn = nav.connection
    if (conn?.saveData || (conn?.effectiveType ?? '').includes('2g')) return
    // Sem IntersectionObserver (browser antigo): monta tudo, que e exatamente o
    // comportamento de antes desta mudanca — degradacao para o estado conhecido.
    if (typeof IntersectionObserver !== 'function') {
      setArmed(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        setArmed(true)
        observer.disconnect()
      },
      { rootMargin: '300px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // O src troca quando o HD (enhanced_url) fica pronto: o frame antigo sai de
  // cena ate o novo carregar, em vez de piscar o do arquivo anterior.
  useEffect(() => {
    setPainted(false)
  }, [src])

  return (
    <div
      ref={boxRef}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(155deg, #141416 0%, #1d1d1f 52%, #141416 100%)',
      }}
    >
      {poster && (
        <img
          src={poster}
          alt=""
          loading="lazy"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      )}
      {armed && (
        <video
          // `#t=0.1` NAO e enfeite: `preload="metadata"` so garante readyState 1
          // (HAVE_METADATA) pela especificacao, e em readyState 1 nao existe
          // frame decodificado para pintar — o card ficaria no gradiente para
          // sempre e o `loadeddata` nunca dispararia. O fragmento de midia
          // manda o browser buscar aquele instante, o que leva o elemento a
          // readyState 2 e faz o frame existir de verdade. E o mesmo truque que
          // o `/studio` ja roda em producao contra este mesmo storage, entao
          // nao e aposta. O fragmento nao vai para o servidor (e resolvido no
          // cliente), logo a URL requisitada continua identica.
          src={src.includes('#') ? src : `${src}#t=0.1`}
          poster={poster}
          muted
          playsInline
          preload="metadata"
          onLoadedData={() => setPainted(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            opacity: painted ? 1 : 0,
            transition: 'opacity var(--dur-base, 250ms) var(--ease-swift, cubic-bezier(.2,0,0,1))',
          }}
        />
      )}
    </div>
  )
}

function extractTitle(topic: string | null, compact = true): string {
  if (!topic) return 'Untitled Short'
  // Try HOOK line: "HOOK (0-2s): [Pexels: ...] Actual hook text"
  const hookMatch = topic.match(/HOOK[^:]*:\s*(?:\[Pexels:[^\]]*\]\s*)?(.+?)(?:\n|$)/)
  if (hookMatch) {
    const t = hookMatch[1].replace(/\[Pexels:[^\]]*\]/g, '').trim()
    return compact && t.length > 90 ? t.slice(0, 87) + '…' : t
  }
  // Fallback: first non-header line, stripping any [Pexels: ...] tags
  // KINEO-TITULO-DA-HISTORIA-2026-09-16 — pedido do fundador (16/09): "os nomes estão todos iguais". Todo pedido do Studio
  // começa com a instrução ("Create a 60-second fictional cinematic short in English.") e o card a usava como título.
  // A instrução, os cabeçalhos ("Story:") e as regras ("Tell these events…", "Keep the same…", "Use…", "Show…", "Add…",
  // "Finish…") não são título: o título é a primeira frase da HISTÓRIA.
  const INSTRUCAO_RE = /^(?:create|make|write|generate|produce|craft)\b.*\b(?:second|short|video|film|reel|clip)s?\b/i
  const REGRA_RE = /^(?:story|script|roteiro|história|historia)\s*:?\s*$|^(?:tell these|tell the|keep the same|keep her|keep his|use |show |add |finish |present |clearly |only the|the protagonist is|make the|do not|don't)/i
  const lines = topic.split('\n').map((l) => {
    return l.trim().replace(/\[Pexels:[^\]]*\]/gi, '').trim()
  }).filter(
    (l) => l.length > 15 && !l.startsWith('YouTube Short') && !l.startsWith('HOOK') && !l.startsWith('MICRO') && !INSTRUCAO_RE.test(l) && !REGRA_RE.test(l)
  )
  if (lines[0]) return compact ? lines[0].slice(0, 90) : lines[0]
  return 'Untitled Short'
}

function formatDate(dateStr: string, referenceTime: number) {
  const d = new Date(dateStr)
  const diff = referenceTime - d.getTime()
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

// PUSH #92 — recovery surfaces. /history now receives every status (not just
// 'completed'), so every row needs a distinct, honest card treatment instead
// of silently vanishing. Statuses confirmed against the live `videos` table
// (Supabase project cqqukkvjjrguayiyjvhh): 'completed' (564 rows), 'failed'
// (3 rows), 'cancelled' (1 row). The app's own GenerationStatus type
// (lib/generations.ts) also defines 'processing' as the in-flight state, and
// generate-video/active + generate-video/cancel both read/write it live, so
// it's treated as a real status here even though no row currently shows it.
// 'pending' / 'rendering' aren't used by this pipeline today but are handled
// defensively since other pipelines in this codebase (avatar/cinematic) use
// them for analogous in-flight states. Any other/unrecognized status falls
// back to the processing treatment (never crashes), and is promoted to the
// timeout treatment once it's old enough that it almost certainly died
// silently server-side.
const PROCESSING_STATUSES = new Set(['processing', 'pending', 'rendering'])
const FAILED_STATUSES = new Set(['failed', 'error', 'cancelled'])
const STALE_PROCESSING_MS = 30 * 60 * 1000 // display-only guard; never mutates the row

type VideoState = 'completed' | 'processing' | 'failed' | 'timeout'

function classifyVideoState(video: Video, referenceTime: number): VideoState {
  const status = (video.status ?? '').toLowerCase().trim()
  if (status === 'completed') return 'completed'
  if (FAILED_STATUSES.has(status)) return 'failed'
  const ageMs = referenceTime - new Date(video.created_at).getTime()
  if (ageMs > STALE_PROCESSING_MS) return 'timeout'
  return 'processing'
}

function formatStarted(dateStr: string, referenceTime: number): string {
  const minutes = Math.floor((referenceTime - new Date(dateStr).getTime()) / 60000)
  if (minutes < 1) return 'Started just now'
  if (minutes < 60) return `Started ${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Started ${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  return `Started ${days} day${days === 1 ? '' : 's'} ago`
}

// GenerateClient reads `?prompt=` (falling back to the legacy `?topic=`) to
// prefill the composer — see app/(dashboard)/generate/GenerateClient.tsx,
// which does `searchParams.get('prompt') ?? searchParams.get('topic')` and
// caps the stored prompt at 1000 chars.
function tryAgainHref(video: Video): string { return reviewVideoRetryHref(video.topic, { quality: video.quality_mode, durationSeconds: video.duration ?? null }) } // KINEO-ENTRADA-SEEDANCE15 (B9): o motor e a duração do filme original

interface Props {
  cleanReceipts?: Record<string, string>
  shelf?: LibraryFilm[]
  embedded?: boolean
  videos: Video[]
  snapshotTime: number
  creatorTrialEligible?: boolean
  // true quando o select da page falhou — a lista vazia NAO significa "sem videos".
  loadError?: boolean
  actor?: string
}

// Push #421 — per-video YouTube summary (title + description + hashtags),
// generated on demand by /api/video-summary and cached in the videos row.
interface VideoSummary {
  title: string | null
  description: string
  hashtags: string[]
}

export default function MyVideosClient({ videos: initialVideos, snapshotTime, loadError = false, creatorTrialEligible = false, embedded = false, shelf, actor, cleanReceipts = {} }: Props) {
  const regraDaConta = useRegraDaConta(), regraDaCompra = useRegraDaCompra(), TIER_CREDITS = useCreditosDosPlanos() // KINEO-CREDITO-POR-SEGUNDO-2612
  const metade = useMetadeDeJaneiro() // janeiro de 2027: o 1º mês que o botão do plano cobra
  const starterPrice = precoDoMes('starter', metade)
  const ui = useUiCopy()
  // The server and first browser render must use the same clock and calendar.
  // Refresh display-only age after hydration; never change a stored job status.
  const [displayTime, setDisplayTime] = useState(snapshotTime)
  useEffect(() => { setDisplayTime(Date.now()) }, [])
  // sprint-retencao #15 — as duas portas desta tela (`history_milestone` e
  // `history_video_card`) somam 57 cliques em 30 dias e NUNCA tiveram uma
  // impressao. So telemetria: nada aqui muda o que a tela mostra.
  const { registrarPorta } = useSeriesDoorSeen()
  const [videos] = useState(initialVideos)
  // PUSH #92 — `videos` now holds every status. Anything that assumes a
  // finished, playable asset (the share spotlight, the "N Shorts complete"
  // milestone copy, the repeat-creator upsell gate) must key off completed
  // rows only, or it'll try to share/caption a video that doesn't exist yet.
  const completedVideos = videos.filter((v) => v.status === 'completed')
  useProximoEpisodioVisto(embedded ? 'library_card' : 'history_card', completedVideos.length) // KINEO-PROXIMO-EPISODIO-0111 — next_episode_shown, 1× por tela
  const proximoEpisodioEmVoo = useProximoEpisodioEmVoo() // KINEO-PROXIMO-EPISODIO-0111 (revisão) — cartões desativados e "Writing the next episode…" no filme em espera
  const [expanded, setExpanded] = useState<string | null>(null)
  const [errors, setErrors] = useState<Set<string>>(new Set())
  // Push #421 — summary panel state
  const [summaries, setSummaries] = useState<Record<string, VideoSummary>>({})
  const [summaryLoading, setSummaryLoading] = useState<string | null>(null)
  const [summaryErrors, setSummaryErrors] = useState<Record<string, string>>({})
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  // Push #098 — open a video in the big player overlay (the large view the
  // user expects when clicking a card), and a proper blob download that works
  // from My Videos any time — not just once on the result page.
  const [lightbox, setLightbox] = useState<string | null>(null)
  const previewPlayed = useRef<string | null>(null)
  // KINEO-EMAIL-FILME-NA-PAGINA-1111 — /history?v=<id> (o botão do e-mail "filme pronto", via /api/email/filme-pronto)
  // abre aquele filme no player, tocando, e mede o degrau "viu" do e-mail. Só id da PRÓPRIA lista (a leitura é da conta);
  // id de outro ou filme não pronto: a lista abre como sempre. O ?v= sai da barra para não reabrir num recarregar.
  useEffect(() => {
    let params: URLSearchParams
    try { params = new URLSearchParams(window.location.search) } catch { return }
    const id = params.get('v')
    if (!id) return
    const film = initialVideos.find((x) => x.id === id)
    const opened = Boolean(film && film.status === 'completed' && film.video_url)
    if (opened) {
      setLightbox(id)
      try { document.getElementById(`v-${id}`)?.scrollIntoView({ block: 'center' }) } catch { /* sem rolagem: o player já abriu */ }
    }
    if (params.get('utm_source') === EMAIL_FILME_UTM_SOURCE) {
      void trackEvent(EMAIL_FILME_LANDED_EVENT, { video_id: id, found: Boolean(film), opened, status: film?.status ?? null, version: EMAIL_FILME_VERSION })
    }
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('v')
      window.history.replaceState(window.history.state, '', url.toString())
    } catch { /* barra intacta: recarregar só reabre o mesmo filme */ }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- uma vez, na chegada
  // sprint-ui #9 (29-30/08) — busca por titulo/tema. O fundador tem 327 videos
  // e achar um era rolagem infinita; cliente com 20+ sofre igual. Client-side.
  const [query, setQuery] = useState('')
  const organization = useLibraryOrganization(videos,actor)
  const [format, setFormat] = useState('all')
  const visibleVideos = useMemo(() => {
    const q = query.trim().toLowerCase()
    const matching = videos.filter(v => (!q || `${extractTitle(v.topic)} ${v.topic ?? ''}`.toLowerCase().includes(q)) && (format === 'all' || libraryFormat(v.platform) === format))
    return organizeAssets(matching, organization.favorites, organization.favoritesOnly, organization.sort, v => extractTitle(v.topic))
  }, [videos, query, format, organization.favorites, organization.favoritesOnly, organization.sort])
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [fileVersions, setFileVersions] = useState<Record<string, FilmVersion>>({})
  const [fileResolutions, setFileResolutions] = useState<Record<string, string>>({})
  const [downloadNotes, setDownloadNotes] = useState<Record<string, string>>({})
  const [manualCopy, setManualCopy] = useState<string | null>(null)
  // KINEO-ENHANCE-2026-08-17 — pos-producao Topaz por video (10cr): status e
  // URL final por id. 'processing' vira polling de 6s ate done/failed.
  const [enhStatus, setEnhStatus] = useState<Record<string, 'processing' | 'done' | 'failed'>>({})
  const [enhUrls, setEnhUrls] = useState<Record<string, string>>({})
  // KINEO-CHECKOUT-TRIAGE-2026-07-25 — the Starter upsell was a bare
  // window.location.href: no latch (repeat taps = repeat Stripe sessions), no
  // pending state and no error if the redirect never landed.
  const checkout = useCheckoutLaunch('history_starter_upgrade')
  // KINEO-DOWNLOAD-OFERTA-2810 — conta que não paga (lida de /api/credits; null = não lida → sem oferta), o filme cujo
  // download acabou de ser apertado (e onde), e os que a pessoa fechou.
  const interfaceLanguage = useInterfaceLanguage()
  const receipt = depoisDePagar(useInterfaceLanguage('avisos'))
  const downloadUpsellCheckout = useCheckoutLaunch('library_download_upsell')
  const [accountNonPaying, setAccountNonPaying] = useState<boolean | null>(null)
  const [cleanOfferAccount, setCleanOfferAccount] = useState<ReturnType<typeof readConfirmedFreeOfferAccount>>(null)
  const [cleanOfferQuote, setCleanOfferQuote] = useState<{ currency: SettlementCurrency; region: PriceRegion } | null>(null)
  const [downloadUpsellOpen, setDownloadUpsellOpen] = useState<Record<string, DownloadUpsellSurface>>({})
  const [downloadUpsellDismissed, setDownloadUpsellDismissed] = useState<Record<string, true>>({})
  // #459 — share the public /v/[id] page (native share on mobile, copy on desktop)
  const [sharedId, setSharedId] = useState<string | null>(null)
  // KINEO-LACO-VIRAL-2026-09-17 — publicar/despublicar a página do filme AQUI (antes: só pelo link assinado do e-mail).
  // A verdade inicial vem de videos.published_at; o clique fala com POST /api/video/visibility (dono logado, CAS).
  const [visibility, setVisibility] = useState<Record<string, 'published' | 'private'>>({})
  const [visibilityPending, setVisibilityPending] = useState<string | null>(null)
  const isPublished = (video: Video): boolean => (visibility[video.id] ?? (video.published_at ? 'published' : 'private')) === 'published'
  async function handleVisibility(video: Video, action: 'publish' | 'unpublish') {
    if (visibilityPending) return
    setVisibilityPending(video.id)
    trackEvent(action === 'publish' ? 'video_page_publish_clicked' : 'video_page_unpublish_clicked', { video_id: video.id, where: 'my_videos', version: VIRAL_LOOP_VERSION })
    try {
      const res = await fetch('/api/video/visibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: video.id, action, source: 'my_videos' }),
      })
      if (!res.ok) throw new Error(String(res.status))
      setVisibility((v) => ({ ...v, [video.id]: action === 'publish' ? 'published' : 'private' }))
      trackEvent(action === 'publish' ? 'video_page_published' : 'video_page_unpublished', { video_id: video.id, where: 'my_videos', version: VIRAL_LOOP_VERSION })
      showToast(action === 'publish' ? 'Public page is live — copy the link to share it.' : 'Public page removed. The link now shows nothing.')
    } catch {
      showToast(action === 'publish' ? 'Could not publish. Nothing changed.' : 'Could not unpublish. The page is still up — try again.')
    } finally {
      setVisibilityPending(null)
    }
  }
  const [referralCode, setReferralCode] = useState<string | null>(null)
  const [referralRewardCredits, setReferralRewardCredits] = useState<number | null>(null)
  const [referralInviteUrl, setReferralInviteUrl] = useState<string | null>(null)
  const [referralInviteCopied, setReferralInviteCopied] = useState(false)
  // Mount secondary integrations on first expansion and keep them mounted.
  // Closing native details hides them without re-emitting mount impressions.
  const [sharingOptionsOpen, setSharingOptionsOpen] = useState(false)
  const sharePromptRef = useRef<HTMLElement | null>(null)
  const sharePromptTrackedKeyRef = useRef<string | null>(null)
  const referralMissionRef = useRef<HTMLElement | null>(null)
  const referralMissionTrackedRef = useRef(false)
  // Commercial truth: the current MP4 is always downloadable. For free users
  // that asset carries the Kineo watermark; payment unlocks a clean export.
  // Fail open so a plan lookup problem never hides an owned file.
  const [cleanExportLocked, setCleanExportLocked] = useState<boolean | null>(null)
  const [subscriptionOfferEligible, setSubscriptionOfferEligible] = useState<boolean | null>(null)
  const [affiliateMomentumEligible, setAffiliateMomentumEligible] = useState(false)
  const subscriptionOfferTracked = useRef(false)
  const firstVideoOfferCtaRef = useRef<HTMLButtonElement | null>(null)
  const firstVideoOfferHumanViewStopRef = useRef<(() => void) | null>(null)
  const latestVideo = completedVideos[0] ?? null
  const cleanOfferVideo = embedded && cleanOfferAccount
    ? completedVideos.find(video => video.video_url && cleanLibraryFilmQuality(video.engine_used, video.quality_mode))
    : null
  const cleanOfferQuality = cleanOfferVideo ? cleanLibraryFilmQuality(cleanOfferVideo.engine_used, cleanOfferVideo.quality_mode) : null
  const cleanOfferKling4 = useKling4PaidAvailability(cleanOfferQuality === 'cinematic_hollywood')
  const cleanOfferInput = cleanOfferQuality ? {
    quality: cleanOfferQuality, seconds: cleanOfferVideo?.duration ?? null, kling4PaidLive: cleanOfferKling4?.paidLive ?? null,
  } : null
  const cleanOffer = cleanOfferInput ? cleanUpsellOffer({ ...cleanOfferInput, regra: regraDaCompra }) : null
  const cleanLibraryOffer = cleanOfferVideo && cleanOffer && cleanOfferInput && cleanOfferAccount
    ? decideCleanDownloadUpsell({
        trigger: 'library',
        downloadClicked: false, hasWatermark: false, confirmedFree: true, hasPaid: false,
        trialActive: cleanOfferAccount.trialActive,
        trialCanAffordAnother: trialCanAffordAnotherCleanFilm(cleanOfferAccount.balance,
          cleanOfferVideo.credits_used && cleanOfferVideo.credits_used > 0 ? cleanOfferVideo.credits_used : cleanUpsellFilmCost({ ...cleanOfferInput, regra: regraDaConta })),
        fullVersionOffer: false,
        dismissed: downloadUpsellDismissed[cleanOfferVideo.id] === true,
      }).visible : false
  useEffect(() => {
    if (!cleanLibraryOffer) return
    let requestVersion = 0
    function refreshQuote() {
      const version = ++requestVersion
      setCleanOfferQuote(null)
      void fetch('/api/library/offer-currency', { cache: 'no-store' })
        .then(response => response.ok ? response.json() : null)
        .then(geo => {
          const currency = geo?.settlement_currency
          if (version === requestVersion && (currency === 'usd' || currency === 'brl')) {
            setCleanOfferQuote({ currency, region: coercePriceRegion(geo.region) })
          }
        })
        .catch(() => {})
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) refreshQuote()
    }
    refreshQuote()
    window.addEventListener('pageshow', onPageShow)
    return () => {
      requestVersion++
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [cleanLibraryOffer])
  useEffect(() => {
    let cancelled = false
    fetch('/api/credits', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return
        if (embedded) setCleanOfferAccount(readConfirmedFreeOfferAccount(d))
        const balance = Math.max(0, Number(d.credits ?? 0))
        // KINEO-TRIAL-BLOCKERS-2026-08-07 — trial ativo tem export limpo (o
        // servidor deixou de marcar os renders do trial). Sem este termo a
        // biblioteca continuaria vendendo "desbloqueie o export limpo" para
        // quem já baixa limpo — e o selo "⬇ WM" apareceria em vídeo sem marca.
        // /api/credits já devolve `trialActive` (isTrialActive server-side);
        // com a flag OFF ele é sempre false e nada muda.
        const cleanAccess =
          d.isStarter === true || d.isCreator === true || d.isStudio === true ||
          d.trialActive === true ||
          (d.hasPaid === true && balance > 0)
        setCleanExportLocked(!cleanAccess)
        // KINEO-DOWNLOAD-OFERTA-2810 — "não paga" é o contrário de prova de pagamento, não o `cleanAccess` acima (que
        // ainda trata trial como limpo; desde 07/09 o Seedance do trial sai marcado).
        setAccountNonPaying(d.hasPaid !== true && d.isStarter !== true && d.isCreator !== true && d.isStudio !== true)
        setSubscriptionOfferEligible(isHistorySubscriptionOfferEligible({
          completedVideoCount: completedVideos.length,
          isStarter: d.isStarter === true,
          isCreator: d.isCreator === true,
          isStudio: d.isStudio === true,
        }))
        // Affiliate activation belongs after proven value and a real payment,
        // never while the subscription decision is still the primary job.
        setAffiliateMomentumEligible(isAffiliateMomentumEligible({
          completedVideoCount: completedVideos.length,
          isStarter: d.isStarter === true,
          isCreator: d.isCreator === true,
          isStudio: d.isStudio === true,
        }))
      })
      .catch(() => {/* fail open */})
    if (latestVideo) {
      fetch('/api/referral', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (cancelled) return
          const code = typeof d?.code === 'string' ? d.code.trim() : ''
          const rewardCredits = normalizeReferralRewardCredits(d?.rewardCredits)
          const inviteUrl = normalizeReferralInviteUrl(d?.url, code)
          if (inviteUrl && rewardCredits !== null) {
            setReferralCode(code)
            setReferralRewardCredits(rewardCredits)
            setReferralInviteUrl(inviteUrl)
          }
        })
        .catch(() => {/* keep the existing private notice if referral is unavailable */})
    }
    return () => { cancelled = true }
  }, [])

  // PUSH #29 — expose the latest finished asset as a distribution action to
  // every returning creator, including the existing back-catalogue. Count the
  // prompt only when the spotlight actually enters the viewport.
  useEffect(() => {
    if (!PUBLIC_VIDEO_SHARING_ENABLED) return
    const element = sharePromptRef.current
    const key = latestVideo?.id ?? null
    if (!element || !key || sharePromptTrackedKeyRef.current === key) return

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) return
      sharePromptTrackedKeyRef.current = key
      void trackEvent('video_share_prompt_viewed', {
        version: PUBLIC_VIDEO_SHARE_VERSION,
        video_id: key,
        where: 'history_spotlight',
        referral_attached: !!referralCode,
      })
      observer.disconnect()
    }, { threshold: [0.5] })
    observer.observe(element)
    return () => observer.disconnect()
  }, [latestVideo?.id, referralCode, sharingOptionsOpen])

  // KINEO-HISTORY-REFERRAL-MISSION-2026-08-28 — public /v links are disabled
  // for privacy containment. This is a separate acquisition action: it shares
  // only the creator's root referral URL and never exposes a video id or asset.
  useEffect(() => {
    if (
      PUBLIC_VIDEO_SHARING_ENABLED || referralMissionTrackedRef.current ||
      !latestVideo || !referralInviteUrl || referralRewardCredits === null
    ) return
    const element = referralMissionRef.current
    if (!element) return

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) return
      referralMissionTrackedRef.current = true
      void trackEvent('video_share_prompt_viewed', {
        version: PUBLIC_VIDEO_SHARE_VERSION,
        variant: HISTORY_REFERRAL_MISSION_VARIANT,
        where: 'history_private_referral',
        referral_attached: true,
        incentive_available: true,
        incentive_credits_each: referralRewardCredits,
      })
      observer.disconnect()
    }, { threshold: [0.5] })
    observer.observe(element)
    return () => observer.disconnect()
  }, [latestVideo, referralInviteUrl, referralRewardCredits, sharingOptionsOpen])

  useEffect(() => {
    if (subscriptionOfferTracked.current || subscriptionOfferEligible !== true || completedVideos.length < 1) return
    // Keep a separately named technical denominator. It proves the eligible
    // CTA rendered; the human-view event below proves the person actually had
    // a visible, actionable decision surface. Counting people by event name
    // separates eligibility/rendering from position and attention.
    if (completedVideos.length === 1) {
      if (!firstVideoOfferCtaRef.current) return
      subscriptionOfferTracked.current = true
      void trackClosedEvent('history_first_video_offer_rendered', {
        version: 'history_first_video_rendered_v1',
        surface: 'history_milestone',
        placement: 'secondary',
        actor_unit: 'authenticated_user',
        event_unit: 'first_completed_video_offer_rendered',
        completed_video_count: 1,
      })
      return
    }
    subscriptionOfferTracked.current = true
    void trackEvent('history_repeat_offer_viewed', {
      version: 'push28_repeat_creator',
      completed_video_count: completedVideos.length,
    })
  }, [completedVideos.length, subscriptionOfferEligible])

  // The old first-video viewed event fired as soon as eligibility resolved,
  // even when the secondary CTA was below the fold. V2 measures the decision
  // surface itself: >=50% visible for one continuous second, visible tab,
  // actionable button, once per first completed video in this tab. The marker
  // only closes after /api/events confirms storage; a confirmed reject gets
  // one bounded retry.
  useEffect(() => {
    if (
      subscriptionOfferEligible !== true
      || completedVideos.length !== 1
      || !latestVideo?.id
      || checkout.pending !== null
      || lightbox !== null
      || typeof IntersectionObserver === 'undefined'
    ) return
    const target = firstVideoOfferCtaRef.current
    if (!target) return
    const lockManager = navigator.locks
    if (!lockManager) return

    let storage: Storage | null = null
    try {
      storage = window.sessionStorage
    } catch {
      // Without a reliable session marker, fail closed instead of inflating it.
    }
    if (!storage) return

    const recorder = createHistoryFirstVideoOfferRecorder({
      videoKey: latestVideo.id,
      storage,
      withExclusiveClaim: async (claimName, task) => await lockManager.request(claimName, task),
      transport: (eventName, metadata) => trackClosedEvent(eventName, metadata),
    })
    if (recorder.wasSettled()) return

    let isIntersecting = false
    let intersectionRatio = 0
    let observer: IntersectionObserver | null = null
    let retryTimer: number | null = null
    let retryUsed = false
    let stopped = false

    const qualifies = () => shouldDwellOnHistoryFirstVideoOffer({
      eligible:
        subscriptionOfferEligible === true
        && completedVideos.length === 1
        && lightbox === null,
      ctaActionable: !target.disabled,
      isIntersecting,
      intersectionRatio,
      documentVisible: document.visibilityState === 'visible',
    })
    let dwell: ReturnType<typeof createHistoryFirstVideoOfferDwellController> | null = null
    const clearRetry = () => {
      if (retryTimer !== null) window.clearTimeout(retryTimer)
      retryTimer = null
    }
    const handleVisibility = () => {
      dwell?.update({ documentVisible: document.visibilityState === 'visible' })
    }
    const stop = () => {
      if (stopped) return
      stopped = true
      dwell?.stop()
      clearRetry()
      observer?.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      if (firstVideoOfferHumanViewStopRef.current === stop) {
        firstVideoOfferHumanViewStopRef.current = null
      }
    }

    dwell = createHistoryFirstVideoOfferDwellController({
      dwellMs: HISTORY_FIRST_VIDEO_OFFER_DWELL_MS,
      setTimer: (callback, delayMs) => window.setTimeout(callback, delayMs),
      clearTimer: (timerId) => window.clearTimeout(timerId),
      onDwell: () => {
        if (!qualifies()) return
        void recorder.recordOnce().then((result) => {
          if (stopped || !dwell?.canContinue()) return
          if (result === 'not_stored' && !retryUsed) {
            retryUsed = true
            retryTimer = window.setTimeout(() => {
              retryTimer = null
              dwell?.rearm()
            }, HISTORY_FIRST_VIDEO_OFFER_RETRY_DELAY_MS)
            return
          }
          stop()
        })
      },
    })

    observer = new IntersectionObserver((entries) => {
      const entry = entries[0]
      isIntersecting = Boolean(entry?.isIntersecting)
      intersectionRatio = entry?.intersectionRatio ?? 0
      dwell?.update({
        ctaActionable: !target.disabled,
        isIntersecting,
        intersectionRatio,
      })
    }, { threshold: [HISTORY_FIRST_VIDEO_OFFER_VISIBLE_RATIO] })

    dwell.update({
      eligible: true,
      ctaActionable: !target.disabled,
      documentVisible: document.visibilityState === 'visible',
    })
    firstVideoOfferHumanViewStopRef.current = stop
    observer.observe(target)
    document.addEventListener('visibilitychange', handleVisibility)

    return () => stop()
  }, [checkout.pending, completedVideos.length, latestVideo?.id, lightbox, subscriptionOfferEligible])

  function handleStarterCheckout(source: 'history_first_video_offer' | 'history_repeat_offer' | 'history_lightbox' = 'history_lightbox') {
    const started = checkout.launch(source, '/api/stripe/checkout?tier=starter&intro=1', {
      tier: 'starter',
      intro: true,
      pricing_surface: source,
    })
    if (!started) return
    if (source === 'history_first_video_offer') firstVideoOfferHumanViewStopRef.current?.()
    const firstVideo = source === 'history_first_video_offer'
    void trackEvent(firstVideo ? 'history_first_video_offer_clicked' : 'history_repeat_offer_clicked', {
      version: firstVideo ? 'growth_first_video_recovery_2026_08_27' : 'push28_repeat_creator',
      source,
      completed_video_count: completedVideos.length,
    })
    trackCheckoutClick('starter')
  }

  // Push #098 — blob download with a real filename (the video's title). The
  // native <a download> / the player's ⋮ "download" menu both ignore the
  // attribute on cross-origin CDN URLs and save the raw UUID file, so we fetch
  // the bytes and name them ourselves. controlsList="nodownload" hides the ⋮
  // download path so users always get the correctly-named file.
  // KINEO-DOWNLOAD-TRUTH-2026-08-04 — passa a usar lib/videoDownload, a única
  // implementação de download do produto. O que muda: o clique agora é contado
  // (`video_download_clicked`), a falha do blob deixa de ser muda e o fallback
  // deixa de ser mudo (a ENTREGA continua idêntica à de produção).
  // KINEO-DOWNLOAD-OFERTA-2810 — a oferta do instante do download, por filme. "Este filme limpo" só quando os insumos
  // da remontagem daquele vídeo estão neste navegador (a tela do filme os guarda); senão a promessa é dos próximos.
  function downloadUpsellVisible(video: Video): boolean {
    return decideDownloadUpsell({
      downloadClicked: Boolean(downloadUpsellOpen[video.id]),
      hasWatermark: libraryFilmCarriesWatermark({ qualityMode: video.quality_mode, accountNonPaying }),
      hasPaid: accountNonPaying === null ? null : !accountNonPaying,
      unlocking: false,
      dismissed: Boolean(downloadUpsellDismissed[video.id]),
    }).visible
  }
  function rebuildInputsFor(videoId: string): Record<string, unknown> | null {
    try { return recallRebuildInputs(window.localStorage, videoId) } catch { return null }
  }
  // KINEO-AVULSO-GARANTIA-2810 — `option`: o plano (como antes) ou o passe avulso (?pack=starter&return=wm, o MESMO SKU
  // do "Just this video" da tela do filme). Os dois usam o mesmo handoff `kineo_wm_unlock` e voltam pelo mesmo
  // /generate?wm_unlock=1 — o compose/unlock aceita os dois. A chave do lançador separa qual botão está esperando.
  function handleDownloadUpsellBuy(video: Video, surface: DownloadUpsellSurface, option: DownloadUpsellOption = 'plan') {
    const inputs = rebuildInputsFor(video.id)
    // Mesmo handoff do handleRemoveWatermark da tela do filme. Sem insumos, limpa um handoff velho de OUTRO filme
    // para a volta não remontar o filme errado (sem insumos o unlock só confirma o plano: render_id null).
    try {
      if (inputs) window.localStorage.setItem('kineo_wm_unlock', JSON.stringify(inputs))
      else window.localStorage.removeItem('kineo_wm_unlock')
    } catch { /* storage bloqueado: o plano ativa do mesmo jeito */ }
    const started = option === 'one_time'
      ? downloadUpsellCheckout.launch(`${surface}:one_time`, DOWNLOAD_UPSELL_ONE_TIME_CHECKOUT_PATH, {
          pack: 'starter',
          return_to: 'watermark_unlock',
          pricing_surface: surface,
        })
      : downloadUpsellCheckout.launch(surface, DOWNLOAD_UPSELL_CHECKOUT_PATH, {
          tier: 'starter',
          intro: true,
          return_to: 'watermark_unlock',
          pricing_surface: surface,
        })
    if (!started) return
    void trackEvent('download_upsell_clicked', {
      version: DOWNLOAD_UPSELL_VERSION,
      surface,
      option,
      video_id: video.id,
      this_film: Boolean(inputs),
      quality_mode: video.quality_mode ?? null,
    })
    trackCheckoutClick('starter')
  }
  function renderDownloadUpsell(video: Video, surface: DownloadUpsellSurface) {
    if (downloadUpsellOpen[video.id] !== surface || !downloadUpsellVisible(video)) return null
    const thisFilm = Boolean(rebuildInputsFor(video.id))
    const card = (
      <DownloadUpsellCard
        copy={downloadUpsellCopy({ priceLabel: null, monthlyCredits: TIER_CREDITS.starter, thisFilm, lang: interfaceLanguage, oneTimePriceLabel: packPriceLabel(), oneTimeCredits: PACK_CREDITS.starter })}
        surface={surface}
        videoId={video.id}
        thisFilm={thisFilm}
        pending={downloadUpsellCheckout.pending !== null}
        pendingOption={downloadUpsellCheckout.pending?.endsWith(':one_time') ? 'one_time' : downloadUpsellCheckout.pending ? 'plan' : null}
        error={downloadUpsellCheckout.error}
        onBuy={() => handleDownloadUpsellBuy(video, surface, 'plan')}
        onBuyOneTime={() => handleDownloadUpsellBuy(video, surface, 'one_time')}
        onDismiss={() => setDownloadUpsellDismissed(prev => ({ ...prev, [video.id]: true }))}
        extra={{ quality_mode: video.quality_mode ?? null }}
        lang={interfaceLanguage}
      />
    )
    return thisFilm ? <VerifiedCleanCopy actor={actor} film={video.id}>{card}</VerifiedCleanCopy> : card
  }

  // KINEO-DOWNLOAD-OFERTA-2810 — o instante: abre a oferta ao lado do botão apertado e entrega o arquivo pelo
  // handleDownload de sempre, intocado (mesmo caminho, mesma mensagem, mesmo evento).
  function handleDownloadWithUpsell(video: Video, surface: DownloadUpsellSurface) {
    if (video.video_url && !downloadingId && cleanLibraryOffer && cleanOfferVideo?.id === video.id) {
      trackCleanOfferAfterDownload(video.id, surface, { quality_mode: cleanOfferQuality, films: cleanOffer?.films ?? null })
    }
    if (video.video_url && !downloadingId && libraryFilmCarriesWatermark({ qualityMode: video.quality_mode, accountNonPaying })) {
      setDownloadUpsellOpen(prev => ({ ...prev, [video.id]: surface }))
    }
    void handleDownload(video)
  }

  async function handleDownload(video: Video) {
    if (!video.video_url || downloadingId) return
    setDownloadingId(video.id)
    setDownloadNotes(prev => ({ ...prev, [video.id]: '' }))
    const safeTitle = extractTitle(video.topic)
      .replace(/[\\/:*?"<>|]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 80)
    const filename = safeTitle && safeTitle !== 'Untitled_Short'
      ? `${safeTitle}.mp4`
      : `shortsforge-${video.id.slice(0, 8)}.mp4`
    try {
      let clean: string | undefined
      let waiting = ''
      const receipt = cleanReceipts[video.id]
      if (receipt) {
        const response = await fetch('/api/compose/clean-copy', {
          method: 'POST', cache: 'no-store', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session_id: receipt }),
        })
        const result = await response.json()
        if (response.status === 200 && result.video_id === video.id && result.url) clean = result.url
        else if (response.status === 202) waiting = result.delayed
          ? "Your film without the watermark is taking longer than usual. We'll email you as soon as it's ready."
          : 'Preparing your film without the watermark, about a minute'
        else throw Error('Clean copy unavailable')
      }
      const outcome = await downloadVideoFile({
        url: clean ?? filmSource(video.video_url, enhUrls[video.id], fileVersions[video.id])!,
        filename,
        exportType: !clean && isWatermarkedFastAsset(video) ? 'watermarked' : 'clean',
        surface: 'history',
        videoId: video.id,
      })
      const message = waiting || ui(downloadOutcomeMessage(outcome))
      setDownloadNotes(prev => ({ ...prev, [video.id]: message }))
      if (waiting || outcome === 'blob') showToast(message)
    } catch {
      setDownloadNotes(prev => ({ ...prev, [video.id]: ui('Download could not be confirmed. Please try again.') }))
    } finally {
      setDownloadingId(null)
    }
  }

  // KINEO-ENHANCE-VISIVEL-2026-08-17 (fundador: "cliquei no HD mas como sei
  // que virou?"): o estado agora NASCE do banco — video ja enhanced chega
  // 'done' com selo, video com job em andamento chega 'processing' e retoma
  // o polling sozinho, mesmo depois de refresh/fechar a aba.
  useEffect(() => {
    const done: Record<string, string> = {}
    const status: Record<string, 'processing' | 'done' | 'failed'> = {}
    const pending: string[] = []
    for (const v of videos) {
      if (v.enhanced_url) {
        done[v.id] = v.enhanced_url
        status[v.id] = 'done'
      } else if (v.enhance_request_id) {
        status[v.id] = 'processing'
        pending.push(v.id)
      }
    }
    if (Object.keys(status).length) {
      setEnhUrls((m) => ({ ...done, ...m }))
      setEnhStatus((m) => ({ ...status, ...m }))
    }
    pending.forEach((id) => {
      const poll = async () => {
        try {
          const r = await fetch(`/api/enhance?videoId=${id}`)
          const d = await r.json()
          if (d.status === 'done' && d.url) {
            setEnhUrls((m) => ({ ...m, [id]: d.url }))
            setEnhStatus((m) => ({ ...m, [id]: 'done' }))
            return
          }
          if (d.status === 'failed') {
            setEnhStatus((m) => ({ ...m, [id]: 'failed' }))
            return
          }
          setTimeout(poll, 7000)
        } catch {
          setTimeout(poll, 9000)
        }
      }
      poll()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // KINEO-ENHANCE-2026-08-17 — dispara o Topaz e faz polling ate o resultado.
  async function handleEnhance(video: Video, quality: 'hd' | '4k' = 'hd') {
    const cur = enhStatus[video.id]
    if (cur === 'processing') return
      if (cur === 'done' && enhUrls[video.id]) {
        try {
          const outcome = await downloadVideoFile({
            url: enhUrls[video.id],
            filename: `kineo-enhanced-${video.id.slice(0, 8)}.mp4`,
            exportType: 'clean',
            surface: 'history',
            videoId: video.id,
          })
          const message = ui(downloadOutcomeMessage(outcome))
          setDownloadNotes(prev => ({ ...prev, [video.id]: message }))
          if (outcome === 'blob') showToast(message)
        } catch {
          setDownloadNotes(prev => ({ ...prev, [video.id]: ui('Download could not be confirmed. Please try again.') }))
        }
      return
    }
    setEnhStatus((m) => ({ ...m, [video.id]: 'processing' }))
    try {
      const res = await fetch('/api/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: video.id, quality: quality === '4k' ? '4k' : undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error ?? 'Enhance failed.')
      if (data.status === 'done' && data.url) {
        setEnhUrls((m) => ({ ...m, [video.id]: data.url }))
        setEnhStatus((m) => ({ ...m, [video.id]: 'done' }))
        showToast('✨ Enhanced — click HD to download')
        return
      }
      const poll = async () => {
        try {
          const r = await fetch(`/api/enhance?videoId=${video.id}`)
          const d = await r.json()
          if (d.status === 'done' && d.url) {
            setEnhUrls((m) => ({ ...m, [video.id]: d.url }))
            setEnhStatus((m) => ({ ...m, [video.id]: 'done' }))
            showToast('✨ Enhanced — click HD to download')
            return
          }
          if (d.status === 'failed') {
            setEnhStatus((m) => ({ ...m, [video.id]: 'failed' }))
            showToast(d.error ?? receipt.unknown)
            return
          }
          setTimeout(poll, 6000)
        } catch {
          setTimeout(poll, 8000)
        }
      }
      setTimeout(poll, 8000)
    } catch (e) {
      setEnhStatus((m) => ({ ...m, [video.id]: 'failed' }))
      showToast(e instanceof Error ? e.message : 'Enhance failed.')
    }
  }

  function publicSharePath(video: Video): string | null {
    // KINEO-LACO-VIRAL-2026-09-17 — página publicada pela pessoa: o caminho existe de verdade.
    if (isPublished(video)) return buildPublishedVideoSharePath(video.id, referralCode)
    return buildPublicVideoSharePath(video.id, referralCode)
  }

  function publicShareUrl(video: Video): string | null {
    const path = publicSharePath(video)
    return path ? new URL(path, window.location.origin).toString() : null
  }

  // #459/#464/#PUSH29 — share the public video page by COPYING the link. WhatsApp only
  // renders the rich preview reliably when a link is PASTED (the native share
  // sheet doesn't trigger it), so we copy + the user pastes. Each shared link is
  // a landing that brings a new (pre-warmed) visitor.
  async function handleShare(video: Video, where: 'history' | 'history_spotlight' = 'history') {
    const url = publicShareUrl(video)
    if (!url) return
    const metadata = {
      version: PUBLIC_VIDEO_SHARE_VERSION,
      video_id: video.id,
      where,
      channel: 'copy_link',
      referral_attached: !!referralCode,
    }
    trackEvent('video_share_clicked', metadata)
    let copied = false
    try {
      await navigator.clipboard.writeText(url)
      copied = true
    } catch {
      // clipboard blocked (rare) — show the link so it can be copied manually
      try { window.prompt('Copy this link:', url) } catch {}
    }
    setSharedId(video.id)
    setTimeout(() => setSharedId((cur) => (cur === video.id ? null : cur)), 1800)
    trackEvent(copied ? 'video_shared' : 'video_share_manual_copy_shown', {
      ...metadata,
      method: copied ? 'clipboard' : 'manual_prompt',
    })
  }

  function handleShareChannel(video: Video, channel: 'whatsapp' | 'x') {
    const url = publicShareUrl(video)
    if (!url) return
    const metadata = {
      version: PUBLIC_VIDEO_SHARE_VERSION,
      video_id: video.id,
      where: 'history_spotlight',
      channel,
      referral_attached: !!referralCode,
    }
    void trackEvent('video_share_clicked', metadata)
    const destination = channel === 'whatsapp'
      // KINEO-SHARE-PEDE-IMITACAO-2026-08-17 — par do GenerateClient: mesma
      // troca de "peça um veredito" para "mostre o mecanismo". Ver o comentário
      // longo lá; os dois textos têm de andar juntos ou a medição mistura duas
      // mensagens diferentes no mesmo evento.
      ? `https://wa.me/?text=${encodeURIComponent(`I made this Short with AI — no camera, no editing. Watch it: ${url}`)}`
      : `https://twitter.com/intent/tweet?text=${encodeURIComponent('I made this Short with Kineo. Watch it here:')}&url=${encodeURIComponent(url)}`
    window.open(destination, '_blank', 'noopener,noreferrer')
    void trackEvent('video_share_channel_opened', metadata)
  }

  function historyReferralMetadata(channel: 'whatsapp' | 'copy_link') {
    return {
      version: PUBLIC_VIDEO_SHARE_VERSION,
      variant: HISTORY_REFERRAL_MISSION_VARIANT,
      where: 'history_private_referral',
      channel,
      referral_attached: true,
      incentive_available: true,
      incentive_credits_each: referralRewardCredits,
    }
  }

  async function handleReferralInviteCopy() {
    if (!referralInviteUrl || referralRewardCredits === null) return
    const metadata = historyReferralMetadata('copy_link')
    void trackEvent('video_share_clicked', metadata)
    let copied = false
    try {
      await navigator.clipboard.writeText(referralInviteUrl)
      copied = true
    } catch {
      try { window.prompt('Copy your Kineo invite link:', referralInviteUrl) } catch {}
    }
    setReferralInviteCopied(true)
    setTimeout(() => setReferralInviteCopied(false), 1800)
    void trackEvent(copied ? 'video_shared' : 'video_share_manual_copy_shown', {
      ...metadata,
      method: copied ? 'clipboard' : 'manual_prompt',
    })
  }

  function handleReferralInviteWhatsApp() {
    if (!referralInviteUrl || referralRewardCredits === null) return
    const metadata = historyReferralMetadata('whatsapp')
    const copy = historyReferralMissionCopy(referralRewardCredits)
    void trackEvent('video_share_clicked', metadata)
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${copy.whatsappMessage} ${referralInviteUrl}`)}`,
      '_blank',
      'noopener,noreferrer',
    )
    void trackEvent('video_share_channel_opened', metadata)
  }

  // Push #421 — open (or fetch, then open) the YouTube summary panel.
  // 1st click on an old video calls /api/video-summary (GPT generates and the
  // row caches it); every later click — this session or any future one — is
  // served from state or straight from the videos row. Zero pipeline changes.
  async function handleSummary(video: Video) {
    if (expanded === video.id) {
      setExpanded(null)
      return
    }
    if (summaries[video.id]) {
      setExpanded(video.id)
      return
    }
    // Row already has cached metadata (generated on a previous visit) —
    // no network call needed.
    if (video.youtube_description && video.hashtags && video.hashtags.length > 0) {
      setSummaries((prev) => ({
        ...prev,
        [video.id]: {
          title: extractTitle(video.topic),
          description: video.youtube_description as string,
          hashtags: video.hashtags as string[],
        },
      }))
      setExpanded(video.id)
      return
    }
    setSummaryLoading(video.id)
    setSummaryErrors((prev) => {
      const next = { ...prev }
      delete next[video.id]
      return next
    })
    try {
      const res = await fetch('/api/video-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: video.id }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Failed to generate summary')
      setSummaries((prev) => ({
        ...prev,
        [video.id]: {
          title: typeof data.title === 'string' ? data.title : extractTitle(video.topic),
          description: String(data.description ?? ''),
          hashtags: Array.isArray(data.hashtags) ? data.hashtags : [],
        },
      }))
      setExpanded(video.id)
    } catch (err) {
      setSummaryErrors((prev) => ({
        ...prev,
        [video.id]: err instanceof Error ? err.message : 'Failed to generate summary',
      }))
    } finally {
      setSummaryLoading(null)
    }
  }

  async function copyToClipboard(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(k => k === key ? null : k), 1600)
      showToast(ui('Copied to clipboard'))
    } catch {
      setManualCopy(text)
    }
  }

  // KINEO-HIGGSFIELD-20D dia 9 (13/08) — microconfirmacao: download e copy
  // agora respondem com um toast slide-in com check, em vez de silencio (o
  // botao ja mudava, mas o olho esta no video, nao no botao). Um por vez,
  // some sozinho em 2.2s. Rollback: remover showToast + o JSX do fim.
  const [toast, setToast] = useState<string | null>(null)
  const historyReferralCopy = referralRewardCredits === null
    ? null
    : historyReferralMissionCopy(referralRewardCredits)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  function showToast(msg: string) {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast(msg)
    toastTimer.current = setTimeout(() => setToast(null), 2200)
  }

  /* ── Read-failure state (KINEO-SPRINT-UI4-2026-08-29) ──
     Licao do incidente JWT-skew (28/08): ESTA tela mostrou "No videos yet" ao
     fundador com 327 videos intactos. Falha de leitura tem cara de erro. */
  const siteNovoActive = useSiteNovoActive()
  if (loadError && videos.length === 0) {
    return (
      <div className={siteNovoActive ? 'px-4 sm:px-6 py-7 edition-palette edition-library' : 'px-4 sm:px-6 py-7'}>
        {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + LIBRARY_EDITION_CSS }} />}
        <div role="alert" className="rounded-2xl p-8 sm:p-12 text-center mx-auto" style={{ maxWidth: 560, marginTop: 40, background: 'rgba(251,191,36,.06)', border: '1px solid rgba(251,191,36,.35)' }}>
          <div className="text-4xl mb-3">⚠️</div>
          <h2 className="text-xl font-black mb-2" style={{ color: '#fbbf24' }}><UiLabel>We couldn’t load your videos right now</UiLabel></h2>
          <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}><UiLabel>
            Your videos and credits are safe — this is a temporary read hiccup, not a lost library.
          </UiLabel></p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-black text-white"
            style={{ background: '#2997ff', boxShadow: '0 6px 28px rgba(41,151,255,.4)', border: 'none', cursor: 'pointer' }}
          ><UiLabel>
            ↻ Try again
          </UiLabel></button>
        </div>
      </div>
    )
  }

  /* ── Empty state ── */
  if (videos.length === 0) {
    if (shelf && !shelf.length) return <HistoryActiveRenderCard><FirstFilmShelf /></HistoryActiveRenderCard>
    return (
      <div className={siteNovoActive ? 'px-4 sm:px-6 py-7 edition-palette edition-library' : 'px-4 sm:px-6 py-7'}>
        {siteNovoActive && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + LIBRARY_EDITION_CSS }} />}
        {!embedded && <header className="mb-7">
          <div
            className="font-black uppercase tracking-[.18em] mb-2 flex items-center gap-2"
            style={{ fontSize: '12px', color: '#2997ff' }}
          >
            <span style={{ display: 'inline-block', width: 18, height: 1, background: '#2997ff', verticalAlign: 'middle' }} /><UiLabel>
            Videos
            </UiLabel><span style={{ display: 'inline-block', width: 18, height: 1, background: '#2997ff', verticalAlign: 'middle' }} />
          </div>
          <h1
            className="font-black tracking-tight"
            style={{ fontSize: 'clamp(1.55rem, 4vw, 2rem)', color: 'var(--text)', lineHeight: 1.1 }}
          ><UiLabel>Library</UiLabel>
          </h1>
        </header>}
        {/* #10 — a tela vazia e onde a promessa do #9 doia mais: quem chega
            aqui com o PRIMEIRO filme ainda no motor lia "No videos yet". */}
        <HistoryActiveRenderCard>
        {/* KINEO-HIGGSFIELD-20D dia 16 (13/08) — empty state com identidade:
            sai o fundo navy legado + emoji, entra a superficie padrao
            (#131316) e uma ilustracao no traco da marca (tres molduras 9:16
            em cascata, play azul na frente). Acabamento e o que acontece nos
            cantos vazios. */}
        <div
          className="rounded-2xl p-10 sm:p-16 text-center"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
        >
          <svg width="120" height="96" viewBox="0 0 120 96" fill="none" aria-hidden="true" style={{ display: 'block', margin: '0 auto 18px' }}>
            <rect x="14" y="14" width="38" height="66" rx="8" stroke="rgba(255,255,255,.14)" strokeWidth="1.5" transform="rotate(-6 33 47)" />
            <rect x="38" y="8" width="40" height="70" rx="8" stroke="rgba(255,255,255,.24)" strokeWidth="1.5" transform="rotate(-2 58 43)" />
            <rect x="64" y="6" width="42" height="74" rx="9" fill="rgba(41,151,255,.07)" stroke="rgba(41,151,255,.55)" strokeWidth="1.5" />
            <circle cx="85" cy="43" r="13" fill="rgba(41,151,255,.16)" stroke="#2997ff" strokeWidth="1.5" />
            <path d="M81.5 37.5v11l9-5.5z" fill="#2997ff" />
            <rect x="70" y="64" width="30" height="4" rx="2" fill="rgba(255,255,255,.16)" />
            <rect x="70" y="71" width="20" height="4" rx="2" fill="rgba(255,255,255,.09)" />
          </svg>
          <h2 className="text-xl font-black mb-2" style={{ color: 'var(--text)' }}>{embedded ? <UiLabel>No films yet</UiLabel> : <UiLabel>No videos yet</UiLabel>}</h2>
          <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}><UiLabel>
            Generate your first AI Short and it’ll appear here automatically.
          </UiLabel></p>
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-black text-white"
            style={{ background: '#2997ff', textDecoration: 'none', boxShadow: '0 6px 28px rgba(41,151,255,.4)' }}
          ><UiLabel>
            ⚡ Generate Video
          </UiLabel></Link>
        </div>
        </HistoryActiveRenderCard>
      </div>
    )
  }

  const totalCredits = videos.reduce((a, v) => a + (v.credits_used ?? 1), 0)
  // RETENTION-P0-2026-07-15 — the biggest activation leak is immediately after
  // the first completed render. Turn that otherwise generic library visit into
  // a concrete episode-two action while the user's original topic is available.
  // autoanalyze keeps the next step short but still lets the user review before
  // rendering; this never spends credits or starts a render by itself.
  const firstVideoTitle = extractTitle(completedVideos[0]?.topic ?? null)
  const followUpHref = firstVideoTitle === 'Untitled Short'
    ? '/studio'
    : buildStudioSeriesReviewHref(firstVideoTitle, 'history_milestone')
  const showSubscriptionOffer = subscriptionOfferEligible === true && completedVideos.length >= 1
  const firstVideoSubscriptionRecovery = showSubscriptionOffer && completedVideos.length === 1
  const milestoneMode = resolveHistoryMilestoneMode({
    completedVideoCount: completedVideos.length,
    subscriptionOfferEligible: showSubscriptionOffer,
  })
  const subscriptionIsPrimary = milestoneMode === 'subscription_primary'
  const episodeIsPrimary = milestoneMode === 'episode_primary' || milestoneMode === 'episode_only'

  /* ── Main ── */
  return (
    <div className={siteNovoActive ? `${embedded ? 'library-video-gallery' : 'px-4 md:px-6 py-7 pb-28'} edition-palette edition-library` : (embedded ? 'library-video-gallery' : 'px-4 md:px-6 py-7 pb-28')}>
      {siteNovoActive && !embedded && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + LIBRARY_EDITION_CSS }} />}
      {shelf && shelf.length > 0 && <FilmShelf films={shelf} watch={setLightbox} download={film => handleDownloadWithUpsell(film,'library_card')} />}
      {/* Header */}
      {!embedded && <div className="mb-6 flex items-end justify-between gap-4 flex-wrap" data-legacy-block="hist">
        <div>
          <div
            className="font-black uppercase tracking-[.18em] mb-2 flex items-center gap-2"
            style={{ fontSize: '12px', color: '#2997ff' }}
          >
            <span style={{ display: 'inline-block', width: 18, height: 1, background: '#2997ff', verticalAlign: 'middle' }} /><UiLabel>
            Videos
            </UiLabel><span style={{ display: 'inline-block', width: 18, height: 1, background: '#2997ff', verticalAlign: 'middle' }} />
          </div>
          <h1
            className="font-black tracking-tight"
            style={{ fontSize: 'clamp(1.55rem, 4vw, 2rem)', color: 'var(--text)', lineHeight: 1.1 }}
          ><UiLabel>Library</UiLabel>
          </h1>
        </div>
        <Link
          href="/studio"
          className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-black text-white flex-shrink-0"
          style={{ background: '#2997ff', textDecoration: 'none', boxShadow: '0 4px 18px rgba(41,151,255,.35)' }}
        ><UiLabel>
          ⚡ New Video
        </UiLabel></Link>
      </div>}
      {/* #10 — antes de qualquer oferta: "o meu filme esta vivo?". Mesma
          ordem do KINEO-ESPERA-VENDE-2026-08-21 na tela de espera: entrega
          primeiro, oferta depois. */}
      <HistoryActiveRenderCard />

      {/* One completed video keeps episode two primary. Once a free creator has
          completed 2+ videos, repeat value is proven: make the honest recurring
          offer primary while preserving episode creation as a secondary path.
          Existing files are never presented as retroactively watermark-free. */}
      {!embedded && completedVideos.length >= 1 && (
        <section
          aria-label={subscriptionIsPrimary
            ? 'Continue creating with Starter'
            : completedVideos.length === 1
              ? 'Create your second Short'
              : 'Create your next episode'}
          className="rounded-2xl p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          style={{
            background: subscriptionIsPrimary
              ? 'linear-gradient(135deg, rgba(41,151,255,.15), rgba(41,151,255,.05))'
              : 'linear-gradient(135deg, rgba(41,151,255,.14), rgba(41,151,255,.04))',
            border: subscriptionIsPrimary
              ? '1px solid rgba(41,151,255,.45)'
              : '1px solid rgba(41,151,255,.42)',
            boxShadow: '0 10px 32px rgba(41,151,255,.10)',
          }} data-legacy-block="primeiro"
        >
          <div style={{ minWidth: 0 }}>
            <div
              className="font-black uppercase tracking-[.16em] mb-1.5"
              style={{ fontSize: '12px', color: '#5cb3ff' }}
            >
              {milestoneMode === 'episode_primary'
                ? 'First Short complete · build momentum'
                : subscriptionIsPrimary
                  ? `${completedVideos.length} Shorts complete · repeat creator`
                : completedVideos.length === 1
                  ? 'First Short complete'
                  : 'Keep your show moving'}
            </div>
            <h2 className="font-black tracking-tight mb-1.5" style={{ color: 'var(--text)', fontSize: '1.05rem' }}>
              {milestoneMode === 'episode_primary'
                ? 'Turn your first Short into episode 2'
                : subscriptionIsPrimary
                  ? 'Publish your next Short without the Kineo watermark'
                : completedVideos.length === 1
                  ? 'Turn it into episode 2'
                  : 'Create the next episode'}
            </h2>
            <p className="text-[12px] leading-relaxed" style={{ color: 'var(--muted2)', margin: 0, maxWidth: 620 }}>
              {subscriptionIsPrimary
                ? `Starter includes ${TIER_CREDITS.starter} credits each month and clean exports for new videos. ${starterPrice.label}/month. Cancel anytime.`
                : 'Continue from your latest Short with a fresh hook, new facts and a new payoff. Review the brief and settings before rendering.'}
            </p>
            {milestoneMode === 'episode_primary' ? (
              <p className="text-[12px] leading-relaxed mt-2" style={{ color: 'var(--muted)', marginBottom: 0 }}><UiLabel>
                Prefer clean exports now? Starter includes </UiLabel>{TIER_CREDITS.starter}<UiLabel> credits each month for </UiLabel>{starterPrice.label}<UiLabel>/month. Cancel anytime.
              </UiLabel></p>
            ) : subscriptionIsPrimary ? (
              <p className="text-[12px] leading-relaxed mt-2" style={{ color: 'var(--muted)', marginBottom: 0 }}><UiLabel>
                Your existing files stay available. Starter applies to new exports after checkout.
              </UiLabel></p>
            ) : cleanExportLocked === true ? (
              <p className="text-[12px] leading-relaxed mt-2" style={{ color: '#5cb3ff', marginBottom: 0 }}>
                <FreeTierCopy legacy="Fast includes up to 3 watermarked previews per 24 hours. Download and share them free; Starter unlocks clean watermark-free exports." on="Free accounts include 1 watermarked Fast video per month. Download and share it free; Starter unlocks clean watermark-free exports." />
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 w-full sm:w-auto flex-shrink-0">
            {episodeIsPrimary && (
              <Link
                href={followUpHref}
                prefetch={false}
                ref={registrarPorta({
                  source: 'history_milestone',
                  video_id: completedVideos[0]?.id ?? null,
                  completed_video_count: completedVideos.length,
                })}
                onClick={() => {
                  void trackEvent('series_continue_clicked', {
                    source: 'history_milestone',
                    video_id: completedVideos[0]?.id ?? null,
                    completed_video_count: completedVideos.length,
                  })
                }}
                className="flex items-center justify-center rounded-xl px-5 py-3 text-sm font-black text-white"
                style={{
                  background: 'linear-gradient(135deg, #2997ff, #1d6fe0)',
                  border: '1px solid transparent',
                  textDecoration: 'none',
                  boxShadow: '0 6px 22px rgba(41,151,255,.30)',
                }}
              >
                {completedVideos.length === 1 ? 'Build Episode 2 →' : 'Build Next Episode →'}
              </Link>
            )}
            {showSubscriptionOffer && (
              <button
                ref={firstVideoSubscriptionRecovery ? firstVideoOfferCtaRef : undefined}
                type="button"
                onClick={() => handleStarterCheckout(firstVideoSubscriptionRecovery ? 'history_first_video_offer' : 'history_repeat_offer')}
                disabled={checkout.pending !== null}
                className="flex items-center justify-center rounded-xl px-5 py-3 text-sm font-black text-white"
                style={{
                  background: subscriptionIsPrimary ? '#2997ff' : 'rgba(255,255,255,.08)',
                  border: subscriptionIsPrimary ? 'none' : '1px solid rgba(255,255,255,.14)',
                  cursor: checkout.pending ? 'wait' : 'pointer',
                  opacity: checkout.pending ? 0.7 : 1,
                  boxShadow: subscriptionIsPrimary ? '0 6px 22px rgba(41,151,255,.30)' : 'none',
                }}
              >
                {checkout.pending === (firstVideoSubscriptionRecovery ? 'history_first_video_offer' : 'history_repeat_offer')
                  ? 'Loading…'
                  : subscriptionIsPrimary
                    ? `Continue with Starter · ${starterPrice.today} →`
                    : `See Starter · ${starterPrice.label}/month`}
              </button>
            )}
            {showSubscriptionOffer && checkout.error && (
              <p role="alert" className="text-[12px] font-semibold" style={{ color: '#ff6b6b' }}>
                {checkout.error}
              </p>
            )}
            {subscriptionIsPrimary && (
              <Link
                href={followUpHref}
                prefetch={false}
                ref={registrarPorta({
                  source: 'history_milestone',
                  video_id: completedVideos[0]?.id ?? null,
                  completed_video_count: completedVideos.length,
                })}
                onClick={() => {
                  void trackEvent('series_continue_clicked', {
                    source: 'history_milestone',
                    video_id: completedVideos[0]?.id ?? null,
                    completed_video_count: completedVideos.length,
                  })
                }}
                className="flex items-center justify-center rounded-xl px-5 py-3 text-sm font-black text-white"
                style={{
                  background: 'rgba(255,255,255,.08)',
                  border: '1px solid rgba(255,255,255,.14)',
                  textDecoration: 'none',
                  boxShadow: 'none',
                }}
              ><UiLabel>
                Build Next Episode First
              </UiLabel></Link>
            )}
          </div>
        </section>
      )}


      {/* Stats */}
      {!embedded && <div
        className="inline-flex items-center gap-px mb-6 rounded-2xl overflow-hidden"
        style={{ background: 'var(--card)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {[
          { val: String(videos.length), label: 'Videos' },
          { val: String(totalCredits), label: 'Credits Used' },
        ].map((s, i) => (
          <div
            key={s.label}
            className="flex flex-col items-center px-5 py-2.5"
            style={{ borderLeft: i > 0 ? '1px solid rgba(255,255,255,0.06)' : 'none' }}
          >
            <span
              className="font-black text-lg leading-none"
              style={{ background: 'linear-gradient(180deg,#fff 35%,#a1a1a6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}
            >
              {s.val}
            </span>
            <span style={{ fontSize: '12px', color: 'var(--muted)', marginTop: 2 }}>{s.label}</span>
          </div>
        ))}
      </div>}
      {/* Embedded Library keeps search available for every non-empty collection. */}
      <LibraryOrganization state={organization} />
      <div className="library-format-filter" role="group" aria-label={ui('Format')}>
        <button type="button" aria-pressed={format === 'all'} onClick={() => setFormat('all')}><UiLabel>All formats</UiLabel></button>
        {Array.from(new Set(videos.map(v => libraryFormat(v.platform)).filter(Boolean))).map(p => <button key={p} type="button" aria-pressed={format === p} onClick={() => setFormat(p)}>{p}</button>)}
      </div>
      {(embedded || videos.length >= 6) && (
        <div className="mb-5" style={{ position: 'relative', maxWidth: 420 }}>
          <span aria-hidden="true" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 14, opacity: 0.55 }}><ControlIcon name="search" /></span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your videos…"
            aria-label="Search your videos by title or topic"
            className="w-full rounded-xl"
            style={{ background: 'var(--card)', border: '1px solid rgba(255,255,255,0.09)', color: 'var(--text, #f5f5f7)', fontSize: 16, padding: '11px 14px 11px 38px', outline: 'none' }}
          />
        </div>
      )}

      {(query.trim() || organization.favoritesOnly || format !== 'all') && visibleVideos.length === 0 && (
        <div className="rounded-2xl p-8 text-center" style={{ background: 'var(--card)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <p className="text-sm" style={{ color: 'var(--muted)', margin: 0 }}><UiLabel>
            No projects match these filters.
          </UiLabel></p>
          <button
            type="button"
            onClick={() => { setQuery(''); organization.setFavoritesOnly(false); setFormat('all') }}
            className="mt-4 rounded-xl px-4 py-2 text-sm font-bold"
            style={{ background: 'rgba(41,151,255,.12)', border: '1px solid rgba(41,151,255,.4)', color: '#2997ff', cursor: 'pointer' }}
          ><UiLabel>
            Reset filters
          </UiLabel></button>
        </div>
      )}

      {manualCopy !== null ? <ManualCopyDialog text={manualCopy} onClose={() => setManualCopy(null)} /> : null}

      {/* Video grid — compact 9:16 cards, 2-3 per row on mobile */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', // KINEO-CARD-SOFISTICADO: 158 → 210 px
          gap: '12px',
        }}
      >
        {visibleVideos.map((video) => {
          const title = extractTitle(video.topic)
          const isExpanded = expanded === video.id
          const state = classifyVideoState(video, displayTime)

          // PUSH #92 — processing / failed / timed-out renders get a small,
          // honest card instead of being hidden. Only 'completed' renders the
          // full card (preview, download, share, summary panel) below, since
          // that's the only state guaranteed to have a playable video_url.
          if (state !== 'completed') {
            const isProcessing = state === 'processing'
            return (
              <div
                key={video.id}
                style={{
                  background: 'var(--card)',
                  border: `1px solid ${isProcessing ? 'rgba(255,255,255,0.08)' : 'rgba(239,68,68,0.25)'}`,
                  borderRadius: 12,
                  overflow: 'hidden',
                  boxShadow: '0 2px 12px rgba(0,0,0,.3)',
                }}
              >
                <div
                  className={isProcessing ? 'shimmer-overlay' : undefined}
                  style={{
                    position: 'relative',
                    width: '100%',
                    paddingTop: '177.78%',
                    overflow: 'hidden',
                    background: isProcessing
                      ? 'var(--accent-soft)'
                      : 'rgba(239,68,68,0.06)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      padding: 16,
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ fontSize: '1.6rem' }} aria-hidden="true">
                      {isProcessing ? '⏳' : '⚠️'}
                    </span>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        color: isProcessing ? '#5cb3ff' : '#f87171',
                        lineHeight: 1.35,
                      }}
                    >
                      {isProcessing
                        ? "Still rendering — we'll email you when it's ready"
                        : <>{state === 'timeout' ? receipt.wait : video.status?.trim().toLowerCase() === 'cancelled' ? receipt.cancelled : receipt.failed}
                          <br />{video.refundConfirmed === true ? receipt.refund : <>{receipt.unknown}{' '}
                            <Link style={{ color: 'var(--text)', textDecoration: 'underline' }} href="/account">{receipt.account}</Link></>}
                        </>}
                    </span>
                  </div>
                </div>

                <div style={{ padding: '7px 8px 8px' }}>
                  <p
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--text)',
                      lineHeight: 1.3,
                      marginBottom: 5,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {title}
                  </p>

                  {isProcessing ? (
                    <span style={{ fontSize: '12px', color: 'var(--muted)' }}>
                      {formatStarted(video.created_at, displayTime)}
                    </span>
                  ) : (
                    <Link
                      href={tryAgainHref(video)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '6px 8px',
                        borderRadius: 7,
                        background: 'rgba(239,68,68,0.12)',
                        border: '1px solid rgba(239,68,68,0.32)',
                        color: '#f87171',
                        fontSize: '12px',
                        fontWeight: 800,
                        textDecoration: 'none',
                      }}
                    ><UiLabel>
                      Try again →
                    </UiLabel></Link>
                  )}
                </div>
              </div>
            )
          }

          return (
            <div
              key={video.id}
              className="library-organized-card"
              style={{
                background: 'var(--card)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 12,
                overflow: 'hidden',
                boxShadow: '0 2px 12px rgba(0,0,0,.3)',
              }}
            >
              {/* 9:16 video area */}
              <FavoriteButton id={video.id} state={organization} />
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  paddingTop: '177.78%',
                  background: '#000',
                  overflow: 'hidden',
                }}
              >
                <div style={{ position: 'absolute', inset: 0 }}>
                  {errors.has(video.id) ? (
                    <div
                      style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'var(--card)',
                        gap: 10,
                        padding: 16,
                      }}
                    >
                      <span style={{ fontSize: '1.5rem' }}>⚠️</span>
                      <span style={{ fontSize: '12px', color: '#f87171', fontWeight: 700, textAlign: 'center' }}><UiLabel>
                        Video unavailable
                      </UiLabel></span>
                      <a
                        href={video.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        style={{ fontSize: '12px', color: '#2997ff', textDecoration: 'underline' }}
                      ><UiLabel>
                        ⬇ Download
                      </UiLabel></a>
                    </div>
                  ) : (
                    <div
                      id={`v-${video.id}`}
                      onClick={() => setLightbox(video.id)}
                      style={{
                        scrollMarginTop: 80,
                        width: '100%',
                        height: '100%',
                        position: 'relative',
                        cursor: 'pointer',
                        background: '#000',
                      }}
                    >
                      {/* Video preview — first frame shown via preload="metadata".
                          KINEO-ENHANCE-VISIVEL-2026-08-17: com HD pronto, o
                          card passa a tocar a VERSAO ENHANCED + selo HD.
                          KINEO-UI-DIARIO-2026-08-17 (item 23): o <video> agora
                          monta no IntersectionObserver — ver HistoryCardFrame. */}
                      <HistoryCardFrame src={filmSource(video.video_url, enhUrls[video.id], fileVersions[video.id])!} poster={video.thumbnail_url ?? undefined} />
                      {enhStatus[video.id] === 'done' && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 8,
                            right: 8,
                            zIndex: 2,
                            fontSize: '12px',
                            fontWeight: 800,
                            letterSpacing: '0.06em',
                            padding: '2px 7px',
                            borderRadius: 99,
                            background: 'rgba(52,211,153,0.15)',
                            border: '1px solid rgba(52,211,153,0.45)',
                            color: '#34d399',
                          }}
                        ><UiLabel>
                          ✨ HD
                        </UiLabel></span>
                      )}
                      {/* Dark overlay so play button is always visible */}
                      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.3)', pointerEvents: 'none' }} />
                      {/* Play button */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          pointerEvents: 'none',
                        }}
                      >
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            background: 'rgba(41,151,255,0.18)',
                            border: '2px solid rgba(41,151,255,0.6)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 0 18px rgba(41,151,255,0.3)',
                          }}
                        >
                          <span style={{ fontSize: 15, marginLeft: 2, color: '#2997ff' }}>▶</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Info below video */}
              <div style={{ padding: '7px 8px 8px' }}>
                <ExpandableFilmTitle title={extractTitle(video.topic, false)} />

                {/* KINEO-CARD-QUADRANTE-2026-09-16 — pedido do fundador: além do motor, a qualidade e o enquadramento do render; selo do motor
                    ~10 % maior. O arquivo entregue é sempre o master 1080×1920 do Creatomate (KINEO-SEEDANCE-720-MARGEM); o enquadramento vem da
                    plataforma gravada (Shorts/TikTok/Reels = 9:16). */}
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '4px 8px', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: '12px', color: 'var(--muted)', whiteSpace: 'nowrap' }}>{formatDate(video.created_at, displayTime)}</span>
                  <span style={{ display: 'flex', gap: 4, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--muted2)', letterSpacing: '0.03em' }}>1080p</span>
                    <span style={{ fontSize: '12px', fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--muted2)', letterSpacing: '0.03em' }}>{/(shorts|tiktok|reels)/i.test(video.platform ?? '') ? '9:16' : /(youtube|landscape)/i.test(video.platform ?? '') ? '16:9' : '9:16'}</span>
                    {typeof video.duration === 'number' && video.duration > 0 && (
                      <span style={{ fontSize: '12px', fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: 'var(--muted2)', letterSpacing: '0.03em', fontVariantNumeric: 'tabular-nums' }}>{Math.round(video.duration)}s</span>
                    )}
                  </span>
                  {video.quality_mode && (
                    <span
                      style={{
                        gridColumn: '1 / -1',
                        justifySelf: 'start',
                        fontSize: '12px',
                        fontWeight: 800,
                        padding: '2px 7px',
                        borderRadius: 5,
                        background: 'rgba(41,151,255,0.12)',
                        border: '1px solid rgba(41,151,255,0.25)',
                        color: '#2997ff',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {/* KINEO-CARD-COM-MOTOR-2026-09-16 — pedido do fundador (16/09): "sempre tem que falar qual motor a pessoa usou".
                          O /library e o /my-videos já usavam engineLabelFor; o card do /history (o "Library" do menu) mostrava
                          só "✨ AI"/"⚡". Fonte única do selo: lib/engineLabel.ts. */}
                      <KineoBoltText>{engineLabelFor(video.quality_mode, video.engine_used) ?? (video.quality_mode === 'cinematic' ? '✨ AI' : '⚡')}</KineoBoltText>
                    </span>
                  )}
                </div>

                {enhUrls[video.id] ? <FilmVersionPicker value={fileVersions[video.id] ?? 'enhanced'} onChange={version => setFileVersions(prev => ({ ...prev, [video.id]: version }))} disabled={downloadingId === video.id} /> : null}
                {downloadNotes[video.id] ? <p className="delivery-note" role="status">{downloadNotes[video.id]}</p> : null}

                {/* Action buttons — KINEO-CARD-SOFISTICADO-2026-09-16 (ver chipStyle): primária cheia + chips em duas colunas */}
                <style>{'.kc-btn{transition:transform .12s ease,box-shadow .12s ease,filter .12s ease}.kc-btn:hover{transform:translateY(-1px);filter:brightness(1.14)}.kc-btn:active{transform:translateY(0);filter:brightness(.96)}.kc-primary:hover{box-shadow:0 10px 26px rgba(41,151,255,.42),inset 0 1px 0 rgba(255,255,255,.22)!important}'}</style>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
                  <button
                    className="kc-btn kc-primary"
                    onClick={() => handleDownloadWithUpsell(video, 'library_card')}
                    disabled={downloadingId === video.id}
                    title={!cleanReceipts[video.id] && isWatermarkedFastAsset(video) ? 'Download MP4 with Kineo watermark' : 'Download saved MP4'}
                    aria-label={!cleanReceipts[video.id] && isWatermarkedFastAsset(video) ? 'Download MP4 with Kineo watermark' : 'Download saved MP4'}
                    style={{
                      gridColumn: '1 / -1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      minHeight: 42, padding: '0 10px', borderRadius: 11,
                      background: 'var(--indigo)',
                      border: '1px solid var(--indigo)',
                      boxShadow: 'var(--sh-cta)',
                      color: 'var(--on-accent)', fontSize: '12px', fontWeight: 800, letterSpacing: '0.01em',
                      cursor: downloadingId === video.id ? 'wait' : 'pointer',
                    }}
                  >
                    <IcoDown />
                    <span>{downloadingId === video.id ? 'Preparing…' : !cleanReceipts[video.id] && isWatermarkedFastAsset(video) ? 'Download · watermark' : 'Download MP4'}</span>
                  </button>
                  {/* KINEO-DOWNLOAD-OFERTA-2810 — a oferta nasce colada no download apertado, largura inteira do card. */}
                  {cleanLibraryOffer && cleanOfferVideo?.id === video.id && cleanOffer && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <CleanDownloadUpsellCard
                        trigger="library"
                        copy={cleanDownloadUpsellCopy({
                          priceLabel: cleanOfferQuote
                            ? cleanOfferQuote.currency === 'brl'
                              ? formatSettlementMoney('brl', planSettlementAmountMinor(cleanOffer.tier, 'monthly', 'brl', getTierPrice(cleanOffer.tier, 'usd', cleanOfferQuote.region)))
                              : formatCheckoutMoney('usd', getTierPrice(cleanOffer.tier, 'usd', cleanOfferQuote.region))
                            : null,
                          films: cleanOffer.films, guarantee: MONEY_BACK_GUARANTEE, lang: interfaceLanguage, tier: cleanOffer.tier,
                          firstMonthLabel: !cleanOfferQuote || metade === 0 ? null : cleanOfferQuote.currency === 'brl'
                            ? formatSettlementMoney('brl', monthlyFirstMonthMinor(planSettlementAmountMinor(cleanOffer.tier, 'monthly', 'brl', getTierPrice(cleanOffer.tier, 'usd', cleanOfferQuote.region)), metade))
                            : formatCheckoutMoney('usd', monthlyFirstMonthMinor(getTierPrice(cleanOffer.tier, 'usd', cleanOfferQuote.region), metade)),
                        })}
                        surface="library_card"
                        videoId={video.id}
                        href={cleanOffer.href}
                        tier={cleanOffer.tier}
                        onDismiss={() => setDownloadUpsellDismissed(prev => ({ ...prev, [video.id]: true }))}
                      />
                    </div>
                  )}
                  {!(embedded && cleanLibraryFilmQuality(video.engine_used, video.quality_mode)) && downloadUpsellOpen[video.id] === 'library_card' && downloadUpsellVisible(video) && (
                    <div style={{ gridColumn: '1 / -1', marginTop: -4 }}>{renderDownloadUpsell(video, 'library_card')}</div>
                  )}
                  {video.status === 'completed' && <Take2 video={video.id} />}
                  {/* KINEO-ENHANCE-2026-08-17 — Topaz film polish, 10 cr */}
                  <button
                    className="kc-btn"
                    onClick={() => handleEnhance(video)}
                    disabled={enhStatus[video.id] === 'processing'}
                    title="Enhance — Topaz film polish (sharper, cleaner, film grain) · 10 credits"
                    aria-label="Enhance video · 10 credits"
                    style={chipStyle(enhStatus[video.id] === 'done' ? '#34d399' : '#5cb3ff', enhStatus[video.id] === 'done', enhStatus[video.id] === 'processing' ? 'wait' : 'pointer')}
                  >
                    <span style={{ color: enhStatus[video.id] === 'done' ? '#34d399' : '#5cb3ff', display: 'flex' }}>{enhStatus[video.id] === 'done' ? <IcoCheck /> : <IcoSpark />}</span>
                    <span>{enhStatus[video.id] === 'processing' ? 'HD…' : enhStatus[video.id] === 'done' ? 'HD ready' : 'HD · 10 cr'}</span>
                  </button>
                  {/* KINEO-4K-2026-08-18 — Export 4K (Topaz 2x) antes do 1º enhance */}
                  {!enhStatus[video.id] ? (
                    <button
                      className="kc-btn"
                      onClick={() => handleEnhance(video, '4k')}
                      title="Export in 4K — Topaz 2x upscale (2160×3840) · 40 credits"
                      aria-label="Export 4K · 40 credits"
                      style={chipStyle('#c084fc', false)}
                    >
                      <span style={{ color: '#c084fc', display: 'flex' }}><Ico4K /></span>
                      <span>4K · 40 cr</span>
                    </button>
                  ) : (
                    <span title="4K export is available before the HD polish" style={chipStyle('#6b7280', false, 'default')}>
                      <span style={{ color: '#6b7280', display: 'flex' }}><Ico4K /></span>
                      <span>4K</span>
                    </span>
                  )}

                  {/* #459 — share the public /v/[id] page.
                      KINEO-LACO-VIRAL-2026-09-17 — a página só existe depois do clique da pessoa (published_at). Publicada:
                      "Share link" + "Unpublish". Privada: "Publish page". A trava global continua false para o resto. */}
                  {(PUBLIC_VIDEO_SHARING_ENABLED || isPublished(video)) && video.status === 'completed' ? (
                    <>
                      <button
                        className="kc-btn"
                        onClick={() => handleShare(video)}
                        title="Copy the public link"
                        aria-label="Copy the public link"
                        style={chipStyle('#5cb3ff', sharedId === video.id)}
                      >
                        <span style={{ color: '#5cb3ff', display: 'flex' }}><IcoLink /></span>
                        <span>{sharedId === video.id ? 'Link copied' : 'Share link'}</span>
                      </button>
                      <button
                        className="kc-btn"
                        onClick={() => handleVisibility(video, 'unpublish')}
                        disabled={visibilityPending === video.id}
                        title="Remove the public page (the link stops working)"
                        aria-label="Unpublish the public page"
                        style={chipStyle('#9ca3af', false, visibilityPending === video.id ? 'wait' : 'pointer')}
                      >
                        <span style={{ color: '#9ca3af', display: 'flex' }}><IcoLock /></span>
                        <span>{visibilityPending === video.id ? 'Removing…' : 'Unpublish'}</span>
                      </button>
                    </>
                  ) : video.status === 'completed' ? (
                    <button
                      className="kc-btn"
                      onClick={() => handleVisibility(video, 'publish')}
                      disabled={visibilityPending === video.id}
                      title="Create a public watch page for this film (anyone with the link can watch)"
                      aria-label="Publish a public page for this film"
                      style={chipStyle('#34d399', false, visibilityPending === video.id ? 'wait' : 'pointer')}
                    >
                      <span style={{ color: '#34d399', display: 'flex' }}><IcoLink /></span>
                      <span>{visibilityPending === video.id ? 'Publishing…' : 'Publish page'}</span>
                    </button>
                  ) : (
                    <span
                      title="Only finished films can have a public page"
                      style={chipStyle('#9ca3af', false, 'default')}
                    >
                      <span style={{ color: '#9ca3af', display: 'flex' }}><IcoLock /></span>
                      <span><UiLabel>
                        Private
                      </UiLabel></span>
                    </span>
                  )}

                  <a
                    className="kc-btn"
                    href="https://studio.youtube.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open YouTube Studio to upload this Short"
                    aria-label="Open YouTube Studio"
                    style={chipStyle('#f87171', false)}
                  >
                    <span style={{ color: '#f87171', display: 'flex' }}><IcoPlay /></span>
                    <span><UiLabel>
                      YouTube
                    </UiLabel></span>
                  </a>

                  {/* Push #421 — YouTube summary (title + description + hashtags) */}
                  <button
                    className="kc-btn"
                    onClick={() => handleSummary(video)}
                    disabled={summaryLoading === video.id}
                    title="YouTube title, description & hashtags"
                    aria-label="YouTube title, description & hashtags"
                    style={{ ...chipStyle('#5cb3ff', isExpanded, summaryLoading === video.id ? 'wait' : 'pointer'), gridColumn: '1 / -1' }}
                  >
                    <span style={{ color: '#5cb3ff', display: 'flex' }}><IcoList /></span>
                    <span>{summaryLoading === video.id ? 'Writing…' : 'Title, description & hashtags'}</span>
                  </button>
                  <FreeRedoFilmButton videoId={video.id} qualityMode={video.quality_mode} createdAt={video.created_at} />{/* KINEO-META95-REFAZER-1910 — 1 refação grátis por filme (só aparece quando o servidor diz que cabe) */}
                </div>

                <Link
                  href={buildStudioSeriesReviewHref(title, 'history_video_card')}
                  prefetch={false}
                  ref={registrarPorta({
                    source: 'history_video_card',
                    video_id: video.id,
                    completed_video_count: completedVideos.length,
                  })}
                  onClick={(e) => {
                    // KINEO-PROXIMO-EPISODIO-0111 (revisão 2) — durante a espera o clique comum é ignorado (o cartão diz
                    // "Writing the next episode…") e NÃO grava series_continue_clicked; Ctrl/Cmd/meio seguem o href (nova aba).
                    if (proximoEpisodioOcupado() && !(e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) { e.preventDefault(); return }
                    void trackEvent('series_continue_clicked', {
                      source: 'history_video_card',
                      video_id: video.id,
                    })
                    // KINEO-PROXIMO-EPISODIO-0111 — o servidor escreve a ideia do episódio seguinte com a ficha (nome +
                    // espécie + aparência) e devolve o Studio no MESMO motor e duração; falhou, segue o href de sempre.
                    void abrirProximoEpisodio({ surface: embedded ? 'library_card' : 'history_card', videoId: video.id, fallbackHref: buildStudioSeriesReviewHref(title, 'history_video_card'), engine: video.quality_mode ?? null, durationSeconds: video.duration ?? null }, e)
                  }}
                  aria-disabled={proximoEpisodioEmVoo ? true : undefined}
                  aria-busy={proximoEpisodioEmVoo === video.id ? true : undefined}
                  style={{
                    cursor: proximoEpisodioEmVoo ? 'wait' : 'pointer',
                    opacity: proximoEpisodioEmVoo && proximoEpisodioEmVoo !== video.id ? 0.55 : 1,
                    marginTop: 6,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '6px 8px',
                    borderRadius: 7,
                    background: 'rgba(41,151,255,0.12)',
                    border: '1px solid rgba(41,151,255,0.32)',
                    color: '#5cb3ff',
                    fontSize: '12px',
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                ><UiLabel>
                  {proximoEpisodioEmVoo === video.id ? ROTULO_ESPERANDO : 'Next episode →'}
                </UiLabel></Link>

                {!cleanReceipts[video.id] && isWatermarkedFastAsset(video) && (
                  <p style={{ margin: '5px 0 0', color: 'var(--muted2)', fontSize: '12px', textAlign: 'center', lineHeight: 1.25 }}><UiLabel>
                    Free MP4 includes the Kineo watermark
                  </UiLabel></p>
                )}

                {/* Push #421 — summary fetch error */}
                {summaryErrors[video.id] && !isExpanded && (
                  <p style={{ marginTop: 6, fontSize: '12px', color: '#f87171', lineHeight: 1.4 }}>
                    {summaryErrors[video.id]}
                  </p>
                )}

                {/* Push #421 — expanded YouTube summary panel */}
                {isExpanded && summaries[video.id] && (() => {
                  const s = summaries[video.id]
                  const hashtagLine = s.hashtags.join(' ')
                  const copyAll = [s.title, '', s.description, '', hashtagLine]
                    .filter((part) => part !== null)
                    .join('\n')
                    .replace(/\n{3,}/g, '\n\n')
                    .trim()
                  const section = (key: string, label: string, text: string) => (
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                        <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#2997ff' }}>
                          {label}
                        </span>
                        <button
                          onClick={() => copyToClipboard(key, text)}
                          style={{
                            padding: '2px 7px',
                            borderRadius: 5,
                            background: copiedKey === key ? 'rgba(41,151,255,0.15)' : 'rgba(255,255,255,0.05)',
                            border: `1px solid ${copiedKey === key ? 'rgba(41,151,255,0.4)' : 'rgba(255,255,255,0.1)'}`,
                            color: copiedKey === key ? '#4ADE80' : 'var(--muted)',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {copiedKey === key ? '✓ Copied' : 'Copy'}
                        </button>
                      </div>
                      <p
                        style={{
                          fontSize: '12px',
                          color: 'var(--text)',
                          lineHeight: 1.45,
                          whiteSpace: 'pre-wrap',
                          maxHeight: 110,
                          overflowY: 'auto',
                          margin: 0,
                        }}
                      >
                        {text}
                      </p>
                    </div>
                  )
                  return (
                    <div
                      style={{
                        marginTop: 8,
                        padding: '9px 10px',
                        borderRadius: 8,
                        background: 'rgba(41,151,255,0.05)',
                        border: '1px solid rgba(41,151,255,0.18)',
                      }}
                    >
                      {s.title && section(`${video.id}-title`, 'Title', s.title)}
                      {section(`${video.id}-desc`, 'Description', s.description)}
                      {s.hashtags.length > 0 && section(`${video.id}-tags`, 'Hashtags', hashtagLine)}
                      <button
                        onClick={() => copyToClipboard(`${video.id}-all`, copyAll)}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          borderRadius: 7,
                          border: 'none',
                          background: copiedKey === `${video.id}-all`
                            ? '#2997ff'
                            : '#2997ff',
                          color: '#fff',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {copiedKey === `${video.id}-all` ? '✓ Copied!' : '📋 Copy All'}
                      </button>
                    </div>
                  )
                })()}
              </div>
            </div>
          )
        })}
      </div>


      {/* Secondary actions never push owned videos below promotional cards. */}
      {latestVideo && (
        <details className="mt-6 rounded-2xl border border-white/10 p-4"
          onToggle={event => { if (event.currentTarget.open) setSharingOptionsOpen(true) }}>
          <summary className="cursor-pointer text-sm font-semibold py-2">
            <UiLabel>Sharing & creator options</UiLabel>
          </summary>
          {sharingOptionsOpen && <div className="pt-4">
      {affiliateMomentumEligible ? (
        <AffiliateMomentumCard completedVideoCount={completedVideos.length} />
      ) : null}

      {latestVideo && PUBLIC_VIDEO_SHARING_ENABLED && (
        <section
          ref={sharePromptRef}
          aria-label="Share your latest Short for feedback"
          className="rounded-2xl p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          style={{
            background: 'linear-gradient(135deg, rgba(139,92,246,.14), rgba(41,151,255,.05))',
            border: '1px solid rgba(167,139,250,.42)',
            boxShadow: '0 10px 32px rgba(139,92,246,.09)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div
              className="font-black uppercase tracking-[.16em] mb-1.5"
              style={{ fontSize: '12px', color: '#c4b5fd' }}
            ><UiLabel>
              Free distribution · latest Short
            </UiLabel></div>
            <h2 className="font-black tracking-tight mb-1.5" style={{ color: 'var(--text)', fontSize: '1.05rem' }}><UiLabel>
              Send it to one person for feedback
            </UiLabel></h2>
            <p className="text-[12px] leading-relaxed" style={{ color: 'var(--muted2)', margin: 0, maxWidth: 620 }}><UiLabel>
              Copy a public watch page for your finished video. Your friend can watch it without logging in, then use “Make one like this” if the idea inspires them.
            </UiLabel></p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto flex-shrink-0">
            <button
              type="button"
              onClick={() => handleShare(latestVideo, 'history_spotlight')}
              className="flex-1 sm:flex-none rounded-xl px-5 py-3 text-sm font-black text-white"
              style={{
                minWidth: 150,
                background: 'linear-gradient(135deg, #7c3aed, #2997ff)',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 6px 22px rgba(124,58,237,.28)',
              }}
            >
              {sharedId === latestVideo.id ? '✓ Watch page copied' : 'Copy watch page →'}
            </button>
            <button
              type="button"
              onClick={() => handleShareChannel(latestVideo, 'whatsapp')}
              className="rounded-xl px-4 py-3 text-sm font-black"
              style={{
                background: 'rgba(37,211,102,.11)',
                border: '1px solid rgba(37,211,102,.38)',
                color: '#25D366',
                cursor: 'pointer',
              }}
            >
              WhatsApp
            </button>
            <a
              href={publicSharePath(latestVideo) ?? '#'}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl px-4 py-3 text-sm font-black"
              style={{
                background: 'rgba(255,255,255,.06)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                textDecoration: 'none',
              }}
            ><UiLabel>
              Preview
            </UiLabel></a>
          </div>
        </section>
      )}

      {latestVideo && !PUBLIC_VIDEO_SHARING_ENABLED && historyReferralCopy && referralInviteUrl ? (
        <section
          ref={referralMissionRef}
          aria-label="Invite one creator while keeping your video private"
          className="rounded-2xl p-5 sm:p-6 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          style={{
            background: 'linear-gradient(135deg, rgba(37,211,102,.15), rgba(41,151,255,.08))',
            border: '1px solid rgba(37,211,102,.46)',
            boxShadow: '0 10px 32px rgba(37,211,102,.10)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div className="font-black uppercase tracking-[.16em] mb-1.5" style={{ fontSize: '12px', color: '#5cb3ff' }}>
              {historyReferralCopy.eyebrow}
            </div>
            <h2 className="font-black tracking-tight mb-1.5" style={{ color: 'var(--text)', fontSize: '1.05rem' }}>
              {historyReferralCopy.headline}
            </h2>
            <p className="text-[12px] leading-relaxed" style={{ color: 'var(--muted2)', margin: 0, maxWidth: 680 }}>
              {historyReferralCopy.description}
            </p>
            <p className="text-[12px] leading-relaxed mt-2" style={{ color: '#8ecbff', marginBottom: 0, maxWidth: 680 }}>
              🔒 {historyReferralCopy.privacyNote}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto flex-shrink-0">
            <button
              type="button"
              onClick={handleReferralInviteWhatsApp}
              className="flex-1 sm:flex-none rounded-xl px-5 py-3 text-sm font-black text-white"
              style={{
                minWidth: 150,
                background: 'linear-gradient(135deg, #25D366, #128C4A)',
                border: '1px solid rgba(37,211,102,.45)',
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(37,211,102,.24)',
              }}
            >
              {historyReferralCopy.primaryAction}
            </button>
            <button
              type="button"
              onClick={handleReferralInviteCopy}
              className="flex-1 sm:flex-none rounded-xl px-4 py-3 text-sm font-black"
              style={{
                background: 'rgba(255,255,255,.06)',
                border: '1px solid var(--border)',
                color: 'var(--text)',
                cursor: 'pointer',
              }}
            >
              {referralInviteCopied ? '✓ Invite link copied' : 'Copy invite link'}
            </button>
          </div>
        </section>
      ) : latestVideo && !PUBLIC_VIDEO_SHARING_ENABLED ? (
        <section
          aria-label="Private sharing notice"
          className="rounded-2xl p-5 sm:p-6 mb-6"
          style={{
            background: 'rgba(41,151,255,.06)',
            border: '1px solid rgba(41,151,255,.24)',
          }}
        >
          <div className="font-black uppercase tracking-[.16em] mb-1.5" style={{ fontSize: '12px', color: '#7cc0ff' }}><UiLabel>
            Private by default
          </UiLabel></div>
          <h2 className="font-black tracking-tight mb-1.5" style={{ color: 'var(--text)', fontSize: '1.05rem' }}><UiLabel>
            Public watch links are temporarily paused
          </UiLabel></h2>
          <p className="text-[12px] leading-relaxed" style={{ color: 'var(--muted2)', margin: 0, maxWidth: 680 }}><UiLabel>
            Your video stays in your account. Download the MP4 if you want to send it directly; Kineo will not publish a public page without an explicit visibility choice.
          </UiLabel></p>
        </section>
      ) : null}
          </div>}
        </details>
      )}

      {/* Essential preview approved by the founder: same files, download and offer gates. */}
      {lightbox && (() => {
        const v = videos.find((x) => x.id === lightbox) ?? shelf?.find(film => film.id === lightbox)
        if (!v) return null
        const src = filmSource(v.video_url, enhUrls[v.id], fileVersions[v.id])!
        return (
          <FilmPreviewDialog key={v.id}
            title={extractTitle(v.topic)} src={src}
            hasEnhanced={Boolean(enhUrls[v.id])} version={fileVersions[v.id] ?? 'enhanced'}
            resolution={fileResolutions[src]} downloading={downloadingId === v.id}
            downloadLabel={downloadingId === v.id ? 'Downloading…' : !cleanReceipts[v.id] && isWatermarkedFastAsset(v) ? 'Download with Kineo watermark (MP4)' : 'Download saved MP4'}
            downloadNote={downloadNotes[v.id]} copied={copiedKey === 'film-title-' + v.id}
            onVersionChange={version => setFileVersions(prev => ({ ...prev, [v.id]: version }))}
            onDownload={() => handleDownloadWithUpsell(v, 'library_lightbox')}
            onCopyTitle={() => { void copyToClipboard('film-title-' + v.id, extractTitle(v.topic)) }}
            onMetadata={player => {
              if (player.videoWidth && player.videoHeight) setFileResolutions(prev => ({ ...prev, [player.currentSrc]: `${player.videoWidth} × ${player.videoHeight}` }))
            }}
            onPlaying={() => {
              if (!actor || v.status !== 'completed' || !readyFilmId(v.id) ||
                  document.visibilityState !== 'visible' || previewPlayed.current === v.id) return
              previewPlayed.current = v.id
              void trackEvent('video_ready_viewed', { video_id: v.id, surface: 'library_preview' })
            }}
            onError={() => setErrors(prev => new Set([...prev, v.id]))}
            onClose={() => {
              const played = previewPlayed.current
              previewPlayed.current = null
              setLightbox(null)
              if (actor && played === v.id) rememberReadyView(actor, played)
            }}
          >
              {v.status === 'completed' && <ReportFilm key={v.id} filmId={v.id} />}
              {v.status === 'completed' && Boolean(v.video_url) && (
                <PostFilmCreatorOffer key={v.id} surface="history_film" eligible={creatorTrialEligible} videoId={v.id} pending={checkout.pending !== null} onLaunch={checkout.launch} error={checkout.error} />
              )}
              {/* KINEO-DOWNLOAD-OFERTA-2810 — no preview também; some se o botão antigo de export limpo já está aqui. */}
              {!(isWatermarkedFastAsset(v) && cleanExportLocked === true) && renderDownloadUpsell(v, 'library_lightbox')}
              {isWatermarkedFastAsset(v) && cleanExportLocked === true && (
                <button
                  onClick={() => handleStarterCheckout('history_lightbox')}
                  disabled={checkout.pending !== null}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, width: '100%', padding: '10px 12px', borderRadius: 8, cursor: checkout.pending ? 'wait' : 'pointer', opacity: checkout.pending ? 0.7 : 1, background: 'transparent', border: '1px solid var(--border)', color: 'var(--text)', fontWeight: 500, fontSize: '12px' }}
                >
                  {checkout.pending === 'history_lightbox' ? (
                    <span><UiLabel>Loading…</UiLabel></span>
                  ) : (
                    <>
                      <span><UiLabel>Unlock clean exports — Start Starter for </UiLabel>{starterPrice.today}</span>
                      {/* KINEO-PRICING-V6-2026-08-19 — "then $X/month" insinuava
                          um preço de entrada diferente do de renovação. Não há
                          intro em nenhum plano: é o MESMO valor todo mês. */}
                      <span style={{ fontSize: '12px', fontWeight: 700, opacity: 0.9 }}><UiLabel>For new videos · </UiLabel>{starterPrice.label}<UiLabel>/month · cancel anytime</UiLabel></span>
                    </>
                  )}
                </button>
              )}
              {isWatermarkedFastAsset(v) && cleanExportLocked === true && checkout.error && (
                <p role="alert" style={{ color: 'var(--danger)', fontSize: '12px', fontWeight: 600, textAlign: 'center', margin: 0 }}>
                  {checkout.error}
                </p>
              )}
          </FilmPreviewDialog>
        )
      })()}
      {/* Dia 9 — toast de confirmacao (download/copy) */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            zIndex: 90,
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '11px 18px',
            borderRadius: 999,
            background: 'rgba(20,20,22,.92)',
            border: '1px solid rgba(41,151,255,.35)',
            boxShadow: '0 12px 40px rgba(0,0,0,.55)',
            color: '#f5f5f7',
            fontSize: '12px',
            fontWeight: 700,
            backdropFilter: 'blur(10px)',
            animation: 'ktoast-in 250ms cubic-bezier(.16,1,.3,1) both',
          }}
        >
          <style>{'@keyframes ktoast-in{from{opacity:0;transform:translate(-50%,14px)}to{opacity:1;transform:translate(-50%,0)}}@keyframes ktoast-check{from{stroke-dashoffset:20}to{stroke-dashoffset:0}}'}</style>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="7" stroke="#2997ff" strokeWidth="1.5" />
            <path
              d="M4.8 8.2l2.2 2.2 4.2-4.6"
              stroke="#2997ff"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ strokeDasharray: 20, animation: 'ktoast-check 300ms 120ms cubic-bezier(.16,1,.3,1) both' }}
            />
          </svg>
          {toast}
        </div>
      )}
    </div>
  )
}
