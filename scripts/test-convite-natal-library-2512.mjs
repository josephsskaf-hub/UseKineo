// CONVITE-2512 · NATAL-NA-HOME-2512 · LIBRARY-NA-HOME-2512 — o convite de um amigo e o link de um filme abrem onde prometem; o preço da home é o do checkout para quem tem
// o desconto do 1º mês; quem volta à home acha os próprios filmes. Código real executado, sem rede e sem banco; cada regra tem o defeito que ela pega.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { webcrypto } from 'node:crypto'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')

const ler = f => readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const MW = 'middleware.ts', ROTA = 'app/a/[code]/route.ts', PLANOS = 'components/homeZero/Planos.tsx', PRECO = 'components/LandingPlanPrice.tsx', TOPO = 'components/homeZero/TopoZero.tsx', LANDING = 'app/KineoLanding.tsx'
const SITE = 'https://www.usekineo.com', AFILIADO = 'AFLT2345', AMIGO = 'AMGQ2345'
const servidor = { NextResponse: Object.assign(class { constructor() { this.headers = new Headers() } }, {
  redirect: (url, status) => ({ para: new URL(String(url)), status, cookies: { set() {} }, headers: new Headers() }),
  next: () => ({ headers: new Headers(), cookies: { set() {} } }), json: () => ({ headers: new Headers() }) }) }
const fonte = trocas => (arquivo, texto) => trocas[arquivo] ?? texto

