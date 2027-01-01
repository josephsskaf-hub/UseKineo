// Customer photos use the three visual directions frozen by preview.
import type { SupabaseClient } from '@supabase/supabase-js'
import { utcDay, uuidFrom } from '@/lib/freeRedo/core'
import { FILM_COMPLETE_TARGET_SECONDS, FILM_COMPLETE_UUID } from '@/lib/growth/filmComplete'
import { isNonPayingAccount } from '@/lib/growth/filmReady60s'
import { scriptVisualMarkers } from '@/lib/scriptParser'
import { CENAS_NOVAS, CONTINUACAO_VERSION } from './continuacao2412'
import { filmCompleteId, loadFilmCompleteIntent, type FilmCompleteIntent } from './server'
import { readFilmQualitySnapshot } from './qualityInheritance'
import { deriveStyleAnchor } from '@/lib/cinematic/sceneStyle'
import { normalizeAspect } from '@/lib/aspect'
import { QUARANTINE_BUCKET } from '@/lib/safety/quarantine'
import { depoisDaResposta } from '@/lib/posResposta'
import { fotoDeCena, type FonteFoto } from './fotoDeCena2912'
import { FOTO_DO_MESMO_FILME_3112, origemDaOferta } from './fotoDoMesmoFilme3112'

type Fotos = { photos: (string | null)[]; pending: boolean }
export const FOTOS_DA_PORTA_2912 = 'on' as 'on' | 'off' // 'off' keeps the script and checkout available.
export const SEM_FOTOS: Fotos = { photos: Array(CENAS_NOVAS).fill(null), pending: false }
const SET = 'film15_door_photo_set', SLOT = 'film15_door_photo_slot'
const PATH = '/api/film-complete/photos'
const FILMES_POR_DIA = 40
const ASSINATURA_S = 3600

// The saved script has 2–3 opening shots, then exactly the three lines shown. Never illustrate the opening again.
function planos(intent: FilmCompleteIntent) {
  const m = intent.metadata
  const scenes = m.preview_scenes
  if (m.paid_session_id || (m.preview_version !== CONTINUACAO_VERSION && m.surface !== 'second_film') || typeof m.dispatch_prompt !== 'string' ||
      !Array.isArray(scenes) || scenes.length !== CENAS_NOVAS) return null
  const script = m.dispatch_prompt
  const shots = scriptVisualMarkers(script).slice(-CENAS_NOVAS)
  if (shots.length !== CENAS_NOVAS || shots.some((shot, i) =>
    !shot.query || !scenes[i] || script.slice(shot.end, shots[i + 1]?.start).trim() !== scenes[i])) return null
  const snapshot = readFilmQualitySnapshot(m.source_quality)
  const quality = snapshot?.sourceGenerationId === m.source_generation_id ? snapshot : null
  const look = quality?.style ?? deriveStyleAnchor(intent.prompt, quality?.styleSheet ?? undefined)
  const aspect = normalizeAspect(m.source_aspect)
  const seed = parseInt(intent.id.slice(0, 7), 16)
  return shots.map(({ query }, i) => {
    const line = `${query} ${scenes[i]}`.toLowerCase()
    const cast = quality?.characters.filter(f => line.includes(f.nome.toLowerCase())).map(f => f.canonica).join('. ') ?? ''
    const scenePrompt = [look.lookPhrase, query, cast.slice(0, 450), quality?.environmentSheet?.slice(0, 180)].filter(Boolean).join('. ')
    return { scenePrompt, styleSuffix: look.suffix, aspect, seed, query }
  })
}

// One bulk INSERT, two primary keys. A simultaneous request for this film or for that UTC slot
// rolls both rows back together. A timeout or ambiguous result never authorizes a provider call.
async function reservar(db: SupabaseClient, userId: string, videoId: string, id: string) {
  const start = Date.now(), day = utcDay(start)
  const slots = Array.from({ length: FILMES_POR_DIA }, (_, k) => uuidFrom(`kineo:film-door:slot:${day}:${k}`))
  const metadata = { source_video_id: videoId, day, start }
  const shift = parseInt(id.slice(0, 7), 16) % slots.length
  for (let attempt = 0; attempt < slots.length; attempt++) {
    const { data, error } = await db.from('events').select('id').in('id', [id, ...slots])
    if (error || !data) return null
    const taken = new Set(data.map(row => row.id))
    if (taken.has(id)) return 'busy' as const
    const slot = slots.slice(shift).concat(slots.slice(0, shift)).find(key => !taken.has(key))
    if (!slot || utcDay(Date.now()) !== day) return null
    const rows = [
      { id, name: SET, path: PATH, user_id: userId, metadata },
      { id: slot, name: SLOT, path: PATH, user_id: userId, metadata },
    ]
    const result = await db.from('events').insert(rows).select('id')
    if (!result.error) return rows.every(r => result.data?.some(saved => saved.id === r.id)) ? metadata : null
    if (result.error.code !== '23505') return null
  }
  return null
}

