// KINEO-CREDITO-POR-SEGUNDO-2612 — a virada é uma publicação, e a compra carrega a conta de créditos que a página mostrou.
// Cada exame roda o código de verdade e traz contraprovas: o mesmo exame, com uma linha estragada de propósito, tem de acusar. Sem rede, sem banco, sem chave.
//   carimbo      a hora da montagem é uma só por publicação e não muda em processo novo (next.config.js)
//   juntos       página, moldura, llms.txt, fatos, conector, mapa do site e confirmação do caixa trocam na mesma versão, ou não trocam
//   envio        o botão, o link aberto em outra aba e o caixa: a conta que a página mostra é a que a compra leva
//   aba          a aba aberta numa versão recarrega inteira quando navega para outra (o Next instalado)
//   boasvindas   a carta de boas-vindas diz o crédito com que a pessoa nasceu
//   recuperacao  o link do PayPal na carta de recuperação leva a conta que a carta mostra
//   montagem     um site pequeno montado de verdade pelo Next, duas vezes, com servidor aberto depois da virada. Pesado: só com CI=true
// Uso: node scripts/test-virada-publicacao-2612.mjs [parte]      (sem nome: todas, uma por processo). VER_CONTRAPROVAS=1 diz por que cada uma foi acusada.
// O caixa por dentro: scripts/test-compra-sem-login-2026-10-06.mjs --credito-por-segundo-2612. Dodo, PayPal e Apple: scripts/test-credito-por-segundo-2612.mjs trilhos prova.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { lerDaArvore, mundo, RAIZ } from './test-support/vitrine-credito-2612.mjs'

const require = createRequire(import.meta.url)
const VIRADA = Date.UTC(2027, 0, 1, 5, 0, 0), MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA
const REGRA = 'lib/credits/regraDoCredito2701.ts', VITRINE = 'lib/credits/regraDaVitrine2612.ts', ENVIO = 'lib/growth/checkoutSubmit1012.ts', CONFIRMA = 'lib/growth/checkoutConta2612.ts', CONTA = 'lib/credits/regraDaConta2701.ts', VINDAS = 'app/api/send-welcome/route.ts', RECUPERA = 'app/api/cron/send-recovery/route.ts', CONFIG = 'next.config.js'
Object.assign(process.env, { KINEO_REVERSE_TRIAL_ENABLED: 'true', NEXT_PUBLIC_SUPABASE_URL: 'https://exemplo.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'x', SUPABASE_SERVICE_ROLE_KEY: 'x' })
delete process.env.KINEO_MONTADA_EM_MS
for (const nivel of ['error', 'warn', 'info']) console[nivel] = () => {}
const BUSCA = globalThis.fetch
globalThis.fetch = async () => { throw new Error('sem rede') }

const partes = []
const parte = (nome, exame, contraprovas = []) => partes.push({ nome, exame, contraprovas })
/** O texto do site com a contraprova da vez. */
const texto = (arquivo, troca) => {
  const t = lerDaArvore(arquivo); if (!troca || troca[1] !== arquivo) return t
  assert.equal(t.split(troca[2]).length, 2, `contraprova "${troca[0]}" sem âncora única em ${arquivo}`); return t.replace(troca[2], () => troca[3])
}
/** O que o `next build` faz com `env`: a hora da montagem vira texto fixo dentro do código. Sem hora = como nos testes de sempre. */
const gravada = (t, montada) => (montada === null ? t : t.replace('process.env.KINEO_MONTADA_EM_MS', () => JSON.stringify(String(montada))))
const parado = (ms) => class extends Date { constructor(...a) { super(...(a.length ? a : [ms])) } static now() { return ms } }
const carrega = ({ quando, montada = null, troca, mocks = {}, globals = {}, env = {}, expoe = {} }) => createOfflineLoader({ mocks, env: { KINEO_REVERSE_TRIAL_ENABLED: 'true', ...env }, globals: { Date: parado(quando), Intl, Response, Request, Headers, ...globals },
  source: (a, t) => { const s = troca?.[1] === a ? texto(a, troca) : t; return (a === REGRA ? gravada(s, montada) : s) + (expoe[a] ? `\nexport { ${expoe[a]} }\n` : '') } })

// ── a hora da montagem ────────────────────────────────────────────────────────────────────────────────────────────────
// carrega o next.config.js num processo novo, e depois num filho dele, e num neto: é assim que o `next build` o lê
const LE = `const fs=require('fs'),M=require('module'),p=require('path'),[,fonte,n]=process.argv,f=p.resolve('next.config.js'),m=new M(f);m.filename=f;m.paths=M._nodeModulePaths(p.dirname(f));m._compile(fs.readFileSync(fonte,'utf8'),f)
const r=[[m.exports.env&&m.exports.env.KINEO_MONTADA_EM_MS,process.env.KINEO_MONTADA_EM_MS]];Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,12)
if(Number(n)>0)r.push(...JSON.parse(require('child_process').execFileSync(process.execPath,['-e',process.env.LE_2612,fonte,String(n-1)],{encoding:'utf8'})))
console.log(JSON.stringify(r))`
parte('carimbo', (troca) => {
  const fonte = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'virada-2612-')), 'config.js'); fs.writeFileSync(fonte, texto(CONFIG, troca))
  const publica = (env = {}) => JSON.parse(execFileSync(process.execPath, ['-e', LE, fonte, '2'], { cwd: RAIZ, encoding: 'utf8', env: { ...process.env, LE_2612: LE, ...env } }))
  try {
    const antes = Date.now(), um = publica(), outro = publica(), depois = Date.now()
    for (const r of [um, outro]) { assert.equal(r.length, 3); const [hora] = r[0]; assert.match(String(hora), /^\d{13}$/); assert.ok(Number(hora) >= antes && Number(hora) <= depois, 'é a hora em que a montagem começou'); for (const [gravado, processo] of r) assert.deepEqual([gravado, processo], [hora, hora], 'o filho e o neto herdam a mesma hora') }
    assert.notEqual(um[0][0], outro[0][0], 'cada publicação tem a sua'); assert.deepEqual(publica({ KINEO_MONTADA_EM_MS: '1798779600000' }).flat(), Array(6).fill('1798779600000'))
  } finally { fs.rmSync(path.dirname(fonte), { recursive: true, force: true }) }
}, [
  ['cada processo carimba a sua hora', CONFIG, 'process.env.KINEO_MONTADA_EM_MS ??= ', 'process.env.KINEO_MONTADA_EM_MS = '],
  ['a hora não é gravada no código', CONFIG, '  env: { KINEO_MONTADA_EM_MS: process.env.KINEO_MONTADA_EM_MS },\n', ''],
])

