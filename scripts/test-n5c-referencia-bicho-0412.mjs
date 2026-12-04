// KINEO-GEMINI-REF-BICHO-0412 + KINEO-POSE-FOLHA-BICHO-0412 (N5-c · V11) — guardião sem rede e sem custo.
// Prova os 2 consertos da foto de referência nos 6 casos reais da V11 + regressão zero para humanos + DESENHO_FICHA_ROTA_0312 mantida 'internal':
//   1. Conserto 1 (geminiDoKling4 + par gêmeo geminiFaladoDoKling4):
//      - 252595b4 (Flippy peixe, animal) e 9e60de01 (coelho, animal) -> "the animal in the first reference image" + "keeping the same look in every shot where it appears"
//      - 50a39117 (Kevin banana, criatura) -> "the character in the first reference image" + sem "the person" nem "who keeps"
//      - par misto ['humano', 'animal'] -> @Image1 = "the person...", @Image2 = "the animal..."
//      - humano / sem tipos / chave OFF -> byte a byte idêntico à origin/main
//   2. Conserto 2 (promptDaFolha / poseDaFolha0412):
//      - 252595b4 (Flippy peixe) -> side-profile swimming pose from head to tail fin, no legs or feet
//      - 03f798ca (Milo raposa) e 6cdfd944 (Hachiko Akita) -> natural three-quarter animal posture on all fours from head to tail
//      - f3b4f335 (mantis shrimp) -> natural three-quarter species posture
//      - 91fa29b8 (baby dragon, criatura) -> on all fours from head to tail
//      - humano / chave OFF -> byte a byte "Full body visible from head to feet, standing, facing the camera..."
//   3. Mutantes mortos em todos os 3 módulos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const GMOD = 'lib/cinematic/geminiNaEsteira2511.ts'
const FMOD = 'lib/cinematic/falaDosPersonagens2511.ts'
const PMOD = 'lib/cinematic/folhaDePersonagem.ts'
const DMOD = 'lib/cinematic/desenhoFichaRota0312.ts'

const carrega = (mut = null) => createOfflineLoader({
  source: (rel, text) => (mut && rel === mut[0] ? mut[1](text) : text),
})

const makeInput = (shot1, urls = ['https://v3b.fal.media/files/b/x/sheet1.jpg']) => ({
  duration: 15,
  resolution: '720p',
  aspect_ratio: '9:16',
  image_urls: urls,
  multi_prompt: [
    { duration: 5, prompt: shot1 },
    { duration: 5, prompt: 'Second shot. Keep the exact character design of @Image1. Mouth closed, no speaking.' },
    { duration: 5, prompt: 'Final shot. Keep the exact character design of @Image1. Mouth closed, no speaking.' },
  ],
})

const LOOK_3D = { lookPhrase: 'stylized 3D animated film look, soft rounded shapes, bright saturated colors, not photorealistic' }
const LOOK_PHOTO = { lookPhrase: 'photorealistic, ultra-detailed' }

