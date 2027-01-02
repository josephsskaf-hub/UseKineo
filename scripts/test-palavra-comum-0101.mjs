// Palavra comum que também é nome de personagem: "toothless" e "gumball".
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const mod = 'lib/cinematic/bichoFala2412.ts'
const fonte = readFileSync(new URL('../' + mod, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const carregar = codigo => createOfflineLoader({ source: (f, t) => f === mod ? codigo : t })

const comuns = [
  'A toothless old man waves from the beach.',
  'The stout toothless man in a blue shirt waves from the sand.',
  'A toothless, white-haired man lifts his dentures from the foam.',
  'Toothless old men play dominoes in the square.',
  'The white-haired man laughs, toothless, holding his dentures.',
  'The old king is toothless, and the apple is hard.',
  'He is toothless.',
  'Her toothless smile lights the kitchen.',
  'The grandfather shows a wide toothless grin.',
  'A gumball machine tips over and the gumballs roll down the stairs.',
  'Gumball machines line the wall of the old shop.',
  'A dragon wakes up with a toothache in a quiet cave.',
]
const nomes = [
  'A dragon called Toothless lands on the roof.',
  'Toothless the dragon naps on the roof.',
  'toothless the dragon flies over the village.',
  'The boy rides Toothless over the sea.',
  'The boy hugs Toothless and smiles.',
  'Toothless smiles and spreads his wings before taking off.',
  'Hiccup and Toothless smile at each other.',
  'Hiccup makes Toothless laugh.',
  'The boy makes Toothless laugh.',
  'Toothless King of the Hidden World spreads his wings and roars.',
  'Toothless King spreads his wings.',
  'The toothless king of the hidden world roars.',
  'where is toothless? hiccup searches all over berk.',
  'a black dragon with green eyes lands beside hiccup. his name is toothless.',
  'His name is toothless.',
  'A dragon visits a toothless old man.',
  'Toothless flies over Berk with Hiccup.',
  'toothless flies over berk with hiccup.',
  'TOOTHLESS FLIES OVER BERK',
  'Toothless and the Light Fury fly over the sea.',
  'make a video of toothless flying over the ocean',
  'A story about Hiccup and toothless.',
  'A story about the boy and toothless.',
  'A toothless old man meets Toothless on the cliff.',
  'Gumball the cat runs across the yard.',
  'Gumball and Darwin miss the school bus.',
  'Gumball and Penny go on their first date.',
  'Gumball Watterson runs home with Darwin.',
  'Gumball: Where is Darwin?',
  'Gumball breaks the gumball machine.',
  'Donald the duck drops a cake.',
  'Shrek opens the door of the swamp house.',
]
function conferir(codigo) {
  const carga = carregar(codigo)
  const { desenhoFamoso2412 } = carga(mod)
  for (const t of comuns) for (let i = 0; i < 2; i++) assert.equal(desenhoFamoso2412(t), false, t)
  for (const t of nomes) for (let i = 0; i < 2; i++) assert.equal(desenhoFamoso2412(t), true, t)
  const { travaDeUmPersonagem2412, barraDaCena3112 } = carga('lib/cinematic/escritorDeDialogo2511.ts')
  assert.equal(travaDeUmPersonagem2412(comuns[0]), null)
  assert.equal(travaDeUmPersonagem2412(nomes[0]), 'figura')
  assert.equal(barraDaCena3112(comuns[0]), false)
  assert.equal(barraDaCena3112(nomes[3]), true)
}
conferir(fonte)
console.log('OK palavra comum passa, nome de personagem continua barrado')

const troca = (a, b) => { assert.equal(fonte.split(a).length, 2, 'âncora: ' + a); return fonte.replace(a, () => b) }
const mutantes = {
  'volta a barrar a palavra': troca('PALAVRA_COMUM_0101.reduce((t, re) => t.replace(re, \' \'), texto)', 'texto'),
  'não olha a maiúscula seguinte': troca('|neighbou?r)(?![\\p{L}\\p{N}])/gu', '|neighbou?r)(?![\\p{L}\\p{N}])/giu'),
  'ignora a obra': troca('MESMA_OBRA_0101.test(texto) ? texto : ', ''),
  'libera qualquer is': troca('(?:man|woman|king|queen|grandpa|grandma|grandfather|grandmother|[Hh]e|[Ss]he)\\s+(?:is|was)', '(?:is|was)'),
  'libera todo toothless': troca("'baymax', 'toothless', ", "'baymax', "),
  'libera todo gumball': troca("'bender rodriguez', 'gumball', ", "'bender rodriguez', "),
  'libera o verbo rir': troca('(?<=(?<![\\p{L}])(?:[Aa]n?|[Hh]is|[Hh]er|[Tt]heir|[Mm]y|[Yy]our|wide|big|warm|happy)\\s)toothless\\s+(?:smile', '[Tt]oothless\\s+(?:smile'),
  'libera depois de and': troca('|bald\\s+and|old\\s+and)', '|and)'),
}
for (const [nome, codigo] of Object.entries(mutantes)) assert.throws(() => conferir(codigo), undefined, 'mutante sobreviveu: ' + nome)
console.log('PASS PALAVRA-COMUM-0101 ' + Object.keys(mutantes).length + ' mutantes mortos')
