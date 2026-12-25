// KINEO-ESCRITOR-DO-FILME-2512 — metade das contas recebe o escritor novo no filme de 15 s; a outra, o de sempre, byte a byte. Se o novo falhar, recusar ou demorar, o de sempre escreve no lugar
// dele e o registro conta. Rede de mentira, relógio de mentira; a rota inteira roda nas duas metades.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), MOD = 'lib/escritorDoFilme2512.ts', BASE = 'lib/escritorDeJaneiro2512.ts', ROTA = 'app/api/generate-script/route.ts', puro = (x) => JSON.parse(JSON.stringify(x))
const NOVO = '11111111-1111-4111-8111-111111111111', ATUAL = 'u-guardiao', CORPO = { model: 'gpt-4o', temperature: 0.7, n: 3, max_tokens: 700, messages: [{ role: 'user', content: 'Um farol.' }] }
const r = (gancho, meio, fim) => `HOOK: [Pexels: baker at night] ${gancho}\nMICRO REWARD 1: [Pexels: empty basket] ${meio}\nPAYOFF: [Pexels: shop door] ${fim}`
const DO_NOVO = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket holds only a small brass key.', 'The key opens the empty shop next door, and it is hers.')
const DO_ATUAL = r('A quiet baker leaves one warm loaf outside every night.', 'One morning the basket holds only an old iron key.', 'The key opens the empty shop next door, and it is hers.')
const RECUSA = "I'm sorry, but I can't assist with that request."
const limite = () => Object.assign(new Error('429 rate limit'), { status: 429 }), demorou = () => Object.assign(new Error('Request timed out.'), { name: 'APIConnectionTimeoutError' })

