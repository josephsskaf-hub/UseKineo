// Render the public pages and the plain-text response without starting a server.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { loader, read } from '../docs/recreate-0911/test-recreate.cjs'

const { parse } = createRequire(import.meta.url)('next/dist/compiled/node-html-parser')
const stubs = {
  'next/navigation': { usePathname: () => '/', useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
  'next/link': { __esModule: true, default: ({ prefetch, ...props }) => React.createElement('a', props) },
  '@/lib/analytics': { trackEvent() {} },
  '@/lib/checkoutTelemetry': { useCheckoutLaunch: () => ({ pending: null }) },
}
const load = loader(stubs)
const page = (slug, modules = load) => parse(renderToStaticMarkup(React.createElement(modules('app/' + slug + '/page').default)))
const llms = async modules => modules('app/llms.txt/route').GET().text()
const trial = load('lib/freeTierOffer').TRIAL_FREE_FILM_SECONDS
const standard = load('lib/standardDurations').STANDARD_DURATIONS
const cartoon = load('lib/kidsCartoon/kidsCartoon').KIDS_CARTOON_DURATIONS
const intro = 'Choose “I have a finished script” to keep your narration wording and turn it into a new 9:16 YouTube Short with AI scenes, voiceover and captions without uploading a long video.'
const whatItIs = 'Kineo turns one idea into a finished faceless Short — the hook and script, an AI voiceover, footage matched to every line, and captions. No camera, no face on screen, no recording your voice.'
const howTo = 'Type one topic, let the AI create the script and voiceover, select or generate visuals, and add captions, then download a finished 9:16 video. '
const faceless = seconds => `Eligible new users in supported countries can make a free ${seconds}-second, watermarked faceless Short from one idea, with AI narration and captions, without recording their voice, filming footage or entering a credit card.`
const lumi = 'To make another episode with Lumi, open your finished cartoon in Library, choose a continuation and edit the next story before generating it with paid credits, then check for changes in her appearance or voice.'
const film = lengths => `Give Kineo a story idea or narration script and choose a target length of ${Math.min(...lengths)} to ${Math.max(...lengths)} seconds to get one vertical MP4 with generated scenes, voiceover, captions and optional music, ready to review without stitching clips together.`

function checkFaceless(doc, seconds) {
  const question = 'How do I make faceless Shorts with no camera?'
  const faq = doc.querySelectorAll('script[type="application/ld+json"]').map(el => JSON.parse(el.rawText)).find(s => s['@type'] === 'FAQPage')
  assert.equal(doc.querySelector('main p').text, whatItIs, 'faceless intro')
  assert.equal(doc.querySelectorAll('div').find(el => el.text === question).nextElementSibling.text, howTo + faceless(seconds), 'faceless trial')
  assert.equal(faq.mainEntity.find(item => item.name === question).acceptedAnswer.text, howTo + faceless(seconds))
}
function checkCartoon(text, lengths) {
  const section = text.split('## AI kids cartoon stories')[1].split('\n## ')[0]
  const options = lengths.slice(0, -1).join('-, ') + '- or ' + lengths.at(-1)
  assert.ok(section.includes(`/ai-kids-cartoon-videos): Kineo’s Cartoon editor uses paid credits to create ${options}-second narrated 3D stories in English, Portuguese or Spanish with a recurring cast character whose visual details may vary between scenes.`), 'Cartoon lengths')
  assert.match(section, /The editor shows the cost before confirmation/)
  assert.match(section, /Honest limits:/)
}

const opening = page('text-to-video-shorts').querySelector('.text-shorts-arrival')
assert.equal(opening.querySelector('p').text, intro)
assert.ok(opening.text.indexOf(intro) < opening.text.indexOf('What are you starting with?'))
assert.ok(opening.querySelectorAll('button').some(b => b.text.startsWith('I have a finished script')))
checkFaceless(page('ai-shorts-without-filming'), trial)
const series = page('ai-shorts-series').querySelector('#cartoon')
assert.ok(series.querySelectorAll('article').some(a => a.text.includes('Continue with Lumi') && a.text.includes(lumi)))
assert.match(series.text, /Both previews use the same shot of Lumi/)
assert.match(series.text, /Generating a Cartoon requires paid credits/)
checkCartoon(await llms(load), cartoon)
const lead = modules => page('ai-short-film-generator', modules).querySelector('.hz-abre .cena-lead').text
assert.equal(lead(load), film(standard))

// Exercise different inputs, then freeze each sentence at its original duration.
function change(path, field, value, file, expression, literal) {
  const inputs = { ...stubs, ['@/' + path]: { ...load(path), [field]: value } }
  const source = read(file)
  const frozen = source.replace(expression, literal)
  assert.notEqual(source, frozen, file)
  return [loader(inputs), loader(inputs, { [file]: frozen })]
}
const otherTrial = trial + 1
const otherCartoon = cartoon.slice(1)
const otherFilm = standard.slice(1, -1)
const [liveTrial, frozenTrial] = change('lib/freeTierOffer', 'TRIAL_FREE_FILM_SECONDS', otherTrial,
  'app/ai-shorts-without-filming/page.tsx', '${TRIAL_FREE_FILM_SECONDS}-second', trial + '-second')
const [liveCast, frozenCast] = change('lib/kidsCartoon/kidsCartoon', 'KIDS_CARTOON_DURATIONS', otherCartoon,
  'app/llms.txt/route.ts', 'KIDS_CARTOON_PAGES_LIVE, KIDS_CARTOON_DURATIONS)', 'KIDS_CARTOON_PAGES_LIVE, ' + JSON.stringify(cartoon) + ')')
const [liveFilm, frozenFilm] = change('lib/standardDurations', 'STANDARD_DURATIONS', otherFilm,
  'app/ai-short-film-generator/page.tsx', '{Math.max(...STANDARD_DURATIONS)}', String(Math.max(...standard)))
checkFaceless(page('ai-shorts-without-filming', liveTrial), otherTrial)
checkCartoon(await llms(liveCast), otherCartoon)
assert.equal(lead(liveFilm), film(otherFilm))
assert.throws(() => checkFaceless(page('ai-shorts-without-filming', frozenTrial), otherTrial), /faceless trial/)
const frozenText = await llms(frozenCast)
assert.throws(() => checkCartoon(frozenText, otherCartoon), /Cartoon lengths/)
assert.notEqual(lead(frozenFilm), film(otherFilm))
console.log('PASS P1–P5, FAQ, llms.txt and three duration mutations')
