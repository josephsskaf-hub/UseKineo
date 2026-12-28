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
let numero = 0
async function prova(troca) {
  const M = carrega(troca)(MOD)
  // um banco de mentira: guarda o que foi gravado e devolve ao somar, como a tabela de eventos
  const roda = async (filme, { gasto = 0, banco = [], fetchImpl, modo = 'public', falhaAoGravar, naoGrava = () => false, soNome = false, duvidoso = false, semLista = false, id = 'f1' } = {}) => {
    const idas = [], gravados = [], desde = []
    if (gasto) banco.push({ filme: 'antes', estado: 'lido', usd: gasto })
    const f = fetchImpl ?? (async (u, i) => { idas.push(JSON.parse(i.body)); return resposta(i, ['in_person', 'only_mentioned']) })
    const saiu = await M.rodarSombra2512(filme, { linhasDesde: async (d) => { desde.push(d); return semLista ? null : [...banco] }, gravar: async (m) => { if (falhaAoGravar) throw new Error('banco'); if (naoGrava(m)) return false; if (m.estado === 'reserva') assert.equal(idas.length, 0, 'reserva antes de chamar'); if (!soNome) banco.push({ filme: id, estado: m.estado, usd: m.usd, reserva: m.reserva }); gravados.push(m); return !duvidoso }, novoId: () => 'r' + (++numero), fetchImpl: f, apiKey: 'teste', agora: Date.UTC(2026, 11, 26, 1) }, ...(modo ? [modo] : []))
    const tudo = JSON.parse(JSON.stringify(gravados)); return { saiu, idas, tudo, gravados: tudo.filter((m) => m.estado !== 'reserva'), desde, banco }
  }
  // KINEO-SOMBRA-DESLIGADA-2712 — a chave da produção está em 'off': sem dizer o modo, não chama, não lê o banco e não grava. As provas abaixo ligam à mão.
  assert.equal(M.SOMBRA_DO_ELENCO_2512, 'off'); { const r = await roda(FILME, { modo: null }); assert.equal(r.saiu, 'off'); assert.equal(r.idas.length + r.tudo.length + r.desde.length, 0) }
  const a = await roda(FILME)
  assert.equal(a.saiu, 'gravou'); assert.equal(a.idas.length, 2); assert.equal(a.gravados.length, 1)
  assert.ok(a.idas.every((x) => x.model === 'gpt-6-luna'), 'o modelo que fica depois de 14/01'); assert.deepEqual([...new Set(a.desde)], ['2026-12-25T03:00:00.000Z'], 'o dia de Brasília'); assert.deepEqual(a.tudo.map((m) => m.estado), ['reserva', 'lido'])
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
  for (const x of [{ gasto: 0.198 }, { gasto: 0.2 }, { semLista: true }]) { const r = await roda(FILME, x); assert.equal(r.saiu, 'teto', JSON.stringify(x)); assert.equal(r.idas.length + r.tudo.length, 0) }
  assert.equal((await roda(FILME, { gasto: 0.19 })).saiu, 'gravou'); { const r = await roda(FILME, { modo: 'off' }); assert.equal(r.saiu, 'off'); assert.equal(r.idas.length + r.gravados.length, 0) }
  // o caso do GPT: US$ 0,197 contados e a gravação falha. A reserva que não grava = nenhuma chamada; o resultado que não grava = a reserva segura o próximo filme
  { const r = await roda(FILME, { gasto: 0.197, naoGrava: () => true }); assert.equal(r.saiu, 'sem_reserva'); assert.equal(r.idas.length, 0) }
  { const banco = [], r = await roda(FILME, { gasto: 0.197, banco, naoGrava: (m) => m.estado !== 'reserva' }); assert.equal(r.saiu, 'sem_registro'); assert.equal(r.idas.length, 2); const s = await roda(FILME, { banco, id: 'f2' }); assert.equal(s.saiu, 'teto'); assert.equal(s.idas.length, 0) }
  // a segunda volta do GPT: o gravador diz que gravou, mas só gravou o nome do evento (sem estado nem valor): a reserva não volta do banco, e ninguém lê
  { const r = await roda(FILME, { gasto: 0.197, soNome: true }); assert.equal(r.saiu, 'sem_reserva'); assert.equal(r.idas.length, 0) }
  // gravou, mas não confirmou: também não lê
  { const r = await roda(FILME, { duvidoso: true }); assert.equal(r.saiu, 'sem_reserva'); assert.equal(r.idas.length, 0) }
  // uso sem o tamanho da resposta: conta o máximo
  { const r = await roda(FILME, { fetchImpl: async (u, i) => resposta(i, ['in_person', 'only_mentioned'], { prompt_tokens: 1000 }) }); assert.equal(r.gravados[0].usd, M.SOMBRA_RESERVA_USD_2512) }
  // o caso misto do GPT: uma chamada diz o uso, a outra só a entrada. Nunca menos que a reserva, nem menos que o que já se sabe
  for (const [entrada, espera] of [[16000, 0.003], [40000, 0.0042]]) { let n = 0; const r = await roda(FILME, { fetchImpl: async (u, i) => resposta(i, ['in_person', 'only_mentioned'], n++ ? { prompt_tokens: entrada } : { prompt_tokens: 1000, completion_tokens: 200 }) }); assert.ok(Math.abs(r.gravados[0].usd - espera) < 1e-9, entrada + ' ' + r.gravados[0].usd) }
  // só a saída é conhecida: soma também (24.000 + 900 numa, 700 de saída na outra = US$ 0,0032)
  { let n = 0; const r = await roda(FILME, { fetchImpl: async (u, i) => resposta(i, ['in_person', 'only_mentioned'], n++ ? { completion_tokens: 700 } : { prompt_tokens: 24000, completion_tokens: 900 }) }); assert.ok(Math.abs(r.gravados[0].usd - 0.0032) < 1e-9, 'só saída ' + r.gravados[0].usd) }
  // dez filmes no mesmo segundo, com espaço para dois: nunca passa do teto
  { const banco = [{ filme: 'antes', estado: 'lido', usd: 0.194 }], rs = await Promise.all(Array.from({ length: 10 }, (_, i) => roda(FILME, { banco, id: 'j' + i }))); assert.ok(rs.filter((r) => r.idas.length > 0).length <= 2, 'passou do teto'); assert.ok(M.somaDoDia2512(banco) <= 0.2 + 1e-9) }
  assert.equal(M.somaDoDia2512([{ filme: 'a', estado: 'reserva', usd: 0.003 }, { filme: 'a', estado: 'lido', usd: 0.0004 }, { filme: 'b', estado: 'reserva', usd: 0.003 }, { filme: 'c', estado: 'teto', usd: 0 }]).toFixed(4), '0.0034'); assert.equal(M.somaDoDia2512([{ filme: 'a', estado: 'lido', usd: 'x' }]), 0.003, 'custo ilegível conta o máximo')
  // falhas: uma tentativa por leitura, custo contado pelo máximo, e nunca lança
  let n = 0; const cai = await roda(FILME, { fetchImpl: async () => { n++; throw new Error('rede') } }); assert.equal(cai.saiu, 'gravou'); assert.equal(n, 2, 'sem segunda tentativa'); assert.equal(cai.gravados[0].estado, 'falhou'); assert.equal(cai.gravados[0].previu, false); assert.equal(cai.gravados[0].usd, M.SOMBRA_RESERVA_USD_2512)
  assert.equal((await roda(FILME, { falhaAoGravar: true })).saiu, 'erro'); assert.equal(M.SOMBRA_PRAZO_MS_2512 <= 6000, true); assert.equal(M.SOMBRA_TETO_DIA_USD_2512, 0.2)
}
await prova()
const contra = [
  [MOD, "SOMBRA_DO_ELENCO_2512: ModoSombra2512 = 'off'", "SOMBRA_DO_ELENCO_2512: ModoSombra2512 = 'public'"], [MOD, 'modo: ModoSombra2512 = SOMBRA_DO_ELENCO_2512', "modo: ModoSombra2512 = 'public'"],
  [MOD, "if (modo !== 'public') return 'off'", ''], [MOD, "if (!cabe(await portas.linhasDesde(desde), SOMBRA_RESERVA_USD_2512)) return 'teto'", ''], [MOD, 'l !== null && somaDoDia2512(l)', 'somaDoDia2512(l ?? [])'], [MOD, 'if (!cabe(depois, 0))', 'if (false)'], [MOD, 'if (!depois?.some(', 'if (false && !depois?.some('], [MOD, 'entrada !== null && saida !== null', 'entrada !== null'], [MOD, '(saida ?? 0) * PRECO.saida', '(entrada === null ? 0 : saida ?? 0) * PRECO.saida'], [MOD, "!== true) return 'sem_reserva'", "=== 'nunca') return 'sem_reserva'"], [MOD, "gravou === true ? 'gravou' : 'sem_registro'", "'gravou'"], [MOD, 'Math.max(0, f.reservas - f.fechados) * SOMBRA_RESERVA_USD_2512', '0'],
  [MOD, "opcoesDoModelo2512('substituto', medido)", "opcoesDoModelo2512('atual'), fetchImpl: medido"], [MOD, 'tentativasExtras: 0', 'tentativasExtras: 1, prazoTotalMs: 60000'], [MOD, 'recusa: l.recusa,', 'recusa: l.trecho,'], [MOD, '!vistos.has(k) &&', ''],
  [MOD, "if (p.onde !== 'in_person' && p.ficha_no_plano)", 'if (false)'], [MOD, 'c !== null && c < 0.5', 'false'], [MOD, 'l.trecho && ingles', 'l.trecho'], [MOD, 'semUso ? Math.max(SOMBRA_RESERVA_USD_2512, usd) : usd', 'usd'], [MOD, 'Math.max(SOMBRA_RESERVA_USD_2512, usd)', 'SOMBRA_RESERVA_USD_2512'], [MOD, '(entrada ?? 0) * PRECO.entrada', '(saida === null ? 0 : entrada ?? 0) * PRECO.entrada'], [MOD, 'agora - 3 * 3600_000', 'agora'], [MOD, "} catch { return 'erro' }", "} catch (e) { throw e }"],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 90)) }
