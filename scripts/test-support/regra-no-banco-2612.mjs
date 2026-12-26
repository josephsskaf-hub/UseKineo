// KINEO-CREDITO-POR-SEGUNDO-2612 — o que as funções set_credit_rule_2612 e grant_purchase_2612 do banco fazem, para os bancos de mentira dos testes.
// scripts/test-credito-por-segundo-2612.mjs (parte "banco") roda as funções de verdade e estes dublês lado a lado, e os dois têm de dar o mesmo resultado.
export const convertido = (saldo) => (saldo > 0 ? Math.ceil((saldo * 60) / 35) : saldo)
const pronto = (data) => ({ data, error: null })

/** `perfis`, `eventos` e `apple` devolvem as listas vivas do banco de mentira. A resposta é a da função, no formato do cliente do Supabase. */
export function trocaDeRegra(perfis, eventos, apple = () => []) {
  return (args) => {
    const conta = perfis().find((p) => p.id === args.p_user)
    if (!conta) return pronto({ changed: false, rule: null })
    const regra = conta.credit_rule ?? 'filme', antes = conta.video_credits ?? null
    if (regra === 'segundo' || args.p_rule === 'filme') return pronto({ changed: false, rule: regra, before: antes, after: antes })
    Object.assign(conta, { credit_rule: 'segundo', video_credits: convertido(antes) })
    for (const a of apple() ?? []) if (a.user_id === conta.id && !a.credit_rule) a.credit_rule = 'filme'
    eventos().push({ user_id: conta.id, name: 'credit_rule_changed', path: '/credits/rule', metadata: { ...args.p_meta, from: 'filme', to: 'segundo', before: antes ?? 0, after: conta.video_credits ?? 0 } })
    return pronto({ changed: true, rule: 'segundo', before: antes, after: conta.video_credits })
  }
}
const LIDAS = ['video_credits', 'stripe_subscription_id', 'plan', 'is_pro', 'credit_rule']
/** A compra da Stripe em outra regra. `marcas` = a lista viva de stripe_events. */
export function compraEmOutraRegra(perfis, eventos, marcas, apple) {
  const troca = trocaDeRegra(perfis, eventos, apple)
  return (a) => {
    const conta = perfis().find((p) => p.id === a.p_user)
    if (!conta) return pronto({ state: 'missing' })
    const antes = conta.video_credits ?? null
    if (marcas().some((m) => m.id === `checkout_fulfilled:${a.p_session}` || m.id === `checkout_granted:${a.p_subscription}`)) return pronto({ state: 'already', before: antes, after: antes })
    if (LIDAS.some((c) => !(c in a.p_seen) || (a.p_seen[c] ?? null) !== (conta[c] ?? null))) return pronto({ state: 'changed' })
    troca({ p_user: a.p_user, p_rule: a.p_rule, p_meta: { source: 'stripe', reference: a.p_session } })
    Object.assign(conta, { is_pro: true, plan: a.p_plan, stripe_customer_id: a.p_customer, stripe_subscription_id: a.p_subscription, video_credits: (conta.video_credits ?? 0) + a.p_credits, cinematic_tokens: a.p_tokens, has_paid: true })
    marcas().push({ id: `checkout_fulfilled:${a.p_session}` })
    return pronto({ state: 'granted', before: antes, after: conta.video_credits })
  }
}
/** O rpc de um banco de mentira que só conhece estas duas funções. */
export const rpcDaRegra = (perfis, eventos, marcas = () => [], apple = () => []) => {
  const funcoes = { set_credit_rule_2612: trocaDeRegra(perfis, eventos, apple), grant_purchase_2612: compraEmOutraRegra(perfis, eventos, marcas, apple) }
  return async (nome, args) => (funcoes[nome] ? funcoes[nome](JSON.parse(JSON.stringify(args))) : { data: null, error: { code: 'PGRST202', message: 'no function ' + nome } })
}
