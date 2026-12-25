// ESCRITOR-DE-JANEIRO-2512 — a conta da casa pode escrever o MESMO pedido com outro modelo, para escolher o substituto do gpt-4o antes de 14/01/2027. Para o cliente, nada muda.
// Rede de mentira: nada sai do computador.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), REGRA = 'lib/escritorDeJaneiro2512.ts', ROTA = 'app/api/generate-script/route.ts', SONDA = 'app/api/admin/rede-janeiro/route.ts', puro = (x) => JSON.parse(JSON.stringify(x))
const CORPO = { model: 'gpt-4o', temperature: 0.7, n: 3, max_tokens: 700, messages: [{ role: 'user', content: 'Um farol.' }] }

async function suite(f = {}) {
  const E = createOfflineLoader({ source: (r, t) => f[r] ?? t.replace(/\r\n/g, '\n') })(REGRA)
  const cliente = () => { const pedidos = []; let i = 0; return { pedidos, c: { audio: 'a voz de sempre', models: { list() { return this === undefined ? 'solto' : 'preso' } }, chat: { completions: { create: async (b, o) => { pedidos.push([b, o]); return { id: ++i, choices: [{ message: { content: 'v' + i } }] } } } } } } }
  // 1. sem candidato, ou com nome que não existe, o cliente é o MESMO objeto
  for (const x of [undefined, null, '', 'gpt-4o', 'toString', '__proto__', 7, {}]) { const { c } = cliente(); assert.equal(E.escritorDeJaneiro2512(c, x), c); assert.equal(E.candidatoDeJaneiro2512(x), null) }
  // 2. com candidato: as mesmas mensagens, o modelo e o esforço dele, sem os campos que ele recusa; 3 versões viram 3 chamadas com a resposta no formato de uma
  { const { c, pedidos } = cliente(), op = { timeout: 9 }, r = await E.escritorDeJaneiro2512(c, 'luna').chat.completions.create(CORPO, op)
    assert.equal(pedidos.length, 3); for (const [b, o] of pedidos) { assert.equal(o, op); assert.deepEqual(puro(b), { model: 'gpt-6-luna', messages: CORPO.messages, reasoning_effort: 'none', max_completion_tokens: 700 }) }
    assert.deepEqual(puro(r.choices.map((x) => x.message.content)), ['v1', 'v2', 'v3']); assert.equal(CORPO.n, 3, 'o pedido de quem chamou não é mexido') }
  { const { c, pedidos } = cliente(), e = E.escritorDeJaneiro2512(c, 'sol-low'), r = await e.chat.completions.create({ ...CORPO, n: undefined }); assert.equal(pedidos.length, 1); assert.deepEqual([pedidos[0][0].model, pedidos[0][0].reasoning_effort, pedidos[0][0].max_completion_tokens], ['gpt-6.1-sol', 'low', 4000]); assert.equal(r.choices.length, 1)
    await e.chat.completions.create({ ...CORPO, n: 40 }); assert.equal(pedidos.length, 6, 'no máximo cinco versões')
    const outro = { model: 'gpt-4o-mini', messages: [] }; await e.chat.completions.create(outro, 1); assert.equal(pedidos[6][0], outro, 'só o escritor troca de modelo'); assert.equal(e.audio, 'a voz de sempre'); assert.equal(e.models.list(), 'preso') }
  assert.deepEqual(Object.keys(E.CANDIDATOS_DE_JANEIRO_2512), ['luna', 'luna-low', 'sol', 'sol-low'])
  { const quebra = new Error('caiu'), c = { chat: { completions: { create: async () => { throw quebra } } } }; await assert.rejects(() => E.escritorDeJaneiro2512(c, 'luna').chat.completions.create(CORPO), (e) => e === quebra) }
  // 3. a rota: só a conta da casa troca, e a troca vem antes da primeira chamada do escritor
  const r = f[ROTA] ?? lf(ROTA), porta = r.indexOf("typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email) ?"), troca = r.indexOf('openai = escritorDeJaneiro2512(openaiDoSite, medir2512?.modelo)'), escreve = r.indexOf("    const completion = await openai.chat.completions.create(\n      {\n        model: 'gpt-4o',")
  assert.ok(porta > 0 && troca > porta && escreve > troca); assert.equal(r.split('escritorDeJaneiro2512(').length, 2); assert.match(r, /export async function POST\(req: NextRequest\) \{\n  let openai = openaiDoSite /); assert.equal(/\bopenai = /.test(r.slice(escreve)), false)
  assert.match(r, /modelo_da_medida: candidatoDeJaneiro2512\(medir2512\.modelo\)/)
  // 4. a prova do admin também pede 3 versões numa chamada só
  const s = f[SONDA] ?? lf(SONDA); assert.match(s, /nome: 'tres_versoes', corpo: \{ \.\.\.PEDIDOS\[0\]\.corpo, n: 3,/); assert.match(s, /const PROVAS: readonly Pedido\[\] = \[\.\.\.PEDIDOS, TRES_VERSOES\]/); assert.equal(s.split('PROVAS.map(').length, 3); assert.match(s, /versoes: r\.choices\?\.length \?\? 0/); assert.match(s, /r\.choices\.length === \(p\.corpo\.n \?\? 1\)/, 'pediu três e veio uma: não passou')
}
await suite()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  muda(REGRA, "Object.prototype.hasOwnProperty.call(CANDIDATOS_DE_JANEIRO_2512, pedido)", 'pedido in CANDIDATOS_DE_JANEIRO_2512'), muda(REGRA, '  r.reasoning_effort = c.esforco\n', ''), muda(REGRA, 'Math.max(r.max_completion_tokens * 4, 4000)', 'r.max_completion_tokens'), muda(REGRA, "if (corpo?.model !== 'gpt-4o') return original.create(corpo, opcoes)", ''),
  muda(REGRA, 'Math.min(n, 5)', 'n'), muda(REGRA, 'respostas.flatMap((r) => r.choices ?? [])', 'respostas[0].choices'), muda(REGRA, 'original.create(um, opcoes)', 'original.create(um)'), muda(REGRA, 'original.create(um, opcoes)', 'original.create({ ...um, n }, opcoes)'),
  muda(ROTA, "typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email) ?", "typeof body.medir_escritor === 'object' ?"), muda(ROTA, 'escritorDeJaneiro2512(openaiDoSite, medir2512?.modelo)', 'escritorDeJaneiro2512(openaiDoSite, (body as any).modelo)'), muda(SONDA, 'n: 3, ', ''),
]
const vivos = []; for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { await suite(m) } catch { caiu = true } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: escritor de janeiro (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
