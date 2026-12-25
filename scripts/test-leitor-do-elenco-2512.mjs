// KINEO-LEITOR-DO-ELENCO-2512 — o modelo aponta, o código confere: só passa o trecho que está escrito no pedido e é só daquela pessoa. Rede falsa; histórias inventadas. Nenhum filme usa isto ainda.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/leitorDoElenco2512.ts'
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 60000, globals: { setTimeout, clearTimeout, AbortController }, source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== MOD) return t
  assert.equal(t.split(troca[0]).length, 2, 'contraprova sem alvo único: ' + troca[0].slice(0, 80))
  return t.replace(troca[0], () => troca[1])
} })
const responde = (obj, visto = []) => async (_u, init) => { visto.push(JSON.parse(init.body)); return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: typeof obj === 'string' ? obj : JSON.stringify(obj) } }] }) } }
const c = (id, quote, age = null, mixed = false, look = true) => ({ id, quote, age, look, mixed })
// [pedido, nomes, o que o modelo respondeu, trechos aceitos, recusas, idades]
const CASOS = {
  'descrição simples': ['Wren, a lonely 9-year-old girl with a red coat, finds a map.', ['Wren'], [c(1, 'a lonely 9-year-old girl with a red coat', '9-year-old')], ['a lonely 9-year-old girl with a red coat'], [null], [9]],
  'lista numerada não é idade': ['1. Leo, 2. Mara, 3. Taro walk into the harbor.', ['Leo', 'Mara', 'Taro'], [c(1, null, '2'), c(2, null, '3'), c(3, null)], [null, null, null], ['sem_trecho', 'sem_trecho', 'sem_trecho'], [null, null, null]],
  'número entre parênteses não é idade': ['Scene 1: Leo (2) enters the dark hallway.', ['Leo'], [c(1, 'Leo (2)', '(2)')], [null], ['so_o_nome'], [null]],
  'idade absurda': ['Leo, 250 years old, stands by the gate.', ['Leo'], [c(1, null, '250 years old')], [null], ['sem_trecho'], [null]],
  'idade inventada pelo modelo': ['Leo stands by the gate.', ['Leo'], [c(1, null, '10-year-old')], [null], ['sem_trecho'], [null]],
  'o vestido é da moça': ['A tall man named Omar with a girl in red dress walks by.', ['Omar'], [c(1, 'A tall man named Omar with a girl in red dress')], [null], ['outro_ser'], [null]],
  'a coleira é do cachorro': ['A quiet boy named Leo with a dog wearing leather collar runs.', ['Leo'], [c(1, 'A quiet boy named Leo with a dog wearing leather collar')], [null], ['outro_ser'], [null]],
  'o modelo parou antes da moça': ['A tall man named Omar with a girl in red dress walks by.', ['Omar'], [c(1, 'A tall man named Omar')], ['A tall man named Omar'], [null], [null]],
  'misturado, dito pelo modelo': ['Ivo, old and thin, like the grey heron.', ['Ivo'], [c(1, 'old and thin, like the grey heron', null, true)], [null], ['misturado'], [null]],
  'a careca e a idade são do avô': ["Ben's 90-year-old grandpa, thin and bald, waves.", ['Ben'], [c(1, "Ben's 90-year-old grandpa, thin and bald", '90-year-old')], [null], ['e_de_parente'], [null]],
  'a idade do avô, sem trecho': ["Ben's 90-year-old grandpa waves.", ['Ben'], [c(1, null, '90-year-old')], [null], ['sem_trecho'], [null]],
  'em português': ['O avô do Beto, magro e careca, acena.', ['Beto'], [c(1, 'O avô do Beto, magro e careca')], [null], ['e_de_parente'], [null]],
  'poder não é aparência': ['NOVA: Electricity control.', ['Nova'], [c(1, 'Electricity control', null, false, false)], [null], ['nao_e_aparencia'], [null]],
  'o nome com s no fim': ['Iris, a tall girl with green eyes, runs.', ['Iris'], [c(1, 'a tall girl with green eyes')], ['a tall girl with green eyes'], [null], [null]],
  'traduzido não vale': ['Um menino de 9 anos chamado Beto acha um mapa.', ['Beto'], [c(1, 'a 9-year-old boy', '9-year-old')], [null], ['nao_esta_escrito'], [null]],
  'português': ['Um menino de 9 anos chamado Beto acha um mapa.', ['Beto'], [c(1, 'Um menino de 9 anos', '9 anos')], ['Um menino de 9 anos'], [null], [9]],
  'por extenso em espanhol': ['Una niña llamada Inés, de ocho años, abre la puerta.', ['Inés'], [c(1, 'Una niña llamada Inés, de ocho años', 'ocho años')], ['Una niña llamada Inés, de ocho años'], [null], [8]],
  'nome de outra pessoa no trecho': ['Lena, taller than Sam, runs.', ['Lena', 'Sam'], [c(1, 'taller than Sam'), c(2, null)], [null, null], ['nome_de_outro', 'sem_trecho'], [null, null]],
  'o mesmo trecho para dois': ['Two brothers with red hair, Ed and Al.', ['Ed', 'Al'], [c(1, 'brothers with red hair'), c(2, 'brothers with red hair')], ['brothers with red hair', null], [null, 'repetido'], [null, null]],
  'trecho longo demais': ['Kai, ' + 'silver hair, '.repeat(30) + 'waits.', ['Kai'], [c(1, 'silver hair, '.repeat(30).trim())], [null], ['longo'], [null]],
  'idade do trecho e idade dita discordam': ['Ana, a 9-year-old girl. Later, a 40 years old Ana returns.', ['Ana'], [c(1, 'a 9-year-old girl', '40 years old')], ['a 9-year-old girl'], [null], [null]],
}
async function prova(troca) {
  const L = carrega(troca)(MOD)
  for (const [caso, [pedido, nomes, resposta, trechos, recusas, idades]] of Object.entries(CASOS)) {
    const visto = [], r = await L.lerTrechos2512(pedido, nomes, { apiKey: 'x', fetchImpl: responde({ characters: resposta }, visto) }); assert.ok(r.lidos, caso)
    assert.deepEqual([...r.lidos].map((x) => x.trecho), trechos, caso); assert.deepEqual([...r.lidos].map((x) => x.recusa), recusas, caso); assert.deepEqual([...r.lidos].map((x) => x.idade), idades, caso)
    for (const x of r.lidos) if (x.trecho) assert.equal(pedido.replace(/\s+/g, ' ').slice(x.inicio, x.inicio + x.trecho.length), x.trecho)
    assert.equal(visto[0].model, 'gpt-4.1-mini'); assert.equal(visto[0].temperature, 0)
  }
  // B: só se pergunta por quem está escrito, e a resposta tem de fechar com as perguntas
  const planos = ["Close-up of Marta's empty chair.", 'Omar hugs Marta.', 'The river at dawn.'], visto = []
  const b = await L.lerOnde2512(planos, ['Marta', 'Omar'], { apiKey: 'x', fetchImpl: responde({ answers: [{ q: 2, where: 'in_person' }, { q: 1, where: 'only_mentioned' }, { q: 3, where: 'in_person' }] }, visto) })
  assert.deepEqual(JSON.parse(JSON.stringify(b.perguntas)), [{ plano: 0, nome: 'Marta' }, { plano: 1, nome: 'Marta' }, { plano: 1, nome: 'Omar' }]); assert.deepEqual([...b.onde], ['only_mentioned', 'in_person', 'in_person'])
  assert.match(visto[0].messages[1].content, /3\. In shot 2, where is Omar\?/)
  // falha de qualquer tipo = null, nunca exceção
  const cai = [async () => { throw new Error('rede') }, async () => ({ ok: false, status: 500, json: async () => ({}) }), responde('isto não é json'), responde({}), responde({ answers: [], characters: [{ id: 9, quote: null, age: null, mixed: false }] })]
  for (const fetchImpl of cai) { assert.equal((await L.lerTrechos2512('Leo runs.', ['Leo'], { apiKey: 'x', fetchImpl, tentativasExtras: 0 })).lidos, null); assert.equal((await L.lerOnde2512(['Leo runs.'], ['Leo'], { apiKey: 'x', fetchImpl, tentativasExtras: 0 })).onde, null) }
  for (const ruim of [[{ q: 1, where: 'in_person' }], [{ q: 1, where: 'x' }, { q: 2, where: 'in_person' }], [{ q: 1, where: 'in_person' }, { q: 1, where: 'in_person' }]]) assert.equal(L.conferirOnde2512({ answers: ruim }, 2), null)
  assert.equal((await L.lerOnde2512(['The river.'], ['Leo'], { apiKey: 'x', fetchImpl: () => assert.fail('chamou à toa') })).erro, 'vazio')
  // o substituto recebe o pedido na forma dele, com o mesmo texto
  { const v = [], o = L.opcoesDoModelo2512('substituto', responde({ characters: [c(1, 'old man')] }, v)); assert.equal((await L.lerTrechos2512('Leo, old man.', ['Leo'], { apiKey: 'x', ...o })).lidos[0].trecho, 'old man'); assert.equal(v[0].model, 'gpt-6-luna'); assert.equal(v[0].max_tokens, undefined); assert.equal(v[0].messages.length, 2); assert.equal(Object.keys(L.opcoesDoModelo2512('atual')).length, 0) }
  assert.equal(L.lerPedidoDaSonda2512({ tipo: 'trecho', pedido: 'a', nomes: ['Leo'], modelo: 'gpt-4o' }), null); assert.equal(L.lerPedidoDaSonda2512({ tipo: 'trecho', pedido: 'a', nomes: ['Leo'], modelo: 'substituto' }).qual, 'substituto')
  // a entrada da sonda
  assert.equal(L.lerPedidoDaSonda2512({ tipo: 'trecho', pedido: 'a', nomes: ['Leo'] }).tipo, 'trecho'); assert.equal(L.lerPedidoDaSonda2512({ tipo: 'onde', planos: ['a'], nomes: ['Leo'] }).tipo, 'onde')
  for (const x of [null, {}, { tipo: 'trecho', nomes: ['Leo'] }, { tipo: 'onde', planos: [], nomes: ['Leo'] }, { tipo: 'trecho', pedido: 'a'.repeat(4001), nomes: ['Leo'] }, { tipo: 'trecho', pedido: 'a', nomes: ['Leo', 'leo'] }, { tipo: 'outro', pedido: 'a', nomes: ['Leo'] }]) assert.equal(L.lerPedidoDaSonda2512(x), null)
}
await prova()
const contra = [
  ["inicio < 0 ? 'nao_esta_escrito'", "false ? 'nao_esta_escrito'"], ["OUTRO_SER.test(t) ? 'outro_ser'", "false ? 'outro_ser'"], ["x.mixed !== false ? 'misturado'", "false ? 'misturado'"],
  ["x.look !== true ? 'nao_e_aparencia'", "false ? 'nao_e_aparencia'"], ["deParente(t) ? 'e_de_parente'", "false ? 'e_de_parente'"], [' && !deParente(limpa(x.age))', ''],
  ["outros.some((n) => temPalavra(t, n)) ? 'nome_de_outro'", "false ? 'nome_de_outro'"], ["usados.some((u) => u.includes(t) || t.includes(u)) ? 'repetido'", "false ? 'repetido'"], ["letras(t) > TRECHO_MAX ? 'longo'", "false ? 'longo'"], ["(proprio.match(/\\p{L}/gu) ?? []).length < 3 ? 'so_o_nome'", "false ? 'so_o_nome'"],
  ['n >= 1 && n <= 110 ? n : null', 'n'], ['texto.includes(limpa(x.age)) && !deParente', 'true && !deParente'], ['idade !== null && noTrecho !== null && idade !== noTrecho ? null : ', ''],
  ['lista.length !== total) return null', 'false) return null'], ["out[x.q - 1] || !ONDES", '!ONDES'], [".filter((n) => limpa(n) && temPalavra(p, limpa(n), 'u'))", ''],
]
for (const t of contra) { let passou = true; try { await prova(t) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + t[0].slice(0, 80)) }
// nenhum filme lê isto, e a sonda confere a conta antes de ler o corpo
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'); assert.doesNotMatch(rota, /leitorDoElenco2512|pessoaEmCena2512/)
const sonda = fs.readFileSync('app/api/admin/sonda-elenco/route.ts', 'utf8'); assert.ok(sonda.indexOf('contaDaCasaExata(user.email)') > 0 && sonda.indexOf('contaDaCasaExata(user.email)') < sonda.indexOf('req.json()')); assert.doesNotMatch(sonda, /console\.|\.insert\(|\.update\(|writeServerEvent/)
console.log(`ok: leitor do elenco (${Object.keys(CASOS).length} casos, ${contra.length}/${contra.length} contraprovas reprovadas; nenhum filme usa)`)
