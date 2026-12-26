// TEMPORADA-2612 (T3) — guarda a temporada que a pessoa vai pagar e devolve o endereço da página de pagamento. Aqui nada é cobrado: a cobrança é na Stripe
// (lib/stripe/temporadaCheckout.ts), e o pedido só nasce com o aviso dela. A história pode ter sido mexida depois de escrita: ela passa pela conferência e pelo crivo
// ANTES do pagamento, para ninguém pagar por um episódio que depois seria recusado.
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { decideSexualContentRefusal } from '@/lib/contentPolicy/sexualContent'
import { moderateTopic } from '@/lib/safety/topicModeration'
import { writeServerEvent } from '@/lib/serverEvents'
import { resolveSettlementCurrency } from '@/lib/settlementCurrency'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { stripe } from '@/lib/stripe'
import { abrirCarrinho, rostoDaCompra } from '@/lib/temporada2612/carrinho'
import { desocupar, portaDaStripe } from '@/lib/temporada2612/conciliar'
import { paginaDoPagamento, precoDaTemporada2612, type MotivoDaCompra } from '@/lib/temporada2612/compra'
import { conteudoDoPedido } from '@/lib/temporada2612/estoque'
import { comOFilmeDela } from '@/lib/temporada2612/filmeDela'
import { partesDaTemporada } from '@/lib/temporada2612/nascer'
import { conferirTemporada, grave } from '@/lib/temporada2612/regras'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const STATUS: Partial<Record<MotivoDaCompra, number>> = { sign_in: 401, closed: 404, database: 503, story_sold: 409, story_held: 409, story_changed: 409, price_changed: 409, story_unavailable: 409 }

export async function POST(req: NextRequest) {
  const { data: { user } } = await createClient().auth.getUser()
  const conta = user?.id ?? null
  const nao = async (motivo: MotivoDaCompra, mais: Record<string, unknown> = {}) => {
    if (conta && motivo !== 'closed') await writeServerEvent({ name: 'season_checkout_refused', userId: conta, path: '/api/temporada/comprar', metadata: { reason: motivo, ...mais } }).catch(() => false)
    return NextResponse.json({ error: 'This season cannot be ordered yet. Nothing was charged.', reason: motivo, ...mais }, { status: STATUS[motivo] ?? 422 })
  }
  if (!temporadaVisivel2612(user?.email)) return nao('closed')
  if (!user) return nao('sign_in')
  const b = await req.json().catch(() => null) as Record<string, unknown> | null
  const lido = conteudoDoPedido({ historia: b?.historia, temporada: b?.temporada, escolhas: b?.escolhas, piloto: b?.piloto })
  if (!lido.ok) return nao(lido.motivo)
  const db = bancoDaTemporada2612()
  if (!db) return nao('database')
  // Quem é do filme dela volta a ser como o filme o gravou, antes de qualquer conferência: a história que se paga é a que se grava.
  const c = lido.tipo === 'dela' ? await comOFilmeDela(db, user.id, lido) : lido
  if (!c) return nao('face')
  if (c.tipo === 'dela') {
    // A foto da pessoa ainda não chega à fila: vender assim seria entregar outro rosto. Piloto já gravado traz o rosto, e serve.
    if (c.escolhas.elenco === 'minha_foto' && !c.piloto) return nao('photo')
    // O que impede de filmar para aqui, e a tela sabe em que cartão. O que só enfraquece a história não impede ninguém de comprar.
    const p = conferirTemporada(c.temporada, c.escolhas, c.temporada.resumo).find(grave)
    if (p) return nao(p.codigo === 'famoso' ? 'famous' : 'season', { problema: p.codigo, ...(p.episodio === undefined ? {} : { episodio: p.episodio }), ...(p.personagem === undefined ? {} : { personagem: p.personagem }) })
    for (const parte of partesDaTemporada(c.temporada)) {
      if (decideSexualContentRefusal(parte).refuse) return nao('not_allowed')
      if (!(await moderateTopic({ entry: 'generate-script', userId: user.id, text: parte, language: c.escolhas.lingua, meta: { text: undefined, check: 'temporada_compra_2612' } })).ok) return nao('not_allowed')
    }
  }
  const rosto = await rostoDaCompra(db, user.id, c.tipo === 'pronta' ? { historia: c.historia, piloto: null } : { historia: null, piloto: c.piloto })
  if (!rosto) return nao(rosto === null ? 'database' : c.tipo === 'pronta' ? 'story_unavailable' : 'face')
  const moeda = resolveSettlementCurrency({ ipCountry: req.headers.get('x-vercel-ip-country'), acceptLanguage: req.headers.get('accept-language') }).currency
  let r = await abrirCarrinho(db, user.id, c, moeda, b?.visto, b?.versao)
  // Outra pessoa está com esta história. Antes de dizer não, pergunta-se à Stripe se a página dela ainda existe.
  if (!r.ok && r.motivo === 'story_held' && c.tipo === 'pronta' && await desocupar(db, c.historia, null, portaDaStripe(stripe))) r = await abrirCarrinho(db, user.id, c, moeda, b?.visto, b?.versao)
  if (!r.ok) return nao(r.motivo)
  await writeServerEvent({ name: 'season_checkout_opened', userId: user.id, path: '/api/temporada/comprar', metadata: { cart: r.carrinho.id, episodes: r.carrinho.episodes, ready_story: r.carrinho.story_id, usd_minor: precoDaTemporada2612(r.carrinho.episodes)?.centavos ?? null, currency: r.carrinho.currency, attempt: r.carrinho.attempt, already_paid: r.carrinho.order_id !== null } }).catch(() => false)
  return NextResponse.json({ url: paginaDoPagamento(r.carrinho.id, b?.visto as number, r.carrinho.story_version) }, { headers: { 'Cache-Control': 'private, no-store' } })
}
