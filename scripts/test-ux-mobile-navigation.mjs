// Offline contract tests. Executes the actual components with routing, hooks
// and DOM boundaries simulated. No API, credentials, rendering jobs or writes.
// This is not a browser / accessibility certification.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const require = createRequire(import.meta.url)
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const root = path.resolve(import.meta.dirname, '..')
let pathname = '/studio'
let effects = []
let focused = 0
const makeDetails = () => ({ open: true, querySelector: () => ({ focus: () => focused++ }) })
let details = [makeDetails(), makeDetails()]
const inside = {}
const nav = {
  querySelectorAll: () => details.filter((d) => d.open),
  querySelector: () => details.find((d) => d.open),
  contains: (target) => target === inside,
}
const hooks = {
  ...React,
  useRef: () => ({ current: nav }),
  useState: (initial) => [initial, () => {}],
  useEffect: (effect) => effects.push(effect),
}
const Link = ({ children, ...props }) => React.createElement('a', props, children)
const TopBar = () => null
const CreateMolduraTopo = () => null
// KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]: dublês nomeados da lateral e da barra de baixo, para provar que o /studio
// (que entrou na moldura nova) não monta nenhuma das duas — e que as telas de sempre continuam montando.
const SidebarStub = () => null
const MobileNavStub = () => null
const loadPure = createOfflineLoader()
// The shell's visibility hook runs with the same SSR hook shim as the shell itself.
const loadNavigation = createOfflineLoader({ mocks: { react: hooks } })
function loadComponent(file, loadLibrary = loadPure) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  const output = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2020,
  } }).outputText
  const module = { exports: {} }
  const shim = (name) => {
    if (name === 'react') return hooks
    if (name === 'next/link') return { default: Link }
    if (name === 'next/navigation') return { usePathname: () => pathname }
    if (name === '@/lib/create/useCreateNavigationVisibility') return loadNavigation(name)
    if (name.startsWith('@/lib/')) return loadLibrary(name)
    if (name === '@/components/AccountMenuScope') return { useAccountMenuScope: () => null }
    if (name === '@/components/InterfaceLanguage') return { UiLabel: ({ children }) => children }
    if (name === '@/components/TopBar') return { default: TopBar }
    if (name === '@/components/create/CreateMolduraTopo') return { default: CreateMolduraTopo }
    if (name === '@/components/Sidebar') return { default: SidebarStub } // KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]
    if (name === '@/components/MobileNav') return { default: MobileNavStub } // KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]
    if (name.startsWith('@/components/')) return { default: () => null }
    throw new Error('Unexpected import: ' + name)
  }
  new Function('require', 'module', 'exports', 'React', output)(shim, module, module.exports, React)
  return module.exports.default
}
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes)
  if (!tree || typeof tree !== 'object') return []
  return [tree, ...nodes(tree.props?.children)]
}
// KINEO-ESCONDE-CLIP-RECREATE-3011 [dono 30/11 10:22: "esconde o clip e o recreate, por enquanto de todos os lugares"] — reancorado: o
// contrato antigo (11 destinos) segue travado COM o interruptor ligado, o celular que volta quando o dono religar; com ele fechado, o mesmo
// menu sem /clips e /recreate (check "interruptor fechado" abaixo).
const legacySource = (ligado) => (file, source) => {
  if (ligado && file === 'lib/produtosVisiveis.ts') {
    assert.ok(/CLIP_VISIVEL = false/.test(source) && /RECREATE_VISIVEL = false/.test(source))
    return source.replace('CLIP_VISIVEL = false', 'CLIP_VISIVEL = true').replace('RECREATE_VISIVEL = false', 'RECREATE_VISIVEL = true')
  }
  if (file !== 'lib/ui/workspaceNavigation.ts') return source
  const flag = 'const FOCUSED_PRODUCT_NAV_2511 = true'
  assert.equal(source.split(flag).length, 2)
  return source.replace(flag, 'const FOCUSED_PRODUCT_NAV_2511 = false')
}
const loadLegacy = createOfflineLoader({ source: legacySource(true) })
const ligaInterruptor = (file, source) => file === 'lib/produtosVisiveis.ts' ? source.replace('CLIP_VISIVEL = false', 'CLIP_VISIVEL = true').replace('RECREATE_VISIVEL = false', 'RECREATE_VISIVEL = true') : source
const ESCONDIDO = /^\/(?:clips|create\/clip|recreate)(?:[/?]|$)/ // KINEO-ESCONDE-CLIP-RECREATE-3011 — destinos que somem com o interruptor fechado
const loadLigado = createOfflineLoader({ source: ligaInterruptor }) // o menu focado de hoje, com Clip e Recreate religados
const MobileNav = loadComponent('components/MobileNav.tsx', loadLegacy)
const MobileNavFechado = loadComponent('components/MobileNav.tsx', createOfflineLoader({ source: legacySource(false) }))
const Shell = loadComponent('app/(dashboard)/DashboardShell.tsx')
let passed = 0
function check(name, test) { test(); passed++; console.log('OK ' + name) }
const render = (route = '/studio', signedIn = true) => {
  pathname = route
  effects = []
  return MobileNav({ isLoggedIn: signedIn })
}
const tree = render()
const links = nodes(tree).filter((n) => n.type === Link)
// Founder 09/10 menu-enxuto + 13/10 duas-portas/trending: removed menu items retain their direct routes.
// KINEO-GALERIA-HOME-2710 — reancorado 27/10 (fundador: item "Made with Kineo" no menu): /made-with-kineo entra no "More" do celular, logo depois do Trending.
// KINEO-JUNTA-TRENDING-3110 — reancorado 30/10: o Trending virou o topo do Made with Kineo (/trending redireciona), saiu do "More".
const expected = ['/studio', '/ads/new', '/library', '/pricing', '/made-with-kineo', '/create/image', '/clips', '/spaces', '/kids-cartoon', '/recreate', '/account'] // KINEO-TIRA-EARN-3011 — reancorado 30/11 (dono: "esse earn precisa tirar tambem"): /affiliate saiu do "More" (segue no menu de conta) · KINEO-GALERIA-HOME-2710 · KINEO-CARTOON-NO-MENU-0511 · KINEO-MENU-RECREATE-1211 — reancorado 12/11: Recreate depois do Cartoon
// KINEO-ENTRADAS-TELA-NOVA-1011 [fundador 10/11: "1 sim, todas as telas vão pro modelo novo"] — Make a film · Product ads · Cartoon passam pela entrada
// única (lib/create/entry.ts): o destino ANTIGO segue sendo a identidade do item (medição e ativo); o link abre a tela nova (/create/<aba>).
const ENTRY = loadPure('@/lib/create/entry')
const entrada = (href) => ENTRY.createEntryForLegacyHref(href, true) // logado (o render padrão)
assert.deepEqual(['/studio', '/ads/new', '/kids-cartoon'].map(entrada), ['/create/film?intent_campaign=studio_simple', '/create/ads', '/create/cartoon'])
check('all approved destinations (10 since KINEO-TIRA-EARN-3011), no duplicates', () => assert.deepEqual(links.map((n) => n.props.href).sort(), expected.map(entrada).sort()))
check('interruptor fechado: o mesmo menu sem /clips e /recreate (KINEO-ESCONDE-CLIP-RECREATE-3011)', () => {
  pathname = '/studio'; effects = []
  const hrefs = nodes(MobileNavFechado({ isLoggedIn: true })).filter((n) => n.type === Link).map((n) => n.props.href).sort()
  assert.deepEqual(hrefs, expected.filter((h) => h !== '/clips' && h !== '/recreate').map(entrada).sort())
})
for (const href of expected) {
  check('existing route ' + href, () => assert.ok(
    ['app', 'app/(dashboard)'].some((base) => fs.existsSync(path.join(root, base, href.slice(1), 'page.tsx'))),
  ))
  if (entrada(href) !== href) check('existing route ' + entrada(href), () => assert.ok(/^\/create\/(film|cartoon|ads|clip)(\?|$)/.test(entrada(href)) && fs.existsSync(path.join(root, 'app/create/[tab]/page.tsx'))))
}
check('five primary slots', () => {
  const row = nodes(tree).find((n) => n.props.className === 'kineo-mobile-row')
  assert.equal(React.Children.count(row.props.children), 5)
})
check('focused menu exposes the five product destinations in the agreed order', () => {
  assert.equal(loadPure('@/lib/ui/workspaceNavigation').FOCUSED_PRODUCT_NAV_2511, true)
  const FocusedMobileNav = loadComponent('components/MobileNav.tsx', loadLigado) // KINEO-ESCONDE-CLIP-RECREATE-3011 — a ordem combinada, com o interruptor ligado
  const rowLinks = nodes(FocusedMobileNav({ isLoggedIn: true }))
  const row = rowLinks.find(node => node.props.className === 'kineo-mobile-row')
  const primary = nodes(React.Children.toArray(row.props.children).slice(0, -1)).filter(node => node.type === Link)
  const expectedPrimary = ['/studio', '/kids-cartoon', '/recreate', '/library', '/pricing']
  assert.deepEqual(primary.map(node => node.props.href), expectedPrimary.map(entrada))
  assert.equal(rowLinks.filter(node => node.type === 'details').length, 1)
  assert(!rowLinks.some(node => node.type === Link && /^\/(?:ads|create\/ads)(?:[/?]|$)/.test(node.props.href)))
  const sidebar = loadLigado('@/lib/ui/workspaceNavigation').sidebarNavItems(true)
  assert.deepEqual(Array.from(sidebar, item => item.href), expectedPrimary)
})
check('interruptor fechado: barra focada e lateral sem Recreate (KINEO-ESCONDE-CLIP-RECREATE-3011)', () => {
  const rowLinks = nodes(loadComponent('components/MobileNav.tsx')({ isLoggedIn: true }))
  const row = rowLinks.find(node => node.props.className === 'kineo-mobile-row')
  const primary = nodes(React.Children.toArray(row.props.children).slice(0, -1)).filter(node => node.type === Link)
  const semRecreate = ['/studio', '/kids-cartoon', '/library', '/pricing']
  assert.deepEqual(primary.map(node => node.props.href), semRecreate.map(entrada))
  assert.deepEqual(Array.from(loadPure('@/lib/ui/workspaceNavigation').sidebarNavItems(true), item => item.href), semRecreate)
  assert.ok(!rowLinks.some(node => node.type === Link && ESCONDIDO.test(node.props.href)))
})

