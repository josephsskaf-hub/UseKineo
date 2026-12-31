// Offline. Real form, tab draft, Film editor and voice picker. No film request.
import assert from 'node:assert/strict'
import React from 'react'
import { abrir } from './test-support/tela-viva-2312.mjs'
import { mundo } from './test-support/vitrine-credito-2612.mjs'

const path = '/ai-video-with-talking-characters'
const page = 'app' + path + '/page.tsx'
const when = Date.parse('2026-12-30T20:32:00-03:00')
const site = mundo({ quando: when })
const { carrega } = site
const { VOZ_DO_DESENHO_SEGUNDOS_2512: seconds, LINHA_DA_FALA_2512: limits } = carrega('lib/create/vozDoDesenho2512')
const animals = carrega('lib/cinematic/bichoFala2412')
assert.equal(limits, seconds + ' seconds · English · one or two characters')
assert.equal(seconds, 15)
assert.equal(animals.DOIS_COM_BICHO_2412, 'public')
assert.equal(animals.bichoNoFilme2412(null, true), true)
assert.equal(animals.doisComBicho2412(null, true, seconds), true)
assert.equal(animals.doisComBicho2412(null, true, seconds + 1), false)
assert.equal(carrega('lib/cinematic/modoLeitor3012').leitorLigado3012(false), true)
const cost = carrega('lib/credits/vitrine2701').creditCostForDuration('cinematic_ai', true, seconds)
const { html, dados } = await site.pagina(page)
const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
const visible = html.split('<script')[0].replace(/<!--.*?-->/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
const plain = visible.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
assert.equal(schema.mainEntity.length, 6)
for (const item of schema.mainEntity) {
  assert.ok(plain.includes(item.name) && plain.includes(item.acceptedAnswer.text), item.name)
}
assert.ok(plain.includes('✓ Characters talk Cartoon English ' + seconds + ' s'))
assert.match(visible, /<h1>Make two cartoon characters talk to each other<\/h1>/)
assert.ok(visible.indexOf('<form') < visible.indexOf('<video'))
assert.match(visible, /preload="none"[^>]+falam-3112\/rent-talks\.mp4/)
assert.match(visible, /poster="\/previews\/falam-3112\/rent-talks\.jpg"/)
assert.doesNotMatch(visible, /<video[^>]+(?:muted|autoplay)/i)
// O filme aprovado: arquivo no lugar, a ideia, as quatro falas e a ficha do vídeo dizem a mesma coisa.
const filme = JSON.parse(html.match(/<script type="application\/ld\+json">(\{[^<]*"VideoObject"[^<]*)<\/script>/)[1])
assert.equal(filme.duration, 'PT15S')
for (const url of [filme.contentUrl, ...filme.thumbnailUrl]) assert.match(url, /^https:\/\/www\.usekineo\.com\/previews\/falam-3112\/rent-talks\.(?:mp4|jpg)$/)
for (const fala of ['We really need to discuss how we’re splitting the rent.', 'I pay more because you just sleep all day long.', 'But I keep the place safe from any uninvited guests.', 'Right, like you’re so ferocious.'])
  assert.ok(plain.includes(fala) && filme.transcript.includes(fala), fala)
assert.ok(plain.includes('A lazy orange cat and a nervous gray mouse share an apartment and argue about the rent.'))
assert.match(plain, /especially in family scenes/)
assert.ok(plain.includes('costs ' + cost + ' credits on Standard'))
assert.equal(JSON.parse(dados).alternates.canonical, 'https://www.usekineo.com' + path)
const listed = site.noRelogio(() => carrega('app/sitemap').default()).find(x => x.url.endsWith(path))
assert.equal(new Date(listed.lastModified).toISOString().slice(0, 10), '2026-12-31')
const llms = await site.noRelogio(() => carrega('app/llms.txt/route.ts').GET().text())
const line = llms.split('\n').find(l => l.includes(path))
assert.ok(line?.includes(cost + ' credits on Standard'))
assert.match(llms, /original talking-character workflow.*retired.*Characters talk/)
const compare = carrega('lib/seo/paginasMotor1610').decisionRows1610().find(x => x.limitation.includes('Characters talk'))
assert.ok(compare)
function checkLimits(copy) {
  assert.match(copy, /English only/)
  assert.ok(copy.includes(String(seconds) + '-second') || copy.includes(seconds + ' seconds'))
  assert.match(copy, /longer films (?:and other languages )?use a narrator/i)
  for (const [, n] of copy.matchAll(/\b(\d+)\s*[- ]?(?:seconds?|secs?|s|minutes?|mins?)\b/gi)) assert.equal(Number(n), seconds)
  assert.doesNotMatch(copy, /\b(?:mins?|minutes?|unlimited|any language|all languages|multilingual|multiple languages|Spanish|French|Portuguese|German|Hindi|Japanese|Chinese|Italian|Arabic|Korean|Russian|English and|English or|any number of|as many as|three|four|five|six|seven|eight|nine|ten|thirty|sixty)\b/i)
  assert.doesNotMatch(copy, /\b(?:[3-9]|\d\d+)\s+(?:\w+ ){0,2}(?:people|adults|speakers|voices|characters|animals)\b/i)
}
for (const text of [plain.replace(/Supported countries and regions.*?(?=Can people talk too)/, '') + ' ' + dados, line, compare.limitation]) checkLimits(text)
for (const bad of ['30 seconds', 'English and Spanish', 'three characters', '4 speakers']) assert.throws(() => checkLimits(line + ' ' + bad))
for (const [file, params] of [
  ['app/ai-video-generator/for/[slug]/page.tsx', { slug: 'animal-story-videos' }],
  ['app/free-ai-shorts/[niche]/page.tsx', { niche: 'cartoon' }],
]) {
  const linked = await site.pagina(file, { params })
  assert.ok(linked.html.includes('href="' + path + '"'), file)
}

const sample = 'A tired gray cat and a cheeky brown mouse argue about who pays the rent this month.'
function findForm(node) {
  if (node?.props?.talkingCartoon) return node
  return React.Children.toArray(node?.props?.children).map(findForm).find(Boolean)
}
const form = findForm(carrega(page).default())
assert.equal(form.props.example, sample)
assert.equal(form.props.talkingCartoon.length, 3)
for (const [index, owner] of [null, 'test-account', null, 'test-account', null].entries()) {
  const t = abrir({ conta: () => owner, credito: { credits: cost, balance: cost, plan: 'free', cartoonTalk: true } })
  t.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  await t.montar(React.createElement(t.m('components/seo/ArrivalIdeaForm').default, form.props))
  const field = p => p.id === 'talking-cartoon-idea'
  assert.equal(t.um(field).props.value, sample)
  let idea = sample
  if (index > 0 && index < 4) {
    idea = form.props.talkingCartoon[index - 1]
    await t.clicar(p => p.children === idea, idea)
  } else if (index === 4) {
    idea = 'A blue robot asks a red lamp to stay awake.'
    await t.escrever(field, idea, 'custom idea')
  }
  assert.equal(t.um(field).props.value, idea)
  assert.ok(!t.um(p => p.type === 'submit').props.disabled)
  t.um((p, tag) => tag === 'form').props.onSubmit({ preventDefault() {} })
  const url = new URL(t.log.pushes[0], 'https://example.invalid')
  assert.equal(url.pathname, '/create/film')
  const q = Object.fromEntries(url.searchParams)
  assert.equal(q.intent_campaign, 'seo_talking_characters')
  assert.equal(q.voice_mode, 'characters')
  assert.equal(q.look, 'animated3d')
  assert.equal(q.language, 'en')
  assert.equal(q.engine, 'seedance')
  assert.equal(q.aspect, '9:16')
  assert.equal(Number(q.duration), seconds)
  assert.ok(!q.prompt && !JSON.stringify(t.log.events).includes(idea))
  await t.desmontar()
  window.location.search = url.search
  const entry = t.m('lib/create/publicEditor').filmEntry(q, !owner, true)
  assert.ok(entry.draftId)
  const initialVoiceMode = t.m('lib/cinematic/filmVoice2511').voiceModeFields(q.voice_mode).voice_mode
  let editor
  await t.montar(React.createElement(t.m('components/studio/StudioSimples').default, {
    entry: { ...entry, cartoonTalk: animals.bichoFalaLigado2412(null) }, motor: q.engine, filmes: [], campanha: q.intent_campaign,
    initialVoiceMode, showFilmStyle: true, moldura: p => { editor = p; return p.filmVoicePicker },
  }))
  assert.equal(editor.texto, idea)
  assert.equal(editor.duracao, seconds)
  assert.equal(t.um(p => p.children === 'Characters talk', 'voice picker').props['aria-pressed'], true)
  const { draft } = editor.signupFilmDraft()
  assert.equal(draft.look, 'animated3d')
  assert.equal(draft.language, 'en')
  assert.ok(draft.dialogue)
  assert.equal(draft.aspect, '9:16')
  assert.equal(draft.engine, 'seedance')
  assert.equal(draft.verbatim, false)
  await t.desmontar()
}
console.log('PASS · public copy, FAQ, cost and 5 editor arrivals with Characters talk selected')
