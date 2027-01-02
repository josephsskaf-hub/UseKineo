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

// Somente a resposta de falha do fornecedor, nunca o texto do pedido.
function protegido(erro: unknown) {
  return /minor|under.?age|child|csam|pedoph|menor|nudi|nude|naked|sexual|nsfw|explicit|harm|damage|injury|violence|violent|gore|dano|suicid|abuse|unsafe/i.test(JSON.stringify(erro ?? '').replace(/https?:\/\/[^" ]+/g, ''))
}
export async function enviar0201(a: Conta, estado: Envio0201, motor: Direto0201, gemini: string, entrada: EntradaGeminiSimples,
  gratis: boolean, onPost: () => void) {
  const e = entrada as unknown as { image_url?: string; image_urls?: string[]; aspect_ratio?: string }
  const foto = e.image_url ?? (e.image_urls?.length === 1 ? e.image_urls[0] : undefined)
  const key = process.env.FAL_KEY
  if (!foto || !foto.startsWith('https://') || !key || entrada.duration !== 15) return
  if (gratis && !await teto(a, motor, 'reservar')) return
  const model = MOTORES_0201[motor].modelo
  const body = entradaDireta0201(motor, foto, entrada.prompt, e.aspect_ratio === '16:9' ? '16:9' : '9:16')
  const submittedAt = new Date(Date.now()).toISOString()
  onPost()
  const resp = await fetch(filaComAviso3112('https://queue.fal.run/' + model), {
    method: 'POST', headers: { Authorization: 'Key ' + key, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000), body: JSON.stringify(body), cache: 'no-store', redirect: 'error',
  }).catch(() => null)
  const data = resp?.ok ? await resp.json().catch(() => null) : await resp?.text().catch(() => '')
  if (!resp?.ok || !data?.request_id || typeof data.request_id !== 'string' || data.request_id.length > 512) {
    const recusado = !!resp && !resp.ok && resp.status < 500 && resp.status !== 408
    if (recusado && gratis) await teto(a, motor, 'soltar')
    if (protegido(data)) estado.bloqueado = true
    const motivo = estado.bloqueado ? 'recusa_conteudo' : motivo0201(data)
    estado.origem = { motor, envio: submittedAt, motivo }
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

async function consultar(d: Dados) {
  const base = enderecoDoPedido(d)
  const get = (s: string) => fetch(base + s, { headers: { Authorization: 'Key ' + process.env.FAL_KEY },
    signal: AbortSignal.timeout(8000), cache: 'no-store', redirect: 'error' })
  const falha = (x: unknown) => protegido(x) ? 'bloqueado' : motivo0201(x)
  const status = await get('/status')
  if (!status.ok) return [400, 422].includes(status.status) ? falha(await status.text()) : null
  const s = await status.json()
  if (s?.request_id !== d.id) return null
  if (s.status === 'FAILED' || s.error) return falha(s)
  if (s.status !== 'COMPLETED') return null
  const res = await get('')
  if (!res.ok) return falha(await res.text())
  const data = await res.json()
  if (res.ok && !data?.error && daFal(data?.video?.url)) return { url: data.video.url as string }
  return falha(data)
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
  const resultado = await consultar(d).catch(() => null)
  if (resultado && typeof resultado === 'object') {
    const salvo = await mudarMotor0201(a, m, { url: resultado.url })
    if (!salvo.ok) return aguardar()
    if (d.gratis) await teto(a, d.motor, 'entregar')
    return { kind: 'kling_done', claim: salvo.claim, url: resultado.url }
  }
  if (!resultado && now - Date.parse(String(m.submitted_at)) < SILENCIO_2912) return aguardar()
  const bloqueado = resultado === 'bloqueado'
  const vez = await mudarMotor0201(a, { ...m, motor_0201: { ...d, desde: now, bloqueado } })
  if (!vez.ok) return aguardar()
  // Um cancelamento incerto conserva a reserva, pois a fila pode já estar processando o clipe.
  const cancelado = !resultado && await fetch(enderecoDoPedido(d) + '/cancel', {
    method: 'PUT', headers: { Authorization: 'Key ' + process.env.FAL_KEY }, signal: AbortSignal.timeout(5000),
    redirect: 'error', cache: 'no-store',
  }).then(r => r.ok, () => false)
  if ((resultado || cancelado) && d.gratis) await teto(a, d.motor, 'soltar')
  const origem: Origem0201 = { motor: d.motor, envio: String(m.submitted_at),
    motivo: resultado === 'bloqueado' ? 'recusa_conteudo' : resultado ?? 'prazo' }
  if (bloqueado) {
    await falha0201(a, d.motor, origem.motivo, 'fila', null)
    return parar(vez.claim, true)
  }
  const perfil = await Promise.resolve(a.db.from('profiles').select('email').eq('id', a.userId).maybeSingle()).catch(() => null)
  const aviso = endereco3112('fal', a.userId, a.generationId, perfil?.data?.email)
  const entrada = d.rascunho ? { ...d.entrada, resolution: '360p' as const } : d.entrada
  let recusa: string | undefined
  const job = await submitGeminiTrialVideo(entrada, { onRecusa: (_, texto) => { recusa = texto }, apiKey: process.env.FAL_KEY ?? '', fetchImpl: (url, init) => {
    const fila = new URL(String(url))
    if (aviso) fila.searchParams.set('fal_webhook', aviso)
    return fetch(fila.href, init)
  } }, d.gemini).catch(() => null)
  if (!job) {
    await falha0201(a, d.motor, origem.motivo, 'fila', null)
    await falha0201(a, 'gemini', motivo0201(recusa), 'envio', null, recusa !== undefined)
    return parar(vez.claim, false)
  }
  const { motor_0201, reserva_usd_0201, ...antigo } = m
  const reserva = { ...antigo, origem_0201: origem, ...(d.rascunho && { tentativa_0101: now }),
    cost_usd: reserva_usd_0201, reserva_0201: d.id, gemini_modelo: d.gemini, engine_used: 'kling4', motor_do_clipe: 'gemini_omni_flash', original_request_id: job.requestId,
    submitted_at: job.submittedAt, motor_2912: { ...(m.motor_2912 as object), primeiro: job.requestId, anteriores: [d.id],
      ...(d.rascunho && { rascunho_0101: { ...d.rascunho, inicio: now } }) } }
  const salvo = await mudarMotor0201({ ...a, claim: vez.claim }, reserva, { job, entrada: d.entrada })
  await falha0201(a, d.motor, origem.motivo, 'fila', 'gemini')
  return aguardar(salvo.ok ? salvo.claim : vez.claim)
}