const guestFilm = '/create/film?intent_campaign=studio_simple'
function checkGuestMenu(component, focused) {
  const items = nodes(component({ isLoggedIn: false })).filter(node => node.type === Link)
  const hrefs = items.map(node => node.props.href)
  const films = items.filter(node => node.props['data-nav-item'] === 'video')
  assert.deepEqual(films.map(node => node.props.href), [guestFilm], 'guest Films must open the public editor with its campaign')
  const destinations = focused ? [guestFilm, '/create/cartoon', '/create/clip', '/create/image'] : [guestFilm, '/create/ads', '/create/image', '/create/clip', '/create/cartoon']
  assert.deepEqual(hrefs.filter(href => href.startsWith('/create/')).sort(), destinations.sort(), 'public editor destinations')
  for (const old of ['/studio', '/kids-cartoon', '/ads/new', '/clips', '/images']) assert.ok(!hrefs.includes(old), old)
  assert.ok(hrefs.includes('/pricing'))
  for (const href of ['/referral', '/affiliate', '/account']) assert.ok(!hrefs.includes(href), href)
}

check('guest editors in focused and classic menus preserve campaign and account boundaries', () => {
  checkGuestMenu(MobileNav, false)
  checkGuestMenu(loadComponent('components/MobileNav.tsx', loadLigado), true)
})
check('interruptor fechado: menu do visitante sem Clip nem Recreate (KINEO-ESCONDE-CLIP-RECREATE-3011)', () => {
  for (const component of [MobileNavFechado, loadComponent('components/MobileNav.tsx')]) {
    const hrefs = nodes(component({ isLoggedIn: false })).filter(node => node.type === Link).map(node => node.props.href)
    assert.ok(hrefs.includes(guestFilm) && hrefs.includes('/create/cartoon') && hrefs.includes('/pricing'))
    assert.ok(!hrefs.some(href => ESCONDIDO.test(href)), hrefs.join(' '))
  }
})

