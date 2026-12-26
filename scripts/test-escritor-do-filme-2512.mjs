// KINEO-ESCRITOR-DO-FILME-2512 — metade das contas recebe o escritor novo no filme de 15 s; a outra, o de sempre, byte a byte. No filme de 30 a 60 s, todas recebem o novo. Se o novo falhar, recusar ou demorar, o de sempre escreve no lugar
// dele e o registro conta. Rede de mentira, relógio de mentira; a rota inteira roda nas duas metades.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), MOD = 'lib/escritorDoFilme2512.ts', BASE = 'lib/escritorDeJaneiro2512.ts', ROTA = 'app/api/generate-script/route.ts', puro = (x) => JSON.parse(JSON.stringify(x))
const NOVO = '11111111-1111-4111-8111-111111111111', ATUAL = 'u-guardiao', CORPO = { model: 'gpt-4o', temperature: 0.7, n: 3, max_tokens: 700, messages: [{ role: 'user', content: 'Um farol.' }] }
const r = (gancho, meio, fim) => `HOOK: [Pexels: baker at night] ${gancho}\nMICRO REWARD 1: [Pexels: empty basket] ${meio}\nPAYOFF: [Pexels: shop door] ${fim}`
const DO_NOVO = r('A shy baker leaves one warm loaf outside every night.', 'One morning the basket holds only a small brass key.', 'The key opens the empty shop next door, and it is hers.')
const DO_ATUAL = r('A quiet baker leaves one warm loaf outside every night.', 'One morning the basket holds only an old iron key.', 'The key opens the empty shop next door, and it is hers.')
const longo = (quem) => ['HOOK: [Pexels: lighthouse at night] ' + quem + ' keeper writes a letter to every ship that passes his rock.', 'MICRO REWARD 1: [Pexels: letters in a drawer] He has done it for forty years, and he has never posted a single one.',
  'MICRO REWARD 2: [Pexels: hand writing] Each letter says the same three things: where the rocks are, what the wind is doing tonight, and good night from the lamp.', 'MICRO REWARD 3: [Pexels: broken lamp] One hard winter the old lamp breaks, and he reads the letters aloud through a big brass horn instead.',
  'ESCALATION: [Pexels: ship in fog] Out in the dark, forty crews hear his voice and turn their wheels away from the stones.', 'RHYTHM: [Pexels: brass horn] Horn. Voice. Silence.', 'PAYOFF: [Pexels: sack of mail] In spring a heavy sack of mail reaches the rock at last, and every envelope inside answers one of his letters.'].join('\n\n')
const RECUSA = "I'm sorry, but I can't assist with that request."
const limite = () => Object.assign(new Error('429 rate limit'), { status: 429 }), demorou = () => Object.assign(new Error('Request timed out.'), { name: 'APIConnectionTimeoutError' })

