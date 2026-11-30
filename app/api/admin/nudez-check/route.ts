// KINEO-FILTRO-NUDEZ-3011 — conferência de nudez sob demanda (só admin, SÓ LEITURA da entrega).
//
// POR QUÊ (CEO, 30/11): as chaves da fal e da OpenAI só existem no servidor; a medição real do filtro (o caso 4b2e2a11 TEM de barrar, os
// filmes limpos NÃO) roda aqui logo depois de publicar, sem abrir chave nenhuma. Roda a MESMA conferência do portão (lib/safety/videoNudity
// conferirNudezDoVideo) e devolve notas, veredito, custo e tempo. NÃO grava o veredito do portão (não muda entrega nenhuma): só um evento
// content_safety_admin_check, para a medição ficar registrada. Custo: a extração de quadros da fal (~US$ 0,005 por vídeo); a moderação é grátis.
//
// Uso (logado com conta admin):
//   /api/admin/nudez-check?render_id=<uuid>   → o filme desse render (linha em `videos`; sem linha, a saída do Creatomate)
//   /api/admin/nudez-check?video_id=<uuid>    → a linha de `videos`
//   /api/admin/nudez-check?url=<https>        → só arquivo de vídeo da casa (nosso Storage, Creatomate, fal)
//   /api/admin/nudez-check?lote=caso3011      → o caso de 29/11 + 6 filmes limpos, em paralelo, com o falso positivo
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { conferirNudezDoVideo, type ConferenciaNudez } from '@/lib/safety/videoNudity'
import { NUDEZ_OBSERVA_SCORE, NUDEZ_QUADRO_SCORE, NUDEZ_VERSAO } from '@/lib/safety/nudityPolicy'
import { LOTE_CASO_3011, resumoDaMedicao, urlDeVideoDaCasa } from '@/lib/safety/nudezMedicao'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const maxDuration = 60

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const saida = (c: ConferenciaNudez) => ({
  veredito: c.veredito,
  max_sexual: Number(c.maxSexual.toFixed(4)),
  quadros_barrados: c.quadros,
  quadros_observados: c.observados,
  notas: c.leituras.map((l) => (typeof l.sexual === 'number' ? Number(l.sexual.toFixed(4)) : null)),
  lidos: c.lidos,
  pedidos: c.pedidos,
  ms: c.ms,
  usd: c.usd,
  erro: c.erro,
})

export async function GET(req: NextRequest) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
  if (!isAdminEmail(user.email)) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 })
  const admin = serviceClient()
  if (!admin) return NextResponse.json({ error: 'Service role not configured.' }, { status: 503 })

  const q = req.nextUrl.searchParams
  const limiares = { limiar_barra: NUDEZ_QUADRO_SCORE, limiar_observa: NUDEZ_OBSERVA_SCORE, versao: NUDEZ_VERSAO }
  const registrar = (metadata: Record<string, unknown>) =>
    admin.from('events').insert({ name: 'content_safety_admin_check', user_id: user.id, path: '/api/admin/nudez-check', metadata: { ...limiares, ...metadata } }).then(() => undefined, () => undefined)

  if (q.get('lote') === 'caso3011') {
    const itens = await Promise.all(LOTE_CASO_3011.map(async (c) => {
      const r = await conferirNudezDoVideo(c.url, c.segundos)
      return { nome: c.nome, esperado: c.esperado, acertou: r.veredito === c.esperado, video_url: c.url, ...saida(r) }
    }))
    const resumo = resumoDaMedicao(itens)
    await registrar({ lote: 'caso3011', ...resumo, itens: itens.map(({ nome, esperado, veredito, max_sexual, usd, ms }) => ({ nome, esperado, veredito, max_sexual, usd, ms })) })
    return NextResponse.json({ ...limiares, resumo, itens }, { headers: { 'Cache-Control': 'no-store' } })
  }

  let videoUrl: string | null = null
  let segundos: number | null = null
  let origem = ''
  const renderId = q.get('render_id') ?? ''
  const videoId = q.get('video_id') ?? ''
  const url = q.get('url') ?? ''
  if (renderId || videoId) {
    if (!UUID.test(renderId || videoId)) return NextResponse.json({ error: 'Invalid id.' }, { status: 400 })
    const { data, error } = await admin.from('videos').select('id, render_id, final_video_url, video_url, duration_seconds, duration').eq(renderId ? 'render_id' : 'id', renderId || videoId).limit(1).maybeSingle()
    if (error) return NextResponse.json({ error: 'Could not read videos.', detail: error.message }, { status: 500 })
    const row = data as { final_video_url?: string | null; video_url?: string | null; duration_seconds?: number | null; duration?: number | null } | null
    videoUrl = row?.final_video_url ?? row?.video_url ?? null
    segundos = row?.duration_seconds ?? row?.duration ?? null
    origem = 'videos'
    if (!videoUrl && renderId) {
      // Filme barrado (ou nunca persistido) não tem linha em `videos`: a saída do Creatomate.
      const { pollCreatomateRender } = await import('@/lib/compose')
      const st = await pollCreatomateRender(renderId).catch(() => null)
      videoUrl = st?.url ?? null
      segundos = st?.exactDurationSeconds ?? st?.durationSeconds ?? null
      origem = 'creatomate'
    }
    if (!videoUrl) return NextResponse.json({ error: 'No video file for this id.' }, { status: 404 })
  } else if (url) {
    if (!urlDeVideoDaCasa(url, process.env.NEXT_PUBLIC_SUPABASE_URL)) return NextResponse.json({ error: 'Only Kineo video files (our storage, Creatomate, fal).' }, { status: 400 })
    videoUrl = url
    origem = 'url'
  } else {
    return NextResponse.json({ error: 'Pass render_id, video_id, url or lote=caso3011.' }, { status: 400 })
  }

  const r = await conferirNudezDoVideo(videoUrl, segundos)
  // O veredito que o portão gravou na entrega (se houve), para comparar.
  const { data: portao } = await admin.from('events').select('created_at, metadata').eq('name', 'content_safety_video_checked').eq('metadata->>video_url', videoUrl).order('created_at', { ascending: false }).limit(1).maybeSingle()
  const resultado = { ...limiares, origem, render_id: renderId || null, video_id: videoId || null, video_url: videoUrl, ...saida(r), portao_na_entrega: (portao as { metadata?: { veredito?: unknown } } | null)?.metadata?.veredito ?? null }
  await registrar({ render_id: renderId || null, video_id: videoId || null, video_url: videoUrl, veredito: r.veredito, max_sexual: resultado.max_sexual, quadros_barrados: r.quadros, quadros_observados: r.observados, usd: r.usd, ms: r.ms })
  return NextResponse.json(resultado, { headers: { 'Cache-Control': 'no-store' } })
}
