import { reservarEnvio0201 } from '@/lib/limiteCampanha3012'
import { reporMapa0201 } from '@/lib/mapaPrivado0201'
import type { CinematicClaim, CinematicClaimMutation } from './claim'
import type { Kling4TrialAdvance } from '@/lib/kling4TrialAsyncStatus'
import { waitUntilDaRequisicao } from '@/lib/posResposta'
import { idDaVez } from '@/lib/cronLease'
import { conferirNudezDoVideo } from '@/lib/safety/videoNudity'
import { aplicarCorrecao0101, conferirClipe0101, escolherTomada0101, type ResultadoConferente0101 } from './conferente0101'
import { ampliar0101, daFal, PRAZO_0101, type Args, type Estado } from './rascunho0101'
import { endereco3112 } from './aviso3112'
import { pollGeminiTrialVideo, submitGeminiTrialVideo } from './geminiNaEsteira2511'
import { usaTeto2912 } from './motorCaiu2912'

export const MAX_REGRAVACOES_GRATIS_0101 = 30
const LEITURA = 0.06
const FILMAGEM = 0.41
const EXTRA_MS = 100_000

type Leitura = Pick<ResultadoConferente0101, 'ms' | 'motivo'> & { tipos: string[] }
type Fase = 'filtro' | 'lendo' | 'enviando' | 'filmando' | 'conferindo' | 'ampliando' | 'aguardando' | 'original'
export type Revisao = {
  fase: Fase
  desde: number
  limite: number
  extra: number
  primeiraLeitura?: Leitura
  segundaLeitura?: Leitura
  refazendo?: boolean
  pedido?: string
  filmando?: number
  filmagemMs?: number
  garantia?: string
  primeiraFim?: number
  segunda?: string
  ampliacao?: string
  inicioAmpliacao?: number
  corteMs?: number
  escolhida?: 'primeira' | 'segunda'
}

const resumo = (r: ResultadoConferente0101): Leitura => ({
  tipos: r.achados.map(a => a.tipo), ms: r.ms, motivo: r.motivo,
})

// A chave única de events arbitra as últimas vagas entre servidores. Na dúvida, fica a primeira tomada.
async function reservar(args: Args) {
  if (!usaTeto2912(args.claim.response!.kling4_trial as Record<string, unknown>)) return true
  const dia = new Date(Date.now()).toISOString().slice(0, 10)
  const vagas = Array.from({ length: MAX_REGRAVACOES_GRATIS_0101 }, (_, i) => idDaVez('regrava:' + dia + ':' + i))
  const ocupadas = await args.db.from('events').select('id').in('id', vagas)
  if (ocupadas.error || !ocupadas.data) return false
  const usadas = new Set(ocupadas.data.map(v => v.id))
  for (const id of vagas) {
    if (usadas.has(id)) continue
    const r = await args.db.from('events').insert({ id, user_id: args.userId, session_id: args.generationId,
      path: '/api/cinematic-clip-status', name: 'vaga_regrava_0101', metadata: { dia } })
    if (!r.error) return true
    if (r.error.code !== '23505') return false
  }
  return false
}

export async function registrar(args: Args, e: Estado, fim: number, custo: number) {
  const s = e.revisao!
  await args.db.from('events').insert({ id: idDaVez('regrava0101:' + args.claim.id),
    user_id: args.userId, session_id: args.generationId, name: 'regrava_0101', path: '/api/cinematic-clip-status',
    metadata: { primeira: s.primeiraLeitura ?? null, segunda: s.segundaLeitura ?? null,
      tomada: s.escolhida ?? 'primeira', filmagem_ms: s.filmagemMs ?? null, total_ms: fim - e.pronto!,
      primeira_ampliacao_ms: e.ampliando && s.primeiraFim ? s.primeiraFim - e.ampliando : null,
      segunda_ampliacao_ms: s.inicioAmpliacao ? fim - s.inicioAmpliacao : null, segundo_corte_ms: s.corteMs ?? null,
      extra_usd: Number(s.extra.toFixed(2)), custo_usd: custo } })
}

type Salvar = (c: CinematicClaim, e: Estado) => Promise<CinematicClaimMutation | null>
type Finalizar = (c: CinematicClaim, e: Estado, url?: string) => Promise<Kling4TrialAdvance>

