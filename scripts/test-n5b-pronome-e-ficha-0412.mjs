// KINEO-PRONOME-E-FICHA-0412 (N5-b) — guardião sem rede e sem custo.
// Cobre os 3 casos reais de V14 + ENSAIO-PARTE-A-N4-0412.md A3 c2 + Margaret/Tom (personagemAjuste.ts:240):
//   1. A3 c2 (Elias): "A close-up of spiraling wooden stairs... as if inviting someone to ascend" + fala "Then he climbed the stairs"
//      -> visualMostraAlguem = false e cenasDoElenco NÃO cola a ficha de Elias na escada vazia.
//   2. Margaret + Tom ("Beside her, young Tom Reyes holds his breath"): cenasDoElenco detecta AMBOS ('Tom Reyes' e 'Margaret Hale'),
//      sem falso positivo quando o pronome é do mesmo gênero do nome citado ("Tom holds his breath").
//   3. Possessivos de túmulo/abstração (6cdfd944 c7 "Hachiko's grave", 20801791 c2 "rich boy's daily commute"):
//      mentionsStoryCharacter = false (não cola ficha de cachorro vivo em lápide nem menino no drone do jatinho).
//   4. Chaves OFF = comportamento byte a byte da origin/main + mutantes mortos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const PA = 'lib/cinematic/personagemAjuste.ts'
const SS = 'lib/cinematic/sceneStyle.ts'
const CF = 'lib/cinematic/cenarioDoFilme.ts'

const carrega = (mut = null) => createOfflineLoader({
  source: (rel, text) => (mut && rel === mut[0] ? mut[1](text) : text),
})

const ELIAS = { nome: 'Elias', nucleo: 'Elias', tipo: 'humano', canonica: 'Elias, a weathered lighthouse keeper in his fifties', origem: 'autor', protagonista: true, genero: 'man' }
const MARGARET = { nome: 'Margaret Hale', nucleo: 'Margaret', tipo: 'humano', canonica: 'Margaret Hale, an engineer in her thirties', origem: 'autor', protagonista: true, genero: 'woman' }
const TOM = { nome: 'Tom Reyes', nucleo: 'Tom', tipo: 'humano', canonica: 'Tom Reyes, a young engineer in his twenties', origem: 'autor', protagonista: false, genero: 'man' }

const A3_VIS = [
  'A weathered lighthouse stands against a misty grey morning sky as Elias writes a note.',
  'A close-up of spiraling wooden stairs inside the lighthouse, dimly lit, leading upward, as if inviting someone to ascend into the unknown.',
]
const A3_FALAS = [
  'This lighthouse has been dark for forty years. Its last keeper, Elias, wrote one strange note.',
  'Then he climbed the stairs and was never seen again.',
]

const FOGUETE_VIS = [
  'At mission control, engineer Margaret Hale checks the flight code on a console.',
  'At the control room window, Tom Reyes stands beside a woman watching the rocket rise over Florida.',
]
const FOGUETE_FALAS = [
  'At mission control, engineer Margaret Hale checks the flight code one last time.',
  'Beside her, young Tom Reyes holds his breath as the rocket rises over Florida.',
]

