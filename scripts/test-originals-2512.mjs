// Originals, 25/12: five stories, the first four on the scenes of the home. Which story each address opens, who leads each
// draft, how large every picture really is and who never gets a film. Every rule has a broken copy that turns it red.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const { loader } = require('../docs/recreate-0911/test-recreate.cjs')
const h = React.createElement
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n')
const F = {
  homeEs: 'lib/ui/homeZero/es.ts',
  story: 'lib/originals/story.ts', stage: 'components/originals/PublicStage.tsx', screen: 'components/originals/Screening.tsx', draft: 'components/originals/guestDraft.ts',
  css: 'components/originals/originals.css', film: 'components/seo/FilmeDaCena.tsx', motion: 'components/homeZero/emCena.ts', es: 'lib/ui/interface/mais/es.ts', he: 'lib/ui/interface/he.ts',
}
const LANGUAGES = ['es', 'de', 'fr', 'it', 'ru', 'he', 'nl', 'pl']
const TABS = [['cartoon', 'Lumi'], ['otto', 'Otto'], ['tilly', 'Tilly'], ['film', 'Film'], ['tico', 'Tico']]
const SCENES = { cartoon: 'raposinha', otto: 'robo', tilly: 'menina', film: 'capitao' }
const HERO = { cartoon: 'Lumi', otto: 'Otto', tilly: 'Tilly', tico: 'Tico' }
const QUESTION = { cartoon: 'What happens next?', otto: 'Who helps Otto?', tilly: 'Who comes next?', film: 'What happens next?', tico: 'Who saves Tico?' }
const text = html => html.replace(/<[^>]+>/g, '').replaceAll('&#x27;', "'").replaceAll('&amp;', '&')

// The real size of a file, read from its own header.
function size(file) {
  assert.ok(fs.existsSync('public' + file), 'missing file: ' + file)
  const b = fs.readFileSync('public' + file)
  if (file.endsWith('.mp4')) { const at = b.indexOf('avc1', b.indexOf('stsd')); return [b.readUInt16BE(at + 28), b.readUInt16BE(at + 30)] }
  assert.equal(b.toString('latin1', 12, 16), 'VP8 ', 'webp of another kind: ' + file)
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]
}
const fits = (file, width, height, why) => { const [w, y] = size(file); assert.ok(w >= width && y >= height, `${why}: ${file} is ${w} x ${y}, the page asks for ${width} x ${height}`) }

const storage = {
  getItem(k) { return this[k] ?? null },
  setItem(k, value) { this[k] = String(value) },
  removeItem(k) { delete this[k] },
}
globalThis.sessionStorage = storage

