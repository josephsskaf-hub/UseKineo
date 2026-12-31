// ESCRITOR-DE-JANEIRO-2512 — a conta da casa pode escrever o MESMO pedido com outro modelo, para escolher o substituto do gpt-4o antes de 14/01/2027. Para o cliente, nada muda.
// Rede de mentira: nada sai do computador.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), REGRA = 'lib/escritorDeJaneiro2512.ts', ROTA = 'app/api/generate-script/route.ts', SONDA = 'app/api/admin/rede-janeiro/route.ts', DIRETO = 'lib/openaiDireto2512.ts', puro = (x) => JSON.parse(JSON.stringify(x))
const CORPO = { model: 'gpt-4o', temperature: 0.7, n: 3, max_tokens: 700, messages: [{ role: 'user', content: 'Um farol.' }] }

async function suite(f = {}) {
  let agora = 1_000_000
  class Relogio extends Date { static now() { return agora } }
  const carregar = (mocks = {}, env = {}) => createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n'), globals: { Date: Relogio }, mocks, env }), E = carregar()(REGRA)
  const cliente = (responde = (k) => ({ choices: [{ message: { content: 'v' + k } }], usage: { prompt_tokens: 100, completion_tokens: k, total_tokens: 100 + k } })) => { const pedidos = []; let i = 0; return { pedidos, c: { audio: 'a voz de sempre', models: { list() { return this === undefined ? 'solto' : 'preso' } }, chat: { completions: { create: async (b, o) => { pedidos.push([b, o]); return responde(++i, b) } } } } } }
  const nunca = { chat: { completions: { create: async () => { throw new Error('o cliente do site não pode escrever a medida: ele tem o plano B pago') } } } }, com = (direto, inicio = agora) => ({ direto: () => direto, inicio })
  // 1. sem candidato, ou com nome que não existe, o cliente é o MESMO objeto e o direto nem é criado
  for (const x of [undefined, null, '', 'gpt-4o', 'toString', '__proto__', 7, {}]) { const { c } = cliente(); assert.equal(E.escritorDeJaneiro2512(c, x, { direto: () => { throw new Error('não era para criar') }, inicio: 0 }), c); assert.equal(E.candidatoDeJaneiro2512(x), null) }
  // 2. com candidato: vai direto à OpenAI, com as mesmas mensagens, o modelo e o esforço dele, sem os campos que ele recusa; 3 versões viram 3 chamadas com a resposta no formato de uma
  { const { c, pedidos } = cliente(), r = await E.escritorDeJaneiro2512(nunca, 'luna', com(c)).chat.completions.create(CORPO, { timeout: 9000, maxRetries: 2 })
    assert.equal(pedidos.length, 3); for (const [b, o] of pedidos) { assert.deepEqual(puro(o), { timeout: 9000, maxRetries: 0 }); assert.deepEqual(puro(b), { model: 'gpt-6-luna', messages: CORPO.messages, reasoning_effort: 'none', max_completion_tokens: 700 }) }
    assert.deepEqual(puro(r.choices.map((x) => x.message.content)), ['v1', 'v2', 'v3']); assert.deepEqual(puro(r.usage), { prompt_tokens: 300, completion_tokens: 6, total_tokens: 306 }, 'o uso é o das três'); assert.equal(CORPO.n, 3, 'o pedido de quem chamou não é mexido') }
  { const { c, pedidos } = cliente(), site = cliente(), e = E.escritorDeJaneiro2512(site.c, 'sol-low', com(c)), r = await e.chat.completions.create({ ...CORPO, n: undefined }); assert.equal(pedidos.length, 1); assert.deepEqual([pedidos[0][0].model, pedidos[0][0].reasoning_effort, pedidos[0][0].max_completion_tokens], ['gpt-6.1-sol', 'low', 4000]); assert.equal(r.choices.length, 1)
    await e.chat.completions.create({ ...CORPO, n: 40 }); assert.equal(pedidos.length, 6, 'no máximo cinco versões'); assert.equal(site.pedidos.length, 0)
    const outro = { model: 'gpt-4o-mini', messages: [] }; await e.chat.completions.create(outro, 1); assert.equal(pedidos.length, 6); assert.equal(site.pedidos[0][0], outro, 'só o escritor troca de modelo; o resto segue pelo site'); assert.equal(e.audio, 'a voz de sempre'); assert.equal(e.models.list(), 'preso') }
  assert.deepEqual(Object.keys(E.CANDIDATOS_DE_JANEIRO_2512), ['luna', 'luna-low', 'sol', 'sol-low'])
  // 3. falha parcial: ficam as que vieram; todas com 429: volta o erro da OpenAI, sem outro fornecedor e sem repetir
  { const limite = Object.assign(new Error('429 rate limit'), { status: 429 }), { c, pedidos } = cliente((k) => { if (k === 2) throw limite; return { choices: ['c' + k], usage: null } }), r = await E.escritorDeJaneiro2512(nunca, 'luna', com(c)).chat.completions.create(CORPO); assert.deepEqual(puro(r.choices), ['c1', 'c3']); assert.equal(r.usage.total_tokens, 0); assert.equal(pedidos.length, 3)
    const ruim = cliente(() => { throw limite }); await assert.rejects(() => E.escritorDeJaneiro2512(nunca, 'luna', com(ruim.c)).chat.completions.create(CORPO), (e) => e === limite); assert.equal(ruim.pedidos.length, 3) }
  // 4. um prazo só, contado do começo da rota: a nova tentativa recebe o que sobrou, e sem tempo nem sai
  { const { c, pedidos } = cliente(), e = E.escritorDeJaneiro2512(nunca, 'luna', com(c, agora)), um = { ...CORPO, n: 1 }; await e.chat.completions.create(um, { timeout: 35_000 }); agora += 30_000; await e.chat.completions.create(um, { timeout: 35_000 }); assert.deepEqual(pedidos.map((p) => p[1].timeout), [35_000, 20_000]); agora += 18_500; await assert.rejects(() => e.chat.completions.create(um), /acabou o prazo/); assert.equal(pedidos.length, 2) }
  // 5. o cliente direto: a chave do servidor, sem repetir sozinho, sem o plano B
  { const feitos = [], D = carregar({ openai: { __esModule: true, default: class { constructor(o) { feitos.push(o); this.eu = 'direto' } } } }, { OPENAI_API_KEY: 'chave-de-teste' })(DIRETO); assert.equal(D.openaiDireto2512(), D.openaiDireto2512()); assert.deepEqual(puro(feitos), [{ apiKey: 'chave-de-teste', timeout: 35_000, maxRetries: 0 }]); assert.doesNotMatch((f[DIRETO] ?? lf(DIRETO)).replace(/^\s*\/\/.*$/gm, ''), /llmFallback|@\/lib\/openai'/) }
  // 6. a rota: só a conta da casa troca, e a troca vem antes da primeira chamada do escritor
  const r = f[ROTA] ?? lf(ROTA), porta = r.indexOf("typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email) ?"), troca = r.indexOf('openai = escritorDeJaneiro2512(openaiDoSite, medir2512?.modelo, { direto: openaiDireto2512, inicio: inicioDaRota })'), pedido = r.indexOf("    const pedido3112 = {\n      model: 'gpt-4o' as const,"), escreve = r.indexOf("    const escreverAtual3112 = async (signal?: AbortSignal) => openai.chat.completions.create(\n      pedido3112,")
  assert.ok(pedido > troca && escreve > pedido)
  assert.ok(porta > 0 && troca > porta && escreve > troca); assert.equal(r.split('escritorDeJaneiro2512(').length, 2)
  assert.match(r.slice(0,porta), /export async function POST\(req: NextRequest\) \{[\s\S]*?Promise\.race\(\[gerarRoteiro\(req, inicio, armar\), limite\]\)/)
  assert.match(r.slice(0,porta), /async function gerarRoteiro\(req: NextRequest,[^\n]+\) \{\n  let openai = openaiDoSite /)
  assert.equal(/\bopenai = /.test(r.slice(escreve)), false)
  assert.match(r, /modelo_da_medida: candidatoDeJaneiro2512\(medir2512\.modelo\)/)
  // 7. a prova do admin fala direto com a OpenAI e também pede 3 versões numa chamada só
  const s = f[SONDA] ?? lf(SONDA); assert.match(s, /await openaiDireto2512\(\)\.chat\.completions\.create\(/); assert.doesNotMatch(s, /@\/lib\/openai'/, 'com o plano B, um 429 viraria resposta certa'); assert.match(s, /nome: 'tres_versoes', corpo: \{ \.\.\.PEDIDOS\[0\]\.corpo, n: 3,/); assert.match(s, /const PROVAS: readonly Pedido\[\] = \[\.\.\.PEDIDOS, TRES_VERSOES\]/); assert.equal(s.split('PROVAS.map(').length, 3); assert.match(s, /versoes: r\.choices\?\.length \?\? 0/); assert.match(s, /r\.choices\.length === \(p\.corpo\.n \?\? 1\)/, 'pediu três e veio uma: não passou')
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(REGRA, "Object.prototype.hasOwnProperty.call(CANDIDATOS_DE_JANEIRO_2512, pedido)", 'pedido in CANDIDATOS_DE_JANEIRO_2512'), muda(REGRA, '  r.reasoning_effort = c.esforco\n', ''), muda(REGRA, 'Math.max(r.max_completion_tokens * 4, 4000)', 'r.max_completion_tokens'), muda(REGRA, "if (corpo?.model !== 'gpt-4o') return doSite().create(corpo, opcoes)", ''),
  muda(REGRA, 'Math.min(n, 5)', 'n'), muda(REGRA, 'boas.flatMap((r) => r.choices ?? [])', 'boas[0].choices'), muda(REGRA, 'deles.create(um, op)', 'deles.create(um)'), muda(REGRA, 'deles.create(um, op)', 'deles.create({ ...um, n }, op)'), muda(REGRA, '(medida.direto() as Cliente).chat.completions', 'doSite()'), muda(REGRA, 'usage: somar(boas.map((r) => r.usage))', 'usage: boas[0].usage'), muda(REGRA, 'Math.min(opcoes?.timeout ?? 35_000, prazo)', 'opcoes?.timeout ?? 35_000'), muda(REGRA, "if (resta < 2_000) throw new Error('escritor de janeiro: acabou o prazo da medida')", ''), muda(REGRA, ', maxRetries: 0 }\n  const voltas', ' }\n  const voltas'), muda(REGRA, 'if (!boas.length) throw (voltas[0] as PromiseRejectedResult).reason', ''), muda(DIRETO, 'maxRetries: 0', 'maxRetries: 2'), muda(SONDA, 'await openaiDireto2512().chat.completions.create(', 'await openai.chat.completions.create('),
  muda(ROTA, "typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email) ?", "typeof body.medir_escritor === 'object' ?"), muda(ROTA, 'escritorDeJaneiro2512(openaiDoSite, medir2512?.modelo,', 'escritorDeJaneiro2512(openaiDoSite, (body as any).modelo,'), muda(SONDA, 'n: 3, ', ''),
]
const vivos = []; for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: escritor de janeiro (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
