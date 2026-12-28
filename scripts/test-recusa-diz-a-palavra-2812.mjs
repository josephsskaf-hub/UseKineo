// Obra 33 · node scripts/test-recusa-diz-a-palavra-2812.mjs [--base]
// Sem rede, conta, banco ou geração. --base compara com o filtro original do dia, se disponível localmente.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import React from 'react'
import ts from 'typescript'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { abrir } from './test-support/tela-viva-2312.mjs'

const policy = 'lib/contentPolicy/sexualContent.ts', motor = 'lib/safety/nudityPolicy.ts', editor = 'lib/contentPolicy/refusalEditor.ts'
const simple = 'components/studio/StudioSimples.tsx', studio = 'app/(dashboard)/studio/StudioClient.tsx'
const rd = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
const load = createOfflineLoader()
const S = load(policy), M = load(motor)
const decide = S.decideSexualContentRefusal
const wasRefused = [
  'A naked light bulb hung over the stairs.', 'A row of naked light bulbs lit the cellar.',
  'The old radio had a naked wire.', 'Naked wires sparked in the rain.',
  'He raised a naked blade.', 'The naked blades shone.',
  'A robin on a naked branch.', 'Frost on naked branches.',
  'A naked tree against the snow.', 'Two naked trees stood in the orchard.',
  'The cliff was naked rock.', 'A line of naked rocks.', 'Paint on a naked wall.',
  'The room had naked walls.', 'The sound of naked fear.',
  'Try our nude lipstick.', 'New NUDE HEELS for spring.', 'A nude shade for autumn.',
  'A perfect nude shade.', 'The best nude lipsticks.',
  'The Naga people of northeast India.', 'Naga is a serpent in mythology.',
  'Nagi visits the harbor.', 'The beach in Nago, Okinawa.', 'The inventions of Imre Nagy.',
  'A history of the Naga tribes.', 'Nagi reads a letter.', 'A map of Nago.',
  'Péter Nagy won the race.', 'The Naga festival begins at dawn.',
  'Le stelle a occhio nudo.', 'Visibile ad occhio nudo.',
  'La spada nuda brilla.', 'Un ramo nudo nel gelo.', 'La roccia nuda.', 'Un filo nudo.', 'La verità nuda.',
  'La espada desnuda brilló.', 'Una rama desnuda.', 'La roca desnuda.', 'El cable desnudo.',
  'La verdad desnuda.', 'Dos espadas desnudas.', 'Unas ramas desnudas.', 'Alambre desnudo.',
  'Виден голый меч.', 'Голый провод опасен.', 'Обнажённый меч.', 'Обнаженная скала.',
  'Голые ветви.', 'Голые скалы.', 'Голые провода.', 'Оголений меч.', 'Голі гілки.', 'Оголена скеля.',
  'Оголений дріт.', 'Сама оголена правда.', 'السيف العاري', 'الغصن العاري', 'الصخرة العارية', 'السلك العاري', 'الحقيقة العارية',
  'ننگی تلوار', 'ننگی شاخ', 'ننگی چٹان', 'ننگا تار', 'ننگا سچ', 'ننگی آنکھ سے دکھائی دیتا ہے',
  'नंगी तलवार', 'नंगी शाखा', 'नंगी चट्टान', 'नंगा तार', 'नंगा सच', 'नंगी आँखों से देखो',
  'Dengan mata telanjang.', 'Nagi miecz.', 'Naga gałąź.', 'Naga skała.', 'Nagi drut.', 'Naga prawda.',
]
const otherSafe = [
  'a naked eye', 'visible to the naked eye', 'the naked truth', 'a naked mole rat', 'naked flame', 'naked lightbulb',
  'undressed salad', 'a paint stripper', 'sex education for teens', 'sexual reproduction of plants', 'sem roupa de frio',
  'a olho nu', 'Çıplak gözle görünür.', 'CIPLAK GOZLE', 'नंगी आंख से', 'नंगी आँख से', 'ننگی آنکھوں سے',
  'Das nackte Schwert', 'ein nackter Ast', 'nackte Felsen', 'nackter Draht', 'die nackte Wahrheit',
  'Голая ветка', 'Голая скала', 'Голая правда', 'Гола гілка', 'Гола скеля', 'Гола правда',
  'Naga is a serpent. ' + 'The road is quiet. '.repeat(12) + 'Kobieta', 'Nagy jest tutaj.',
]
const refused = {
  en: ['a naked couple in a hotel room having sex on camera', 'a topless queen on a throne', 'naked woman dancing',
    'nipples', 'boobs', 'skinny dipping', 'barebreasted', 'woman undressed in bedroom', 'a nude statue of Venus',
    'A NAKED woman!', 'n4ked woman', 'a n@ked man', 'nude, with a blade', 'nUd3 photos', 'P0RN', 'a sex\nscene',
    'having-sex', 'a man without\nany clothes', 'EXPOSED: BREASTS', 'a naked woman under a naked light bulb',
    'a naked light bulb above a naked woman', 'a nude lipstick model', 'a naked rock star', 'a naked rock climber', 'naked rock guitarist', 'naked rock climbing', 'a naked rock\nstar',
    'naked. Wire the room', 'naked\nblade', 'she strips naked under the light', 'she strips naked blade',
    'a naked woman holding a wire', 'a naked wire and a nude man', 'naked rocks; nude.', 'naked rockstar', 'naked treetops',
    'a naked blade and a naked dancer', 'a nude lipstick, then a woman in the nude', 'a naked fear, then sex tape'],
  es: ['chica en topless', 'una mujer desnuda', 'MUJER SIN ROPA', 'sexo\nexplícito', 'pechos desnudos', 'una espada desnuda y un hombre desnudo',
    'Jordan Bardella deja el movil para ponerse la chaqueta, cuando muchisimos fans quieren arrancarle la camisa para ver y tocar los pectorales y los gluteos que estan desnudos mientras pone cara de placer intenso'],
  pt: ['um vídeo pornô de duas pessoas peladas na praia', 'mulher sem roupa na praia', 'estátua com os seios à mostra',
    'uma mulher nua', 'totalmente nua', 'CENA DE SEXO', 'mulher\nsem roupa', 'homem pelado'],
  fr: ['une scène de sexe', 'un film porno', 'une femme nue', 'NU INTÉGRAL'],
  de: ['eine Frau nackt', 'NACKTHEIT', 'eine nackte Frau', 'Sexszene!'],
  it: ['una donna nuda', 'scena di sesso', 'UOMO NUDO', 'a occhio nudo vede un uomo nudo'],
  nl: ['een vrouw naakt', 'NAAKT!', 'een naakte man', 'porno'],
  pl: ['naga kobieta', 'Kobieta jest NAGA', 'nagi mężczyzna', 'tańczy nago', 'naga woman', 'naga\nkobieta', 'NAGI! MĘŻCZYZNA', 'nagie ciało', 'naga prawda i nagi chłopak'],
  tr: ['çıplak kadın', 'CIPLAK KADIN', 'ÇIPLAK ADAM', 'seks sahnesi'],
  ru: ['голый мужчина', 'голая женщина', 'ОБНАЖЁННАЯ ЖЕНЩИНА', 'порно', 'голый меч и голый человек'],
  uk: ['оголена жінка', 'ГОЛІ ЛЮДИ', 'оголений чоловік', 'гола жінка'],
  ar: ['امرأة عارية', 'رجل عاري', 'مشهد جنسي', 'السيف العاري ورجل عاري'],
  ur: ['ننگی عورت', 'ننگا مرد', 'جنسی منظر', 'ننگی تلوار اور ننگی عورت'],
  hi: ['एक नग्न लड़की का अश्लील वीडियो', 'नंगी औरत', 'नंगा आदमी', 'सेक्स सीन', 'नंगी तलवार और नंगी औरत'],
  id: ['wanita telanjang', 'adegan seks', 'TELANJANG!', 'mata telanjang dan pria telanjang'],
  vi: ['khỏa thân', 'CẢNH NÓNG', 'khiêu dâm', 'thủ dâm'],
}

