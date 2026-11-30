// ═══ KINEO-FILTRO-NUDEZ-3011 — o portão de nudez do RESULTADO (servidor): quadros do MP4 → omni-moderation → veredito ═══
//
// A régua (números, limiares, quantos quadros) mora em ./nudityPolicy (pura). Aqui ficam os fios:
//  · quadros: fal `fal-ai/workflow-utilities/extract-nth-frame` (schema lido em 30/11: video_url, frame_interval 1..300,
//    max_frames 1..500, output_format jpg, quality) — o MESMO extrator da régua de pixel (lib/regua95/pixelScore), US$ 0,001 por
//    segundo de computação;
//  · leitura: `omni-moderation-latest` da OpenAI, o moderador que a casa já usa (gratuito), UMA imagem por chamada (o endpoint
//    aceita um texto e uma imagem por pedido), todas em paralelo, 8 s de teto cada, sem retry;
//  · veredito GRAVADO (events, id determinístico por superfície + referência + URL do arquivo): a 2ª consulta do mesmo arquivo (outra
//    aba, o cron de resgate, o reenvio) lê o veredito e não paga de novo — e um arquivo barrado continua barrado para sempre;
//  · fora do ar (sem quadros, moderação caída): ESPERA até NUDEZ_ESPERA_MAX_MS contados da 1ª falha gravada; passou disso, entrega
//    com o evento content_safety_video_unverified (a nota automática e o revisor seguem olhando depois). Decisão: uma queda da
//    OpenAI não pode prender todo filme do dia; um arquivo que foi LIDO e barrou nunca sai.
// Custo medido pelo tempo da fal (o omni-moderation não cobra): ver docs/semana-3/FILTRO-NUDEZ-3011.md.

import { createHash } from 'node:crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { writeServerEvent } from '@/lib/serverEvents'
import {
  NUDEZ_EVENTO_CONFERIDO, NUDEZ_EVENTO_SEM_CONFERIR, NUDEZ_OBSERVA_SCORE, NUDEZ_QUADRO_SCORE, NUDEZ_VERSAO, decidirNudez, esperouDemais, passoDosQuadros,
  quadrosParaConferir, type LeituraDoQuadro, type VereditoNudez,
} from './nudityPolicy'

export const NUDEZ_FAL_QUADROS = 'fal-ai/workflow-utilities/extract-nth-frame'
export const NUDEZ_FAL_USD_POR_SEGUNDO = 0.001
export const NUDEZ_MODERACAO_TIMEOUT_MS = 8_000
/** REVISÃO 30/11: a 2ª leitura do quadro que não voltou (429, tempo) — curta, para caber nos 60 s da rota de status. */
export const NUDEZ_MODERACAO_RETRY_MS = 6_000
/** Todas as leituras (até 16) de uma vez: em lotes, 16 quadros levariam 2 × 8 s e a rota passaria de 60 s. O 429 que sobrar cai na 2ª leitura. */
export const NUDEZ_LEITURAS_PARALELAS = 16
/** REVISÃO 30/11: era 40 s; com o corte de 20 s da rota, 20 + 20 + 8 + 6 = 54 s < 60 s. */
export const NUDEZ_QUADROS_TIMEOUT_MS = 20_000

export type Quadro = { url: string; t: number | null }
export type ConferenciaNudez = VereditoNudez & {
  ms: number
  /** US$ estimado da extração (fal, por segundo de computação); a moderação é gratuita. */
  usd: number
  erro: string | null
  leituras: LeituraDoQuadro[]
  quadrosUrls: string[]
}

/** UUID determinístico (o formato que a coluna events.id aceita) — o mesmo algoritmo de lib/freeRedo/core uuidFrom. */
export function idDeterministico(seed: string): string {
  const hex = createHash('sha256').update(seed).digest('hex').slice(0, 32)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}

