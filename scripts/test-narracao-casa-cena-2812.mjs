#!/usr/bin/env node
// NARRACAO-CASA-CENA-2812 — a lista de imagens da pessoa ("Show a rider, detectives, a suspect being interviewed…") vai para a parte da fala que trata de cada uma, na ordem dela.
// Histórias nossas, sem rede e sem custo. Rodar: node scripts/test-narracao-casa-cena-2812.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { createOfflineLoader } = await import('./test-support/offline-ts-loader.mjs')
const ARQ = 'lib/create/planoNarracao2812.ts', lf = fs.readFileSync(ARQ, 'utf8').replace(/\r\n/g, '\n')
const carrega = (f = {}) => createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), env: {}, mocks: { '@/lib/internalAccounts': { contaDaCasaExata: () => true } } })(ARQ).casarPistas2812
// [imagens, fala por parte, o que cada parte recebe]
const CASOS = [
  // sete imagens em cinco partes: a que não divide palavra com a fala cobre a parte vazia entre as vizinhas
  [['a rider on an old scooter', 'a dry valley', 'police searching', 'officers checking clues', 'a neighbor being questioned', 'botanists in a greenhouse', 'a wide shot of one silver tree'],
    ['In June a rider crossed the valley and never came home.', 'Two officers found a glove.', 'He said he had seen nothing. Then they opened his trunk.', 'Botanists matched one leaf to a silver tree. With other clues, it was enough.', 'One leaf had told the whole story.'],
    [[0, 1], [2, 3], [4], [5], [6]]],
  [['a rider on an old scooter', 'a dry valley', 'officers searching a barn', 'a neighbor being questioned', 'botanists in a greenhouse', 'a wide shot of one silver tree'],
    ['In June a rider crossed the valley and never came home.', 'Two officers searched the barn at dawn.', 'He said he had seen nothing. Then they opened his trunk.', 'Botanists matched one leaf to a silver tree on the hill.', 'One leaf had told the whole story.'],
    [[0, 1], [2], [3], [4], [5]]],
  [['a baker at dawn', 'a line outside the shop', 'the empty shelf'], ['The baker lit the oven before dawn.', 'By eight the line went around the corner.', 'By nine every shelf was empty.'], [[0], [1], [2]]],
  // a lista curta não repete imagem: sobra a pista da própria fala
  [['a lighthouse seen from the rocks'], ['The storm came at midnight.', 'The keeper climbed the stairs.', 'The lighthouse never went dark.'], [[], [], [0]]],
  [[], ['One.', 'Two.'], [[], []]],
  // a mesma palavra lá atrás não puxa a imagem de volta
  [['a storm at sea', 'a captain', 'the storm ends'], ['The storm hit the ship.', 'The captain shouted.', 'Silence.'], [[0], [1], [2]]],
  // a palavra a mais no fim ("vermelha") não puxa a bicicleta por cima do policial e do ladrão
  [['uma bicicleta vermelha', 'um policial', 'um ladrão'], ['Minha bicicleta sumiu na escola.', 'Um policial encontrou uma pista.', 'O ladrão fugiu na minha bicicleta vermelha.'], [[0], [1], [2]]],
  [['a silver ring', 'an old jeweler', 'a drain'], ['She lost the ring at noon.', 'The jeweler shook his head.', 'The silver ring was in the drain all along.'], [[0], [1], [2]]],
  [['a small red racing bicycle', 'an officer', 'a thief'], ['My bicycle was gone.', 'An officer found a clue.', 'The thief fell off the small red racing bicycle.'], [[0], [1], [2]]],
  // plural e singular são a mesma coisa
  [['two guards', 'a door'], ['The door opened.', 'Nobody came.', 'The guard slept by the door.'], [[0], [], [1]]],
  [['two guards'], ['The door opened.', 'Nobody came.', 'The guard slept.'], [[], [], [0]]],
  // uma imagem só: fica onde a fala mais trata dela
  [['a small red bicycle'], ['A bicycle was gone.', 'Nobody saw it.', 'The small red bicycle was in the lake.'], [[], [], [0]]],
  // uma imagem por frase: a ordem da pessoa, mesmo quando a palavra aparece na frase de outra
  [['o forno', 'a massa sendo batida', 'o bolo pronto'], ['Aqueça o forno antes de preparar a massa.', 'Misture bem os ingredientes do bolo em uma tigela.', 'Depois de assar, sirva uma fatia com café.'], [[0], [1], [2]]],
  [['the oven', 'dough in a bowl', 'the finished cake'], ['Heat the oven before you make the dough.', 'Mix the cake batter well.', 'Then serve a slice with coffee.'], [[0], [1], [2]]],
  // duas imagens por frase: duas em cada uma, mesmo quando a palavra aparece na frase de outra
  [['o forno', 'o termômetro', 'a massa sendo batida', 'a mistura na tigela', 'o bolo pronto', 'uma fatia com café'], ['Aqueça o forno antes de preparar a massa.', 'Misture bem os ingredientes do bolo em uma tigela.', 'Depois de assar, sirva uma fatia com café.'], [[0, 1], [2, 3], [4, 5]]],
  // uma a mais: fica com a frase dela
  [['a red boat', 'the old pier', 'a gull', 'an empty beach'], ['The red boat left the old pier.', 'A gull followed it.', 'Nobody came back.'], [[0, 1], [2], [3]]],
  // a lista conta a história inteira: toda parte recebe a sua
  [['a red boat', 'the old pier', 'a gull'], ['The red boat left the old pier.', 'A gull followed it.', 'Nobody came back.'], [[0], [1], [2]]],
  // nenhuma palavra em comum: a imagem única fica no meio do filme
  [['a quiet harbor'], ['He was seven.', 'She was eight.', 'They were late.'], [[], [0], []]],
  // nenhuma palavra em comum: reparte por igual, na ordem
  [['red kite', 'green hill', 'blue door', 'white dog'], ['He was seven.', 'She was eight.'], [[0, 1], [2, 3]]],
  [['um menino com uma pipa', 'a avó na janela', 'a pipa no telhado'], ['O menino correu com a pipa.', 'Da janela, a avó chamou.', 'A pipa ficou no telhado até a chuva.'], [[0], [1], [2]]],
  [['ein Junge mit einem Drachen', 'die Oma am Fenster'], ['Der Junge lief mit dem Drachen.', 'Am Fenster stand die Oma.'], [[0], [1]]],
  // sem espaço entre as palavras: a ordem da pessoa, repartida
  [['夜明けの漁師', '空の網', '光る魚'], ['漁師は夜明けに船を出した。', '網は空だった。', '最後の網に光る魚がいた。'], [[0], [1], [2]]],
]
function suite(f) {
  const casar = carrega(f)
  for (const [visuais, falas, quer] of CASOS) {
    const partes = casar(visuais, falas); assert.equal(partes.length, falas.length)
    assert.equal(partes.flat().join('|'), visuais.join('|'), 'nada some, nada se repete e a ordem é a da pessoa: ' + visuais[0])
    assert.equal(JSON.stringify(partes), JSON.stringify(quer.map((q) => q.map((i) => visuais[i]))), visuais[0] ?? 'lista vazia')
  }
  // muitas imagens e poucas partes: nenhuma parte fica vazia, a ordem se mantém
  for (let n = 1; n <= 14; n++) for (let k = 1; k <= 7; k++) { const v = Array.from({ length: n }, (_, i) => 'thing' + String.fromCharCode(97 + i)), p = casar(v, Array.from({ length: k }, (_, i) => 'Part number ' + i + '.')); assert.equal(p.flat().join('|'), v.join('|')); if (n >= k) assert.ok(p.every((x) => x.length), n + ' imagens em ' + k + ' partes: ' + p.map((x) => x.length)) }
}
suite()
const muda = (de, para) => { assert.equal(lf.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 70)); return [de, { [ARQ]: lf.replace(de, () => para) }] }
const MUTANTES = [muda('cobre = n >= k', 'cobre = false'), muda('teto = Math.ceil(n / k)', 'teto = n'), muda('(comuns ? 1 + 0.1 * Math.min(4, comuns - 1) : 0)', '0'), muda('1 + 0.1 * Math.min(4, comuns - 1)', '1'), muda("p.replace(/(?:ing|ed|es|s)$/u, '')", 'p'), muda(' - 0.01 * Math.abs(j - ((i + 0.5) * k / n - 0.5))', ''), muda('.slice(0, teto - 1).map(a => mais(a, i, j))', '.slice(0, 0).map(a => mais(a, i, j))'), muda('passos.slice(Math.max(0, j - 1), j)', 'passos.slice(0, j)')]
const vivos = []
for (const [de, f] of MUTANTES) { let caiu = false; try { suite(f) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 80)) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log('ok: ' + CASOS.length + ' listas de imagens, 98 repartições, ' + MUTANTES.length + ' contraprovas reprovadas')
