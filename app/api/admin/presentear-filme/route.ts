// PRESENTEAR-FILME-2612 — POST { video_id, para, titulo?, confirmar? }: põe na Library de uma pessoa o filme que a casa refez para ela, sem a marca d'água.
// Sem `confirmar: true` é ensaio: diz o que faria e não grava nada. A regra está em lib/admin/presentearFilme2612.ts; aqui só o login do dono, o banco e os arquivos.
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isAdminEmail, serviceClient } from '../_shared/db'
import { writeServerEvent } from '@/lib/serverEvents'
import { BUCKET_COPIA_LIMPA_0712 } from '@/lib/copiaLimpa0712'
import { guardarCopiaLimpa0712 } from '@/lib/copiaLimpa0712Server'
import { EVENTO_FILME_PRESENTEADO_2612, presentearFilme2612, type FilmeDaCasa2612, type PedidoDoPresente2612 } from '@/lib/admin/presentearFilme2612'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 60

const PUBLICO = 'renders'
const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isAdminEmail(user.email)) return diz({ erro: 'so_o_dono' }, 403)
  const db = serviceClient()
  if (!db) return diz({ erro: 'servidor' }, 503)
  const pedido = (await req.json().catch(() => ({}))) as PedidoDoPresente2612
  try {
    const r = await presentearFilme2612(user.id, pedido ?? {}, {
      filme: async (id) => { const { data, error } = await db.from('videos').select('id,user_id,status,render_id,thumbnail_url,title,topic,script,duration,quality_mode,engine_used,platform').eq('id', id).maybeSingle(); if (error) throw error; return (data as FilmeDaCasa2612 | null) ?? null },
      conta: async (id) => { const { data, error } = await db.from('profiles').select('id').eq('id', id).maybeSingle(); if (error) throw error; return !!data },
      entregue: async (videoId, para) => { const { data, error } = await db.from('events').select('id').eq('name', EVENTO_FILME_PRESENTEADO_2612).eq('user_id', para).contains('metadata', { de: videoId }).limit(1); if (error) throw error; return (data ?? []).length > 0 },
      limpa: async (render) => { const g = await guardarCopiaLimpa0712(db, user.id, render, 20_000); return g.status === 'guardada' ? g.caminho : null },
      levar: async (caminho, capa, para, novo) => {
        const { data, error } = await db.storage.from(BUCKET_COPIA_LIMPA_0712).download(caminho)
        if (error || !data) throw error ?? new Error('copia_limpa_nao_abriu')
        const por = async (nome: string, dados: ArrayBuffer, tipo: string) => { const up = await db.storage.from(PUBLICO).upload(nome, Buffer.from(dados), { contentType: tipo, upsert: false }); if (up.error) throw up.error; return db.storage.from(PUBLICO).getPublicUrl(nome).data.publicUrl }
        const video = await por(`${para}/${novo}.mp4`, await data.arrayBuffer(), 'video/mp4')
        // sem a capa o filme vai do mesmo jeito: a Library desenha a do próprio vídeo
        const img = capa ? await fetch(capa, { cache: 'no-store', signal: AbortSignal.timeout(8_000) }).then(async (r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : null
        return { video, capa: img ? await por(`${para}/${novo}.jpg`, img, 'image/jpeg').catch(() => null) : null }
      },
      gravar: async (linha) => { const { data, error } = await db.from('videos').insert(linha).select('id').single(); if (error) throw error; return (data as { id: string }).id },
      evento: async (para, dados) => { await writeServerEvent({ name: EVENTO_FILME_PRESENTEADO_2612, userId: para, path: '/api/admin/presentear-filme', metadata: dados }) },
      novoId: randomUUID,
    })
    return diz(r.corpo, r.status)
  } catch (e) {
    console.error('[presentear-filme]', e instanceof Error ? e.message : (e as { message?: string })?.message ?? 'falhou')
    return diz({ erro: 'falhou' }, 500)
  }
}
