import { reporMapa0201 } from '@/lib/mapaPrivado0201'
import { cabemPerdas3112 } from '@/lib/limiteCampanha3012'
import { custo0201, entradaDireta0201, MOTORES_0201, type Direto0201 } from './motorPadrao0201'
import { falha0201, motivo0201, type Origem0201 } from './registroMotor0201'
import { filaComAviso3112 } from './filaComAviso3112'
import { endereco3112 } from './aviso3112'
import { submitGeminiTrialVideo, type EntradaGeminiSimples } from './geminiNaEsteira2511'
import { SILENCIO_2912 } from './motorCaiu2912'
import { mudarMotor0201, type CinematicClaim } from './claim'
import { daFal, type Args, type Estado } from './rascunho0101'
import type { Kling4TrialAdvance } from '../kling4TrialAsyncStatus'

type Conta = Pick<Args, 'db' | 'userId' | 'generationId'>
type Dados = {
  prontoEm?: number; buscarEm?: number
  motor: Direto0201; gemini: string; gratis: boolean; id: string; fila?: string
  entrada: EntradaGeminiSimples; rascunho?: Estado; desde?: number; bloqueado?: boolean
}
export type Envio0201 = {
  dados?: Dados & { direta: ReturnType<typeof entradaDireta0201> }
  origem?: Origem0201; recusado?: boolean; bloqueado?: boolean
  inicioGemini?: string; falhaGemini?: boolean
}

async function teto(a: Conta, motor: Direto0201, acao: 'reservar' | 'soltar' | 'entregar') {
  try {
    const r = await a.db.rpc('motor_filme_0201', { p_user_id: a.userId, p_job_id: a.generationId, p_motor: motor, p_acao: acao })
    return !r.error && r.data?.code === 'ok'
  } catch { return false }
}

