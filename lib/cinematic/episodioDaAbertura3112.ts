import type { SupabaseClient } from '@supabase/supabase-js'
import { midiaFal3112, origemDaOferta } from '@/lib/filmComplete/fotoDoMesmoFilme3112'
import { FILM_COMPLETE_UUID } from '@/lib/growth/filmComplete'
import { semFamosoNoTextoDoMotor2511 } from '@/lib/hollywood/realPeople'
import { NUDEZ_EVENTO_CONFERIDO } from '@/lib/safety/nudityPolicy'
import { utcDay, uuidFrom } from '@/lib/freeRedo/core'
import { conhecidoNoDesenho2412 } from './conhecidoNoDesenho2412'
import { figuraNoDialogo2511 } from './escritorDeDialogo2511'
import { extrairQuadrosParaNudez, NUDEZ_FAL_USD_POR_SEGUNDO } from '@/lib/safety/videoNudity'
import { novoFilmeDoCritico } from './criticoStill'
import { julgarStillDoFilme, stillFoiAprovado } from './filmQualityJudge'
import { gerarStillComFolha } from './personagemAjusteServer'
import { deriveStyleAnchor, type StyleAnchor } from './sceneStyle'

import { EPISODIO_DA_ABERTURA_3112 } from '@/lib/growth/episodioRelease3112'
export { EPISODIO_DA_ABERTURA_3112 }

export function paiDaAbertura3112(body: Record<string, unknown>, casa: boolean, modo: string = EPISODIO_DA_ABERTURA_3112) {
  if (modo !== 'public' && !(modo === 'internal' && casa)) return null
  if (body.como_cliente && (!casa || body.episodio_da_abertura_3112 !== true)) return null
  if (Number(body.duration) !== 15 || body.voice_mode === 'characters' || body.kids_cartoon || body.dry_run === 'stills') return null
  const id = body.series_parent_video_id || body.series_text_parent
  return typeof id === 'string' && FILM_COMPLETE_UUID.test(id) ? id.toLowerCase() : null
}

type Pedido = {
  db: SupabaseClient; userId: string; pai: string; aspect: string; estilo: StyleAnchor
  cena: string; fala: string; ideia: string; roteiro: string; seed: number
}
type Plano = { primeira?: string; foto: string | null; clipe: string | null; pedido: string | null; motivo: string }
const nada = (motivo: string): Plano => ({ foto: null, clipe: null, pedido: null, motivo })
const registro = (v: unknown): Record<string, unknown> => v && typeof v === 'object' ? v as Record<string, unknown> : {}
const linha = (s: Record<string, unknown> | StyleAnchor) => /line art|line animation|monochrome|black.and.white/i.test([s.lookPhrase, s.suffix].join(' '))

function figuraNasPistas(valor: unknown): boolean {
  if (typeof valor === 'string') return !/^https?:\/\//i.test(valor) && (figuraNoDialogo2511(valor) || conhecidoNoDesenho2412(valor))
  return !!valor && typeof valor === 'object' && Object.values(valor).some(figuraNasPistas)
}

// Both daily slots and the generation key are inserted in one transaction.
export async function reservarAbertura3112(db: SupabaseClient, userId: string, generationId: string) {
  const day = utcDay(Date.now())
  const ids = (scope: string, n: number) => Array.from({ length: n }, (_, i) => uuidFrom('episodio:3112:' + day + ':' + scope + ':' + i))
  const todos = ids('global', 40), pessoa = ids(userId, 3)
  const pedido = uuidFrom('episodio:3112:pedido:' + userId + ':' + generationId)
  for (let i = 0; i < todos.length; i++) {
    const { data, error } = await db.from('events').select('id').in('id', [pedido, ...todos, ...pessoa])
    if (error || !data) return false
    const ocupados = new Set(data.map(r => r.id))
    const global = todos.find(id => !ocupados.has(id)), individual = pessoa.find(id => !ocupados.has(id))
    if (!global || !individual || ocupados.has(pedido) || day !== utcDay(Date.now())) return false
    const rows = [pedido, global, individual].map(id => ({
      id, user_id: userId, name: 'episodio_vaga_3112', path: '/api/generate-video-cinematic', metadata: { day },
    }))
    const r = await db.from('events').insert(rows).select('id')
    if (!r.error) return r.data?.length === rows.length
    if (r.error.code !== '23505') return false
  }
  return false
}

