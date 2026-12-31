'use client'

// STUDIO-VIVO-2412 — "Continue your stories": os últimos filmes prontos da própria pessoa, com o mesmo próximo episódio da Library.
// A leitura usa a sessão dela (o banco só entrega os filmes do dono), pede poucas colunas e só começa com a tela já pintada. Qualquer falha: a seção não aparece.
import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { abrirProximoEpisodio, proximoEpisodioOcupado } from '@/lib/proximoEpisodioCliente'
import { duracaoDoStudio, ideiaDeReserva, linkDoProximoEpisodio, motorDoStudio } from '@/lib/proximoEpisodioLink'
import type { EpisodeSettings } from '@/lib/growth/episodeGuide'

export const MAXIMO_DE_HISTORIAS = 3
const COLUNAS = 'id,title,topic,duration,quality_mode,thumbnail_url'
type Linha = { id: string; title: string | null; topic: string | null; duration: number | null; quality_mode: string | null; thumbnail_url: string | null }
export type Historia = { id: string; titulo: string; capa: string | null; qualidade: string | null; segundos: number | null; link: string }

const linkDe = (h: Pick<Historia, 'id' | 'titulo' | 'qualidade' | 'segundos'>, ficha?: EpisodeSettings) => {
  const motor = ficha?.engine ?? motorDoStudio(h.qualidade)
  return linkDoProximoEpisodio({ prompt: ideiaDeReserva(h.titulo), parentVideoId: h.id, engine: motor, duration: duracaoDoStudio(motor, ficha?.seconds ?? h.segundos), language: ficha?.language, look: ficha?.look, voiceMode: ficha?.voiceMode, aspect: ficha?.aspect })
}

export function historiasDasLinhas(linhas: readonly Linha[]): Historia[] {
  return linhas.slice(0, MAXIMO_DE_HISTORIAS).flatMap(l => {
    const titulo = l.title?.trim() || l.topic?.split('\n')[0]?.trim().slice(0, 120)
    if (!titulo) return []
    const h = { id: l.id, titulo, capa: l.thumbnail_url?.trim() || null, qualidade: l.quality_mode, segundos: l.duration }
    const link = linkDe(h)
    return link ? [{ ...h, link }] : []
  })
}

export function useHistorias(ativa = true): Historia[] {
  const actor = useAccountActor()
  const dono = ativa ? actor : null
  const [lidas, setLidas] = useState<{ dono: string; historias: Historia[] } | null>(null)
  useEffect(() => {
    if (!dono) return
    let vale = true
    const ler = async () => {
      try {
        const [{ createClient }, { completedFilmRows }] = await Promise.all([import('@/lib/supabase/client'), import('@/lib/growth/completedFilmRows')])
        if (!vale) return
        const { data } = await completedFilmRows(createClient(), COLUNAS).eq('user_id', dono).order('created_at', { ascending: false }).limit(MAXIMO_DE_HISTORIAS)
        if (vale && data) setLidas({ dono, historias: historiasDasLinhas(data as unknown as Linha[]) })
      } catch { /* sem os filmes, a tela segue igual */ }
    }
    const ocioso = typeof window.requestIdleCallback === 'function'
    const id = ocioso ? window.requestIdleCallback(() => void ler(), { timeout: 2500 }) : setTimeout(() => void ler(), 400)
    return () => { vale = false; if (ocioso) window.cancelIdleCallback(id as number); else clearTimeout(id as ReturnType<typeof setTimeout>) }
  }, [dono])
  return lidas && lidas.dono === dono ? lidas.historias : []
}

type Clique = { preventDefault(): void; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; button?: number }
export const abreEmOutraAba = (ev: Clique) => Boolean(ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button)

/** O próximo episódio como na Library: lê a ficha do filme e abre a tela preenchida. Desenho com personagem continua no próprio filme, na Library. */
export async function continuarHistoria(h: Historia, ev: Clique): Promise<void> {
  if (abreEmOutraAba(ev)) return
  ev.preventDefault()
  if (proximoEpisodioOcupado()) return
  let ficha: EpisodeSettings | undefined
  try {
    const r = await fetch('/api/library/cartoon-sequel?video=' + encodeURIComponent(h.id) + '&include=setup', { cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(4000) })
    const lido = r.ok ? await r.json() as { cartoon?: unknown; settings?: EpisodeSettings } | null : null
    if (lido?.cartoon) { window.location.assign('/library?v=' + encodeURIComponent(h.id)); return }
    ficha = lido?.settings
  } catch { /* sem a ficha, valem o motor e a duração do filme */ }
  await abrirProximoEpisodio({ surface: 'create_studio', videoId: h.id, fallbackHref: linkDe(h, ficha) ?? h.link, engine: ficha?.engine ?? h.qualidade,
    durationSeconds: ficha?.seconds ?? h.segundos, durationIsTarget: Boolean(ficha?.seconds), language: ficha?.language })
}
