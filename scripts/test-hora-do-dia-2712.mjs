// KINEO-HORA-DO-DIA-2712 — guardião offline: a hora do dia da história vai escrita em cada bloco do filme longo. Só o que está nas palavras da pessoa vale; o que não confere não entra; sem leitura, o pedido é
// o de antes, letra por letra. Histórias nossas, sem rede e sem gasto.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/horaDoDia2712.ts', BLOCO = 'lib/cinematic/omniMultiBloco0612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', SONDA = 'app/api/admin/sonda-elenco/route.ts'
const lf = (t) => t.replace(/\r\n/g, '\n'), puro = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)))
const troca = (t, m) => { assert.equal(t.split(m.de).length, 2, 'alvo único: ' + m.de); return t.replace(m.de, () => m.para) }
const carrega = (alvo, m) => createOfflineLoader({ globals: { setTimeout, clearTimeout, AbortController }, source: (rel, t) => (m && rel === m.rel ? troca(lf(t), m) : lf(t)) })(alvo)
const texto = (rel, m) => { const t = lf(fs.readFileSync(rel, 'utf8')); return m && m.rel === rel ? troca(t, m) : t }
const leitura = (changes, extra = {}) => ({ opening: null, request_time: null, request_quote: null, changes: changes.map(([line, time, quote]) => ({ line, time, quote })), no_sky: [], ...extra })
const LEAO = ['Una noche, el pequeño león Nino vio caer una luz entre los árboles.', 'Se acercó despacio. Era una luciérnaga gigante con un ala rota.', 'Nino la subió a su melena y cruzó el río saltando de piedra en piedra.', 'En lo alto de la colina, la luciérnaga abrió el ala. Voló en círculos sobre su cabeza.', 'Cuando salió el sol, Nino volvió a casa con una chispa dorada en la nariz.']
const SEM = ['A baker opens the shop and finds the door already unlocked.', 'There is a loaf on the counter that she did not bake.', 'Inside the crumb there is a small key.', 'The key opens the cupboard at the back.']
const horas = (x) => x?.map((c) => c.map((f) => f.hora + (f.dita ? '' : '?') + (f.semCeu ? '-' : '')).join(' ')).join(' | ')

