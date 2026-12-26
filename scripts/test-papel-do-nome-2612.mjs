// KINEO-PAPEL-DO-NOME-2612 — "a young man named Omar" é só o Omar: a palavra que descreve quem tem nome não põe na cena o personagem sem nome ("the man"), nem na foto, nem no motor, nem pela fala. E ele
// continua entrando quando está mesmo lá. O filme pela rota inteira, sem rede e sem banco, com história nossa. Cada defeito plantado no fim tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), J = (o) => JSON.parse(JSON.stringify(o)), MOD = 'lib/cinematic/papelDoNome2612.ts', FOLHA = 'lib/cinematic/folhaDePersonagem.ts', AJUSTE = 'lib/cinematic/personagemAjuste.ts'
const fi = (nome, nucleo, genero = 'man', tipo = 'humano') => ({ nome, nucleo, tipo, canonica: nome + ', x', origem: 'autor', protagonista: /^\p{Lu}/u.test(nome), genero }), E = [fi('Omar', 'Omar'), fi('the man', 'man')]
const SO = ['A young man named Omar walks along a dusty path.', 'Medium shot. Omar, a young man in a white tunic, walks home.', 'The young man Omar looks back.', 'Omar is a young man with a lamp.', 'A man in a white tunic called Omar prays.', 'Omar (a young man) waits.', 'The camera follows Omar, a young man in a white tunic.', 'Omar, the man, smiles.', 'Omar walks.', 'Um man chamado Omar anda.', 'Omar walks. Identity: Omar, exactly as the author wrote: "young man in a white tunic"; a real person.', 'Omar walks. Identity: Omar, as the request describes: a young man, wearing a white tunic; a real person.', 'Omar walks. Named character in this shot: Omar, a man in their early thirties with curly black hair, high cheekbones.']
const DOIS = ['A man in a black cloak blocks Omar.', 'A young man named Omar meets a man in a black cloak.', 'Next to Omar, a man in a black cloak waits.', 'Omar, a young man, faces the man.', 'Omar and the man shake hands.', 'As he passes Omar, a man in black waves.', 'Behind Omar, the man smiles.', 'Omar, the man, and a dog walk.', 'The man named his dog. Omar laughs.', 'Next to Omar, a man in a black cloak, tall and pale, waits.', 'Behind Omar, a man, old and tired, sits.', 'A man in black approaches a young man named Omar.', 'A man with a lamp follows a man called Omar.', 'Omar, a young man facing a man in black, waits.', 'A man greets the young man Omar.', 'A man in black sees that Omar is a young man.'], OUTRO = ['A man in a black cloak waits.', 'The man leaves.', 'A man named Yusuf waits.']
function regras(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), F = L('@/' + FOLHA), M = L('@/' + MOD), quem = (t, e = E) => J(F.cenasComPersonagem([t], e)[0].nomes)
  for (const t of SO) assert.deepEqual(quem(t), ['Omar'], t)
  for (const t of DOIS) assert.deepEqual(quem(t), ['Omar', 'the man'], t)
  for (const t of OUTRO) assert.deepEqual(quem(t), ['the man'], t)
  // a mesma régua quando quem apresenta é a fala
  { const A = L('@/' + AJUSTE), naFala = (x) => J(A.cenasDoElenco(['A figure walks down the road.'], [x], E)[0].nomes); assert.deepEqual(naFala('A young man named Omar walks home.'), ['Omar']); assert.deepEqual(naFala('A man in a black cloak stops Omar.'), ['Omar', 'the man']) }
  // dois homens na mesma frase, também na fala e no bloco "Recurring characters"
  { const A = L('@/' + AJUSTE), dois = 'A man in black approaches a young man named Omar.'; assert.deepEqual(J(A.cenasDoElenco(['A figure walks down the road.'], [dois], E)[0].nomes), ['Omar', 'the man']); const P = [{ papel: 'man', ficha: 'x' }]; assert.equal(M.semQuemSoEmprestaAPalavra2612(dois, P, 'Omar, a young man').length, 1); assert.equal(M.semQuemSoEmprestaAPalavra2612(SO[0], P, 'Omar, a young man').length, 0); assert.equal(M.semQuemSoEmprestaAPalavra2612('A man waits.', P, null).length, 1) }
  // qualquer palavra, e o nome completo pela primeira parte
  assert.deepEqual(quem('A brown dog named Bruno runs.', [fi('Bruno', 'Bruno', null, 'animal'), fi('the dog', 'dog', null, 'animal')]), ['Bruno']); assert.deepEqual(quem('King Aldo rides.', [fi('Aldo', 'Aldo'), fi('the king', 'king')]), ['Aldo']); assert.deepEqual(quem('A little girl named Nora waves at a girl in red.', [fi('Nora', 'Nora', 'woman'), fi('the girl', 'girl', 'woman')]), ['Nora', 'the girl'])
  assert.deepEqual(quem('A young man called Omar smiles.', [fi('Omar Hadid', 'Omar'), fi('the man', 'man')]), ['Omar Hadid']); assert.deepEqual(quem('A man named Omar waits.', [fi('the man', 'man')]), ['the man'], 'sem o Omar no elenco, o homem é ele')
  assert.equal(M.semPapelDeQuemTemNome2612(SO[0], 'man', E, 'off'), SO[0])
}
const H = { idea: 'Omar walks home at night and a man in a black cloak stops him with a strange offer', falas: ['Omar walks home alone every night along the same dusty path.', 'One night a man in a black cloak steps out and blocks his way.', 'Omar looks at the coin, and the man smiles and walks away.'], pistas: ['young man path', 'cloaked man night', 'gold coin hand'],
  planos: ['Medium shot. A young man named Omar walks along a dusty path at dusk.', 'Low angle. A man in a black cloak steps out of the shadows and blocks the path.', 'Medium shot. Omar holds a gold coin while the man in the black cloak smiles.'] }
