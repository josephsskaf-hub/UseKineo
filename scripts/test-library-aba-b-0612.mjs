// Release B: real tabs, both read-only count endpoints, editor receipt and authenticated destinations.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import ts from 'typescript'

const require = createRequire(import.meta.url)
const { loader, read } = require('../docs/recreate-0911/test-recreate.cjs')
const tab = 'components/create/LibraryTab.tsx'
const tabs = 'components/create/CreateTabs.tsx'
const media = 'lib/ui/libraryMedia.ts'
const draftModule = 'lib/create/libraryFilmDraft.ts'
const presenter = 'components/ads/PessoaFalandoPainel.tsx'
const statusCard = 'components/HistoryActiveRenderCard.tsx'
const render = (component, props) => html(React.createElement(component, props))
const link = { __esModule: true, default: ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children) }
const raw = p => read(p).replace(/\r\n/g, '\n')
let assertions = 0
function check(value, message) { assert.ok(value, message); assertions++ }

function header(changes = {}) {
  function mount(signedIn, count, rendering = false, owner = 'A', current = false) {
    const hooks = { ...React, useState: () => [{ owner: 'A', count, rendering }, () => {}] }
    const controls = loader({ react: hooks, 'next/link': link,
      '@/components/AccountActorContext': { useAccountActor: () => owner },
      '@/components/InterfaceLanguage': { useUiCopy: () => text => text, UiLabel: ({ children }) => children },
    }, changes)(tabs).default
    return render(controls, { active: current ? null : 'film', signedIn, libraryActive: current })
  }
  const filled = mount(true, 3)
  check(!/ct-library-tab/.test(mount(false, 3)), 'visitor has no private tab')
  check(/<nav[^>]*>[\s\S]*data-create-tab="image"[\s\S]*href="\/library"[\s\S]*Library[\s\S]*<\/nav>/.test(filled), 'Library belongs to the product tabs')
  check(!/↗|target="_blank"/.test(filled), 'the route stays in the same tab')
  check(/class="ct-library-count">3</.test(filled), 'positive count displayed')
  for (const value of [0, null]) check(!mount(true, value).includes('ct-library-count'), 'no badge for zero or unknown')
  check(!mount(true, 3, false, 'B').includes('ct-library-count'), 'previous account hidden')
  check(/aria-label="Film in progress"/.test(mount(true, 0, true)) && !filled.includes('Film in progress'), 'clock only for an active render')
  check(/<a(?=[^>]*href="\/library")(?=[^>]*aria-current="page")[^>]*>/.test(mount(true, 1, false, 'A', true)), 'Library current in its own header')
}

const finished = { status: 'completed', video_url: 'https://example.invalid/film' }
const clip = { status: 'done', video_url: 'https://example.invalid/clip' }
const videos = [finished, { ...finished, status: 'processing' }, { ...finished, status: 'failed' }, { ...finished, video_url: null }]
const clips = [clip, { ...clip, label: 'Recreate' }, { ...clip, status: 'failed' }, { ...clip, status: 'processing' }, { ...clip, video_url: null }]

function collection(changes = {}) {
  const { playableLibraryCount, navigationCount } = loader({}, changes)(media)
  check(playableLibraryCount({ videos }, { clips }) === 3, 'one film, one clip, one Recreate')
  check(playableLibraryCount({ videos: [] }, { clips: [] }) === 0, 'empty library')
  check(playableLibraryCount({ videos, historyReliable: false }, { clips }) === null && playableLibraryCount({ videos }, null) === null, 'unreliable shelf is unknown')
  const packet = (owner, readyCount) => ({ owner, readyCount })
  check(navigationCount('A', packet('A', 1), packet('A', 2)) === 3, 'count receipts agree with shelf')
  check(navigationCount('A', packet('B', 1), packet('A', 2)) === null && navigationCount('A', packet('A', 1), packet('B', 2)) === null, 'both receipts belong to the same owner')
  for (const value of [null, -1, '0']) check(navigationCount('A', packet('A', value), packet('A', 2)) === null, 'invalid receipt hidden')
}

