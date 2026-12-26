// KINEO-FILME-15S-SEM-PLANO-2512 · KINEO-ABERTURA-DO-MOVIMENTO-2512 · KINEO-TESTE-FIEL-2512 — a rota inteira do filme de 15 s, sem rede e sem banco.
// 1) no filme automático a imagem inicial e o movimento nascem do mesmo texto; 2) o plano que a pessoa aprovou manda na imagem dela;
// 3) o filme de teste da casa com `como_cliente` manda ao motor exatamente o que o assinante manda, letra por letra.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const CASA = createOfflineLoader()('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0]
const ASSINANTE = { plan: 'creator', has_paid: true, trial_status: null, video_credits: 150 }
const FALAS = ['Every night, a shy baker leaves a loaf of bread outside his door.', 'One morning, he finds an old iron key inside the empty basket.', 'The key opens a hidden pantry full of rare spices behind his oven.']
const ROTEIRO = `HOOK: [Pexels: bread basket] ${FALAS[0]}\n\nMICRO REWARD 1: [Pexels: old key] ${FALAS[1]}\n\nPAYOFF: [Pexels: pantry shelves] ${FALAS[2]}`
const FORTES = ['Wide shot. A shy baker crouches at his doorstep and sets a loaf into a basket under moonlight.', 'Medium shot. The baker lifts an old iron key out of the empty basket at sunrise, puzzled.', 'Wide shot. The baker turns the key and a hidden pantry full of spice jars opens behind his oven.']
const FRACAS = ['A round loaf resting in a wicker basket on a stone doorstep, nobody around.', 'An iron key lying in an empty wicker basket, close view of the metal.', 'Rows of spice jars on wooden shelves in a narrow pantry, warm light.']
const PLANO = ['A painted sign with a wheat drawing hangs above the bakery door at dusk.', 'A cracked blue plate with a key drawn on it sits on the counter.', 'A brass lamp glows beside an open cupboard in the cellar.']
const descritor = (t, c) => (/\\"descriptions\\"/.test(t) ? JSON.stringify({ descriptions: /4o-mini/.test(c.model) ? FRACAS : FORTES }) : /You are the casting director|casting/i.test(t) && /characters/.test(t) ? JSON.stringify({ characters: [] }) : null)
const NARRADO = { voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined }
const filme = (o = {}) => pedirFilme({ email: 'a@example.org', script: ROTEIRO, idea: 'a shy baker finds a key in the basket', iaAntes: descritor, ...o, corpo: { ...NARRADO, ...(o.corpo ?? {}) } })
const imagens = (r) => r.envios.filter((e) => /^https:\/\/queue\.fal\.run\/fal-ai\/flux/.test(e))
const movimento = (r) => r.envios.filter((e) => /queue\.fal\.run\/google\/gemini/.test(e))
const tem = (lista, texto) => lista.some((e) => e.includes(texto))
let n = 0
const caso = async (nome, f) => { await f(); n++; console.log('ok    ' + nome) }

await caso('automático, sem personagem: imagem inicial e movimento do mesmo texto', async () => {
  const r = await filme(); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
  assert.equal(movimento(r).length, 1)
  assert.deepEqual([tem(imagens(r), 'sets a loaf into a basket'), tem(imagens(r), 'nobody around'), tem(movimento(r), 'sets a loaf into a basket')], [true, false, true])
})
await caso('chave da abertura desligada: a imagem volta à descrição fraca (o defeito)', async () => {
  const r = await filme({ source: (f, t) => (f === 'lib/cinematic/cenaComFicha2512.ts' ? t.replace("ABERTURA_DO_MOVIMENTO_2512: ModoCenaComFicha2512 = 'public'", "ABERTURA_DO_MOVIMENTO_2512: ModoCenaComFicha2512 = 'off'") : t) })
  // a marca da descrição fraca é o pão: 'nobody around' sai da foto que mostra o padeiro (KINEO-ELENCO-DA-IDEIA-2612)
  assert.deepEqual([tem(imagens(r), 'sets a loaf into a basket'), tem(imagens(r), 'A round loaf resting in a wicker basket on a stone doorstep')], [false, true])
})
await caso('plano aprovado pela pessoa: manda na imagem', async () => {
  const r = await filme({ corpo: { brollScenes: PLANO.map((brollPrompt, i) => ({ sceneNumber: i + 1, brollPrompt })) } }); assert.equal(r.status, 200)
  assert.deepEqual([tem(imagens(r), 'painted sign with a wheat drawing'), tem(imagens(r), 'sets a loaf into a basket')], [true, false])
})
await caso('teste fiel: a casa como cliente manda ao motor o mesmo que o assinante, e sem o campo não', async () => {
  const cliente = await filme({ perfil: ASSINANTE }), casa = await filme({ email: CASA, perfil: ASSINANTE, corpo: { como_cliente: true } }), comum = await filme({ email: CASA, perfil: ASSINANTE })
  assert.equal(cliente.status, 200, JSON.stringify(cliente.json).slice(0, 300)); assert.equal(casa.status, 200, JSON.stringify(casa.json).slice(0, 300)); assert.equal(comum.status, 200)
  assert.deepEqual(casa.envios, cliente.envios); assert.deepEqual([casa.credito, casa.saldo], [cliente.credito, cliente.saldo])
  assert.notDeepEqual(comum.envios, cliente.envios)
})
await caso('o campo não abre nada para quem não é da casa', async () => {
  const a = await filme({ perfil: ASSINANTE }), b = await filme({ perfil: ASSINANTE, corpo: { como_cliente: true } })
  assert.deepEqual(b.envios, a.envios); assert.deepEqual(b.credito, a.credito)
  const seco = await filme({ perfil: ASSINANTE, corpo: { como_cliente: true, dry_run: true } }); assert.deepEqual([seco.status, seco.json.reason, seco.envios.length], [403, 'dry_run_not_authorized', 0])
})
await caso('gravar como cliente sem plano pago na conta da casa: recusa antes de tudo', async () => {
  const r = await filme({ email: CASA, corpo: { como_cliente: true } }); assert.deepEqual([r.status, r.json.reason, r.json.charged, r.envios.length, r.credito.length], [409, 'rehearsal_needs_paid_plan', false, 0, 0])
})
await caso('o ensaio sem custo como cliente: relatório, nada ao motor, crédito de volta', async () => {
  const r = await filme({ email: CASA, perfil: ASSINANTE, corpo: { como_cliente: true, dry_run: true } }); assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 300))
  assert.deepEqual([r.json.dry_run, movimento(r).length, r.saldo], [true, 0, 150])
})
console.log(`ok: filme de 15 s fiel (${n} casos na rota inteira)`)
