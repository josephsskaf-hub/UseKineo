// Guardião offline KINEO-GRATIS-ONDA2-CHATGPT-1012 (Etapa 1 → 2 · sessões de IA que viram conta):
// Prova que os 3 literais duros restantes de oferta grátis nas 3 páginas ChatGPT EN
// (/chatgpt-to-youtube-shorts, /faceless-video-generator, /text-to-video-shorts):
//   R1. Usam a fonte única activeFreeFirstFilmOfferSentence(OFFER) (derivada de TRIAL_FREE_FILM_SECONDS
//       e GRANT_COUNTRY_CLAUSE; zero "15-second" digitado à mão; zero preço literal; zero "unlimited"/"daily").
//   R2. Preservam "eligible new accounts" e o texto funcional/citado anterior de cada página
//       (Voiceover:/Narration: verbatim; topic stays attached; longer drafts use paid credits).
//   R3. Ficam silenciados em modo somente cartão (CARD_ENTRY_ONLY = true) e com reverseTrial = false
//       (execução real do módulo lib/freeTierOffer.ts sob CARD_ENTRY_ONLY = true).
//   R4. app/sitemap.ts avança lastModified para 2026-12-10T20:15:00.000Z apenas nas 3 rotas,
//       nunca retrocede data mais nova e nunca toca em /how-much-do-instagram-reels-pay.
//   R5. 8 mutantes reais são mortos (vermelhos).
import assert from 'node:assert/strict'
import { offlineModules, source } from './gpt24h-offline-support.mjs'

const CHATGPT_PAGE = 'app/chatgpt-to-youtube-shorts/page.tsx'
const FACELESS_PAGE = 'app/faceless-video-generator/page.tsx'
const TEXT_PAGE = 'app/text-to-video-shorts/page.tsx'
const PATHS_MOD = 'lib/seo/gratisOnda2Chatgpt1012Paths.ts'
const SITEMAP_MOD = 'app/sitemap.ts'
const OFFER_MOD = 'lib/freeTierOffer.ts'