// ── tudo troca junto ──────────────────────────────────────────────────────────────────────────────────────────────────
const PAGINAS = ['app/pricing/page.tsx', 'app/page.tsx', 'app/arena/page.tsx', 'app/facts/page.tsx', 'app/text-to-video-shorts/page.tsx']
/** O que uma versão do site mostra num instante: moldura, páginas, llms.txt, fatos, conector, mapa e a confirmação do caixa. */
async function mostra({ quando, montada = null, troca, desligada = false }) {
  let regra = gravada(texto(REGRA, troca), montada); if (desligada) { assert.ok(regra.includes('LIGADO: boolean = true')); regra = regra.replace('LIGADO: boolean = true', 'LIGADO: boolean = false') }
  const m = mundo({ quando, trocas: { ...(troca && troca[1] !== REGRA ? { [troca[1]]: texto(troca[1], troca) } : {}), [REGRA]: regra } }), { NextRequest } = require('next/server'), r = {}
  r.moldura = JSON.stringify(m.carrega(VITRINE).MARCA_DA_VITRINE)
  for (const f of PAGINAS) { const p = await m.pagina(f); r[f] = p.html + p.dados }
  for (const f of ['app/llms.txt/route.ts', 'app/api/facts/route.ts']) { const rota = m.carrega(f); r[f] = await (await m.noRelogio(() => rota.GET(new NextRequest('https://www.usekineo.com/x')))).text() }
  const fatos = m.carrega('lib/kineoFacts'), con = m.carrega('lib/mcp/connectorFacts2512'); r.conector = JSON.stringify(m.noRelogio(() => con.connectorFacts(fatos.getKineoFacts(), quando)))
  r.mapa = JSON.stringify(m.noRelogio(() => m.carrega('app/sitemap').default()))
  const pede = (q) => Object.assign(new Request('https://www.usekineo.com/api/stripe/checkout?' + q), { cookies: { get: () => ({ value: 'n'.repeat(43) }) } })
  r.confirmacao = await m.noRelogio(() => m.carrega('lib/growth/checkoutRead1012').checkoutReadResponse(pede('tier=starter&billing=monthly')).text())
  r.caixa = JSON.stringify([null, 'filme', 'segundo'].map((cr) => m.noRelogio(() => m.carrega('lib/credits/regraDoCredito2701').regraNoCaixa(quando, cr))))
  return r
}
const [CEDO, VIROU] = [VIRADA - 1, VIRADA + 10 * MIN]
let referencias
parte('juntos', async (troca) => {
  // como o site fala em cada conta, no mesmo instante: com a chave desligada, a de antes; sem a hora da montagem, a que a data manda
  referencias ??= { cedo: await mostra({ quando: CEDO, desligada: true }), virou: await mostra({ quando: VIROU, desligada: true }), nova: await mostra({ quando: VIROU }) }
  const { cedo, virou, nova } = referencias; for (const k of Object.keys(nova)) assert.notEqual(nova[k], virou[k], k + ' muda na conta nova')
  assert.equal(nova.caixa, '[null,"filme","segundo"]'); assert.match(nova.confirmacao, /Starter gives you 60 credits every month/); assert.match(nova['app/llms.txt/route.ts'], /60 credits per billing month/)
  // versão montada antes ou depois da virada × instante antes ou depois dela. `atraso` = a publicação da virada saiu horas depois, ou voltamos para a versão de antes
  const casos = [['antes, antes', CEDO, VIRADA - 3 * DIA, cedo], ['antes, depois', VIROU, VIRADA - 1, virou], ['depois, antes', CEDO, VIRADA, cedo], ['depois, depois', VIROU, VIRADA + MIN, nova]]
  for (const [nome, quando, montada, certo] of casos) { const r = await mostra({ quando, montada, troca }); for (const k of Object.keys(certo)) assert.ok(r[k] === certo[k], `versão ${nome}: ${k}`) }
}, [
  ['a versão de antes vira com o relógio', REGRA, ' && !montadaAntesDaVirada()', ''],
  ['a versão nova não vira', REGRA, '&& !montadaAntesDaVirada()', '&& montadaAntesDaVirada()'],
  ['a moldura e as páginas seguem o relógio', VITRINE, '??= regraDeQuemChega(Date.now()))', `??= (Date.now() >= ${VIRADA} ? 'segundo' : 'filme'))`],
  ['a confirmação do caixa segue o relógio', CONFIRMA, "regraDeQuemChega(agoraMs) === 'filme'", `agoraMs < ${VIRADA}`],
])

