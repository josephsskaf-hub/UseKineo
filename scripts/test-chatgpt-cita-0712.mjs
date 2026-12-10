// Guardião offline KINEO-CHATGPT-CITA-0712 (default ON — "Liga tudo A", 07/12 16:50):
// Prova 10 chaves independentes ON por padrão, 0 página noindex (KINEO-5-LINGUAS-0311: urdu/it/nl/pl fora),
// respostas diretas de 2 linhas com preço derivado, KIDS_CHARACTERS.length derivado e cláusula de país,
// lastmod 2026-12-07 + lista IndexNow ativos por padrão, volta limpa para OFF por chave,
// encaixe real nos 8 modelos + app/sitemap.ts, e 6 mutantes de falha exata. Zero rede/conta/render.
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

function disableOnly(replacements, targetPath) {
  const src = (replacements[PATHS_MOD] ?? source(PATHS_MOD)).replace(/\r\n/g, '\n')
  const target = `'${targetPath}': true,`
  assert.ok(src.includes(target), `flag anchor ${target}`)
  return { ...replacements, [PATHS_MOD]: src.replace(target, `'${targetPath}': false,`) }
}

function verify(replacements = {}) {
  const answersSrc = replacements[ANSWERS_MOD] ?? source(ANSWERS_MOD)
  const sitemapSrc = replacements[SITEMAP_MOD] ?? source(SITEMAP_MOD)

  // R3a: nenhum preço em dólar literal e nenhum "nine" fixo para contagem de personagens
  assert.equal(/\$\d/.test(answersSrc), false, 'R3 no literal dollar price in answers')
  assert.equal(/\busing nine recurring\b/i.test(answersSrc), false, 'R3 kids character count derived from catalog')

  const l = make(replacements)
  const pathsMod = l(PATHS_MOD)
  const langMod = l('lib/seo/linguasPublicas0311.ts')
  const starterMonth = l('lib/marketingPrice.ts').STARTER_MONTH
  const starterUsd = l('lib/marketingPrice.ts').STARTER_USD_AMOUNT
  const kidsCount = l('lib/kidsCartoon/kidsCartoon.ts').KIDS_CHARACTERS.length
  const Comp = l(COMP_MOD).default

  const paths = pathsMod.CHATGPT_CITA_0712_PATHS
  assert.equal(paths.length, 10, 'R1 exactly 10 Top ChatGPT paths')

  // R1: todas as 10 chaves estão ON por padrão, nenhuma é noindex (urdu/it/nl/pl), nenhuma é home ou /pricing
  for (const p of paths) {
    assert.equal(pathsMod.CHATGPT_CITA_0712_FLAGS[p], true, `R1 default ON ${p}`)
    assert.equal(langMod.caminhoForaDasLinguas(p), false, `R1 indexable language only ${p}`)
    assert.notEqual(p, '/', 'R1 excludes home')
    assert.notEqual(p, '/pricing', 'R1 excludes pricing')
  }

  // R3: com default ON, IndexNow lista as 10 URLs canônicas e cada página renderiza 2 linhas válidas
  assert.deepEqual(
    [...pathsMod.chatgptCita0712IndexNowUrls()],
    [...paths].map((p) => `https://www.usekineo.com${p}`),
    'R3 ON IndexNow lists all 10 canonical URLs',
  )

  for (const p of paths) {
    const html = renderToStaticMarkup(React.createElement(Comp, { path: p }))
    assert.ok(html.includes('data-kineo="chatgpt-cita-0712"'), `R3 marker ${p}`)
    assert.ok(html.includes(`data-chatgpt-cita-path="${p}"`), `R3 path attribute ${p}`)
    const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].trim())
    assert.equal(paragraphs.length, 2, `R3 exactly 2 direct lines ${p}`)
    assert.ok(paragraphs[0].length >= 50 && paragraphs[1].length >= 50, `R3 non-trivial direct answer ${p}`)
    assert.ok(html.includes(starterMonth) || html.includes(`US$ ${starterUsd}`), `R3 derived price present ${p}`)
    if (p === '/ai-kids-cartoon-videos') {
      assert.ok(paragraphs[0].includes(`using ${kidsCount} recurring house characters`), 'R3 derived kids count rendered')
    }
    if (/\bfree\b|\bgrátis\b|\bkostenlos\b/i.test(paragraphs[1])) {
      assert.ok(
        /supported countries|países elegíveis|unterstützten Ländern/i.test(paragraphs[1]),
        `R3 country clause with free claim ${p}`,
      )
    }

    // Sitemap lastmod avança a ligada e nunca retrocede data mais nova
    const oldEntry = { url: `https://www.usekineo.com${p}`, lastModified: new Date('2026-10-01T00:00:00.000Z') }
    const newerEntry = { url: `https://www.usekineo.com${p}`, lastModified: new Date('2026-12-20T00:00:00.000Z') }
    const otherEntry = { url: 'https://www.usekineo.com/pricing', lastModified: new Date('2026-10-01T00:00:00.000Z') }
    const res = pathsMod.applyChatgptCita0712Lastmod([oldEntry, newerEntry, otherEntry])
    assert.equal(res[0].lastModified.toISOString(), pathsMod.CHATGPT_CITA_0712_LASTMOD_ISO, `R3 lastmod advanced ${p}`)
    assert.equal(res[1].lastModified.toISOString(), '2026-12-20T00:00:00.000Z', `R3 newer date preserved ${p}`)
    assert.equal(res[2].lastModified.toISOString(), '2026-10-01T00:00:00.000Z', `R3 other URL untouched ${p}`)

    // R2: voltar 1 chave para OFF desliga SÓ aquela página (vazio, fora do IndexNow e lastmod intocado)
    const offL = make(disableOnly(replacements, p))
    const offPaths = offL(PATHS_MOD)
    const OffComp = offL(COMP_MOD).default
    assert.equal(renderToStaticMarkup(React.createElement(OffComp, { path: p })), '', `R2 OFF rollback empty ${p}`)
    assert.equal([...offPaths.chatgptCita0712IndexNowUrls()].includes(`https://www.usekineo.com${p}`), false, `R2 OFF removed from IndexNow ${p}`)
    assert.equal([...offPaths.chatgptCita0712IndexNowUrls()].length, 9, `R2 OFF isolation ${p}`)
    assert.deepEqual(offPaths.applyChatgptCita0712Lastmod([oldEntry]), [oldEntry], `R2 OFF sitemap untouched ${p}`)
  }

  // R4: encaixe da resposta a partir de <h1> nos 8 modelos + app/sitemap.ts
  for (const [file, token] of TEMPLATE_CHECKS) {
    const src = replacements[file] ?? source(file)
    const h1Pos = src.indexOf('<h1')
    const citaPos = file === 'app/text-to-video-shorts/page.tsx'
      ? src.indexOf('{citationAnswer}')
      : src.indexOf('<ChatgptCitaAnswer0712')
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
  ['flag reverted OFF', () => sub(PATHS_MOD, "'/free-ai-shorts/cartoon': true,", "'/free-ai-shorts/cartoon': false,"), 'R1 default ON'],
  ['noindex urdu added', () => sub(PATHS_MOD, "'/free-shorts-generator/de': true,", "'/ai-video-generator/for/urdu': true,"), 'R1 indexable language only'],
  ['hardcoded price literal', () => sub(ANSWERS_MOD, 'Cartoon & Film plans start at ${STARTER_MONTH}.', 'Cartoon & Film plans start at $9/month.'), 'R3 no literal dollar price'],
  ['hardcoded nine characters', () => sub(ANSWERS_MOD, 'using ${KIDS_CHARACTERS.length} recurring house characters.', 'using nine recurring house characters.'), 'R3 kids character count derived from catalog'],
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

console.log('PASS chatgpt-cita-0712: 10 ON default + OFF rollback isolated + 0 noindex + derived price & kids count + country clause + lastmod/IndexNow + 8 templates + 6/6 mutants')