// Separate folder in the existing private bucket also used by Recreate. The server chooses every path.
// List uploaded files so a slow third shot or a lost final update cannot hide the first two.
async function lerFotos(db: SupabaseClient, folder: string, pending: boolean): Promise<Fotos> {
  const bucket = db.storage.from(QUARANTINE_BUCKET)
  const { data } = await bucket.list(folder, { limit: CENAS_NOVAS })
  const photos = SEM_FOTOS.photos.slice()
  const paths = (data ?? []).filter(f => /^[012]\.(jpg|png|webp)$/.test(f.name)).map(f => `${folder}/${f.name}`)
  if (paths.length) {
    const result = await bucket.createSignedUrls(paths, ASSINATURA_S)
    for (const file of result.data ?? []) {
      if (file.path && paths.includes(file.path) && !file.error && file.signedUrl) photos[Number(file.path[folder.length + 1])] = file.signedUrl
    }
  }
  return { photos, pending: pending && photos.some(url => !url) }
}

type Planos = NonNullable<ReturnType<typeof planos>>
const estimativaMilUsd = { filme: 40, texto: 3 }

async function produzir(db: SupabaseClient, userId: string, folder: string, shots: Planos, foto: string | null, autorizada?: () => Promise<boolean>) {
  const ativa = FOTO_DO_MESMO_FILME_3112 === 'public'
  const pedidos: (FonteFoto | null)[] = Array(CENAS_NOVAS).fill(null)
  const fontes = await Promise.all(shots.map(async (shot, i) => {
    try {
      const image = await fotoDeCena(userId, shot, ativa ? {
        foto, autorizada, registrar: fonte => { pedidos[i] = fonte },
      } : undefined)
      if (!image) return null
      const { error } = await db.storage.from(QUARANTINE_BUCKET).upload(`${folder}/${i}.${image.ext}`, image.bytes,
        { contentType: image.contentType, cacheControl: '3600', upsert: false })
      return error ? null : pedidos[i] ?? 'texto'
    } catch { return null }
  }))
  // Count accepted or ambiguous submissions even when no picture can be shown.
  const usd = pedidos.reduce((sum, f) => sum + (f ? estimativaMilUsd[f] : 0), 0) / 1000
  return { fontes, usd }
}

export async function secondScene(db: SupabaseClient, intent: FilmCompleteIntent) {
  if (FOTOS_DA_PORTA_2912 !== 'on' || intent.metadata.surface !== 'second_film') return null
  const shot = planos(intent)?.[0]
  if (!shot) return null
  const { userId, id } = intent
  const key = uuidFrom('second:photo:' + userId)
  const folder = 'film-door/second/' + id
  const bucket = await db.storage.getBucket(QUARANTINE_BUCKET)
  if (bucket.error || bucket.data?.public !== false) return null
  const slot = await reservar(db, userId, id, key)
  if (!slot) return null
  if (slot === 'busy') {
    const saved = await db.from('events').select('metadata').eq('id', key).eq('name', SET).eq('user_id', userId).maybeSingle()
    if (saved.error || saved.data?.metadata?.source_video_id !== id) return null
  } else {
    await produzir(db, userId, folder, [shot], null)
  }
  return (await lerFotos(db, folder, false)).photos[0]
}

