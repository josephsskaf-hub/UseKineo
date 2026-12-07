// Guardião offline KINEO-CHATGPT-CITA-0712: prova 10 chaves independentes OFF por padrão,
// 0 página noindex (KINEO-5-LINGUAS-0311), respostas diretas de 2 linhas com preço derivado e cláusula de país,
// lastmod 2026-12-07 + lista IndexNow ligados só quando a chave liga, encaixe real nos 8 modelos + app/sitemap.ts,
// e 5 mutantes de falha exata. Zero rede, zero conta, zero render pago.
import assert from 'node:assert/strict'
import { offlineModules, React, renderToStaticMarkup, source } from './gpt24h-offline-support.mjs'

const PATHS_MOD = 'lib/seo/chatgptCita0712Paths.ts'
const ANSWERS_MOD = 'lib/seo/chatgptCita0712.ts'
const COMP_MOD = 'components/seo/ChatgptCitaAnswer0712.tsx'
const SITEMAP_MOD = 'app/sitemap.ts'

const TEMPLATE_CHECKS = [
  ['app/free-ai-shorts/[niche]/page.tsx', '/free-ai-shorts/cartoon'],
  ['app/text-to-video-shorts/page.tsx', '/text-to-video-shorts'],
  ['app/how-much-do-instagram-reels-pay/page.tsx', '/how-much-do-instagram-reels-pay'],
  ['app/youtube-shorts-title-generator/page.tsx', '/youtube-shorts-title-generator'],
  ['app/gerador-de-shorts-gratis/page.tsx', '/gerador-de-shorts-gratis'],
  ['app/ai-video-generator/for/[slug]/page.tsx', 'isChatgptCita0712Path(citaPath)'],
  ['components/kidsCartoon/KidsCartoonPages.tsx', '/ai-kids-cartoon-videos'],
  ['app/free-shorts-generator/[lang]/page.tsx', '/free-shorts-generator/de'],
]

const make = (replacements = {}) => offlineModules({ replacements })

function enableOnly(replacements, targetPath) {
  const src = replacements[PATHS_MOD] ?? source(PATHS_MOD)
  const target = `'${targetPath}': false,`
  assert.ok(src.includes(target), `flag anchor ${target}`)
  return { ...replacements, [PATHS_MOD]: src.replace(target, `'${targetPath}': true,`) }
}