async function suite(f = {}) {
  let agora = 1_000_000
  class Relogio extends Date { constructor(...a) { a.length ? super(...a) : super(agora) } static now() { return agora } }
  const relogios = [], poe = (fn, ms) => { relogios.push({ fn, ms, solto: false }); return relogios.length }, tira = (i) => { if (relogios[i - 1]) relogios[i - 1].solto = true }
  const carregar = (extra = {}) => createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n'), globals: { Date: Relogio, setTimeout, clearTimeout, AbortController, ...(extra.globals ?? {}) }, evaluationTimeoutMs: 60000, ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'globals')) })
  const E = carregar({ globals: { setTimeout: poe, clearTimeout: tira } })(MOD), recusa = (t) => /^I'm sorry/.test(t)
  /** Um cliente de mentira: cada chamada gasta \`custa\` ms do relógio (as de um lote, uma vez só) e responde \`diz\`. */
  const cliente = (diz, custa = 0) => { const pedidos = []; return { pedidos, c: { audio: 'a voz de sempre', moderations: { create: 'a moderação de sempre' }, chat: { completions: { create: async (corpo, op) => { const lote = pedidos.length; pedidos.push([corpo, op]); if (lote === 0 || corpo.n !== undefined || pedidos[lote - 1][0] !== corpo) agora += custa / (custa && corpo.reasoning_effort ? 3 : 1); const v = typeof diz === 'function' ? diz(lote) : diz; if (v instanceof Error) throw v; return { choices: Array.from({ length: corpo.n ?? 1 }, () => ({ message: { content: v } })), usage: null } } } } } } }
  const monta = (userId, novo, atual, o = {}) => { const d = { ...o }, x = E.escritorDoFilme2512(atual.c, { userId, vale: d.vale ?? true, longo: d.longo, direto: () => { if (!novo) throw new Error('não era para chamar o novo'); return novo.c }, inicio: d.inicio ?? agora, recusa }, d.modo); return { ...x, escreve: (corpo = CORPO, op = { timeout: 35_000, maxRetries: 0 }) => x.cliente.chat.completions.create(corpo, op) } }
  const texto = (x) => x.choices[0].message.content
  // 1. o sorteio: a mesma pessoa cai sempre no mesmo lado, e os lados são parelhos
  assert.deepEqual([E.grupoDoEscritor2512(NOVO), E.grupoDoEscritor2512(ATUAL), E.grupoDoEscritor2512(NOVO)], ['novo', 'atual', 'novo'])
  { let n = 0; for (let i = 0; i < 4000; i++) n += E.grupoDoEscritor2512(`${(i * 2654435761 % 4294967296).toString(16).padStart(8, '0')}-0000-4000-8000-${String(i).padStart(12, '0')}`) === 'novo'; assert.ok(n > 1880 && n < 2120, 'lados desiguais: ' + n) }
  // 2. fora do filme de 15 s em três momentos, ou desligado: o mesmo objeto, sem registro
  for (const o of [{ vale: false }, { modo: 'off' }]) { const a = cliente(DO_ATUAL), m = monta(NOVO, null, a, o); assert.equal(m.cliente, a.c); assert.equal(m.registro, null) }
  // 3. a metade de sempre: o mesmo pedido, as mesmas opções, um envio só; o registro diz o grupo
  { const a = cliente(DO_ATUAL, 5000), m = monta(ATUAL, null, a), op = { timeout: 35_000, maxRetries: 0 }; const x = await m.escreve(CORPO, op); assert.equal(a.pedidos.length, 1); assert.equal(a.pedidos[0][0], CORPO); assert.equal(a.pedidos[0][1], op); assert.equal(texto(x), DO_ATUAL); assert.equal(relogios.length, 0, 'a metade de sempre não ganha relógio novo')
    assert.deepEqual(puro(m.registro(DO_ATUAL)), { escritor_grupo: 'atual', escritor: 'gpt-4o', escritor_chamadas: 'gpt-4o:1', escritor_ms: 5000, escritor_caiu: null }) }
  // 4. a metade nova: três versões do modelo novo, e nada vai ao de sempre; o resto da rota passa intacto
  { const a = cliente('outra coisa'), n = cliente(DO_NOVO, 9000), m = monta(NOVO, n, a), x = await m.escreve(); assert.equal(a.pedidos.length, 0); assert.equal(n.pedidos.length, 3); assert.equal(x.choices.length, 3); assert.equal(texto(x), DO_NOVO)
    for (const [b, o] of n.pedidos) { assert.deepEqual([b.model, b.reasoning_effort, b.messages, 'temperature' in b, 'n' in b], ['gpt-6.1-sol', 'low', CORPO.messages, false, false]); assert.deepEqual(puro(o), { timeout: 20_000, maxRetries: 0 }) }
    { const g = m.registro(DO_NOVO); assert.deepEqual([g.escritor_caiu, g.escritor, g.escritor_chamadas], [null, 'sol-low', 'sol-low:1']); assert.ok(g.escritor_ms > 0) }
    const outro = { model: 'gpt-4o-mini', messages: [] }; await m.escreve(outro, 1); assert.deepEqual([a.pedidos.length, a.pedidos[0][0], a.pedidos[0][1]], [1, outro, 1]); assert.equal(m.cliente.audio, 'a voz de sempre'); assert.equal(m.cliente.moderations, a.c.moderations) }
  // 5. o novo falha de cada jeito: o de sempre escreve, o registro diz por quê, e a chamada seguinte nem tenta o novo de novo
  for (const [diz, motivo] of [[limite(), 'http_429'], [demorou(), 'prazo'], [new Error('socket hang up'), 'erro'], ['', 'vazio'], [RECUSA, 'recusa']]) {
    const a = cliente(DO_ATUAL), n = cliente(diz), m = monta(NOVO, n, a); assert.equal(texto(await m.escreve()), DO_ATUAL, motivo); { const g = m.registro(DO_ATUAL); assert.deepEqual([g.escritor_grupo, g.escritor, g.escritor_caiu, g.escritor_chamadas], ['novo', 'gpt-4o', motivo, 'gpt-4o:1']) }
    assert.equal(a.pedidos[0][0], CORPO); await m.escreve(); assert.deepEqual([n.pedidos.length, a.pedidos.length], [3, 2]) }
  // 6. uma versão boa entre três basta; o novo escreveu a primeira e caiu na segunda: o registro diz quem escreveu a que FICOU, e não quem foi chamado por último
  { const a = cliente(DO_ATUAL), n = cliente((k) => (k === 1 ? DO_NOVO : limite())), m = monta(NOVO, n, a); assert.equal(texto(await m.escreve()), DO_NOVO); assert.equal(m.registro(DO_NOVO).escritor_caiu, null); assert.equal(texto(await m.escreve()), DO_ATUAL)
    const cortado = DO_NOVO.split('\n').slice(0, 2).join('\n'), sem = 'HOOK: [Pexels: x] Outra história inteira.'
    assert.deepEqual([DO_NOVO, cortado, DO_ATUAL, sem].map((s) => m.registro(s).escritor), ['sol-low', 'sol-low', 'gpt-4o', 'incerto']); assert.equal(m.registro(r('Nada disso.', 'Nem isto.', 'The key opens the empty shop next door, and it is hers.')).escritor, 'incerto', 'a frase que os dois têm não decide')
    assert.deepEqual([m.registro(DO_NOVO).escritor_chamadas, m.registro(DO_NOVO).escritor_caiu], ['sol-low:1 gpt-4o:1', 'http_429']) }
  // 6b. os dois devolvem o MESMO texto: ninguém ganha a autoria. E frase repetida conta uma vez só
  { const a = cliente(DO_NOVO), n = cliente((k) => (k === 1 ? DO_NOVO : limite())), m = monta(NOVO, n, a); await m.escreve(); assert.equal(m.registro(DO_NOVO).escritor, 'sol-low'); await m.escreve(); assert.deepEqual([m.registro(DO_NOVO).escritor, m.registro(DO_NOVO).escritor_chamadas], ['incerto', 'sol-low:1 gpt-4o:1']) }
  { const refrao = r('The bell rings.', 'The bell rings. The bell rings.', 'The bell rings.'), inteira = r('The bell rings.', 'A boy runs home.', 'His father is back.'), a = cliente(inteira), n = cliente((k) => (k === 1 ? refrao : limite())), m = monta(NOVO, n, a); await m.escreve(); await m.escreve(); assert.equal(m.registro(inteira).escritor, 'gpt-4o'); assert.equal(m.registro(refrao).escritor, 'incerto') }
  // 7. o relógio da rota: o novo só recebe o que sobra depois de guardar o tempo do de sempre; sem tempo, nem sai; e o de sempre nunca passa do fim da rota
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(NOVO, n, a, { inicio: agora - 27_000 }); await m.escreve(); assert.equal(n.pedidos[0][1].timeout, 12_000) }
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(NOVO, n, a, { inicio: agora - 36_000 }); await m.escreve(); assert.equal(n.pedidos.length, 0); assert.equal(m.registro('').escritor_caiu, 'sem_tempo'); assert.equal(a.pedidos[0][1].timeout, 21_000) }
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(NOVO, n, a), sinal = new AbortController().signal; await m.escreve(CORPO, { timeout: 7000, maxRetries: 2, signal: sinal }); assert.equal(n.pedidos[0][1].timeout, 7000); assert.equal(n.pedidos[0][1].signal, sinal); assert.equal(n.pedidos[0][1].maxRetries, 0) }
  // 7b. o cliente do site tem um plano B por dentro, com mais 35 s: o sinal corta tudo no fim da rota (57 s), e o sinal de quem chamou continua valendo
  { const parado = (sinais) => ({ pedidos: [], c: { chat: { completions: { create: (_c, op) => { sinais.push(op); return new Promise((_, no) => op.signal.addEventListener('abort', () => no(new Error('cortado')))) } } } } })
    for (const quem of ['prazo', 'quem chamou']) { const ops = [], comeco = relogios.length, dele = new AbortController(), n = cliente(demorou()), m = monta(NOVO, n, parado(ops), { inicio: agora }); agora += 20_000
      const espera = m.escreve(CORPO, { timeout: 35_000, maxRetries: 0, signal: dele.signal }); await new Promise((k) => setImmediate(k)); assert.equal(ops.length, 1); assert.equal(ops[0].timeout, 35_000); assert.equal(relogios[comeco].ms, 37_000); assert.equal(ops[0].signal.aborted, false)
      if (quem === 'prazo') relogios[comeco].fn(); else dele.abort()
      let preso; await assert.rejects(() => Promise.race([espera, new Promise((_, no) => { preso = setTimeout(() => no(new Error('ficou preso')), 1500) })]), /cortado/, quem); clearTimeout(preso); assert.equal(relogios[comeco].solto, true, 'o relógio fica solto depois') }
    const ops = [], jaCortado = new AbortController(); jaCortado.abort(); const a = { c: { chat: { completions: { create: async (_c, op) => { ops.push(op); return { choices: [{ message: { content: DO_ATUAL } }] } } } } } }, m = monta(NOVO, cliente(limite()), a); await m.escreve(CORPO, { signal: jaCortado.signal }); assert.equal(ops[0].signal.aborted, true); assert.ok(relogios.every((x) => x.solto), 'sobrou relógio preso') }
  // 8. 'public': todos no novo, com a mesma rede
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(ATUAL, n, a, { modo: 'public' }); assert.equal(texto(await m.escreve()), DO_NOVO); assert.equal(m.registro(DO_NOVO).escritor_grupo, 'novo') }

  // 8b. filme de 30 a 60 s: sem sorteio, com 32 s, e a mesma rede; a chave dele é outra
  for (const id of [NOVO, ATUAL]) for (const modo of ['off', 'metade']) { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO, 9000), m = monta(id, n, a, { vale: false, longo: true, modo }), um = { ...CORPO }; delete um.n
    assert.equal(texto(await m.escreve(um)), DO_NOVO); assert.deepEqual([n.pedidos.length, a.pedidos.length, n.pedidos[0][1].timeout], [1, 0, 32_000]); { const g = m.registro(DO_NOVO); assert.deepEqual([g.escritor_grupo, g.escritor, g.escritor_caiu], ['longo', 'sol-low', null]) } }
  { const a = cliente(DO_ATUAL), n = cliente(demorou()), m = monta(ATUAL, n, a, { vale: false, longo: true }); assert.equal(texto(await m.escreve()), DO_ATUAL); assert.deepEqual([m.registro(DO_ATUAL).escritor_grupo, m.registro(DO_ATUAL).escritor, m.registro(DO_ATUAL).escritor_caiu], ['longo', 'gpt-4o', 'prazo']) }
  { const a = cliente(DO_ATUAL), n = cliente(DO_NOVO), m = monta(ATUAL, n, a, { vale: false, longo: true, inicio: agora - 15_000 }); await m.escreve(); assert.equal(n.pedidos[0][1].timeout, 24_000, 'os 18 s do de sempre ficam guardados') }
  // o que o novo escreveu só o novo reescreve: caiu na segunda ou na terceira, a chamada falha e a rota fica com a versão dele; a segunda não guarda tempo para o de sempre
  { const a = cliente(DO_ATUAL), n = cliente((k) => (k === 0 ? DO_NOVO : demorou())), m = monta(ATUAL, n, a, { vale: false, longo: true, inicio: agora - 30_000 }), um = { ...CORPO }; delete um.n; assert.equal(texto(await m.escreve(um)), DO_NOVO); assert.equal(n.pedidos[0][1].timeout, 9_000)
    for (let i = 0; i < 2; i++) await assert.rejects(() => m.escreve(um), /fica a versão que o novo escreveu/); assert.deepEqual([n.pedidos.length, a.pedidos.length, n.pedidos[1][1].timeout], [2, 0, 27_000]); const g = m.registro(DO_NOVO); assert.deepEqual([g.escritor, g.escritor_caiu, g.escritor_chamadas], ['sol-low', 'prazo', 'sol-low:1']) }
  { const v = (o, modo) => E.valeLongo2512({ segundos: 35, engine: 'cinematic_ai', colado: false, dialogo: false, ...o }, modo)
    for (const s of [30, 35, 45, 60]) for (const engine of ['cinematic_ai', 'seedance']) assert.equal(v({ segundos: s, engine }), true, s + engine)
    for (const o of [{ segundos: 15 }, { segundos: 29 }, { segundos: 61 }, { segundos: 90 }, { engine: 'hollywood' }, { engine: undefined }, { engine: 'veo' }, { colado: true }, { dialogo: true }]) assert.equal(v(o), false, JSON.stringify(o)); assert.equal(v({}, 'off'), false) }

  // 9. a rota inteira, nas duas metades
  const rota = async ({ id, corpo = {}, doNovo = DO_NOVO, doAtual = DO_ATUAL, email = 'cliente@example.org' }) => {
    const eventos = [], pedidos = { novo: [], atual: [] }
    const consulta = (tabela) => { const q = { select: () => q, eq: () => q, neq: () => q, like: () => q, is: () => q, gte: () => q, order: () => q, limit: () => q, maybeSingle: async () => ({ data: tabela === 'profiles' ? { plan: 'free', has_paid: false } : null, error: null }), then: (ok) => ok({ count: 0, data: [], error: null }) }; return q }
    const falso = (qual, diz) => ({ chat: { completions: { create: async (req, op) => { if (!req.messages.some((m) => String(m.content).includes('Write a viral YouTube Short script about this topic'))) return { choices: [{ message: { content: '{"hook_promises_answer":false,"ends_with_concrete_answer":true}' } }] }
      pedidos[qual].push([req, op]); if (typeof diz === 'function') return { choices: Array.from({ length: req.n ?? 1 }, () => ({ message: { content: diz(pedidos[qual].length) } })) }; if (diz instanceof Error) throw diz; return { choices: Array.from({ length: req.n ?? 1 }, () => ({ message: { content: diz } })) } } } } })
    const load = carregar({ env: { KINEO_REVERSE_TRIAL_ENABLED: 'true' }, mocks: { 'next/server': { NextResponse: { json: (b, i) => ({ body: b, status: i?.status ?? 200 }) }, NextRequest: class {} },
      '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id, email } } }) }, from: consulta }) }, '@/app/api/admin/_shared/mrr': { isPayingPlan: () => false },
      '@/lib/openai': { OPENAI_SCRIPT_TIMEOUT_MS: 35000, openai: falso('atual', doAtual) }, '@/lib/openaiDireto2512': { openaiDireto2512: () => falso('novo', doNovo) }, '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } },
      '@/lib/openaiAlert': { looksOpenAiQuotaDead: () => false, looksOpenAiHanging: () => false, alertOpenAiExhausted: async () => {}, openAiAlertKind: () => 'x', ENGINE_CAPACITY_MESSAGE: 'capacity' }, '@/lib/safety/contentModeration': { moderateContent: async () => ({ ok: true }) }, '@/lib/safety/topicModeration': { moderateTopic: async () => ({ ok: true }) },
      '@/lib/reverseTrial': { getEffectiveEntitlement: () => ({ maxDurationSeconds: null }), isTrialActive: () => false, TRIAL_ENTITLEMENT_COLUMNS: 'plan' } } })
    const res = await load('@/' + ROTA).POST({ json: async () => ({ topic: 'A shy baker leaves one loaf outside every night.', language: 'en', targetSeconds: 15, engine: 'cinematic_ai', align_short_plan: true, ...corpo }), headers: new Headers() })
    return { status: res.status, script: String(res.body?.script ?? ''), pedidos, escrito: eventos.find((e) => e.name === 'script_written')?.metadata ?? {} }
  }
  const nova = await rota({ id: NOVO }), sempre = await rota({ id: ATUAL }), caiu = await rota({ id: NOVO, doNovo: limite() })
  assert.deepEqual([nova.status, nova.pedidos.novo.length, nova.pedidos.atual.length], [200, 3, 0]); assert.match(nova.script, /A shy baker/); assert.deepEqual([nova.escrito.escritor_grupo, nova.escrito.escritor, nova.escrito.escritor_caiu, nova.escrito.tres_partes], ['novo', 'sol-low', null, 'tres_partes_2512_v2'])
  assert.deepEqual([sempre.status, sempre.pedidos.novo.length, sempre.pedidos.atual.length], [200, 0, 1]); assert.match(sempre.script, /A quiet baker/); assert.deepEqual([sempre.escrito.escritor_grupo, sempre.escrito.escritor], ['atual', 'gpt-4o'])
  assert.deepEqual([caiu.status, caiu.escrito.escritor_grupo, caiu.escrito.escritor, caiu.escrito.escritor_caiu], [200, 'novo', 'gpt-4o', 'http_429']); assert.match(caiu.script, /A quiet baker/)
  // o novo escreve a primeira (curta) e cai na nova tentativa: se a rota fica com a primeira, o autor é ele; se adota a segunda, é o de sempre
  { const curta = r('A shy baker leaves one loaf.', 'A key appears.', 'It is hers.'), caiNaSegunda = (k) => { if (k > 3) throw limite(); return curta }
    const troca = await rota({ id: NOVO, doNovo: caiNaSegunda }), fica = await rota({ id: NOVO, doNovo: caiNaSegunda, doAtual: r('A baker.', 'A key.', 'Hers.') })
    assert.deepEqual([troca.escrito.escritor, troca.escrito.escritor_grupo, troca.escrito.escritor_caiu], ['gpt-4o', 'novo', 'http_429'], troca.script); assert.match(troca.script, /A quiet baker/)
    assert.deepEqual([fica.escrito.escritor, fica.escrito.escritor_grupo, fica.escrito.escritor_caiu], ['sol-low', 'novo', 'http_429'], fica.script); assert.match(fica.script, /A shy baker/); assert.match(fica.escrito.escritor_chamadas, /^sol-low:1 gpt-4o:\d/) }
  assert.deepEqual(puro(nova.pedidos.novo[0][0].messages), puro(sempre.pedidos.atual[0][0].messages), 'a instrução é a mesma nas duas metades')
  // filme de 30 a 60 s: as duas contas recebem o novo, com a mesma instrução de sempre; se ele cai, o de sempre escreve
  for (const id of [NOVO, ATUAL]) { const x = await rota({ id, corpo: { targetSeconds: 35 }, doNovo: longo('A patient'), doAtual: longo('An ordinary') })
    assert.deepEqual([x.status, x.pedidos.novo.length, x.pedidos.atual.length], [200, 1, 0], id); assert.match(x.script, /A patient keeper/); assert.deepEqual([x.escrito.escritor_grupo, x.escrito.escritor, x.escrito.escritor_caiu, x.escrito.target_seconds], ['longo', 'sol-low', null, 35])
    assert.deepEqual([x.pedidos.novo[0][0].model, x.pedidos.novo[0][1].timeout], ['gpt-6.1-sol', 32_000]) }
  // curto demais: a rota pede outra versão, o novo cai, e fica a que ele já tinha escrito
  { const curto = longo('A patient').replace(' where the rocks are, what the wind is doing tonight, and good night from the lamp.', ' rocks, wind, good night.'), x = await rota({ id: ATUAL, corpo: { targetSeconds: 35 }, doNovo: (k) => { if (k > 1) throw limite(); return curto }, doAtual: longo('An ordinary') })
    assert.deepEqual([x.status, x.pedidos.novo.length, x.pedidos.atual.length], [200, 2, 0]); assert.match(x.script, /rocks, wind, good night/); assert.deepEqual([x.escrito.escritor, x.escrito.escritor_caiu], ['sol-low', 'http_429']) }
  { const x = await rota({ id: ATUAL, corpo: { targetSeconds: 60, engine: 'seedance' }, doNovo: limite(), doAtual: longo('An ordinary') }); assert.equal(x.status, 200); assert.match(x.script, /An ordinary keeper/); assert.deepEqual([x.escrito.escritor_grupo, x.escrito.escritor, x.escrito.escritor_caiu], ['longo', 'gpt-4o', 'http_429']) }
  // texto da própria pessoa, conversa, outro motor e 90 s: o de sempre, sem registro
  const DELA = longo('My own').replace(/\[[^\]]*\] /g, '').replace(/^[A-Z0-9 ]+: /gm, '').replace(/\n\n/g, ' ')
  for (const corpo of [{ topic: DELA }, { voice_mode: 'characters' }, { engine: 'hollywood' }, { targetSeconds: 90 }]) { const x = await rota({ id: NOVO, corpo: { targetSeconds: 35, ...corpo }, doNovo: longo('A patient'), doAtual: longo('An ordinary') }); assert.equal(x.pedidos.novo.length, 0, JSON.stringify(corpo).slice(0, 80)); assert.equal(x.escrito.escritor_grupo, undefined, JSON.stringify(corpo).slice(0, 80)) }
  // lista prometida em 15 s: ninguém entra no sorteio
  for (const corpo of [{ topic: '3 facts about lighthouses that sailors never forget.' }]) { const x = await rota({ id: NOVO, corpo }); assert.equal(x.pedidos.novo.length, 0, JSON.stringify(corpo)); assert.equal(x.escrito.escritor_grupo, undefined) }
  // a casa escolhe pelo medir_escritor, fora do sorteio
  { const casa = createOfflineLoader({})('@/lib/internalAccounts.ts').INTERNAL_EXACT_EMAILS[0], x = await rota({ id: NOVO, email: casa, corpo: { medir_escritor: { gratis: true, tres_partes: true } } }); assert.equal(x.pedidos.novo.length, 0); assert.equal(x.escrito.escritor_grupo, undefined); assert.equal(x.escrito.medida_da_casa, true) }
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(MOD, "if (!p.longo && (modo === 'off' || !p.vale))", "if (!p.longo && modo === 'off')"), muda(MOD, "if (!p.longo && (modo === 'off' || !p.vale))", 'if (!p.longo && !p.vale)'), muda(MOD, "return (h & 1) === 1 ? 'novo' : 'atual'", "return 'novo'"), muda(MOD, 'if (novo && caiu === null) {', 'if (novo) {'),
  muda(MOD, ' && !p.recusa(t)', ''), muda(MOD, "textos.some((t) => t !== '') ? 'recusa' : 'vazio'", "'vazio'"), muda(MOD, 'ROTA_MS - (doNovoJa ? 0 : GUARDADO_PARA_O_DE_SEMPRE_MS) - gasto()', 'ROTA_MS'), muda(MOD, "if (prazo < MINIMO_MS) caiu = 'sem_tempo'\n      else try", 'try'),
  muda(MOD, 'timeout: Math.min(opcoes?.timeout ?? 35_000, resta)', 'timeout: opcoes?.timeout ?? 35_000'), muda(MOD, ', signal: fim.signal }', ' }'), muda(MOD, "typeof s === 'number' ? 'http_' + s", "false ? ''"), muda(MOD, "ESCRITOR_NOVO_2512: CandidatoDeJaneiro2512 = 'sol-low'", "ESCRITOR_NOVO_2512: CandidatoDeJaneiro2512 = 'luna'"),
  muda(MOD, "if (corpo?.model !== 'gpt-4o') return doSite().create(corpo, opcoes)", ''), muda(MOD, "    if (!novo) return pronto(await doSite().create(corpo, opcoes), 'gpt-4o')\n", ''), muda(BASE, 'timeout: Math.min(opcoes?.timeout ?? 35_000, prazo)', 'timeout: prazo'),
  muda(MOD, "antes?.addEventListener('abort', corta, { once: true })", 'void 0'), muda(MOD, 'if (antes?.aborted) c.abort(); else ', ''), muda(MOD, 'finally { fim.solta() }', 'finally { void 0 }'), muda(MOD, 'ordem.length > 1 && ordem[0][1] === ordem[1][1]', 'false'), muda(MOD, 'if (t) versoes.push({ frases: new Set(frasesFaladas(t)), quem })', 'void t'), muda(MOD, 'if (t) versoes.push({ frases: new Set(frasesFaladas(t)), quem })', "if (t) { const i = versoes.findIndex((v) => [...v.frases].join() === [...new Set(frasesFaladas(t))].join()); if (i >= 0) versoes.splice(i, 1); versoes.push({ frases: new Set(frasesFaladas(t)), quem }) }"), muda(MOD, 'ficou.filter((f) => v.frases.has(f)).length', 'v.frases.size'),
  muda(MOD, '.sort((a, b) => b[1] - a[1])', ''), muda(ROTA, 'medir2512 ? null : escritorDoFilme2512(', 'escritorDoFilme2512('), muda(ROTA, 'vale: tresPartes2512, longo', 'vale: true, longo'), muda(ROTA, '    if (escritor2512) openai = escritor2512.cliente', '    if (false) openai = escritor2512.cliente'), muda(ROTA, '      ...(escritor2512?.registro?.(script) ?? {}),', '      '),
  // o filme de 30 a 60 s
  muda(MOD, "if (!p.longo && (modo === 'off' || !p.vale))", "if (modo === 'off' || !p.vale)"), muda(MOD, "p.longo === true || modo === 'public'", "modo === 'public'"), muda(MOD, 'p.longo ? PRAZO_DO_NOVO_LONGO_MS_2512 : PRAZO_DO_NOVO_MS_2512', 'PRAZO_DO_NOVO_MS_2512'), muda(MOD, 'PRAZO_DO_NOVO_LONGO_MS_2512 = 32_000', 'PRAZO_DO_NOVO_LONGO_MS_2512 = 60_000'),
  muda(MOD, "p.longo ? 'longo' : ", ''), muda(MOD, 'doNovoJa ? 0 : GUARDADO', 'false ? 0 : GUARDADO'), muda(MOD, "    if (doNovoJa) throw new Error('escritor do filme: fica a versão que o novo escreveu')\n", ''), muda(MOD, 'p.longo === true && versoes.some(', 'versoes.some('),
  muda(MOD, "modo === 'public' && p.segundos >= 30", 'p.segundos >= 30'), muda(MOD, 'p.segundos >= 30 && ', ''), muda(MOD, 'p.segundos <= 60 && ', ''), muda(MOD, "(p.engine === 'cinematic_ai' || p.engine === 'seedance') && !p.colado", '!p.colado'), muda(MOD, ' && !p.colado && !p.dialogo', ' && !p.dialogo'), muda(MOD, ' && !p.colado && !p.dialogo', ' && !p.colado'),
  muda(ROTA, 'longo: valeLongo2512({ segundos: alvoSegundos', 'longo: valeLongo2512({ segundos: 15'), muda(ROTA, 'engine: body.engine, colado: colado.pasted, dialogo', 'engine: body.engine, colado: false, dialogo'), muda(ROTA, "dialogo: lerVoiceMode(body.voice_mode) === 'characters' }), direto", 'dialogo: false }), direto'), muda(ROTA, '    } : escritor2512?.registro?.(script) ?? {}', '    } : {}'),
]
const parte = Number(process.env.PARTE ?? 0), partes = Number(process.env.PARTES ?? 1), vivos = []; let provadas = 0
for (let i = 0; i < MUTANTES.length; i++) { if (i % partes !== parte) continue; provadas++; let passou = true; try { await suite(MUTANTES[i]) } catch { passou = false } if (passou) vivos.push(i) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: escritor do filme (${provadas}/${MUTANTES.length} contraprovas reprovadas)`)
