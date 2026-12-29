// FICHA-LE-O-PEDIDO-2812 — guardião offline: quem escreve a ficha do personagem recebe o pedido da pessoa; sem ele, a mensagem é a de antes, letra por letra. O modelo é de mentira, a leitura é a de verdade.
//   A · a mensagem.  B · a resposta: idade sem prova não troca.  C · a chave.  D · a rota.  M · contraprovas. Rodar: node scripts/test-ficha-le-o-pedido-2812.mjs · Histórias inventadas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (t) => t.replace(/\r\n/g, '\n'), LIB = 'lib/cinematic/personagemAjuste.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', le = (p) => lf(fs.readFileSync(p, 'utf8')), puro = (x) => JSON.parse(JSON.stringify(x))
const ficha = (nome, genero, resto, origem = 'deterministica') => ({ nome, nucleo: nome.split(' ').at(-1), tipo: 'humano', genero, protagonista: true, origem, canonica: `${nome}, ${resto}` })
const MENINA = ficha('the girl', 'woman', 'a girl about nine years old with wavy brown hair, wearing a red t-shirt'), MOCO = ficha('the boy', 'man', 'a boy about ten years old, wearing jeans'), MULHER = ficha('Mara', 'woman', 'a woman in her forties with grey hair, wearing a blue coat')
const BAILE = 'A young adult woman in a gold mask walks into the winter ball. Nobody knows she is the girl they once laughed at.', ROTEIRO = 'The girl they once laughed at is back.'
const responde = (lista) => async (_u, o) => { responde.corpo = JSON.parse(o.body); return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify({ characters: lista }) } }] }) } }

