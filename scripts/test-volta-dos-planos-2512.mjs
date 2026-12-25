// VOLTA-DOS-PLANOS-2512 — quem abriu o pagamento de um plano e voltou vê a ideia guardada, o plano que escolheu, o preço que a cobrança vai usar e uma oferta só.
// As outras voltas (episódio, trial pago, código, real, outro caixa) seguem na tela de antes. Executa a regra, a página e o componente. Offline, com ideias inventadas.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const require = createRequire(import.meta.url), React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
const lf = (f) => readFileSync(f, 'utf8').replace(/\r/g, ''), js = (t) => ts.transpileModule(t, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
const LIB = 'lib/growth/voltaDosPlanos2512.ts', TELA = 'components/checkout/VoltaDosPlanos.tsx', PAGINA = 'app/checkout/cancelled/page.tsx', PLANOS = 'components/pricing/ProximoFilmeNosPlanos.tsx'
const DONO = '22222222-2222-4222-8222-222222222222', AGORA = Date.parse('2026-12-25T15:00:00Z'), IDEIA = 'A lighthouse keeper finds a letter he sent forty years ago.'
const rascunho = (x = {}) => JSON.stringify({ prompt: IDEIA, ownerId: DONO, quality: 'cinematic_ai', duration: 15, mode: 'cinematic_ai', engine: 'seedance', at: AGORA - 60_000, ...x })
const COMUM = 'tier=starter&billing=monthly&currency=usd&settle=usd&region=us&intro=1&intent_campaign=mrr0610_v1_pricing_starter_monthly'

function suite(troca = {}) {
  const f = (x) => troca[x] ?? lf(x), M = createOfflineLoader({ source: (r, texto) => troca[r] ?? texto.replace(/\r\n/g, '\n') })(LIB)
  // 1. só a volta comum muda de tela
  const nada = { autopilot: false, episodio: false, planoSobMedida: false, primeiroMesAntigo: false }, simples = (q, a = {}, modo) => M.voltaSimples2512(new URLSearchParams(q), { ...nada, ...a }, modo)
  for (const q of [COMUM, 'tier=basic&billing=annual', 'tier=pro&billing=monthly&currency=usd&settle=usd&from=home_plans']) assert.equal(simples(q), true, q)
  for (const q of ['billing=monthly', 'tier=business&billing=monthly', 'tier=autopilot', COMUM.replace('settle=usd', 'settle=brl'), COMUM.replace('currency=usd', 'currency=inr'), ...['trial=1', 'promo=KINEO5-abc', 'return=wm', 'rail=dodo', 'pack=starter', 'editor_attempt=x'].map((k) => COMUM + '&' + k)]) assert.equal(simples(q), false, q)
  for (const k of Object.keys(nada)) assert.equal(simples(COMUM, { [k]: true }), false, k); assert.equal(simples(COMUM, {}, 'off'), false)
  // 2. a ideia: só a que a página de planos mostrou nesta aba, nesta hora, desta conta
  const ideia = (marca, g = rascunho(), dono = DONO) => M.ideiaDaVolta2512(marca, g, AGORA, dono)?.ideia ?? null, agora = String(AGORA - 60_000)
  assert.equal(ideia(agora), IDEIA)
  for (const [nome, x] of Object.entries({ 'sem marca': ideia(null), 'marca vazia': ideia(''), 'marca estranha': ideia('sim'), 'marca velha': ideia(String(AGORA - 46 * 60_000)), 'marca do futuro': ideia(String(AGORA + 60_000)), 'outra conta': ideia(agora, rascunho(), 'outra'), 'sem conta': ideia(agora, rascunho(), null), 'rascunho sem dono': ideia(agora, rascunho({ ownerId: undefined })), 'rascunho velho': ideia(agora, rascunho({ at: AGORA - 46 * 60_000 })), 'sem rascunho': ideia(agora, null) })) assert.equal(x, null, nome)
  // 3. os textos: as línguas do menu, sem preço nem número escrito à mão, com os dois lugares de preencher
  const en = M.voltaDosPlanosCopy('en'), chaves = Object.keys(en); assert.equal(chaves.length, 14)
  for (const l of ['es', 'de', 'fr', 'it', 'nl', 'pl', 'ru', 'he', 'pt']) { const c = M.voltaDosPlanosCopy(l); for (const k of chaves) { assert.ok(c[k]?.length > 1, l + k); assert.notEqual(c[k], en[k], l + k); assert.doesNotMatch(c[k], /\d|[$€£—]/, l + k) } assert.ok(c.primeiro.includes('{b}') && c.ir.includes('{p}') && c.menor.includes('{p}'), l) } assert.equal(M.voltaDosPlanosCopy('hi').ir, en.ir)
  // 4. a página: decide a tela, o preço de hoje e os cliques. O intro=1 antigo do endereço não esconde o primeiro mês que a cobrança dá
  const t = f(PAGINA), a = t.indexOf('  if (voltaSimples2512('), b = t.indexOf('\n  return (\n    <main style', a); assert.ok(a > t.lastIndexOf('useEffect(') && b > a, 'depois de todos os hooks e antes da tela antiga')
  const pagina = (q, x = {}) => { const s = { voltaSimples2512: M.voltaSimples2512, searchParams: new URLSearchParams(q), isAutopilotReturn: false, attemptParam: 'm1_attempt', planFitReturn: null, introPrice: null, primeiroMesAberto: true, billing: new URLSearchParams(q).get('billing'), tier: new URLSearchParams(q).get('tier'), monthlyFirstMonthCoversTier: (y) => ['starter', 'basic', 'pro'].includes(y), primeiroMesDe: () => 'PRIMEIRO', annualPrice: 'ANO', monthlyPrice: 'MES', VoltaDosPlanos: 'volta', planName: 'Plano', TIER_CREDITS: { starter: 40, basic: 150, pro: 320 }, actor: DONO, cancelledPrimary: 'checkout', firstDeliveryHref: '/gratis', clicouFilmeGratis: () => 'clicou', downshiftAvailable: false, cheaperName: 'Menor', startDownshiftCheckout: (onde) => onde, checkout: { pending: null, error: null }, startSavedCheckout: () => 'paga', comparePlans: '/pricing?billing=monthly', require: (n) => require(n), exports: {}, ...x }
    return new Function(...Object.keys(s), js('function pagina() {\n' + t.slice(a, b) + '\n}\nmodule_saida = pagina()').replace('module_saida = pagina()', 'return pagina()'))(...Object.values(s))?.props }
  let p = pagina(COMUM); assert.deepEqual([p.tier, p.plano, p.creditos, p.anual, p.hoje, p.depois, p.gratis, p.menor, p.ocupado, p.erro, p.planos, p.dono], ['starter', 'Plano', 40, false, 'PRIMEIRO', 'MES', null, null, false, null, '/pricing?billing=monthly#plans', DONO]); assert.equal(p.continuar(), 'paga')
  p = pagina(COMUM, { primeiroMesAberto: false }); assert.deepEqual([p.hoje, p.depois], ['MES', null])
  p = pagina('tier=pro&billing=annual', { downshiftAvailable: true }); assert.deepEqual([p.hoje, p.depois, p.anual, p.menor.nome, p.menor.ir()], ['ANO', null, true, 'Menor', 'alternative'])
  p = pagina(COMUM, { cancelledPrimary: 'first_delivery' }); assert.deepEqual([p.gratis.href, p.gratis.clicou()], ['/gratis', 'clicou']); assert.equal(pagina(COMUM, { checkout: { pending: 'x', error: 'E' } }).ocupado, true)
  for (const x of [{ introPrice: 'X' }, { isAutopilotReturn: true }, { planFitReturn: {} }]) assert.equal(pagina(COMUM, x), undefined); assert.equal(pagina(COMUM + '&m1_attempt=1'), undefined)
  // 5. o que a pessoa lê: um botão âmbar, o plano, o preço, os filmes do mês e o caminho dos planos
  const eventos = [], guarda = {}, componente = (arquivo, props, { filme = null, efeitos = false, busca = '?from=next_film' } = {}) => {
    const exp = {}, sessao = { getItem: (k) => guarda[k] ?? null, setItem: (k, v) => { guarda[k] = v } }, fila = [filme]
    const react = efeitos ? { ...React, useState: (v) => [v, () => {}], useRef: (v) => ({ current: v }), useEffect: (g) => { g() } } : { ...React, useState: (v) => (fila.length ? [fila.shift(), () => {}] : React.useState(v)), useEffect() {} }
    const carrega = createOfflineLoader({ source: (r, texto) => troca[r] ?? texto.replace(/\r\n/g, '\n') })
    const mod = (n) => n === 'react' ? react : n === 'react/jsx-runtime' ? require(n) : n.endsWith('.css') ? {} : n === 'next/link' ? { __esModule: true, default: (y) => React.createElement('a', y) } : n.endsWith('KineoBolt') ? { KineoBrandIcon: () => null } : n.endsWith('TamanhoDoFilme') ? { CadaFilme: (y) => React.createElement('small', null, `${y.filmes}x${y.segundos}`) } : n.endsWith('AccountActorContext') ? { useAccountActor: () => DONO }
      : n.endsWith('InterfaceLanguage') ? { useInterfaceLanguage: () => 'en' } : n.endsWith('NaLingua') ? { useNaLingua: () => (y) => y } : n.endsWith('analytics') ? { trackEvent: (...y) => eventos.push(y) } : n.endsWith('homeZeroTexto') ? { useTextoZero: () => (y) => y } : carrega(n.replace('@/', '') + '.ts')
    new Function('exports', 'require', 'sessionStorage', 'window', 'Date', js(f(arquivo)))(exp, mod, sessao, { location: { search: busca }, history: { length: 1 } }, Object.assign(class extends Date {}, { now: () => AGORA }))
    return efeitos ? exp.default(props) : renderToStaticMarkup(React.createElement(exp.default, props))
  }
  const base = { tier: 'starter', plano: 'Starter', creditos: 40, anual: false, hoje: '$6.30', depois: '$9', dono: DONO, gratis: null, menor: { nome: 'Menor', ir() {} }, ocupado: false, erro: null, continuar() {}, planos: '/pricing#plans' }
  const botoes = (h) => (h.match(/class="vp-botao"/g) ?? []).length
  let h = componente(TELA, base, { filme: { ideia: 'A <b>fox</b> learns to skate.', tamanho: 30 } })
  assert.match(h, /<h1>Your next film is saved\.<\/h1>/); assert.match(h, /A &lt;b&gt;fox&lt;\/b&gt; learns to skate\./); assert.match(h, /<strong>\$6\.30<\/strong> <span>for your first month, then \$9 a month/); assert.match(h, /<b>2<\/b> films a month <small>2x30/); assert.equal(botoes(h), 1); assert.match(h, />Continue with Starter</)
  assert.match(h, /href="\/pricing\?from=next_film&amp;intent_campaign=second_film_2512"/); assert.match(h, /Menor instead/); assert.match(h, /Only want one film\?/); assert.match(h, /Full refund if you email us/); assert.match(h, /mailto:support@usekineo\.com/); assert.match(h, /href="\/library"/)
  h = componente(TELA, base); assert.match(h, /<h1>Your plan is still here\.<\/h1>/); assert.match(h, /<b>4<\/b> films a month <small>4x15/); assert.match(h, /href="\/pricing#plans"/)
  h = componente(TELA, { ...base, gratis: { href: '/gratis', clicou() {} } }); assert.match(h, /<h1>Your free film is still waiting\.<\/h1>/); assert.equal(botoes(h), 1); assert.match(h, /href="\/gratis" class="vp-botao"/); assert.match(h, /class="vp-calmo"[^>]*>Continue with Starter/); assert.doesNotMatch(h, /instead|Only want one film/)
  h = componente(TELA, { ...base, anual: true, hoje: '$328', depois: null, dono: null, ocupado: true, erro: 'Try again.' }); assert.match(h, /<strong>\$328<\/strong> <span>a year/); assert.match(h, /disabled=""[^>]*>Opening secure checkout…/); assert.match(h, /role="alert">Try again\./); assert.doesNotMatch(h, /\/library|Only want one film/)
  // 6. a marca nasce na página de planos, só quando a ideia apareceu; a tela da volta avisa uma vez, sem mandar a ideia
  guarda.kineo_studio_draft_v1 = rascunho(); componente(PLANOS, { aoLer() {} }, { efeitos: true, busca: '?from=post_film' }); assert.equal(guarda.kineo_next_film_2512, undefined)
  componente(PLANOS, { aoLer() {} }, { efeitos: true }); assert.equal(guarda.kineo_next_film_2512, String(AGORA))
  componente(TELA, base, { efeitos: true }); assert.deepEqual(eventos.map((e) => JSON.parse(JSON.stringify(e))), [['plans_return_shown', { tier: 'starter', billing: 'monthly', free_film: false, first_month: true }]])
}
suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(LIB, "ModoVoltaDosPlanos2512 = 'public'", "ModoVoltaDosPlanos2512 = 'off'"), muda(LIB, "(q.get('settle') ?? 'usd') === 'usd'", 'true'), muda(LIB, "(q.get('currency') ?? 'usd') === 'usd'", 'true'), muda(LIB, "['trial', 'promo', 'return', 'rail', 'pack', 'editor_attempt'].some((k) => q.has(k))", 'false'), muda(LIB, "['starter', 'basic', 'pro'].includes(q.get('tier') ?? '')", 'true'),
  muda(LIB, '!a.episodio && ', ''), muda(LIB, ' && !a.primeiroMesAntigo', ''), muda(LIB, "if (!marca || !Number.isFinite(quando) || quando > agora || agora - quando >= CARD_ENTRY_DRAFT_TTL_MS) return null", ''), muda(LIB, 'quando > agora || ', ''),
  muda(PAGINA, "primeiroMesAberto && billing === 'monthly' && monthlyFirstMonthCoversTier(tier) ? primeiroMesDe(tier as CheckoutTier) : null\n    return", 'primeiroMes\n    return'), muda(PAGINA, 'depois={primeiro ? monthlyPrice : null}', 'depois={monthlyPrice}'), muda(PAGINA, "primeiro ?? (billing === 'annual' && annualPrice ? annualPrice : monthlyPrice)", 'primeiro ?? monthlyPrice'), muda(PAGINA, 'primeiroMesAntigo: introPrice !== null', 'primeiroMesAntigo: false'), muda(PAGINA, 'menor={downshiftAvailable ? ', 'menor={true ? '),
  muda(TELA, "className={gratis ? 'vp-calmo' : 'vp-botao'}", 'className="vp-botao"'), muda(TELA, 'p.menor && !gratis ?', 'p.menor ?'), muda(TELA, 'href={filme ? SEGUNDO_FILME_HREF : p.planos}', 'href={p.planos}'), muda(TELA, 'filme?.tamanho ?? TAMANHO_DE_ENTRADA', 'TAMANHO_DE_ENTRADA'), muda(TELA, 'p.anual || gratis ? null', 'gratis ? null'), muda(TELA, ' disabled={p.ocupado} aria-busy', ' aria-busy'), muda(TELA, 'first_month: p.depois !== null }', 'first_month: p.depois !== null, idea: p.hoje }'),
  muda(PLANOS, 'if (lido) sessionStorage.setItem(', 'sessionStorage.setItem('),
]
for (const [i, m] of MUTANTES.entries()) assert.throws(() => suite(m), undefined, 'contraprova sobreviveu: ' + (i + 1))
console.log(`ok: a volta dos planos tem a ideia, o plano e uma oferta só (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
