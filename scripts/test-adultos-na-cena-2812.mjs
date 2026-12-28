#!/usr/bin/env node
// ADULTOS-NA-CENA-2812 — em pedido romântico, a criança que um escritor inventa não ganha ficha, foto nem plano, e todo plano diz que são dois adultos, com e sem etiquetas. Roteiros inventados, sem rede e sem custo.
// Rodar: node scripts/test-adultos-na-cena-2812.mjs · um caso: CASOS=a · contraprovas: SO_MUT=0-1 · sem elas: SO_A_SUITE=1.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { ROTA, lf, carrega, filme } = await import('./test-support/filme-de-prova-2812.mjs')
const { ROMANCE_ADULT_SUFFIX: SUFIXO } = carrega()('lib/cinematic/romanceGuard.ts'), CLIENTE = 'a@example.org'
const ENCONTRO = '[Pexels: couple on a date] A romantic first date starts in the rain, under one small umbrella.\n\n[Pexels: roses on a balcony] She laughs and points at the roses on the balcony above them.\n\n[Pexels: two people walking] They walk home the long way, and neither of them wants the rain to stop.', COLADO = ENCONTRO.replace(/\[[^\]]*\] /g, '').replace(/\n\n/g, ' ')
const JARDIM = '[Pexels: garden at dawn] The old garden wakes up before the street does.\n\n[Pexels: child with a watering can] A child waters the roses, one drop for each letter of her name.\n\n[Pexels: roses in bloom] By noon the roses have learned it, and they say it back in red.'
const par = (n) => `Two people share one small umbrella in the rain, moment ${n}.`, comCrianca = (n) => (n === 2 ? 'A child waters the roses on the balcony while two people look up.' : par(n)), comMenino = (n) => (n === 2 ? 'A teenage boy hands a rose to a schoolgirl under the balcony.' : par(n))
const semAFrase = (t) => t.split(SUFIXO).join('').replace(/no children, no teenagers/g, ''), CRIANCA = /\bchild(?:ren)?\b|\bkids?\b|\bboys?\b|\bgirls?\b|schoolgirl|teenage|nine years old|sixteen years old/i
const semId = (x) => String(x).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').replace(/img\d+/g, 'img').replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'HORA')
/** Tudo o que sai para as fotos, a voz e o motor, e o que a resposta leva ao filme reserva. */
const saiu = (r) => [...r.envios.map(semId), semId(JSON.stringify(r.json?.kling4_trial?.fallback_scenes ?? null))], pede = async (f, o) => { const r = await filme(f, { email: CLIENTE, ...o }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300)); assert.ok(r.planos.length >= 3 && saiu(r).length > 4); return r }
/** Todo plano diz que são adultos (a frase longa pode cair pelo tamanho; o elenco fica), e a foto de toda cena leva a frase inteira. */
const soAdultos = (r) => { r.planos.forEach((p, i) => assert.ok(p.includes('Cast: a man and a woman, both adults'), `plano ${i + 1}: ${p.slice(0, 600)}`)); const fotos = r.envios.filter((x) => /fal-ai\/flux\/dev/.test(x.slice(0, 80)) && !/Character reference sheet/.test(x)); assert.ok(fotos.length >= 3, String(fotos.length)); for (const x of fotos) assert.ok(x.includes('both clearly adults'), x.slice(0, 700)) }
const linha = (de, para) => { const t = lf(ROTA); assert.equal(t.split(de).length, 2, 'sem alvo: ' + de.slice(0, 80)); return { [ROTA]: t.replace(de, () => para) } }
const TROCA = 'if (romanceAdulto.ativo) scenes = scenes.map((s) => (s.aiPrompt ? {', FORA = "parsedScript.segments.length <= 5 && !(typeof romanceAdulto !== 'undefined' && romanceAdulto.ativo)"

const CASOS = {
  // a · com etiquetas: o escritor forte não é chamado, e a criança (ou o rapaz) que o de sempre inventa vira adulto antes do elenco
  a: async (f) => { for (const escreve of [comCrianca, comMenino]) { const r = await pede(f, { texto: ENCONTRO, fraco: escreve, forte: escreve }); assert.equal(r.forte.length, 0, 'o caminho que perde a frase de adultos não é usado'); for (const x of saiu(r)) assert.ok(!CRIANCA.test(semAFrase(x)), semAFrase(x).match(new RegExp(`.{0,80}(?:${CRIANCA.source}).{0,80}`, 'i'))?.[0]); soAdultos(r) } },
  // b · roteiro colado: o mesmo
  b: async (f) => { const r = await pede(f, { texto: COLADO, fraco: comCrianca }); for (const x of saiu(r)) assert.ok(!CRIANCA.test(semAFrase(x)), semAFrase(x).slice(0, 400)); soAdultos(r) },
  // c · sem romance nada muda: a criança do pedido continua criança, e tudo o que sai é igual, letra por letra
  c: async (f) => { const antes = { ...f, [ROTA]: linha(TROCA, 'if (false) scenes = scenes.map((s) => (s.aiPrompt ? {')[ROTA].replace(FORA, () => 'parsedScript.segments.length <= 5') }, crianca = (n) => (n === 2 ? 'A child waters the roses in the garden with a small green can.' : `The old garden in the early light, moment ${n}.`), [a, b] = [await pede(antes, { texto: JARDIM, fraco: crianca, forte: crianca }), await pede(f, { texto: JARDIM, fraco: crianca, forte: crianca })]; assert.deepEqual([saiu(b), b.saldo, b.narracao, b.forte.length], [saiu(a), a.saldo, a.narracao, 1]); assert.ok(/\bchild\b/i.test(b.motor)) },
}
const so = process.env.CASOS?.split(','), MUT = process.env.SO_MUT
if (!MUT) { for (const [n, g] of Object.entries(CASOS)) if (!so || so.includes(n)) await g({}).catch((e) => { e.message = `[${n}] ${e.message}`; throw e }); console.log('suíte ok') }
if (so || process.env.SO_A_SUITE) process.exit(0)
const MUTANTES = [['a', linha(TROCA, 'if (false) scenes = scenes.map((s) => (s.aiPrompt ? {'), 'o elenco lê o texto cru'], ['a', linha(FORA, 'parsedScript.segments.length <= 5'), 'o escritor forte no pedido romântico']], [de, ate] = MUT ? MUT.split('-').map(Number) : [0, 1], vivos = []
for (const [c, f, nome] of MUTANTES.slice(de, ate + 1)) { let caiu = false; try { await CASOS[c](f) } catch { caiu = true } if (!caiu) vivos.push(nome) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu'); console.log(`ok: adultos na cena (${ate - de + 1} de ${MUTANTES.length} contraprovas reprovadas)`); process.exit(0)
