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
  [['a rider on an old scooter', 'a dry valley', 'officers searching a barn', 'a neighbor being questioned', 'botanists in a greenhouse', 'a wide shot of one silver tree'],
    ['In June a rider crossed the valley and never came home.', 'Two officers searched the barn at dawn.', 'He said he had seen nothing. Then they opened his trunk.', 'Botanists matched one leaf to a silver tree on the hill.', 'One leaf had told the whole story.'],
    [[0, 1], [2], [3], [4], [5]]],
  [['a baker at dawn', 'a line outside the shop', 'the empty shelf'], ['The baker lit the oven before dawn.', 'By eight the line went around the corner.', 'By nine every shelf was empty.'], [[0], [1], [2]]],
  // a lista curta não repete imagem: sobra a pista da própria fala
  [['a lighthouse seen from the rocks'], ['The storm came at midnight.', 'The keeper climbed the stairs.', 'The lighthouse never went dark.'], [[], [], [0]]],
  [[], ['One.', 'Two.'], [[], []]],
  // a mesma palavra lá atrás não puxa a imagem de volta
  [['a storm at sea', 'a captain', 'the storm ends'], ['The storm hit the ship.', 'The captain shouted.', 'Silence.'], [[0], [1], [2]]],
  // plural e singular são a mesma coisa
  [['two guards', 'a door'], ['The door opened.', 'Nobody came.', 'The guard slept by the door.'], [[], [0], [1]]],
  // a imagem que achou a fala dela não atravessa o filme para tapar buraco
  [['a red boat', 'the old pier', 'a gull'], ['The red boat left the old pier.', 'A gull followed it.', 'Nobody came back.'], [[0, 1], [2], []]],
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
const MUTANTES = [muda('if (melhor >= 0) minimo = melhor', ''), muda('if (n > pontos) { pontos = n; melhor = i }', ''), muda("p.replace(/(?:ing|ed|es|s)$/u, '')", 'p'), muda('if ((partes[k - 1]?.length ?? 0) > 1) p.push(partes[k - 1].pop()!)', 'if (false) p.push(partes[k - 1].pop()!)'), muda('Math.round(de + (ate - de) * (k + 1) / (quantas + 1))', 'de'), muda('else if ((partes[k + 1]?.length ?? 0) > 1) p.push(partes[k + 1].shift()!)', '')]
const vivos = []
for (const [de, f] of MUTANTES) { let caiu = false; try { suite(f) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 80)) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log('ok: ' + CASOS.length + ' listas de imagens, 98 repartições, ' + MUTANTES.length + ' contraprovas reprovadas')
