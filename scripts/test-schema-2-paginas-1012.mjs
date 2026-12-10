// Guardião offline KINEO-SCHEMA-2-PAGINAS-1012 (VOLTA restrita a restore-old-photo):
// Prova:
//   R1. /effects/restore-old-photo emite BreadcrumbList + VideoObject (uploadDate=2026-10-05
//       provado em KINEO-PREVIAS-EFEITOS-2026-10-05), sem FAQPage inventado.
//   R2. NENHUM outro efeito público (incl. hug de 30/10 e pet_xmas_tree de 29/10) recebe
//       JSON-LD ou carimbo 2026-10-05 (effectPageJsonLd retorna null; EffectPage emite 0 scripts).
//   R3. /do-shorts-count-toward-4000-watch-hours emite FAQPage (verbatim no HTML visível sem <script>),
//       Article (datePublished=2026-11-17, dateModified=2026-12-10) e BreadcrumbList.
//   R4. 6 mutantes reais (incluindo expansão para outros efeitos) são mortos.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const Stub = ({ children }) => React.createElement('div', null, children ?? null)

const MOCKS = {
  'lib/supabase/server.ts': {
    __esModule: true,
    createClient: () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }),
  },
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

  // R1: /effects/restore-old-photo emits BreadcrumbList + VideoObject (uploadDate 2026-10-05), no FAQPage
  const restoreEl = await EffectPage({ slug: 'restore-old-photo', lang: 'en' })
  const restoreHtml = renderToStaticMarkup(restoreEl)
  const restoreBlocks = extractJsonLd(restoreHtml)
  const restoreTypes = restoreBlocks.map((b) => b['@type']).sort()
  assert.deepEqual(restoreTypes, ['BreadcrumbList', 'VideoObject'], 'R1 restore-old-photo emits BreadcrumbList + VideoObject only')

  const video = restoreBlocks.find((b) => b['@type'] === 'VideoObject')
  assert.equal(video.uploadDate, '2026-10-05', 'R1 restore-old-photo VideoObject uploadDate is 2026-10-05')
  assert.equal(video.contentUrl, 'https://www.usekineo.com/previews/efeito-restore_old_photo.mp4', 'R1 restore-old-photo contentUrl')
  assert.deepEqual(video.thumbnailUrl, ['https://www.usekineo.com/posters/efeito-restore_old_photo.webp'], 'R1 restore-old-photo thumbnailUrl')
  assert.equal(video.duration, 'PT5S', 'R1 restore-old-photo duration PT5S')
  assert.equal(video.publisher?.url, 'https://www.usekineo.com', 'R1 restore-old-photo publisher')

  const restoreBc = restoreBlocks.find((b) => b['@type'] === 'BreadcrumbList')
  assert.equal(restoreBc.itemListElement.length, 3, 'R1 restore-old-photo 3-step breadcrumb')
  assert.equal(restoreBc.itemListElement[2].item, 'https://www.usekineo.com/effects/restore-old-photo', 'R1 restore-old-photo breadcrumb canonical')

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
console.log('PASS verify: restore-old-photo VideoObject+BreadcrumbList only + 0 JSON-LD on other effects + 4000-watch-hours FAQ+Article+Breadcrumb')

const sub = (file, from, to) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor in ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const mutants = [
  [
    'M1 EffectPage remove VideoObject',
    () => sub('app/effects/EffectPage.tsx', 'JSON.stringify(jsonLd.video)', 'JSON.stringify(jsonLd.breadcrumb)'),
    'R1 restore-old-photo emits BreadcrumbList + VideoObject only',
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

console.log('PASS test-schema-2-paginas-1012: 2 pages + anti-expansion verified + 6/6 mutants killed')