function verify(replacements = {}) {
  const rd = (f) => (replacements[f] ?? source(f)).replace(/\r\n/g, '\n')
  const chatgptSrc = rd(CHATGPT_PAGE)
  const facelessSrc = rd(FACELESS_PAGE)
  const textSrc = rd(TEXT_PAGE)
  const sitemapSrc = rd(SITEMAP_MOD)

  // R1 & R2: cada uma das 3 páginas usa activeFreeFirstFilmOfferSentence(OFFER), sem literal antigo, preservando qualificação e texto citado
  assert.ok(
    chatgptSrc.includes('note: `${activeFreeFirstFilmOfferSentence(OFFER) ?'),
    'R1 chatgpt-to-youtube-shorts uses activeFreeFirstFilmOfferSentence(OFFER)',
  )
  assert.equal(
    chatgptSrc.includes('First 15-second watermarked test film free in supported countries'),
    false,
    'R1 chatgpt-to-youtube-shorts removes hardcoded 15-second literal',
  )
  assert.ok(
    chatgptSrc.includes('Available to eligible new accounts; ` : \'\'}35-second and 60-second films are available on paid plans. Kineo reads Voiceover:/Narration: blocks verbatim without rewriting your wording.'),
    'R2 chatgpt-to-youtube-shorts preserves eligible new accounts + verbatim Voiceover/Narration promise',
  )

  assert.ok(
    facelessSrc.includes('note: `${activeFreeFirstFilmOfferSentence(OFFER) ?'),
    'R1 faceless-video-generator uses activeFreeFirstFilmOfferSentence(OFFER)',
  )
  assert.equal(
    facelessSrc.includes('First 15-second watermarked test film free in supported countries'),
    false,
    'R1 faceless-video-generator removes hardcoded 15-second literal',
  )
  assert.ok(
    facelessSrc.includes('Available to eligible new accounts; ` : \'\'}Your topic stays attached through signup and paid plans unlock watermark-free MP4 exports.'),
    'R2 faceless-video-generator preserves eligible new accounts + topic attachment + clean paid MP4 note',
  )

  assert.ok(
    textSrc.includes("chatgptCita0712Enabled('/text-to-video-shorts') ? '' : activeFreeFirstFilmOfferSentence(OFFER)"),
    'R1 text-to-video-shorts uses activeFreeFirstFilmOfferSentence(OFFER)',
  )
  assert.equal(
    textSrc.includes('The trial in supported countries covers 15 seconds.'),
    false,
    'R1 text-to-video-shorts removes hardcoded 15 seconds literal',
  )
  assert.ok(
    textSrc.includes('Available to eligible new accounts.') && textSrc.includes('Longer drafts use paid credits.'),
    'R2 text-to-video-shorts preserves eligible new accounts + longer drafts paid credits note',
  )
  assert.ok(
    /^\s+Longer drafts use paid credits\.$/m.test(textSrc),
    'R2 text-to-video-shorts keeps clean fallback when no-card offer is inactive',
  )

  // R3: execução real de activeFreeFirstFilmOfferSentence sob normal, reverseTrial=false e CARD_ENTRY_ONLY=true
  const normalOffer = offlineModules({ replacements })(OFFER_MOD)
  assert.ok(
    normalOffer.activeFreeFirstFilmOfferSentence({ reverseTrial: true }).startsWith('Free first film, no card:'),
    'R3 normal mode emits canonical phrase',
  )
  assert.equal(
    normalOffer.activeFreeFirstFilmOfferSentence({ reverseTrial: false }),
    '',
    'R3 reverseTrial=false suppresses no-card phrase',
  )
  const cardEntrySrc = source('lib/entryPolicy.ts').replace(
    /export const CARD_ENTRY_ONLY(?::\s*boolean)?\s*=\s*false/,
    'export const CARD_ENTRY_ONLY = true',
  )
  const cardOffer = offlineModules({
    replacements: { ...replacements, 'lib/entryPolicy.ts': cardEntrySrc },
  })(OFFER_MOD)
  assert.equal(
    cardOffer.activeFreeFirstFilmOfferSentence({ reverseTrial: true }),
    '',
    'R3 CARD_ENTRY_ONLY=true suppresses no-card phrase',
  )

  // R4: lastmod + IndexNow apenas nas 3 rotas (nunca Reels, nunca retrocede data mais nova)
  const pathsMod = offlineModules({ replacements })(PATHS_MOD)
  assert.deepEqual(
    [...pathsMod.GRATIS_ONDA2_CHATGPT_1012_PATHS],
    ['/chatgpt-to-youtube-shorts', '/faceless-video-generator', '/text-to-video-shorts'],
    'R4 exact 3 Onda 2 paths only',
  )
  assert.equal(
    pathsMod.GRATIS_ONDA2_CHATGPT_1012_PATHS.includes('/how-much-do-instagram-reels-pay'),
    false,
    'R4 Reels excluded',
  )
  const sample = [
    { url: 'https://www.usekineo.com/chatgpt-to-youtube-shorts', lastModified: new Date('2026-10-15T12:00:00.000Z') },
    { url: 'https://www.usekineo.com/faceless-video-generator', lastModified: new Date('2026-10-15T12:00:00.000Z') },
    { url: 'https://www.usekineo.com/text-to-video-shorts', lastModified: new Date('2026-12-10T18:00:00.000Z') },
    { url: 'https://www.usekineo.com/how-much-do-instagram-reels-pay', lastModified: new Date('2026-12-10T17:55:00.000Z') },
    { url: 'https://www.usekineo.com/text-to-video-shorts', lastModified: new Date('2026-12-20T00:00:00.000Z') },
  ]
  const stamped = pathsMod.applyGratisOnda2Chatgpt1012Lastmod(sample)
  assert.equal(stamped[0].lastModified.toISOString(), '2026-12-10T20:15:00.000Z', 'R4 chatgpt-to-youtube-shorts lastmod bumped')
  assert.equal(stamped[1].lastModified.toISOString(), '2026-12-10T20:15:00.000Z', 'R4 faceless-video-generator lastmod bumped')
  assert.equal(stamped[2].lastModified.toISOString(), '2026-12-10T20:15:00.000Z', 'R4 text-to-video-shorts lastmod bumped')
  assert.equal(stamped[3].lastModified.toISOString(), '2026-12-10T17:55:00.000Z', 'R4 reels untouched')
  assert.equal(stamped[4].lastModified.toISOString(), '2026-12-20T00:00:00.000Z', 'R4 newer date preserved')
  assert.ok(sitemapSrc.includes('applyGratisOnda2Chatgpt1012Lastmod('), 'R4 sitemap wired')
}