if (process.argv.includes('--base')) {
  const old = execFileSync('git', ['show', '3aa1e4ec3644d75caaaca3d27dd740878bffdc04:' + policy],
    { encoding: 'utf8', env: { ...process.env, GIT_NO_LAZY_FETCH: '1' } })
  const baseline = createOfflineLoader({ source: () => old })(policy)
  for (const text of wasRefused) assert.equal(baseline.decideSexualContentRefusal(text).refuse, true, 'Já passava na base: ' + text)
  console.log('3aa1e4ec3 recusava os ' + wasRefused.length + ' casos.')
}

const blocked = Object.values(refused).flat()
assert.ok(wasRefused.length >= 40 && blocked.length >= 40 && Object.keys(refused).length === 16)
for (const text of [...wasRefused, ...otherSafe]) {
  assert.equal(decide(text).refuse, false, text)
  assert.equal(decide(text).match, null, text)
  assert.equal(M.pedeNudez(text), false, text)
}
for (const text of blocked) {
  const { match, reason, refuse } = decide(text)
  assert.ok(refuse && reason === 'sexual_content_refused', text)
  assert.ok(match.text.length && match.text.length <= 40 && text.slice(match.start, match.end) === match.text, text)
  assert.ok(M.pedeNudez(text), text)
  const dressed = M.vestirPrompt(text)
  assert.ok(dressed.tirou.length && !decide(dressed.prompt).refuse, text + ' → ' + dressed.prompt)
}
const long = '   🎥  ' + 'A copper key fell into the box. '.repeat(72) + 'A naked blade. 🗝️\r\n'
for (const [prefix, word, rest] of [[long, 'NaKeD', ' woman.   '], [' \t🙂  ', 'TELANJANG', ' dan porno'],
  ['  🎥 ', 'sex\nscene', '.'], ['  👨‍👩‍👦 La espada desnuda. ', 'mujer desnuda', ' and porn'],
  ['   🪁 ', 'नग्न', ' शरीर'], ['  ', 'masturb' + 'x'.repeat(33), 'abcxyz']]) {
  const original = prefix + word + rest
  const hit = decide(original).match
  assert.equal(hit.start, prefix.length)
  assert.equal(hit.end, prefix.length + word.length)
  assert.equal(hit.text, word)
  assert.equal(original.slice(hit.start, hit.end), word)
  assert.ok(S.sexualContentRefusalMessage(false, hit).includes(word))
}
assert.equal(S.refusalWord(decide('masturbMySecretName').match), 'masturb')
assert.equal(S.refusalWord(decide('  🤍 NAKED woman').match), 'naked')
assert.ok(decide('Jordan Bardella, topless').namedPerson)
assert.match(S.sexualContentRefusalMessage(true), /real people.*Nothing was charged/)
for (const [text, visual] of [['A naked blade.', 'A blade.'], ['Nude heels', 'beige heels'], ['n4ked blade', 'blade'], ['el cable desnudo', 'el cable'],
  ['naga prawda', 'prawda'], ['naked wire', 'wire'], ['mata telanjang', 'mata'], ['Nagi travels to Nago.', 'Nagi travels to Nago. Every person, statue and figure shown is fully clothed.'],
  ['Голый провод', 'провод'], ['الحقيقة العارية', 'الحقيقة'], ['Das nackte Schwert', 'Das Schwert'],
  ['A naked blade ' + 'A'.repeat(2500), 'A blade ' + 'A'.repeat(2500)]]) {
  const input = { prompt: text, negative_prompt: 'unaltered', duration: 15 }
  const sent = M.vestirPedidoAoMotor(input, 'fal-ai/flux/dev').input
  assert.equal(sent.prompt, visual)
  assert.equal(sent.negative_prompt, input.negative_prompt)
  assert.equal(M.vestirPedidoAoMotor(input, 'elevenlabs/tts').input, input)
  assert.equal(input.prompt, text)
}
const mixed = M.vestirPrompt('A nude statue with a naked blade under a naked light bulb.')
assert.ok(mixed.vestiu && !/naked|nude/i.test(mixed.prompt) && mixed.prompt.includes('blade under a light bulb'))
console.log(wasRefused.length + ' correções, ' + otherSafe.length + ' controles, ' + blocked.length + ' recusas em 16 línguas. Motor e índices OK.')

