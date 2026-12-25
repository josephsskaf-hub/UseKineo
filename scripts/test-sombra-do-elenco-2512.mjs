// KINEO-SOMBRA-DO-ELENCO-2512 — a sombra mede e não mexe: o filme não espera, falha não vira nada, o teto do dia segura, e o texto do cliente não vai ao registro. Offline.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/sombraDoElenco2512.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 60000, globals: { setTimeout, clearTimeout, AbortController }, source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const PEDIDO = 'Mara, a tall woman with silver hair and a green raincoat, writes to Leo from the lighthouse.'
const FICHA_LEO = 'Leo, a boy about nine years old with short dark hair, wearing a blue jacket'
const FILME = { pedido: PEDIDO, pessoas: [{ nome: 'Leo', ficha: FICHA_LEO }, { nome: 'Mara', ficha: null }, { nome: ' leo ', ficha: null }], planos: ['Mara writes at a desk.', 'A letter addressed to Leo on the table.'], finais: ['Mara writes at a desk.', `Identity: ${FICHA_LEO}. A letter addressed to Leo on the table.`], lingua: 'en' }
const resposta = (corpo, onde, uso = { prompt_tokens: 1000, completion_tokens: 200 }) => { const n = JSON.parse(corpo.body).response_format.json_schema.name
  const c = n === 'trechos' ? { characters: [{ id: 1, quote: null, age: null, look: false, mixed: false }, { id: 2, quote: 'a tall woman with silver hair and a green raincoat', age: null, look: true, mixed: false }] } : { answers: onde.map((where, i) => ({ q: i + 1, where })) }
  return new Response(JSON.stringify({ usage: uso, choices: [{ message: { content: JSON.stringify(c) } }] }), { status: 200 }) }
