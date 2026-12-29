'use client'

import { useTextoPublico } from '@/lib/create/useTextoPublico'

// KINEO-IMAGES-2026-08-17 — [STAGE] Kineo Images: a aba de imagens estilo
// Higgsfield, vestida com o Studio Kit. Multi-motor (FLUX Schnell/Dev +
// Recraft V3 pra texto perfeito), aspecto, geracao em grade com Download e
// Upscale 2x por imagem. Aprovado pra stage; sobe pra prod no ok do fundador.
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
import { isOwnReferencePath } from '@/lib/imageReference'
import { useCreditReturn } from '@/lib/create/useCreditReturn'
import { useEffect, useRef, useState } from 'react'
import { STUDIO_KIT_CSS } from '@/components/studioKit'
import { PremiereResult, PremiereStage, usePremiereBeacon } from '@/components/premiere/Premiere' // KINEO-ESTREIA-3110
import BuyCreditsLink from '@/components/billing/BuyCreditsEntry'
import OutOfCreditsPlansModal from '@/components/OutOfCreditsPlansModal'
// KINEO-FLUXO-NOVO-2026-09-25 — mede o clique em "Turn into video" (imagem → Animate).
import { trackEvent, trackClosedEvent } from '@/lib/analytics'
import { visitPage } from '@/lib/visitPage'
import ControlIcon from '@/components/ControlIcon'
import ImageResultPreview from '@/components/ImageResultPreview'
import MobileCreationShortcut from '@/components/MobileCreationShortcut'
import { ProductRow, ProductStage, ProductStageStyles, useProductStage, type StageItem } from '@/components/ProductStage' // KINEO-ABAS-PALCO-2026-10-01
import { editorBackRef, tagGuestEditor, validFilmDraftId } from '@/lib/create/publicEditor'
import { readMediaDraft, saveMediaDraft } from '@/lib/create/visitorMediaDraft'
import ImageCreationBox from '@/components/create/ImageCreationBox'
import { IMG_ENGINES, imageCreditCost, type ImgModelKey } from '@/lib/imageModels'
import { rotuloMotorImagemGravado } from '@/lib/nanoBanana3Imagem0912' // KINEO-NANO-BANANA-3-0912 — "Nano Banana 3" só quando ele foi o motor real
import { IMAGES_TELA_CSS, rotuloDoBotaoImagem } from '@/lib/images/telaImagens' // KINEO-IMAGES-TELA-0511
import { downloadHref } from '@/lib/downloadNosso' // KINEO-DOWNLOAD-NOSSO-1311 — baixar pelo nosso domínio, nunca o endereço do Supabase

type ImgSize = 'square_hd' | 'portrait_16_9' | 'landscape_16_9'

const SIZES: { key: ImgSize; label: string }[] = [
  { key: 'portrait_16_9', label: '▯ 9:16 · Vertical' },
  { key: 'square_hd', label: '□ 1:1 · Square' },
  { key: 'landscape_16_9', label: '▭ 16:9 · Wide' },
]

type Item = { id?: string | null; url: string; model: ImgModelKey | string; upscaled?: string | null; upscaling?: boolean }

// KINEO-ESTREIA-3110 — a sala/estreia usa o formato que a pessoa pediu (o cartão nasce no tamanho certo) e uma largura
// máxima por formato: um 9:16 sozinho ocupando a largura toda viraria uma parede.
const PREMIERE_RATIO: Record<ImgSize, string> = { portrait_16_9: '9 / 16', square_hd: '1 / 1', landscape_16_9: '16 / 9' }
const PREMIERE_WIDTH: Record<ImgSize, number> = { portrait_16_9: 380, square_hd: 520, landscape_16_9: 760 }

// KINEO-IMAGENS-FOTO-REFERENCIA-2026-09-29 — foto de referência no Nano Banana Pro (pedido do fundador: "meu amigo
// lutando na guerra de Troia como Aquiles", com o rosto do amigo). A foto sobe para a pasta da conta (/api/images/
// reference, moderada antes de ser guardada) e volta só o CAMINHO; ao gerar, o servidor assina a URL e usa o endpoint
// /edit do fal. A miniatura é local (object URL): a tela não pede a foto de volta ao servidor.
type RefPhoto = { key: string; path: string | null; preview: string; uploading: boolean; file?: File }
const REF_MODEL: ImgModelKey = 'nanobanana'
const REF_MAX = 3
const REF_MAX_BYTES = 10 * 1024 * 1024
const REF_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// A Vercel corta corpo acima de ~4,5 MB: reduz para ≤ 2048 px em JPEG antes de enviar (rosto sobra; o motor sai a 1K).
// Se o navegador não conseguir decodificar, manda o arquivo como veio e o servidor decide.
async function shrinkPhoto(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height))
    const w = Math.max(1, Math.round(bmp.width * scale))
    const h = Math.max(1, Math.round(bmp.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('no canvas')
    ctx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    if (blob) return blob
  } catch {}
  return file
}

/** KINEO-ABAS-PALCO-2026-10-01 — imagens da casa feitas no Nano Banana Pro (conta do fundador, 30/09). */
const HOUSE_IMAGES = [
  { title: 'Perfume campaign shot', badge: 'Nano Banana Pro', video: '/previews/promo-images-1.mp4', poster: '/posters/promo-images-1.webp' },
  { title: 'Astronaut in a sunflower field', badge: 'Nano Banana Pro', video: '/previews/promo-images-2.mp4', poster: '/posters/promo-images-2.webp' },
  { title: 'Lighthouse in the storm', badge: 'Nano Banana Pro', video: '/previews/promo-images-3.mp4', poster: '/posters/promo-images-3.webp' },
] satisfies StageItem[]
const HOUSE_ROW = [
  { title: 'Perfume campaign shot', image: '/posters/promo-images-1.webp' },
  { title: 'Astronaut in a sunflower field', image: '/posters/promo-images-2.webp' },
  { title: 'Lighthouse in the storm', image: '/posters/promo-images-3.webp' },
  { title: 'Empty floor → coffee shop', image: '/posters/spaces-demo-1-depois.webp' },
  { title: 'Empty floor → sneaker store', image: '/posters/spaces-demo-2-depois.webp' },
  { title: 'Empty floor → coworking', image: '/posters/spaces-demo-3-depois.webp' },
]

