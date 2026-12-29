#!/usr/bin/env node
// KINEO-CLIP-RECREATE-JUNTOS-1511 — guardião da tela que junta a aba Clip e a aba Recreate (dono 15/11: "juntar a aba de Clips com a aba de Recreate,
// porque no fundo é a mesma coisa… manter o fluxo na lateral, os vídeos que dá para recriar EMBAIXO e o modelo escolhido rodando à DIREITA").
//   A · interruptor CLIP_RECREATE_JUNTOS_RELEASE nasce 'internal' (só a allowlist exata da casa; visitante nunca); quem o tem perde a aba Recreate em
//       toda barra (ela É a aba Clip) e quem não o tem segue com a régua de sempre (recreateVisible).
//   B · quem não está no interruptor vê as telas de hoje: as rotas só desviam com a régua; o RecreateClient sem `moldura` dá o MESMO HTML da main de
//       antes (BASE); o ClipsClient é byte a byte o da BASE; a tela única recebe as MESMAS props do RecreateClient de sempre (comparadas uma a uma).
//   C · os pedidos são os mesmos: o RecreateClient real (hooks emulados, rede/armazenamento como dublês que só anotam) manda ao /api/avatar/upload e ao
//       /api/recreate exatamente os mesmos bytes (URL, método, cabeçalhos, corpo) com e sem `moldura`, para a mesma escolha e a mesma foto; voltar ao
//       Clip não manda nada; e a tela única passa ao ClipsClient as MESMAS props da aba Clip de hoje.
//   D · a tela: abas Film · Clip · Cartoon · Ads (Clip ativa, sem Recreate); sem modelo, a caixa do Clips à esquerda, o 1º modelo público tocando à
//       direita e a grade dos modelos embaixo (antes dos efeitos do Clips); com modelo, o painel do Recreate; tocar só ESCOLHE; nenhum preço fora dos
//       botões; a receita dos moldes da casa fora do JS da tela; a prévia /dev é 404 em produção.
//   M · mutantes: cada um tem de reprovar pelo menos um caso.
// Offline: módulos reais transpilados, sem rede, sem banco, sem fornecedor. Rodar: node scripts/test-clip-recreate-juntos-1511.mjs
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { isDeepStrictEqual } from 'node:util'
import path from 'node:path'
import vm from 'node:vm'
import { comTelaRecreate1611 } from './tela-recreate-1611-trocas.mjs' // KINEO-TELA-RECREATE-1611
import { comMenuConfig1811 } from './menu-config-1811-trocas.mjs' // KINEO-MENU-CONFIG-1811
import { comVarreduraRecreate1911 } from './varredura-1911-trocas.mjs'
import { comClipsVisivel1711 } from './clips-visivel-1711-trocas.mjs'
import { comClipsProporcao1811 } from './clips-proporcao-1811-trocas.mjs'
import { comAjustesClips2311 } from './clips-ajustes-2311-trocas.mjs'


