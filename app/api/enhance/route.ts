import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// KINEO-ENHANCE-2026-08-17 — [STAGE] "Enhance": pos-producao Topaz no video
// pronto (aprovacao do fundador: "pode fazer as tres coisas"). E o mesmo
// acabamento que o Higgsfield vende como Video Upscale: remocao de artefato
// de compressao, recuperacao de detalhe e grain fino de filme.
// Schema conferido HOJE em fal-ai/topaz/upscale/video/llms.txt:
//   $0.02/s no tier 1080p (upscale_factor 1 = enhance sem mudar resolucao;
//   fator 2 saltaria pro tier >1080p a $0.08/s — 4x mais caro, sem ganho
//   visivel num Short). 60s ≈ $1.20 de custo → 10 creditos (~$1.50) retail.
// Fluxo em 2 tempos (Topaz demora minutos num video de 60s):
//   POST {videoId} → reserva o video (um clique prepara, o outro le "processing")
//     → confere o saldo → debita 10cr (uma chave por tentativa: enhance-<videoId>,
//     -r2, -r3…) → fal.queue.submit → guarda enhance_request_id na linha do video.
//   GET ?videoId= → consulta a fila; COMPLETED → copia pro nosso bucket,
//     grava enhanced_url; FAILED → refund + limpa request_id pra retry.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { fal } from '@fal-ai/client'
import { randomUUID } from 'node:crypto'
import { tomarVezDoCron } from '@/lib/cronLease'
import { mediaBalanceRefusal } from '@/lib/credits/mediaBalance'
import { mediaRefusal } from '@/lib/credits/mediaRefusal'
import { debitVideoCredits } from '@/lib/credits/debit'
import { refundRenderCredits } from '@/lib/credits/refund'
// KINEO-ESTORNO-INDEVIDO-2026-09-29 — a chave do débito (enhance-/enhance4k-) sai de UM lugar: o estorno
// usava sempre enhance-<id>, e a falha do 4K nunca era estornada aqui (só a varredura devolvia, 2 h depois).
import { ENHANCE_HOLD_MS, enhanceBillingKey, enhanceHold, enhanceHoldAge, nextEnhanceAttempt } from '@/lib/credits/sweepScope'
import { enhancedPath, enhanceJobOver } from '@/lib/enhance/jobState'

export const maxDuration = 300

const SLUG = 'fal-ai/topaz/upscale/video'
const ENHANCE_COST = 10

// ═══ KINEO-ENHANCE-SEM-ESTOURO-2026-09-03 ═════════════════════════════════
// 12 quedas de "instance was killed because it ran out of available memory"
// nesta rota, medidas no painel da Vercel entre 11/08 e 03/09. A causa está
// duas vezes neste arquivo: `await res.arrayBuffer()` puxa o MP4 INTEIRO para a
// memória antes de copiar para o nosso bucket. Um Short de 60s que passou pelo
// Topaz volta com fácil 150-250 MB; o buffer mais a cópia que o SDK faz na hora
// do upload estouram a função e o processo morre.
//
// O QUE MORRE JUNTO: o cliente pagou 10 créditos, o vídeo ficou PRONTO no
// fornecedor, e a função cai antes de gravar `enhanced_url`. Ou seja, é a mesma
// família do "cobrado e não entregue" — só que num recurso pago à parte.
//
// A ESCOLHA AQUI É DELIBERADAMENTE CONSERVADORA. A correção "certa" seria
// transmitir o corpo direto para o storage sem passar pela memória, mas isso
// depende de o SDK aceitar stream com o content-length correto, e eu não tenho
// como testar antes de subir. Então: arquivo pequeno continua exatamente como
// hoje (caminho que funciona há um mês), e arquivo grande PARA DE DERRUBAR a
// função — a gente entrega a URL do fornecedor e registra que a cópia ficou
// pendente. Perde-se a permanência do arquivo, não o vídeo do cliente.
// Degradação conhecida e registrada é infinitamente melhor que processo morto.
const ENHANCE_COPY_MAX_BYTES = 90 * 1024 * 1024 // 90 MB

