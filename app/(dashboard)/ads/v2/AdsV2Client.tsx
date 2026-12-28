'use client'

import { useKling4PaidAvailability } from '@/components/Kling4PaidNotice'

import AdsPlanChanges, { usePlanComparison } from '@/components/AdsPlanChanges'

// KINEO-ADS-V2-2026-09-28 — ETAPA 3: a tela do anúncio v2 (/ads/v2). O montador em primeiro plano, numa página só.
//
// Pedidos do fundador (28/09): a pessoa ENTRA direto na parte de fazer o anúncio; um botão "Start over" em todas as fases
// que começa do zero (o v1 reaproveitava o último pedido com fotos de testes antigos); e o que ensina ("How it works",
// a forma do anúncio, as dicas de foto) fica AO LADO do montador, não em outra página. No celular a coluna vai para baixo.
//
// START OVER = REMONTAGEM. Todo dado do pedido mora em <AdsV2Session>, que é desenhado com key={session}. "Start over"
// (com confirmação) soma 1 em session: o React desmonta a sessão velha e monta uma VAZIA — nenhum estado sobrevive.
// A sessão velha, ao desmontar, marca aliveRef=false: toda resposta que chegar depois (fetch, upload, poll) não mexe
// em URL, saldo nem aviso, e o poll para. Só a PRIMEIRA sessão retoma um anúncio em andamento (resume={session === 0}).
// O pedido que já estava sendo feito continua no servidor (o cron termina) e aparece em My Videos.
//
// Custo: o preço de cada nível e do botão "Make my ad" vem de adsV2Credits (lib/ads/v2Tiers.ts), o mesmo que o /start
// debita; o preço da refação vem do servidor (retake_credits = adsV2RetakeCredits) e é mandado de volta como
// expected_credits. Plano `text` ("Screen or text") nunca oferece "Redo" (canRedoShot em lib/ads/v2Screen.ts).
// Recorte 9:16 no navegador: 1080×1920 JPEG q0.9, ponto focal arrastado pela pessoa (cropRect = a mesma conta do
// object-fit:cover da prévia), enviado pelo uploadFootage (um arquivo por vez). O cartão final é desenhado com
// lib/ads/endCard.ts (logo real) e enviado como PNG, como no v1.
// Nenhum import de servidor aqui (o guardião confere a lista). Eventos do v2 são só-servidor: nada de trackEvent.

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import Link from 'next/link'
import BusinessVisualReferences from '@/components/BusinessVisualReferences'
import { UiLabel, useInterfaceLanguage } from '@/components/InterfaceLanguage'
import AdsMoldura from '@/components/create/AdsMoldura'
import { AdsV2SimpleSession, readVideoForAd, videoFramesForAd } from './AdsV2Simple'
import { AdsAfterSampleOffer } from './AdsV2Simple' // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — a oferta do Business depois da amostra
import { AdsV2BatchSession } from './AdsV2Batch' // KINEO-ADS-LOTE-1310 — ?mode=batch: vários anúncios em fila de uma vez
import { ADS_V2_VARIATIONS_CSS, VariationToggle, VariationsBoard, variationsCopy, variationsPrice } from './AdsV2Variations'
import { ADS_V2_SIMPLE_COPY } from '@/lib/ads/v2Simple'
import { ADS_HOUSE_STAGE, ProductRow, ProductStage, ProductStageStyles, useProductStage } from '@/components/ProductStage' // KINEO-ABAS-PALCO-2026-10-01
// KINEO-ADS-FLUXO-2026-10-13 — as abas "Um anúncio / Lote / Produção" (como Filme/Clipe no Studio) e o CSS do fluxo novo.
import { ADS_FLOW_CSS, AdsFlowTabs } from '@/components/ads/AdsFlow' // KINEO-ADS-FLUXO-2026-10-13
import { ADS_QUADRO_STUDIO_CSS, ADS_QUADRO_TINT_CSS } from './AdsV2Quadro' // KINEO-ADS-QUADRO-STUDIO-1510 — o fundo, o cabeçalho e o quadro do Studio
import { ADS_PALCO_VOLTAR_CSS } from '@/lib/ads/v2PalcoVoltar' // KINEO-ADS-PALCO-VOLTAR-1410 — o quadro nunca fica mais largo que o painel (o palco não cobre mais o formulário)
import { adsV2FlowCopy, adsV2FlowTabFor } from '@/lib/ads/v2Flow' // KINEO-ADS-FLUXO-2026-10-13
import { AdsBrandDialog, AdsBrandOrders, AdsBrandSwitcher, useAdsBrands } from './AdsV2Brands' // KINEO-ADS-MARCAS-1510 — "Marca: X ▾", a janela da marca e "Seus anúncios" por marca
import type { AdBrandView } from '@/lib/ads/brands' // KINEO-ADS-MARCAS-1510

// KINEO-ABAS-PALCO-2026-10-01 — dentro do quadro de engenharia os passos do montador não têm caixa própria, e o quadro
// "como funciona"/prévia desce para baixo dos passos (a direita é do palco).
// KINEO-EQUIPE-BUSINESS-2026-10-10 — o aviso do workspace (membro da equipe Business) e o link da equipe (dono do Business).
const ADS_TEAM_CSS = `.adv2 .adv2-team{margin:8px 0 0;padding:8px 12px;border-radius:10px;border:1px solid rgba(124,92,255,.45);background:rgba(124,92,255,.12);font-size:13px;line-height:1.4}
.adv2 .adv2-team a{margin-left:6px;text-decoration:underline}`

const ADS_PANEL_CSS = `.adv2 .kps-panel .adv2-layout{grid-template-columns:minmax(0,1fr);gap:8px}
.adv2 .kps-panel .adv2-main{gap:0}
.adv2 .kps-panel .adv2-card{background:transparent;border:0;border-top:1px solid var(--border);border-radius:0;box-shadow:none;padding:16px 0 6px}
.adv2 .kps-panel .adv2-main>.adv2-card:first-of-type{border-top:0;padding-top:0}
.adv2 .kps-panel .adv2-aside{position:static}`
import { pickInterfaceCopy } from '@/lib/ui/interfaceLanguage'
import { ADS_SAMPLE_TIER, adsSampleCopy, type AdsSampleCopy } from '@/lib/ads/sample' // KINEO-ADS-AMOSTRA-2026-10-09
import { ADS_V2_CLOSE_REAL_LIVE } from '@/lib/ads/v2CloseReal' // KINEO-CLOSE-REAL-1910 — a linha da amostra no Close real
import { adsAfterSampleCopy, fillAfterSample, type AdsBusinessOffer } from '@/lib/ads/afterSample' // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12
// KINEO-ESTILOS-PRODUTO-2026-10-09 — a escolha de estilo do produto (modo completo = inglês).
import { ADS_V2_STYLE_COPY, ADS_V2_STYLES_PUBLIC, adsV2SuggestedStyle, type AdsV2StyleChoice } from '@/lib/ads/v2Styles'
import { AdsPresenterToggle, AdsStylePicker } from '@/components/ads/AdsStyles'
// KINEO-ATOR-ANUNCIO-2026-10-09 — o ator de IA ("Person talking about it"): interruptor e frases (lib pura; o completo é em inglês).
import { ADS_V2_PRESENTER_COPY, ADS_V2_PRESENTER_PUBLIC, adsV2PresenterById } from '@/lib/ads/v2Presenter'
// KINEO-ATORES-IA-2026-10-13 — o seletor de apresentadores de IA e as frases dele (modo completo: inglês, como o resto da tela).
import { AdsPresenterPicker } from '@/components/ads/AdsPresenterPicker'
import { ADS_V2_PRESENTER_PICKER_COPY } from '@/lib/ads/v2PresenterLibrary'
// KINEO-ATOR-FTC-2026-10-13 — aviso de rótulo de IA na entrega (16 línguas, lib pura; não é marca d'água).
import { adsV2AiLabelNotice } from '@/lib/ads/v2AiLabel'
import { STUDIO_KIT_CSS } from '@/components/studioKit'
import { ADS_WIZARD_THEME_CSS } from '../new/adsWizardTheme'
import { downloadVideoFile } from '@/lib/videoDownload'
import { ADS_UPLOAD_ACCEPT_LOGO, AdsUploadError, uploadFootage } from '@/lib/ads/uploadFootage'
import { drawEndCard, loadLogoImage, toPngFile } from '@/lib/ads/endCard'
import { ADS_V2_TIER_IDS, ADS_V2_TIERS, adsV2Credits, type AdsV2Tier } from '@/lib/ads/v2Tiers'
import { ADS_V2_MAX_PHOTOS, ADS_V2_MIN_PHOTOS, ADS_V2_PLAN_MAX_VIDEOS, ADS_V2_SECTOR_SPECS } from '@/lib/ads/v2ShotLists'
import { adsV2SceneAllowed, adsV2SceneCopy, adsV2SceneErrorText, sanitizeAdsV2Scene } from '@/lib/ads/v2Scene' // KINEO-ADS-CENA-2026-10-13
import { AdsV2SceneField } from './AdsV2SceneField' // KINEO-ADS-CENA-2026-10-13
import {
  ADS_V2_AD_SHAPE,
  ADS_V2_CROP,
  ADS_V2_GENERAL_PHOTO_TIPS,
  ADS_V2_HOW_IT_WORKS,
  ADS_V2_PHOTO_KIND_OPTIONS,
  ADS_V2_PHOTO_TIPS,
  ADS_V2_ROLE_LABELS,
  ADS_V2_SCREEN_SECONDS,
  ADS_V2_SCREEN_SENTENCE_MAX,
  ADS_V2_SECTOR_OPTIONS,
  ADS_V2_TIER_COPY,
  adFileSlug,
  adsV2ErrorMessage,
  canRedoShot,
  clampFocal,
  composeSentence,
  cropRect,
  describeShot,
  failedOrderMessage,
  focalPosition,
  frameTouchAction,
  isActiveOrderStatus,
  isSmallCrop,
  panFocal,
  shotStateLabel,
  type AdsV2ScreenOrderStatus,
  type AdsV2ScreenPhotoKind,
  type AdsV2ScreenSector,
  type AdsV2ScreenShot,
} from '@/lib/ads/v2Screen'
import { adsV2RedoPrice } from '@/lib/ads/v2FreeRedo' // KINEO-ADS-REFACAO-ATOR-1410 — 0 na 1ª refação, o preço do plano depois
import { adsV2AiPersonLabel } from '@/lib/ads/v2PresenterHolds' // KINEO-ADS-REFACAO-ATOR-1410 — o plano "pessoa de IA segurando o produto" leva o rótulo de IA
import { intervaloDePoll, POLL_RAPIDO_ADS_MS } from '@/lib/pollingRapido' // KINEO-FILME-RAPIDO-1710 · polling — o anúncio em andamento a cada 3 s nos 2 primeiros minutos (linha própria)
// KINEO-ADS-SEM-PRECO-0411 — o cartão do Kit Black Friday saiu da tela de trabalho; o Kit segue à venda pelo link direto e em /black-friday.
import AdsV2AfterDelivery from './AdsV2AfterDelivery' // KINEO-ADS-POS-ENTREGA-1510 — editar, aprovação do cliente e 3 formatos depois da entrega
import { PremiereResult, PremiereStage, usePremiereBeacon, type PremiereItem } from '@/components/premiere/Premiere' // KINEO-ESTREIA-3110 — a mesma sala de espera/estreia de todas as telas de geração
import type { ReactNode } from 'react' // KINEO-ESTREIA-3110
import { adsNota9Copy, adsNota9Focus } from '@/lib/ads/v2Nota9' // KINEO-ADS-NOTA9-2110 — o cabeçalho da tela foco (cards da home): título do produto, sem abas nem atalhos no topo

// ─── tipos ────────────────────────────────────────────────────────────────────────────────────

interface OrderView {
  order_id: string
  status: AdsV2ScreenOrderStatus
  tier: AdsV2Tier
  seconds: number
  credits: number
  video_id: string | null
  error: string | null
  parent_order_id: string | null
  shots: AdsV2ScreenShot[]
  /** KINEO-ADS-REFACAO-ATOR-1410 — o /status diz que a próxima refação deste anúncio é grátis (ausente = paga). */
  first_redo_free?: boolean // KINEO-ADS-REFACAO-ATOR-1410
}
interface VideoInfo {
  id: string
  video_url: string | null
  thumbnail_url: string | null
}
type StatusView = OrderView & { video?: VideoInfo | null }

interface PlanShot {
  idx: number
  role: string
  beat: string
  kind: string
  source: string
  cut_seconds: number
  photo: string | null
  /** KINEO-ESTILOS-PRODUTO-2026-10-09 — a chave do estilo, só no plano que sai pelo efeito. */
  effect?: string
}
interface PlanResponse {
  order_id: string
  credits: number
  /** KINEO-ESTILOS-PRODUTO-2026-10-09 — o estilo pedido e o aplicado (null = sem foto de produto, saiu sem efeito). */
  style_asked?: string | null
  style?: string | null
  /** KINEO-ATOR-ANUNCIO-2026-10-09 — o ator pedido e o aplicado (false com pedido = sem texto de narração). */
  presenter_asked?: boolean
  presenter?: boolean
  presenter_id?: string // KINEO-ATORES-IA-2026-10-13
  narration: string | null
  overlays: { role: string; start: number; end: number; text: string }[]
  total_seconds: number
  shots: PlanShot[]
}
interface Plan extends PlanResponse {
  /** Assinatura das entradas com que o plano foi feito: mudou alguma → o plano fica velho e some. */
  sig: string
  /** Assinatura do cartão gravado no pedido (o cartão pode mudar depois, via PATCH, sem planejar de novo). */
  cardSig: string
}

interface PhotoItem {
  key: string
  name: string
  srcUrl: string
  w: number
  h: number
  fx: number
  fy: number
  kind: AdsV2ScreenPhotoKind | null
  /** KINEO-ADS-VIDEO-DO-CLIENTE-2026-09-29 — o arquivo entra COMO VÍDEO (srcUrl = miniatura do trecho mais vivo). */
  video: { file: File; seconds: number; width: number; height: number; start: number } | null
  uploaded: { sig: string; footageId: string } | null
  busy: boolean
  error: string | null
}
interface LogoItem {
  footageId: string | null
  localUrl: string | null
  busy: boolean
  error: string | null
}
interface CardFields {
  offer: string
  cta: string
  contact: string
  color: string
}

type Phase = 'loading' | 'build' | 'progress' | 'delivered' | 'failed'

type ApiResult<T> = { ok: true; status: number; data: T } | { ok: false; status: number; code: string; body: Record<string, unknown> }

// ─── constantes ───────────────────────────────────────────────────────────────────────────────

const JSON_HEADERS = { 'Content-Type': 'application/json' }
const POLL_MS = 8000
const POLL_RETRY_MS = 20_000
const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,.mov'
/** Recusas do /plan em que o vídeo volta a ser fotos (plano B) — KINEO-ADS-VIDEO-DO-CLIENTE-2026-09-29. */
const VIDEO_TO_PHOTOS_CODES: readonly string[] = ['video_unreadable', 'video_too_short', 'video_too_long', 'video_invalid']
/** Por que um vídeo NÃO entrou como vídeo (inglês do modo completo). */
const VIDEO_AS_PHOTOS_WHY: Readonly<Record<string, string>> = {
  too_big: 'videos over 50 MB go in as photos taken from them.',
  bad_type: 'only MP4 and MOV videos go in as video; this one goes in as photos taken from it.',
  too_short: 'videos shorter than 3 seconds go in as photos taken from them.',
  too_many: 'up to 2 videos go in as video; this one goes in as photos taken from it.',
  unreadable: "your browser could not read this video's length or size, so it goes in as photos taken from it.",
}
const PHOTO_MAX_BYTES = 50 * 1024 * 1024
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const DEFAULT_CARD: CardFields = { offer: '', cta: 'Visit us', contact: '', color: '#2997ff' }
const CTA_SUGGESTIONS = ['Visit us', 'Call us', 'Book now', 'Buy now', 'Message us on WhatsApp', 'Sign up']

// ─── utilidades (sem estado) ──────────────────────────────────────────────────────────────────

/** KINEO-UGC-AJUSTES-2010 — o teste interno da amostra: com o probe (page.tsx decide: só conta interna com ?sample_probe=1) o /plan e o /start recebem ?sample_probe=1. */
function adsV2ProbeUrl(url: string, probe: boolean): string { return probe ? `${url}?sample_probe=1` : url } // KINEO-UGC-AJUSTES-2010
async function api<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<ApiResult<T>> {
  let res: Response
  try {
    res = await fetch(url, {
      method: init.method ?? 'GET',
      headers: init.body !== undefined ? JSON_HEADERS : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
    })
  } catch {
    return { ok: false, status: 0, code: 'network', body: {} }
  }
  let body: Record<string, unknown> = {}
  try {
    const j = await res.json()
    if (j && typeof j === 'object' && !Array.isArray(j)) body = j as Record<string, unknown>
  } catch {
    /* corpo vazio */
  }
  if (!res.ok) return { ok: false, status: res.status, code: typeof body.error === 'string' ? body.error : `http_${res.status}`, body }
  return { ok: true, status: res.status, data: body as T }
}

const numOr = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