async function prova(troca) {
  const M = carrega(troca)(MOD)
  const roda = async (filme, { gasto = 0, fetchImpl, modo, falhaAoGravar } = {}) => {
    const idas = [], gravados = [], desde = []
    const f = fetchImpl ?? (async (u, i) => { idas.push(JSON.parse(i.body)); return resposta(i, ['in_person', 'only_mentioned']) })
    const saiu = await M.rodarSombra2512(filme, { gastoDesde: async (d) => { desde.push(d); return gasto }, gravar: async (m) => { if (falhaAoGravar) throw new Error('banco'); gravados.push(m) }, fetchImpl: f, apiKey: 'teste', agora: Date.UTC(2026, 11, 26, 1) }, ...(modo ? [modo] : []))
    return { saiu, idas, gravados: JSON.parse(JSON.stringify(gravados)), desde }
  }
  const a = await roda(FILME)
  assert.equal(a.saiu, 'gravou'); assert.equal(a.idas.length, 2); assert.equal(a.gravados.length, 1)
  assert.ok(a.idas.every((x) => x.model === 'gpt-6-luna'), 'o modelo que fica depois de 14/01'); assert.deepEqual(a.desde, ['2026-12-25T03:00:00.000Z'], 'o dia de Brasília')
  const g = a.gravados[0]
  assert.equal(g.estado, 'lido'); assert.equal(g.previu, true); assert.deepEqual(g.motivos.sort(), ['aparencia_nao_chegou', 'em_cena_sem_ficha', 'ficha_em_quem_nao_esta'])
  assert.deepEqual(g.pessoas.map((p) => [p.nome, p.tem_ficha, p.trecho]), [['Leo', true, false], ['Mara', false, true]], 'a mesma pessoa duas vezes conta uma')
  assert.deepEqual(g.planos, [{ plano: 1, nome: 'Mara', onde: 'in_person', ficha_no_plano: false }, { plano: 2, nome: 'Leo', onde: 'only_mentioned', ficha_no_plano: true }])
  assert.ok(Math.abs(g.usd - 0.0004) < 1e-9, 'o custo é o uso que a API disse')
  const texto = JSON.stringify(g); for (const p of ['silver', 'raincoat', 'lighthouse', 'desk', 'letter', 'nine years', 'blue jacket']) assert.ok(!texto.includes(p), 'texto do cliente ou da ficha no registro: ' + p)
  // tudo certo no filme: não prevê nada; e pedido em outra língua não compara a aparência
  const certo = { ...FILME, pessoas: [{ nome: 'Leo', ficha: FICHA_LEO }, { nome: 'Mara', ficha: 'Mara, a tall woman with silver hair, wearing a green raincoat' }], finais: ['Identity: Mara, a tall woman with silver hair, wearing a green raincoat. Mara writes at a desk.', 'A letter addressed to Leo on the table.'] }
  assert.equal((await roda(certo)).gravados[0].previu, false); assert.equal((await roda({ ...FILME, lingua: 'es' })).gravados[0].pessoas[1].chegou, null)
  // ninguém para ler: um registro, nenhuma chamada
  const s = await roda({ ...FILME, pessoas: [{ nome: '  ', ficha: null }] }); assert.equal(s.saiu, 'sem_nomes'); assert.equal(s.idas.length, 0); assert.equal(s.gravados[0].usd, 0)
  // teto e desligado: nem chamada nem registro
  for (const x of [{ gasto: 0.198 }, { gasto: 0.2 }, { gasto: null }, { gasto: NaN }]) { const r = await roda(FILME, x); assert.equal(r.saiu, 'teto', JSON.stringify(x)); assert.equal(r.idas.length + r.gravados.length, 0) }
  assert.equal((await roda(FILME, { gasto: 0.19 })).saiu, 'gravou'); { const r = await roda(FILME, { modo: 'off' }); assert.equal(r.saiu, 'off'); assert.equal(r.idas.length + r.gravados.length, 0) }
  // falhas: uma tentativa por leitura, custo contado pelo máximo, e nunca lança
  let n = 0; const cai = await roda(FILME, { fetchImpl: async () => { n++; throw new Error('rede') } }); assert.equal(cai.saiu, 'gravou'); assert.equal(n, 2, 'sem segunda tentativa'); assert.equal(cai.gravados[0].estado, 'falhou'); assert.equal(cai.gravados[0].previu, false); assert.equal(cai.gravados[0].usd, M.SOMBRA_RESERVA_USD_2512)
  assert.equal((await roda(FILME, { falhaAoGravar: true })).saiu, 'erro'); assert.equal(M.SOMBRA_PRAZO_MS_2512 <= 6000, true); assert.equal(M.SOMBRA_TETO_DIA_USD_2512, 0.2)
}
await prova()
const contra = [
  [MOD, "if (modo !== 'public') return 'off'", ''], [MOD, "if (gasto === null || !(gasto + SOMBRA_RESERVA_USD_2512 <= SOMBRA_TETO_DIA_USD_2512)) return 'teto'", ''], [MOD, 'gasto === null || !(gasto + SOMBRA_RESERVA_USD_2512 <= SOMBRA_TETO_DIA_USD_2512)', '(gasto ?? 0) + SOMBRA_RESERVA_USD_2512 > SOMBRA_TETO_DIA_USD_2512'],
  [MOD, "opcoesDoModelo2512('substituto', medido)", "opcoesDoModelo2512('atual'), fetchImpl: medido"], [MOD, 'tentativasExtras: 0', 'tentativasExtras: 1, prazoTotalMs: 60000'], [MOD, 'recusa: l.recusa,', 'recusa: l.trecho,'], [MOD, '!vistos.has(k) &&', ''],
  [MOD, "if (p.onde !== 'in_person' && p.ficha_no_plano)", 'if (false)'], [MOD, 'c !== null && c < 0.5', 'false'], [MOD, 'l.trecho && ingles', 'l.trecho'], [MOD, 'usd + semUso * (SOMBRA_RESERVA_USD_2512 / 2)', 'usd'], [MOD, 'agora - 3 * 3600_000', 'agora'], [MOD, "} catch { return 'erro' }", "} catch (e) { throw e }"],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 90)) }
// a rota: por waitUntil, nunca com await, e o resultado não volta para o filme
const rota = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'), i = rota.indexOf('// KINEO-SOMBRA-DO-ELENCO-2512 — as duas leituras'), j = rota.indexOf('return publishCinematicResponse(response, falRequestIds, usedModels)')
assert.ok(i > 0 && j > i && j - i < 3000, 'a sombra fica logo antes da publicação'); const bloco = rota.slice(i, j)
assert.ok(bloco.includes("depoisDaResposta('sombra do elenco', () => rodarSombra2512(") && !/await (?:depoisDaResposta|rodarSombra2512)/.test(bloco), 'nunca espera'); assert.ok(!/\b(?:response|classicScenePrompts|scenes|elencoDoAjuste)(?:\.\w+|\[[^\]]*\])?\s*=[^=>]/.test(bloco) && bloco.includes('finais: [...classicScenePrompts]'), 'não escreve em nada do filme')
assert.ok(bloco.includes('body.dry_run !== true') && bloco.includes('try {') && bloco.includes('catch')); assert.equal(rota.split('rodarSombra2512(').length, 2, 'um lugar só')
console.log(`ok: sombra do elenco (${contra.length}/${contra.length} contraprovas reprovadas)`)
