// ═══ KINEO-RENOVACAO-RECUSADA-0812 — a rota do clique no "Update card" (carta e banner) ═══════════════════════════════
// O porquê e o formato do link: lib/billing/renewalPayLink.ts. Aqui:
//   1. Sem login (quem está com o cartão recusado, no celular, não tem sessão).
//   2. Só o id da fatura ASSINADO entra. Assinatura errada/ausente = sem chamada à Stripe, 302 para a rota do portal de
//      sempre (RENEWAL_FAILED_UPDATE_CARD_URL, que pede login e abre a troca de cartão).
//   3. Assinatura certa = a fatura é RELIDA na Stripe com a chave do servidor e o destino é renewalPayUrl(hosted_invoice_url):
//      só https://invoice.stripe.com/…, nunca um redirect aberto. Fatura que a Stripe não devolve = rota do portal.
//   4. O dono vem do cliente DA FATURA (profiles.stripe_customer_id, uma linha), nunca da query string.
//   5. Toda abertura vira BILLING_UPDATE_CARD_OPENED_EVENT (desfecho, origem, etapa, fatura, robô provável). Scanner de
//      e-mail (Safe Links) também abre: o evento marca `likely_bot` para a medição separar. GET sem efeito colateral além
//      do evento — nada é cobrado nem mudado aqui.
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createAdminClient } from '@supabase/supabase-js'
import { stripe } from '@/lib/stripe'
import { writeServerEvent } from '@/lib/serverEvents'
import { isLikelyBot } from '@/lib/requestIdentity'
import { verifyRenewalPayLink } from '@/lib/billing/renewalPayLink'
import {
  BILLING_UPDATE_CARD_OPENED_EVENT,
  RENEWAL_FAILED_CAMPAIGN,
  RENEWAL_FAILED_UPDATE_CARD_URL,
  RENEWAL_PAY_LINK_PATH,
  renewalPayUrl,
} from '@/lib/billing/renewalFailedEmail'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

const pick = (value: string | null, allowed: readonly string[]): string | null => (value && allowed.includes(value) ? value : null)

async function ownerOfCustomer(customerId: string | null): Promise<string | null> {
  if (!customerId) return null
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const svc = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !svc) return null
  try {
    const admin = createAdminClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data, error } = await admin.from('profiles').select('id').eq('stripe_customer_id', customerId).limit(2)
    if (error || !data || data.length !== 1) return null
    return String(data[0].id)
  } catch {
    return null
  }
}

function go(destination: string): NextResponse {
  const res = NextResponse.redirect(destination, 302)
  res.headers.set('Cache-Control', 'no-store')
  res.headers.set('Referrer-Policy', 'no-referrer')
  return res
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const invoiceId = q.get('i')
  const source = pick(q.get('src'), ['email', 'banner']) ?? 'unknown'
  const stage = pick(q.get('stage'), ['first', 'reminder', 'final'])
  const likelyBot = isLikelyBot(req.headers.get('user-agent'))
  const base = { source, stage, campaign: RENEWAL_FAILED_CAMPAIGN, likely_bot: likelyBot, link: 'tracked_v1' }

  if (!verifyRenewalPayLink(invoiceId, q.get('s'))) {
    await writeServerEvent({ name: BILLING_UPDATE_CARD_OPENED_EVENT, userId: null, path: RENEWAL_PAY_LINK_PATH, metadata: { ...base, outcome: 'invalid_link' } })
    return go(RENEWAL_FAILED_UPDATE_CARD_URL)
  }

  let destination = RENEWAL_FAILED_UPDATE_CARD_URL
  let invoiceStatus: string | null = null
  let customerId: string | null = null
  let outcome = 'portal_fallback'
  try {
    const invoice = await stripe.invoices.retrieve(String(invoiceId))
    invoiceStatus = invoice.status ?? null
    customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id ?? null
    destination = renewalPayUrl(invoice.hosted_invoice_url)
    outcome = destination === RENEWAL_FAILED_UPDATE_CARD_URL ? 'portal_fallback' : 'hosted_invoice'
  } catch (err) {
    console.warn('[billing/renewal-pay] invoice unavailable, sending to the portal route:', err instanceof Error ? err.message : String(err))
    outcome = 'stripe_error'
  }
  const userId = await ownerOfCustomer(customerId)
  await writeServerEvent({
    name: BILLING_UPDATE_CARD_OPENED_EVENT,
    userId,
    path: RENEWAL_PAY_LINK_PATH,
    metadata: { ...base, outcome, invoice_id: invoiceId, invoice_status: invoiceStatus, owner_resolved: userId !== null },
  })
  return go(destination)
}
