import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
// KINEO-COPIA-LIMPA-0712 — a rota por render_id (por baixo do contrato da tela, que é /api/compose/clean-copy por
// video_id). Com COPIA_LIMPA_NO_RENDER_0712 em 'off' a rota responde "desligada" e não lê nada.
//
//   GET  ?render_id=<id>  → { chave, ativa, render_id, pedida, existe, pago }  (sem render_id: o último filme pedido)
//   POST { render_id }    → 200 { url, expira_em_s } · 402 { pago:false } SÓ com o pedido gravado · 500 pedido não gravado
//                            · 202 { pendente:true } · 404 { erro:'desligada' | 'sem_copia' } · 401 sem login
//   Leitura que falha = 503 { erro:'leitura' } (nunca "não existe").
// O usuário vem SÓ de auth.getUser(). "Pago" é o perfil escrito pelo webhook da Stripe (has_paid / plan), nunca a
// sessão de checkout. Nenhum crédito é debitado aqui; nenhum preço é lido ou escrito; nenhum plano muda.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { writeServerEvent } from '@/lib/serverEvents'
import {
  COPIA_LIMPA_NO_RENDER_0712,
  EVENTO_ENTREGUE_0712,
  COPIA_LIMPA_NA_HORA_0101,
  URL_ASSINADA_SEGUNDOS_0712,
  caminhoPrivado0712,
  decidirPost0712,
  renderIdValido,
} from '@/lib/copiaLimpa0712'
import {
  adminCopiaLimpa0712,
  chaveValePara,
  contaPagaPeloWebhook,
  existeNoBucket,
  fonteReexportavel0712,
  guardarCopiaLimpa0712,
  registrarPedido0712,
  reexportar0712,
  ultimoPedido0712,
  urlAssinada0712,
  vinculoDoFilme,
} from '@/lib/copiaLimpa0712Server'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const semCache = { 'Cache-Control': 'no-store' }
const leituraFalhou = () => NextResponse.json({ erro: 'leitura' }, { status: 503, headers: semCache })

async function usuario() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user ?? null
}

export async function GET(req: NextRequest) {
  const user = await usuario()
  const pedidoNaUrl = req.nextUrl.searchParams.get('render_id')
  const download = req.nextUrl.searchParams.get('download') === '1'
  if (download && !renderIdValido(pedidoNaUrl)) return NextResponse.json({ erro: 'sem_copia' }, { status: 404 })
  if (download && !user) {
    const back = '/api/compose/copia-limpa?download=1&render_id=' + pedidoNaUrl
    return NextResponse.redirect(req.nextUrl.origin + '/login?redirect=' + encodeURIComponent(back), 302)
  }
  if (!user) return NextResponse.json({ erro: 'login' }, { status: 401, headers: semCache })
  const modo = COPIA_LIMPA_NO_RENDER_0712
  if (!chaveValePara(user.email, modo)) {
    return NextResponse.json({ chave: modo, ativa: false, render_id: renderIdValido(pedidoNaUrl) ? pedidoNaUrl : null, pedida: false, existe: false, pago: false }, { headers: semCache })
  }
  const admin = adminCopiaLimpa0712()
  if (!admin) return NextResponse.json({ erro: 'servidor' }, { status: 503, headers: semCache })
  try {
    const renderId = renderIdValido(pedidoNaUrl) ? pedidoNaUrl : await ultimoPedido0712(admin, user.id)
    if (renderId && download) {
      const { canDownload } = await import('@/lib/filaLimpa0101')
      const key = caminhoPrivado0712(process.env.SUPABASE_SERVICE_ROLE_KEY, user.id, renderId)
      if (!key || !await canDownload(admin, user.id, renderId)) return NextResponse.json({ erro: 'sem_copia' }, { status: 404 })
      const link = await urlAssinada0712(admin, key, renderId)
      return link ? NextResponse.redirect(link, { headers: semCache }) : leituraFalhou()
    }
    const pago = await contaPagaPeloWebhook(admin, user.id)
    if (!renderId) return NextResponse.json({ chave: modo, ativa: true, render_id: null, pedida: false, existe: false, pago }, { headers: semCache })
    const vinculo = await vinculoDoFilme(admin, user.id, renderId)
    const caminho = vinculo ? caminhoPrivado0712(process.env.SUPABASE_SERVICE_ROLE_KEY, user.id, renderId) : null
    const existe = caminho ? await existeNoBucket(admin, caminho) : false
    const pedida = !!vinculo || !!await fonteReexportavel0712(admin, user.id, renderId)
    return NextResponse.json({ chave: modo, ativa: true, render_id: renderId, pedida, existe, pago }, { headers: semCache })
  } catch {
    return leituraFalhou()
  }
}