function apiError(r: { code: string; body: Record<string, unknown> }): string {
  return adsV2ErrorMessage(r.code, {
    needed: numOr(r.body.needed),
    balance: numOr(r.body.balance),
    credits: numOr(r.body.credits),
    message: typeof r.body.message === 'string' ? r.body.message : undefined,
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image_load_failed'))
    img.src = src
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('encode_failed'))), type, quality)
    } catch (e) {
      reject(e instanceof Error ? e : new Error('encode_failed'))
    }
  })
}

const focalSig = (p: Pick<PhotoItem, 'fx' | 'fy'>) => `${p.fx.toFixed(3)},${p.fy.toFixed(3)}`
/** O vídeo sobe UMA vez (o enquadramento vai no pedido, não no arquivo). */
const uploadSig = (p: Pick<PhotoItem, 'fx' | 'fy' | 'video'>) => (p.video ? 'video' : focalSig(p))

function normalizeLink(raw: string): string {
  const l = raw.trim()
  if (!l) return ''
  return /^https?:\/\//i.test(l) ? l : `https://${l}`
}

/** Recorte 9:16 no navegador: a janela do ponto focal, desenhada em 1080×1920 e codificada em JPEG q0.9. */
async function cropToVertical(p: Pick<PhotoItem, 'srcUrl' | 'fx' | 'fy' | 'name'>): Promise<File> {
  const img = await loadImage(p.srcUrl)
  const r = cropRect(img.naturalWidth, img.naturalHeight, p.fx, p.fy)
  const canvas = document.createElement('canvas')
  canvas.width = ADS_V2_CROP.width
  canvas.height = ADS_V2_CROP.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas_unsupported')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, ADS_V2_CROP.width, ADS_V2_CROP.height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, 0, 0, ADS_V2_CROP.width, ADS_V2_CROP.height)
  const blob = await canvasToBlob(canvas, ADS_V2_CROP.type, ADS_V2_CROP.quality)
  const base = (p.name || 'photo').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[^\w-]+/g, '-').slice(0, 40) || 'photo'
  return new File([blob], `${base}-9x16.jpg`, { type: ADS_V2_CROP.type })
}

function clearOrderParam() {
  try {
    const u = new URL(window.location.href)
    if (!u.searchParams.has('order')) return
    u.searchParams.delete('order')
    window.history.replaceState(null, '', u.toString())
  } catch {
    /* ignore */
  }
}

// ─── estilo (tokens do assistente atual: ADS_WIZARD_THEME_CSS) ────────────────────────────────

const ADS_V2_CSS = `
.adv2 .adsw-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid transparent;cursor:pointer;text-decoration:none;font-family:inherit;text-align:center;max-width:100%}
.adv2 .adsw-btn:disabled{cursor:not-allowed}
.adv2 .adsw-link{font-weight:650;text-decoration:none}.adv2 .adsw-link:hover{text-decoration:underline}
.adv2 .adsw-f{display:block;min-width:0}.adv2 .adsw-f>span{display:block}.adv2 .adsw-f small,.adv2 .adsw-hint{display:block}
.adv2 .adsw-err,.adv2 .adsw-warn,.adv2 .adsw-hint{font-size:13px;margin:8px 0 0}
.adv2 :is([tabindex],label):focus-visible{outline:2px solid var(--ads-accent);outline-offset:3px}
.adv2 .adv2-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.adv2 .adv2-head{display:flex;flex-wrap:wrap;gap:14px 24px;align-items:flex-start;justify-content:space-between;max-width:none}
.adv2 .adv2-head>div:first-child{min-width:0;flex:1 1 320px}
.adv2 .adv2-confirm{margin:0 0 20px;padding:18px 20px;border:1px solid var(--ads-accent);border-radius:14px;background:var(--ads-tint);color:var(--ads-text);display:grid;gap:10px}
.adv2 .adv2-confirm p{margin:0;line-height:1.6}
.adv2 .adv2-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,340px);gap:24px;align-items:start}
.adv2 .adv2-main{min-width:0;display:grid;gap:20px}
.adv2 .adv2-aside{min-width:0;display:grid;gap:16px;position:sticky;top:20px}
.adv2 .adv2-card{min-width:0;padding:clamp(18px,2.2vw,30px);border:1px solid var(--ads-line);border-radius:18px;background:var(--ads-card);overflow-wrap:anywhere}
.adv2 .adv2-card h2{margin:0 0 6px}
.adv2 .adv2-card .adsw-lead{margin:0 0 18px}
.adv2 .adv2-num{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:99px;background:var(--ads-tint);color:var(--ads-accent);font-size:13px;font-weight:700;margin-right:8px;flex-shrink:0}
.adv2 .adv2-tiers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px;margin:0;padding:0;border:0}
.adv2 .adv2-tier{position:relative;display:grid;gap:8px;align-content:start;padding:18px;border:1px solid var(--ads-line);border-radius:15px;background:var(--ads-bg);cursor:pointer;min-width:0}
.adv2 .adv2-tier:has(input:checked){border-color:var(--ads-accent);background:var(--ads-tint);box-shadow:0 0 0 1px var(--ads-accent)}
.adv2 .adv2-tier:has(input:focus-visible){outline:2px solid var(--ads-accent);outline-offset:3px}
.adv2 .adv2-tier b{font-size:16px}
.adv2 .adv2-tier .cr{font-size:15px;font-weight:700;color:var(--ads-accent)}
.adv2 .adv2-tier ul{margin:0;padding-left:18px;color:var(--ads-secondary);font-size:13px;line-height:1.55}
.adv2 .adv2-tier .short{font-size:12.5px;color:var(--ads-warning);line-height:1.5}
.adv2 .adv2-balance{margin:12px 0 0;font-size:13.5px;color:var(--ads-secondary)}
.adv2 .adv2-requests{margin:0 0 14px;padding:14px 16px;border-radius:12px;background:var(--ads-soft);color:var(--ads-text);font-size:13.5px;line-height:1.6}
.adv2 .adv2-requests ul{margin:6px 0 0;padding-left:18px}
.adv2 .adv2-photos{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.adv2 .adv2-photo{display:flex;flex-wrap:wrap;gap:14px;padding:14px;border:1px solid var(--ads-line);border-radius:14px;background:var(--ads-bg);min-width:0}
.adv2 .adv2-frame{position:relative;flex:0 0 auto;width:132px;aspect-ratio:9/16;border-radius:10px;overflow:hidden;background:#0b1018;touch-action:none;cursor:grab;user-select:none}
.adv2 .adv2-frame[aria-disabled=true]{cursor:default;opacity:.8}
.adv2 .adv2-frame img{width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.adv2 .adv2-frame .badge{position:absolute;left:6px;bottom:6px;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:99px;background:rgba(0,0,0,.66);color:#fff}
.adv2 .adv2-pctl{flex:1 1 170px;min-width:0;display:grid;gap:8px;align-content:start}
.adv2 .adv2-pctl .nm{font-size:13px;font-weight:650;color:var(--ads-text)}
.adv2 .adv2-kinds{margin:0;padding:0;border:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;min-width:0}
.adv2 .adv2-kinds legend{font-size:12.5px;color:var(--ads-secondary);margin-bottom:6px;padding:0}
.adv2 .adv2-kinds label{display:flex;align-items:center;gap:6px;min-height:40px;padding:7px 9px;border:1px solid var(--ads-line);border-radius:10px;font-size:12.5px;font-weight:600;color:var(--ads-secondary);background:var(--ads-card);cursor:pointer;line-height:1.3;min-width:0}
.adv2 .adv2-kinds label:has(input:checked){border-color:var(--ads-accent);color:var(--ads-accent);background:var(--ads-tint)}
.adv2 .adv2-kinds label:has(input:focus-visible){outline:2px solid var(--ads-accent);outline-offset:2px}
.adv2 .adv2-kinds input{accent-color:var(--ads-action);margin:0;flex-shrink:0}
.adv2 .adv2-prow{display:flex;flex-wrap:wrap;gap:8px}
.adv2 .adv2-add{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;padding:12px;border:1px dashed var(--ads-line-strong);border-radius:14px;background:var(--ads-bg);color:var(--ads-secondary);font-weight:650;cursor:pointer;font-family:inherit;font-size:14px}
.adv2 .adv2-add:hover:not(:disabled){border-color:var(--ads-accent);background:var(--ads-tint)}
.adv2 .adv2-add:disabled{opacity:.6;cursor:not-allowed}
.adv2 .adv2-logo{display:flex;flex-wrap:wrap;gap:14px;align-items:center}
.adv2 .adv2-logo .tile{width:96px;height:96px;border-radius:12px;border:1px solid var(--ads-line);background:repeating-conic-gradient(#1b2230 0 25%,#141922 0 50%) 50%/16px 16px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.adv2 .adv2-logo .tile img{max-width:100%;max-height:100%;object-fit:contain;padding:8px}
.adv2 .adv2-logo .tile .ph{font-size:12px;font-weight:600;color:#dbe4ef}
.adv2 .adv2-cardwrap{display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start}
.adv2 .adv2-cardwrap>.fields{flex:1 1 240px;min-width:0}
.adv2 .adv2-cardprev{width:120px;aspect-ratio:9/16;height:auto;border-radius:10px;border:1px solid var(--ads-line);background:#0b1018;flex:0 0 auto}
.adv2 .adv2-color{display:flex;align-items:center;gap:10px}
.adv2 .adv2-color input[type=color]{width:48px;height:40px;padding:2px;border:1px solid var(--ads-line);border-radius:8px;background:var(--ads-card)}
.adv2 .adv2-missing{margin:12px 0 0;padding:12px 14px;border-radius:12px;background:var(--ads-soft);font-size:13.5px;line-height:1.6;color:var(--ads-text)}
.adv2 .adv2-missing ul{margin:4px 0 0;padding-left:18px}
.adv2 .adv2-plan-shots{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:10px}
.adv2 .adv2-plan-shots li{display:flex;gap:12px;align-items:center;padding:10px;border:1px solid var(--ads-line);border-radius:12px;background:var(--ads-bg);min-width:0}
.adv2 .adv2-plan-shots .th{width:48px;aspect-ratio:9/16;border-radius:7px;overflow:hidden;background:var(--ads-soft);flex:0 0 auto;display:flex;align-items:center;justify-content:center;font-size:10px;color:var(--ads-muted);text-align:center}
.adv2 .adv2-plan-shots .th img{width:100%;height:100%;object-fit:cover;display:block}
.adv2 .adv2-plan-shots .tx{min-width:0;display:grid;gap:2px;font-size:13.5px;line-height:1.5}
.adv2 .adv2-plan-shots .tx b{font-size:13px}
.adv2 .adv2-plan-shots .tx span{color:var(--ads-secondary)}
.adv2 .adv2-lines{margin:0 0 18px;padding-left:18px;line-height:1.7}
.adv2 .adv2-voice{margin:0 0 18px;padding:14px 16px;border:1px solid var(--ads-line);border-radius:12px;background:var(--ads-bg)}
.adv2 .adv2-voice p{margin:8px 0 0;line-height:1.7}
.adv2 .adv2-voice p.off{color:var(--ads-muted);text-decoration:line-through}
.adv2 .adv2-switch{display:inline-flex;align-items:center;gap:10px;min-height:40px;padding:6px 12px;border:1px solid var(--ads-line-strong);border-radius:999px;background:var(--ads-card);color:var(--ads-text);font:inherit;font-size:13.5px;font-weight:650;cursor:pointer}
.adv2 .adv2-switch i{position:relative;width:34px;height:20px;border-radius:99px;background:var(--ads-line-strong);flex-shrink:0}
.adv2 .adv2-switch i::after{content:'';position:absolute;top:3px;left:3px;width:14px;height:14px;border-radius:99px;background:#fff;transition:left .15s ease}
.adv2 .adv2-switch[aria-checked=true] i{background:var(--ads-action)}
.adv2 .adv2-switch[aria-checked=true] i::after{left:17px}
.adv2 .adv2-total{margin:0 0 6px;font-size:14px;color:var(--ads-secondary)}
.adv2 .adv2-grid{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(46%,132px),1fr));gap:12px}
.adv2 .adv2-shot{display:grid;gap:6px;min-width:0}
.adv2 .adv2-shot .th{position:relative;aspect-ratio:9/16;border-radius:10px;overflow:hidden;border:1px solid var(--ads-line);background:var(--ads-soft);display:flex;align-items:center;justify-content:center}
.adv2 .adv2-shot .th img,.adv2 .adv2-shot .th video{width:100%;height:100%;object-fit:cover;display:block}
.adv2 .adv2-shot .th .ph{font-size:12px;color:var(--ads-muted);padding:8px;text-align:center}
.adv2 .adv2-shot .st{font-size:12.5px;font-weight:650;color:var(--ads-secondary)}
.adv2 .adv2-shot .st[data-state=ready]{color:var(--ads-success)}
.adv2 .adv2-shot .st[data-state=failed]{color:var(--ads-warning)}
.adv2 .adv2-shot .adsw-btn{width:100%;font-size:12.5px}
.adv2 .adv2-player{display:block;width:min(100%,360px);aspect-ratio:9/16;height:auto;max-height:75dvh;border-radius:14px;border:1px solid var(--ads-line);background:#000;object-fit:contain}
.adv2 .adv2-note{margin:14px 0 0;padding:14px 16px;border-radius:12px;border:1px solid var(--ads-line);background:var(--ads-tint);color:var(--ads-text);line-height:1.6;font-size:14px}
.adv2 .adv2-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:18px}
.adv2 .adv2-aside h2{font-size:17px;margin:0 0 10px}
.adv2 .adv2-classic{margin:6px 0 0;font-size:13px;line-height:1.5}
.adv2 .adv2-classic a{color:var(--ads-muted);text-decoration:underline;text-underline-offset:3px}
.adv2 .adv2-classic a:hover{color:var(--ads-accent)}
.adv2 .adv2-how{margin:0;padding:0;list-style:none;display:grid;gap:12px}
.adv2 .adv2-how li{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.6;color:var(--ads-secondary)}
.adv2 .adv2-how b{display:block;color:var(--ads-text)}
.adv2 .adv2-shape{margin:0 0 10px;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:6px}
.adv2 .adv2-shape li{padding:4px 10px;border-radius:99px;background:var(--ads-soft);font-size:12.5px;font-weight:600;color:var(--ads-text)}
.adv2 .adv2-tips{margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;color:var(--ads-secondary);display:grid;gap:4px}
@media(max-width:1000px){.adv2 .adv2-layout{grid-template-columns:minmax(0,1fr)}.adv2 .adv2-aside{position:static}}
@media(max-width:640px){.adv2 .adv2-frame{width:112px}.adv2 .adv2-card{border-radius:14px}.adv2 .adsw-actions .adsw-btn,.adv2 .adv2-actions .adsw-btn{flex:1 1 auto}}
@media(max-width:360px){.adv2 .adv2-kinds{grid-template-columns:minmax(0,1fr)}}
`

