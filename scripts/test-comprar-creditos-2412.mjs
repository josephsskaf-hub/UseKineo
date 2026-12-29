// Compra de créditos: volta para a tela de origem e conta da casa sem recarregar a página.
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const r = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
let ruins = 0
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALHA ') + m); if (!c) ruins++ }
const src = r('lib/billing/recargaAssinante.ts')
const ini = src.indexOf('export const RECARGA_ASSINANTE_BACK_PREFIXES')
const corpo = src.slice(ini, src.indexOf('\n}', src.indexOf('export function recargaAssinanteBack')) + 2)
const js = ts.transpileModule(corpo + '\nfunction withIdea(p: string) { return p }\nexport const volta = recargaAssinanteBack', { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { volta } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'))
for (const p of ['/library', '/account', '/recreate', '/studio', '/create/film', '/create/cartoon']) ok(volta(p) === p, `${p} volta para ${p}`)
for (const p of ['//evil.test', 'https://evil.test/library', '/libraryx', '/admin', '/api/x', '/library\\x']) ok(volta(p) === '/studio', `${p} não passa`)
const m = r('components/CreditsTopupModal.tsx')
// COMPRA-DE-CREDITOS-2812 — a conta da casa confere o mesmo caminho do cliente, até a página de pagamento.
const botao = m.slice(m.indexOf("data-kineo={recarga ? 'recarga-assinante-slider-cta'"), m.indexOf('checkout.launch('))
ok(botao.length > 200 && !/\bqa\b/.test(botao) && botao.includes('void abrePagamento(`${recarga.go}'), 'conta da casa: o botão faz o mesmo que para o cliente')
ok(/addEventListener\('pageshow', voltou\)/.test(m) && /const voltou = \(\) => setRecargaGoing\(false\)/.test(m) && /removeEventListener\('pageshow', voltou\)/.test(m), 'voltou do pagamento pelo navegador: o botão está vivo')
ok(botao.includes('&from=${encodeURIComponent(window.location.pathname + window.location.search)}'), 'a página exata vai junto, para quem desiste')
ok(m.includes('CREDIT_SLIDER_ATALHOS.map(') && !/\[100, 350/.test(m), 'os atalhos vêm da fonte única')
{
  const fonte = r('lib/credits/creditSlider.ts')
  const S = await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(fonte, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'))
  ok(S.CREDIT_SLIDER_DEFAULT === S.RECARGA_ASSINANTE_1111.credits && S.sliderPriceUsdMinor(S.CREDIT_SLIDER_DEFAULT) === 900, 'a janela abre no menor pacote, o do botão')
  ok(S.CREDIT_SLIDER_ATALHOS.length === 4 && S.CREDIT_SLIDER_ATALHOS[0] === S.CREDIT_SLIDER_DEFAULT && S.CREDIT_SLIDER_ATALHOS.every((n, i, a) => S.normalizeSliderCredits(n) === n && (i === 0 || n > a[i - 1])), 'os quatro atalhos são degraus válidos, do menor para o maior')
  const D = await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(src.slice(src.indexOf('export function recargaAssinanteCancelar'), src.indexOf('export function recargaAssinanteBack')), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'))
  const d = D.recargaAssinanteDesiste
  for (const p of ['/', '/pricing', '/originals/x', '/library?tab=clips']) ok(d(p) === p, `desistiu em ${p}: volta para ${p}`)
  ok(d('/create/film?prompt=x&autoanalyze=1&session_id=cs_1&recarga=paid') === '/create/film', 'a volta de quem desiste não dispara filme nem mostra compra')
  for (const p of ['/ads/team/join?token=abc123', '/pricing?ref=abc&code=9', '/?email=a%40b.c', '/library?tab=../../x', '/library?tab=' + 'a'.repeat(40)]) ok(!d(p).includes('?'), `${p.slice(0, 34)}: o parâmetro não sai do site`)
  const c = (await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(src.slice(src.indexOf('export function recargaAssinanteCancelar'), src.indexOf('export function recargaAssinanteBack')), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'))).recargaAssinanteCancelar
  ok(c('/create/film', '/create/film?prompt=a+boat') === '/create/film?prompt=a+boat' && c('/', '/studio?prompt=x') === '/' && c(null, '/studio') === '/studio', 'na tela de criar a ideia volta junto; em outra página, a própria página')
  for (const p of ['//evil.test', 'https://evil.test/', '/\\evil.test', '/api/x', '/admin', '/admin/people', '/auth/callback?x=1', '/checkout/success', '', null, '/' + 'a'.repeat(2001), '/.//evil.test']) ok(d(p) === null, `${String(p).slice(0, 30) || '(vazio)'} não passa`)
}
ok(m.includes('sliderPriceUsdMinor(n)'), 'preço dos atalhos vem da fonte única')
ok(!r('components/create/CreateMolduraTopo.tsx').includes("'inline'"), 'o botão do topo é o mesmo nas telas da moldura')
const cc = r('components/billing/CompraConfirmada.tsx')
const puro = cc.slice(cc.indexOf('export function recusaDaCompra'), cc.indexOf('export default function'))
const C = await import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(puro, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'))
{
  const id = 'cs_live_1234567890123456'
  const url = 'https://x.test/library?tab=clips&recarga=paid&session_id=' + id
  const relogio = new Map(), eventos = [], leituras = [], estados = []
  let resposta
  const helper = 'components/billing/useReciboDeRecarga.ts'
  const load = createOfflineLoader({
    mocks: { react: {}, '@/components/AccountActorContext': {} },
    globals: {
      AbortController, Event, window: { dispatchEvent: e => eventos.push(e.type) },
      setTimeout: (fn, ms) => { relogio.set(fn, ms); return fn },
      clearTimeout: fn => relogio.delete(fn),
      fetch: async (url, op) => { leituras.push({ url, op }); return resposta },
    },
  })
  const { voltarDaRecarga, acompanharRecarga, compraTexto } = load(helper)
  const c = { confirming: 'Confirming your payment', balance: 'Your balance', confirmed: 'Checkout confirmed' }
  const ler = ms => {
    const [fn] = [...relogio].find(([, tempo]) => tempo === ms) ?? []
    if (!fn) throw Error('Faltou leitura aos ' + ms + ' ms')
    relogio.delete(fn)
    return fn()
  }
  const corpo = receipt => ({ ok: true, status: 200, json: async () => ({ state: 'ineligible', receipt }) })
  const pago = { sessionId: id, mode: 'payment', credits: 1353, deposit: 350 }
  ok(voltarDaRecarga(url + '#filmes')?.caminho === '/library?tab=clips#filmes', 'volta paga: tira só os parâmetros da volta')
  for (const ruim of ['https://x.test/library?recarga=paid', url.replace('paid', 'qa'), url + '&session_id=' + id, url.replace(id, 'fake')]) {
    ok(voltarDaRecarga(ruim) === null, 'sem identificador único e válido ou em conferência: nenhum aviso')
  }
  const ouvir = () => acompanharRecarga(id, estado => estados.push(estado))
  ouvir()
  resposta = corpo({ ...pago, deposit: undefined })
  await ler(0)
  ok(compraTexto(estados.at(-1), c, 'en') === 'Confirming your payment · Your balance 1,353', 'o saldo observado não prova o depósito desta compra')
  for (const mudanca of [{ sessionId: id + 'X' }, { mode: 'subscription' }, { deposit: 0 }, { deposit: '350' }, { credits: null }]) {
    resposta = corpo({ ...pago, ...mudanca })
    await ler(2500)
  }
  ok(eventos.length === 0 && estados.length === 1, 'outra compra, plano ou valores inválidos não confirmam nem fazem piscar o saldo')
  resposta = corpo({ ...pago, credits: 0 })
  await ler(2500)
  ok(compraTexto(estados.at(-1), c, 'en') === 'Checkout confirmed · +350 · Your balance 0' && eventos.join() === 'creditsChanged' && !relogio.size, 'depósito comprovado uma vez, mesmo com saldo menor e pixel inelegível')
  ok(leituras.every(({ url, op }) => url === '/api/stripe/checkout/verify?receipt=1&session_id=' + id && op.cache === 'no-store' && op.credentials === 'same-origin'), 'sonda só o recibo desta sessão')
  ouvir()
  await ler(0)
  ok(eventos.length === 2 && !relogio.size, 'crédito que entra antes da volta também é contado')
  resposta = corpo(null)
  ouvir()
  for (let i = 0; i < 12; i++) await ler(i === 0 ? 0 : 2500)
  ok(!relogio.size && estados.at(-1).fase === 'demorou' && eventos.length === 2, 'a 12ª leitura encerra a espera sem fingir confirmação')
  for (const desmontou of [false, true]) {
    let liberar
    resposta = new Promise(resolve => { liberar = resolve })
    const parar = ouvir(), pendente = ler(0), antes = estados.length
    if (desmontou) parar()
    else ler(30000)
    liberar(corpo(pago))
    await pendente
    ok(!relogio.size && leituras.at(-1).op.signal.aborted && estados.length === antes + Number(!desmontou) && eventos.length === 2, 'a resposta tardia não reabre o aviso após ' + (desmontou ? 'sair' : '30 s'))
  }
  const nudge = r('components/billing/SubscriberUpgradeNudge.tsx')
  ok(cc.includes("useReciboDeRecarga('topo')") && nudge.includes("useReciboDeRecarga('aviso'") && r(helper).includes("querySelector?.('[data-create-nav-account]')) return") && r('components/create/CreateNavConta.tsx').includes('data-create-nav-account'), 'com o cabeçalho novo na tela, o aviso antigo fica quieto')
  ok(nudge.includes('onDone?.(saldo)') && !/paidDone|paidLate|paidWaiting/.test(nudge), 'o aviso antigo usa o mesmo recibo e devolve o saldo')
}
const css = r('components/create/studio-panel.css')
ok(/\.ct-buy-credits \{[^}]*color: var\(--rc-on-primary, var\(--on-accent, #0a0d0f\)\) !important/.test(css) && css.includes('.ct-buy-credits .kineo-bolt.kineo-bolt { color: currentColor !important; }'), 'letra e raio com o par de cor oficial, nos dois temas')
{ // COMPRA-DE-CREDITOS-2812 — a recusa aparece, com frase da casa.
  const pend = encodeURIComponent(encodeURIComponent('Your last payment is still being confirmed. The credits arrive as soon as it clears.'))
  ok(C.recusaDaCompra('?checkout_error=' + pend)?.startsWith('Your last payment is still'), 'pagamento anterior pendente: a frase certa')
  ok(C.recusaDaCompra('?checkout_error=Call+555-1234+now') === 'The payment page did not open. Nothing was charged. Please try again.', 'o texto do endereço nunca é mostrado')
  ok(C.recusaDaCompra('?prompt=x') === null && C.recusaDaCompra('?checkout_error=') === null, 'sem recusa: nenhum aviso')
  ok(cc.includes("u.searchParams.delete('checkout_error')") && cc.includes("role={estado ? 'status' : 'alert'}"), 'a recusa é dita uma vez e lida em voz alta')
}
for (const p of ['code', 'email', 'token', 'invite', 'state']) ok(!volta('/library?tab=clips&' + p + '=abc').includes(p + '='), `${p} não vai para a página de pagamento`)
ok(!cc.includes('RECARGA_ASSINANTE_1111'), 'nenhuma quantidade fixa no aviso')
ok(r('components/create/CreateNavConta.tsx').includes('<CompraConfirmada />'), 'o cabeçalho de todas as telas novas confirma a compra')
const topo = r('components/fluxoA/Palco.tsx')
ok(/compra && passo === 'Idea' && \(produto === 'film' \|\| compra\.ideia\.length <= 1200\) && <BuyCreditsLink/.test(topo) && topo.includes('idea={compra.ideia.length <= 1200 ? compra.ideia.trim() || null : null}') && r('components/fluxoA/FilmeNoFluxo.tsx').includes('compra={{ ideia: c.texto }}') && r('components/fluxoA/CartoonNoFluxo.tsx').includes('compra={{ ideia: k.idea, antes: k.guardarRascunho }}'), 'criar filme e cartoon: comprar no topo, só na etapa da ideia, e a ideia volta junto')
const faixa = r('lib/kling4TrialNotice.ts').match(/KLING4_TRIAL_NOTICE_COPY = '([^']+)'/)?.[1] ?? ''
ok(faixa && !/kling|gemini|seedance|omni/i.test(faixa), 'a faixa do filme grátis não cita motor')
for (const l of ['he', 'mais/de', 'mais/es', 'mais/fr', 'mais/it', 'mais/nl', 'mais/pl', 'mais/ru']) ok(r(`lib/ui/interface/${l}.ts`).includes(`'${faixa}':`), `a faixa tem tradução em ${l}`)
console.log(ruins ? `${ruins} falha(s)` : 'tudo certo'); process.exit(ruins ? 1 : 0)
