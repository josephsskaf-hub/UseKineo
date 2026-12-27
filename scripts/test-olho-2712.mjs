#!/usr/bin/env node
// OLHO-QUE-ENXERGA-2712 — o leitor de imagem pela fal e a sonda dele. Sem rede, sem custo.
//   L · a chamada: o que vai, quanto custa, e o que conta como resposta.   P · o pedido da sonda.   R · a rota inteira: só o fundador confirmado, uma por vez, com teto de dinheiro.   M · contraprovas.
// Rodar: node scripts/test-olho-2712.mjs
import assert from 'node:assert/strict'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..'))
const LIB = 'lib/cinematic/olhoDaFal2712.ts', ROTA = 'app/api/admin/sonda-olho/route.ts', lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), puro = (x) => JSON.parse(JSON.stringify(x))
const GLOBAIS = { AbortController, setTimeout, clearTimeout, URL, Response, Request, Headers }
const carrega = (f = {}, x = {}) => createOfflineLoader({ source: (rel, t) => f[rel] ?? t.replace(/\r\n/g, '\n'), env: { FAL_KEY: 'chave-da-fal', OPENAI_API_KEY: 'nunca-vai', ...x.env }, globals: { ...GLOBAIS, ...x.globals }, mocks: { 'next/server': { NextResponse: { json: (b, i = {}) => new Response(JSON.stringify(b), i) } }, ...x.mocks } })
const IMG = 'https://v3b.fal.media/files/b/0a/x.png', SIS = 'You inspect ONE picture and report only what is really in it. JSON.', RESP = (x = {}) => ({ choices: [{ finish_reason: 'stop', message: { content: ' {"seen":"a boat"} ' } }], usage: { prompt_tokens: 2000, completion_tokens: 100, cost: 0.0011 }, ...x })
const PED = (x = {}) => ({ leitor: 'google/gemini-3.5-flash-lite', sistema: SIS, texto: 'The picture:', imagem: IMG, gasto: 0, ...x })

