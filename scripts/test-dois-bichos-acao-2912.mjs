// node scripts/test-dois-bichos-acao-2912.mjs · sem rede
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const arquivo = 'lib/cinematic/doisBichos2912.ts'
const antigo = execFileSync('git', ['show', '1cb77dd0e:' + arquivo], { encoding: 'utf8' })
const antes = createOfflineLoader({ source: (p, s) => p === arquivo ? antigo : s })(arquivo)
const hoje = createOfflineLoader()(arquivo)
const abrir = (z, visual) => z.abertura2912({ visual, casa:false, comoCliente:true, elenco:[], protegido:false }, 'public')
const ler = (z, s) => abrir(z, s)?.especies.join(' ') ?? '-'
const exemplos = ['A cat hugs a teddy bear', 'They play a cat and mouse game', 'Mr. Fox talks to a wolf', 'Fox and Robin talk to Wolf', 'Dinosaurs and T-rex roam a prehistoric valley', 'A zoo list: cat, dog, fox, rabbit']
for (const frase of exemplos) {
  assert.notEqual(ler(antes, frase), '-', frase)
  assert.equal(ler(hoje, frase), '-', frase)
}
const casos = `cat dog|The tabby cat nudges the sleepy dog.
dog cat|A dog chases a ginger kitten across the lawn.
fox rabbit|A red fox helps a little rabbit cross a puddle.
rabbit fox|A rabbit gives a carrot to a fox.
cat dog|A small cat and a large dog share a blanket.
dog cat|The puppy barks while the kitten climbs a fence.
bird cat|A bird lands beside a cat.
cat bird|A black cat waves at a blue bird.
dog turtle|A puppy carries a turtle over a log.
owl rabbit|An owl guides a rabbit through the fog.
fox dog|The fox runs and the dog follows.
cat rabbit|A cat and a rabbit dance together.
dog fox|A dog tosses a ball to a fox.
rabbit turtle|A rabbit races a turtle on the path.
cat dog|The cat on the left faces the dog on the right.
robot cat|A silver robot hugs a white kitten.
robot dog|A robot walks with a dog through the station.
owl cat|The owl drops a letter beside the cat.
rabbit dragon|A rabbit rides a dragon over the hills.
fox bird|A fox listens to a bird.
duck dog|A duck swims while a dog splashes nearby.
horse dog|A brown horse and a dog run side by side.
cat dog|A striped kitten gently taps a puppy.
dog bird|A dog and a bird build a nest.
cat cat dog|Two kittens follow a dog home.
fox rabbit|A fox pushes a rabbit on a swing.
dog cat|The dog shelters the cat from rain.
cat dog|A cat watches a dog jump.
cat rabbit|A cat rolls an apple toward a rabbit.
turtle bird|A turtle and a bird pull a string.
-|A kitten drags a stuffed dog.
-|A fox looks at a wooden rabbit.
-|A rabbit waves at a statue of a cat.
-|A dog sits beside a framed picture of a cat.
-|A bird pecks at a fox figurine.
-|A cat watches a dog on a screen.
-|A dog chases a cat-shaped balloon.
-|A cat hugs a plush rabbit.
-|A fox carries a rabbit puppet.
-|A cat follows a dog costume down the hall.
-|A dog and a cat toy fall down.
-|A child draws a cat chasing a dog.
-|A sketch of a fox and a rabbit comes alive.
-|A rabbit sees the shadow of a dog.
-|Captain Fox feeds a cat.
-|A kitten greets Miss Rabbit.
-|The mayor, Mr. Wolf, waves at a bird.
-|Robin and Fox race across the lawn.
-|A fox meets Dog at the station.
-|A puppy and a Cat play chess.
-|The cats and dogs migrate south.
-|Foxes hunt rabbits at dusk.
-|A herd of horses and a dog cross the plain.
-|A rabbit, a turtle and a fox run.
-|Animals on display: owl, rabbit, dog.
-|A bird and a rabbit near the shore.
-|A fox dreams of a rabbit.
-|A dog searches for a missing cat.
-|A cat and a dog are painted on a wall.
-|It is raining cats and dogs outside.`.split('\n').map(l => l.split('|'))
assert.equal(new Set(casos.map(c => c[1])).size, 60)
assert.equal(casos.filter(([e]) => e === '-').length, 30)
console.log('| # | Pista | Esperado | Antes | Agora |\n|---|---|---|---|---|')
const erros = []
for (const [i,[esperado, frase]] of casos.entries()) {
  const recebido = ler(hoje, frase)
  if (esperado !== recebido) erros.push({frase,esperado,recebido})
  console.log('|', i+1, '|', frase, '|', esperado, '|', ler(antes, frase), '|', recebido, '|')
}
assert.deepEqual(erros, [])
const plano = 'Main subject clearly visible in frame: a cat offering bread to a dog. '
const final = (z, texto) => z.semRepetir2912(abrir(z, 'A cat helps a dog.'), plano + texto)
const vazio = 'A door opens.'
assert.equal(final(antes, vazio), vazio)
assert.equal(final(hoje, vazio), 'The cat and the dog are in this shot. ' + vazio)
for (const s of ['A dog drives.', 'A kitten jumps.', 'The cat and the dog run.']) assert.equal(final(hoje,s),s)
assert.equal(hoje.semRepetir2912(abrir(hoje, 'A cat helps a dog.'), vazio), vazio)
console.log('\n60/60 · seis falsos positivos reproduzidos na base e recusados agora · cena sem nomes recuperada')