async function suite(f = {}) {
  let agora = 1_000_000
  class Relogio extends Date { constructor(...a) { a.length ? super(...a) : super(agora) } static now() { return agora } }
  const carregar = (extra = {}) => createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n'), globals: { Date: Relogio, setTimeout, clearTimeout, AbortController }, evaluationTimeoutMs: 60000, ...extra })
  const E = carregar()(MOD), recusa = (t) => /^I'm sorry/.test(t)
  /** Um cliente de mentira: cada chamada gasta \`custa\` ms do relógio (as de um lote, uma vez só) e responde \`diz\`. */
  const cliente = (diz, custa = 0) => { const pedidos = []; return { pedidos, c: { audio: 'a voz de sempre', moderations: { create: 'a moderação de sempre' }, chat: { completions: { create: async (corpo, op) => { const lote = pedidos.length; pedidos.push([corpo, op]); if (lote === 0 || corpo.n !== undefined || pedidos[lote - 1][0] !== corpo) agora += custa / (custa && corpo.reasoning_effort ? 3 : 1); const v = typeof diz === 'function' ? diz(lote) : diz; if (v instanceof Error) throw v; return { choices: Array.from({ length: corpo.n ?? 1 }, () => ({ message: { content: v } })), usage: null } } } } } } }
  const monta = (userId, novo, atual, o = {}) => { const d = { ...o }, x = E.escritorDoFilme2512(atual.c, { userId, vale: d.vale ?? true, direto: () => { if (!novo) throw new Error('não era para chamar o novo'); return novo.c }, inicio: d.inicio ?? agora, recusa }, d.modo); return { ...x, escreve: (corpo = CORPO, op = { timeout: 35_000, maxRetries: 0 }) => x.cliente.chat.completions.create(corpo, op) } }
  const texto = (x) => x.choices[0].message.content
  // 1. o sorteio: a mesma pessoa cai sempre no mesmo lado, e os lados são parelhos
  assert.deepEqual([E.grupoDoEscritor2512(NOVO), E.grupoDoEscritor2512(ATUAL), E.grupoDoEscritor2512(NOVO)], ['novo', 'atual', 'novo'])
  { let n = 0; for (let i = 0; i < 4000; i++) n += E.grupoDoEscritor2512(`${(i * 2654435761 % 4294967296).toString(16).padStart(8, '0')}-0000-4000-8000-${String(i).padStart(12, '0')}`) === 'novo'; assert.ok(n > 1880 && n < 2120, 'lados desiguais: ' + n) }
  // 2. fora do filme de 15 s em três momentos, ou desligado: o mesmo objeto, sem registro
  for (const o of [{ vale: false }, { modo: 'off' }]) { const a = cliente(DO_ATUAL), m = monta(NOVO, null, a, o); assert.equal(m.cliente, a.c); assert.equal(m.rastro, null) }
  // 3. a metade de sempre: o mesmo pedido, as mesmas opções, um envio só; o registro diz o grupo
  { const a = cliente(DO_ATUAL, 5000), m = monta(ATUAL, null, a), op = { timeout: 35_000, maxRetries: 0 }; const x = await m.escreve(CORPO, op); assert.equal(a.pedidos.length, 1); assert.equal(a.pedidos[0][0], CORPO); assert.equal(a.pedidos[0][1], op); assert.equal(texto(x), DO_ATUAL)
    assert.deepEqual(puro(m.rastro), { escritor_grupo: 'atual', escritor: 'gpt-4o', escritor_ms: 5000, escritor_caiu: null }) }
  // 4. a metade nova: três versões do modelo novo, e nada vai ao de sempre; o resto da rota passa intacto
  { const a = cliente('outra coisa'), n = cliente(DO_NOVO, 9000), m = monta(NOVO, n, a), x = await m.escreve(); assert.equal(a.pedidos.length, 0); assert.equal(n.pedidos.length, 3); assert.equal(x.choices.length, 3); assert.equal(texto(x), DO_NOVO)
    for (const [b, o] of n.pedidos) { assert.deepEqual([b.model, b.reasoning_effort, b.messages, 'temperature' in b, 'n' in b], ['gpt-6.1-sol', 'low', CORPO.messages, false, false]); assert.deepEqual(puro(o), { timeout: 20_000, maxRetries: 0 }) }
    assert.equal(m.rastro.escritor_caiu, null); assert.equal(m.rastro.escritor, 'sol-low'); assert.ok(m.rastro.escritor_ms > 0)
    const outro = { model: 'gpt-4o-mini', messages: [] }; await m.escreve(outro, 1); assert.deepEqual([a.pedidos.length, a.pedidos[0][0], a.pedidos[0][1]], [1, outro, 1]); assert.equal(m.cliente.audio, 'a voz de sempre'); assert.equal(m.cliente.moderations, a.c.moderations) }
  // 5. o novo falha de cada jeito: o de sempre escreve, o registro diz por quê, e a chamada seguinte nem tenta o novo de novo
  for (const [diz, motivo] of [[limite(), 'http_429'], [demorou(), 'prazo'], [new Error('socket hang up'), 'erro'], ['', 'vazio'], [RECUSA, 'recusa']]) {
    const a = cliente(DO_ATUAL), n = cliente(diz), m = monta(NOVO, n, a); assert.equal(texto(await m.escreve()), DO_ATUAL, motivo); assert.deepEqual([m.rastro.escritor_grupo, m.rastro.escritor, m.rastro.escritor_caiu], ['novo', 'gpt-4o', motivo])
    assert.equal(a.pedidos[0][0], CORPO); await m.escreve(); assert.deepEqual([n.pedidos.length, a.pedidos.length], [3, 2]) }
  // 6. uma versão boa entre três basta; o novo escreveu a primeira e caiu na segunda: 'misto'
  { const a = cliente(DO_ATUAL), n = cliente((k) => (k === 1 ? DO_NOVO : limite())), m = monta(NOVO, n, a); assert.equal(texto(await m.escreve()), DO_NOVO); assert.equal(m.rastro.escritor_caiu, null); assert.equal(texto(await m.escreve()), DO_ATUAL); assert.deepEqual([m.rastro.escritor, m.rastro.escritor_caiu], ['misto', 'http_429']) }
  // 7. o relógio da rota: o novo só recebe o que sobra depois de guardar o tempo do de sempre; sem tempo, nem sai; e o de sempre nunca passa do fim da rota
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(NOVO, n, a, { inicio: agora - 27_000 }); await m.escreve(); assert.equal(n.pedidos[0][1].timeout, 12_000) }
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(NOVO, n, a, { inicio: agora - 36_000 }); await m.escreve(); assert.equal(n.pedidos.length, 0); assert.equal(m.rastro.escritor_caiu, 'sem_tempo'); assert.equal(a.pedidos[0][1].timeout, 21_000) }
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(NOVO, n, a), sinal = new AbortController().signal; await m.escreve(CORPO, { timeout: 7000, maxRetries: 2, signal: sinal }); assert.equal(n.pedidos[0][1].timeout, 7000); assert.equal(n.pedidos[0][1].signal, sinal); assert.equal(n.pedidos[0][1].maxRetries, 0) }
  // 8. 'public': todos no novo, com a mesma rede
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(ATUAL, n, a, { modo: 'public' }); assert.equal(texto(await m.escreve()), DO_NOVO); assert.equal(m.rastro.escritor_grupo, 'novo') }

  // 9. a rota inteira, nas duas metades
  const rota = async ({ id, corpo = {}, doNovo = DO_NOVO, email = 'cliente@example.org' }) => {
    const eventos = [], pedidos = { novo: [], atual: [] }
    const consulta = (tabela) => { const q = { select: () => q, eq: () => q, neq: () => q, like: () => q, is: () => q, gte: () => q, order: () => q, limit: () => q, maybeSingle: async () => ({ data: tabela === 'profiles' ? { plan: 'free', has_paid: false } : null, error: null }), then: (ok) => ok({ count: 0, data: [], error: null }) }; return q }
    const falso = (qual, diz) => ({ chat: { completions: { create: async (req, op) => { if (!req.messages.some((m) => String(m.content).includes('Write a viral YouTube Short script about this topic'))) return { choices: [{ message: { content: '{"hook_promises_answer":false,"ends_with_concrete_answer":true}' } }] }
      pedidos[qual].push([req, op]); if (diz instanceof Error) throw diz; return { choices: Array.from({ length: req.n ?? 1 }, () => ({ message: { content: diz } })) } } } } })
    const load = carregar({ env: { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, mocks: { 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) }, NextRequest: class {} },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id, email } } }) }, from: consulta }) }, '@/app/api/admin/_shared/mrr': { isPayingPlan: () => false },
      '@/lib/openai': { OPENAI_SCRIPT_TIMEOUT_MS: 35000, openai: falso('atual', DO_ATUAL) }, '@/lib/openaiDireto2512': { openaiDireto2512: () => falso('novo', doNovo) }, '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' }, '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) }, '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
      '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ maxDurationSeconds: null }), isTrialActive: () => false, TRIAL_ENTITLEMENT_COLUMNS: 'plan' } } })
    const res = await load('@/' + ROTA).POST({ json: async () => ({ topic: 'A shy baker leaves one loaf outside every night.', language: 'en', targetSeconds: 15, engine: 'cinematic_ai', align_short_plan: true, ...corpo }), headers: new Headers() })
    return { status: res.status, script: String(res.body?.script ?? ''), pedidos, escrito: eventos.find((e) => e.name === 'script_written')?.metadata ?? {} }
  }
  const nova = await rota({ id: NOVO }), sempre = await rota({ id: ATUAL }), caiu = await rota({ id: NOVO, doNovo: limite() })
  assert.deepEqual([nova.status, nova.pedidos.novo.length, nova.pedidos.atual.length], [200, 3, 0]); assert.match(nova.script, /A shy baker/); assert.deepEqual([nova.escrito.escritor_grupo, nova.escrito.escritor, nova.escrito.escritor_caiu, nova.escrito.tres_partes], ['novo', 'sol-low', null, 'tres_partes_2512_v2'])
  assert.deepEqual([sempre.status, sempre.pedidos.novo.length, sempre.pedidos.atual.length], [200, 0, 1]); assert.match(sempre.script, /A quiet baker/); assert.deepEqual([sempre.escrito.escritor_grupo, sempre.escrito.escritor], ['atual', 'gpt-4o'])
  assert.deepEqual([caiu.status, caiu.escrito.escritor_grupo, caiu.escrito.escritor, caiu.escrito.escritor_caiu], [200, 'novo', 'gpt-4o', 'http_429']); assert.match(caiu.script, /A quiet baker/)
  assert.deepEqual(puro(nova.pedidos.novo[0][0].messages), puro(sempre.pedidos.atual[0][0].messages), 'a instrução é a mesma nas duas metades')
  // filme mais longo e lista prometida: ninguém entra no sorteio
  for (const corpo of [{ targetSeconds: 35 }, { topic: '3 facts about lighthouses that sailors never forget.' }]) { const x = await rota({ id: NOVO, corpo }); assert.equal(x.pedidos.novo.length, 0, JSON.stringify(corpo)); assert.equal(x.escrito.escritor_grupo, undefined) }
  // a casa escolhe pelo medir_escritor, fora do sorteio
  { const casa = createOfflineLoader({})('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], x = await rota({ id: NOVO, email: casa, corpo: { medir_escritor: { gratis: true, tres_partes: true } } }); assert.equal(x.pedidos.novo.length, 0); assert.equal(x.escrito.escritor_grupo, undefined); assert.equal(x.escrito.medida_da_casa, true) }
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(MOD, "if (modo === 'off' || !p.vale)", "if (modo === 'off')"), muda(MOD, "if (modo === 'off' || !p.vale)", 'if (!p.vale)'), muda(MOD, "return (h & 1) === 1 ? 'novo' : 'atual'", "return 'novo'"), muda(MOD, "if (novo && rastro.escritor_caiu === null) {", 'if (novo) {'),
  muda(MOD, ' && !p.recusa(t)', ''), muda(MOD, "textos.some((t) => t !== '') ? 'recusa' : 'vazio'", "'vazio'"), muda(MOD, 'ROTA_MS - GUARDADO_PARA_O_DE_SEMPRE_MS - gasto()', 'ROTA_MS'), muda(MOD, "if (prazo < MINIMO_MS) rastro.escritor_caiu = 'sem_tempo'\n      else try", 'try'),
  muda(MOD, 'Math.min(opcoes?.timeout ?? 35_000, ROTA_MS - gasto())', 'opcoes?.timeout ?? 35_000'), muda(MOD, "respostas > 0 ? 'misto' : 'gpt-4o'", "'gpt-4o'"), muda(MOD, "typeof s === 'number' ? 'http_' + s", "false ? ''"), muda(MOD, "ESCRITOR_NOVO_2512: CandidatoDeJaneiro2512 = 'sol-low'", "ESCRITOR_NOVO_2512: CandidatoDeJaneiro2512 = 'luna'"),
  muda(MOD, "if (corpo?.model !== 'gpt-4o') return doSite().create(corpo, opcoes)", ''), muda(MOD, 'novo ? { ...opcoes, timeout:', 'true ? { ...opcoes, timeout:'), muda(BASE, 'timeout: Math.min(opcoes?.timeout ?? 35_000, prazo)', 'timeout: prazo'),
  muda(ROTA, 'medir2512 ? null : escritorDoFilme2512(', 'escritorDoFilme2512('), muda(ROTA, 'vale: tresPartes2512, direto', 'vale: true, direto'), muda(ROTA, '    if (escritor2512) openai = escritor2512.cliente', '    if (false) openai = escritor2512.cliente'), muda(ROTA, '      ...(escritor2512?.rastro ?? {}),', '      '),
]
const parte = Number(process.env.PARTE ?? 0), partes = Number(process.env.PARTES ?? 1), vivos = []; let provadas = 0
for (let i = 0; i < MUTANTES.length; i++) { if (i % partes !== parte) continue; provadas++; let passou = true; try { await suite(MUTANTES[i]) } catch { passou = false } if (passou) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: escritor do filme (${provadas}/${MUTANTES.length} contraprovas reprovadas)`)
