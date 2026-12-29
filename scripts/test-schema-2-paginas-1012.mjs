// As duas fotos antigas chegam à página ativa, sem indexar endereços retirados.
// A página de horas conserva os três blocos e a resposta visível.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const Stub = ({ children }) => React.createElement('div', null, children ?? null)

const MOCKS = {
  'lib/supabase/server.ts': {
    __esModule: true,
    createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
  },
  'components/Footer.tsx': { __esModule: true, default: Stub },
  'components/seo/PaginaClara.tsx': { PaginaClaraTopo: Stub },
  'components/AccountActorContext.tsx': { useAccountActor: () => null },
  'lib/analytics.ts': { trackEvent() {} },
  'app/effects/EffectPageClient.tsx': { __esModule: true, default: Stub },
  'lib/recreate/access.ts': { __esModule: true, recreateVisible: () => false },
  'components/OrganicCtaLink.tsx': {
    __esModule: true,
    default: ({ children, href }) => React.createElement('a', { href }, children),
  },
}

function extractJsonLd(html) {
  const blocks = []
  const re = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g
  let m
  while ((m = re.exec(html)) !== null) {
    blocks.push(JSON.parse(m[1]))
  }
  return blocks
}

function stripScripts(html) {
  return html.replace(/<script[\s\S]*?<\/script>/g, '')
}

async function verify(replacements = {}) {
  const load = offlineModules({ replacements, mocks: MOCKS })
  const pagesMod = load('lib/clips/clipEffectPages.ts')
  const EffectPage = load('app/effects/EffectPage.tsx').default
  const WatchHoursPage = load('app/do-shorts-count-toward-4000-watch-hours/page.tsx').default

  const effects = load('lib/clips/clipEffects.ts')
  const target = 'NEXT_REDIRECT:/ai-photo-to-video'
  for (const slug of ['restore-old-photo', 'bring-to-life']) {
    assert.equal(pagesMod.effectPage(slug), null)
    for (const lang of [undefined, ...pagesMod.EFFECT_PAGE_LANGUAGES]) {
      const route = load(lang ? 'app/effects/[slug]/[lang]/page.tsx' : 'app/effects/[slug]/page.tsx')
      const req = { params: { slug, lang } }
      assert.throws(() => route.generateMetadata(req), e => e.message === target, 'R1 metadata ' + slug)
      await assert.rejects(async () => {
        const el = route.default(req)
        return el.type(el.props)
      }, e => e.message === target, 'R1 destino ' + slug)
    }
    const old = effects.clipEffectByKey(slug.replaceAll('-', '_'))
    assert.equal(pagesMod.effectPageJsonLd(old, 'en'), null, 'R1 sem JSON-LD antigo')
  }
  const page = load('app/ai-photo-to-video/page.tsx')
  const html = renderToStaticMarkup(React.createElement(page.default))
  const blocks = extractJsonLd(html)
  assert.deepEqual(blocks.map(b => b['@type']).sort(), ['FAQPage', 'SoftwareApplication'], 'R1 schema da página ativa')
  const app = blocks.find(b => b['@type'] === 'SoftwareApplication')
  assert.equal(app.url, 'https://www.usekineo.com/ai-photo-to-video')
  assert.equal(app.url, page.metadata.alternates.canonical)
  assert.doesNotMatch(JSON.stringify(blocks), /\/effects\/(restore-old-photo|bring-to-life)/)
  const visible = stripScripts(html).replaceAll('&#x27;', "'").replaceAll('&amp;', '&').replaceAll('&quot;', '"')
  const questions = blocks.find(b => b['@type'] === 'FAQPage').mainEntity
  assert.ok(questions.length >= 4 && questions.every(q => visible.includes(q.name) && visible.includes(q.acceptedAnswer.text)), 'R1 FAQ da página ativa')

  // R2: ZERO expansion to any other effect (explicit check on hug, pet-xmas-tree, and every other public effect)
  const allPublic = pagesMod.publicEffectPages()
  const nonRestore = allPublic.filter((e) => e.key !== 'restore_old_photo')
  assert.ok(nonRestore.length >= 2, 'R2 non-restore public effects exist to guard against expansion')
  for (const eff of nonRestore) {
    assert.equal(
      pagesMod.effectPageJsonLd(eff, 'en'),
      null,
      `R2 effectPageJsonLd refuses expansion to ${eff.key}`,
    )
  }
  for (const slug of ['hug', 'pet-xmas-tree']) {
    if (pagesMod.effectPage(slug)) {
      const el = await EffectPage({ slug, lang: 'en' })
      const html = renderToStaticMarkup(el)
      assert.equal(extractJsonLd(html).length, 0, `R2 /effects/${slug} emits 0 JSON-LD scripts`)
    }
  }

  // R3: /do-shorts-count-toward-4000-watch-hours emits FAQPage (verbatim) + Article + BreadcrumbList
  const watchHtml = renderToStaticMarkup(React.createElement(WatchHoursPage))
  const watchVisible = stripScripts(watchHtml)
  const watchBlocks = extractJsonLd(watchHtml)
  const watchTypes = watchBlocks.map((b) => b['@type']).sort()
  assert.deepEqual(watchTypes, ['Article', 'BreadcrumbList', 'FAQPage'], 'R3 4000-watch-hours emits Article + BreadcrumbList + FAQPage')

  const faq = watchBlocks.find((b) => b['@type'] === 'FAQPage')
  assert.equal(faq.mainEntity.length, 1, 'R3 4000-watch-hours 1 FAQ item')
  assert.ok(watchVisible.includes(faq.mainEntity[0].name), 'R3 4000-watch-hours FAQ question appears verbatim in visible HTML')
  assert.ok(watchVisible.includes(faq.mainEntity[0].acceptedAnswer.text), 'R3 4000-watch-hours FAQ answer appears verbatim in visible HTML')

  const art = watchBlocks.find((b) => b['@type'] === 'Article')
  assert.equal(art.datePublished, '2026-11-17', 'R3 4000-watch-hours datePublished')
  assert.equal(art.dateModified, '2026-12-10', 'R3 4000-watch-hours dateModified')
  assert.equal(art.mainEntityOfPage, 'https://www.usekineo.com/do-shorts-count-toward-4000-watch-hours', 'R3 4000-watch-hours canonical')
}

