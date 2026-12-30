// ROTEIRO-COLADO-2812 — passa cada roteiro pela rota inteira com a peça desligada e ligada: o texto que a voz lê, a narração guardada e o preço têm de ser os mesmos, letra por letra. Sem rede e sem custo.
import assert from 'node:assert/strict'
import { COLADO_NA_CASA, filme } from './filme-de-prova-2812.mjs'
const forte = (n) => `The scene number ${n} of the story happens in full view, exactly here.`
/** `foraDoTamanho` = os roteiros que não cabem em 15 s: a recusa tem de ser a mesma, palavra por palavra. */
export async function narracaoIgual(lista, foraDoTamanho = []) {
  const de = Number(process.env.DE ?? 0), ate = Number(process.env.ATE ?? lista.length); let iguais = 0, recusados = 0
  for (const x of lista.slice(de, ate)) {
    const pedido = { texto: x.texto, pedido: x.pedido, forte }, antes = await filme({}, { ...pedido, corpo: { roteiro_colado_2812: false } }), depois = await filme(COLADO_NA_CASA, pedido)
    assert.equal(depois.status, antes.status, x.id); assert.deepEqual([depois.voz, depois.narracao, depois.saldo], [antes.voz, antes.narracao, antes.saldo], x.id); assert.equal(antes.evento('roteiro_colado_2812'), null)
    if (foraDoTamanho.includes(x.id)) { assert.notEqual(antes.status, 200, x.id); assert.equal(depois.json.error, antes.json.error, x.id); recusados++; continue }
    assert.equal(antes.status, 200, `${x.id}: ${JSON.stringify(antes.json).slice(0, 200)}`); assert.ok(antes.narracao && antes.voz.length > 0, x.id); const e = depois.evento('roteiro_colado_2812'); assert.deepEqual([e?.entrou, e?.motivo], [true, null], `${x.id}: ${JSON.stringify(e)}`); iguais++
  }
  return { iguais, recusados }
}