export async function fotosDaPorta(db: SupabaseClient, userId: string, videoId: string, readOnly: boolean, sample?: string[]): Promise<Fotos> {
  if (FOTOS_DA_PORTA_2912 !== 'on' || !FILM_COMPLETE_UUID.test(videoId)) return SEM_FOTOS
  const ativa = FOTO_DO_MESMO_FILME_3112 === 'public'
  const video = ativa
    ? db.from('videos').select('user_id,status,quality_mode,duration,video_url,render_id,published_via,topic,script')
    : db.from('videos').select('user_id,status,quality_mode,duration,video_url')
  const { data: film, error } = await video.eq('id', videoId).eq('user_id', userId).maybeSingle()
  const seconds = Math.round(Number(film?.duration))
  if (error || !film || film.user_id !== userId || film.status !== 'completed' || !film.video_url ||
      film.quality_mode !== 'cinematic_ai' || (ativa && 'published_via' in film && film.published_via === 'quarantine')) return SEM_FOTOS
  const render = 'render_id' in film && typeof film.render_id === 'string' ? film.render_id : ''
  const textos = ['topic' in film && film.topic, 'script' in film && film.script]
  if (ativa && sample) {
    if (readOnly || !render) return SEM_FOTOS
    const bucket = await db.storage.getBucket(QUARANTINE_BUCKET)
    if (bucket.error || bucket.data?.public !== false) return SEM_FOTOS
    const origin = await origemDaOferta(db, userId, { render, textos: [...textos, sample] })
    if (!origin) return SEM_FOTOS
    const folder = 'film-door/sample/' + crypto.randomUUID()
    const seed = parseInt(videoId.slice(0, 7), 16)
    const shots = sample.map(query => ({ query, scenePrompt: query, styleSuffix: '', aspect: origin.aspect, seed }))
    const report = await produzir(db, userId, folder, shots, origin.foto)
    return { ...await lerFotos(db, folder, false), ...report }
  }
  if (!(seconds > 0 && seconds < FILM_COMPLETE_TARGET_SECONDS)) return SEM_FOTOS
  const id = uuidFrom(`kineo:film-door:photos:${videoId}`)
  const folder = `film-door/v1/${filmCompleteId(userId, videoId)}`
  const [bucket, saved] = await Promise.all([
    db.storage.getBucket(QUARANTINE_BUCKET),
    db.from('events').select('metadata').eq('id', id).eq('name', SET).eq('user_id', userId).maybeSingle(),
  ])
  if (bucket.error || bucket.data?.public !== false || saved.error) return SEM_FOTOS
  const lerOferta = async () => {
    const [intent, profile] = await Promise.all([
      loadFilmCompleteIntent(db, userId, filmCompleteId(userId, videoId)),
      db.from('profiles').select('has_paid,plan').eq('id', userId).maybeSingle(),
    ])
    if (!intent || intent.sourceVideoId !== videoId || intent.metadata.paid_session_id || profile.error ||
        !isNonPayingAccount({ hasPaid: profile.data?.has_paid, plan: profile.data?.plan })) return null
    return intent
  }
  const autorizada = async () => Boolean(await lerOferta())
  if (saved.data) {
    if (ativa && !await autorizada()) return SEM_FOTOS
    const m = saved.data.metadata
    if (m?.source_video_id !== videoId) return SEM_FOTOS
    return lerFotos(db, folder, !m.finished && Date.now() - m.start < 65_000)
  }
  if (readOnly) return SEM_FOTOS
  const intent = await lerOferta()
  if (!intent) return SEM_FOTOS
  const shots = planos(intent)
  if (!shots) return SEM_FOTOS
  const metadata = await reservar(db, userId, videoId, id)
  if (!metadata) return SEM_FOTOS
  if (metadata === 'busy') return { ...SEM_FOTOS, pending: true } // A racing tab won.

  const generate = async () => {
    const cancelada = ativa && !await autorizada()
    const origin = ativa && !cancelada ? await origemDaOferta(db, userId, {
      render, textos: [...textos, intent.prompt, intent.topic, intent.script, intent.metadata.dispatch_prompt],
      pedido: { generation: intent.metadata.source_generation_id, aspect: intent.metadata.source_aspect },
    }) : null
    const report = cancelada ? { fontes: Array(CENAS_NOVAS).fill(null), usd: 0 }
      : await produzir(db, userId, folder, shots, origin?.foto ?? null, ativa ? autorizada : undefined)
    await db.from('events').update({ metadata: { ...metadata, finished: true, photos_ready: report.fontes.filter(Boolean).length,
      ...(ativa ? report : {}) } })
      .eq('id', id).eq('name', SET).eq('user_id', userId)
  }
  if (depoisDaResposta('film-door-photos', generate)) return { ...SEM_FOTOS, pending: true }
  await generate()
  if (ativa && !await autorizada()) return SEM_FOTOS
  return lerFotos(db, folder, false)
}
