// Complemento de C42. K1 original fica intacto. O contrato deve falhar se o
// corte trocar uma ação clara por "." ou por apenas a instrução de boca.
// Mesma importação offline do guardião de 01/11. Nenhum envio ao fornecedor.
import assert from 'node:assert/strict'
import { buildKling4TrialInput, cabeComProtecao2611, cabeNoTetoDoPlano } from '../lib/kling4Trial'
import { planoDoEnvio } from '../lib/juizDoPlano'

const action = 'A silver airplane lands beside a frozen lake.'
const tail = ' Mouth closed, no speaking.'
const detail = 'Snow drifts across the empty runway under the landing lights while the wind blows from the north and '
const long = action + ' ' + detail.repeat(7) + 'a red flag waves.'
const simple = 'The pilot steps down from the plane.'
const size = (s: string) => Array.from(s).length
const fits = (s: string, protectedEnd: boolean) => size(s) <= 512 &&
  s.startsWith(action) && (protectedEnd ? s.endsWith(tail) : !s.endsWith(tail))
assert.ok(size(long) > 512 && !long.slice(0, 512).includes(','))
assert.equal(cabeNoTetoDoPlano(simple), simple)
for (const [changed, required] of [['.', false], ['.' + tail, true], [long, false], [action, true]] as const) {
  assert.equal(fits(changed, required), false)
}
// Limite em pontos de código, inclusive quando o texto contém emojis no início.
const inFlight = '🛫 ✈️ A silver airplane turns'
assert.equal(cabeNoTetoDoPlano(inFlight + ' ' + detail.repeat(8) + tail,
  size(inFlight + '.' + tail)), inFlight + '.' + tail)
const longWithTail = long + tail
const outputs = [cabeNoTetoDoPlano(long), cabeNoTetoDoPlano(longWithTail)]
const falas = ['The silver airplane lands on the ice.', 'Snow is blowing across the runway.', 'The pilot walks away.']
const input = buildKling4TrialInput([long, longWithTail, simple], [], { voiceovers: falas, wordsPerSecond: 2.5, manualShots: true }).input
const prompts = (input.multi_prompt as Array<{prompt: string}>).map(p => p.prompt)
const verdict = planoDoEnvio({ kling4Candidato: true, kling4Input: () => input, falas, inputs: [] })
assert.equal(verdict.caminho, 'kling4_gratis')
assert.deepEqual(verdict.cenas.map(c => c.prompt), prompts)
assert.deepEqual(verdict.cenas.map(c => c.fala), falas)
assert.deepEqual(prompts, [...outputs, simple])
assert.deepEqual(outputs.map((s, i) => fits(s, i === 1)), [true, true], 'As duas versões preservam a ação inicial e a cauda obrigatória')

// A frase completa não depende de ter preenchido metade do plano.
assert.deepEqual(outputs, [action, action + tail])
for (const stop of ['.', '!', '?']) {
  const phrase = 'The plane lands' + stop
  assert.equal(cabeNoTetoDoPlano(phrase + ' ' + detail.repeat(8) + tail), phrase + tail)
}
const exact = '✈️ ' + '🐦'.repeat(509)
assert.equal(size(exact), 512)
assert.equal(cabeNoTetoDoPlano(exact), exact)
const noStops = 'A silver airplane crosses the runway while ' + detail.repeat(9)
const firstWords = 'A silver airplane crosses the runway'
assert.equal(cabeNoTetoDoPlano(noStops, size(firstWords) + 1), firstWords + '.')
assert.equal(cabeNoTetoDoPlano(noStops, size(firstWords) + 4), firstWords + '.')
assert.equal(cabeNoTetoDoPlano(noStops + tail, size(firstWords + tail) + 1), firstWords + '.' + tail)
const withBird = 'A 🐦 flies east'
assert.equal(cabeNoTetoDoPlano(withBird + ' towards the airport ' + detail.repeat(8), size(withBird) + 1), withBird + '.')
for (const suffix of ['', tail]) {
  const plan = cabeNoTetoDoPlano(noStops + suffix)
  assert.ok(size(plan) <= 512 && plan.startsWith(firstWords))
  assert.ok(plan.endsWith('.' + suffix))
  const body = plan.slice(0, -(suffix.length + 1))
  assert.ok(noStops.startsWith(body + ' '), 'fronteira de palavra sem vírgula')
}

