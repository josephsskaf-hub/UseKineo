// FICHA-VESTE-A-HISTORIA-3112 · a rota entrega à ficha só o que está ligado; nada ligado = a chamada de antes.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const rota = readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replaceAll('\r', '')
function prova(texto) {
  const conta = texto.match(/await elencoComCastingAjuste\(prompt, elencoDoPedido, (.*?)\) \/\/ KINEO-PROTAGONISTA/)?.[1]
  assert.ok(conta, 'a chamada da ficha')
  const opcoes = Function('pedidoNaFicha2812', 'vesteNaFicha3112', 'return ' + conta)
  assert.deepEqual([opcoes(null, false), opcoes('x', false), opcoes(null, true), opcoes('x', true)], [undefined, { pedido: 'x' }, { veste: true }, { pedido: 'x', veste: true }])
  assert.match(texto, /const vesteNaFicha3112 = fichaLeOPedidoLigada2812\(\{ casa: .*? comoCliente: !!contaDaCasaNoEnsaio2412, pedido: \(body as \{ ficha_veste_3112\?: unknown \}\)\.ficha_veste_3112 \}, FICHA_VESTE_A_HISTORIA_3112\)/)
}
prova(rota)
for (const [de, para] of [['...(vesteNaFicha3112 ? { veste: true } : {})', ''], ['pedidoNaFicha2812 || vesteNaFicha3112 ?', 'pedidoNaFicha2812 ?'], ['}, FICHA_VESTE_A_HISTORIA_3112)', '})']]) {
  assert.equal(rota.split(de).length, 2, de)
  assert.throws(() => prova(rota.replace(de, () => para)), e => e.code === 'ERR_ASSERTION', 'sobreviveu ' + de)
}
console.log('PASS FICHA-VESTE-ROTA-3112 · 3 mutantes mortos')
