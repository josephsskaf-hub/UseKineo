// KINEO-ACCOUNT-PANEL-2026-08-19 — "quando eu pago de novo?" é a pergunta que
// todo painel de conta responde e o nosso não respondia.
//
// O fundador pediu um menu onde a pessoa veja o plano dela, quando paga, os
// vídeos, e saia — o básico que qualquer SaaS tem. Plano e créditos já vinham
// de /api/credits; a DATA DE RENOVAÇÃO não existia em lugar nenhum, e é
// justamente a informação que mais reduz ansiedade de assinante (e a que mais
// gera ticket de suporte quando falta: "quando vou ser cobrado?").
//
// A verdade sobre renovação mora na Stripe, não no nosso banco: `profiles` só
// guarda o id da assinatura. Buscar direto lá evita o defeito que a gente
// passou o dia consertando — uma segunda cópia da verdade que envelhece.
// Custo: uma chamada à Stripe, só quando o painel abre, só para quem tem
// assinatura. Falha em silêncio (devolve null) porque um painel sem a data é
// muito melhor que um painel que não carrega.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
// KINEO-CARTAO-RECUSADO-1510 — a mesma validação de link da carta: só a página de fatura hospedada da Stripe.
import { isStripeHostedInvoiceUrl } from '@/lib/billing/renewalFailedEmail'
import { RENEWAL_NOTICE_STATUSES } from '@/lib/billing/renewalNotice'
// KINEO-RENOVACAO-RECUSADA-0812 — o banner também passa pela rota de clique (link assinado) e oferece o Starter na falta de
// saldo. Tudo aqui só LÊ a Stripe.
import { renewalPayLinkUrl } from '@/lib/billing/renewalPayLink'
import { readInvoiceDecline } from '@/lib/billing/renewalDecline'
import { starterRescueFactsFrom, starterRescueOffered } from '@/lib/billing/starterRescue'

export const dynamic = 'force-dynamic'
// ═══ KINEO-DATA-CACHE-2026-09-02 (sprint-assinaturas #17) ═══════════════════
// Rota SO-GET no Next 14.2: sem POST no modulo, o store nasce com
// revalidate=false, e `dynamic='force-dynamic'` NAO muda isso (so pula o proxy
// que marcaria a rota como dinamica). Resultado: todo GET do supabase-js (e da
// fal/Creatomate) com URL estavel ia para o Data Cache da Vercel PARA SEMPRE —
// a rota lia o banco como ele estava na PRIMEIRA vez que aquela URL foi pedida.
// Provado em producao 02/09: cron de resgate contando 1 tentativa com 3 no
// banco, marcador stranded_composed invisivel 13 min depois de gravado,
// "claim row missing" logo apos 23505 no MESMO id, e-mail de video pronto
// repetido 15 min depois (be9c6314). Esta linha e o unico interruptor que
// zera o revalidate ANTES do primeiro fetch. Nao remover.
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

export interface MySubscription {
  /** ISO da próxima cobrança, ou null se não houver assinatura ativa. */
  renewsAt: string | null
  /** true quando a pessoa cancelou e o plano vai só até o fim do período. */
  cancelsAtPeriodEnd: boolean
  /** 'stripe' | 'paypal' | 'paddle' | null — de onde vem a cobrança. */
  provider: 'stripe' | 'paypal' | 'paddle' | null
  /** Valor da próxima fatura em centavos USD, quando a Stripe souber dizer. */
  amountMinor: number | null
  status: string | null
  /**
   * KINEO-CARTAO-RECUSADO-1510 — só com a renovação recusada (past_due/unpaid) e a fatura ainda aberta: a página de
   * fatura hospedada da Stripe, onde a pessoa troca o cartão e paga em 1 clique. null em qualquer outro caso.
   */
  payUrl: string | null
  /** KINEO-RENOVACAO-RECUSADA-0812 — o mesmo destino pela nossa rota de clique (relativo, assinado). null = use payUrl. */
  payLinkUrl?: string | null
  /** KINEO-RENOVACAO-RECUSADA-0812 — recusa por falta de saldo em Creator/Studio mensal: o banner oferece o Starter. */
  starterOffer?: boolean
}

