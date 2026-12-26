// TEMPORADA-2612 (T3) — a página de pagamento da temporada: um pagamento só (mode 'payment'), no molde do pacote infantil (lib/stripe/kidsVendaCheckout.ts).
// O endereço traz só o número do carrinho. Valor, moeda e conteúdo já estão guardados no banco, conferidos; nada disso é lido do navegador.
// Um carrinho tem uma página aberta por vez: voltar, clicar de novo ou abrir outra aba cai na mesma página. Pago: vai para a tela que mostra os episódios.
// Link antigo não fura fila: cada página nova passa pelo banco, que confere de novo se a história ainda pode ser vendida.
// Os registros têm nome próprio (season_checkout_*), como o atacado e o anúncio: os painéis, as telas e as cartas que leem checkout_started falam de plano mensal, e quem parou no
// pagamento de uma temporada não recebe carta de plano, nem conta como quem abriu um.
import { NextRequest, NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { resolveSettlementCurrency } from '@/lib/settlementCurrency'
import type { KitBfCheckoutDeps } from '@/lib/stripe/kitBfCheckout'
import { bancoDaTemporada2612 } from '@/lib/temporada2612/banco'
import { carrinhoDaPessoa, cobrancaDaTemporada, guardarSessao, outraTentativa, rostoDaCompra } from '@/lib/temporada2612/carrinho'
import { assentar, desocupar, fimDaPagina, portaDaStripe } from '@/lib/temporada2612/conciliar'
import { ehNumero, PACOTE_DA_TEMPORADA, precoDaTemporada2612, TELA_DA_TEMPORADA, type MotivoDaCompra } from '@/lib/temporada2612/compra'
import { temporadaVisivel2612 } from '@/lib/temporada2612/release'

/** A Stripe pede de 30 minutos para cima. A página nasce até 8 minutos depois de o carrinho abrir, e vale 40 a partir dele: a conta é a mesma em qualquer aba, e a chave da
 *  Stripe não encontra dois pedidos diferentes. */
export const PAGINA_VALE_S = 40 * 60, PARA_NASCER_MS = 8 * 60_000
export const DESCRICAO = (n: number): string => `${n} vertical episodes, 30 seconds each, with the same characters. One payment, no subscription.`

type RegistroDaTemporada = 'season_checkout_attempted' | 'season_checkout_auth_required' | 'season_checkout_started' | 'season_checkout_failed'
export type DepsDaTemporada = Pick<KitBfCheckoutDeps, 'browserSessionIdFrom'> & { recordCheckoutEvent: (nome: RegistroDaTemporada, conta: string | null, metadata: Record<string, unknown>, aba?: string) => Promise<void> }
export async function abrirPagamentoDaTemporada(req: NextRequest, deps: DepsDaTemporada, agora: () => number = Date.now): Promise<NextResponse> {
  const site = req.nextUrl.origin, aba = deps.browserSessionIdFrom(req), id = req.nextUrl.searchParams.get('cart')
  const contexto: Record<string, unknown> = { sku: PACOTE_DA_TEMPORADA, mode: 'payment' }
  let conta: string | null = null
  const volta = async (motivo: MotivoDaCompra) => {
    await deps.recordCheckoutEvent('season_checkout_failed', conta, { ...contexto, stage: 'redirect', reason: 'season_' + motivo }, aba)
    return NextResponse.redirect(`${site}${TELA_DA_TEMPORADA}?compra=${motivo}`)
  }
  const pago = (sessao: string) => NextResponse.redirect(`${site}${TELA_DA_TEMPORADA}?comprou=${encodeURIComponent(sessao)}`)
  if (!process.env.STRIPE_SECRET_KEY) return volta('payment')
  const { data: { user }, error: semLogin } = await createClient().auth.getUser()
  conta = user?.id ?? null
  await deps.recordCheckoutEvent('season_checkout_attempted', conta, contexto, aba)
  if (semLogin || !user) {
    await deps.recordCheckoutEvent('season_checkout_auth_required', null, contexto, aba)
    if (req.nextUrl.searchParams.get('resumed') === '1') return volta('sign_in')
    return NextResponse.redirect(`${site}/login?reason=checkout&redirect=${encodeURIComponent(`${req.nextUrl.pathname}${req.nextUrl.search}&resumed=1`)}`)
  }
  if (!temporadaVisivel2612(user.email)) return volta('closed')
  const db = bancoDaTemporada2612()
  if (!db) return volta('database')
  if (!ehNumero(id)) return volta('season')
  const lido = await carrinhoDaPessoa(db, user.id, id)
  if (lido === 'erro') return volta('database')
  if (!lido) return volta('season')
  const moeda = resolveSettlementCurrency({ ipCountry: req.headers.get('x-vercel-ip-country'), acceptLanguage: req.headers.get('accept-language') }).currency
  let c = lido
  const visto = Number(req.nextUrl.searchParams.get('visto')), versao = req.nextUrl.searchParams.get('versao')
  const porta = portaDaStripe(stripe)
  // Três voltas bastam: a página velha expirou, outra aba andou no mesmo instante, a história estava presa numa página já fechada. A quarta é defeito, e não se tenta para sempre.
  for (let i = 0; i < 4; i++) {
    if (c.order_id && c.stripe_session_id) return pago(c.stripe_session_id)
    // O link vale para o que ela viu. Outra aba pode ter mudado a compra: a história, ou o tamanho e o preço.
    if (c.story_id && c.story_version !== versao) return volta('story_changed')
    if (precoDaTemporada2612(c.episodes)?.centavos !== visto) return volta(c.story_id ? 'story_changed' : 'price_changed')
    // O que está no carrinho é o que se cobraria agora, desta pessoa, neste país? Outra aba, noutra língua ou noutro país, pode ter deixado outra moeda.
    const vale = cobrancaDaTemporada(c.episodes, moeda), deAgora = vale !== null && c.price_minor === vale.valor && c.currency === vale.moeda
    if (c.stripe_session_id && !c.session_closed_at) {
      let s: Stripe.Checkout.Session
      // Sem saber como está a página anterior, não se abre outra: ela pode estar paga.
      try { s = await porta.ler(c.stripe_session_id) } catch (e) { console.error('[temporada] session read:', e instanceof Error ? e.message : String(e)); return volta('payment') }
      let fim = fimDaPagina(s)
      if (fim === 'aberta' && s.url) {
        if (deAgora) return NextResponse.redirect(s.url)
        // A página aberta tem outro preço ou outra moeda que os de agora. Ela é fechada na Stripe, e quem diz como ficou é a leitura seguinte: pode ter sido paga neste instante.
        await stripe.checkout.sessions.expire(s.id).catch(e => { console.error('[temporada] session expire:', e instanceof Error ? e.message : String(e)) })
        try { s = await porta.ler(s.id) } catch (e) { console.error('[temporada] session read:', e instanceof Error ? e.message : String(e)); return volta('payment') }
        fim = fimDaPagina(s)
      }
      // Aberta sem endereço, ou resposta que não se entende: nem outra página, nem "pago".
      if (fim === 'aberta' || fim === 'nao_sei') return volta('payment')
      // Paga: o pedido nasce agora, se o aviso ainda não chegou. Morta: fica anotado no banco antes de se tentar de novo.
      const feito = await assentar(db, s, porta)
      // Só a página que morreu dá lugar a outra. Pagamento lento a caminho vai para a tela que espera por ele: nunca uma segunda cobrança.
      if (fim !== 'morta') return pago(s.id)
      const atual = await carrinhoDaPessoa(db, user.id, c.id)
      if (!atual || atual === 'erro') return volta('database')
      // Sem o banco confirmar que ela fechou, não se abre outra.
      if (feito !== 'fechada' && atual.stripe_session_id === s.id && !atual.session_closed_at) return volta('database')
      c = atual
      if (c.stripe_session_id !== s.id) continue // outra aba já andou
    }
    // Sem página e com outro preço ou moeda também é outra tentativa: a chave da Stripe muda junto, e nenhuma página nasce pelo valor que a outra aba deixou.
    if (c.stripe_session_id || !deAgora || agora() - Date.parse(c.opened_at) > PARA_NASCER_MS) {
      let outra = await outraTentativa(db, c, moeda)
      if (!outra.ok && outra.motivo === 'story_held' && c.story_id && await desocupar(db, c.story_id, c.id, porta)) outra = await outraTentativa(db, c, moeda)
      if (!outra.ok) return volta(outra.motivo)
      c = outra.carrinho
      continue
    }
    // Página nova só com o rosto ainda de pé: entre guardar o carrinho e pagar, o piloto pode ter deixado de servir.
    const rosto = await rostoDaCompra(db, user.id, { historia: c.story_id, piloto: c.face_video_id })
    if (!rosto) return volta(rosto === null ? 'database' : c.story_id ? 'story_unavailable' : 'face')
    Object.assign(contexto, { season_cart: c.id, episodes: c.episodes, ready_story: c.story_id !== null, unit_amount: precoDaTemporada2612(c.episodes)?.centavos ?? null, settlement_currency: c.currency, charge_amount: c.price_minor, attempt: c.attempt })
    const perfil = await db.from('profiles').select('email, stripe_customer_id').eq('id', user.id).maybeSingle(), p = perfil.data as { email?: string | null; stripe_customer_id?: string | null } | null
    const metadata: Record<string, string> = { pack: PACOTE_DA_TEMPORADA, supabase_user_id: user.id, season_cart: c.id, season_episodes: String(c.episodes) }
    const pedido: Stripe.Checkout.SessionCreateParams = {
      mode: 'payment', client_reference_id: user.id, metadata, payment_intent_data: { metadata },
      // Os meios de pagamento são os do painel, por país, como em todo checkout da casa. Meio lento: a história fica guardada até o dinheiro chegar ou falhar.
      line_items: [{ quantity: 1, price_data: { currency: c.currency, unit_amount: c.price_minor, product_data: { name: `Kineo season, ${c.episodes} episodes`, description: DESCRICAO(c.episodes) } } }],
      success_url: `${site}${TELA_DA_TEMPORADA}?comprou={CHECKOUT_SESSION_ID}`, cancel_url: `${site}${TELA_DA_TEMPORADA}?compra=cancelada`,
      expires_at: Math.floor(Date.parse(c.opened_at) / 1000) + PAGINA_VALE_S,
      ...(p?.stripe_customer_id ? { customer: p.stripe_customer_id } : { customer_email: p?.email ?? user.email ?? undefined }),
    }
    const chave = `kineo-season-v1:${c.id}:${c.attempt}`
    let s: Stripe.Checkout.Session
    try { s = await stripe.checkout.sessions.create(pedido, { idempotencyKey: chave }) } catch (e) {
      const m = e instanceof Error ? e.message : String(e)
      // Cliente antigo com outra moeda na Stripe: a mesma compra, sem o cadastro dele.
      if (!m.toLowerCase().includes('cannot combine currencies')) { console.error('[temporada] session:', m); return volta('payment') }
      const { customer: _antes, ...sem } = pedido
      try { s = await stripe.checkout.sessions.create({ ...sem, customer_email: p?.email ?? user.email ?? undefined }, { idempotencyKey: chave + ':email' }) } catch (e2) { console.error('[temporada] session:', e2 instanceof Error ? e2.message : String(e2)); return volta('payment') }
    }
    if (!await guardarSessao(db, c, s.id)) {
      // Outra aba andou antes: esta página não vale, e a pessoa segue pela que ficou no carrinho.
      const atual = await carrinhoDaPessoa(db, user.id, c.id)
      // Ninguém recebeu o endereço dela. Fechar na Stripe é só cuidado: se falhar, ela expira sozinha, e o banco não aceita pagamento de página que não está no carrinho.
      if (!atual || atual === 'erro' || atual.stripe_session_id !== s.id) await stripe.checkout.sessions.expire(s.id).catch(() => null)
      if (!atual || atual === 'erro') return volta('database')
      c = atual
      continue
    }
    await deps.recordCheckoutEvent('season_checkout_started', user.id, { ...contexto, stripe_session_id: s.id }, aba)
    return s.url ? NextResponse.redirect(s.url) : volta('payment')
  }
  return volta('payment')
}