// ── a página diz, a compra leva ───────────────────────────────────────────────────────────────────────────────────────
class Elemento { constructor(href) { if (href) this.a = { href, hasAttribute: () => false, target: '' } } closest() { return this.a ?? null } }
/** Um navegador mínimo com a página de uma conta aberta. `cliques` guarda os ouvintes na ordem em que o navegador os chama. */
function navegador(marca, troca) {
  const ouvintes = [], enviados = [], janela = { location: { href: 'https://www.usekineo.com/pricing', origin: 'https://www.usekineo.com', pathname: '/pricing', assign: (u) => enviados.push(['GET', u]) }, setTimeout: () => 1, clearTimeout() {},
    addEventListener: (tipo, f, captura = false) => ouvintes.push({ tipo, f, captura }), removeEventListener: (tipo, f, captura = false) => { const i = ouvintes.findIndex((o) => o.tipo === tipo && o.f === f && o.captura === captura); if (i >= 0) ouvintes.splice(i, 1) } }
  const documento = { documentElement: { dataset: marca ? { creditRule: marca } : {} }, body: { append() {} }, createElement: () => ({ append(i) { this.corpo = `${i.name}=${i.value}` }, submit() { enviados.push(['POST', this.action, this.corpo]) }, remove() {} }) }
  const m = carrega({ quando: VIRADA + DIA, troca, globals: { window: janela, document: documento, navigator: {}, Element: Elemento, AbortController, fetch: async (u, o) => { enviados.push([o.method, u]); return { ok: true } } } })(ENVIO)
  /** Um clique: os ouvintes de captura, o botão (que pode parar o clique), e os de fora. Devolve se o navegador ainda abre o link sozinho. */
  const clica = (alvo, { tipo = 'click', botaoPara = false, ...teclas } = {}) => { const e = { target: alvo, button: tipo === 'auxclick' ? 1 : 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true }, ...teclas }; for (const o of ouvintes.filter((x) => x.tipo === tipo && x.captura)) o.f(e); if (!botaoPara) for (const o of ouvintes.filter((x) => x.tipo === tipo && !x.captura)) o.f(e); return !e.defaultPrevented }
  return { m, ouvintes, enviados, clica }
}
const respira = () => new Promise((r) => setImmediate(r)), crDe = (u) => new URL(u, 'https://www.usekineo.com').searchParams.get('cr'), PLANO = '/api/stripe/checkout?tier=starter&billing=monthly&intent_campaign=a%20b'
parte('envio', async (troca) => {
  for (const [marca, conta] of [['segundo', 'segundo'], [undefined, 'filme'], ['outra', 'filme']]) {
    const n = navegador(marca, troca), { comAContaDaPagina: poe, submitCheckout1012: envia, attachCheckoutLinks1012: liga } = n.m
    // os três caixas de plano levam sempre a conta desta página, mesmo que o endereço chegue com a de outra; o resto do pedido segue igual
    for (const u of [PLANO, PLANO + '&cr=filme', PLANO + '&cr=segundo', '/api/dodo/checkout?tier=basic', '/api/paypal/checkout?tier=pro&billing=annual', 'https://www.usekineo.com' + PLANO]) { const [v, era] = [poe(u), u].map((x) => new URL(x, 'https://www.usekineo.com')); assert.deepEqual(v.searchParams.getAll('cr'), [conta], u); for (const x of [v, era]) x.searchParams.delete('cr'); assert.deepEqual([v.pathname, [...v.searchParams]], [era.pathname, [...era.searchParams]]) }
    // o que não é plano, e o que não é daqui, sai como entrou
    for (const u of ['/api/stripe/checkout?pack=season_2612&cart=1', '/api/stripe/checkout?pack=starter&return=wm', '/api/stripe/checkout/resume', '/pricing?tier=basic', '/api/film-complete/checkout?video=1', 'https://outro.test' + PLANO, 'mailto:a@exemplo.test', '']) assert.equal(poe(u), u)
    // o botão: prepara e envia o mesmo endereço, com a conta
    assert.equal(envia(PLANO), true); await respira(); assert.deepEqual(n.enviados.map((x) => [x[0], crDe(x[1]), x[2]]), [['HEAD', conta, undefined], ['POST', conta, 'checkout_confirm=1']])
    // a temporada: o mesmo envio, sem a conta
    const s = navegador(marca, troca); s.m.submitCheckout1012('/api/stripe/checkout?pack=season_2612&cart=1'); await respira(); assert.deepEqual(s.enviados.map((x) => [x[0], new URL(x[1]).search]), [['HEAD', '?pack=season_2612&cart=1'], ['POST', '?pack=season_2612&cart=1']])
    // o link comum vira um envio só; o que o navegador abre sozinho (outra aba, botão do meio, UPI com o clique parado) leva a conta no próprio endereço
    const c = navegador(marca, troca), solta = c.m.attachCheckoutLinks1012(), link = new Elemento('https://www.usekineo.com' + PLANO); assert.equal(c.clica(link), false); await respira(); assert.deepEqual(c.enviados.map((x) => [x[0], crDe(x[1])]), [['HEAD', conta], ['POST', conta]])
    for (const [u, como] of [[PLANO, { ctrlKey: true }], [PLANO, { metaKey: true }], [PLANO, { tipo: 'auxclick' }], ['/api/dodo/checkout?tier=starter&utm_campaign=upi', { botaoPara: true }], ['/api/dodo/checkout?tier=starter', {}]]) { const a = new Elemento('https://www.usekineo.com' + u), antes = c.enviados.length; assert.equal(c.clica(a, como), true, u); assert.equal(crDe(a.a.href), conta, JSON.stringify([u, como])); assert.equal(c.enviados.length, antes) }
    const fora = new Elemento('https://www.usekineo.com/pricing'); c.clica(fora, { ctrlKey: true }); assert.equal(fora.a.href, 'https://www.usekineo.com/pricing'); assert.equal(c.clica(new Elemento()), true)
    solta(); assert.deepEqual(c.ouvintes.filter((o) => /click/.test(o.tipo)), []); void liga
  }
  // a página de uma versão, o caixa de outra: a compra sai pela conta que a página mostrou, ou não sai. A exceção é voltar para a versão de antes, quando tudo volta junto
  const R = (montada) => carrega({ quando: VIRADA, montada, troca })(REGRA), versoes = { antes: R(VIRADA - DIA), depois: R(VIRADA) }, conta = { antes: navegador(undefined, troca), depois: navegador('segundo', troca) }
  for (const [pagina, n] of Object.entries(conta)) for (const [caixa, r] of Object.entries(versoes)) for (const passou of [0, 10 * MIN, 47 * HORA, 48 * HORA - 1, 48 * HORA, 49 * HORA, 30 * DIA]) {
    const sai = r.regraNoCaixa(VIRADA + passou, crDe(n.m.comAContaDaPagina(PLANO))), mostrou = pagina === 'antes' ? 'filme' : 'segundo'
    assert.equal(sai, caixa === 'antes' ? 'filme' : pagina === 'antes' && passou >= 48 * HORA ? null : mostrou, JSON.stringify([pagina, caixa, passou / HORA]))
  }
}, [
  ['a página de antes sai sem dizer a conta', ENVIO, "    url.searchParams.set('cr', document.documentElement?.dataset?.creditRule === 'segundo' ? 'segundo' : 'filme')\n", "    if (document.documentElement?.dataset?.creditRule !== 'segundo') return raw\n    url.searchParams.set('cr', 'segundo')\n"],
  ['o relógio do navegador decide a conta', ENVIO, "document.documentElement?.dataset?.creditRule === 'segundo' ?", `Date.now() >= ${VIRADA} ?`],
  ['a temporada leva a conta', ENVIO, " || url.searchParams.get('pack')) return raw", ') return raw'],
  ['o botão envia sem a conta', ENVIO, 'checkoutDestination(comAContaDaPagina(raw))', 'checkoutDestination(raw)'],
  ['o link aberto com o botão do meio vai sem a conta', ENVIO, "  window.addEventListener('auxclick', onOpen, true)\n", ''],
  ['o botão que para o clique leva o link sem a conta', ENVIO, "window.addEventListener('click', onOpen, true)", "window.addEventListener('click', onOpen)"],
  ['a Dodo fica de fora', ENVIO, "'/api/dodo/checkout', ", ''],
  ['a aba de antes compra pela conta nova', REGRA, "ABA_ANTIGA_VALE_MS ? 'filme' : null", "ABA_ANTIGA_VALE_MS ? 'segundo' : null"],
])

