// KINEO-COPIA-LIMPA-0712 — a parte com rede e banco da cópia limpa (a parte pura está em lib/copiaLimpa0712.ts).
//
//   1. O compose guarda a fonte assinada. Na reversão, antecipa também a montagem limpa.
//   2. /api/compose/status, filme marcado pronto: depois da resposta, copia o MP4 limpo para o bucket PRIVADO.
//   3. /api/compose/clean-copy (contrato da tela, por video_id): estado stored | reexport | unavailable e checkout_ready.
//   4. /api/stripe/checkout?return=wm&video_id=: revalida dono/filme e grava o par assinado na sessão Stripe.
//   5. O recibo assinado vincula dono, filme e sessão e libera a montagem.
//   6. A volta do pagamento (POST /api/compose/clean-copy {session_id}): entrega SÓ o filme do recibo daquela sessão,
//      por URL assinada de 5 min.
// Nenhum crédito sai daqui (nenhuma chamada a débito), nenhum preço é lido ou escrito, nenhum plano muda.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { submitCreatomateRender, pollCreatomateRender } from '@/lib/compose'
import { depoisDaResposta } from '@/lib/posResposta'
import { writeServerEvent } from '@/lib/serverEvents'
import { isInternalEmail } from '@/lib/internalAccounts'
import { isPayingProfile } from '@/lib/reverseTrial'
import { FILM_SOURCE_EVENT, verifyFilmSource, mediaUrlsOf } from '@/lib/freeRedo/core'
import {
  BUCKET_COPIA_LIMPA_0712,
  COPIA_LIMPA_NO_RENDER_0712,
  COPIA_LIMPA_NA_HORA_0101,
  EVENTO_GUARDADA_0712,
  EVENTO_PEDIDO_0712,
  EVENTO_RECIBO_0712,
  EVENTO_RENDER_LIMPO_0712,
  EVENTO_REEXPORT_TRAVA_0712,
  URL_ASSINADA_SEGUNDOS_0712,
  caminhoPrivado0712,
  checkoutPronto0712,
  copiaLimpaAtiva,
  estadoDaCopia0712,
  fonteSemMarca,
  idDaTrava0712,
  lerCheckout0712,
  lerPedido0712,
  lerRecibo0712,
  lerVinculo0712,
  metadadosDoCheckout0712,
  metadadosDoPedido,
  metadadosDoRecibo0712,
  metadadosDoRenderLimpo,
  midiaDuravel0712,
  renderIdValido,
  type EstadoDaCopia0712,
  type ModoCopiaLimpa0712,
} from '@/lib/copiaLimpa0712'

const segredo = (): string | null => process.env.SUPABASE_SERVICE_ROLE_KEY ?? null

/** Leitura que falhou: a rota responde erro (503), NUNCA "não existe". */
export class ErroDeLeitura0712 extends Error {}

export function adminCopiaLimpa0712(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

/** A chave vale para este e-mail? Pura; com 'off' devolve false sem olhar mais nada. */
export function chaveValePara(email: string | null | undefined, modo: ModoCopiaLimpa0712 = COPIA_LIMPA_NO_RENDER_0712): boolean {
  if (modo === 'off') return false
  return copiaLimpaAtiva(modo, isInternalEmail(email))
}

/** Manda o RenderScript sem a plaqueta ao Creatomate e grava o vínculo assinado. Lança se o envio falhar. */
async function enviarRenderLimpo(a: { userId: string; renderMarcado: string; fonte: Record<string, unknown>; removidos: number; modo: ModoCopiaLimpa0712; path: string }): Promise<string> {
  const t0 = Date.now()
  const renderLimpo = await submitCreatomateRender(a.fonte, undefined, { userId: a.userId })
  const metadata = metadadosDoRenderLimpo({ secret: segredo(), userId: a.userId, renderMarcado: a.renderMarcado, renderLimpo, modo: a.modo, envioMs: Date.now() - t0, removidos: a.removidos })
  if (metadata) await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712, userId: a.userId, sessionId: a.renderMarcado, path: a.path, metadata })
  return renderLimpo
}

/**
 * Momento 1 (compose). Chamado só depois de o render marcado ser aceito e gravado. Com a chave desligada, ou filme sem
 * marca, volta na hora sem I/O. Nunca lança e nunca muda a resposta do compose.
 */