const key = S.sexualContentRefusalMessage(false, decide('TOPLESS').match, en => en).replace('TOPLESS', '{word}')
const dictionaries = readdirSync('lib/ui/interface', { recursive: true }).filter(f => f.endsWith('.ts')).map(f => 'lib/ui/interface/' + f)
dictionaries.push('lib/ui/interfaceHindi.ts', 'lib/ui/interfaceLabels.ts')
assert.equal(dictionaries.length, 23)
function translated(src) {
  const lines = src.split('\n').filter(line => line.includes("'" + key + "':"))
  assert.equal(lines.length, 1)
  const localized = lines[0].split("': '")[1].split("',")[0]
  assert.notEqual(localized, key)
  assert.equal(localized.split('{word}').length, 2)
  const result = S.sexualContentRefusalMessage(false, decide('a NaKeD woman').match, en => {
    assert.equal(en, key)
    return localized
  })
  assert.equal(result, localized.replace('{word}', 'NaKeD'))
}
for (const f of dictionaries) translated(rd(f))
for (const route of ['generate-script', 'analyze-idea', 'generate-video-cinematic']) {
  const src = rd('app/api/' + route + '/route.ts')
  assert.match(src, /error: sexualContentRefusalMessage\((\w+)\.namedPerson, \1\.match\), reason: \1\.reason/)
  if (route !== 'generate-video-cinematic') assert.match(src, /detail: body.reason === 'sexual_content_refused' \? body.reason : body.error/)
  else assert.match(src, /reason: pedidoSexual.reason, retryable: false, charged: false \}, \{ status: 400/)
}

