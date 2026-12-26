// SEM-CREDITO-2512 — a conta da OpenAI zerou: as leituras do filme vão ao mesmo modelo pela fal, e a voz sai pela Gemini. Só quando a OpenAI DIZ que o crédito acabou; nada fica
// na memória; e, se a reserva também falhar, quem chamou recebe a resposta original, inteira. Rede de mentira: nada sai do computador.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), REGRA = 'lib/semCreditoOpenAI2512.ts', REDE = 'lib/redeNoFetch2512.ts', VOZ = 'lib/vozSemOpenAI2512.ts'
const OPENAI = 'https://api.openai.com/v1/chat/completions', FAL = 'https://fal.run/openrouter/router/openai/v1/chat/completions'
const json = (status, corpo) => new Response(JSON.stringify(corpo), { status }), zerada = () => json(429, { error: { message: 'You have no credits remaining. Add credits to continue using the API.', type: 'insufficient_quota', code: 'insufficient_quota' } })
const certo = (t = '{"ok":true}') => json(200, { choices: [{ finish_reason: 'stop', message: { content: t } }] })
const PEDIDO = { model: 'gpt-4o-mini', temperature: 0, max_tokens: 300, response_format: { type: 'json_object' }, messages: [{ role: 'user', content: 'Quem aparece?' }] }
const ACABOU = Object.assign(new Error('429 You have no credits remaining. Add credits to continue using the API.'), { status: 429 }), RITMO = Object.assign(new Error('Rate limit reached for tts-1-hd'), { status: 429, code: 'rate_limit_exceeded' })