export async function pedirCopiaLimpaNoCompose(a: {
  userId: string
  email: string | null | undefined
  renderMarcado: string
  watermark: boolean
  source: Record<string, unknown>
  modo?: ModoCopiaLimpa0712
}): Promise<'desligada' | 'sem_marca' | 'agendada' | 'inline'> {
  const modo = a.modo ?? COPIA_LIMPA_NO_RENDER_0712
  if (!chaveValePara(a.email, modo)) return 'desligada'
  if (!a.watermark) return 'sem_marca'
  if (COPIA_LIMPA_NA_HORA_0101 === 'on') {
    const admin = adminCopiaLimpa0712()
    if (admin) {
      const { archiveFilm, reportCopy } = await import('@/lib/fonteLimpa0101')
      try {
        await archiveFilm(admin, a.userId, a.renderMarcado, a.source)
        return 'desligada'
      } catch {
        await reportCopy(admin, a.userId, a.renderMarcado, 'archive').catch(() => {})
      }
    }
  }
  const limpa = fonteSemMarca(a.source)
  if (!limpa) return 'sem_marca'
  const tarefa = async (): Promise<void> => {
    const t0 = Date.now()
    try {
      await enviarRenderLimpo({ userId: a.userId, renderMarcado: a.renderMarcado, fonte: limpa.source, removidos: limpa.removidos, modo, path: '/api/compose' })
    } catch (e) {
      await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712 + '_falhou', userId: a.userId, sessionId: a.renderMarcado, path: '/api/compose', metadata: { render_marcado: a.renderMarcado, modo, envio_ms: Date.now() - t0, erro: (e instanceof Error ? e.message : String(e)).slice(0, 300) } }).catch(() => false)
    }
  }
  if (depoisDaResposta('copia-limpa-0712', tarefa)) return 'agendada'
  await tarefa()
  return 'inline'
}

/** O render limpo deste filme, se a conta é a dona (linha assinada). null = não há; erro de leitura LANÇA. */
export async function vinculoDoFilme(admin: SupabaseClient, userId: string, renderMarcado: string): Promise<{ renderLimpo: string } | null> {
  if (!renderIdValido(renderMarcado)) return null
  const { data, error } = await admin
    .from('events')
    .select('metadata')
    .eq('name', EVENTO_RENDER_LIMPO_0712)
    .eq('user_id', userId)
    .eq('session_id', renderMarcado)
    .order('created_at', { ascending: false })
    .limit(5)
  if (error || !Array.isArray(data)) throw new ErroDeLeitura0712('vinculo')
  for (const row of data) {
    const v = lerVinculo0712(segredo(), userId, renderMarcado, (row as { metadata?: unknown }).metadata)
    if (v) return v
  }
  return null
}

/** O MP4 limpo já está no bucket privado? Erro de leitura LANÇA. */
export async function existeNoBucket(admin: SupabaseClient, caminho: string): Promise<boolean> {
  const barra = caminho.lastIndexOf('/')
  const pasta = caminho.slice(0, barra)
  const nome = caminho.slice(barra + 1)
  const { data, error } = await admin.storage.from(BUCKET_COPIA_LIMPA_0712).list(pasta, { search: nome, limit: 5 })
  if (error && /bucket not found|bucket does not exist/i.test(error.message)) {
    bucketPronto = false
    await garantirBucketPrivado(admin)
    return false
  }
  if (error || !Array.isArray(data)) throw new ErroDeLeitura0712('bucket')
  return data.some((o) => o?.name === nome)
}

let bucketPronto = false
async function garantirBucketPrivado(admin: SupabaseClient): Promise<void> {
  if (bucketPronto) return
  const { error } = await admin.storage.createBucket(BUCKET_COPIA_LIMPA_0712, { public: false, fileSizeLimit: 250 * 1024 * 1024, allowedMimeTypes: ['video/mp4'] })
  if (error && !/already exists|exists/i.test(error.message)) throw new Error('bucket privado: ' + error.message)
  bucketPronto = true
}

export type GuardaDaCopia0712 =
  | { status: 'guardada'; caminho: string; bytes: number | null }
  | { status: 'sem_vinculo' | 'pendente' | 'falhou'; retry?: boolean }

