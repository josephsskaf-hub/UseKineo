// JANEIRO 2027 — esta conta já levou o 1º mês com desconto? A mesma pergunta que o checkout faz antes de aplicar o cupom (o carimbo na assinatura, na
// Stripe), para a tela não mostrar um preço que a cobrança vai recusar. Quem pagou já sai por has_paid; isto cobre a conta que perdeu essa marca.
// Só lê. Conta sem cliente na Stripe nunca assinou por ela: nem pergunta. Leitura que falha = não usou, como no checkout.
import type { SupabaseClient } from '@supabase/supabase-js'
import { monthlyFirstMonthUsedBy } from './monthlyFirstMonthOffer'

export async function firstMonthAlreadyUsed(db: Pick<SupabaseClient, 'from'>, userId: string): Promise<boolean> {
  try {
    const { data } = await db.from('profiles').select('stripe_customer_id').eq('id', userId).single()
    const customer = (data as { stripe_customer_id?: string | null } | null)?.stripe_customer_id
    if (!customer) return false
    const { stripe } = await import('@/lib/stripe')
    const subs = await stripe.subscriptions.list({ customer, status: 'all', limit: 20 })
    return monthlyFirstMonthUsedBy(subs.data)
  } catch {
    return false
  }
}