// a rota: por waitUntil, nunca com await, e o resultado não volta para o filme
const rota = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'), i = rota.indexOf('// KINEO-SOMBRA-DO-ELENCO-2512 — as duas leituras'), j = rota.indexOf('return publishCinematicResponse(response, falRequestIds, usedModels)')
assert.ok(i > 0 && j > i && j - i < 3400, 'a sombra fica logo antes da publicação'); const bloco = rota.slice(i, j)
assert.ok(bloco.includes("depoisDaResposta('sombra do elenco', () => rodarSombra2512(") && !/await (?:depoisDaResposta|rodarSombra2512)/.test(bloco), 'nunca espera'); assert.ok(!/\b(?:response|classicScenePrompts|scenes|elencoDoAjuste)(?:\.\w+|\[[^\]]*\])?\s*=[^=>]/.test(bloco) && bloco.includes('finais: [...classicScenePrompts]'), 'não escreve em nada do filme')
assert.ok(bloco.includes("if (SOMBRA_DO_ELENCO_2512 === 'public' &&"), 'desligada, a rota nem começa'); assert.ok(bloco.includes('reserva:metadata->>reserva')); assert.ok(bloco.includes("{ count: 'exact' }") && bloco.includes('r.count > r.data.length ? null'), 'lista cortada = não lê'); assert.ok(bloco.includes('body.dry_run !== true') && bloco.includes('try {') && bloco.includes('catch')); assert.equal(rota.split('rodarSombra2512(').length, 2, 'um lugar só')
console.log(`ok: sombra do elenco (${contra.length}/${contra.length} contraprovas reprovadas)`)
