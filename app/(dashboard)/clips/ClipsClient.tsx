'use client'

// KINEO-CLIPES-2026-09-29 — /clips: UM clipe (5–15 s, uma cena, sem narração) em qualquer motor que a conta pode
// apertar. Visual do /images (cards de motor em cima, caixa de texto, ajustes na lateral, "Meus clipes" embaixo).
// O catálogo vem do servidor (GET /api/clips) — motor pausado, interno ou fora do plano nem aparece, e a rota recusa com
// a MESMA régua. Regras de tela do fundador (29/09): cada card mostra as durações REAIS que o motor faz antes do clique;
// escolher uma duração que o motor atual não faz NÃO troca nada em silêncio — mostra quais motores fazem e troca com 1 clique.
// KINEO-CLIP-EFEITOS-2026-10-05 — galeria de EFEITOS DE 1 CLIQUE em cima (lib/clips/clipEffects.ts, vinda do GET só para
// quem o interruptor deixa): escolher efeito → subir a foto (o MESMO upload/termo de direitos de sempre) → 1 clique. O
// navegador manda só { effect, image_url }; o servidor resolve prompt/motor/duração/formato. Clipe de efeito pronto
// ganha "Turn into a narrated film (60 s)", que passa por POST /api/clips/effect-upsell antes de abrir o Studio.
import { useCreditReturn } from '@/lib/create/useCreditReturn'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react' // KINEO-CLIP-NA-MOLDURA-1011: + ReactNode
import { UiLabel, useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { STUDIO_KIT_CSS } from '@/components/studioKit'
import { ProductStageStyles, useProductStage } from '@/components/ProductStage' // KINEO-CLIPS-CORES-2026-10-01
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import ControlIcon from '@/components/ControlIcon'
import { clipCopy, type ClipCopyKey } from '@/lib/clips/clipCopy'
import { clipPhotoProblem, type ClipPhotoProblem } from '@/lib/clips/clipPhotoInput'
import { pareceRoteiroDeFilme, hrefDoFilmeComTexto, promptDoClipeComEstilo, CLIPE_ROTEIRO_EVENTOS, citaMarcaNoClipe, CLIPE_LOGO_EVENTOS } from '@/lib/clips/clipTextoLongo' // KINEO-CENA-PEDIDO-3010 · KINEO-CLIPE-OU-FILME-3010 · KINEO-CLIPE-LOGO-3010
import ClipTelemetry, { readClipEntryOrigin } from '@/lib/clips/ClipTelemetry'
import { CLIP_MEASUREMENT_ENABLED } from '@/lib/clips/clipMeasurement'
import { trackClosedEvent } from '@/lib/analytics'
import { shouldFetchCreditsForBrowser } from '@/lib/growth/visitorCreditsGuard'
import { CLIP_POST_COPY, CLIP_POST_EVENTS, CLIP_SHARE_CAPTION } from '@/lib/clips/freeClipWatermark'
import { CLIP_PAID_EVENTS, clipPaidUpgradeHref } from '@/lib/clips/clipLaunch' // KINEO-S25-CLIPES-2026-10-06 — card trancado (só planos pagos)
import { FREE_CLIP_APPLY_EVENT, FREE_CLIP_IDEA, FREE_CLIP_NOTICE_PARAM } from '@/lib/clips/freeClipNotice' // KINEO-AVISO-CLIPE-GRATIS-2026-10-06
import { clipEngineShowcase, type ClipEngineShowcase } from '@/lib/clips/clipEngineShowcase' // KINEO-FAROL-VITRINE-2026-10-06
import { CLIP_ENGINE_TAGLINE, clipSecondsLabel } from '@/lib/clips/clipEngineCard' // KINEO-CLIPES-CARTAO-MOTOR-2026-10-09
import { FREE_CLIP_MARK_TEST_KEY_PREFIX, FREE_CLIP_MARK_TEST_PARAM } from '@/lib/clips/freeClipWatermark' // KINEO-MARCA-TESTE-INTERNO-2026-10-06
import { CLIP_EFFECT_MEMORY_KEY, CLIP_ROTATE_EFFECT_KEY, clipRotateHint, restoredClipEffect } from '@/lib/clips/clipRotateHint' // KINEO-CLIPE360-AMOSTRA-1410
import { CLIP_TRENDS, CLIP_TRENDS_PUBLIC, clipTrendByKey, trendTarget, type ClipTrend } from '@/lib/clips/clipTrends' // KINEO-EM-ALTA-2610 — vitrine "Em alta esta semana"
import { seasonalEffectKeys } from '@/lib/clips/clipSeason' // KINEO-VITRINE-ESTACAO-3110 — efeitos da estação no "Trending this week"
import { galeriaPromptFromUrl } from '@/lib/homeGaleria' // KINEO-GALERIA-HOME-2710 — ?prompt= do Made with Kineo
import { intervaloDePoll, POLL_RAPIDO_ADS_MS } from '@/lib/pollingRapido' // KINEO-FILME-RAPIDO-1710 · polling — clipe em andamento: pergunta já e a cada 3 s nos 2 primeiros minutos (linha própria)
import { downloadVideoFile } from '@/lib/videoDownload' // KINEO-DOWNLOAD-CLIPE-3010
import { PremiereStage, PremiereResult, usePremiereBeacon } from '@/components/premiere/Premiere' // KINEO-ESTREIA-3110 — a espera vira a estreia
import { saveMediaDraft, readMediaDraft } from '@/lib/create/visitorMediaDraft'
import { clearEditorCheckout, editorCheckoutHref, editorPricingLink, rememberEditorCheckout, tagEditorCheckoutHistory } from '@/lib/create/editorCheckoutReturn1112'
import { editorPlansHref } from '@/lib/create/editorAttemptClient'
import { CHECKOUT_EDITOR_RETURN_1112 } from '@/lib/growth/cardEntryResumeDraft'
import { cadastroComVolta } from '@/lib/growth/visitanteEscreveAntes' // KINEO-CRIAR-SEM-PAREDE-1511
import { useUiCopy } from '@/components/InterfaceLanguage' // KINEO-ESTREIA-3110 — textos da estreia (props de texto) na língua da tela
import VisibleClipVideo from '@/components/clips/VisibleClipVideo'
import ClipEffectCard from '@/components/clips/ClipEffectCard'
import SavedClipCard from '@/components/clips/SavedClipCard'
import { CLIPS_TELA_CSS, clipsTelaMaisOpcoes, efeitosDaVitrineDoClipe } from '@/lib/clips/clipsTela0511' // KINEO-CLIPS-TELA-0511 — a caixa primeiro, a grade embaixo, sem Halloween

// KINEO-CLIPE360-AMOSTRA-1410 — a escolha de efeito sobrevive à ida e volta pela barra lateral (sessionStorage desta aba).
// Antes, ela morava só na memória da tela: o Pedro (14/10) escolheu "Produto 360°", foi ao /spaces, voltou ao /clips e o
// efeito tinha sumido — o clipe saiu livre. Armazenamento bloqueado (aba anônima) = a tela segue como antes, sem lembrar.
// KINEO-CRIAR-SEM-PAREDE-1511 — o caminho de volta do cadastro: o MESMO /clips com o que a pessoa escolheu (efeito, remix ou motor + ideia).
// O /clips já relê ?effect=, ?remix=, ?engine= e ?prompt= (galeriaPromptFromUrl). A foto não viaja: ela sobe de novo depois de entrar.
function voltaDoClipe(payload: Record<string, unknown>, prompt: string): string {
  const q = new URLSearchParams()
  if (typeof payload.effect === 'string') q.set('effect', payload.effect)
  else if (typeof payload.remix === 'string') q.set('remix', payload.remix)
  else {
    if (typeof payload.engine === 'string') q.set('engine', payload.engine)
    const ideia = prompt.trim().slice(0, 1000)
    if (ideia.length >= 3) q.set('prompt', ideia)
  }
  const s = q.toString()
  return s ? `/clips?${s}` : '/clips'
}

function rememberClipEffect(key: string | null) {
  try {
    if (key) window.sessionStorage.setItem(CLIP_EFFECT_MEMORY_KEY, key)
    else window.sessionStorage.removeItem(CLIP_EFFECT_MEMORY_KEY)
  } catch { /* sem armazenamento: nada a lembrar */ }
}
function rememberedClipEffect(): string | null {
  try { return window.sessionStorage.getItem(CLIP_EFFECT_MEMORY_KEY) } catch { return null }
}

type Engine = {
  photoAspectLimited?: boolean
  key: string
  label: string
  text: boolean
  photo: boolean
  seconds: number[]
  credits: Record<string, number>
  textAspects: string[]
  photoAspects: string[]
}

// KINEO-S25-CLIPES-2026-10-06 — motor que a conta VÊ mas só usa pagando (GET /api/clips `locked_engines`, hoje o Seedance
// 2.5 para quem não paga). Nunca vira o motor escolhido: o card mostra o selo e o clique leva aos planos.
type LockedEngine = {
  key: string
  label: string
  seconds: number[]
  upgradeHref: string
}

type Clip = {
  id: string
  engine: string
  label: string
  with_image: boolean
  seconds: number
  aspect: string
  prompt: string
  status: 'pending' | 'processing' | 'done' | 'failed'
  video_url: string | null
  credits: number
  credits_refunded: number
  failure_reason: string | null
  created_at: string
  effect?: string | null
  film_href?: string | null
  branded?: boolean
  stage?: 'keyframe' | 'video' | null // KINEO-ROSTO-QUADRO-CHAVE-2810 — remix em andamento: colocando na cena / filmando
}

// KINEO-ROSTO-NO-CLIPE-2810 — "Put your face in it" (lib/clips/faceRemix.ts): o clipe da casa refeito a partir da foto da pessoa.
type FaceRemixCard = { id: string; title: string; engine: string; engine_label: string; seconds: number; credits: number; video: string; poster: string; house?: boolean } // KINEO-ROSTO-NO-CLIPE-2810 · KINEO-DANCA-PUBLICA-3110 — + house (cartão próprio na grade de efeitos)

type EffectCard = {
  photoAspectLimited?: boolean
  key: string
  title: string
  sub: string
  engine: string
  engine_label: string
  seconds: number
  credits: number
  person: boolean
  preview: { video: string; poster?: string; note: string } | null
  pair?: boolean // KINEO-ABRACO-BEIJO-3110 — 2 fotos (uma de cada pessoa)
}

const ASPECT_KEY: Record<string, ClipCopyKey> = { '9:16': 'vertical', '16:9': 'wide', '1:1': 'square' }
const ASPECT_ICON: Record<string, string> = { '9:16': '▯', '16:9': '▭', '1:1': '□' }
// KINEO-CLIPES-CARTAO-MOTOR-2026-10-09 — a letra do motor ("S", "K3") saiu do cartão: nome, frase e faixa de duração.

// KINEO-FAROL-VITRINE-2026-10-06 — o vídeo da vitrine do card do motor: o MESMO elemento das prévias dos efeitos (mudo, em
// loop, com pôster), cobrindo o card por baixo do texto. Decorativo: o nome do motor e o selo vêm em texto no próprio card.
function EngineShowcaseMedia({ sc }: { sc: ClipEngineShowcase }) {
  return (
    <span className="sc-media" aria-hidden="true">
      <VisibleClipVideo src={sc.video} poster={sc.poster} autoPlay muted loop playsInline style={{ objectPosition: sc.focus }} />
    </span>
  )
}

// KINEO-MARCA-TESTE-INTERNO-2026-10-06 — com ?marca=1 a chave do pedido nasce com o prefixo do clipe de PROVA da marca; quem
// decide se ele sai com a marca é o servidor, pelo e-mail do dono (só conta da casa). Sem o parâmetro, a chave de sempre.
function newKey(markTest = false): string {
  const prefix = markTest ? FREE_CLIP_MARK_TEST_KEY_PREFIX : 'clip-ui-'
  try { return `${prefix}${crypto.randomUUID()}` } catch { return `${prefix}${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }
}

async function compressPhoto(file: File, remix = false): Promise<File> { // KINEO-ROSTO-QUADRO-CHAVE-2810 — + remix: a foto do rosto SEMPRE é normalizada
  // Mesmo tratamento do /animate: o upload aceita JPG/PNG ≤ 8 MB; webp ou foto grande vira JPEG ≤ 1600 px.
  // KINEO-ROSTO-QUADRO-CHAVE-2810 — no remix ("Put your face in it") a foto passa SEMPRE pelo canvas: selfie de celular (7,5 MB PNG,
  // KINEO-ROSTO-QUADRO-CHAVE-2810 — barras pretas em cima e embaixo) vira JPEG ≤ 1600 px sem o letterbox — é o que a fal recebe.
  const needs = remix || file.size >= 2 * 1024 * 1024 || !/^image\/(jpeg|png)$/.test(file.type) // KINEO-ROSTO-QUADRO-CHAVE-2810
  if (!needs) return file
  try {
    const bitmap = await createImageBitmap(file)
    const box = remix ? letterboxCrop(bitmap) : { x: 0, y: 0, w: bitmap.width, h: bitmap.height } // KINEO-ROSTO-QUADRO-CHAVE-2810
    const scale = Math.min(1, 1600 / Math.max(box.w, box.h)) // KINEO-ROSTO-QUADRO-CHAVE-2810 — era bitmap.width/height
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(box.w * scale) // KINEO-ROSTO-QUADRO-CHAVE-2810
    canvas.height = Math.round(box.h * scale) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, box.x, box.y, box.w, box.h, 0, 0, canvas.width, canvas.height) // KINEO-ROSTO-QUADRO-CHAVE-2810 — recorte de origem
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    return blob ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file
  } catch {
    return file
  }
}

// KINEO-TRENDING-CHEIO-3110 — fundador 30/10: "encher essa página de novidades… para ficar uma página completa". O "Trending this
// week" fecha 2 fileiras cheias (TREND_ROW_TOTAL cartões): as ideias, depois os efeitos da estação (lib/clips/clipSeason.ts) e,
// completando, os efeitos mais novos do catálogo. Só efeito com prévia feita pelo próprio efeito (selo honesto).
const TREND_ROW_TOTAL = 24
function trendRowEffects<E extends { key: string; preview: unknown }>(effects: readonly E[], ideas: number): E[] {
  const withPreview = effects.filter((fx) => !!fx.preview)
  const seasonal = seasonalEffectKeys(Date.now()).map((k) => withPreview.find((fx) => fx.key === k)).filter((fx): fx is E => !!fx)
  const newest = [...withPreview].reverse().filter((fx) => !seasonal.includes(fx))
  return [...seasonal, ...newest].slice(0, Math.max(0, TREND_ROW_TOTAL - ideas))
}

// KINEO-ROSTO-QUADRO-CHAVE-2810 — tira as barras PRETAS de cima e de baixo (letterbox de selfie/print de celular). Lê uma amostra
// reduzida (≤ 256 px de largura) e considera "barra" a faixa contígua de linhas quase pretas (média < 18, sem variação). Só corta
// se a barra tem entre 2% e 45% da altura — foto escura de verdade não é barra (tem variação) e nunca some mais da metade.
function letterboxCrop(bitmap: ImageBitmap): { x: number; y: number; w: number; h: number } { // KINEO-ROSTO-QUADRO-CHAVE-2810
  const full = { x: 0, y: 0, w: bitmap.width, h: bitmap.height } // KINEO-ROSTO-QUADRO-CHAVE-2810
  try { // KINEO-ROSTO-QUADRO-CHAVE-2810
    const sw = Math.min(256, bitmap.width), sh = Math.max(1, Math.round(bitmap.height * (sw / bitmap.width))) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const c = document.createElement('canvas'); c.width = sw; c.height = sh // KINEO-ROSTO-QUADRO-CHAVE-2810
    const ctx = c.getContext('2d', { willReadFrequently: true }); if (!ctx) return full // KINEO-ROSTO-QUADRO-CHAVE-2810
    ctx.drawImage(bitmap, 0, 0, sw, sh) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const px = ctx.getImageData(0, 0, sw, sh).data // KINEO-ROSTO-QUADRO-CHAVE-2810
    const dark = (row: number) => { // KINEO-ROSTO-QUADRO-CHAVE-2810
      let sum = 0, max = 0 // KINEO-ROSTO-QUADRO-CHAVE-2810
      for (let x = 0; x < sw; x++) { const i = (row * sw + x) * 4; const l = (px[i] * 299 + px[i + 1] * 587 + px[i + 2] * 114) / 1000; sum += l; if (l > max) max = l } // KINEO-ROSTO-QUADRO-CHAVE-2810
      return sum / sw < 18 && max < 40 // KINEO-ROSTO-QUADRO-CHAVE-2810
    } // KINEO-ROSTO-QUADRO-CHAVE-2810
    let top = 0; while (top < sh && dark(top)) top++ // KINEO-ROSTO-QUADRO-CHAVE-2810
    let bottom = 0; while (bottom < sh - top && dark(sh - 1 - bottom)) bottom++ // KINEO-ROSTO-QUADRO-CHAVE-2810
    const ok = (n: number) => n >= sh * 0.02 && n <= sh * 0.45 // KINEO-ROSTO-QUADRO-CHAVE-2810
    const t = ok(top) ? top : 0, b = ok(bottom) ? bottom : 0 // KINEO-ROSTO-QUADRO-CHAVE-2810
    if (!t && !b) return full // KINEO-ROSTO-QUADRO-CHAVE-2810
    const k = bitmap.height / sh // KINEO-ROSTO-QUADRO-CHAVE-2810
    const y = Math.round(t * k), h = Math.max(1, Math.round(bitmap.height - (t + b) * k)) // KINEO-ROSTO-QUADRO-CHAVE-2810
    return { x: 0, y, w: bitmap.width, h } // KINEO-ROSTO-QUADRO-CHAVE-2810
  } catch { return full } // KINEO-ROSTO-QUADRO-CHAVE-2810
} // KINEO-ROSTO-QUADRO-CHAVE-2810

// KINEO-ROSTO-QUADRO-CHAVE-2810 — o RECORTE DO ROSTO (2ª referência do quadro-chave; o 2º quadro-chave do fundador provou que ajuda).
// No servidor não há decodificador de imagem (sem sharp/canvas — CLAUDE.md), então o recorte nasce aqui, no navegador, a partir da
// foto JÁ normalizada: com o FaceDetector do navegador quando existe (Chrome Android/macOS), senão a heurística de selfie — quadrado
// centrado, lado = min(largura, 55% da altura), topo a 4% (a cabeça de um retrato de celular vive no terço de cima). Sai JPEG ≤ 768 px.
// Falhou = null, e o pedido segue só com a foto inteira (o servidor aceita as duas formas).
async function cropFace(file: File): Promise<File | null> { // KINEO-ROSTO-QUADRO-CHAVE-2810
  try { // KINEO-ROSTO-QUADRO-CHAVE-2810
    const bitmap = await createImageBitmap(file) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const W = bitmap.width, H = bitmap.height // KINEO-ROSTO-QUADRO-CHAVE-2810
    let side = Math.round(Math.min(W, H * 0.55)), cx = W / 2, cy = Math.round(H * 0.04) + side / 2 // KINEO-ROSTO-QUADRO-CHAVE-2810 — heurística de selfie
    const FD = (window as unknown as { FaceDetector?: new (o: { fastMode?: boolean; maxDetectedFaces?: number }) => { detect(i: ImageBitmap): Promise<Array<{ boundingBox: { x: number; y: number; width: number; height: number } }>> } }).FaceDetector // KINEO-ROSTO-QUADRO-CHAVE-2810
    if (FD) { // KINEO-ROSTO-QUADRO-CHAVE-2810
      try { // KINEO-ROSTO-QUADRO-CHAVE-2810
        const faces = await new FD({ fastMode: true, maxDetectedFaces: 1 }).detect(bitmap) // KINEO-ROSTO-QUADRO-CHAVE-2810
        const f = faces?.[0]?.boundingBox // KINEO-ROSTO-QUADRO-CHAVE-2810
        if (f && f.width > 24 && f.height > 24) { side = Math.round(Math.max(f.width, f.height) * 1.9); cx = f.x + f.width / 2; cy = f.y + f.height / 2 + f.height * 0.12 } // KINEO-ROSTO-QUADRO-CHAVE-2810 — 1,9× cobre cabelo e barba
      } catch {} // KINEO-ROSTO-QUADRO-CHAVE-2810 — detector indisponível/negado: fica a heurística
    } // KINEO-ROSTO-QUADRO-CHAVE-2810
    side = Math.max(64, Math.min(side, W, H)) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const x = Math.round(Math.min(Math.max(0, cx - side / 2), W - side)), y = Math.round(Math.min(Math.max(0, cy - side / 2), H - side)) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const out = Math.min(768, side) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const canvas = document.createElement('canvas'); canvas.width = out; canvas.height = out // KINEO-ROSTO-QUADRO-CHAVE-2810
    const ctx = canvas.getContext('2d'); if (!ctx) return null // KINEO-ROSTO-QUADRO-CHAVE-2810
    ctx.drawImage(bitmap, x, y, side, side, 0, 0, out, out) // KINEO-ROSTO-QUADRO-CHAVE-2810
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92)) // KINEO-ROSTO-QUADRO-CHAVE-2810
    return blob ? new File([blob], 'face.jpg', { type: 'image/jpeg' }) : null // KINEO-ROSTO-QUADRO-CHAVE-2810
  } catch { return null } // KINEO-ROSTO-QUADRO-CHAVE-2810
} // KINEO-ROSTO-QUADRO-CHAVE-2810

// KINEO-ABRACO-BEIJO-3110 — Abraço/Beijo de 2 pessoas: o modelo da fal recebe UMA foto, então as duas fotos viram uma só aqui, lado a lado
// (720×1280, metade para cada, recorte central puxado para o terço de cima, onde mora o rosto). Formato testado em produção em 30/10.
async function composePairPhoto(a: File, b: File): Promise<File> {
  const W = 720, H = 1280
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('canvas')
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H)
  for (const [i, f] of [a, b].entries()) {
    const im = await createImageBitmap(f)
    const tw = W / 2, s = Math.max(tw / im.width, H / im.height), sw = tw / s, sh = H / s
    const sx = (im.width - sw) / 2, sy = Math.max(0, Math.min(im.height - sh, (im.height - sh) * 0.2))
    ctx.drawImage(im, sx, sy, sw, sh, i * tw, 0, tw, H)
  }
  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92))
  if (!blob) throw new Error('compose')
  return new File([blob], 'pair.jpg', { type: 'image/jpeg' })
}

/** KINEO-CLIP-NA-MOLDURA-1011 — as peças da tela de Clips que a moldura nova recebe (o MESMO JSX, os MESMOS handlers). */
export interface PartesDoClipe { estilos: ReactNode; grade: ReactNode; tendencias: ReactNode; efeitos: ReactNode; meusClipes: ReactNode }

export default function ClipsClient({ publicEditorGuest, measurementActor = null, moldura, rotuloDosAjustes, semRepetir, separateEffectPlayback = false }: { publicEditorGuest?: boolean; measurementActor?: string | null; separateEffectPlayback?: boolean; moldura?: (p: PartesDoClipe) => ReactNode; /** KINEO-CLIP-RECREATE-JUNTOS-1511 — títulos (minúsculos) que a tela única já mostra na grade de modelos: o efeito igual não se repete nas fileiras do Clips. Sem ele, nada some. */ semRepetir?: ReadonlySet<string>; /** KINEO-CLIP-NA-MOLDURA-1011 — na moldura, o resumo do <details> chama "Details" como os outros passos */ rotuloDosAjustes?: string }) {
  const language = useInterfaceLanguage()
  const t = useCallback((key: ClipCopyKey, vars?: Record<string, string | number>) => clipCopy(language, key, vars), [language])
  useProductStage('clips') // KINEO-CLIPS-CORES-2026-10-01 — fundo e barra lateral na cor da aba, como Imagens/Espaços/Ads

  const [engines, setEngines] = useState<Engine[]>([])
  const [lockedEngines, setLockedEngines] = useState<LockedEngine[]>([]) // KINEO-S25-CLIPES-2026-10-06
  const [effects, setEffects] = useState<EffectCard[]>([])
  const [effectKey, setEffectKey] = useState<string | null>(null)
  const [maisOpcoes, setMaisOpcoes] = useState(false) // KINEO-CLIPS-TELA-0511 — motor e ajustes recolhidos; só muda no onToggle do <details>, nunca em efeito
  const ajustesDoClipe = useRef<HTMLDetailsElement>(null)
  const [ajustesDispensados, setAjustesDispensados] = useState<string | null>(null)
  const [faceRemixes, setFaceRemixes] = useState<FaceRemixCard[]>([]) // KINEO-ROSTO-NO-CLIPE-2810
  const [remixId, setRemixId] = useState<string | null>(null) // KINEO-ROSTO-NO-CLIPE-2810
  const [remixConsent, setRemixConsent] = useState(false) // KINEO-ROSTO-NO-CLIPE-2810 — a foto é da pessoa ou de alguém que concordou (o servidor exige)
  const [faceUrl, setFaceUrl] = useState<string | null>(null) // KINEO-ROSTO-QUADRO-CHAVE-2810 — o recorte do rosto (2ª referência do quadro-chave), subido junto com a foto no remix
  const [clips, setClips] = useState<Clip[]>([])
  const [balance, setBalance] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)

  const [engineKey, setEngineKey] = useState<string>('')
  const [seconds, setSeconds] = useState<number>(5)
  const [aspect, setAspect] = useState<string>('9:16')
  const [prompt, setPrompt] = useState('')
  // URL suggestions belong to the initial field. A later edit or deliberate template choice wins.
  const promptRevision = useRef(0)
  const localImage = useRef<File | null>(null)
  const localPreview = useRef<string | null>(null)
  function keepPhoto(file: File) {
    if (localPreview.current) URL.revokeObjectURL(localPreview.current)
    localImage.current = file
    localPreview.current = URL.createObjectURL(file)
    setPhotoUrl(localPreview.current)
  }
  useEffect(() => () => { if (localPreview.current) URL.revokeObjectURL(localPreview.current) }, [])
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('checkout_return') === '1' || publicEditorGuest === undefined || !params.has('draft')) return
    let mounted = true
    void readMediaDraft('clip').then(d => {
      if (!mounted) return
      if (!d) { setError({ text: 'Draft unavailable in this tab.', credits: false }); return }
      if (promptRevision.current === 0) {
        promptRevision.current++
        setPrompt(d.fields.prompt)
      }
      setEngineKey(d.fields.engine); setSeconds(Number(d.fields.seconds))
      setAspect(d.fields.aspect); setEffectKey(d.fields.effect || null); setRemixId(d.fields.remix || null)
      setRemixConsent(d.fields.consent === 'true')
      if (d.photos[0]) keepPhoto(d.photos[0])
    }).catch(() => { if (mounted) setError({ text: 'Could not restore the draft.', credits: false }) })
    return () => { mounted = false }
  }, [publicEditorGuest, measurementActor])
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoProblem, setPhotoProblem] = useState<ClipPhotoProblem | null>(null)
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  // upgrade (KINEO-S25-CLIPES-2026-10-06): recusa 402 engine_paid → o link é "ver planos", não "adicionar créditos".
  const [error, setError] = useState<{ text: string; credits: boolean; upgrade?: string | null } | null>(null)
  const [pairFiles, setPairFiles] = useState<[File | null, File | null]>([null, null])
  const pendingPhoto = useRef<File | null>(null)
  const [checkoutRef] = useState(() => {
    if (typeof window === 'undefined') return null
    const params = new URLSearchParams(window.location.search)
    return params.get('checkout_return') === '1' ? params.get('draft') : null
  })
  const clipFile = () => pendingPhoto.current ?? (photoUrl === localPreview.current ? localImage.current : null)
  const localPair = () => !photoUrl && effects.some(fx => fx.key === effectKey && fx.pair) && pairFiles.some(Boolean)
  const photoReturn = useCreditReturn(() => {
    rememberClipEffect(null) // The unscoped gallery preference must not outlive this account's draft.
    return {
      prompt, engine: engineKey, seconds, aspect, effect: effectKey, remix: remixId,
      photo: clipFile() ? null : photoUrl, face: faceUrl, pair: localPair() ? pairFiles.map(Boolean) : null,
    }
  }, (draft, photos) => {
    if (promptRevision.current || typeof draft.prompt !== 'string') return
    promptRevision.current++
    effectFromUrlRef.current = true
    setPrompt(draft.prompt)
    setEngineKey(draft.engine)
    setSeconds(draft.seconds)
    setAspect(draft.aspect)
    setEffectKey(draft.effect)
    setRemixId(draft.remix)
    setRemixConsent(false)
    if (draft.pair) {
      const first = draft.pair[0] ? photos.shift() ?? null : null
      const second = draft.pair[1] ? photos.shift() ?? null : null
      setPairFiles([first, second])
      if (first && second) void composePairPhoto(first, second).then(keepPhoto, () => setError({ text: ui('Add your photo again'), credits: false }))
    } else if (photos[0]) keepPhoto(photos[0])
    else setPhotoUrl(draft.photo)
    setFaceUrl(draft.face)
    if (checkoutRef && editorCheckoutHref() === '/create/clip?volta=1&draft=' + checkoutRef + '&checkout_return=1') clearEditorCheckout()
  }, !publicEditorGuest, {
    slot: 'clip',
    ticket: checkoutRef,
    files: () => {
      if (localPair()) return pairFiles.filter((file): file is File => !!file)
      const file = clipFile()
      return file ? [file] : []
    },
    plan: keepForPricing,
  })
  function keepForPricing(event: MouseEvent) {
    const owner = measurementActor
    if (!CHECKOUT_EDITOR_RETURN_1112 || !owner || typeof Element === 'undefined') return
    const link = editorPricingLink(event)
    if (!link) return
    const ref = crypto.randomUUID()
    return {
      slot: ref,
      leave() {
        clearEditorCheckout()
        rememberEditorCheckout('clip', ref)
        tagEditorCheckoutHistory('clip', ref)
        window.location.assign(editorPlansHref(link.href, owner, 'clip', ref))
      },
    }
  }
  const fileRef = useRef<HTMLInputElement>(null)
  // KINEO-ABRACO-BEIJO-3110 — as 2 fotos do Abraço/Beijo (a foto que vai ao servidor é a junção das duas).
  const pairRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)]
  // KINEO-ESTREIA-3110 — o clipe pedido NESTA visita ganha a sala ao vivo e a estreia (os antigos ficam só na grade).
  // poster = a foto enviada (vira o quadro da sala); pair = Abraço/Beijo (a foto carregada é a junção, não serve a outro efeito).
  const [premiere, setPremiere] = useState<{ id: string; poster: string | null; title: string | null; pair: boolean } | null>(null)
  const premiereRef = useRef<HTMLDivElement>(null)
  const ui = useUiCopy()

  const load = useCallback(() => {
    setLoading(true)
    setLoadFailed(false)
    fetch('/api/clips', { cache: 'no-store' })
      .then(async (r) => {
        const d = await r.json().catch(() => null)
        if (Array.isArray(d?.engines)) setEngines(d.engines)
        if (Array.isArray(d?.locked_engines)) setLockedEngines(d.locked_engines)
        if (Array.isArray(d?.effects)) setEffects(d.effects)
        if (Array.isArray(d?.face_remixes)) setFaceRemixes(d.face_remixes) // KINEO-ROSTO-NO-CLIPE-2810
        if (typeof d?.balance === 'number') setBalance(d.balance)
        if (!r.ok) { setLoadFailed(true); return }
        if (Array.isArray(d?.clips)) setClips(d.clips)
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false))
  }, [])
  useEffect(() => {
    if (publicEditorGuest || !shouldFetchCreditsForBrowser()) return
    const refresh = () => void fetch('/api/credits', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (typeof d?.credits === 'number') setBalance(d.credits) })
      .catch(() => {})
    refresh()
    window.addEventListener('creditsChanged', refresh)
    return () => window.removeEventListener('creditsChanged', refresh)
  }, [publicEditorGuest])
  useEffect(() => { load() }, [load])

  // Primeiro motor da lista (ou ?engine= vindo do menu) e a primeira duração dele.
  useEffect(() => {
    if (engineKey || engines.length === 0) return
    const wanted = new URLSearchParams(window.location.search).get('engine')
    const first = engines.find((e) => e.key === wanted) ?? engines[0]
    setEngineKey(first.key)
    setSeconds(first.seconds[0])
  }, [engines, engineKey])

  // ?effect=<chave> (ex.: vindo da home "clips-first") já abre com o efeito escolhido — só se a galeria o trouxe.
  const effectFromUrlRef = useRef(false)
  useEffect(() => {
    if (effectFromUrlRef.current || effects.length === 0) return
    effectFromUrlRef.current = true
    const wanted = new URLSearchParams(window.location.search).get('effect')
    // KINEO-CLIPE360-AMOSTRA-1410 — ?effect= vence; senão volta o efeito que a pessoa escolheu nesta aba (só se a galeria o trouxe).
    const restored = restoredClipEffect({ fromUrl: wanted, remembered: rememberedClipEffect(), effectKeys: effects.map((fx) => fx.key) })
    if (restored) setEffectKey(restored)
    // KINEO-EFEITO-ROLA-3110 — fundador 30/10: vindo do Trending/home com ?effect=, a pessoa caía no topo e tinha de rolar para achar
    // "Adicionar foto". Agora a tela desce sozinha até o painel do efeito (só quando o efeito veio do link, não ao restaurar a aba).
    if (restored && wanted === restored) window.setTimeout(() => document.getElementById('clip-effect-panel')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350)
  }, [effects])

  // KINEO-AVISO-CLIPE-GRATIS-2026-10-06 — a ideia pronta do aviso "Você tem 1 clipe grátis" (lib/clips/freeClipNotice.ts):
  // vinda do /studio (?free_clip=1) ou do botão do aviso aqui mesmo (evento de janela). Preenche motor, duração, formato e a
  // ideia, e leva o olho ao botão de gerar — nada dispara sozinho. Motor fora do catálogo da conta: o primeiro que faz texto
  // na duração da ideia.
  const [freeClipPending, setFreeClipPending] = useState(false)
  const freePromptRevision = useRef(0)
  const freeClipOriginRef = useRef(false)
  const freeClipFocusRef = useRef(false)
  const markTestRef = useRef(false) // KINEO-MARCA-TESTE-INTERNO-2026-10-06 — ?marca=1 (clipe de prova da marca; só vale para conta da casa)
  useEffect(() => {
    markTestRef.current = new URLSearchParams(window.location.search).get(FREE_CLIP_MARK_TEST_PARAM) === '1'
    if (new URLSearchParams(window.location.search).get(FREE_CLIP_NOTICE_PARAM) === '1') setFreeClipPending(true)
    const onApply = () => {
      freePromptRevision.current = ++promptRevision.current
      setFreeClipPending(true)
    }
    window.addEventListener(FREE_CLIP_APPLY_EVENT, onApply)
    return () => window.removeEventListener(FREE_CLIP_APPLY_EVENT, onApply)
  }, [])
  useEffect(() => {
    if (!freeClipPending || engines.length === 0) return
    setFreeClipPending(false)
    const fits = (e: Engine) => e.text && e.seconds.includes(FREE_CLIP_IDEA.seconds)
    const target = engines.find((e) => e.key === FREE_CLIP_IDEA.engine && fits(e)) ?? engines.find(fits)
    if (!target) return
    setEffectKey(null)
    rememberClipEffect(null) // KINEO-CLIPE360-AMOSTRA-1410
    setPhotoUrl(null)
    setPhotoProblem(null)
    setEngineKey(target.key)
    setSeconds(FREE_CLIP_IDEA.seconds)
    setAspect(FREE_CLIP_IDEA.aspect)
    if (freePromptRevision.current === promptRevision.current) setPrompt(FREE_CLIP_IDEA.prompt)
    setError(null)
    freeClipOriginRef.current = true
    freeClipFocusRef.current = true
  }, [freeClipPending, engines])

  // KINEO-EM-ALTA-2610 — "Fazer este": só PREENCHE motor, duração, formato e ideia (clipe por texto, sem foto). Nada é gerado
  // nem cobrado sem a pessoa apertar Gerar. ?trend=<chave> (link da home/redes) aplica o mesmo, uma vez, quando os motores chegam.
  function applyTrend(trend: ClipTrend, fromUrl = false) {
    const target = trendTarget(trend, engines)
    if (!target) return
    setEffectKey(null)
    rememberClipEffect(null)
    setPhotoUrl(null)
    setPhotoProblem(null)
    setEngineKey(target.key)
    setSeconds(trend.seconds)
    setAspect(trend.aspect)
    if (!fromUrl) promptRevision.current++
    if (!fromUrl || promptRevision.current === 0) setPrompt(trend.prompt)
    setError(null)
    requestAnimationFrame(() => document.querySelector<HTMLTextAreaElement>('.creation-input textarea')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }
  const trendFromUrlRef = useRef(false)
  useEffect(() => {
    if (trendFromUrlRef.current || engines.length === 0 || !CLIP_TRENDS_PUBLIC) return
    trendFromUrlRef.current = true
    const wanted = clipTrendByKey(new URLSearchParams(window.location.search).get('trend'))
    if (wanted) applyTrend(wanted, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engines])
  // KINEO-GALERIA-HOME-2710 — "Make one like this" do Made with Kineo: ?prompt= só PREENCHE a ideia (o motor vem do ?engine= de
  // sempre). Nada é gerado nem cobrado sem a pessoa apertar Gerar; ?trend= e ?effect= vencem.
  const promptFromUrlRef = useRef(false) // KINEO-GALERIA-HOME-2710
  useEffect(() => { // KINEO-GALERIA-HOME-2710
    if (promptFromUrlRef.current || engines.length === 0) return // KINEO-GALERIA-HOME-2710
    promptFromUrlRef.current = true // KINEO-GALERIA-HOME-2710
    if (promptRevision.current !== 0) return
    const sp = new URLSearchParams(window.location.search) // KINEO-GALERIA-HOME-2710
    if (sp.get('trend') || sp.get('effect')) return // KINEO-GALERIA-HOME-2710
    const p = galeriaPromptFromUrl(sp.get('prompt')) // KINEO-GALERIA-HOME-2710
    if (p) setPrompt(p) // KINEO-GALERIA-HOME-2710
  }, [engines]) // KINEO-GALERIA-HOME-2710

  // KINEO-ROSTO-NO-CLIPE-2810 — ?remix=<id> (botão "Put your face in it" da galeria e da home) abre o modo foto com a cena, uma vez,
  // KINEO-ROSTO-NO-CLIPE-2810 — quando o catálogo chega; só se o servidor trouxe o item para esta conta. Nada é gerado sem o clique.
  const remixFromUrlRef = useRef(false) // KINEO-ROSTO-NO-CLIPE-2810
  useEffect(() => { // KINEO-ROSTO-NO-CLIPE-2810
    if (remixFromUrlRef.current || faceRemixes.length === 0) return // KINEO-ROSTO-NO-CLIPE-2810
    remixFromUrlRef.current = true // KINEO-ROSTO-NO-CLIPE-2810
    const wanted = new URLSearchParams(window.location.search).get('remix') // KINEO-ROSTO-NO-CLIPE-2810
    const found = faceRemixes.find((r) => r.id === wanted) // KINEO-ROSTO-NO-CLIPE-2810
    if (!found) return // KINEO-ROSTO-NO-CLIPE-2810
    setRemixId(found.id) // KINEO-ROSTO-NO-CLIPE-2810
    setEffectKey(null) // KINEO-ROSTO-NO-CLIPE-2810
    rememberClipEffect(null) // KINEO-ROSTO-NO-CLIPE-2810
    void trackClosedEvent('face_remix_opened', { id: found.id }) // KINEO-ROSTO-NO-CLIPE-2810
  }, [faceRemixes]) // KINEO-ROSTO-NO-CLIPE-2810
  const remix = faceRemixes.find((r) => r.id === remixId) ?? null // KINEO-ROSTO-NO-CLIPE-2810
  // KINEO-DANCA-PUBLICA-3110 [TRAVA 8.2 — vai do fundador 31/10 "3A"] — os modelos da casa (Friday Groove) ganham cartão na grade de
  // efeitos do /clips: é onde a pessoa procura efeito. Os remixes da galeria seguem com o botão na home (curadoria do fundador, intocada).
  const houseRemixes = faceRemixes.filter((r) => r.house === true) // KINEO-DANCA-PUBLICA-3110
  function chooseHouseRemix(id: string) { // KINEO-DANCA-PUBLICA-3110 — o mesmo estado do ?remix=<id>; nada é gerado sem o clique no botão do painel
    setRemixId(id) // KINEO-DANCA-PUBLICA-3110
    setEffectKey(null) // KINEO-DANCA-PUBLICA-3110
    rememberClipEffect(null) // KINEO-DANCA-PUBLICA-3110
    setError(null) // KINEO-DANCA-PUBLICA-3110
    void trackClosedEvent('face_remix_opened', { id, surface: 'clips_effects' }) // KINEO-DANCA-PUBLICA-3110
    window.requestAnimationFrame(() => document.getElementById('clip-remix-panel')?.scrollIntoView({ block: 'center', behavior: 'smooth' })) // KINEO-DANCA-PUBLICA-3110
  } // KINEO-DANCA-PUBLICA-3110

  const effect = effects.find((fx) => fx.key === effectKey) ?? null
  const engine = engines.find((e) => e.key === engineKey) ?? null
  // KINEO-CLIPS-TELA-0511 — duração que o motor não faz deixa o botão apagado: as opções abrem para a explicação aparecer. Derivado, sem setState.
  const duracaoIncompativel = engine && !engine.seconds.includes(seconds) ? `${engine.key}:${seconds}` : null
  const opcoesAbertas = maisOpcoes || (duracaoIncompativel !== null && (!moldura || duracaoIncompativel !== ajustesDispensados))
  const fecharAjustes = useCallback((restaurarFoco: boolean) => {
    const detalhes = ajustesDoClipe.current
    if (detalhes?.open) detalhes.open = false
    setAjustesDispensados(duracaoIncompativel)
    setMaisOpcoes(false)
    if (restaurarFoco) detalhes?.querySelector('summary')?.focus({ preventScroll: true })
  }, [duracaoIncompativel])

  useEffect(() => {
    if (!moldura) return
    const fecharComEsc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !ajustesDoClipe.current?.open) return
      event.preventDefault()
      fecharAjustes(true)
    }
    const fecharPorFora = (event: PointerEvent) => {
      const detalhes = ajustesDoClipe.current
      if (detalhes?.open && !detalhes.contains(event.target as Node)) fecharAjustes(false)
    }
    window.addEventListener('keydown', fecharComEsc)
    window.addEventListener('pointerdown', fecharPorFora)
    return () => {
      window.removeEventListener('keydown', fecharComEsc)
      window.removeEventListener('pointerdown', fecharPorFora)
    }
  }, [moldura, fecharAjustes])
  const efeitosDaVitrine = useMemo(() => efeitosDaVitrineDoClipe(effects), [effects]) // KINEO-CLIPS-TELA-0511 — só a vitrine; `effects` segue inteiro para ?effect= e "Meus clipes"

  // KINEO-S25-CLIPES-2026-10-06 — o denominador do selo: o card trancado ESTEVE na tela (1× por carga e por motor). Mesmo
  // evento do card do filme do 2.5, com surface:'clips'; o clique (CLIP_PAID_EVENTS.clicked) sem isto seria número solto.
  const lockedSeenRef = useRef(new Set<string>())
  useEffect(() => {
    if (loading || effect || !opcoesAbertas) return // KINEO-CLIPS-TELA-0511 — o card trancado agora mora nas opções recolhidas: impressão só quando ele aparece
    for (const e of lockedEngines) {
      if (lockedSeenRef.current.has(e.key)) continue
      lockedSeenRef.current.add(e.key)
      void trackClosedEvent(CLIP_PAID_EVENTS.shown, { surface: 'clips', engine: e.key, balance })
    }
  }, [lockedEngines, loading, effect, opcoesAbertas]) // eslint-disable-line react-hooks/exhaustive-deps
  const withPhoto = !!photoUrl
  const allSeconds = useMemo(() => Array.from(new Set(engines.flatMap((e) => e.seconds))).sort((a, b) => a - b), [engines])
  const aspectChoices = engine ? (withPhoto ? engine.photoAspects : engine.textAspects) : []
  const effectiveAspect = aspectChoices.length === 0 ? 'image' : aspectChoices.includes(aspect) ? aspect : aspectChoices[0]
  const lengthOk = !!engine && engine.seconds.includes(seconds)
  const modeProblem: ClipCopyKey | null = !engine ? null : withPhoto && !engine.photo ? 'noPhoto' : !withPhoto && !engine.text ? 'needsPhoto' : null
  const cost = engine && lengthOk ? engine.credits[String(seconds)] : null
  const alternatives = engines.filter((e) => e.key !== engineKey && e.seconds.includes(seconds) && (withPhoto ? e.photo : e.text))
  // KINEO-S25-FOTO-CLIPES-1610 — motor sem foto (hoje só o Seedance 2.5): o "Add photo" some e no lugar vem a frase noPhoto com
  // os motores que animam foto — Kling 3 e Seedance 1.5 primeiro (os dois animaram as fotos que o 2.5 recusou em 16/10).
  const photoBlocked = !effect && !remix && !!engine && !engine.photo // KINEO-ROSTO-NO-CLIPE-2810
  const photoPicks = photoBlocked
    ? (() => {
        const withPhotoEngines = engines.filter((e) => e.photo && e.key !== engineKey)
        const preferred = (['hollywood', 'seedance'] as const).flatMap((k) => withPhotoEngines.filter((e) => e.key === k))
        return preferred.length > 0 ? preferred : withPhotoEngines
      })()
    : []
  const textOk = withPhoto ? prompt.trim().length === 0 || prompt.trim().length >= 3 : prompt.trim().length >= 3
  const canGenerate = !!engine && lengthOk && !modeProblem && textOk && !busy && !uploading && !photoProblem && cost !== null
  // KINEO-CLIPE-OU-FILME-3010 — texto de filme sem foto: o botão principal leva ao Filme narrado; o clipe fica como opção pequena.
  const roteiroDeFilme = !withPhoto && pareceRoteiroDeFilme(prompt)
  const roteiroVistoRef = useRef(false)
  useEffect(() => {
    if (!roteiroDeFilme) { roteiroVistoRef.current = false; return }
    if (roteiroVistoRef.current) return
    roteiroVistoRef.current = true
    void trackClosedEvent(CLIPE_ROTEIRO_EVENTOS.shown, { chars: prompt.trim().length, seconds, engine: engine?.key ?? null })
  }, [roteiroDeFilme]) // eslint-disable-line react-hooks/exhaustive-deps
  // KINEO-CLIPE-LOGO-3010 — cita marca/empresa e não tem foto: a nota pede o logo (nunca bloqueia).
  const pedeLogo = !withPhoto && !effect && !remix && !photoBlocked && citaMarcaNoClipe(prompt)
  const logoVistoRef = useRef(false)
  useEffect(() => {
    if (!pedeLogo || logoVistoRef.current) return
    logoVistoRef.current = true
    void trackClosedEvent(CLIPE_LOGO_EVENTOS.shown, { chars: prompt.trim().length })
  }, [pedeLogo]) // eslint-disable-line react-hooks/exhaustive-deps
  // KINEO-CLIPE360-AMOSTRA-1410 — a nota do giro (lib/clips/clipRotateHint.ts). Fora do canGenerate de propósito: nunca bloqueia.
  const rotateHint = clipRotateHint({ prompt, withPhoto, effectChosen: !!effect, effectKeys: effects.map((fx) => fx.key) })

  // KINEO-AVISO-CLIPE-GRATIS-2026-10-06 — ideia pronta aplicada: assim que o botão de gerar acende, ele vem para o centro e
  // ganha o foco (a pessoa só aperta).
  useEffect(() => {
    if (!freeClipFocusRef.current || !canGenerate) return
    freeClipFocusRef.current = false
    const review = document.getElementById('clip-generation-review')
    review?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    review?.querySelector<HTMLButtonElement>('button[data-clip-action="generate"]')?.focus({ preventScroll: true })
  }, [canGenerate, prompt, engineKey])

  function chooseEngine(next: Engine) {
    setEngineKey(next.key)
    setPhotoProblem(null)
    setError(null)
    // Trocar de MOTOR com uma duração que ele não faz: vai para a duração mais próxima que o card acabou de mostrar.
    if (!next.seconds.includes(seconds)) {
      const nearest = next.seconds.reduce((best, s) => (Math.abs(s - seconds) < Math.abs(best - seconds) || (Math.abs(s - seconds) === Math.abs(best - seconds) && s > best) ? s : best), next.seconds[0])
      setSeconds(nearest)
    }
  }

  async function uploadClipPhoto(f: File): Promise<string> { // KINEO-ABRACO-BEIJO-3110 — um caminho só de upload (foto, rosto e par)
    const fd = new FormData()
    fd.append('file', f)
    fd.append('rights', 'true')
    fd.append('purpose', 'animate')
    const res = await fetch('/api/avatar/upload', { method: 'POST', body: fd })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || typeof data?.url !== 'string') throw new Error(typeof data?.error === 'string' ? data.error : 'Upload failed. Please try again.')
    return data.url as string
  }

  async function onPhoto(file: File | null) {
    if (!file) return
    setError(null)
    setPhotoProblem(null)
    pendingPhoto.current = file
    photoReturn.clearMissing()
    setUploading(true)
    setFaceUrl(null) // KINEO-ROSTO-QUADRO-CHAVE-2810
    try {
      const normalized = await compressPhoto(file, !!remix) // KINEO-ROSTO-QUADRO-CHAVE-2810 — no remix: sempre JPEG ≤ 1600 px, sem barras pretas
      const limitAspect = !remix && (effect ? effect.photoAspectLimited : engine?.photoAspectLimited) === true
      const problem = await clipPhotoProblem(normalized, limitAspect)
      if (problem) {
        setPhotoProblem(problem)
        return
      }
      if (publicEditorGuest) { keepPhoto(normalized); return }
      const upload = uploadClipPhoto // KINEO-ABRACO-BEIJO-3110 — o upload subiu para o componente (a foto comum, o rosto e as 2 fotos do Abraço/Beijo usam o mesmo)
      const url = await upload(normalized) // KINEO-ROSTO-QUADRO-CHAVE-2810
      setPhotoUrl(url) // KINEO-ROSTO-QUADRO-CHAVE-2810
      // KINEO-ROSTO-QUADRO-CHAVE-2810 — remix: o recorte do rosto sobe como 2ª foto (moderada no upload como a 1ª). Falhou = segue só com a foto.
      if (remix) { // KINEO-ROSTO-QUADRO-CHAVE-2810
        const face = await cropFace(normalized) // KINEO-ROSTO-QUADRO-CHAVE-2810
        if (face) setFaceUrl(await upload(face).catch(() => null)) // KINEO-ROSTO-QUADRO-CHAVE-2810
      } // KINEO-ROSTO-QUADRO-CHAVE-2810
    } catch (e) {
      setError({ text: e instanceof Error ? e.message : 'Upload failed. Please try again.', credits: false })
    } finally {
      setUploading(false)
      pendingPhoto.current = null
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function chooseEffect(key: string) {
    const next = effectKey === key ? null : key // KINEO-CLIPE360-AMOSTRA-1410 — o mesmo vai-e-volta do cartão, agora lembrado
    setEffectKey(next)
    rememberClipEffect(next)
    setPhotoProblem(null)
    setError(null)
    window.requestAnimationFrame(() => document.getElementById('clip-effect-panel')?.scrollIntoView({ block: 'center', behavior: 'smooth' })) // KINEO-EFEITO-ROLA-3110 — o painel aparece inteiro, não só a borda
  }

  // KINEO-CLIPE360-AMOSTRA-1410 — a troca de 1 clique da nota do giro: o efeito Produto 360° com a MESMA foto (o texto fica
  // guardado se a pessoa voltar ao clipe livre). Nada é gerado aqui — a pessoa ainda aperta o botão do efeito.
  function switchToRotateEffect() {
    if (!effects.some((fx) => fx.key === CLIP_ROTATE_EFFECT_KEY)) return
    setEffectKey(CLIP_ROTATE_EFFECT_KEY)
    rememberClipEffect(CLIP_ROTATE_EFFECT_KEY)
    setPhotoProblem(null)
    setError(null)
    window.requestAnimationFrame(() => document.getElementById('clip-effect-panel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  async function generate() {
    if (!engine || !canGenerate) return
    await send({ engine: engine.key, seconds, aspect: effectiveAspect === 'image' ? null : effectiveAspect, prompt: promptDoClipeComEstilo(prompt), image_url: photoUrl }) // KINEO-CENA-PEDIDO-3010 — "animado" do pedido chega ao motor
  }

  // Efeito: só a chave e a foto. Prompt, motor, duração e formato quem decide é o servidor (pelo catálogo).
  async function onPairPhoto(idx: 0 | 1, file: File | null) { // KINEO-ABRACO-BEIJO-3110
    if (!file) return
    setError(null)
    photoReturn.clearMissing()
    const next: [File | null, File | null] = [...pairFiles] as [File | null, File | null]
    next[idx] = file
    setPairFiles(next)
    setPhotoUrl(null)
    if (!next[0] || !next[1]) return
    setUploading(true)
    try {
      const joined = await composePairPhoto(next[0], next[1]) // KINEO-ABRACO-BEIJO-3110
      if (publicEditorGuest) { keepPhoto(joined); return }
      setPhotoUrl(await uploadClipPhoto(joined)) // KINEO-ABRACO-BEIJO-3110 — o MESMO upload/termo de direitos da foto comum (um caminho só)
    } catch (e) {
      setError({ text: e instanceof Error ? e.message : 'Upload failed. Please try again.', credits: false })
    } finally {
      setUploading(false)
    }
  }

  async function generateEffect() {
    if (!effect || !photoUrl || busy || uploading) return
    await send({ effect: effect.key, image_url: photoUrl })
  }

  // KINEO-ROSTO-NO-CLIPE-2810 — remix: só o id, a foto e o consentimento. Prompt, motor, duração e formato quem monta é o servidor.
  async function generateRemix() { // KINEO-ROSTO-NO-CLIPE-2810
    if (!remix || !photoUrl || !remixConsent || busy || uploading) return // KINEO-ROSTO-NO-CLIPE-2810
    await send({ remix: remix.id, image_url: photoUrl, consent: true, ...(faceUrl ? { face_image_url: faceUrl } : {}) }) // KINEO-ROSTO-NO-CLIPE-2810 · KINEO-ROSTO-QUADRO-CHAVE-2810 — + o recorte do rosto, quando o navegador o fez
  } // KINEO-ROSTO-NO-CLIPE-2810

  async function send(payload: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    const key = newKey(markTestRef.current)
    try {
      if (publicEditorGuest) {
        const fields = { prompt, engine: engineKey, seconds: String(seconds), aspect, effect: effectKey ?? '', remix: remixId ?? '', consent: String(remixConsent) }
        const photos = photoUrl && localImage.current && photoUrl === localPreview.current ? [localImage.current] : []
        window.location.assign(await saveMediaDraft('clip', fields, photos))
        return
      }
      if (payload.image_url && payload.image_url === localPreview.current && localImage.current) {
        const file = localImage.current
        const url = await uploadClipPhoto(file)
        payload = { ...payload, image_url: url }
        setPhotoUrl(url)
        if (payload.remix) {
          const face = await cropFace(file)
          if (face) payload.face_image_url = await uploadClipPhoto(face)
        }
      }
      const res = await fetch('/api/clips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
        body: JSON.stringify({ ...payload, idempotency_key: key,
          ...(CLIP_MEASUREMENT_ENABLED && payload.effect ? { clip_origin: readClipEntryOrigin() } : {}),
          // KINEO-AVISO-CLIPE-GRATIS-2026-10-06 — o pedido saiu da ideia pronta do aviso: o servidor grava o fato com o clip_id.
          ...(freeClipOriginRef.current && !payload.effect ? { free_clip_notice: true } : {}),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (data?.clip) setClips((xs) => [data.clip as Clip, ...xs.filter((c) => c.id !== data.clip.id)])
      if (res.ok && data?.clip?.id) { // KINEO-ESTREIA-3110 — só a tela muda: guarda qual clipe é o desta visita
        const fx = typeof payload.effect === 'string' ? effects.find((e) => e.key === payload.effect) ?? null : null
        const rx = typeof payload.remix === 'string' ? faceRemixes.find((r) => r.id === payload.remix) ?? null : null
        setPremiere({ id: String(data.clip.id), poster: typeof payload.image_url === 'string' ? payload.image_url : null, title: fx?.title ?? rx?.title ?? null, pair: fx?.pair === true })
      }
      if (typeof data?.balance === 'number') setBalance(data.balance)
      if (res.ok && !payload.effect) freeClipOriginRef.current = false
      if (res.status === 401) { // KINEO-CRIAR-SEM-PAREDE-1511 [dono 15/11 "você conserta"] — visitante: o Generate abre o CADASTRO e volta ao /clips com a mesma ideia (era o erro vermelho "You must be signed in" + link para "Welcome back")
        window.location.assign(cadastroComVolta(voltaDoClipe(payload, prompt))) // KINEO-CRIAR-SEM-PAREDE-1511
        return // KINEO-CRIAR-SEM-PAREDE-1511
      } // KINEO-CRIAR-SEM-PAREDE-1511
      if (!res.ok) {
        // KINEO-S25-CLIPES-2026-10-06 — 402 engine_paid (motor só de planos pagos) leva aos planos, não à recarga de créditos.
        if (data?.code === 'debit_failed') window.dispatchEvent(new Event('creditsChanged'))
        const paidOnly = data?.code === 'engine_paid'
        setError({
          text: data?.code === 'debit_failed' ? ui('That did not work. Please try again.') : typeof data?.error === 'string' ? data.error : 'Could not start the clip.',
          credits: !paidOnly && data?.code === 'credits' && res.status === 402,
          upgrade: paidOnly ? (typeof payload.engine === 'string' ? clipPaidUpgradeHref(payload.engine) : '/pricing#plans') : null,
        })
        return
      }
      window.dispatchEvent(new Event('creditsChanged'))
    } catch {
      setError({ text: 'Connection lost. Check “My clips” before trying again.', credits: false })
    } finally {
      setBusy(false)
    }
  }

  // Poll só dos clipes em andamento (no máximo 3 por conta), a cada 6 s.
  const [paused, setPaused] = useState<string[]>([])
  const inFlight = clips.filter((c) => !paused.includes(c.id) && (c.status === 'pending' || c.status === 'processing')).map((c) => c.id).join(',')
  useEffect(() => {
    if (!inFlight) return
    const ids = inFlight.split(',')
    const checking = new Map<string, AbortController>()
    const failures = new Map<string, number>()
    let active = true
    const desde = Date.now() // KINEO-FILME-RAPIDO-1710 · polling — pergunta JÁ (antes esperava 6 s) e a cada 3 s nos 2 primeiros minutos; depois, 6 s
    let timer = 0 // KINEO-FILME-RAPIDO-1710 · polling
    const perguntar = () => { // KINEO-FILME-RAPIDO-1710 · polling — era: const timer = window.setInterval(() => {
      for (const id of ids) {
        if (checking.has(id)) continue
        const controller = new AbortController()
        checking.set(id, controller)
        const timeout = window.setTimeout(() => controller.abort(), 65_000)
        fetch(`/api/clips/status?id=${encodeURIComponent(id)}`, { cache: 'no-store', signal: controller.signal })
          .then(async (r) => {
            if (!r.ok) throw r.status
            const d = await r.json()
            if (!active) return
            if (d?.clip?.id !== id) throw new Error('Missing clip')
            failures.delete(id)
            setClips((xs) => xs.map((c) => (c.id === id ? d.clip : c)))
            if (d.clip.status === 'failed' && d.clip.credits_refunded > 0) window.dispatchEvent(new Event('creditsChanged'))
          })
          .catch(status => {
            if (!active) return
            const count = (failures.get(id) ?? 0) + 1
            failures.set(id, count)
            if (status === 401 || status === 404 || count >= 3) setPaused(list => [...list, id])
          })
          .finally(() => { checking.delete(id); window.clearTimeout(timeout) })
      }
      timer = window.setTimeout(perguntar, intervaloDePoll(desde, Date.now(), POLL_RAPIDO_ADS_MS, 6000)) // KINEO-FILME-RAPIDO-1710 · polling — era: }, 6000)
    } // KINEO-FILME-RAPIDO-1710 · polling
    perguntar() // KINEO-FILME-RAPIDO-1710 · polling
    return () => {
      active = false
      window.clearTimeout(timer)
      checking.forEach(controller => controller.abort())
    }
  }, [inFlight])

  // KINEO-ESTREIA-3110 — a estreia lê o MESMO estado que o poll acima já atualiza (nada de rota nova). Falhou = sem estreia:
  // o cartão da grade já diz o estorno. O próximo: outro efeito da estação/mais novo (com prévia), nunca o mesmo nem um de 2 fotos.
  const premiereClip = premiere ? clips.find((c) => c.id === premiere.id) ?? null : null
  const retryStatus = (id: string) => <div role="alert">
    {t('loadFailed')} <button type="button" className="pill" onClick={() => setPaused(list => list.filter(x => x !== id))}>{t('tryAgain')}</button>
  </div>
  const premiereReady = premiereClip?.status === 'done' && !!premiereClip.video_url
  usePremiereBeacon(premiereReady, 'clip')
  const premiereTitle = premiere?.title ? ui(premiere.title) : premiereClip?.prompt ? premiereClip.prompt.slice(0, 90) : ui('Your clip')
  const premiereNextFx = premiereClip ? trendRowEffects(efeitosDaVitrine, 0).find((fx) => fx.key !== premiereClip.effect && !fx.pair) ?? null : null
  useEffect(() => {
    if (!premiere?.id) return
    window.requestAnimationFrame(() => premiereRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }, [premiere?.id])

  // KINEO-DOWNLOAD-CLIPE-3010 — era um fetch+blob próprio, sem evento: o Clipe nunca contou video_downloaded e a régua
  // "download = gostou" lia zero. Agora o helper comum: clique, bytes, falha e link manual com a mesma semântica das outras telas.
  async function download(url: string, name: string, clipId?: string) {
    await downloadVideoFile({ url, filename: name, exportType: 'current_asset', surface: 'clips', videoId: clipId ?? null, extra: { product: 'clip' } })
  }

  // KINEO-CLIPE-MARCA-2026-10-06 — "Post it" (todas as contas). No celular: a folha de compartilhar com o ARQUIVO (TikTok e
  // Reels aparecem ali) e a legenda pronta. Sem compartilhamento de arquivo (computador): baixa o MP4 e copia a legenda.
  // A cópia começa no próprio toque — alguns navegadores negam a área de transferência depois de um await.
  const postFiles = useRef(new Map<string, File>())
  const [postBusy, setPostBusy] = useState<string | null>(null)
  const [postNote, setPostNote] = useState<{ id: string; kind: 'shared' | 'downloaded' | 'manual' | 'again' } | null>(null)

  async function copyCaption(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(CLIP_SHARE_CAPTION)
      return true
    } catch {
      return false
    }
  }

  async function post(c: Clip) {
    const url = c.video_url
    if (!url || postBusy) return
    const name = `kineo-clip-${c.id.slice(0, 8)}.mp4`
    const meta = { clip_id: c.id, engine: c.engine, seconds: c.seconds, branded: c.branded === true, effect: c.effect ?? null }
    // Folha de compartilhar só em tela de toque: no computador a folha do sistema não leva ao TikTok/Reels — lá, baixar e copiar.
    const touch = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
    const sheet = touch && typeof navigator.share === 'function' && typeof navigator.canShare === 'function'
    void trackClosedEvent(CLIP_POST_EVENTS.clicked, { ...meta, method: sheet ? 'share_sheet' : 'download_copy' })
    const copying = copyCaption()
    setPostNote(null)
    if (sheet) {
      try {
        let file = postFiles.current.get(c.id)
        if (!file) {
          setPostBusy(c.id)
          const res = await fetch(url)
          if (!res.ok) throw new Error('fetch')
          file = new File([await res.blob()], name, { type: 'video/mp4' })
          postFiles.current.set(c.id, file)
          setPostBusy(null)
        }
        if (navigator.canShare({ files: [file] })) {
          const sharing = navigator.share({ files: [file], text: CLIP_SHARE_CAPTION })
          void copying.then((ok) => setPostNote({ id: c.id, kind: ok ? 'shared' : 'manual' }))
          await sharing
          void trackClosedEvent(CLIP_POST_EVENTS.shared, { ...meta, method: 'share_sheet' })
          return
        }
      } catch (error) {
        setPostBusy(null)
        const reason = error instanceof Error ? error.name : ''
        if (reason === 'AbortError') return
        // O arquivo chegou depois que o toque expirou (Safari): o próximo toque compartilha na hora.
        if (reason === 'NotAllowedError' && postFiles.current.has(c.id)) {
          setPostNote({ id: c.id, kind: 'again' })
          return
        }
      }
    }
    await download(url, name, c.id)
    const copied = await copying
    setPostNote({ id: c.id, kind: copied ? 'downloaded' : 'manual' })
    void trackClosedEvent(CLIP_POST_EVENTS.fallback, { ...meta, method: 'download_copy', caption_copied: copied })
  }

  // Upsell do clipe de efeito: grava o clique no servidor (clip_effect_film_upsell_clicked) e abre o Studio com a ideia.
  // Se a rota falhar ou demorar, navega mesmo assim pelo link que já veio no clipe — métrica não trava o cliente.
  function filmClick(event: ReactMouseEvent<HTMLAnchorElement>, clip: Clip) {
    const fallback = clip.film_href
    if (!fallback) return
    const record: Promise<{ href?: unknown } | null> = fetch('/api/clips/effect-upsell', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clip_id: clip.id }),
      keepalive: true,
    }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    // Ctrl/⌘/meio-clique abre em outra aba pelo próprio link; o clique já foi gravado acima (keepalive).
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    const timeout = new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 2500))
    void Promise.race([record, timeout]).then((d) => {
      const href = d && typeof d.href === 'string' && d.href.startsWith('/studio?') ? d.href : fallback
      window.location.assign(href)
    })
  }

  // KINEO-S25-FOTO-CLIPES-1610 — 1 clique troca para um motor que anima foto (chooseEngine acerta a duração).
  const photoPickButtons = photoPicks.length > 0 && (
    <div className="row" data-clip-photo-picks="">
      {photoPicks.map((alt) => (
        <button key={alt.key} type="button" className="pill" data-clip-photo-pick={alt.key} onClick={() => chooseEngine(alt)}>
          {alt.label}
        </button>
      ))}
    </div>
  )

  const photoRow = <>{photoBlocked && !photoUrl ? (
    <div className="photo-row" data-clip-photo-blocked={engine?.key}>
      <span className="clip-meta" style={{ marginTop: 0 }}>{t('noPhoto', { engine: engine?.label ?? '' })}</span>
      {photoPickButtons}
    </div>
  ) : (
    <div className="photo-row" data-clip-action="upload">
      {photoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <><img src={photoUrl} alt="" /><button type="button" className="pill" onClick={() => { setPhotoUrl(null); setFaceUrl(null) }}>{t('removePhoto')}</button>{/* KINEO-ROSTO-QUADRO-CHAVE-2810 — tirar a foto tira o recorte junto */}</>
        : <button type="button" className="pill" disabled={uploading} onClick={() => fileRef.current?.click()}><ControlIcon name="image" /> {uploading ? t('uploading') : t('addPhoto')}</button>}
      <span className="clip-meta" style={{ marginTop: 0 }}>{effect ? t('effectPhoto') : remix ? <UiLabel>Required — one clear photo where the face is easy to see. Kineo first places you in the scene, then films it.</UiLabel> : <>{t('photo')} · {t('photoHint')}</>}</span>{/* KINEO-ROSTO-AJUSTE-2810 — no remix a foto é obrigatória (o "Photo (optional)" do clipe livre enganava) · KINEO-ROSTO-QUADRO-CHAVE-2810 — era "It becomes the first frame." (agora o 1º quadro é a cena) */}
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => void onPhoto(e.target.files?.[0] ?? null)} />
    </div>
  )}
    {photoProblem && (
      <div className="notice" role="alert" data-clip-photo-problem={photoProblem}>
        <UiLabel>{photoProblem === 'aspect'
          ? 'This photo is too wide or too tall. Crop it to 16:9 or 9:16, or choose another photo.'
          : 'We could not read this photo. Choose a JPG, PNG or WebP image.'}</UiLabel>
        {!effect && !remix && (
          <div className="row">
            <button type="button" className="pill" onClick={() => setPhotoProblem(null)}>
              <UiLabel>Continue without a photo</UiLabel>
            </button>
          </div>
        )}
      </div>
    )}
  </>

  const errorBlock = <>
    {photoReturn.missing && <p role="alert"><UiLabel>Add your photo again</UiLabel></p>}
    {error && (
    <p role="alert" style={{ marginTop: 10, padding: '9px 12px', borderRadius: 10, background: 'rgba(255,107,107,.08)', border: '1px solid rgba(255,107,107,.35)', color: 'var(--text)', fontSize: 12.5 }}>
      ⚠️ {error.text}{' '}
      {error.credits && <BuyCreditsLink surface="clips_402" fallback={<a href="/pricing" style={{ color: 'var(--indigo)', fontWeight: 700 }}>{t('seePlans')}</a>} />}
      {/signed in/i.test(error.text) && <a href={cadastroComVolta("/clips")} style={{ color: 'var(--indigo)', fontWeight: 700 }}>{t('signIn')}</a>}
      {error.upgrade && <a href={error.upgrade} style={{ color: 'var(--indigo)', fontWeight: 700 }}>{t('seePlans')}</a>}
    </p>
    )}
  </>

  // KINEO-CLIP-NA-MOLDURA-1011 [fundador 10/11: "quero a tela nova"] — as MESMAS peças desta tela, sem cópia: a moldura nova (/create/clip,
  // components/create/ClipNaMoldura.tsx) só as reposiciona. Sem `moldura`, o HTML é byte a byte o de antes (scripts/test-clip-na-moldura-1011.mjs).
  // KINEO-CLIP-NA-MOLDURA-1111 [regras do dono para a tela nova: "nenhum nome de motor em cartão ou botão" · "preço só no botão de gerar"] — dentro
  // da moldura o motor só aparece aberto em Details (a escolha opcional), e o preço só no botão. Sem `moldura`, o /clips de sempre, byte a byte.
  // KINEO-CLIPS-RESUMO-SEM-MOTOR-1111 [CEO 11/11, ronda] — o resumo fechado "More options" e o "made with <motor>" do efeito/remix saem sem motor
  // TAMBÉM fora da moldura (o /clips de sempre); o motor segue visível dentro do Details aberto.
  const semMotor = !!moldura
  const estilos = <>
      <ClipTelemetry actor={measurementActor} surface="clips" ready={!loading && !loadFailed && engines.length > 0} />
      <ProductStageStyles />
      <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
      {/* KINEO-HIDRATACAO-0511 — como texto filho, o servidor escapava as aspas (&quot;) e o navegador não: o React refazia a página. */}
      <style dangerouslySetInnerHTML={{ __html: `
        .stu.clips-workspace{width:100%;min-width:0;max-width:none;background:var(--bg);color:var(--text);container:clips-studio / inline-size}
        .stu.clips-workspace .sub{color:var(--muted2);margin-bottom:24px}
        .stu.clips-workspace .grid.creation-grid{width:100%;max-width:none;grid-template-columns:minmax(0,1fr) minmax(260px,320px);gap:24px}
        .stu.clips-workspace .card{background:color-mix(in srgb,var(--card) 78%,transparent);border-color:color-mix(in srgb,var(--stage-a) 22%,var(--border));border-radius:var(--r-md,18px);-webkit-backdrop-filter:blur(18px) saturate(1.25);backdrop-filter:blur(18px) saturate(1.25)}
        .stu.clips-workspace .creation-input{padding:22px}
        .stu.clips-workspace textarea{min-height:clamp(170px,22vh,260px);background:var(--card2);border-color:var(--border);color:var(--text);font-size:16px}
        .stu.clips-workspace .pill{background:var(--card2);border-color:var(--border);color:var(--text2);min-height:40px}
        .stu.clips-workspace .pill.on{background:var(--indigo);border-color:var(--indigo);color:var(--on-accent,#fff)}
        .stu.clips-workspace .pill.off{opacity:.55}
        .stu.clips-workspace .go.ok{background:var(--indigo);color:var(--on-accent,#fff);box-shadow:none;border-radius:var(--r-sm,13px)}
        .stu.clips-workspace .go.no{background:var(--card2);color:var(--muted);border:1px solid var(--border);border-radius:var(--r-sm,13px)}
        .stu.clips-workspace .clip-engines{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:0 0 28px}
        .stu.clips-workspace .clip-engine{display:flex;flex-direction:column;gap:8px;padding:14px;border:1px solid var(--border);border-radius:var(--r-sm,13px);background:var(--card);color:var(--text);text-align:start;cursor:pointer;min-width:0}
        .stu.clips-workspace .clip-engine[aria-pressed="true"]{border-color:var(--indigo);background:var(--accent-soft,var(--card2));box-shadow:inset 0 0 0 1px var(--indigo)}
        .stu.clips-workspace .clip-engine .nm{font-size:15px;font-weight:700;line-height:1.2}
        .stu.clips-workspace .clip-engine .tl{font-size:12.5px;line-height:1.35;color:var(--muted)}
        .stu.clips-workspace .clip-engine .sec{margin-top:auto;align-self:flex-start;font-size:12px;font-weight:600;color:var(--text2);font-variant-numeric:tabular-nums;border:1px solid var(--border);border-radius:999px;padding:2px 9px}
        .stu.clips-workspace .clip-engine.has-showcase .tl{color:rgba(255,255,255,.86);text-shadow:0 1px 2px rgba(0,0,0,.6)}
        .stu.clips-workspace .clip-engine.has-showcase .sec{border-color:rgba(255,255,255,.4)}
        .stu.clips-workspace .clip-engine.has-showcase[aria-pressed="true"]{border-color:#0A5CFF;box-shadow:inset 0 0 0 3px #0A5CFF,0 0 0 3px rgba(10,92,255,.28)} /* KINEO-ABRACO-BEIJO-3110 — com vídeo no card, a borda fina do escolhido sumia */
        .stu.clips-workspace .clip-engine .pr{font-size:11px;color:var(--muted2)}
        .stu.clips-workspace .clip-engine .tag{font-size:10px;color:var(--muted2);border:1px solid var(--border);border-radius:6px;padding:1px 6px;align-self:flex-start}
        .stu.clips-workspace .clip-engine.locked{text-decoration:none;border-style:dashed}
        .stu.clips-workspace .clip-engine .tag.paid{color:var(--indigo);border-color:color-mix(in srgb,var(--indigo) 45%,var(--border));background:color-mix(in srgb,var(--indigo) 12%,transparent);font-weight:700}
        .stu.clips-workspace .clip-engine.has-showcase{position:relative;overflow:hidden;isolation:isolate;background:#05080d;color:#fff;border-color:color-mix(in srgb,var(--indigo) 40%,var(--border))}
        .stu.clips-workspace .clip-engine .sc-media{position:absolute;inset:0;z-index:-2;pointer-events:none}
        .stu.clips-workspace .clip-engine .sc-media video{width:100%;height:100%;object-fit:cover;display:block}
        .stu.clips-workspace .clip-engine.has-showcase::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(3,9,18,.2) 0%,rgba(3,9,18,.45) 45%,rgba(3,9,18,.86) 100%)}
        .stu.clips-workspace .clip-engine.has-showcase .ic{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.32);color:#fff}
        .stu.clips-workspace .clip-engine.has-showcase .nm{color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.6)}
        .stu.clips-workspace .clip-engine.has-showcase .sec,.stu.clips-workspace .clip-engine.has-showcase .pr{color:rgba(255,255,255,.86);text-shadow:0 1px 2px rgba(0,0,0,.6)}
        .stu.clips-workspace .clip-engine.has-showcase .tag.paid{color:#d6e9ff;border-color:rgba(124,192,255,.6);background:rgba(41,151,255,.24)}
        .stu.clips-workspace .clip-engine .sc-note{margin-top:auto;font-size:10.5px;color:rgba(255,255,255,.78);text-shadow:0 1px 2px rgba(0,0,0,.6)}
        .stu.clips-workspace .notice{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid rgba(251,191,36,.35);background:rgba(251,191,36,.06);font-size:12.5px;color:var(--text)}
        .stu.clips-workspace .notice .row{margin-top:8px}
        .stu.clips-workspace .photo-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:14px}
        .stu.clips-workspace .photo-row img{width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid var(--border)}
        .stu.clips-workspace .clip-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
        .stu.clips-workspace .clip-card video{width:100%;border-radius:10px;display:block;background:#000;max-height:420px}
        .stu.clips-workspace .clip-meta{font-size:12px;color:var(--muted2);margin-top:8px;overflow-wrap:anywhere}
        .stu.clips-workspace .clip-wait{aspect-ratio:9/16;max-height:320px;border-radius:10px;border:1px dashed var(--border2);display:flex;align-items:center;justify-content:center;text-align:center;padding:14px;font-size:12.5px;color:var(--muted2)}
        .stu.clips-workspace .fx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;margin:0 0 28px}
        .stu.clips-workspace .fx-card{display:flex;flex-direction:column;gap:6px;padding:8px 8px 12px;border:1px solid var(--border);border-radius:var(--r-sm,13px);background:var(--card);color:var(--text);text-align:start;cursor:pointer;min-width:0}
        .stu.clips-workspace .fx-card[aria-pressed="true"]{border-color:var(--indigo);box-shadow:inset 0 0 0 1px var(--indigo)}
        .stu.clips-workspace .fx-media{display:block;position:relative;aspect-ratio:9/16;max-height:260px;border-radius:9px;overflow:hidden;background:var(--card2)}
        .stu.clips-workspace .fx-media video{width:100%;height:100%;object-fit:cover;display:block}
        .stu.clips-workspace .fx-soon{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:12px;font-size:12px;font-weight:700;color:var(--muted2);border:1px dashed var(--border2);border-radius:9px}
        .stu.clips-workspace .fx-title{font-size:13px;font-weight:700;padding:0 4px}
        .stu.clips-workspace .fx-sub{font-size:12px;color:var(--text2);padding:0 4px}
        .stu.clips-workspace .fx-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:0 4px}
        .stu.clips-workspace .fx-foot .tag{font-size:10px;color:var(--muted2);border:1px solid var(--border);border-radius:6px;padding:1px 6px}
        .stu.clips-workspace .fx-foot .pr{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
        .stu.clips-workspace .fx-note{font-size:10.5px;color:var(--muted2);padding:0 4px}
        .stu.clips-workspace .trend-sec{margin-bottom:22px}
        .stu.clips-workspace .trend-card .trend-go{color:var(--accent,#2997ff)}
        .stu.clips-workspace .film-upsell{text-decoration:none;font-weight:700}
        .stu.clips-workspace .remix-scene{display:grid;grid-template-columns:minmax(110px,150px) minmax(0,1fr);gap:14px;align-items:center;margin-top:10px} /* KINEO-ROSTO-NO-CLIPE-2810 */
        .stu.clips-workspace .remix-consent{display:flex;gap:10px;align-items:flex-start;cursor:pointer} /* KINEO-ROSTO-NO-CLIPE-2810 */
        .stu.clips-workspace .remix-consent input{margin-top:2px;width:18px;height:18px;flex:none} /* KINEO-ROSTO-NO-CLIPE-2810 */
        @container clips-studio (max-width:700px){.stu.clips-workspace .grid.creation-grid{grid-template-columns:minmax(0,1fr)}.stu.clips-workspace .creation-input{padding:16px}}
        @media(max-width:900px){.stu.clips-workspace .grid.creation-grid{grid-template-columns:minmax(0,1fr);gap:18px}}
      ` }} />
      <style dangerouslySetInnerHTML={{ __html: CLIPS_TELA_CSS }} />{/* KINEO-CLIPS-TELA-0511 — depois das regras de sempre, para valer por cima */}
  </>
  const grade = (
  <div className={`grid creation-grid${!effect && !remix ? ' clip-livre' : ''}`}>{/* KINEO-CLIPS-TELA-0511 */}
        {remix ? ( // KINEO-ROSTO-NO-CLIPE-2810
          <>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
            <div className="card creation-input" id="clip-remix-panel" data-face-remix={remix.id}>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              <div className="lab"><span className="n">1</span><UiLabel>Put your face in it</UiLabel> · <UiLabel>{remix.title}</UiLabel></div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              <div className="remix-scene">{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                <span className="fx-media"><VisibleClipVideo src={remix.video} poster={remix.poster} autoPlay muted loop playsInline aria-hidden="true" /></span>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                <p className="clip-meta" style={{ marginTop: 0 }}><UiLabel>Upload one clear photo of a face. Kineo makes this same scene with that person as the star.</UiLabel></p>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              </div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              <div className="lab" style={{ marginTop: 14 }}><span className="n">2</span><UiLabel>Add a photo of a face</UiLabel></div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              {photoRow}{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              <label className="notice remix-consent">{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                <input type="checkbox" checked={remixConsent} onChange={(e) => setRemixConsent(e.target.checked)} data-face-remix-consent="" />{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                <span>{t('effectPersonHint')}</span>{/* KINEO-ROSTO-NO-CLIPE-2810 — a mesma regra de foto de pessoa dos efeitos, agora obrigatória */}
              </label>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              {errorBlock}{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              <div className="row" style={{ marginTop: 14 }}>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                <button type="button" className="pill" onClick={() => { setRemixId(null); setError(null) }}>← {t('effectBack')}</button>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              </div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
            </div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
            <div className="rail creation-settings">{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              <div className="cost" id="clip-remix-review" tabIndex={-1}>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                <div className="sum"><UiLabel>{remix.title}</UiLabel> · {remix.seconds} s</div>{/* KINEO-ROSTO-NO-CLIPE-2810 · KINEO-CLIPS-RESUMO-SEM-MOTOR-1111 — sem "made with <motor>" */}
                <button type="button" disabled={busy || uploading || (!!photoUrl && !remixConsent)} className={`go ${busy || uploading || (!!photoUrl && !remixConsent) ? 'no' : 'ok'}`}
                  data-clip-action={photoUrl ? 'generate' : 'upload'} data-face-remix={remix.id}
                  onClick={() => (photoUrl ? void generateRemix() : fileRef.current?.click())}>{/* KINEO-ROSTO-NO-CLIPE-2810 — o preço mora SÓ neste botão */}
                  {busy ? t('creating') : uploading ? t('uploading') : <>{photoUrl ? t('generate') : <UiLabel>Add a photo of a face</UiLabel>} · {remix.credits} {t('credits')}</>}{/* KINEO-ROSTO-NO-CLIPE-2810 */}
                </button>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
              </div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
            </div>{/* KINEO-ROSTO-NO-CLIPE-2810 */}
          </> // KINEO-ROSTO-NO-CLIPE-2810
        ) : effect ? ( // KINEO-ROSTO-NO-CLIPE-2810
          <>
            <div className="card creation-input" id="clip-effect-panel">
              <div className="lab"><span className="n">1</span>{t('effectLabel')} · <UiLabel>{effect.title}</UiLabel></div>
              <p className="clip-meta" style={{ marginTop: 0 }}><UiLabel>{effect.sub}</UiLabel></p>
              <div className="lab" style={{ marginTop: 14 }}><span className="n">2</span>{effect.pair ? <UiLabel>Add a photo of each person</UiLabel> : t('effectAddPhoto')}</div>
              {effect.pair ? ( /* KINEO-ABRACO-BEIJO-3110 — 2 espaços de foto; a junção lado a lado acontece no navegador */
                <div data-clip-pair="">
                  {photoUrl && !pairFiles.some(Boolean) && <img src={photoUrl} alt="" style={{ maxWidth: 192, borderRadius: 10 }} />}
                  <div className="row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                    {([0, 1] as const).map((i) => (
                      <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
                        <span className="clip-meta" style={{ marginTop: 0 }}><UiLabel>{i === 0 ? 'Person 1' : 'Person 2'}</UiLabel></span>
                        {pairFiles[i] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={URL.createObjectURL(pairFiles[i] as File)} alt="" style={{ width: 96, height: 128, objectFit: 'cover', borderRadius: 10, display: 'block' }} />
                        ) : null}
                        <button type="button" className="pill" disabled={uploading} data-clip-action={`pair_photo_${i + 1}`} onClick={() => pairRefs[i].current?.click()}>
                          {pairFiles[i] ? <UiLabel>Change</UiLabel> : t('addPhoto')}
                        </button>
                        <input ref={pairRefs[i]} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { void onPairPhoto(i, e.target.files?.[0] ?? null); e.target.value = '' }} />
                      </div>
                    ))}
                  </div>
                  <p className="clip-meta"><UiLabel>We put the two photos side by side, then the effect brings them together.</UiLabel></p>
                </div>
              ) : photoRow}
              {effect.person && <p className="notice" role="note">{t('effectPersonHint')}</p>}
              {errorBlock}
              <div className="row" style={{ marginTop: 14 }}>
                <button type="button" className="pill" onClick={() => { setEffectKey(null); rememberClipEffect(null); setError(null) }}>← {t('effectBack')}</button>
              </div>
            </div>
            <div className="rail creation-settings">
              <div className="cost" id="clip-effect-review" tabIndex={-1}>
                <div className="sum"><UiLabel>{effect.title}</UiLabel> · {effect.seconds} s</div>{/* KINEO-CLIPS-RESUMO-SEM-MOTOR-1111 — sem "made with <motor>" */}
                <button type="button" disabled={busy || uploading} className={`go ${busy || uploading ? 'no' : 'ok'}`}
                  data-clip-action={photoUrl ? 'generate' : 'upload'} data-clip-effect={effect.key}
                  onClick={() => (photoUrl ? void generateEffect() : effect.pair ? pairRefs[pairFiles[0] ? 1 : 0].current?.click() : fileRef.current?.click())}> {/* KINEO-ABRACO-BEIJO-3110 */}
                  {busy ? t('creating') : uploading ? t('uploading') : photoUrl ? <>{t('generate')} · {effect.credits} {t('credits')}</> : t('effectAddPhoto')}
                </button>
              </div>
            </div>
          </>
        ) : (<>
        <div className="card creation-input">
          <div className="lab">{t('yourClip')}</div>{/* KINEO-CLIPS-TELA-0511 — um passo só: sem número */}
          <textarea aria-label={t('yourClip')} value={prompt} onChange={(e) => {
            promptRevision.current++
            setPrompt(e.target.value)
          }} rows={5} maxLength={1000}
            placeholder={withPhoto ? t('placeholderMotion') : t('placeholder')} />
          {photoRow}
          {roteiroDeFilme && ( /* KINEO-CENA-PEDIDO-3010 — roteiro de filme na tela do Clipe: aviso honesto + a porta do Filme narrado com o texto preenchido */
            <div className="notice" role="note" data-clip-long-script="">
              {t('longScript', { s: seconds })}
              <div className="row"><a className="pill on" href={hrefDoFilmeComTexto(prompt)} data-clip-action="long_script_film"
                onClick={() => { void trackClosedEvent(CLIPE_ROTEIRO_EVENTOS.film, { surface: 'notice', chars: prompt.trim().length }) }}>{t('longScriptCta')} →</a></div>
            </div>
          )}
          {pedeLogo && ( /* KINEO-CLIPE-LOGO-3010 */
            <div className="notice" role="note" data-clip-logo-hint="">
              {t('logoHint')}
              <div className="row"><button type="button" className="pill on" disabled={uploading} data-clip-action="logo_hint_upload"
                onClick={() => { void trackClosedEvent(CLIPE_LOGO_EVENTOS.clicked, {}); fileRef.current?.click() }}><ControlIcon name="image" /> {t('logoHintCta')}</button></div>
            </div>
          )}
          {/* KINEO-CLIPE360-AMOSTRA-1410 — pedido de giro com UMA foto: nota honesta + troca de 1 clique para o Produto 360° (ou,
              sem o efeito na galeria desta conta, a sugestão de órbita/aproximação). Não bloqueia: gerar segue igual. */}
          {rotateHint && (
            <div className="notice" role="note" data-clip-rotate-hint={rotateHint.kind}>
              {rotateHint.kind === 'switch' ? t('rotateNote') : t('rotateOrbit')}
              {rotateHint.kind === 'switch' && (
                <div className="row">
                  <button type="button" className="pill on" data-clip-action="use_effect" data-clip-effect={CLIP_ROTATE_EFFECT_KEY} onClick={switchToRotateEffect}>
                    ↻ {t('rotateSwitch')}
                  </button>
                </div>
              )}
            </div>
          )}
          {engine && modeProblem && <p className="notice" role="status">{t(modeProblem, { engine: engine.label })}</p>}
          {modeProblem === 'noPhoto' && photoPickButtons /* KINEO-S25-FOTO-CLIPES-1610 — foto já posta + motor sem foto */}
          {errorBlock}
        </div>

        <div className="rail creation-settings">
          {/* KINEO-CLIPS-TELA-0511 — "gerar sem escolher motor": abre com o padrão pronto e um botão; quem quer escolher abre aqui. Sem preço. */}
          <details className="clip-more" ref={ajustesDoClipe} data-kineo="clips-mais-opcoes" data-clip-sheet={moldura ? '' : undefined} open={opcoesAbertas} onToggle={(e) => {
            if (e.currentTarget.open) setMaisOpcoes(true)
            else if (moldura) fecharAjustes(false)
            else setMaisOpcoes(false)
          }}>
            <summary><strong>{rotuloDosAjustes ?? clipsTelaMaisOpcoes(language)}</strong><span className="clip-more-list">{/* KINEO-CLIPS-RESUMO-SEM-MOTOR-1111 — o resumo FECHADO não diz o motor; ele aparece só com o Details aberto */}{engine ? `${seconds} s · ${effectiveAspect === 'image' ? t('samePhoto') : effectiveAspect}` : '—'}</span></summary>
            {moldura && <div className="clip-more-backdrop" aria-hidden="true" onPointerDown={() => fecharAjustes(true)} />}
            <div className="clip-more-body">
            {moldura && <button className="clip-more-close" type="button" aria-label="Close settings" onClick={() => fecharAjustes(true)}>×</button>}
            <div className="clip-more-engines">{/* KINEO-CLIPS-TELA-0511 */}
              <div className="lab">{t('engine')}</div>
              {opcoesAbertas && <div className="clip-engines" role="group" aria-label={t('engine')}>{/* KINEO-CLIPS-TELA-0511 — só monta aberto: fechado, nenhum vídeo de motor carrega */}
        {/* KINEO-FAROL-VITRINE-2026-10-06 — card com vitrine (lib/clips/clipEngineShowcase.ts, hoje só o 2.5): o clipe REAL do
            motor cobre o card por baixo do texto, com o selo "Feito com <motor> · N s". Os outros cards seguem iguais. */}
        {engines.map((e) => {
          const sc = clipEngineShowcase(e.key)
          return (
            <button key={e.key} type="button" className={`clip-engine${sc ? ' has-showcase' : ''}`} aria-pressed={e.key === engineKey} onClick={() => chooseEngine(e)}>
              {sc && <EngineShowcaseMedia sc={sc} />}
              <span className="nm">{e.label}</span>
              {CLIP_ENGINE_TAGLINE[e.key] && <span className="tl">{CLIP_ENGINE_TAGLINE[e.key]}</span>}
              <span className="sec">{clipSecondsLabel(e.seconds)}</span>
              {!e.text && <span className="tag">{t('photoOnly')}</span>}
              {sc && <span className="sc-note">{t('madeWith', { engine: e.label })} · {sc.seconds}&nbsp;s</span>}
            </button>
          )
        })}
        {/* KINEO-S25-CLIPES-2026-10-06 — card trancado: o motor REAL (selo honesto) + "NEW · paid plans"; o clique leva aos
            planos e nunca escolhe o motor (o servidor recusaria com a mesma régua, antes de qualquer débito). Sem preço.
            KINEO-FAROL-VITRINE-2026-10-06 — com vitrine, o farol do 2.5 cobre o card (o clique continua levando aos planos). */}
        {lockedEngines.map((e) => {
          const sc = clipEngineShowcase(e.key)
          return (
            <a key={`locked-${e.key}`} className={`clip-engine locked${sc ? ' has-showcase' : ''}`} href={e.upgradeHref} data-clip-locked={e.key}
              onClick={() => { void trackClosedEvent(CLIP_PAID_EVENTS.clicked, { surface: 'clips', engine: e.key, balance }) }}>
              {sc && <EngineShowcaseMedia sc={sc} />}
              <span className="nm">{e.label}</span>
              {CLIP_ENGINE_TAGLINE[e.key] && <span className="tl">{CLIP_ENGINE_TAGLINE[e.key]}</span>}
              <span className="sec">{clipSecondsLabel(e.seconds)}</span>
              <span className="tag paid">{t('paidBadge')}</span>
              <span className="pr">{t('paidHint')}</span>
              {sc && <span className="sc-note">{t('madeWith', { engine: e.label })} · {sc.seconds}&nbsp;s</span>}
            </a>
          )
        })}
              </div>}
            </div>
          <div className="card">
            <div className="lab">{t('length')}</div>
            <div className="row">
              {allSeconds.map((s) => (
                <button key={s} type="button" className={`pill${seconds === s ? ' on' : ''}${engine && !engine.seconds.includes(s) ? ' off' : ''}`} onClick={() => { setSeconds(s); setError(null) }}>
                  {s} s
                </button>
              ))}
            </div>
            {engine && !lengthOk && (
              <div className="notice" role="status">
                {t('notLength', { engine: engine.label, s: seconds })}
                <div className="row">
                  {alternatives.map((alt) => (
                    <button key={alt.key} type="button" className="pill" onClick={() => setEngineKey(alt.key)}>
                      {alt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="lab">{t('format')}</div>
            {aspectChoices.length === 0
              ? <p className="clip-meta" style={{ marginTop: 0 }}>{t('samePhoto')}</p>
              : <div className="row">
                  {aspectChoices.map((a) => (
                    <button key={a} type="button" className={`pill${effectiveAspect === a ? ' on' : ''}`} onClick={() => setAspect(a)}>
                      {ASPECT_ICON[a]} {a} · {t(ASPECT_KEY[a] ?? 'vertical')}
                    </button>
                  ))}
                </div>}
          </div>

            </div>
          </details>

          <div className="cost" id="clip-generation-review" tabIndex={-1}>
            {roteiroDeFilme && !busy ? (<>{/* KINEO-CLIPE-OU-FILME-3010 — o Filme narrado é o botão principal; o clipe, a opção pequena */}
              <a className="go ok" href={hrefDoFilmeComTexto(prompt)} data-clip-action="long_script_film_main" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', boxSizing: 'border-box' }}
                onClick={() => { void trackClosedEvent(CLIPE_ROTEIRO_EVENTOS.film, { surface: 'main_button', chars: prompt.trim().length }) }}>{t('longScriptCta')} →</a>
              <button type="button" className="pill" data-clip-action="generate" disabled={!canGenerate} style={{ marginTop: 8, width: '100%', justifyContent: 'center' }}
                onClick={() => { void trackClosedEvent(CLIPE_ROTEIRO_EVENTOS.clipAnyway, { chars: prompt.trim().length, seconds, engine: engine?.key ?? null }); void generate() }}>
                {t('clipAnyway', { s: seconds })} · {cost ?? '—'} {t('credits')}
              </button>
            </>) : (
            <button type="button" data-clip-action="generate" onClick={generate} disabled={!canGenerate} className={`go ${canGenerate ? 'ok' : 'no'}`}>
              {busy ? t('creating') : (withPhoto || prompt.trim().length >= 3) ? <>{t('generate')} · {cost ?? '—'} {t('credits')}</> : t('describeFirst')}
            </button>)}
          </div>
        </div>
        </>)}

        <div className="creation-results" style={{ gridColumn: '1 / -1' }}>
          {loadFailed && (
            <div role="alert" className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', border: '1px solid rgba(251,191,36,.35)', background: 'rgba(251,191,36,.06)' }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{t('loadFailed')}</span>
              <button type="button" className="pill" onClick={load}>↻ {t('tryAgain')}</button>
            </div>
          )}
          {/* KINEO-ESTREIA-3110 — a espera vira a estreia (a mesma sala de todas as telas, components/premiere): o clipe pedido
              agora fica em cartaz aqui enquanto é feito e, pronto, estreia com Download, "Post it" e o próximo efeito já
              sugerido (o clique só escolhe o efeito; o crédito sai no botão de sempre). A grade "Meus clipes" segue igual. */}
          {premiereClip && premiereClip.status !== 'failed' && (
            <div ref={premiereRef} data-clip-premiere={premiereClip.id} style={{ marginTop: 18, maxWidth: premiereClip.aspect === '16:9' ? 640 : 420 }}>
              {paused.includes(premiereClip.id) ? retryStatus(premiereClip.id) : premiereReady ? (
                <PremiereResult
                  surface="clip"
                  kind="video"
                  url={premiereClip.video_url!}
                  posterUrl={premiere?.poster ?? null}
                  title={premiereTitle}
                  meta={`${ui('Ready')} · ${premiereClip.seconds} s`}
                  downloadLabel={t('download')}
                  onDownload={() => void download(premiereClip.video_url!, `kineo-clip-${premiereClip.id.slice(0, 8)}.mp4`, premiereClip.id)}
                  next={premiereNextFx ? {
                    label: ui('Try another effect'),
                    title: ui(premiereNextFx.title),
                    hint: photoUrl && !premiere?.pair ? ui('Your photo is still loaded.') : undefined,
                    cta: `${ui('Make this')} →`,
                    onClick: () => {
                      if (remixId) setRemixId(null) // o painel do efeito só aparece fora do "Put your face in it"
                      if (premiereNextFx.key !== effectKey) chooseEffect(premiereNextFx.key)
                      else document.getElementById('clip-effect-panel')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                    },
                  } : null}
                >
                  <div className="row">
                    <button type="button" className="pill on" data-clip-post={premiereClip.id} disabled={postBusy === premiereClip.id} aria-busy={postBusy === premiereClip.id} onClick={() => void post(premiereClip)}>
                      ↗ <UiLabel>{postBusy === premiereClip.id ? CLIP_POST_COPY.preparing : CLIP_POST_COPY.button}</UiLabel>
                    </button>
                    {premiereClip.effect && premiereClip.film_href && (
                      <a className="pill on film-upsell" href={premiereClip.film_href} onClick={(event) => filmClick(event, premiereClip)}>{t('filmUpsell')} →</a>
                    )}
                  </div>
                  {/* KINEO-CLIPS-TELA-0511 — o cartão de "Meus clipes" agora fica depois da grade: o aviso do "Post it" aparece aqui também */}
                  {postNote?.id === premiereClip.id && <p className="clip-meta" role="status" style={{ marginTop: 6 }}>{ui(CLIP_POST_COPY[postNote.kind])}</p>}
                </PremiereResult>
              ) : (
                <PremiereStage
                  surface="clip"
                  title={premiereTitle}
                  kind="video"
                  ratio={premiereClip.aspect.includes(':') ? premiereClip.aspect.replace(':', ' / ') : '9 / 16'}
                  items={[{ key: premiereClip.id, label: ui('Your clip'), status: 'working', posterUrl: premiere?.poster ?? null }]}
                  now={{
                    label: ui('Now'),
                    text: premiereClip.stage === 'keyframe' ? ui('Placing you in the scene…') : premiereClip.stage === 'video' ? ui('Filming your scene…') : ui('Filming your clip…'),
                  }}
                  progress={null}
                  footnote={t('inProgress')}
                />
              )}
            </div>
          )}
        </div>
      </div>
  )
  const tendencias = <>
      {/* KINEO-CLIPS-TELA-0511 — fundador 05/11: a grade de clipes prontos fica ABAIXO da caixa; clicar num cartão faz o mesmo de antes. */}
      {/* KINEO-EM-ALTA-2610 — vitrine "Em alta esta semana": clipes REAIS feitos com a mesma ideia e o mesmo motor (selo honesto). */}
      {!remix && CLIP_TRENDS_PUBLIC && engines.length > 0 && ( // KINEO-ROSTO-NO-CLIPE-2810
        <section aria-labelledby="clip-trends-title" className="trend-sec">
          <div className="lab" id="clip-trends-title"><UiLabel>🔥 Trending this week</UiLabel></div>
          <p className="clip-meta" style={{ marginTop: 0, marginBottom: 12 }}><UiLabel>The AI videos blowing up on TikTok and Reels right now. Tap one and Kineo fills in the idea for you.</UiLabel></p>
          <div className="fx-grid" role="group" aria-labelledby="clip-trends-title">
            {CLIP_TRENDS.map((tr) => {
              const target = trendTarget(tr, engines)
              if (!target) return null
              return (
                <ClipEffectCard key={tr.key} className="fx-card trend-card" data-clip-action="select_trend" data-clip-trend={tr.key} onClick={() => applyTrend(tr)}
                  separatePlayback={separateEffectPlayback} preview={tr.preview} previewLabel={tr.title}>
                  <span className="fx-title"><UiLabel>{tr.title}</UiLabel></span>
                  <span className="fx-sub"><UiLabel>{tr.sub}</UiLabel></span>
                  <span className="fx-foot">
                    {/* KINEO-CLIPS-SEM-SELO-1111 [CEO 11/11: "/clips ANTIGO: tire o selo de motor dos cartões"] — aqui havia o selo com o nome do motor (também fora da moldura) */}
                    <span className="pr trend-go"><UiLabel>Make this →</UiLabel></span>
                  </span>
                </ClipEffectCard>
              )
            })}
            {/* KINEO-VITRINE-ESTACAO-3110 — fundador 30/10: "lotar o Trending this week com os de Natal" — os efeitos da estação
                (Halloween → Día de Muertos → Natal, lib/clips/clipSeason.ts) entram depois das ideias; o clique escolhe o efeito. */}
            {trendRowEffects(efeitosDaVitrine, CLIP_TRENDS.filter((tr) => trendTarget(tr, engines)).length).filter((fx) => !semRepetir?.has(fx.title.trim().toLowerCase())).map((fx) => ( // KINEO-CLIP-RECREATE-JUNTOS-1511 — sem repetir o modelo da grade
              <ClipEffectCard key={'season-' + fx.key} className="fx-card trend-card" data-clip-action="select_season_effect" data-clip-effect={fx.key} onClick={() => { if (fx.key !== effectKey) chooseEffect(fx.key); else document.getElementById('clip-effect-panel')?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }}
                separatePlayback={separateEffectPlayback} preview={fx.preview} previewLabel={fx.title} unavailableText={t('previewSoon')}>
                <span className="fx-title"><UiLabel>{fx.title}</UiLabel></span>
                <span className="fx-sub"><UiLabel>{fx.sub}</UiLabel></span>
                <span className="fx-foot">
                  {/* KINEO-CLIPS-SEM-SELO-1111 — aqui havia o selo com o nome do motor */}
                  <span className="pr trend-go"><UiLabel>Make this →</UiLabel></span>
                </span>
              </ClipEffectCard>
            ))}
          </div>
        </section>
      )}
  </>
  const efeitos = <>
      {!remix && (efeitosDaVitrine.length > 0 || houseRemixes.length > 0) && ( // KINEO-ROSTO-NO-CLIPE-2810 · KINEO-DANCA-PUBLICA-3110 — + modelos da casa
        <section aria-labelledby="clip-effects-title">
          <div className="lab" id="clip-effects-title">{t('effectsTitle')}</div>
          <p className="clip-meta" style={{ marginTop: 0, marginBottom: 12 }}>{t('effectsSub')}</p>
          <div className="fx-grid" role="group" aria-labelledby="clip-effects-title">
            {houseRemixes.map((rx) => ( // KINEO-DANCA-PUBLICA-3110 — sem preço no cartão: o preço mora só no botão do painel
              <ClipEffectCard key={'remix-' + rx.id} className="fx-card" data-clip-action="select_face_remix" data-face-remix={rx.id} onClick={() => chooseHouseRemix(rx.id)}
                separatePlayback={separateEffectPlayback} preview={rx} previewLabel={rx.title}>
                <span className="fx-title"><UiLabel>{rx.title}</UiLabel></span>{/* KINEO-DANCA-PUBLICA-3110 */}
                <span className="fx-sub"><UiLabel>{rx.id === 'friday-groove' ? 'Your photo leads a Friday-night dance class' : 'Your photo, in this scene'}</UiLabel></span>{/* KINEO-DANCA-PUBLICA-3110 */}
                <span className="fx-foot">{/* KINEO-CLIPS-SEM-SELO-1111 — sem selo de motor */}<span className="pr trend-go"><UiLabel>Put your face in it →</UiLabel></span></span>{/* KINEO-DANCA-PUBLICA-3110 */}
              </ClipEffectCard>
            ))}
            {efeitosDaVitrine.filter((fx) => !semRepetir?.has(fx.title.trim().toLowerCase())).map((fx) => ( // KINEO-CLIP-RECREATE-JUNTOS-1511 sem repetir · KINEO-CLIPS-TELA-0511 — fora de estação sai da grade; o link ?effect= segue abrindo o efeito
              <ClipEffectCard key={fx.key} className="fx-card" data-clip-action="select_effect" data-clip-effect={fx.key} aria-pressed={fx.key === effectKey} onClick={() => chooseEffect(fx.key)}
                separatePlayback={separateEffectPlayback} preview={fx.preview} previewLabel={fx.title} unavailableText={t('previewSoon')} selectionLabel={ui(fx.key === effectKey ? 'Selected' : 'Choose')}>
                <span className="fx-title"><UiLabel>{fx.title}</UiLabel></span>
                <span className="fx-sub"><UiLabel>{fx.sub}</UiLabel></span>
                {/* KINEO-CLIPS-SEM-SELO-1111 — o cartão do efeito sem selo de motor nem a nota "Made with … (motor)"; era o fx-foot com a tag e o fx-note */}
              </ClipEffectCard>
            ))}
          </div>
        </section>
      )}
  </>
  const meusClipes = <>
      {/* KINEO-CLIPS-TELA-0511 — "Meus clipes" segue depois da grade, como antes; o clipe desta visita estreia colado na caixa. */}
      <div className="clip-meus">
          <div className="lab" style={{ marginTop: 18 }}>{t('myClips')}</div>
          {!loading && !loadFailed && clips.length === 0 && <p className="clip-meta">{t('empty')}</p>}
          <div className="clip-grid">
            {clips.map((c) => (
              <SavedClipCard key={c.id} className="card clip-card" style={{ padding: 10 }} aspect={c.aspect}
                src={c.status === 'done' ? c.video_url : null} lazy>
                {paused.includes(c.id) ? retryStatus(c.id) : !(c.status === 'done' && c.video_url) && <div className="clip-wait">{c.status === 'failed' ? (c.credits_refunded > 0 ? t('failedRefunded', { n: c.credits_refunded }) : t('failed')) : c.stage === 'keyframe' ? <UiLabel>Placing you in the scene…</UiLabel> : c.stage === 'video' ? <UiLabel>Filming your scene…</UiLabel> : t('inProgress')}</div>}{/* KINEO-ROSTO-QUADRO-CHAVE-2810 — as duas etapas do remix com nome */}
                <div className="clip-meta">{/* KINEO-CLIPS-SEM-SELO-1111 — sem motor no cartão de My clips */}{c.seconds} s · {c.aspect === 'image' ? t('samePhoto') : c.aspect}{semMotor ? null : <> · {c.credits} cr</>}</div>
                {c.effect
                  ? <div className="clip-meta" style={{ marginTop: 4 }}>{t('effectLabel')} · {effects.find((fx) => fx.key === c.effect)?.title ?? c.effect}</div>
                  : c.prompt && <div className="clip-meta" style={{ marginTop: 4 }}>{c.prompt.slice(0, 120)}</div>}
                {c.status === 'done' && c.video_url && (
                  <div className="row" style={{ marginTop: 8 }}>
                    <button type="button" className="pill" onClick={() => void download(c.video_url!, `kineo-clip-${c.id.slice(0, 8)}.mp4`, c.id)}><ControlIcon name="download" /> {t('download')}</button>
                    <button type="button" className="pill on" data-clip-post={c.id} disabled={postBusy === c.id} aria-busy={postBusy === c.id} onClick={() => void post(c)}>
                      ↗ <UiLabel>{postBusy === c.id ? CLIP_POST_COPY.preparing : CLIP_POST_COPY.button}</UiLabel>
                    </button>
                    {c.effect && c.film_href && (
                      <a className="pill on film-upsell" href={c.film_href} onClick={(event) => filmClick(event, c)}>{t('filmUpsell')} →</a>
                    )}
                  </div>
                )}
                {postNote?.id === c.id && (
                  <p className="clip-meta" role="status" style={{ marginTop: 6 }}>
                    <UiLabel>{CLIP_POST_COPY[postNote.kind]}</UiLabel>
                    {postNote.kind === 'manual' && <> <code style={{ userSelect: 'all', overflowWrap: 'anywhere' }}>{CLIP_SHARE_CAPTION}</code></>}
                  </p>
                )}
              </SavedClipCard>
            ))}
          </div>
      </div>
  </>
  if (moldura) return <>{moldura({ estilos, grade, tendencias, efeitos, meusClipes })}</>

  return (
    <div className="stu clips-workspace kps-page">
      {estilos}

      <h1>{t('title')}</h1>
      <p className="sub">{t('sub')}</p>

      {grade}

      {tendencias}

      {efeitos}

      {meusClipes}
    </div>
  )
}
