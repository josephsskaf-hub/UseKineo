// O motor de medição é o do Film. Nos anúncios só se desloca uma faixa
// inteira e sem voz. A biblioteca já tem cortes próprios em v2Music.ts.
import type { SupabaseClient } from '@supabase/supabase-js'
import { isAdsInternalEmail } from './access'
import { medirPonto2712, musicaNoPontoLigada2712, type ModoDaMusica2712 } from '../musicaNoPonto2712'

export const MUSICA_ADS_2712: ModoDaMusica2712 = 'internal'

type Fonte = Record<string, unknown>
type Pedido = { id: string; user_id: string; narration: boolean; voice_url: string | null }

export async function ajustarTrilhaDoAnuncio2712(
  admin: SupabaseClient, pedido: Pedido, url: string, fonte: Fonte,
  modo: ModoDaMusica2712 = MUSICA_ADS_2712,
): Promise<Fonte> {
  if (modo === 'off' || pedido.narration !== false || pedido.voice_url || !url || !Array.isArray(fonte.elements)) return fonte
  const duracao = Number(fonte.duration)
  if (!Number.isFinite(duracao) || duracao <= 0) return fonte
  const audios = fonte.elements.filter(e => e?.type === 'audio')
  const trilha = audios[0]
  if (audios.length !== 1 || ![6, 8].includes(trilha.track) || trilha.source !== url ||
      trilha.time !== 0 || trilha.duration !== duracao || trilha.trim_start != null || trilha.loop !== true) return fonte
  try {
    // Inclui a cópia antecipada de v2AudioCedo. Nunca buscar uma URL livre do plano.
    const caminho = pedido.user_id + '/adsv2-' + pedido.id + '-music.mp3'
    const propria = admin.storage.from('renders').getPublicUrl(caminho).data.publicUrl
    if (!propria.startsWith('https://') || url !== propria) return fonte
    let interna = false
    if (modo === 'internal') {
      const { data, error } = await admin.auth.admin.getUserById(pedido.user_id)
      if (error || !data.user || data.user.id !== pedido.user_id) return fonte
      interna = isAdsInternalEmail(data.user.email)
    }
    if (!musicaNoPontoLigada2712(interna, modo)) return fonte
    const ponto = await medirPonto2712(propria, duracao, {
      buscar: (input, init) => fetch(input, { ...init, redirect: 'error' }),
    })
    if (!ponto.entra || ponto.entra + duracao + 1 > ponto.segundos) return fonte
    // Creatomate não aceita loop junto com trim_start. Não alterar volumes ou fades.
    const { loop: _loop, ...original } = trilha
    return { ...fonte, elements: fonte.elements.map(e => e === trilha ? { ...original, trim_start: ponto.entra } : e) }
  } catch {
    return fonte
  }
}