// ── a aba aberta numa versão, a navegação para outra ──────────────────────────────────────────────────────────────────
parte('aba', async (troca) => {
  // o `cr` e os números da tela saem da mesma marca do <html>. Navegar sem recarregar só acontece dentro da mesma montagem: a resposta de outra vira carga inteira, com <html> novo
  const doisLados = [texto(VITRINE, troca), texto(ENVIO, troca)]; for (const t of doisLados) assert.match(t, /document\.documentElement\?\.dataset\?\.creditRule/)
  assert.doesNotMatch(texto(CONFIG, troca), /generateBuildId|assetPrefix/, 'a identificação da montagem é a do Next, nova a cada publicação')
  const versao = require('next/package.json').version; assert.match(versao, /^14\.2\./, `o Next mudou para ${versao}: confira de novo se a aba de outra versão recarrega inteira`)
  const alvo = require.resolve('next/dist/client/components/router-reducer/fetch-server-response.js'), Modulo = require('node:module'), original = Modulo._load, guardado = globalThis.location; let resposta
  Modulo._load = function (id, ...r) { return /react-server-dom-webpack\/client/.test(id) ? { createFromFetch: async (p) => { await p; return resposta } } : original.call(this, id, ...r) }
  try {
    Object.defineProperty(globalThis, 'location', { value: new URL('https://www.usekineo.com/'), configurable: true, writable: true })
    delete require.cache[alvo]; const { fetchServerResponse } = require(alvo); globalThis.fetch = async (u) => ({ url: String(u), ok: true, redirected: false, headers: new Headers({ 'content-type': 'text/x-component' }) })
    const vai = async (daResposta) => { resposta = [daResposta, [['arvore']]]; return (await fetchServerResponse(new URL('https://www.usekineo.com/pricing'), ['', {}], null, 'montagem-da-aba'))[0] }
    assert.deepEqual(await vai('montagem-da-aba'), [['arvore']], 'na mesma versão, a tela troca sem recarregar'); assert.equal(await vai('outra-montagem'), 'https://www.usekineo.com/pricing', 'de outra versão, o navegador recarrega a página inteira')
    // e o endereço em texto é, para o navegador do Next, uma carga inteira
    const { navigateReducer } = require('next/dist/client/components/router-reducer/reducers/navigate-reducer.js'), estado = { tree: ['', {}], cache: {}, prefetchCache: new Map(), pushRef: {}, focusAndScrollRef: {}, canonicalUrl: '/', nextUrl: null, buildId: 'montagem-da-aba' }
    const depois = await navigateReducer(estado, { url: new URL('https://www.usekineo.com/pricing'), isExternalUrl: false, locationSearch: '', navigateType: 'push', shouldScroll: true, mutable: {} }); assert.deepEqual([depois.pushRef.mpaNavigation, depois.canonicalUrl], [true, 'https://www.usekineo.com/pricing'])
  } finally { Modulo._load = original; if (guardado === undefined) delete globalThis.location; globalThis.fetch = async () => { throw new Error('sem rede') } }
}, [
  ['a identificação da montagem vira fixa', CONFIG, '  env: { KINEO_MONTADA_EM_MS', "  generateBuildId: () => 'kineo',\n  env: { KINEO_MONTADA_EM_MS"],
  ['a tela lê outra marca', VITRINE, 'document.documentElement?.dataset?.creditRule)', 'document.body?.dataset?.creditRule)'],
])