function provar(m) {
  const H = carrega(MOD, m), le = (falas, r, extra = {}) => H.conferirHoras2712(r, { falas, ...extra })
  // A — só vale a palavra que está na frase, na frase certa
  assert.equal(horas(le(LEAO, leitura([[1, 'night', 'Una noche'], [7, 'dawn', 'Cuando salió el sol']], { opening: 'night' }))), 'night | night night | night | night night | dawn', 'a última hora dita vale até a próxima')
  assert.equal(horas(le(LEAO, leitura([[1, 'night', 'UNA NOCHE,'], [4, 'sunset', 'la luz del atardecer']], { opening: 'night' }))), 'night | night night | night | night night | night', 'palavra que não está na frase não muda nada')
  assert.equal(horas(le(LEAO, leitura([[2, 'night', 'Una noche']]))), undefined, 'frase errada: leitura torta'); assert.equal(le(LEAO, leitura([[1, 'night', 'noch']])), null, 'pedaço de palavra não é palavra'); assert.equal(le(LEAO, leitura([[1, 'late', 'Una noche']])), null); assert.equal(le(LEAO, leitura([[99, 'night', 'Una noche']])), null)
  for (const torto of [null, {}, { changes: 'x', no_sky: [] }, { changes: [], no_sky: null }]) assert.equal(le(LEAO, torto), null)
  // B — antes da primeira hora dita: a da abertura; sem abertura, a mesma da primeira
  assert.equal(horas(le(['The fire burns.', 'Marcos digs.', 'Hours later, the sun rises.'], leitura([[3, 'dawn', 'the sun rises']], { opening: 'night' }))), 'night | night | dawn'); assert.equal(horas(le(['The fire burns.', 'It is midnight.'], leitura([[2, 'night', 'midnight']]))), 'night | night')
  // C — história que não diz: uma só para o filme inteiro
  assert.equal(horas(le(SEM, leitura([]))), 'day? | day? | day? | day?', 'na dúvida, luz do dia'); assert.equal(horas(le(SEM, leitura([], { opening: 'night' }))), 'day? | day? | day? | day?', 'abertura sem palavra que a prove não vale')
  assert.equal(horas(le(SEM, leitura([]), { planos: ['The shop at dusk.', 'A loaf at dusk, soft light.', 'A key.', 'A cupboard in daylight.'] })), 'dusk? | dusk? | dusk? | dusk?', 'a da maioria dos planos'); assert.equal(horas(le(SEM, leitura([]), { planos: ['The shop at dusk.', 'A loaf.', 'A key.', 'A cupboard.'] })), 'day? | day? | day? | day?', 'um plano sozinho não decide')
  assert.equal(H.horaDoFilme2712(['At night, a road.', 'A room at night.', 'A field in daylight.', 'A sunny yard.']), 'day', 'empate: luz do dia')
  // D — o pedido inteiro numa hora só; item de lista sem hora volta à do filme
  const pedido = 'A horror short. Everything happens at night in a hotel.'
  assert.equal(horas(le(SEM, leitura([], { request_time: 'night', request_quote: 'Everything happens at night' }), { pedido })), 'night | night | night | night'); assert.equal(horas(le(SEM, leitura([], { request_time: 'night', request_quote: 'set at midnight' }), { pedido })), 'day? | day? | day? | day?', 'pedido que não diz isso')
  assert.equal(horas(le(['One. A lamp that lights itself at night.', 'Two. A bridge.', 'Three. A field.'], leitura([[1, 'night', 'at night'], [2, 'reset', 'Two']], { opening: 'night' }))), 'night | day? | day?')
  // E — sem céu; frase vazia; fala em outra escrita; abreviação
  assert.equal(horas(le(SEM, leitura([], { no_sky: [3, 77, 'x'] }))), 'day? | day? | day?- | day?'); assert.equal(horas(le(['It is midnight.', '', 'He waits.'], leitura([[1, 'night', 'midnight']]))), 'night | night | night')
  assert.equal(H.frasesDaFala2712('Mrs. Hale waits. The bus is late!').length, 2); assert.equal(H.frasesDaFala2712('夕焼けの海。船が一隻。').length, 2); assert.equal(H.frasesDaFala2712('दोपहर है। गाँव सोता है।').length, 2)
  assert.equal(horas(le(['夕焼けの海に船が一隻。誰もいない。'], leitura([[1, 'sunset', '夕焼け']]))), 'sunset sunset', 'escrita sem espaço'); assert.deepEqual(puro(H.frasesDaFala2712('One. A lighthouse waits. Midnight. A bell rings. Nothing.')), ['One. A lighthouse waits.', 'Midnight. A bell rings.', 'Nothing.'])
  // F — o trecho do cabeçalho
  const f = (hora, dita = true, semCeu = false) => ({ texto: 'x', hora, dita, semCeu }), frase = (l, parte = 1, antes = null) => H.fraseDaHora2712(l, parte, antes)
  assert.equal(frase([f('night'), f('night')], 2, f('night')), 'TIME OF DAY: NIGHT in every shot: dark night sky, no daylight, the same night as the end of Part 1.')
  assert.equal(frase([f('night'), f('night')]), 'TIME OF DAY: NIGHT in every shot: dark night sky, no daylight.'); assert.equal(frase([f('night')], 2, f('sunset')), 'TIME OF DAY: NIGHT in every shot: dark night sky, no daylight.')
  assert.equal(frase([f('night'), f('night'), f('dawn')], 2, f('night')), 'TIME OF DAY: NIGHT in shots 1 and 2: dark night sky, no daylight, the same night as the end of Part 1. Then DAWN in shot 3: first pale light, the sun barely up.')
  assert.equal(frase([f('day', false), f('day', false)], 3, f('day', false)), 'TIME OF DAY: DAYTIME in every shot unless the shot names another time: plain daylight, the same daylight as the end of Part 2.')
  assert.equal(frase([f('night'), f('night', true, true), f('night')]), 'TIME OF DAY: NIGHT in shots 1 and 3: dark night sky, no daylight.'); assert.equal(frase([f('day', false, true)]), ''); assert.equal(frase([null, null]), ''); assert.equal(frase([]), '')
  // G — o plano leva a hora da frase que ele mostra
  const cena = [f('night'), f('dawn')].map((x, i) => ({ ...x, texto: ['He waits by the door.', 'The sun comes up.'][i] })); assert.equal(H.horaDoPedaco2712(cena, 'The sun comes up.').hora, 'dawn'); assert.equal(H.horaDoPedaco2712(cena, 'He waits by the door. The sun comes up.').hora, 'night', 'plano que junta as duas abre na primeira'); assert.equal(H.horaDoPedaco2712(cena, 'outra coisa').hora, 'night'); assert.equal(H.horaDoPedaco2712([], 'x'), null)
  // H — o filme em blocos de verdade: cada bloco leva a sua; sem leitura, o mesmo pedido de antes
  const B = carrega(BLOCO, m), lidas = H.conferirHoras2712(leitura([[1, 'night', 'Una noche'], [7, 'dawn', 'Cuando salió el sol']], { opening: 'night' }), { falas: LEAO }), filme = (h) => B.montarBlocosOmni0612({ modo: 'public', casaExata: true, guias0812: true, manualShots: false, segundosAlvo: 45, aspecto: '9:16', estiloVisual: 'stylized 3D animated film look', cenas: LEAO.map((voiceover, i) => ({ prompt: `3D animated film. Scene ${i + 1} of the story, seen from the side. Mouth closed, no speaking.`, voiceover, ...(h ? { horaDasFrases: h[i] } : {}) })), narracaoCompleta: LEAO.join(' ') })
  const com = filme(lidas), sem = filme(null), cab = (x) => x.blocos.map((b) => /TIME OF DAY: .*?\.(?= [A-Z]{4,}|\n| Follow| No | On | Keep| Every)/.exec(b.input.prompt.split('\n')[0] + '\n')?.[0] ?? '')
  assert.equal(sem.blocos.length, 3); assert.ok(sem.blocos.every((b) => !b.input.prompt.includes('TIME OF DAY'))); assert.ok(com.blocos.every((b) => b.input.prompt.split('\n')[0].includes('TIME OF DAY: ')), 'no cabeçalho de todos')
  assert.ok(com.blocos[0].input.prompt.includes('TIME OF DAY: NIGHT in every shot: dark night sky, no daylight.')); assert.ok(com.blocos[1].input.prompt.includes('the same night as the end of Part 1.')); assert.ok(/Then DAWN in shot \d|TIME OF DAY: DAWN/.test(com.blocos[2].input.prompt), cab(com)[2])
  const limpo = (p) => p.replace(/ TIME OF DAY: .*?(?:Part \d|daylight|barely up)\.(?! Then)/, ''); com.blocos.forEach((b, i) => assert.equal(limpo(b.input.prompt), sem.blocos[i].input.prompt.replace('visual style, lighting, color grade', 'visual style, color grade'), 'só entrou o trecho da hora')); assert.ok(sem.blocos[1].input.prompt.includes('visual style, lighting, color grade') && com.blocos.every((b) => !b.input.prompt.includes('lighting, color grade')), 'a hora manda na luz'); assert.deepEqual(puro(com.blocos.map((b) => b.duration)), puro(sem.blocos.map((b) => b.duration)))
  // I — a chave e a rota
  assert.deepEqual([['off', true], ['internal', false], ['internal', true], ['public', false]].map(([k, casa]) => H.horaDoDiaLigada2712(casa, k)), [false, false, true, true])
  const r = texto(ROTA, m); for (const t of ['const leituraDaHora2712 = vaiEmBlocos2612 && horaDoDiaLigada2712(casaExata0212) ? lerHoras2712({', '\n    const horas2712 = await leituraDaHora2712 ', '\n      const horas2712 = await leituraDaHora2712 ']) assert.equal(r.split(t).length, 2, t)
  assert.equal(r.split('horas2712?.[i]?.length ? { horaDasFrases: horas2712[i] } : {})').length, 4, 'no ensaio, no filme longo e na fala longa'); assert.ok(r.indexOf('\n    const horas2712 = await leituraDaHora2712 ') < r.indexOf('let despachoFalaLongaAssinante0712'), 'antes de quem usa')
  const rel = JSON.stringify(H.relatoDaHora2712(lidas)); assert.ok(/"horas":\["night"/.test(rel) && !/Nino|noche/.test(rel), 'o registro não leva texto'); assert.equal(H.relatoDaHora2712(null).lida, false)
  assert.equal(H.lerPedidoDaHora2712({ tipo: 'hora', falas: [] }), null); assert.equal(H.lerPedidoDaHora2712({ tipo: 'nomes', falas: ['a'] }), null); assert.deepEqual(puro(H.lerPedidoDaHora2712({ tipo: 'hora', falas: ['a'] })), { pedido: null, falas: ['a'], planos: [] }); assert.ok(texto(SONDA, m).includes('if (!nomes && !hora) if (!medida'))
}
async function semRede(m) { const H = carrega(MOD, m); let pediu; const resposta = (c) => async (_u, i) => { pediu = JSON.parse(i.body); return { ok: true, json: async () => ({ choices: [{ message: { content: JSON.stringify(c) } }] }) } }
  assert.equal(horas(await H.lerHoras2712({ falas: LEAO }, { apiKey: 'x', fetchImpl: resposta(leitura([[1, 'night', 'Una noche']], { opening: 'night' })) })), 'night | night night | night | night night | night'); assert.ok(JSON.stringify(pediu).includes('7. Cuando salió el sol'), 'frases numeradas')
  assert.equal(await H.lerHoras2712({ falas: LEAO }, { apiKey: 'x', fetchImpl: async () => { throw Error('fora do ar') } }), null); assert.equal(await H.lerHoras2712({ falas: LEAO }, {}), null, 'sem chave'); assert.equal(await H.lerHoras2712({ falas: ['', ' '] }, { apiKey: 'x', fetchImpl: async () => { throw Error('não era para perguntar') } }), null) }

provar(); await semRede()
const muda = (rel, de, para) => ({ rel, de, para }), MUTANTES = [
  muda(MOD, '|| !contem(letras(alvo[0].texto), dita)', ''), muda(MOD, '` ${texto} `.includes(` ${trecho} `)', 'texto.includes(trecho)'), muda(MOD, '!!trecho && (SEM_ESPACO.test(trecho) ?', '!!trecho && (false ?'), muda(MOD, " && letras(f).split(' ').length < 2", ' && false'), muda(MOD, 'if (tortas > mudou.size) return null', ''), muda(MOD, 'ehHora(o.opening) ? o.opening : primeira', 'primeira'), muda(MOD, ": primeira && primeira !== 'reset' ?", ': ehHora(o.opening) ?'),
  muda(MOD, 'n >= 2 && n * 2 > ditas.length', 'n >= 1'), muda(MOD, 'n * 2 > ditas.length', 'n * 2 >= ditas.length'), muda(MOD, "return mais ?? 'day'", "return mais ?? 'night'"), muda(MOD, 'contem(pedido, palavras)', 'palavras'), muda(MOD, "m === 'reset' ? base : { hora: m, dita: true }", "m === 'reset' ? atual : { hora: m, dita: true }"),
  muda(MOD, 'semCeu: semCeu.has(i)', 'semCeu: false'), muda(MOD, 'antes.hora === grupos[0].hora ?', 'true ?'), muda(MOD, "grupos[0].dita ? '' : ' unless the shot names another time'", "''"), muda(MOD, "vistos.length === planos.length ? 'every shot'", "true ? 'every shot'"), muda(MOD, '(p.includes(t) || t.includes(p)) }) : undefined) ?? frases[0]', 'false }) : undefined) ?? frases[0]'), muda(MOD, "(modo === 'internal' && casa)", "modo === 'internal'"),
  muda(BLOCO, 'if (frase2712) cabecalhoPartes.push(frase2712)', ''), muda(BLOCO, 'if (frase2712 && b > 0) cabecalhoPartes[0] =', 'if (false) cabecalhoPartes[0] ='), muda(BLOCO, 'horaAnterior2712 = horas2712.filter((h) => h && !h.semCeu).at(-1) ?? horaAnterior2712', ''), muda(BLOCO, 'horaDoPedaco2712(cenasValidas[g.indice]?.horaDasFrases, g.dita)', 'horaDoPedaco2712(cenasValidas[0]?.horaDasFrases, null)'), muda(ROTA, 'vaiEmBlocos2612 && horaDoDiaLigada2712(casaExata0212)', 'vaiEmBlocos2612'), muda(SONDA, 'if (!nomes && !hora) if (!medida', 'if (!nomes) if (!medida')]
const vivos = []
for (const [i, m] of MUTANTES.entries()) { try { provar(m); vivos.push(i) } catch (e) { if (/alvo único/.test(String(e?.message))) throw e } }
assert.deepEqual(vivos, [], 'contraprova sobreviveu')
console.log(`ok: hora do dia (${MUTANTES.length}/${MUTANTES.length} contraprovas reprovadas)`)