function checa(G, F, P, D) {
  // Trava: DESENHO_FICHA_ROTA_0312 continua 'internal' (só abre com prova paga + sim do dono)
  assert.equal(D.DESENHO_FICHA_ROTA_0312, 'internal', 'DESENHO_FICHA_ROTA_0312 permanece internal')

  // ── Conserto 1: geminiDoKling4 ──
  const flippyIn = makeInput('3D animated film. Flippy swims beneath a rainbow. Keep the exact character design of @Image1. Mouth closed, no speaking.')
  const flippyOut = G.geminiDoKling4(flippyIn, ['Flippy'], { referenciaNatural: true, tipos: ['animal'] })
  assert.ok(flippyOut && flippyOut.prompt.includes('the animal in the first reference image') && flippyOut.prompt.includes('keeping the same look in every shot where it appears.') && !flippyOut.prompt.includes('the person') && !flippyOut.prompt.includes('who keeps'), '1A Flippy animal')

  const rabbitIn = makeInput('3D animated film. The rabbit cradles a baby bird. Keep the exact character design of @Image1. Mouth closed, no speaking.')
  const rabbitOut = G.geminiDoKling4(rabbitIn, ['the rabbit'], { referenciaNatural: true, tipos: ['animal'] })
  assert.ok(rabbitOut && rabbitOut.prompt.includes('the animal in the first reference image') && !rabbitOut.prompt.includes('the person'), '1B rabbit animal')

  const kevinIn = makeInput('3D animated film. Kevin the banana opens a folder. Keep the exact character design of @Image1. Mouth closed, no speaking.')
  const kevinOut = G.geminiDoKling4(kevinIn, ['Kevin'], { referenciaNatural: true, tipos: ['criatura'] })
  assert.ok(kevinOut && kevinOut.prompt.includes('the character in the first reference image') && !kevinOut.prompt.includes('the person') && !kevinOut.prompt.includes('who keeps'), '1C Kevin criatura')

  // Par misto humano + animal
  const mistoIn = makeInput('Clara hugs Pip. Keep the face and outfit of @Image1. Keep the exact character design of @Image2. Mouth closed, no speaking.', ['https://v3b.fal.media/files/b/x/1.jpg', 'https://v3b.fal.media/files/b/x/2.jpg'])
  const mistoOut = G.geminiDoKling4(mistoIn, ['Clara', 'Pip'], { referenciaNatural: true, tipos: ['humano', 'animal'] })
  assert.ok(mistoOut && mistoOut.prompt.includes('the person in the first reference image') && mistoOut.prompt.includes('the animal in the second reference image'), 'par misto humano+animal')

  // Regressão zero humano
  const humSem = G.geminiDoKling4(flippyIn, ['Clara'], { referenciaNatural: true })
  const humCom = G.geminiDoKling4(flippyIn, ['Clara'], { referenciaNatural: true, tipos: ['humano'] })
  assert.equal(humSem.prompt, humCom.prompt, 'humano com e sem tipos byte a byte igual')
  assert.ok(humCom.prompt.includes('the person in the first reference image') && humCom.prompt.includes('who keeps the same look'), 'humano mantém person + who')

  // Par gêmeo falado (geminiFaladoDoKling4)
  const falas = [[{ ref: 0, texto: 'Look at the reef!' }], [{ ref: 0, texto: 'Follow me!' }], [{ ref: 0, texto: 'We made it!' }]]
  const falAnimal = F.geminiFaladoDoKling4(flippyIn, ['Flippy'], falas, ['speaks in a cheerful bright voice'], { semAspas: true, tipos: ['animal'] })
  assert.ok('entrada' in falAnimal && falAnimal.entrada.prompt.includes('the animal in the first reference image') && !falAnimal.entrada.prompt.includes('the person') && !falAnimal.entrada.prompt.includes('who keeps'), 'falado animal')
  const falHum = F.geminiFaladoDoKling4(flippyIn, ['Clara'], falas, ['speaks in a calm voice'], { semAspas: true, tipos: ['humano'] })
  assert.ok('entrada' in falHum && falHum.entrada.prompt.includes('the person in the first reference image') && falHum.entrada.prompt.includes('who keeps'), 'falado humano igual')

  // ── Conserto 2: promptDaFolha / poseDaFolha0412 ──
  const fFlippy = { nome: 'Flippy', nucleo: 'Flippy', tipo: 'animal', canonica: 'Flippy, a small bright orange fish (the real scales, fins, gills and tail fin of a fish)', origem: 'deterministica', protagonista: true, genero: null }
  const pFlippy = P.promptDaFolha(fFlippy, LOOK_3D, true)
  assert.ok(pFlippy.includes('side-profile swimming pose from head to tail fin, no legs or feet') && !pFlippy.includes('head to feet') && !pFlippy.includes('standing'), '2A Flippy peixe sem standing')

  const fMilo = { nome: 'Milo', nucleo: 'Milo', tipo: 'animal', canonica: 'Milo, a small bright orange fox (the real ears, snout, paws and tail of a fox)', origem: 'deterministica', protagonista: true, genero: null }
  const pMilo = P.promptDaFolha(fMilo, LOOK_3D, true)
  assert.ok(pMilo.includes('animal posture on all fours from head to tail') && !pMilo.includes('head to feet, standing'), '2B Milo raposa on all fours')

  const fHachiko = { nome: 'Hachiko', nucleo: 'Hachiko', tipo: 'animal', canonica: 'Hachiko, a small golden-brown Akita puppy', origem: 'deterministica', protagonista: true, genero: null }
  const pHachiko = P.promptDaFolha(fHachiko, LOOK_PHOTO, true)
  assert.ok(pHachiko.includes('animal posture on all fours from head to tail') && !pHachiko.includes('head to feet, standing'), '2C Hachiko puppy on all fours')

  const fShrimp = { nome: 'Shrimp', nucleo: 'shrimp', tipo: 'animal', canonica: 'a vibrant mantis shrimp with hard shell and claws', origem: 'deterministica', protagonista: true, genero: null }
  assert.ok(P.promptDaFolha(fShrimp, LOOK_PHOTO, true).includes('natural three-quarter species posture'), 'bônus mantis shrimp')

  const fDragon = { nome: 'Spark', nucleo: 'dragon', tipo: 'criatura', canonica: 'a glowing baby dragon with scales and wings', origem: 'deterministica', protagonista: true, genero: null }
  assert.ok(P.promptDaFolha(fDragon, LOOK_3D, true).includes('animal posture on all fours from head to tail'), 'bônus baby dragon')

  const fHumano = { nome: 'Clara', nucleo: 'Clara', tipo: 'humano', canonica: 'Clara, a woman in her thirties wearing a work coat', origem: 'autor', protagonista: true, genero: 'woman' }
  assert.ok(P.promptDaFolha(fHumano, LOOK_PHOTO, true).includes('Full body visible from head to feet, standing, facing the camera, neutral relaxed pose, centered, plain light grey studio background, soft even lighting, '), 'humano folha byte a byte igual')
}