async function check(overrides = {}) {
  const src = k => overrides[F[k]] ?? read(F[k])
  const stubs = react => ({ react, 'next/navigation': { usePathname: () => '/originals' }, '@/components/AccountActorContext': { useAccountActor: () => null } })
  const load = loader(stubs(React), overrides)
  const S = load(F.story), { PublicStage } = load(F.stage)
  const page = (query, L = load) => renderToStaticMarkup(h(L(F.stage).PublicStage, (({ kind, index }) => ({ kind, initial: index }))(S.publicSelection(query))))

  // Every address, the old ones included.
  for (const [query, kind, index] of [
    [{}, 'cartoon', -1], [{ path: '2' }, 'cartoon', 1],
    [{ story: 'cartoon' }, 'cartoon', -1], [{ story: 'cartoon', path: '1' }, 'cartoon', 0], [{ story: 'cartoon', path: '3' }, 'cartoon', 2],
    [{ story: 'film' }, 'film', -1], [{ story: 'film', path: '3' }, 'film', 2],
    [{ story: 'tico' }, 'tico', -1], [{ story: 'tico', path: '1' }, 'tico', 0], [{ story: 'tico', path: '2' }, 'tico', 1], [{ story: 'tico', path: '3' }, 'tico', -1],
    [{ story: 'otto', path: '2' }, 'otto', 1], [{ story: 'tilly' }, 'tilly', -1], [{ story: 'tilly', path: '3' }, 'tilly', 2],
    [{ story: 'lumi' }, 'cartoon', -1], [{ story: '__proto__' }, 'cartoon', -1], [{ story: ['tico', 'film'] }, 'cartoon', -1], [{ story: 'otto', path: ['1', '2'] }, 'otto', -1],
  ]) assert.deepEqual({ ...S.publicSelection(query) }, { kind, index }, 'address ' + JSON.stringify(query))

  // What each story shows.
  const { cenaZero, capaZero, videoZero } = load('lib/home/homeZeroCenas')
  for (const [kind, tab] of TABS) {
    const html = page({ story: kind })
    const nav = html.match(/<nav[\s\S]*?<\/nav>/)[0]
    assert.deepEqual([...nav.matchAll(/href="([^"]*)"[^>]*>([^<]*)</g)].map(m => [m[1], m[2]]), TABS.map(([k, name]) => ['/originals?story=' + k, name]), 'tabs')
    assert.equal(nav.match(/aria-current="page">([^<]*)</)[1], tab, 'open tab')
    assert.equal(text(html.match(/<h1>[\s\S]*?<\/h1>/)[0]), QUESTION[kind], 'question of ' + kind)
    assert.doesNotMatch(html, /\.mp4" (?:muted|loop)/, 'the server sends only the cover')
    const scene = SCENES[kind]
    assert.equal(/Watch episode/.test(html), kind === 'tico', 'Watch episode belongs to Tico: ' + kind)
    if (!scene) { assert.match(html, /src="\/previews\/galeria\/tico-originals\.mp4#t=0\.1"/, 'the episode of Tico'); continue }
    assert.ok(html.includes(`data-scene="${scene}"`) && html.includes(`src="${capaZero(scene)}"`), 'scene of ' + kind)
    assert.ok(text(html).includes(cenaZero(scene).frase), 'the line of the scene: ' + kind)
    if (HERO[kind]) assert.equal(cenaZero(scene).personagem, HERO[kind].toLowerCase(), 'the scene shows the hero: ' + kind)
  }

  // Sizes: the frame stops at the size of the file, so nothing is ever stretched.
  const css = src('css')
  const cap = (selector, why) => {
    const rule = css.slice(css.indexOf(selector)).match(/\{([^}]*)\}/)[1]
    const [w, y] = ['width', 'height'].map(side => Number(rule.match(new RegExp(`max-${side}:(\\d+)px`))?.[1] ?? Infinity))
    assert.ok(w < Infinity && y < Infinity, 'no limit: ' + why)
    return [w, y]
  }
  assert.ok(css.includes('.ko-screen .ko-clean-cover {'), 'cover rule of Tico')
  for (const scene of Object.values(SCENES)) for (const file of [capaZero(scene), videoZero(scene)]) {
    fits(file, 1920, 1080, 'scene smaller than the home')
    fits(file, ...cap('.ko-room .ko-screen[data-scene] :is(img,video) {position', 'scene'), 'drawn larger than the file')
  }
  const still = page({ story: 'tico' }).match(/<img class="ko-clean-cover" src="([^"]*)"/)[1]
  fits(still, ...cap('.ko-screen .ko-clean-cover {', 'Tico'), 'drawn larger than the file')
  assert.ok(Math.max(...size(still)) >= 1000, 'the still of Tico is the small one')

  // The choices: chapter art where there are doors, a large picture where there are friends.
  const { guestDraft } = load(F.draft)
  const { validateKidsCartoonRequest, kidsContentRefusal, cartoonCharacters } = load('lib/kidsCartoon/kidsCartoon')
  const { TRIAL_FREE_FILM_SECONDS } = load('lib/freeTierOffer')
  const { readCartoonReturn } = load('lib/kidsCartoon/cartoonReturnDraft'), { restoreFilm } = load('lib/create/publicEditor')
  const stories = { cartoon: S.lumiStory, otto: S.ottoStory, tilly: S.tillyStory, film: S.shipStory, tico: S.ticoStory }
  const campaigns = {}, drafts = new Set()
  for (const [kind, story] of Object.entries(stories)) {
    const html = page({ story: kind })
    const art = html.slice(html.indexOf('ko-choices'))
    if (kind === 'cartoon' || kind === 'film') assert.equal(art.split('chapters-v2.webp').length, 4, 'chapter art of ' + kind)
    else for (const p of story.paths) { assert.ok(art.includes(`src="${p.art}"`), 'picture of ' + p.title); fits(p.art, 720, 720, 'choice too small') }
    for (const [i, choice] of story.paths.entries()) {
      const url = new URL(guestDraft(story, i, null), 'https://fixture.test'), q = url.searchParams, why = kind + ' ' + (i + 1)
      assert.equal(url.pathname, '/create/' + story.kind, 'editor of ' + why)
      assert.deepEqual([...q.keys()].sort(), ['draft', 'intent_campaign', 'resume'], 'nothing else in the address: ' + why)
      ;(campaigns[kind] ??= []).push(q.get('intent_campaign'))
      const draft = story.kind === 'film' ? restoreFilm(q.get('draft')) : readCartoonReturn(q.get('draft'), null)
      const idea = story.kind === 'film' ? draft.text : draft.idea
      drafts.add(idea)
      assert.equal(draft.duration, TRIAL_FREE_FILM_SECONDS, 'length of ' + why)
      if (story.kind === 'film') { assert.ok(idea.startsWith(cenaZero(SCENES.film).frase), 'the film starts with the scene: ' + why); continue }
      // The lead of the draft is the hero of the story, and nothing was written or made yet.
      assert.equal(draft.character, HERO[kind].toLowerCase(), 'lead of ' + why)
      assert.deepEqual([draft.stage, draft.script, draft.language], ['idle', '', 'en'], 'ready draft: ' + why)
      assert.ok(idea.startsWith(HERO[kind] + ', '), 'the draft presents the hero: ' + why)
      assert.ok(validateKidsCartoonRequest({ ...draft, ideaId: null }).ok && kidsContentRefusal(idea) === null, 'the editor accepts it: ' + why)
      const friends = cartoonCharacters(false).map(c => c.name).filter(name => name !== HERO[kind] && new RegExp(`\\b${name}\\b`).test(idea))
      assert.deepEqual(friends, kind === 'cartoon' ? [] : [choice.title], 'who is in the draft: ' + why)
      if (kind !== 'cartoon') assert.ok(choice.hint.startsWith(choice.title + ' '), 'the hint is about the friend: ' + why)
      // Lumi crosses the sky on a paper bird, with no lantern in sight.
      else assert.ok(/paper bird/.test(idea) && !/lantern/i.test(idea + choice.hint), 'the text of the scene: ' + why)
    }
    assert.throws(() => guestDraft(story, story.paths.length, null), 'choice that does not exist: ' + kind)
  }
  assert.equal(drafts.size, 14, 'fourteen different drafts')
  assert.deepEqual(campaigns, {
    cartoon: Array(3).fill('originals_cartoon'), otto: ['originals_otto_lumi', 'originals_otto_tilly', 'originals_otto_fynn'],
    tilly: ['originals_tilly_lumi', 'originals_tilly_otto', 'originals_tilly_fynn'], film: Array(3).fill('originals_film'), tico: ['originals_tico_lumi', 'originals_tico_fynn'],
  }, 'campaigns')

  // The film of a scene: silent, in a loop, the wide file on every screen. Reduced motion and data saving never ask for it.
  // The component runs with its effects, outside a browser, until nothing changes.
  const run = (kind, { calm = false, saving = false, width = 1600 } = {}) => {
    const listen = { addEventListener() {}, removeEventListener() {} }
    globalThis.window = { ...listen, innerWidth: width, matchMedia: query => ({
      ...listen, matches: query === '(max-width: 860px)' ? width <= 860 : calm,
    }) }
    globalThis.document = { ...listen, hidden: false }
    globalThis.IntersectionObserver = class { constructor(cb) { this.cb = cb } observe() { this.cb([{ isIntersecting: true }]) } disconnect() {} }
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { connection: { saveData: saving } } })
    let props, at, changed, effects, tree
    const asked = loader({ ...stubs(React), '@/components/seo/FilmeDaCena': { __esModule: true, default: p => { props = p; return null } } }, overrides)
    renderToStaticMarkup(h(asked(F.stage).PublicStage, { kind, initial: -1 }))
    const cells = [], cell = make => cells[at++] ??= make()
    const Film = loader({ react: { ...React,
      useRef: current => cell(() => ({ current })),
      useState: first => { const c = cell(() => ({ value: first })); return [c.value, next => { const value = typeof next === 'function' ? next(c.value) : next; if (value !== c.value) { c.value = value; changed = true } }] },
      useEffect: (effect, deps) => { const c = cell(() => ({})); if (!c.deps || deps.some((d, i) => d !== c.deps[i])) { c.deps = deps; effects.push(effect) } },
    } }, overrides)(F.film).default
    const every = el => !el || typeof el !== 'object' ? [] : [el, ...[el.props.children].flat().flatMap(every)]
    do {
      changed = false; at = 0; effects = []
      tree = every(Film(props))
      for (const el of tree) if (el.ref) el.ref.current = { play: async () => {}, pause() {} }
      for (const effect of effects) effect()
    } while (changed)
    return tree.find(el => el.type === 'video').props
  }
  for (const [kind, scene] of Object.entries(SCENES)) {
    for (const width of [1600, 768, 390]) {
      const v = run(kind, { width })
      assert.equal(v.src, videoZero(scene), 'film of ' + kind + ' at ' + width)
      assert.ok(v.muted && v.loop && v.playsInline && !v.controls, 'silent loop: ' + kind)
    }
    assert.equal(run(kind, { calm: true }).src, undefined, 'film with reduced motion: ' + kind)
    assert.equal(run(kind, { saving: true }).src, undefined, 'film with data saving: ' + kind)
  }

  // An invitation to vote keeps the frame, the art and the draft it always had.
  const { RoomLayout, Choices } = load(F.screen)
  const guest = S.filmStory('Ship at sea')
  const room = renderToStaticMarkup(h(RoomLayout, { story: guest, title: 'A night at sea', src: '/api/originals?id=1' }, h(Choices, { story: guest, selected: -1 })))
  assert.ok(room.includes('src="/api/originals?id=1#t=0.1"') && room.includes('Watch episode') && room.includes('<h2 dir="auto" data-long="false">A night at <em>sea</em></h2>'), 'invitation')
  assert.doesNotMatch(room, /data-scene|data-hero|cena-filme|ko-logline|ko-switch/, 'invitation without the scenes')
  assert.equal(S.viewerIdea(guest, 0), 'An empty sailing ship drifts out of a storm. The water goes still. What surfaces next? A brass bell rises, ringing.', 'draft of a voter')
  assert.match(guestDraft(guest, 0, null), /intent_campaign=originals_film$/)

  // Every phrase of the page in every language of the menu.
  const phrases = html => [...html.matchAll(/>([^<>]*[a-z][^<>]* [^<>]*)</g)].map(m => text('>' + m[1])).map(s => s.replace(/^>/, '').trim()).filter(s => / /.test(s))
  const { loadInterfaceDictionary } = load('lib/ui/interfaceDictionaries')
  for (const code of LANGUAGES) {
    const dict = await loadInterfaceDictionary(code)
    const L = loader(stubs({ ...React, useContext: c => { const v = React.useContext(c); return v && 'choose' in v ? { ...v, language: code, dict, reserva: loader({}, overrides)('lib/ui/interfaceReserva').RESERVA } : v } }), overrides)
    // O render estático não dispara useEffect. Carregue a mesma tabela da tela após a escolha.
    await L('lib/home/homeZeroTexto').carregaTextoZero(code)
    for (const [kind] of TABS) for (const path of ['1', '2', '3']) {
      const said = text(page({ story: kind, path }, L))
      for (const en of phrases(page({ story: kind, path }))) assert.ok(!said.includes(en), `still in English in ${code}: ${en}`)
    }
  }
  assert.doesNotMatch(TABS.map(([kind]) => text(page({ story: kind }))).join(' '), /[ãõç]|\b(?:você|história|filme)\b/i, 'Portuguese')
  assert.doesNotMatch(src('story'), /\b(?:earn|money|income|automatic\w*|guarantee\w*|every day)\b/i, 'promise')
}
await check()

