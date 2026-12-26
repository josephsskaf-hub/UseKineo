// KINEO-CREDITO-POR-SEGUNDO-2612 — o que a função set_credit_rule_2612 do banco faz, para os bancos de mentira dos testes. scripts/test-credito-por-segundo-2612.mjs
// (parte "banco") roda a função de verdade e este dublê lado a lado, e os dois têm de dar o mesmo resultado.
export const convertido = (saldo) => (saldo > 0 ? Math.ceil((saldo * 60) / 35) : saldo)

/** `perfis` e `eventos` devolvem as listas vivas do banco de mentira. A resposta é a da função, no formato do cliente do Supabase. */
export function trocaDeRegra(perfis, eventos) {
  return (args) => {
    const conta = perfis().find((p) => p.id === args.p_user)
    if (!conta) return { data: { changed: false, rule: null }, error: null }
    const de = conta.credit_rule ?? 'filme', antes = conta.video_credits ?? null
    if (de === args.p_rule) return { data: { changed: false, rule: de, before: antes, after: antes }, error: null }
    Object.assign(conta, { credit_rule: args.p_rule, credit_rule_since: new Date().toISOString(), video_credits: args.p_rule === 'segundo' ? convertido(antes) : antes })
    eventos().push({ user_id: conta.id, name: 'credit_rule_changed', path: '/credits/rule', metadata: { ...args.p_meta, from: de, to: args.p_rule, before: antes ?? 0, after: conta.video_credits ?? 0 } })
    return { data: { changed: true, rule: args.p_rule, before: antes, after: conta.video_credits }, error: null }
  }
}
/** O rpc de um banco de mentira que só conhece esta função. */
export const rpcDaRegra = (perfis, eventos) => async (nome, args) => (nome === 'set_credit_rule_2612' ? trocaDeRegra(perfis, eventos)(args) : { data: null, error: { code: 'PGRST202', message: 'no function ' + nome } })