async function suite(f = {}) {
  const mundo = (chave = 'a:b') => { const eventos = [], L = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), env: chave ? { FAL_KEY: chave } : {}, globals: { Response, Headers }, mocks: { '@/lib/serverEvents': { writeServerEvent: async (e) => { eventos.push(e); return true } } } }); return { eventos, L } }
  // 1. só o crédito acabado, dito pela OpenAI
  const { semCredito2512: acabou } = mundo().L(REGRA)
  for (const e of [ACABOU, { status: 429, code: 'insufficient_quota' }, { status: 429, message: 'You exceeded your current quota, please check your plan' }, { status: 429, error: { code: 'insufficient_quota' } }, { status: 429, error: { message: 'You have no credits remaining.' } }]) assert.equal(acabou(e), true, JSON.stringify(e))
  for (const e of [RITMO, { status: 429 }, { status: 401, code: 'insufficient_quota' }, { status: 500, message: 'no credits remaining' }, { status: 429, message: 'Too many requests' }, null, undefined, 'x', {}]) assert.equal(acabou(e), false, JSON.stringify(e))
  // 2. a leitura vai à fal: o mesmo pedido, no mesmo modelo, no prazo de quem chamou, só com a chave da fal; a próxima tenta a OpenAI primeiro
  const abre = (daOpenAI, daFal, chave) => { const m = mundo(chave), pedidos = [], base = async (...a) => { pedidos.push(a); return a[0] === FAL ? daFal() : daOpenAI(pedidos.length) }; return { ...m, pedidos, rede: m.L(REDE).comRede2512(base) } }
  const manda = (rede, x = {}) => rede(OPENAI, { method: 'POST', headers: { Authorization: 'Bearer sk-da-openai', 'OpenAI-Organization': 'org' }, body: JSON.stringify(PEDIDO), ...x })
  { const boa = certo(), sinal = AbortSignal.timeout(5000), c = abre(zerada, () => boa); assert.equal(await manda(c.rede, { signal: sinal }), boa); assert.equal(boa.bodyUsed, false)
    const [url, init] = c.pedidos[1]; assert.equal(url, FAL); assert.deepEqual({ ...init.headers }, { 'content-type': 'application/json', authorization: 'Key a:b' }); assert.equal(init.method, 'POST'); assert.equal(init.signal, sinal); assert.equal(init.cache, 'no-store'); assert.deepEqual(JSON.parse(init.body), { ...PEDIDO, model: 'openai/gpt-4o-mini' })
    await manda(c.rede); assert.deepEqual(c.pedidos.map((p) => p[0]), [OPENAI, FAL, OPENAI, FAL], 'o crédito pode ter voltado'); await new Promise((k) => setTimeout(k, 0)); assert.deepEqual(c.eventos.map((e) => [e.name, { ...e.metadata }]), [['openai_sem_credito_2512', { modelo: 'gpt-4o-mini', via: 'leitura' }]], 'um aviso por servidor') }
  { const c = abre((n) => (n === 1 ? zerada() : certo('voltou')), () => certo()); await manda(c.rede); assert.equal((await (await manda(c.rede)).json()).choices[0].message.content, 'voltou'); assert.equal(c.pedidos.length, 3) }
  // 3. a fal também não deu: a resposta ORIGINAL, inteira e legível, e nenhum aviso
  for (const [nome, falha] of [['403', () => json(403, { detail: 'User is locked. Reason: Exhausted balance.' })], ['500', () => json(500, {})], ['500 com texto', () => json(500, { choices: [{ message: { content: 'x' } }] })], ['erro dentro do 200', () => json(200, { error: { message: 'Provider returned error', code: 502 } })], ['erro com escolha', () => json(200, { error: { message: 'x' }, choices: [{ message: { content: 'x' } }] })], ['fim com erro', () => json(200, { choices: [{ finish_reason: 'error', message: { content: 'x' } }] })],
    ['vazio', () => certo('  ')], ['não é JSON', () => new Response('<html>', { status: 200 })], ['queda', () => { throw new Error('sem rede') }]]) { const original = zerada(), c = abre(() => original, falha), r = await manda(c.rede); assert.equal(r, original, nome); assert.match((await r.json()).error.message, /no credits/); assert.equal(c.eventos.length, 0, nome) }
  // 4. tráfego, outro erro e falta da chave da fal: nada vai à fal
  for (const [r, chave] of [[() => json(429, { error: { message: 'Rate limit reached', code: 'rate_limit_exceeded' } }), 'a:b'], [() => json(500, { error: { message: 'x' } }), 'a:b'], [() => json(401, { error: { message: 'Incorrect API key', code: 'invalid_api_key' } }), 'a:b'], [zerada, '']]) { const original = r(), c = abre(() => original, certo, chave); assert.equal(await manda(c.rede), original); assert.equal(c.pedidos.length, 1) }
  { const { L } = mundo(), t = []; assert.equal(await L(REGRA).leituraPelaFal2512(async (...a) => { t.push(a); return certo() }, PEDIDO, null, 'off'), null); assert.equal(t.length, 0) }
  // 5. a voz: a Gemini fala no lugar, no prazo de quem chamou, e a próxima tenta a OpenAI de novo; ela falhou, ou é só tráfego: o erro original segue
  const F = { model: 'tts-1-hd', voice: 'onyx', input: 'A lighthouse stands alone.', speed: 0.92 }
  const locutor = (responde, falar) => { const m = mundo(), pedidos = [], falas = []; return { ...m, pedidos, falas, criar: m.L(VOZ).comVozReserva2512(async (c, o) => { pedidos.push([c, o]); return responde(pedidos.length) }, 'public', async (c, prazo) => { falas.push([c, prazo ?? null]); return falar() }) } }
  { const c = locutor((n) => { if (n < 3) throw ACABOU; return 'som da OpenAI' }, async () => 'som da Gemini'); assert.equal(await c.criar(F, { timeout: 55_000 }), 'som da Gemini'); assert.equal(await c.criar(F), 'som da Gemini'); assert.equal(await c.criar(F), 'som da OpenAI', 'o crédito voltou')
    assert.deepEqual(c.falas, [[F, 55_000], [F, null]]); assert.equal(c.pedidos.length, 3); assert.deepEqual(c.eventos.map((e) => [e.name, { ...e.metadata }]), [['openai_sem_credito_2512', { modelo: 'tts-1-hd', via: 'voz' }]]) }
  for (const falar of [async () => null, async () => { throw new Error('x') }]) { const c = locutor(() => { throw ACABOU }, falar); await assert.rejects(() => c.criar(F), (e) => e === ACABOU); assert.equal(c.eventos.length, 0) }
  { const c = locutor(() => { throw RITMO }, async () => 'som da Gemini'); await assert.rejects(() => c.criar(F), (e) => e === RITMO); assert.equal(c.falas.length, 0, 'tráfego passa sozinho') }
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(REGRA, 'e?.status === 429 && ', ''), muda(REGRA, '|no credits remaining', ''), muda(REGRA, '|exceeded your current quota', ''), muda(REGRA, "/insufficient_quota|", '/rate|insufficient_quota|'), muda(REGRA, ', e.error?.code', ''), muda(REGRA, "modo !== 'public' || !chave", '!chave'), muda(REGRA, "modo !== 'public' || !chave", "modo !== 'public'"),
  muda(REGRA, "model: 'openai/' + pedido.model", 'model: pedido.model'), muda(REGRA, 'authorization: `Key ${chave}`', 'authorization: `Bearer ${chave}`'), muda(REGRA, "...(sinal ? { signal: sinal } : {})", ''), muda(REGRA, 'r.ok && temResposta(', 'temResposta('), muda(REGRA, 'r.ok && temResposta(await r.clone().json().catch(() => null)) ? r : null', 'r.ok ? r : null'), muda(REGRA, 'await r.clone().json()', 'await r.json()'),
  muda(REGRA, "um.finish_reason !== 'error' && ", ''), muda(REGRA, "(r?.error === undefined || r.error === null) && ", ''), muda(REGRA, " && um.message.content.trim() !== ''", ''), muda(REGRA, '  } catch { return null }', '  } finally { void 0 }'), muda(REGRA, 'avisou = true; return primeiro', 'return primeiro'), muda(REGRA, ", cache: 'no-store'", ''),
  muda(REDE, 'if (semCredito2512(erro)) {', 'if (false) {'), muda(REDE, 'return daFal ?? r', 'return daFal as Response'), muda(REDE, 'if (daFal && primeiroAviso2512())', 'if (primeiroAviso2512())'), muda(VOZ, 'if (semCredito2512(e)) {', 'if (false) {'), muda(VOZ, '          if (!som) throw e\n', ''), muda(VOZ, "metadata: { modelo, via: 'voz' } }).catch(() => false)\n          return som", "metadata: { modelo, via: 'voz' } }).catch(() => false)\n          erros.set(modelo, e); marcarSaida2512(modelo)\n          return som"),
]
const parte = Number(process.env.PARTE ?? 0), partes = Number(process.env.PARTES ?? 1), vivos = []
for (const [i, m] of MUTANTES.entries()) { if (i % partes !== parte) continue; let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: sem crédito (${MUTANTES.length} contraprovas reprovadas)`)
