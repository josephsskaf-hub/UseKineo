import type { SupabaseClient } from '@supabase/supabase-js'
import { readyFilmId } from '@/lib/growth/firstFilmReadyGate1012'
import { nomeDoFilme } from '@/lib/library/filmName2312'

const semana = 7 * 24 * 60 * 60_000
const sinais = [
  'video_ready_viewed', 'premiere_ready_seen', 'film_reveal_played_5s', 'film15_free_film_watched',
  'video_ready_email_watched', 'library_cinema_action_clicked', 'video_downloaded', 'film_return_watched',
  'video_generation_completed', 'generate_completed',
]
const lote = 100

// Um clique no cartão e uma impressão do aviso antigo não provam reprodução.
// As estreias antigas sem id só podem valer para o filme mais recente àquela hora.
export async function filmeNaoVisto(admin: SupabaseClient, actor: string, agrupar = false) {
  const agora = Date.now(), desde = new Date(agora - semana).toISOString()
  const ate = new Date(agora).toISOString()
  const vistos = new Map<string, number>(), tentativas = new Map<string, string>()
  const semId: number[] = []
  const pendentes: { id: string; title: string | null; src: string; poster: string | null; readyAt: number }[] = []
  let primeiro: { id: string; title: string | null; video_url: string; thumbnail_url: string | null; created_at: string; render_id: string | null } | undefined
  let proximo = Infinity
  for (let inicio = 0; ; inicio += lote) {
    const filmes = await admin.from('videos')
      .select('id,title,topic,video_url,thumbnail_url,render_id,created_at,published_via')
      .eq('user_id', actor).eq('status', 'completed')
      .or('published_via.is.null,published_via.neq.quarantine')
      .or('platform.is.null,platform.neq."Studio Ads"')
      .gte('created_at', desde).lte('created_at', ate)
      .order('created_at', { ascending: false }).order('id').range(inicio, inicio + lote - 1)
    if (filmes.error || !filmes.data) return null
    if (!filmes.data.length) break
    // /v/[id]/play valida o link privado, mas grava sem login. O session_id
    // é o próprio id do vídeo. Só consultar ids já obtidos desta conta.
    const emails = await admin.from('events')
      .select('created_at,session_id,video_id:metadata->>video_id')
      .eq('name', 'video_ready_email_watched').is('user_id', null)
      .in('session_id', filmes.data.map(f => f.id))
      .gte('created_at', desde).lte('created_at', ate)
    if (emails.error || !emails.data) return null
    for (const e of emails.data) {
      if (e.session_id === e.video_id) vistos.set('v:' + e.video_id, Date.parse(e.created_at))
    }
    if (!inicio) {
      for (let offset = 0; ; offset += lote) {
        const eventos = await admin.from('events')
          .select('name,created_at,video_id:metadata->>video_id,source_video_id:metadata->>source_video_id,render_id:metadata->>render_id,attempt_id:metadata->>attempt_id,kind:metadata->>kind,surface:metadata->>surface')
          .eq('user_id', actor).in('name', sinais).gte('created_at', desde).lte('created_at', ate)
          .order('created_at').order('id').range(offset, offset + lote - 1)
        if (eventos.error || !eventos.data) return null
        for (const e of eventos.data) {
          if (e.name === 'generate_completed' || e.name === 'video_generation_completed') {
            if (e.attempt_id && e.render_id) tentativas.set(e.attempt_id, e.render_id)
            continue
          }
          if (e.name === 'premiere_ready_seen' && ((e.kind && e.kind !== 'video') ||
            (e.surface && !['film', 'cartoon'].includes(e.surface)))) continue
          const quando = Date.parse(e.created_at)
          const id = e.video_id || e.source_video_id
          const render = e.render_id || tentativas.get(e.attempt_id)
          if (id) vistos.set('v:' + id, Math.max(quando, vistos.get('v:' + id) ?? 0))
          else if (render) vistos.set('r:' + render, quando)
          else if (!e.attempt_id && e.name === 'premiere_ready_seen') semId.push(quando)
        }
        if (eventos.data.length < lote) break
      }
    }
    for (const filme of filmes.data) {
      const pronto = Date.parse(filme.created_at)
      const visto = (vistos.get('v:' + filme.id) ?? 0) >= pronto ||
        (filme.render_id && (vistos.get('r:' + filme.render_id) ?? 0) >= pronto) ||
        semId.some(hora => hora >= pronto && hora < proximo)
      proximo = pronto
      if (!visto && !['blocked', 'deleted'].includes(filme.published_via) &&
        readyFilmId(filme.id) && /^https:\/\//i.test(filme.video_url)) {
        const title = nomeDoFilme({ title: filme.title ?? '', topic: filme.topic })
        primeiro ??= { ...filme, title: title || null }
        pendentes.push({ id: filme.id, title: title || null, src: filme.video_url, poster: filme.thumbnail_url, readyAt: pronto })
        if (!agrupar) return { ...primeiro, pendentes }
      }
    }
    if (filmes.data.length < lote) break
  }
  return primeiro ? { ...primeiro, pendentes } : null
}