/** Momento 2: copia o MP4 limpo para o bucket privado. Idempotente (já guardado = não baixa de novo). Nunca lança. */
export async function guardarCopiaLimpa0712(admin: SupabaseClient, userId: string, renderMarcado: string, esperarMs: number, accepted?: string): Promise<GuardaDaCopia0712> {
  try {
    const caminho = caminhoPrivado0712(segredo(), userId, renderMarcado)
    if (!caminho) return { status: 'sem_vinculo' }
    const vinculo = accepted ? { renderLimpo: accepted } : await vinculoDoFilme(admin, userId, renderMarcado)
    if (!vinculo) return { status: 'sem_vinculo' }
    if (await existeNoBucket(admin, caminho)) return { status: 'guardada', caminho, bytes: null }
    const fim = Date.now() + Math.max(0, esperarMs)
    const poll = async () => {
      try { return await pollCreatomateRender(vinculo.renderLimpo) }
      catch (e) {
        if ([404,410].includes((e as { status: number }).status)) return { status: 'failed' } as const
        throw e
      }
    }
    let estado = await poll()
    while (estado.status !== 'succeeded' && estado.status !== 'failed' && estado.status !== 'cancelled' && Date.now() + 4000 <= fim) {
      await new Promise((r) => setTimeout(r, 4000))
      estado = await poll()
    }
    if (estado.status === 'failed' || estado.status === 'cancelled') return { status: 'falhou' }
    if (estado.status !== 'succeeded') return { status: 'pendente' }
    if (!estado.url) return { status: 'pendente', retry: true }
    const t0 = Date.now()
    const res = await fetch(estado.url, { cache: 'no-store' })
    if (!res.ok) return { status: 'pendente', retry: true }
    const buf = Buffer.from(await res.arrayBuffer())
    await garantirBucketPrivado(admin)
    const { error } = await admin.storage.from(BUCKET_COPIA_LIMPA_0712).upload(caminho, buf, { contentType: 'video/mp4', upsert: false })
    if (error && !/already exists|duplicate/i.test(error.message)) return { status: 'pendente', retry: true }
    await writeServerEvent({ name: EVENTO_GUARDADA_0712, userId, sessionId: renderMarcado, path: '/api/compose/status', metadata: { render_marcado: renderMarcado, render_limpo: vinculo.renderLimpo, bytes: buf.length, copia_ms: Date.now() - t0 } })
    return { status: 'guardada', caminho, bytes: buf.length }
  } catch (e) {
    console.warn('[copia-limpa-0712] guarda falhou:', e instanceof Error ? e.message : String(e))
    return { status: 'pendente', retry: true }
  }
}

/**
 * Momento 2, gancho do /api/compose/status (filme pronto). Com a chave desligada volta na hora. Ligada, só agenda para
 * DEPOIS da resposta: sem waitUntil não faz nada (a entrega guarda na hora do pedido). O status nunca fica lento.
 */
export function agendarGuardaDaCopiaLimpa0712(a: { userId: string; email: string | null | undefined; renderMarcado: string; modo?: ModoCopiaLimpa0712 }): boolean {
  if (!chaveValePara(a.email, a.modo ?? COPIA_LIMPA_NO_RENDER_0712)) return false
  if (!renderIdValido(a.renderMarcado)) return false
  return depoisDaResposta('copia-limpa-0712-guarda', async () => {
    const admin = adminCopiaLimpa0712()
    if (admin) await guardarCopiaLimpa0712(admin, a.userId, a.renderMarcado, 40_000)
  })
}

/** Conta paga segundo o perfil, que só o webhook da Stripe escreve (has_paid / plan). Erro de leitura LANÇA. */
export async function contaPagaPeloWebhook(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin.from('profiles').select('plan, has_paid').eq('id', userId).maybeSingle()
  if (error) throw new ErroDeLeitura0712('perfil')
  if (data?.has_paid !== true && /_trial$/i.test(String(data?.plan ?? '').trim())) return false
  return isPayingProfile(data as { plan?: unknown; has_paid?: unknown } | null)
}

export async function registrarPedido0712(userId: string, renderMarcado: string): Promise<boolean> {
  const metadata = metadadosDoPedido(segredo(), userId, renderMarcado)
  if (!metadata) return false
  return writeServerEvent({ name: EVENTO_PEDIDO_0712, userId, sessionId: renderMarcado, path: '/api/compose/copia-limpa', metadata })
}

/** O último filme que a conta pediu limpo (a volta do Stripe em OUTRO navegador acha o filme por aqui). */
export async function ultimoPedido0712(admin: SupabaseClient, userId: string): Promise<string | null> {
  const { data, error } = await admin
    .from('events')
    .select('metadata')
    .eq('name', EVENTO_PEDIDO_0712)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(5)
  if (error || !Array.isArray(data)) throw new ErroDeLeitura0712('pedido')
  for (const row of data) {
    const r = lerPedido0712(segredo(), userId, (row as { metadata?: unknown }).metadata)
    if (r) return r
  }
  return null
}