async function filmar(source) {
  const s = (name, role, kind) => ({ name, role_text: role, role_en: role, kind, species: role, species_en: role, appearance_from_text: '', appearance_en: '', gender_if_stated: 'male', age_text: null, on_screen: true })
  const r = await pedirFilme({ email: 'a@example.org', source, idea: H.idea, script: H.falas.map((x, i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + H.pistas[i] + '] ' + x).join('\n\n'), corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
    iaAntes: (t) => (/return its CAST/.test(t) ? JSON.stringify({ protagonist: s('Omar', null, 'human'), supporting: [s(null, 'man', 'human')], places_and_orgs: [] }) : /You are the casting director/.test(t) ? JSON.stringify({ characters: [{ name: 'Omar', description: 'a young man with short black hair, wearing a white tunic' }, { name: 'the man', description: 'a tall man with a grey beard, wearing a black cloak' }] }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: H.planos }) : /continuity supervisor/.test(t) ? '{"scenes":[]}' : null) })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200)); const de = (re) => r.envios.filter((x) => re.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt)
  return { linhas: de(/google\/gemini-omni/).join('\n').split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l)), fotos: de(/fal-ai\/(?:flux|nano)/).filter((x) => x.includes('A young man named Omar')) }
}
const fichasDe = (t) => ({ omar: /Identity: Omar|white tunic/.test(t), homem: /Identity: the man|grey beard|the man is |consistent design: the man/.test(t) })
const DESLIGA = (r, t) => (r === MOD ? lf(MOD).replace("PAPEL_DO_NOME_2612: ModoPapelDoNome2612 = 'public'", "PAPEL_DO_NOME_2612: ModoPapelDoNome2612 = 'off'") : t)
if (process.env.SO_LISTA) { for (const x of [true, false]) { const r = await filmar(x ? DESLIGA : undefined); console.log(x ? 'antes: ' : 'depois:', JSON.stringify(r.linhas.map(fichasDe)), 'fotos da cena 1 com o homem:', r.fotos.filter((y) => fichasDe(y).homem).length, 'de', r.fotos.length); if (!x) { console.log(r.linhas.join('\n').slice(0, 1500)); console.log(r.fotos.filter((y) => fichasDe(y).homem).map((y) => y.slice(0, 1200)).join('\n@@\n')) } } process.exit(0) }
async function filme(source) {
  const { linhas, fotos } = await filmar(source), q = linhas.map(fichasDe); assert.equal(linhas.length, 3); assert.ok(fotos.length > 0)
  assert.deepEqual(q[0], { omar: true, homem: false }, 'cena 1, só o Omar: ' + linhas[0].slice(0, 300)); assert.ok(q[1].homem && !q[1].omar, 'cena 2, só o homem: ' + linhas[1].slice(0, 300)); assert.ok(q[2].omar && q[2].homem, 'cena 3, os dois: ' + linhas[2].slice(0, 300)); assert.ok(fotos.every((x) => !fichasDe(x).homem), 'a foto da cena 1 só tem o Omar')
}
regras(); await filme()
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  [muda(MOD, "(?:(?!' + K + ')[^.,;:!?]){1,50}?", '[^.,;:!?]{1,50}?')], [muda(MOD, 'return tiraPrimeira(m)', 'return tira(m)')],
  [muda(MOD, "PAPEL_DO_NOME_2612: ModoPapelDoNome2612 = 'public'", "PAPEL_DO_NOME_2612: ModoPapelDoNome2612 = 'off'"), true], [muda('lib/cinematic/planoFiel2612.ts', '(?:clock|watch))(?![\\p{L}])', '(?:clock|watch))'), true], [muda('lib/cinematic/visualPromptPolicy.ts', 'semQuemSoEmprestaAPalavra2612(visual, policy.elenco, policy.character)', 'policy.elenco'), true], [muda(AJUSTE, 'const f2612 = textoParaAchar2612(f, e, elenco)', 'const f2612 = f')], [muda(FOLHA, "baixa(textoParaAchar2612(String(visual ?? ''), ficha, elenco))", "baixa(String(visual ?? ''))"), true], [muda(MOD, ' || REFERENCIA.test(toda.slice(Math.max(0, i - 24), i))', '')], [muda(MOD, "if (fecha === ',' && ", 'if (false && ')], [muda(MOD, "if (fecha !== ',' && fecha !== ')' && ", 'if (false && ')], [muda(MOD, '...nome.split(', '...[].concat(').valueOf()],
]
const vivos = []
for (const [i, [m, rota]] of MUTANTES.entries()) { let caiu = false; try { if (rota) await filme((r, t) => m[r] ?? t.replace(/\r\n/g, '\n')); else regras(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: papel do nome (${SO.length + DOIS.length + OUTRO.length} frases, ${MUTANTES.length} contraprovas reprovadas)`)