// KINEO-ADS-FONTE-STUDIO-1410 — fundador 14/10 ("vai"): o Studio Ads com a MESMA tipografia e a mesma linguagem visual do
// Studio de filmes (/studio, "Make a film": StudioClient + components/studioKit + lib/ui/workspacePresentation + appearance.css).
// Medido no navegador (estilo computado do /studio): a família de títulos é var(--font-display) (Manrope) e o que muda é
// peso, tracking, raio e cartão — título 500/-.035em; rótulo de passo 650/+.01em com o chip quadrado (.lab .n); nome em
// destaque 700/-.01em; caixa 16px de raio com borda fina (.mdlbtn); revisão em var(--card2) com raio 14 (.studio-generation-
// review); botão principal 15px/700/-.01em, raio 12, 48px, sombra --sh-cta (.go). Só apresentação: nada de rota, preço ou
// fluxo. Tudo sob .stu.adv2 (especificidade 0,3,x vence o tema do assistente e o appearance.css sem !important) e por tokens
// --adv2-* — mexeu no Studio, muda aqui. Este <style> entra por dangerouslySetInnerHTML (">" no seletor quebra a hidratação).
const ADS_FONTE_STUDIO_CSS = `
.stu.adv2{--adv2-display:var(--font-display),var(--font-inter),sans-serif;--adv2-title-w:var(--type-title-weight,500);--adv2-title-ls:-.035em;--adv2-step-w:650;--adv2-step-ls:-.01em;--adv2-label-w:650;--adv2-label-ls:.01em;--adv2-name-w:700;--adv2-name-ls:-.01em;--adv2-r-card:16px;--adv2-r-box:14px;--adv2-r-ctl:12px;--adv2-r-pill:10px}
.stu.adv2 .adsw-header h1{font-family:var(--adv2-display);font-weight:var(--adv2-title-w);letter-spacing:var(--adv2-title-ls);font-size:clamp(28px,2.5vw,34px);line-height:1.2;margin-bottom:8px}
.stu.adv2 .adsw-header .sub{font-size:15px;line-height:1.6}
.stu.adv2 :is(.adv2-card,.adv2-confirm,.adv2b-upsell) h2{display:flex;align-items:center;gap:10px;font-family:var(--adv2-display);font-size:17px;font-weight:var(--adv2-step-w);letter-spacing:var(--adv2-step-ls);line-height:1.35;margin:0 0 6px}
.stu.adv2 .adv2-aside h2{font-family:var(--adv2-display);font-size:15px;font-weight:var(--adv2-step-w);letter-spacing:var(--adv2-step-ls)}
.stu.adv2 :is(.adv2-card h3,.kst-pick h3,.adv2f-read h3,.adv2b-row h3,.adv2s-after h3,.adv2f-scripts legend,.adv2f-link label,.adv2s-more summary,.adv2-guide>summary){font-family:var(--adv2-display);font-weight:var(--adv2-label-w);letter-spacing:var(--adv2-label-ls)}
.stu.adv2 :is(.adv2-card h3,.kst-pick h3,.adv2b-row h3){font-size:14px}
.stu.adv2 .adv2-num{width:20px;height:20px;margin-right:0;border-radius:6px;background:var(--ads-soft);color:var(--ads-secondary);border:1px solid var(--ads-line);font-family:var(--adv2-display);font-size:10.5px;font-weight:900;letter-spacing:0;box-shadow:none}
.stu.adv2 .adv2-card:not(.kps-panel .adv2-card){border-radius:var(--adv2-r-card);padding:clamp(16px,1.6vw,22px)}
.stu.adv2 .adv2s-steps button{border-radius:var(--adv2-r-pill);font-family:var(--adv2-display);font-weight:var(--adv2-label-w);letter-spacing:var(--adv2-label-ls)}
.stu.adv2 .adv2s-steps i{border-radius:6px;font-family:var(--adv2-display);font-weight:900;font-size:10.5px}
.stu.adv2 .adv2f-tabs a{font-family:var(--adv2-display);font-weight:600;letter-spacing:var(--adv2-label-ls)}
.stu.adv2 .adv2f-sum{border-radius:var(--adv2-r-box);padding:20px;gap:14px;background:var(--ads-soft);border-color:var(--ads-line)}
.stu.adv2 .adv2f-sum dt{font-family:var(--adv2-display);font-size:12px;font-weight:500;letter-spacing:var(--adv2-label-ls);text-transform:none;color:var(--ads-muted)}
.stu.adv2 .adv2f-sum dd{margin-top:3px;font-family:var(--adv2-display);font-weight:var(--adv2-label-w);letter-spacing:var(--adv2-name-ls)}
.stu.adv2 .adv2f-sum dd.muted{font-weight:500}
.stu.adv2 .adsw-btn{font-family:var(--adv2-display);font-weight:var(--adv2-name-w);letter-spacing:var(--adv2-name-ls);border-radius:var(--adv2-r-ctl)}
.stu.adv2 .adsw-btn:not(.ghost):not(.small){min-height:48px;font-size:15px;box-shadow:var(--sh-cta)}
.stu.adv2 .adsw-btn:not(.ghost):not(.small):disabled{box-shadow:none}
.stu.adv2 :is(.adv2-tier>b,.adv2-tier b,.kst-card .kst-name,.adv2s-drop b){font-family:var(--adv2-display);font-weight:var(--adv2-name-w);letter-spacing:var(--adv2-name-ls)}
.stu.adv2 .adv2-tier>b{font-size:17px}
.stu.adv2 .adv2-tier .cr{font-family:var(--adv2-display);letter-spacing:-.02em}
.stu.adv2 .adv2-tier{border-radius:var(--adv2-r-card)}
.stu.adv2 :is(.adv2-total,.adv2b-total b){font-family:var(--adv2-display);letter-spacing:var(--adv2-name-ls)}
.stu.adv2 :is(.adv2s-kind button,.adv2s-chips button,.kst-cat){border-radius:var(--adv2-r-pill);font-family:var(--adv2-display);font-weight:500;letter-spacing:var(--adv2-label-ls)}
.stu.adv2 .adv2s-kind button[aria-pressed=true],.stu.adv2 .kst-cat[aria-pressed=true]{font-weight:var(--adv2-label-w)}
.stu.adv2 :is(.adv2f-link,.adv2f-read,.adv2s-more,.adv2s-drop,.adv2s-crop,.adv2-voice,.adv2-photo,.adv2b-row){border-radius:var(--adv2-r-box)}
.stu.adv2 :is(input[type=text],input[type=url],select,textarea.adsw-ta){border-radius:var(--adv2-r-ctl)}
@media(max-width:900px){.stu.adv2 .adsw-btn:not(.ghost):not(.small){font-size:16px}.stu.adv2 .adv2f-sum{padding:16px}}
@media(max-width:640px){.stu.adv2 .adv2-card:not(.kps-panel .adv2-card){border-radius:14px;padding:16px}.stu.adv2 :is(.adv2-card,.adv2-confirm,.adv2b-upsell) h2{font-size:16px}}
`

// ─── a página: cabeçalho com "Start over" + a sessão (remontada a cada Start over) ────────────

// KINEO-ADS-MODO-SIMPLES-2026-09-29 — o invólucro escolhe o MODO. Entrada padrão = SIMPLES (AdsV2Simple.tsx: arquivos,
// uma frase, nível, pesquisa com fonte, logo opcional, tela em pt/es/en). ?mode=full = o construtor completo, IDÊNTICO
// ao de antes (AdsV2Session daqui para baixo não mudou; o guardião test-ads-modo-simples prende a impressão digital).
// Os textos do cabeçalho vêm de ADS_V2_SIMPLE_COPY.shell: no modo completo, a tabela en (o inglês de sempre); no simples,
// a língua da interface. Trocar de modo é um link de página inteira (o anúncio em andamento é retomado na troca);
// "Start over" volta ao simples. O page.tsx não mudou.
function setModeParam(mode: 'full' | null) {
  try {
    const u = new URL(window.location.href)
    if (mode) u.searchParams.set('mode', mode)
    else u.searchParams.delete('mode')
    window.history.replaceState(null, '', u.toString())
  } catch {
    /* ignore */
  }
}

// KINEO-ADS-3-VARIACOES-2026-09-30 — ?group=<id> = o painel das 3 variações (retomado ao recarregar).
function setGroupParam(id: string | null) {
  try {
    const u = new URL(window.location.href)
    if (id) u.searchParams.set('group', id)
    else u.searchParams.delete('group')
    window.history.replaceState(null, '', u.toString())
  } catch {
    /* ignore */
  }
}

