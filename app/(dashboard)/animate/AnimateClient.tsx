'use client'

import { usePlanPercent } from '@/components/pricing/usePrimeiroMes'
import { KineoBoltText } from '@/components/KineoBolt'

// Animate (13/06) — the focused image-to-video page (/animate).
// Upload ANY photo (person, pet, product, old family picture), describe the
// motion, get a living 5-10s clip. Kling 2.5 Turbo Pro via the fal queue;
// costs ANIMATE_COST video_credits (debited upfront, atomic RPC).
import { UiLabel } from '@/components/InterfaceLanguage'
import { useCreditReturn } from '@/lib/create/useCreditReturn'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { trackEvent } from '@/lib/analytics'
// KINEO-STUDIO-KIT-2026-08-17 — Animate veste o design system aprovado do /studio.
import { STUDIO_KIT_CSS } from '@/components/studioKit'
// sprint-assinaturas #12 — a parede do "zerou o saldo". Ver lib/animate/paywall.ts.
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import { ANIMATE_COST } from '@/lib/animate/cost'
import {
  ANIMATE_PAYWALL_PRICING_HREF,
  animatePaywallBody,
  animatePaywallHeadline,
  animatePaywallReason,
  animatePlanRows,
  isOutOfAnimateCredits,
} from '@/lib/animate/paywall'
// KINEO-ESTREIA-3110 — a espera vira a estreia (a mesma sala de todas as telas) + o download pelo helper comum (conta video_downloaded).
import { PremiereStage, PremiereResult, usePremiereBeacon } from '@/components/premiere/Premiere'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { downloadVideoFile, type DownloadSurface } from '@/lib/videoDownload'
import { clipEffectByKey } from '@/lib/clips/clipEffects'
import { isPhotoToVideoEffectKey, type PhotoToVideoEffectKey } from '@/lib/seo/photoToVideo1012'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-VITRINE-2612
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import { precoDoMes } from '@/lib/billing/precoDoMes3012'

// KINEO-ESTREIA-3110 — o tipo DownloadSurface (lib/videoDownload.ts) ainda não lista 'animate'; o valor só rotula o evento.
// Quando o tipo ganhar 'animate', trocar por 'animate' puro.
const ANIMATE_DOWNLOAD_SURFACE = 'animate' as string as DownloadSurface

// KINEO-ANIMATE-ORFAO-2026-08-15 — ver o comentário grande em poll().
const ANIMATE_POLL_DEADLINE_MS = 30 * 60 * 1000
const ANIMATE_MAX_TRANSIENT_POLL_ERRORS = 4

type Phase = 'idle' | 'uploading' | 'submitting' | 'animating' | 'done' | 'failed'

const PHASE_COPY: Record<Phase, string> = {
  idle: '',
  uploading: 'Uploading your photo…',
  submitting: 'Sending to the motion engine…',
  animating: 'Bringing your photo to life… (1–3 min)',
  done: 'Alive!',
  failed: 'Something went wrong.',
}

const BRING_TO_LIFE_PROMPT =
  clipEffectByKey('bring_to_life')?.prompt ??
  'The person in the photo comes to life: natural breathing, a soft genuine smile, blinking, a gentle head turn toward the camera, hair moving slightly.'
const RESTORE_OLD_PHOTO_PROMPT =
  clipEffectByKey('restore_old_photo')?.prompt ??
  'Restore the old photograph: sharper detail, cleaned scratches, natural color, then animate it gently — subtle breathing, a slight smile, blinking, light camera push-in.'

const MOTION_PRESETS: Array<{ label: string; prompt: string; effectKey?: PhotoToVideoEffectKey }> = [
  { label: '🌬️ Subtle & real', prompt: 'subtle natural motion, gentle breathing, soft wind, cinematic realism' },
  { label: '🎥 Slow camera push', prompt: 'slow cinematic camera push-in, parallax depth, photorealistic motion' },
  { label: '😊 Person comes alive', prompt: 'the person blinks, smiles softly and shifts naturally, realistic facial motion' },
  { label: '🌊 Scenery flows', prompt: 'water flows, clouds drift, leaves sway in the wind, living landscape' },
  // KINEO-PHOTO-TO-VIDEO-1012 — efeitos prontos da entrada /ai-photo-to-video (prompts de lib/clips/clipEffects.ts).
  { label: '✨ Bring photo to life', prompt: BRING_TO_LIFE_PROMPT, effectKey: 'bring_to_life' },
  { label: '🖼️ Restore old photo', prompt: RESTORE_OLD_PHOTO_PROMPT, effectKey: 'restore_old_photo' },
]

function resolveEffectPresetFromHref(href: string): { key: PhotoToVideoEffectKey; prompt: string } | null {
  try {
    const raw = new URL(href).searchParams.get('effect')
    if (!isPhotoToVideoEffectKey(raw)) return null
    const fx = clipEffectByKey(raw)
    if (!fx?.prompt) return null
    return { key: raw, prompt: fx.prompt }
  } catch {
    return null
  }
}

const SUBMISSION_STORAGE_PREFIX = 'kineo:animate:submission:v1'

type StoredSubmission = {
  userId: string
  fingerprint: string
  key: string
  sourceType: 'upload' | 'url'
  source: string
  prompt: string
  duration: '5' | '10'
  requestId?: string
  imageUrl?: string
}

function submissionStorageKey(userId: string): string {
  return `${SUBMISSION_STORAGE_PREFIX}:${userId}`
}

