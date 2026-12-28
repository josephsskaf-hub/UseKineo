#!/usr/bin/env node
// ROTEIRO-COLADO-2812 — a narração não muda uma letra: cinquenta roteiros colados (aspas, reticências, emoji, listas, endereço, preço, doze línguas) passam pela rota inteira com a peça desligada e ligada, e o texto que a
// voz lê, a narração guardada e o preço são os mesmos. O roteiro que não cabe em 15 s, curto ou comprido, é recusado igual nos dois lados. Roteiros inventados, sem rede e sem custo.
// Rodar: node scripts/test-roteiro-colado-narracao-2812.mjs · em levas: DE=0 ATE=5.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { filme } = await import('./test-support/filme-de-prova-2812.mjs'), { COLADOS, DO_REVISOR } = await import('./test-support/roteiros-colados-2812.mjs')
const TODOS = [...COLADOS, ...DO_REVISOR.map((x) => ({ ...x, id: 'revisor-' + x.id }))]; assert.equal(TODOS.length, 50)
const de = Number(process.env.DE ?? 0), ate = Number(process.env.ATE ?? TODOS.length), forte = (n) => `The scene number ${n} of the story happens in full view, exactly here.`; let iguais = 0, recusados = 0, entraram = 0
for (const [i, x] of TODOS.entries()) if (i >= de && i < ate) {
  const antes = await filme({}, { texto: x.texto, pedido: x.pedido, forte, corpo: { roteiro_colado_2812: false } }), depois = await filme({}, { texto: x.texto, pedido: x.pedido, forte })
  assert.equal(depois.status, antes.status, x.id); assert.deepEqual([depois.voz, depois.narracao, depois.saldo], [antes.voz, antes.narracao, antes.saldo], x.id); assert.equal(antes.evento('roteiro_colado_2812'), null)
  if (antes.status !== 200) { assert.ok(i >= COLADOS.length && (antes.json?.narrationTooShort === true || antes.json?.reason === 'script_too_long_for_duration'), `${x.id}: ${JSON.stringify(antes.json).slice(0, 200)}`); assert.equal(depois.json.error, antes.json.error, x.id); recusados++; continue }
  assert.ok(antes.narracao && antes.voz.length > 0, x.id); iguais++; const e = depois.evento('roteiro_colado_2812'); assert.deepEqual([e?.entrou, e?.motivo], [true, null], `${x.id}: ${JSON.stringify(e)}`); entraram++
}
console.log(`ok: ${iguais} narrações iguais, letra por letra, com a peça trabalhando em ${entraram}; ${recusados} fora do tamanho de 15 s, recusadas igual nos dois lados`); process.exit(0)
