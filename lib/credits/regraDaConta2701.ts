// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito gravada na conta (profiles.credit_rule). Só leitura, só servidor. Quem grava é o caixa (webhook da
// Stripe) e o nascimento da conta grátis (lib/reverseTrial.ts), sempre com a chave de serviço: a pessoa não escreve nesta coluna (migração
// 2026-12-26_credito_por_segundo_2612.sql).
import { cotaDaAssinatura, lerRegraDoCredito, regraDeQuemChega, VIRADA_DO_CREDITO_2701_MS, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import type { RegrasDoEmail } from '@/lib/credits/filmeNaCompra2612'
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

/** `semLer` = o que vale quando a conta não pôde ser lida. Sem dizer nada é a regra de quem chega: na regra nova é a mais cara, e o texto nunca promete mais do que cabe. */
export interface RegraDeCadaConta {
  (conta: string | null | undefined): RegraDoCredito
  <Falta extends RegraDoCredito | null>(conta: string | null | undefined, semLer: Falta): RegraDoCredito | Falta
}
/** KINEO-CREDITO-VITRINE-2612 — a regra de cada conta para TEXTO (e-mail, aviso), numa leitura só. Antes da virada ninguém está em 'segundo': nada é lido. */
export async function regrasParaTexto(banco: Banco, contas: readonly string[], agora: number = Date.now()): Promise<RegraDeCadaConta> {
  if (agora < VIRADA_DO_CREDITO_2701_MS) return () => 'filme' as const
  const lidas = new Map<string, RegraDoCredito>(), todas = Array.from(new Set(contas.filter(Boolean)))
  for (let i = 0; i < todas.length; i += 150) {
    try {
      const { data, error } = await banco.from('profiles').select('id, credit_rule').in('id', todas.slice(i, i + 150))
      if (error?.code === '42703' || error?.code === 'PGRST204') return () => 'filme' as const
      if (!error) for (const linha of (data ?? []) as { id: string; credit_rule?: unknown }[]) lidas.set(linha.id, lerRegraDoCredito(linha.credit_rule))
    } catch { /* fica sem ler */ }
  }
  return ((conta: string | null | undefined, semLer: RegraDoCredito | null = regraDeQuemChega(agora)) => (conta ? lidas.get(conta) : undefined) ?? semLer) as RegraDeCadaConta
}

/** As regras de um e-mail para uma pessoa: a dela, a do plano que ela levaria se assinasse agora (a dela mesma, se já assina) e a do presente por opinião. */
export function regrasDe(ler: RegraDeCadaConta, conta: string, assina: boolean, agora: number = Date.now()): RegrasDoEmail {
  const dela = ler(conta)
  return { conta: dela, compra: assina ? dela : regraDeQuemChega(agora), presente: ler(conta, 'filme') } // presente: sem ler, a menor promessa
}
export async function regrasDoEmail(banco: Banco, conta: string, assina: boolean, agora: number = Date.now()): Promise<RegrasDoEmail> {
  return regrasDe(await regrasParaTexto(banco, [conta], agora), conta, assina, agora)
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