// Só os campos de diagnóstico do fornecedor. Um motivo adicional precisa ser permitido também.
function falhaDaFila(erro: unknown) {
  const motivos: string[] = []
  function ler(x: unknown): void {
    if (Array.isArray(x)) return x.forEach(ler)
    if (x && typeof x === 'object') {
      for (const [k, v] of Object.entries(x)) {
        // Dados da fila e ecos da entrada não descrevem a recusa.
        if (/^(?:request_id|status|status_code|logs|metrics|timings|queue_position|loc|input|prompt|url|.*_url|timestamp|created_at|updated_at)$/i.test(k)) continue
        ler(v)
      }
    } else if (typeof x === 'string' && x.trim()) {
      motivos.push(x.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, ''))
    }
  }
  if (typeof erro === 'string') {
    try { erro = JSON.parse(erro) } catch { /* Texto simples. */ }
  }
  ler(erro)
  const generico = /^(?:content policy(?: violation)?|content (?:rejected|blocked|moderation|filter|violation)|policy violation|safety filter)$/
  const permitido = /^(?:celebrity|famous (?:person|character)|public figure|politician|political figure|protected (?:character|brand|trademark)|copyright(?:ed character| infringement)?|brand|trademark)(?: violation)?$/
  const tecnico = /^(?:(?:http )?\d{3}[: ]*)?(?:failure|(?:unknown |internal |server )?error|bad request|invalid request|not found|unprocessable entity|(?:generation |request |gateway )?(?:failed|timeout|timed out)|(?:the )?queue (?:full|is full)|internal server error|service unavailable|rate limit(?: exceeded)?|too many requests)?(?:[.,] (?:please )?try again later)?$/
  const semGeracao = /^(?:no (?:video )?generation|(?:video )?generation (?:was )?(?:not started|refused|rejected)|no video (?:was )?generated|video (?:was )?not generated)$/
  const razoes = motivos.filter(m => !tecnico.test(m) && !semGeracao.test(m))
  if (!razoes.length) return motivos.some(m => semGeracao.test(m)) ? 'sem_geracao' : 'falha'
  return razoes.every(m => generico.test(m) || permitido.test(m.replace(/^content policy violation[: ]+/, '')))
    ? 'recusa_conteudo' : 'bloqueado'
}
export async function enviar0201(a: Conta, estado: Envio0201, motor: Direto0201, gemini: string, entrada: EntradaGeminiSimples,
  gratis: boolean, onPost: () => void, abertura: string | null, expandir?: (texto: string) => string, pais?: string | null) {
  const e = entrada as unknown as { image_url?: string; image_urls?: string[]; aspect_ratio?: string }
  const foto = e.image_urls === undefined ? e.image_url : !e.image_url && e.image_urls?.length === 1 ? e.image_urls[0] : undefined
  if (!abertura || foto !== abertura) return
  const key = process.env.FAL_KEY
  if (!foto || !foto.startsWith('https://') || !key || entrada.duration !== 15) return
  if (gratis && !await cabemPerdas3112(a.db, pais ?? null, new Date().toISOString().slice(0, 10),
    undefined, Math.ceil(MOTORES_0201[motor].micros * entrada.duration / 1000))) return
  if (gratis && !await teto(a, motor, 'reservar')) return
  const model = MOTORES_0201[motor].modelo
  const body = entradaDireta0201(motor, foto, entrada.prompt, e.aspect_ratio === '16:9' ? '16:9' : '9:16')
  const submittedAt = new Date(Date.now()).toISOString()
  onPost()
  const resp = await fetch(filaComAviso3112('https://queue.fal.run/' + model), {
    method: 'POST', headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000), body: JSON.stringify(expandir ? { ...body, prompt: expandir(body.prompt) } : body), cache: 'no-store', redirect: 'error',
  }).catch(() => null)
  const data = resp?.ok ? await resp.json().catch(() => null) : await resp?.text().catch(() => '')
  if (!resp?.ok || !data?.request_id || typeof data.request_id !== 'string' || data.request_id.length > 512) {
    const recusado = !!resp && resp.status >= 400 && resp.status < 500 && resp.status !== 408
    if (recusado && gratis) await teto(a, motor, 'soltar')
    const falha = resp && resp.status < 500 && resp.status !== 408 && resp.status !== 429 ? falhaDaFila(data) : 'falha'
    if (falha === 'bloqueado') estado.bloqueado = true
    const motivo = estado.bloqueado || falha === 'recusa_conteudo' ? 'recusa_conteudo' : 'falha'
    estado.origem = { motor, envio: submittedAt, motivo, ...(!recusado && { custo_usd: custo0201(motor) }) }
    estado.recusado = recusado
    return
  }
  // A fila pode consolidar variantes em um mesmo endpoint de consulta.
  const fila = typeof data.response_url === 'string' && /^https:\/\/queue\.fal\.run\/[a-zA-Z0-9._/-]+$/.test(data.response_url) &&
    data.response_url.startsWith('https://queue.fal.run/' + model.split('/')[0] + '/') &&
    data.response_url.endsWith('/requests/' + encodeURIComponent(data.request_id)) && !data.response_url.includes('..') ? data.response_url : undefined
  estado.dados = { motor, gemini, entrada, direta: body, gratis, id: data.request_id, ...(fila && { fila }) }
  return { requestId: data.request_id as string, model, submittedAt }
}

// Só o claim assinado conserva a entrada de reserva. A primeira fila não tem etapa de ampliação.
export function marcar0201(m: Record<string, unknown>, dados: NonNullable<Envio0201['dados']>) {
  const corrida = m.motor_2912 as { rascunho_0101?: Estado }
  const { rascunho_0101, ...resto } = corrida
  const { direta, ...reserva } = dados
  delete m.tentativa_0101
  Object.assign(m, { motor_0201: { ...reserva, rascunho: rascunho_0101 }, motor_2912: resto,
    engine_used: dados.motor, motor_do_clipe: dados.motor, reserva_usd_0201: m.cost_usd, cost_usd: custo0201(dados.motor) })
}

