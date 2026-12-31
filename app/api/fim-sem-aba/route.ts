import { NextRequest, NextResponse } from 'next/server'
import { createClient as adminClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { depoisDaResposta } from '@/lib/posResposta'
import { GET as resgate } from '@/app/api/cron/finish-stranded-renders/route'
import { CINEMATIC_CLAIM_EVENT, validCinematicGenerationId } from '@/lib/cinematic/claim'
import { identificar3112, pedidoFal3112 } from '@/lib/cinematic/aviso3112'
import { habilitado3112, TERMINA_SEM_A_ABA_3112 } from '@/lib/cinematic/terminaSemAba3112'
import { acordar3112, alvos3112, marcarAba, type Aviso } from '@/lib/cinematic/resgate3112'

export const maxDuration = 300
const fim = (status = 204) => new NextResponse(null, { status })

async function corpo(req: Request, limite: number) {
  if (!req.body || Number(req.headers.get('content-length')) > limite) return
  const reader = req.body.getReader()
  const partes = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return Buffer.concat(partes)
    if ((total += value.length) > limite) { await reader.cancel(); return }
    partes.push(value)
  }
}

export async function POST(req: NextRequest) {
  if (TERMINA_SEM_A_ABA_3112 === 'off') return fim()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY
  const cron = process.env.CRON_SECRET
  if (!url || !secret || !cron) return fim(503)
  const db = adminClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } })
  const q = req.nextUrl.searchParams
  const aba = q.get('aba')
  const acionar = (userId: string, generationId: string, aviso: Aviso) =>
    acordar3112(db, secret, { userId, generationId }, aviso, async alvo => {
      const local = new NextRequest(new URL('/api/cron/finish-stranded-renders', req.url), {
        headers: { authorization: 'Bearer ' + cron, 'x-kineo-um-filme': '1' },
      })
      alvos3112.set(local, alvo)
      await resgate(local)
    })
  if (aba === 'visivel' || aba === 'escondida') {
    if (req.headers.get('origin') !== req.nextUrl.origin) return fim(403)
    const generationId = (await corpo(req, 100))?.toString()
    if (!validCinematicGenerationId(generationId)) return fim(400)
    const { data: { user } } = await createClient().auth.getUser()
    if (!user || !habilitado3112(user.email)) return fim(403)
    const p = { userId: user.id, generationId }
    if (!await marcarAba(db, p, aba === 'escondida')) return fim(503)
    if (aba === 'escondida') depoisDaResposta('aba3112', () => acionar(user.id, generationId, { quem: 'aba_escondida' }))
    return fim()
  }
  const alvo = identificar3112(q)
  if (!alvo) return fim(403)
  const raw = await corpo(req, 1024 * 1024)
  if (!raw) return fim(413)
  let aviso: Aviso
  if (alvo.f === 'fal') {
    const pedido = await pedidoFal3112(req.headers, raw).catch(() => undefined)
    if (!pedido) return fim(pedido === null ? 403 : 503)
    aviso = { quem: 'aviso_fal', pedido }
  } else {
    // Só igualdade com o recibo assinado. Não usamos URL, status, erro ou custo do POST.
    let pedido
    try { pedido = JSON.parse(raw.toString())?.id } catch { return fim(400) }
    if (typeof pedido !== 'string' || !pedido || pedido.length > 200) return fim(400)
    aviso = { quem: 'aviso_creatomate', pedido }
  }
  const agendado = depoisDaResposta('aviso3112', async () => {
    const { data } = await db.from('events').select('user_id,session_id').eq('id', alvo.claim)
      .eq('name', CINEMATIC_CLAIM_EVENT).maybeSingle()
    if (data?.user_id && data.session_id) await acionar(data.user_id, data.session_id, aviso)
  })
  return fim(agendado ? 204 : 503)
}
