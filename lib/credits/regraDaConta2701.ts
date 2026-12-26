// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito gravada na conta (profiles.credit_rule). Só leitura, só servidor. Quem grava é o caixa (webhook da
// Stripe) e o nascimento da conta grátis (lib/reverseTrial.ts), sempre com a chave de serviço: a pessoa não escreve nesta coluna (migração
// 2026-12-26_credito_por_segundo_2612.sql).
import { cotaDaAssinatura, lerRegraDoCredito, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import type { CheckoutPlanTier } from '@/lib/checkoutPricing'

type Banco = { from: (tabela: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * A regra da conta. null = não deu para ler: quem cobra ou concede para ali e pede para tentar de novo, nunca escolhe uma regra no escuro.
 * Coluna que ainda não existe no banco = ninguém está em 'segundo', então é 'filme'.
 */
export async function regraDaConta(banco: Banco, userId: string): Promise<RegraDoCredito | null> {
  try {
    const { data, error } = await banco.from('profiles').select('credit_rule').eq('id', userId).maybeSingle()
    if (error) return error.code === '42703' || error.code === 'PGRST204' ? 'filme' : null
    return lerRegraDoCredito(data?.credit_rule)
  } catch {
    return null
  }
}

/**
 * PayPal, Dodo e Apple não guardam a regra na assinatura. Ali a cota segue a regra que a conta já tem, e comprar por eles não muda a regra: a conta nova
 * ('segundo') recebe a cota de 'segundo', a antiga segue como hoje. Sem conseguir ler, lança antes de conceder, e o aviso de pagamento é reenviado.
 */
export async function cotaPelaConta(banco: Banco, userId: string, tier: CheckoutPlanTier, contaDeHoje: number): Promise<number> {
  const regra = await regraDaConta(banco, userId)
  if (!regra) throw new Error('credit_rule_unavailable')
  return cotaDaAssinatura(tier, { credit_rule: regra }, contaDeHoje)
}