async function suite(f = {}) {
  const load = createOfflineLoader({ globals: { AbortController, setTimeout, clearTimeout }, source: (p, s) => Object.entries(f).find(([k]) => p.replace(/\\/g, '/').endsWith(k))?.[1] ?? s, evaluationTimeoutMs: 60000 }), m = load(LIB)
  const pede = async (elenco, lista, pedido, roteiro = ROTEIRO) => puro(await m.elencoComCastingAjuste(roteiro, elenco, { apiKey: 'k', fetchImpl: responde(lista), ...(pedido === undefined ? {} : { pedido }) }))
  // A — o pedido vai na frente do roteiro, com a regra; sem ele, nada muda
  const antes = puro(m.mensagensDoCastingAjuste(ROTEIRO, [MENINA])), com = puro(m.mensagensDoCastingAjuste(ROTEIRO, [MENINA], BAILE))
  for (const vazio of [undefined, null, '', '   ']) assert.deepEqual(puro(m.mensagensDoCastingAjuste(ROTEIRO, [MENINA], vazio)), antes)
  assert.ok(com[1].content.startsWith('THE REQUEST:\n' + BAILE + '\n\nSCRIPT:\n')); assert.ok(com[1].content.endsWith(antes[1].content), 'o resto da mensagem é o de antes'); assert.ok(com[0].content.startsWith(antes[0].content))
  for (const parte of ['outranks the script and the draft', 'writers call a grown woman', 'If the request does not say, keep the age of the draft', 'exactly what the request says this character wears', 'evening gown or tuxedo', 'when this character takes part in it', 'one character only', 'same person in the request']) assert.ok(com[0].content.includes(parte), parte)
  assert.ok(m.mensagensDoCastingAjuste(ROTEIRO, [MENINA], 'x'.repeat(9000))[1].content.length < 2400 + antes[1].content.length + 40, 'pedido enorme é cortado')
  // B — a resposta: a adulta do pedido entra; criança não vira adulta sem o pedido falar de gente grande
  const adulta = [{ name: 'the girl', description: 'a woman in her late twenties with wavy brown hair and brown eyes, wearing a floor-length emerald evening gown and a gold mask, a small scar on her chin' }]
  const r = await pede([MENINA], adulta, BAILE); assert.equal(r.casting, 'modelo'); assert.match(r.elenco[0].canonica, /^the girl, a woman in her late twenties .* emerald evening gown/); assert.ok(responde.corpo.messages[1].content.includes(BAILE)); assert.equal(responde.corpo.temperature, 0)
  for (const pedido of ['Two sisters bake bread at dawn.', 'The girl plants a tree.', 'Девочка сажает дерево.']) assert.equal((await pede([MENINA], adulta, pedido)).elenco[0].canonica, MENINA.canonica, 'sem gente grande no pedido: a de antes · ' + pedido)
  for (const pedido of ['Un hombre pinta un muro.', 'Uma mulher espera o trem.', 'Женщина ждёт поезд.', 'Eine Frau öffnet ein Album.']) assert.notEqual((await pede([MENINA], adulta, pedido)).elenco[0].canonica, MENINA.canonica, pedido)
  // idade em número e profissão também dizem gente grande; número de segundos, não
  const formada = [{ name: 'the girl', description: 'a woman of twenty-five with brown hair and brown eyes, wearing a blue graduation gown and a square cap, a silver pin on her collar and white shoes' }]
  for (const pedido of ['At 25, the student graduates from medical school. She wears a blue graduation gown.', 'At 25, the student graduates from medical school after 6 years of study. She wears a blue graduation gown.', 'La doctora se gradúa tras 6 años de estudio.', 'La estudiante de 25 años se gradúa.', 'A judge closes the old courthouse. She was the girl who swept its floors.']) assert.match((await pede([MENINA], formada, pedido)).elenco[0].canonica, /graduation gown/, pedido)
  // criança dita no pedido: nunca vira adulta, mesmo com um adulto ao lado
  for (const pedido of ['The girl is nine years old. A man helps her plant a tree.', 'A mother and her little daughter bake bread.', 'A schoolgirl meets a pilot.', 'A girl aged nine and a judge share a bench.', 'Una niña de 7 años saluda a la doctora.', 'Lena, 12-year-old, helps a nurse.', 'Uma mulher e a menina de 9 anos plantam uma árvore.', 'A film of 25 seconds. The girl plants a tree.', 'Lily, a high school sophomore, waves at a man.']) assert.equal((await pede([MENINA], formada, pedido)).elenco[0].canonica, MENINA.canonica, pedido)
  // a criança do pedido continua criança: a resposta de criança entra, venha de que pedido vier
  const crianca = [{ name: 'the boy', description: 'a boy about ten years old with short black hair and brown eyes, wearing a green raincoat and yellow boots, a tiny gap between his front teeth' }]
  assert.match((await pede([MOCO], crianca, 'A man teaches his ten-year-old son to fish in the rain.')).elenco[0].canonica, /^the boy, a boy about ten/)
  assert.match((await pede([MULHER], [{ name: 'Mara', description: 'a woman in her forties with short grey hair and green eyes, wearing a white wedding suit with pearl buttons, a silver ring on her thumb' }], 'Mara, a woman of forty, marries by the sea.')).elenco[0].canonica, /wedding suit/)
  // sem o pedido, a leitura de sempre: a troca de idade que o modelo fizesse sozinho segue como era
  assert.notEqual((await pede([MENINA], adulta)).elenco[0].canonica, MENINA.canonica)
  for (const ruim of [[], [{ name: 'the girl', description: 'curto' }], [{ name: 'outra', description: adulta[0].description }]]) assert.equal((await pede([MENINA], ruim, BAILE)).elenco[0].canonica, MENINA.canonica)
  assert.equal(puro(await m.elencoComCastingAjuste(ROTEIRO, [MENINA], { apiKey: 'k', pedido: BAILE, fetchImpl: async () => { throw new Error('rede') } })).casting, 'falhou')
  // C — a chave
  const liga = m.fichaLeOPedidoLigada2812
  assert.deepEqual([liga({ casa: true }), liga({ casa: true, pedido: false }), liga({ casa: true, comoCliente: true }), liga({ casa: true, comoCliente: true, pedido: true }), liga({ casa: false }), liga({ casa: false, pedido: true })], [true, false, false, true, false, false])
  assert.deepEqual([liga({ casa: false }, 'public'), liga({ casa: true, pedido: false }, 'public'), liga({ casa: true }, 'off')], [true, false, false])
  // D — a rota: um lugar só chama, com o pedido inteiro
  const rota = f[ROTA] ?? le(ROTA); assert.equal(rota.split('await elencoComCastingAjuste(').length, 2); assert.ok(rota.includes('await elencoComCastingAjuste(prompt, elencoDoPedido, pedidoNaFicha2812 ? { pedido: pedidoNaFicha2812 } : undefined)')); assert.ok(rota.includes("const inteiro2812 = typeof pedidoTodo2512 === 'string' && pedidoTodo2512.trim() ? pedidoTodo2512 : body.original_idea"))
}
await suite()
const muda = (rel, de, para) => { const t = le(rel); assert.equal(t.split(de).length, 2, 'alvo único: ' + de.slice(0, 70)); return [de, { [rel]: t.replace(de, () => para) }] }
const MUTANTES = [muda(LIB, 'if (!dela) return [', 'if (false) return ['), muda(LIB, 'sistema.content + REGRA_MITICA + REGRA_DO_PEDIDO_2812', 'sistema.content + REGRA_MITICA'), muda(LIB, "limpa(String(pedido ?? '')).slice(0, 2400)", "limpa(String(pedido ?? ''))"), muda(LIB, 'if (pedido && f.origem ===', 'if (false && f.origem ==='), muda(LIB, 'if (pedido && f.origem ===', 'if (f.origem ==='), muda(LIB, '|| !GENTE_GRANDE_2812_RE.test(pedido))', ')'), muda(LIB, 'CRIANCA_DITA_2812_RE.test(pedido) || ', ''), muda(LIB, "elenco, opts?.pedido) }),", 'elenco) }),'), muda(LIB, 'elenco, script, opts?.pedido)', 'elenco, script)'), muda(LIB, '(o.casa && o.pedido === false)', 'false'), muda(LIB, '(!o.comoCliente || o.pedido === true)', 'true'), muda(ROTA, 'pedidoNaFicha2812 ? { pedido: pedidoNaFicha2812 } : undefined', 'undefined')]
const vivos = []
for (const [de, f] of MUTANTES) { let caiu = false; try { await suite(f) } catch { caiu = true } if (!caiu) vivos.push(de.slice(0, 80)) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: a ficha lê o pedido (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