function readStoredSubmission(userId: string): StoredSubmission | null {
  try {
    const raw = localStorage.getItem(submissionStorageKey(userId))
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<StoredSubmission>
    if (
      typeof value.userId !== 'string' || typeof value.fingerprint !== 'string' || typeof value.key !== 'string' ||
      (value.sourceType !== 'upload' && value.sourceType !== 'url') ||
      typeof value.source !== 'string' || typeof value.prompt !== 'string' ||
      (value.duration !== '5' && value.duration !== '10')
    ) return null
    return value as StoredSubmission
  } catch {
    return null
  }
}

function writeStoredSubmission(value: StoredSubmission) {
  try { localStorage.setItem(submissionStorageKey(value.userId), JSON.stringify(value)) } catch {}
}

function clearStoredSubmission(userId: string | null | undefined) {
  if (!userId) return
  try { localStorage.removeItem(submissionStorageKey(userId)) } catch {}
}

// KINEO-FLUXO-NOVO-2026-09-25 — peça B: /images "Turn into video" → /animate?from_image=<id>.
// O link carrega o ID da linha em `images`, nunca a URL do storage (o caminho tem o uid).
// Aqui o id vira arquivo: /api/images (RLS = só as linhas da própria pessoa) acha a imagem,
// o navegador baixa (o storage público responde CORS `*`, conferido com curl em 25/09 UTC),
// regrava em JPEG ≤1600px quando o upload recusaria (webp) ou pesaria (grande), e entrega
// ao MESMO handleFile do botão de upload — /api/avatar/upload purpose=animate, que já
// modera. Nenhuma rota nova e nenhuma posse alargada: o Animate segue só com avatars/<uid>/.
// Mora fora do componente para o guardião executar com dependências falsas.
const IMAGE_HANDOFF_PARAM = 'from_image'
const IMAGE_HANDOFF_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
// Os tipos que /api/avatar/upload aceita, e o peso a partir do qual compressPhoto já regravaria.
const HANDOFF_UPLOAD_TYPES = ['image/jpeg', 'image/png']
const HANDOFF_REENCODE_FROM_BYTES = 2 * 1024 * 1024

type ImageHandoffOutcome =
  | 'ready' | 'skipped_restore' | 'invalid_id' | 'lookup_failed' | 'not_found'
  | 'fetch_failed' | 'transcode_failed' | 'upload_refused' | 'cancelled'

type ImageHandoffDeps = {
  href: string
  replaceUrl: (url: string) => void
  fetch: (input: string, init?: RequestInit) => Promise<Response>
  reencode: (file: File) => Promise<File>
  upload: (file: File) => Promise<{ ok: boolean; status: number | null }>
  isCancelled: () => boolean
  onStart: () => void
  onFail: (message: string) => void
  track: (eventName: string, metadata: Record<string, unknown>) => void
}

async function runImageHandoff(restoring: boolean, deps: ImageHandoffDeps): Promise<ImageHandoffOutcome | null> {
  const address = new URL(deps.href)
  const imageId = address.searchParams.get(IMAGE_HANDOFF_PARAM)
  if (imageId === null) return null
  // Sai da barra ANTES de qualquer rede: recarregar a página nunca sobe a imagem de novo.
  address.searchParams.delete(IMAGE_HANDOFF_PARAM)
  deps.replaceUrl(address.pathname + address.search + address.hash)
  const validId = IMAGE_HANDOFF_ID.test(imageId)
  const report = (outcome: ImageHandoffOutcome, extra: Record<string, unknown> = {}): ImageHandoffOutcome => {
    deps.track('animate_handoff_loaded', { image_id: validId ? imageId : null, outcome, ...extra })
    return outcome
  }
  // Clipe em andamento (restaurado do localStorage) é crédito já reservado: a imagem
  // nova nunca passa por cima dele. O clique fica medido como pulado.
  if (restoring) return report('skipped_restore')
  if (!validId) return report('invalid_id')
  deps.onStart()
  let row: { url?: unknown; upscaled_url?: unknown } | undefined
  try {
    const res = await deps.fetch('/api/images', { cache: 'no-store' })
    if (!res.ok) throw new Error(String(res.status))
    const data = await res.json()
    row = Array.isArray(data?.images) ? data.images.find((r: { id?: unknown }) => r?.id === imageId) : undefined
  } catch {
    deps.onFail('We couldn’t load that image right now. Go back to Images and try again, or upload it here.')
    return report('lookup_failed')
  }
  const source = typeof row?.upscaled_url === 'string' && row.upscaled_url ? row.upscaled_url
    : typeof row?.url === 'string' && row.url ? row.url : null
  if (!source) {
    deps.onFail('We couldn’t find that image among your recent images. Upload it here instead.')
    return report('not_found')
  }
  let blob: Blob
  try {
    const res = await deps.fetch(source, { cache: 'no-store' })
    if (!res.ok) throw new Error(String(res.status))
    blob = await res.blob()
  } catch {
    deps.onFail('We couldn’t load that image right now. Go back to Images and try again, or upload it here.')
    return report('fetch_failed')
  }
  // Saiu da página no meio do caminho: nada de subir cópia órfã para avatars/.
  if (deps.isCancelled()) return report('cancelled')
  const original = new File([blob], 'kineo-image', { type: blob.type })
  const transcoded = !HANDOFF_UPLOAD_TYPES.includes(blob.type) || blob.size >= HANDOFF_REENCODE_FROM_BYTES
  const file = transcoded ? await deps.reencode(original) : original
  if (!HANDOFF_UPLOAD_TYPES.includes(file.type)) {
    deps.onFail('This browser couldn’t prepare that image. Download it from Images and upload it here.')
    return report('transcode_failed', { source_type: blob.type })
  }
  const uploaded = await deps.upload(file)
  if (!uploaded.ok) return report('upload_refused', { http_status: uploaded.status })
  return report('ready', { transcoded, bytes: file.size, source_type: blob.type, upscaled: source === row?.upscaled_url })
}