async function endpoints() {
  const owner = 'account-local'
  let signedIn = true, readError = false
  const readFilters = []
  const query = {
    eq(field, value) { readFilters.push([field, value]); return this },
    order() { return this },
    limit(n) { assert.equal(n, 1000); return readError ? { data: null, error: { message: 'offline fixture' } } : { data: videos, error: null } },
  }
  const db = { auth: { getUser: async () => ({ data: { user: signedIn ? { id: owner, email: 'local@example.invalid' } : null } }) },
    from(table) { assert.equal(table, 'videos'); return { select(columns) { assert.equal(columns, 'status,video_url'); return query } } } }
  const noop = () => []
  const stubs = {
    'next/server': { NextResponse: { json: (body, init) => Response.json(body, init) } },
    '@/lib/supabase/server': { createClient: () => db },
    '@/lib/jwtSkewFallback': { isJwtSkewError: () => false },
    '@/lib/clips/clipServer': { loadClipAccount: () => ({}), clipsAdmin: () => ({}), engineAccessFor: () => noop,
      listClips: (_db, id) => { assert.equal(id, owner); return readError ? null : clips },
      clipCatalogFor: noop, lockedClipEnginesFor: noop, publicClipsForViewer: () => { throw new Error('count returned media') } },
    '@/lib/clips/clipFlow': {}, '@/lib/internalAccounts': { isInternalEmail: () => false },
    '@/lib/clips/clipLaunch': {}, '@/lib/clips/clipLaunchAccess': { clipsVisible: id => !!id },
    '@/lib/clips/clipEffects': { clipEffectsVisible: () => false }, '@/lib/clips/faceRemix': { faceRemixVisible: () => false },
    '@/lib/serverEvents': {}, '@/lib/growth/homeClipsFirstServer': {}, '@/lib/clips/clipMeasurement': {},
    '@/lib/requestIdentity': {}, '@/lib/clips/freeClipNotice': {},
  }
  const load = loader(stubs)
  for (const [path, expected] of [['videos', 1], ['clips', 2]]) {
    const { GET } = load('app/api/' + path + '/route.ts')
    const request = new Request('https://example.invalid/api/' + path + '?limit=1000&view=library-count')
    signedIn = true; readError = false
    const success = await GET(request)
    assert.deepEqual(await success.json(), { owner, readyCount: expected }, 'server count never returns private content')
    check(success.headers.get('cache-control')?.includes('no-store'), 'response remains private and uncached')
    readError = true
    const failed = await GET(request)
    check(!failed.ok && (await failed.json()).readyCount == null, 'failed read never reports zero')
    signedIn = false
    const guest = await GET(request)
    check(!guest.ok && (await guest.json()).readyCount == null, 'guest gets no count')
  }
  assert.deepEqual(readFilters, [['user_id', owner], ['user_id', owner]])
}

function film(changes = {}) {
  const receipt = loader({ '@/lib/analytics': {} }, changes)(draftModule)
  const values = new Map()
  const location = { search: '?utm_source=local', hash: '' }
  const previousWindow = globalThis.window
  globalThis.window = { location, sessionStorage: { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k,v), removeItem: k => values.delete(k) } }
  const draft = { text: 'A carta chegou a Cádiz.\nA raposa abre o mapa & volta.', duration: 35, aspect: '16:9', language: 'pt', engine: 'seedance', verbatim: true, look: 'anime', dialogue: null, camera: 'locked' }
  try {
    receipt.leaveFilmForLibrary('A', draft); location.search = ''
    assert.deepEqual(receipt.takeLibraryFilmDraft('A'), draft, 'text and settings restored')
    check(receipt.takeLibraryFilmDraft('A') === null, 'one-time draft')
    const signupUrl = '?draft=00000000-0000-4000-8000-000000000001&volta=1'
    location.search = signupUrl
    receipt.leaveFilmForLibrary('A', { ...draft, text: '' })
    assert.deepEqual(receipt.takeLibraryFilmDraft('A'), { ...draft, text: '' }, 'an intentional empty edit retains settings on the original signup URL')
    receipt.leaveFilmForLibrary('A', draft); check(receipt.takeLibraryFilmDraft('B') === null, 'another account cannot restore draft')
    receipt.leaveFilmForLibrary('A', draft); location.search = '?ideia=nova'
    check(receipt.takeLibraryFilmDraft('A') === null, 'new explicit entry wins')
    receipt.leaveFilmForLibrary('A', draft)
    for (const [k,v] of values) values.set(k, JSON.stringify({ ...JSON.parse(v), at: Date.now() - 7200001 }))
    check(receipt.takeLibraryFilmDraft('A') === null, 'expired draft stays expired')
  } finally { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow }
}

function delivery(changes = {}) {
  let index = 0
  const pedido = { id: 'fixture', url: '/api/ads/pessoa-falando/acompanhar?pedido=x' }
  const hooks = { ...React, useState: initial => [index++ === 13 ? pedido : initial, () => {}] }
  const painel = loader({ react: hooks }, changes)(presenter).default
  const screen = render(painel, {})
  check(/data-pf-passo="pronto"/.test(screen) && /href="\/library">Open Library</.test(screen) && !screen.includes('acompanhar?'), 'presenter opens the page, never its JSON receipt')
  function active(fase) {
    let first = true
    const react = { ...React, useState: initial => { if (first) { first = false; return [{ fase, comecouEmMs: Date.now() }, () => {}] } return React.useState(initial) } }
    const component = loader({ react, 'next/navigation': { useRouter: () => ({}) }, '@/lib/analytics': {} }, changes)(statusCard).default
    return render(component, { children: 'No videos yet' })
  }
  const making = active('rendering')
  check(making.includes('Your film is being made') && !making.includes('No videos yet'), 'in-progress excludes empty state')
  check(active('quieto').includes('No videos yet') && !active('checking').includes('No videos yet') && !active('unavailable').includes('No videos yet'), 'only a confirmed empty shelf is called empty')
}

