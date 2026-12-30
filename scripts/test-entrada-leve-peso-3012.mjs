// Estimativa offline. Não compila, não lê caches e não baixa objetos do Git.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { posix } from 'node:path'
import { gzipSync } from 'node:zlib'

const steps = [
  ['components/showcase/ShowcaseLabel.tsx'],
  ['components/homeZero/Palco.tsx', 'components/seo/AberturaDaPagina.tsx', 'lib/home/twoDoorsShowcase.ts'],
  ['components/video/ReturnFilm2912.tsx', 'components/SiteClient.tsx'],
  ['components/home/WatchVisitorHome.tsx'],
]
const pages = ['app/page.tsx', 'app/free-ai-shorts/[niche]/page.tsx', 'app/ai-video-generator/for/[slug]/page.tsx', 'app/create/[tab]/page.tsx']
const base = '679627a87871dd77f046b67ebf8635b2f6788cd3'
const previous = new Map(steps.flat().map(file => [file, execFileSync('git', ['show', base + ':' + file],
  { encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } })]))

// Mesmo renderizador e mesmos substitutos nos dois lados. Exclui o empacotador do Next.
if (process.argv.includes('--html')) {
  const { offlineModules, React, renderToStaticMarkup } = await import('./gpt24h-offline-support.mjs')
  const mocks = {
    'lib/siteNovoContext.tsx': { useSiteNovoActive: () => true },
    'lib/siteNovoContext.ts': { useSiteNovoActive: () => true },
    'lib/scriptLibrary.ts': { SCRIPT_VERTICAL_SLUGS: ['horror'] },
    'lib/analytics.ts': { trackEvent: assert.fail, trackClosedEvent: assert.fail, rememberSignupCampaign() {} },
    'lib/supabase/client.ts': { createClient: assert.fail },
    'lib/gptHandoff.ts': {},
    'components/ConsentManager.tsx': { __esModule: true, default: () => null, PrivacyChoicesLink: ({ children }) => children },
  }
  function markup(replacements) {
    const m = offlineModules({ mocks, replacements })
    const root = m('components/SiteClient').default
    return [
      ['components/home/HomeTwoFormatShowcase', { signedIn: false, openingOwner: null }],
      [pages[1], { params: { niche: 'cartoon' } }],
      [pages[2], { params: { slug: 'text-to-video' } }],
      [pages[2], { params: { slug: 'story-videos' } }],
      ['components/home/WatchVisitorHome', { preview: true }],
    ].map(([file, props]) => renderToStaticMarkup(React.createElement(root, { offer: {} },
      React.createElement(m(file).default, props))))
  }
  const before = markup(Object.fromEntries(previous)), after = markup({})
  before.forEach((html, i) => assert.ok(html && html === after[i], 'HTML divergente na amostra ' + i))
  console.log('SSR idêntico', before.map(html => html.length))
}

const current = new Map()
const edges = new Map()
function dependencies(file, src) {
  const key = file + (previous.has(file) ? ':base' : ':local')
  if (edges.has(key)) return edges.get(key)
  const paths = []
  for (const [, name] of src.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^;'"/]*?\s+from\s*)?['"]([.@][^'"]+)['"]/gm)) {
    const path = name.startsWith('@/') ? name.slice(2) : posix.join(posix.dirname(file), name)
    const next = ['.tsx', '.ts', '/index.ts', '/index.tsx'].map(ext => path + ext).find(f => existsSync(f))
    if (next) paths.push(next)
  }
  edges.set(key, paths)
  return paths
}

function graph(page) {
  const server = new Set(), client = new Map()
  function visit(file, browser) {
    if (client.has(file) || (!browser && server.has(file))) return
    if (!current.has(file)) current.set(file, readFileSync(file, 'utf8'))
    const s = (previous.get(file) ?? current.get(file)).replaceAll('\r', '')
    const active = browser || /^\s*['"]use client['"]/m.test(s)
    if (active) client.set(file, s)
    else server.add(file)
    for (const child of dependencies(file, s)) visit(child, active)
  }
  visit('app/layout.tsx', false)
  visit(page, false)
  return client
}

function bytes(modules) {
  const code = [...modules.keys()].sort().map(f => modules.get(f)
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/[^\n]*/gm, '').replace(/\s+/g, ' ')).join('\n')
  return gzipSync(code, { level: 6 }).length
}
const samples = [pages.map(graph)]
for (const step of steps) {
  for (const file of step) previous.delete(file)
  samples.push(pages.map(graph))
}
for (const [i, page] of pages.entries()) {
  const sizes = samples.map(sample => bytes(sample[i]))
  const last = samples.at(-1)[i]
  console.log(page, sizes.join(' → '), 'B', sizes.slice(1).map((s, k) => (sizes[k] - s) / 1000), 'KB')
  for (const path of ['lib/showcaseCopy.ts', 'components/CheckoutResumeBanner.tsx', 'components/video/ReturnFilmVisit2912.tsx',
    'components/billing/CreditBalanceNotice.tsx', 'components/home/WatchVisitorHomeView.tsx']) assert.ok(!last.has(path), page + ' → ' + path)
  if (i === 1 || i === 2) assert.ok(!last.has('lib/home/twoDoorsShowcase.ts'))
  for (const name of ['SourceCapture', 'VisitPageSignal', 'VisitStaySignal', 'NavClickTelemetry', 'CheckoutStalledCta']) {
    assert.ok(last.has('components/' + name + '.tsx'), name)
  }
}
