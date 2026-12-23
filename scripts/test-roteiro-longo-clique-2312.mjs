// ROTEIRO-LONGO-2312 — a prova do clique, na tela REAL do Film (StudioNaMoldura → StudioSimples → aviso), sem navegador e sem rede:
// texto próprio com 79 a 88 s de fala e 60 s escolhidos. Generate mostra o aviso; UM clique e o pedido sai com a parte 1, 60 s, palavra por
// palavra, e passa na mesma conta de recusa do servidor. O resto do texto fica guardado e abre na caixa vazia.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const React = require('react')
let ok = 0; const falhas = []
const checa = (n, c) => { if (c) ok++; else falhas.push(n) }
const nu = t => t.replace(/\s+/g, ' ').trim()

/** Uma aba com efeitos de verdade: rodam quando as dependências mudam e a tela redesenha até parar. */
function abrir({ saldo = 200, local = new Map() } = {}) {
  const log = { pushes: [], events: [], sessao: new Map(), local }, estados = new Map(), deps = new Map()
  let cur = 'raiz', idx = 0, fila = [], mudou = false, raiz = null, arvore = null
  const chave = () => cur + '#' + idx++
  const efeito = (f, d) => { const k = chave(), antes = deps.get(k); if (!antes || !d || d.length !== antes.length || d.some((v, i) => !Object.is(v, antes[i]))) { deps.set(k, d ?? []); fila.push(f) } }
  const guardado = (init) => { const k = chave(); if (!estados.has(k)) estados.set(k, typeof init === 'function' ? init() : init); return k }
  const react = { ...React, useEffect: efeito, useLayoutEffect: efeito, useId: chave, useMemo: f => (chave(), f()), useCallback: f => (chave(), f), useContext: c => c._currentValue,
    useRef: v => { const k = chave(); if (!estados.has(k)) estados.set(k, { current: v }); return estados.get(k) },
    useState: init => { const k = guardado(init); return [estados.get(k), v => { const novo = typeof v === 'function' ? v(estados.get(k)) : v; if (!Object.is(novo, estados.get(k))) { estados.set(k, novo); mudou = true } }] } }
  const caixa = m => ({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) })
  const g = globalThis
  g.sessionStorage = caixa(log.sessao); g.localStorage = caixa(log.local)
  g.document = { cookie: 'sb-x-auth-token=1', body: {}, activeElement: null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, removeEventListener() {} }
  g.window = { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), requestAnimationFrame: f => f(), addEventListener() {}, removeEventListener() {}, location: { search: '', pathname: '/create/film' }, sessionStorage: g.sessionStorage, localStorage: g.localStorage }
  g.IntersectionObserver = class { observe() {} disconnect() {} }
  g.fetch = async url => ({ ok: String(url) === '/api/credits', status: 200, json: async () => ({ credits: saldo, balance: saldo, plan: 'pro', hasPaid: true, has_paid: true }) })
  const analytics = { trackEvent: async (n, m) => { log.events.push([n, m]); return true }, trackClosedEvent: async () => 'stored' }
  const m = loader({ react, 'react-dom': { createPortal: no => no }, '@/lib/analytics': analytics, '@/components/AccountActorContext': { useAccountActor: () => 'conta-de-teste' },
    'next/link': { __esModule: true, default: ({ href, children }) => React.createElement('a', { href }, children) },
    'next/navigation': { useRouter: () => ({ push: u => log.pushes.push(u), replace: u => log.pushes.push(u), prefetch() {} }), usePathname: () => '/create/film', useSearchParams: () => new URLSearchParams() },
    '@/lib/supabase/client': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) }, channel: () => ({ on() { return this }, subscribe() { return this } }), removeChannel() {} }) },
    '@/components/SiteSettingsMenu': { __esModule: true, default: () => null } })
  const expandir = (no, p) => {
    if (no == null || typeof no !== 'object') return no
    if (Array.isArray(no)) return no.map((n, i) => expandir(n, p + '.' + (n?.key ?? i)))
    if (typeof no.type === 'function') { const s = [cur, idx]; cur = p + '/' + no.type.name; idx = 0; const fora = no.type(no.props), aqui = cur; [cur, idx] = s; return expandir(fora, aqui) }
    return { type: no.type, props: { ...no.props, children: expandir(no.props?.children, p + '>' + String(no.type?.toString?.() ?? 'f')) } }
  }
  const desenhar = () => { for (let i = 0; i < 40; i++) { mudou = false; fila = []; arvore = expandir(raiz, 'raiz'); for (const f of fila) f(); if (!mudou) return } throw new Error('a tela não para de redesenhar') }
  const achar = (pred, no, fora) => { if (Array.isArray(no)) no.forEach(n => achar(pred, n, fora)); else if (no && typeof no === 'object') { if (typeof no.type === 'string' && pred(no.props, no.type)) fora.push(no); achar(pred, no.props?.children ?? null, fora) } return fora }
  const todos = pred => achar(pred, arvore, [])
  const assentar = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); desenhar() }
  const um = (pred, nome) => { const h = todos(pred); if (h.length !== 1) throw new Error(`${nome}: ${h.length} elementos`); return h[0] }
  const escrito = no => no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(escrito).join('') : typeof no === 'object' ? escrito(no.props?.children) : String(no)
  return { m, log, achar: todos, um, texto: no => escrito(no), assentar,
    async montar(el) { raiz = el; desenhar(); await assentar() },
    async clicar(pred, nome) { um(pred, nome).props.onClick({ preventDefault() {}, currentTarget: { focus() {} }, target: {} }); await assentar() },
    async escrever(pred, v, nome) { um(pred, nome).props.onChange({ target: { value: v, checked: v } }); await assentar() } }
}
const film = async (opts) => {
  const t = abrir(opts)
  await t.montar(React.createElement(t.m('components/create/StudioNaMoldura').default, { showRecreate: true, caixaNova: true, fluxoA: true, entry: t.m('lib/create/publicEditor').filmEntry({}, false, true), motor: 'seedance', campanha: 'create_film' }))
  return t
}
/** Os toques de quem escreve no Film: Idea → Script → Narration → "word for word". */
const escreverProprio = async (t, texto) => {
  await t.escrever(ideia, texto, 'ideia')
  await t.clicar(p => p['data-testid'] === 'fluxo-ideia-segue', 'seguir para o roteiro')
  await t.clicar(p => p['data-cx-chip'] === 'narracao', 'Narration')
  await t.escrever(p => p.type === 'checkbox', true, 'palavra por palavra')
}
const ideia = p => p.id === 'cx-ideia', gerar = p => p['data-testid'] === 'studio-simple-generate', seguir = p => p['data-roteiro-longo-seguir'] !== undefined, encurtar = p => p['data-roteiro-longo-encurtar'] !== undefined