export async function urlAssinada0712(admin: SupabaseClient, caminho: string, renderMarcado: string): Promise<string | null> {
  const { data, error } = await admin.storage
    .from(BUCKET_COPIA_LIMPA_0712)
    .createSignedUrl(caminho, URL_ASSINADA_SEGUNDOS_0712, { download: `kineo-${renderMarcado.slice(0, 8)}.mp4` })
  if (error || !data?.signedUrl) return null
  return data.signedUrl
}

// ── Contrato da tela por video_id ──────────────────────────────────────────────────────────────────────────────────

/** O render do filme, só se o vídeo for da conta. null = não é dela (ou não tem render); erro de leitura LANÇA. */
export async function resolverVideo0712(admin: SupabaseClient, userId: string, videoId: string): Promise<{ renderId: string } | null> {
  if (!renderIdValido(videoId)) return null
  const { data, error } = await admin.from('videos').select('id, render_id').eq('id', videoId).eq('user_id', userId).maybeSingle()
  if (error) throw new ErroDeLeitura0712('video')
  const renderId = (data as { render_id?: unknown } | null)?.render_id
  return renderIdValido(renderId) ? { renderId } : null
}

/**
 * Filme antigo sem cópia guardada: o RenderScript ASSINADO do filme (lib/freeRedo) sem a plaqueta, só se TODA mídia dele
 * ainda vive (nosso storage ou nosso site). Qualquer clipe na fal = não reexportável. Erro de leitura LANÇA.
 */
