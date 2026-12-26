#!/usr/bin/env node
// KINEO-JUIZ-PLANO-V3-2612 — a versão 3 do juiz, só observando. Histórias inventadas, sem rede, sem custo.
//   K · o que o código vê sozinho.  C · a conferência das citações.  B · as linhas dos blocos.  J · a chamada: uma só, com prazo, e nunca lança.  R · a rota.  M · contraprovas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const MOD = 'lib/juizDoPlanoV3.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
const PEDIDO = 'Realistic film. Ida is a baker of sixty with white hair in a bun and a blue apron. She waits for an old friend.'
const PLANOS = [
  { fala: 'Ida has baked the same bread for forty years.', prompt: 'Photoreal film. Medium shot, subject centered and clearly readable. Ida kneads bread dough on a table. Identity: Ida, a woman of sixty with white hair in a bun, wearing a blue apron. no readable text.' },
  { fala: 'Today he does not come.', prompt: 'Photoreal film. Ida looks at an empty chair. Identity: Ida, a young woman with red curls. no readable text.' },
  { fala: 'So she goes looking for him in the park.', prompt: 'Photoreal film. A 3D cartoon robot dances in a kitchen. no readable text.' },
]
const p = (kind, shot, quote, against = '') => ({ kind, shot, quote, against })
const BONS = [p('two_descriptions', 2, 'a young woman with red curls', 'a woman of sixty with white hair in a bun'), p('style', 3, 'A 3D cartoon robot', 'Realistic film'), p('invented', 3, 'cartoon robot dances'), p('not_the_narration', 3, 'dances in a kitchen', 'looking for him in the park'), p('lead_changes', 3, '3D cartoon robot', 'Ida kneads bread dough')]
async function suite(f = {}) {
  const load = createOfflineLoader({ globals: { AbortController, setTimeout, clearTimeout }, source: (rel, t) => (f[rel] ? f[rel](t.replace(/\r\n/g, '\n')) : t) }), V = load(MOD)
  // K
  const k = (prompt) => puro(V.acusacoesDoCodigoV3([{ fala: '', prompt }])).map((a) => a.q)
  assert.deepEqual(k('Photoreal film. Nora picks up a photograph. No people anywhere in this shot. Identity: Nora, a woman with short hair.'), ['ninguem']); assert.deepEqual(k('Photoreal film. an empty motel room. No people anywhere in this shot.'), []); assert.deepEqual(k('Photoreal film. Nora sits. Identity: Nora, a woman.'), [])
  assert.deepEqual(k('Photoreal film. Extreme close-up on a telling detail of the subject. June slowly turns toward a steel door.'), ['enquadramento']); assert.deepEqual(k('Photoreal film. Extreme close-up on a telling detail of the subject. two gold rings on a wooden table.'), []); assert.deepEqual(k(PLANOS[0].prompt), [])
  // C
  const c = (problems, e = { pedido: PEDIDO, planos: PLANOS }) => puro(V.conferirV3({ problems }, e))
  { const r = c(BONS); assert.deepEqual(r.acusacoes.map((a) => [a.q, a.plano]), [['descricao', 2], ['estilo', 3], ['inventado', 3], ['fala', 3], ['protagonista', 3]]); assert.equal(r.descartadas, 0) }
  for (const [nome, x] of [['trecho que não está no plano', p('style', 1, 'a purple dragon flies', 'Realistic film')], ['trecho de outro plano', p('two_descriptions', 1, 'a young woman with red curls', 'white hair in a bun')], ['o outro lado inventado', p('two_descriptions', 2, 'a young woman with red curls', 'she is a tall sailor from Norway')], ['sem o outro lado', p('two_descriptions', 2, 'a young woman with red curls')], ['os dois lados iguais', p('style', 1, 'Photoreal film', 'photoreal film')], ['plano que não existe', p('invented', 9, 'cartoon robot dances')], ['pergunta que não existe', p('grammar', 3, 'cartoon robot dances')], ['trecho vazio', p('invented', 3, '')]]) { const r = c([x]); assert.deepEqual([r.acusacoes.length, r.descartadas], [0, 1], nome) }
  assert.equal(c([BONS[1], { ...BONS[1], quote: 'cartoon robot' }]).acusacoes.length, 1, 'a mesma pergunta no mesmo plano conta uma vez'); assert.equal(V.conferirV3({}, { pedido: PEDIDO, planos: PLANOS }), null); assert.equal(V.conferirV3(null, { pedido: PEDIDO, planos: PLANOS }), null)
  { const RADIO = { pedido: PEDIDO, planos: [{ fala: 'The bed is made.', prompt: 'Photoreal film. a made bed and a wooden radio, as the radio broadcasts her name.' }] }, x = p('sound', 1, 'as the radio broadcasts her name'); assert.deepEqual(c([x], RADIO).acusacoes.map((a) => a.q), ['som']); assert.deepEqual(c([x], { ...RADIO, falado: true }).acusacoes, [], 'no filme falado o som é o pedido') }
  { const longo = 'Ida ' + 'walks and walks '.repeat(20), r = c([p('invented', 1, longo.trim())], { pedido: PEDIDO, planos: [{ fala: '', prompt: longo }] }); assert.ok(r.acusacoes[0].trecho.length <= 120, 'trecho curto no evento') }
  // B
  assert.deepEqual(puro(V.planosDosBlocosV3(['15-second film, 2 shots. REFERENCES: Ida.\n0-4 s (shot 1, hard cut): A. B.\n4-15 s (shot 2, hard cut): C.', 'HEADER\n0-7.5 s (shot 1, hard cut): D.'], ['um', 'dois'])), [{ prompt: 'A. B.', fala: 'um', junta: true }, { prompt: 'C.', fala: 'um', junta: true }, { prompt: 'D.', fala: 'dois' }]); assert.deepEqual(puro(V.planosDosBlocosV3(['H\n0-7 s (shot 1, hard cut): A.\n7-15 s (shot 2, hard cut): B.'], ['um dois'], ['um', 'dois'])), [{ prompt: 'A.', fala: 'um' }, { prompt: 'B.', fala: 'dois' }], 'um bloco: cada plano com a sua fala'); assert.equal(V.planosDosBlocosV3(['H\n0-7 s (shot 1, hard cut): A.\n7-15 s (shot 2, hard cut): B.'], ['um dois'], ['um'])[0].junta, true);
  assert.deepEqual(c([BONS[3]], { pedido: PEDIDO, planos: PLANOS.map((x) => ({ ...x, junta: true })) }).acusacoes, [], 'a fala do bloco inteiro não acusa um plano só'); assert.deepEqual(puro(V.planosDosBlocosV3([], [])), [])
  // J
  const responde = (problems, o = {}) => async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ problems }) } }] }), text: async () => '', ...o }), julga = async (fetchImpl, e = { pedido: PEDIDO, planos: PLANOS }) => puro(await V.julgarV3(e, { apiKey: 'k', fetchImpl }))
  { const r = await julga(responde(BONS)); assert.equal(r.status, 'JUDGED'); assert.equal(r.apontou, true); assert.deepEqual(r.perguntas, ['descricao', 'estilo', 'inventado', 'fala', 'protagonista']); assert.equal(r.planos, 3) }
  { const r = await julga(responde([])); assert.deepEqual([r.status, r.apontou, r.perguntas], ['JUDGED', false, []]) }
  for (const ruim of [responde([], { ok: false, status: 500 }), async () => { throw new Error('rede') }, async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'x' } }] }) })]) { const r = await julga(ruim); assert.equal(r.status, 'UNVERIFIED'); assert.ok(r.motivo); assert.equal(r.apontou, false) }
  assert.equal((await julga(responde([]), { pedido: PEDIDO, planos: [] })).motivo, 'sem_plano')
  assert.deepEqual((await julga(responde([p('sound', 1, 'Ida kneads bread dough')]), { pedido: PEDIDO, planos: PLANOS, falado: true })).perguntas, [], 'o aviso de filme falado chega à conferência')
  { let corpo = null, vezes = 0; await julga(async (u, i) => { corpo = JSON.parse(i.body); vezes++; return responde([])() }); assert.equal(vezes, 1); assert.match(corpo.model, /luna/); const t = corpo.messages.at(-1).content; assert.ok(t.includes('SHOT 3\nNARRATION: So she goes looking') && t.includes(PEDIDO)) }
  { const vistos = [], seguras = [], h = V.observarV3({ pedido: PEDIDO, planos: PLANOS }, (v) => { vistos.push(v) }, { opts: { apiKey: 'k', fetchImpl: responde(BONS) }, waitUntil: (x) => seguras.push(x) }); assert.equal(vistos.length, 0, 'não espera'); assert.equal(seguras.length, 1); await h; assert.equal(vistos.length, 1) }
  await V.observarV3({ pedido: PEDIDO, planos: PLANOS }, () => { throw new Error('banco') }, { opts: { apiKey: 'k', fetchImpl: responde([]) }, waitUntil: null }); assert.equal(V.observarV3({ pedido: PEDIDO, planos: PLANOS }, () => {}, { modo: 'off' }), null)
}
await suite()
// R
const r = lf(ROTA), pos = (s) => { assert.equal(r.split(s).length, 2, 'a rota perdeu: ' + s.slice(0, 80)); return r.indexOf(s) }
assert.ok(pos('observarV3({') > pos('const speech1412 = sections1412?.timing.voiceovers'), 'depois do envio'); assert.ok(!/await\s+observarV3/.test(r), 'ninguém espera por ela'); pos('planosDosBlocosV3(despachoMultiBloco0612.prompts, despachoMultiBloco0612.narracoes)'); pos("planosDosBlocosV3([gemini2511.entrada.prompt], [speech1412.join(' ')], speech1412)")
assert.ok(lf('app/api/events/route.ts').includes("'juiz_plano_v3',"), 'só o servidor escreve o evento')
// M
const muda = (a, b) => { assert.equal(lf(MOD).split(a).length, 2, 'alvo único: ' + a.slice(0, 80)); return { [MOD]: (t) => t.replace(a, () => b) } }
const MUTANTES = [
  muda('NINGUEM.test(t) && FICHA.test(t)', 'NINGUEM.test(t)'), muda("!enquadramentoCabe2612(eixo, t.replace(eixo, ''))", 'true'), muda("t.replace(eixo, '')", 't'), muda('citacaoNoTexto(trecho, plano.prompt) && ', ''), muda('citacaoNoTexto(contra, tudo) && ', ''), muda(' && contra.toLowerCase() !== trecho.toLowerCase()', ''), muda('!PRECISA_DE_DOIS.has(q)', 'true'), muda('!!q && ', ''), muda("!(q === 'som' && e.falado === true) && ", ''), muda("!(q === 'fala' && plano.junta === true) && ", ''), muda('falas && falas.length === planos.length ?', 'false ?'),
  muda('!acusacoes.some((a) => a.q === q && a.plano === n)', 'true'), muda('trecho: curto(trecho), contra: curto(contra)', 'trecho, contra'), muda("if (!Array.isArray(l)) return null", 'if (!Array.isArray(l)) return { acusacoes: [], descartadas: 0 }'), muda("(o.modo ?? JUIZ_PLANO_V3) !== 'observa'", 'false'), muda('catch { /* só observa */ }', 'finally { /* */ }'), muda("filter((l) => /^\\s*\\d+", "filter((l) => true || /^\\s*\\d+"),
]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: juiz do plano v3, só observa (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