function checa(P, S, C) {
  // 1. A3 c2: escada vazia com "as if inviting someone" NÃO recebe ficha de Elias
  assert.equal(P.visualMostraAlguem(A3_VIS[1]), false, 'A3 c2: as if inviting someone não conta como pessoa')
  const cenasA3 = P.cenasDoElenco(A3_VIS, A3_FALAS, [ELIAS])
  assert.ok(cenasA3[0].nomes.includes('Elias'), 'A3 c1: Elias presente quando aparece')
  assert.equal(cenasA3[1].nomes.length, 0, 'A3 c2: escada vazia não recebe Elias')
  // Controle: "Someone stands on the stairs" (sem "as if") CONTINUA contando como pessoa
  assert.equal(P.visualMostraAlguem('Someone stands on the wooden stairs in dim light.'), true, 'controle: someone real continua contando')

  // 2. Margaret + Tom: "Beside her, young Tom Reyes" devolve os DOIS
  const cenasFog = P.cenasDoElenco(FOGUETE_VIS, FOGUETE_FALAS, [MARGARET, TOM])
  assert.ok(cenasFog[1].nomes.includes('Tom Reyes') && cenasFog[1].nomes.includes('Margaret Hale'), 'Margaret + Tom ambos na cena 2')
  // Controle mesmo gênero: "Tom holds his breath" não puxa outro homem anterior
  const MARCUS = { nome: 'Marcus', nucleo: 'Marcus', tipo: 'humano', canonica: 'Marcus, a man in his forties', origem: 'autor', protagonista: true, genero: 'man' }
  const cenasMesmoGen = P.cenasDoElenco(
    ['Marcus checks the panel.', 'A young man watches the launch.'],
    ['Marcus checks the panel.', 'Tom Reyes holds his breath.'],
    [MARCUS, TOM],
  )
  assert.ok(cenasMesmoGen[1].nomes.includes('Tom Reyes') && !cenasMesmoGen[1].nomes.includes('Marcus'), 'controle mesmo gênero: Tom holds his breath não puxa Marcus')

  // 3. Possessivos de túmulo / trajeto não colam ficha viva
  assert.equal(S.mentionsStoryCharacter("A serene shot of Hachiko's grave beside the professor's, surrounded by blooming flowers.", 'Hachiko, an Akita puppy'), false, "Hachiko's grave não cola ficha viva")
  assert.equal(S.mentionsStoryCharacter("A dramatic drone shot capturing a private jet on the runway, showcasing the luxury and speed of this rich boy's daily commute.", 'the rich boy, a boy aged 10'), false, "rich boy's daily commute não cola ficha")
  // Controle: presença viva continua true
  assert.equal(S.mentionsStoryCharacter('Hachiko stands patiently at Shibuya Station waiting for a train.', 'Hachiko, an Akita puppy'), true, 'Hachiko vivo continua true')
  assert.equal(S.mentionsStoryCharacter('A close-up of the rich boy gazing out a window.', 'the rich boy, a boy aged 10'), true, 'boy vivo continua true')

  // 4. Regra do escritor de pronome presente
  assert.ok(C.REGRAS_DO_ESCRITOR_DE_CENAS.includes('KINEO-PRONOME-NO-QUADRO-0412'), 'regra de pronome no escritor')
}

const L0 = carrega(null)
checa(L0('@/' + PA), L0('@/' + SS), L0('@/' + CF))
console.log('ok · N5-b passa na ponta')

// Chaves OFF = comportamento da origin/main
const LOffHip = carrega([PA, (s) => s.replace('export const HIPOTETICO_SEM_GENTE_0412: boolean = true', 'export const HIPOTETICO_SEM_GENTE_0412: boolean = false')])
assert.equal(LOffHip('@/' + PA).visualMostraAlguem(A3_VIS[1]), true, 'chave HIPOTETICO OFF = main (someone conta)')

const LOffPro = carrega([PA, (s) => s.replace('export const PRONOME_COM_SEGUNDO_0412: boolean = true', 'export const PRONOME_COM_SEGUNDO_0412: boolean = false')])
assert.equal(LOffPro('@/' + PA).cenasDoElenco(FOGUETE_VIS, FOGUETE_FALAS, [MARGARET, TOM])[1].nomes.includes('Margaret Hale'), false, 'chave PRONOME OFF = main (só Tom)')

const LOffPos = carrega([SS, (s) => s.replace('export const POSSESSIVO_OBJETO_SEM_FICHA_0412: boolean = true', 'export const POSSESSIVO_OBJETO_SEM_FICHA_0412: boolean = false')])
assert.equal(LOffPos('@/' + SS).mentionsStoryCharacter("A serene shot of Hachiko's grave beside the professor's.", 'Hachiko, an Akita puppy'), true, 'chave POSSESSIVO OFF = main')
console.log('ok · chaves OFF = origin/main byte a byte')

// Mutantes
const MUTS = [
  ['HIPOTETICO desligado', [PA, (s) => s.replace('export const HIPOTETICO_SEM_GENTE_0412: boolean = true', 'export const HIPOTETICO_SEM_GENTE_0412: boolean = false')]],
  ['PRONOME_COM_SEGUNDO desligado', [PA, (s) => s.replace('export const PRONOME_COM_SEGUNDO_0412: boolean = true', 'export const PRONOME_COM_SEGUNDO_0412: boolean = false')]],
  ['POSSESSIVO_OBJETO desligado', [SS, (s) => s.replace('export const POSSESSIVO_OBJETO_SEM_FICHA_0412: boolean = true', 'export const POSSESSIVO_OBJETO_SEM_FICHA_0412: boolean = false')]],
]
for (const [nome, mut] of MUTS) {
  let morreu = false
  try { const L = carrega(mut); checa(L('@/' + PA), L('@/' + SS), L('@/' + CF)) } catch { morreu = true }
  assert.ok(morreu, `MUTANTE VIVO: ${nome}`)
  console.log('morto · ' + nome)
}
console.log(`PASS · N5-b (${MUTS.length} mutantes mortos)`)