// ── a carta de boas-vindas ────────────────────────────────────────────────────────────────────────────────────────────
parte('boasvindas', async (troca) => {
  const carta = async ({ nasceu, agora = nasceu + MIN, montada, perfil, erro, language = 'en' }) => {
    let corpo; const lidas = [], banco = { auth: { getUser: async () => ({ data: { user: { id: 'a', email: 'a@exemplo.test', created_at: new Date(nasceu).toISOString(), user_metadata: {} } } }) }, from: (t) => ({ select: (c) => ({ eq: (k, v) => ({ maybeSingle: async () => { lidas.push([t, c, k, v]); return erro ? { data: null, error: { code: erro } } : { data: perfil ?? null, error: null } } }) }) }) }
    const rota = carrega({ quando: agora, montada, troca, env: { RESEND_API_KEY: 'x' }, globals: { fetch: async (_u, o) => { corpo = JSON.parse(o.body); return new Response('{"id":"x"}') } }, mocks: { 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) } }, '@/lib/supabase/server': { createClient: () => banco } } })(VINDAS)
    const r = await rota.POST({ json: async () => ({ email: 'a@exemplo.test', language }) }); assert.equal(r.status, 200); const n = [...new Set([...JSON.stringify(corpo).matchAll(/\b(10|15) (?:free credits|créditos|kostenlose)/g)].map((x) => Number(x[1])))]; assert.equal(n.length, 1, JSON.stringify(n)); assert.ok(lidas.every((l) => l[0] === 'profiles' && l[2] === 'id' && l[3] === 'a'), 'só a conta de quem recebe'); return n[0]
  }
  const JA = { trial_status: 'active', credit_rule: null }, NOVA = { trial_status: 'active', credit_rule: 'segundo' }, AINDA = { trial_status: null, credit_rule: null }, velha = VIRADA - DIA, nova = VIRADA + 5 * MIN
  for (const [nome, caso, certo] of [
    ['antes da virada', { nasceu: VIRADA - HORA, montada: velha, perfil: AINDA }, 10], ['antes da virada, crédito já na conta', { nasceu: VIRADA - HORA, montada: velha, perfil: JA }, 10],
    ['entre a meia-noite e a troca, na versão de antes', { nasceu: VIRADA + 2 * MIN, montada: velha, perfil: AINDA }, 10], ['nasceu na versão de antes, a carta sai da nova', { nasceu: VIRADA + 4 * MIN, agora: VIRADA + 8 * MIN, montada: nova, perfil: JA }, 10],
    ['na versão nova, antes de o crédito entrar', { nasceu: VIRADA + HORA, montada: nova, perfil: AINDA }, 15], ['na versão nova, crédito já na conta', { nasceu: VIRADA + HORA, montada: nova, perfil: NOVA }, 15],
    ['voltamos para a versão de antes', { nasceu: VIRADA + HORA, agora: VIRADA + 2 * HORA, montada: velha, perfil: NOVA }, 15], ['conta barrada na nova', { nasceu: VIRADA + HORA, montada: nova, perfil: { trial_status: 'blocked', credit_rule: 'segundo' } }, 15],
    ['a conta não foi lida, versão nova', { nasceu: VIRADA + HORA, montada: nova, erro: '57014' }, 15], ['a conta não foi lida, versão de antes', { nasceu: VIRADA + HORA, montada: velha, erro: '57014' }, 10], ['a conta ainda não existe', { nasceu: VIRADA + HORA, montada: nova }, 15],
  ]) for (const language of ['en', 'es', 'de']) assert.equal(await carta({ ...caso, language }), certo, `${nome} (${language})`)
}, [
  ['a carta volta a olhar só a data', VINDAS, 'await regraDoNascimento(supabase, user.id, regraDeQuemChega(Date.parse(String(user.created_at))))', 'regraDeQuemChega(Date.parse(String(user.created_at)))'],
  ['a conta que já recebeu vale pela data', CONTA, '(data.credit_rule || data.trial_status) ?', 'data.credit_rule ?'],
  ['quem ainda vai receber lê a conta de antes', CONTA, '(data.credit_rule || data.trial_status) ?', '(true as boolean) ?'],
  ['sem ler, a carta diz a conta de antes', CONTA, '? lerRegraDoCredito(data.credit_rule) : vaiNascer', "? lerRegraDoCredito(data.credit_rule) : 'filme'"],
])

