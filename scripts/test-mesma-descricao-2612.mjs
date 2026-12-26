// KINEO-MESMA-DESCRICAO-2612 — os personagens cujo nome não vai ao motor levam, em toda cena, a descrição que a primeira cena deu a eles. O filme pela rota inteira, sem rede e sem banco, com personagens
// nossos no lugar dos famosos. Cada defeito plantado no fim tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), J = (o) => JSON.parse(JSON.stringify(o)), MOD = 'lib/cinematic/mesmaDescricao2612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', D = 'one square and yellow, one pink and star-shaped'
const H = { idea: 'Blippo and Zazu ride on a fisherman\'s feet while he swims', falas: ['Blippo and Zazu balance on the bare feet of an old fisherman.', 'He swims through the big waves and carries both tiny riders with him.', 'Blippo and Zazu ride his feet right through the last breaking wave.'], pistas: ['cartoon riders balancing', 'fisherman swimming waves', 'cartoon riders wave'],
  planos: [`Two tiny cartoon riders, ${D}, balance on an old fisherman's bare feet.`, 'The fisherman swims through ocean waves, with both tiny cartoon riders on his feet.', "The two tiny cartoon riders steer the fisherman's feet through large breaking waves."] }
const CASOS = [ // [planos, nomes, o que a última cena passa a dizer, ou null = igual]
  [['A small yellow mouse with red cheeks jumps on a table.', 'Close-up. The tiny mouse eats a cookie.'], ['Zappy'], 'Close-up. The tiny mouse, a small yellow mouse with red cheeks, eats a cookie.'], [['Medium shot. An orange octopus with a blue hat waves.', 'The octopus sinks.'], ['Otto'], 'The octopus, an orange octopus with a blue hat, sinks.'],
  [['Three robots, one blue and round, one tall and grey, and one green and small, march.', 'The three robots stop.'], ['Alfa', 'Bezz', 'Cool'], 'The three robots, one blue and round, one tall and grey, and one green and small, stop.'],
  [['A small yellow mouse with red cheeks jumps.', 'The mouse runs.'], [], null], [['Zappy, a small yellow mouse, jumps. A small yellow mouse with red cheeks waves.', 'The mouse runs.'], ['Zappy'], null], [['A small boy opens a door.', 'The boy runs.'], ['Tim'], null], [['A wet blue dog shakes.', 'The dog runs.'], ['Rex'], null], [['A red house stands on a hill.', 'The house burns.'], ['London'], null],
  [['Two foxes, one red and one white, run.', 'The foxes wake.'], ['Kit'], null], [['Two foxes, one red and one white, run.', 'Two foxes sleep.'], ['Kit', 'Zed'], null], [['A blue hedgehog runs.', "The hedgehog's shoes glow."], ['Turbo'], null], [['A blue hedgehog runs.', 'A hedgehog sleeps.'], ['Turbo'], null], [['A small yellow mouse with red cheeks jumps.', 'The mouse, a small yellow mouse with red cheeks, runs.'], ['Zappy'], null], [['x'], ['Zappy'], null], [['Two children, one by the window, one at the door, wave.', 'The children run along the beach.'], ['Kit', 'Zed'], null], [['A muddy dog jumps.', 'The clean dog runs.'], ['Rex'], null], [['A muddy blue dog jumps.', 'The dog runs.'], ['Rex'], null], [['A blue dog jumps.', 'The clean dog runs.'], ['Rex'], null], [['A blue dog jumps.', 'The tiny blue dog runs.'], ['Rex'], 'The tiny blue dog, a blue dog, runs.'], [['Two girls, one tall, one laughing, run.', 'The girls stop.'], ['Kit', 'Zed'], null], [['Two girls, one with red hair, one with a green hat, run.', 'The girls stop.'], ['Kit', 'Zed'], 'The girls, one with red hair, one with a green hat, stop.'], [['A small mouse with torn shorts jumps.', 'The mouse runs.'], ['Zappy'], null], [['A small yellow mouse with red cheeks jumps.', 'A small yellow mouse with red cheeks waves. The mouse runs.'], ['Zappy'], null], [[], ['Zappy'], null],
]
function regras(f = {}) {
  const M = createOfflineLoader({ source: (r, t) => f[r] ?? t })('@/' + MOD)
  for (const [planos, nomes, certo] of CASOS) { const r = M.comMesmaDescricao2612(planos, nomes); assert.deepEqual(J(r.planos), certo ? [...planos.slice(0, -1), certo] : planos, planos.join(' / ')); assert.equal(r.levou.length > 0, !!certo) }
  assert.deepEqual(J(M.nomesQueSumiram2612(['Sarah Collins', 'Blippo', 'the fox', 'Al'], ['Collins waits.'])), ['Blippo'])
  assert.deepEqual(J(M.comMesmaDescricao2612(CASOS[0][0], ['Zappy'], 'off').planos), CASOS[0][0])
}
async function filmar(source, corpo = {}) {
  const ser = (name, role, kind) => ({ name, role_text: role, role_en: role, kind, species: role, species_en: role, appearance_from_text: '', appearance_en: '', gender_if_stated: null, age_text: null, on_screen: true })
  const r = await pedirFilme({ email: 'a@example.org', source, idea: H.idea, script: H.falas.map((x, i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + H.pistas[i] + '] ' + x).join('\n\n'), corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, ...corpo },
    iaAntes: (t) => (/return its CAST/.test(t) ? JSON.stringify({ protagonist: ser(null, 'fisherman', 'human'), supporting: [], places_and_orgs: [] }) : /You are the casting director/.test(t) ? JSON.stringify({ characters: [] }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: H.planos }) : /continuity supervisor/.test(t) ? '{"scenes":[]}' : null) })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200)); const de = (re) => r.envios.filter((x) => re.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt)
  return { linhas: de(/google\/gemini-omni/).join('\n').split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l)), fotos: de(/fal-ai\/(?:flux|nano)/) }
}
const DESLIGA = (r, t) => (r === MOD ? lf(MOD).replace("MESMA_DESCRICAO_2612: ModoMesmaDescricao2612 = 'public'", "MESMA_DESCRICAO_2612: ModoMesmaDescricao2612 = 'off'") : t)
if (process.env.SO_LISTA) { for (const x of [true, false]) { const l = (await filmar(x ? DESLIGA : undefined)).linhas; console.log(x ? 'antes:' : 'depois:', l.map((y) => y.includes(D)).join(' '), '|', l[2]?.slice(0, 260)) } process.exit(0) }
async function filme(source) {
  const { linhas, fotos } = await filmar(source); assert.equal(linhas.length, 3); linhas.forEach((l, i) => assert.equal(l.split(D).length, 2, `cena ${i + 1}: a descrição uma vez, e só uma: ${l.slice(0, 260)}`))
  for (const x of ['swims through ocean waves', 'feet through large breaking waves']) assert.ok(linhas.some((l) => l.includes(x)), 'a ação fica: ' + x)
  assert.ok(fotos.filter((x) => /cartoon riders/.test(x)).every((x) => x.includes(D)), 'as fotos também')
}
regras(); await filme(); assert.ok(!(await filmar(DESLIGA)).linhas[2].includes(D), 'desligada, o filme de antes')
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  [muda(MOD, 'if (!sumiram.length) return nada', '')], [muda(MOD, 'if (grupo && sumiram.length < 2) continue', '')], [muda(MOD, '|| !soTracoEstavel(descricao, nucleo) ', '')], [muda(MOD, 'descreveOutro(m, a) ? m :', ''), ], [muda(MOD, 'SEM_CORPO.test(nucleo) || ', '')], [muda(MOD, "((?:the|both|these|those)\\\\s+", "((?:the|both|two|a|these|those)\\\\s+")],
  [muda(MOD, "\\\\p{L}\\'’-])", '\\\\p{L}])')], [muda(MOD, 'if (saida[i].toLowerCase().includes(a.descricao.toLowerCase())) continue', '')], [muda(ROTA, 'if (igual2612.levou.length) {', 'if (false) {'), true], [muda(ROTA, "nomesDaNarracao2411(prompt))].filter(", '[])].filter('), true],
]
const vivos = []
for (const [i, [m, rota]] of MUTANTES.entries()) { let caiu = false; try { if (rota) await filme((r, t) => m[r] ?? t.replace(/\r\n/g, '\n')); else regras(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: mesma descrição (${CASOS.length} casos, ${MUTANTES.length} contraprovas reprovadas)`)
