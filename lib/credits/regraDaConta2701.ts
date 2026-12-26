// KINEO-CREDITO-POR-SEGUNDO-2612 — a regra do crédito gravada na conta (profiles.credit_rule). Só servidor. Quem grava é a compra de um plano (porContaNaRegra,
// aqui) e o nascimento da conta grátis (lib/reverseTrial.ts), sempre com a chave de serviço: a pessoa não escreve nesta coluna (migração
// 2026-12-26_credito_por_segundo_2612.sql, que entra no banco ANTES do site).
import { cotaDaAssinatura, jaAssina, lerRegraDoCredito, regraDeQuemChega, regraNaCompra, VIRADA_DO_CREDITO_2701_MS, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import type { RegrasDoEmail } from '@/lib/credits/filmeNaCompra2612'
import type { CheckoutPlanTier } from '@/lib/checkoutPricing'

type Banco = { from: (tabela: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
type BancoComFuncao = Banco & { rpc: (nome: string, args: Record<string, unknown>) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
/** De onde veio a troca de regra, para o registro dela: o caixa e o número da compra nele. */
export type OrigemDaCompra = { source: 'stripe' | 'paypal' | 'dodo' | 'apple'; reference: string }

/** O que está gravado numa conta que foi lida: vazio = 'filme'. Qualquer outra coisa que não seja uma das duas regras = null, não se sabe. */
const regraGravada = (valor: unknown): RegraDoCredito | null => (valor === null || valor === 'filme' ? 'filme' : valor === 'segundo' ? 'segundo' : null)

/**
 * A regra da conta. Só a coluna vazia de uma conta LIDA vale 'filme'. Conta que não existe, coluna que falta ou qualquer erro = null, não deu para ler:
 * quem cobra, concede ou reserva para ali e tenta de novo, nunca escolhe uma regra no escuro. Para só mostrar um preço, use regraParaMostrar.
 */
export async function regraDaConta(banco: Banco, userId: string): Promise<RegraDoCredito | null> {
  try {
    const { data, error } = await banco.from('profiles').select('credit_rule').eq('id', userId).maybeSingle()
    return error || !data ? null : regraGravada(data.credit_rule)
  } catch {
    return null
  }
}

/** Só para tela, aviso e sugestão, nunca para cobrar: sem conseguir ler a conta, vale a regra de quem chega (depois da virada, a mais cara). */
export async function regraParaMostrar(banco: Banco, userId: string): Promise<RegraDoCredito> {
  return (await regraDaConta(banco, userId)) ?? regraDeQuemChega(Date.now())
}

/**
 * Só para a carta de boas-vindas: a regra com que a pessoa nasceu, lida na conta dela. Quem recebeu o crédito numa versão do site de antes da virada nasceu na regra de antes,
 * seja qual for a hora. A carta costuma sair um instante antes de o crédito entrar: aí vale `vaiNascer`, a que o nascimento usa nesta versão (lib/reverseTrial.ts).
 */
export async function regraDoNascimento(banco: Banco, userId: string, vaiNascer: RegraDoCredito): Promise<RegraDoCredito> {
  try {
    const { data, error } = await banco.from('profiles').select('credit_rule, trial_status').eq('id', userId).maybeSingle()
    return !error && data && (data.credit_rule || data.trial_status) ? lerRegraDoCredito(data.credit_rule) : vaiNascer
  } catch {
    return vaiNascer
  }
}

/** A conta para uma compra: a regra dela e se já assina. 'ausente' = não existe; null = não deu para ler. */
export async function contaNaCompra(banco: Banco, userId: string): Promise<{ regra: RegraDoCredito; assina: boolean } | 'ausente' | null> {
  try {
    const { data, error } = await banco.from('profiles').select('credit_rule, is_pro').eq('id', userId).maybeSingle()
    if (error) return null
    if (!data) return 'ausente'
    const regra = regraGravada(data.credit_rule)
    return regra && { regra, assina: jaAssina(data) }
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
 * Deixa a conta na regra de uma compra, ANTES de alguém ler o saldo para somar a cota. De 'filme' para 'segundo', o saldo que ela já tinha é convertido na
 * mesma gravação (função set_credit_rule_2612 do banco), para continuar fazendo os mesmos filmes. Repetir não muda nada, e a conta que já está na regra só é
 * lida. Sem a confirmação do banco, lança: nada foi somado, e o aviso de pagamento pode vir de novo.
 */
export async function porContaNaRegra(banco: BancoComFuncao, userId: string, regra: RegraDoCredito, origem: OrigemDaCompra): Promise<void> {
  const atual = await regraDaConta(banco, userId)
  if (atual === regra) return
  if (!atual) throw new Error('credit_rule_unavailable')
  const { data, error } = await banco.rpc('set_credit_rule_2612', { p_user: userId, p_rule: regra, p_meta: origem })
  if (error || data?.rule !== regra) throw new Error('credit_rule_unavailable')
}

/**
 * Renovação e recarga por PayPal, Dodo e Apple, que não guardam a regra na assinatura: a cota segue a regra que a conta já tem. Sem conseguir ler, lança antes
 * de conceder, e o aviso de pagamento é reenviado.
 */
export async function cotaPelaConta(banco: Banco, userId: string, tier: CheckoutPlanTier, contaDeHoje: number): Promise<number> {
  const regra = await regraDaConta(banco, userId)
  if (!regra) throw new Error('credit_rule_unavailable')
  return cotaDaAssinatura(tier, { credit_rule: regra }, contaDeHoje)
}

/** A regra de uma compra nova por PayPal, Dodo ou Apple. Só lê. `aberta` = a regra de quem chega na hora em que aquele caixa abriu. Sem conseguir ler, lança. */
export async function regraDaCompraNova(banco: Banco, userId: string, aberta: RegraDoCredito): Promise<RegraDoCredito> {
  const conta = await contaNaCompra(banco, userId)
  if (!conta || conta === 'ausente') throw new Error('credit_rule_unavailable')
  return regraNaCompra(conta, aberta)
}

/** Compra nova por PayPal, Dodo ou Apple: deixa a conta na regra dela, com a mesma conversão da Stripe, e devolve a cota do plano nessa regra. */
export async function cotaDaCompraNova(banco: BancoComFuncao, userId: string, tier: CheckoutPlanTier, contaDeHoje: number, aberta: RegraDoCredito, origem: OrigemDaCompra): Promise<number> {
  const regra = await regraDaCompraNova(banco, userId, aberta)
  await porContaNaRegra(banco, userId, regra, origem)
  return cotaDaAssinatura(tier, { credit_rule: regra }, contaDeHoje)
}
