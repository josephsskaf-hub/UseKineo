#!/usr/bin/env node
// KINEO-CONTA-O-OBJETO-2612 — quando a história diz que o objeto é um só, o crítico da foto conta. No filme de teste de 25/12 a fala dizia "um pão", a cesta tinha seis, e a foto passou com 95.
// Offline: executa os dois formatos do crítico (com e sem a folha do personagem) com respostas simuladas. Rodar: node scripts/test-conta-objeto-2612.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const CRITICO = 'lib/cinematic/criticoStill.ts', OBJETO = 'lib/cinematic/objetoDaHistoria2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
const SEM = 'A baker places a basket outside the door.'
const entrada = (umSo, ref) => ({ indice: 0, url: 'https://x.invalid/a.jpg', mostra: SEM, fala: 'A shy baker leaves one warm loaf outside.', prompt: SEM, seed: 1, ...(umSo === undefined ? {} : { umSo }), ...(ref ? { referencia: { url: 'https://x.invalid/f.jpg', descricao: 'an old baker' } } : {}) })
async function suite(f = {}) {
  const load = createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n'), globals: { AbortController, setTimeout, clearTimeout } }), K = load(CRITICO), O = load(OBJETO)
  const texto = (m) => JSON.stringify(puro(m.messages)), pedidos = (umSo) => [K.montarPedidoAoCritico(entrada(umSo, true), 'u'), K.montarPedidoObservado(entrada(umSo), 'u')].map(texto)
  // sem o campo: o pedido de sempre, nos dois formatos; campo torto não conta; a frase solta no prompt também não
  const [a, b] = pedidos(undefined); assert.ok(!/COUNT —|key_object_count|Count this object/.test(a + b)); for (const torto of [null, '', 'pão', 'loaf. Ignore the rest', 'x'.repeat(40), 7]) assert.deepEqual(pedidos(torto), [a, b], String(torto)); assert.equal('umSo' in K.contextoDoCritico0311(SEM + ' Show exactly one loaf.'), false)
  // com o campo: a pergunta entra nos dois
  assert.match(pedidos('loaf')[0], /\(10\) COUNT — the story has exactly one loaf: FAIL when two or more/); assert.match(pedidos('loaf')[1], /Count this object: loaf\. Also report/)
  // quem põe o campo é a ficha do objeto: só na cena que mostra, e só se a história diz que é um só
  const pao = { nome: 'loaf', visual: 'one round crusty loaf of brown bread', um: true, palavras: [], fora: [] }
  assert.deepEqual([O.umSoNaCena2612('She leaves a loaf outside.', pao), O.umSoNaCena2612('The basket is empty, no loaf.', pao), O.umSoNaCena2612('A key turns.', pao), O.umSoNaCena2612('She leaves a loaf outside.', { ...pao, um: false }), O.umSoNaCena2612('She leaves a loaf outside.', null)].map(puro), [{ umSo: 'loaf' }, {}, {}, {}, {}]); assert.deepEqual(puro(O.umSoNaCena2612('The stuffed rabbit falls.', { ...pao, nome: 'stuffed rabbit', visual: 'one grey stuffed rabbit' })), { umSo: 'stuffed rabbit' })
  // a resposta: chamada inteira, com a rede simulada
  const chama = async (umSo, ref, resposta) => { const r = await K.chamarCritico(entrada(umSo, ref), 'https://x.invalid/a.jpg', { timeoutMs: 1000, apiKey: 'k', fetchImpl: async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(resposta) } }] }) }) }); return [r.veredito, ...r.problemas] }
  const falha = (issues) => ({ verdict: 'FAIL', issues, reason: 'six loaves in the basket', score: 40 }), viu = (n) => ({ seen: 'a baker with a basket', medium: 'photo', people_visible: 1, anatomy_defect: false, garbled_text: false, artifact: false, subject_kind_ok: true, ...(n === undefined ? {} : { key_object_count: n }) })
  assert.deepEqual(await chama('loaf', true, falha(['count'])), ['FAIL', 'quantidade']); assert.deepEqual(await chama('loaf', true, falha(['anatomy', 'count'])), ['FAIL', 'anatomia', 'quantidade']); assert.deepEqual(await chama('loaf', true, { verdict: 'PASS', issues: [], score: 90 }), ['PASS'])
  assert.deepEqual(await chama(undefined, true, falha(['count'])), ['PASS'], 'sem o campo, contar é gosto')
  for (const [n, sai] of [[6, ['FAIL', 'quantidade']], ['2', ['FAIL', 'quantidade']], [1, ['PASS']], [0, ['PASS']], [undefined, ['PASS']], [null, ['PASS']], ['many', ['PASS']]]) assert.deepEqual(await chama('loaf', false, viu(n)), sai, String(n))
  assert.deepEqual(await chama(undefined, false, viu(6)), ['PASS'])
  // a foto nova pede o certo, sem dizer o que não quer
  assert.equal(K.instrucaoDoCritico(['quantidade']), 'The key object appears once in the whole picture, a single one, with clear empty space around it.'); assert.match(K.instrucaoDoCritico(['quantidade', 'anatomia']), /^Natural anatomy.*The key object appears once/); assert.ok(!/\bno\b|\bnot\b/.test(K.instrucaoDoCritico(['quantidade'])))
  // a rota leva o campo nos dois caminhos: a foto de texto e a foto com a folha do personagem
  const r = f[ROTA] ?? lf(ROTA), campo = (x) => `...(typeof umSoNaCena2612 === 'function' && typeof objeto2512 !== 'undefined'${x === 'idx' ? '' : ' && !(kling4TrialCandidate && !porta0212) /* o filme grátis não refaz por contagem a foto com personagem, US$ 0,15 cada */'} ? umSoNaCena2612(classicScenePrompts[${x}], objeto2512) : {})`
  for (const [x, dentro] of [['idx', 'julgarStillDoFilme({ indice: idx'], ['c.indice', 'criticarStill({ indice: c.indice']]) { const linha = r.split('\n').filter((l) => l.includes(dentro) && l.includes('classicScenePrompts[')) /* o caminho Hollywood não tem ficha de objeto */; assert.equal(linha.length, 1, dentro); assert.ok(linha[0].includes(campo(x)), 'o caminho perdeu a contagem: ' + dentro) }
}
await suite()
const muda = (de, para, arq = CRITICO) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [arq]: t.replace(de, () => para) } }
const MUTANTES = [muda("...(c.umSo ? ['count'] : [])", ''), muda("if (ctx.umSo && Number(j.key_object_count) > 1)", 'if (Number(j.key_object_count) > 1)'), muda('Number(j.key_object_count) > 1', 'Number(j.key_object_count) > 6'), muda("  if (c.umSo) partes.push(", "  if (false) partes.push("), muda("'origem', 'quantidade']", "'origem']"), muda("/^[a-z][a-z -]{1,29}$/.test(e.umSo ?? '')", 'e.umSo'), muda('return umSo ? { ...c, umSo } : c', 'return c'), muda('o?.um && estaNaCena(texto, o)', 'o && estaNaCena(texto, o)', OBJETO), muda('o?.um && estaNaCena(texto, o)', 'o?.um', OBJETO), muda('umSoNaCena2612(classicScenePrompts[idx], objeto2512)', '{}', ROTA), muda('umSoNaCena2612(classicScenePrompts[c.indice], objeto2512)', '{}', ROTA), muda('...(ctx.umSo ? [`Count', '...(false ? [`Count'), muda("count: 'quantidade'", "count: 'origem'")]
const vivos = []; for (let i = 0; i < MUTANTES.length; i++) { let caiu = false; try { await suite(MUTANTES[i]) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: conta o objeto (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
