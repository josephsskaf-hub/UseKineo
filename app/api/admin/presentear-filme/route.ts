// PRESENTEAR-FILME-2612 — POST { video_id, para, titulo?, no_lugar_de?, confirmar? }: põe na Library de uma pessoa o filme que a casa refez para ela: sem a marca d'água para quem paga, com ela na conta grátis.
// Sem `confirmar: true` é ensaio: diz o que faria e não grava nada. A regra está em lib/admin/presentearFilme2612.ts; aqui só o login do dono, o banco e os arquivos.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '../_shared/db'
import { isConfirmedFounder } from '@/lib/internalAccounts'
import { writeServerEvent } from '@/lib/serverEvents'
import { BUCKET_COPIA_LIMPA_0712, caminhoPrivado0712, COPIA_LIMPA_NO_RENDER_0712, COPIA_LIMPA_NA_HORA_0101, EVENTO_RENDER_LIMPO_0712, metadadosDoRenderLimpo } from '@/lib/copiaLimpa0712'
import { existeNoBucket, guardarCopiaLimpa0712, vinculoDoFilme } from '@/lib/copiaLimpa0712Server'
import { isPayingPlan } from '../_shared/mrr'
import { EVENTO_FILME_PRESENTEADO_2612, presentearFilme2612, type FilmeDaCasa2612, type PedidoDoPresente2612 } from '@/lib/admin/presentearFilme2612'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'
export const maxDuration = 60