// A última oração negativa não pode virar um pedaço de instrução.
const actionInPortuguese = 'A menina dança no parque'
const actionWithDetail = 'A child plays without shoes'
for (const line of [actionInPortuguese, actionWithDetail]) {
  assert.equal(cabeNoTetoDoPlano(line + ', ' + detail.repeat(8) + tail), line + '.' + tail)
}
const pilot = 'A pilot waves'
for (const ban of ['no readable text, letters, numbers, labels or signage', 'not a single subtitle',
  'never add logos', 'without printed signs', 'do not show a second pilot', 'avoid watermarks']) {
  for (const sep of [', ', ' ']) {
    const plan = pilot + sep + ban + ' ' + detail.repeat(8) + tail
    assert.equal(cabeNoTetoDoPlano(plan), pilot + '.' + tail)
  }
}
assert.equal(cabeNoTetoDoPlano(pilot + ' do not show text ' + detail.repeat(8), size(pilot + ' do n')), pilot + '.')
// Gemini, 27/12. Uma vírgula além do limite não conclui a proibição.
for (const [start, rest, budget] of [
  ['A child plays', ' without shoes, running fast across the field', 51],
  ['A traveler walks', ' not alone, carrying a box toward the house', 50]
] as const) {
  const line=start+rest+tail
  assert.equal(cabeNoTetoDoPlano(line,budget),start+'.'+tail)
  assert.equal(cabeNoTetoDoPlano(line.slice(0,-tail.length),budget-size(tail)),start+'.')
}
assert.equal(cabeNoTetoDoPlano(longWithTail,size(tail)-1),'')
assert.equal(cabeNoTetoDoPlano(longWithTail,size(tail)),tail)
assert.equal(cabeNoTetoDoPlano(long,0),'')
assert.equal(cabeNoTetoDoPlano(long,-1),'')
const protectedText = ' no readable text, letters, numbers, labels or signage.'
const protectedPlan = cabeComProtecao2611(noStops + protectedText + tail)
assert.ok(size(protectedPlan) <= 512 && protectedPlan.startsWith(firstWords) && protectedPlan.endsWith(protectedText + tail))

// Manter as orações úteis do caso de referência existente, mesmo depois de uma frase curta.
const walks = 'Photoreal film. The young man ' + 'walks through the long corridor of mirrors, '.repeat(20) + tail.trim()
const reserved = 512 - size(' Keep the face and outfit of @Image1.')
const shortened = cabeNoTetoDoPlano(walks, reserved)
assert.ok(shortened.startsWith('Photoreal film. The young man walks') && shortened.endsWith('mirrors.' + tail) && size(shortened) <= reserved)

// As três instruções da montagem de imagem são guias e não substituem a cena.
const images = ['https://fixture.invalid/s1.jpg', 'https://fixture.invalid/s2.jpg', null]
const framed = buildKling4TrialInput([noStops, noStops, noStops].map(s => s + tail), images, { voiceovers: falas, wordsPerSecond: 2.5 }).input
const guides = ['Scene 1: use the start image. ', 'Scene 2: use middle keyframe 1. ', 'Scene 3: text-directed shot, no new keyframe for this scene. ']
const framedShots = framed.multi_prompt as Array<{prompt: string}>
for(const guide of guides) {
  const scene = 'A young owl watches the traveller from the tallest branch while the entire forest sleeps'
  const clipped = guide + scene
  // O corte ocorre depois da primeira frase automática. A ação não pode desaparecer.
  assert.equal(cabeNoTetoDoPlano(clipped+' in the moonlight'+tail, size(clipped+tail)+1),clipped+'.'+tail)
}
assert.equal(framedShots.length, guides.length)
for (const [i, shot] of framedShots.entries()) {
  assert.ok(shot.prompt.startsWith(guides[i] + firstWords) && shot.prompt.endsWith(tail) && size(shot.prompt) <= 512)
}

// K1 original de scripts/test-juiz-plano-0111.mts (sem forçar manualShots).
const voices = ['In 1950 a C-54 vanished.', 'Forty-four people were on board.', 'It was never found.']
const shots = voices.map((_, i) => 'Shot ' + (i + 1) + ': a silver C-54 Skymaster over snowy peaks. ' + 'very long cinematic description '.repeat(40))
const built = buildKling4TrialInput(shots, [], { voiceovers: voices, wordsPerSecond: 2.5 }).input
const read = planoDoEnvio({ kling4Candidato: true, kling4Input: () => built, falas: voices, inputs: [] })
assert.equal(read.caminho, 'kling4_gratis')
assert.equal(read.cenas.length, 3)
const sent = built.multi_prompt as Array<{prompt: string}>
assert.deepEqual(read.cenas.map(c => c.prompt), sent.map(c => c.prompt))
assert.ok(read.cenas.every((c, i) => size(c.prompt) <= 512 && c.prompt.startsWith('Shot ' + (i + 1) + ': a silver C-54')))
console.log('OK · corte sem vírgula preserva ação, teto, instrução final e envio do juiz')
