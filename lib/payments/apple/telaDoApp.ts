// KINEO-COMPRA-APPLE-2712 — o que o app do iPhone lê em GET /api/me/credits, para não guardar tabela nenhuma dentro dele: quem cobra a conta, quanto custa um filme Standard nela, o que cada plano dá
// se ela comprar agora, e se a compra de teste está aberta para ela. Os números saem das mesmas funções que cobram o filme e que concedem a compra. Só servidor.
import { creditCostForDuration } from '@/lib/credits/engineCost'
import { creditosDosPlanos, jaAssina, lerRegraDoCredito, regraDeQuemChega, regraNaApple, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import { STANDARD_DURATIONS } from '@/lib/standardDurations'
import { contaDeTeste, daRedeDaApple, mostraCompraDeTeste } from '@/lib/payments/apple/contaDeTeste'
import { applePurchaseEnabled, billingSource, servidorDaApple, type ContaQuePaga } from '@/lib/payments/apple/viva'

type Banco = { from: (tabela: string) => any } // eslint-disable-line @typescript-eslint/no-explicit-any
type Conta = ContaQuePaga & { credit_rule?: unknown }

/** Segundos do filme Standard e o preço dele em créditos: {"15":10,"30":18,"35":21,"45":27,"60":35} por filme, ou um crédito por segundo. */
const tabelaDoFilme = (regra: RegraDoCredito): Record<string, number> => Object.fromEntries(STANDARD_DURATIONS.map((s) => [String(s), creditCostForDuration('cinematic_ai', true, s, regra)]))

/** `film_credits` = o que esta conta paga hoje. Os outros dois = o que ela leva se comprar agora no app, e quanto o filme passa a custar. Sem ler a conta, a regra de quem chega. */
export function numerosDoApp(conta: Conta | null, agoraMs: number = Date.now()) {
  const daConta = conta ? lerRegraDoCredito(conta.credit_rule) : regraDeQuemChega(agoraMs)
  const daCompra = regraNaApple({ regra: daConta, assina: conta !== null && jaAssina(conta) }, agoraMs)
  const { starter, basic, pro } = creditosDosPlanos(daCompra)
  return { film_credits: tabelaDoFilme(daConta), plan_credits: { starter, basic, pro }, plan_film_credits: tabelaDoFilme(daCompra) }
}

/** Leitura à parte da do saldo: se falhar, os campos de sempre saem como sempre. */
async function lerConta(banco: Banco, userId: string): Promise<Conta | null> {
  try {
    const { data, error } = await banco.from('profiles').select('credit_rule, is_pro, stripe_subscription_id, paypal_subscription_id, dodo_subscription_id, paddle_subscription_id').eq('id', userId).maybeSingle()
    return error ? null : ((data as Conta | null) ?? null)
  } catch {
    return null
  }
}

/** As três leituras saem juntas. Nenhuma lança. */
export async function camposDoApp(banco: Banco, userId: string, plan: string | null, headers: Headers | null | undefined, agoraMs: number = Date.now()) {
  const servidor = applePurchaseEnabled() ? await servidorDaApple().catch(() => null) : null
  const conta = lerConta(banco, userId), quemCobra = billingSource(userId, plan, conta)
  const teste = servidor && contaDeTeste(servidor, userId, { redeDaApple: daRedeDaApple(headers), ocupa: false })
  const numeros = numerosDoApp(await conta, agoraMs), billing = await quemCobra
  const apple_sandbox = servidor !== null && (await mostraCompraDeTeste(servidor, userId, headers, await teste, Math.max(...Object.values(numeros.plan_credits)), billing === 'apple'))
  return { billing, ...numeros, apple_sandbox }
}
