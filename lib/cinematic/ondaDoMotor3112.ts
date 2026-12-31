import type { SupabaseClient } from '@supabase/supabase-js'
import { erroNarrado3012 } from './motorCaiu2912'
import { ehModeloGeminiDoGratis } from './trialOmni0212'

export const ONDA_DO_MOTOR_3112: 'public' | 'off' = 'public'
export const SONDA_3112 = 'sonda_do_motor_3112'
// Uma sonda que não responde ocupa até 13 min entre duas falhas gravadas.
const JANELA = 15 * 60_000
const HISTORICO = 3 * 60 * 60_000
const LIMITE = 500
const PRAZO = 1_500
const sinais = ['gemini_esteira_reenvio_2912', 'gemini_esteira_queda', 'cinematic_scene_retry', 'omni_cena_http_3112',
  'corrida_dos_motores_2912', 'content_safety_video_checked', 'content_safety_video_unverified', SONDA_3112]

// Não trazer textos de clientes, URLs de entrega ou recibos da fal.
const campos = 'id,name,created_at,session_id,filme:metadata->>generation_id,erro:metadata->>erro,motivo:metadata->>motivo,tentativa:metadata->>tentativa,fase:metadata->>fase,classe:metadata->>classe,http:metadata->http,model:metadata->>model,vencedor:metadata->>vencedor,superficie:metadata->>superficie,engine:metadata->>engine,veredito:metadata->>veredito,entregue:metadata->>entregue,estado:metadata->>estado,inicio:metadata->>inicio'
type Sinal = { name: string; created_at: string; http?: number } & Record<string, string | number | null | undefined>
export type Onda3112 = { quantos: number; desde_ms: number }
type Leitura = { onda: Onda3112 | null; desde: number | null; sonda: string | null; estado: string | null; pendente: boolean }

export function falhaOmni3112(erro: unknown): erro is string {
  return typeof erro === 'string' && /^http_5\d\d\b/i.test(erro) && !!erroNarrado3012({ status: 'failed', url: null, erro })
}

function analisar(linhas: Sinal[], agora: number, atual?: string): Leitura | null {
  const falhas = new Map<string, number>()
  let recente = -Infinity, anterior = Infinity, entrega = -Infinity
  let sonda: string | null = null, estado: string | null = null, pendente = false
  let desde = Infinity
  if (atual) {
    falhas.set(atual, agora)
    recente = desde = agora
  }
  // A consulta pode encontrar eventos gravados depois de começar. Em empate, vence a entrega.
  for (const s of linhas) {
    const t = Date.parse(s.created_at)
    if (!Number.isFinite(t) || t > anterior || t > agora + 60_000 || !sinais.includes(s.name)) return null
    if (agora - t > HISTORICO) break
    anterior = t
    if (s.name === SONDA_3112 && !sonda && typeof s.id === 'string') {
      sonda = s.id
      estado = typeof s.estado === 'string' ? s.estado : null
      pendente = s.estado === 'enviando' || s.estado === 'voo'
    }
    if ((s.name === SONDA_3112 && s.estado === 'ok') ||
        (s.name === 'corrida_dos_motores_2912' && s.vencedor === 'omni') ||
        (s.name.startsWith('content_safety_video_') && s.superficie === 'film' && s.engine === 'omni' &&
          (s.veredito === 'limpo' || s.veredito === 'sem_conferir_entregue' || s.entregue === 'true'))) {
      entrega = Math.max(entrega, t)
    }
  }
  if (entrega >= agora) falhas.clear()
  for (const s of linhas) {
    const t = Date.parse(s.created_at)
    if (t <= entrega || agora - t > HISTORICO) break
    if (s.name === 'corrida_dos_motores_2912') {
      if (s.vencedor !== 'kling4' && s.vencedor !== 'vidu_q4') return null
      continue
    }
    if (s.name.startsWith('content_safety_video_')) {
      if (s.superficie !== 'film' || s.engine !== 'omni') continue
      if (s.name === 'content_safety_video_checked' && !s.veredito) return null
      continue
    }
    let id = s.filme || s.session_id
    if (s.name === SONDA_3112) {
      if (s.estado !== 'falha' || !falhaOmni3112(s.erro)) continue
      if (!s.id) return null
      id = 'sonda:' + s.id
      // Preservar a hora de início mesmo em uma indisponibilidade maior que a janela de leitura.
      const inicio = Number(s.inicio)
      if (inicio > entrega && inicio > 0 && inicio <= t) desde = Math.min(desde, inicio)
    } else if (s.name === 'cinematic_scene_retry' || s.name === 'omni_cena_http_3112') {
      if (!s.fase || (s.fase === 'observada' && (!s.model || !s.classe))) return null
      if (s.fase !== 'observada' || s.classe !== 'retentavel' || !ehModeloGeminiDoGratis(String(s.model)) ||
          typeof s.http !== 'number' || !Number.isInteger(s.http) || s.http < 500 || s.http > 599) continue
    } else {
      if (s.name === 'gemini_esteira_queda' && !s.motivo) return null
      if (s.name === 'gemini_esteira_queda' ? s.motivo !== 'api_fora' : s.tentativa === '3') continue
      if (!s.erro) return null
      if (!falhaOmni3112(s.erro)) continue
    }
    if (typeof id !== 'string' || !id.trim()) return null
    falhas.set(id, t)
    recente = Math.max(recente, t)
    desde = Math.min(desde, t)
  }
  const onda = falhas.size >= 2 && agora - recente <= JANELA
    ? { quantos: falhas.size, desde_ms: Math.max(0, agora - desde) } : null
  return { onda, desde: falhas.size ? desde : null, sonda, estado, pendente }
}