for (const alvo of [79, 84, 88]) {
  const t = await film()
  const CV = t.m('lib/contadorVoz'), DFS = t.m('lib/durationFollowsScript')
  const fala = (x, d = 60) => CV.falaNaReguaDaTela(x, CV.reguaDoServidorNaTela({ engine: 'seedance', script: x, language: 'en', seconds: d }))
  let texto = ''
  for (let i = 1; fala(texto || 'a') < alvo; i++) texto += (texto ? ' ' : '') + (i % 2 ? `The old keeper number ${i} walked down to the shore.` : `He waited for boat ${i}.`)
  await escreverProprio(t, texto)
  await t.clicar(gerar, 'Generate')
  const custo = t.m('lib/credits/engineCost').creditCostForDuration('cinematic_ai', true, 60)
  checa(`${alvo} s: Generate mostra o aviso e não navega`, t.achar(p => p['data-roteiro-longo'] === 'divide').length === 1 && t.log.pushes.length === 0)
  checa(`${alvo} s: o aviso nunca aconselha 90 s (só pode aparecer como tempo de leitura)`, !/\b90\b/.test(t.texto(t.um(p => p['data-roteiro-longo'] !== undefined, 'aviso')).replace(/about \d+ s to read aloud/, '')))
  checa(`${alvo} s: o botão mostra os créditos do código`, t.texto(t.um(seguir, 'seguir')).includes(`${custo} credits`))
  await t.clicar(seguir, 'seguir')
  const u = new URL(t.log.pushes[0] ?? '/nada', 'https://x.test'), parte1 = u.searchParams.get('prompt') ?? ''
  checa(`${alvo} s: UM clique e o filme segue, uma vez`, t.log.pushes.length === 1 && u.pathname === '/studio/create' && u.searchParams.get('autoanalyze') === '1' && u.searchParams.get('studio') === '1')
  checa(`${alvo} s: 60 s, palavra por palavra`, u.searchParams.get('duration') === '60' && u.searchParams.get('script_mode') === 'verbatim')
  checa(`${alvo} s: o começo do texto da pessoa, até um fim de frase`, parte1.length > 200 && texto.startsWith(parte1) && parte1.endsWith('.'))
  checa(`${alvo} s: a parte 1 passa na recusa do servidor; o texto inteiro não passaria`, DFS.recusaPorFalaMaior1112({ speechSeconds: fala(parte1), requestedSeconds: 60, duracoes: [15, 30, 35, 45, 60, 90] }) === null && DFS.recusaPorFalaMaior1112({ speechSeconds: fala(texto), requestedSeconds: 60, duracoes: [15, 30, 35, 45, 60, 90] }) !== null)
  checa(`${alvo} s: o disparo automático recebe o mesmo texto`, JSON.parse(t.log.sessao.get('kineo:studio:go:v1') ?? '{}').prompt === parte1)
  const depois = await film({ local: t.log.local }), resto = depois.um(ideia, 'ideia').props.value
  checa(`${alvo} s: a parte 2 abre na caixa vazia, sem perder nada`, nu(parte1 + ' ' + resto) === nu(texto))
  const e = await film()
  await escreverProprio(e, texto)
  await e.clicar(gerar, 'Generate'); await e.clicar(encurtar, 'encurtar')
  checa(`${alvo} s: encurtar à mão devolve o texto inteiro e não navega`, e.um(ideia, 'ideia').props.value === texto && e.log.pushes.length === 0 && !e.achar(p => p['data-roteiro-longo'] !== undefined).length)
}
console.log(`test-roteiro-longo-clique-2312: ${ok} ok, ${falhas.length} falhas`)
for (const f of falhas) console.log('  ✗ ' + f)
process.exit(falhas.length ? 1 : 0)