for (const [current, old] of [[guestFilm, '/studio'], ['/create/cartoon', '/kids-cartoon'], ['/create/ads', '/ads/new'], ['/create/clip', '/clips'], ['/create/image', '/images']]) {
  check('mutant: guest menu links back to ' + old, () => {
    let injected = false
    const mutate = createOfflineLoader({
      source(file, source) {
        if (file === 'lib/produtosVisiveis.ts') return ligaInterruptor(file, source) // KINEO-ESCONDE-CLIP-RECREATE-3011 — o mutante mede o menu religado
        if (file === 'lib/ui/workspaceNavigation.ts') return source.replace('const FOCUSED_PRODUCT_NAV_2511 = true', 'const FOCUSED_PRODUCT_NAV_2511 = false')
        if (file !== 'lib/create/entry.ts') return source
        const anchor = 'const target = direct(href, opts, false) ?? href'
        assert.equal(source.split(anchor).length, 2)
        injected = true
        return source.replace(anchor, anchor + '\n  if (!signedIn && target === ' + JSON.stringify(current) + ') return ' + JSON.stringify(old))
      },
    })
    const component = loadComponent('components/MobileNav.tsx', mutate)
    assert.throws(() => checkGuestMenu(component, false), error => error instanceof assert.AssertionError && (error.message.includes('guest Films') || error.message.includes('public editor destinations')))
    assert.ok(injected)
  })
}
for (const [route, active] of [['/studio', true], ['/studio/create', true], ['/studio-other', false]]) {
  check('route boundary ' + route, () => {
    const link = nodes(render(route)).find((n) => n.props.href === entrada('/studio') && n.props['data-nav-item'] === 'video') // KINEO-ENTRADAS-TELA-NOVA-1011 — o ativo segue o destino antigo
    assert.equal(Boolean(link.props['aria-current']), active)
  })
}
check('tools active on child route', () => {
  const tools = nodes(render('/images/edit')).find((n) => n.type === 'summary')
  assert.equal(tools.props['data-active'], true)
})
check('native disclosures and named navigation', () => {
  assert.equal(tree.props['aria-label'], 'Mobile navigation')
  assert.equal(nodes(tree).filter((n) => n.type === 'details').length, 1)
  assert.equal(nodes(tree).filter((n) => n.props.role === 'menu').length, 0)
})
check('opening another group closes the first', () => {
  details = [makeDetails(), makeDetails()]
  nodes(tree).find((n) => n.type === 'details').props.onToggle({ currentTarget: details[1] })
  assert.equal(details[0].open, false)
  assert.equal(details[1].open, true)
})
check('Escape closes and restores focus', () => {
  let prevented = false
  tree.props.onKeyDown({ key: 'Escape', preventDefault: () => { prevented = true } })
  assert.ok(prevented)
  assert.equal(details[1].open, false)
  assert.equal(focused, 1)
})
check('Tab inside stays open; Tab outside closes', () => {
  details = [makeDetails()]
  tree.props.onBlur({ currentTarget: nav, relatedTarget: inside })
  assert.equal(details[0].open, true)
  tree.props.onBlur({ currentTarget: nav, relatedTarget: null })
  assert.equal(details[0].open, false)
})
check('sheet link closes before client navigation', () => {
  details = [makeDetails()]
  links.find((n) => n.props.href === '/create/image').props.onClick()
  assert.equal(details[0].open, false)
})
check('route/auth change closes sheets, no generation invoked', () => {
  details = [makeDetails()]
  render('/pricing')
  effects[0]()
  assert.equal(details[0].open, false)
})
check('outside pointer listener cleaned up', () => {
  const listeners = new Map()
  class FakeNode {}
  class FakeElement extends FakeNode { constructor(inDialog) { super(); this.inDialog = inDialog } closest(sel) { return this.inDialog && sel === 'dialog[open]' ? this : null } }
  globalThis.Node = FakeNode
  globalThis.Element = FakeElement
  globalThis.document = {
    addEventListener: (key, callback) => listeners.set(key, callback),
    removeEventListener: (key, callback) => { assert.equal(listeners.get(key), callback); listeners.delete(key) },
  }
  const cleanup = effects[1]()
  details = [makeDetails()]
  listeners.get('pointerdown')({ target: new FakeNode() })
  assert.equal(details[0].open, false)
  // KINEO-MENU-CONFIG-1811: toque dentro do diálogo de configurações aberto não fecha o menu
  details = [makeDetails()]
  listeners.get('pointerdown')({ target: new FakeElement(true) })
  assert.equal(details[0].open, true)
  listeners.get('pointerdown')({ target: new FakeElement(false) })
  assert.equal(details[0].open, false)
  cleanup()
  assert.equal(listeners.size, 0)
  delete globalThis.document
  delete globalThis.Node
  delete globalThis.Element
})
// KINEO-LIBRARY-MOLDURA-NOVA-1211 [fundador 12/11: "a Library volta no fluxo antigo"] — a /library saiu desta lista: ela abre na moldura da tela nova
// (sem o topo antigo e sem a lateral); a checagem logo abaixo trava isso. As outras telas seguem na casca de sempre.
// KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]: '/studio' e '/studio/create' saíram desta lista (entraram na moldura nova,
// checagem própria abaixo); as outras telas seguem com o topo antigo, o título de sempre, a lateral e a barra de baixo.
for (const [route, title] of Object.entries({ '/images': 'Images', '/audio': 'Audio', '/pricing': 'Pricing', '/history': 'My Videos' })) {
  check('real shell caller title ' + route, () => {
    pathname = route
    const shell = Shell({ children: null, userEmail: '', isPro: false, generationsUsed: 0, isLoggedIn: false })
    assert.equal(nodes(shell).find((n) => n.type === TopBar).props.title, title)
    assert.ok(nodes(shell).some((n) => n.type === SidebarStub) && nodes(shell).some((n) => n.type === MobileNavStub)) // KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]
  })
}
// KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]: /studio e /studio/* na moldura do /create/film — sem topo antigo, sem lateral,
// sem barra de baixo; o cabeçalho novo com a aba Film marcada e o "Buy credits" do topo (superfície studio_top); rota vizinha fica na casca.
check('/studio opens in the new frame with the Film tab: no old top bar, no sidebar, no bottom nav', () => {
  const guest = { children: null, userEmail: '', isPro: false, generationsUsed: 0, isLoggedIn: false }
  const member = { ...guest, userEmail: 'mobile-offline@example.test', isLoggedIn: true }
  for (const route of ['/studio', '/studio/create']) {
    pathname = route
    for (const [session, expected] of [
      [guest, { showClip: false, showRecreate: true }],
      [member, { showClip: true, showRecreate: false }],
    ]) {
      const shell = nodes(Shell(session))
      assert.equal(shell.filter((n) => n.type === TopBar || n.type === SidebarStub || n.type === MobileNavStub).length, 0)
      assert.ok(shell.some((n) => n.props && n.props['data-dashboard-moldura'] === 'nova'))
      const top = shell.find((n) => n.type === CreateMolduraTopo)
      assert.deepEqual(top?.props, { ...expected, surface: 'studio_top', active: 'film' })
    }
  }
  pathname = '/studiox'
  assert.ok(nodes(Shell({ children: null, userEmail: '', isPro: false, generationsUsed: 0, isLoggedIn: false })).some((n) => n.type === TopBar))
})
check('/library opens in the new frame: no old top bar, no sidebar', () => { // KINEO-LIBRARY-MOLDURA-NOVA-1211
  pathname = '/library'
  const guest = { children: null, userEmail: '', isPro: false, generationsUsed: 0, isLoggedIn: false }
  const member = { ...guest, userEmail: 'mobile-offline@example.test', isLoggedIn: true }
  for (const [session, expected] of [
    [guest, { showClip: false, showRecreate: true }],
    [member, { showClip: true, showRecreate: false }],
  ]) {
    const shell = nodes(Shell(session))
    assert.equal(shell.filter((n) => n.type === TopBar).length, 0)
    assert.ok(shell.some((n) => n.props && n.props['data-dashboard-moldura'] === 'nova'))
    const top = shell.find((n) => n.type === CreateMolduraTopo)
    assert.deepEqual(top?.props, { ...expected, surface: 'library_top', active: null }) // KINEO-STUDIO-NOVO-3011 / KINEO-UM-QUADRO-3011 [dono/CEO 30/11]: a casca passa a aba explícita; na Library, nenhuma
  }
})
check('SSR outputs links and controls without network', () => {
  const html = renderToStaticMarkup(render())
  assert.ok(html.includes('href="/pricing"'))
  assert.ok(html.includes('aria-label="Close More"'))
  assert.ok(html.includes('safe-area-inset-bottom'))
  assert.ok(html.includes('.kineo-mobile-nav:has(details[open]){z-index:71}'), 'open tools clear existing install/push layers; verify in browser too')
  assert.ok(!html.includes('<form'))
})
console.log(passed + ' contract checks passed. Browser/visual approval remains pending.')
