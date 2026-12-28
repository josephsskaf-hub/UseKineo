import { createClient } from '@supabase/supabase-js'
import { enhanceHoldAge } from '@/lib/credits/sweepScope'
import { enhancedPath, enhanceJob } from '@/lib/enhance/jobState'

// LIMITES-2812 — "You can leave — the HD file will also be in your Library": quem fechou a aba recebe do mesmo jeito. A rotina de hora em hora pergunta
// pelos HD que ninguém buscou, copia o arquivo para o nosso bucket e grava na linha do vídeo. Arquivo grande demais para a memória fica no endereço do
// fornecedor, como na rota: conferidos em 28/12/2026, os de agosto e de novembro ainda abriam. Aqui ninguém mexe em crédito: quem devolve é a varredura de estorno, que roda logo depois.
const COPY_MAX_BYTES = 90 * 1024 * 1024
const PER_RUN = 40
const COPIES_PER_RUN = 4
const BUDGET_MS = 45_000

type Waiting = { id: string; user_id: string; enhance_request_id: string }

export async function deliverFinishedEnhances(): Promise<{ asked: number; delivered: number; released: number }> {
  const result = { asked: 0, delivered: 0, released: 0 }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return result
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  const started = Date.now()
  const { data, error } = await db.from('videos').select('id, user_id, enhance_request_id').not('enhance_request_id', 'is', null).is('enhanced_url', null)
    .order('created_at', { ascending: false }).limit(PER_RUN)
  if (error) { console.error('[enhance/deliver] query failed:', error.message); return result }
  for (const video of (data ?? []) as Waiting[]) {
    if (result.delivered >= COPIES_PER_RUN || Date.now() - started > BUDGET_MS) break
    const mark = video.enhance_request_id
    if (enhanceHoldAge(mark) !== null) continue // a rota ainda prepara este pedido
    const job = await enhanceJob(mark)
    result.asked += 1
    // grava só se a linha ainda é a deste pedido: a aba aberta pode ter chegado primeiro
    const put = async (fields: Record<string, unknown>) => {
      const { data: moved } = await db.from('videos').update({ ...fields, enhance_request_id: null }).eq('id', video.id).eq('enhance_request_id', mark).is('enhanced_url', null).select('id')
      return (moved?.length ?? 0) > 0
    }
    if (job.state === 'ready' && job.url) {
      let finalUrl: string | null = null, gone = false
      try {
        let res = await fetch(job.url, { signal: AbortSignal.timeout(40_000) })
        const missing = () => res.status === 404 || res.status === 410
        if (missing()) { // confere duas vezes, como a rota, antes de dizer que o arquivo não existe mais
          await new Promise((r) => setTimeout(r, 4000))
          res = await fetch(job.url, { signal: AbortSignal.timeout(40_000) })
          gone = missing()
        }
        const bytes = Number(res.headers.get('content-length') ?? '0')
        if (res.ok) finalUrl = job.url
        if (res.ok && bytes > 0 && bytes <= COPY_MAX_BYTES) {
          const path = enhancedPath(video.user_id, video.id, mark)
          const { error: failed } = await db.storage.from('renders').upload(path, await res.arrayBuffer(), { contentType: 'video/mp4', upsert: true })
          if (!failed) finalUrl = db.storage.from('renders').getPublicUrl(path).data.publicUrl
        }
      } catch (e) {
        console.warn(`[enhance/deliver] copy failed video=${video.id}:`, e instanceof Error ? e.message : String(e))
        continue
      }
      // o arquivo não existe mais: solta o vídeo, e a varredura devolve o que ele tem cobrado
      if (gone) { if (await put({})) result.released += 1; continue }
      if (finalUrl && await put({ enhanced_url: finalUrl, enhanced_at: new Date().toISOString() })) result.delivered += 1 // o arquivo não respondeu agora: a próxima rodada tenta de novo
      continue
    }
    if (job.state !== 'over') continue
    // sem vídeo: com cobrança aberta, quem devolve e solta é a varredura; sem cobrança (o HD incluído do plano), só solta
    const { data: open, error: unread } = await db.from('credit_debits').select('render_id').eq('user_id', video.user_id).like('render_id', `enhance%-${video.id}%`).is('refunded_at', null)
    if (!unread && (open?.length ?? 0) === 0 && await put({})) result.released += 1
  }
  if (result.asked) console.log('[enhance/deliver]', JSON.stringify(result))
  return result
}