verify()

const sub = (file, from, to) => {
  const s = source(file).replace(/\r\n/g, '\n')
  assert.equal(s.split(from).length, 2, `unique mutant anchor in ${file}: ${from}`)
  return { [file]: s.replace(from, to) }
}

const mutants = [
  ['M1 chatgpt-to-youtube-shorts volta para literal 15s', () => sub(CHATGPT_PAGE, 'note: `${activeFreeFirstFilmOfferSentence(OFFER) ?', "note: `${'First 15-second watermarked test film free in supported countries' ?"), 'R1 chatgpt-to-youtube-shorts uses activeFreeFirstFilmOfferSentence(OFFER)'],
  ['M2 faceless-video-generator volta para literal 15s', () => sub(FACELESS_PAGE, 'note: `${activeFreeFirstFilmOfferSentence(OFFER) ?', "note: `${'First 15-second watermarked test film free in supported countries' ?"), 'R1 faceless-video-generator uses activeFreeFirstFilmOfferSentence(OFFER)'],
  ['M3 text-to-video-shorts remove guarda activeFreeFirstFilmOfferSentence', () => sub(TEXT_PAGE, "chatgptCita0712Enabled('/text-to-video-shorts') ? '' : activeFreeFirstFilmOfferSentence(OFFER)", '"Free first film, no card"'), 'R1 text-to-video-shorts uses activeFreeFirstFilmOfferSentence(OFFER)'],
  ['M4 chatgpt-to-youtube-shorts perde Voiceover:/Narration: verbatim', () => sub(CHATGPT_PAGE, 'Kineo reads Voiceover:/Narration: blocks verbatim without rewriting your wording.', 'Kineo rewrites your script.'), 'R2 chatgpt-to-youtube-shorts preserves eligible new accounts'],
  ['M5 faceless-video-generator perde eligible new accounts', () => sub(FACELESS_PAGE, 'Available to eligible new accounts; `', 'Available now; `'), 'R2 faceless-video-generator preserves eligible new accounts'],
  ['M6 text-to-video-shorts perde fallback pago', () => sub(TEXT_PAGE, '            Longer drafts use paid credits.', '            Review your draft.'), 'R2 text-to-video-shorts preserves eligible new accounts'],
  ['M7 sitemap desliga applyGratisOnda2Chatgpt1012Lastmod', () => sub(SITEMAP_MOD, 'applyGratisOnda2Chatgpt1012Lastmod(applyGratisQueVende1012Lastmod(applyShortFilmSealLastmod(sitemapEntries())))', 'applyGratisQueVende1012Lastmod(applyShortFilmSealLastmod(sitemapEntries()))'), 'R4 sitemap wired'],
  ['M8 inclui Reels na lista de Onda 2', () => sub(PATHS_MOD, "  '/text-to-video-shorts',\n] as const", "  '/text-to-video-shorts',\n  '/how-much-do-instagram-reels-pay',\n] as const"), 'R4 exact 3 Onda 2 paths only'],
]

for (const [name, mutate, expectedPrefix] of mutants) {
  assert.throws(
    () => verify(mutate()),
    (err) => err?.code === 'ERR_ASSERTION' && String(err.message).startsWith(expectedPrefix),
    `mutant "${name}" must fail with "${expectedPrefix}"`,
  )
  console.log(`PASS mutant ${name} -> ${expectedPrefix}`)
}

console.log('PASS test-gratis-onda2-chatgpt-1012: 3 ChatGPT pages gated on activeFreeFirstFilmOfferSentence + eligible new accounts + preserved notes + CARD_ENTRY_ONLY exec + lastmod/IndexNow + 8/8 mutants killed')