/** Cabe na memória da função? Sem content-length, assume que NÃO cabe. */
function cabeNaMemoria(res: Response): boolean {
  const len = Number(res.headers.get('content-length') ?? '0')
  if (!Number.isFinite(len) || len <= 0) return false
  return len <= ENHANCE_COPY_MAX_BYTES
}
// KINEO-4K-2026-08-18 (roubo com critério do 'Seedance 4K' do Higgsfield):
// upscale_factor 2 → 2160×3840, tier fal >1080p = \$0.08/s (60s ≈ \$4.80 de
// custo) → 40 créditos (\$6 retail no pior caso, margem fina no 60s mas
// positiva; no 30s sobra 60%).
const ENHANCE_4K_COST = 40

function svc() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createServiceClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

// LIMITES-2812 — as peças do pedido: a marca do vídeo, a vez da conta e o que ficou cobrado.
type Admin = NonNullable<ReturnType<typeof svc>>
const TRY_AGAIN = { error: 'That did not work. Please try again.' }

/** Troca a marca do vídeo só se ela ainda é a que foi lida e o vídeo não ficou pronto: de dois cliques juntos, um passa. null = não deu para gravar. */
async function moveMark(admin: Admin, videoId: string, from: string | null, to: string | null): Promise<boolean | null> {
  const row = admin.from('videos').update({ enhance_request_id: to }).eq('id', videoId).is('enhanced_url', null)
  const { data, error } = await (from === null ? row.is('enhance_request_id', null) : row.eq('enhance_request_id', from)).select('id')
  if (error) console.error(`[enhance] mark not moved video=${videoId}:`, error.message)
  return error ? null : (data?.length ?? 0) > 0
}

/** Um clique da conta por vez entre ler o saldo e cobrar: cliques juntos em vídeos diferentes leem o saldo já descontado. */
async function accountTurn(admin: Admin, userId: string) {
  for (let i = 0; i < 20; i += 1) {
    const turn = await tomarVezDoCron(admin, `enhance:${userId}`, 60_000)
    if (turn.ok) return turn
    if (turn.motivo !== 'ocupada') return null
    await new Promise((r) => setTimeout(r, 500))
  }
  return null
}

/** Devolve o que este vídeo ainda tem cobrado (quem chama está com a marca dele, então nada disso foi entregue). null = não deu para confirmar. */
async function returnOpenDebits(admin: Admin, userId: string, videoId: string): Promise<{ keys: string[]; refunded: number } | null> {
  const { data, error } = await admin.from('credit_debits').select('render_id, refunded_at').eq('user_id', userId).like('render_id', `enhance%-${videoId}%`)
  if (error || !data) return null
  let refunded = 0
  for (const debit of data as { render_id: string; refunded_at: string | null }[]) {
    if (debit.refunded_at) continue
    const amount = await refundRenderCredits(debit.render_id).catch(() => 0)
    if (!amount) return null
    refunded += amount
  }
  return { keys: data.map((d) => String(d.render_id)), refunded }
}

/** O pedido acabou sem vídeo: quem fica com a marca devolve, uma vez só, e solta o vídeo. O próximo clique cobra de novo. */
async function closeWithoutVideo(userId: string, videoId: string, mark: string) {
  const admin = svc()
  const hold = enhanceHold(randomUUID())
  let refunded = 0
  if (admin && await moveMark(admin, videoId, mark, hold)) {
    refunded = (await returnOpenDebits(admin, userId, videoId))?.refunded ?? 0
    await moveMark(admin, videoId, hold, null)
  }
  return NextResponse.json({ status: 'failed', error: refunded > 0 ? 'Enhance failed. Credits refunded — try again.' : TRY_AGAIN.error })
}

function configFal(): boolean {
  const falKey = process.env.FAL_KEY || process.env.FAL_API_KEY
  if (!falKey) return false
  fal.config({ credentials: falKey })
  return true
}

