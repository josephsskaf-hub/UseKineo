// KINEO-PAPEL-DE-BICHO-2612 — "the secretary bird" é um pássaro: papel de gente colado num bicho, planta ou coisa não vira pessoa em nenhum dos três leitores de elenco. O filme de lista pela rota inteira, sem
// rede e sem banco, com história nossa. Cada defeito plantado no fim tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), MOD = 'lib/cinematic/papelDeBicho2612.ts', EPOCA = 'lib/cinematic/elencoEpoca.ts', FOLHA = 'lib/cinematic/folhaDePersonagem.ts', CITADO = 'lib/cinematic/citadoNaoAge.ts'
const COISAS = ['The secretary bird stomps on a rock.', 'The nurse shark sleeps.', 'The queen bee lays eggs.', 'The king penguin walks.', 'The monk seal dives.', 'A soldier ant carries a leaf.', 'The king cobra rises.', 'The queen ant digs.', 'The hunter spider waits.', 'The worker bees fly.', 'A pirate ship sails at night.', 'A cowboy hat falls.', 'Cowboy up: the cowboy boots shine.', 'A king size bed fills the room.', 'The queen palm sways.', 'The baby elephant plays.', 'The king protea opens.']
const GENTE = [['The secretary answers the phone.', 'secretary'], ['The nurse walks in.', 'nurse'], ['The captain ships the goods.', 'captain'], ['The nurse carries a bird.', 'nurse'], ['The king sees a cobra.', 'king'], ['The pirate and his ship sail.', 'pirate'], ['Watch the boy fish.', 'boy'], ['The hunter spider waits. A tired nurse walks in.', 'nurse'], ['The soldier duck-walks home.', 'soldier'], ['The queen, bee in hand, smiles.', 'queen']]
function regras(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), E = L('@/' + EPOCA), A = L('@/' + FOLHA), C = L('@/' + CITADO), M = L('@/' + MOD), humanos = (t) => A.elencoDeterministico(t, false).filter((x) => x.tipo === 'humano').map((x) => x.nome)
  for (const t of COISAS) { assert.equal(E.protagonistaSemNome(t), null, 'época: ' + t); assert.deepEqual([...humanos(t)], [], 'folha: ' + t); assert.equal(C.papelQueAbre(t, /^\p{L}+/u), null, 'abre: ' + t) }
  for (const [t, n] of GENTE) assert.ok(E.protagonistaSemNome(t)?.nome.endsWith(n), 'época: ' + t)
  for (const t of ['The nurse walks in.', 'The king sees a cobra.', 'The pirate and his ship sail.', 'Watch the boy fish.']) assert.equal(humanos(t).length, 1, 'folha: ' + t)
  assert.equal(C.papelQueAbre('A nurse walks home.', /^walks/), 'nurse'); assert.equal(M.comoGente2612('boy|king', 'off'), 'boy|king'); assert.deepEqual([...A.elencoDeterministico('The queen bee lays eggs.', false).map((x) => x.nome + '|' + x.tipo)], ['the queen bee|animal'], 'o bicho continua no elenco')
}
async function filme(source) {
  const falas = ['The hoatzin smells like a barn and still climbs trees all day.', 'The potoo sleeps on a dead branch and looks just like it.', 'The secretary bird kicks a snake with the force of a hammer.'], planos = ['Medium shot. A hoatzin climbs a wet branch above a green swamp.', 'Close-up. A potoo sits still on a broken branch at dusk.', 'Low angle. A secretary bird stomps on dry grass in the savanna.']
  const r = await pedirFilme({ email: 'a@example.org', source, idea: 'Three strange real birds: the hoatzin, the potoo and the secretary bird.', script: falas.map((x, i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + ['hoatzin branch', 'potoo branch', 'secretary bird grass'][i] + '] ' + x).join('\n\n'), corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
    iaAntes: (t) => (/return its CAST/.test(t) ? JSON.stringify({ protagonist: null, supporting: [], places_and_orgs: [] }) : /You are the casting director/.test(t) ? JSON.stringify({ characters: [] }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: planos }) : /continuity supervisor/.test(t) ? '{"scenes":[]}' : null) })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200)); const textos = r.envios.filter((x) => /google\/gemini-omni|fal-ai\/(?:flux|nano)/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt); assert.ok(textos.length > 1)
  return textos.flatMap((x) => [...x.matchAll(/the secretary(?! bird)[^.]{0,80}|a person in their [a-z]+/gi)].map((m) => m[0]))
}
const DESLIGA = (r, t) => (r === MOD ? lf(MOD).replace("PAPEL_DE_BICHO_2612: ModoPapelDeBicho2612 = 'public'", "PAPEL_DE_BICHO_2612: ModoPapelDeBicho2612 = 'off'") : t)
if (process.env.SO_LISTA) { for (const x of [true, false]) { const l = await filme(x ? DESLIGA : undefined); console.log(x ? 'antes: ' : 'depois:', l.length, l[0] ?? '') } process.exit(0) }
regras(); assert.deepEqual(await filme(), [], 'ninguém de casaco entre os pássaros')
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [[muda(MOD, "PAPEL_DE_BICHO_2612: ModoPapelDeBicho2612 = 'public'", "PAPEL_DE_BICHO_2612: ModoPapelDeBicho2612 = 'off'"), true], [muda(EPOCA, '${comoGente2612(PESSOAS)}', '${PESSOAS}')], [muda(FOLHA, 'coladoNaCoisa2612(ws[k], ws[k + 1])', 'false')], [muda(CITADO, '${comoGente2612(PAPEIS)}', '${PAPEIS}')], [muda(MOD, 'fixos = todos.filter((p) => comuns.has(p)), resto = todos.filter((p) => !comuns.has(p))', "fixos = [''].filter(Boolean), resto = todos")], [muda(MOD, '!COMUM_2612.test(papel) && ', '')], [muda(MOD, "(?![A-Za-z0-9'’-]))`", ')`')]]
const vivos = []
for (const [i, [m, rota]] of MUTANTES.entries()) { let caiu = false; try { if (rota) assert.deepEqual(await filme((r, t) => m[r] ?? t.replace(/\r\n/g, '\n')), []); else regras(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: papel de bicho (${COISAS.length + GENTE.length} frases, ${MUTANTES.length} contraprovas reprovadas)`)