function enderecoDoPedido(d: Dados) {
  return d.fila ?? 'https://queue.fal.run/' + MOTORES_0201[d.motor].modelo.split('/').slice(0, 2).join('/') + '/requests/' + encodeURIComponent(d.id)
}

const JANELA_ARQUIVO = 90_000
async function consultar(d: Dados, now: number) {
  const base = enderecoDoPedido(d)
  const get = (s: string) => fetch(base + s, { headers: { Authorization: 'Key ' + process.env.FAL_KEY },
    signal: AbortSignal.timeout(d.prontoEm === undefined ? 8000 : Math.min(8000, d.prontoEm + JANELA_ARQUIVO - now)), cache: 'no-store', redirect: 'error' })
  const falha = (x: unknown, concluido = false) => {
    const f = falhaDaFila(x)
    if (f === 'sem_geracao') return 'falha'
    if (concluido && f === 'falha') return 'sem_arquivo'
    if (concluido && f === 'bloqueado' && motivo0201(x) !== 'recusa_conteudo') return 'bloqueado_pago'
    return f
  }
  if (d.prontoEm === undefined) {
    const status = await get('/status')
    if (!status.ok) {
      const erro = await status.text()
      return [400, 403, 422].includes(status.status) ? falha(erro) : null
    }
    const s = await status.json()
    if (s?.request_id !== d.id) return null
    if (s.status !== 'COMPLETED') return s.status === 'FAILED' || s.error ? falha(s) : null
    if (s.error || s.error_type || s.detail) {
      const erro = falha(s, true)
      if (erro !== 'sem_arquivo') return erro
    }
  } else if (now >= d.prontoEm + JANELA_ARQUIVO) return 'sem_arquivo'
  try {
    const res = await get('')
    if (!res.ok) {
      const erro = await res.text()
      if ([400, 403, 422].includes(res.status)) return falha(erro, true)
      return 'sem_arquivo'
    }
    const data = await res.json()
    if (!data?.error && !data?.error_type && !data?.detail && daFal(data?.video?.url)) return { url: data.video.url as string }
    return falha(data, true)
  } catch { /* A consulta do arquivo pode falhar depois da conclusão. */ }
  return 'sem_arquivo'
}

