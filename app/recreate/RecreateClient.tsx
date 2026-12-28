'use client'

import PublicSiteHeader from '@/components/PublicSiteHeader'
import SiteSettingsMenu from '@/components/SiteSettingsMenu'
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react' // KINEO-CLIP-RECREATE-JUNTOS-1511: + ReactNode, RefObject
import { KineoBrandIcon } from '@/components/KineoBolt'
import { RECREATE_FORMATS, recreateAutumnTemplatesLast, recreateFormat, type RecreateFormat } from '@/lib/recreate/formats'
import { ownedClipImageUrl } from '@/lib/clips/clipCatalog'
import { publicRecreatePath, RECREATE_MOLDES_SO_LOGADO } from '@/lib/recreate/entry'
import { recreatePublicMedia } from '@/lib/recreate/catalogPublic'
import { clearRecreateFlowDraft, expireRecreateFlowDrafts, loadRecreateFlowDraft, saveRecreateFlowDraft } from '@/lib/recreate/flowDraft'
import { compressPhoto, cropFace, composePairPhoto } from '@/lib/recreate/photos'
import { KLING_IDENTITY_PHOTO_LIMIT, validRecreatePhotoCount } from '@/lib/recreate/identityPhotos'
import type { ClipTemplateSpec } from '@/lib/create/clipWorkspace'
import RecreatePlayer, { ExampleCover } from './RecreatePlayer'
import CreateTabs from '@/components/create/CreateTabs' // KINEO-TELA-NOVA-1011
import CreateNavConta from '@/components/create/CreateNavConta' // KINEO-TELA-NOVA-CABECALHO-1011 — saldo · Pricing · Library, só com as abas
import './recreate.css'
import './currentFlow.css'
import './showcase2511.css'
import { downloadVideoFile } from '@/lib/videoDownload' // KINEO-DOWNLOAD-NOSSO-1311
import { downloadHref } from '@/lib/downloadNosso'
import { TopupOuRecargaModal, BUY_CREDITS_OPENED_EVENT } from '@/components/billing/BuyCreditsEntry' // KINEO-TELA-RECREATE-1611 — o MESMO pop-up de compra das outras telas
import { publicEditorSignup, trackEvent } from '@/lib/analytics'

// KINEO-RECREATE-TRAVA-1011 — the provider returned the base video without the customer: the server refunded and failed the clip.
const NOT_SWAPPED_MESSAGE = "We couldn't put you in this video. Nothing was charged. Try a clearer, front-facing photo or another video."
const UNSAVED_MESSAGE = "This browser couldn't keep your photos while you sign up. Try again, or continue and add your photo after."
const PREVIEW_LOCKED_MESSAGE = 'Generating in this preview is for approved accounts only. Nothing was charged.'
/** KINEO-TELA-RECREATE-1611 — os ícones das ações do painel e da grade, em SVG (o iOS desenha "↗" U+2197 como emoji, uma caixa azul). */
export function Icone({ nome }: { nome: 'trocar' | 'video' | 'seta' | 'voltar' | 'creditos' }) {
  const d = { trocar: 'M4 8h13l-3-3M20 16H7l3 3', video: 'M4 7h11v10H4zM15 10.5 20 8v8l-5-2.5', seta: 'M7 17 17 7M9 7h8v8', voltar: 'M19 12H5m6-6-6 6 6 6', creditos: 'M13 3 5 14h6l-1 7 8-11h-6z' }[nome]
  return <svg className="rc-icone" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d={d} /></svg>
}
/** KINEO-TELA-RECREATE-1611 [dono 16/11 23:00: "Slam dunk corta a cabeça… Pitch invader cortado"] — o foco da capa por molde, conferido na capa a 1920 px (cartão
 *  ~1,34 deitado) e a 390 px (~1,15): a cabeça inteira com respiro. Molde fora daqui: o foco de sempre (center 42%, studio-media.css). */
export const CLIP_COVER_FOCUS: Readonly<Record<string, string>> = {
  passarela: '50% 23%',
  'effect-storm-behind': '50% 28%',
  'effect-dollar-rain': '50% 16%',
  elevador: '50% 22%',
}

export const FOCO_DA_CAPA: Readonly<Record<string, string>> = {
  basquete: '50% 30%',
  'cachorro-craque-humano': '50% 8%',
  'invasor-de-campo': '50% 25%',
  'sueter-aconchegante': '50% 12%',
  'escolha-o-favorito': '50% 9%',
  'selfie-confete': '50% 28%',
  'effect-cinematic-slowmo': '50% 22%',
  'effect-restore-old-photo': '50% 23%',
  'effect-color-burst': '50% 16%',
  'effect-wings': '50% 16%',
  'effect-kiss': '50% 20%',
  'effect-pet-lion': '50% 0%',
}
/** KINEO-TELA-RECREATE-1611 [dono: "tem dog goal you, dog goal, tá repetitivo"] — a mesma família de molde (o "· you" e o original) nunca a menos de 5 cartões
 *  (nem na mesma fileira de 4, nem logo embaixo; no celular, nem lado a lado nem em cima). O 1º cartão nunca sai do lugar: a novidade continua em evidência. */
export function gradeSemParecidosJuntos<T extends { id: string }>(lista: readonly T[], distancia = 5): T[] {
  const familia = (f: T) => f.id.replace(/-humano$/, '')
  const out = [...lista]
  for (let i = 1; i < out.length; i++) {
    const perto = (f: T) => out.slice(Math.max(0, i - distancia + 1), i).some(o => familia(o) === familia(f))
    if (!perto(out[i])) continue
    const j = out.findIndex((o, k) => k > i && !perto(o))
    if (j > i) { const [x] = out.splice(j, 1); out.splice(i, 0, x) }
  }
  return out
}
type Social = { count: number; liked: boolean }
export type Quote = { id: string; credits: number | null; available: boolean; shortfall: number }
type Photo = { file: File; url: string; notices?: string[] }
type Clip = { id: string; status: string; video_url?: string | null; credits_refunded?: number; reason?: string; queued?: boolean; queue_position?: number; message?: string; needs_status?: boolean; stage?: 'scene' | 'motion'; scene_url?: string; audio?: 'original' | 'silent' } // KINEO-RECREATE-MOVIMENTO-1411 — + stage, scene_url, audio
// KINEO-RECREATE-MOVIMENTO-1411 — troca e movimento mandam `photos` (uma por pessoa); o efeito manda `image_url`.
const sendsPhotos = (type: string) => type === 'swap' || type === 'motion'
async function prepareTemplatePhoto(normalized: File, selected: RecreateFormat, extraAngle: boolean): Promise<File | null> {
  if (extraAngle) return normalized
  const prepared = selected.type === 'swap' ? await cropFace(normalized) : normalized
  return prepared
}
type FlowBasePath = '/recreate' | '/recreate-flow-preview'
type Attempt = { key: string; model: string; payload: Record<string, unknown> }
const attemptStorage = (account: string, model: string) => `kineo:recreate:flow:attempt:${account}:${model}`
function savedAttempt(value: unknown, account: string, model: string): Attempt | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Record<string, unknown>, payload = saved.payload as Record<string, unknown> | undefined
  const format = recreateFormat(model)
  if (!format || !publicRecreatePath(model) || saved.account !== account || saved.model !== model || typeof saved.key !== 'string' || !/^[A-Za-z0-9._:-]{8,100}$/.test(saved.key) || !payload || typeof payload !== 'object' || Array.isArray(payload)) return null
  const allowed = ['format', 'mode', 'seconds', 'prompt', 'consent', 'simulate', sendsPhotos(format.type) ? 'photos' : 'image_url'] // KINEO-RECREATE-MOVIMENTO-1411 — era: format.type === 'swap' ? …
  if (Object.keys(payload).length !== allowed.length || Object.keys(payload).some(key => !allowed.includes(key)) || payload.format !== model || payload.mode !== 'swap' || payload.seconds !== format.seconds || payload.consent !== true || payload.simulate !== false || typeof payload.prompt !== 'string' || payload.prompt.length > 550) return null
  const urls = sendsPhotos(format.type) ? payload.photos : [payload.image_url] // KINEO-RECREATE-MOVIMENTO-1411 — era: format.type === 'swap' ? …
  // An earlier signed-in attempt can be retried unchanged after the feature closes; the server checks the stored request.
  if (!Array.isArray(urls) || !validRecreatePhotoCount(urls.length, sendsPhotos(format.type) ? format.photoSlots : 1, sendsPhotos(format.type) ? KLING_IDENTITY_PHOTO_LIMIT : 1) || urls.some(url => typeof url !== 'string' || !ownedClipImageUrl(url, account, process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''))) return null
  return { key: saved.key, model, payload }
}
// M12 revisão (3): o POST /api/recreate vive até 60 s no servidor (maxDuration); quem espera 30 s declara "incerto" um pedido que ainda corre.
const FLOW_STEP_MS = 30_000, FLOW_POST_MS = 75_000
async function flowJson(url: string, init: RequestInit = {}, limit = FLOW_STEP_MS): Promise<{ response: Response; data: Record<string, any> }> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      (async () => { const response = await fetch(url, { ...init, signal: controller.signal }); const value = await response.json(); return { response, data: value && typeof value === 'object' && !Array.isArray(value) ? value : {} } })(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error('This step timed out.')) }, limit) }),
    ])
  } finally { if (timer !== undefined) clearTimeout(timer) }
}

