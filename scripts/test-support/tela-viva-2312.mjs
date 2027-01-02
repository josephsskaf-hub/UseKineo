import { dynamicSources } from './dynamic-offline.mjs'
// ROTEIRO-LONGO-2312 — componentes reais, sem navegador e sem rede: hooks emulados com estado e efeitos vivos; roteador, eventos e armazenamento só anotam.
import { loader } from './recreate-loader-2912.mjs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')

/** Uma aba com efeitos de verdade: rodam quando as dependências mudam e a tela redesenha até parar. `elemento(tipo)` = o nó de mentira que o `ref` de uma tag recebe; como no React, é o mesmo enquanto ela está
 *  na tela e vira null quando ela sai. Sem ele os refs ficam vazios. `soQuandoMuda` = como no React, a tela só redesenha depois de uma mudança de estado: o que mudou só num ref não aparece sozinho.
 *  `aoDesenhar()` = chamado a cada desenho: vê também o que ficou na tela só por um instante. `comoNoNavegador` = a peça que sai da tela limpa os relógios dela e esquece o estado, o que é memorizado só muda com as dependências, a peça que volta com outra `key` é outra peça, e o campo de texto tem o valor que a tela mostra. */
export function abrir({ saldo = 200, local = new Map(), credito = null, conta = () => 'conta-de-teste', fontes = {}, caminho = '/create/film', banco = null, campo = null, sessao = new Map(), elemento = null, soQuandoMuda = false, aoDesenhar = () => {}, comoNoNavegador = false } = {}) {
  const log = { pushes: [], events: [], sessao, local }, estados = new Map(), deps = new Map(), saidas = new Map()
  let cur = 'raiz', idx = 0, fila = [], mudou = false, raiz = null, arvore = null, vivos = new Set()
  const chave = () => { const k = cur + '#' + idx++; vivos.add(k); return k }
  const limpa = k => { const fim = saidas.get(k); saidas.delete(k); fim?.() }
  const efeito = (f, d) => { const k = chave(), antes = deps.get(k); if (!antes || !d || d.length !== antes.length || d.some((v, i) => !Object.is(v, antes[i]))) { deps.set(k, d ?? []); fila.push(() => { if (comoNoNavegador) limpa(k); const fim = f(); if (typeof fim === 'function') saidas.set(k, fim) }) } }
  const guardado = (init) => { const k = chave(); if (!estados.has(k)) estados.set(k, typeof init === 'function' ? init() : init); return k }
  const lembra = (f, d) => { const k = chave(), antes = estados.get(k); if (!comoNoNavegador) return f(); if (antes && d && antes.d?.length === d.length && d.every((v, i) => Object.is(v, antes.d[i]))) return antes.v; const v = f(); estados.set(k, { d, v }); return v }
  const react = { ...React, useEffect: efeito, useLayoutEffect: efeito, useId: chave, useMemo: lembra, useCallback: (f, d) => lembra(() => f, d), useContext: c => c._currentValue,
    useRef: v => { const k = chave(); if (!estados.has(k)) estados.set(k, { current: v }); return estados.get(k) },
    useState: init => { const k = guardado(init); return [estados.get(k), v => { const novo = typeof v === 'function' ? v(estados.get(k)) : v; if (!Object.is(novo, estados.get(k))) { estados.set(k, novo); mudou = true } }] } }
  const caixa = m => ({ getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) })
  const g = globalThis
  g.sessionStorage = caixa(log.sessao); g.localStorage = caixa(log.local)
  g.history = { state: null, replaceState() {}, pushState(state) { this.state = state }, back() { this.state = null } }
  g.document = { cookie: 'sb-x-auth-token=1', body: { prepend() {} }, createElement: () => ({ remove() {} }), activeElement: null, querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, removeEventListener() {} }
  g.window = { dispatchEvent() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), requestAnimationFrame: f => f(), addEventListener() {}, removeEventListener() {}, location: { search: '', pathname: '/create/film', hash: '', assign: u => { log.pushes.push(u) } }, history: g.history, sessionStorage: g.sessionStorage, localStorage: g.localStorage }
  g.IntersectionObserver = class { observe() {} disconnect() {} }
  g.fetch = async url => ({ ok: String(url) === '/api/credits', status: 200, json: async () => credito ?? ({ credits: saldo, balance: saldo, plan: 'pro', hasPaid: true, has_paid: true }) })
  const analytics = { trackEvent: async (n, m) => { log.events.push([n, m]); return true }, trackClosedEvent: async () => 'stored', rememberSignupCampaign() {}, publicEditorSignup: (p, d) => '/signup?' + new URLSearchParams({ redirect: p + '?' + d }) }
  const m = loader({ react, 'react-dom': { createPortal: no => no, flushSync: fn => fn() }, '@/lib/analytics': analytics, '@/components/AccountActorContext': { useAccountActor: () => conta() },
    'next/link': { __esModule: true, default: ({ href, children }) => React.createElement('a', { href }, children) },
    'next/navigation': { useRouter: () => ({ push: u => log.pushes.push(u), replace: u => log.pushes.push(u), prefetch() {} }), usePathname: () => caminho, useSearchParams: () => new URLSearchParams() },
    '@/lib/supabase/client': { createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) }, channel: () => ({ on() { return this }, subscribe() { return this } }), removeChannel() {}, ...(banco ? { from: banco } : {}) }) },
    '@/components/SiteSettingsMenu': { __esModule: true, default: () => null } }, dynamicSources(fontes, ['components/fluxoA/DepoisDoToque.tsx', 'components/billing/RecargaSobDemanda.tsx', 'components/pricing/ExtrasDosPlanos.tsx']))
  // `campo`: a caixa de verdade, com o que a pessoa digitou antes de a página acordar. Como no React, o primeiro desenho não mexe nela e os seguintes impõem o valor do estado.
  let campoLigado = false, presos = new Map(), neste = new Map()
  const expandir = (no, p) => {
    if (campo && no?.type === 'textarea' && no.ref) { no.ref.current = campo; if (campoLigado) campo.value = no.props.value; campoLigado = true }
    if (elemento && typeof no?.type === 'string' && no.ref && typeof no.ref === 'object') { const antes = presos.get(p), el = antes?.el ?? elemento(no.type); no.ref.current = el; if (comoNoNavegador && no.props.value !== undefined) el.value = no.props.value; neste.set(p, { el, ref: no.ref }) }
    if (no == null || typeof no !== 'object') return no
    if (Array.isArray(no)) return no.map((n, i) => expandir(n, p + '.' + (n?.key ?? i)))
    if (typeof no.type === 'function') { const s = [cur, idx]; cur = p + '/' + no.type.name + (comoNoNavegador && no.key != null ? '~' + no.key : ''); idx = 0; const fora = no.type(no.props), aqui = cur; [cur, idx] = s; return expandir(fora, aqui) }
    return { type: no.type, props: { ...no.props, children: expandir(no.props?.children, p + '>' + String(no.type?.toString?.() ?? 'f')) } }
  }
  const desenhar = () => { for (let i = 0; i < 40; i++) { mudou = false; fila = []; neste = new Map(); vivos = new Set(); arvore = expandir(raiz, 'raiz'); if (comoNoNavegador) { for (const k of [...saidas.keys()]) if (!vivos.has(k)) limpa(k); for (const m of [deps, estados]) for (const k of [...m.keys()]) if (!vivos.has(k)) m.delete(k) } for (const [k, v] of presos) if (!neste.has(k) && v.ref.current === v.el) v.ref.current = null; presos = neste; aoDesenhar(); for (const f of fila) f(); if (!mudou) return } throw new Error('a tela não para de redesenhar') }
  const achar = (pred, no, fora) => { if (Array.isArray(no)) no.forEach(n => achar(pred, n, fora)); else if (no && typeof no === 'object') { if (typeof no.type === 'string' && pred(no.props, no.type)) fora.push(no); achar(pred, no.props?.children ?? null, fora) } return fora }
  const todos = pred => achar(pred, arvore, [])
  const assentar = async () => { for (let i = 0; i < 12; i++) await new Promise(r => setImmediate(r)); if (mudou || !soQuandoMuda) desenhar() }
  const um = (pred, nome) => { const h = todos(pred); if (h.length !== 1) throw new Error(`${nome}: ${h.length} elementos`); return h[0] }
  const escrito = no => no == null || typeof no === 'boolean' ? '' : Array.isArray(no) ? no.map(escrito).join('') : typeof no === 'object' ? escrito(no.props?.children) : String(no)
  return { m, log, achar: todos, um, texto: no => escrito(no), assentar,
    async montar(el) { raiz = el; desenhar(); await assentar() },
    /** A pessoa saiu da tela: cada efeito faz a limpeza que deixou combinada, e não sobra nada desenhado. */
    async desmontar() { for (const fim of saidas.values()) fim(); saidas.clear(); raiz = null; desenhar(); await assentar() },
    async clicar(pred, nome) { um(pred, nome).props.onClick({ preventDefault() {}, currentTarget: { focus() {} }, target: {} }); await assentar() },
    async escrever(pred, v, nome) { um(pred, nome).props.onChange({ target: { value: v, checked: v } }); await assentar() } }
}
