// REFAZER-PEDACO-2612 — só o dono: refaz UM pedaço (bloco de até 15 s) de um filme longo da própria conta e monta de novo, sem a plaqueta da casa. As regras estão em lib/admin/refazerPedaco2612.ts.
//   POST { video_id, bloco, ajuste }                → ensaio: o pedido que iria ao motor. Nada é enviado nem gravado
//   POST { video_id, bloco, ajuste, enviar: true }  → compra o pedaço (US$ 1,31 em 15 s) e devolve `acompanhar`
//   POST { video_id, bloco, juntar: { comeco, resto, ate, desde? } } → monta com dois clipes já comprados: o começo de um e o resto do outro, emendados na troca de cena (segundos do clipe). Não compra nada
//   GET  ?bilhete=…&montar=nao                      → só mostra o clipe pronto, sem mandar montar
//   GET  ?bilhete=…                                 → anda um passo: clipe pronto → manda montar; montagem pronta → guarda o arquivo e cria a linha nova em `videos` (0 crédito)
// Cada pedaço comprado é montado UMA vez: a anotação é gravada antes do envio e guarda a montagem. Resposta perdida, pergunte de novo com o mesmo bilhete. Envio sem resposta da montadora = 'incerta', e só `&montar=de-novo` repete.
// O filme refeito também pode ter outro pedaço refeito: a montagem e os clipes dele ficam na anotação.
// Não mexe em crédito, não manda e-mail, não toca no filme original nem em filme de cliente. Uma compra por vez e até 4 por instância.
import { NextRequest, NextResponse } from 'next/server'
import { fal } from '@fal-ai/client'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '../_shared/db'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { loadVerifiedCinematicClaim } from '@/lib/cinematic/claim'
import { FILM_SOURCE_EVENT } from '@/lib/freeRedo/core'
import { submitFalQueueOnce } from '@/lib/falQueue'
import { pollCreatomateRender, submitCreatomateRender } from '@/lib/compose'
import { persistRenderAssets } from '@/lib/renderAssets'
import { writeServerEvent } from '@/lib/serverEvents'
import { BUCKET_COPIA_LIMPA_0712, caminhoPrivado0712 } from '@/lib/copiaLimpa0712'
import { existeNoBucket } from '@/lib/copiaLimpa0712Server'
import { entrarNaMusica2712, medirPonto2712 } from '@/lib/musicaNoPonto2712'
import { bilhete2612, clipeDoMotor2612, emendarPedaco2612, idDaRemontagem2612, lerBilhete2612, MODELOS_DO_PEDACO_2612, montagemDoPedaco2612, pedidoDoPedaco2612 } from '@/lib/admin/refazerPedaco2612'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 60

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, TETO_POR_INSTANCIA = 4, ESPERA_MS = 90_000 // acima do maxDuration: o envio anterior já acabou, de um jeito ou de outro
const estado = { ocupada: false, compras: 0 }
const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })
const dono = async (): Promise<string | null> => { const { data: { user } } = await createClient().auth.getUser(); return user && isConfirmedFounder(user) ? user.id : null }
type Banco = NonNullable<ReturnType<typeof serviceClient>>
const NOTA = 'refazer_pedaco_2612', ROTA = '/api/admin/refazer-pedaco'
interface Montagem { tentativa?: unknown; em?: unknown; render_id?: unknown; montagem?: unknown; generation_id?: unknown; source?: unknown; clipes?: unknown }

/** O filme do dono, a montagem guardada dele e o pedido assinado do pedaço. A assinatura da montagem (verifyFilmSource) é sobre o texto de antes de gravar, e o banco devolve os campos noutra ordem: ela nunca
 *  confere na leitura. Aqui basta que a linha seja da conta do dono e deste filme. */