await verify()
console.log('PASS verify: photo redirects + active FAQ and SoftwareApplication + 0 JSON-LD on other effects + 4000-watch-hours FAQ+Article+Breadcrumb')

const sub = (file, from, to) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor in ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const mutants = [
  [
    'M7 perde a ferramenta ativa',
    () => sub('lib/clips/clipEffects.ts', "? '/ai-photo-to-video' : '/recreate'", "? '/recreate' : '/recreate'"),
    'R1 metadata',
  ],
  [
    'M1 perde o schema da ferramenta',
    () => sub('app/ai-photo-to-video/page.tsx', "'@type': 'SoftwareApplication'", "'@type': 'VideoObject'"),
    'R1 schema da página ativa',
  ],
  [
    'M8 publica JSON-LD de um efeito retirado',
    () => sub('lib/clips/clipEffectPages.ts', 'if (!CLIP_EFFECTS.includes(effect)) return null', ''),
    'R1 sem JSON-LD antigo',
  ],
  [
    'M2 effectPageJsonLd remove guarda de allowlist e expande para todos os efeitos',
    () =>
      sub(
        'lib/clips/clipEffectPages.ts',
        "  if (!Object.hasOwn(EFFECT_JSONLD_UPLOAD_DATES, effect.key)) return null\n  const uploadDate = EFFECT_JSONLD_UPLOAD_DATES[effect.key]",
        "  const uploadDate = EFFECT_JSONLD_UPLOAD_DATES[effect.key] ?? '2026-10-05'",
      ),
    'R2 effectPageJsonLd refuses expansion to',
  ],
  [
    'M3 EFFECT_JSONLD_UPLOAD_DATES adiciona hug com data 2026-10-05 sem prova',
    () =>
      sub(
        'lib/clips/clipEffectPages.ts',
        "export const EFFECT_JSONLD_UPLOAD_DATES: Readonly<Record<string, string>> = {\n  restore_old_photo: '2026-10-05',\n}",
        "export const EFFECT_JSONLD_UPLOAD_DATES: Readonly<Record<string, string>> = {\n  restore_old_photo: '2026-10-05',\n  hug: '2026-10-05',\n}",
      ),
    'R2 effectPageJsonLd refuses expansion to hug',
  ],
  [
    'M4 4000-watch-hours remove FAQPage',
    () => sub('app/do-shorts-count-toward-4000-watch-hours/page.tsx', 'JSON.stringify(faqJsonLd)', 'JSON.stringify(articleJsonLd)'),
    'R3 4000-watch-hours emits Article + BreadcrumbList + FAQPage',
  ],
  [
    'M5 4000-watch-hours inventa resposta FAQ fora do HTML visível',
    () =>
      sub(
        'app/do-shorts-count-toward-4000-watch-hours/page.tsx',
        "acceptedAnswer: { '@type': 'Answer', text: answer },",
        "acceptedAnswer: { '@type': 'Answer', text: 'Invented answer not visible on page.' },",
      ),
    'R3 4000-watch-hours FAQ answer appears verbatim in visible HTML',
  ],
  [
    'M6 4000-watch-hours regressa dateModified para 2026-11-17',
    () => sub('app/do-shorts-count-toward-4000-watch-hours/page.tsx', "const DATE_MODIFIED = '2026-12-10'", "const DATE_MODIFIED = '2026-11-17'"),
    'R3 4000-watch-hours dateModified',
  ],
]

for (const [name, mutate, expectedPrefix] of mutants) {
  await assert.rejects(
    async () => verify(mutate()),
    (err) => err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(expectedPrefix),
    `mutant "${name}" must fail with "${expectedPrefix}"`,
  )
  console.log(`PASS mutant ${name} -> ${expectedPrefix}`)
}

console.log('PASS test-schema-2-paginas-1012: 2 pages + anti-expansion verified + 8/8 mutants killed')