async function L(f) {
  const { olharPelaFal2712: olha, lerPedidoDoOlho2712: le, LEITORES_2712: L2 } = carrega(f)(LIB), foi = [], com = (corpo, status = 200) => ({ fetchImpl: async (u, i) => { foi.push([u, i, JSON.parse(i.body)]); return new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status }) } })
  const r = await olha(le(PED()), com(RESP())); assert.deepEqual(puro({ ...r, ms: 0 }), { conteudo: '{"seen":"a boat"}', usd: 0.0011, ms: 0, status: 200, tokens: { entrada: 2000, saida: 100 }, erro: null })
  const [u, i, c] = foi[0]; assert.equal(u, 'https://fal.run/openrouter/router/openai/v1/chat/completions'); assert.equal(i.headers.authorization, 'Key chave-da-fal'); assert.ok(!JSON.stringify([i.headers, c]).includes('nunca-vai')); assert.equal(i.cache, 'no-store')
  assert.deepEqual([c.model, c.temperature, c.max_tokens, c.response_format.type, c.reasoning, c.messages[0], c.messages[1].content[1]], ['google/gemini-3.5-flash-lite', 0, 900, 'json_object', { effort: 'minimal' }, { role: 'system', content: SIS }, { type: 'image_url', image_url: { url: IMG, detail: 'high' } }])
  // quem não pensa não leva o campo; a sonda pode pedir outro esforço
  await olha(le(PED({ leitor: 'openai/gpt-4o-mini', detalhe: 'low' })), com(RESP())); assert.equal('reasoning' in foi[1][2], false); assert.equal(foi[1][2].messages[1].content[1].image_url.detail, 'low'); await olha(le(PED({ pensa: 'low' })), com(RESP())); assert.equal(foi[2][2].reasoning.effort, 'low'); assert.ok(!Object.keys(L2).some((k) => /3\.[67]-flash/.test(k)), 'os que saem do ar em 28/01 não entram')
  // sem o preço na resposta, a conta sai dos tokens
  const semPreco = await olha(le(PED()), com(RESP({ usage: { prompt_tokens: 2000, completion_tokens: 100 } }))); assert.ok(Math.abs(semPreco.usd - (2000 * 0.3e-6 + 100 * 2.5e-6)) < 1e-12)
  // o que não é resposta: erro no corpo com 200, conteúdo vazio, recusa. O que foi gasto continua contado
  for (const [corpo, status, diz] of [[{ error: { message: 'Provider returned error' }, ...RESP() }, 200, /^sem_resposta/], [RESP({ choices: [{ finish_reason: 'error', message: { content: '{}' } }] }), 200, /^sem_resposta/], [RESP({ choices: [{ message: { content: '  ' } }] }), 200, /^sem_resposta/], ['nada', 200, /^sem_resposta: nada/], [{ detail: 'locked' }, 403, /^http_403/]]) { const x = await olha(le(PED()), com(corpo, status)); assert.equal(x.conteudo, null); assert.match(x.erro, diz) }
  assert.equal((await olha(le(PED()), com(RESP({ choices: [{ finish_reason: 'error', message: { content: '{}' } }] })))).usd, 0.0011)
  // sem chave ninguém é chamado; o prazo corta; um POST só
  const n = foi.length; assert.equal((await olha(le(PED()), { ...com(RESP()), chave: '' })).erro, 'sem_chave'); assert.equal(foi.length, n); assert.equal((await olha(le(PED()), { timeoutMs: 15, fetchImpl: (_u, x) => new Promise((_o, no) => x.signal.addEventListener('abort', () => no(new Error('abortado')))) })).erro, 'prazo'); let vezes = 0; assert.match((await olha(le(PED()), { fetchImpl: async () => { vezes++; throw new Error('caiu') } })).erro, /^rede: caiu/); assert.equal(vezes, 1)
}
function P(f) {
  const { lerPedidoDoOlho2712: le, cabeNoTeto2712: cabe, TETO_USD_2712 } = carrega(f)(LIB); assert.equal(TETO_USD_2712, 0.3); assert.deepEqual([cabe(0), cabe(0.288), cabe(0.289), cabe(0.3)], [true, true, false, false])
  assert.ok(le(PED({ pensa: null }))); for (const x of [{ leitor: 'openai/gpt-6-sol' }, { leitor: 'toString', pensa: null }, { sistema: 'curto' }, { sistema: 'x'.repeat(9_001) }, { texto: '' }, { texto: 'x'.repeat(2_001) }, { gasto: undefined }, { gasto: -1 }, { gasto: '0' }, { max_tokens: 5_000 }, { max_tokens: 10.5 }, { detalhe: 'ultra' }, { pensa: 'high' },
    { imagem: 'https://v3b.fal.media.mal.example/files/x.png' }, { imagem: 'http://v3b.fal.media/files/x.png' }, { imagem: 'https://a.example/files/x.png' }, { imagem: 'https://v3b.fal.media/outra/x.png' }, { imagem: 'https://v3b.fal.media:8443/files/x.png' }, { imagem: 'https://eu@v3b.fal.media/files/x.png' }]) assert.equal(le(PED(x)), null, JSON.stringify(x).slice(0, 90))
  for (const x of [null, 'x', [], 7]) assert.equal(le(x), null)
  // a imagem montada no navegador: JPEG ou PNG de verdade, até 1,5 MB, e vai inteira ao leitor
  const jpg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString('base64'), png = 'data:image/png;base64,' + Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]).toString('base64'), cheia = (n) => 'data:image/jpeg;base64,/9j/' + 'A'.repeat(Math.ceil(n / 3) * 4 - 4)
  for (const x of [jpg, png, cheia(1_500_000)]) assert.equal(le(PED({ imagem: x })).imagem, x)
  for (const x of [cheia(1_500_010), jpg.replace('jpeg', 'png'), png.replace('png', 'jpeg'), jpg.replace('image/jpeg', 'image/svg+xml'), jpg.replace('image/jpeg', 'text/html'), jpg.replace('image/jpeg', 'image/gif'), png.replace('image/png', 'image/gif'), 'data:image/jpeg;base64,/9j/x', 'data:image/jpeg,/9j/AAAA', jpg + '\n', ' ' + jpg, 'data:image/jpeg;base64,']) assert.equal(le(PED({ imagem: x })), null, x.slice(0, 40))
}
async function R(f) {
  const mundo = (user, responde) => { const foi = [], { POST } = carrega(f, { globals: { fetch: async (u, i) => { foi.push(JSON.parse(i.body)); return responde ? responde(i) : new Response(JSON.stringify(RESP()), { status: 200 }) } }, mocks: { '@/lib/supabase/server': { createClient: () => ({ auth: { getUser: async () => ({ data: { user } }) } }) }, '@/lib/internalAccounts': { isConfirmedFounder: (u) => u.email === 'dono@example.org' && !!u.email_confirmed_at } } })(ROTA)
    return { foi, pede: async (b) => { const r = await POST(new Request('https://casa.example/x', { method: 'POST', body: JSON.stringify(b) })); return { http: r.status, ...(await r.json()) } } } }
  const DONO = { email: 'dono@example.org', email_confirmed_at: '2026-01-01' }
  for (const u of [null, { email: 'a@example.org', email_confirmed_at: '2026-01-01' }, { email: 'dono@example.org' }]) { const w = mundo(u); assert.equal((await w.pede(PED())).http, 403); assert.equal(w.foi.length, 0) }
  const w = mundo(DONO), a = await w.pede(PED({ gasto: 0.1 })); assert.deepEqual([a.http, a.conteudo, a.usd, Math.round(a.gasto * 1e4)], [200, '{"seen":"a boat"}', 0.0011, 1011]); assert.equal((await w.pede({ ...PED(), imagem: 'https://a.example/x.png' })).http, 400)
  // o teto: pela conta de quem chama, e pela deste servidor mesmo que quem chama diga zero
  assert.equal((await w.pede(PED({ gasto: 0.29 }))).http, 429); assert.equal(w.foi.length, 1); const caro = mundo(DONO, () => new Response(JSON.stringify(RESP({ usage: { cost: 0.29 } })), { status: 200 })); assert.equal((await caro.pede(PED())).http, 200); const parou = await caro.pede(PED()); assert.deepEqual([parou.http, parou.erro, caro.foi.length], [429, 'teto', 1])
  // uma por vez, e o que falhou solta a vaga
  let solta; const preso = mundo(DONO, () => new Promise((ok) => { solta = () => ok(new Response('nada', { status: 500 })) })), primeira = preso.pede(PED()); await new Promise((ok) => setTimeout(ok, 5)); assert.equal((await Promise.race([preso.pede(PED()), new Promise((ok) => setTimeout(() => ok({ http: 'esperou' }), 60))])).http, 409); solta(); const caiu = await primeira; assert.deepEqual([caiu.http, caiu.conteudo], [502, null]); const depois = preso.pede(PED()); await new Promise((ok) => setTimeout(ok, 5)); solta(); assert.equal((await depois).http, 502)
}
const PARTES = { L, P, R }
for (const [n, p] of Object.entries(PARTES)) { try { await p() } catch (e) { e.message = `[${n}] ${e.message}`; throw e } }
const muda = (parte, arq, de, para) => { const t = lf(arq); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return [parte, { [arq]: t.replace(de, () => para) }, de] }
const MUTANTES = [
  muda('P', LIB, ' ?? embutida(o.imagem)', ''), muda('P', LIB, "v.length > Math.ceil(EMBUTIDA_MAX_BYTES_2712 / 3) * 4 + 30", 'false'), muda('P', LIB, "&& m[2].startsWith(m[1] === 'jpeg' ? '/9j/' : 'iVBORw0KGgo')", ''), muda('P', LIB, 'm[2].length % 4 === 0 && ', ''), muda('P', LIB, '(jpeg|png);base64', '(jpeg|png|gif|svg\\+xml);base64'), muda('P', LIB, '={0,2})$/.exec(v)', '={0,2})/.exec(v)'),
  muda('L', LIB, "&& !c?.error && um?.finish_reason !== 'error'", ''), muda('L', LIB, "&& dito.trim() !== ''", ''), muda('L', LIB, 'numero(c?.usage?.cost) ??', ''), muda('L', LIB, '...(p.pensa ? { reasoning: { effort: p.pensa } } : {}),', ''), muda('L', LIB, 'deps.chave ?? process.env.FAL_KEY', 'process.env.OPENAI_API_KEY'), muda('L', LIB, 'detail: p.detalhe', "detail: 'high'"), muda('L', LIB, "if (!chave) return { ...nada, erro: 'sem_chave' }", ''), muda('L', LIB, "ctrl.signal.aborted ? 'prazo'", "false ? 'prazo'"),
  muda('P', LIB, "Object.prototype.hasOwnProperty.call(LEITORES_2712, v)", 'v in LEITORES_2712'), muda('P', LIB, "/^v\\d+[a-z]?\\.fal\\.media$/", '/^v\\d+[a-z]?\\.fal\\.media/'), muda('P', LIB, "u.protocol === 'https:' && ", ''), muda('P', LIB, '!u.port && ', ''), muda('P', LIB, '!u.username && ', ''), muda('P', LIB, "&& u.pathname.startsWith('/files/')", ''), muda('P', LIB, 'gasto === null || ', ''), muda('P', LIB, 'gasto + RESERVA_USD_2712 <=', 'gasto <='),
  muda('R', ROTA, '!user || !isConfirmedFounder(user)', '!user'), muda('R', ROTA, "if (estado.ocupada) return diz({ erro: 'ocupada' }, 409)", ''), muda('R', ROTA, 'cabeNoTeto2712(Math.max(pedido.gasto, estado.gasto))', 'cabeNoTeto2712(pedido.gasto)'), muda('R', ROTA, 'cabeNoTeto2712(Math.max(pedido.gasto, estado.gasto))', 'cabeNoTeto2712(estado.gasto)'), muda('R', ROTA, 'finally { estado.ocupada = false }', 'finally {}'), muda('R', ROTA, 'estado.gasto += r.usd', ''),
]
const vivos = []
for (const [parte, f, de] of MUTANTES) { let caiu = false; try { await PARTES[parte](f) } catch { caiu = true } if (!caiu) vivos.push(`${parte}: ${de.slice(0, 80)}`) }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: olho que enxerga, a sonda (${MUTANTES.length} contraprovas reprovadas)`)