async function pecas(db: Banco, segredo: string, conta: string, videoId: string, bloco: number) {
  const { data: filme, error } = await db.from('videos').select('id,render_id,title,topic,script,duration,quality_mode,engine_used,platform').eq('id', videoId).eq('user_id', conta).maybeSingle()
  if (error) throw error
  const f = filme as { id: string; render_id: string | null; title: string | null; topic: string | null; script: string | null; duration: number | null; quality_mode: string | null; engine_used: string | null; platform: string | null } | null
  if (!f?.render_id) return { recusa: 'filme_nao_encontrado' as const }
  const { data: ev } = await db.from('events').select('metadata').eq('name', FILM_SOURCE_EVENT).eq('user_id', conta).eq('metadata->>render_id', f.render_id).order('created_at', { ascending: false }).limit(1).maybeSingle()
  // o filme que já saiu desta ferramenta não tem FILM_SOURCE_EVENT: a montagem dele está na anotação
  const { data: nota } = ev ? { data: null } : await db.from('events').select('metadata').eq('name', NOTA).eq('user_id', conta).eq('metadata->>montagem', f.render_id).limit(1).maybeSingle()
  const fonte = ((ev ?? nota) as { metadata?: Montagem } | null)?.metadata
  if (!fonte || (ev ? fonte.render_id : fonte.montagem) !== f.render_id || typeof fonte.generation_id !== 'string' || !fonte.source || typeof fonte.source !== 'object') return { recusa: 'sem_montagem' as const }
  const c = await loadVerifiedCinematicClaim({ db, secret: segredo, userId: conta, generationId: fonte.generation_id })
  if (!c.ok || !c.claim) return { recusa: 'pedido_nao_encontrado' as const }
  const clipes = ev ? c.claim.authorizedCompletedUrls : Array.isArray(fonte.clipes) ? fonte.clipes : [], modelo = c.claim.falModels[bloco], antigo: unknown = clipes[bloco], entrada = (c.claim.response as { scene_fal_inputs?: unknown[] } | null)?.scene_fal_inputs?.[bloco]
  if (typeof modelo !== 'string' || !MODELOS_DO_PEDACO_2612.has(modelo)) return { recusa: 'pedaco_nao_existe' as const }
  if (typeof antigo !== 'string' || !antigo.startsWith('https://')) return { recusa: 'pedaco_sem_clipe' as const }
  return { f, render: f.render_id, fonte: fonte.source as Record<string, unknown>, modelo, antigo, entrada, clipes, geracao: fonte.generation_id, pedacos: c.claim.falModels.length }
}

/** O filme sai da montadora sem a plaqueta: o mesmo arquivo é a cópia limpa que app/api/admin/presentear-filme entrega. Já guardada = não baixa de novo; falhou = quem perguntar de novo tenta outra vez. */
async function guardaLimpa(db: Banco, segredo: string, conta: string, montagem: string, url: string): Promise<boolean> {
  try {
    const caminho = caminhoPrivado0712(segredo, conta, montagem)
    if (!caminho) return false
    if (await existeNoBucket(db, caminho)) return true
    const z = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(25_000) })
    return z.ok && !(await db.storage.from(BUCKET_COPIA_LIMPA_0712).upload(caminho, Buffer.from(await z.arrayBuffer()), { contentType: 'video/mp4', upsert: true })).error
  } catch { return false }
}

type Pecas = Exclude<Awaited<ReturnType<typeof pecas>>, { recusa: string }>
/** Manda montar UMA vez. A anotação é gravada antes do envio, com id fixo por pedido, e guarda a montagem: quem perguntar de novo recebe a mesma. */
async function monta(db: Banco, segredo: string, conta: string, a: { chave: string; video: string; bloco: number; x: Pecas; source: Record<string, unknown>; clipe: string; repetir: boolean }) {
  const id = idDaRemontagem2612(conta, a.chave), segue = (montagem: string) => diz({ passo: 'montagem', clipe: a.clipe || null, acompanhar: `${ROTA}?bilhete=${bilhete2612(segredo, conta, { passo: 'montagem', video: a.video, render: a.x.render, bloco: a.bloco, montagem, clipe: a.clipe })}` })
  const { error: jaTem } = await db.from('events').insert({ id, name: NOTA, user_id: conta, path: ROTA, metadata: { fase: 'montando', video_id: a.video, bloco: a.bloco, tentativa: 1, em: new Date().toISOString() } })
  if (jaTem && jaTem.code !== '23505') throw jaTem
  if (jaTem) {
    const { data: antes, error } = await db.from('events').select('metadata').eq('id', id).eq('user_id', conta).maybeSingle(), n = (antes as { metadata?: Montagem } | null)?.metadata
    if (error) throw error
    if (typeof n?.montagem === 'string') return segue(n.montagem)
    // repetir é ato de quem viu 'incerta', nunca com o primeiro envio ainda no meio; e dois repetidos juntos disputam a mesma vaga
    const vez = typeof n?.tentativa === 'number' ? n.tentativa : 1, desde = Date.parse(String(n?.em ?? ''))
    if (!a.repetir || !(Date.now() - desde > ESPERA_MS)) return diz({ passo: 'montagem', estado: 'incerta' }, 409)
    const { data: levou, error: naoLevou } = await db.from('events').update({ metadata: { ...n, tentativa: vez + 1, em: new Date().toISOString() } }).eq('id', id).eq('user_id', conta).eq('metadata->>tentativa', String(vez)).select('id')
    if (naoLevou) throw naoLevou
    if (!levou?.length) return diz({ passo: 'montagem', estado: 'incerta' }, 409)
  }
  // o filme de antes de 27/12 começava na introdução quase muda da trilha: refeito, entra onde ela já está inteira
  const trilha = (Array.isArray(a.source.elements) ? a.source.elements : []).find((e) => e?.type === 'audio' && Number(e.track) === 8 && !e.trim_start)?.source
  const source = typeof trilha === 'string' ? entrarNaMusica2712(a.source, trilha, await medirPonto2712(trilha, Number(a.source.duration) || 0)) : a.source
  const montagem = await submitCreatomateRender(source, undefined, { userId: conta, verifiedHouse: true })
  const { error: naoAnotou } = await db.from('events').update({ metadata: { fase: 'montagem', video_id: a.video, bloco: a.bloco, montagem, generation_id: a.x.geracao, clipes: a.x.clipes.map((u, i) => (i === a.bloco ? a.clipe : u)), source } }).eq('id', id).eq('user_id', conta)
  if (naoAnotou) console.error('[refazer-pedaco] montagem sem anotação', montagem)
  return segue(montagem)
}