// KINEO-ADS-V2-VIRADA-2026-09-29 — classicCredits: o custo do anúncio clássico (KINEO1_35S_CREDITS) vem do servidor
// (page.tsx lê lib/ads/offer) — o cliente não ganha import novo e nunca digita o número.
// KINEO-ADS-3-VARIACOES-2026-09-30 — variations: a opção "3 variações" (adsVariationsVisible, decidido no page.tsx).
// Com ela, ?group=<id> (ou o grupo em andamento mais novo) abre o painel das 3 no lugar da sessão; sem ela, nada muda.
// KINEO-PRODUCAO-ADS-2026-10-01 — producao: o atalho para /ads/producao (producaoVisibleFor, decidido no page.tsx).
// KINEO-ADS-AMOSTRA-2026-10-09 — sample: a conta free/trial entrou pela AMOSTRA GRÁTIS (adsSampleOpen, decidido no page.tsx):
// os dois modos mostram só o nível da amostra, sem preço, com o botão "grátis"; o servidor é quem manda (403/429).
// KINEO-EQUIPE-BUSINESS-2026-10-10 — workspace (decidido no page.tsx, tipo espelhado de lib/ads/team.ts AdsWorkspaceView sem importar: a lista de imports
// do cliente é vigiada): o MEMBRO de uma equipe Business faz anúncio com o saldo e o kit do dono — a tela avisa e relê o saldo
// do dono em /api/ads/team; o DONO do Business vê o link da equipe. null/ausente = a tela de sempre.
type AdsV2WorkspaceProp = { role: 'owner' | 'member'; ownerLabel: string | null; teamOwner: boolean } | null
// KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — business: a oferta do Business (page.tsx → lib/businessPlan.ts businessAdsOffer), só com a amostra. Quando a sessão
// descobre que a amostra já foi usada (403 'no_access' / 402 do envio de foto), o invólucro troca a sessão pela oferta, com o
// último anúncio entregue da conta. Sem a prop (assinante, passe, interna), nada muda.
// KINEO-HOME-3-CARDS-1910 — entry: a entrada do card da home (page.tsx validou ?entry=product|ugc; tipo espelhado de lib/ads/sampleEntry.ts sem importar) — vai à
// KINEO-HOME-3-CARDS-1910 — sessão do modo simples, que abre no formato do card e, na amostra, manda a entrada ao /plan. null/ausente = a tela de sempre.
// KINEO-ADS-SIMPLES-2810 — escolhaSampleAvailable: a amostra grátis ainda aberta para ESTA pessoa (régua única, page.tsx); advancedModes: ?mode=full, ?mode=batch, as abas
// KINEO-ADS-SIMPLES-2810 — e os atalhos para eles só para a casa (fundador 28/10: um caminho só para o cliente). Sem a prop = o cliente vê só o modo simples (Escolha).
export default function AdsV2Client({ showRecreate = true, showClip = false, moldura = false, guest = false, initialBalance, classicCredits = null, variations = false, producao = false, sample = false, workspace = null, business = null, entry = null, sampleProbe = false, escolhaInternal = false, escolhaOwnerKey = '', escolhaTestControls = false, escolhaSample = false, escolhaSampleAvailable = false, advancedModes = false }: { /* KINEO-CARDS-ANTES-DO-LOGIN-0411 */ showRecreate?: boolean; showClip?: boolean; moldura?: boolean; guest?: boolean; initialBalance: number | null; classicCredits?: number | null; variations?: boolean; producao?: boolean; sample?: boolean; workspace?: AdsV2WorkspaceProp; business?: AdsBusinessOffer | null; entry?: 'product' | 'ugc' | null; sampleProbe?: boolean; escolhaInternal?: boolean; escolhaOwnerKey?: string; escolhaTestControls?: boolean; escolhaSample?: boolean; escolhaSampleAvailable?: boolean; advancedModes?: boolean }) { // KINEO-ADS-ESCOLHA-PUBLICO-2410 — the server preserves the Studio Ads access/paywall gate. // KINEO-ADS-SIMPLES-2810 — + escolhaSampleAvailable, advancedModes
  const [sampleGone, setSampleGone] = useState(false) // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12
  const [session, setSession] = useState(0)
  const [groupId, setGroupId] = useState<string | null>(null)
  const [groupChecked, setGroupChecked] = useState(!variations)
  const [balance, setBalance] = useState<number | null>(initialBalance)
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [activeWork, setActiveWork] = useState(false)
  const [mode, setMode] = useState<'simple' | 'full' | 'batch' | null>(null) // KINEO-ADS-LOTE-1310 — + 'batch'
  // KINEO-ADS-UX-MARCA-2026-10-10 — a vaga do palco para a PRÉVIA AO VIVO do modo simples: enquanto a pessoa monta o anúncio, o
  // celular 9:16 da prévia ocupa o lugar do palco da casa (que volta no progresso/entrega e no modo completo).
  const [previewSlot, setPreviewSlot] = useState<HTMLDivElement | null>(null)
  const [simplePreview, setSimplePreview] = useState(false)
  // KINEO-ADS-FLUXO-2026-10-13 — a vaga da fileira "Comece deste" (embaixo do quadro), preenchida pela sessão do modo simples.
  const [rowSlot, setRowSlot] = useState<HTMLDivElement | null>(null)
  const lang = useInterfaceLanguage()
  // KINEO-ADS-MARCAS-1510 — as marcas (clientes) do workspace: sem a migration (ready:false) = 'legacy' e a tela de sempre (kit único).
  const marcas = useAdsBrands(!guest) // KINEO-ADS-MARCAS-1510 // KINEO-CARDS-ANTES-DO-LOGIN-0411 — visitante não pergunta (seria 401)
  const [brandDlg, setBrandDlg] = useState<{ brand: AdBrandView | null } | null>(null) // KINEO-ADS-MARCAS-1510 — a janela "Nova marca"/"Editar marca"
  const marcasOn = marcas.state.status === 'ready' && (mode === 'simple' || mode === 'batch') && !(sampleGone && sample) // KINEO-ADS-MARCAS-1510
  // Foco na opção SEGURA ("Keep working"): Enter segurado no "Start over" não apaga tudo por repetição de tecla.
  const confirmRef = useRef<HTMLButtonElement | null>(null)
  const resetBtnRef = useRef<HTMLButtonElement | null>(null)
  // Modo completo = o inglês de sempre; simples (e o instante antes de ler a URL) = a língua da interface.
  const shell = mode === 'full' ? ADS_V2_SIMPLE_COPY.en.shell : pickInterfaceCopy(ADS_V2_SIMPLE_COPY, lang).shell
  const nav = pickInterfaceCopy(ADS_V2_SIMPLE_COPY, lang).shell
  useProductStage('ads') // KINEO-ABAS-PALCO-2026-10-01 — a cor do Ads pinta a tela e a barra lateral
  // KINEO-ADS-PASSAGEM-0511 [fundador 05/11, vídeo: "quando você clica, ele tá passando por aquela parte antiga"] — quem vai à tela nova não vê a vitrine antiga no meio do caminho (fica até a tela carregar).
  const vaiPraTelaNova = (mode === 'simple' || mode === null) && !groupId && ((escolhaInternal && !sample) || escolhaSample) && !!escolhaOwnerKey
  const n9Focus = mode === 'simple' || mode === null ? adsNota9Focus(entry ?? (moldura && guest ? 'product' : null)) : null // KINEO-ADS-NOTA9-2110 — a tela foco: só o modo simples aberto por um card da home (null = o instante antes de ler a URL: o título já nasce certo)
  const n9Head = n9Focus ? ((c) => (n9Focus === 'ugc' ? { title: c.titleUgc, sub: c.subUgc } : { title: c.titleProduct, sub: c.subProduct }))(adsNota9Copy(lang)) : null // KINEO-ADS-NOTA9-2110

  // ?mode=full abre o construtor completo; qualquer outra coisa, o simples.
  useEffect(() => {
    let m: 'simple' | 'full' = 'simple'
    let batch = false // KINEO-ADS-LOTE-1310 — ?mode=batch abre o modo lote
    try {
      if (new URLSearchParams(window.location.search).get('mode') === 'full') m = 'full'
      if (new URLSearchParams(window.location.search).get('mode') === 'batch') batch = true // KINEO-ADS-LOTE-1310
    } catch {
      m = 'simple'
    }
    if (!advancedModes) { m = 'simple'; batch = false } // KINEO-ADS-SIMPLES-2810 — cliente: ?mode=full e ?mode=batch caem no modo simples (os modos secundários ficam escondidos, não apagados)
    setMode(batch ? 'batch' : m)
  }, [advancedModes]) // KINEO-ADS-SIMPLES-2810 — era: [] (a prop vem do servidor e não muda; a dependência só calada o lint)

  // KINEO-ADS-3-VARIACOES-2026-09-30 — retomar o painel das 3: ?group=<id>, ou (sem ?order=) o grupo em andamento mais novo.
  useEffect(() => {
    if (!variations) return
    let cancelled = false
    ;(async () => {
      let wanted: string | null = null
      let hasOrder = false
      try {
        const q = new URLSearchParams(window.location.search)
        const g = q.get('group')
        if (g && /^[0-9a-f-]{36}$/i.test(g)) wanted = g.toLowerCase()
        hasOrder = !!q.get('order') || q.get('mode') === 'batch' // KINEO-ADS-LOTE-1310 — o lote não abre o painel das 3 sozinho
      } catch {
        wanted = null
      }
      if (!wanted && !hasOrder) {
        const r = await api<{ group?: { group_id?: string } | null }>('/api/ads/v2/variations?latest=1')
        if (r.ok && r.data.group && typeof r.data.group.group_id === 'string') wanted = r.data.group.group_id
      }
      if (cancelled) return
      if (wanted) setGroupParam(wanted)
      setGroupId(wanted)
      setGroupChecked(true)
    })()
    return () => {
      cancelled = true
    }
  }, [variations])

  function openGroup(id: string) {
    clearOrderParam()
    setGroupParam(id)
    setGroupId(id)
    setActiveWork(false)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
  }

  const balanceRead = useRef(0)
  const refreshBalance = useCallback(async (announce = true) => {
    const request = ++balanceRead.current
    if (guest) return // KINEO-CARDS-ANTES-DO-LOGIN-0411
    // KINEO-EQUIPE-BUSINESS-2026-10-10 — membro: o saldo que vale é o do DONO (o /api/credits é o da própria conta).
    const r = await api<{ credits?: unknown }>(workspace?.role === 'member' ? '/api/ads/team' : '/api/credits')
    if (request !== balanceRead.current) return
    if (r.ok && typeof r.data.credits === 'number' && Number.isFinite(r.data.credits)) setBalance(r.data.credits)
    else setBalance(null)
    // KINEO-ADS-CONSERTOS-TELA-1410 — o contador da barra de cima (TopBar) só relê o saldo com este evento; sem ele ficava parado depois do débito.
    if (announce) window.dispatchEvent(new CustomEvent('creditsChanged', { detail: 'ads' }))
  }, [workspace?.role, guest])

  useEffect(() => {
    if (confirmingReset) confirmRef.current?.focus()
  }, [confirmingReset])

  // "Get credits" abre /pricing em OUTRA aba (a página guarda fotos e plano só na memória): ao voltar, relê o saldo.
  useEffect(() => {
    if (guest) return // KINEO-CARDS-ANTES-DO-LOGIN-0411
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshBalance()
    }
    const sync = (event: Event) => { if ((event as CustomEvent).detail !== 'ads') void refreshBalance(false) }
    window.addEventListener('creditsChanged', sync)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.removeEventListener('creditsChanged', sync)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refreshBalance, guest])

  // Start over: a sessão velha é desmontada inteira (key muda) e a nova nasce vazia, sem retomar pedido nenhum — no modo simples.
  function startOver() {
    clearOrderParam()
    setModeParam(null)
    setGroupParam(null)
    setGroupId(null)
    setConfirmingReset(false)
    setActiveWork(false)
    setMode('simple')
    setSession((s) => s + 1)
    void refreshBalance()
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 })
  }

  const content = (
    <div className="stu adsw adv2 kps-page adv2q">{/* KINEO-ADS-QUADRO-STUDIO-1510 — .adv2q: o visual do Studio de filmes */}
      <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: ADS_WIZARD_THEME_CSS + ADS_V2_CSS + ADS_V2_VARIATIONS_CSS }} />
      <ProductStageStyles />
      <style dangerouslySetInnerHTML={{ __html: ADS_PANEL_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: ADS_TEAM_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: ADS_FLOW_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: ADS_FONTE_STUDIO_CSS }} />{/* KINEO-ADS-FONTE-STUDIO-1410 — a tipografia do Studio de filmes, por último */}
      {/* KINEO-ADS-QUADRO-STUDIO-1510 — o par de cores do Studio (STAGE_TINT.seedance, em AdsV2Quadro) por cima do par do Ads, e o quadro curto (por último). */}
      <style dangerouslySetInnerHTML={{ __html: ADS_QUADRO_TINT_CSS }} />{/* KINEO-ADS-QUADRO-STUDIO-1510 */}
      <style dangerouslySetInnerHTML={{ __html: ADS_QUADRO_STUDIO_CSS }} />{/* KINEO-ADS-QUADRO-STUDIO-1510 */}
      <style dangerouslySetInnerHTML={{ __html: ADS_PALCO_VOLTAR_CSS }} />{/* KINEO-ADS-PALCO-VOLTAR-1410 — por último: a coluna do quadro é minmax(0,1fr) */}
      <header className="adsw-header adv2-head">
        <div>
          <h1>{n9Head ? n9Head.title : shell.title}</h1>{/* KINEO-ADS-NOTA9-2110 — era: <h1>{shell.title}</h1> */}
          <p className="sub">{moldura ? <UiLabel>Add your product photo or link. Choose a photo before generating your video.</UiLabel> : n9Head ? n9Head.sub : mode === 'full' ? shell.sub : shell.subSimple}</p>{/* KINEO-ADS-NOTA9-2110 */}
          {/* KINEO-ADS-FLUXO-2026-10-13 — as abas do topo: Um anúncio (simples) · Lote (?mode=batch) · Produção (?mode=full). */}
          {mode && !n9Head && advancedModes ? <AdsFlowTabs active={adsV2FlowTabFor(mode)} copy={adsV2FlowCopy(mode === 'full' ? 'en' : lang)} /> : null}{/* KINEO-ADS-NOTA9-2110 — na tela foco as abas moram no "Avançado" */}{/* KINEO-ADS-SIMPLES-2810 — abas Lote/Produção só para a casa */}
          {/* KINEO-ADS-V2-VIRADA-2026-09-29 — o assistente antigo continua existindo como opção clássica (discreto, <a> sem prefetch). */}
          {/* KINEO-ADS-AMOSTRA-2026-10-09 — o clássico é pago: a amostra não mostra o atalho. */}
          {!sample && classicCredits !== null && mode === 'full' && advancedModes ? (/* KINEO-ADS-SIMPLES-2810 — o clássico só para a casa */
            <p className="adv2-classic">
              <a href="/ads/new?classic=1">Prefer a narrated 35-second ad? Use the classic maker ({classicCredits} credits)</a>
            </p>
          ) : null}
          {mode && !n9Head && advancedModes ? (/* KINEO-ADS-NOTA9-2110 — "I prefer to fill in everything myself" também vai para o "Avançado" na tela foco */ /* KINEO-ADS-SIMPLES-2810 — o atalho do construtor completo só para a casa */
            <p className="adv2-classic">
              <a href={mode === 'simple' ? '/ads/v2?mode=full' : '/ads/v2'}>{mode === 'simple' ? nav.toFull : nav.toSimple}</a>
            </p>
          ) : null}
          {/* KINEO-ADS-LOTE-1310 — o modo lote: vários anúncios de uma vez (a conta sem o Studio Ads vê a oferta do Business lá dentro). */}
          {/* KINEO-ADS-FLUXO-2026-10-13 — o atalho do lote virou a aba "Lote" (AdsFlowTabs, logo acima). */}
          {workspace?.role === 'member' ? (
            <p className="adv2-team" role="status">
              <UiLabel>Working in</UiLabel> <b>{workspace.ownerLabel ?? 'your team'}</b>
              <UiLabel>'s workspace</UiLabel> — <UiLabel>credits</UiLabel>: {balance === null ? '…' : balance}
              <a href="/ads/team"><UiLabel>Team</UiLabel></a>
            </p>
          ) : workspace?.teamOwner ? (
            <p className="adv2-classic">
              <a href="/ads/team"><UiLabel>Team — invite teammates to make ads with your credits</UiLabel></a>
            </p>
          ) : null}
          {producao && !n9Head ? (/* KINEO-ADS-NOTA9-2110 — o atalho da Produção vai para o "Avançado" na tela foco */
            <p className="adv2-classic">
              <a href="/ads/producao"><UiLabel>New: Production — one character, shot by shot, with your logo</UiLabel></a>
            </p>
          ) : null}
        </div>
        <button ref={resetBtnRef} type="button" className="adsw-btn ghost small" aria-expanded={confirmingReset} aria-controls="adv2-reset" onClick={() => setConfirmingReset(true)}>
          {shell.startOver}
        </button>
      </header>
      {confirmingReset ? (
        <div id="adv2-reset" className="adv2-confirm" role="alertdialog" aria-labelledby="adv2-reset-t" aria-describedby="adv2-reset-d">
          <p id="adv2-reset-t"><b>{shell.confirmTitle}</b></p>
          <p id="adv2-reset-d">
            {shell.confirmBody}
            {activeWork ? shell.activeNote : ''}
          </p>
          <div className="adv2-actions" style={{ marginTop: 0 }}>
            <button type="button" className="adsw-btn small" onClick={startOver}>{shell.yes}</button>
            <button ref={confirmRef} type="button" className="adsw-btn ghost small" onClick={() => { setConfirmingReset(false); resetBtnRef.current?.focus() }}>{shell.keep}</button>
          </div>
        </div>
      ) : null}
      {groupId && mode ? (
        <VariationsBoard key={groupId} groupId={groupId} lang={mode === 'full' ? 'en' : lang} onBalance={refreshBalance} onAnother={startOver} />
      ) : null}
      {groupId || !groupChecked ? null : (
      // KINEO-ABAS-PALCO-2026-10-01 — o formato do Studio: o montador é o quadro de engenharia; o palco mostra anúncios da casa.
      <div className={moldura ? "kps-grid rc-workspace" : "kps-grid"}>
      <div className={moldura ? "kps-panel rc-panel" : "kps-panel"}>
      {/* KINEO-ADS-MARCAS-1510 — "Marca: X ▾" no topo do formulário (a caixa do motor do "Make a film"): escolher a marca preenche o kit do anúncio novo. */}
      {marcasOn && marcas.state.status === 'ready' ? <AdsBrandSwitcher lang={lang} state={marcas.state} selected={marcas.selected} onSelect={marcas.select} onNew={() => setBrandDlg({ brand: null })} onEdit={(b) => setBrandDlg({ brand: b })} /> : null}{/* KINEO-ADS-MARCAS-1510 */}
      {/* KINEO-ADS-SEM-PRECO-0411 — sem preço na tela de trabalho. */}
      {/* KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — a amostra já foi usada: a oferta do Business no lugar da sessão (e do erro genérico). */}
      {sampleGone && sample && business && mode ? (
        <AdsAfterSampleOffer lang={mode === 'full' ? 'en' : lang} business={business} />
      ) : mode === 'full' ? (
        <AdsV2Session
          key={session}
          resume={session === 0}
          balance={balance}
          onBalance={refreshBalance}
          onActive={setActiveWork}
          onAskStartOver={() => setConfirmingReset(true)}
          variations={variations}
          onVariationsStarted={openGroup}
          sample={sample}
          businessOffer={business}
          sampleProbe={sampleProbe} /* KINEO-UGC-AJUSTES-2010 */
          onSampleGone={() => setSampleGone(true)}
        />
      ) : mode === 'batch' ? (
        <AdsV2BatchSession key={session} balance={balance} onBalance={refreshBalance} sample={sample} business={business} brandId={marcasOn ? marcas.selectedId : null} />/* KINEO-ADS-MARCAS-1510 — o lote inteiro sai na marca escolhida */
      ) : mode === 'simple' ? (
        <AdsV2SimpleSession
          moldura={moldura}
          key={`${session}:${entry ?? ''}`} /* KINEO-ADS-QUALIDADE-2110 — outra entrada da home (?entry=ugc|product) = um pedido NOVO (remonta); era: key={session} */
          guest={guest} /* KINEO-CARDS-ANTES-DO-LOGIN-0411 */
          resume={session === 0}
          escolhaInternal={escolhaInternal} escolhaSample={escolhaSample} escolhaOwnerKey={escolhaOwnerKey} escolhaTestControls={escolhaTestControls} /* KINEO-ADS-ESCOLHA-2310 */
          escolhaSampleAvailable={escolhaSampleAvailable} /* KINEO-ADS-SIMPLES-2810 — a amostra desta pessoa (régua única), não o interruptor geral */
          oneTimeMember={workspace?.role === 'member'} /* KINEO-COMPRA-AVULSA-2410 — a member uses the owner's credits and must not buy for their own account here. */
          lang={lang}
          balance={balance}
          onBalance={refreshBalance}
          onActive={setActiveWork}
          onAskStartOver={() => setConfirmingReset(true)}
          variations={variations}
          onVariationsStarted={openGroup}
          sample={sample}
          previewSlot={previewSlot}
          onPreview={setSimplePreview}
          business={business}
          onSampleGone={() => setSampleGone(true)}
          entry={entry} /* KINEO-HOME-3-CARDS-1910 */
          sampleProbe={sampleProbe} /* KINEO-UGC-AJUSTES-2010 */
          producao={producao} /* KINEO-ADS-NOTA9-2110 — o link da Produção dentro do "Avançado" da tela foco */
          rowSlot={rowSlot}
          marcas={{ mode: marcas.state.status === 'ready' ? (marcasOn ? 'ready' : 'legacy') : marcas.state.status, list: marcas.brands, selected: marcasOn ? marcas.selected : null, onPick: marcas.select, onSave: marcas.save }} // KINEO-ADS-MARCAS-1510 — 'legacy' = o kit único de sempre
        />
      ) : null}
      </div>
        {mode === 'simple' ? <div ref={setPreviewSlot} className={moldura ? "adv2s-slot rc-reference" : "adv2s-slot"} /> : null}
        {vaiPraTelaNova || (mode === 'simple' && simplePreview) ? null : <ProductStage name={shell.title} desc={mode === 'full' ? shell.sub : shell.subSimple} items={ADS_HOUSE_STAGE} wide />}
      </div>
      )}
      {/* KINEO-ADS-FLUXO-2026-10-13 — no modo simples, enquanto a pessoa monta, a fileira da casa vira "Comece deste" (a sessão preenche a vaga). */}
      {mode === 'simple' && !groupId ? <div ref={setRowSlot} className="adv2f-rowslot" /> : null}
      {/* KINEO-ADS-MARCAS-1510 — "Seus anúncios": os que começaram, filtráveis por marca (cada pedido grava brand_id). */}
      {!guest && (mode === 'simple' || mode === 'batch') && !groupId && marcas.state.status !== 'loading' && !(sampleGone && sample) ? <AdsBrandOrders lang={lang} brands={marcas.brands} brandsOn={marcasOn} refreshKey={activeWork ? 1 : 0} /> : null}{/* KINEO-ADS-MARCAS-1510 */}
      {brandDlg && marcas.state.status === 'ready' ? <AdsBrandDialog lang={lang} brand={brandDlg.brand} canArchive={marcas.state.role === 'owner'} limit={marcas.state.limit} onSave={marcas.save} onArchive={marcas.archive} onClose={() => setBrandDlg(null)} /> : null}{/* KINEO-ADS-MARCAS-1510 */}
      {vaiPraTelaNova || (mode === 'simple' && simplePreview && !groupId) ? null : (
      <ProductRow title="Made on Kineo" sub="Three looks of the same product, ready to A/B test." items={ADS_HOUSE_STAGE.map((x) => ({ title: x.title, image: x.poster! }))} wide />
      )}
    </div>
  )
  return moldura ? <AdsMoldura guest={guest} showRecreate={showRecreate} showClip={showClip}>{content}</AdsMoldura> : content
}

// ─── a sessão: todo dado do anúncio mora aqui ────────────────────────────────────────────────

