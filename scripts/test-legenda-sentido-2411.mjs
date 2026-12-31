import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))
const load = createOfflineLoader()
const { agruparLegendaFaceless15: group } = load('@/lib/filmes/faceless15')
const { buildFree15CanonicalCaptions: canonical } = load('@/lib/free15CanonicalCaptions')
const sentido = load('@/lib/filmes/legendaSentido'), { idiomaDaLegendaDeSentido: gate } = sentido
const fixture = JSON.parse(fs.readFileSync('scripts/test-support/cooper-legenda-2411.json', 'utf8'))
const tokens = text => text.trim().split(/\s+/)
function timed(text, starts, end = 13.75) {
  const words = tokens(text)
  const times = starts ?? words.map((_, i) => end * i / words.length)
  assert.equal(times.length, words.length)
  return words.map((word, i) => ({ word, start: times[i], end: times[i + 1] ?? end }))
}
const wordsOf = cards => JSON.stringify(cards.flatMap(b => b.words))
const normalize = value => value.toLowerCase().replace(/[.,?!]/g, '')
function defects(cards, annotated) {
  let bad = 0
  for (let i = 1; i < cards.length; i++) {
    const boundary = [cards[i - 1].words.at(-1).word, cards[i].words[0].word].join(' ')
    if (annotated.includes(normalize(boundary))) bad++
  }
  return bad
}