export async function avancar(args: Args, anterior: Estado, clipe: string | undefined, gravar: Salvar, finalizar: Finalizar): Promise<Kling4TrialAdvance> {
  let c = args.claim
  const agora = Date.now()
  const pronto = anterior.pronto ?? agora
  const teto = Date.parse(c.startedAt) + 720_000
  const normal = Math.min(teto, pronto + PRAZO_0101)
  const s: Revisao = anterior.revisao ? { ...anterior.revisao } : { fase: 'filtro', limite: normal, desde: agora, extra: 0 }
  const e: Estado = { ...anterior, clipe: anterior.clipe ?? clipe, pronto, revisao: s }
  const pendente = (): Kling4TrialAdvance => ({ kind: 'pending', claim: c })
  const chave = process.env.FAL_KEY ?? ''
  const restante = () => s.limite - Date.now()
  const salvar = async (fase: Fase) => {
    if (s.fase !== fase) s.desde = Date.now()
    s.fase = fase
    const r = await gravar(c, { ...e, revisao: { ...s } })
    if (!r?.ok) return false
    c = r.claim
    return true
  }
  const terminar = (ampliado?: string) => finalizar(c, e, s.escolhida === 'segunda' ? ampliado : s.garantia)
  const consultar = (id: string, limite: number) => pollGeminiTrialVideo(id, { apiKey: chave,
    fetchImpl: (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(Math.max(1, Math.min(8000, limite - Date.now()))) }),
  }).catch(() => null)
  const ler = (url: string) => conferirClipe0101({ clipe: url, roteiro: e.roteiro!, chave,
    sinal: AbortSignal.timeout(Math.max(1, restante())) }).catch(() => null)
  const limpa = async (url: string) => (await conferirNudezDoVideo(url, 15).catch(() => null))?.veredito === 'limpo'
  const guardarGarantia = (up: Awaited<ReturnType<typeof consultar>> | null) => {
    if (s.primeiraFim || (up?.status !== 'done' && up?.status !== 'failed' && Date.now() < normal)) return false
    s.primeiraFim = Math.min(Date.now(), normal)
    if (up?.status === 'done' && daFal(up.url) && Date.now() < normal) s.garantia = up.url
    s.limite = Math.min(s.limite, s.primeiraFim + EXTRA_MS)
    return true
  }
  const primeira = async () => {
    s.refazendo = false
    s.escolhida = 'primeira'
    if (s.primeiraFim || !e.pedido || Date.now() >= normal) return terminar()
    s.limite = normal
    await salvar('original')
    return pendente()
  }
  const rodar = async (trabalho: Promise<Kling4TrialAdvance>) => {
    // Mesmo sem waitUntil, uma indisponibilidade da revisão não vira falha do motor.
    trabalho = trabalho.catch(() => pendente())
    const manter = waitUntilDaRequisicao()
    if (!manter) return trabalho
    try { manter(trabalho) } catch { return trabalho }
    return pendente()
  }

  async function iniciar() {
    // Grava o recibo da ampliação mesmo se o processo cair durante a leitura.
    const leitura = ler(e.clipe!)
    await ampliar0101(args, e, e.clipe!, normal).catch(() => {})
    if (!e.pedido) s.primeiraFim = Date.now()
    if (!await salvar('lendo')) return pendente()
    const r = await leitura
    if (r) s.primeiraLeitura = resumo(r)
    const entradas = c.response?.scene_fal_inputs
    const pedido = Array.isArray(entradas) && entradas[0]
    if (r?.veredito !== 'regrava' || !pedido || typeof pedido.prompt !== 'string' ||
        pedido.resolution !== '720p' || pedido.duration !== 15 || restante() <= 0) return primeira()
    const original = await reporMapa0201(args.userId, pedido)
    const prompt = aplicarCorrecao0101(original.prompt, r.correcao)
    if (prompt === original.prompt || prompt.length > 20000) return primeira()
    const perfil = await args.db.from('profiles').select('email').eq('id', args.userId).maybeSingle()
    const aviso = endereco3112('fal', args.userId, args.generationId, perfil.data?.email)
    if (!aviso || !await reservar(args).catch(() => false) || restante() <= 0) return primeira()
    if (usaTeto2912(c.response!.kling4_trial as Record<string, unknown>) && !await reservarEnvio0201(args, 'refilmagem')) return primeira()
    s.limite = Math.min(teto, (s.primeiraFim ?? normal) + EXTRA_MS)
    s.refazendo = true
    s.extra += FILMAGEM
    s.filmando = Date.now()
    if (!await salvar('enviando')) return pendente()
    if (restante() <= 0) return terminar()
    const job = await submitGeminiTrialVideo({ ...pedido, prompt, resolution: '360p' }, {
      apiKey: chave, prazoDoReciboMs: Math.min(10000, restante()),
      fetchImpl: (url, init) => {
        const fila = new URL(String(url))
        fila.searchParams.set('fal_webhook', aviso)
        return fetch(fila.href, init)
      },
    }, c.falModels[0]).catch(() => null)
    if (!job) return primeira()
    s.pedido = job.requestId
    await salvar('filmando')
    return pendente()
  }

  async function conferirSegunda(url: string) {
    if (!await limpa(url) || restante() <= 0) return primeira()
    s.extra += LEITURA
    if (!await salvar('conferindo')) return pendente()
    const leitura = ler(url)
    // Enquanto o conferente ocupa a vez, o próprio dono guarda a primeira ampliação.
    while (!s.primeiraFim && e.pedido && Date.now() < normal) {
      let timer: ReturnType<typeof setTimeout> | undefined
      const verificar = new Promise<boolean>(resolve => {
        timer = setTimeout(() => resolve(true), Math.min(5000, normal - Date.now()))
      })
      const consultarAgora = await Promise.race([leitura.then(() => false), verificar])
      clearTimeout(timer)
      if (!consultarAgora || Date.now() >= normal) break
      if (guardarGarantia(await consultar(e.pedido, normal)) && !await salvar('conferindo')) return pendente()
    }
    const r = await leitura
    if (r) s.segundaLeitura = resumo(r)
    const a = s.primeiraLeitura!
    if (escolherTomada0101({ motivo: a.motivo, achados: a.tipos }, r).qual !== 'segunda') return primeira()
    s.segunda = url
    s.escolhida = 'segunda'
    s.refazendo = false
    if (restante() <= 0) return terminar()
    s.extra += 0.62 + e.corteUsd
    if (!await salvar('ampliando')) return pendente()
    const nova: Estado = { inicio: Date.now(), corteUsd: e.corteUsd }
    await ampliar0101(args, nova, url, s.limite).catch(() => {})
    if (!nova.ampliando) s.extra -= 0.62
    s.corteMs = nova.corteMs
    s.inicioAmpliacao = nova.ampliando
    if (!nova.pedido || restante() <= 0) return terminar()
    s.ampliacao = nova.pedido
    await salvar('aguardando')
    return pendente()
  }

  if (!anterior.pronto) {
    if (!await salvar('filtro')) return pendente()
    if (restante() <= 0 || !await limpa(e.clipe!) || restante() <= 0) return terminar()
    e.limpo = true
    s.extra = LEITURA
    if (!await salvar('lendo')) return pendente()
    return rodar(iniciar())
  }
  if (restante() <= 0) return terminar()
  // As fases com efeito externo nunca são repetidas, mesmo sem recibo após uma interrupção.
  const emCurso = { filtro: 30000, lendo: 40000, enviando: 12000, conferindo: 65000, ampliando: 35000 }
  if (s.fase in emCurso) {
    if (agora - s.desde < emCurso[s.fase as keyof typeof emCurso]) return pendente()
    return s.escolhida === 'segunda' ? terminar() : primeira()
  }
  if (s.fase === 'aguardando') {
    const [up, anterior] = await Promise.all([
      consultar(s.ampliacao!, s.limite),
      !s.primeiraFim && e.pedido && agora < normal ? consultar(e.pedido, normal) : null,
    ])
    const mudou = guardarGarantia(anterior)
    if (restante() <= 0 || up?.status === 'failed') return terminar()
    if (up?.status === 'done') return terminar(up.url ?? undefined)
    if (mudou) await salvar('aguardando')
    return pendente()
  }

  const [up, nova] = await Promise.all([
    !s.primeiraFim && e.pedido && agora < normal ? consultar(e.pedido, normal) : null,
    s.fase === 'filmando' ? consultar(s.pedido!, s.limite) : null,
  ])
  const mudou = guardarGarantia(up)
  if (s.fase === 'original') return s.primeiraFim ? terminar() : pendente()
  if (restante() <= 0 || nova?.status === 'failed') return primeira()
  if (nova?.status === 'done') {
    if (!daFal(nova.url)) return primeira()
    s.filmagemMs = Date.now() - s.filmando!
    if (!await salvar('conferindo')) return pendente()
    return rodar(conferirSegunda(nova.url))
  }
  if (mudou) await salvar('filmando')
  return pendente()
}
