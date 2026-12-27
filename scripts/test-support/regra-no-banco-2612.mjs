// KINEO-CREDITO-POR-SEGUNDO-2612 — o que as funções set_credit_rule_2612 e grant_purchase_2612 do banco fazem, para os bancos de mentira dos testes (a compra da Apple: trilhos-credito-2612.mjs).
// scripts/test-credito-por-segundo-2612.mjs (parte "banco") roda as funções de verdade e estes dublês lado a lado, e os dois têm de dar o mesmo resultado.
import fs from 'node:fs'
const ARQUIVO = ['supabase/migrations', 'migrations_pending'].flatMap((d) => fs.readdirSync(d).map((f) => `${d}/${f}`)).find((f) => f.endsWith('credito_por_segundo_2612.sql'))
/** Os nomes dos argumentos de cada função, lidos da própria migração. */
const ARGUMENTOS = Object.fromEntries(['set_credit_rule_2612', 'grant_purchase_2612', 'grant_apple_purchase_2612'].map((nome) => {
  const lista = new RegExp(`create or replace function public\\.${nome}\\((.*)\\)\\r?\\nreturns`).exec(fs.readFileSync(ARQUIVO, 'utf8'))?.[1].split(',').map((p) => ({ nome: p.trim().split(' ')[0], padrao: / default /.test(p) }))
  if (!lista?.length || lista.some((p) => !/^p_[a-z_]+$/.test(p.nome))) throw new Error('argumentos de ' + nome + ' na migração')
  return [nome, lista]
}))
/** O Supabase acha a função pelos NOMES dos argumentos: com um trocado, faltando ou a mais, responde que ela não existe. Aqui também. null = pode chamar. */
export function semEssaFuncao(nome, args) {
  const lista = ARGUMENTOS[nome], vieram = Object.keys(args ?? {}), certa = lista && vieram.every((k) => lista.some((p) => p.nome === k)) && lista.every((p) => p.padrao || vieram.includes(p.nome))
  return certa ? null : { data: null, error: { code: 'PGRST202', message: `Could not find the function public.${nome}(${vieram.sort().join(', ')})` } }
}
/** A chamada como o Supabase a faz: pelos nomes. Devolve o SQL e os valores. */
export const chamadaPorNome = (nome, args) => [`select public.${nome}(${Object.keys(args).map((k, i) => `${k} => $${i + 1}`).join(', ')}) n`, Object.values(args).map((v) => (v && typeof v === 'object' ? JSON.stringify(v) : v))]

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
    eventos().push({ user_id: conta.id, name: 'credit_rule_changed', path: '/credits/rule', metadata: { ...args.p_meta, from: 'filme', to: 'segundo', before: antes ?? 0, own: Math.max(antes ?? 0, 0), after: conta.video_credits ?? 0 } })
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
  return async (nome, args) => { const a = JSON.parse(JSON.stringify(args ?? {})); return semEssaFuncao(nome, a) ?? funcoes[nome](a) }
}
