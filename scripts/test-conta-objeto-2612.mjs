#!/usr/bin/env node
// KINEO-CONTA-O-OBJETO-2612 — quando a história diz que o objeto é um só, o crítico da foto conta. No filme de teste de 25/12 a fala dizia "um pão", a cesta tinha seis, e a foto passou com 95.
// Offline: executa os dois formatos do crítico (com e sem a folha do personagem) com respostas simuladas. Rodar: node scripts/test-conta-objeto-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const CRITICO = 'lib/cinematic/criticoStill.ts', OBJETO = 'lib/cinematic/objetoDaHistoria2512.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
const SEM = 'A baker places a basket outside the door.', COM = `${SEM} The loaf is one round crusty loaf of brown bread. Show exactly one loaf.`
const entrada = (prompt, ref) => ({ indice: 0, url: 'https://x.invalid/a.jpg', mostra: SEM, fala: 'A shy baker leaves one warm loaf outside.', prompt, seed: 1, ...(ref ? { referencia: { url: 'https://x.invalid/f.jpg', descricao: 'an old baker' } } : {}) })
async function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n'), globals: { AbortController, setTimeout, clearTimeout } }), K = load(CRITICO), O = load(OBJETO)
  const texto = (m) => JSON.stringify(puro(m.messages))
  // sem a frase no prompt: nada muda, nos dois formatos
  for (const p of [SEM, SEM + ' Never more than one loaf in frame.', SEM + ' show exactly one loaf.', SEM + ' Show exactly one loaf of bread, please']) { assert.equal('umSo' in K.contextoDoCritico0311(p), false, p); for (const m of [K.montarPedidoAoCritico(entrada(p, true), 'u'), K.montarPedidoObservado(entrada(p), 'u')]) assert.ok(!/COUNT —|key_object_count|Count this object/.test(texto(m)), p) }
  assert.equal(K.contextoDoCritico0311(COM).umSo, 'loaf'); assert.equal(K.contextoDoCritico0311('He holds it.\nShow exactly one stuffed rabbit.').umSo, 'stuffed rabbit')
  // a frase vem da ficha do objeto, com as mesmas palavras
  assert.equal(K.contextoDoCritico0311(O.comObjetoNaFoto2512('She leaves a loaf outside.', { nome: 'loaf', visual: 'one round crusty loaf of brown bread', uso: null, um: true, palavras: [], fora: [] })).umSo, 'loaf')
  // o pedido com a folha do personagem e o pedido que só observa
  assert.match(texto(K.montarPedidoAoCritico(entrada(COM, true), 'u')), /\(10\) COUNT — the story has exactly one loaf: FAIL when two or more/); assert.match(texto(K.montarPedidoObservado(entrada(COM), 'u')), /Count this object: loaf\. Also report/)
  // a resposta: chamada inteira, com a rede simulada
  const chama = async (prompt, ref, resposta) => { const r = await K.chamarCritico(entrada(prompt, ref), 'https://x.invalid/a.jpg', { timeoutMs: 1000, apiKey: 'k', fetchImpl: async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(resposta) } }] }) }) }); return [r.veredito, ...r.problemas] }
  const falha = (issues) => ({ verdict: 'FAIL', issues, reason: 'six loaves in the basket', score: 40 }), viu = (n) => ({ seen: 'a baker with a basket', medium: 'photo', people_visible: 1, anatomy_defect: false, garbled_text: false, artifact: false, subject_kind_ok: true, ...(n === undefined ? {} : { key_object_count: n }) })
  assert.deepEqual(await chama(COM, true, falha(['count'])), ['FAIL', 'quantidade']); assert.deepEqual(await chama(COM, true, falha(['anatomy', 'count'])), ['FAIL', 'anatomia', 'quantidade']); assert.deepEqual(await chama(COM, true, { verdict: 'PASS', issues: [], score: 90 }), ['PASS'])
  assert.deepEqual(await chama(SEM, true, falha(['count'])), ['PASS'], 'sem a frase, contar é gosto')
  for (const [n, sai] of [[6, ['FAIL', 'quantidade']], ['2', ['FAIL', 'quantidade']], [1, ['PASS']], [0, ['PASS']], [undefined, ['PASS']], [null, ['PASS']], ['many', ['PASS']]]) assert.deepEqual(await chama(COM, false, viu(n)), sai, String(n))
  assert.deepEqual(await chama(SEM, false, viu(6)), ['PASS'])
  // a foto nova pede o certo, sem dizer o que não quer
  assert.equal(K.instrucaoDoCritico(['quantidade']), 'The key object appears once in the whole picture, a single one, with clear empty space around it.'); assert.match(K.instrucaoDoCritico(['quantidade', 'anatomia']), /^Natural anatomy.*The key object appears once/); assert.ok(!/\bno\b|\bnot\b/.test(K.instrucaoDoCritico(['quantidade'])))
}
await suite()
const muda = (de, para) => { const t = lf(CRITICO); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [CRITICO]: t.replace(de, () => para) } }
const MUTANTES = [muda("...(c.umSo ? ['count'] : [])", ''), muda("if (ctx.umSo && Number(j.key_object_count) > 1)", 'if (Number(j.key_object_count) > 1)'), muda('Number(j.key_object_count) > 1', 'Number(j.key_object_count) > 6'), muda("  if (c.umSo) partes.push(", "  if (false) partes.push("), muda("'origem', 'quantidade']", "'origem']"), muda('...(umSo ? { umSo } : {}), epoca', 'umSo, epoca'), muda('...(ctx.umSo ? [`Count', '...(false ? [`Count'), muda("count: 'quantidade'", "count: 'origem'"), muda('(?:^|[.\\s])Show exactly', 'exactly')]
const vivos = []; for (let i = 0; i < MUTANTES.length; i++) { let caiu = false; try { await suite(MUTANTES[i]) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: conta o objeto (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
