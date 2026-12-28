#!/usr/bin/env node
// ROTEIRO-COLADO-2812 — a narração não muda uma letra: trinta roteiros colados (aspas, reticências, emoji, listas, doze línguas) passam pela rota inteira com a peça desligada e ligada, e o texto que a voz lê, a narração
// guardada e o preço são os mesmos. Roteiros inventados, sem rede e sem custo.
// Rodar: node scripts/test-roteiro-colado-narracao-2812.mjs · em levas: DE=0 ATE=5.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { filme, DESLIGADO } = await import('./test-support/filme-colado-2812.mjs'), { COLADOS } = await import('./test-support/roteiros-colados-2812.mjs')
assert.equal(COLADOS.length, 30)
const de = Number(process.env.DE ?? 0), ate = Number(process.env.ATE ?? COLADOS.length)
for (const x of COLADOS.slice(de, ate)) {
  const antes = await filme({}, { texto: x.texto, pedido: x.pedido, corpo: DESLIGADO }), depois = await filme({}, { texto: x.texto, pedido: x.pedido })
  assert.deepEqual([antes.status, depois.status], [200, 200], `${x.id}: ${JSON.stringify(antes.json).slice(0, 200)}`)
  assert.deepEqual([depois.voz, depois.narracao, depois.saldo], [antes.voz, antes.narracao, antes.saldo], x.id); assert.ok(antes.narracao && antes.voz.length > 0, x.id)
  assert.deepEqual([antes.evento, depois.evento?.caminho], [null, 'a2'], `${x.id}: ${JSON.stringify(depois.evento)}`)
}
console.log(`ok: a narração de ${ate - de} roteiros colados é a mesma, letra por letra`)