const EMPTY: MySubscription = {
  renewsAt: null,
  cancelsAtPeriodEnd: false,
  provider: null,
  amountMinor: null,
  status: null,
  payUrl: null,
  payLinkUrl: null,
  starterOffer: false,
}

export async function GET() {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json(EMPTY)

    const { data: profile } = await supabase
      .from('profiles')
      .select('stripe_subscription_id, paypal_subscription_id, paddle_subscription_id, plan')
      .eq('id', user.id)
      .single()

    const stripeSubId = (profile?.stripe_subscription_id as string | null) ?? null
    if (!stripeSubId) {
      // Assinaturas de PayPal/Paddle existem mas não expõem período por aqui.
      // Dizer QUAL é o provedor já resolve metade da pergunta ("por onde eu
      // cancelo?") sem inventar uma data que a gente não tem.
      const provider = profile?.paypal_subscription_id
        ? 'paypal'
        : profile?.paddle_subscription_id
          ? 'paddle'
          : null
      return NextResponse.json({ ...EMPTY, provider })
    }

    const secret = process.env.STRIPE_SECRET_KEY
    if (!secret) return NextResponse.json({ ...EMPTY, provider: 'stripe' })

    const sub = await stripe.subscriptions.retrieve(stripeSubId)

    // `current_period_end` saiu do tipo público em versões recentes da API mas
    // continua vindo no payload — leitura indexada mantém sem `any` solto, o
    // mesmo padrão que o webhook já usa para `invoice`.
    const periodEnd = (sub as unknown as { current_period_end?: number }).current_period_end ?? null
    const item = sub.items?.data?.[0]
    const amountMinor = typeof item?.price?.unit_amount === 'number' ? item.price.unit_amount : null

    // KINEO-CARTAO-RECUSADO-1510 — o botão do aviso de renovação recusada vai direto à fatura aberta (1 clique).
    // Só consulta a fatura quando a assinatura está em cobrança; falha aqui = sem payUrl (o banner usa o portal).
    let payUrl: string | null = null
    let payLinkUrl: string | null = null
    let starterOffer = false
    if (RENEWAL_NOTICE_STATUSES.has(sub.status)) {
      try {
        const latestId = typeof sub.latest_invoice === 'string' ? sub.latest_invoice : sub.latest_invoice?.id ?? null
        if (latestId) {
          const invoice = await stripe.invoices.retrieve(latestId)
          if (invoice.status === 'open' && isStripeHostedInvoiceUrl(invoice.hosted_invoice_url)) payUrl = invoice.hosted_invoice_url ?? null
          // KINEO-RENOVACAO-RECUSADA-0812 — o clique do banner passa pela rota que registra (e relê a fatura no clique).
          if (payUrl) payLinkUrl = renewalPayLinkUrl({ invoiceId: invoice.id, source: 'banner' })
          if (invoice.status === 'open') {
            const decline = await readInvoiceDecline(invoice)
            starterOffer = starterRescueOffered(
              starterRescueFactsFrom({ sub, invoice, profilePlan: (profile?.plan as string | null) ?? null, userId: user.id }),
              decline.category,
            )
          }
        }
      } catch (err) {
        console.warn('[me/subscription] fatura aberta indisponível:', err instanceof Error ? err.message : String(err))
      }
    }

    const payload: MySubscription = {
      renewsAt: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      // KINEO-CARTAO-RECUSADO-0111c — cancel_at (data marcada pelo cliente no portal) também é cancelamento agendado.
      cancelsAtPeriodEnd: Boolean(sub.cancel_at_period_end) || Boolean(sub.cancel_at),
      provider: 'stripe',
      amountMinor,
      status: sub.status ?? null,
      payUrl,
      payLinkUrl,
      starterOffer,
    }
    return NextResponse.json(payload)
  } catch (e) {
    // Nunca derruba o painel por causa da Stripe.
    console.warn('[me/subscription] falhou:', e instanceof Error ? e.message : String(e))
    return NextResponse.json(EMPTY)
  }
}
