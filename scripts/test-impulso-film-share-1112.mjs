import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const policy = 'lib/growth/impulsoFilmShare1112.ts'
const page = 'app/v/[id]/page.tsx'
const readyScreen = 'app/(dashboard)/generate/GenerateClient.tsx'
const caption = 'Made from one sentence with Kineo'
const shareUrl = 'https://www.usekineo.com/free?utm_source=film_share&utm_campaign=impulso&utm_medium=social'
const editorHref = '/create/film?utm_source=film_share&utm_campaign=impulso&utm_medium=referral'
const id = '00000000-0000-4000-8000-000000000021'
const film = { title: 'The lighthouse of glass', playbackUrl: '/sample.mp4', paragraphs: [], hashtags: [] }

const renderPage = async (result, replacements = {}) => {
  const Null = () => null
  const load = offlineModules({
    replacements,
    mocks: {
      'components/library/cinema14.css': {},
      'lib/publicVideos.ts': { getPublicVideoResult: async () => result, PUBLIC_BASE_URL: 'https://www.usekineo.com' },
      'lib/scriptLibrary.ts': { getRelatedScripts: async () => ({ vertical: null, related: [] }) },
      'lib/remixPaginas3110Server.ts': { getPublicVideoEngineUsed: async () => null },
      'app/v/[id]/ShareVideoButton.tsx': { __esModule: true, default: Null },
      'app/v/[id]/SharePageBeacon.tsx': { __esModule: true, default: Null },
      'components/growth/MrrShareFooter.tsx': { __esModule: true, default: Null },
    },
  })
  const tree = await load(page).default({ params: { id } })
  return renderToStaticMarkup(tree)
}

async function assertEditableReferral(replacements) {
  const html = await renderPage({ status: 'ok', video: film }, replacements)
  const actual = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>Create your own version →<\/a>/g)]
    .map(([, href]) => href.replaceAll('&amp;', '&'))
  assert.equal(actual.length, 2)
  for (const href of actual) {
    const u = new URL(href, 'https://www.usekineo.com')
    assert.equal(u.pathname, '/create/film')
    assert.equal(u.searchParams.get('ideia'), film.title)
    const { filmEntry } = offlineModules({ mocks: { 'lib/analytics.ts': {} } })('lib/create/publicEditor.ts')
    for (const visitor of [true,false]) assert.equal(filmEntry(Object.fromEntries(u.searchParams),visitor,true).text,film.title)
    assert.equal(u.searchParams.get('utm_campaign'), 'public_video_remake')
    assert.equal(u.searchParams.get('utm_content'), id)
    assert.equal(u.searchParams.has('autostart'), false)
  }
  const blank = html.match(/<a\b[^>]*href="([^"]+)"[^>]*>Start with a blank idea<\/a>/)?.[1]
  assert.equal(blank?.replaceAll('&amp;', '&'), editorHref, 'Blank alternative must stay blank')
}
await assertEditableReferral()
const expired = await renderPage({ status: 'ok', video: { ...film, playbackUrl: null } })
assert.doesNotMatch(expired, /utm_campaign=impulso|Start with a blank idea/)
await assert.rejects(() => renderPage({ status: 'missing' }), /NEXT_NOT_FOUND/)

const { shareImpulsoFilm, IMPULSO_FILM_SHARE_TEXT, IMPULSO_FILM_SHARE_URL } = offlineModules({ globals: { Error } })(policy)
assert.equal(IMPULSO_FILM_SHARE_TEXT, caption + '\n' + shareUrl)
let copied, shared
const copy = async value => { copied = value }
assert.equal(await shareImpulsoFilm({ nativeShare: async data => { shared = data }, copy }), 'shared')
assert.equal(shared.text, caption)
assert.equal(shared.url, shareUrl)
assert.deepEqual(Object.keys(shared).sort(), ['text', 'url'], 'No private file, title or media link in the share')
assert.equal(copied, undefined)
assert.equal(await shareImpulsoFilm({ copy }), 'copied')
assert.equal(copied, IMPULSO_FILM_SHARE_TEXT)
copied = undefined
assert.equal(await shareImpulsoFilm({
  nativeShare: async () => { throw Object.assign(new Error(), { name: 'AbortError' }) }, copy,
}), 'cancelled')
assert.equal(copied, undefined)
assert.equal(await shareImpulsoFilm({ nativeShare: async () => { throw Error() }, copy }), 'copied')
assert.equal(await shareImpulsoFilm({ copy: async () => { throw Error() } }), 'manual')