export async function POST(req: NextRequest) {
  const conta = await dono()
  if (!conta) return diz({ erro: 'so_o_dono' }, 403)
  const db = serviceClient(), segredo = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!db || !segredo) return diz({ erro: 'servidor' }, 503)
  const p = (await req.json().catch(() => null)) as { video_id?: unknown; bloco?: unknown; ajuste?: unknown; enviar?: unknown; juntar?: { comeco?: unknown; resto?: unknown; ate?: unknown; desde?: unknown } } | null
  if (typeof p?.video_id !== 'string' || !UUID.test(p.video_id) || typeof p.bloco !== 'number' || !Number.isInteger(p.bloco) || p.bloco < 0 || p.bloco > 7) return diz({ erro: 'pedido_invalido' }, 400)
  if (estado.ocupada) return diz({ erro: 'ocupada' }, 409)
  estado.ocupada = true
  try {
    const x = await pecas(db, segredo, conta, p.video_id.toLowerCase(), p.bloco)
    if ('recusa' in x) return diz({ erro: x.recusa }, 409)
    if (p.juntar) {
      const { comeco, resto, ate, desde } = p.juntar
      if (!clipeDoMotor2612(comeco) || !clipeDoMotor2612(resto) || typeof ate !== 'number' || !(desde === undefined || typeof desde === 'number')) return diz({ erro: 'juntar_invalido' }, 400)
      const j = emendarPedaco2612(x.fonte, x.antigo, comeco, resto, ate, desde ?? ate)
      if ('recusa' in j) return diz({ erro: j.recusa }, 409)
      return await monta(db, segredo, conta, { chave: ['juntar', x.f.id, p.bloco, comeco, resto, ate, desde ?? ate].join('|'), video: x.f.id, bloco: p.bloco, x, source: j.source, clipe: '', repetir: p.enviar === true })
    }
    const novo = pedidoDoPedaco2612(x.entrada, p.ajuste)
    if ('recusa' in novo) return diz({ erro: novo.recusa }, 400)
    const cabe = montagemDoPedaco2612(x.fonte, x.antigo, 'https://exemplo.invalid/novo.mp4') // o clipe tem de estar na montagem antes de se comprar outro
    if ('recusa' in cabe) return diz({ erro: cabe.recusa }, 409)
    if (p.enviar !== true) return diz({ ensaio: true, bloco: p.bloco, pedacos: x.pedacos, modelo: x.modelo, segundos: Number(novo.input.duration) || null, pedido: novo.input.prompt })
    if (estado.compras >= TETO_POR_INSTANCIA) return diz({ erro: 'teto' }, 429)
    estado.compras++
    const pedido = await submitFalQueueOnce(x.modelo, novo.input)
    void writeServerEvent({ name: NOTA, userId: conta, path: ROTA, metadata: { fase: 'comprado', video_id: x.f.id, bloco: p.bloco, modelo: x.modelo } }).catch(() => false)
    return diz({ acompanhar: `/api/admin/refazer-pedaco?bilhete=${bilhete2612(segredo, conta, { passo: 'clipe', video: x.f.id, render: x.render, bloco: p.bloco, modelo: x.modelo, pedido, antigo: x.antigo })}` }, 202)
  } catch (e) {
    console.error('[refazer-pedaco]', e instanceof Error ? e.message.slice(0, 200) : 'falhou')
    return diz({ erro: 'nao_enviou' }, 502)
  } finally { estado.ocupada = false }
}