const broken = [
  ['story', "?? 'cartoon'\n", "?? 'tico'\n", /address \{\}/],
  ['story', "['otto','tilly','film','tico']", "['otto','tilly','film']", /address \{"story":"tico"\}/],
  ['stage', 'const tabs = Object.keys(features)', 'const tabs = Object.keys(features).reverse()', /tabs/],
  ['stage', "scene:'robo', ", '', /Watch episode belongs to Tico: otto/],
  ['stage', "ask:'Who helps Otto?'", "ask:'Who comes next?'", /question of otto/],
  ['stage', "poster:'/home-zero/ideias/tico.webp'", "poster:'/posters/galeria/boneco-de-neve.webp'", /drawn larger than the file/],
  ['css', 'max-width:768px;', '', /no limit: Tico/],
  ['css', 'max-height:1080px;', '', /no limit: scene/],
  ['draft', "character:story.hero ?? 'lumi'", "character:'lumi'", /lead of otto 1/],
  ['draft', "'originals_'+story.hero+'_'", "'originals_tico_'", /campaigns/],
  ['story', "capaZero('robo', true)", "'/home-zero/robo-x.webp'", /missing file/],
  ['story', "art: capaZero('fynn', true), hint: 'Fynn warms", "art: '/home-zero/fynn-t.webp', hint: 'Fynn warms", /choice too small/],
  ['story', 'crosses the night sky on a blue paper bird. It lands', 'lifts a lantern. It lands', /the text of the scene: cartoon 1/],
  ['story', 'Tilly, a girl in a yellow raincoat, plants it', 'Fynn, a little green dragon, plants it', /who is in the draft: otto 2/],
  ['film', 'const toca = naTela && movimento', 'const toca = naTela', /film with reduced motion/],
  ['motion', '=== false && !poupa', '=== false', /film with data saving/],
  ['film', '!deitada && celular()', 'celular()', /film of cartoon at 768/],
  ['film', 'muted loop playsInline', 'muted playsInline', /silent loop/],
  ['screen', '{p.art ? <img', '{story.hero ? <img', /chapter art of cartoon/],
  ['screen', 'data-kind={story.kind} data-hero={story.hero}', "data-kind={story.kind} data-hero={story.hero ?? 'guest'}", /invitation without the scenes/],
  ['homeEs', 'A little fox crosses the night sky on a paper bird.', 'A little fox  crosses the night sky on a paper bird.', /still in English in es: A little fox/],
  ['es', "'Who comes next?': ", "'Who comes  next?': ", /still in English in es: Who comes/],
  ['he', "'Tilly & the Giant': ", "'Tilly and the Giant': ", /still in English in he: Tilly & the/],
]
for (const [where, from, to, reason] of broken) {
  const source = read(F[where])
  assert.ok(source.includes(from), 'broken copy lost its place: ' + from)
  await assert.rejects(check({ [F[where]]: source.replace(from, () => to) }), reason, where + ': ' + from)
}
console.log(`Originals · 18 addresses, 5 stories, 14 drafts, ${LANGUAGES.length} languages, real sizes, no film with reduced motion · ${broken.length} broken copies detected.`)