function verify(replacements = {}) {
  const answersSrc = replacements[ANSWERS_MOD] ?? source(ANSWERS_MOD)
  const sitemapSrc = replacements[SITEMAP_MOD] ?? source(SITEMAP_MOD)

  // R3a: nenhum preço em dólar literal no módulo de respostas
  assert.equal(/\$\d/.test(answersSrc), false, 'R3 no literal dollar price in answers')

  const l = make(replacements)
  const pathsMod = l(PATHS_MOD)
  const langMod = l('lib/seo/linguasPublicas0311.ts')
  const starterMonth = l('lib/marketingPrice.ts').STARTER_MONTH
  const starterUsd = l('lib/marketingPrice.ts').STARTER_USD_AMOUNT
  const Comp = l(COMP_MOD).default

  const paths = pathsMod.CHATGPT_CITA_0712_PATHS
  assert.equal(paths.length, 10, 'R1 exactly 10 Top ChatGPT paths')

  // R1: todas as 10 chaves nascem OFF, nenhuma é noindex, nenhuma é home ou /pricing
  for (const p of paths) {
    assert.equal(pathsMod.CHATGPT_CITA_0712_FLAGS[p], false, `R1 default OFF ${p}`)
    assert.equal(langMod.caminhoForaDasLinguas(p), false, `R1 indexable language only ${p}`)
    assert.notEqual(p, '/', 'R1 excludes home')
    assert.notEqual(p, '/pricing', 'R1 excludes pricing')
    // R2: OFF renderiza vazio (zero alteração no HTML atual)
    assert.equal(renderToStaticMarkup(React.createElement(Comp, { path: p })), '', `R2 OFF renders empty ${p}`)
  }

  // R2b: com tudo OFF, IndexNow fica vazio e sitemap não avança lastmod
  assert.deepEqual([...pathsMod.chatgptCita0712IndexNowUrls()], [], 'R2 OFF IndexNow empty')
  const sampleEntries = [
    { url: 'https://www.usekineo.com/free-ai-shorts/cartoon', lastModified: new Date('2026-10-12T00:00:00.000Z') },
    { url: 'https://www.usekineo.com/pricing', lastModified: new Date('2026-12-01T00:00:00.000Z') },
    { url: 'https://www.usekineo.com/text-to-video-shorts', lastModified: new Date('2026-12-10T00:00:00.000Z') },
  ]
  assert.deepEqual(pathsMod.applyChatgptCita0712Lastmod(sampleEntries), sampleEntries, 'R2 OFF sitemap untouched')

  // R3: ligar 1 chave de cada vez ativa SÓ aquela página, com 2 linhas diretas + lastmod 2026-12-07 + IndexNow
  for (const p of paths) {
    const onL = make(enableOnly(replacements, p))
    const onPaths = onL(PATHS_MOD)
    const OnComp = onL(COMP_MOD).default

    for (const other of paths) {
      if (other !== p) {
        assert.equal(renderToStaticMarkup(React.createElement(OnComp, { path: other })), '', `R3 isolation ${p} -> ${other}`)
      }
    }

    const html = renderToStaticMarkup(React.createElement(OnComp, { path: p }))
    assert.ok(html.includes('data-kineo="chatgpt-cita-0712"'), `R3 marker ${p}`)
    assert.ok(html.includes(`data-chatgpt-cita-path="${p}"`), `R3 path attribute ${p}`)
    const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].trim())
    assert.equal(paragraphs.length, 2, `R3 exactly 2 direct lines ${p}`)
    assert.ok(paragraphs[0].length >= 50 && paragraphs[1].length >= 50, `R3 non-trivial direct answer ${p}`)
    assert.ok(
      html.includes(starterMonth) || html.includes(`US$ ${starterUsd}`),
      `R3 derived price present ${p}`,
    )
    if (/\bfree\b|\bgrátis\b|\bkostenlos\b/i.test(paragraphs[1])) {
      assert.ok(
        /supported countries|países elegíveis|unterstützten Ländern/i.test(paragraphs[1]),
        `R3 country clause with free claim ${p}`,
      )
    }

    // IndexNow lista apenas a URL ligada
    assert.deepEqual([...onPaths.chatgptCita0712IndexNowUrls()], [`https://www.usekineo.com${p}`], `R3 IndexNow single URL ${p}`)

    // Sitemap lastmod avança só a ligada e nunca retrocede data mais nova
    const oldEntry = { url: `https://www.usekineo.com${p}`, lastModified: new Date('2026-10-01T00:00:00.000Z') }
    const newerEntry = { url: `https://www.usekineo.com${p}`, lastModified: new Date('2026-12-20T00:00:00.000Z') }
    const otherEntry = { url: 'https://www.usekineo.com/pricing', lastModified: new Date('2026-10-01T00:00:00.000Z') }
    const res = onPaths.applyChatgptCita0712Lastmod([oldEntry, newerEntry, otherEntry])
    assert.equal(res[0].lastModified.toISOString(), onPaths.CHATGPT_CITA_0712_LASTMOD_ISO, `R3 lastmod advanced ${p}`)
    assert.equal(res[1].lastModified.toISOString(), '2026-12-20T00:00:00.000Z', `R3 newer date preserved ${p}`)
    assert.equal(res[2].lastModified.toISOString(), '2026-10-01T00:00:00.000Z', `R3 other URL untouched ${p}`)
  }

  // R4: encaixe real logo abaixo de <h1> nos 8 modelos + app/sitemap.ts
  for (const [file, token] of TEMPLATE_CHECKS) {
    const src = replacements[file] ?? source(file)
    const h1Pos = src.indexOf('<h1')
    const citaPos = src.indexOf('<ChatgptCitaAnswer0712')
    assert.ok(h1Pos >= 0 && citaPos > h1Pos, `R4 mounted after h1 in ${file}`)
    assert.ok(src.includes(token), `R4 target path wired in ${file}`)
  }
  assert.ok(sitemapSrc.includes('applyChatgptCita0712Lastmod('), 'R4 sitemap wired')
}

verify()

const sub = (file, a, b) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(a).length, 2, `unique mutant anchor in ${file}: ${a}`)
  return { [file]: s.replace(a, b) }
}

const mutants = [
  ['default flag ON', () => sub(PATHS_MOD, "'/free-ai-shorts/cartoon': false,", "'/free-ai-shorts/cartoon': true,"), 'R1 default OFF'],
  ['noindex urdu added', () => sub(PATHS_MOD, "'/free-shorts-generator/de': false,", "'/ai-video-generator/for/urdu': false,"), 'R1 indexable language only'],
  ['hardcoded price literal', () => sub(ANSWERS_MOD, 'Cartoon & Film plans start at ${STARTER_MONTH}.', 'Cartoon & Film plans start at $9/month.'), 'R3 no literal dollar price'],
  ['lastmod regresses newer date', () => sub(PATHS_MOD, 'if (previous && !Number.isNaN(previous.getTime()) && previous >= updated) return entry', 'if (false) return entry'), 'R3 newer date preserved'],
  ['sitemap wiring removed', () => sub(SITEMAP_MOD, 'return applySeoP1Updated0612Lastmod(applyChatgptCita0712Lastmod(withFlux))', 'return applySeoP1Updated0612Lastmod(withFlux)'), 'R4 sitemap wired'],
]

for (const [name, mutate, prefix] of mutants) {
  assert.throws(
    () => verify(mutate()),
    (err) => err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(prefix),
    `mutant "${name}" must fail with "${prefix}"`,
  )
  console.log(`PASS mutant ${name} -> ${prefix}`)
}

console.log('PASS chatgpt-cita-0712: 10 OFF default + 0 noindex + 10 isolated 2-line answers + derived price + country clause + lastmod/IndexNow + 8 templates + 5/5 mutants')