export async function POST(req: NextRequest) {
  const user = await usuario()
  if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
  if (!user) return NextResponse.json({ erro: 'login' }, { status: 401, headers: semCache })
  const ativa = chaveValePara(user.email, COPIA_LIMPA_NO_RENDER_0712)
  if (!ativa) return NextResponse.json({ erro: 'desligada' }, { status: 404, headers: semCache })
  const body = (await req.json().catch(() => null)) as { render_id?: unknown } | null
  const renderId = body?.render_id
  if (!renderIdValido(renderId)) return NextResponse.json({ erro: 'sem_copia' }, { status: 404, headers: semCache })
  const admin = adminCopiaLimpa0712()
  if (!admin) return NextResponse.json({ erro: 'servidor' }, { status: 503, headers: semCache })

  let arquivoAnterior: boolean
  let vinculo: boolean
  let pago: boolean
  try {
    arquivoAnterior = !!await vinculoDoFilme(admin, user.id, renderId)
    vinculo = arquivoAnterior ||
      !!await fonteReexportavel0712(admin, user.id, renderId)
    pago = vinculo ? await contaPagaPeloWebhook(admin, user.id) : false
  } catch {
    return leituraFalhou()
  }
  let caminho: string | null = null
  if (vinculo && pago) {
    const fila = COPIA_LIMPA_NA_HORA_0101 === 'on' || await import('@/lib/filaLimpa0101').then(m => m.hasJob(admin, user.id, renderId)).catch(() => false)
    if (!fila && !arquivoAnterior) {
      try { await reexportar0712(admin, user.id, renderId, COPIA_LIMPA_NO_RENDER_0712) }
      catch { return leituraFalhou() }
    }
    const guarda = fila
      ? await (await import('@/lib/filaLimpa0101')).prepareCopy(admin, user.id, renderId).catch(() => null)
      : await guardarCopiaLimpa0712(admin, user.id, renderId, 20_000)
    if (!guarda) return leituraFalhou()
    if (guarda.status === 'guardada') caminho = guarda.caminho
  }
  const decisao = decidirPost0712({ ativa, vinculo: !!vinculo, pago, guardada: !!caminho })
  if (decisao === 'sem_copia') return NextResponse.json({ erro: 'sem_copia' }, { status: 404, headers: semCache })
  if (decisao === 'pagar') {
    const gravado = await registrarPedido0712(user.id, renderId)
    if (!gravado) return NextResponse.json({ erro: 'pedido_nao_gravado' }, { status: 500, headers: semCache })
    return NextResponse.json({ pago: false, render_id: renderId }, { status: 402, headers: semCache })
  }
  if (decisao !== 'entregar' || !caminho) return NextResponse.json({ pendente: true, retry_after_ms: 5000 }, { status: 202, headers: semCache })
  const url = await urlAssinada0712(admin, caminho, renderId)
  if (!url) return NextResponse.json({ pendente: true, retry_after_ms: 5000 }, { status: 202, headers: semCache })
  await writeServerEvent({ name: EVENTO_ENTREGUE_0712, userId: user.id, sessionId: renderId, path: '/api/compose/copia-limpa', metadata: { render_marcado: renderId } })
  return NextResponse.json({ url, expira_em_s: URL_ASSINADA_SEGUNDOS_0712 }, { headers: semCache })
}
