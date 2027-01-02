// Palavra comum que também é nome de personagem: "toothless" e "gumball".
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const mod = 'lib/cinematic/bichoFala2412.ts'
const fonte = readFileSync(new URL('../' + mod, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const carregar = codigo => createOfflineLoader({ source: (f, t) => f === mod ? codigo : t })

const comuns = [
  'A toothless old man waves from the beach.',
  'Toothless and happy, the old man waves at the waves.',
  'The white-haired man laughs, toothless, holding his dentures.',
  'A gumball machine tips over and the gumballs roll down the stairs.',
  'Gumball machines line the wall of the old shop.',
  'A dragon wakes up with a toothache in a quiet cave.',
  'A toothless dragon eats soup with a wooden spoon.',
  'Toothless, the old man still bites into the apple.',
  'Toothless old men play dominoes in the square.',
  'The baker fills the Gumball machine with red candy.',
]
const nomes = [
  'A dragon called Toothless lands on the roof.',
  'Toothless the dragon naps on the roof.',
  'The boy rides Toothless over the sea.',
  'The boy hugs Toothless and smiles.',
  'Toothless flies over Berk with Hiccup.',
  'Toothless lands on the roof at night.',
  'toothless the dragon flies over the village.',
  'A toothless night fury lands beside Hiccup.',
  'toothless flies over berk with hiccup.',
  'TOOTHLESS FLIES OVER BERK',
  'Toothless and the Light Fury fly over the sea.',
  'Gumball and Darwin miss the school bus.',
  'Gumball Watterson runs home with Darwin.',
  'Gumball: Where is Darwin?',
  'TOOTHLESS: Hello there.',
  'Gumball the cat runs across the yard.',
  'A blue cat named Gumball opens the fridge.',
  'Donald the duck drops a cake.',
  'Shrek opens the door of the swamp house.',
  'A dragon named Spyro lands on a wall.',
]
function conferir(codigo) {
  const carga = carregar(codigo)
  const { desenhoFamoso2412 } = carga(mod)
  for (const t of comuns) assert.equal(desenhoFamoso2412(t), false, t)
  for (const t of nomes) assert.equal(desenhoFamoso2412(t), true, t)
  const { travaDeUmPersonagem2412, barraDaCena3112 } = carga('lib/cinematic/escritorDeDialogo2511.ts')
  assert.equal(travaDeUmPersonagem2412(comuns[0]), null)
  assert.equal(travaDeUmPersonagem2412(nomes[0]), 'figura')
  assert.equal(barraDaCena3112(comuns[0]), false)
  assert.equal(barraDaCena3112(nomes[2]), true)
}
conferir(fonte)
console.log('OK palavra comum passa, nome de personagem continua barrado')

const troca = (a, b) => { assert.equal(fonte.split(a).length, 2, 'âncora: ' + a); return fonte.replace(a, () => b) }
const mutantes = {
  'volta a barrar a palavra': troca("'baymax', ", "'baymax', 'toothless', "),
  'esquece o nome': troca(' || PALAVRA_QUE_E_NOME_0101.some(re => re.test(texto))', ''),
  'esquece o rótulo': troca('\\s*(?::|,?\\s+the', '\\s*(?:,?\\s+the'),
  'esquece a obra do dragão': troca('(?:berk|hiccup|astrid|stormfly|(?:night|light)\\s+fury)', '(?:xberk)'),
  'esquece a obra do gato': troca('(?:darwin|watterson|elmore|anais)', '(?:xdarwin)'),
  'esquece o meio da frase': troca('(?<=[\\p{Ll},;]\\s)(?:Toothless|Gumball)', '(?<=[\\p{Ll},;]\\s)(?:Xoothless)'),
  'maiúscula no começo nunca é nome': troca('/(?<![\\p{L}\\p{N}])(?:Toothless|Gumball)(?![\\p{L}\\p{N}])(?!\\s*,', '/(?<![\\p{L}\\p{N}])(?:Xoothless)(?![\\p{L}\\p{N}])(?!\\s*,'),
  'esquece o uso comum': troca('(?!\\s*,|\\s+(?:and|but', '(?!\\s+(?:xand|xbut'),
}
for (const [nome, codigo] of Object.entries(mutantes)) assert.throws(() => conferir(codigo), undefined, 'mutante sobreviveu: ' + nome)
console.log('PASS PALAVRA-COMUM-0101 ' + Object.keys(mutantes).length + ' mutantes mortos')
