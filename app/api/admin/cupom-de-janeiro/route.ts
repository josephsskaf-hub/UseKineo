// JANEIRO-50-3012 — deixa o cupom de janeiro pronto na Stripe antes da virada, sem cobrar ninguém. É a mesma função que o checkout chama na primeira compra
// (lê; se não existe, cria; se outra criou no meio, lê de novo), então repetir não cria outro. Aqui ela pergunta sempre à Stripe, sem usar a memória do servidor:
// cupom apagado nasce de novo, e trocado à mão cede o lugar ao reserva. O cupom sozinho não muda o preço de ninguém: não é um código que
// o cliente digite, e só o checkout o põe numa compra, a partir de 01/01/2027 05:00Z. Aqui não existe cliente, sessão nem cobrança.
// Quem chama: o cron (vercel.json), de 30 em 30 min no dia 31/12 e no dia 1º e de hora em hora no resto de janeiro, e a casa, abrindo o endereço logada. 200 =
// pronto; 503 = a Stripe não entregou, e tanto o cron como cada compra de janeiro tentam de novo.
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { ensureMonthlyFirstMonthCoupon } from '@/lib/billing/monthlyFirstMonthCoupon'
import { JANUARY_2027_ENDS_AT, JANUARY_2027_LIVE, JANUARY_2027_PERCENT_OFF, JANUARY_2027_STARTS_AT, monthlyFirstMonthCouponAccepts } from '@/lib/billing/monthlyFirstMonthOffer'
import { isAdminEmail } from '../_shared/db'

export const dynamic = 'force-dynamic'
export const fetchCache = 'force-no-store'
export const runtime = 'nodejs'

async function daCasa(req: Request): Promise<boolean> {
  const segredo = process.env.CRON_SECRET
  if (segredo && req.headers.get('authorization') === `Bearer ${segredo}`) return true
  try {
    const { data: { user } } = await createClient().auth.getUser()
    return Boolean(user) && isAdminEmail(user?.email)
  } catch { return false }
}

export async function GET(req: Request) {
  if (!(await daCasa(req))) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const janela = { ligado: JANUARY_2027_LIVE, comeca: JANUARY_2027_STARTS_AT, acaba: JANUARY_2027_ENDS_AT }
  if (!JANUARY_2027_LIVE || Date.now() >= Date.parse(JANUARY_2027_ENDS_AT)) return NextResponse.json({ pronto: false, motivo: 'a oferta de janeiro está desligada ou já acabou', janela })
  if (!process.env.STRIPE_SECRET_KEY) return NextResponse.json({ pronto: false, motivo: 'sem a chave da Stripe neste ambiente', janela }, { status: 503 })
  const id = await ensureMonthlyFirstMonthCoupon(undefined, 'january', { recheck: true })
  const cupom = id ? await stripe.coupons.retrieve(id).catch(() => null) : null // a prova é o que está na Stripe agora, não a memória deste processo
  const pronto = monthlyFirstMonthCouponAccepts(cupom as Parameters<typeof monthlyFirstMonthCouponAccepts>[0], JANUARY_2027_PERCENT_OFF)
  if (!pronto) console.error('[cupom-de-janeiro] a Stripe não entregou o cupom de janeiro; o cron e as compras tentam de novo')
  return NextResponse.json({ pronto, id, desconto: cupom?.percent_off ?? null, dura: cupom?.duration ?? null, nome: cupom?.name ?? null, usos: cupom?.times_redeemed ?? null, janela }, { status: pronto ? 200 : 503 })
}
