// Volta do UPI. A tela só pode consultar o plano, sem sondar outra sessão ou abrir cobrança.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { naVolta } from './test-support/voltas-telas-2912.mjs'

const { loader } = createRequire(import.meta.url)('../docs/recreate-0911/test-recreate.cjs')
const plano = '/api/me/plan'
const precos = '/pricing?billing=monthly#plans'
const conta = '/account?tab=billing'
const livre = { plan: 'free', isPro: false }
const padrao = 'tier=basic&currency=usd'
const upi = (resposta, conferir, escolha = padrao, fonte) =>
  naVolta({ query: 'rail=dodo&billing=monthly&' + escolha, resposta, fonte }, async tela => {
    assert.deepEqual(tela.pedidos, [[plano, 'GET']], 'UPI só lê o plano')
    await conferir(tela)
    assert.ok(tela.pedidos.every(([url, metodo]) => url === plano && metodo === 'GET'))
  })

// A mesma rota que alimenta a página. Só o Supabase é local, inclusive na leitura de lib/plan.
async function lerPlano(plan, erro) {
  const user = plan == null ? null : { id: 'u1' }
  const consultas = []
  const supabase = {
    auth: { getUser: async () => ({ data: { user } }) },
    from: tabela => ({ select: campos => ({ eq: (chave, valor) => ({
      single: async () => {
        consultas.push([tabela, campos, chave, valor])
        if (erro && campos.includes('plan')) return { data: null, error: { code: erro, message: 'offline' } }
        return { data: { plan, is_pro: plan === 'pro', video_credits: 1, cinematic_tokens: 0, signup_utm_source: null }, error: null }
      },
    }) }) }),
  }
  const servidor = loader({
    'next/server': { NextResponse: { json: data => JSON.parse(JSON.stringify(data)) } },
    '@/lib/supabase/server': { createClient: () => supabase },
    '@supabase/supabase-js': { createClient: () => assert.fail('Sem cliente externo') },
  })
  const perfil = await servidor('app/api/me/plan/route').GET()
  assert.equal(consultas.filter(([, c]) => c.includes('plan')).length, user ? 1 : 0)
  assert.ok(consultas.every(([tabela, , chave, valor]) => tabela === 'profiles' && chave === 'id' && valor === user?.id))
  return perfil
}

async function compra(escolha, destino, fonte) {
  let perfil = await lerPlano('free')
  await upi(() => perfil, async ({ aba, pedidos, links, clicar, texto, voltar }) => {
    const retry = destino && '/api/dodo/checkout?' + destino
    assert.deepEqual(links(), [...(retry ? [retry] : []), precos], 'Mesmo plano e moeda no UPI')
    assert.equal(aba.achar((_, type) => type === 'button').length, 0)
    if (!retry) return
    const p = aba.m('lib/checkoutPricing'), q = new URLSearchParams(escolha), tier = q.get('tier')
    const valor = q.get('currency') === 'inr' ? p.formatInrMinor(p.INDIA_PRICES_INR_MINOR[tier])
      : p.formatCheckoutMoney('usd', p.getTierPrice(tier, 'usd'))
    assert.ok(texto().includes(valor) && texto().includes(p.INDIVIDUAL_PLAN_NAMES[tier]) && texto().includes('UPI'))
    assert.equal(await clicar(retry), retry)
    assert.deepEqual(pedidos, [[plano, 'GET']])
    perfil = await lerPlano(tier)
    await voltar()
    assert.deepEqual(pedidos, [[plano, 'GET'], [plano, 'GET']])
    assert.deepEqual(links(), [conta, '/library'], 'Já assinou, sem checkout')
    await clicar(conta)
  }, escolha, fonte)
}
const rupia = 'tier=starter&currency=inr'
for (const [escolha, destino] of [
  [padrao, 'tier=basic'], [rupia, 'price=india&tier=starter'],
  ['tier=pro&currency=inr&promo=other', 'price=india&tier=pro'], ['tier=other&currency=usd', null],
  ['pack=starter&currency=usd', null], ['tier=basic&currency=other', null],
  ['tier=basic&currency=usd&pack=starter', null],
]) await compra(escolha, destino)

async function incerta(resposta, fonte) {
  await upi(resposta, async ({ links, clicar }) => {
    assert.deepEqual(links(), [conta + '&checkout=verify', '/library'], 'Plano desconhecido, sem checkout')
    await clicar(conta + '&checkout=verify')
  }, padrao, fonte)
}
// Um fallback legado ainda diz free. Somente o free lido com sucesso permite tentar de novo.
for (const perfil of [await lerPlano(null), await lerPlano('pro', 'OFFLINE'), await lerPlano('basic', 'PGRST116')]) {
  assert.equal(perfil.plan, 'free')
  assert.equal(perfil.planReadFailed, true)
  await incerta(() => perfil)
  await assert.rejects(incerta(() => ({ ...perfil, planReadFailed: false })), /Plano desconhecido/)
}
for (const resposta of [() => null, () => ({}), () => ({ plan: 'other' }), () => Promise.reject(Error('offline'))]) {
  await incerta(resposta)
}
await upi(() => ({ isPro: true }), ({ links }) => assert.deepEqual(links(), [conta, '/library']))
let soltar
const pendente = new Promise(resolve => { soltar = resolve })
await upi(() => pendente, async ({ aba, links, expirar }) => {
  assert.deepEqual(links(), [precos], 'Sem checkout enquanto consulta o plano')
  await expirar()
  assert.deepEqual(links(), [conta + '&checkout=verify', '/library'])
  soltar(livre)
  await aba.assentar()
  assert.deepEqual(links(), [conta + '&checkout=verify', '/library'], 'Resposta antiga ignorada')
})

const src = readFileSync(new URL('../app/checkout/cancelled/page.tsx', import.meta.url), 'utf8')
function mutante(de, para) {
  assert.ok(src.includes(de), de)
  return src.replace(de, para)
}
await assert.rejects(compra(rupia, 'price=india&tier=starter', mutante('price=india&', '')), /Mesmo plano e moeda/)
await assert.rejects(compra(padrao, 'tier=basic', mutante('if (subscribed)', 'if (false)')), /Já assinou/)
await assert.rejects(incerta(() => null, mutante("if (!response.ok) return 'unknown' as const", 'if (!response.ok) return false')), /Plano desconhecido/)
await assert.rejects(incerta(() => null, mutante("fetch('/api/me/plan'", "fetch('/api/stripe/checkout/resume'")), /UPI só lê o plano/)
console.log('ok: UPI em dólar e rupia, assinatura, incerteza, demora e contraprovas de rota e tela')