const PUBLICO = 'renders'
const diz = (corpo: Record<string, unknown>, status = 200) => NextResponse.json(corpo, { status, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  const { data: { user } } = await createClient().auth.getUser()
  if (!user || !isConfirmedFounder(user)) return diz({ erro: 'so_o_dono' }, 403)
  const db = serviceClient()
  if (!db) return diz({ erro: 'servidor' }, 503)
  const pedido = (await req.json().catch(() => ({}))) as PedidoDoPresente2612
  let elo: { renderLimpo: string } | null = null
  let sourceGift: string | undefined
  const archived = async (render: string) => COPIA_LIMPA_NA_HORA_0101 === 'on' &&
    !!await (await import('@/lib/fonteLimpa0101')).archivedSource(db, user.id, render)
  try {
    const r = await presentearFilme2612(user.id, pedido ?? {}, {
      filme: async (id, dono) => { const { data, error } = await db.from('videos').select('id,user_id,status,render_id,thumbnail_url,title,topic,script,duration,quality_mode,engine_used,platform,video_url,final_video_url').eq('id', id).eq('user_id', dono).maybeSingle(); if (error) throw error; return (data as FilmeDaCasa2612 | null) ?? null },
      conta: async (id) => { const { data, error } = await db.from('profiles').select('id,has_paid,plan').eq('id', id).maybeSingle(); if (error) throw error; const c = data as { has_paid: boolean | null; plan: string | null } | null; if (!c) return 'nao_existe'
        return c.has_paid === true && isPayingPlan(c.plan) ? 'paga' : 'gratis' },
      original: async (id, dela) => { const { data, error } = await db.from('videos').select('created_at').eq('id', id).eq('user_id', dela).eq('status', 'completed').maybeSingle(); if (error) throw error; return (data as { created_at: string } | null)?.created_at ?? null },
      // a montagem que ganha a plaqueta deixa um vínculo assinado com a sua versão limpa; a que nasce limpa (refazer-pedaco) não
      temMarca: async (render) => {
        elo = await vinculoDoFilme(db, user.id, render)
        if (!elo && await archived(render)) sourceGift = render
        return !!elo || !!sourceGift
      },
      entregue: async (presente) => { const { data, error } = await db.from('videos').select('id').eq('render_id', presente).maybeSingle(); if (error) throw error; return (data as { id: string } | null)?.id ?? null },
      limpa: async (render, soOlhar) => {
        const caminho = caminhoPrivado0712(process.env.SUPABASE_SERVICE_ROLE_KEY, user.id, render)
        if (sourceGift) return caminho
        if (caminho && (await existeNoBucket(db, caminho))) return caminho // já guardada, ou filme que nasceu sem a plaqueta (refazer-pedaco)
        if (await archived(render)) {
          if (soOlhar) return caminho
          const copy = await (await import('@/lib/filaLimpa0101')).prepareCopy(db, user.id, render, false, 36000)
          return copy.status === 'guardada' ? copy.caminho : null
        }
        if (soOlhar) return null
        const g = await guardarCopiaLimpa0712(db, user.id, render, 20_000)
        return g.status === 'guardada' ? g.caminho : null
      },
      levar: async (caminho, capa, para, novo, marcado) => {
        const abrir = async () => {
          if (!marcado) { const { data, error } = await db.storage.from(BUCKET_COPIA_LIMPA_0712).download(caminho); if (error || !data) throw error ?? new Error('copia_limpa_nao_abriu'); return data.arrayBuffer() }
          const r = await fetch(marcado, { cache: 'no-store', signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error('filme_com_marca_nao_abriu')
          // a limpa vai para o cofre da pessoa, com o vínculo assinado em nome dela: é onde o site a procura quando ela assina. Sem isso, o filme com a marca vai do mesmo jeito
          const chave = process.env.SUPABASE_SERVICE_ROLE_KEY, cofre = caminhoPrivado0712(chave, para, novo)
          if (sourceGift) await (await import('@/lib/fonteLimpa0101')).transferSource(db, user.id, sourceGift, para, novo)
          if (cofre && elo) {
            await db.storage.from(BUCKET_COPIA_LIMPA_0712).copy(caminho, cofre).then(() => null, () => null)
            const metadata = metadadosDoRenderLimpo({ secret: chave, userId: para, renderMarcado: novo, renderLimpo: elo.renderLimpo, modo: COPIA_LIMPA_NO_RENDER_0712 })
            // sem o vínculo gravado, ao assinar ela pediria uma cópia que o site não acha: nada é entregue, e dá para repetir
            if (!metadata || !(await writeServerEvent({ name: EVENTO_RENDER_LIMPO_0712, userId: para, sessionId: novo, path: '/api/admin/presentear-filme', metadata }))) throw new Error('vinculo_nao_gravou')
          }
          return r.arrayBuffer()
        }
        const filme = await abrir()
        const por = async (nome: string, dados: ArrayBuffer, tipo: string) => { const up = await db.storage.from(PUBLICO).upload(nome, Buffer.from(dados), { contentType: tipo, upsert: false }); if (up.error && !/already exists|duplicate/i.test(up.error.message) /* a tentativa anterior parou no meio: o arquivo é o mesmo */) throw up.error; return db.storage.from(PUBLICO).getPublicUrl(nome).data.publicUrl }
        const video = await por(`${para}/${novo}${marcado ? '-m' : ''}.mp4`, filme, 'video/mp4') // nome próprio: uma tentativa antiga, quando a pessoa pagava, pode ter deixado aqui o arquivo limpo
        // sem a capa o filme vai do mesmo jeito: a Library desenha a do próprio vídeo
        const img = capa ? await fetch(capa, { cache: 'no-store', signal: AbortSignal.timeout(8_000) }).then(async (r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : null
        return { video, capa: img ? await por(`${para}/${novo}.jpg`, img, 'image/jpeg').catch(() => null) : null }
      },
      gravar: async (linha) => { const { data, error } = await db.from('videos').insert(linha).select('id').single(); if (error?.code === '23505') return null; if (error) throw error; return (data as { id: string }).id },
      evento: async (para, dados) => { await writeServerEvent({ name: EVENTO_FILME_PRESENTEADO_2612, userId: para, path: '/api/admin/presentear-filme', metadata: dados }) },
    })
    return diz(r.corpo, r.status)
  } catch (e) {
    console.error('[presentear-filme]', e instanceof Error ? e.message : (e as { message?: string })?.message ?? 'falhou')
    return diz({ erro: 'falhou' }, 500)
  }
}
