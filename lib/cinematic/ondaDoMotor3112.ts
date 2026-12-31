import type { SupabaseClient } from '@supabase/supabase-js'
import { erroNarrado3012 } from './motorCaiu2912'
import { ehModeloGeminiDoGratis } from './trialOmni0212'

export const ONDA_DO_MOTOR_3112: 'public' | 'off' = 'public'
const JANELA = 12 * 60_000
const LIMITE = 100
const PRAZO = 1_500
const sinais = ['gemini_esteira_reenvio_2912', 'gemini_esteira_queda', 'cinematic_scene_retry',
  'corrida_dos_motores_2912', 'content_safety_video_checked', 'content_safety_video_unverified']

// Projetar apenas o necessário. O veredito do filme pode conter URLs e evidências.
const campos = 'name,created_at,session_id,filme:metadata->>generation_id,erro:metadata->>erro,motivo:metadata->>motivo,tentativa:metadata->>tentativa,fase:metadata->>fase,classe:metadata->>classe,model:metadata->>model,vencedor:metadata->>vencedor,superficie:metadata->>superficie,engine:metadata->>engine,veredito:metadata->>veredito,entregue:metadata->>entregue'
type Sinal = { name: string; created_at: string } & Record<string, string | null>
export type Onda3112 = { quantos: number; desde_ms: number }

export function falhaOmni3112(erro: string | null) {
  return !!erro && /^http_5\d\d\b/i.test(erro) && !!erroNarrado3012({ status: 'failed', url: null, erro })
}

// O filme atual só entra no primeiro erro terminal. No nascimento são necessários dois anteriores.
export function medirOnda3112(linhas: Sinal[], agora: number, atual?: string): Onda3112 | null {
  const falhas = new Map<string, number>()
  if (atual) falhas.set(atual, agora)
  // Mais recente primeiro. Uma entrega encerra a onda anterior, inclusive para filmes repetidos.
  let anterior = agora
  for (const s of linhas) {
    const t = Date.parse(s.created_at)
    if (!Number.isFinite(t) || t > anterior || !sinais.includes(s.name)) return null
    if (agora - t > JANELA) break
    anterior = t
    if (s.name === 'corrida_dos_motores_2912') {
      if (s.vencedor !== 'kling4') {
        if (s.vencedor !== 'omni') return null
        break
      }
      continue
    }
    if (s.name.startsWith('content_safety_video_')) {
      if (!s.superficie) return null
      if (s.superficie !== 'film') continue
      if (!s.engine) return null
      if (s.engine !== 'omni') continue
      if (s.name === 'content_safety_video_checked' && !s.veredito) return null
      if (s.veredito === 'limpo' || s.veredito === 'sem_conferir_entregue' || s.entregue === 'true') break
      continue
    }
    const id = s.filme || s.session_id
    if (!id?.trim()) return null
    if (s.name === 'cinematic_scene_retry') {
      if (!s.fase || (s.fase === 'observada' && (!s.model || !s.classe))) return null
      if (s.fase !== 'observada' || s.classe !== 'retentavel' || !ehModeloGeminiDoGratis(s.model)) continue
    } else {
      // A tentativa paralela não comprova nova falha. Uma consulta HTTP sem resultado também não.
      if (s.name === 'gemini_esteira_queda' && !s.motivo) return null
      if (s.name === 'gemini_esteira_queda' ? s.motivo !== 'api_fora' : s.tentativa === '3') continue
      if (!s.erro) return null
      if (!falhaOmni3112(s.erro)) continue
    }
    falhas.set(id, t)
  }
  return falhas.size >= 2 ? { quantos: falhas.size, desde_ms: agora - Math.min(...falhas.values()) } : null
}

export async function lerOnda3112(db: SupabaseClient, agora: number, atual?: string): Promise<Onda3112 | null> {
  if (ONDA_DO_MOTOR_3112 !== 'public') return null
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const controle = new AbortController()
    const prazo = new Promise<null>(resolve => {
      timer = setTimeout(() => { resolve(null); controle.abort() }, PRAZO)
    })
    const consulta = db.from('events').select(campos, { count: 'exact' }).in('name', sinais)
      .gte('created_at', new Date(agora - JANELA).toISOString()).order('created_at', { ascending: false })
      .limit(LIMITE).abortSignal(controle.signal)
    const r = await Promise.race([consulta, prazo])
    if (!r || r.error || !Array.isArray(r.data) || r.count !== r.data.length) return null
    return medirOnda3112(r.data as Sinal[], agora, atual)
  } catch { return null } finally { clearTimeout(timer) }
}