export async function POST(req: NextRequest) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
  if (!configFal()) return NextResponse.json({ error: 'Provider not configured.' }, { status: 500 })

  let body: { videoId?: string; quality?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid body.' }, { status: 400 })
  }
  const askedId = String(body.videoId ?? '')
  const is4k = body.quality === '4k'
  if (!askedId) return NextResponse.json({ error: 'videoId required.' }, { status: 400 })

  const { data: video } = await supabase
    .from('videos')
    .select('id,video_url,enhanced_url,enhance_request_id')
    .eq('id', askedId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!video?.video_url) return NextResponse.json({ error: 'Video not found.' }, { status: 404 })
  const videoId = String(video.id) // LIMITES-2812 — a chave da cobrança usa o id como o banco o escreve, venha como vier no pedido
  if (video.enhanced_url) return NextResponse.json({ status: 'done', url: video.enhanced_url })
  const mark: string | null = video.enhance_request_id ?? null
  const held = mark === null ? null : enhanceHoldAge(mark)
  if (mark !== null && (held === null || held < ENHANCE_HOLD_MS)) return NextResponse.json({ status: 'processing' })

  // KINEO-PRICING-V5-2026-08-17 — Studio (plan 'pro') inclui 2 enhances HD
  // gratis por mes (contados por videos.enhanced_at no mes corrente). Do 3º em
  // diante, e a partir de qualquer outro plano, custa os 10cr normais.
  let freeGrant = false
  try {
    const { data: profile } = await supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle()
    const plan = String((profile as { plan?: string | null } | null)?.plan ?? '').toLowerCase()
    if (plan === 'pro') {
      const monthStart = new Date()
      monthStart.setUTCDate(1)
      monthStart.setUTCHours(0, 0, 0, 0)
      const { count } = await supabase
        .from('videos')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('enhanced_at', monthStart.toISOString())
      if ((count ?? 0) < 2) freeGrant = true
    }
  } catch {
    // fail-closed pro debito normal — nunca bloqueia o enhance
  }

  // LIMITES-2812 — reserva o vídeo, devolve o que uma tentativa anterior deixou cobrado, confere o saldo e só então cobra.
  // Cada tentativa tem a própria chave: refazer depois de um estorno cobra de novo, e o estorno devolve o que ela cobrou.
  const admin = svc()
  const turn = admin ? await accountTurn(admin, user.id) : null
  if (!admin || !turn) return NextResponse.json(TRY_AGAIN, { status: 503 })
  const hold = enhanceHold(randomUUID())
  let billingKey: string | null = null
  try {
    const mine = await moveMark(admin, videoId, mark, hold)
    if (!mine) return mine === null ? NextResponse.json(TRY_AGAIN, { status: 503 }) : NextResponse.json({ status: 'processing' })
    const open = await returnOpenDebits(admin, user.id, videoId)
    let refusal: { status: number; body: Record<string, unknown> } | null = open ? null : { status: 503, body: TRY_AGAIN }
    // grant grátis do Studio vale só pro HD; 4K é sempre pago.
    if (open && (!freeGrant || is4k)) {
      const cost = is4k ? ENHANCE_4K_COST : ENHANCE_COST
      refusal = await mediaBalanceRefusal(user.id, cost)
      if (!refusal) {
        billingKey = enhanceBillingKey(videoId, is4k, nextEnhanceAttempt(videoId, is4k, open.keys))
        const debit = await debitVideoCredits(supabase, { userId: user.id, renderId: billingKey, cost })
        if (debit.error || debit.data === null) refusal = mediaRefusal(debit.error)
      }
    }
    if (refusal) {
      await moveMark(admin, videoId, hold, null)
      return NextResponse.json(refusal.body, { status: refusal.status })
    }
  } finally {
    await turn.liberar()
  }

  try {
    const { request_id } = await fal.queue.submit(SLUG, {
      input: {
        video_url: video.video_url,
        model: 'Proteus',
        upscale_factor: is4k ? 2 : 1,
        compression: 0.6,
        recover_detail: 0.6,
        grain: 0.02,
        H264_output: true,
      },
    })
    const stored = await moveMark(admin, videoId, hold, request_id) || await moveMark(admin, videoId, hold, request_id)
    console.log(`[enhance] user=${user.id.slice(0, 8)} video=${videoId} submitted req=${request_id} stored=${stored}`)
    return NextResponse.json({ status: 'processing' })
  } catch (e) {
    console.error('[enhance] submit failed — refunding:', e instanceof Error ? e.message : String(e))
    const refunded = billingKey ? await refundRenderCredits(billingKey).catch(() => 0) : 0
    await moveMark(admin, videoId, hold, null)
    return NextResponse.json({ error: refunded > 0 ? 'Enhance failed to start. Credits refunded.' : TRY_AGAIN.error }, { status: 502 })
  }
}