function AdsV2Session({
  resume,
  balance,
  onBalance,
  onActive,
  onAskStartOver,
  variations = false,
  onVariationsStarted,
  sample = false,
  businessOffer = null,
  sampleProbe = false, // KINEO-UGC-AJUSTES-2010
  onSampleGone,
}: {
  resume: boolean
  balance: number | null
  onBalance: () => Promise<void>
  onActive: (active: boolean) => void
  onAskStartOver: () => void
  variations?: boolean
  onVariationsStarted?: (groupId: string) => void
  /** KINEO-ADS-AMOSTRA-2026-10-09 — a amostra grátis (modo completo = inglês). */
  sample?: boolean
  /** KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — a oferta do Business (só com a amostra) e o aviso "amostra já usada" para o invólucro. */
  businessOffer?: AdsBusinessOffer | null
  /** KINEO-UGC-AJUSTES-2010 — o teste interno da amostra (?sample_probe=1 no /plan e no /start). */
  sampleProbe?: boolean // KINEO-UGC-AJUSTES-2010
  onSampleGone?: () => void
}) {
  const scopy: AdsSampleCopy | null = sample ? (ADS_V2_CLOSE_REAL_LIVE ? { ...adsSampleCopy('en'), note: adsSampleCopy('en').closeReal } : adsSampleCopy('en')) : null // KINEO-CLOSE-REAL-1910 — a amostra é o Close real (o /plan força o formato também na Produção); era: const scopy: AdsSampleCopy | null = sample ? adsSampleCopy('en') : null
  // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — quem entrou pela amostra e já a usou recebe 403 'no_access' (rotas do v2) ou 402 'paid_feature' (envio de foto):
  // em vez do erro genérico, o invólucro mostra a oferta do Business. Assinante/passe/interna nunca entram com sample=true.
  const acopy = adsAfterSampleCopy('en')
  const sampleGone = (code: string | null | undefined): boolean => {
    if (!sample || code !== 'no_access') return false
    onSampleGone?.()
    return true
  }
  const failText = (r: { code: string; body: Record<string, unknown> }): string | null => (sampleGone(r.code) ? null : apiError(r))
  const uploadGone = (e: unknown): boolean => (e instanceof AdsUploadError && e.reason === 'paid_feature' ? sampleGone('no_access') : false)
  const kling4Availability = useKling4PaidAvailability()
  const [sampleCap, setSampleCap] = useState(false)
  const [phase, setPhase] = useState<Phase>(resume ? 'loading' : 'build')
  const [tier, setTier] = useState<AdsV2Tier | null>(null)
  // KINEO-ESTILOS-PRODUTO-2026-10-09 — null = segue a sugestão do setor escolhido; a pessoa escolheu = vale a escolha dela.
  const [styleChoice, setStyleChoice] = useState<AdsV2StyleChoice | null>(null)
  // KINEO-ATOR-ANUNCIO-2026-10-09 — o ator começa desligado (a pessoa liga; nada muda para quem não liga).
  const [presenterChoice, setPresenterChoice] = useState(false)
  // KINEO-ATORES-IA-2026-10-13 — o apresentador escolhido na biblioteca (null = "Surprise me", o sorteio de sempre).
  const [presenterPick, setPresenterPick] = useState<string | null>(null)
  // KINEO-ADS-3-VARIACOES-2026-09-30 — "3 variações" ligada (só aparece com a opção liberada para a conta).
  const [three, setThree] = useState(false)
  const [business, setBusiness] = useState('')
  const [sentence, setSentence] = useState('')
  const [scene, setScene] = useState('') // KINEO-ADS-CENA-2026-10-13 — "Where does your product appear?" (opcional; loja/outro, Comercial/Premium)
  const [link, setLink] = useState('')
  const [sector, setSector] = useState<AdsV2ScreenSector | null>(null)
  const [logo, setLogo] = useState<LogoItem | null>(null)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  // Leitura fresca das fotos para quem roda no fim de um await longo (o planAd): `photos` do fechamento é o da renderização.
  const photosRef = useRef<PhotoItem[]>([])
  photosRef.current = photos
  const [previewPhotoKey, setPreviewPhotoKey] = useState<string | null>(null)
  const [photoNote, setPhotoNote] = useState<string | null>(null)
  const [card, setCard] = useState<CardFields>(DEFAULT_CARD)
  const [cardUpload, setCardUpload] = useState<{ sig: string; footageId: string } | null>(null)
  const [draft, setDraft] = useState<{ id: string; key: string } | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const { previousPlan, rememberPlan } = usePlanComparison()
  const [narrationOn, setNarrationOn] = useState(true)
  const [busy, setBusy] = useState<null | 'plan' | 'start' | 'check' | 'voice' | 'redo'>(null)
  const [busyNote, setBusyNote] = useState<string | null>(null)
  const [buildError, setBuildError] = useState<string | null>(null)
  const [planError, setPlanError] = useState<string | null>(null)
  const [checkNote, setCheckNote] = useState<string | null>(null)
  const [order, setOrder] = useState<OrderView | null>(null)
  const [video, setVideo] = useState<VideoInfo | null>(null)
  const [pollNote, setPollNote] = useState<string | null>(null)
  const [redoAsk, setRedoAsk] = useState<number | null>(null)
  const [redoError, setRedoError] = useState<string | null>(null)
  const [redoNote, setRedoNote] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [downloadNote, setDownloadNote] = useState<string | null>(null)
  const [notReady, setNotReady] = useState(false)

  const aliveRef = useRef(true)
  const pollDesdeRef = useRef<{ id: string; t: number } | null>(null) // KINEO-FILME-RAPIDO-1710 · polling — desde quando ESTE pedido está sendo acompanhado
  // Revisão (29/09): uma seleção por vez — o limite de 2 vídeos é contado sobre `photos`, que só atualiza na próxima
  // renderização; duas seleções seguidas durante a leitura de um vídeo passavam de 2.
  const addingRef = useRef(false)
  const pollRef = useRef<number | null>(null)
  const currentOrderRef = useRef<string | null>(null)
  const urlsRef = useRef<Set<string>>(new Set())
  const cardCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const headingRef = useRef<HTMLHeadingElement | null>(null)
  usePremiereBeacon(phase === 'delivered', 'ads') // KINEO-ESTREIA-3110 — título da aba / aviso quando o anúncio fica pronto com a aba escondida
  const planHeadingRef = useRef<HTMLHeadingElement | null>(null)

  // Desmontar (Start over ou sair da página): nada que chegue depois mexe na tela, na URL ou no saldo; o poll para.
  useEffect(() => {
    aliveRef.current = true
    const urls = urlsRef.current
    return () => {
      aliveRef.current = false
      currentOrderRef.current = null
      if (pollRef.current) window.clearTimeout(pollRef.current)
      pollRef.current = null
      for (const u of urls) {
        try { URL.revokeObjectURL(u) } catch { /* ignore */ }
      }
      urls.clear()
    }
  }, [])

  const cost = tier ? adsV2Credits(tier, ADS_V2_SCREEN_SECONDS, kling4Availability?.paidLive === true) : null
  // KINEO-ESTILOS-PRODUTO-2026-10-09 — sugestão pelo setor escolhido (sem setor = sem efeito); o efeito vai na foto marcada
  // como Product (sem foto de produto, o servidor ignora o estilo e o anúncio sai como antes).
  const styleSuggested: AdsV2StyleChoice = sector ? adsV2SuggestedStyle(sector) : 'none'
  const style: AdsV2StyleChoice = ADS_V2_STYLES_PUBLIC ? styleChoice ?? styleSuggested : 'none'
  // KINEO-ATOR-ANUNCIO-2026-10-09 — o ator fala a narração e segura a foto marcada como Product: sem voz ou sem foto de
  // produto, o cartão fica desligado com o motivo à vista (o servidor recusaria com 400 presenter_needs_voice_and_product).
  const presenterHasProduct = photos.some((p) => p.kind === 'product' && !p.video)
  const presenterWhy: string | null = !narrationOn ? ADS_V2_PRESENTER_COPY.en.needsVoice : !presenterHasProduct ? ADS_V2_PRESENTER_COPY.en.needsProduct : null
  const presenterOn = ADS_V2_PRESENTER_PUBLIC && presenterChoice && presenterWhy === null
  const composed = composeSentence(business, sentence)
  const linkNorm = normalizeLink(link)

  const planSigBase = useMemo(
    () =>
      JSON.stringify({
        tier,
        composed,
        link: linkNorm,
        sector,
        logo: logo?.footageId ?? null,
        photos: photos.map((p) => [p.key, p.kind, focalSig(p)]),
        style,
        presenter: presenterOn,
      }),
    [tier, composed, linkNorm, sector, logo?.footageId, photos, style, presenterOn],
  )
  // KINEO-ATORES-IA-2026-10-13 — trocar o apresentador pede plano novo; sem escolha, a assinatura é a de antes.
  const planSig = presenterOn && presenterPick ? `${planSigBase}|presenter:${presenterPick}` : planSigBase
  const cardSig = JSON.stringify({ business: business.trim(), ...card, logo: logo?.footageId ?? null })
  const planFresh = !!plan && plan.sig === planSig

  const missing: string[] = []
  if (!tier) missing.push('Choose a level.')
  if (!business.trim()) missing.push('Write your business name.')
  if (!composed && !linkNorm) missing.push('Write one sentence about your business, or paste its link.')
  if (composed === 'too_long') missing.push('Shorten your sentence (400 characters, business name included).')
  if (!sector) missing.push('Choose the kind of business.')
  if (!logo?.footageId) missing.push(logo?.busy ? 'Wait for your logo to finish uploading.' : 'Add your logo.')
  if (photos.length < ADS_V2_MIN_PHOTOS) missing.push(`Add ${ADS_V2_MIN_PHOTOS - photos.length} more photo${ADS_V2_MIN_PHOTOS - photos.length === 1 ? '' : 's'} (${ADS_V2_MIN_PHOTOS} to ${ADS_V2_MAX_PHOTOS}).`)
  if (photos.some((p) => !p.kind)) missing.push('Mark what each photo shows.')
  if (photos.length > 0 && photos.every((p) => p.video)) missing.push('Add at least 1 photo along with your videos.')

  // ── URL, poll e vista do pedido ──────────────────────────────────────────────────────────

  function setOrderParam(id: string) {
    if (!aliveRef.current) return
    try {
      const u = new URL(window.location.href)
      u.searchParams.set('order', id)
      window.history.replaceState(null, '', u.toString())
    } catch {
      /* ignore */
    }
  }

  function schedulePoll(orderId: string, ms: number) {
    if (!aliveRef.current) return
    if (pollRef.current) window.clearTimeout(pollRef.current)
    pollRef.current = window.setTimeout(() => {
      void pollOnce(orderId)
    }, ms)
  }

  function applyView(v: StatusView) {
    if (!aliveRef.current || currentOrderRef.current !== v.order_id) return
    setOrder({
      order_id: v.order_id,
      status: v.status,
      tier: v.tier,
      seconds: v.seconds,
      credits: v.credits,
      video_id: v.video_id,
      error: v.error,
      parent_order_id: v.parent_order_id,
      shots: Array.isArray(v.shots) ? v.shots : [],
      ...(v.first_redo_free === true ? { first_redo_free: true } : {}), // KINEO-ADS-REFACAO-ATOR-1410 — o /status disse que a próxima refação é grátis
    })
    if ('video' in v) setVideo(v.video ?? null)
    if (isActiveOrderStatus(v.status)) {
      setPhase('progress')
      onActive(true)
      if (pollDesdeRef.current?.id !== v.order_id) pollDesdeRef.current = { id: v.order_id, t: Date.now() } // KINEO-FILME-RAPIDO-1710 · polling
      schedulePoll(v.order_id, intervaloDePoll(pollDesdeRef.current.t, Date.now(), POLL_RAPIDO_ADS_MS, POLL_MS)) // KINEO-FILME-RAPIDO-1710 · polling — era: schedulePoll(v.order_id, POLL_MS)
    } else if (v.status === 'delivered') {
      setPhase('delivered')
      onActive(false)
      void onBalance()
    } else if (v.status === 'failed' || v.status === 'cancelled') {
      setPhase('failed')
      onActive(false)
      void onBalance()
    } else {
      setPhase('build')
    }
  }

  function adoptOrder(v: StatusView) {
    if (!aliveRef.current) return
    currentOrderRef.current = v.order_id
    setOrderParam(v.order_id)
    setRedoAsk(null)
    setRedoError(null)
    applyView(v)
  }

  async function pollOnce(orderId: string) {
    if (!aliveRef.current || currentOrderRef.current !== orderId) return
    const r = await api<StatusView>(`/api/ads/v2/status?order_id=${encodeURIComponent(orderId)}`)
    if (!aliveRef.current || currentOrderRef.current !== orderId) return
    if (!r.ok) {
      if (r.code === 'order_not_found' || r.code === 'unauthenticated') {
        setPollNote(apiError(r))
        return
      }
      setPollNote('We lost contact for a moment. Still checking: your ad keeps being made either way.')
      schedulePoll(orderId, POLL_RETRY_MS)
      return
    }
    setPollNote(null)
    applyView(r.data)
  }

  // Retomar (só a 1ª sessão): ?order=<id> ou o anúncio em andamento mais novo. Rascunho/plano velho NUNCA volta.
  useEffect(() => {
    if (!resume) return
    let cancelled = false
    ;(async () => {
      let wanted: string | null = null
      try {
        const q = new URLSearchParams(window.location.search).get('order')
        if (q && UUID_RE.test(q)) wanted = q.toLowerCase()
      } catch {
        wanted = null
      }
      if (!wanted) {
        const list = await api<{ orders?: { id: string; status: string }[] }>('/api/ads/v2/orders')
        if (cancelled || !aliveRef.current) return
        if (!list.ok) {
          if (list.code === 'not_ready') setNotReady(true)
          setPhase('build')
          return
        }
        const active = (list.data.orders ?? []).find((o) => isActiveOrderStatus(o.status))
        wanted = active ? active.id : null
      }
      if (!wanted) {
        setPhase('build')
        return
      }
      const one = await api<{ order?: StatusView }>(`/api/ads/v2/orders?id=${encodeURIComponent(wanted)}`)
      if (cancelled || !aliveRef.current) return
      const v = one.ok ? one.data.order : undefined
      if (!v || v.status === 'draft' || v.status === 'planned') {
        if (!one.ok && one.code === 'not_ready') setNotReady(true)
        clearOrderParam()
        setPhase('build')
        return
      }
      adoptOrder(v)
      if (!isActiveOrderStatus(v.status)) void pollOnce(v.order_id)
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume])

  // Foco no título da fase nova (leitor de tela e teclado acompanham a troca).
  useEffect(() => {
    if (phase === 'progress' || phase === 'delivered' || phase === 'failed') headingRef.current?.focus()
  }, [phase])

  // Prévia do cartão final (logo real + o que a pessoa escreveu).
  useEffect(() => {
    const canvas = cardCanvasRef.current
    if (!canvas || phase !== 'build') return
    let stop = false
    ;(async () => {
      let img: HTMLImageElement | null = null
      if (logo?.localUrl) {
        try { img = await loadLogoImage(logo.localUrl) } catch { img = null }
      }
      if (stop) return
      try {
        drawEndCard(canvas, { logo: img, business: business.trim(), offer: card.offer.trim(), ctaLabel: card.cta.trim(), contact: card.contact.trim(), accent: card.color })
      } catch {
        /* navegador sem canvas: a prévia fica vazia; o envio mostra o erro */
      }
    })()
    return () => {
      stop = true
    }
  }, [phase, logo?.localUrl, business, card])

  // ── arquivos ─────────────────────────────────────────────────────────────────────────────

  function trackUrl(u: string) {
    urlsRef.current.add(u)
    return u
  }
  function dropUrl(u: string | null | undefined) {
    if (!u) return
    try { URL.revokeObjectURL(u) } catch { /* ignore */ }
    urlsRef.current.delete(u)
  }

  async function chooseLogo(file: File | undefined) {
    if (!file) return
    setBuildError(null)
    const previous = logo?.localUrl
    setLogo({ footageId: null, localUrl: null, busy: true, error: null })
    try {
      const up = await uploadFootage(file, { isLogo: true })
      if (!aliveRef.current) return
      dropUrl(previous)
      setLogo({ footageId: up.footageId, localUrl: up.localUrl ? trackUrl(up.localUrl) : up.url, busy: false, error: null })
    } catch (e) {
      if (!aliveRef.current) return
      if (uploadGone(e)) return // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12
      setLogo({ footageId: null, localUrl: null, busy: false, error: e instanceof AdsUploadError ? e.message : 'The logo did not upload. Try again.' })
    }
  }

  async function addPhotos(list: FileList | null) {
    if (!list || !list.length) return
    if (addingRef.current) {
      setPhotoNote('Wait: we are still reading the files you just added. Then add these again.')
      return
    }
    addingRef.current = true
    try {
      await addPhotosNow(list)
    } finally {
      addingRef.current = false
    }
  }

  async function addPhotosNow(list: FileList) {
    setPhotoNote(null)
    const photos = photosRef.current
    const room = ADS_V2_MAX_PHOTOS - photos.length
    const files = Array.from(list).slice(0, Math.max(0, room))
    const notes: string[] = []
    if (list.length > room) notes.push(`Only ${ADS_V2_MAX_PHOTOS} photos fit in one ad; the extra ones were left out.`)
    const added: PhotoItem[] = []
    let videosAlready = photos.filter((p) => p.video).length
    for (const f of files) {
      // KINEO-ADS-VIDEO-DO-CLIENTE-2026-09-29 — vídeo: entra COMO VÍDEO quando cabe (mesma regra do modo simples:
      // readVideoForAd); senão, plano B com o motivo: 1 a 3 quadros viram fotos (videoFramesForAd).
      if (f.type.toLowerCase().startsWith('video/') || /\.(mp4|mov|m4v|webm|qt)$/i.test(f.name)) {
        setBusyNote(`Reading ${f.name}…`)
        const read = await readVideoForAd(f, videosAlready)
        if (!aliveRef.current) return
        if (read.kind === 'photos' && read.verdict === 'too_long') {
          notes.push(`${f.name}: the video must be under 10 minutes.`)
          setBusyNote(null)
          continue
        }
        if (read.kind === 'video') {
          videosAlready += 1
          added.push({
            key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: f.name,
            srcUrl: trackUrl(URL.createObjectURL(read.thumb)),
            w: read.width,
            h: read.height,
            fx: 0.5,
            fy: 0.5,
            kind: 'place',
            video: { file: f, seconds: read.seconds, width: read.width, height: read.height, start: read.start },
            uploaded: null,
            busy: false,
            error: null,
          })
        } else {
          added.push(...(await framesAsPhotos(f, `${f.name}: ${VIDEO_AS_PHOTOS_WHY[read.verdict] ?? VIDEO_AS_PHOTOS_WHY.unreadable}`, notes)))
        }
        setBusyNote(null)
        continue
      }
      if (!/^image\/(jpeg|png|webp)$/i.test(f.type) && !/\.(jpe?g|png|webp)$/i.test(f.name)) {
        notes.push(`${f.name}: use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video.`)
        continue
      }
      if (f.size > PHOTO_MAX_BYTES) {
        notes.push(`${f.name}: the photo must be under 50 MB.`)
        continue
      }
      const url = trackUrl(URL.createObjectURL(f))
      try {
        const img = await loadImage(url)
        if (!aliveRef.current) return
        added.push({
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: f.name,
          srcUrl: url,
          w: img.naturalWidth,
          h: img.naturalHeight,
          fx: 0.5,
          fy: 0.5,
          kind: null,
          video: null,
          uploaded: null,
          busy: false,
          error: null,
        })
      } catch {
        dropUrl(url)
        notes.push(`${f.name}: your browser cannot open this photo. Save it as JPG (on iPhone: Settings → Camera → Formats → Most Compatible) and add it again.`)
      }
    }
    if (!aliveRef.current) return
    if (added.length) setPhotos((prev) => [...prev, ...added].slice(0, ADS_V2_MAX_PHOTOS))
    setPhotoNote(notes.length ? notes.join(' ') : null)
  }

  /** Plano B: o vídeo vira 1 a 3 fotos (cada uma a marcar), com o aviso do motivo. */
  async function framesAsPhotos(f: File, why: string, notes: string[]): Promise<PhotoItem[]> {
    const frames = await videoFramesForAd(f)
    const out: PhotoItem[] = []
    for (const fr of frames) {
      const url = trackUrl(URL.createObjectURL(fr))
      try {
        const img = await loadImage(url)
        out.push({ key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, name: fr.name, srcUrl: url, w: img.naturalWidth, h: img.naturalHeight, fx: 0.5, fy: 0.5, kind: null, video: null, uploaded: null, busy: false, error: null })
      } catch {
        dropUrl(url)
      }
    }
    notes.push(out.length ? why : `${f.name}: your browser cannot open this video. Record it in 'Most Compatible' or send photos.`)
    return out
  }

  /** O servidor não conseguiu usar um vídeo como vídeo: ESSE item vira fotos (plano B). Planejar de novo é grátis. */
  async function videoBackToPhotos(footageId: string | null, byKey?: string, why?: string) {
    const target = photosRef.current.find((p) => p.video && (byKey ? p.key === byKey : p.uploaded?.footageId === footageId))
    if (!target?.video) return
    const notes: string[] = []
    const frames = await framesAsPhotos(target.video.file, `${target.name}: ${why ?? 'we could not use this video as video on our side, so it now goes in as photos taken from it. Mark them and plan again (free).'}`, notes)
    if (!aliveRef.current) return
    setPhotos((prev) => {
      const i = prev.findIndex((p) => p.key === target.key)
      if (i < 0) return prev
      const next = prev.slice()
      next.splice(i, 1, ...frames)
      return next.slice(0, ADS_V2_MAX_PHOTOS)
    })
    dropUrl(target.srcUrl)
    setPhotoNote(notes.join(' '))
  }

  function updatePhoto(key: string, patch: Partial<PhotoItem>) {
    setPhotos((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)))
  }
  function removePhoto(key: string) {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.key === key)
      if (gone) dropUrl(gone.srcUrl)
      return prev.filter((p) => p.key !== key)
    })
  }
  function movePhotoUp(key: string) {
    setPhotos((prev) => {
      const i = prev.findIndex((p) => p.key === key)
      if (i <= 0) return prev
      const next = prev.slice()
      ;[next[i - 1], next[i]] = [next[i], next[i - 1]]
      return next
    })
  }

  /**
   * Recorta e sobe (um por vez) toda foto cujo enquadramento mudou desde o último envio.
   * KINEO-ADS-VIDEO-DO-CLIENTE-2026-09-29 — o vídeo sobe ORIGINAL (uma vez) e vai em `videos` com o trecho e o foco.
   */
  async function ensurePhotosUploaded(): Promise<{ photos: { footage_id: string; kind: AdsV2ScreenPhotoKind }[]; videos: { footage_id: string; start: number; focus_x: number; focus_y: number; width: number; height: number }[] } | null> {
    const out: { footage_id: string; kind: AdsV2ScreenPhotoKind }[] = []
    const videos: { footage_id: string; start: number; focus_x: number; focus_y: number; width: number; height: number }[] = []
    const push = (p: PhotoItem, footageId: string) => {
      if (p.video) videos.push({ footage_id: footageId, start: p.video.start, focus_x: p.fx, focus_y: p.fy, width: p.video.width, height: p.video.height })
      else out.push({ footage_id: footageId, kind: p.kind as AdsV2ScreenPhotoKind })
    }
    let n = 0
    for (const p of photos) {
      n += 1
      const sig = uploadSig(p)
      if (p.uploaded && p.uploaded.sig === sig) {
        push(p, p.uploaded.footageId)
        continue
      }
      setBusyNote(p.video ? `Uploading video ${n} of ${photos.length}…` : `Framing and uploading photo ${n} of ${photos.length}…`)
      updatePhoto(p.key, { busy: true, error: null })
      try {
        const file = p.video ? p.video.file : await cropToVertical(p)
        const up = await uploadFootage(file)
        if (!aliveRef.current) return null
        updatePhoto(p.key, { busy: false, uploaded: { sig, footageId: up.footageId } })
        push(p, up.footageId)
      } catch (e) {
        if (!aliveRef.current) return null
        if (uploadGone(e)) return null // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12
        const msg = e instanceof AdsUploadError ? e.message : 'This photo could not be framed and uploaded. Try again, or add it again as JPG.'
        updatePhoto(p.key, { busy: false, error: msg })
        setPlanError(`Photo ${n}: ${msg}`)
        return null
      }
    }
    return { photos: out, videos }
  }

  /** Desenha o cartão final (logo real) e sobe como PNG — só se mudou desde o último envio. */
  async function ensureCard(): Promise<{ sig: string; footageId: string } | null> {
    if (cardUpload && cardUpload.sig === cardSig) return cardUpload
    if (!logo?.localUrl) {
      setPlanError('Add your logo again: we need it to draw your last frame.')
      return null
    }
    setBusyNote('Drawing your last frame…')
    try {
      const img = await loadLogoImage(logo.localUrl)
      const canvas = document.createElement('canvas')
      drawEndCard(canvas, { logo: img, business: business.trim(), offer: card.offer.trim(), ctaLabel: card.cta.trim(), contact: card.contact.trim(), accent: card.color })
      const file = await toPngFile(canvas)
      const up = await uploadFootage(file)
      if (!aliveRef.current) return null
      const done = { sig: cardSig, footageId: up.footageId }
      setCardUpload(done)
      return done
    } catch (e) {
      if (!aliveRef.current) return null
      if (uploadGone(e)) return null // KINEO-BUSINESS-POS-AMOSTRA-2026-10-12
      setPlanError(e instanceof AdsUploadError ? e.message : 'We could not draw your last frame. Add the logo again as PNG or JPG and try again.')
      return null
    }
  }

  /**
   * Chave do rascunho: nível + frase + link + NARRAÇÃO. O /plan escreve a voz só se order.narration for true, e o
   * PATCH recusa religar a voz num plano feito sem ela (replan_needed): religar = rascunho novo com a voz ligada.
   */
  const draftKey = (voice: boolean) => JSON.stringify({ tier, composed, link: linkNorm, voice })

  /** Rascunho no servidor para esta combinação de nível + frase + link + narração (mudou = rascunho novo). */
  async function ensureDraft(): Promise<string | null> {
    const key = draftKey(narrationOn)
    if (draft && draft.key === key) return draft.id
    setBusyNote('Saving your ad…')
    const sceneSent = (sector === 'store' || sector === 'other') && tier !== null && adsV2SceneAllowed(tier) ? sanitizeAdsV2Scene(scene) : '' // KINEO-ADS-CENA-2026-10-13
    const cenaBody = sceneSent ? { scene: sceneSent, ...(sector === 'store' ? { kind: 'product' } : {}) } : {} // KINEO-ADS-CENA-2026-10-13
    const r = await api<{ order_id: string }>('/api/ads/v2/orders', {
      method: 'POST',
      body: { tier, seconds: ADS_V2_SCREEN_SECONDS, sector, sentence: composed && composed !== 'too_long' ? composed : null, link: linkNorm || null, /* KINEO-ADS-CENA-2026-10-13 */ ...cenaBody, narration: narrationOn },
    })
    if (!aliveRef.current) return null
    if (!r.ok && adsV2SceneErrorText(r.code, 'en')) { setPlanError(adsV2SceneErrorText(r.code, 'en')); return null } // KINEO-ADS-CENA-2026-10-13
    if (!r.ok) {
      if (r.code === 'not_ready') setNotReady(true)
      setPlanError(failText(r))
      return null
    }
    setDraft({ id: r.data.order_id, key })
    return r.data.order_id
  }

  // ── plano, início, checagem grátis, narração ─────────────────────────────────────────────

  /** Vídeos além do limite (2) viram fotos ANTES de subir — o /plan recusaria (too_many_videos). */
  async function videosPastLimitToPhotos(): Promise<boolean> {
    const extra = photosRef.current.filter((p) => p.video).slice(ADS_V2_PLAN_MAX_VIDEOS)
    for (const p of extra) await videoBackToPhotos(null, p.key, 'up to 2 videos go in as video; this one now goes in as photos taken from it. Mark them and plan again (free).')
    return extra.length > 0
  }

  async function planAd() {
    if (busy || missing.length) return
    setBusy('plan')
    setPlanError(null)
    setCheckNote(null)
    try {
      if (await videosPastLimitToPhotos()) return
      const sigAtStart = planSig
      const media = await ensurePhotosUploaded()
      if (!media || !aliveRef.current) return
      const { photos: uploaded, videos } = media
      const cardDone = await ensureCard()
      if (!cardDone || !aliveRef.current) return
      const orderId = await ensureDraft()
      if (!orderId || !aliveRef.current) return
      setBusyNote('Planning your shots, the words on screen and the voice-over…')
      const r = await api<PlanResponse>(adsV2ProbeUrl('/api/ads/v2/plan', sampleProbe), { // KINEO-UGC-AJUSTES-2010 — era: api<PlanResponse>('/api/ads/v2/plan', {
        method: 'POST',
        body: { order_id: orderId, sector, logo_footage_id: logo?.footageId, ...(presenterOn ? { presenter: true } : {}), photos: uploaded, videos, card_footage_id: cardDone.footageId, ...(style !== 'none' ? { style } : {}), ...(presenterOn && presenterPick ? { presenter_id: presenterPick } : {}) },
      })
      if (!aliveRef.current) return
      if (!r.ok) {
        if (r.code === 'not_ready') setNotReady(true)
        if (VIDEO_TO_PHOTOS_CODES.includes(r.code)) void videoBackToPhotos(typeof r.body.footage_id === 'string' ? r.body.footage_id : null)
        if (r.code === 'too_many_videos') void videosPastLimitToPhotos()
        if (r.code === 'not_editable') setDraft(null)
        setPlanError(failText(r))
        return
      }
      rememberPlan(r.data)
      setPlan({ ...r.data, sig: sigAtStart, cardSig: cardDone.sig })
      window.setTimeout(() => planHeadingRef.current?.focus(), 30)
    } finally {
      if (aliveRef.current) {
        setBusy(null)
        setBusyNote(null)
      }
    }
  }

  async function toggleNarration() {
    if (!plan || busy) return
    setPlanError(null)
    const want = !narrationOn
    // Voz de volta num plano feito SEM narração: não há texto para falar (o PATCH devolveria replan_needed). O plano
    // fica velho e o próximo "Plan my ad" nasce num rascunho novo com a voz ligada (draftKey muda).
    if (want && !(typeof plan.narration === 'string' && plan.narration.trim())) {
      setNarrationOn(true)
      setPlan(null)
      setCheckNote('Voice-over on. Plan your ad again to write it: planning is free.')
      return
    }
    setBusy('voice')
    const r = await api<{ narration: boolean }>('/api/ads/v2/orders', { method: 'PATCH', body: { order_id: plan.order_id, narration: want } })
    if (!aliveRef.current) return
    setBusy(null)
    if (!r.ok) {
      setPlanError(failText(r))
      return
    }
    const on = r.data.narration === true
    setNarrationOn(on)
    // O rascunho do servidor agora tem esta narração: a chave acompanha (replanejar reusa o mesmo rascunho).
    setDraft((d) => (d && d.id === plan.order_id ? { ...d, key: draftKey(on) } : d))
  }

  /** O cartão mudou depois do plano: sobe o novo e troca no pedido (sem planejar de novo). */
  async function syncCard(p: Plan): Promise<boolean> {
    if (p.cardSig === cardSig) return true
    const done = await ensureCard()
    if (!done || !aliveRef.current) return false
    const r = await api('/api/ads/v2/orders', { method: 'PATCH', body: { order_id: p.order_id, card_footage_id: done.footageId } })
    if (!aliveRef.current) return false
    if (!r.ok) {
      setPlanError(failText(r))
      return false
    }
    setPlan((cur) => (cur && cur.order_id === p.order_id ? { ...cur, cardSig: done.sig } : cur))
    return true
  }

  async function freeCheck() {
    if (!plan || !planFresh || busy) return
    setBusy('check')
    setPlanError(null)
    setCheckNote(null)
    try {
      if (!(await syncCard(plan))) return
      const r = await api<{ credits: number; shots: unknown[] }>(adsV2ProbeUrl('/api/ads/v2/start', sampleProbe), { method: 'POST', body: { order_id: plan.order_id, dry_run: true, ...(sample ? {} : { kling4_expected_engine: kling4Availability?.paidLive ? 'kling4' : 'kling3' }) } }) // KINEO-UGC-AJUSTES-2010 — + o probe
      if (!aliveRef.current) return
      if (!r.ok) {
        setPlanError(failText(r))
        return
      }
      setCheckNote(`Check passed: ${Array.isArray(r.data.shots) ? r.data.shots.length : plan.shots.length} shots, ${r.data.credits} credits. Nothing was charged and nothing was sent to production.`)
    } finally {
      if (aliveRef.current) setBusy(null)
    }
  }

  async function makeAd() {
    if (!plan || !planFresh || busy || cost === null) return
    if (plan.credits !== cost) {
      setPlanError('The price of this plan changed. Plan again to see the current price.')
      return
    }
    // KINEO-ADS-3-VARIACOES-2026-09-30 — 3 variações: outra rota, o preço do GRUPO que a tela mostrou vai junto.
    if (variations && three && onVariationsStarted) {
      void makeVariations()
      return
    }
    setBusy('start')
    setPlanError(null)
    setCheckNote(null)
    try {
      if (!(await syncCard(plan))) return
      setBusyNote('Starting your ad…')
      // Daqui em diante o servidor pode cobrar e começar mesmo que a pessoa aperte "Start over": a confirmação avisa.
      onActive(true)
      const r = await api<StatusView>(adsV2ProbeUrl('/api/ads/v2/start', sampleProbe), { method: 'POST', body: { order_id: plan.order_id, ...(sample ? {} : { kling4_expected_engine: kling4Availability?.paidLive ? 'kling4' : 'kling3' }) } }) // KINEO-UGC-AJUSTES-2010 — + o probe
      if (!aliveRef.current) return
      if (!r.ok) {
        onActive(false)
        if (r.code === 'not_startable') {
          setDraft(null)
          setPlan(null)
        }
        // KINEO-ADS-AMOSTRA-2026-10-09 — teto do dia: aviso com o link dos planos; nível errado: a regra da amostra.
        if (scopy && r.code === 'sample_cap') setSampleCap(true)
        setPlanError(scopy && r.code === 'sample_cap' ? null : scopy && r.code === 'sample_level_only' ? scopy.note : failText(r))
        void onBalance()
        return
      }
      setDraft(null)
      void onBalance()
      const v = r.data.order_id ? r.data : ({ ...r.data, order_id: plan.order_id } as StatusView)
      adoptOrder({ ...v, shots: Array.isArray(v.shots) ? v.shots : [] })
    } finally {
      if (aliveRef.current) {
        setBusy(null)
        setBusyNote(null)
      }
    }
  }

  async function makeVariations() {
    const group = variationsPrice(cost)
    if (!plan || group === null || !onVariationsStarted) return
    setBusy('start')
    setPlanError(null)
    setCheckNote(null)
    try {
      if (!(await syncCard(plan))) return
      setBusyNote(variationsCopy('en').starting)
      onActive(true)
      const r = await api<{ group_id?: string }>('/api/ads/v2/variations', { method: 'POST', body: { order_id: plan.order_id, expected_credits: group } })
      if (!aliveRef.current) return
      if (!r.ok || typeof r.data.group_id !== 'string') {
        onActive(false)
        if (!r.ok && r.code === 'not_startable') {
          setDraft(null)
          setPlan(null)
        }
        setPlanError(r.ok ? 'Something went wrong. Please try again.' : apiError(r))
        void onBalance()
        return
      }
      setDraft(null)
      void onBalance()
      onVariationsStarted(r.data.group_id)
    } finally {
      if (aliveRef.current) {
        setBusy(null)
        setBusyNote(null)
      }
    }
  }

  // ── refazer um plano (cobrado à parte, preço mostrado antes do clique) ──────────────────

  async function redoShot(shot: AdsV2ScreenShot) {
    if (!order || busy || !canRedoShot(shot, order.status)) return
    setBusy('redo')
    setRedoError(null)
    const parent = order.order_id
    onActive(true)
    const r = await api<StatusView>('/api/ads/v2/retake', { method: 'POST', body: { order_id: parent, idx: shot.idx, expected_credits: adsV2RedoPrice(shot.retake_credits, order.first_redo_free) } }) // KINEO-ADS-REFACAO-ATOR-1410 — o valor que a tela mostrou (0 na 1ª)
    if (!aliveRef.current) return
    setBusy(null)
    if (!r.ok) {
      onActive(false)
      setRedoError(apiError(r))
      if (r.code === 'price_changed') void pollOnce(parent)
      void onBalance()
      return
    }
    setRedoAsk(null)
    setVideo(null)
    setRedoNote(`Redoing shot ${shot.idx + 1}. The first version of your ad stays in Library.`)
    void onBalance()
    adoptOrder({ ...r.data, shots: Array.isArray(r.data.shots) ? r.data.shots : [] })
  }

  /** Mostra outro pedido desta conta (a refação que falhou volta ao anúncio do pai, que continua entregue). */
  function openOrder(id: string) {
    if (!aliveRef.current) return
    currentOrderRef.current = id
    setOrderParam(id)
    setRedoNote(null)
    setRedoError(null)
    setPollNote(null)
    setPhase('loading')
    void pollOnce(id)
  }

  async function download() {
    const url = video?.video_url
    if (!url || downloading) return
    setDownloading(true)
    setDownloadNote(null)
    try {
      const outcome = await downloadVideoFile({
        url,
        filename: `${adFileSlug(business)}-ad.mp4`,
        exportType: 'clean',
        surface: 'ads',
        videoId: video?.id ?? order?.video_id ?? null,
        extra: { order_id: order?.order_id ?? null, v2: true },
      })
      if (outcome === 'popup_blocked' || outcome === 'unavailable') setDownloadNote('The download did not start. Open the ad in Library and download it there.')
    } catch {
      setDownloadNote('The download did not start. Open the ad in Library and download it there.')
    } finally {
      if (aliveRef.current) setDownloading(false)
    }
  }

  // ── desenho ──────────────────────────────────────────────────────────────────────────────

  const photoByFootage = new Map<string, PhotoItem>()
  for (const p of photos) if (p.uploaded) photoByFootage.set(p.uploaded.footageId.toLowerCase(), p)
  const sectorSpec = sector ? ADS_V2_SECTOR_SPECS[sector] : ADS_V2_SECTOR_SPECS.other
  const locked = busy !== null
  // KINEO-ESTREIA-3110 — a sala ao vivo do anúncio: um cartão por plano, que vira o clipe real no poll em que fica pronto.
  const premiereShots: PremiereItem[] = (order?.shots ?? []).map((s, i) => ({
    key: `shot-${s.idx}`,
    label: s.ai_person === true ? `Shot ${i + 1} · ${adsV2AiPersonLabel('en')}` : `Shot ${i + 1}`,
    status: s.state === 'ready' ? 'ready' as const : s.state === 'failed' ? 'failed' as const : 'working' as const,
    url: s.state === 'ready' ? s.url : null,
    kind: s.kind === 'text' ? 'image' as const : 'video' as const,
  }))
  const premiereShotsReady = premiereShots.filter((s) => s.status === 'ready').length

  return (
    <div className="adv2-layout">
      <div className="adv2-main">
        {notReady ? (
          <p className="adv2-note" role="status">The new ad maker is not switched on yet on our side, so planning will not work today. Nothing will be charged.</p>
        ) : null}

        {phase === 'loading' ? (
          <section className="adv2-card" aria-busy="true">
            <p className="adsw-lead" role="status" style={{ margin: 0 }}>Loading your ad…</p>
            {pollNote ? <p className="adsw-warn" role="status">{pollNote}</p> : null}
          </section>
        ) : null}

        {phase === 'build' ? (
          <>
            {/* 1. Nível */}
            <section className="adv2-card" aria-labelledby="adv2-s1">
              <h2 id="adv2-s1"><span className="adv2-num" aria-hidden="true">1</span>Choose your ad</h2>
              <p className="adsw-lead">A vertical ad of about {ADS_V2_SCREEN_SECONDS} seconds for TikTok, Reels and Shorts, made from your own photos.</p>
              <fieldset className="adv2-tiers">
                <legend className="adv2-sr">Level</legend>
                {ADS_V2_TIER_IDS.map((t) => {
                  const credits = adsV2Credits(t, ADS_V2_SCREEN_SECONDS, kling4Availability?.paidLive === true)
                  const copy = ADS_V2_TIER_COPY[t]
                  // KINEO-ADS-AMOSTRA-2026-10-09 — na amostra só o nível dela abre, sem preço e sem "faltam créditos".
                  const sampleOff = !!scopy && t !== ADS_SAMPLE_TIER
                  const short = scopy ? 0 : balance !== null && balance < credits ? credits - balance : 0
                  return (
                    <label key={t} className="adv2-tier">
                      <input className="adv2-sr" type="radio" name="adv2-tier" value={t} checked={tier === t} disabled={locked || sampleOff} onChange={() => setTier(t)} />
                      <b>{copy.name}</b>
                      <span className="cr">{scopy ? (sampleOff ? scopy.paidOnly : scopy.badge) : `${credits} credits`}</span>
                      <span>{copy.pitch}</span>
                      <ul>
                        {copy.includes.map((line) => <li key={line}>{line}</li>)}
                      </ul>
                      <span className="adsw-hint" style={{ margin: 0 }}>{ADS_V2_TIERS[t].shots} shots</span>
                      {short > 0 ? <span className="short">You need {short} more credits for this one.</span> : null}
                    </label>
                  )
                })}
              </fieldset>
              {ADS_V2_STYLES_PUBLIC ? (
                <AdsStylePicker
                  name="adv2-style"
                  value={style}
                  suggested={styleSuggested}
                  onChange={setStyleChoice}
                  disabled={locked}
                  copy={ADS_V2_STYLE_COPY.en}
                  note={ADS_V2_STYLE_COPY.en.target}
                />
              ) : null}
              {ADS_V2_PRESENTER_PUBLIC ? (
                <AdsPresenterToggle
                  name="adv2-presenter"
                  checked={presenterChoice}
                  onChange={setPresenterChoice}
                  disabled={locked}
                  reason={presenterWhy}
                  note={ADS_V2_PRESENTER_COPY.en.fullNote}
                  copy={ADS_V2_PRESENTER_COPY.en}
                />
              ) : null}
              {/* KINEO-ATORES-IA-2026-10-13 — com o ator ligado, a escolha do apresentador (padrão = o sorteio de sempre). */}
              {presenterOn ? <AdsPresenterPicker name="adv2-presenter-pick" value={presenterPick} onChange={setPresenterPick} copy={ADS_V2_PRESENTER_PICKER_COPY.en} disabled={locked} /> : null}
              {scopy ? <p className="adsw-hint">{scopy.note}</p> : null}
              <p className="adv2-balance" role="status">
                {balance === null ? 'We could not read your credit balance right now.' : `You have ${balance} credits.`}{' '}
                {!scopy && cost !== null && balance !== null && balance < cost ? <Link className="adsw-link" href="/pricing" target="_blank" rel="noopener">Get credits (opens a new tab)</Link> : null}
              </p>
            </section>

            {/* 2. O negócio */}
            <section className="adv2-card" aria-labelledby="adv2-s2">
              <h2 id="adv2-s2"><span className="adv2-num" aria-hidden="true">2</span>Your business</h2>
              <p className="adsw-lead">One sentence is enough. The ad only says what you write here: nothing is invented.</p>
              <label className="adsw-f">
                <span>Business name <span className="adsw-req" aria-hidden="true">*</span></span>
                <input type="text" value={business} maxLength={80} disabled={locked} autoComplete="organization" onChange={(e) => setBusiness(e.target.value)} placeholder="e.g. Casa Laila" />
              </label>
              <label className="adsw-f">
                <span>What you offer, in one sentence</span>
                <small>What you sell, what makes it good, and your offer or where to find you.</small>
                <textarea className="adsw-ta" rows={3} maxLength={ADS_V2_SCREEN_SENTENCE_MAX} value={sentence} disabled={locked} onChange={(e) => setSentence(e.target.value)} placeholder="e.g. Family grill in Amman with charcoal kebabs, open until midnight, 10% off lunch on weekdays." />
              </label>
              <label className="adsw-f">
                <span>Or your website or Instagram link (optional)</span>
                <small>Used only if you leave the sentence empty.</small>
                <input type="url" inputMode="url" value={link} maxLength={500} disabled={locked} onChange={(e) => setLink(e.target.value)} placeholder="https://" />
              </label>
              <label className="adsw-f">
                <span>Kind of business <span className="adsw-req" aria-hidden="true">*</span></span>
                <select value={sector ?? ''} disabled={locked} onChange={(e) => setSector((e.target.value || null) as AdsV2ScreenSector | null)}>
                  <option value="">Choose…</option>
                  {ADS_V2_SECTOR_OPTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              {sector === 'store' || sector === 'other' ? <AdsV2SceneField value={scene} onChange={(v) => { setScene(v); setDraft(null); setPlan(null) }} enabled={tier === null || adsV2SceneAllowed(tier)} disabled={locked} copy={adsV2SceneCopy('en')} lang="en" /> : null}{/* KINEO-ADS-CENA-2026-10-13 — a cena no modo completo (loja/outro) */}
            </section>

            {/* 3. Logo e fotos */}
            <section className="adv2-card" aria-labelledby="adv2-s3">
              <h2 id="adv2-s3"><span className="adv2-num" aria-hidden="true">3</span>Your logo and photos</h2>
              <p className="adsw-lead">Your ad will show YOUR place. Add {ADS_V2_MIN_PHOTOS} to {ADS_V2_MAX_PHOTOS} real photos, drag each one to choose what stays in the vertical frame, and mark what it shows.</p>

              <div className="adsw-f">
                <span>Logo <span className="adsw-req" aria-hidden="true">*</span></span>
                <div className="adv2-logo">
                  <div className="tile">{logo?.localUrl ? <img src={logo.localUrl} alt="Your logo" /> : <span className="ph">No logo</span>}</div>
                  <input ref={logoInputRef} className="adv2-sr" type="file" accept={ADS_UPLOAD_ACCEPT_LOGO} tabIndex={-1} aria-hidden="true" onChange={(e) => { void chooseLogo(e.target.files?.[0]); e.target.value = '' }} />
                  <button type="button" className="adsw-btn ghost small" disabled={locked || !!logo?.busy} onClick={() => logoInputRef.current?.click()}>
                    {logo?.busy ? 'Uploading…' : logo?.footageId ? 'Change logo' : 'Add logo'}
                  </button>
                </div>
                {logo?.error ? <p className="adsw-err" role="alert">{logo.error}</p> : null}
              </div>

              <div className="adv2-requests">
                <b>Photos that work best for {sector ? ADS_V2_SECTOR_OPTIONS.find((s) => s.id === sector)?.label.toLowerCase() : 'your business'}:</b>
                <ul>
                  {sectorSpec.photoRequests.map((r) => <li key={r}>{r}</li>)}
                </ul>
              </div>

              <ol className="adv2-photos" aria-label="Your photos">
                {photos.map((p, i) => (
                  <PhotoRow
                    key={p.key}
                    photo={p}
                    index={i}
                    locked={locked}
                    onFocal={(fx, fy) => updatePhoto(p.key, { fx, fy })}
                    onKind={(kind) => updatePhoto(p.key, { kind })}
                    onRemove={() => removePhoto(p.key)}
                    onMoveUp={i > 0 ? () => movePhotoUp(p.key) : undefined}
                  />
                ))}
              </ol>
              <input ref={photoInputRef} className="adv2-sr" type="file" accept={PHOTO_ACCEPT} multiple tabIndex={-1} aria-hidden="true" onChange={(e) => { void addPhotos(e.target.files); e.target.value = '' }} />
              <div style={{ marginTop: 14 }}>
                <button type="button" className="adv2-add" disabled={locked || photos.length >= ADS_V2_MAX_PHOTOS} onClick={() => photoInputRef.current?.click()}>
                  <span aria-hidden="true">+</span> {photos.length ? 'Add more photos or videos' : 'Add photos or videos'} ({photos.length}/{ADS_V2_MAX_PHOTOS})
                </button>
              </div>
              {photoNote ? <p className="adsw-warn" role="status">{photoNote}</p> : null}
            </section>

            {/* 4. Cartão final */}
            <section className="adv2-card" aria-labelledby="adv2-s4">
              <h2 id="adv2-s4"><span className="adv2-num" aria-hidden="true">4</span>Your last frame</h2>
              <p className="adsw-lead">The ad ends on your real logo, your name and a button. Write it in the language of your ad.</p>
              <div className="adv2-cardwrap">
                <canvas ref={cardCanvasRef} className="adv2-cardprev" width={1080} height={1920} role="img" aria-label="Preview of your last frame" />
                <div className="fields">
                  <label className="adsw-f">
                    <span>Offer (optional)</span>
                    <input type="text" value={card.offer} maxLength={60} disabled={locked} onChange={(e) => setCard((c) => ({ ...c, offer: e.target.value }))} placeholder="e.g. 10% off lunch on weekdays" />
                  </label>
                  <label className="adsw-f">
                    <span>Button</span>
                    <input type="text" list="adv2-cta" value={card.cta} maxLength={40} disabled={locked} onChange={(e) => setCard((c) => ({ ...c, cta: e.target.value }))} />
                    <datalist id="adv2-cta">{CTA_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
                  </label>
                  <label className="adsw-f">
                    <span>Contact (optional)</span>
                    <input type="text" value={card.contact} maxLength={60} disabled={locked} onChange={(e) => setCard((c) => ({ ...c, contact: e.target.value }))} placeholder="Phone, website or @handle" />
                  </label>
                  <label className="adsw-f adv2-color">
                    <input type="color" value={card.color} disabled={locked} onChange={(e) => setCard((c) => ({ ...c, color: e.target.value }))} />
                    <span style={{ margin: 0 }}>Brand color</span>
                  </label>
                </div>
              </div>
            </section>

            {/* 5. Plano */}
            <section className="adv2-card" aria-labelledby="adv2-s5">
              <h2 id="adv2-s5" ref={planHeadingRef} tabIndex={-1}><span className="adv2-num" aria-hidden="true">5</span>Check the plan</h2>
              {!planFresh ? (
                <>
                  <p className="adsw-lead">
                    {plan ? 'You changed your ad after planning. Plan it again to see the new shots.' : 'See every shot, the words on screen and the voice-over before anything is charged. Planning is free.'}
                  </p>
                  {missing.length ? (
                    <div className="adv2-missing" role="status">
                      Before planning:
                      <ul>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
                    </div>
                  ) : null}
                  <div className="adv2-actions">
                    <button type="button" className="adsw-btn" disabled={locked || missing.length > 0} onClick={() => void planAd()}>
                      {busy === 'plan' ? 'Planning…' : 'Plan my ad (free)'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                <AdsPlanChanges before={previousPlan} after={plan as Plan} />
                <PlanPreview
                  plan={plan as Plan}
                  cost={cost}
                  three={variations ? { on: three, onChange: setThree } : null}
                  sample={scopy}
                  balance={balance}
                  narrationOn={narrationOn}
                  busy={busy}
                  photoByFootage={photoByFootage}
                  onToggleNarration={() => void toggleNarration()}
                  onMake={() => void makeAd()}
                  onCheck={() => void freeCheck()}
                />
                </>
              )}
              {busyNote ? <p className="adsw-hint" role="status">{busyNote}</p> : null}
              {checkNote ? <p className="adsw-good adsw-hint" role="status">{checkNote}</p> : null}
              {planError ? <p className="adsw-err" role="alert">{planError}</p> : null}
              {/* KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — teto do dia: "amostras cheias hoje, volte amanhã ou assine o Business" (com o link do checkout). */}
              {scopy && sampleCap ? <p className="adsw-warn" role="alert">{businessOffer ? acopy.cap : scopy.cap} {businessOffer ? <><a className="adsw-link" href={businessOffer.checkoutHref}>{fillAfterSample(acopy.cta, businessOffer)} →</a>{' · '}</> : null}<a className="adsw-link" href="/pricing" target="_blank" rel="noopener">{scopy.paidOnly} →</a></p> : null}
              {buildError ? <p className="adsw-err" role="alert">{buildError}</p> : null}
            </section>
          </>
        ) : null}

        {phase === 'progress' && order ? (
          <section aria-labelledby="adv2-prog">
            <h2 id="adv2-prog" ref={headingRef} tabIndex={-1} className="adv2-sr">Making your ad</h2>
            {redoNote ? <p className="adv2-note" role="status" style={{ marginTop: 0, marginBottom: 16 }}>{redoNote}</p> : null}
            {/* KINEO-ESTREIA-3110 — a espera vira a estreia: a mesma sala de todas as telas de geração (components/premiere). */}
            <PremiereStage
              surface="ads"
              title={business.trim() ? `${business.trim().slice(0, 80)} — your ad` : 'Your ad'}
              items={premiereShots}
              kind="video"
              ratio="9 / 16"
              now={{
                label: 'Now',
                text: order.status === 'assembling'
                  ? 'Every shot is ready. Editing the shots together with the music, the voice-over and your last frame…'
                  : premiereShots.length
                    ? 'Your photos are being animated — each shot appears here the moment it is ready.'
                    : 'Preparing the shots…',
              }}
              progress={order.status === 'assembling' ? 92 : premiereShots.length ? (premiereShotsReady / premiereShots.length) * 85 : null}
              footnote="You can leave this page: the ad keeps being made and lands in Library."
            >
              {pollNote ? <p className="adsw-warn" role="status">{pollNote}</p> : null}
            </PremiereStage>
          </section>
        ) : null}

        {phase === 'delivered' && order ? (
          <section className={video?.video_url ? undefined : 'adv2-card'} aria-labelledby="adv2-done">
            <h2 id="adv2-done" ref={headingRef} tabIndex={-1} className={video?.video_url ? 'adv2-sr' : undefined}>Your ad is ready</h2>
            {/* KINEO-ESTREIA-3110 — a estreia: o anúncio toca sozinho, Download grande (o mesmo downloadVideoFile), e o resto da entrega
                (rótulo de IA, refazer plano, depois da entrega, Library) dentro dela; "Make another ad" vira o próximo sugerido. */}
            {((extras: ReactNode) => video?.video_url ? (
              <PremiereResult
                surface="ads"
                kind="video"
                url={video.video_url}
                posterUrl={video.thumbnail_url}
                title={business.trim() ? `${business.trim().slice(0, 80)} — your ad` : 'Your ad is ready'}
                downloadLabel={downloading ? 'Downloading…' : 'Download the ad'}
                onDownload={() => void download()}
                next={{ label: 'Next', title: 'Another product, or a new hook for this one?', hint: 'You see the plan and the price before anything is charged.', cta: 'Make another ad', onClick: onAskStartOver }}
              >
                {extras}
              </PremiereResult>
            ) : (
              <>
                <p className="adsw-lead">Your ad is in <Link className="adsw-link" href="/library">Library</Link>.</p>
                {extras}
                <div className="adv2-actions">
                  <button type="button" className="adsw-btn ghost" onClick={onAskStartOver}>Make another ad</button>
                </div>
              </>
            ))(<>
            <div className="adv2-actions">
              <Link className="adsw-link" href="/library">Open in Library</Link>
            </div>
            {downloadNote ? <p className="adsw-warn" role="status">{downloadNote}</p> : null}
            <p className="adv2-note" role="note">{adsV2AiLabelNotice('en')}</p>
            {/* KINEO-BUSINESS-POS-AMOSTRA-2026-10-12 — a amostra acabou de ser entregue: a oferta do Business logo abaixo. */}
            {scopy && businessOffer ? <AdsAfterSampleOffer lang="en" business={businessOffer} compact /> : null}

            {/* KINEO-ADS-AMOSTRA-2026-10-09 — a amostra não tem refação (a rota segue fechada para free/trial). */}
            {scopy ? null : <h3 style={{ margin: '24px 0 6px' }}>Not happy with a shot?</h3>}
            {scopy ? null : <p className="adsw-hint" style={{ margin: '0 0 12px' }}>Redo one shot with a different camera move. The price shows before you confirm. Screen or text shots are stills and stay exactly as your photo.</p>}
            <ShotGrid
              shots={order.shots}
              orderStatus={order.status}
              redo={scopy ? undefined : {
                ask: redoAsk,
                busy: busy === 'redo',
                onAsk: (idx) => { setRedoAsk(idx); setRedoError(null) },
                onCancel: () => setRedoAsk(null),
                onConfirm: (shot) => void redoShot(shot),
                free: order.first_redo_free === true, // KINEO-ADS-REFACAO-ATOR-1410 — a 1ª refação grátis
              }}
            />
            {redoError ? <p className="adsw-err" role="alert">{redoError}</p> : null}
            {scopy ? null : <AdsV2AfterDelivery orderId={order.order_id} lang="en" />}{/* KINEO-ADS-POS-ENTREGA-1510 — editar sem gerar de novo · aprovação do cliente · 9:16 + 4:5 + 1:1 (a amostra grátis fica de fora) */}
            </>)}
          </section>
        ) : null}

        {phase === 'failed' && order ? (
          <section className="adv2-card" aria-labelledby="adv2-fail">
            <h2 id="adv2-fail" ref={headingRef} tabIndex={-1}>{order.status === 'cancelled' ? 'This was not started' : order.parent_order_id ? 'This shot could not be redone' : 'This ad did not work'}</h2>
            <p className="adsw-lead">{order.status === 'cancelled' ? 'Nothing was charged.' : failedOrderMessage(order.error, !!order.parent_order_id)}</p>
            <div className="adv2-actions">
              {order.parent_order_id ? (
                <button type="button" className="adsw-btn" onClick={() => openOrder(order.parent_order_id as string)}>
                  Back to my ad
                </button>
              ) : photos.length ? (
                <button type="button" className="adsw-btn" onClick={() => { clearOrderParam(); currentOrderRef.current = null; setOrder(null); setPlan(null); setDraft(null); setPhase('build') }}>
                  Back to my photos
                </button>
              ) : null}
              <button type="button" className="adsw-btn ghost" onClick={onAskStartOver}>Start over</button>
            </div>
          </section>
        ) : null}
      </div>

      <aside className="adv2-aside" aria-label="How Studio Ads works">
        {phase === 'build' && photos.length > 0 ? <section className="adv2-card adv2-live-preview">
          <h2><UiLabel>Framing preview</UiLabel></h2>
          <p><UiLabel>Your photo before animation.</UiLabel></p>
          {(() => { const photo = photos.find(p => p.key === previewPhotoKey) ?? photos[0]; return <div className="adv2-large-frame"><img src={photo.srcUrl} alt={photo.name} style={{ objectPosition: focalPosition(photo.fx, photo.fy) }} /></div> })()}
          <div className="adv2-preview-strip">{photos.map((photo, index) => <button type="button" key={photo.key} aria-pressed={photo.key === (photos.find(p => p.key === previewPhotoKey)?.key ?? photos[0].key)} aria-label={photo.name} onClick={() => setPreviewPhotoKey(photo.key)}><img src={photo.srcUrl} alt="" /><span>{index + 1}</span></button>)}</div>
        </section> : <BusinessVisualReferences compact />}
        <section className="adv2-card">
          <details className="adv2-guide" open><summary><UiLabel>How it works</UiLabel></summary>
          <ol className="adv2-how">
            {ADS_V2_HOW_IT_WORKS.map((s, i) => (
              <li key={s.title}>
                <span className="adv2-num" aria-hidden="true">{i + 1}</span>
                <span><b>{s.title}</b>{s.body}</span>
              </li>
            ))}
          </ol>
          </details>
        </section>
        <section className="adv2-card">
          <details className="adv2-guide"><summary><UiLabel>The shape of your ad</UiLabel></summary>
          <ol className="adv2-shape">{ADS_V2_AD_SHAPE.map((s) => <li key={s}>{s}</li>)}</ol>
          <p className="adsw-hint" style={{ margin: 0 }}>Vertical 9:16, about {ADS_V2_SCREEN_SECONDS} seconds, music under a short voice-over you can turn off, and 2 or 3 short lines of text on screen.</p></details>
        </section>
        <section className="adv2-card">
          <details className="adv2-guide"><summary><UiLabel>What makes a good photo</UiLabel></summary>
          {sector ? <p className="adsw-hint" style={{ margin: '0 0 8px' }}>For {ADS_V2_SECTOR_OPTIONS.find((s) => s.id === sector)?.label.toLowerCase()}:</p> : null}
          <ul className="adv2-tips">
            {ADS_V2_PHOTO_TIPS[sector ?? 'other'].map((t) => <li key={t}>{t}</li>)}
            {ADS_V2_GENERAL_PHOTO_TIPS.map((t) => <li key={t}>{t}</li>)}
          </ul></details>
        </section>
      </aside>
    </div>
  )
}

// ─── uma foto: moldura 9:16 arrastável + o que ela mostra ─────────────────────────────────────

function PhotoRow({
  photo,
  index,
  locked,
  onFocal,
  onKind,
  onRemove,
  onMoveUp,
}: {
  photo: PhotoItem
  index: number
  locked: boolean
  onFocal: (fx: number, fy: number) => void
  onKind: (kind: AdsV2ScreenPhotoKind) => void
  onRemove: () => void
  onMoveUp?: () => void
}) {
  const drag = useRef<{ x: number; y: number; fx: number; fy: number; id: number } | null>(null)
  const frameRef = useRef<HTMLDivElement | null>(null)
  const rect = cropRect(photo.w, photo.h, photo.fx, photo.fy)
  const small = isSmallCrop(rect)
  const kindHint = ADS_V2_PHOTO_KIND_OPTIONS.find((o) => o.id === photo.kind)?.hint ?? null
  const status = photo.busy ? 'Uploading…' : photo.uploaded && photo.uploaded.sig === uploadSig(photo) ? 'Uploaded' : null
  const touchAction = frameTouchAction(photo.w, photo.h)

  function down(e: ReactPointerEvent<HTMLDivElement>) {
    if (locked) return
    drag.current = { x: e.clientX, y: e.clientY, fx: photo.fx, fy: photo.fy, id: e.pointerId }
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* ignore */ }
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    const el = frameRef.current
    if (!d || !el || d.id !== e.pointerId) return
    const box = el.getBoundingClientRect()
    const next = panFocal({ fx: d.fx, fy: d.fy }, { dx: e.clientX - d.x, dy: e.clientY - d.y }, { w: box.width, h: box.height }, { w: photo.w, h: photo.h })
    onFocal(next.fx, next.fy)
  }
  function up(e: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current?.id === e.pointerId) drag.current = null
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (locked) return
    const step = e.shiftKey ? 0.2 : 0.05
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    const m = map[e.key]
    if (!m) return
    e.preventDefault()
    onFocal(clampFocal(photo.fx + m[0]), clampFocal(photo.fy + m[1]))
  }

  return (
    <li className="adv2-photo">
      <div
        ref={frameRef}
        className="adv2-frame"
        tabIndex={locked ? -1 : 0}
        role="group"
        aria-label={`Framing of photo ${index + 1}. Drag the photo, or use the arrow keys, to choose what stays in the vertical frame.`}
        aria-disabled={locked}
        style={{ touchAction }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={key}
      >
        <img src={photo.srcUrl} alt={`Photo ${index + 1}: ${photo.name}`} draggable={false} style={{ objectPosition: focalPosition(photo.fx, photo.fy) }} />
        <span className="badge">{index + 1}</span>
      </div>
      <div className="adv2-pctl">
        <span className="nm">{photo.name}</span>
        {photo.video ? (
          <small className="adsw-hint" style={{ margin: 0 }}>
            <b><span aria-hidden="true">▶ </span>Goes in as video.</b> We use a short, lively part of it, muted: the music and the voice-over play over it. Drag it to choose what stays in the vertical frame.
          </small>
        ) : (
          <fieldset className="adv2-kinds">
            <legend>What this photo shows</legend>
            {ADS_V2_PHOTO_KIND_OPTIONS.map((o) => (
              <label key={o.id}>
                <input type="radio" name={`adv2-kind-${photo.key}`} value={o.id} checked={photo.kind === o.id} disabled={locked} onChange={() => onKind(o.id)} />
                {o.label}
              </label>
            ))}
          </fieldset>
        )}
        {kindHint && !photo.video ? <small className="adsw-hint" style={{ margin: 0 }}>{kindHint}</small> : null}
        {small && !photo.video ? <small className="adsw-warn" style={{ margin: 0 }}>This photo is small, so it may look soft in the ad. A bigger photo looks sharper.</small> : null}
        {status ? <small className="adsw-hint" style={{ margin: 0 }} role="status">{status}</small> : null}
        {photo.error ? <small className="adsw-err" style={{ margin: 0 }} role="alert">{photo.error}</small> : null}
        <div className="adv2-prow">
          {onMoveUp ? <button type="button" className="adsw-btn ghost small" disabled={locked} onClick={onMoveUp} aria-label={`Move photo ${index + 1} up`}>Move up</button> : null}
          <button type="button" className="adsw-btn ghost small" disabled={locked} onClick={onRemove} aria-label={`Remove photo ${index + 1}`}>Remove</button>
        </div>
      </div>
    </li>
  )
}

// ─── prévia do plano ─────────────────────────────────────────────────────────────────────────

function PlanPreview({
  plan,
  cost: single,
  three,
  sample = null,
  balance,
  narrationOn,
  busy,
  photoByFootage,
  onToggleNarration,
  onMake,
  onCheck,
}: {
  plan: Plan
  cost: number | null
  three: { on: boolean; onChange: (on: boolean) => void } | null
  /** KINEO-ADS-AMOSTRA-2026-10-09 — a amostra grátis: botão "grátis", 0 créditos, nada de "faltam créditos". */
  sample?: AdsSampleCopy | null
  balance: number | null
  narrationOn: boolean
  busy: string | null
  photoByFootage: Map<string, PhotoItem>
  onToggleNarration: () => void
  onMake: () => void
  onCheck: () => void
}) {
  // KINEO-ADS-3-VARIACOES-2026-09-30 — com "3 variações" ligada, o preço mostrado e o saldo conferido são os do GRUPO.
  const cost = three?.on ? variationsPrice(single) : single
  const short = sample ? 0 : cost !== null && balance !== null && balance < cost ? cost - balance : 0
  return (
    <>
      <p className="adsw-lead">This is the ad we will make. Nothing has been charged yet.</p>
      <h3>Shots</h3>
      <ol className="adv2-plan-shots">
        {plan.shots.map((s, i) => {
          const p = s.photo ? photoByFootage.get(s.photo.toLowerCase()) : undefined
          return (
            <li key={s.idx}>
              <span className="th">
                {p && s.source === 'client_photo' ? (
                  <img src={p.srcUrl} alt="" style={{ objectPosition: focalPosition(p.fx, p.fy) }} />
                ) : (
                  <span>{s.source === 'generated_scene' ? 'New scene' : 'Photo'}</span>
                )}
              </span>
              <span className="tx">
                <b>{i + 1}. {ADS_V2_ROLE_LABELS[s.role] ?? s.role} · {s.cut_seconds} s</b>
                <span>{describeShot(s)}{s.effect && s.effect in ADS_V2_STYLE_COPY.en.styles ? <> · ✨ {ADS_V2_STYLE_COPY.en.styles[s.effect as keyof typeof ADS_V2_STYLE_COPY.en.styles].label}</> : null}</span>
              </span>
            </li>
          )
        })}
        <li>
          <span className="th"><span>Logo</span></span>
          <span className="tx"><b>{plan.shots.length + 1}. Your last frame</b><span>Your logo, name and button</span></span>
        </li>
      </ol>
      {plan.style_asked && !plan.style ? <p className="adsw-hint">{ADS_V2_STYLE_COPY.en.noProduct}</p> : null}
      {plan.presenter ? <p className="adsw-hint">🎙 <b>{ADS_V2_PRESENTER_COPY.en.title}</b> · {ADS_V2_PRESENTER_COPY.en.planLine}{adsV2PresenterById(plan.presenter_id) ? ` · ${adsV2PresenterById(plan.presenter_id)!.name} (AI)` : ''}</p> : plan.presenter_asked ? <p className="adsw-hint">{ADS_V2_PRESENTER_COPY.en.notApplied}</p> : null}
      {plan.overlays.length ? (
        <>
          <h3>Words on screen</h3>
          <ul className="adv2-lines">{plan.overlays.map((o) => <li key={`${o.role}-${o.start}`}>{o.text}</li>)}</ul>
        </>
      ) : null}
      <div className="adv2-voice">
        <button type="button" className="adv2-switch" role="switch" aria-checked={narrationOn} disabled={busy !== null} onClick={onToggleNarration}>
          <i aria-hidden="true" /> Voice-over {narrationOn ? 'on' : 'off'}
        </button>
        {plan.narration ? (
          <p className={narrationOn ? '' : 'off'}>{plan.narration}</p>
        ) : (
          <p className="off">No voice-over in this plan.</p>
        )}
        {!narrationOn ? <p className="adsw-hint" style={{ marginTop: 6 }}>The ad will play with music only.</p> : null}
      </div>
      <p className="adv2-total">About {Math.round(plan.total_seconds * 10) / 10} seconds · vertical 9:16{cost !== null ? ` · ${sample ? 0 : cost} credits` : ''}</p>
      {sample ? <p className="adsw-hint">{sample.note}</p> : null}
      {short > 0 ? (
        <p className="adsw-warn">You need {short} more credits for this ad. <Link className="adsw-link" href="/pricing" target="_blank" rel="noopener">Get credits (opens a new tab)</Link> and come back: your plan stays on this page.</p>
      ) : null}
      {three ? <VariationToggle on={three.on} onChange={three.onChange} single={single} copy={variationsCopy('en')} disabled={busy !== null} /> : null}
      <div className="adv2-actions">
        <button type="button" className="adsw-btn" disabled={busy !== null || cost === null || short > 0} onClick={onMake}>
          {busy === 'start' ? 'Starting…' : sample ? sample.make : three?.on ? variationsCopy('en').make.replace('{c}', String(cost ?? '')) : `Make my ad · ${cost} credits`}
        </button>
        <button type="button" className="adsw-btn ghost small" disabled={busy !== null} onClick={onCheck}>
          {busy === 'check' ? 'Checking…' : 'Run a free check'}
        </button>
      </div>
    </>
  )
}

// ─── grade dos planos (progresso e entrega) ──────────────────────────────────────────────────

function ShotGrid({
  shots,
  orderStatus,
  redo,
}: {
  shots: AdsV2ScreenShot[]
  orderStatus: string
  redo?: {
    ask: number | null
    busy: boolean
    onAsk: (idx: number) => void
    onCancel: () => void
    onConfirm: (shot: AdsV2ScreenShot) => void
    /** KINEO-ADS-REFACAO-ATOR-1410 — a 1ª refação deste anúncio é grátis. */
    free?: boolean // KINEO-ADS-REFACAO-ATOR-1410
  }
}) {
  if (!shots.length) return <p className="adsw-hint" role="status">Preparing the shots…</p>
  return (
    <ol className="adv2-grid" aria-label="Shots">
      {shots.map((s, i) => {
        const label = s.ai_person === true ? `${adsV2AiPersonLabel('en')} · ${shotStateLabel(s, orderStatus)}` : shotStateLabel(s, orderStatus) // KINEO-ADS-REFACAO-ATOR-1410 — pessoa de IA: o rótulo diz IA, sempre
        const isText = s.kind === 'text'
        return (
          <li key={s.idx} className="adv2-shot">
            <div className="th">
              {s.url && isText ? (
                <img src={s.url} alt={`Shot ${i + 1}`} />
              ) : s.url ? (
                <video src={s.url} muted playsInline preload="metadata" aria-label={`Shot ${i + 1}`} />
              ) : (
                <span className="ph">Shot {i + 1}</span>
              )}
            </div>
            <span className="st" data-state={s.state}>{i + 1}. {label}</span>
            {redo && canRedoShot(s, orderStatus) ? (
              redo.ask === s.idx ? (
                <div role="group" aria-label={`Confirm redo of shot ${i + 1}`} style={{ display: 'grid', gap: 6 }}>
                  <span className="adsw-hint" style={{ margin: 0 }}>{redo.free ? `Redo shot ${i + 1} for free? Your first redo on this ad is on us.` : `Redo shot ${i + 1} for ${s.retake_credits} credits?`}</span>{/* KINEO-ADS-REFACAO-ATOR-1410 */}
                  <button type="button" className="adsw-btn small" disabled={redo.busy} onClick={() => redo.onConfirm(s)}>{redo.busy ? 'Starting…' : 'Yes, redo it'}</button>
                  <button type="button" className="adsw-btn ghost small" disabled={redo.busy} onClick={redo.onCancel}>Cancel</button>
                </div>
              ) : (
                <button type="button" className="adsw-btn ghost small" disabled={redo.busy} onClick={() => redo.onAsk(s.idx)}>
                  {redo.free ? 'Redo this shot · free' : `Redo this shot · ${s.retake_credits} credits`}{/* KINEO-ADS-REFACAO-ATOR-1410 — a 1ª refação grátis */}
                </button>
              )
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