async function planejar(p: Pedido): Promise<Plano> {
  const { db, pai, userId, estilo } = p
  try {
    const { data: v, error } = await db.from('videos').select('user_id,status,published_via,video_url,render_id,quality_mode,duration,topic,script')
      .eq('id', pai).eq('user_id', userId).maybeSingle()
    if (error || !v || v.user_id !== userId || v.status !== 'completed' || v.published_via === 'quarantine' ||
        !v.video_url || !v.render_id || v.quality_mode !== 'cinematic_ai' || Number(v.duration) !== 15) return nada('filme_indisponivel')
    const check = await db.from('events').select('metadata').eq('user_id', userId).eq('name', NUDEZ_EVENTO_CONFERIDO)
      .eq('metadata->>render_id', v.render_id)
    if (check.error || !check.data || check.data.some(r => r.metadata?.veredito === 'barrado')) return nada('veredito')
    const limpo = check.data.length > 0 && check.data.every(r => r.metadata?.veredito === 'limpo')
    let motivo = 'pedido_invalido', clipe: string | null = null
    const origem = await origemDaOferta(db, userId, {
      render: v.render_id, preferirPrimeira: true, textos: [v.topic, v.script, p.ideia, p.roteiro, p.cena, p.fala],
      pedido: { aspect: p.aspect, generation: null },
      aceita: (r, clipes) => {
        motivo = 'fora_do_escopo'
        if (clipes.length !== 1 || r.duration !== 15 || r.voice_mode === 'characters' ||
            registro(registro(r.kling4_trial).fala_2511).modo === 'falado') return false
        const textos = [r.prompt, r.original_idea, r.voiceover_script, v.topic, v.script, p.ideia, p.roteiro, p.cena, p.fala]
        motivo = 'pessoa_real'
        if (figuraNasPistas([textos, r.idea, r.script, r.scene_prompts, r.scenes, r.scene_captions,
          r.dialogue, registro(r.kling4_trial).scene_plan, r.quality_snapshot])) return false
        if (textos.some(t => typeof t === 'string' && semFamosoNoTextoDoMotor2511(t, { contexto: t }) !== t)) return false
        const salvo = registro(registro(r.quality_snapshot).style)
        const anterior = salvo.look ? salvo : deriveStyleAnchor(String(r.prompt ?? v.topic ?? ''))
        motivo = 'visual'
        if (anterior.look !== estilo.look || linha(anterior) !== linha(estilo)) return false
        clipe = limpo ? midiaFal3112(clipes[0]) : null
        motivo = 'foto_indisponivel'
        return true
      },
    })
    if (!origem?.foto) return nada(origem && motivo === 'pedido_invalido' ? 'sem_foto_ou_restrita' : motivo)
    const pedido = [
      'A NEW moment in the same film. Keep the same characters, faces, hair, makeup, clothes, animals, home, lighting and visual style as in the reference pictures.',
      'Show everyone mentioned in scene 1 together, including pets. Introduce new characters as described. Use a new pose and framing. No text, captions, logos or watermarks.',
      'Scene 1: ' + p.cena, 'Action: ' + p.fala,
      'The new episode overrides clothing and location when explicitly requested. Preserve faces, hair and animal identity. Episode brief: ' + p.ideia.slice(0, 1800),
    ].join(' ')
    return { foto: origem.foto, primeira: origem.primeira, clipe, pedido, motivo: clipe ? 'limpo' : 'sem_fim' }
  } catch { return nada('leitura') }
}

function resumo(plano: Plano, fim: boolean) {
  return { fonte: !plano.foto ? 'nada' : fim ? 'abertura+fim' : 'abertura', referencias: !plano.foto ? 0 : fim ? 2 : 1 }
}