export async function GET(req: NextRequest) {
  const conta = await dono()
  if (!conta) return diz({ erro: 'so_o_dono' }, 403)
  const db = serviceClient(), segredo = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!db || !segredo) return diz({ erro: 'servidor' }, 503)
  const b = lerBilhete2612(segredo, conta, req.nextUrl.searchParams.get('bilhete'))
  if (!b) return diz({ erro: 'bilhete_invalido' }, 404)
  try {
    if (b.passo === 'clipe') {
      fal.config({ credentials: process.env.FAL_KEY })
      const st = (await fal.queue.status(b.modelo, { requestId: b.pedido })) as { status?: string; error?: unknown }
      if (st.status !== 'COMPLETED') return diz({ passo: 'clipe', estado: String(st.status ?? 'esperando').toLowerCase() })
      const r = (await fal.queue.result(b.modelo, { requestId: b.pedido }).catch(() => null)) as { data?: { video?: { url?: string } } } | null, clipe = r?.data?.video?.url
      if (!clipe?.startsWith('https://')) return diz({ passo: 'clipe', estado: 'recusado' }, 409)
      if (req.nextUrl.searchParams.get('montar') === 'nao') return diz({ passo: 'clipe', estado: 'pronto', clipe })
      const x = await pecas(db, segredo, conta, b.video, b.bloco)
      if ('recusa' in x) return diz({ erro: x.recusa }, 409)
      const m = montagemDoPedaco2612(x.fonte, b.antigo, clipe)
      if ('recusa' in m) return diz({ erro: m.recusa }, 409)
      return await monta(db, segredo, conta, { chave: b.pedido, video: b.video, bloco: b.bloco, x, source: m.source, clipe, repetir: req.nextUrl.searchParams.get('montar') === 'de-novo' })
    }
    const r = await pollCreatomateRender(b.montagem)
    if (r.status === 'failed' || r.status === 'cancelled') return diz({ passo: 'montagem', estado: 'falhou' }, 409)
    if (r.status !== 'succeeded' || !r.url) return diz({ passo: 'montagem', estado: String(r.status) })
    const { data: feito } = await db.from('videos').select('id,video_url').eq('render_id', b.montagem).eq('user_id', conta).maybeSingle()
    const limpo = await guardaLimpa(db, segredo, conta, b.montagem, r.url)
    if (feito) return diz({ passo: 'pronto', video_id: (feito as { id: string }).id, video_url: (feito as { video_url: string }).video_url, limpo })
    const x = await pecas(db, segredo, conta, b.video, b.bloco)
    if ('recusa' in x) return diz({ erro: x.recusa }, 409)
    const arq = await persistRenderAssets({ userId: conta, renderId: b.montagem, videoUrl: r.url, snapshotUrl: r.snapshotUrl ?? null })
    const { data: linha, error } = await db.from('videos').insert({ user_id: conta, status: 'completed', render_id: b.montagem, video_url: arq.videoUrl, thumbnail_url: arq.thumbnailUrl, title: x.f.title, topic: x.f.topic, script: x.f.script, duration: arq.measuredSeconds ? Math.round(arq.measuredSeconds) : x.f.duration, quality_mode: x.f.quality_mode, engine_used: x.f.engine_used, platform: x.f.platform ?? 'YouTube Shorts', credits_used: 0 }).select('id').single()
    if (error?.code === '23505') return diz({ passo: 'montagem', estado: 'guardando' })
    if (error) throw error
    void writeServerEvent({ name: NOTA, userId: conta, path: ROTA, metadata: { fase: 'pronto', de: b.video, video_id: (linha as { id: string }).id, bloco: b.bloco } }).catch(() => false)
    return diz({ passo: 'pronto', video_id: (linha as { id: string }).id, video_url: arq.videoUrl, limpo })
  } catch (e) {
    console.error('[refazer-pedaco]', e instanceof Error ? e.message.slice(0, 200) : 'falhou')
    return diz({ erro: 'nao_andou' }, 502)
  }
}