export async function avancar0201(a: Args & { now?: number }): Promise<Kling4TrialAdvance> {
  const c = a.claim, m = c.response!.kling4_trial as Record<string, unknown>
  const d = m.motor_0201 as Dados
  const aguardar = (claim = c): Kling4TrialAdvance => ({ kind: 'pending', claim })
  const parar = (claim: CinematicClaim, bloqueado: boolean): Kling4TrialAdvance => ({
    kind: 'fallback_empty', claim, falhaKling: { requestId: d.id, model: c.falModels[0] }, ...(bloqueado && { motivo: 'conteudo' }),
  })
  if (c.falRequestIds.length !== 1 || c.falRequestIds[0] !== d.id || c.falModels[0] !== MOTORES_0201[d.motor]?.modelo) return aguardar()
  const url = c.authorizedCompletedUrls[0]
  if (url) return { kind: 'kling_done', claim: c, url }
  const now = a.now ?? Date.now()
  if (d.bloqueado) return parar(c, true)
  if (d.desde) return now - d.desde < 30000 ? aguardar() : parar(c, false)
  if (d.buscarEm && now < d.buscarEm) return aguardar()
  const resultado = await consultar(d, now).catch(() => null)
  const prontoEm = d.prontoEm ?? now
  if (resultado === 'sem_arquivo' && now < prontoEm + JANELA_ARQUIVO) {
    const buscarEm = Math.min(now + 3000, prontoEm + JANELA_ARQUIVO)
    const salvo = await mudarMotor0201(a, { ...m, motor_0201: { ...d, prontoEm, buscarEm } })
    return aguardar(salvo.ok ? salvo.claim : c)
  }
  if (resultado && typeof resultado === 'object') {
    const salvo = await mudarMotor0201(a, m, { url: resultado.url })
    if (!salvo.ok) return aguardar()
    if (d.gratis) await teto(a, d.motor, 'entregar')
    return { kind: 'kling_done', claim: salvo.claim, url: resultado.url }
  }
  if (!resultado && now - Date.parse(String(m.submitted_at)) < SILENCIO_2912) return aguardar()
  const bloqueado = resultado === 'bloqueado' || resultado === 'bloqueado_pago'
  const vez = await mudarMotor0201(a, { ...m, motor_0201: { ...d, desde: now, bloqueado } })
  if (!vez.ok) return aguardar()
  // Um cancelamento incerto conserva a reserva, pois a fila pode já estar processando o clipe.
  const cancelado = !resultado && await fetch(enderecoDoPedido(d) + '/cancel', {
    method: 'PUT', headers: { Authorization: 'Key ' + process.env.FAL_KEY }, signal: AbortSignal.timeout(5000),
    redirect: 'error', cache: 'no-store',
  }).then(async r => r.ok && (await r.json()).status === 'CANCELLED').catch(() => false)
  // O teto já inclui os dois envios. Só retirar o adicional se a fila confirmou a recusa ou o cancelamento.
  const pago = resultado === 'bloqueado_pago' || resultado === 'sem_arquivo' || (!resultado && !cancelado)
  if (!pago && d.gratis) await teto(a, d.motor, 'soltar')
  const origem: Origem0201 = { motor: d.motor, envio: String(m.submitted_at), ...(pago && { custo_usd: custo0201(d.motor) }),
    motivo: bloqueado ? 'recusa_conteudo' : resultado === 'sem_arquivo' ? 'falha' : resultado ?? 'prazo' }
  if (bloqueado) {
    await falha0201(a, d.motor, origem.motivo, 'fila', null, !pago)
    return parar(vez.claim, true)
  }
  const perfil = await Promise.resolve(a.db.from('profiles').select('email').eq('id', a.userId).maybeSingle()).catch(() => null)
  const aviso = endereco3112('fal', a.userId, a.generationId, perfil?.data?.email)
  const entrada = d.rascunho ? { ...d.entrada, resolution: '360p' as const } : d.entrada
  let recusa: string | undefined
  const job = await submitGeminiTrialVideo(await reporMapa0201(a.userId, entrada), { onRecusa: (_, texto) => { recusa = texto }, apiKey: process.env.FAL_KEY ?? '', fetchImpl: (url, init) => {
    const fila = new URL(String(url))
    if (aviso) fila.searchParams.set('fal_webhook', aviso)
    return fetch(fila.href, init)
  } }, d.gemini).catch(() => null)
  if (!job) {
    await falha0201(a, d.motor, origem.motivo, 'fila', null, !pago)
    await falha0201(a, 'gemini', motivo0201(recusa), 'envio', null, recusa !== undefined)
    return parar(vez.claim, false)
  }
  const { motor_0201, reserva_usd_0201, ...antigo } = m
  const reserva = { ...antigo, origem_0201: origem, ...(d.rascunho && { tentativa_0101: now }),
    cost_usd: reserva_usd_0201, reserva_0201: d.id, gemini_modelo: d.gemini, engine_used: 'kling4', motor_do_clipe: 'gemini_omni_flash', original_request_id: job.requestId,
    submitted_at: job.submittedAt, motor_2912: { ...(m.motor_2912 as object), primeiro: job.requestId, anteriores: [d.id],
      ...(d.rascunho && { rascunho_0101: { ...d.rascunho, inicio: now } }) } }
  const salvo = await mudarMotor0201({ ...a, claim: vez.claim }, reserva, { job, entrada: d.entrada })
  await falha0201(a, d.motor, origem.motivo, 'fila', 'gemini', !pago)
  return aguardar(salvo.ok ? salvo.claim : vez.claim)
}