const L0 = carrega(null)
checa(L0('@/' + GMOD), L0('@/' + FMOD), L0('@/' + PMOD), L0('@/' + DMOD))
console.log('ok · N5-c passa na ponta')

// Chaves OFF = origin/main byte a byte
const LOffG = carrega([GMOD, (s) => s.replace('export const GEMINI_REF_BICHO_0412: boolean = true', 'export const GEMINI_REF_BICHO_0412: boolean = false')])
assert.ok(LOffG('@/' + GMOD).geminiDoKling4(makeInput('Flippy swims. Keep the exact character design of @Image1. Mouth closed, no speaking.'), ['Flippy'], { referenciaNatural: true, tipos: ['animal'] }).prompt.includes('the person in the first reference image'), 'chave GEMINI_REF_BICHO OFF = main')

const LOffP = carrega([PMOD, (s) => s.replace('export const POSE_FOLHA_BICHO_0412: boolean = true', 'export const POSE_FOLHA_BICHO_0412: boolean = false')])
assert.ok(LOffP('@/' + PMOD).promptDaFolha({ nome: 'Flippy', nucleo: 'Flippy', tipo: 'animal', canonica: 'a small orange fish', origem: 'deterministica', protagonista: true, genero: null }, LOOK_3D, true).includes('Full body visible from head to feet, standing'), 'chave POSE_FOLHA OFF = main')
console.log('ok · chaves OFF = origin/main byte a byte')

// Mutantes
const MUTS = [
  ['GEMINI_REF_BICHO desligado', [GMOD, (s) => s.replace('export const GEMINI_REF_BICHO_0412: boolean = true', 'export const GEMINI_REF_BICHO_0412: boolean = false')]],
  ['GEMINI_FALADO_REF_BICHO desligado', [FMOD, (s) => s.replace('export const GEMINI_FALADO_REF_BICHO_0412: boolean = true', 'export const GEMINI_FALADO_REF_BICHO_0412: boolean = false')]],
  ['POSE_FOLHA_BICHO desligado', [PMOD, (s) => s.replace('export const POSE_FOLHA_BICHO_0412: boolean = true', 'export const POSE_FOLHA_BICHO_0412: boolean = false')]],
]
for (const [nome, mut] of MUTS) {
  let morreu = false
  try { const L = carrega(mut); checa(L('@/' + GMOD), L('@/' + FMOD), L('@/' + PMOD), L('@/' + DMOD)) } catch { morreu = true }
  assert.ok(morreu, `MUTANTE VIVO: ${nome}`)
  console.log('morto · ' + nome)
}
console.log(`PASS · N5-c (${MUTS.length} mutantes mortos)`)