// ── a carta de recuperação ────────────────────────────────────────────────────────────────────────────────────────────
parte('recuperacao', (troca) => {
  const link = (quando, montada, tier) => carrega({ quando, montada, troca, expoe: { [RECUPERA]: 'paypalLink' }, mocks: { 'next/server': { NextResponse: {} } } })(RECUPERA).paypalLink(tier)
  for (const tier of ['starter', 'basic', 'pro']) {
    for (const [quando, montada] of [[VIRADA - DIA, VIRADA - 2 * DIA], [VIRADA + DIA, VIRADA - 2 * DIA]]) assert.equal(link(quando, montada, tier), 'https://www.usekineo.com/api/paypal/checkout?tier=' + tier + '&from=card_recovery')
    assert.equal(link(VIRADA + DIA, VIRADA, tier), `https://www.usekineo.com/api/paypal/checkout?tier=${tier}&cr=segundo&from=card_recovery`)
  }
  assert.equal(link(VIRADA + DIA, VIRADA, 'business'), 'https://www.usekineo.com/pricing')
}, [['a carta esquece a conta que mostrou', RECUPERA, "?tier=${tier}${conta}&from=card_recovery", '?tier=${tier}&from=card_recovery']])

// ── um site pequeno, montado de verdade ───────────────────────────────────────────────────────────────────────────────
/** O Next monta e serve um site de três arquivos que usa a regra e a vitrine de verdade, com o next.config.js de verdade e o relógio adiantado. */
parte('montagem', async (troca) => {
  if (process.env.CI !== 'true') return console.log('   montagem de verdade: pulada fora do GitHub (CI=true)')
  const pasta = fs.mkdtempSync(path.join(RAIZ, '.virada-2612-')), por = (nome, t) => { fs.mkdirSync(path.dirname(path.join(pasta, nome)), { recursive: true }); fs.writeFileSync(path.join(pasta, nome), t) }, NEXT = path.join(RAIZ, 'node_modules/next/dist/bin/next')
  por('real.config.js', texto(CONFIG, troca)); por('next.config.js', "const real = require('./real.config.js')\nmodule.exports = { ...real, experimental: { ...real.experimental, externalDir: true } }\n")
  por('jsconfig.json', JSON.stringify({ compilerOptions: { baseUrl: '..', paths: { '@/*': ['./*'] } } })); por('package.json', JSON.stringify({ name: 'virada', private: true }))
  por('app/layout.js', "import { MARCA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612'\nexport default function L({ children }) { return <html lang=\"en\" {...MARCA_DA_VITRINE}><body>{children}</body></html> }\n")
  por('app/tela.js', "'use client'\nimport { REGRA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612'\nexport default function T() { return <i>tela={REGRA_DA_VITRINE}</i> }\n")
  por('app/page.js', "import { REGRA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612'\nimport T from './tela'\nexport default function P() { return <p>pagina={REGRA_DA_VITRINE} <T /></p> }\n")
  por('app/caixa/route.js', "import { regraDeQuemChega, regraNoCaixa } from '@/lib/credits/regraDoCredito2701'\nimport { REGRA_DA_VITRINE } from '@/lib/credits/regraDaVitrine2612'\nexport const dynamic = 'force-dynamic'\nexport function GET(req) { return Response.json({ agora: Date.now(), processo: process.pid, chega: regraDeQuemChega(Date.now()), vitrine: REGRA_DA_VITRINE, caixa: regraNoCaixa(Date.now(), new URL(req.url).searchParams.get('cr')) }) }\n")
  por('middleware.js', "import { NextResponse } from 'next/server'\nimport { contaNaConfirmacao } from '@/lib/growth/checkoutConta2612'\nexport function middleware(req) { const r = NextResponse.next(); r.headers.set('x-conta', contaNaConfirmacao(req.nextUrl.searchParams) ? 'segundo' : 'filme'); return r }\nexport const config = { matcher: ['/caixa'] }\n")
  por('relogio.mjs', "const soma = Number(process.env.SOMA_2612 ?? 0), D = Date\nglobalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + soma])) } static now() { return D.now() + soma } }\n")
  const env = (quando) => { const e = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', NODE_OPTIONS: `--import=${pathToFileURL(path.join(pasta, 'relogio.mjs')).href}`, SOMA_2612: String(quando - Date.now()) }; delete e.KINEO_MONTADA_EM_MS; delete e.CI; return e }
  const monta = (quando) => { const r = spawnSync(process.execPath, [NEXT, 'build', pasta], { cwd: pasta, env: env(quando), encoding: 'utf8', timeout: 180_000 }); assert.equal(r.status, 0, 'next build: ' + (r.stdout + r.stderr).slice(-1500)) }
  /** As horas gravadas em tudo o que a montagem produziu, por lado. */
  const horas = () => { const r = { servidor: new Set(), navegador: new Set(), borda: new Set() }, anda = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) anda(p); else if (f.name.endsWith('.js')) { const t = fs.readFileSync(p, 'utf8'), lado = p.includes(`${path.sep}static${path.sep}`) ? 'navegador' : /middleware|edge/.test(p) ? 'borda' : 'servidor'; assert.ok(!t.includes('process.env.KINEO_MONTADA_EM_MS'), 'a hora ficou para o processo decidir: ' + f.name); for (const x of t.matchAll(/["'](179\d{10})["']/g)) r[lado].add(Number(x[1])) } } }; anda(path.join(pasta, '.next/server')); anda(path.join(pasta, '.next/static')); return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, [...v]])) }
  const abre = async (quando, f) => {
    const porta = 20_000 + Math.floor(Math.random() * 20_000), p = spawn(process.execPath, [NEXT, 'start', pasta, '-p', String(porta)], { cwd: pasta, env: env(quando), stdio: 'pipe' }); let saida = ''; p.stdout.on('data', (d) => { saida += d }); p.stderr.on('data', (d) => { saida += d })
    const pega = async (u) => { for (let i = 0; ; i++) { try { return await BUSCA(`http://127.0.0.1:${porta}${u}`) } catch (e) { if (i > 100 || p.exitCode !== null) throw new Error('o servidor não abriu: ' + saida.slice(-800)); await new Promise((r) => setTimeout(r, 200)) } } }
    try { return await f(pega) } finally { p.kill(); await new Promise((r) => (p.exitCode !== null || p.signalCode !== null ? r() : p.once('exit', r))) }
  }
  const fala = (quando) => abre(quando, async (pega) => {
    const html = await (await pega('/')).text(), pede = async (cr) => { const r = await pega('/caixa' + (cr ? '?cr=' + cr : '')); return { ...(await r.json()), borda: r.headers.get('x-conta') } }, r = [await pede(), await pede('filme'), await pede('segundo')]
    assert.ok(Math.abs(r[0].agora - quando) < 5 * MIN, 'o relógio do servidor está adiantado'); return { marca: /<html[^>]* data-credit-rule="([^"]*)"/.exec(html)?.[1] ?? null, pagina: /pagina=(?:<!-- -->)?(\w+)/.exec(html)[1], tela: /tela=(?:<!-- -->)?(\w+)/.exec(html)[1], chega: r[0].chega, vitrine: r[0].vitrine, caixa: r.map((x) => x.caixa), processo: r[0].processo }
  })
  const DE_ANTES = { marca: null, pagina: 'filme', tela: 'filme', chega: 'filme', vitrine: 'filme', caixa: ['filme', 'filme', 'filme'] }, NOVA = { marca: 'segundo', pagina: 'segundo', tela: 'segundo', chega: 'segundo', vitrine: 'segundo', caixa: [null, 'filme', 'segundo'] }
  const confere = async (nome, quando, certo) => { const { processo, ...r } = await fala(quando); assert.deepEqual(r, certo, nome); return processo }
  const umaSo = (nome, inicio) => { const h = horas(), todas = new Set([...h.servidor, ...h.navegador, ...h.borda]); assert.ok(h.servidor.length && h.navegador.length && h.borda.length, `${nome}: a hora está nos três lados ${JSON.stringify(h)}`); assert.equal(todas.size, 1, `${nome}: uma hora só ${JSON.stringify(h)}`); assert.ok(Math.abs([...todas][0] - inicio) < 4 * MIN, `${nome}: a hora é a desta montagem`); return [...todas][0] }
  try {
    monta(VIRADA - HORA); const primeira = umaSo('versão de antes', VIRADA - HORA)
    const p1 = await confere('a versão de antes, dez minutos depois da virada', VIRADA + 10 * MIN, DE_ANTES), p2 = await confere('num processo novo, três dias depois', VIRADA + 3 * DIA, DE_ANTES); assert.notEqual(p1, p2)
    if (troca) return
    // a publicação da virada, por cima do que a primeira guardou (o cache da montagem fica entre publicações)
    fs.cpSync(path.join(pasta, '.next'), path.join(pasta, 'antes'), { recursive: true, filter: (f) => !f.includes(`${path.sep}cache`) })
    monta(VIRADA + 2 * MIN); const segunda = umaSo('versão nova', VIRADA + 2 * MIN); assert.ok(segunda > primeira)
    await confere('a versão nova, na hora', VIRADA + 6 * MIN, NOVA); await confere('a versão nova, num processo novo', VIRADA + 47 * HORA, NOVA); await confere('a versão nova, depois das 48 horas', VIRADA + 49 * HORA, { ...NOVA, caixa: [null, null, 'segundo'] })
    // voltar para a versão de antes devolve tudo junto
    fs.renameSync(path.join(pasta, '.next'), path.join(pasta, 'nova')); fs.renameSync(path.join(pasta, 'antes'), path.join(pasta, '.next')); await confere('de volta à versão de antes', VIRADA + DIA, DE_ANTES)
    console.log(`   duas montagens e seis servidores: a hora ${primeira - VIRADA} e a ${segunda - VIRADA} ms da virada, uma por montagem, nos três lados`)
  } finally { fs.rmSync(pasta, { recursive: true, force: true }) }
}, [['a hora não é gravada no código', CONFIG, '  env: { KINEO_MONTADA_EM_MS: process.env.KINEO_MONTADA_EM_MS },\n', '']])

// ── roda ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
const qual = process.argv[2]
if (!qual) {
  for (const { nome } of partes) { const r = spawnSync(process.execPath, ['--max-old-space-size=1200', fileURLToPath(import.meta.url), nome], { stdio: 'inherit' }); if (r.status !== 0) process.exit(r.status ?? 1) }
  process.exit(0)
}
const p = partes.find((x) => x.nome === qual); assert.ok(p, 'parte desconhecida: ' + qual)
await p.exame()
let vivas = 0
const contraprovas = qual === 'montagem' && process.env.CI !== 'true' ? [] : p.contraprovas
for (const troca of contraprovas) {
  try { await p.exame(troca); vivas++; console.log('CONTRAPROVA VIVA: ' + troca[0]) } catch (e) { if (/sem âncora única/.test(e.message)) throw e; if (process.env.VER_CONTRAPROVAS) console.log(`· ${troca[0]} → ${e.message.replace(/\s+/g, ' ').slice(0, 170)}`) }
}
assert.equal(vivas, 0, `${vivas} contraprova(s) sem acusar`)
console.log(`virada ${qual}: tudo certo, ${contraprovas.length} contraprovas acusadas`)