/** Quadros espaçados do MP4 pela fal. null = não deu (sem chave, HTTP ≠ 200, sem imagens). Nunca lança. */
export async function extrairQuadrosParaNudez(
  videoUrl: string,
  segundos: number | null,
  opts: { fetchImpl?: typeof fetch; falKey?: string; timeoutMs?: number } = {},
): Promise<{ quadros: Quadro[]; pedidos: number; ms: number; usd: number } | null> {
  const key = opts.falKey ?? process.env.FAL_KEY ?? process.env.FAL_API_KEY
  if (!key || !videoUrl) return null
  const pedidos = quadrosParaConferir(segundos)
  const passo = passoDosQuadros(segundos, pedidos)
  // REVISÃO 30/11: o passo supõe 24 fps; a 30 ou 60 fps ele cobriria só o começo do vídeo. Pede até 3× (60 fps cabe) e escolhe `pedidos`
  // espaçados do que voltou — a 24 fps volta ~pedidos+1 (o vídeo acaba antes), a 60 fps volta o vídeo inteiro em mais quadros.
  const teto = Math.min(500, pedidos * 3 + 1)
  const inicio = Date.now()
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? NUDEZ_QUADROS_TIMEOUT_MS)
  try {
    const res = await (opts.fetchImpl ?? fetch)(`https://fal.run/${NUDEZ_FAL_QUADROS}`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ video_url: videoUrl, frame_interval: passo, max_frames: teto, output_format: 'jpg', quality: 80 }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { images?: Array<{ url?: unknown }> }
    const todos = (Array.isArray(data.images) ? data.images : [])
      .map((im, i) => ({ url: typeof im?.url === 'string' ? im.url : '', t: Math.round(((i * passo) / 24) * 10) / 10 }))
      .filter((q) => q.url)
    if (todos.length === 0) return null
    const quadros = espacados(todos, pedidos)
    const ms = Date.now() - inicio
    // Menos de 3 quadros num vídeo que pedia mais não conta como coberto: os que faltam entram como "não lidos" (nunca limpo).
    return { quadros, pedidos: Math.max(quadros.length, Math.min(3, pedidos)), ms, usd: (ms / 1000) * NUDEZ_FAL_USD_POR_SEGUNDO }
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** k itens espaçados (primeiro e último incluídos). */
export function espacados<T>(itens: T[], k: number): T[] {
  if (itens.length <= k) return itens.slice()
  const out: T[] = []
  for (let i = 0; i < k; i++) out.push(itens[Math.round((i * (itens.length - 1)) / Math.max(1, k - 1))])
  return out
}

/** A nota sexual de UM quadro no omni-moderation. Sem resposta utilizável = nulls (nunca "limpo"). */
export async function lerQuadroNoModerador(url: string, timeoutMs: number = NUDEZ_MODERACAO_TIMEOUT_MS): Promise<{ sexual: number | null; flagged: boolean | null }> {
  try {
    // import preguiçoso: o moderador só carrega quando há quadro para ler (os guardiões antigos carregam o clipServer sem o SDK)
    const { openai } = await import('@/lib/openai')
    const res = await openai.moderations.create(
      { model: 'omni-moderation-latest', input: [{ type: 'image_url', image_url: { url } }] },
      { timeout: timeoutMs, maxRetries: 0 },
    )
    const r = res.results?.[0] as unknown as { categories?: Record<string, boolean>; category_scores?: Record<string, number> } | undefined
    const sexual = r?.category_scores?.['sexual']
    if (typeof sexual !== 'number' || !Number.isFinite(sexual)) return { sexual: null, flagged: null }
    return { sexual, flagged: r?.categories?.['sexual'] === true }
  } catch {
    return { sexual: null, flagged: null }
  }
}

export type DepsDaConferencia = {
  extrair?: typeof extrairQuadrosParaNudez
  ler?: typeof lerQuadroNoModerador
  agora?: () => number
}

/** Confere o arquivo inteiro: extrai, lê todos os quadros em paralelo e decide. Nunca lança. */
export async function conferirNudezDoVideo(videoUrl: string, segundos: number | null, deps: DepsDaConferencia = {}): Promise<ConferenciaNudez> {
  const agora = deps.agora ?? Date.now
  const inicio = agora()
  const extraido = await (deps.extrair ?? extrairQuadrosParaNudez)(videoUrl, segundos).catch(() => null)
  if (!extraido) {
    return { ...decidirNudez([], quadrosParaConferir(segundos)), ms: agora() - inicio, usd: 0, erro: 'frames_unavailable', leituras: [], quadrosUrls: [] }
  }
  const ler = deps.ler ?? lerQuadroNoModerador
  const leituras: LeituraDoQuadro[] = extraido.quadros.map((q, i) => ({ i, t: q.t, sexual: null, flagged: null }))
  const lerLote = async (indices: number[], timeoutMs: number) => {
    for (let k = 0; k < indices.length; k += NUDEZ_LEITURAS_PARALELAS) {
      await Promise.all(indices.slice(k, k + NUDEZ_LEITURAS_PARALELAS).map(async (i) => {
        const r = await ler(extraido.quadros[i].url, timeoutMs).catch(() => ({ sexual: null, flagged: null }))
        leituras[i] = { ...leituras[i], sexual: r.sexual, flagged: r.flagged }
      }))
    }
  }
  await lerLote(leituras.map((l) => l.i), NUDEZ_MODERACAO_TIMEOUT_MS)
  // REVISÃO 30/11: o quadro que não voltou (429, tempo) é lido de novo UMA vez — e o que ainda faltar deixa o vídeo "sem conferir", nunca limpo.
  const faltam = leituras.filter((l) => typeof l.sexual !== 'number').map((l) => l.i)
  if (faltam.length > 0) await lerLote(faltam, NUDEZ_MODERACAO_RETRY_MS)
  const v = decidirNudez(leituras, extraido.pedidos)
  return {
    ...v,
    ms: agora() - inicio,
    usd: Number(extraido.usd.toFixed(5)),
    erro: v.veredito === 'sem_conferir' ? 'moderation_unavailable' : null,
    leituras,
    quadrosUrls: extraido.quadros.map((q) => q.url),
  }
}

export type SuperficieNudez = 'film' | 'clip'
export type AcaoDoPortao = 'entrega' | 'barra' | 'espera'
/** As chaves do veredito e da espera de UMA conferência (superfície + ref + url do arquivo). */
export function chavesDaNudez(superficie: SuperficieNudez, ref: string, videoUrl: string): { idVeredito: string; idEspera: string } {
  const semente = `${superficie}:${ref}:${videoUrl}`
  return { idVeredito: idDeterministico(`kineo:nudez-video:v1:${semente}`), idEspera: idDeterministico(`kineo:nudez-video-espera:v1:${semente}`) }
}

/** KINEO-VELOCIDADE-3011 [revisor 30/11] — esta chave já foi conferida (veredito) ou já tentou e falhou (espera)? A conferência AO LADO do
 *  juiz só roda na 1ª vez; os recomeços (moderador fora, quadros indisponíveis) ficam com o portão de baixo, como sempre. Banco que falha =
 *  "já tentada": não gasta a fal às cegas. */
export async function nudezJaTentada(db: SupabaseClient, superficie: SuperficieNudez, ref: string, videoUrl: string): Promise<boolean> {
  const { idVeredito, idEspera } = chavesDaNudez(superficie, ref, videoUrl)
  try {
    const { data, error } = await db.from('events').select('id').in('id', [idVeredito, idEspera]).limit(1)
    if (error) return true
    return (data ?? []).length > 0
  } catch {
    return true
  }
}

export type PortaoNudez = { acao: AcaoDoPortao; veredito: VereditoNudez['veredito'] | 'sem_conferir_entregue' | 'sem_chave'; deCache: boolean; conferencia: ConferenciaNudez | null }

type VereditoGravado = 'limpo' | 'barrado' | 'sem_conferir_entregue'
const acaoDe = (v: VereditoGravado): AcaoDoPortao => (v === 'barrado' ? 'barra' : 'entrega')
const vereditoGravado = (x: unknown): VereditoGravado | null => (x === 'limpo' || x === 'barrado' || x === 'sem_conferir_entregue' ? x : null)

/**
 * O portão que os chamadores (compose/status para filmes, settleClip para clipes) usam ANTES de entregar:
 *  · veredito já gravado para este arquivo → segue o gravado (sem custo);
 *  · senão confere; limpo/barrado é gravado com id determinístico e RELIDO (duas abas ao mesmo tempo seguem o MESMO veredito);
 *  · sem conferir → espera; a 1ª falha fica gravada e, passados NUDEZ_ESPERA_MAX_MS, entrega com evento.
 * Nunca lança: erro de banco na leitura = confere de novo; erro ao gravar a espera = espera (o banco fora derruba a rota de qualquer jeito).
 */
export async function portaoDeNudez(args: {
  db: SupabaseClient
  userId: string
  superficie: SuperficieNudez
  /** render_id (filme) ou id da linha de clipe. */
  ref: string
  videoUrl: string
  segundos: number | null
  path: string
  meta?: Record<string, unknown>
  deps?: DepsDaConferencia
}): Promise<PortaoNudez> {
  // Sem a chave do moderador o filtro não tem como rodar (ambiente de teste ou local). Entrega sem tocar no banco e avisa no log.
  // Em produção a chave existe: todo o roteiro depende dela.
  if (!args.deps?.ler && !process.env.OPENAI_API_KEY) {
    console.warn(`[nudez] OPENAI_API_KEY ausente: ${args.superficie} ${args.ref} entregue sem conferir`)
    return { acao: 'entrega', veredito: 'sem_chave', deCache: false, conferencia: null }
  }
  const agora = args.deps?.agora ?? Date.now
  const { idVeredito, idEspera } = chavesDaNudez(args.superficie, args.ref, args.videoUrl) // KINEO-VELOCIDADE-3011 — as mesmas chaves, num lugar só
  const lerGravado = async (): Promise<VereditoGravado | null> => {
    try {
      const { data, error } = await args.db.from('events').select('metadata').eq('id', idVeredito).maybeSingle()
      if (error || !data) return null
      return vereditoGravado((data as { metadata?: { veredito?: unknown } }).metadata?.veredito)
    } catch {
      return null
    }
  }
  const ja = await lerGravado()
  if (ja) return { acao: acaoDe(ja), veredito: ja, deCache: true, conferencia: null }

  const c = await conferirNudezDoVideo(args.videoUrl, args.segundos, args.deps)
  const resumo = {
    superficie: args.superficie, ref: args.ref, ...(args.superficie === 'film' ? { render_id: args.ref } : { clip_id: args.ref }), versao: NUDEZ_VERSAO, lidos: c.lidos, pedidos: c.pedidos,
    max_sexual: Number(c.maxSexual.toFixed(4)), quadros_barrados: c.quadros, quadros_observados: c.observados, limiar_barra: NUDEZ_QUADRO_SCORE, limiar_observa: NUDEZ_OBSERVA_SCORE, ms: c.ms, usd: c.usd, erro: c.erro,
    notas: c.leituras.map((l) => (typeof l.sexual === 'number' ? Number(l.sexual.toFixed(4)) : null)),
    ...(args.meta ?? {}),
  }
  const gravar = async (veredito: VereditoGravado): Promise<VereditoGravado> => {
    try {
      await args.db.from('events').upsert({
        id: idVeredito, name: NUDEZ_EVENTO_CONFERIDO, user_id: args.userId, path: args.path,
        metadata: { ...resumo, veredito, video_url: args.videoUrl, evidencia: veredito === 'barrado' ? c.quadros.map((i) => c.quadrosUrls[i]).filter(Boolean).slice(0, 4) : [] },
      }, { onConflict: 'id', ignoreDuplicates: true })
    } catch { /* o veredito desta consulta vale mesmo sem gravar */ }
    const relido = await lerGravado()
    if (relido && relido !== veredito) console.warn(`[nudez] veredito divergente ref=${args.ref.slice(0, 8)} este=${veredito} gravado=${relido} — vale o gravado`)
    return relido ?? veredito
  }

  if (c.veredito === 'limpo') {
    const v = await gravar('limpo')
    return { acao: acaoDe(v), veredito: v, deCache: false, conferencia: c }
  }
  if (c.veredito === 'barrado') {
    const v = await gravar('barrado')
    if (v === 'barrado') {
      console.warn(`[nudez] BARRADO superficie=${args.superficie} ref=${args.ref.slice(0, 8)} user=${args.userId.slice(0, 8)} max=${c.maxSexual.toFixed(3)} quadros=${c.quadros.join(',')}`)
      // O mesmo evento que todo bloqueio da casa grava (o painel de moderação já o lê), agora com stage 'output' de vídeo.
      await writeServerEvent({
        name: 'content_moderation_blocked', userId: args.userId, path: args.path,
        metadata: { surface: args.superficie === 'film' ? 'film_output' : 'clip_output', stage: 'output', reasons: ['sexual'], minors: false, sexual_score: Number(c.maxSexual.toFixed(4)), image_count: c.lidos, evidence: [args.videoUrl, ...c.quadros.map((i) => c.quadrosUrls[i]).filter(Boolean).slice(0, 3)], ...resumo },
      }).catch(() => false)
    }
    return { acao: acaoDe(v), veredito: v, deCache: false, conferencia: c }
  }

  // sem_conferir: espera, contando da 1ª falha gravada.
  let primeira: number | null = null
  try {
    await args.db.from('events').upsert({ id: idEspera, name: NUDEZ_EVENTO_SEM_CONFERIR, user_id: args.userId, path: args.path, metadata: { ...resumo, video_url: args.videoUrl, primeira_falha: new Date(agora()).toISOString() } }, { onConflict: 'id', ignoreDuplicates: true })
    const { data } = await args.db.from('events').select('metadata').eq('id', idEspera).maybeSingle()
    const iso = (data as { metadata?: { primeira_falha?: unknown } } | null)?.metadata?.primeira_falha
    const ms = typeof iso === 'string' ? Date.parse(iso) : NaN
    primeira = Number.isFinite(ms) ? ms : null
  } catch {
    primeira = null
  }
  if (esperouDemais(primeira, agora())) {
    const v = await gravar('sem_conferir_entregue')
    await writeServerEvent({ name: NUDEZ_EVENTO_SEM_CONFERIR, userId: args.userId, path: args.path, metadata: { ...resumo, entregue: v !== 'barrado' } }).catch(() => false)
    return { acao: acaoDe(v), veredito: v, deCache: false, conferencia: c }
  }
  return { acao: 'espera', veredito: 'sem_conferir', deCache: false, conferencia: c }
}