export async function fonteReexportavel0712(admin: SupabaseClient, userId: string, renderId: string, live = false, timing?: { remaining?: number }): Promise<{ source: Record<string, unknown>; removidos: number } | null> {
  const archived = await import('@/lib/fonteLimpa0101').then(m => m.archivedSource(admin, userId, renderId, live, timing ?? {})).catch(() => null)
  if (archived) return archived
  const { data, error } = await admin
    .from('events')
    .select('metadata')
    .eq('name', FILM_SOURCE_EVENT)
    .eq('user_id', userId)
    .eq('metadata->>render_id', renderId)
    .order('created_at', { ascending: false })
    .limit(3)
  if (error || !Array.isArray(data)) throw new ErroDeLeitura0712('fonte')
  const origens = { supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, appUrl: process.env.NEXT_PUBLIC_APP_URL }
  for (const row of data) {
    const v = verifyFilmSource(segredo(), userId, renderId, (row as { metadata?: unknown }).metadata)
    if (!v.ok) continue
    const midias = mediaUrlsOf(v.source)
    if (live && midias.length && midias.every(u => midiaDuravel0712(u, origens) || /^https:\/\/([a-z0-9-]+\.)*fal\.(media|run|ai)\//i.test(u))) return fonteSemMarca(v.source)
    if (midias.length === 0 || !midias.every((u) => midiaDuravel0712(u, origens))) return null
    return fonteSemMarca(v.source)
  }
  return null
}

export type EstadoDoFilme0712 = { video_id: string; status: EstadoDaCopia0712; checkout_ready: boolean; recheck_ms?: number }

/** GET da tela. Chave desligada = unavailable sem I/O. Filme de outra conta = unavailable. Erro de leitura LANÇA. */
type Consulta = { admin: SupabaseClient | null; userId: string; email: string | null | undefined; videoId: string; modo?: ModoCopiaLimpa0712 }
export async function estadoDoFilme0712(a: Consulta): Promise<EstadoDoFilme0712> {
  const { video_id, status, checkout_ready, recheck_ms } = await conferirFilme(a)
  return { video_id, status, checkout_ready, ...(recheck_ms ? { recheck_ms } : {}) }
}

async function conferirFilme(a: Consulta): Promise<EstadoDoFilme0712 & { renderId?: string }> {
  const ativa = chaveValePara(a.email, a.modo ?? COPIA_LIMPA_NO_RENDER_0712)
  const fechado: EstadoDoFilme0712 = { video_id: a.videoId, status: 'unavailable', checkout_ready: false }
  if (!ativa || !renderIdValido(a.videoId)) return fechado
  if (!a.admin) throw new ErroDeLeitura0712('servidor')
  const video = await resolverVideo0712(a.admin, a.userId, a.videoId)
  if (!video) return fechado
  const vinculo = await vinculoDoFilme(a.admin, a.userId, video.renderId)
  const caminho = vinculo ? caminhoPrivado0712(segredo(), a.userId, video.renderId) : null
  const guardada = caminho ? await existeNoBucket(a.admin, caminho) : false
  let renderLimpo: 'vivo' | 'falhou' | 'sem' = 'sem'
  if (COPIA_LIMPA_NA_HORA_0101 === 'off' && vinculo && !guardada) {
    try {
      const s = await pollCreatomateRender(vinculo.renderLimpo)
      renderLimpo = s.status === 'failed' || s.status === 'cancelled' ? 'falhou' : 'vivo'
    } catch { throw new ErroDeLeitura0712('creatomate') }
  }
  const timing: { remaining?: number } = {}
  const reexportavel = !guardada && renderLimpo !== 'vivo' && !!await fonteReexportavel0712(a.admin, a.userId, video.renderId, false, timing)
  const status = estadoDaCopia0712({ ativa, guardada, vinculo: !!vinculo, renderLimpo, reexportavel })
  return { video_id: a.videoId, renderId: video.renderId, status, checkout_ready: checkoutPronto0712(ativa, status), recheck_ms: timing.remaining }
}

/**
 * Checkout (?return=wm&video_id=). null = nada a fazer (chave desligada ou sem video_id): o checkout segue igual à main.
 * { ok:false } = o par não se sustenta (filme de outra conta, indisponível, erro de leitura): o checkout NÃO abre.
 * { ok:true } = metadados assinados para a sessão e a assinatura da Stripe.
 */
export async function vincularCheckout0712(a: { userId: string; email: string | null | undefined; videoId: string | null; modo?: ModoCopiaLimpa0712 }): Promise<null | { ok: false } | { ok: true; videoId: string; metadata: Record<string, string> }> {
  if (!a.videoId || !chaveValePara(a.email, a.modo ?? COPIA_LIMPA_NO_RENDER_0712)) return null
  try {
    const admin = adminCopiaLimpa0712()
    const estado = await conferirFilme({ admin, userId: a.userId, email: a.email, videoId: a.videoId, modo: a.modo })
    if (!estado.checkout_ready || !admin) return { ok: false }
    const metadata = estado.renderId ? metadadosDoCheckout0712(segredo(), a.userId, a.videoId, estado.renderId) : null
    return metadata ? { ok: true, videoId: a.videoId, metadata } : { ok: false }
  } catch {
    return { ok: false }
  }
}

/**
 * Webhook, pagamento liquidado: recibo assinado dono + filme + sessão. Chave 'off' ou sessão sem o par assinado = volta
 * sem I/O. Nunca lança: o recibo nunca atrapalha a entrega do plano.
 */
export async function registrarReciboPago0712(session: { id?: unknown; metadata?: unknown }, modo: ModoCopiaLimpa0712 = COPIA_LIMPA_NO_RENDER_0712, schedule = true): Promise<boolean> {
  if (modo === 'off') return false
  try {
    const par = lerCheckout0712(segredo(), session.metadata)
    if (!par || typeof session.id !== 'string' || !session.id) return false
    const metadata = metadadosDoRecibo0712(segredo(), { ...par, stripeSessionId: session.id })
    if (!metadata) return false
    const saved = await writeServerEvent({ name: EVENTO_RECIBO_0712, userId: par.userId, sessionId: par.videoId, path: '/api/stripe/webhook', metadata })
    if (saved && schedule && COPIA_LIMPA_NA_HORA_0101 === 'on') {
      const sessionId = session.id
      depoisDaResposta('clean-copy', async () => {
        const admin = adminCopiaLimpa0712()
        if (admin) await import('@/lib/filaLimpa0101').then(m => m.afterGrant(admin, sessionId, par))
      })
    }
    return saved
  } catch {
    return false
  }
}

/** O recibo desta sessão Stripe para esta conta. null = o webhook ainda não gravou. Erro de leitura LANÇA. */
export async function reciboDaSessao0712(admin: SupabaseClient, userId: string, stripeSessionId: string): Promise<{ videoId: string; renderId: string } | null> {
  const { data, error } = await admin
    .from('events')
    .select('metadata')
    .eq('name', EVENTO_RECIBO_0712)
    .eq('user_id', userId)
    .eq('metadata->>stripe_session_id', stripeSessionId)
    .order('created_at', { ascending: false })
    .limit(5)
  if (error || !Array.isArray(data)) throw new ErroDeLeitura0712('recibo')
  for (const row of data) {
    const r = lerRecibo0712(segredo(), userId, stripeSessionId, (row as { metadata?: unknown }).metadata)
    if (r) return r
  }
  return null
}

/** Reexportação paga de filme antigo: UMA por filme (trava com id determinístico em `events`). */
export async function reexportar0712(admin: SupabaseClient, userId: string, renderId: string, modo: ModoCopiaLimpa0712): Promise<'enviada' | 'em_andamento' | 'impossivel'> {
  const fonte = await fonteReexportavel0712(admin, userId, renderId)
  if (!fonte) return 'impossivel'
  const id = idDaTrava0712(segredo(), userId, renderId)
  if (!id) return 'impossivel'
  const { error } = await admin.from('events').insert({ id, name: EVENTO_REEXPORT_TRAVA_0712, user_id: userId, session_id: renderId, path: '/api/compose/clean-copy', metadata: { render_marcado: renderId } })
  if (error) {
    if ((error as { code?: string }).code === '23505') return 'em_andamento'
    throw new ErroDeLeitura0712('trava')
  }
  await enviarRenderLimpo({ userId, renderMarcado: renderId, fonte: fonte.source, removidos: fonte.removidos, modo, path: '/api/compose/clean-copy' })
  return 'enviada'
}

export type EntregaDaSessao0712 =
  | { resultado: 'desligada' | 'aguardando_pagamento' | 'pendente' | 'indisponivel' | 'atrasada' }
  | { resultado: 'pronta'; videoId: string; url: string }

/**
 * A volta do pagamento: entrega SÓ o filme do recibo desta sessão (duas abas, retorno invertido: cada sessão leva o seu
 * filme). Sem recibo = o webhook ainda não chegou. Erro de leitura LANÇA.
 */
export async function entregarPorSessao0712(a: { admin: SupabaseClient | null; userId: string; email: string | null | undefined; stripeSessionId: string; modo?: ModoCopiaLimpa0712 }): Promise<EntregaDaSessao0712> {
  const modo = a.modo ?? COPIA_LIMPA_NO_RENDER_0712
  if (!chaveValePara(a.email, modo)) return { resultado: 'desligada' }
  if (!a.admin) throw new ErroDeLeitura0712('servidor')
  const recibo = await reciboDaSessao0712(a.admin, a.userId, a.stripeSessionId)
  if (!recibo) return { resultado: 'aguardando_pagamento' }
  if (COPIA_LIMPA_NA_HORA_0101 === 'on' || await import('@/lib/filaLimpa0101').then(m => m.hasJob(a.admin!, a.userId, recibo.renderId)).catch(() => false)) {
    const { prepareCopy } = await import('@/lib/filaLimpa0101')
    const copy = await prepareCopy(a.admin, a.userId, recibo.renderId, false, 0, recibo.videoId)
    if (copy.status === 'atrasada') return { resultado: 'atrasada' }
    if (copy.status !== 'guardada') return { resultado: 'pendente' }
    const url = await urlAssinada0712(a.admin, copy.caminho, recibo.renderId)
    return url ? { resultado: 'pronta', videoId: recibo.videoId, url } : { resultado: 'pendente' }
  }
  let vinculo = await vinculoDoFilme(a.admin, a.userId, recibo.renderId)
  if (!vinculo) {
    const r = await reexportar0712(a.admin, a.userId, recibo.renderId, modo)
    if (r === 'impossivel') return { resultado: 'indisponivel' }
    vinculo = await vinculoDoFilme(a.admin, a.userId, recibo.renderId)
    if (!vinculo) return { resultado: 'pendente' }
  }
  const guarda = await guardarCopiaLimpa0712(a.admin, a.userId, recibo.renderId, 20_000)
  if (guarda.status === 'falhou') {
    // o render limpo do compose falhou no Creatomate: reexporta do RenderScript guardado, se a mídia ainda vive
    const r = await reexportar0712(a.admin, a.userId, recibo.renderId, modo)
    return { resultado: r === 'impossivel' ? 'indisponivel' : 'pendente' }
  }
  if (guarda.status !== 'guardada') return { resultado: 'pendente' }
  const url = await urlAssinada0712(a.admin, guarda.caminho, recibo.renderId)
  return url ? { resultado: 'pronta', videoId: recibo.videoId, url } : { resultado: 'pendente' }
}