export async function ensaioAbertura3112(p: Pedido) {
  const plano = await planejar(p)
  return { ...resumo(plano, !!plano.clipe), motivo: plano.motivo, pedido: plano.pedido }
}

async function dentro<T>(ms: number, executar: (signal: AbortSignal, fim: number) => Promise<T>): Promise<T | null> {
  const ctrl = new AbortController(), fim = Date.now() + ms
  const timer = setTimeout(() => ctrl.abort(), ms)
  try {
    const valor = await Promise.race([executar(ctrl.signal, fim),
      new Promise<null>(resolve => ctrl.signal.addEventListener('abort', () => resolve(null), { once: true }))])
    return ctrl.signal.aborted || Date.now() >= fim ? null : valor
  } finally { clearTimeout(timer); ctrl.abort() }
}

const rede = (signal: AbortSignal): typeof fetch => (url, init) => {
  signal.throwIfAborted()
  return fetch(url, { ...init, signal: init?.signal ? AbortSignal.any([signal, init.signal]) : signal })
}

export async function abrirEpisodio3112(p: Pedido, onPost: () => void, autorizar: () => Promise<boolean>) {
  const inicio = Date.now(), plano = await planejar(p)
  const referencias: string[] = []
  let extracao = 0
  const evento = (resultado: string, motivo: string) => ({
    ...resumo(plano, referencias.length === 2), ms: Date.now() - inicio, resultado, motivo,
  })
  if (!plano.foto || !plano.pedido || !process.env.FAL_KEY) {
    return { foto: null, extracao, evento: evento('hoje', !plano.foto ? plano.motivo : 'sem_chave') }
  }
  if (!await autorizar().catch(() => false)) return { foto: null, extracao, evento: evento('hoje', 'limite') }
  referencias.push(plano.foto)
  if (plano.clipe) {
    const clipe = plano.clipe
    let enviado = false
    const fim = await dentro(6_000, signal => extrairQuadrosParaNudez(clipe, 15, {
      timeoutMs: 6_000,
      fetchImpl: (url, init) => {
        const resposta = rede(signal)(url, init)
        enviado = true
        return resposta
      },
    })).catch(() => null)
    const url = fim && midiaFal3112(fim.quadros.at(-1)?.url)
    extracao = fim?.usd ?? (enviado ? 6 * NUDEZ_FAL_USD_POR_SEGUNDO : 0)
    if (url) referencias.push(url)
  }
  const prompt = plano.pedido
  try {
    const r = await dentro(25_000, async (signal, fim) => {
      const edit = await gerarStillComFolha({
        prompt, imageUrls: referencias, aspect: p.aspect, userId: p.userId, engine: 'episodio', fichas: [], pollWindowMs: 25_000,
        controle: { signal, onPost: () => {
          if (signal.aborted || Date.now() >= fim) throw new Error('prazo')
          onPost()
        } },
      })
      if (!edit.url || signal.aborted || Date.now() >= fim) return { foto: null, motivo: edit.motivo }
      const filme = novoFilmeDoCritico('enforce', { prazo: fim })
      filme.regeracoesRestantes = 0
      const visto = await julgarStillDoFilme({
        indice: 0, url: edit.url, mostra: p.cena, fala: p.fala, prompt, seed: p.seed,
      }, { filme, gerarStill: async () => null, maxRegeracoesCena: 0, fetchImpl: rede(signal) })
      return stillFoiAprovado(visto.relato, edit.url) ? { foto: visto, motivo: 'ok' } : { foto: null, motivo: 'critico' }
    })
    const primeira = r?.foto ? plano.primeira ?? plano.foto : null
    return { foto: r?.foto ?? null, primeira, extracao, evento: evento(r?.foto ? 'aprovada' : 'hoje', r?.motivo ?? 'prazo') }
  } catch { return { foto: null, extracao, evento: evento('hoje', 'falha') } }
}
