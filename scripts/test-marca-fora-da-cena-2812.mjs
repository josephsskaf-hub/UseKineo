#!/usr/bin/env node
// MARCA-FORA-DA-CENA-2812 — o texto do escritor forte que nomeia marca, obra, personagem de terceiro ou pessoa famosa não vira cena: some das fotos, do motor e do filme reserva. As outras cenas ficam iguais, letra por letra.
// As marcas da prova são inventadas e escritas como o filtro fixo de nomes inventados não vê (em maiúsculas, abrindo a frase, com maiúscula no meio): só o conferente reconhece. Sem rede e sem custo.
// Rodar: node scripts/test-marca-fora-da-cena-2812.mjs · uma parte: SO=L · casos da rota: SO=R CASOS=a,b · contraprovas: SO_MUT=0-2 · sem elas: SO_A_SUITE=1. Os trinta roteiros sem marca: test-marca-fora-da-cena-iguais-2812.mjs.
//   L · a conferência.   R · a rota.   M · contraprovas.
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const { ROTA, CASA, lf, puro, carrega, filme } = await import('./test-support/filme-de-prova-2812.mjs')
const MARCA = 'lib/cinematic/marcaForaDaCena2812.ts', NOMES = 'lib/kling4PlanoDaFala1911.ts', NASCE = "MARCA_FORA_DA_CENA_2812: ModoMarcaForaDaCena2812 = 'public'", DESLIGADA = { [MARCA]: lf(MARCA).replace(NASCE, NASCE.replace("'public'", "'off'")) }
assert.notEqual(DESLIGADA[MARCA], lf(MARCA))

async function L(f) {
  const mundo = carrega(f, { setTimeout, clearTimeout, AbortController, AbortSignal, Response, URL }), { cenasComMarca2812: conf, MARCA_FORA_DA_CENA_2812: nasce } = mundo(MARCA), { planosComNomeProprio } = mundo(NOMES), sempre = ['A man in a boat.', 'A quiet river bank.', 'A pan on a stove.']
  assert.equal(nasce, 'public')
  const textos = ['Otto rows past a kiosk.', 'Zorblatt leaps over the river.', 'Otto holds a zPhone.'], vistos = []
  assert.deepEqual(puro(await conf({ cenas: [1, 3], textos, deSempre: sempre, pedido: 'o pedido', conferir: async (p, o) => { vistos.push([p, o]); return [1] } })), [3], 'o número é o da cena, não o da posição na lista')
  assert.deepEqual(puro(vistos), [[['Photoreal film. Otto rows past a kiosk.', 'Photoreal film. Otto holds a zPhone.'], { hoje: sempre, pedido: 'o pedido' }]])
  assert.deepEqual(puro(await conf({ cenas: [1, 2], textos, deSempre: sempre, conferir: async () => [] })), [])
  // não deu para conferir: null, nunca lista vazia, e nunca trava
  assert.equal(await conf({ cenas: [1], textos, deSempre: sempre, conferir: async () => null }), null); assert.equal(await conf({ cenas: [1], textos, deSempre: sempre, conferir: async () => { throw new Error('fora do ar') } }), null)
  const t0 = Date.now(), nunca = await Promise.race([conf({ cenas: [1], textos, deSempre: sempre, conferir: () => new Promise(() => {}), tetoMs: 60 }), new Promise((ok) => setTimeout(() => ok('travou'), 1_500))]); assert.equal(nunca, null); assert.ok(Date.now() - t0 < 1_200)
  // com o conferente de verdade: a frase curta que é a cena inteira é lida; o nome que o texto de sempre já trazia, e o que não é de terceiro, ficam
  const real = (achados, deSempre = sempre) => conf({ cenas: [1, 2, 3], textos, deSempre, conferir: (p, o) => planosComNomeProprio(p, { ...o, apiKey: 'x', fetchImpl: async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ achados }) }, finish_reason: 'stop' }] }), { status: 200, headers: { 'content-type': 'application/json' } }) }) })
  const zor = { plano: 2, nome: 'Zorblatt', tipo: 'third_party_character' }; assert.deepEqual(puro(await real([zor, { plano: 3, nome: 'zPhone', tipo: 'third_party_brand' }])), [2, 3])
  assert.deepEqual(puro(await real([zor], ['A man in a boat.', 'Zorblatt stands still.', 'A pan.'])), []); assert.deepEqual(puro(await real([{ ...zor, tipo: 'invented_by_customer' }, { plano: 1, nome: 'Otto', tipo: 'invented_by_customer' }])), [])
}

