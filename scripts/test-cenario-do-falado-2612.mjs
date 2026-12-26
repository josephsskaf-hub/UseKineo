// KINEO-CENARIO-DO-FALADO-2612 — as duas metades do filme falado levam o mesmo lugar, os mesmos objetos e a mesma foto do lugar vazio; e o retrato diz a idade do rosto. Tudo fora do ar.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const CEN = 'lib/cinematic/cenarioDoFalado2612.ts', LONGA = 'lib/cinematic/falaLonga30_2412.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const ler = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), igual = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b, m)
const CASA = /FOUNDER_EMAIL = '(.+?)'/.exec(ler('lib/internalAccounts.ts'))[1]
const FALAS = [['Chef', 'Table nine sent back my soup again tonight.'], ['Waiter', 'She says the soup is far too quiet.'], ['Chef', 'Soup is quiet. That is how soup works.'], ['Waiter', 'She wants it to whisper her name.'], ['Chef', 'I have whispered to this pot for years.'], ['Waiter', 'Then why did it just say good evening?'], ['Chef', 'It only talks when a critic is here.'], ['Waiter', 'Then table nine is our new best friend.']]
const CUES = ['Chef, a 45-year-old woman with short grey hair and a white chef jacket, stands at a stove in a quiet restaurant kitchen at night', 'Waiter, a 38-year-old man with a dark beard and a black waistcoat, holds a full bowl beside the stove', 'Chef leans over the bowl and listens', 'Waiter sets the bowl down on the steel counter', 'Chef lifts the lid of a copper pot', 'Waiter stares at the steam rising from the copper pot', 'Chef slowly lowers a wooden spoon', 'Waiter looks down at the bowl in his hands']
const SECOES = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'MICRO REWARD 3', 'MICRO REWARD 4', 'MICRO REWARD 5', 'MICRO REWARD 6', 'PAYOFF'], roteiro = FALAS.map(([n, t], i) => `${SECOES[i]}: [Pexels: ${CUES[i]}]\n${n}: ${t}`).join('\n\n')
const LUGAR = 'a narrow restaurant kitchen at night with white square wall tiles, a long steel counter in the middle, a black gas stove on the left, open wooden shelves with stacked white plates behind, a small dark window on the right and two warm copper lamps hanging low'
const TIGELA = { object: 'bowl', kind: 'soup bowl', look: 'a wide green ceramic soup bowl with a brown rim and a smooth round base', one: false, shots: [2, 3, 4, 8], names: [], word: null }
const PANELA = { object: 'pot', kind: 'copper pot', look: 'a round copper pot with a flat copper lid and one long brass handle', one: false, shots: [5, 6], names: [], word: 'pot' }
const BOM = { same_place: true, place: LUGAR, props: [TIGELA, PANELA] }
const suite = async (m) => {
  const source = (f, s) => (m && f === m[0] ? s.replace(/\r\n/g, '\n').split(m[1]).join(m[2]) : s)
  const L = createOfflineLoader({ evaluationTimeoutMs: 120000, env: { NODE_ENV: 'test' }, globals: { URL, TextEncoder, AbortSignal, AbortController, setTimeout, clearTimeout, crypto: globalThis.crypto, console: { log() {}, warn() {}, error() {}, info() {} } }, source })
  const C = L('@/' + CEN), f = { historia: FALAS.map((x) => x.join(': ')).join('\n'), planos: CUES }
  // ── a conferência
  igual(C.conferirCenario2612(BOM, f), { lugar: LUGAR, objetos: [{ nome: 'bowl', visual: TIGELA.look }, { nome: 'pot', visual: PANELA.look }] })
  const lugar = (place, x = {}) => C.conferirCenario2612({ ...BOM, place, ...x }, f).lugar
  for (const [ruim, porque] of [[LUGAR + ' and a cook at the door', 'gente'], [LUGAR + ' and a sign over the door', 'escrita'], [LUGAR + ' seen in a wide shot', 'câmera'], ['a quiet kitchen at night', 'curto'], [LUGAR.replace('steel counter', 'wooden counter'), 'a história diz balcão de aço'], ['The ' + LUGAR.slice(2), 'começo'], [Array(4).fill(LUGAR).join(', '), 'longo'], [null, 'vazio'], [LUGAR + ' <IMAGE_REF_0>', 'marca']]) assert.equal(lugar(ruim), null, porque)
  assert.equal(lugar(LUGAR, { same_place: false }), null, 'o lugar muda na história'); assert.equal(lugar(LUGAR.replace('steel counter', 'long counter')), LUGAR.replace('steel counter', 'long counter'), 'a ficha pode calar')
  igual(C.conferirCenario2612({ ...BOM, props: [{ ...PANELA, kind: 'cooking pot', look: 'a round blue cooking pot with a flat blue lid and one long handle' }, { ...TIGELA, look: 'a wide green soup bowl with the brand name on the rim' }, { ...TIGELA, object: 'spoon', kind: 'wooden spoon', look: 'a long wooden spoon with a flat oval head', shots: [7] }] }, f).objetos, [], 'cor da história, coisa escrita e objeto de uma cena só caem')
  igual(C.conferirCenario2612({ ...BOM, props: [TIGELA, TIGELA] }, f).objetos.length, 1); for (const x of [null, 'x', {}, { props: 'x' }]) igual(C.conferirCenario2612(x, f), { lugar: null, objetos: [] })
  // ── o texto
  const t = C.textoDoCenario2612({ lugar: LUGAR, objetos: [{ nome: 'bowl', visual: TIGELA.look }] }, 2); assert.ok(t.includes(LUGAR) && t.includes('The third reference image shows this place empty') && t.includes('the bowl is ' + TIGELA.look)); assert.ok(!C.textoDoCenario2612({ lugar: LUGAR, objetos: [] }, null).includes('reference image')); assert.equal(C.textoDoCenario2612(null, 2), ''); assert.ok(!C.textoDoCenario2612({ lugar: null, objetos: [{ nome: 'bowl', visual: 'x' }] }, 2).includes('reference image'), 'sem lugar, sem foto')
  assert.match(C.promptDoLugarVazio2612(LUGAR, 'photorealistic'), /nobody in it: a narrow restaurant kitchen.*No people, no animals, no text.*photorealistic$/)
  // ── a idade do rosto
  const r = (canonica, tipo = 'humano') => C.rostoDaIdade2612({ canonica, tipo })
  assert.match(r('Chef, a 45-year-old woman with short grey hair and a white chef jacket'), /exactly 45 years old, not older: firm skin with only faint lines.*went grey early/); for (const x of ['a dark beard and a grey waistcoat', 'a white jacket, black hair', 'a white jacket and black hair', 'a white coat and short black hair', 'grey eyes and long black hair']) assert.doesNotMatch(r('Waiter, a 38-year-old man with ' + x), /went grey/, 'não é cabelo grisalho: ' + x); for (const x of ['short curly grey hair', 'grey-haired and tall', 'hair going grey', 'a silver ponytail', 'long white hair', 'a short grey beard']) assert.match(r('Waiter, a 38-year-old man with ' + x), /went grey/, x); assert.match(r('Elias, a 62-year-old man with a grey beard'), /exactly 62.*full of energy/); assert.doesNotMatch(r('Elias, a 62-year-old man with a grey beard'), /went grey/); assert.match(r('Mara, a 24 years old woman'), /smooth young adult/)
  for (const [x, tipo] of [['Rosa, a 74-year-old woman'], ['Bia, a 12-year-old girl'], ['Chef, a woman with grey hair'], ['Toby, a 20-year-old grey cat', 'animal']]) assert.equal(r(x, tipo), '', x)
  // ── a rota inteira: o ensaio mostra, e os dois pedidos levam o mesmo texto e as mesmas três imagens
  let lidas = 0
  const pedir = (cen, corpo = {}, x = {}) => pedirFilme({ email: CASA, script: roteiro, idea: 'A chef and a waiter argue about a quiet soup', folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, perfil: { video_credits: 100 }, source, ...x, corpo: { duration: 30, script_mode: 'verbatim', ...corpo },
    iaAntes: (txt) => (txt.includes('production designer of a short film') ? (lidas++, cen && JSON.stringify(cen)) : null) })
  const motor = (res) => res.pedidos.filter((x) => x.metodo === 'POST' && /queue\.fal\.run\/google/.test(x.url)).map((x) => x.corpo), linha = (p) => p.split('\n').filter((l) => /^(?:PLACE|PROPS)/.test(l))
  const seco = await pedir(BOM, { dry_run: true }); assert.equal(seco.json.verdict, 'PASS'); assert.equal(seco.saldo, 100); assert.ok(seco.json.fala_longa_2412.trechos.every((x) => x.pedido.includes('PLACE, identical in every shot: [REHEARSAL:') && x.pedido.includes('third reference image'))); assert.equal(lidas, 0, 'o ensaio não lê o cenário'); assert.equal(seco.pedidos.filter((x) => x.metodo === 'POST' && /flux/.test(x.url)).length, 0); assert.equal(motor(seco).length, 0)
  const ok = await pedir(BOM), [a, b] = motor(ok); assert.equal(lidas, 1); assert.equal(ok.status, 200, JSON.stringify(ok.json).slice(0, 300)); igual(ok.credito, [-18], 'o preço não muda')
  assert.equal(a.image_urls.length, 3); igual(a.image_urls, b.image_urls); assert.equal(new Set(a.image_urls).size, 3); igual(linha(a.prompt), linha(b.prompt)); assert.equal(linha(a.prompt).length, 2); assert.ok(a.prompt.includes('The third reference image shows this place empty') && a.prompt.length < 20000)
  const fotos = ok.pedidos.filter((x) => x.metodo === 'POST' && /flux/.test(x.url)).map((x) => JSON.stringify(x.corpo)); assert.equal(fotos.filter((x) => x.includes('An empty film set')).length, 1, 'uma foto do lugar'); assert.ok(fotos.some((x) => x.includes('exactly 45 years old')) && fotos.some((x) => x.includes('exactly 38 years old')), 'o retrato diz a idade')
  const sem = await pedir(null), [c, d] = motor(sem); assert.equal(sem.status, 200); igual([c.image_urls.length, d.image_urls.length], [2, 2]); igual(linha(c.prompt), [], 'leitura que falha = o pedido de antes'); assert.ok(c.prompt.includes('The scene opened with: Chef stands at a stove'))
  const muda = await pedir({ ...BOM, same_place: false }), [e, g] = motor(muda); igual([e.image_urls.length, g.image_urls.length], [2, 2]); igual(linha(e.prompt).map((l) => l.slice(0, 5)), ['PROPS']); igual(linha(e.prompt), linha(g.prompt))
}
const MUTANTES = [
  [CEN, 'o.same_place === true && ', ''], [CEN, '!GENTE_OU_BICHO.test(cru) && ', ''], [CEN, '!ESCRITA.test(cru) && ', ''], [CEN, '!CAMERA.test(cru) && ', ''], [CEN, ' && !contradiz(cru, f.planos)', ''], [CEN, 'palavras >= 20 && ', ''], [CEN, 'palavras <= 75 && ', ''], [CEN, "&& !objetos.some((x) => x.nome === objeto.nome)", ''],
  [CEN, "f.tipo !== 'humano' || ", ''], [CEN, 'n >= 18 && n < 70', 'n < 70'], [CEN, 'n >= 18 && n < 70', 'n >= 18'], [CEN, 'const grisalho = n < 55 && ', 'const grisalho = '], [CEN, 'n < 35 ?', 'n < 5 ?'],
  [LONGA, "...(cenario ? [cenario] : []), ", ''], [LONGA, "...(cenario ? [cenario] : []), ", "...(cenario && k === 0 ? [cenario] : []), "], [LONGA, 'image_urls: [...g.entrada.image_urls, fotoDoLugar]', 'image_urls: k ? g.entrada.image_urls : [...g.entrada.image_urls, fotoDoLugar]'], [LONGA, 'fotoDoLugar ? a.fotos.length : null', 'fotoDoLugar ? 0 : null'],
  [ROTA, ' + rostoDaIdade2612(f)', ''], [ROTA, 'body.dry_run === true ? CENARIO_DO_ENSAIO_2612', 'false ? CENARIO_DO_ENSAIO_2612'], [ROTA, 'cenario: cenario2612, fotoDoLugar: await fotoDoLugar2612 })', 'cenario: cenario2612 })'],
]
await suite(); console.log('ok suíte')
let mortos = 0
for (const m of MUTANTES) { assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante sem alvo único: ' + m[1]); await assert.rejects(suite(m), (e) => e?.code === 'ERR_ASSERTION', 'SOBREVIVEU: ' + m[1]); mortos++ }
console.log(`PASS KINEO-CENARIO-DO-FALADO-2612 · ${mortos}/${MUTANTES.length} defeitos plantados pegos`)