export default function ImagesClient({ publicEditor = false, visitor = false, restoring = false }: { publicEditor?: boolean; visitor?: boolean; restoring?: boolean } = {}) {
  const [loadingDraft, setLoadingDraft] = useState(restoring)
  const requestPending = useRef(false)
  const [example, setExample] = useState(0)
  const ui = useUiCopy()
  const [model, setModel] = useState<ImgModelKey>('dev')
  const [sample, setSample] = useState<{ src: string; name: string } | null>(null)
  const [size, setSize] = useState<ImgSize>('portrait_16_9')
  // A return with files owns its prompt. The anonymous text-only entry can
  // survive a reload before the person chooses to save files or sign in.
  const plainEntry = publicEditor && visitor && !restoring
  const publicText = useTextoPublico(plainEntry ? 'image-prompt' : '')
  const editorText = useState('')
  const [prompt, setPrompt] = plainEntry ? publicText : editorText
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [needsSignIn, setNeedsSignIn] = useState(false)
  const [needsCredits, setNeedsCredits] = useState(false)
  const [showPlans, setShowPlans] = useState(false)
  const [plan, setPlan] = useState<string>('free')
  const [balance, setBalance] = useState<number | null>(null)
  const [madeThisSession, setMadeThisSession] = useState(0)
  const [items, setItems] = useState<Item[]>([])
  const [refs, setRefs] = useState<RefPhoto[]>([])
  const [refConsent, setRefConsent] = useState(false)
  // KINEO-SPRINT-UI-5-2026-08-29 — falha de leitura da galeria NAO pode se
  // disfarcar de galeria vazia (mesma mascara do incidente JWT-skew).
  const [galleryFailed, setGalleryFailed] = useState(false)
  // KINEO-SPRINT-UI7-2026-08-30 — primeiro carregamento sem salto: a estante
  // "My Images" nao existia ate o fetch voltar e POPava na tela. Agora o
  // load mostra a FORMA da grade (shimmer), igual library/my-videos.
  const [galleryLoading, setGalleryLoading] = useState(true)
  // KINEO-ESTREIA-3110 — a espera vira a estreia: o pedido em voo (prompt/formato/motor congelados no clique) e, quando
  // volta, a URL da imagem nova. Só tela — o POST, a cobrança e a grade "My Images" seguem iguais.
  const [premiere, setPremiere] = useState<{ prompt: string; size: ImgSize; engine: string; url: string | null } | null>(null)
  const promptRef = useRef<HTMLTextAreaElement | null>(null)
  const premiereRef = useRef<HTMLDivElement | null>(null)

  // KINEO-IMAGES-PROD-2026-08-17 — o mega-menu Image aponta motores pra ca
  // (?engine=), igual ao padrao do Studio: chegada ja cai com o motor certo.
  useEffect(() => {
    const e = new URLSearchParams(window.location.search).get('engine')
    if (e && IMG_ENGINES.some((x) => x.key === e)) setModel(e as ImgModelKey)
  }, [])

  // KINEO-IMAGES-STORE-2026-08-17 (fundador: "precisa ter o storage, obvio"):
  // as imagens agora persistem no nosso bucket + tabela `images` — a grade
  // virou "My Images" e sobrevive ao refresh.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const ref = q.get('draft')
    const marker = 'kineo:image:guest-return:'+ref
    if (visitor) {
      if (!publicEditor || q.get('volta')!=='1' || !validFilmDraftId(ref)) return
      try {
        const at = Number(sessionStorage.getItem(marker))
        if (!Number.isFinite(at) || at<=0 || at>Date.now() || Date.now()-at>=7200000) return
      } catch { return }
      setLoadingDraft(true)
    } else if (!restoring) return
    let active = true
    const previews: string[] = []
    async function restore() {
      try {
        const saved = await readMediaDraft('image')
        if (!active) return
        if (!saved) throw new Error('This draft has expired. Please describe your image again.')
        if (!visitor) {
          try { sessionStorage.removeItem(marker) } catch { /* optional same-tab marker */ }
        }
        const { fields, photos } = saved
        const engine = IMG_ENGINES.find(e => e.key === fields.model)
        const format = SIZES.find(s => s.key === fields.size)
        if (!engine || !format) throw new Error('This image draft could not be restored.')
        setPrompt(fields.prompt)
        setModel(engine.key)
        setSize(format.key)
        setRefConsent(fields.consent === '1')
        setRefs(photos.map(file => {
          const preview = URL.createObjectURL(file)
          previews.push(preview)
          return { key: crypto.randomUUID(), preview, path: null, uploading: false, file }
        }))
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not restore your draft.')
      } finally {
        if (active) setLoadingDraft(false)
      }
    }
    void restore()
    return () => { active = false; previews.forEach(url => URL.revokeObjectURL(url)) }
  }, [restoring, visitor, publicEditor])

  function loadGallery() {
    setGalleryFailed(false)
    setGalleryLoading(true)
    fetch('/api/images', { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() })
      .then((d) => {
        if (Array.isArray(d?.images)) {
          setItems(d.images.map((r: { id: string; url: string; upscaled_url?: string | null; model?: string }) => ({
            id: r.id, url: r.url, model: (r.model ?? 'dev') as ImgModelKey, upscaled: r.upscaled_url ?? null,
          })))
        }
      })
      .catch(() => setGalleryFailed(true))
      .finally(() => setGalleryLoading(false))
  }
  useEffect(() => { if (!visitor) loadGallery(); else setGalleryLoading(false) }, [visitor]) // eslint-disable-line react-hooks/exhaustive-deps

  const lastRead = useRef(0)
  async function refreshPlan() {
    const request = ++lastRead.current
    try {
      const r = await fetch('/api/credits', { cache: 'no-store' })
      const d = r.ok ? await r.json() : null
      if (request !== lastRead.current) return
      if (d?.readFailed || d?.migrationNeeded || !Number.isFinite(d?.credits)) { setBalance(null); return }
      if (typeof d?.plan === 'string') setPlan(d.plan)
      if (typeof d?.credits === 'number') setBalance(d.credits)
    } catch { if (request === lastRead.current) setBalance(null) }
  }
  useEffect(() => {
    if (visitor) return
    void refreshPlan()
    window.addEventListener('creditsChanged', refreshPlan)
    return () => window.removeEventListener('creditsChanged', refreshPlan)
  }, [visitor]) // eslint-disable-line react-hooks/exhaustive-deps

  function openCreditsWall() {
    setShowPlans(true)
    void refreshPlan()
  }

  const eng = IMG_ENGINES.find((e) => e.key === model)!
  // KINEO-ABAS-PALCO-2026-10-01 — a cor da aba Imagens na tela e na barra lateral.
  useProductStage('images')
  // KINEO-IMAGES-TELA-0511 — abaixo da caixa: a galeria da própria pessoa quando houver; senão, a vitrine da casa (com o selo do
  // motor real de cada peça). Lendo a galeria ou com um pedido em voo ela não aparece: não pode piscar para quem já tem imagens.
  const mostraVitrine = !galleryLoading && items.length === 0 && !premiere
  const unitCost = imageCreditCost(model)
  // Referência só vai no Nano Banana Pro; nos outros motores as fotos ficam guardadas na tela mas não são enviadas.
  const readyRefs = refs.filter((r) => r.path || r.file)
  const refsUploading = model === REF_MODEL && refs.some((r) => r.uploading)
  const sendRefs = model === REF_MODEL && readyRefs.length > 0
  const needsConsent = sendRefs && !refConsent
  const canGenerate = !!prompt.trim() && !busy && !refsUploading && !needsConsent && !loadingDraft

  async function addRefPhotos(list: FileList | null) {
    const files = Array.from(list ?? []).slice(0, Math.max(0, REF_MAX - refs.length))
    if (!refConsent || files.length === 0) return
    photoReturn.clearMissing()
    setNeedsSignIn(false)
    setNeedsCredits(false)
    setError(null)
    const added: (RefPhoto & { file: File })[] = []
    for (const file of files) {
      if (!REF_TYPES.includes(file.type)) { setError(ui('Only JPG, PNG or WEBP photos.')); continue }
      if (file.size > REF_MAX_BYTES) { setError(ui('Photo is too large — max 10 MB.')); continue }
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const preview = URL.createObjectURL(file)
      added.push({ key, path: null, preview, uploading: !visitor, file })
    }
    setRefs(xs => [...xs, ...added].slice(0, REF_MAX))
    if (visitor) return
    for (const { key, file, preview } of added) {
      try {
        const path = await uploadPhoto(file)
        setRefs((xs) => xs.map(x => x.key === key ? { ...x, path, uploading: false, file: undefined } : x))
      } catch (e) {
        URL.revokeObjectURL(preview)
        setRefs((xs) => xs.filter((x) => x.key !== key))
        setError(e instanceof Error ? e.message : 'Photo upload failed. Please try again.')
      }
    }
  }

  async function uploadPhoto(file: File): Promise<string> {
    const blob = await shrinkPhoto(file)
    const form = new FormData()
    form.append('file', blob, blob === file ? file.name : 'reference.jpg')
    form.append('rights', 'true')
    const res = await fetch('/api/images/reference', { method: 'POST', body: form })
    setNeedsSignIn(res.status === 401)
    const data = await res.json().catch(() => null)
    if (!res.ok || typeof data?.path !== 'string') throw new Error(data?.error ?? 'Photo upload failed. Please try again.')
    return data.path
  }

  function removeRefPhoto(key: string) {
    setRefs((xs) => {
      const gone = xs.find((x) => x.key === key)
      if (gone) URL.revokeObjectURL(gone.preview)
      return xs.filter((x) => x.key !== key)
    })
  }

  async function generate() {
    if (!canGenerate || requestPending.current) return
    requestPending.current = true
    if (visitor) {
      try {
        setBusy(true)
        const signup = await saveMediaDraft('image', { prompt, model, size, consent: refConsent ? '1' : '0' }, refs.flatMap(r => r.file ? [r.file] : []))
        const ref = editorBackRef(signup,'image')
        if (ref) {
          try {
            sessionStorage.setItem('kineo:image:guest-return:'+ref,String(Date.now()))
            tagGuestEditor('image',ref)
          } catch { /* Signup can still restore from IndexedDB. */ }
        }
        window.location.assign(signup)
      } catch {
        setError('Your browser could not save this draft. Please allow local storage and try again.')
      } finally {
        requestPending.current = false
        setBusy(false)
      }
      return
    }
    setBusy(true)
    setNeedsSignIn(false)
    setNeedsCredits(false)
    setError(null)
    setPremiere({ prompt: prompt.trim(), size, engine: eng.name, url: null }) // KINEO-ESTREIA-3110
    try {
      const referencePaths: string[] = []
      if (sendRefs) {
        for (const photo of readyRefs) {
          const path = photo.path ?? await uploadPhoto(photo.file!)
          referencePaths.push(path)
          if (!photo.path) setRefs(xs => xs.map(r => r.key === photo.key ? { ...r, path } : r))
        }
      }
      const requestPage = window.location.pathname
      const res = await fetch('/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(), model, size,
          ...(sendRefs ? { reference_paths: referencePaths, reference_consent: refConsent } : {}),
        }),
      })
      setNeedsSignIn(res.status === 401)
      const data = await res.json()
      setNeedsCredits(res.status === 402 && data?.code === 'credits')
      if (!res.ok || !data?.url) throw new Error(ui(data?.error ?? 'Generation failed.'))
      const seenOn = visitPage(window.location.pathname)
      if (seenOn && requestPage === window.location.pathname && document.visibilityState === 'visible') {
        void trackClosedEvent('image_result_seen', { model }, seenOn)
      }
      const realModel = (typeof data.model === 'string' && data.model ? data.model : model) as ImgModelKey // KINEO-NANO-BANANA-3-0912 — o motor que o servidor usou de fato
      const realLabel = rotuloMotorImagemGravado(realModel) // KINEO-NANO-BANANA-3-0912
      setItems((xs) => [{ id: (data.id as string | null) ?? null, url: data.url as string, model: realModel }, ...xs])
      setPremiere((p) => (p ? { ...p, url: data.url as string, ...(realLabel ? { engine: realLabel } : {}) } : p)) // KINEO-ESTREIA-3110 · KINEO-NANO-BANANA-3-0912
      setMadeThisSession((n) => n + 1)
    } catch (e) {
      setPremiere(null) // KINEO-ESTREIA-3110 — falhou: a sala sai e o erro de sempre aparece
      setError(e instanceof Error ? e.message : 'Generation failed.')
    } finally {
      requestPending.current = false
      setBusy(false)
      window.dispatchEvent(new Event('creditsChanged'))
    }
  }

  // KINEO-ESTREIA-3110 — a sala aparece no clique e a estreia quando a imagem chega; leva a tela até elas.
  usePremiereBeacon(!busy && !!premiere?.url, 'image')
  useEffect(() => {
    if (!premiere) return
    premiereRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [busy, premiere?.url]) // eslint-disable-line react-hooks/exhaustive-deps

  // KINEO-IMAGES-DL-2026-08-17 (fundador: 'assim e o melhor modelo de
  // entrega?' — nao): o link cru abria o PNG no dominio do fal. Agora o
  // Download busca o blob e salva direto como kineo-image-N.png, sem sair do
  // site. Fallback: se o CORS do CDN negar, abre em nova aba como antes.
  async function downloadImage(url: string, idx: number, from: 'grid' | 'premiere' = 'grid') {
    // KINEO-ESTREIA-3110 — o download de imagem não emitia evento nenhum; agora conta (grade e estreia).
    void trackEvent('image_downloaded', { from, model: items[idx]?.model ?? null, upscaled: !!items[idx]?.upscaled })
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error('fetch failed')
      const blob = await res.blob()
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `kineo-image-${items.length - idx}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    } catch {
      window.open(downloadHref(url, `kineo-image-${items.length - idx}.png`, 'images'), '_blank', 'noopener')
    }
  }

  // KINEO-EDIT-2026-08-18 — "✏️ Edit" por instrução (FLUX Kontext, 3cr):
  // "make it sunset", "change the palette to teal", "remove the text"…
  const [editIdx, setEditIdx] = useState<number | null>(null)
  const [editTxt, setEditTxt] = useState('')
  const [editBusy, setEditBusy] = useState(false)
  const editReturn = useRef<string | null>(null)
  const restoredPreviews = useRef<string[]>([])
  useEffect(() => () => { restoredPreviews.current.forEach(url => URL.revokeObjectURL(url)) }, [])
  const photoReturn = useCreditReturn(() => ({
    prompt, model, size, editTxt, id: editIdx === null ? null : items[editIdx]?.id, paths: refs.map(r => r.path),
  }), (draft, photos, owner) => {
    if (typeof draft.prompt !== 'string' || !IMG_ENGINES.some(e => e.key === draft.model) || !SIZES.some(s => s.key === draft.size)) return
    setPrompt(draft.prompt)
    setModel(draft.model)
    setSize(draft.size)
    setRefConsent(false)
    if (Array.isArray(draft.paths)) {
      const restored: RefPhoto[] = []
      for (const path of draft.paths.slice(0, REF_MAX)) {
        const key = crypto.randomUUID()
        if (path && isOwnReferencePath(path, owner)) {
          const preview = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '') + '/storage/v1/object/public/renders/' + path
          restored.push({ key, path, preview, uploading: false })
        } else if (path === null) {
          const file = photos.shift()
          if (!file) continue
          const preview = URL.createObjectURL(file)
          restoredPreviews.current.push(preview)
          restored.push({ key, path, preview, uploading: false, file })
        }
      }
      setRefs(restored)
    }
    if (draft.id && typeof draft.editTxt === 'string') {
      editReturn.current = draft.id
      setEditTxt(draft.editTxt)
    }
  }, !visitor && !restoring, { files: () => refs.flatMap(r => !r.path && r.file ? [r.file] : []) })
  useEffect(() => {
    if (!editReturn.current || !items.length) return
    const idx = items.findIndex(item => item.id === editReturn.current)
    if (idx >= 0) setEditIdx(idx)
    editReturn.current = null
  }, [items, editTxt])
  async function applyEdit(idx: number) {
    const item = items[idx]
    if (!item || !editTxt.trim() || editBusy) return
    setEditBusy(true)
    setNeedsSignIn(false)
    setNeedsCredits(false)
    setError(null)
    try {
      const res = await fetch('/api/images/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: item.upscaled ?? item.url, instruction: editTxt.trim() }),
      })
      setNeedsSignIn(res.status === 401)
      const data = await res.json()
      setNeedsCredits(res.status === 402 && data?.code === 'credits')
      if (!res.ok || !data?.url) throw new Error(ui(data?.error ?? 'Edit failed.'))
      setItems((xs) => [{ id: (data.id as string | null) ?? null, url: data.url as string, model: 'kontext' }, ...xs])
      setEditIdx(null)
      setEditTxt('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Edit failed.')
    } finally {
      setEditBusy(false)
      window.dispatchEvent(new Event('creditsChanged'))
    }
  }

  async function upscale(idx: number) {
    const item = items[idx]
    if (!item || item.upscaling || item.upscaled) return
    setNeedsSignIn(false)
    setNeedsCredits(false)
    setError(null)
    setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, upscaling: true } : x)))
    try {
      const res = await fetch('/api/images/upscale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: item.url, id: item.id ?? undefined }),
      })
      setNeedsSignIn(res.status === 401)
      const data = await res.json()
      setNeedsCredits(res.status === 402 && data?.code === 'credits')
      if (!res.ok || !data?.url) throw new Error(ui(data?.error ?? 'Upscale failed.'))
      setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, upscaled: data.url as string, upscaling: false } : x)))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upscale failed.')
      setItems((xs) => xs.map((x, i) => (i === idx ? { ...x, upscaling: false } : x)))
    } finally {
      window.dispatchEvent(new Event('creditsChanged'))
    }
  }

  // KINEO-ESTREIA-3110 — Upscale/Edit de uma imagem, os MESMOS controles na grade e na estreia (um só lugar para mexer).
  const enhanceControls = (it: Item, i: number) => (
    <>
                    <div className="row">
                      <button type="button" className={`pill${it.upscaled ? ' on' : ''}`} disabled={!!it.upscaled || it.upscaling} onClick={() => upscale(i)}>
                        {it.upscaled ? '2x ✓' : it.upscaling ? 'Upscaling…' : ui('Upscale 2x · 1 cr')}
                      </button>
                      <button type="button" className={`pill${editIdx === i ? ' on' : ''}`} onClick={() => { setEditIdx(editIdx === i ? null : i); setEditTxt('') }}><ControlIcon name="edit" /> <UiLabel>Edit · 3 cr</UiLabel></button>
                    </div>
                    {editIdx === i && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                        <input
                          value={editTxt}
                          onChange={(e) => setEditTxt(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter') applyEdit(i) }}
                          placeholder="make it sunset · teal palette · remove text…"
                          style={{ flex: 1, minWidth: 0, padding: '8px 10px', borderRadius: 9, background: 'var(--card2)', border: '1px solid var(--border2)', color: 'var(--text)', fontSize: 16 }}
                        />
                        <button type="button" className="pill on" disabled={editBusy || !editTxt.trim()} onClick={() => applyEdit(i)}>
                          {editBusy ? '…' : 'Go'}
                        </button>
                      </div>
                    )}
    </>
  )

  // KINEO-ESTREIA-3110 — a imagem da estreia é a linha da grade com a URL que acabou de voltar (o Upscale atualiza as duas).
  const premiereIdx = premiere?.url ? items.findIndex((x) => x.url === premiere.url) : -1
  const premiereItem = premiereIdx >= 0 ? items[premiereIdx] : null
  const makeVariation = () => {
    if (premiere) setPrompt(premiere.prompt)
    promptRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    promptRef.current?.focus({ preventScroll: true })
  }

  const referencePanel = (model === REF_MODEL ? (
              <div className="image-ref">
                <div className="image-ref-head"><ControlIcon name="image" /> <UiLabel>Reference photo (optional)</UiLabel></div>
                <p className="image-ref-help"><UiLabel>The face and look of the person in the photo go into the image.</UiLabel></p>
                <label className="image-ref-consent">
                  <input type="checkbox" checked={refConsent} onChange={(e) => setRefConsent(e.target.checked)} />
                  <span><UiLabel>I have permission from the person in the photo to use their image.</UiLabel></span>
                </label>
                <div className="row image-ref-row">
                  {refs.map((r) => (
                    <div key={r.key} className={`image-ref-thumb${r.uploading ? ' busy' : ''}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={r.preview} alt="" />
                      <button type="button" className="image-ref-x" aria-label={ui('Remove photo')} onClick={() => removeRefPhoto(r.key)}>×</button>
                    </div>
                  ))}
                  {refs.length < REF_MAX && (
                    <label className={`pill image-ref-add${refConsent ? '' : ' off'}`} aria-disabled={!refConsent}>
                      <input type="file" accept={REF_TYPES.join(',')} multiple hidden disabled={!refConsent}
                        onChange={(e) => { void addRefPhotos(e.target.files); e.target.value = '' }} />
                      + <UiLabel>Add photo</UiLabel>
                    </label>
                  )}
                </div>
                <p className="image-ref-limits"><UiLabel>{refConsent ? 'Up to 3 photos · JPG, PNG or WEBP · max 10 MB each' : 'Check the box above to add a photo.'}</UiLabel></p>
              </div>
            ) : (
              <div className="image-ref image-ref-off">
                <span><UiLabel>Reference photo · Available on Nano Banana Pro</UiLabel></span>
                <button type="button" className="pill" onClick={() => setModel(REF_MODEL)}><UiLabel>Use Nano Banana Pro</UiLabel></button>
              </div>
            ))
  const examples = HOUSE_IMAGES.map((item, index) => ({ id: 'image-' + index, title: item.title, video: item.video, poster: item.poster }))
  const chooseExample = (index: number) => {
    setExample(index)
    setPrompt(HOUSE_IMAGES[index].title)
    promptRef.current?.focus()
  }

  return (
    <div className={publicEditor ? 'stu images-workspace image-editor recreate create-shell cx-tela' : 'stu images-workspace kps-page'}>
      <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
      <ProductStageStyles />
      <style>{`
        .stu.images-workspace{width:100%;min-width:0;max-width:none;background:var(--bg);color:var(--text);container:images-studio / inline-size}
        .stu.images-workspace h1{color:var(--text)}
        .stu.images-workspace .sub{color:var(--muted2);margin-bottom:24px}
        .stu.images-workspace .grid.creation-grid{width:100%;max-width:none;grid-template-columns:minmax(0,1fr) minmax(260px,320px);gap:24px}
        .stu.images-workspace .card{background:var(--card);border-color:var(--border);border-radius:var(--r-md,18px)}
        .stu.images-workspace .lab{color:var(--text2)}
        .stu.images-workspace .creation-input{padding:22px}
        .stu.images-workspace textarea{min-height:clamp(260px,32vh,400px);background:var(--card2);border-color:var(--border);color:var(--text);font-size:16px}
        .stu.images-workspace textarea::placeholder{color:var(--muted2);opacity:1}
        .stu.images-workspace .pill{background:var(--card2);border-color:var(--border);color:var(--text2);min-height:40px}
        .stu.images-workspace .pill:hover{border-color:var(--border2);color:var(--text)}
        .stu.images-workspace .pill.on{background:var(--indigo);border-color:var(--indigo);color:var(--on-accent,#fff)}
        .stu.images-workspace .creation-results{border-color:var(--border);padding-top:24px}
        .stu.images-workspace .image-engine-picker{border:0;padding:0;margin:0 0 28px;min-width:0}
        .stu.images-workspace .image-engine-picker legend{padding:0;margin-bottom:12px}
        .stu.images-workspace .image-engines{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
        .stu.images-workspace .image-engine-option{position:relative;min-width:0;cursor:pointer}
        .stu.images-workspace .image-engine-choice{position:absolute;width:1px;height:1px;opacity:0}
        .stu.images-workspace .image-engine-card{display:flex;flex-direction:column;gap:10px;min-height:134px;height:100%;padding:15px;border:1px solid var(--border);border-radius:var(--r-sm,13px);background:var(--card);transition:border-color var(--dur-fast,150ms),background var(--dur-fast,150ms);text-align:start}
        .stu.images-workspace .image-engine-option:hover .image-engine-card{border-color:var(--border2);background:var(--card2)}
        .stu.images-workspace .image-engine-choice:checked+.image-engine-card{border-color:var(--indigo);background:var(--accent-soft,var(--card2));box-shadow:inset 0 0 0 1px var(--indigo)}
        .stu.images-workspace .image-engine-choice:focus-visible+.image-engine-card{outline:2px solid var(--indigo);outline-offset:3px}
        .stu.images-workspace .image-engine-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
        .stu.images-workspace .image-engine-icon{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:30px;height:30px;border:1px solid var(--border);border-radius:9px;background:var(--card2);color:var(--text);font-size:12px;font-weight:800}
        .stu.images-workspace .image-engine-check{display:grid;place-items:center;width:18px;height:18px;border:1px solid var(--border2);border-radius:50%;color:transparent;font-size:11px}
        .stu.images-workspace .image-engine-choice:checked+.image-engine-card .image-engine-check{border-color:var(--indigo);background:var(--indigo);color:var(--on-accent,#fff)}
        .stu.images-workspace .image-engine-name{font-size:13px;font-weight:700;line-height:1.4;color:var(--text);overflow-wrap:anywhere}
        .stu.images-workspace .image-engine-desc{font-size:11px;line-height:1.45;color:var(--muted2);overflow-wrap:anywhere}
        @container images-studio (min-width:1150px){.stu.images-workspace .image-engines{grid-template-columns:repeat(6,minmax(0,1fr))}}
        @container images-studio (max-width:700px){.stu.images-workspace .grid.creation-grid{grid-template-columns:minmax(0,1fr)}.stu.images-workspace .creation-input{padding:16px}}
        @container images-studio (max-width:550px){.stu.images-workspace .image-engines{grid-template-columns:repeat(2,minmax(0,1fr))}.stu.images-workspace .image-engine-card{padding:12px;min-height:126px;gap:8px}}
        .stu.images-workspace .image-ref{margin-top:14px;padding:14px;border:1px solid var(--border);border-radius:var(--r-sm,13px);background:var(--card2)}
        .stu.images-workspace .image-ref-head{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text)}
        .stu.images-workspace .image-ref-help,.stu.images-workspace .image-ref-limits{margin:6px 0 0;font-size:12px;line-height:1.45;color:var(--muted2)}
        .stu.images-workspace .image-ref-consent{display:flex;align-items:flex-start;gap:8px;margin-top:10px;font-size:12.5px;line-height:1.45;color:var(--text2);cursor:pointer}
        .stu.images-workspace .image-ref-consent input{margin-top:2px;accent-color:var(--indigo);flex-shrink:0}
        .stu.images-workspace .image-ref-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px}
        .stu.images-workspace .image-ref-thumb{position:relative;width:64px;height:64px;border-radius:10px;overflow:hidden;border:1px solid var(--border2);background:var(--card)}
        .stu.images-workspace .image-ref-thumb img{width:100%;height:100%;object-fit:cover;display:block}
        .stu.images-workspace .image-ref-thumb.busy img{opacity:.45}
        .stu.images-workspace .image-ref-x{position:absolute;top:3px;inset-inline-end:3px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(0,0,0,.65);color:#fff;font-size:13px;line-height:22px;padding:0;cursor:pointer}
        .stu.images-workspace .image-ref-add{cursor:pointer}
        .stu.images-workspace .image-ref-add.off{opacity:.5;cursor:not-allowed}
        .stu.images-workspace .image-ref-off{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-size:12px;color:var(--muted2)}
        @media(max-width:900px){.stu.images-workspace .grid.creation-grid{grid-template-columns:minmax(0,1fr);gap:18px}.stu.images-workspace .creation-input textarea{min-height:230px}}
        /* KINEO-ABAS-PALCO-2026-10-01 — quadro de engenharia compacto: motores em 3 colunas, sem a amostra embaixo de cada
           um (o palco mostra), caixa de texto menor; os resultados da conta seguem embaixo, em largura total. */
        .stu.images-workspace .kps-panel .image-engine-picker{margin-bottom:14px}
        .stu.images-workspace .kps-panel .image-engines{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
        .stu.images-workspace .kps-panel .image-engine-card{min-height:0;padding:10px 11px;gap:4px}
        .stu.images-workspace .kps-panel .image-reference-note,.stu.images-workspace .kps-panel .engine-real-sample,.stu.images-workspace .kps-panel .engine-sample-empty{display:none}
        .stu.images-workspace .kps-panel .image-engine-top{display:none}
        .stu.images-workspace .kps-panel .creation-input{padding:14px 0 4px}
        .stu.images-workspace .kps-panel textarea{min-height:120px;height:140px}
        .stu.images-workspace .grid.creation-grid{grid-template-columns:minmax(0,1fr);margin-top:8px}
      `}</style>
      <style dangerouslySetInnerHTML={{ __html: IMAGES_TELA_CSS }} />
      {publicEditor && <style>{`
        .stu.image-editor{padding:0;background:var(--rc-bg);color:var(--rc-text);margin:0 auto;max-width:none}
        .image-editor .cx-area{align-items:start}.image-editor .image-stage{min-width:0}.image-editor .image-stage-poster{display:block;width:100%;max-height:64vh;object-fit:contain;border-radius:14px}
        .image-editor .creation-grid{display:block;max-width:1160px;margin:0 auto;padding:0 clamp(16px,4vw,48px) 32px}.image-editor .image-ref{margin-top:12px}
        .image-editor .image-stage[data-result]{display:block;width:100%}
        .image-editor .cx-menu summary{padding:9px;cursor:pointer;font-size:14px}.image-editor .cx-menu details{width:100%}
      `}</style>}

      {!publicEditor && <><h1><UiLabel>Images</UiLabel></h1>
      <p className="sub"><UiLabel>Pro images from a sentence — or keep a face from your own photo</UiLabel></p></>}

{/* KINEO-IMAGES-TELA-0511 — o esqueleto do Cartoon: a caixa primeiro, um padrão pronto, um botão com o preço, os opcionais recolhidos
    e montados (nenhum valor se perde ao fechar); abaixo, a galeria da pessoa ou a vitrine. Coluna única: a vitrine saiu da direita. */}
<div className={publicEditor ? 'cx-area' : 'kps-grid'}>
<div className={publicEditor ? 'cx-coluna' : 'kps-panel'}>
{photoReturn.missing && <p role="alert"><UiLabel>Add your photo again</UiLabel></p>}
{publicEditor ? <ImageCreationBox prompt={prompt} setPrompt={setPrompt} promptRef={promptRef} model={model} setModel={setModel}
  formats={SIZES} size={size} setSize={key => setSize(SIZES.find(s => s.key === key)!.key)} cost={unitCost} error={error}
  pending={busy || refsUploading || needsConsent || loadingDraft}
  buttonLabel={loadingDraft ? 'Restoring draft…' : busy ? (visitor ? 'Saving draft…' : 'Creating…') : 'Generate'}
  references={model === REF_MODEL ? referencePanel : null} examples={examples} selected={example} choose={chooseExample} generate={generate} /> : (
<div className="images-form" data-kineo="images-formulario">
<div className="card creation-input" data-kineo="images-caixa">
            <div className="lab"><UiLabel>Your image</UiLabel></div>
            <textarea ref={promptRef} aria-label={ui('Your image')} value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={7} maxLength={2000}
              placeholder="A lighthouse on a cliff at dusk, storm rolling in, cinematic light — or a YouTube thumbnail with the text “ABANDONED”." />
            {/* KINEO-NOITE2-2026-08-17 (#5) — chips de ideia matam a pagina em
                branco: um clique preenche o prompt. */}
            {!prompt.trim() && (
              <div className="row" style={{ marginTop: 10 }}>
                {[
                  'A lighthouse on a cliff at dusk, storm rolling in, cinematic light',
                  'YouTube thumbnail, shocked man pointing at a burning safe, bold text “HE VANISHED”',
                  'Macro shot of a chameleon eye, iridescent scales, studio lighting',
                ].map((s) => (
                  <button key={s} type="button" className="pill" style={{ fontSize: 11 }} onClick={() => setPrompt(s)}>
                    {s.slice(0, 38)}…
                  </button>
                ))}
              </div>
            )}
            {error && (
              <p role="alert" style={{ marginTop: 10, padding: '9px 12px', borderRadius: 10, background: 'rgba(255,107,107,.08)', border: '1px solid rgba(255,107,107,.35)', color: 'var(--text)', fontSize: 12.5 }}>
                ⚠️ {error}
                {/* KINEO-AUDIT-401-2026-08-18: 401 vira porta, nao beco */}
                {needsSignIn && (
                  <> <a href="/login?redirect=/images" style={{ color: 'var(--indigo)', fontWeight: 700 }}><UiLabel>Sign in →</UiLabel></a></>
                )}
              </p>
            )}
          </div>

<details className="ace-more" data-kineo="images-mais-opcoes" open={model === REF_MODEL && refs.length > 0 || undefined}>
  <summary><strong><UiLabel>Details</UiLabel></strong><span className="ace-more-list">{SIZES.find((s) => s.key === size)?.label}{/* KINEO-IMAGES-DETAILS-1111 [regra do dono: motor só dentro de Details] — era: {eng.name} · … e o rótulo "Settings" */}{sendRefs ? ` · 📷 ${readyRefs.length}` : ''}</span></summary>
  <div className="ace-open-body">
      <fieldset className="image-engine-picker">
        <legend className="lab"><UiLabel>Engine</UiLabel></legend>
        <p className="image-reference-note"><UiLabel>References from your own generated images.</UiLabel></p>
        <div className="image-engines">
          {IMG_ENGINES.map((engine) => (
            <div key={engine.key} className="image-engine-option">
            <label>
              <input className="image-engine-choice" type="radio" name="image-engine" value={engine.key}
                checked={model === engine.key} onChange={() => setModel(engine.key)} />
              <span className="image-engine-card">
                <span className="image-engine-top" aria-hidden="true">
                  <span className="image-engine-icon"><ControlIcon name="image" /></span>
                  <span className="image-engine-check">✓</span>
                </span>
                <span className="image-engine-name">{engine.name}</span>
                <span className="image-engine-desc"><UiLabel>{engine.desc}</UiLabel></span>
              </span>
            </label>
            {items.find(item => item.model === engine.key) ? <button type="button" className="engine-real-sample" aria-label={`${ui('Preview')}: ${engine.name}`} onClick={() => {
              const item = items.find(item => item.model === engine.key)!
              setSample({ src: item.upscaled ?? item.url, name: engine.name })
            }}><img src={items.find(item => item.model === engine.key)!.upscaled ?? items.find(item => item.model === engine.key)!.url} alt="" loading="lazy" decoding="async" /><span><ControlIcon name="expand" /><UiLabel>Your latest result</UiLabel></span></button>
              : <div className="engine-sample-empty"><ControlIcon name="image" /><UiLabel>No sample yet</UiLabel></div>}
            </div>
          ))}
        </div>
      </fieldset>
          <div className="card">
            <div className="lab"><UiLabel>Format</UiLabel></div>
            <div className="row">
              {SIZES.map((s) => (
                <button key={s.key} type="button" className={`pill${size === s.key ? ' on' : ''}`} onClick={() => setSize(s.key)}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
            {referencePanel}
  </div>
</details>

          <div className="images-go" id="image-generation-review" tabIndex={-1} data-kineo="images-botao">
            <button type="button" onClick={generate} disabled={!canGenerate} className={`go ${canGenerate ? 'ok' : 'no'}`}>
              {rotuloDoBotaoImagem(ui(busy ? 'Creating…' : refsUploading ? 'Uploading photo…' : needsConsent ? 'Confirm permission for the photo first' : prompt.trim() ? 'Generate image →' : 'Describe your image first'), eng.credits, !busy && !refsUploading && !needsConsent)}
            </button>
          </div>
</div>
)}
{error && needsCredits && <BuyCreditsLink surface="images_402" fallback={<button type="button" onClick={openCreditsWall} style={{ color: 'var(--accent, #2997ff)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}><UiLabel>Add credits →</UiLabel></button>} />}
</div>
<div className={publicEditor ? 'cx-palco image-stage' : undefined} data-result={!!premiere || undefined}>
      {publicEditor && !premiere && <><header className="cx-palco-caption"><span className="cx-palco-tag">Image example</span><h2 className="cx-palco-nome">{examples[example].title}</h2></header>
        <img className="image-stage-poster" src={examples[example].poster} alt={examples[example].title} />
      </>}
      {/* KINEO-ESTREIA-3110 — a espera vira a estreia: a mesma sala/estreia de todas as telas de geração (components/premiere).
          A imagem nova continua entrando primeiro em "My Images" logo abaixo. */}
      {premiere && (busy || premiere.url) ? (
        <div ref={premiereRef} style={{ width: '100%', maxWidth: PREMIERE_WIDTH[premiere.size], margin: '8px auto 0', scrollMarginTop: 80 }}>
          {busy ? (
            <PremiereStage
              surface="image"
              kind="image"
              kicker="Your image is being made"
              title="Kineo is painting it" /* KINEO-IMAGES-DETAILS-1111 — sem nome de motor */
              items={[{ key: 'image', label: 'Your image', status: 'working' }]}
              ratio={PREMIERE_RATIO[premiere.size]}
              now={{ label: 'Painting', text: premiere.prompt.slice(0, 280) }}
              notify={false}
              footnote="Usually ready in under a minute."
            />
          ) : premiere.url ? (
            <PremiereResult
              surface="image"
              kind="image"
              url={premiereItem?.upscaled ?? premiere.url}
              title={premiere.prompt.slice(0, 110)}
              meta="Ready" /* KINEO-IMAGES-DETAILS-1111 */
              onDownload={() => { void downloadImage(premiereItem?.upscaled ?? premiere.url!, premiereIdx >= 0 ? premiereIdx : 0, 'premiere') }}
              next={premiereItem?.id ? {
                label: 'Bring it to life',
                title: 'Turn this image into a moving clip.',
                cta: 'Turn it into a video',
                href: `/animate?from_image=${encodeURIComponent(premiereItem.id)}`,
                onClick: () => { void trackEvent('image_to_video_clicked', { image_id: premiereItem.id, model: premiereItem.model, upscaled: !!premiereItem.upscaled, from: 'premiere' }) },
                hint: 'Opens Animate with this image loaded — credits only when you press Generate.',
              } : {
                label: 'Try another take',
                title: 'Same prompt, a fresh image.',
                cta: 'Make a variation',
                onClick: makeVariation,
                hint: 'Fills the prompt back in — credits only when you press Generate.',
              }}
            >
              {premiereItem ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  {premiereItem.id ? (
                    <div className="row">
                      <button type="button" className="pill" onClick={makeVariation}><UiLabel>Make a variation</UiLabel></button>
                    </div>
                  ) : null}
                  {enhanceControls(premiereItem, premiereIdx)}
                </div>
              ) : null}
            </PremiereResult>
          ) : null}
        </div>
      ) : null}
</div>
{!publicEditor && mostraVitrine && <ProductStage name={ui('Made on Kineo')} desc="Real images from our engines — every one started as a sentence." items={HOUSE_IMAGES} wide semSelo />}
</div>
<div className="grid creation-grid">
<div className="creation-results">
{galleryFailed && (
            <div role="alert" className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', border: '1px solid rgba(251,191,36,.35)', background: 'rgba(251,191,36,.06)' }}>
              <span style={{ fontSize: 13, color: 'var(--text)', fontWeight: 700 }}><UiLabel>We couldn’t load your images right now.</UiLabel></span>
              <span style={{ fontSize: 12.5, color: 'var(--muted2)' }}><UiLabel>Your images and credits are safe — this is just a temporary read hiccup.</UiLabel></span>
              <button type="button" className="pill" onClick={loadGallery}><UiLabel>↻ Try again</UiLabel></button>
            </div>
          )}
{galleryLoading && !galleryFailed && items.length === 0 && (
            <div aria-label="Loading your images" aria-busy="true">
              <style>{`@keyframes imgsk{0%{background-position:200% 0}100%{background-position:-200% 0}}`}</style>
              <div className="lab"><UiLabel>My Images</UiLabel></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 }}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} style={{ aspectRatio: '3/4', borderRadius: 12, border: '1px solid var(--border)', background: 'linear-gradient(100deg, var(--card) 40%, var(--card2) 50%, var(--card) 60%)', backgroundSize: '200% 100%', animation: 'imgsk 1.4s linear infinite', animationDelay: `${(i % 3) * 120}ms` }} />
                ))}
              </div>
            </div>
          )}
{items.length > 0 && (
            <div>
              <div className="lab"><UiLabel>My Images</UiLabel></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 }}>
                {items.map((it, i) => (
                  <div key={it.url} className="card" style={{ padding: 10 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <button type="button" className="image-result-open" aria-label={ui('Preview')} onClick={() => setSample({ src: it.upscaled ?? it.url, name: rotuloMotorImagemGravado(it.model) ?? IMG_ENGINES.find(engine => engine.key === it.model)?.name ?? it.model })}><img src={it.upscaled ?? it.url} alt="" loading="lazy" decoding="async" style={{ width: '100%', borderRadius: 10, display: 'block' }} /></button>
                    <div className="row" style={{ marginTop: 9 }}>
                      <button type="button" className="pill" onClick={() => downloadImage(it.upscaled ?? it.url, i)}><ControlIcon name="download" /> <UiLabel>Download</UiLabel></button>
                      {/* KINEO-CEO-HOUR-2026-08-17 (#4) — flywheel: imagem → filme */}
                      {/* KINEO-FLUXO-NOVO-2026-09-25 — "Turn into video" LEVA esta imagem ao Animate pelo
                          id da linha em `images` (nunca a URL do storage, que tem o uid no caminho); o
                          Animate resolve o id em /api/images e a imagem já chega como referência. É um
                          clipe, não um filme — a copy não promete filme nem digita crédito. Sem id (a
                          cópia para o nosso storage falhou e a URL é do fal) fica o link genérico. */}
                      {it.id ? (
                        <a className="pill" style={{ textDecoration: 'none' }} href={`/animate?from_image=${encodeURIComponent(it.id)}`}
                          onClick={() => { void trackEvent('image_to_video_clicked', { image_id: it.id, model: it.model, upscaled: !!it.upscaled }) }}><ControlIcon name="film" /> <UiLabel>Turn into video</UiLabel></a>
                      ) : (
                        <a className="pill" style={{ textDecoration: 'none' }} href="/animate"><ControlIcon name="film" /> <UiLabel>Animate</UiLabel></a>
                      )}
                    </div>
                    <details className="refine-details"><summary><UiLabel>Enhancement options</UiLabel></summary>
                    {enhanceControls(it, i)}
                    </details>
                  </div>
                ))}
              </div>
            </div>
          )}
</div>
</div>
      {!publicEditor && mostraVitrine && <ProductRow title="Images made by Kineo" items={HOUSE_ROW} />}
      {/* KINEO-IMAGES-TELA-0511 — fora do painel: o painel tem backdrop-filter, que prenderia o popup. */}
      {showPlans && (
        <OutOfCreditsPlansModal
          product="images"
          unitCost={unitCost}
          credits={balance}
          plan={plan}
          madeThisSession={madeThisSession}
          onClose={() => setShowPlans(false)}
        />
      )}
      {!publicEditor && <MobileCreationShortcut targetId="image-generation-review" cost={ui('Your image')} />}
      {sample && <ImageResultPreview {...sample} onClose={() => setSample(null)} />}
    </div>
  )
}