function localizedLabels(changes = {}) {
  const load = loader({}, changes)
  const refinement = JSON.parse(raw('lib/ui/refinementCopy.json'))
  for (const copy of Object.values(refinement)) {
    check(!Object.keys(copy).some(label => /^my videos(?: ↗)?$/i.test(label)), 'old label in a locale menu')
  }
  const translations = {
    de: load('lib/ui/interface/de').DICT.Library,
    fr: load('lib/ui/interface/fr').DICT.Library,
    es: load('lib/ui/interfaceLabels').INTERFACE_ES.Library,
  }
  assert.deepEqual(translations, { de: 'Bibliothek', fr: 'Bibliothèque', es: 'Biblioteca' }, 'localized Library label')
}

function surfaces() {
  const entries = [
    ['components/create/CaixaNovaDoFilme.tsx', '<CreateTabs'], ['components/create/CreateShell.tsx', '<CreateTabs'],
    ['components/create/CreateMolduraTopo.tsx', '<CreateTabs'], ['components/create/AdsMoldura.tsx', '<CreateTabs'],
    ['components/create/ClipNaMoldura.tsx', '<CreateTabs'], ['components/create/ClipRecreateJuntos.tsx', '<CreateTabs'],
    ['components/create/ClipTemplateWorkspace.tsx', '<CreateTabs'], ['app/recreate/RecreateClient.tsx', '<CreateTabs'],
    ['app/recreate-preview/SeuVideoRecreateClient.tsx', '<LibraryTab'],
    ['components/Sidebar.tsx', 'sidebarNavItems'], ['components/MobileNav.tsx', 'FOCUSED_WORKSPACE_NAV.map'],
    ['lib/ui/accountMenu.ts', "href: '/library'"], ['app/checkout/success/page.tsx', 'href="/library"'],
    ['app/recreate-preview/SeuVideoRecreateClient.tsx', 'href="/library">Check Library'],
    ['app/(dashboard)/library/LibraryClient.tsx', 'clps.slice(0, 6)'],
    ['components/studio/StudioSimples.tsx', 'leaveFilmForLibrary(actor,'], ['components/studio/StudioSimples.tsx', 'takeLibraryFilmDraft(actor, checkoutId)'],
  ]
  for (const [file, target] of entries) check(raw(file).includes(target), file + ' missing ' + target)
  const editor = raw('components/studio/StudioSimples.tsx')
  check(editor.includes('const checkoutId = checkoutParam ?? undefined') && editor.includes('const saved = libraryReturn ?? (draftId') &&
    editor.includes('!libraryReturn && draftId && draftId === restoredDraft.current'), 'the current edit outranks an older signup snapshot on Back')
  const names = execFileSync('git', ['ls-files', '-z', 'app','components','lib'], {encoding:'utf8', maxBuffer:8e6}).split('\0')
  const old = /\bmy videos\b/i
  const allowed = new Set(['Can I make my videos sharper?', 'Can I use the voices in my videos?', 'Does quso.ai publish my videos for me?', 'Filmes — Make my videos / Studio', 'Filmes (Make my videos)', 'sitelink "My Videos Library" (vercel.app/my-videos)'])
  for (const file of names.filter(n => /\.[tj]sx?$/.test(n))) {
    const source = raw(file)
    if (!old.test(source)) continue
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, false)
    function walk(node) {
      if (ts.isStringLiteralLike(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
        const value = node.text.trim()
        if (old.test(value)) check(allowed.has(value), file + ': former Library label — ' + value)
      }
      ts.forEachChild(node, walk)
    }
    walk(ast)
  }
}

function mutant(label, file, before, after, exercise, reason) {
  const original = raw(file)
  assert.equal(original.split(before).length, 2, label + ' needs an exact source anchor')
  assert.throws(() => exercise({ [file]: original.replace(before, after) }), reason, label + ' survived')
  console.log('✓ mutant · ' + label)
}

header(); collection(); film(); delivery(); localizedLabels(); surfaces(); await endpoints()
mutant('guest sees private tab', tabs, 'signedIn && <LibraryTab', 'true && <LibraryTab', header, /visitor has no private tab/)
mutant('link falls back to history', tab, 'href="/library"', 'href="/history"', header, /belongs to the product tabs/)
mutant('zero badge', tab, 'status.count > 0', 'status.count >= 0', header, /no badge for zero/)
mutant('stale badge after switching owner', tab, 'snapshot?.owner === owner', 'snapshot?.owner', header, /previous account hidden/)
mutant('failed clips counted', media, "clip.status === 'done'", "clip.status === 'failed'", collection, /one film, one clip/)
mutant('second owner receives the draft', draftModule, 'receipt?.owner !== owner', 'false', film, /another account cannot restore/)
mutant('presenter opens the status API', presenter, 'href="/library">Open Library', 'href={pedido.url}>Open Library', delivery, /never its JSON receipt/)
mutant('render also shows empty message', statusCard, 'if (estado.fase === \'quieto\') return', 'if (estado.fase === \'rendering\' || estado.fase === \'quieto\') return', delivery, /in-progress excludes empty/)
mutant('previous French label returns to the navigation', 'lib/ui/interface/fr.ts', "'Library': 'Bibliothèque'", "'Library': 'Mes vidéos'", localizedLabels, /localized Library label/)
console.log('Library B · positive controls passed, 9/9 specific mutants killed')
