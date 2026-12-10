// Guardião offline KINEO-GRATIS-QUE-VENDE-1012 (dono 10/12 14:21, opção A):
// Prova:
//   R1. Frase-fonte única em lib/freeTierOffer.ts (en, pt, de, fr, es), derivada de TRIAL_FREE_FILM_SECONDS
//       e GRANT_COUNTRY_CLAUSE (zero número digitado à mão; sem "unlimited"/"daily"; 15 s + marca d'água + cláusula de país).
//   R2. Presente em todos os pontos lidos pelo ChatGPT:
//       - /llms.txt (app/llms.txt/route.ts),
//       - /api/facts (lib/kineoFacts.ts -> FREE_TIER.summary / summaryByLang),
//       - /facts (app/facts/page.tsx),
//       - linha 2 das 9 respostas CHATGPT-CITA-0712 (lib/seo/chatgptCita0712.ts; /how-much-do-instagram-reels-pay INTOCADA!),
//       - /free-ai-shorts/cartoon (metaDescription + 1ª linha de oferta em CartoonLandingOffer.tsx),
//       - Home / (app/KineoLanding.tsx + components/StructuredData.tsx em paridade verbatim),
//       - /ai-video-generator/for/story-videos (app/ai-video-generator/for/[slug]/page.tsx).
//   R3. lastmod avançado para 2026-12-10T18:00:00.000Z em app/sitemap.ts via applyGratisQueVende1012Lastmod
//       (sem tocar em /how-much-do-instagram-reels-pay e sem retroceder data mais nova).
//   R4. 7 mutantes obrigatórios mortos:
//       M1 frase sem cláusula de país -> vermelho
//       M2 número 15 escrito à mão na frase -> vermelho
//       M3 palavra "unlimited" na frase -> vermelho
//       M4 palavra "daily" na frase -> vermelho
//       M5 frase sem os 15 s -> vermelho
//       M6 frase sem marca d'água -> vermelho
//       M7 lastmod removido do sitemap -> vermelho
import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const OFFER_MOD = 'lib/freeTierOffer.ts'
const FACTS_MOD = 'lib/kineoFacts.ts'
const CITA_MOD = 'lib/seo/chatgptCita0712.ts'
const PATHS_MOD = 'lib/seo/gratisQueVende1012Paths.ts'
const SITEMAP_MOD = 'app/sitemap.ts'

const REELS_PATH = '/how-much-do-instagram-reels-pay'
const CITA_UPDATED_PATHS = [
  '/free-ai-shorts/cartoon',
  '/text-to-video-shorts',
  '/youtube-shorts-title-generator',
  '/gerador-de-shorts-gratis',
  '/ai-video-generator/for/story-videos',
  '/ai-video-generator/for/instagram-reels',
  '/ai-kids-cartoon-videos',
  '/free-shorts-generator/de',
  '/ai-video-generator/for/youtube-shorts',
]

function extractFunctionBlock(src) {
  const start = src.indexOf('export function freeFirstFilmOfferSentence(')
  assert.ok(start >= 0, 'R1 freeFirstFilmOfferSentence exists')
  const end = src.indexOf('export const FREE_FIRST_FILM_OFFER_SENTENCE', start)
  assert.ok(end > start, 'R1 FREE_FIRST_FILM_OFFER_SENTENCE exists')
  return src.slice(start, end)
}