let reads = 0
const authentic = async () => { reads++; return true }
// KINEO-ABRE-ESQUECIDAS-2712 [CEO 27/12] the switch is 'public': the customer gets the captions, and no account is looked up. The house rule ('internal') stays covered with the mode spelled out.
const I = 'internal'
assert.equal(sentido.LEGENDA_SENTIDO_RELEASE, 'public')
assert.equal(await gate('en', false, authentic), 'en', 'the customer did not get the captions')
assert.equal(await gate('pt-BR', false), 'pt')
assert.equal(await gate('es-419', false), 'es')
for (const other of ['de', 'fr-FR', 'tr', 'hi', 'ar', 'he', 'ja', '']) assert.equal(await gate(other, false, authentic), undefined, other)
assert.equal(await gate('pt-BR', true, undefined, I), 'pt')
assert.equal(await gate('ES_mx', true, authentic, I), 'es')
assert.equal(await gate('en', true, async () => false, I), undefined)
assert.equal(await gate('en', true, async () => { throw Error('auth unavailable') }, I), undefined)
assert.equal(await gate('en', false, authentic, I), undefined)
assert.equal(await gate('en', true, authentic, 'off'), undefined)
assert.equal(await gate('en', false, authentic, 'off'), undefined)
assert.equal(await gate('de', true, authentic, I), undefined)
assert.equal(reads, 1, 'no extra identity lookup for external, disabled or unsupported')
const route = fs.readFileSync('app/api/compose/route.ts', 'utf8')
assert.match(route, /faceless15\.formato\s*\?\s*await idiomaDaLegendaDeSentido\(language, contaDaCasaExata\(user\.email\), !comoCliente3112 && isServiceFinish/)
assert.match(route, /composeAdmin\.auth\.admin\.getUserById\(authenticatedUserId\)\s*return !error && contaDaCasaExata\(data\?\.user\?\.email\)/)
assert.equal((route.match(/buildFree15CanonicalCaptions\(\{[^{}]+idiomaDeSentido \}\)/g) ?? []).length, 2)
assert.equal((route.match(/aplicarFaceless15\([^\n]+\{ idiomaDeSentido, whisperWords:/g) ?? []).length, 2)

const { contaDaCasaExata, INTERNAL_EXACT_EMAILS } = load('@/lib/internalAccounts')
const statement = route.slice(route.indexOf('    const idiomaDeSentido ='), route.indexOf('    const faceless15Relato ='))
const runRouteGate = new (Object.getPrototypeOf(async function() {}).constructor)(
  'faceless15','language','user','isServiceFinish','composeAdmin','authenticatedUserId','idiomaDaLegendaDeSentido','contaDaCasaExata','comoCliente3112',
  statement + '\nreturn idiomaDeSentido'
)
const realInternal = INTERNAL_EXACT_EMAILS[0], fakeInternal = 'test-preview@example.org'
const noLookup = { auth: { admin: { getUserById() { throw Error('unexpected') } } } }
// the real route line, switch as it ships: the customer gets it, also when a server job finishes the film, with no second look at the account
assert.equal(await runRouteGate({formato:true},'en',{email:fakeInternal},false,noLookup,'id-1',gate,contaDaCasaExata),'en')
assert.equal(await runRouteGate({formato:true},'pt',{email:fakeInternal},true,noLookup,'id-1',gate,contaDaCasaExata),'pt')
assert.equal(await runRouteGate({formato:false},'en',{email:fakeInternal},false,noLookup,'id-1',gate,contaDaCasaExata),undefined)
// the same line with the switch as it was
const gateI = (l, i, c) => gate(l, i, c, I)
assert.equal(await runRouteGate({formato:true},'en',{email:fakeInternal},false,noLookup,'id-1',gateI,contaDaCasaExata),undefined)
assert.equal(await runRouteGate({formato:true},'en',{email:realInternal},false,noLookup,'id-1',gateI,contaDaCasaExata),'en')
let verifiedId
const serviceAdmin = {auth:{admin:{getUserById:async id => {verifiedId=id;return {data:{user:{email:fakeInternal}}}}}}}
assert.equal(await runRouteGate({formato:true},'en',{email:realInternal},true,serviceAdmin,'id-1',gateI,contaDaCasaExata),undefined)
assert.equal(verifiedId,'id-1')
verifiedId = undefined
assert.equal(await runRouteGate({formato:true},'en',{email:null},true,serviceAdmin,'id-1',gateI,contaDaCasaExata,true),undefined)
assert.equal(verifiedId,undefined, 'a montagem assinada como cliente não volta a consultar o e-mail da casa')
assert.equal(await runRouteGate({formato:false},'en',{email:realInternal},false,noLookup,'id-1',gateI,contaDaCasaExata),undefined)

const segment = (list, cuts) => {
  const ends = [...cuts, list.length]
  return ends.map((end, i) => ({ words: list.slice(ends[i - 1] ?? 0, end) }))
}
for (const track of fixture.tracks) {
  const { lang, text, starts, end, bind } = track
  const words = timed(text, starts, end)
  const before = group(words, 15)
  const after = group(words, 15, 5, await gate(lang, true))
  assert.equal(wordsOf(before), wordsOf(after), 'every token/start/end identical')
  assert.equal(JSON.stringify(before), JSON.stringify(group(words, 15, 5, await gate(lang, false, undefined, I))))
  assert.equal(JSON.stringify(after), JSON.stringify(group(words, 15, 5, await gate(lang, false))), 'the customer gets the same captions as the house')
  assert.ok(after.every(b => b.words.length <= 5 && (b.words.length >= 2 || b.fraseInteira)))
  const a = track.originalCuts ? segment(words, track.originalCuts) : before
  assert.ok(defects(a, bind) > 0, 'original has annotated defect')
  assert.equal(defects(after, bind), 0)
  assert.ok(defects(before, bind) > defects(after, bind), 'mutant with segmentation off fails')
  const rendered = canonical({ script: text, audioSeconds: 13.75, source: {}, idiomaDeSentido: lang })
  const pair = { en: 'BLACK TIE', pt: 'GRAVATA PRETA', es: 'CORBATA NEGRA' }[lang]
  assert.ok(rendered.some(e => e.text.includes(pair)), 'canonical repair also protects the observed split')
  console.log(lang, { cardsA: a.length, badA: defects(a,bind), cardsB: after.length, badB: defects(after,bind), replayA: defects(before,bind) })
}
const carrington = JSON.parse(fs.readFileSync('scripts/test-support/fixture-whisper-carrington-1910.json', 'utf8'))
const whisper = carrington.whisperWords ?? carrington.words
assert.ok(whisper.length > 20)
assert.equal(JSON.stringify(group(whisper, carrington.audioDuration)), JSON.stringify(group(whisper, carrington.audioDuration, 5, 'en')))
for (const t of ['A black. Tie the rope carefully.', 'The room was black and white.', 'Green was his favourite colour.']) {
  assert.equal(JSON.stringify(group(timed(t), 15)), JSON.stringify(group(timed(t), 15, 5, 'en')))
}
// Archived reviewer dataset is local to the evidence branch. Production CI never requires it.
if (process.argv.includes('--replay')) {
  const pathAtCommit = '7af247b9d:docs/filme-nota-9/entradas-replay-2311.json'
  const rows = JSON.parse(execFileSync('git', ['show', pathAtCommit], { encoding: 'utf8' }))
  assert.equal(rows.length, 7)
  for (const row of rows) {
    const id = row.id.slice(0, 8)
    const lang = ({ '6cce958f': 'de', e3864c10: 'ur' })[id] ?? 'en'
    const words = timed(row.scenes.map(s => s.voice).join(' '), undefined, 15)
    const a = group(words, 15), b = group(words, 15, 5, await gate(lang,true))
    assert.equal(JSON.stringify(a), JSON.stringify(b), id)
    console.log(id, words.length, a.length, createHash('sha256').update(JSON.stringify(a)).digest('hex').slice(0,12))
  }
}

// KINEO-ABRE-ESQUECIDAS-2712 — open to everybody, the rule meets any narration. Invented lines in the three languages, with and without punctuation, with the script's own sentence ends (KINEO-LEGENDA-FIM-DE-FRASE-2312),
// zero-length last words and pauses. Whatever it regroups: same words, same times, never past a sentence end, two to five words a card, and a number stays with its unit.
const PARTS = {
  en: ['the black tie', 'a golden key', 'her red coat', 'John Carter', 'near Lisbon', 'he demanded', 'she was gone', 'they opened', '50 seconds', 'in the old harbor', 'of the city', 'and then', 'a green lantern', 'while the storm grows', 'from Boston', 'I will wait', 'very slowly', 'the very last train'],
  pt: ['a gravata preta', 'uma chave dourada', 'o casaco vermelho', 'João Carvalho', 'de Lisboa', 'ele foi embora', 'ela estava ali', 'eles eram três', '50 segundos', 'no porto antigo', 'da cidade', 'e então', 'a lanterna verde', 'enquanto a chuva cai', 'até Santos', 'eu tinha medo', 'bem devagar', 'o último trem'],
  es: ['la corbata negra', 'una llave dorada', 'el abrigo rojo', 'Dan Cooper', 'de Sevilla', 'él fue solo', 'ella estaba allí', 'ellos eran tres', '50 segundos', 'en el puerto viejo', 'de la ciudad', 'y entonces', 'la linterna verde', 'mientras llueve', 'hasta Madrid', 'yo tenía miedo', 'muy despacio', 'el último tren'],
}
let seed = 2712
const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n
let regrouped = 0
for (const lang of ['en', 'pt', 'es']) for (let k = 0; k < 400; k++) {
  const spoken = []
  const scriptEnds = k % 3 === 2, silent = k % 3 === 1 // whisper without punctuation: only pauses, or the script's own ends
  for (let s = 0; s < 1 + rnd(3); s++) {
    const sentence = Array.from({ length: 1 + rnd(5) }, () => PARTS[lang][rnd(PARTS[lang].length)]).join(rnd(4) ? ' ' : ', ').split(' ')
    sentence.forEach((w, i) => { const last = i === sentence.length - 1; spoken.push({ word: last && !silent && !scriptEnds ? w.replace(/,$/, '') + '.' : silent || scriptEnds ? w.replace(/,$/, '') : w, last }) })
  }
  let at = 0
  const words = spoken.map(({ word, last }) => { const start = at, end = start + (last && rnd(3) === 0 ? 0 : 0.12 + rnd(30) / 100); at = end + (last ? 0.15 + rnd(5) / 10 : rnd(12) === 0 ? 0.4 : 0.02); return { word, start: Math.round(start * 1000) / 1000, end: Math.round(end * 1000) / 1000, ...(last && scriptEnds ? { quebraLegenda: true } : {}) } })
  const before = group(words, 60), after = group(words, 60, 5, lang)
  assert.equal(wordsOf(after), wordsOf(before), `${lang} ${k}: a word or a time changed`)
  const cuts = cards => new Set(cards.slice(0, -1).reduce((all, b) => [...all, (all.at(-1) ?? 0) + b.words.length], []))
  const a = cuts(before), b = cuts(after), flat = after.flatMap(c => c.words.map(w => w.word))
  const ends = new Set(spoken.flatMap((w, i) => (w.last && !silent && i < spoken.length - 1 ? [i + 1] : [])))
  for (const e of ends) if (flat.length === spoken.length) assert.ok(b.has(e), `${lang} ${k}: a card runs past the end of a sentence`)
  assert.ok(after.every(c => c.words.length <= 5 && (c.words.length >= 2 || c.fraseInteira)), `${lang} ${k}: card size`)
  for (const c of b) if (!a.has(c)) assert.ok(!/^\d+$/.test(flat[c - 1]), `${lang} ${k}: a number lost its unit`)
  if (JSON.stringify([...a]) !== JSON.stringify([...b])) regrouped++
}
assert.ok(regrouped > 100, 'the invented lines have to exercise the rule: ' + regrouped)
console.log('invented lines:', 1200, 'regrouped:', regrouped, 'words and times identical in all')

// Each mutant must violate its named invariant, not merely fail to compile.
function variant(file, from, to) {
  const contents = fs.readFileSync(file, 'utf8')
  assert.equal(contents.split(from).length, 2, 'mutation has exactly one anchor: ' + from)
  return createOfflineLoader({ source: (path, text) => path === file ? text.replace(from, to) : text })
}
const semantic = 'lib/filmes/legendaSentido.ts', partition = 'lib/filmes/faceless15.ts'
async function pairCut(loader, lang, pair) {
  const t = fixture.tracks.find(t => t.lang === lang)
  const cards = loader('@/lib/filmes/faceless15').agruparLegendaFaceless15(timed(t.text,t.starts,t.end),15,5,lang)
  return defects(cards,[pair])
}
assert.equal(await pairCut(variant(semantic, 'return cores.en.test(palavra)', 'return false && cores.en.test(palavra)'), 'en','black tie'), 1)
assert.equal(await pairCut(variant(semantic, "if (lang !== 'en') return cores[lang].test(prox)", "if (lang !== 'en') return false"), 'pt','gravata preta'), 1)
assert.equal(await pairCut(variant(semantic, 'if (nomeComMaiuscula(palavras[i + 1])', 'if (false && nomeComMaiuscula(palavras[i + 1])'), 'es','dan cooper'), 1)
assert.equal(await pairCut(variant(semantic, 'if (sujeitos[lang].test(palavra)', 'if (false && sujeitos[lang].test(palavra)'), 'en','he demanded'), 1)
assert.equal(await pairCut(variant(partition, 'if (antes.some(i => unidos[i]))', 'if (false)'), 'en','black tie'), 1)
const gatesOf = loader => loader('@/lib/filmes/legendaSentido').idiomaDaLegendaDeSentido
assert.equal(await gatesOf(variant(semantic, "if (release === 'off' || !interna)", "if (release === 'off')"))('en', false, undefined, I), 'en')
assert.equal(await gatesOf(variant(semantic, 'if (!await confirmarConta())', 'if (false)'))('en', true, async () => false, I), 'en')
assert.equal(await gatesOf(variant(semantic, "export const LEGENDA_SENTIDO_RELEASE: Release = 'public'", "export const LEGENDA_SENTIDO_RELEASE: Release = 'internal'"))('en', false), undefined, 'switch back to internal: the customer loses it')
const brokenRepair = variant('lib/free15CanonicalCaptions.ts','seconds, undefined, input.idiomaDeSentido)','seconds, undefined)').call(null,'@/lib/free15CanonicalCaptions')
const brokenEnglish = brokenRepair.buildFree15CanonicalCaptions({script:fixture.tracks[0].text,audioSeconds:13.75,source:{},idiomaDeSentido:'en'})
assert.ok(!brokenEnglish.some(e => e.text.includes('BLACK TIE')), 'bypassing canonical repair restores the broken tie')
console.log('9 applied mutants reproduced the expected boundary or exposure failure.')