const { filmParamsSupported } = offlineModules()('lib/create/entry.ts')
const { filmEntry } = offlineModules()('lib/create/publicEditor.ts')
const url = new URL(editorHref, 'https://www.usekineo.com')
assert.equal(url.pathname, '/create/film')
assert.equal(filmParamsSupported(url.searchParams, { arrival: true }), true)
assert.equal(filmEntry(Object.fromEntries(url.searchParams), true, true).text, '')
const Editor = () => null
const editorMocks = Object.fromEntries([
  'components/create/KidsCartoonNaCaixa.tsx', 'components/kidsCartoon/KidsVendaPanel.tsx',
  'components/create/CreateShell.tsx', 'app/(dashboard)/ads/v2/AdsV2Workspace.tsx',
  'components/ads/PessoaFalandoPainel.tsx', 'app/create/[tab]/AbaComChegada.tsx',
  'components/StudioIdeaArrival.tsx', 'components/create/ClipNaMoldura.tsx',
].map(path => [path, { __esModule: true, default: () => null }]))
for (const user of [null, { id, email: 'viewer@example.invalid' }]) {
  const editorPage = 'app/create/[tab]/page.tsx'
  const createPage = offlineModules({
    replacements: { [editorPage]: source(editorPage).replace("import { cookies, headers } from 'next/headers'", '') },
    globals: { headers: () => new Headers(), cookies: () => ({ get() {} }) },
    mocks: {
    ...editorMocks,
    'components/create/StudioNaMoldura.tsx': { __esModule: true, default: Editor },
    'lib/siteNovoServer.ts': { isSiteNovoExposedForEmail: () => false },
    'lib/supabase/server.ts': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) },
  } })(editorPage).default
  const tree = await createPage({ params: { tab: 'film' }, searchParams: Object.fromEntries(url.searchParams) })
  // o editor pode vir dentro de mais um provedor (o aviso do filme pronto de quem está logado)
  const achar = n => Array.isArray(n) ? n.map(achar).find(Boolean) : n?.type === Editor ? n : n?.props ? achar(n.props.children) : undefined
  const actualEditor = achar(tree)
  assert(actualEditor, 'Campaign link must mount the real Film route')
  assert.equal(actualEditor.props.ideiaInicial, '')
  assert.equal(actualEditor.props.entry.text, '')
}

const serverEvents = []
class TestResponse {
  constructor(_body, init) {
    this.status = init.status
    this.headers = new Headers(init.headers)
    this.cookieNames = []
    this.cookies = { set: name => this.cookieNames.push(name) }
  }
  static redirect(url, status) {
    return new TestResponse(null, { status, headers: { Location: String(url) } })
  }
}
const { GET } = createOfflineLoader({
  globals: { setTimeout, clearTimeout },
  mocks: {
    'next/server': { NextResponse: TestResponse },
    '@/lib/serverEvents': { writeServerEvent: async event => { serverEvents.push(event.name); return true } },
  },
})('app/free/route.ts')
const getFree = url => GET({ nextUrl: new URL(url), headers: new Headers(), cookies: { get() {} } })
async function assertSharedLanding(link) {
  const firstEvent = serverEvents.length
  const redirect = await getFree(link)
  assert.equal(redirect.status, 307)
  const home = new URL(redirect.headers.get('Location'))
  assert.equal(home.pathname, '/')
  assert.equal(home.searchParams.get('utm_source'), 'film_share', 'Social visit must be attributed to film_share')
  assert.equal(home.searchParams.get('utm_medium'), 'social')
  assert.equal(home.searchParams.get('utm_campaign'), 'impulso')
  assert.deepEqual(redirect.cookieNames, [], 'No watermark cookie on a sharing visit')
  assert.deepEqual(serverEvents.slice(firstEvent), [], 'No watermark event on a sharing visit')
  return home.href
}
const socialLanding = await assertSharedLanding(IMPULSO_FILM_SHARE_URL)
const typed = await getFree('https://www.usekineo.com/free')
assert.equal(typed.status, 307)
assert.equal(new URL(typed.headers.get('Location')).search, '?utm_source=watermark&utm_medium=video&utm_campaign=free_fast')
assert.deepEqual(typed.cookieNames, ['kineo_wm_src'])
assert.deepEqual(serverEvents, ['watermark_landing'])
await assert.rejects(
  () => assertSharedLanding(IMPULSO_FILM_SHARE_URL.replace('utm_source=film_share&', '')),
  /Social visit must be attributed/,
)

function assertDownloadFirst(text) {
  const download = text.indexOf('data-testid="done-download-top"')
  const share = text.indexOf('<ImpulsoFilmShareButton')
  assert(download >= 0 && share > download, 'Download first; share mounted once')
  assert.equal(text.indexOf('<ImpulsoFilmShareButton', share + 1), -1)
}
const screen = source(readyScreen)
assertDownloadFirst(screen)
function assertNativeOnTouch(text) {
  const mediaQuery = text.match(/const nativeShare = window\.matchMedia\('([^']+)'\)/)?.[1]
  assert.equal(mediaQuery, '(pointer: coarse)', 'Sharing on touch must work in portrait and landscape')
  assert.match(text, /typeof navigator\.share === 'function'/, 'Native sharing requires capability')
}
const shareButton = source('components/growth/ImpulsoFilmShareButton.tsx')
assertNativeOnTouch(shareButton)
const narrowShare = shareButton.replace("'(pointer: coarse)'", "'(max-width: 767px) and (pointer: coarse)'")
assert.notEqual(narrowShare, shareButton)
assert.throws(() => assertNativeOnTouch(narrowShare), /portrait and landscape/)
const moved = screen.replace('data-testid="done-download-top"', 'data-testid="moved"')
assert.throws(() => assertDownloadFirst(moved), /Download first/)
for (const bad of [
  editorHref.replace('referral', 'social'),
  editorHref.replace('utm_source=film_share&', ''),
  editorHref + '&ideia=secret',
]) {
  const changed = source(policy).replace(editorHref, bad)
  assert.notEqual(changed, source(policy))
  await assert.rejects(() => assertEditableReferral({ [policy]: changed }), /Blank alternative/)
}
console.log('LANDINGS ' + JSON.stringify([socialLanding, url.href]))
console.log('PASS · native/copy/cancel, /free film_share and direct control, blank Film, private 404, 6/6 mutants')