const OTTO = { name: 'Otto', role: 'the ferryman', kind: 'human', species: null, age_text: null }, CLIENTE = 'a@example.org'
const TRES = '[Pexels: ferry in fog] Otto the ferryman lost his oar in the thick morning fog.\n\n[Pexels: man rowing with a pan] He rowed all the way home with a frying pan.\n\n[Pexels: trout with an oar] The next day a trout returned the oar, and Otto made it breakfast in the pan.'
const QUATRO = '[Pexels: ferry in fog] Otto the ferryman lost his oar in the fog.\n\n[Pexels: man rowing with a pan] He rowed all the way home with a frying pan.\n\n[Pexels: trout with an oar] The next day a trout returned the oar.\n\n[Pexels: breakfast in a pan] Otto made it breakfast in the pan.'
const cena = (n) => `Otto the ferryman works on the river bank, moment ${n}, in full view.`, MARCAS = /zorblatt|zphone/i
const semId = (x) => String(x).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, 'ID').replace(/img\d+/g, 'img'), /** O plano sem os segundos e sem a escala, que alterna conforme a cena vizinha. */ plano = (r, n) => (r.planos[n - 1] ?? '').replace(/^\s*\d+-\d+ s/, '').replace(/(?<=Photoreal film\. )[A-Z][a-z-]+ shot\. /, '')
/** Tudo o que saiu para fora (fotos, voz, motor) e o que a resposta leva ao filme reserva, menos as perguntas de texto. */
const saiu = (r) => [...r.envios.map(semId), JSON.stringify(r.json?.kling4_trial?.fallback_scenes ?? null), JSON.stringify(r.json?.kling4_trial?.scene_plan ?? null)]
const comMarca = (r) => saiu(r).filter((x) => MARCAS.test(x)).length, acha = (t) => [...new Set(t.match(/zorblatt|zphone/gi) ?? [])]
const SO_CASOS = process.env.CASOS?.split(','), vai = (n) => !globalThis.casosDaVez || globalThis.casosDaVez.includes(n), rel = (r) => r.evento('marca_fora_da_cena_2812')
async function pede(f, o) { const r = await filme(f, { email: CLIENTE, ...o }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300)); assert.ok(r.planos.length >= 3 && saiu(r).length > 5); return r }