const require = createRequire(import.meta.url)
const { loader, read, ROOT } = require('../docs/recreate-0911/test-recreate.cjs')
const ts = require(path.join(ROOT, 'node_modules/typescript'))
const React = require(path.join(ROOT, 'node_modules/react'))
const jsx = require(path.join(ROOT, 'node_modules/react/jsx-runtime'))
const { renderToStaticMarkup } = require(path.join(ROOT, 'node_modules/react-dom/server'))
const BASE = '11daf2720' // origin/main antes desta obra (15/11)
// KINEO-ABRE-TUDO-1511 — a ÚNICA diferença permitida no ClipsClient: o filtro opcional semRepetir (cada efeito uma vez só na tela única). Cada troca tem de achar o alvo.
const SEM_REPETIR = [
  ['export default function ClipsClient({ measurementActor = null, moldura, rotuloDosAjustes }: { measurementActor?: string | null; moldura?: (p: PartesDoClipe) => ReactNode;', 'export default function ClipsClient({ measurementActor = null, moldura, rotuloDosAjustes, semRepetir }: { measurementActor?: string | null; moldura?: (p: PartesDoClipe) => ReactNode; /** KINEO-CLIP-RECREATE-JUNTOS-1511 — títulos (minúsculos) que a tela única já mostra na grade de modelos: o efeito igual não se repete nas fileiras do Clips. Sem ele, nada some. */ semRepetir?: ReadonlySet<string>;'],
  ['            {trendRowEffects(efeitosDaVitrine, CLIP_TRENDS.filter((tr) => trendTarget(tr, engines)).length).map((fx) => (', '            {trendRowEffects(efeitosDaVitrine, CLIP_TRENDS.filter((tr) => trendTarget(tr, engines)).length).filter((fx) => !semRepetir?.has(fx.title.trim().toLowerCase())).map((fx) => ( // KINEO-CLIP-RECREATE-JUNTOS-1511 — sem repetir o modelo da grade'],
  ['            {efeitosDaVitrine.map((fx) => ( // KINEO-CLIPS-TELA-0511', '            {efeitosDaVitrine.filter((fx) => !semRepetir?.has(fx.title.trim().toLowerCase())).map((fx) => ( // KINEO-CLIP-RECREATE-JUNTOS-1511 sem repetir · KINEO-CLIPS-TELA-0511'],
]
const comSemRepetir = s => SEM_REPETIR.reduce((t, [de, para]) => { if (t.split(de).length !== 2) throw new Error('SEM_REPETIR sem alvo único: ' + de.slice(0, 60)); return t.replace(de, para) }, s)
const baseSrc = p => execFileSync('git', ['show', `${BASE}:${p}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 })
const lf = s => s.replace(/\r\n/g, '\n')
const src = (o, p) => lf(o[p] ?? read(p))
const HOUSE = 'josephsskaf@gmail.com', CUSTOMER = 'customer@example.org'
const RC = 'app/recreate/RecreateClient.tsx', CLIPS = 'app/(dashboard)/clips/ClipsClient.tsx', JUNTOS = 'components/create/ClipRecreateJuntos.tsx'
const FLOW = 'app/recreate/RecreateFlowPage.tsx', CREATE = 'app/create/[tab]/page.tsx'
const dashboardHeader = '<CreateMolduraTopo showRecreate={navigation.showRecreate} showClip={navigation.showClip} surface={superficieDaMoldura(pathname)} active={abaDaMoldura(pathname)} signedIn={isLoggedIn} path={pathname} />'
const link = { __esModule: true, default: ({ href, children, prefetch, ...rest }) => React.createElement('a', { ...rest, href }, children) }
const stubs = { 'next/link': link, '@/lib/analytics': { trackClosedEvent: async () => 'stored', trackEvent: async () => true }, 'next/navigation': { useRouter: () => ({ push() {}, replace() {} }), useSearchParams: () => new URLSearchParams(), usePathname: () => '/create/clip' } }
// Um carregador por mundo (o mesmo `o`): os módulos são sem estado; cada mutante é outro objeto e ganha o seu. Só por tempo (a bateria corta em 420 s).
const mundos = new WeakMap()
const L = (o, extra = {}) => { if (Object.keys(extra).length) return loader({ ...stubs, ...extra }, o); let l = mundos.get(o); if (!l) { l = loader(stubs, o); mundos.set(o, l) } return l }
const transpilados = new Map()
const nodes = (node, p, out = []) => { if (Array.isArray(node)) { node.forEach(n => nodes(n, p, out)); return out } if (!node || typeof node !== 'object') return out; if (p(node)) out.push(node); return nodes(node.props?.children, p, out) }
const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : node == null || typeof node === 'boolean' ? '' : String(node)

// ─── A. Interruptor ──────────────────────────────────────────────────────────────────────────────────────────────────
async function casosA(o) {
  const j = L(o)('lib/create/clipRecreateJuntos'), rel = L(o)('lib/create/release'), acc = L(o)('lib/recreate/access'), clip = L(o)('lib/create/clipNaMoldura'), create = L(o)('lib/create/access')
  const dashboard = src(o, 'app/(dashboard)/DashboardShell.tsx')
  const dashboardHook = src(o, 'lib/create/useCreateNavigationVisibility.ts')
  const visibilityRoute = src(o, 'app/api/account/create-visibility/route.ts')
  const adsWorkspace = src(o, 'app/(dashboard)/ads/v2/AdsV2Workspace.tsx')
  const v = (e, r) => j.clipRecreateJuntosVisivel(e, r)
  const ambasHoje = e => clip.clipNaMolduraVisivel(e) && acc.recreateVisible(e)
  const hookState = []
  let hookCursor = 0
  const hookReact = {
    useState(initial) {
      const i = hookCursor++
      if (!(i in hookState)) hookState[i] = typeof initial === 'function' ? initial() : initial
      return [hookState[i], next => { hookState[i] = typeof next === 'function' ? next(hookState[i]) : next }]
    },
    useEffect(effect) { effect() },
  }
  const hookLoader = L(o, {
    react: hookReact,
    './release': { CREATE_SHELL_RELEASE: 'public', CLIP_RECREATE_JUNTOS_RELEASE: 'internal' },
    '@/lib/auth/readServerVisibility': { readServerVisibility: async () => ({ showClip: false, showRecreate: true }) },
  })
  const navigationHook = hookLoader('lib/create/useCreateNavigationVisibility')
  const readHookFlags = async () => {
    hookCursor = 0
    navigationHook.useCreateNavigationVisibility(CUSTOMER)
    await Promise.resolve()
    await Promise.resolve()
    hookCursor = 0
    return navigationHook.useCreateNavigationVisibility(CUSTOMER)
  }
  const libraryUsesSameRule =
    dashboard.includes('useCreateNavigationVisibility(userEmail)') &&
    dashboard.includes(dashboardHeader) &&
    dashboardHook.includes("readServerVisibility('/api/account/create-visibility')") &&
    visibilityRoute.includes('abaRecreateVisivel(user?.email)')
  const adsUsesSameRule = adsWorkspace.includes('showRecreate: abaRecreateVisivel(user?.email)') && adsWorkspace.includes('{...navigation}')
  const privateHookFlags = await readHookFlags()
  return [
    ["A1 interruptor aberto ao público em 15/11 (dono: \"pode liberar tudo para as pessoas\"); VOLTA = 'internal'", rel.CLIP_RECREATE_JUNTOS_RELEASE === 'public'],
    ['A2 padrão (público desde 15/11): a casa vê; a conta de fora vê se já abre /create/clip e /recreate; visitante nunca; de volta a "internal", a conta de fora não', v(HOUSE) === true && v(CUSTOMER) === ambasHoje(CUSTOMER) && v(null) === false && v(undefined) === false && v('') === false && v(CUSTOMER, 'internal') === false && v(HOUSE, 'internal') === true],
    ["A3 'internal' é a allowlist EXATA (e-mail parecido não passa)", v('josephsskaf@gmail.com.evil.org', 'internal') === false && v('test-hacker@example.org', 'internal') === false],
    ["A4 'off': ninguém; 'public': só quem já abre /create/clip e /recreate; visitante nunca", [HOUSE, CUSTOMER, null].every(e => v(e, 'off') === false) && v(CUSTOMER, 'public') === ambasHoje(CUSTOMER) && v(null, 'public') === false],
    ['A5 a aba Recreate some só para quem tem a tela única; os outros: recreateVisible', j.abaRecreateVisivel(HOUSE) === false && j.abaRecreateVisivel(CUSTOMER) === (acc.recreateVisible(CUSTOMER) && !v(CUSTOMER)) && j.abaRecreateVisivel(CUSTOMER, 'internal') === acc.recreateVisible(CUSTOMER) && j.abaRecreateVisivel(HOUSE, 'off') === acc.recreateVisible(HOUSE)],
    ['A6 /create/<aba>: a casa recebe a barra sem Recreate; a conta de fora, a de sempre', ['film', 'cartoon', 'ads'].every(t => create.createShellDecision(t, { email: HOUSE }).showRecreate === false && create.createShellDecision(t, { email: CUSTOMER }).showRecreate === j.abaRecreateVisivel(CUSTOMER))],
    ['A7 Library e Ads: a MESMA régua da barra (Library lê showClip e showRecreate independentes)', libraryUsesSameRule && adsUsesSameRule && src(o, CREATE).includes('showRecreate={abaRecreateVisivel(quem.email)') && privateHookFlags.showClip === false && privateHookFlags.showRecreate === true],
  ]
}

function trocaUnica(source, before, after) {
  if (source.split(before).length !== 2) throw new Error('Mudança esperada sem alvo único: ' + before)
  return source.replace(before, () => after)
}
const historicoRC = comVarreduraRecreate1911(comMenuConfig1811(comTelaRecreate1611(lf(baseSrc(RC)))))
const abaRecreateAnterior = '<CreateTabs active="recreate" {...(currentFlow ? { recreateHref: flowBasePath } : {})} />'
const abaRecreateAtual = '<CreateTabs active="recreate" {...(currentFlow ? { recreateHref: flowBasePath } : {})} signedIn={signedIn} />'
const baseComLibrary = trocaUnica(historicoRC, abaRecreateAnterior, abaRecreateAtual)
const BASE_RC = { [RC]: trocaUnica(baseComLibrary, '{createTabs ? <CreateNavConta />', '{createTabs && signedIn ? <CreateNavConta />') }
const clipAntes = '<CreateTabs active="clip" showRecreate={showRecreate} showClip />'
const clipDepois = '<CreateTabs active="clip" showRecreate={showRecreate} showClip signedIn />'
const clipNaMolduraEsperado = trocaUnica(lf(baseSrc('components/create/ClipNaMoldura.tsx')), clipAntes, clipDepois)
// ─── B. Quem não está no interruptor: as telas de hoje ───────────────────────────────────────────────────────────────
/** Atributos de um JSX (<Tag … />) e as chaves de um objeto literal `const <nome>… = { … }`, como texto normalizado. */
function atributosDoJsx(code, tag) {
  const sf = ts.createSourceFile('x.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let out = null
  const visit = n => { if (!out && ts.isJsxSelfClosingElement(n) && n.tagName.getText(sf) === tag) out = Object.fromEntries(n.attributes.properties.filter(ts.isJsxAttribute).map(a => [a.name.getText(sf), a.initializer ? (ts.isJsxExpression(a.initializer) ? a.initializer.expression.getText(sf) : a.initializer.getText(sf)) : 'true'])); ts.forEachChild(n, visit) }
  visit(sf); return out
}
function objetoLiteral(code, nome) {
  const sf = ts.createSourceFile('x.tsx', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let out = null
  const visit = n => { if (!out && ts.isVariableDeclaration(n) && n.name.getText(sf) === nome && n.initializer && ts.isObjectLiteralExpression(n.initializer)) out = Object.fromEntries(n.initializer.properties.map(p => ts.isShorthandPropertyAssignment(p) ? [p.name.getText(sf), p.name.getText(sf)] : [p.name.getText(sf), p.initializer.getText(sf)])); ts.forEachChild(n, visit) }
  visit(sf); return out
}
function ssrRecreate(o, props) {
  // O render de servidor (efeitos não rodam): o HTML que a pessoa recebe.
  const C = L(o)('app/recreate/RecreateClient').default
  return renderToStaticMarkup(React.createElement(C, props))
}
async function clipPage(o, user, searchParams) {
  const load = L(o, {
    '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
    'next/navigation': { redirect: path => { throw Object.assign(new Error('redirect'), { path }) } },
    '@/app/recreate/RecreateFlowPage': { __esModule: true, default: props => ({ joined: true, ...props }) },
    './Editores': Object.fromEntries(['CreateShell', 'StudioNaMoldura', 'KidsCartoonNaCaixa', 'KidsVendaPanel', 'PessoaFalandoPainel', 'ClipNaMoldura'].map(k => [k, () => null])),
    ...Object.fromEntries(['@/components/create/CreateShell', '@/components/create/StudioNaMoldura', '@/components/kidsCartoon/KidsCartoonTemplate', '@/components/kidsCartoon/KidsVendaPanel', '@/app/(dashboard)/ads/v2/AdsV2Workspace', '@/components/ads/PessoaFalandoPainel', './AbaComChegada', '@/components/StudioIdeaArrival', '@/components/create/ClipNaMoldura'].map(p => [p, { __esModule: true, default: () => null }])),
  })
  try { return await load('app/create/[tab]/page').default({ params: { tab: 'clip' }, searchParams }) }
  catch (error) { if (error.message === 'redirect') return { redirect: error.path }; throw error }
}
async function publicRoutes(o) {
  const grants = 'lib/create/release.ts'
  const together = src(o, grants).replace("CLIP_RECREATE_JUNTOS_RELEASE: InternalRelease = 'public'", "CLIP_RECREATE_JUNTOS_RELEASE: InternalRelease = 'internal'")
  const pub = 'lib/create/publicEditorRelease.ts'
  const publicOff = { ...o, [pub]: src(o, pub).replace('PUBLIC_CREATE_EDITORS = true', 'PUBLIC_CREATE_EDITORS = false') }
  const session = email => email ? { id: 'account-fixture', email } : null
  async function flowTarget(overrides, email, basePath = '/recreate') {
    const load = L(overrides, {
      '@/lib/recreate/server': { recreateSession: async () => ({ user: session(email) }) },
      './EditoresDoClip': { ClipTemplateWorkspace: function Workspace() {}, ClipRecreateJuntos: function Together() {}, RecreateClient: function Catalog() {} },
      '@/components/create/ClipTemplateWorkspace': { __esModule: true, default: function Workspace() {} },
      '@/components/create/ClipRecreateJuntos': { __esModule: true, default: function Together() {} },
      './RecreateClient': { __esModule: true, default: function Catalog() {} },
    })
    const el = await load('app/recreate/RecreateFlowPage').default({ basePath })
    return el.type.name
  }
  const query = { prompt: 'A snowy garden', utm_source: 'chatgpt' }
  const guest = await clipPage(o, null, query), signed = await clipPage(o, session(CUSTOMER), query)
  const closed = await clipPage(publicOff, null, query)
  const effect = L(o)('lib/recreate/formats').RECREATE_FORMATS.find(f => f.id.startsWith('effect-') && L(o)('lib/recreate/entry').publicRecreatePath(f.id))
  if (!effect) throw Error('missing public effect fixture')
  const tags = { utm_source: 'chatgpt', utm_content: 'night clip', intent_campaign: 'footer_test' }
  const effectPage = email => clipPage(o, session(email), { effect: effect.id.slice(7).replaceAll('-', '_'), ...tags })
  const withTags = result => {
    if (!result.redirect) return false
    const url = new URL(result.redirect, 'https://fixture.invalid')
    return url.pathname === '/recreate/' + effect.id && isDeepStrictEqual(Object.fromEntries(url.searchParams), tags)
  }
  const routes = await Promise.all([flowTarget(o, null), flowTarget(o, CUSTOMER), flowTarget(publicOff, null), flowTarget(publicOff, CUSTOMER), flowTarget({ ...o, [grants]: together }, CUSTOMER), flowTarget(o, null, '/recreate-flow-preview')])
  return [
    ['B1 /recreate: sessão, interruptores e prévia escolhem o componente correto', isDeepStrictEqual(routes, ['Workspace', 'Workspace', 'Catalog', 'Workspace', 'Catalog', 'Catalog'])],
    ['B3 /create/clip conserva o editor, a query, a porta desligada e o efeito permitido nas duas sessões', [guest, signed].every(r => r.joined && r.basePath === '/recreate' && isDeepStrictEqual(r.searchParams, query)) && closed.redirect === '/clips?' + new URLSearchParams(query) && withTags(await effectPage(null)) && withTags(await effectPage(CUSTOMER))],
  ]
}
function casosB(o) {
  const flow = src(o, FLOW)
  const iSempre = flow.indexOf('return <RecreateClient currentFlow flowBasePath={basePath} initialId={id}')
  const classico = atributosDoJsx(flow.slice(iSempre), 'RecreateClient') ?? {}
  const juntos = objetoLiteral(flow, 'recreate') ?? {}
  const norm = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.replace(/\s+/g, ' ')]))
  const base = BASE_RC
  const casosHtml = [
    ['biblioteca (nenhum modelo)', { currentFlow: true, flowBasePath: '/recreate', signedIn: true, accountKey: 'u1', createTabs: true }],
    ['vitrine pública (nenhum modelo)', { currentFlow: true, flowBasePath: '/recreate', signedIn: false, createTabs: false }],
    ['vitrine com abas, visitante', { currentFlow: true, flowBasePath: '/recreate', signedIn: false, createTabs: true }],
    ['modelo aberto, logado', { currentFlow: true, flowBasePath: '/recreate', signedIn: true, accountKey: 'u1', createTabs: true, initialId: 'passarela', ownVideoVisible: true }],
    ['visitante com modelo', { currentFlow: true, flowBasePath: '/recreate', signedIn: false, initialId: 'passarela', guestQuotes: [{ id: 'passarela', credits: 40, available: true, shortfall: 0 }] }],
    ['tela antiga (sem fluxo)', { initialId: 'passarela', internalTools: true }],
  ]
  return [
    ['B2 a tela única recebe as MESMAS props do RecreateClient de sempre (uma a uma)', Object.keys(classico).length >= 12 && isDeepStrictEqual(norm(classico), norm(juntos))],
    ['B4 /recreate/your-video: a barra só muda com a mesma régua', flow.includes("abaJuntos={!!user && basePath === '/recreate' && clipRecreateJuntosVisivel(user.email)}") && src(o, 'app/recreate-preview/SeuVideoRecreateClient.tsx').includes("<CreateTabs active={abaJuntos?'clip':'recreate'} {...{recreateHref:flowBasePath}} {...(abaJuntos?{showClip:true,showRecreate:false}:{})} signedIn={signedIn} />")],
    ...casosHtml.map(([n, props]) => [`B5 RecreateClient sem moldura = HTML da main (${n})`, ssrRecreate(o, props) === ssrRecreate({ ...o, ...base }, props)]),
    ['B6 ClipsClient conserva os filtros de mídia e só recebe o delta de preparação do visitante', lf(execFileSync('git', ['cat-file', 'blob', 'abf78c7ca8d53cd987da70d99a30a79516eb7bc4'], { cwd: ROOT, encoding: 'utf8' })) === comAjustesClips2311(comClipsProporcao1811(comClipsVisivel1711(comSemRepetir(lf(baseSrc(CLIPS)))))) && src(o, CLIPS) === lf(execFileSync('git', ['cat-file', 'blob', '824ddd8831011fb840ccf761437ca2afc9600a5b'], { cwd: ROOT, encoding: 'utf8' }))],
    ['B6b sem semRepetir nada some: todo filtro novo é `!semRepetir?.has(…)`', src(o, CLIPS).split('!semRepetir?.has(').length === 3 && !src(o, CLIPS).includes('semRepetir.has(')],
    ['B7 a aba Clip de sempre (ClipNaMoldura) intocada', src(o, 'components/create/ClipNaMoldura.tsx') === clipNaMolduraEsperado],
  ]
}

// ─── C. Os mesmos pedidos ───────────────────────────────────────────────────────────────────────────────────────────
// O RecreateClient REAL com hooks emulados (como scripts/test-recreate-current-flow-1411.mjs): a rede e o armazenamento só anotam.
const ACCOUNT = '11111111-2222-4333-8444-555555555555'
function harness(o, { moldura = false, props = {} } = {}) {
  const h = { slots: [], cursor: 0, dirty: true, pending: [], tree: null, calls: [], history: [], partes: null, props: { currentFlow: true, flowBasePath: '/recreate', signedIn: true, accountKey: ACCOUNT, createTabs: true, ...props } }
  if (moldura) h.props.moldura = p => { h.partes = p; return jsx.jsxs('main', { children: [p.aviso, p.painel, p.palco, jsx.jsx('section', { children: p.galeria }), p.dialogo] }) }
  const useState = init => { const i = h.cursor++; const slot = h.slots[i] ??= { value: typeof init === 'function' ? init() : init }; return [slot.value, v => { slot.value = typeof v === 'function' ? v(slot.value) : v; h.dirty = true }] }
  const useRef = init => h.slots[h.cursor++] ??= { current: init }
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))
  const useEffect = (create, deps) => { const i = h.cursor++, old = h.slots[i]; if (!old || !same(old.deps, deps)) { const slot = { deps, create, cleanup: old?.cleanup }; h.slots[i] = slot; h.pending.push(slot) } }
  const stub = () => null, prepare = async f => f
  const real = L(o)
  const deps = {
    react: { ...React, useState, useRef, useEffect }, 'react/jsx-runtime': jsx, 'next/link': { __esModule: true, default: 'a' },
    '@/components/PublicSiteHeader': { __esModule: true, default: stub }, '@/components/KineoBolt': { KineoBrandIcon: stub }, '@/components/SiteSettingsMenu': { __esModule: true, default: () => null }, '@/lib/clips/clipCatalog': real('lib/clips/clipCatalog'), '@/lib/recreate/formats': real('lib/recreate/formats'), '@/lib/recreate/entry': real('lib/recreate/entry'), '@/lib/recreate/catalogPublic': real('lib/recreate/catalogPublic'),
    '@/lib/recreate/photos': { compressPhoto: prepare, cropFace: prepare, composePairPhoto: async () => new File(['par'], 'par.jpg', { type: 'image/jpeg' }) },
    '@/lib/recreate/identityPhotos': L(o)('lib/recreate/identityPhotos'),
    '@/components/billing/BuyCreditsEntry': { TopupOuRecargaModal: () => null, BUY_CREDITS_OPENED_EVENT: 'buy_credits_entry_opened' }, '@/lib/analytics': { trackEvent: async () => {}, publicEditorSignup: real('lib/analytics').publicEditorSignup }, // KINEO-TELA-RECREATE-1611
    './RecreatePlayer': { __esModule: true, default: 'fixture-player', ExampleCover: 'fixture-cover' },
    '@/components/create/CreateTabs': { __esModule: true, default: stub }, '@/components/create/CreateNavConta': { __esModule: true, default: stub },
    '@/lib/videoDownload': { downloadVideoFile: stub }, '@/lib/downloadNosso': { downloadHref: u => '/api/download?url=' + encodeURIComponent(u) },
    '@/lib/growth/visitanteEscreveAntes': real('lib/growth/visitanteEscreveAntes'),
    '@/lib/recreate/flowDraft': { async saveRecreateFlowDraft() { return 'draft-ref' }, async loadRecreateFlowDraft() { return null }, async clearRecreateFlowDraft() {}, async expireRecreateFlowDrafts() {} },
  }
  let uuid = 0
  const window = { location: { assign() {} }, history: { replaceState: (_, __, url) => h.history.push(url) }, confirm: () => true, matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, requestAnimationFrame: f => f() }
  const formatos = real('lib/recreate/formats')
  const quotes = formatos.RECREATE_FORMATS.map(f => ({ id: f.id, credits: formatos.recreateCreditsFor(f), shortfall: 0, available: formatos.recreateCreditsFor(f) !== null }))
  const fetch = async (url, init = {}) => {
    const body = init.body instanceof FormData ? [...init.body.entries()].map(([k, v]) => [k, typeof v === 'string' ? v : `file:${v.name}:${v.size}:${v.type}`]) : init.body ?? null
    h.calls.push({ url, method: init.method ?? 'GET', headers: init.headers ?? null, body })
    if (url === '/api/avatar/upload') return Response.json({ url: `https://fixture.invalid/storage/v1/object/public/avatars/${ACCOUNT}/${h.calls.length}.jpg` })
    if (url === '/api/recreate' && init.method === 'POST') return Response.json({ clip: { id: 'fixture-clip', status: 'pending' } })
    if (url === '/api/recreate') return Response.json({ catalog: quotes })
    if (url === '/api/recreate/social') return Response.json({ items: [] })
    if (String(url).startsWith('/api/recreate/status')) return Response.json({ clip: { id: 'fixture-clip', status: 'pending' } })
    throw Error('E/S inesperada ' + url)
  }
  const fonte = src(o, RC)
  if (!transpilados.has(fonte)) transpilados.set(fonte, ts.transpileModule(fonte, { fileName: RC, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText)
  const code = transpilados.get(fonte)
  const module = { exports: {} }
  vm.runInNewContext(code, { module, exports: module.exports, require: n => { if (n.endsWith('.css')) return {}; if (!Object.hasOwn(deps, n)) throw Error('dependência sem dublê ' + n); return deps[n] }, window, document: { querySelector: () => null }, URL: { createObjectURL: () => 'blob:fixture-' + (++uuid), revokeObjectURL() {} }, URLSearchParams, File, Blob, FormData, Response, AbortController, process: { env: { NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid' } }, fetch, crypto: { randomUUID: () => '11111111-2222-4333-8444-' + String(++uuid).padStart(12, '0') }, sessionStorage: { _m: new Map(), getItem(k) { return this._m.get(k) ?? null }, setItem(k, v) { this._m.set(k, v) }, removeItem(k) { this._m.delete(k) } }, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {}, console }, { filename: RC })
  const C = module.exports.default
  h.render = () => { h.cursor = 0; h.dirty = false; h.tree = C(h.props) }
  h.flush = async () => { for (let i = 0; i < 25; i++) { if (h.dirty) h.render(); for (const it of h.pending.splice(0)) { it.cleanup?.(); it.cleanup = it.create() } await Promise.resolve(); await Promise.resolve() } }
  h.click = async n => { n.props.onClick?.({ preventDefault() {} }); await h.flush() }
  h.render(); return h
}
const gen = h => nodes(h.tree, n => n.type === 'button' && Object.hasOwn(n.props, 'data-recreate-generate'))[0]
async function foto(h, i = 0) {
  const alvo = nodes(h.tree, n => n.type === 'button' && /^(Add your photo|Add photo of person \d|Change photo \d)$/.test(n.props['aria-label'] || ''))[i]
  alvo.props.onPaste({ preventDefault() {}, clipboardData: { items: [{ kind: 'file', getAsFile: () => new File(['rosto'], `rosto-${i}.jpg`, { type: 'image/jpeg' }) }] } }); await h.flush()
}
/** Um percurso: abre (ou escolhe) o modelo, põe as fotos e aperta Generate. Devolve os pedidos anotados. */
async function percurso(o, moldura, id, { escolher = false } = {}) {
  const h = harness(o, { moldura, props: escolher ? {} : { initialId: id } }); await h.flush()
  if (escolher) {
    if (moldura) { h.partes.escolher(h.partes.catalogo.find(f => f.id === id)); await h.flush() }
    else await h.click(nodes(h.tree, n => n.type === 'button' && n.props['aria-label'] === `Use ${L(o)('lib/recreate/formats').recreateFormat(id).title}`)[0])
  }
  const slots = L(o)('lib/recreate/formats').recreateFormat(id).photoSlots
  for (let i = 0; i < slots; i++) await foto(h, i)
  await h.click(gen(h))
  return h
}
async function casosC(o) {
  const out = []
  const formatos = L(o)('lib/recreate/formats')
  const ids = ['passarela', formatos.RECREATE_FORMATS.find(f => f.type === 'effect' && f.photoSlots === 1)?.id, formatos.RECREATE_FORMATS.find(f => f.type === 'effect' && f.photoSlots === 2)?.id].filter(Boolean)
  for (const id of ids) for (const escolher of [false, true]) {
    const a = await percurso(o, false, id, { escolher }), b = await percurso(o, true, id, { escolher })
    const post = h => h.calls.filter(c => c.url === '/api/recreate' && c.method === 'POST')
    out.push([`C1 ${id}${escolher ? ' (escolhido na grade)' : ''}: os MESMOS bytes ao upload e ao /api/recreate com e sem a tela única`, post(a).length === 1 && JSON.stringify(a.calls) === JSON.stringify(b.calls) && JSON.stringify(a.history) === JSON.stringify(b.history) /* JSON: cada tela roda no seu contexto vm (protótipos diferentes) */])
  }
  // Voltar ao Clip: nada sai pela rede, a URL volta à aba Clip e o painel do Recreate some.
  const h = harness(o, { moldura: true, props: { initialId: 'passarela' } }); await h.flush()
  const antes = h.calls.length
  await foto(h); const soltou = h.partes.soltar('/create/clip'); await h.flush()
  out.push(['C2 voltar ao Clip não manda pedido, limpa o modelo e devolve a URL da aba Clip', soltou === true && h.calls.length === antes && h.partes.selecionado === null && h.partes.painel === null && h.history.at(-1) === '/create/clip'])
  const ocupado = harness(o, { moldura: true, props: { initialId: 'passarela' } }); await ocupado.flush(); await foto(ocupado); await ocupado.click(gen(ocupado))
  out.push(['C3 com o pedido correndo, voltar ao Clip é recusado (o modelo fica)', ocupado.partes.soltar('/create/clip') === false && ocupado.partes.selecionado?.id === 'passarela'])
  // A tela única passa ao ClipsClient as MESMAS props da aba Clip de hoje (ClipNaMoldura) e ao RecreateClient as props que recebeu.
  const vistos = {}
  const espiao = nome => ({ __esModule: true, default: props => { vistos[nome] = props; return null } })
  const elJ = L(o, { '@/app/(dashboard)/clips/ClipsClient': espiao('juntos') })('components/create/ClipRecreateJuntos').default({ measurementActor: 'u1', recreate: { currentFlow: true, initialId: 'x' } })
  const elC = L(o, { '@/app/(dashboard)/clips/ClipsClient': espiao('aba') })('components/create/ClipNaMoldura').default({ measurementActor: 'u1' })
  const semMoldura = p => Object.fromEntries(Object.entries(p).filter(([k]) => k !== 'moldura' && k !== 'semRepetir'))
  const rcEl = elJ.props.moldura({ estilos: null, grade: null, tendencias: null, efeitos: null, meusClipes: null })
  out.push(['C4 ClipsClient recebe as MESMAS props da aba Clip de hoje (measurementActor, rótulo do Details)', isDeepStrictEqual(semMoldura(elJ.props), semMoldura(elC.props)) && typeof elJ.props.moldura === 'function'])
  const elG = L(o, { '@/app/(dashboard)/clips/ClipsClient': espiao('grade') })('components/create/ClipRecreateJuntos').default({ measurementActor: 'u1', recreate: { currentFlow: true, formatos: [{ title: ' Melt it ' }, { title: 'Runway walk' }] } })
  out.push(['C4b cada efeito uma vez só: o ClipsClient recebe os títulos da grade desta conta (minúsculos); sem lista, nada some', elG.props.semRepetir instanceof Set && elG.props.semRepetir.has('melt it') && elG.props.semRepetir.has('runway walk') && elG.props.semRepetir.size === 2 && elJ.props.semRepetir instanceof Set && elJ.props.semRepetir.size === 0])
  out.push(['C5 RecreateClient recebe exatamente as props da rota + a moldura', isDeepStrictEqual(semMoldura(rcEl.props), { currentFlow: true, initialId: 'x' }) && typeof rcEl.props.moldura === 'function'])
  out.push(['C6 a tela única não tem estado, rede, roteador nem evento próprios', !/\buse(State|Effect|Ref|Router)\b|fetch\(|track(Closed)?Event|sessionStorage|localStorage/.test(src(o, JUNTOS))])
  return out
}

// ─── D. A tela ──────────────────────────────────────────────────────────────────────────────────────────────────────
function montar(o, { selecionado = null, catalogo, soltar = () => true } = {}) {
  const log = { escolhas: [], soltas: [] }
  const M = L(o)('components/create/ClipRecreateJuntos')
  const el = M.default({ measurementActor: 'u1', recreate: { currentFlow: true } })
  const mk = id => jsx.jsx('i', { 'data-peca': id })
  const rcEl = el.props.moldura({ estilos: mk('clip-estilos'), grade: mk('clip-caixa'), tendencias: mk('clip-tendencias'), efeitos: mk('clip-efeitos'), meusClipes: mk('clip-meus') })
  const partes = { selecionado, catalogo, midia: f => ({ video: `/v/${f.id}.mp4`, poster: `/p/${f.id}.webp` }), escolher: f => log.escolhas.push(f.id), soltar: u => { log.soltas.push(u); return soltar(u) }, ocupado: false, sair() {}, aviso: null, painel: selecionado ? mk('rc-painel') : null, palco: selecionado ? mk('rc-palco') : null, galeria: mk('rc-grade'), galeriaRef: { current: null }, dialogo: mk('rc-dialogo') }
  const tree = rcEl.props.moldura(partes)
  return { tree, log, html: renderToStaticMarkup(tree), M }
}
function casosD(o) {
  const formatos = L(o)('lib/recreate/formats'), entry = L(o)('lib/recreate/entry')
  const casa = formatos.RECREATE_FORMATS.find(f => entry.publicRecreatePath(f.id) === null) // um molde que só a casa vê (sem link público)
  const pub = formatos.RECREATE_FORMATS.filter(f => entry.publicRecreatePath(f.id) !== null)
  const catalogo = [...(casa ? [casa] : []), ...pub]
  const sem = montar(o, { catalogo }), com = montar(o, { catalogo, selecionado: pub[0] })
  const abas = h => [...h.matchAll(/data-create-tab="([a-z]+)"/g)].map(x => x[1]).join()
  const Tabs = L(o)('components/create/CreateTabs').default
  const visible = L(o)('lib/produtosVisiveis')
  const OpenTabs = L(o, { '@/lib/produtosVisiveis': { CLIP_VISIVEL: true, ADS_VISIVEL: true, RECREATE_VISIVEL: true } })('components/create/CreateTabs').default
  const activeTabs = ['film', ...(visible.CLIP_VISIVEL ? ['clip'] : []), 'cartoon', ...(visible.ADS_VISIVEL ? ['ads'] : []), 'image'].join()
  const headers = [sem, com].map(screen => {
    const tabs = nodes(screen.tree, n => n.type === Tabs)[0]
    return tabs && renderToStaticMarkup(React.createElement(OpenTabs, tabs.props))
  })
  const ordem = (h, ...xs) => xs.map(x => h.indexOf(x)).every((v, i, a) => v >= 0 && (i === 0 || v > a[i - 1]))
  const palco = nodes(sem.tree, n => n.props?.['data-juntos-palco'])[0]
  const recriar = nodes(sem.tree, n => n.props?.stage?.action)[0]?.props.stage.action // o botão mora no palco (stage.action do RecreatePlayer)
  recriar?.props.onClick({ preventDefault() {} })
  // Efeito do Clips com modelo aberto: o painel volta ao Clips antes; se o Recreate recusar, o clique não passa.
  const efeitos = h => nodes(h.tree, n => typeof n.props?.className === 'string' && n.props.className.includes('ct-juntos-efeitos'))[0]
  const recusa = montar(o, { catalogo, selecionado: pub[0], soltar: () => false }), aceita = montar(o, { catalogo, selecionado: pub[0], soltar: () => true })
  const evento = () => { const e = { parou: false, preventDefault() { this.parou = true }, stopPropagation() { this.parou = true } }; return e }
  const eR = evento(), eA = evento(); efeitos(recusa).props.onClickCapture(eR); efeitos(aceita).props.onClickCapture(eA)
  const voltar = nodes(com.tree, n => n.props?.['data-juntos-voltar'] !== undefined && n.type === 'button')[0]
  voltar?.props.onClick({})
  const juntos = src(o, JUNTOS), css = src(o, 'components/create/clip-recreate-juntos.css'), flowCss = src(o, 'app/recreate/currentFlow.css')
  const dev = src(o, 'app/dev/clip-recreate-juntos/page.tsx'), PROD_404 = "  if (process.env.NODE_ENV === 'production') notFound()"
  // A receita dos moldes da casa nunca entra no JS desta tela (KINEO-RECEITA-FORA-DO-JS-1411 · KINEO-GUIA-PRIVADO-1411): o grafo de imports a partir dela.
  const grafo = new Set(), fila = [JUNTOS]
  while (fila.length) {
    const p = fila.pop(); if (grafo.has(p)) continue; grafo.add(p)
    for (const m of src(o, p).matchAll(/^\s*import\s+(?:[^'"]*from\s+)?['"]([^'"]+)['"]/gm)) {
      const s = m[1]; if (s.endsWith('.css') || !(s.startsWith('@/') || s.startsWith('.'))) continue
      const base = s.startsWith('@/') ? s.slice(2) : path.posix.normalize(path.posix.join(path.posix.dirname(p), s))
      const alvo = [base, base + '.ts', base + '.tsx', base + '/index.ts'].find(c => { try { read(c); return /\.tsx?$/.test(c) } catch { return false } })
      if (alvo) fila.push(alvo)
    }
  }
  return [
    ['D1 abas Film · Clip · Cartoon · Ads · Image, Clip ativa, sem Recreate', headers.every(h => h && abas(h) === 'film,clip,cartoon,ads,image' && h.includes('aria-current="page" data-create-tab="clip"'))],
    ['D1b a visibilidade real da barra mantém as abas liberadas e a Library da conta', [sem, com].every(screen => abas(screen.html) === activeTabs && screen.html.includes('href="/library"') && screen.html.includes('data-create-nav="videos"'))],
    ['D2 sem modelo: a caixa do Clips à esquerda, o modelo tocando à direita, a grade dos modelos embaixo e depois os efeitos e My clips', sem.html.includes('ct-juntos-clip') && ordem(sem.html, 'data-peca="clip-estilos"', 'data-peca="clip-caixa"', 'data-juntos-palco', 'data-peca="rc-grade"', 'data-peca="clip-tendencias"', 'data-peca="clip-efeitos"', 'data-peca="clip-meus"') && !sem.html.includes('data-peca="rc-painel"')],
    ['D3 o modelo que toca por padrão é o 1º com link público (nunca um molde só da casa)', palco?.props['data-juntos-palco'] === pub[0].id && sem.M.palcoPadrao(catalogo)?.id === pub[0].id && sem.M.palcoPadrao([])  === null],
    // KINEO-PALCO-INVADER-1611 [dono 16/11 ~01:55] — o molde ABERTO mais novo da máquina de trechos (palco: true, marcado pelo servidor) abre o palco, antes da regra de sempre; sem ele, a de sempre.
    ['D3b o palco abre no molde aberto da máquina de trechos (o 1º marcado), depois a regra de sempre', sem.M.palcoPadrao([...pub, { ...pub[0], id: 'molde-a', palco: true }, { ...pub[0], id: 'molde-b', palco: true }])?.id === 'molde-a' && sem.M.palcoPadrao(pub)?.id === pub[0].id && sem.M.palcoPadrao([{ ...pub[0], id: 'molde-c', palco: false }, ...pub])?.id === pub[0].id],
    ['D4 "Recreate this" só ESCOLHE o modelo (o painel muda; nada gera)', sem.log.escolhas.join() === pub[0].id && sem.log.soltas.length === 0],
    ['D5 com modelo: o painel do Recreate (com "voltar ao Clip") e o palco dele; a caixa do Clips sai do painel; os estilos do Clips ficam', ordem(com.html, 'data-peca="clip-estilos"', 'data-juntos-voltar', 'data-peca="rc-painel"', 'data-peca="rc-palco"', 'data-peca="rc-grade"', 'data-peca="clip-efeitos"') && !com.html.includes('data-peca="clip-caixa"') && com.log.soltas.join() === '/create/clip'],
    ['D6 efeito do Clips com modelo aberto: volta ao Clips; recusado, o clique não passa', eR.parou === true && eA.parou === false && recusa.log.soltas.length === 1 && aceita.log.soltas.length === 1],
    ['D7 nenhum preço nem nome de motor na casca (o custo segue só nos botões das duas telas)', !/✦|\bcredits?\b|\$\s?\d|seedance|kling|hailuo|veo|runway|wan\b/i.test(juntos.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')) && !/✦|\bcredits?\b|\$\s?\d/i.test(sem.html.replace(/<header[\s\S]*?<\/header>/, ''))],
    ['D8 receita dos moldes da casa fora do JS da tela', grafo.has(RC) && ![...grafo].some(p => /movimentoMoldes|catalogoServidor|lib\/recreate\/guias|guiasManifesto|movimentoJuiz|seuVideoServer|lib\/recreate\/server/.test(p))],
    ['D9 celular: o fluxo do Recreate põe painel → modelo → grade (≤ 800 px) e a casca usa esse fluxo; o CSS novo só vale debaixo de .ct-juntos', /rc-current-flow ct-juntos|rc-current-flow create-shell create-clip ct-juntos/.test(juntos) && flowCss.includes('.recreate.rc-current-flow .rc-panel{order:0;') && flowCss.includes('.recreate.rc-current-flow .rc-reference{order:1}') && flowCss.includes('.recreate.rc-current-flow .rc-gallery{order:2}') && css.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(r => r.trim()).filter(r => r && !r.startsWith('@media')).every(r => r.includes('.ct-juntos'))],
    ['D10 prévia /dev: 404 em produção e só a vitrine de visitante (sem receita, sem gerar)', dev.indexOf(PROD_404) > 0 && dev.indexOf('const publicos = publicRecreateCatalog()') > dev.indexOf(PROD_404) && dev.includes('signedIn: false') && dev.includes('formatosParaOCliente(null).filter(') && !/'use client'/.test(dev)],
  ]
}

// Cada grupo só roda de novo num mutante que toca um arquivo dele; senão vale o resultado do mundo real (o mesmo código dá o mesmo resultado).
const DEPENDE = { publicRoutes: [FLOW, CREATE, 'lib/create/', 'lib/recreate/access', 'lib/recreate/release', 'lib/recreate/flowRelease', 'lib/clips/clipLaunch'], A: ['lib/', 'app/(dashboard)/DashboardShell.tsx', 'app/(dashboard)/ads/v2/AdsV2Workspace.tsx', CREATE], B: [FLOW, CREATE, RC, CLIPS, 'components/create/', 'app/recreate-preview/', 'lib/'], C: [RC, JUNTOS, CLIPS, 'components/create/', 'lib/'], D: [JUNTOS, RC, 'components/create/', 'app/dev/', 'app/recreate/', 'lib/'] }
const GRUPOS = { publicRoutes, A: async o => casosA(o), B: async o => casosB(o), C: casosC, D: async o => casosD(o) }
let real = null
const todos = async o => {
  const tocados = Object.keys(o), out = []
  for (const g of Object.keys(GRUPOS)) out.push(...(real && !tocados.some(t => DEPENDE[g].some(d => t.startsWith(d))) ? real[g] : await GRUPOS[g](o)))
  return out
}
real = {}; for (const g of Object.keys(GRUPOS)) real[g] = await GRUPOS[g]({})
let falhas = 0, total = 0
for (const [nome, ok] of await todos({})) { total++; console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${nome}`); if (!ok) falhas++ }

// ─── M. Mutantes ────────────────────────────────────────────────────────────────────────────────────────────────────
const mut = (p, de, para) => { const s = lf(read(p)); if (s.split(de).length !== 2) throw new Error(`mutante sem alvo único em ${p}: ${de.slice(0, 60)}`); return { [p]: s.replace(de, para) } }
const MUTANTES = [
  ["M1 interruptor fechado por engano", mut('lib/create/release.ts', "CLIP_RECREATE_JUNTOS_RELEASE: InternalRelease = 'public'", "CLIP_RECREATE_JUNTOS_RELEASE: InternalRelease = 'off'")],
  ['M2 régua ignora a allowlist', mut('lib/create/clipRecreateJuntos.ts', "release !== 'off' && releaseVisible(email, release) &&", "release !== 'off' &&")],
  ['M3 /recreate desvia sem a régua', mut(FLOW, "if (basePath === '/recreate' && (guestWorkspace || (user && clipRecreateJuntosVisivel(user.email)))) {", "if (basePath === '/recreate' && (guestWorkspace || user)) {"), 'B1'],
  ['M4 a tela única recebe outra prop', mut(FLOW, "internalTools: !!user && releaseVisible(user.email, 'internal'), formatos", 'internalTools: true, formatos')],
  ['M5 o pedido muda só na tela única', mut(RC, "const payload: Record<string, unknown> = { format: selected.id, mode: 'swap', seconds: selected.seconds, prompt, consent, simulate: false }", "const payload: Record<string, unknown> = { format: selected.id, mode: 'swap', seconds: selected.seconds + (moldura ? 1 : 0), prompt, consent, simulate: false }")],
  ['M6 a tela de sempre muda', mut(RC, '      {selected && <section className="rc-reference" aria-label="Base video">{palco}</section>}', '      {selected && <section className="rc-reference" aria-label="Template">{palco}</section>}'), 'B5'],
  ['M6b a vitrine perde o cabeçalho público', mut(RC, "currentFlow && flowBasePath === '/recreate' && !selected && !createTabs", "currentFlow && flowBasePath === '/recreate' && !selected && createTabs")],
  ['M7 a aba Recreate volta na tela única', mut(JUNTOS, 'active="clip" showRecreate={false} showClip', 'active="clip" showClip'), 'D1 '],
  ['M8 o Clip some da barra (o defeito do dono)', mut(JUNTOS, 'active="clip" showRecreate={false} showClip', 'active="clip" showRecreate={false}'), 'D1 '],
  ['M9 "Recreate this" não escolhe', mut(JUNTOS, 'onClick={() => rc.escolher(padrao)}', 'onClick={() => rc.soltar(JUNTOS_VOLTA)}')],
  ['M10 efeito passa mesmo com o Recreate recusando', mut(JUNTOS, '{ event.preventDefault(); event.stopPropagation() }', '{ }')],
  ['M11 a barra do /create volta a ter Recreate para a casa', mut('lib/create/access.ts', "showRecreate: abaRecreateVisivel(user.email) }", "showRecreate: abaRecreateVisivel(user.email, 'off') }")],
  ['M12 prévia /dev aberta em produção', mut('app/dev/clip-recreate-juntos/page.tsx', "  if (process.env.NODE_ENV === 'production') notFound()\n", '')],
  ['M13 o ClipsClient mudou', mut(CLIPS, "fetch('/api/credits', { cache: 'no-store' })", "fetch('/api/credits?juntos=1', { cache: 'no-store' })")],
  ['Catálogo atrasado sobrescreve a edição do visitante', mut(CLIPS, 'promptRevision.current++\n            setPrompt(e.target.value)', 'setPrompt(e.target.value)'), 'B6'],
  ['Tendência do link substitui edição manual', mut(CLIPS, 'applyTrend(wanted, true)', 'applyTrend(wanted)'), 'B6'],
  ['Aviso de clipe grátis substitui edição manual', mut(CLIPS, 'if (freePromptRevision.current === promptRevision.current) setPrompt(FREE_CLIP_IDEA.prompt)', 'setPrompt(FREE_CLIP_IDEA.prompt)'), 'B6'],
  ['M14b o palco ignora o molde aberto da máquina de trechos', mut(JUNTOS, '  if (destaque) return destaque\n', '')],
  ['M14 palco padrão pega o molde da casa', mut(JUNTOS, 'return catalogo.find(f => publicRecreatePath(f.id) !== null) ?? catalogo[0] ?? null', 'return catalogo[0] ?? null')],
  ['M15 voltar ao Clip manda pedido', mut(RC, "    window.history.replaceState(null, '', url)\n    return true", "    void fetch('/api/recreate', { cache: 'no-store' })\n    window.history.replaceState(null, '', url)\n    return true")],
  ['M16 /create/clip pula a porta da aba Clip', mut(CREATE, "    if (!clipNaMolduraVisivel(u?.email)) redirect('/clips' + (query ? '?' + query : ''))\n", '')],
  ['efeito sem atribuição para visitante', mut(CREATE, 'if (path) redirect(effectTemplateHref(path, searchParams))', 'if (path) redirect(path)'), 'B3'],
  ['efeito sem atribuição para conta logada', mut(CREATE, 'if (recreateFormat(id)) redirect(effectTemplateHref(`/recreate/${id}`, searchParams))', 'if (recreateFormat(id)) redirect(`/recreate/${id}`)'), 'B3'],
  ['M18 os estilos do Clips só no painel do Clips (a grade de efeitos perde o CSS com um modelo aberto)', mut(JUNTOS, '{clip.estilos}{/* os estilos', '{/* os estilos')],
  ['M19 o efeito repetido volta (a grade e as fileiras do Clips mostram o mesmo)', mut(JUNTOS, 'semRepetir={semRepetir} moldura=', 'moldura=')],
  ['M20 o filtro some sem a lista (esconde efeito na /clips de sempre)', mut(CLIPS, '.filter((fx) => !semRepetir?.has(fx.title.trim().toLowerCase())).map((fx) => ( // KINEO-CLIP-RECREATE-JUNTOS-1511 sem repetir', '.filter((fx) => !semRepetir || !semRepetir.has(fx.title.trim().toLowerCase())).map((fx) => ( // KINEO-CLIP-RECREATE-JUNTOS-1511 sem repetir')],
  ['M17 preço escrito na casca', mut(JUNTOS, "recriar: 'Recreate this ↗'", "recriar: 'Recreate this · ✦ 40 ↗'")],
  ['A7 cabeçalho perde a regra de visibilidade da Conta', mut('app/(dashboard)/DashboardShell.tsx', dashboardHeader, dashboardHeader.replace('navigation.showRecreate', 'abaRecreateVisivel(userEmail)').replace('navigation.showClip', 'clipNaMolduraVisivel(userEmail)')), 'A7'],
  ['A7 visitante recebe a barra de uma conta aberta', mut('app/(dashboard)/DashboardShell.tsx', dashboardHeader, dashboardHeader.replace('signedIn={isLoggedIn}', 'signedIn')), 'A7'],
  ['M21 A7 Library usa showClip como showRecreate', mut('lib/create/useCreateNavigationVisibility.ts', 'showRecreate: result?.showRecreate === true', 'showRecreate: result?.showClip === true'), 'A7'],
]
for (const [nome, o, expectedCase] of MUTANTES) {
  let reprovou, porque = ''
  try { const f = (await todos(o)).filter(([, ok]) => !ok); reprovou = f.length > 0 && (!expectedCase || f.some(([n]) => n.startsWith(expectedCase))); porque = f.map(([n]) => n.split(' ')[0]).join(', ') } catch (e) { reprovou = false; porque = 'erro: ' + String(e?.message ?? e).slice(0, 80) }
  total++
  console.log(`  ${reprovou ? 'ok  ' : 'FAIL'} ${nome} → o guardião reprova (${porque})`)
  if (!reprovou) falhas++
}
console.log(`${total - falhas} ok, ${falhas} falha(s)`)
process.exit(falhas ? 1 : 0)