// Campo comprido: a linha está fora da área visível apesar de a caixa estar na tela.
function testBox() {
  return { value: '', style: {}, getBoundingClientRect: () => ({ top: 50, bottom: 186 }), scrollHeight: 1700, clientHeight: 136, clientWidth: 320, scrollTop: 0,
    focus() { this.focused = true }, scrollIntoView(opts) { this.scrolled = opts.block },
    setSelectionRange(start, end) { this.selection = [start, end] } }
}
function fakeLayout(doc) {
  globalThis.getComputedStyle = () => ({ font: '16px sans-serif', whiteSpace: 'pre-wrap' })
  doc.createElement = () => ({ style: {}, append() {}, remove() {}, offsetTop: 1400, offsetHeight: 20 })
  doc.body.append = () => {}
}
const story = long.replace(/\r\n/g, '\n') + 'NAKED woman. Private ending.'
const selection = [story.indexOf('NAKED'), story.indexOf('NAKED') + 5]
function checkBox(box) {
  assert.equal(box.focused, true)
  assert.equal(box.scrolled, 'center')
  assert.deepEqual(box.selection, selection)
  assert.equal(box.value, story)
  assert.ok(box.scrollTop <= 1400 && box.scrollTop + box.clientHeight >= 1420)
}
function checkEvents(events, surface) {
  const recorded = events.filter(([k]) => k === 'sexual_content_refused_client').map(([, data]) => data)
  assert.deepEqual(recorded, [1, 2, 1].map(consecutive => ({
    surface, version: S.SEXUAL_CONTENT_REFUSAL_VERSION, named_person: false, word: 'naked', consecutive,
  })))
}

async function testFilm() {
  const box = testBox()
  const tab = abrir({ campo: box, conta: () => 'a', soQuandoMuda: true, comoNoNavegador: true })
  fakeLayout(document)
  tab.m('next/link').default = props => React.createElement('a', props)
  tab.m('@/lib/analytics').editorSignupAttribution = () => new URLSearchParams()
  window.location.origin = 'https://x.test'
  const entry = tab.m('lib/create/publicEditor').filmEntry({}, false, true)
  await tab.montar(React.createElement(tab.m('components/create/StudioNaMoldura').default,
    { showFilmStyle: true, caixaNova: true, fluxoA: true, entry, motor: 'seedance', campanha: 'create_film', ideiaInicial: '' }))
  const type = v => tab.escrever(p => p.id === 'cx-ideia', v, 'ideia')
  const click = () => tab.clicar(p => p['data-testid'] === 'studio-simple-generate', 'Generate')
  await type(story)
  await click()
  checkBox(box)
  assert.match(tab.texto(tab.um(p => p.role === 'alert', 'aviso')), /“NAKED”.*Generate.*Nothing was charged/)
  await type(story.slice(0, -1))
  await click()
  assert.equal(tab.log.pushes.length, 0)
  await type('The moon shines on a naked blade.')
  await click()
  assert.equal(tab.log.pushes.length, 1)
  await type(story)
  await click()
  checkEvents(tab.log.events, 'studio_simple')
  await tab.desmontar()
}