async function R(f) {
  // a · filme de cliente com personagem: a cena 2 ganhou uma marca. Ela some das fotos, do motor e da reserva; a cena 2 fica com o texto de sempre; as cenas 1 e 3 são as mesmas do filme sem marca
  if (vai('a')) {
    const limpo = await pede(f, { texto: TRES, quem: OTTO, forte: cena })
    for (const frase of ['Otto rows a small boat past a ZORBLATT kiosk with a frying pan.', 'Zorblatt leaps over the river while Otto rows home with a frying pan.', 'Otto looks at a zPhone in the small boat, a frying pan in his hand.']) {
      const pedido = { texto: TRES, quem: OTTO, forte: (n) => (n === 2 ? frase : cena(n)), nomes: acha }, r = await pede(f, pedido)
      assert.equal(comMarca(r), 0, frase); assert.ok(plano(r, 2).includes('A plain view number 2'), plano(r, 2).slice(0, 400)); assert.deepEqual([plano(r, 1), plano(r, 3)], [plano(limpo, 1), plano(limpo, 3)]); assert.deepEqual([r.voz, r.narracao, r.saldo], [limpo.voz, limpo.narracao, limpo.saldo])
      const e = rel(r); assert.deepEqual([e.conferidas, e.cenas, e.dry_run], [3, [2], false]); assert.ok(e.espera_ms >= 0 && !MARCAS.test(JSON.stringify(e)))
      if (frase.includes('kiosk')) assert.ok(comMarca(await pede({ ...f, ...DESLIGADA }, pedido)) >= 4, 'desligada, a marca chega às fotos, ao motor e à reserva: a prova enxerga o buraco')
    }
  }
  // b · quatro partes: as duas primeiras cenas contam uma parte cada, e a marca está na primeira, que é a foto de abertura
  if (vai('b')) { const r = await pede(f, { texto: QUATRO, quem: OTTO, forte: (n) => (n === 1 ? 'Zorblatt stands on the ferry in the fog.' : cena(n)), nomes: acha }); assert.equal(comMarca(r), 0); assert.deepEqual(rel(r).cenas, [1]); assert.equal(r.planos.length, 4) }
  // c · com pessoa sem nome: a cena 2 volta ao texto de sempre, e as outras duas ficam com o texto forte. Na conta da casa, que segue pelo caminho em que o conferente dos planos também roda, a parte é pedida de novo e a marca continua fora
  const PADARIA = '[Pexels: baker at dawn] The baker opens the shop before the street wakes up.\n\n[Pexels: baker with a tray] She carries one warm tray past every closed door.\n\n[Pexels: baker and a cat] By noon only the cat has said thank you, and she likes it that way.', vista = (n) => `The baker walks along the empty street, moment ${n}, with a tray in her hands.`, DE_MARCA = 'The baker carries a warm tray past a ZORBLATT kiosk.'
  if (vai('c')) for (const email of [CLIENTE, CASA]) { const r = await pede(f, { email, texto: PADARIA, forte: (n) => (n === 2 ? DE_MARCA : vista(n)), nomes: acha }); assert.deepEqual([comMarca(r), rel(r)?.cenas], [0, [2]]); assert.ok(plano(r, 2).includes('A plain view number 2'), plano(r, 2).slice(0, 300)); for (const n of [1, 3]) assert.ok(plano(r, n).includes(`moment ${n}, with a tray`), plano(r, n).slice(0, 300)) }
  // d · a conferência caiu: o filme é o de antes, letra por letra
  if (vai('d')) { const cai = () => { throw new Error('fora do ar') }, [novo, antes] = [await pede(f, { texto: TRES, quem: OTTO, forte: cena, nomes: cai }), await pede({ ...f, ...DESLIGADA }, { texto: TRES, quem: OTTO, forte: cena, nomes: cai })]; assert.deepEqual(saiu(novo), saiu(antes)); assert.deepEqual([rel(novo).cenas, rel(antes)], [null, null]) }
}

const SUITE = { L, R }, so = process.env.SO?.split(','), MUT = process.env.SO_MUT
if (!MUT) { globalThis.casosDaVez = SO_CASOS; for (const [n, g] of Object.entries(SUITE)) if (!so || so.includes(n)) await g({}).catch((e) => { e.message = `[${n}] ${e.message}`; throw e }); console.log('suíte ok') }
if (so || SO_CASOS || process.env.SO_A_SUITE) process.exit(0)
const muda = (g, arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo: ' + de.slice(0, 90)); return [g, { [arq]: t.replace(de, () => para) }, de] }, NA = (...c) => async (f) => { globalThis.casosDaVez = c; await R(f) }
const MUTANTES = [
  muda(L, MARCA, '`Photoreal film. ${', '`${'), muda(L, MARCA, 'r.map((k) => cenas[k])', 'r.map((k) => k + 1)'), muda(L, MARCA, '{ hoje: a.deSempre, ', '{ hoje: [], '), muda(L, MARCA, 'relogio = setTimeout(() => ok(null), a.tetoMs ?? MARCA_FORA_DA_CENA_TETO_MS)', 'void ok'), muda(L, MARCA, 'return r === null ? null : ', 'return r === null ? [] : '), muda(L, MARCA, '} catch { return null }', '} catch { return [] }'),
  muda(NA('a'), ROTA, '          deSempre2812 = scenes.map(', '          void scenes.map('), muda(NA('a'), ROTA, '      if (comMarca?.length) {\n', '      if (false) {\n'), muda(NA('a'), ROTA, 'scenes[n - 1].aiPrompt = historia2812 === null', 'scenes[0].aiPrompt = historia2812 === null'),
]
const [de, ate] = MUT ? MUT.split('-').map(Number) : [0, MUTANTES.length - 1], vivos = []; let mortos = 0
for (const [g, f, nome] of MUTANTES.slice(de, ate + 1)) { let caiu = false; try { await g(f) } catch { caiu = true } if (caiu) mortos++; else vivos.push(nome) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu'); console.log(`ok: marca fora da cena (${mortos} de ${MUTANTES.length} contraprovas reprovadas)`); process.exit(0)