export default function AnimateClient({ isLoggedIn, userId }: { isLoggedIn: boolean; userId: string | null }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [remoteImageUrl, setRemoteImageUrl] = useState('')
  const [prompt, setPrompt] = useState(MOTION_PRESETS[0].prompt)
  const [selectedEffect, setSelectedEffect] = useState<PhotoToVideoEffectKey | null>(null)
  const [duration, setDuration] = useState<'5' | '10'>('5')
  const [credits, setCredits] = useState<number | null>(null)
  const [balanceFailed, setBalanceFailed] = useState(false)
  const balanceRead = useRef(0)
  const [plan, setPlan] = useState<string>('free')
  const [lastInsufficient, setLastInsufficient] = useState(false)
  const [clipsThisSession, setClipsThisSession] = useState(0)
  const paywallTrackedRef = useRef<string | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const cancelledRef = useRef(false)
  const submitGuardRef = useRef(false)
  const submissionRef = useRef<{ fingerprint: string; key: string } | null>(null)
  const retryTimerRef = useRef<number | null>(null)
  const pollTimerRef = useRef<number | null>(null)
  // KINEO-ANIMATE-ORFAO-2026-08-15 — relógio, orçamento de erro transitório e
  // guarda anti-duplicata do evento terminal.
  const pollStartedAtRef = useRef(0)
  const pollErrorsRef = useRef(0)
  const terminalReportedRef = useRef(false)

  // KINEO-PHOTO-TO-VIDEO-1012 — aplica ?effect=bring_to_life ou ?effect=restore_old_photo quando não há envio guardado em andamento.
  useEffect(() => {
    const preset = resolveEffectPresetFromHref(window.location.href)
    if (!preset) return
    setSelectedEffect(preset.key)
    const hasStored = isLoggedIn && userId ? !!readStoredSubmission(userId) : false
    if (hasStored) return
    setPrompt(preset.prompt)
    setDuration('5')
  }, [isLoggedIn, userId])

  useEffect(() => {
    cancelledRef.current = false
    if (!isLoggedIn || !userId) return
    const sync = () => void refreshCredits(false)
    window.addEventListener('creditsChanged', sync)
    sync()

    // Survive reload/navigation while the provider is working. This also
    // preserves the same idempotency key after a lost POST response.
    const stored = readStoredSubmission(userId)
    if (stored && stored.userId !== userId) {
      clearStoredSubmission(userId)
    } else if (stored) {
      submissionRef.current = { fingerprint: stored.fingerprint, key: stored.key }
      setPrompt(stored.prompt)
      setDuration(stored.duration)
      if (stored.requestId) {
        if (stored.imageUrl || stored.sourceType === 'upload') {
          setPhotoUrl(stored.imageUrl ?? stored.source)
          setRemoteImageUrl('')
        } else {
          setRemoteImageUrl(stored.source)
        }
        setPhase('animating')
        void poll(stored.requestId)
      } else if (stored.sourceType === 'upload') {
        setPhotoUrl(stored.source)
        setRemoteImageUrl('')
      } else {
        setPhotoUrl(null)
        setRemoteImageUrl(stored.source)
      }
      if (!stored.requestId) {
        setPhase(stored.sourceType === 'url' ? 'uploading' : 'submitting')
        retryTimerRef.current = window.setTimeout(() => void submitStoredSubmission(stored), 500)
      }
    }
    // KINEO-FLUXO-NOVO-2026-09-25 — a imagem vinda do /images só entra quando NÃO há
    // envio guardado para retomar: `restoring` é a mesma condição do ramo acima.
    const restoring = !!stored && stored.userId === userId
    void runImageHandoff(restoring, {
      href: window.location.href,
      replaceUrl: (url) => { try { window.history.replaceState(window.history.state, '', url) } catch {} },
      fetch: (input, init) => fetch(input, init),
      reencode: (file) => compressPhoto(file, true),
      upload: (file) => handleFile(file),
      isCancelled: () => cancelledRef.current,
      onStart: () => { setError(null); setPhase('uploading') },
      onFail: (message) => { setError(message); setPhase('idle') },
      track: (eventName, metadata) => { void trackEvent(eventName, metadata) },
    })
    return () => {
      window.removeEventListener('creditsChanged', sync)
      cancelledRef.current = true
      if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current)
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current)
    }
  }, [isLoggedIn, userId])

  const pendingPhoto = useRef<File | null>(null)
  const [localPhoto, setLocalPhoto] = useState<{ file: File; preview: string } | null>(null)
  useEffect(() => () => { if (localPhoto) URL.revokeObjectURL(localPhoto.preview) }, [localPhoto])
  const photoReturn = useCreditReturn(() => ({
    prompt, remoteImageUrl, selectedEffect, duration, photoUrl: pendingPhoto.current ? null : photoUrl,
  }), (draft, photos) => {
    if (!userId || readStoredSubmission(userId) || typeof draft.prompt !== 'string') return
    setPrompt(draft.prompt)
    if (typeof draft.remoteImageUrl === 'string') setRemoteImageUrl(draft.remoteImageUrl)
    if (draft.duration === '5' || draft.duration === '10') setDuration(draft.duration)
    setSelectedEffect(isPhotoToVideoEffectKey(draft.selectedEffect) ? draft.selectedEffect : null)
    if (typeof draft.photoUrl === 'string') setPhotoUrl(draft.photoUrl)
    if (photos[0]) setLocalPhoto({ file: photos[0], preview: URL.createObjectURL(photos[0]) })
  }, isLoggedIn, { files: () => pendingPhoto.current ? [pendingPhoto.current] : localPhoto ? [localPhoto.file] : [] })

  const busy = phase === 'uploading' || phase === 'submitting' || phase === 'animating'
  const hasImageSource = !!localPhoto || !!photoUrl || remoteImageUrl.trim().length > 0
  const canGenerate = isLoggedIn && hasImageSource && !busy
  // KINEO-ESTREIA-3110 — sala ao vivo do envio até o clipe chegar; estreia quando chega. Só tela: envio, poll e parede intocados.
  const ui = useUiCopy()
  const premiereLive = phase === 'submitting' || phase === 'animating'
  usePremiereBeacon(phase === 'done' && !!resultUrl, 'animate')
  function animateAnother() { setPhase('idle'); setResultUrl(null) }
  async function downloadAnimation(url: string) {
    await downloadVideoFile({ url, filename: 'kineo-animation.mp4', exportType: 'current_asset', surface: ANIMATE_DOWNLOAD_SURFACE, extra: { product: 'animate' } })
  }

  // sprint-assinaturas #12 — a parede aparece nos tres momentos em que a
  // pessoa nao consegue seguir: ao entrar ja sem saldo, quando o clipe que
  // acabou de chegar zerou o saldo, e no 402. Um evento por motivo por visita.
  const outOfCredits = isOutOfAnimateCredits(credits, isLoggedIn, busy)
  const paywallReason = animatePaywallReason({ phase, lastInsufficient })
  useEffect(() => {
    if (!outOfCredits) return
    if (paywallTrackedRef.current === paywallReason) return
    paywallTrackedRef.current = paywallReason
    void trackEvent('animate_paywall_shown', {
      reason: paywallReason,
      plan,
      credits,
      clips_this_session: clipsThisSession,
    })
  }, [outOfCredits, paywallReason, plan, credits, clipsThisSession])

  function handlePaywallCta(destination: 'topup' | 'pricing') {
    void trackEvent('animate_paywall_cta', {
      reason: paywallReason,
      destination,
      plan,
      credits,
    })
    if (destination === 'pricing') window.location.assign(ANIMATE_PAYWALL_PRICING_HREF)
  }

  async function refreshCredits(announce = true) {
    if (announce) { window.dispatchEvent(new Event('creditsChanged')); return }
    const request = ++balanceRead.current
    try {
      const res = await fetch('/api/credits', { cache: 'no-store' })
      const data = await res.json()
      if (request !== balanceRead.current) return
      if (!res.ok || data?.readFailed || data?.migrationNeeded || !Number.isFinite(data?.credits)) throw new Error()
      setBalanceFailed(false)
      setCredits(data.credits)
      if (typeof data?.plan === 'string') setPlan(data.plan)
    } catch {
      if (request === balanceRead.current) { setCredits(null); setBalanceFailed(true) }
    }
  }

  // KINEO-FLUXO-NOVO-2026-09-25 — `force` regrava mesmo abaixo de 2MB: a imagem que vem
  // do /images pode ser webp, e o upload só aceita JPG/PNG.
  async function compressPhoto(file: File, force = false): Promise<File> {
    if (!force && file.size < 2 * 1024 * 1024) return file
    try {
      const bitmap = await createImageBitmap(file)
      const maxSide = 1600
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return file
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
      return blob ? new File([blob], 'photo.jpg', { type: 'image/jpeg' }) : file
    } catch {
      return file
    }
  }

  // KINEO-FLUXO-NOVO-2026-09-25 — devolve o desfecho para o evento animate_handoff_loaded
  // separar "moderação/upload recusou" de "pronto"; o botão de upload ignora o retorno.
  async function handleFile(raw: File | null): Promise<{ ok: boolean; status: number | null; url?: string }> {
    if (!raw) return { ok: false, status: null }
    clearStoredSubmission(userId)
    submissionRef.current = null
    pendingPhoto.current = raw
    photoReturn.clearMissing()
    setRemoteImageUrl('')
    setError(null)
    setResultUrl(null)
    setPhase('uploading')
    try {
      const file = await compressPhoto(raw)
      const fd = new FormData()
      fd.append('file', file)
      fd.append('rights', 'true')
      fd.append('purpose', 'animate')
      const res = await fetch('/api/avatar/upload', { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || typeof data?.url !== 'string') {
        setError(typeof data?.error === 'string' ? data.error : 'Upload failed. Please try again.')
        setPhase('idle')
        return { ok: false, status: res.status }
      }
      setLocalPhoto(null)
      setPhotoUrl(data.url)
      setPhase('idle')
      return { ok: true, status: res.status, url: data.url }
    } catch {
      setError('Upload failed. Please try again.')
      setPhase('idle')
      return { ok: false, status: null }
    } finally { pendingPhoto.current = null }
  }

  function handleRemoteImageUrl(value: string) {
    clearStoredSubmission(userId)
    submissionRef.current = null
    setRemoteImageUrl(value)
    if (value.trim()) { setPhotoUrl(null); setLocalPhoto(null); photoReturn.clearMissing() }
    setResultUrl(null)
    setError(null)
    if (phase === 'done' || phase === 'failed') setPhase('idle')
  }

  function scheduleSubmissionRetry(stored: StoredSubmission, delayMs: number) {
    if (cancelledRef.current) return
    if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current)
    setPhase(stored.sourceType === 'url' ? 'uploading' : 'submitting')
    setError('Connection interrupted. Recovering this same request automatically — no second charge.')
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null
      void submitStoredSubmission(stored)
    }, Math.max(1000, delayMs))
  }

  async function submitStoredSubmission(stored: StoredSubmission) {
    if (submitGuardRef.current || cancelledRef.current) return
    submitGuardRef.current = true
    setResultUrl(null)
    setPhase(stored.sourceType === 'url' ? 'uploading' : 'submitting')
    try {
      const res = stored.sourceType === 'url'
        ? await fetch('/api/animate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': stored.key },
            body: JSON.stringify({
              image_url: stored.source,
              motion_prompt: stored.prompt,
              duration: stored.duration,
              idempotency_key: stored.key,
            }),
          })
        : await fetch('/api/animate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Idempotency-Key': stored.key },
            body: JSON.stringify({
              imageUrl: stored.source,
              prompt: stored.prompt,
              duration: stored.duration,
              idempotencyKey: stored.key,
            }),
          })
      let responseParsed = true
      const data = await res.json().catch(() => {
        responseParsed = false
        return {} as Record<string, unknown>
      })
      if (data?.use_new_idempotency_key === true) {
        submissionRef.current = null
        clearStoredSubmission(stored.userId)
      }
      if (res.status === 402) {
        submissionRef.current = null
        clearStoredSubmission(stored.userId)
        if (!Number.isFinite(data?.balance) || data.balance >= ANIMATE_COST || data.retrySafe === true) {
          setError(ui('That did not work. Please try again.'))
          setCredits(null)
          void refreshCredits(false)
          setPhase('failed')
          return
        }
        setError(typeof data?.error === 'string' ? data.error : 'Not enough credits.')
        if (typeof data?.balance === 'number') setCredits(data.balance)
        setLastInsufficient(true)
        setPhase('failed')
        return
      }
      if (!res.ok || typeof data?.request_id !== 'string') {
        const acceptedBodyWasLost = res.ok && typeof data?.request_id !== 'string'
        const ambiguousConflict = res.status === 409 && !responseParsed
        const ambiguousResponse = (acceptedBodyWasLost || ambiguousConflict || res.status === 408 || res.status === 425 || res.status >= 500) &&
          data?.use_new_idempotency_key !== true
        if (data?.pending === true || ambiguousResponse) {
          const retryHeader = res.headers.get('Retry-After')
          const retrySeconds = retryHeader === null ? Number.NaN : Number(retryHeader)
          scheduleSubmissionRetry(stored, Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds * 1000 : 5000)
          return
        }
        if (res.status === 401) {
          setError('Your session expired. Sign in again, then return here to recover this same request safely.')
          setPhase(stored.sourceType === 'url' ? 'uploading' : 'submitting')
          window.location.assign('/login?redirect=/animate')
          return
        }
        if (res.status !== 401) {
          submissionRef.current = null
          clearStoredSubmission(stored.userId)
        }
        setError(typeof data?.error === 'string' ? data.error : 'Could not start. Please try again.')
        setPhase('failed')
        return
      }

      setError(null)
      if (typeof data.balance === 'number') setCredits(data.balance)
      if (typeof data.image_url === 'string') {
        setPhotoUrl(data.image_url)
        setRemoteImageUrl('')
      }
      writeStoredSubmission({
        ...stored,
        requestId: data.request_id,
        imageUrl: typeof data.image_url === 'string' ? data.image_url : undefined,
      })
      try { window.dispatchEvent(new Event('creditsChanged')) } catch {}
      setPhase('animating')
      void poll(data.request_id)
    } catch {
      // The server may have accepted and charged this POST before the network
      // broke. Keep the controls locked and recover with the exact same key.
      scheduleSubmissionRetry(stored, 5000)
    } finally {
      submitGuardRef.current = false
    }
  }

  async function handleGenerate() {
    if (!canGenerate || submitGuardRef.current || !userId) return
    setError(null)
    setResultUrl(null)
    setLastInsufficient(false)
    const uploaded = localPhoto ? (await handleFile(localPhoto.file)).url : photoUrl
    if (localPhoto && (!uploaded || cancelledRef.current)) return
    const source = uploaded ?? remoteImageUrl.trim()
    const fingerprint = JSON.stringify({ source, prompt: prompt.trim(), duration })
    if (!submissionRef.current || submissionRef.current.fingerprint !== fingerprint) {
      submissionRef.current = {
        fingerprint,
        key: globalThis.crypto?.randomUUID?.() ??
          `animate-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      }
    }
    const stored: StoredSubmission = {
      userId,
      fingerprint,
      key: submissionRef.current.key,
      sourceType: uploaded ? 'upload' : 'url',
      source,
      prompt: prompt.trim(),
      duration,
    }
    // KINEO-ANIMATE-ORFAO-2026-08-15 — zerar o relógio, o orçamento de erro e a
    // guarda do evento terminal A CADA nova animação. Sem isto o 2º clipe da
    // mesma aba herdaria o relógio do 1º (podendo nascer já vencido) e a guarda
    // já gasta faria o desfecho dele nunca ser reportado — que é exatamente o
    // silêncio que este commit existe para acabar. O caso é real: a pessoa que
    // mais usou o Animate fez 7 tentativas em 25 minutos na mesma sessão.
    pollStartedAtRef.current = 0
    pollErrorsRef.current = 0
    terminalReportedRef.current = false
    writeStoredSubmission(stored)
    void submitStoredSubmission(stored)
  }

  // KINEO-ANIMATE-ORFAO-2026-08-15 — este laço não tinha prazo, não tinha teto
  // de erro e não emitia UM evento. O `catch` era literalmente
  // `setTimeout(poll, 7000)` mudo, então um /api/avatar-status 5xx-ando girava
  // para sempre sem nunca aparecer em lugar nenhum. Pior: no banco inteiro só
  // existiam `animate_submission_claim` e `animate_job_submitted` — nenhum
  // evento TERMINAL — de modo que a operação não conseguia distinguir cliente
  // satisfeito de crédito preso. As três coisas são fechadas aqui; o resgate de
  // quem fechou a aba (que este código, por definição, não alcança) é a
  // varredura sweepPublishedAnimateJobs no cron horário.
  function reportAnimateOutcome(outcome: string, extra: Record<string, unknown> = {}) {
    if (terminalReportedRef.current) return
    terminalReportedRef.current = true
    // `animate_job_settled` governa a deduplicação do sweep de crédito e agora
    // é autoridade exclusiva do servidor. O browser registra apenas o que a
    // interface observou; nunca pode liquidar financeiramente um job.
    void trackEvent('animate_client_poll_observed', {
      outcome,
      settled_by: 'client_poll',
      elapsed_ms: Math.max(0, Date.now() - (pollStartedAtRef.current || Date.now())),
      ...extra,
    })
  }

  async function poll(requestId: string) {
    if (!pollStartedAtRef.current) pollStartedAtRef.current = Date.now()
    // Prazo de parede. O provedor entrega clipes de 5-10s em 1-3 min (a própria
    // copy da tela promete isso); 30 min é ~10x o teto prometido, então não
    // condena nada que ainda pudesse dar certo. E o servidor NÃO condena antes:
    // sweepPublishedAnimateJobs só olha aos 120 min, ou seja a ordem
    // "o cliente nunca condena antes do servidor" é respeitada ao contrário de
    // propósito aqui — quem condena primeiro é a TELA, e ela só para de mentir
    // para o usuário; o dinheiro continua sendo decidido pelo provedor, no cron.
    if (Date.now() - pollStartedAtRef.current >= ANIMATE_POLL_DEADLINE_MS) {
      reportAnimateOutcome('client_deadline_exceeded', { request_id: requestId })
      setError(ui('That did not work. Please try again.'))
      setPhase('failed')
      void refreshCredits()
      return
    }
    try {
      const res = await fetch(`/api/avatar-status?request_id=${encodeURIComponent(requestId)}&engine=animate`, { cache: 'no-store' })
      const data = await res.json()
      if (cancelledRef.current) return
      if (res.status === 401) {
        setError('Your session expired. Sign in again to resume this animation safely.')
        setPhase('animating')
        window.location.assign('/login?redirect=/animate')
        return
      }
      if (res.status === 404) {
        submissionRef.current = null
        clearStoredSubmission(userId)
        reportAnimateOutcome('not_found', { request_id: requestId, http_status: 404 })
        setError('This animation could not be found for the current account.')
        setPhase('failed')
        return
      }
      if (data.status === 'done' && typeof data.video_url === 'string') {
        submissionRef.current = null
        clearStoredSubmission(userId)
        reportAnimateOutcome('delivered', { request_id: requestId })
        setClipsThisSession((n) => n + 1)
        setResultUrl(data.video_url)
        setPhase('done')
        return
      }
      if (data.status === 'failed') {
        submissionRef.current = null
        clearStoredSubmission(userId)
        reportAnimateOutcome('provider_failed', {
          request_id: requestId,
          credits_refunded: typeof data?.credits_refunded === 'number' ? data.credits_refunded : null,
        })
        setError(data?.credits_refunded > 0 && typeof data?.error === 'string' ? data.error : ui('That did not work. Please try again.'))
        setPhase('failed')
        void refreshCredits()
        return
      }
      pollErrorsRef.current = 0
      if (!cancelledRef.current) {
        pollTimerRef.current = window.setTimeout(() => void poll(requestId), 5000)
      }
    } catch (err) {
      if (cancelledRef.current) return
      // Um relatório só, quando o orçamento transitório acaba — o laço CONTINUA
      // (a rede volta e o clipe já está pago), mas para de ser invisível. Quem
      // encerra de vez é o prazo lá em cima.
      if (++pollErrorsRef.current === ANIMATE_MAX_TRANSIENT_POLL_ERRORS + 1) {
        void trackEvent('animate_poll_retries_exhausted', {
          request_id: requestId,
          detail: err instanceof Error ? err.name : 'unknown',
          elapsed_ms: Math.max(0, Date.now() - (pollStartedAtRef.current || Date.now())),
        })
      }
      pollTimerRef.current = window.setTimeout(() => void poll(requestId), 7000)
    }
  }

  return (
    <div className="stu animate-page">
      <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
      <h1><UiLabel>One photo. Suddenly alive.</UiLabel></h1>
      <p className="sub"><UiLabel>People, pets, products, old family pictures — upload a photo or paste a public image link and watch it move.</UiLabel></p>

      <div className="grid animate-grid" style={{ maxWidth: 1240 }}>
        <div className="flex flex-col gap-5">
          <section className="card">
            <div className="lab"><span className="n">1</span><UiLabel>The photo</UiLabel></div>
            {photoReturn.missing && <p role="alert"><UiLabel>Add your photo again</UiLabel></p>}
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="pill sm:flex-none"
                style={{ cursor: busy ? 'not-allowed' : 'pointer' }}
              >
                <UiLabel>{photoUrl || localPhoto ? '🖼️ Choose a different photo' : '🖼️ Upload a photo'}</UiLabel>
              </button>
              <input
                type="url"
                value={remoteImageUrl}
                onChange={(event) => handleRemoteImageUrl(event.target.value)}
                disabled={busy}
                maxLength={2048}
                placeholder="or paste a public image link (.jpg or .png)"
                aria-label="Public image URL"
                className="min-w-0 flex-1 text-sm"
                style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(255,255,255,.12)', color: '#fff', outline: 'none', borderRadius: 12, padding: '9px 14px' }}
              />
            </div>
            <input ref={inputRef} type="file" accept="image/jpeg,image/png" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
            <p className="text-[11px] mt-2" style={{ color: 'var(--muted)' }}><UiLabel>JPG/PNG up to 8 MB. Public links are downloaded and validated securely on our server.</UiLabel></p>
            {error && <p className="text-xs mt-3 font-semibold rounded-lg px-3 py-2" style={{ color: '#fca5a5', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)' }} role="alert">⚠️ {error}</p>}
          </section>

          <section className="card">
            <div className="lab"><span className="n">2</span><UiLabel>The motion</UiLabel></div>
            <div className="flex flex-wrap gap-2 mb-3">
              {MOTION_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  disabled={busy}
                  onClick={() => { setSelectedEffect(p.effectKey ?? null); setPrompt(p.prompt) }}
                  className={`pill${prompt === p.prompt ? ' on' : ''}`}
                  style={{ cursor: busy ? 'not-allowed' : 'pointer', fontSize: 12, padding: '7px 12px' }}
                >
                  <UiLabel>{p.label}</UiLabel>
                </button>
              ))}
            </div>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={busy}
              maxLength={500}
              rows={3}
              style={{ resize: 'none', fontSize: 14 }}
            />
            <div className="flex gap-2 mt-3">
              {(['5', '10'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={busy}
                  onClick={() => setDuration(d)}
                  className={`pill${duration === d ? ' on' : ''}`}
                  style={{ cursor: busy ? 'not-allowed' : 'pointer' }}
                >
                  {d}s
                </button>
              ))}
            </div>
          </section>

          <section className="cost">
            <div className="val"><span><UiLabel>Cost per clip</UiLabel></span><b>{ANIMATE_COST}<UiLabel> credits · </UiLabel>{duration}s</b></div>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!canGenerate}
              className={`go ${canGenerate ? 'ok' : 'no'}`}
            >
              {/* KINEO-REBASE-2026-07-10 — 10 → 5 credits (2:1 rebase; matches ANIMATE_COST) */}
              <UiLabel>{busy ? PHASE_COPY[phase] : '✨ Bring it to life'}</UiLabel>
            </button>
            <p className="gnote"><UiLabel>
              you have</UiLabel>{' '}
              <span style={{ color: (credits ?? 0) >= ANIMATE_COST ? '#5cb3ff' : '#f87171', fontWeight: 700 }}>
                {credits === null ? '—' : credits}<UiLabel> credits
              </UiLabel></span>
              {balanceFailed && <button type="button" onClick={() => void refreshCredits(false)}>{ui('That did not work. Please try again.')}</button>}
              {!isLoggedIn && (
                <>
                  {' '}· <Link href={`/login?redirect=${encodeURIComponent(selectedEffect ? `/animate?effect=${selectedEffect}` : '/animate')}`} style={{ color: '#5cb3ff', fontWeight: 700 }}><UiLabel>sign in</UiLabel></Link>
                </>
              )}
            </p>
          </section>
          {outOfCredits && phase !== 'done' && (
            <AnimateOutOfCredits
              credits={credits ?? 0}
              clipsThisSession={clipsThisSession}
              onCta={handlePaywallCta}
            />
          )}
        </div>

        <div className="flex flex-col items-center gap-4 lg:sticky lg:top-20">
          {/* KINEO-ESTREIA-3110 — a espera vira a estreia (components/premiere): o spinner por cima da foto virou a sala ao vivo
              (a foto é o pôster) e o vídeo cru + link virou a estreia com Download contado, Share e "Animate another". */}
          {phase === 'done' && resultUrl ? (
            <div data-animate-premiere="result" style={{ width: '100%', maxWidth: 360 }}>
              <PremiereResult
                surface="animate"
                kind="video"
                url={resultUrl}
                posterUrl={photoUrl}
                title={ui('Your photo is alive')}
                meta={ui('Ready')}
                downloadLabel="Download MP4"
                onDownload={() => void downloadAnimation(resultUrl)}
                next={outOfCredits ? null : {
                  label: ui('Next'),
                  title: ui('Another photo, or the same one with a new motion.'),
                  cta: ui('↺ Animate another'),
                  onClick: animateAnother,
                }}
              >
                {outOfCredits ? (
                  <AnimateOutOfCredits
                    credits={credits ?? 0}
                    clipsThisSession={clipsThisSession}
                    onCta={handlePaywallCta}
                    compact
                  />
                ) : null}
              </PremiereResult>
            </div>
          ) : premiereLive ? (
            <div data-animate-premiere="stage" style={{ width: '100%', maxWidth: 360 }}>
              <PremiereStage
                surface="animate"
                title={ui('Bringing your photo to life')}
                kind="video"
                ratio="2 / 3"
                items={[{ key: 'animate', label: ui('Your photo'), status: phase === 'animating' ? 'working' : 'waiting', posterUrl: photoUrl }]}
                now={{ label: ui('Now'), text: ui(PHASE_COPY[phase]) }}
                progress={null}
                footnote={ui('If you leave, come back to this page — it picks up the same animation, with no second charge.')}
              />
            </div>
          ) : (
          <div
            style={{
              width: 280, height: 420, borderRadius: 18, overflow: 'hidden', position: 'relative',
              background: '#101014', border: '1px solid rgba(255,255,255,.12)',
              boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
            }}
          >
            {photoUrl || localPhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={localPhoto?.preview ?? photoUrl ?? undefined} alt="Your photo" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: busy ? 0.45 : 1 }} />
            ) : remoteImageUrl.trim() ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center" style={{ color: 'var(--muted2)' }}>
                <span style={{ fontSize: 38 }}>🔗</span>
                <span className="text-xs font-bold" style={{ color: 'var(--text2)' }}><UiLabel>Image link ready</UiLabel></span>
                <span className="text-[11px] leading-relaxed"><UiLabel>Kineo will fetch and validate it on the server when you animate.</UiLabel></span>
              </div>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2" style={{ color: 'var(--muted)' }}>
                <span style={{ fontSize: 40 }}>✨</span>
                <span className="text-xs font-semibold"><UiLabel>Upload a photo to preview</UiLabel></span>
              </div>
            )}
          </div>
          )}
        </div>
      </div>
    </div>
  )
}

// sprint-assinaturas #12 — a parede em si. Duas formas: no lugar do botao
// morto (coluna do formulario) e, logo que o clipe chega e o saldo zerou,
// embaixo do video (compact) — onde os olhos estao. Copy e numeros vem de
// lib/animate/paywall.ts (derivados; nunca digitados aqui).
function AnimateOutOfCredits({
  credits,
  clipsThisSession,
  onCta,
  compact = false,
}: {
  credits: number
  clipsThisSession: number
  onCta: (destination: 'topup' | 'pricing') => void
  compact?: boolean
}) {
  const ui = useUiCopy()
  const rows = animatePlanRows(useRegraDaCompra()) // KINEO-CREDITO-VITRINE-2612
  const percent = usePlanPercent(useMetadeDeJaneiro())
  return (
    <section
      className="card"
      data-animate-paywall=""
      style={{
        maxWidth: compact ? 280 : undefined,
        width: compact ? '100%' : undefined,
        border: '1px solid rgba(41,151,255,.45)',
        boxShadow: '0 0 40px rgba(41,151,255,.12)',
      }}
    >
      <p style={{ fontSize: compact ? 13 : 15, fontWeight: 900, color: 'var(--text2, #f5f5f7)', margin: 0 }}>
        {animatePaywallHeadline(clipsThisSession)}
      </p>
      <BuyCreditsLink surface="animate_402" onOpen={() => onCta('topup')} fallback={<>
        <p style={{ fontSize: 12, color: 'var(--muted2, #86868b)', margin: '6px 0 12px', lineHeight: 1.5 }}>
          {animatePaywallBody('pricing', credits)}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
          {rows.map((r) => (
            <div
              key={r.tier}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8,
                padding: '7px 10px', borderRadius: 10, fontSize: 12,
                background: r.highlighted ? 'rgba(41,151,255,.13)' : 'rgba(255,255,255,.03)',
                border: r.highlighted ? '1px solid rgba(41,151,255,.55)' : '1px solid rgba(255,255,255,.08)',
                color: 'var(--text2, #f5f5f7)',
              }}
            >
              <span style={{ fontWeight: 800 }}>{r.name}</span>
              <span style={{ color: 'var(--muted2, #86868b)' }}>
                {r.credits} cr/mo = <b style={{ color: r.highlighted ? '#5cb3ff' : 'inherit' }}>{r.clips} clips</b>
              </span>
              {percent(r.tier) > 0
                ? <span style={{ textAlign: 'right', lineHeight: 1.35, whiteSpace: 'nowrap' }}><b style={{ fontWeight: 800 }}>{precoDoMes(r.tier, percent(r.tier)).today}</b><br /><small style={{ color: 'var(--muted2, #86868b)' }}>then {r.price}<UiLabel>/mo</UiLabel></small></span>
                : <span style={{ fontWeight: 800 }}>{r.price}<UiLabel>/mo</UiLabel></span>}
            </div>
          ))}
        </div>
        <button type="button" data-credit-plans="" onClick={() => onCta('pricing')} className="go ok" style={{ width: '100%' }}>
          <KineoBoltText inheritColor>{'⚡ ' + ui('See plans')}</KineoBoltText>
        </button>
      </>} />
    </section>
  )
}