export function medirOnda3112(linhas: Sinal[], agora: number, atual?: string) {
  return analisar(linhas, agora, atual)?.onda ?? null
}

const filtro = (nome: string) => nome.startsWith('content_safety_video_') ? 'metadata->>superficie.eq.film,metadata->>engine.eq.omni'
  : nome === 'cinematic_scene_retry' || nome === 'omni_cena_http_3112' ? 'metadata->>fase.eq.observada' : ''
const condicoes = sinais.map(n => filtro(n) ? 'and(name.eq.' + n + ',' + filtro(n) + ')' : 'name.eq.' + n).join(',')

export async function lerSinais3112(db: SupabaseClient, agora: number, atual?: string, painel = false): Promise<Leitura | null> {
  if (ONDA_DO_MOTOR_3112 !== 'public') return null
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const controle = new AbortController()
    const prazo = new Promise<null>(resolve => {
      timer = setTimeout(() => { resolve(null); controle.abort() }, PRAZO)
    })
    const consultar = async (nome?: string) => {
      const q = db.from('events').select(campos, { count: 'exact' }).gte('created_at', new Date(agora - HISTORICO).toISOString())
      const consulta = nome ? q.eq('name', nome) : q.in('name', sinais).or(condicoes)
      if (nome && filtro(nome)) consulta.or('and(' + filtro(nome) + ')')
      const r = await consulta.order('created_at', { ascending: false }).limit(LIMITE).abortSignal(controle.signal)
      if (r.error || !Array.isArray(r.data) || r.count !== r.data.length) throw new Error('leitura incompleta')
      return r.data as Sinal[]
    }
    const consulta = painel ? Promise.all(sinais.map(consultar)).then(partes =>
      partes.flat().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))) : consultar()
    const linhas = await Promise.race([consulta, prazo])
    return linhas && analisar(linhas, agora, atual)
  } catch { return null } finally { clearTimeout(timer) }
}

export async function lerOnda3112(db: SupabaseClient, agora: number, atual?: string): Promise<Onda3112 | null> {
  return (await lerSinais3112(db, agora, atual))?.onda ?? null
}

export async function motorFora3112(db: SupabaseClient, agora: number): Promise<boolean> {
  return !!await lerOnda3112(db, agora)
}
