import type { SupabaseClient } from '@supabase/supabase-js'
import { NUDEZ_EVENTO_CONFERIDO } from '@/lib/safety/nudityPolicy'
import { depoisDaResposta } from '@/lib/posResposta'
import { chavesDaNudez, conferirNudezDoVideo, idDeterministico, type ConferenciaNudez, type Quadro } from '@/lib/safety/videoNudity'
import { folhaDoEpisodio3112 } from './folhaDoEpisodio3112'
import type { CinematicClaim } from './claim'

const evento = 'quadros_do_filme_3112'
type Filme = { db: SupabaseClient; user: string; render: string; claim: CinematicClaim }
type Conferir = typeof conferirNudezDoVideo
export type Fotos3112 = { fonte: 'quadros_guardados' | 'quadros_refeitos'; urls: string[]; previstas?: number }
const id = (a: Filme) => idDeterministico(evento + ':' + a.user + ':' + a.render)

function clipes(a: Filme) {
  if (a.claim.userId !== a.user) return []
  const urls = a.claim.authorizedCompletedUrls?.filter((u): u is string => !!u)
  if (!urls?.length) return []
  const ends = urls.length === 1 ? [urls[0]] : [urls[0], urls[urls.length - 1]]
  return ends.every(u => u.startsWith('https://')) ? ends : []
}

async function registro(a: Filme, key: string, name: string) {
  const { data, error } = await a.db.from('events').select('metadata').eq('id', key).eq('name', name)
    .eq('user_id', a.user).maybeSingle()
  if (error) throw new Error('frame lookup')
  return data?.metadata
}

function escolher(q: Quadro[]) {
  if (q.length < 3) return []
  return [0.15, 0.50, 0.92].map(p => q[Math.round(p * (q.length - 1))])
}

async function copiar(a: Filme, quadros: Quadro[], dry: boolean) {
  if (!quadros.length || new Set(quadros.map(q => q.url)).size !== quadros.length) return []
  const files = await Promise.all(quadros.map(q => folhaDoEpisodio3112(a.db, a.user, q.url, dry)))
  return files.every(Boolean) ? files.map((f,i) => ({ url: f!.url, t: quadros[i].t })) : []
}

async function conferir(a: Filme, urls: string[], check: Conferir, preview?: Promise<ConferenciaNudez | null>) {
  if (!preview && check === conferirNudezDoVideo && !process.env.OPENAI_API_KEY) return []
  const durations = a.claim.response?.clip_seconds
  const resultados = await Promise.all(urls.map((url,i) => {
    const seconds = Array.isArray(durations) && Number(durations[i ? durations.length - 1 : 0])
    return preview ?? check(url, seconds || (urls.length > 1 ? 15 : Number(a.claim.response?.duration) || null))
  }))
  const quadros: Quadro[] = []
  for (const r of resultados) {
    if (!r || r.veredito !== 'limpo' || r.lidos !== r.quadrosUrls.length || r.lidos < 3 || r.lidos !== r.pedidos || r.erro) return []
    quadros.push(...escolher(r.quadrosUrls.map((url,i) => ({ url, t: r.leituras[i].t }))))
  }
  return quadros
}

async function gravar(a: Filme, quadros: Quadro[]) {
  if (!quadros.length) return
  await a.db.from('events').upsert({ id: id(a), name: evento, user_id: a.user, path: '/api/compose',
    metadata: { render_id: a.render, generation_id: a.claim.generationId, quadros } }, { onConflict: 'id', ignoreDuplicates: true })
}

// A preview already has a verdict. Never retry a failed or timed-out preview.
export function guardarDepois3112(a: Filme, preview?: Promise<ConferenciaNudez | null>,
  adiar = depoisDaResposta, check: Conferir = conferirNudezDoVideo) {
  try {
    adiar(evento, async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 0))
        const urls = clipes(a)
        if (!urls.length || await registro(a, id(a), evento)) return
        const frames = await conferir(a, urls, check, preview)
        await gravar(a, await copiar(a, frames, false))
      } catch { /* Delivery is independent of the cache. */ }
    })
  } catch { /* No request context. */ }
}

export async function buscarQuadros3112(a: Filme, dry: boolean, check: Conferir = conferirNudezDoVideo): Promise<Fotos3112 | null> {
  try {
    if (a.claim.userId !== a.user || a.claim.status !== 'settled') return null
    const meta = await registro(a, id(a), evento)
    if (meta?.render_id === a.render && meta.generation_id === a.claim.generationId &&
        Array.isArray(meta.quadros) && [3, 6].includes(meta.quadros.length)) {
      const files = await copiar(a, meta.quadros, dry)
      if (files.length) return { fonte: 'quadros_guardados', urls: files.map(q => q.url) }
    }
    const urls = clipes(a)
    if (!urls.length) return null
    // Only evidence tied to these exact raw clips may be reused.
    const antigos: Quadro[] = []
    for (const url of urls) {
      const key = chavesDaNudez('film', a.render, url).idVeredito
      const r = await registro(a, key, NUDEZ_EVENTO_CONFERIDO)
      if (!r) continue
      if (r.veredito !== 'limpo' || r.video_url !== url) return null
      const imagens: string[] = r.quadrosUrls ?? r.quadros_urls ?? r.evidencia
      if (Array.isArray(imagens)) antigos.push(...escolher(imagens.map((url,i) => ({ url, t: r.leituras?.[i]?.t ?? null }))))
    }
    let files = antigos.length === urls.length * 3 ? await copiar(a, antigos, dry) : []
    if (!files.length) {
      if (dry) {
        for (const url of urls) {
          const res = await fetch(url, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(3500) })
          if (!res.ok) return null
        }
        return { fonte: 'quadros_refeitos', urls: [], previstas: urls.length * 3 }
      }
      files = await copiar(a, await conferir(a, urls, check), false)
    }
    if (!files.length) return null
    if (!dry) await gravar(a, files).catch(() => {})
    return { fonte: 'quadros_refeitos', urls: files.map(q => q.url) }
  } catch { return null }
}