async function porta(trocas) {
  const { middleware } = createOfflineLoader({ mocks: { 'next/server': servidor, '@/lib/supabase/middleware': { updateSession: async () => ({ headers: new Headers(), cookies: { set() {} } }) }, '@/lib/seo/aiFetchLog': { registrarLeituraDeRoboIa() {} } }, globals: { Headers, Response, crypto: webcrypto }, source: fonte(trocas) })(MW)
  return async caminho => {
    const nextUrl = Object.assign(new URL(SITE + caminho), { clone: () => new URL(SITE + caminho) })
    const r = await middleware({ method: 'GET', url: SITE + caminho, nextUrl, headers: new Headers({ host: 'www.usekineo.com', 'user-agent': 'Mozilla/5.0 (iPhone) Safari' }), cookies: { getAll: () => [], get: () => undefined, has: () => false, set() {} } }, { waitUntil() {} })
    return r?.para ? r.para.pathname + r.para.search : 'segue'
  }
}
async function parceiro(trocas) {
  const lidas = []
  const banco = { from: tabela => { const filtros = {}; const q = { select: () => q, eq: (c, v) => { filtros[c] = v; return q }, order: () => q, limit: () => q, gte: () => q, insert: async () => ({ error: null }), then: ok => ok({ data: [], error: null }),
    maybeSingle: async () => { lidas.push(tabela); return { data: tabela === 'profiles' && filtros.referral_code === AMIGO ? { id: 'amigo' } : null, error: null } },
    single: async () => { lidas.push(tabela); return { data: tabela === 'affiliates' && filtros.code === AFILIADO ? { id: 'parceiro', code: AFILIADO, status: 'active' } : null, error: null } } }; return q } }
  const { GET } = createOfflineLoader({ mocks: { 'next/server': servidor, '@supabase/supabase-js': { createClient: () => banco }, '@/lib/serverEvents': { writeServerEvent: async () => true } },
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://banco.test', SUPABASE_SERVICE_ROLE_KEY: 'chave-de-teste', NEXT_PUBLIC_APP_URL: SITE, AFFILIATE_IP_SALT: 'sal' }, source: fonte(trocas) })(ROTA)
  return async codigo => {
    lidas.length = 0
    const r = await GET({ nextUrl: new URL(`${SITE}/a/${codigo}`), url: `${SITE}/a/${codigo}`, headers: new Headers({ 'user-agent': 'Mozilla/5.0 (iPhone) Safari' }), cookies: { get: () => undefined } }, { params: { code: codigo } })
    return { para: r.para.pathname + r.para.search, lidas: [...lidas] }
  }
}
const texto = html => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')
function telas(trocas, desconto) {
  const m = loader({ 'next/link': { __esModule: true, default: ({ prefetch, ...p }) => React.createElement('a', p) },
    '@/components/InterfaceLanguage': { UiLabel: ({ children }) => children, useUiCopy: () => en => en, useInterfaceLanguage: () => 'en' },
    '@/components/pricing/AnnualOfferCountdown': { useWelcomeOffers: () => ({ checked: true, monthly: { deadlineMs: desconto ? 1 : null, ended: false, percentOff: desconto || 30, january: desconto === 50 } }) },
    '@/lib/growth/useWelcome20Deadline': { useWelcome20OfferLive: () => true }, '@/lib/analytics': { trackEvent() {} } }, trocas)
  const links = Object.fromEntries(['starter', 'basic', 'pro'].map(p => [p, { mensal: '/m/' + p, anual: '/a/' + p }]))
  return { m, planos: () => texto(renderToStaticMarkup(React.createElement(m(PLANOS.replace('.tsx', '')).default, { signedIn: false, links, incluido: {} }))),
    topo: signedIn => renderToStaticMarkup(React.createElement(m(TOPO.replace('.tsx', '')).default, { signedIn, cadastro: '/signup' })) }
}

async function provar(trocas = {}, so = null) {
  const erros = [], checa = (nome, certo) => { if (!certo) erros.push(nome) }, caso = n => !so || so === n
  if (caso('convite')) {
    const abre = await porta(trocas), rota = await parceiro(trocas)
    checa('o link de um filme abre o filme', await abre(`/v/0f0f0f0f-1111-4222-8333-444455556666?utm_source=share&ref=${AMIGO}`) === 'segue')
    checa('na home, o código ainda passa pela porta que sabe quem é', await abre(`/?ref=${AFILIADO}`) === `/a/${AFILIADO}`)
    checa('código que não é nosso passa intacto', await abre('/?ref=producthunt') === 'segue')
    const amigo = await rota(AMIGO)
    checa('o convite volta à home com o código', amigo.para === `/?ref=${AMIGO}&convite=1`)
    checa('e a home abre, sem dar a volta de novo', await abre(amigo.para) === 'segue')
    const parceira = await rota(AFILIADO), ninguem = await rota('NADA2345')
    checa('o afiliado segue como sempre, sem ler os convites', !parceira.para.includes('convite') && parceira.para.includes('utm') && !parceira.lidas.includes('profiles'))
    checa('código de ninguém segue para a página de sempre', !ninguem.para.includes('convite'))
  }
  if (caso('natal')) {
    const com = telas(trocas, 30), sem = telas(trocas, false), janeiro = telas(trocas, 50).planos()
    const { monthlyFirstMonthMinor } = com.m('lib/billing/monthlyFirstMonthOffer'), { TIER_PRICES, formatCheckoutMoney } = com.m('lib/checkoutPricing')
    const aberta = com.planos(), fechada = sem.planos()
    for (const plano of ['starter', 'basic', 'pro']) {
      const cheio = TIER_PRICES[plano].usd, primeiro = formatCheckoutMoney('usd', monthlyFirstMonthMinor(cheio, 30))
      checa(`com o desconto, o primeiro mês aparece no ${plano}`, aberta.includes(primeiro) && aberta.includes(`30% off your first month · then ${formatCheckoutMoney('usd', cheio)}`))
      checa(`em janeiro, a metade no ${plano}, e só neste mês`, janeiro.includes(formatCheckoutMoney('usd', monthlyFirstMonthMinor(cheio, 50))) && janeiro.includes(`50% off your first month · January only · then ${formatCheckoutMoney('usd', cheio)}`))
      checa(`sem a resposta do servidor, o ${plano} mostra o preço de lista`, !fechada.includes(primeiro) && fechada.includes(formatCheckoutMoney('usd', cheio)))
    }
    checa('sem a resposta do servidor, nenhum 30%', !fechada.includes('30%'))
    checa('fora de janeiro, nada diz que é só este mês', !aberta.includes('January') && !fechada.includes('January') && !janeiro.includes('30%'))
  }
  if (caso('library')) {
    const t = telas(trocas, false), dentro = t.topo(true), fora = t.topo(false), conta = h => h.split('href="/library"').length - 1
    checa('com conta, a Library está no topo e no menu do celular', conta(dentro) === 2)
    checa('visitante não vê a Library', conta(fora) === 0)
    const landing = trocas[LANDING] ?? ler(LANDING)
    checa('a home tem a mesma Library nos dois menus, só com conta', landing.split('{isSignedIn && <Link href="/library" data-nav-item="library" prefetch={false}>').length === 3)
  }
  return erros
}

assert.deepEqual(await provar(), [])
const troca = (f, de, para) => { const t = ler(f); assert.ok(t.includes(de), 'sem alvo: ' + f + ' ' + de.slice(0, 60)); return { [f]: t.replace(de, () => para) } }
const DEFEITOS = [
  ['o filme volta a ser desviado', 'convite', troca(MW, '(?:a|v|api)', '(?:a|api)')],
  ['o convite dá voltas', 'convite', troca(MW, " && request.nextUrl.searchParams.get('convite') !== '1'", '')],
  ['o convite some', 'convite', troca(ROTA, 'if (amigo) return', 'if (false) return')],
  ['todo código vira convite', 'convite', troca(ROTA, 'if (amigo) return', 'if (true) return')],
  ['o convite perde o código', 'convite', troca(ROTA, "{ ref: code, convite: '1' }", "{ convite: '1' }")],
  ['desconto para todo mundo', 'natal', troca(PLANOS, 'deadlineMs !== null ? percentOff : 0', 'percentOff')],
  ['desconto escondido', 'natal', troca(PLANOS, 'deadlineMs !== null ? percentOff : 0', '0')],
  ['sem o preço de depois', 'natal', troca(PLANOS, '!anual && (primeiroMes || descontoDoMes > 0)', '!anual && primeiroMes')],
  ['o Starter fica de fora', 'natal', troca(PRECO, 'primeiroMes > 0 && monthlyFirstMonthCoversTier(tier)', "primeiroMes > 0 && tier !== 'starter'")],
  ['a home com um 30 escrito à mão', 'natal', troca(PRECO, '`${primeiroMes}% off your first month`', "'30% off your first month'")],
  ['Library para visitante', 'library', { [TOPO]: ler(TOPO).split('{signedIn && <Link href="/library"').join('{<Link href="/library"') }],
  ['Library só no computador', 'library', { [TOPO]: ler(TOPO).split('          {signedIn && <Link href="/library" data-nav-item="library" prefetch={false}><UiLabel>Library</UiLabel></Link>}\n').join('') }],
]
let pegos = 0
for (const [nome, caso, trocas] of DEFEITOS) {
  const erros = await provar(trocas, caso).catch(e => ['quebrou: ' + e.message])
  if (erros.length) pegos++; else console.error('NÃO PEGO: ' + nome)
}
assert.equal(pegos, DEFEITOS.length)
console.log(`CONVITE-NATAL-LIBRARY-2512: certo · ${pegos}/${DEFEITOS.length} defeitos pegos`)
