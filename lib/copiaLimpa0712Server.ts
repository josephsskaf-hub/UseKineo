// KINEO-COPIA-LIMPA-0712 — a parte com rede e banco da cópia limpa (a parte pura está em lib/copiaLimpa0712.ts).
//
// Três momentos, todos atrás da chave COPIA_LIMPA_NO_RENDER_0712 (entregue em 'off' = nenhuma linha daqui roda):
//   1. /api/compose, filme COM marca aceito: o MESMO RenderScript sem a plaqueta vai ao Creatomate como 2º render,
//      DEPOIS da resposta (waitUntil). O vínculo marcado → limpo fica num evento assinado.
//   2. /api/compose/status, filme marcado pronto: depois da resposta, copia o MP4 limpo para o bucket PRIVADO.
//   3. /api/compose/copia-limpa: entrega por URL assinada de 5 min, só com a conta paga (perfil escrito pelo webhook).
// Nenhum crédito sai daqui (nenhuma chamada a débito), nenhum preço é lido ou escrito, nenhum plano muda.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { submitCreatomateRender, pollCreatomateRender } from '@/lib/compose'
import { depoisDaResposta } from '@/lib/posResposta'
import { writeServerEvent } from '@/lib/serverEvents'
import { isInternalEmail } from '@/lib/internalAccounts'
import { isPayingProfile } from '@/lib/reverseTrial'
import {
  BUCKET_COPIA_LIMPA_0712,
  COPIA_LIMPA_NO_RENDER_0712,
  EVENTO_GUARDADA_0712,
  EVENTO_PEDIDO_0712,
  EVENTO_RENDER_LIMPO_0712,
  URL_ASSINADA_SEGUNDOS_0712,
  caminhoPrivado0712,
  copiaLimpaAtiva,
  fonteSemMarca,
  lerPedido0712,
  lerVinculo0712,
  metadadosDoPedido,
  metadadosDoRenderLimpo,
  renderIdValido,
  type ModoCopiaLimpa0712,
} from '@/lib/copiaLimpa0712'

const segredo = (): string | null => process.env.SUPABASE_SERVICE_ROLE_KEY ?? null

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
  const limpa = fonteSemMarca(a.source)
  if (!limpa) return 'sem_marca'
  const tarefa = async (): Promise<void> => {
    const t0 = Date.now()
    try {
      const renderLimpo = await submitCreatomateRender(limpa.source)
      const metadata = metadadosDoRenderLimpo({ secret: segredo(), userId: a.userId, renderMarcado: a.renderMarcado, renderLimpo, modo, envioMs: Date.now() - t0, removidos: limpa.removidos })
      if (metadata) await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712, userId: a.userId, sessionId: a.renderMarcado, path: '/api/compose', metadata })
    } catch (e) {
      await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712 + '_falhou', userId: a.userId, sessionId: a.renderMarcado, path: '/api/compose', metadata: { render_marcado: a.renderMarcado, modo, envio_ms: Date.now() - t0, erro: (e instanceof Error ? e.message : String(e)).slice(0, 300) } }).catch(() => false)
    }
  }
  if (depoisDaResposta('copia-limpa-0712', tarefa)) return 'agendada'
  await tarefa()
  return 'inline'
}

/** O render limpo deste filme, se a conta é a dona (linha assinada). */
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
  if (error || !Array.isArray(data)) return null
  for (const row of data) {
    const v = lerVinculo0712(segredo(), userId, renderMarcado, (row as { metadata?: unknown }).metadata)
    if (v) return v
  }
  return null
}

export async function existeNoBucket(admin: SupabaseClient, caminho: string): Promise<boolean> {
  const barra = caminho.lastIndexOf('/')
  const pasta = caminho.slice(0, barra)
  const nome = caminho.slice(barra + 1)
  const { data, error } = await admin.storage.from(BUCKET_COPIA_LIMPA_0712).list(pasta, { search: nome, limit: 5 })
  if (error || !Array.isArray(data)) return false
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
  | { status: 'sem_vinculo' | 'pendente' | 'falhou' }

/** Momento 2: copia o MP4 limpo para o bucket privado. Idempotente (já guardado = não baixa de novo). Nunca lança. */
export async function guardarCopiaLimpa0712(admin: SupabaseClient, userId: string, renderMarcado: string, esperarMs: number): Promise<GuardaDaCopia0712> {
  try {
    const caminho = caminhoPrivado0712(segredo(), userId, renderMarcado)
    if (!caminho) return { status: 'sem_vinculo' }
    const vinculo = await vinculoDoFilme(admin, userId, renderMarcado)
    if (!vinculo) return { status: 'sem_vinculo' }
    if (await existeNoBucket(admin, caminho)) return { status: 'guardada', caminho, bytes: null }
    const fim = Date.now() + Math.max(0, esperarMs)
    let estado = await pollCreatomateRender(vinculo.renderLimpo)
    while (estado.status !== 'succeeded' && estado.status !== 'failed' && estado.status !== 'cancelled' && Date.now() + 4000 <= fim) {
      await new Promise((r) => setTimeout(r, 4000))
      estado = await pollCreatomateRender(vinculo.renderLimpo)
    }
    if (estado.status === 'failed' || estado.status === 'cancelled') return { status: 'falhou' }
    if (estado.status !== 'succeeded' || !estado.url) return { status: 'pendente' }
    const t0 = Date.now()
    const res = await fetch(estado.url, { cache: 'no-store' })
    if (!res.ok) return { status: 'pendente' }
    const buf = Buffer.from(await res.arrayBuffer())
    await garantirBucketPrivado(admin)
    const { error } = await admin.storage.from(BUCKET_COPIA_LIMPA_0712).upload(caminho, buf, { contentType: 'video/mp4', upsert: false })
    if (error && !/already exists|duplicate/i.test(error.message)) return { status: 'pendente' }
    await writeServerEvent({ name: EVENTO_GUARDADA_0712, userId, sessionId: renderMarcado, path: '/api/compose/status', metadata: { render_marcado: renderMarcado, render_limpo: vinculo.renderLimpo, bytes: buf.length, copia_ms: Date.now() - t0 } })
    return { status: 'guardada', caminho, bytes: buf.length }
  } catch (e) {
    console.warn('[copia-limpa-0712] guarda falhou:', e instanceof Error ? e.message : String(e))
    return { status: 'pendente' }
  }
}

/**
 * Momento 2, gancho do /api/compose/status (filme pronto). Com a chave desligada volta na hora. Ligada, só agenda para
 * DEPOIS da resposta: sem waitUntil não faz nada (a rota do Download guarda na hora do pedido). O status nunca fica lento.
 */
export function agendarGuardaDaCopiaLimpa0712(a: { userId: string; email: string | null | undefined; renderMarcado: string; modo?: ModoCopiaLimpa0712 }): boolean {
  if (!chaveValePara(a.email, a.modo ?? COPIA_LIMPA_NO_RENDER_0712)) return false
  if (!renderIdValido(a.renderMarcado)) return false
  return depoisDaResposta('copia-limpa-0712-guarda', async () => {
    const admin = adminCopiaLimpa0712()
    if (admin) await guardarCopiaLimpa0712(admin, a.userId, a.renderMarcado, 40_000)
  })
}

/** Conta paga segundo o perfil, que só o webhook da Stripe escreve (has_paid / plan). Erro de leitura = não paga. */
export async function contaPagaPeloWebhook(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await admin.from('profiles').select('plan, has_paid').eq('id', userId).maybeSingle()
  if (error) return false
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
  if (error || !Array.isArray(data)) return null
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