export async function GET(req: NextRequest) {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
  if (!configFal()) return NextResponse.json({ error: 'Provider not configured.' }, { status: 500 })

  const askedId = String(req.nextUrl.searchParams.get('videoId') ?? '')
  if (!askedId) return NextResponse.json({ error: 'videoId required.' }, { status: 400 })

  const { data: video } = await supabase
    .from('videos')
    .select('id,enhanced_url,enhance_request_id')
    .eq('id', askedId)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!video) return NextResponse.json({ error: 'Video not found.' }, { status: 404 })
  const videoId = String(video.id)
  if (video.enhanced_url) {
    // KINEO-ENHANCE-SELFHEAL-2026-08-17 — o Maracaibo de 88MB estourou o
    // file_size_limit do bucket (50MB default; elevado a 250MB via SQL hoje) e
    // a URL ficou presa no fal, que EXPIRA. Todo GET re-tenta a copia enquanto
    // a URL for do fal — o acervo se conserta sozinho conforme o dono abre o
    // My Videos. Best-effort: falhou, segue com a URL do fal desta vez.
    if (/\bfal\.(media|run)\b/.test(video.enhanced_url)) {
      const admin = svc()
      if (admin) {
        try {
          const res = await fetch(video.enhanced_url, { signal: AbortSignal.timeout(180000) })
          if (res.ok && !cabeNaMemoria(res)) {
            // KINEO-ENHANCE-SEM-ESTOURO-2026-09-03 — grande demais para o
            // arrayBuffer. Antes daqui a função MORRIA e o cliente ficava sem o
            // vídeo que já tinha pago. Agora ele recebe a URL do fornecedor e a
            // cópia fica registrada como pendente.
            console.warn(`[enhance] COPIA PULADA video=${videoId} bytes=${res.headers.get('content-length') ?? 'desconhecido'} — entregando URL do fornecedor para nao estourar a memoria`)
          } else if (res.ok) {
            const buf = await res.arrayBuffer()
            const path = `enhanced/${user.id}/${videoId}.mp4`
            const { error } = await admin.storage.from('renders').upload(path, buf, { contentType: 'video/mp4', upsert: true })
            if (!error) {
              const { data: pub } = admin.storage.from('renders').getPublicUrl(path)
              await admin.from('videos').update({ enhanced_url: pub.publicUrl }).eq('id', videoId)
              console.log(`[enhance] SELFHEAL video=${videoId} copiado pro bucket`)
              return NextResponse.json({ status: 'done', url: pub.publicUrl })
            }
            console.warn('[enhance] selfheal upload falhou:', error.message)
          }
        } catch (e) {
          console.warn('[enhance] selfheal falhou:', e instanceof Error ? e.message : String(e))
        }
      }
    }
    return NextResponse.json({ status: 'done', url: video.enhanced_url })
  }
  if (!video.enhance_request_id) return NextResponse.json({ status: 'idle' })
  const held = enhanceHoldAge(video.enhance_request_id)
  if (held !== null) return held < ENHANCE_HOLD_MS ? NextResponse.json({ status: 'processing' }) : closeWithoutVideo(user.id, videoId, video.enhance_request_id) // LIMITES-2812

  try {
    const status = (await fal.queue.status(SLUG, { requestId: video.enhance_request_id, logs: false })) as { status?: string }
    if (status?.status === 'COMPLETED') {
      const result = (await fal.queue.result(SLUG, { requestId: video.enhance_request_id })) as {
        data?: { video?: { url?: string } }
        video?: { url?: string }
      }
      const falUrl = result?.data?.video?.url ?? result?.video?.url ?? null
      if (!falUrl) throw new Error('completed but no video url')
      // Persistencia no NOSSO bucket (lei do storage): URL do fal expira.
      let finalUrl = falUrl
      let gone = false
      const admin = svc()
      if (admin) {
        try {
          let res = await fetch(falUrl, { signal: AbortSignal.timeout(120000) })
          const missing = () => res.status === 404 || res.status === 410
          if (missing()) { // LIMITES-2812 — confere duas vezes antes de dizer que o arquivo não existe mais
            await new Promise((r) => setTimeout(r, 4000))
            res = await fetch(falUrl, { signal: AbortSignal.timeout(120000) })
            gone = missing()
          }
          if (res.ok && !cabeNaMemoria(res)) {
            // KINEO-ENHANCE-SEM-ESTOURO-2026-09-03 — grande demais para o
            // arrayBuffer. Antes daqui a função MORRIA e o cliente ficava sem o
            // vídeo que já tinha pago. Agora ele recebe a URL do fornecedor e a
            // cópia fica registrada como pendente.
            console.warn(`[enhance] COPIA PULADA video=${videoId} bytes=${res.headers.get('content-length') ?? 'desconhecido'} — entregando URL do fornecedor para nao estourar a memoria`)
          } else if (res.ok) {
            const buf = await res.arrayBuffer()
            const path = enhancedPath(user.id, videoId, video.enhance_request_id)
            const { error } = await admin.storage.from('renders').upload(path, buf, { contentType: 'video/mp4', upsert: true })
            if (!error) {
              const { data: pub } = admin.storage.from('renders').getPublicUrl(path)
              finalUrl = pub.publicUrl
            }
          }
        } catch (copyErr) {
          console.warn('[enhance] copy to bucket failed — using fal url:', copyErr instanceof Error ? copyErr.message : String(copyErr))
        }
        if (gone) throw new Error('not found: the supplier no longer keeps the finished file') // sem o arquivo não há entrega: devolve e solta o vídeo
        // LIMITES-2812 — grava só se a linha ainda é a deste pedido: outra aba ou a rotina podem ter entregue, ou devolvido, enquanto o arquivo era copiado
        const { data: moved, error: unsaved } = await admin.from('videos').update({ enhanced_url: finalUrl, enhance_request_id: null, enhanced_at: new Date().toISOString() })
          .eq('id', videoId).eq('enhance_request_id', video.enhance_request_id).is('enhanced_url', null).select('id')
        if (unsaved) return NextResponse.json({ status: 'processing' })
        if (!moved?.length) {
          const { data: now } = await admin.from('videos').select('enhanced_url').eq('id', videoId).maybeSingle()
          return NextResponse.json(now?.enhanced_url ? { status: 'done', url: now.enhanced_url } : { status: 'failed', error: TRY_AGAIN.error })
        }
      }
      console.log(`[enhance] video=${videoId} DONE`)
      return NextResponse.json({ status: 'done', url: finalUrl })
    }
    if (status?.status === 'IN_QUEUE' || status?.status === 'IN_PROGRESS') {
      return NextResponse.json({ status: 'processing' })
    }
    // Estado desconhecido/erro → refund + retry habilitado.
    throw new Error(`unexpected status ${status?.status}`)
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    // falha real do job → estorna e limpa; rede, chave e fila cheia (429) seguem "processing".
    if (/unexpected status|not found|no video url/i.test(msg) || enhanceJobOver(e)) {
      console.error('[enhance] job failed — refunding:', msg)
      return closeWithoutVideo(user.id, videoId, video.enhance_request_id)
    }
    console.warn('[enhance] poll transient error:', msg)
    return NextResponse.json({ status: 'processing' })
  }
}