function verify(replacements = {}) {
  const offerSrc = (replacements[OFFER_MOD] ?? source(OFFER_MOD)).replace(/\r\n/g, '\n')
  const fnBody = extractFunctionBlock(offerSrc).replace(/\/\/[^\n]*/g, '')

  // R1a: nenhum número digitado à mão dentro da frase-fonte (tem de usar ${s} derivado de TRIAL_FREE_FILM_SECONDS)
  assert.equal(/\b15\b/.test(fnBody), false, 'R1 no hardcoded 15 inside freeFirstFilmOfferSentence')
  assert.ok(fnBody.includes('const s = TRIAL_FREE_FILM_SECONDS'), 'R1 derives seconds from TRIAL_FREE_FILM_SECONDS')
  assert.ok(fnBody.includes('GRANT_COUNTRY_CLAUSE'), 'R1 derives country clause from GRANT_COUNTRY_CLAUSE')

  const load = offlineModules({ replacements })
  const offer = load(OFFER_MOD)
  const expectedSeconds = offer.TRIAL_FREE_FILM_SECONDS
  assert.equal(expectedSeconds, 15, 'R1 product duration unchanged (15s)')

  const langs = {
    en: { country: /in supported countries/i, watermark: /watermarked/i, seconds: new RegExp(`\\b${expectedSeconds}-second\\b`) },
    pt: { country: /em países elegíveis/i, watermark: /marca d'água/i, seconds: new RegExp(`\\b${expectedSeconds} segundos\\b`) },
    de: { country: /in unterstützten Ländern/i, watermark: /Wasserzeichen/i, seconds: new RegExp(`\\b${expectedSeconds} Sekunden\\b`) },
    fr: { country: /dans les pays éligibles/i, watermark: /filigrane/i, seconds: new RegExp(`\\b${expectedSeconds} secondes\\b`) },
    es: { country: /en países compatibles/i, watermark: /marca de agua/i, seconds: new RegExp(`\\b${expectedSeconds} segundos\\b`) },
  }

  for (const [lang, rules] of Object.entries(langs)) {
    const text = offer.freeFirstFilmOfferSentence(lang)
    assert.equal(offer.FREE_FIRST_FILM_OFFER_BY_LANG[lang], text, `R1 FREE_FIRST_FILM_OFFER_BY_LANG.${lang} synced`)
    assert.match(text, rules.country, `R1 ${lang} country clause required`)
    assert.match(text, rules.watermark, `R1 ${lang} watermark disclosure required`)
    assert.match(text, rules.seconds, `R1 ${lang} ${expectedSeconds}s duration required`)
    assert.doesNotMatch(text, /\bunlimited\b|\bdaily\b|\bper day\b|\bilimitad|\bdiari/i, `R1 ${lang} forbids unlimited/daily claims`)
    assert.doesNotMatch(text, /\$\d|\bUS\$\s*\d/, `R1 ${lang} no literal price`)
  }

  assert.equal(
    offer.FREE_FIRST_FILM_OFFER_SENTENCE,
    `Free first film, no card: a complete narrated Short with AI scenes, voiceover, captions and music (${expectedSeconds}-second, watermarked)${offer.GRANT_COUNTRY_CLAUSE}.`,
    'R1 exact canonical EN phrase',
  )

  // R2: presença em todas as superfícies lidas pelo ChatGPT (exceto Reels) + qualificação de conta nova + preservação de texto citado
  const cita = load(CITA_MOD)
  for (const p of CITA_UPDATED_PATHS) {
    const ans = cita.chatgptCita0712Answer(p)
    const expectedPhrase =
      p === '/gerador-de-shorts-gratis'
        ? offer.freeFirstFilmOfferSentence('pt')
        : p === '/free-shorts-generator/de'
          ? offer.freeFirstFilmOfferSentence('de')
          : offer.FREE_FIRST_FILM_OFFER_SENTENCE
    assert.ok(ans.line2.includes(expectedPhrase), `R2 CHATGPT-CITA-0712 line2 uses canonical phrase in ${p}`)
    const expectedQual =
      p === '/gerador-de-shorts-gratis'
        ? /contas novas elegíveis/i
        : p === '/free-shorts-generator/de'
          ? /berechtigte neue Konten/i
          : /eligible new accounts/i
    assert.match(ans.line2, expectedQual, `R2 CHATGPT-CITA-0712 line2 preserves eligible new accounts qualification in ${p}`)
  }
  const kidsAns = cita.chatgptCita0712Answer('/ai-kids-cartoon-videos')
  assert.ok(
    kidsAns.line2.includes('You review and edit the written story before spending credits'),
    'R2 kids cartoon preserves cited review-and-edit sentence',
  )
  const reelsAns = cita.chatgptCita0712Answer(REELS_PATH)
  assert.equal(reelsAns.line2.includes('Free first film'), false, 'R2 Reels page untouched (owned by GPT Citacoes)')

  // R2b: variante vigente protege consumidores globais em modo com cartão ou reverseTrial OFF
  assert.equal(
    offer.activeFreeFirstFilmOfferSentence({ reverseTrial: true }),
    offer.FREE_FIRST_FILM_OFFER_SENTENCE,
    'R2 activeFreeFirstFilmOfferSentence emits phrase when no-card reverseTrial is ON',
  )
  assert.equal(
    offer.activeFreeFirstFilmOfferSentence({ reverseTrial: false }),
    '',
    'R2 activeFreeFirstFilmOfferSentence suppresses phrase when reverseTrial is OFF',
  )
  const cardEntrySrc = source('lib/entryPolicy.ts').replace(
    /export const CARD_ENTRY_ONLY(?::\s*boolean)?\s*=\s*false/,
    'export const CARD_ENTRY_ONLY = true',
  )
  assert.notEqual(cardEntrySrc, source('lib/entryPolicy.ts'), 'R2 CARD_ENTRY_ONLY test anchor present')
  const cardOffer = offlineModules({
    replacements: { ...replacements, 'lib/entryPolicy.ts': cardEntrySrc },
  })(OFFER_MOD)
  assert.equal(
    cardOffer.activeFreeFirstFilmOfferSentence({ reverseTrial: true }),
    '',
    'R2 activeFreeFirstFilmOfferSentence suppresses phrase in CARD_ENTRY_ONLY mode',
  )

  // Conferência estrutural nas superfícies (sem alterar produto e protegidas pela variante vigente)
  const kineoFactsSrc = replacements[FACTS_MOD] ?? source(FACTS_MOD)
  assert.ok(kineoFactsSrc.includes('summary: activeFreeFirstFilmOfferSentence(FREE_OFFER) || null'), 'R2 /api/facts (lib/kineoFacts.ts) gates summary on active offer')
  assert.ok(kineoFactsSrc.includes('summaryByLang: activeFreeFirstFilmOfferSentence(FREE_OFFER) ? FREE_FIRST_FILM_OFFER_BY_LANG : null'), 'R2 /api/facts gates summaryByLang on active offer')

  assert.ok(source('app/llms.txt/route.ts').includes('${FREE_TIER.summary ? `${FREE_TIER.summary}\\n\\n` : \'\'}'), 'R2 /llms.txt gates FREE_TIER.summary on active offer')
  assert.ok(source('app/facts/page.tsx').includes('${FREE_TIER.summary ? `${FREE_TIER.summary} ` : \'\'}'), 'R2 /facts gates FREE_TIER.summary on active offer')
  assert.ok(source('lib/seo/paginasLote1.ts').includes('metaDescription: `${FREE_FIRST_FILM_OFFER_SENTENCE} For eligible new accounts'), 'R2 /free-ai-shorts/cartoon metaDescription uses canonical phrase + eligible new accounts')
  assert.ok(source('app/free-ai-shorts/[niche]/CartoonLandingOffer.tsx').includes('<>{FREE_FIRST_FILM_OFFER_SENTENCE} Eligible new accounts'), 'R2 /free-ai-shorts/cartoon opening promise uses canonical phrase + eligible new accounts')
  assert.ok(source('app/KineoLanding.tsx').includes('activeFreeFirstFilmOfferSentence(OFFER)'), 'R2 Home KineoLanding gates phrase on active offer')
  assert.ok(source('components/StructuredData.tsx').includes('const FREE_FIRST_FILM_LEAD = activeFreeFirstFilmOfferSentence(OFFER)'), 'R2 Home FAQ JSON-LD gates phrase on active offer')
  assert.ok(source('app/ai-video-generator/for/[slug]/page.tsx').includes('activeFreeFirstFilmOfferSentence(OFFER)'), 'R2 /ai-video-generator/for/story-videos gates phrase on active offer')

  // R3: lastmod + IndexNow
  const pathsMod = load(PATHS_MOD)
  assert.equal(pathsMod.GRATIS_QUE_VENDE_1012_PATHS.includes(REELS_PATH), false, 'R3 Reels excluded from lastmod list')
  assert.equal(pathsMod.GRATIS_QUE_VENDE_1012_LASTMOD_ISO, '2026-12-10T18:00:00.000Z', 'R3 lastmod bumped for IndexNow')
  const sample = [
    { url: 'https://www.usekineo.com/', lastModified: new Date('2026-11-05T12:00:00.000Z') },
    { url: 'https://www.usekineo.com/free-ai-shorts/cartoon', lastModified: new Date('2026-12-10T12:00:00.000Z') },
    { url: 'https://www.usekineo.com/how-much-do-instagram-reels-pay', lastModified: new Date('2026-12-10T12:00:00.000Z') },
    { url: 'https://www.usekineo.com/facts', lastModified: new Date('2026-12-20T00:00:00.000Z') },
  ]
  const stamped = pathsMod.applyGratisQueVende1012Lastmod(sample)
  assert.equal(stamped[0].lastModified.toISOString(), '2026-12-10T18:00:00.000Z', 'R3 home lastmod bumped')
  assert.equal(stamped[1].lastModified.toISOString(), '2026-12-10T18:00:00.000Z', 'R3 cartoon lastmod bumped')
  assert.equal(stamped[2].lastModified.toISOString(), '2026-12-10T12:00:00.000Z', 'R3 reels lastmod untouched')
  assert.equal(stamped[3].lastModified.toISOString(), '2026-12-20T00:00:00.000Z', 'R3 newer date preserved')

  const sitemapSrc = replacements[SITEMAP_MOD] ?? source(SITEMAP_MOD)
  assert.ok(sitemapSrc.includes('applyGratisQueVende1012Lastmod('), 'R3 sitemap wired')
}

verify()

const sub = (file, from, to) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor in ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const mutants = [
  ['M1 frase sem cláusula de país', () => sub(OFFER_MOD, '(${s}-second, watermarked)${GRANT_COUNTRY_CLAUSE}.', '(${s}-second, watermarked).'), 'R1 en country clause required'],
  ['M2 número 15 escrito à mão', () => sub(OFFER_MOD, '(${s}-second, watermarked)${GRANT_COUNTRY_CLAUSE}.', '(15-second, watermarked)${GRANT_COUNTRY_CLAUSE}.'), 'R1 no hardcoded 15'],
  ['M3 palavra unlimited na frase', () => sub(OFFER_MOD, 'Free first film, no card:', 'Free unlimited first film, no card:'), 'R1 en forbids unlimited/daily'],
  ['M4 palavra daily na frase', () => sub(OFFER_MOD, 'Free first film, no card:', 'Free daily first film, no card:'), 'R1 en forbids unlimited/daily'],
  ['M5 frase sem os 15 s', () => sub(OFFER_MOD, '(${s}-second, watermarked)', '(short, watermarked)'), 'R1 en 15s duration required'],
  ['M6 frase sem marca d água', () => sub(OFFER_MOD, '(${s}-second, watermarked)', '(${s}-second, clean)'), 'R1 en watermark disclosure required'],
  ['M7 lastmod removido do sitemap', () => sub(SITEMAP_MOD, 'applyGratisQueVende1012Lastmod(applyShortFilmSealLastmod(sitemapEntries()))', 'applyShortFilmSealLastmod(sitemapEntries())'), 'R3 sitemap wired'],
  ['M8 frase citada do Cartoon infantil apagada', () => sub(CITA_MOD, 'You review and edit the written story before spending credits; ', ''), 'R2 kids cartoon preserves cited review-and-edit sentence'],
  ['M9 guarda de CARD_ENTRY_ONLY removida', () => sub(OFFER_MOD, 'if (CARD_ENTRY_ONLY || !offer.reverseTrial) return \'\'', 'if (!offer.reverseTrial) return \'\''), 'R2 activeFreeFirstFilmOfferSentence suppresses phrase in CARD_ENTRY_ONLY mode'],
  ['M10 qualificação eligible new accounts removida do Cartoon', () => sub(CITA_MOD, 'Available to eligible new accounts (AI-generated motion video in every scene, not a static image slideshow)', 'AI-generated motion video in every scene'), 'R2 CHATGPT-CITA-0712 line2 preserves eligible new accounts qualification'],
]

for (const [name, mutate, expectedPrefix] of mutants) {
  assert.throws(
    () => verify(mutate()),
    (err) => err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(expectedPrefix),
    `mutant "${name}" must fail with "${expectedPrefix}"`,
  )
  console.log(`PASS mutant ${name} -> ${expectedPrefix}`)
}

console.log('PASS test-gratis-que-vende-1012: 5 langs + all ChatGPT surfaces + eligible new accounts + kids cited text + card-entry guard + Reels untouched + lastmod/IndexNow + 10/10 mutants killed')