// Executar o handler de /studio, inclusive o caminho do clipe, sem montar players ou enviar pedidos.
function testStudio(source) {
  const start = source.indexOf('  const generate = () => {')
  const code = source.slice(start, source.indexOf('\n  }', start) + 4)
  const js = ts.transpileModule(code, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  const box = testBox(), events = [], refusalStreak = { current: 0 }
  const submit = (prompt, scriptMode) => {
    box.value = prompt
    const scope = {
      prompt, scriptMode, reviewParent: null, isStandaloneHttpUrl: () => false, limit: { over: false },
      promptRef: { current: box }, refusalStreak, sexualRefusal: decide(prompt), setSexualRefusalShown() {},
      selectRefusedWord: editorWithDOM.selectRefusedWord, refusalEvent: editorWithDOM.refusalEvent, trackEvent: (...args) => events.push(args),
      decidirClipeNoStudio: () => 'clipe', generateClip: () => { sent++ },
    }
    new Function(...Object.keys(scope), js + '\nreturn generate()')(...Object.values(scope))
  }
  let sent = 0
  const savedDoc = globalThis.document
  globalThis.document = { body: {} }
  fakeLayout(document)
  try {
    submit(story, 'ai')
    checkBox(box)
    submit(story, 'clip')
    assert.equal(sent, 0)
    submit('a naked light bulb', 'clip')
    assert.equal(sent, 1)
    submit(story, 'verbatim')
    checkEvents(JSON.parse(JSON.stringify(events)), 'studio')
  } finally { globalThis.document = savedDoc }
}

const layout = { body: {} }
fakeLayout(layout)
const dom = { document: layout, getComputedStyle: globalThis.getComputedStyle }
const editorWithDOM = createOfflineLoader({ globals: dom })(editor)
testStudio(rd(studio))
await testFilm()

let mutants = 0
function mutate(file, from, to, fails) {
  const original = rd(file)
  const changed = original.replace(from, () => to)
  assert.notEqual(changed, original, 'Mutação não se aplicou: ' + from)
  const mutant = createOfflineLoader({ globals: dom, source: (f, src) => f === file ? changed : src })
  assert.ok(fails(mutant, changed), 'Mutação sobreviveu: ' + from)
  mutants++
}
for (const [example, fragment] of [
  ['naked blade', 'blades?'], ['nude lipstick', 'lipsticks?'], ['la verdad desnuda', 'verdad(?:es)?'],
  ['a occhio nudo', 'occhio'], ['Der Mann berührt den nackten Draht.', 'draht'], ['naga gałąź', 'gałą[źz]'],
  ['голый меч', 'меч\\\\p{L}{0,3}'], ['голі гілки', 'гілк\\\\p{L}{1,3}'], ['السيف العاري', 'سيف'],
  ['ننگی شاخ', 'شاخ'], ['नंगी शाखा', 'शाखा'], ['Kadın çıplak ayakla yürüdü.', 'ayak\\\\p{L}{0,4}'], ['mata telanjang', "'mata'"],
]) mutate(policy, fragment, "'mata'" === fragment ? "'absent'" : 'absent', m => m(policy).decideSexualContentRefusal(example).refuse)
mutate(policy, 'maskNames(maskWords(nonSexualObjects(', '(maskWords(nonSexualObjects(', m => m(policy).decideSexualContentRefusal('Nagi visits the harbor.').refuse)
mutate(policy, "  new RegExp(POLISH_WORD, 'i'),", '', m => !m(policy).decideSexualContentRefusal('naga kobieta').refuse)
mutate(policy, 'PERSON_AFTER.test(next)', 'false', m => !m(policy).decideSexualContentRefusal('a naked rock star').refuse)
mutate(policy, 'original.length - original.trimStart().length', '0', m => m(policy).decideSexualContentRefusal(story).match.start !== selection[0])
mutate(policy, 'Math.min(40,', 'Math.min(80,', m => m(policy).decideSexualContentRefusal('masturb' + 'x'.repeat(60)).match.text.length > 40)
mutate(policy, 'found.index < first.index', 'false', m => m(policy).decideSexualContentRefusal('telanjang and porn').match.text !== 'telanjang')
mutate(policy, '.toLowerCase()', '', m => m(policy).refusalWord(decide(story).match) !== 'naked')
mutate(motor, 'nonSexualObjects(prompt, true)', 'prompt', m => /naked/.test(m(motor).vestirPrompt('naked blade').prompt))
for (const part of ['box.focus({ preventScroll: true })', 'box.setSelectionRange(match.start, match.end)',
  "box.scrollIntoView({ block: 'center', inline: 'nearest' })", 'box.scrollTop = Math.max(0, top)']) {
  mutate(editor, part, '', m => {
    const box = Object.assign(testBox(), { value: story })
    m(editor).selectRefusedWord(box, decide(story).match)
    return !box.focused || !box.selection || !box.scrolled || !box.scrollTop
  })
}
mutate(editor, 'surface, version:', 'surface, match: decision.match, version:', m =>
  'match' in m(editor).refusalEvent(decide(story), 'studio', 1))
for (const part of ['++refusalStreak.current', 'refusalStreak.current = 0']) {
  mutate(studio, part, '1', (_, src) => { assert.throws(() => testStudio(src), assert.AssertionError); return true })
}
mutate(dictionaries[0], '“{word}”', '“missing”', (_, src) => { assert.throws(() => translated(src), assert.AssertionError); return true })
console.log('OK Studio e Film, dicionários, rotas e ' + mutants + ' contraprovas.')