/** KINEO-CLIP-RECREATE-JUNTOS-1511 — as peças desta tela que a tela Clip + Recreate recebe (o MESMO JSX, os MESMOS handlers). */
export interface PartesDoRecreate {
  selecionado: RecreateFormat | null; catalogo: readonly RecreateFormat[]; midia: (f: RecreateFormat) => { video: string; poster: string }
  escolher: (f: RecreateFormat) => void; soltar: (url: string) => boolean; ocupado: boolean; sair: (event: { preventDefault(): void }) => void
  aviso: ReactNode; painel: ReactNode; palco: ReactNode; galeria: ReactNode; galeriaRef: RefObject<HTMLElement>; dialogo: ReactNode
  curtidas?: Readonly<Record<string, number>>
  cartao?: (f: RecreateFormat, index: number) => ReactNode
}
export default function RecreateClient({ initialId, internalTools = false, formatos, formatIds, createTabs = false, currentFlow = false, signedIn = true, accountKey = null, draftRef, flowBasePath = '/recreate-flow-preview', guestQuotes = [], ownVideoVisible = false, generationAllowed = true, clipSpecs, onClipSelect, moldura, polished = false }: { polished?: boolean; initialId?: string; internalTools?: boolean; formatos?: RecreateFormat[]; formatIds?: string[]; createTabs?: boolean; currentFlow?: boolean; signedIn?: boolean; accountKey?: string | null; draftRef?: string; flowBasePath?: FlowBasePath; guestQuotes?: readonly Quote[]; ownVideoVisible?: boolean; generationAllowed?: boolean; clipSpecs?: Readonly<Record<string, ClipTemplateSpec>>; onClipSelect?: () => void; /** KINEO-CLIP-RECREATE-JUNTOS-1511 — sem ela, a tela de sempre */ moldura?: (p: PartesDoRecreate) => ReactNode }) {
  const clipWorkspace = clipSpecs !== undefined
  // M12 revisão (8): só a prévia passa generationAllowed=false (conta logada fora da casa). Vale para a conta logada; o visitante vai ao cadastro.
  const previewLocked = currentFlow && signedIn && !generationAllowed
  // KINEO-RECREATE-TRAVA-1011 — the server pages pass the formats this account may request (unapproved swaps: house only).
  const permitted = formatos ?? (formatIds ? RECREATE_FORMATS.filter(f => formatIds.includes(f.id)) : RECREATE_FORMATS) // KINEO-RECEITA-FORA-DO-JS-1411 — a vitrine que o servidor mandou (só o que esta pessoa vê)
  const catalog = currentFlow && !signedIn ? permitted.filter(f => publicRecreatePath(f.id) !== null || (clipSpecs && RECREATE_MOLDES_SO_LOGADO.includes(f.id))) : permitted
  const [selected, setSelected] = useState(() => catalog.find(f => f.id === initialId) ?? null)
  const [photos, setPhotos] = useState<(Photo | null)[]>([])
  const requiredPhotoSlots = selected?.photoSlots ?? 0
  const identityPhotoLimit = selected && currentFlow && signedIn ? clipSpecs?.[selected.id]?.identityPhotoLimit : undefined
  const photoSlots = Math.max(requiredPhotoSlots, identityPhotoLimit ?? 0)
  const extraPhotoSlots = photoSlots - requiredPhotoSlots
  const photoSummary = extraPhotoSlots > 0 ? `1–${photoSlots} photos` : `${requiredPhotoSlots} ${requiredPhotoSlots === 1 ? 'photo' : 'photos'}`
  const photosReady = requiredPhotoSlots > 0 && photos.slice(0, requiredPhotoSlots).filter(Boolean).length === requiredPhotoSlots
  const draftIdentityPhotoLimit = initialId && signedIn ? clipSpecs?.[initialId]?.identityPhotoLimit : undefined
  const [prompt, setPrompt] = useState(selected?.prompt ?? '')
  // KINEO-RECREATE-ELEVADOR-1011 [fundador 10/11: "não quero esse termo de agree"] — no checkbox: pressing Generate with the notice below is the confirmation.
  const [consent] = useState(true)
  const [quotes, setQuotes] = useState<Quote[]>(() => currentFlow && !signedIn ? [...guestQuotes] : [])
  const [social, setSocial] = useState<Record<string, Social>>({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState<RecreateFormat | null>(null)
  const [report, setReport] = useState<RecreateFormat | null>(null)
  const [reason, setReason] = useState('rights')
  const [clip, setClip] = useState<Clip | null>(null)
  const [simulation, setSimulation] = useState<{ format: string; seconds: number; photos: number; mode: string } | null>(null)
  const [socialBusy, setSocialBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLElement>(null)
  const requestKey = useRef<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoErrors, setPhotoErrors] = useState<string[]>([])
  const [dragging, setDragging] = useState<number | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [createError, setCreateError] = useState(false)
  const [compraAberta, setCompraAberta] = useState(false) // KINEO-TELA-RECREATE-1611 — o pop-up de compra aberto pelo Generate sem crédito
  const photoLock = useRef(false)
  const photoSlot = useRef(0)
  const photoTask = useRef(0)
  const photosRef = useRef(photos)
  photosRef.current = photos
  const [restoring, setRestoring] = useState(currentFlow && !!initialId && !!draftRef)
  const [uncertain, setUncertain] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [authRetry, setAuthRetry] = useState(false)
  const [flowQuoteReady, setFlowQuoteReady] = useState(!currentFlow || !signedIn)
  const [statusPaused, setStatusPaused] = useState(false)
  const [availabilityRetry, setAvailabilityRetry] = useState(false)
  // M12 revisão (2): modo privado ou cota cheia: o rascunho não grava; a pessoa segue ao cadastro e põe a foto de novo, em vez de ficar presa.
  const [withoutSave, setWithoutSave] = useState(false)
  const flowBusy = useRef(false)
  const attempt = useRef<Attempt | null>(null)
  const activeDraft = useRef<string | undefined>(initialId ? draftRef : undefined)
  const flowAlive = useRef(true)
  const handoffApproved = useRef(false)
  const canEdit = !currentFlow || (!restoring && !uncertain)
  const mediaFor = (f: RecreateFormat) => currentFlow && (publicRecreatePath(f.id) || (!signedIn && clipSpecs && RECREATE_MOLDES_SO_LOGADO.includes(f.id))) ? recreatePublicMedia(f) : { video: f.preview, poster: f.poster }
  const selectedMedia = selected ? mediaFor(selected) : null
  function clearAttempt(model: string) {
    attempt.current = null
    if (accountKey) try { sessionStorage.removeItem(attemptStorage(accountKey, model)) } catch { /* Memory still protects this page. */ }
  }
  useEffect(() => { flowAlive.current = true; return () => { flowAlive.current = false } }, [])
  useEffect(() => {
    if (!currentFlow) return
    void expireRecreateFlowDrafts().catch(() => {})
    const timer = setInterval(() => void expireRecreateFlowDrafts().catch(() => {}), 60_000)
    return () => clearInterval(timer)
  }, [currentFlow])
  useEffect(() => {
    if (!currentFlow || !signedIn || !accountKey || !selected) return
    try {
      const storageKey = attemptStorage(accountKey, selected.id)
      const raw = sessionStorage.getItem(storageKey)
      if (!raw) return
      const saved = JSON.parse(raw)
      if (typeof saved.key === 'string' && typeof saved.at === 'number' && Date.now() - saved.at >= 0 && Date.now() - saved.at < 24 * 60 * 60 * 1000) {
        const restored = savedAttempt(saved, accountKey, selected.id)
        attempt.current = restored
        requestKey.current = restored?.key ?? null
        setUncertain(true)
        setMessage(restored ? 'Your earlier request is ready to retry unchanged. Local photo files were not restored. Nothing starts until you press Retry same request.' : 'An earlier request may have started. Check Library before creating another. This page will not send it again.')
      } else sessionStorage.removeItem(storageKey)
    } catch { /* A missing pointer never starts a request. */ }
  }, [currentFlow, signedIn, accountKey, selected?.id])
  useEffect(() => {
    if (!currentFlow || !draftRef || !initialId) return
    let cancelled = false
    const restoreTask = photoTask.current
    setRestoring(true)
    void loadRecreateFlowDraft(draftRef, initialId, accountKey, draftIdentityPhotoLimit).then(draft => {
      if (cancelled || photoTask.current !== restoreTask) return
      if (!draft) { setMessage('This saved draft is unavailable or has expired. Choose your photos again.'); return }
      const next = draft.photos.map(file => ({ file, url: URL.createObjectURL(file) }))
      for (const photo of photosRef.current) if (photo) URL.revokeObjectURL(photo.url)
      setPhotos(next); setPrompt(draft.prompt); requestKey.current = draft.requestKey ?? null
      activeDraft.current = draftRef
      setMessage('Your photos are back. Review your version, then press Generate.')
    }).catch(() => { if (!cancelled) setMessage('Could not restore your photos. Keep the originals and choose them again.') }).finally(() => { if (!cancelled) setRestoring(false) })
    return () => { cancelled = true }
  }, [currentFlow, draftRef, initialId, accountKey, draftIdentityPhotoLimit])
  // KINEO-DOWNLOAD-NOSSO-1311 [dono 13/11 ~20:10: "a URL ainda tá parecendo Supabase lá em cima"] — Download BAIXA com o nome da Kineo pelo
  // baixador da casa (conta video_download_clicked / video_downloaded, surface 'recreate'); o href é a rota do nosso domínio (/api/download).
  const downloadName = `kineo-recreate-${selected?.id ?? 'video'}.mp4`
  function onDownload(event: { preventDefault: () => void }) {
    if (!clip?.video_url) return
    event.preventDefault()
    void downloadVideoFile({ url: clip.video_url, filename: downloadName, exportType: 'current_asset', surface: 'recreate', videoId: clip.id, extra: { format: selected?.id ?? null } })
  }
  useEffect(() => () => { photoTask.current++; for (const photo of photosRef.current) if (photo) URL.revokeObjectURL(photo.url) }, [])

  const quoteRevision = useRef(0)
  async function loadQuotes() {
    const request = ++quoteRevision.current
    if (currentFlow && !signedIn) { setQuotes([...guestQuotes]); setFlowQuoteReady(true); return }
    if (currentFlow) { setFlowQuoteReady(false); setAvailabilityRetry(false) }
    try {
      const result = currentFlow ? await flowJson('/api/recreate', { cache: 'no-store' }) : null
      const res = result?.response ?? await fetch('/api/recreate', { cache: 'no-store' })
      const data = result?.data ?? await res.json()
      if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status })
      if (currentFlow && !Array.isArray(data.catalog)) throw new Error('Availability response missing.')
      if (request !== quoteRevision.current) return
      setQuotes(data.catalog)
      if (currentFlow) { setFlowQuoteReady(true); setAuthRetry(false); setMessage(previous => previous === 'Could not check availability. Retry before generating.' ? '' : previous) }
    } catch (error) { if (request !== quoteRevision.current) return; setMessage('Could not check availability. Retry before generating.'); if (currentFlow) { setAvailabilityRetry(true); if ((error as { status?: number }).status === 401 || (error as { status?: number }).status === 404) setAuthRetry(true) } }
  }
  async function loadSocial() {
    if (currentFlow && !signedIn) return
    try {
      const res = await fetch('/api/recreate/social', { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setSocial(Object.fromEntries(data.items.map((i: Social & { id: string }) => [i.id, { count: i.count, liked: i.liked }])))
    } catch { setMessage('Likes are unavailable. No counts are being estimated.') }
  }
  useEffect(() => {
    void loadQuotes(); void loadSocial()
    const refresh = () => void loadQuotes()
    if (signedIn) window.addEventListener('creditsChanged', refresh)
    return () => { quoteRevision.current++; window.removeEventListener('creditsChanged', refresh) }
  }, [currentFlow, signedIn])
  useEffect(() => {
    const dialog = dialogRef.current
    if (expanded || report) { if (dialog && !dialog.open) dialog.showModal() }
    else dialog?.close()
  }, [expanded, report])
  useEffect(() => {
    if (!clip || (!['pending', 'processing'].includes(clip.status) && !(currentFlow && clip.needs_status)) || (currentFlow && statusPaused)) return
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const statusUrl = `/api/recreate/status?id=${encodeURIComponent(clip.id)}`
        const result = currentFlow ? await flowJson(statusUrl, { cache: 'no-store' }) : null
        const res = result?.response ?? await fetch(statusUrl, { cache: 'no-store' })
        const data = result?.data ?? await res.json()
        if (!res.ok) throw new Error(data.error)
        if (currentFlow && (!data.clip || data.clip.id !== clip.id || !['pending', 'processing', 'done', 'failed'].includes(data.clip.status) || (data.clip.status === 'done' && typeof data.clip.video_url !== 'string') || (data.clip.status === 'failed' && typeof data.clip.credits_refunded !== 'number'))) throw new Error('Status details unavailable.')
        if (!cancelled) { setClip(data.clip); if (['done', 'failed'].includes(data.clip.status)) void loadQuotes() }
      } catch { if (!cancelled) { setMessage('Status unavailable. Retry the status check; your clip will not be generated again.'); if (currentFlow) setStatusPaused(true); else setClip({ ...clip }) } }
    }, 6000)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [clip, currentFlow, statusPaused])
  function choose(f: RecreateFormat) {
    if (!canEdit) return
    if (busy || photoLock.current || (clip && ['pending', 'processing'].includes(clip.status))) return
    if (f.id === selected?.id) { onClipSelect?.(); return }
    if (currentFlow && photos.some(Boolean) && !window.confirm('Changing the template clears these photos. Continue?')) return
    setSelected(f); setPrompt(f.prompt); setPhotos([]); setClip(null); setSimulation(null); setMessage(''); requestKey.current = null
    handoffApproved.current = false
    setPhotoErrors([]); setDragging(null); setDetailsOpen(false); setCreateError(false)
    if (currentFlow) { attempt.current = null; activeDraft.current = undefined; setAuthRetry(false) }
    for (const photo of photos) if (photo) URL.revokeObjectURL(photo.url)
    window.history.replaceState(null, '', `${currentFlow ? flowBasePath : '/recreate'}/${f.id}`)
    if (currentFlow) window.requestAnimationFrame(() => document.querySelector('.rc-current-flow .rc-panel')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }))
    if (!currentFlow && window.matchMedia('(max-width: 640px)').matches) window.requestAnimationFrame(() => document.querySelector('.rc-reference')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    onClipSelect?.()
  }
  // KINEO-CLIP-RECREATE-JUNTOS-1511 — só na tela que junta Clip e Recreate: volta ao Clip (nenhum modelo escolhido). As MESMAS travas e a MESMA
  // limpeza do choose(), sem rede: nada é enviado, gerado nem cobrado. false = não soltou (pedido correndo, foto preparando ou a pessoa cancelou).
  function soltar(url: string): boolean {
    if (!selected) return true
    if (!canEdit || busy || photoLock.current || (clip && ['pending', 'processing'].includes(clip.status))) return false
    if (currentFlow && photos.some(Boolean) && !window.confirm('Going back to Clip clears these photos. Continue?')) return false
    setSelected(null); setPrompt(''); setPhotos([]); setClip(null); setSimulation(null); setMessage(''); requestKey.current = null
    handoffApproved.current = false
    setPhotoErrors([]); setDragging(null); setDetailsOpen(false); setCreateError(false)
    if (currentFlow) { attempt.current = null; activeDraft.current = undefined; setAuthRetry(false) }
    for (const photo of photos) if (photo) URL.revokeObjectURL(photo.url)
    window.history.replaceState(null, '', url)
    return true
  }
  function removePhoto(index: number) {
    if (!canEdit) return
    if (busy || photoLock.current) return
    photoTask.current++
    handoffApproved.current = false
    const photo = photos[index]
    if (photo) URL.revokeObjectURL(photo.url)
    setPhotos(previous => previous.map((p, i) => i === index ? null : p)); requestKey.current = null
    setPhotoErrors(previous => previous.map((error, i) => i === index ? '' : error))
  }
  function pickPhoto(index: number) {
    if (!canEdit) return
    if (busy || photoLock.current) return
    photoSlot.current = index
    fileRef.current?.click()
  }
  async function addPhoto(file: File | undefined, index: number) {
    if (!canEdit || !selected || !file || photoLock.current || busy || index < 0 || index >= photoSlots) return
    photoLock.current = true
    handoffApproved.current = false
    const task = ++photoTask.current
    photoSlot.current = index
    setPhotoBusy(true); setPhotoErrors(previous => previous.map((error, i) => i === index ? '' : error)); setDragging(null)
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024) throw new Error('Choose a JPG, PNG or WebP photo up to 8 MB.')
      const normalized = await compressPhoto(file, true)
      const prepared = await prepareTemplatePhoto(normalized, selected, index >= requiredPhotoSlots)
      if (task !== photoTask.current) return
      if (!prepared) throw new Error('Could not crop your face. Try a clear selfie.')
      const notices = identityPhotoLimit ? await import('@/lib/recreate/facePhotoQuality').then(async module => {
        const flags = await module.inspectRecreateFacePhoto(normalized).catch(() => ['face-unconfirmed'] as const)
        return flags.map(flag => module.FACE_PHOTO_NOTICE[flag])
      }).catch(() => ['Could not check the face size. Use a clear, close photo.']) : undefined
      if (task !== photoTask.current) return
      const previous = photosRef.current[index]
      if (previous) URL.revokeObjectURL(previous.url)
      const photo = { file: prepared, url: URL.createObjectURL(prepared), notices }
      setPhotos(previous => Array.from({ length: photoSlots }, (_, slot) => slot === index ? photo : previous[slot] ?? null)); requestKey.current = null
    } catch (error) { if (task === photoTask.current) setPhotoErrors(previous => Array.from({ length: photoSlots }, (_, slot) => slot === index ? error instanceof Error ? error.message : 'Could not read your photo.' : previous[slot] ?? '')) }
    finally { photoLock.current = false; if (task === photoTask.current) setPhotoBusy(false) }
  }
  const uploaded = useRef(new WeakMap<File, string>())
  async function upload(file: File): Promise<string> {
    const cached = uploaded.current.get(file)
    if (cached) return cached
    const form = new FormData(); form.set('file', file); form.set('purpose', 'animate'); form.set('rights', 'true')
    const result = currentFlow ? await flowJson('/api/avatar/upload', { method: 'POST', body: form }, FLOW_POST_MS) : null
    const res = result?.response ?? await fetch('/api/avatar/upload', { method: 'POST', body: form })
    const data = result?.data ?? await res.json()
    if (!res.ok || typeof data.url !== 'string') throw Object.assign(new Error(data.error ?? 'Photo upload failed.'), { status: res.status })
    uploaded.current.set(file, data.url)
    return data.url
  }
  const pairCache = useRef<{ a: File; b: File; file: File } | null>(null)
  async function goToSignup() {
    if (!selected) return
    if (uncertain && attempt.current) {
      handoffApproved.current = true
      window.location.assign(publicEditorSignup(`${flowBasePath}/${selected.id}`, new URLSearchParams({ volta: '1' })))
      return
    }
    const files = photos.filter((photo): photo is Photo => photo !== null).map(photo => photo.file)
    const ref = await saveRecreateFlowDraft(selected.id, files, prompt, requestKey.current ?? undefined, accountKey, identityPhotoLimit)
    if (!flowAlive.current) return
    if (!ref) setWithoutSave(true)
    if (!ref) throw new Error(UNSAVED_MESSAGE)
    activeDraft.current = ref
    handoffApproved.current = true
    window.location.assign(publicEditorSignup(`${flowBasePath}/${selected.id}`, new URLSearchParams({ draft: ref, volta: '1' })))
  }
  /** Explicit choice only: the photos stay on this page until the person leaves; nothing is uploaded or generated. */
  function continueWithoutSaving() {
    if (!selected || flowBusy.current || busy) return
    handoffApproved.current = true
    window.location.assign(publicEditorSignup(`${flowBasePath}/${selected.id}`, new URLSearchParams({ volta: '1' })))
  }
  async function generateCurrentFlow() {
    if (!selected || flowBusy.current || photoLock.current || restoring || (clip && ['pending', 'processing'].includes(clip.status))) return
    if (previewLocked) { setMessage(PREVIEW_LOCKED_MESSAGE); return }
    if (signedIn && !accountKey) { setMessage('Could not verify your account. Sign in again before generating.'); setAuthRetry(true); return }
    if (uncertain && !attempt.current) { setMessage('Check Library for the earlier request before starting another.'); return }
    const currentQuote = quotes.find(q => q.id === selected.id)
    const readyPhotos = photos.filter((photo): photo is Photo => photo !== null)
    if (!uncertain && (!flowQuoteReady || !currentQuote?.available || currentQuote.credits === null || !photosDone)) return
    const retrying = uncertain && attempt.current !== null
    flowBusy.current = true; setBusy(true); setMessage(''); setCreateError(false)
    try {
      if (!requestKey.current) requestKey.current = `recreate-${crypto.randomUUID()}`
      if (!signedIn) { await goToSignup(); return }
      if (!uncertain && (currentQuote?.shortfall ?? 0) > 0) throw new Error(`You need ${currentQuote!.shortfall} more credits.`)
      let sent = attempt.current
      if (!sent) {
        setUploading(true)
        const payload: Record<string, unknown> = { format: selected.id, mode: 'swap', seconds: selected.seconds, prompt, consent, simulate: false }
        if (sendsPhotos(selected.type)) payload.photos = await Promise.all(readyPhotos.map(photo => upload(photo.file))) // KINEO-RECREATE-MOVIMENTO-1411 — era: selected.type === 'swap'
        else {
          let file = readyPhotos[0].file
          if (selected.photoSlots === 2) {
            const [a, b] = readyPhotos.map(photo => photo.file)
            if (pairCache.current?.a !== a || pairCache.current?.b !== b) pairCache.current = { a, b, file: await composePairPhoto(a, b) }
            file = pairCache.current.file
          }
          payload.image_url = await upload(file)
        }
        sent = { key: requestKey.current, model: selected.id, payload }
        attempt.current = sent
      }
      if (!flowAlive.current) return
      setUploading(false)
      if (accountKey) {
        try {
          const storageKey = attemptStorage(accountKey, sent.model), snapshot = JSON.stringify({ ...sent, account: accountKey, at: Date.now() })
          sessionStorage.setItem(storageKey, snapshot)
          if (sessionStorage.getItem(storageKey) !== snapshot) throw new Error('Snapshot not saved.')
        } catch {
          if (!retrying) { clearAttempt(sent.model); requestKey.current = null }
          throw Object.assign(new Error('Could not save this request for safe retry. Keep this page open and try again, or check Library.'), { uncertain: retrying })
        }
      }
      let response: Response
      let data: Record<string, any>
      try {
        const result = await flowJson('/api/recreate', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': sent.key }, body: JSON.stringify(sent.payload) }, FLOW_POST_MS)
        response = result.response; data = result.data
      } catch { throw Object.assign(new Error('Could not confirm whether this request started. Retry the same request or check Library.'), { uncertain: true }) }
      if (!response.ok) {
        const knownRefusal = ['storage', 'moderation_unavailable', 'moderation_unprocessable', 'provider_rejected', 'provider_failed', 'engine_refused', 'not_swapped', 'swap_unchanged'].includes(data.code)
        // Current access/price checks precede replay lookup. No error here can
        // disprove that an earlier, unconfirmed dispatch already created a clip.
        const ambiguous = retrying || data.code === 'idempotency_conflict' || data.code === 'submit_ambiguous' || (response.status >= 500 && !knownRefusal)
        if (!ambiguous) { clearAttempt(sent.model); requestKey.current = null; setUncertain(false); if (data.code === 'credits') void loadQuotes() }
        throw Object.assign(new Error(typeof data.error === 'string' ? data.error : 'Could not start. Check your photos and try again.'), { status: response.status, uncertain: ambiguous })
      }
      if (!data.clip || typeof data.clip.id !== 'string' || !['pending', 'processing', 'done', 'failed'].includes(data.clip.status)) throw Object.assign(new Error('Could not confirm this request. Retry it unchanged or check Library.'), { uncertain: true })
      const needsStatus = (data.clip.status === 'done' && typeof data.clip.video_url !== 'string') || (data.clip.status === 'failed' && typeof data.clip.credits_refunded !== 'number')
      clearAttempt(sent.model); setUncertain(false); setStatusPaused(false); setClip(needsStatus ? { ...data.clip, needs_status: true } : data.clip)
      if (activeDraft.current) { const ref = activeDraft.current; activeDraft.current = undefined; void clearRecreateFlowDraft(ref).catch(() => {}) }
      void loadQuotes()
    } catch (error) {
      if (!flowAlive.current) return
      const failure = error as Error & { status?: number; uncertain?: boolean }
      setCreateError(true); setMessage(failure.message || 'This step could not finish. Please try again.')
      if (retrying && (failure.status === 401 || failure.status === 404)) {
        setUncertain(true); setAuthRetry(true)
        setMessage('This option is unavailable or your session has expired. Your earlier request is unchanged. Sign in again or check Library.')
        if (failure.status === 401) {
          try { await goToSignup() } catch (saved) { if (flowAlive.current) setMessage(saved instanceof Error ? saved.message : 'Keep this page open and sign in again.') }
        }
      }
      else if (failure.uncertain) setUncertain(true)
      else if (failure.status === 404) { setAuthRetry(true); setMessage('This option is unavailable or your session has expired. Your photos are still here.') }
      else if (failure.status === 401) {
        try { await goToSignup() } catch (saved) { if (flowAlive.current) setMessage(saved instanceof Error ? saved.message : 'Keep this page open. Your photos could not be saved.') }
      }
    } finally { flowBusy.current = false; if (flowAlive.current) { setBusy(false); setUploading(false) } }
  }
  async function generate(simulate: boolean) {
    if (currentFlow && !simulate) { await generateCurrentFlow(); return }
    if (!selected || busy || (simulate && !internalTools)) return
    setBusy(true); setMessage(''); setSimulation(null); setCreateError(false)
    try {
      let payload: Record<string, unknown> = { format: selected.id, mode: 'swap', seconds: selected.seconds, prompt, consent, simulate }
      if (!simulate) {
        const readyPhotos = photos.filter((p): p is Photo => p !== null)
        const currentQuote = quotes.find(q => q.id === selected.id)
        if (!currentQuote?.available || currentQuote.credits === null) throw new Error('Check availability before generating.')
        if (currentQuote.shortfall > 0) throw new Error(`You need ${currentQuote.shortfall} more credits.`)
        if (!consent || readyPhotos.length !== selected.photoSlots) throw new Error('Add the required photos and confirm permission first.')
        if (sendsPhotos(selected.type)) payload.photos = await Promise.all(readyPhotos.map(p => upload(p.file))) // KINEO-RECREATE-MOVIMENTO-1411 — era: selected.type === 'swap'
        else {
          let file = readyPhotos[0].file
          if (selected.photoSlots === 2) {
            const [a, b] = readyPhotos.map(p => p.file)
            if (pairCache.current?.a !== a || pairCache.current?.b !== b) pairCache.current = { a, b, file: await composePairPhoto(a, b) }
            file = pairCache.current.file
          }
          payload.image_url = await upload(file)
        }
      }
      if (!requestKey.current) requestKey.current = `recreate-${crypto.randomUUID()}`
      const res = await fetch('/api/recreate', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': requestKey.current }, body: JSON.stringify(payload) })
      const data = await res.json()
      if (!res.ok) {
        if (data.code === 'credits') {
          if (typeof data.shortfall === 'number' && data.shortfall > 0) setQuotes(previous => previous.map(q => q.id === selected.id ? { ...q, shortfall: data.shortfall } : q))
          await loadQuotes()
        }
        throw new Error(data.error ?? 'Could not start. Please retry.')
      }
      if (simulate) setSimulation(data)
      else { setClip(data.clip); void loadQuotes() }
    } catch (error) { setCreateError(true); setMessage(error instanceof Error ? error.message : 'Could not confirm. Retry this request before changing the form.') }
    finally { setBusy(false) }
  }
  async function like(f: RecreateFormat) {
    if (!social[f.id] || socialBusy) return
    setSocialBusy(true)
    try {
      const res = await fetch('/api/recreate/social', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ format: f.id, action: 'like', liked: !social[f.id].liked }) })
      if (!res.ok) throw new Error()
      await loadSocial()
    } catch { setMessage('Your like was not saved. Please retry.') }
    finally { setSocialBusy(false) }
  }
  async function sendReport() {
    if (!report || (currentFlow && !signedIn)) return
    setSocialBusy(true)
    try {
      const res = await fetch('/api/recreate/social', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ format: report.id, action: 'report', reason }) })
      if (!res.ok) throw new Error()
      setReport(null); setMessage('Report saved. Thank you.')
    } catch { setMessage('Report was not saved. Please retry.') }
    finally { setSocialBusy(false) }
  }
  const quote = selected ? quotes.find(q => q.id === selected.id) : null
  const active = !!clip && (['pending', 'processing'].includes(clip.status) || (currentFlow && clip.needs_status === true))
  // KINEO-CAMINHOS-DO-VIDEO-1311 — no celular o resultado nascia no fim do painel, atrás do botão fixo: quando fica pronto (ou falha), a tela rola até ele.
  const fimDoClipe = clip && ['done', 'failed'].includes(clip.status) ? clip.status : null
  useEffect(() => { if (!currentFlow && fimDoClipe) document.querySelector('.rc-result')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, [fimDoClipe, currentFlow])
  // KINEO-TELA-RECREATE-1611 [dono 16/11 23:00: "normalmente aqui tem que ser o pop-up de crédito. Inclusive, eu não estou vendo ele"] — logado e sem saldo
  // para este molde: o Generate fica clicável, diz quantos créditos faltam (o shortfall do servidor) e abre o MESMO pop-up das outras telas de criação
  // (TopupOuRecargaModal: assinante pago → a barra da recarga dele; conta grátis ou leitura que falhou → "You're out of credits" com os planos). Nenhum
  // preço aqui (o pop-up lê lib/checkoutPricing), nenhum pedido ao /api/recreate, nenhum débito. Medida: buy_credits_entry_opened, superfície recreate_generate.
  const faltam = signedIn && !uncertain && !active && !busy && quote?.available && quote.credits !== null && quote.shortfall > 0 ? quote.shortfall : 0
  function abrirCompra() {
    if (!selected || !quote || faltam <= 0) return
    void trackEvent(BUY_CREDITS_OPENED_EVENT, { surface: 'recreate_generate', format: selected.id, credits: quote.credits, shortfall: faltam })
    setCompraAberta(true)
  }
  const botaoDeCompra = faltam > 0 && quote ? <button className="rc-generate" data-recreate-buy-credits="" aria-describedby="rc-generate-reason" onClick={abrirCompra}>{`Get ${faltam} more credits`}<span>✦ {quote.credits}</span></button> : null
  const compra = compraAberta ? <TopupOuRecargaModal surface="recreate_generate" shortfall={faltam} onClose={() => setCompraAberta(false)} /> : null
  const editingDisabled = busy || photoBusy || active || (currentFlow && (restoring || uncertain))
  const photoIssue = photoErrors.slice(0, requiredPhotoSlots).some(Boolean)
  const photosDone = photosReady && consent && !photoIssue
  type StepState = 'todo' | 'active' | 'done' | 'error'
  const states: StepState[] = [photoIssue ? 'error' : photosDone ? 'done' : 'active', photosDone ? detailsOpen ? 'active' : 'done' : 'todo', createError || clip?.status === 'failed' ? 'error' : clip?.status === 'done' ? 'done' : active || photosDone && !detailsOpen ? 'active' : 'todo']
  const stateLabel = (state: StepState) => ({ todo: 'To do', active: 'Active', done: 'Done', error: 'Needs attention' })[state]
  const marker = (step: number) => <span className="rc-step-number" aria-hidden="true">{states[step - 1] === 'done' ? '✓' : states[step - 1] === 'error' ? '!' : step}</span>
  // KINEO-INVASOR-DE-CAMPO-1511 [CEO 15/11, item 7] — a espera REAL do molde (esperaMinutos, campo de vitrine vindo do servidor: o de vários trechos leva 10 a 15 min); sem ele, a frase de sempre.
  const espera = selected?.esperaMinutos && selected.esperaMinutos[0] > 0 && selected.esperaMinutos[1] >= selected.esperaMinutos[0] ? `about ${selected.esperaMinutos[0]} to ${selected.esperaMinutos[1]} minutes` : 'about 3 minutes'
  const blocker = busy || photoBusy ? 'Preparing your photos…' : active ? `Creating your version: ${espera}. You can leave this page; it will be in Library.` : !quote ? 'Checking availability…' : !quote.available || quote.credits === null ? 'This option is currently unavailable.' : quote.shortfall > 0 ? `You need ${quote.shortfall} more credits.` : photoIssue ? 'Replace the highlighted photo.' : !photosReady ? selected?.photoSlots === 2 ? 'Add both photos to continue.' : 'Add your photo to continue.' : !consent ? 'Confirm photo permission to continue.' : 'Ready when you are.'
  const queuePosition = clip?.queued === true && Number.isInteger(clip.queue_position) && (clip.queue_position ?? 0) > 0 ? clip.queue_position : null
  const flowState = uncertain ? 'Request not confirmed' : busy ? signedIn ? uploading ? 'Uploading your photos…' : 'Sending your request…' : 'Saving your photos…' : clip?.needs_status ? 'Checking your version…' : clip?.status === 'done' ? 'Your version is ready' : clip?.status === 'failed' ? 'This version could not be completed' : clip?.queued ? queuePosition === null ? 'In line' : `In line · position ${queuePosition}` : active && clip?.stage === 'scene' ? 'Preparing your scene' : active && clip?.stage === 'motion' ? 'Animating' : active ? 'Creating your version' : '' // KINEO-RECREATE-MOVIMENTO-1411 — + as duas etapas do movimento
  // KINEO-RECREATE-MOVIMENTO-1411 — a falha do movimento traz a frase do servidor (que só diz "returned" com o estorno gravado).
  const flowFailure = (clip?.reason === 'not_you' || clip?.reason === 'engine_refused' || clip?.reason === 'scene_failed' || clip?.reason === 'scene_blocked' || clip?.reason === 'not_charged') && clip.message ? clip.message : clip?.credits_refunded ? clip.reason === 'not_swapped' ? NOT_SWAPPED_MESSAGE : 'Your credit refund was confirmed. Try another photo or template.' : 'Check Library for the final billing status before starting another.' // KINEO-NUNCA-COBRADO-TELA-1411 — + not_charged (a linha sem débito: a frase do servidor)
  function leaveFlow(event: { preventDefault(): void }) {
    if (currentFlow && photos.some(Boolean) && !clip && !window.confirm('Your photos are still on this page. Leave this version?')) event.preventDefault()
  }
  async function signInAgain() {
    if (flowBusy.current || busy) return
    flowBusy.current = true; setBusy(true)
    try { await goToSignup() } catch (error) { setMessage(error instanceof Error ? error.message : 'Keep this page open and try again.') }
    finally { flowBusy.current = false; if (flowAlive.current) setBusy(false) }
  }
  useEffect(() => {
    if (!currentFlow || (!photos.some(Boolean) && !uncertain) || clip) return
    const warn = (event: BeforeUnloadEvent) => { if (handoffApproved.current) return; event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [currentFlow, photos, uncertain, clip])
  function showTemplates() {
    galleryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    galleryRef.current?.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true })
  }

  function editClipPrompt(value: string) {
    if (!canEdit || editingDisabled) return
    photoTask.current++
    handoffApproved.current = false
    setPrompt(value)
    requestKey.current = null
  }
  const clipSpec = selected && clipSpecs?.[selected.id]
  const referenceLabels = { swap: 'Reference video', motion: 'Reference video', effect: 'Effect preview' }
  const acceptsClipPrompt = { swap: true, motion: false, effect: false }
  function renderPhotoSlot(index: number) {
    const photo = photos[index]
    const side = index === 0 ? 'Left' : 'Right'
    const extra = index >= requiredPhotoSlots
    const label = extra ? `Angle ${index - requiredPhotoSlots + 1}` : extraPhotoSlots ? 'Front photo' : requiredPhotoSlots > 1 ? `${side} person` : 'Add your photo'
    const error = photoErrors[index]
    const noticeId = photo?.notices?.length ? `rc-photo-notice-${index}` : undefined
    const describedBy = [error ? `rc-photo-error-${index}` : undefined, noticeId].filter(Boolean).join(' ') || undefined
    return <div className="rc-photo-slot" data-identity-angle={extra ? '' : undefined} key={index}>
      <button className={`rc-upload ${photo ? 'rc-upload-filled' : ''} ${dragging === index ? 'rc-upload-dragging' : ''}`} disabled={editingDisabled} onClick={() => pickPhoto(index)} onPaste={currentFlow ? e => { const file = Array.from(e.clipboardData.items).find(item => item.kind === 'file')?.getAsFile(); if (file) { e.preventDefault(); if (!editingDisabled) void addPhoto(file, index) } } : undefined} onDragOver={e => { e.preventDefault(); if (!editingDisabled) { e.dataTransfer.dropEffect = 'copy'; setDragging(index) } }} onDragLeave={() => setDragging(null)} onDrop={e => { e.preventDefault(); setDragging(null); if (!editingDisabled) void addPhoto(e.dataTransfer.files[0], index) }} aria-invalid={!!error} aria-describedby={describedBy} aria-label={photo ? `Change photo ${index + 1}` : extra || extraPhotoSlots ? `Add ${label.toLowerCase()}` : requiredPhotoSlots > 1 ? `Add photo of person ${index + 1}` : 'Add your photo'}>
        {photo ? <img src={photo.url} alt={`Prepared photo ${index + 1}`} /> : <><span className="rc-upload-plus" aria-hidden="true">+</span><svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M12 18v-5a5 5 0 0 1 5-5h3m8 0h3a5 5 0 0 1 5 5v5M12 30v5a5 5 0 0 0 5 5h3m8 0h3a5 5 0 0 0 5-5v-5" /><circle cx="24" cy="21" r="7" /><path d="M15 34c1-7 17-7 18 0" /></svg></>}
        <span className="rc-upload-label"><strong>{photoBusy && photoSlot.current === index ? 'Preparing…' : photo && !extra ? 'Change photo' : label}</strong>{!extra && <small>{photo && requiredPhotoSlots === 2 ? `${side} in the video` : 'Choose photo'}</small>}</span>
      </button>
      {photo && <button className="rc-remove-photo" disabled={editingDisabled} aria-label={`Remove photo ${index + 1}`} onClick={() => removePhoto(index)}>×</button>}
      {error && <p className="rc-photo-error" id={`rc-photo-error-${index}`} role="alert">{error}</p>}
      {!extra && noticeId && <p className="cw-photo-notice" id={noticeId} role="status">{photo?.notices?.join(' ')}</p>}
    </div>
  }
  const formFields = selected ? <>
        <div className="rc-panel-intro"><span className="rc-eyebrow">Recreate</span>{createTabs || currentFlow ? <h1>Your version</h1> : <h1>Your version, step by step.</h1>}</div>
        {/* KINEO-TELA-RECREATE-1611 [dono 16/11 23:00: "aparece duas vezes slam dunk, change video, use your video, slam dunk, change… tá meio igual"] — UMA
            linha do vídeo-base (miniatura, nome, um "Change") e "Use your video" como ação secundária embaixo; ações com corpo de botão e ícone SVG (o iOS troca "↗" por emoji). */}
        {(currentFlow || createTabs) && <div className="ct-base-choice rc-base-row" data-base-row="">
          <img src={selectedMedia!.poster} alt="" width={44} height={50} />
          <div><small>{clipWorkspace ? referenceLabels[selected.type] : 'Base video'}</small><strong>{selected.title}</strong>{clipWorkspace && <small>{selected.seconds} s · {photoSummary}</small>}</div>
          <button type="button" className="rc-acao" onClick={showTemplates} disabled={editingDisabled} aria-label="Change base video">Change<Icone nome="trocar" /></button>
        </div>}
        {currentFlow && ownVideoVisible && !clipWorkspace && <Link className="rc-acao rc-acao-secundaria" href={`${flowBasePath}/your-video`} onClick={leaveFlow}><Icone nome="video" />Use your own video instead</Link>}
        <div className="rc-progress"><span>{states.includes('error') ? 'Check the highlighted step' : clip?.status === 'done' ? 'Your version is ready' : photosDone ? 'Your photos are ready' : 'Start with your photos'}</span><div role="progressbar" aria-label="Creation steps completed" aria-valuemin={0} aria-valuemax={3} aria-valuenow={states.filter(state => state === 'done').length}>{states.map((state, index) => <i key={index} className={`rc-progress-${state}`} />)}</div></div>
        <section className={`rc-step rc-step-${states[0]}`} data-step-state={states[0]} data-face-photo-guidance={identityPhotoLimit ? '' : undefined} aria-labelledby="rc-photo-heading">
          <div className="rc-step-heading">{marker(1)}<h2 id="rc-photo-heading">{selected.photoSlots > 1 ? 'Your photos' : 'Your photo'}</h2><span className="rc-step-status">{photosDone && photos[0] && <img src={photos[0].url} alt="" />}{stateLabel(states[0])}</span></div>
          <p className="rc-muted">{extraPhotoSlots > 0 ? 'Same person in every photo. Start with a front view in good light, without sunglasses.' : selected.photoSlots > 1 ? 'One photo for each person in the video.' : selected.swapSubject ? `Add a clear photo of your face. Only ${selected.swapSubject} in the video is replaced.` : 'Add a clear photo of your face.'}</p>
          {identityPhotoLimit === 1 && <p className="cw-photo-tip">Use good light, face the camera and keep sunglasses off.</p>}
          <div className={`rc-photos ${selected.photoSlots === 1 ? 'rc-photos-single' : ''}`} aria-busy={photoBusy}>
            {Array.from({ length: requiredPhotoSlots }, (_, index) => renderPhotoSlot(index))}
          </div>
          {extraPhotoSlots > 0 && <div className="cw-angles" aria-busy={photoBusy}>
            <p id="cw-angle-heading">Extra angles <span>Optional · Try a three-quarter view or side profile.</span></p>
            {photos.slice(requiredPhotoSlots).map((photo, index) => photo?.notices?.length ? <p className="cw-photo-notice" key={index} id={`rc-photo-notice-${requiredPhotoSlots + index}`} role="status"><strong>{`Angle ${index + 1}: `}</strong>{photo.notices.join(' ')}</p> : null)}
            <div className="cw-angle-slots" role="group" aria-labelledby="cw-angle-heading">
              {Array.from({ length: extraPhotoSlots }, (_, index) => renderPhotoSlot(requiredPhotoSlots + index))}
            </div>
          </div>}
          <input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a reference photo" onChange={e => { void addPhoto(e.target.files?.[0], photoSlot.current); e.target.value = '' }} />
          <p className="rc-photo-guide">{currentFlow ? 'Tap, drop or paste · JPG, PNG or WebP · Up to 8 MB' : <>{selected.type === 'swap' ? 'Check the face crop after adding each photo.' : 'One clear face per photo.'}<br />Drop a JPG, PNG or WebP · Up to 8 MB</>}</p>
          <p className="rc-consent">Only upload photos you have the right to use.</p>
        </section>
        {clipWorkspace ? <div className="cw-prompt">
          {acceptsClipPrompt[selected.type] && selected.prompt ? <>
            <label><span>Prompt</span><input type="checkbox" role="switch" checked={detailsOpen} onChange={event => setDetailsOpen(event.target.checked)} disabled={editingDisabled} /></label>
            {detailsOpen && <textarea autoComplete="off" aria-label="Prompt" maxLength={550} value={prompt} disabled={editingDisabled} onChange={event => editClipPrompt(event.target.value)} />}
          </> : <p>Prompt follows this template’s preset.</p>}
        </div> : <section className={`rc-step rc-step-${states[1]}`} data-step-state={states[1]} aria-label="Adjustments"><details className="rc-adjustments" key={selected.id} open={detailsOpen} onToggle={e => setDetailsOpen(e.currentTarget.open)}>
          <summary>{marker(2)}<span>{selected.type === 'effect' ? 'Effect preset' : selected.type === 'motion' ? 'Motion preset' : 'Face instructions'}</span><small>{stateLabel(states[1])} · {selected.type !== 'swap' ? 'Preset' : 'Optional'} <span aria-hidden="true">＋</span></small></summary>
          <div className="rc-detail-body"><label htmlFor="rc-prompt">Prompt</label><textarea id="rc-prompt" maxLength={550} value={prompt} readOnly={selected.type !== 'swap'} disabled={editingDisabled} onChange={e => { if (currentFlow && !canEdit) return; photoTask.current++; handoffApproved.current = false; setPrompt(e.target.value); requestKey.current = null }} />{selected.type === 'effect' && <p className="rc-muted">This effect uses its original preset.</p>}{selected.type === 'motion' && <p className="rc-muted">This template uses its original preset.</p>}</div>
        </details></section>}
        {clipSpec && <dl className="cw-spec"><div><dt>Model</dt><dd>{clipSpec.model}</dd></div><div><dt>Quality</dt><dd>{clipSpec.quality ?? 'Preset output'}</dd></div></dl>}
  </> : null
  // KINEO-CLIP-RECREATE-JUNTOS-1511 [dono 15/11: "juntar a aba de Clips com a aba de Recreate… no fundo é a mesma coisa"] — as peças desta tela, SEM
  // cópia, para a tela que junta Clip e Recreate (components/create/ClipRecreateJuntos.tsx) só reposicionar: o mesmo estado, os mesmos handlers, o
  // mesmo pedido. Sem `moldura`, o HTML é byte a byte o de antes (scripts/test-clip-recreate-juntos-1511.mjs).
  const aviso = message && <div className="rc-notice" role="status">{message} {currentFlow ? <>{uncertain && <Link href="/library">Library</Link>}{authRetry && <button type="button" disabled={busy} onClick={() => void signInAgain()}>Sign in again</button>}{availabilityRetry && <button type="button" disabled={busy} onClick={() => void loadQuotes()}>Retry availability</button>}{withoutSave && !uncertain && <button type="button" disabled={busy} onClick={continueWithoutSaving}>Continue without saving photos</button>}</> : <button onClick={() => { void loadQuotes(); void loadSocial() }}>Retry</button>}</div>
  const painel = selected && <>
        {currentFlow ? <div className="rc-flow-fields">{formFields}</div> : formFields}
        <section className={`rc-step rc-generate-area rc-step-${states[2]}`} data-step-state={states[2]} aria-labelledby="rc-create-heading">
          <div className="rc-step-heading">{marker(3)}<h2 id="rc-create-heading">Create your version</h2><span className="rc-step-status">{stateLabel(states[2])}</span></div>
          <div className="ct-action-dock">
            {/* KINEO-RECREATE-PRONTO-NA-CARA-1311 [dono 13/11 05:45, pelo celular: "o que não veio ainda foi meu vídeo… se uma pessoa estivesse tentando, não estaria
                conseguindo também"] — o vídeo ficava pronto no fim do painel, atrás deste botão fixo. Pronto = o botão vira o aviso e leva ao vídeo. */}
            {currentFlow ? <>
              {clip?.status === 'done' && clip.video_url ? <><a className="rc-generate" href={downloadHref(clip.video_url, downloadName, 'recreate')} onClick={onDownload}>Download ↓</a><p className="rc-next-note"><Link href="/library">Library</Link> · <button type="button" className="rc-outro" onClick={() => { setClip(null); requestKey.current = null }}>Make another</button></p></> : <>
                {botaoDeCompra ?? <button className="rc-generate" data-recreate-generate aria-describedby="rc-generate-reason" disabled={previewLocked || busy || photoBusy || active || restoring || (uncertain ? !attempt.current : !flowQuoteReady || !quote?.available || quote.credits === null || (signedIn && quote.shortfall > 0) || !photosDone)} onClick={() => void generate(false)}>{restoring ? 'Restoring…' : busy ? uploading ? 'Uploading…' : 'Preparing…' : active ? clip?.needs_status ? 'Checking…' : clip?.queued ? 'In line…' : 'Creating…' : uncertain ? 'Retry same request' : 'Generate'}{quote?.credits != null && <span data-flow-quote={signedIn ? 'confirmed' : 'estimated'}>{signedIn ? '' : 'Estimated '}✦ {quote.credits}</span>}</button>}
                <p className="rc-next-note" id="rc-generate-reason" role="status">{previewLocked && !active && !busy ? PREVIEW_LOCKED_MESSAGE : uncertain ? 'Keep this request unchanged, or check Library.' : restoring ? 'Restoring your saved photos…' : active || busy ? flowState : blocker}</p>
              </>}
            </> : clip?.status === 'done' && clip.video_url ? <>
              <button className="rc-generate" data-recreate-ready onClick={() => document.querySelector('.rc-result')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Your version is ready · Watch ↓</button>
              <p className="rc-next-note" role="status"><a href={downloadHref(clip.video_url, downloadName, 'recreate')} onClick={onDownload}>Download ↓</a> · <Link href="/library">Library</Link> · <button type="button" className="rc-outro" onClick={() => { setClip(null); requestKey.current = null }}>Make another</button></p>
            </> : <>
            {botaoDeCompra ?? <button className="rc-generate" data-recreate-generate aria-describedby="rc-generate-reason" disabled={editingDisabled || !quote?.available || quote.credits === null || quote.shortfall > 0 || !photosDone} onClick={() => void generate(false)}>{busy ? 'Preparing…' : active ? 'Creating…' : 'Generate'}{quote?.credits !== null && quote?.credits !== undefined && <span>✦ {quote.credits}</span>}</button>}
            <p className="rc-next-note" id="rc-generate-reason" role="status">{blocker}</p>
            </>}
          </div>
          {internalTools && <button className="rc-simulate" disabled={busy} onClick={() => void generate(true)}>Simulate · no generation</button>}
        </section>
        {simulation && <output className="rc-result"><strong>Simulation · no generation</strong><p>{simulation.format} · {simulation.seconds} s · {simulation.mode}</p><p>Up to {simulation.photos} photos. No upload, debit or render was made.</p></output>}
        {!currentFlow && clip && <div className="rc-result" aria-live="polite"><strong>{clip.status === 'done' ? 'Your version is ready' : clip.status === 'failed' ? 'Generation failed' : 'Creating your version'}</strong>{clip.status === 'done' && clip.video_url && <><RecreatePlayer src={clip.video_url} label="Your version" /><a href={downloadHref(clip.video_url, downloadName, 'recreate')} onClick={onDownload}>Download ↓</a></>}{clip.status === 'failed' && <p>{clip.reason === 'not_swapped' ? clip.credits_refunded ? NOT_SWAPPED_MESSAGE : "We couldn't put you in this video. Check your videos for the final billing status." : clip.credits_refunded ? 'Your credit refund was confirmed.' : 'Check your videos for the final billing status.'}</p>}<Link href="/library">Library</Link></div>}
  </>
  const palco = selected && <>
        <div className="rc-stage" data-recreate-flow-stage={currentFlow ? true : undefined}>{currentFlow && (flowState || clip) ? <div className="rc-flow-output" aria-live="polite" data-flow-status={uncertain ? 'unknown' : busy ? 'uploading' : clip?.queued ? 'queued' : clip?.status}>
          <h2>{flowState}</h2>{clip?.status === 'done' && clip.video_url ? <RecreatePlayer key={clip.id} src={clip.video_url} label="Your version" stage={{ kind: 'Your version', title: selected.title }} /> : <div className="rc-flow-status">{clip?.status === 'failed' ? <p>{flowFailure}</p> : uncertain ? <p>Keep this page open to retry the same request. If you leave, check Library before starting another.</p> : <>{active && clip?.stage === 'motion' && clip.scene_url && <img className="rc-flow-scene" src={clip.scene_url} alt="Your scene, being animated" />}<progress aria-label={flowState} /><p>{active ? 'Your version will also be in Library.' : 'Keep this page open.'}</p></>}</div>} {/* KINEO-RECREATE-MOVIMENTO-1411 — a imagem do passo 1 enquanto anima */}
          {clip?.status === 'done' && clip.audio === 'silent' && <p className="rc-muted">Silent video</p>}<Link href="/library">Library</Link>{statusPaused && <button type="button" className="rc-change" onClick={() => setStatusPaused(false)}>Refresh status</button>} {/* KINEO-RECREATE-MOVIMENTO-1411 — "Silent video" no pronto que saiu sem som */}
        </div> : <RecreatePlayer key={selected.id} src={selectedMedia!.video} poster={selectedMedia!.poster} preview label={`Base video: ${selected.title}`}
          stage={{ kind: 'Base video', title: selected.title,
            detail: `${selected.type === 'swap' ? 'Face swap' : selected.type === 'motion' ? 'Motion' : 'Photo effect'} · ${selected.seconds} s · ${photoSummary}`,
            action: !createTabs && <button className="rc-change" disabled={editingDisabled} onClick={showTemplates}>Change video ↗</button> }} />}</div>
  </>
  const cartao = (f: RecreateFormat, index: number) => <article key={f.id} className={`rc-card ${index % 4 === 1 ? 'rc-card-short' : ''} ${selected?.id === f.id ? 'rc-card-selected' : ''}`}>
          <ExampleCover src={mediaFor(f).video} poster={mediaFor(f).poster} label={polished ? `Recreate ${f.title}` : `Choose ${f.title}`} action={polished ? <span className="rc-cover-action" aria-hidden="true">{selected?.id === f.id ? 'Selected' : 'Recreate'}<Icone nome="seta" /></span> : undefined} disabled={editingDisabled} onSelect={() => choose(f)} foco={(clipSpecs && CLIP_COVER_FOCUS[f.id]) || FOCO_DA_CAPA[f.id]} />
          <div className="rc-card-top"><button disabled={currentFlow && !signedIn} onClick={() => { setReport(f); setExpanded(null) }} aria-label={`Report ${f.title}`}>⋯</button><button onClick={() => { setExpanded(f); setReport(null) }} aria-label={`Expand ${f.title}`}>⤢</button></div>
          <div className="rc-card-bottom"><h3>{f.title}</h3><div><button className={social[f.id]?.liked ? 'rc-liked' : ''} disabled={!social[f.id] || socialBusy} aria-label={`Like ${f.title}`} aria-pressed={social[f.id]?.liked ?? false} onClick={() => void like(f)}>♡{social[f.id]?.count > 0 ? ` ${social[f.id].count}` : ''}</button>{!polished && <button className="rc-template-action" disabled={editingDisabled} onClick={() => choose(f)} aria-label={`Use ${f.title}`}>{selected?.id === f.id ? 'Selected ✓' : <>Recreate<Icone nome="seta" /></>}</button>}</div></div>
        </article>
  const galeria = <>
        <div className="rc-gallery-heading">{selected ? <><h2 tabIndex={-1}>Video templates</h2><p>Choose a different starting point.</p></> : <><span className="rc-eyebrow">RECREATE</span><h1 tabIndex={-1}>{polished ? 'Make the clip yours' : 'Video templates'}</h1><p>{polished ? 'Pick a template and add your photo.' : 'Choose a Kineo format. Make it yours.'}</p></>}{currentFlow && ownVideoVisible && <Link className="rc-flow-own" href={`${flowBasePath}/your-video`} onClick={leaveFlow}><Icone nome="video" />Use your video</Link>}</div>
        <div className="rc-grid">{recreateAutumnTemplatesLast(gradeSemParecidosJuntos(catalog)).map(cartao)}</div>
  </>
  const dialogo = <>
    {compra /* KINEO-TELA-RECREATE-1611 — o pop-up de compra na raiz da tela (dentro do painel, o position:fixed ficava preso ao painel) */}
    <dialog ref={dialogRef} className="rc-dialog" onCancel={() => { setExpanded(null); setReport(null) }} onClick={e => { if (e.target === e.currentTarget) { setExpanded(null); setReport(null) } }}>
      <button className="rc-close" autoFocus aria-label="Close" onClick={() => { setExpanded(null); setReport(null) }}>×</button>
      {expanded && <><h2>{expanded.title}</h2><RecreatePlayer key={expanded.id} src={mediaFor(expanded).video} poster={mediaFor(expanded).poster} preview label={expanded.title} />{!polished && <button onClick={() => { choose(expanded); setExpanded(null) }}>Recreate ↗</button>}</>}
      {report && <><h2>Report {report.title}</h2><label>Reason<select value={reason} onChange={e => setReason(e.target.value)}><option value="rights">Rights or consent</option><option value="unsafe">Unsafe content</option><option value="other">Other</option></select></label><button disabled={socialBusy} onClick={() => void sendReport()}>Send report</button></>}
    </dialog>
  </>
  if (moldura) return moldura({ selecionado: selected, catalogo: catalog, midia: mediaFor, escolher: choose, soltar, ocupado: editingDisabled, sair: leaveFlow, aviso, painel, palco, galeria, galeriaRef: galleryRef, dialogo, ...(clipWorkspace ? { cartao, curtidas: Object.fromEntries(Object.entries(social).map(([id, item]) => [id, item.count])) } : {}) })
  return <main className={`recreate${currentFlow ? ' rc-current-flow' : ''}`} data-recreate-current-flow={currentFlow ? true : undefined} data-recreate-showcase={polished || undefined} aria-busy={currentFlow ? busy || restoring : undefined}>
    {currentFlow && flowBasePath === '/recreate' && !selected && !createTabs
      ? <PublicSiteHeader signedIn={signedIn} currentPath="/recreate" signupHref="/signup?redirect=%2Frecreate" />
      : <header className={createTabs ? 'rc-nav ct-nav' : 'rc-nav'}><Link href="/" className="rc-brand" onClick={currentFlow ? leaveFlow : undefined}><KineoBrandIcon size={28} /><span>Kineo</span></Link>{createTabs ? <CreateTabs active="recreate" {...(currentFlow ? { recreateHref: flowBasePath } : {})} signedIn={signedIn} /> : <Link href={currentFlow ? flowBasePath : '/recreate'} onClick={e => { if (editingDisabled) e.preventDefault(); else if (currentFlow) leaveFlow(e) }}>Recreate</Link>}{createTabs && signedIn ? <CreateNavConta /> : <SiteSettingsMenu signedIn={signedIn} />}</header>}
    {aviso}
    <div className={`rc-workspace ${selected ? '' : 'rc-library-only'}`}>
      {selected && <aside className="rc-panel" aria-label="Create your version">{painel}</aside>}
      {selected && <section className="rc-reference" aria-label="Base video">{palco}</section>}
      <section className="rc-gallery" ref={galleryRef} aria-label="Video templates">{galeria}</section>
    </div>
    {dialogo}
  </main>
}
