#!/usr/bin/env node
// MARCA-FORA-DA-CENA-2812 — sem nome de terceiro, nada muda: trinta roteiros com etiquetas (três a cinco partes, doze línguas, com e sem personagem) passam pela rota inteira com a peça desligada e ligada, e tudo o que sai
// (fotos, voz, motor, filme reserva, narração e preço) é igual, letra por letra. Roteiros inventados, sem rede e sem custo.
// Rodar: node scripts/test-marca-fora-da-cena-iguais-2812.mjs · em levas: DE=0 ATE=5.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
if (!process.env.EM_PARTES && process.env.DE === undefined) { const { emPartes } = await import('./test-support/em-partes-2812.mjs'); emPartes(fileURLToPath(import.meta.url), [{ DE: '0', ATE: '6' }, { DE: '6', ATE: '12' }, { DE: '12', ATE: '18' }, { DE: '18', ATE: '24' }, { DE: '24', ATE: '30' }]); console.log('ok: todas as levas'); process.exit(0) }
const { filme, lf } = await import('./test-support/filme-de-prova-2812.mjs'), { MARCADOS } = await import('./test-support/roteiros-com-etiqueta-2812.mjs')
const MARCA = 'lib/cinematic/marcaForaDaCena2812.ts', NASCE = "MARCA_FORA_DA_CENA_2812: ModoMarcaForaDaCena2812 = 'public'", DESLIGADA = { [MARCA]: lf(MARCA).replace(NASCE, NASCE.replace("'public'", "'off'")) }
assert.notEqual(DESLIGADA[MARCA], lf(MARCA)); assert.equal(MARCADOS.length, 30)
const semId = (x) => String(x).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').replace(/img\d+/g, 'img').replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'HORA')
const tudo = (r) => ({ status: r.status, saldo: r.saldo, narracao: r.narracao, envios: r.envios.map(semId), reserva: semId(JSON.stringify(r.json?.kling4_trial?.fallback_scenes ?? null)), planos: semId(JSON.stringify(r.json?.kling4_trial?.scene_plan ?? null)), forte: r.forte.map((x) => x.u), fraco: r.fraco.map((x) => x.u) })
const de = Number(process.env.DE ?? 0), ate = Number(process.env.ATE ?? MARCADOS.length); let conferidas = 0
for (const x of MARCADOS.slice(de, ate)) {
  const pedido = { email: 'a@example.org', texto: x.texto, quem: x.quem ?? null }, antes = await filme(DESLIGADA, pedido), depois = await filme({}, pedido)
  assert.equal(antes.status, 200, `${x.id}: ${JSON.stringify(antes.json).slice(0, 200)}`); assert.ok(antes.motor && antes.envios.length > 3, x.id); assert.deepEqual(tudo(depois), tudo(antes), x.id)
  assert.equal(antes.evento('marca_fora_da_cena_2812'), null); const e = depois.evento('marca_fora_da_cena_2812'); if (e) { assert.deepEqual(e.cenas, [], x.id); conferidas++ }
}
assert.ok(conferidas === ate - de, `a porta precisa ter lido todos: ${conferidas} de ${ate - de}`)
console.log(`ok: ${ate - de} roteiros com etiquetas iguais, letra por letra (${conferidas} com o texto forte conferido)`); process.exit(0)
