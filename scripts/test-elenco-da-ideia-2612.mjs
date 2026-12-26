// KINEO-ELENCO-DA-IDEIA-2612 — o filme de 15 s pela rota inteira, sem rede e sem banco, com histórias nossas. O texto que o motor e as fotos recebem tem só quem a história tem:
// o que ela nega não vira personagem, o protagonista sem nome é um só (com o apelido e o parentesco), o objeto dela não é enfeite de ficha, ninguém fala em cena muda, o assunto não
// aparece antes da hora, e a foto de abertura e as cenas dizem a mesma pessoa. Cada defeito plantado no fim tem de ficar vermelho.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), J = (o) => JSON.parse(JSON.stringify(o))
const IDEIA = 'lib/cinematic/elencoDaIdeia2612.ts', PLANO = 'lib/cinematic/planoFiel2612.ts', ROTA = 'app/api/generate-video-cinematic/route.ts'
const ser = (nome, papel, tipo, g = null) => ({ name: nome, role_text: papel, role_en: papel, kind: tipo, species: papel, species_en: papel, appearance_from_text: '', appearance_en: '', gender_if_stated: g, age_text: null, on_screen: true })
const MOLDE = 'a man in his early thirties with wavy chestnut hair, freckles and a small nose, wearing a dark blue jacket over a grey t-shirt'
/** planos: a descrição da cena. nao: o que não pode sobrar em plano nem foto. */
const HISTORIAS = [
  { id: 'cavaleiro', idea: 'This knight was the biggest coward of all time. No sword, no armor, not even a horse. One day a giant dragon chased him. Everyone ran away. The coward suddenly pulls out a golden bell. The dragon bows. Master.',
    falas: ['This knight was the biggest coward of all time. No sword, no armor, not even a horse.', 'One day a giant dragon chased him, and everyone in the village ran away.', 'The coward suddenly pulls out a golden bell. The dragon bows. Master.'],
    planos: ['Wide shot. A young knight in a plain tunic trembles alone on an empty castle road.', 'Low angle. A giant dragon chases the knight through a burning village.', "Medium shot. The coward pulls out a golden bell and the dragon bows its head, exclaiming, 'Master!'"],
    elenco: { protagonist: ser(null, 'knight', 'human', 'male'), supporting: [ser(null, 'dragon', 'creature'), ser(null, 'horse', 'animal')], places_and_orgs: [] },
    nao: [/the horse\b|a horse with/i, /coward/i, /master!/i, /bell (?:hangs|hanging)/i], sim: ['pulls out a golden bell', 'the dragon bows its head'], quem: /the (?:young )?knight, exactly the same person as in the opening image/ },
  { id: 'artista', idea: 'A documentary about an artist who paints ships. She works alone for ten years. Her father cries in the front row.',
    falas: ['For ten years, an artist paints ships that nobody wants to buy.', 'She sleeps in her studio, and every wall is covered in blue.', 'On opening night, every seat is taken, and her father cries in the front row.'],
    planos: ['Medium shot. An artist paints a large blue ship on a canvas in a small studio.', 'Wide shot. The artist sleeps on the floor between walls covered in blue paintings.', 'Wide shot. The daughter stands on a gallery stage while an old man cries in the front row.'],
    elenco: { protagonist: ser(null, 'artist', 'human', 'female'), supporting: [], places_and_orgs: [] },
    nao: [/daughter/i, /eight years old|young girl/i], sim: ['The artist stands on a gallery stage', 'an old man cries in the front row'] },
  { id: 'jogador', idea: 'The worst player on the server walks alone every day. One night a giant dragon lands in front of him. The player becomes the champion.',
    falas: ['The worst player on the server walks alone every single day.', 'One night, a giant dragon lands right in front of him.', 'He does not run. He bows, and from that night on the player is the champion.'],
    planos: ['Wide shot. A player walks alone across an empty green field at sunset.', 'Low angle. A giant dragon lands in front of the player and shakes the ground.', 'Medium shot. The champion bows and the giant dragon lowers its head.'],
    elenco: { protagonist: ser(null, 'player', 'human', 'male'), supporting: [ser(null, 'dragon', 'creature')], places_and_orgs: [] }, assunto: 'a giant dragon',
    nao: [/the champion/i], sim: ['The player bows and the ', 'dragon lowers its head'], assuntoSoEm: [1, 2] },
  // dois papéis com "the": sem frase que diga que são um só, ficam os dois (GPT 26/12: "the knight rescues the knight")
  { id: 'cavaleiro e menina', idea: 'The knight rescues the girl. The girl hugs the knight. The village sings all night.',
    falas: ['The knight rescues the girl from a burning tower.', 'The girl hugs the knight, and the smoke clears.', 'The village sings all night, and nobody sleeps.'],
    planos: ['Low angle. The knight carries the girl out of a burning tower.', 'Medium shot. The girl hugs the knight on a stone bridge.', 'Wide shot. The girl sings by a bonfire in the middle of the village.'],
    elenco: { protagonist: ser(null, 'knight', 'human', 'male'), supporting: [ser(null, 'girl', 'human', 'female')], places_and_orgs: [] },
    nao: [/knight (?:carries|hugs|and) the knight/i], sim: ['The knight carries the girl', 'The girl hugs the knight', 'The girl sings by a bonfire'] },
  { id: 'nome sem descrição', idea: 'Nico is a courier. He finds a silver whistle in an old box, and the whole city goes quiet when he blows it.',
    falas: ['Nico, a courier, finds an old box on the last day of the year.', 'Inside there is a silver whistle, and Nico blows it once.', 'The whole city goes quiet, and Nico hears his own name.'],
    planos: ['Medium shot. Nico opens an old wooden box on a wet street at night.', 'Close-up. Nico lifts a silver whistle to his lips under a street lamp.', 'Wide shot. Nico stands still in the middle of a silent avenue full of stopped cars.'],
    elenco: { protagonist: ser('Nico', 'courier', 'human', 'male'), supporting: [], places_and_orgs: [] }, casting: MOLDE + ', a silver whistle hanging from his neck',
    nao: [/whistle hanging/i], naCena: [/wavy chestnut|dark blue jacket/i], sim: ['Nico lifts a silver whistle to his lips'] },
]
async function filmar(h, source) {
  const r = await pedirFilme({ email: 'a@example.org', source, idea: h.idea, script: h.falas.map((f, i) => ['HOOK', 'MICRO REWARD 1', 'PAYOFF'][i] + ': [Pexels: ' + h.planos[i].replace(/^[^.]*\. /, '').split(' ').slice(0, 9).join(' ').replace(/[.,]$/, '') + '] ' + f).join('\n\n'), folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined },
    iaAntes: (t, c) => { const js = c.response_format?.json_schema?.name; return /return its CAST/.test(t) ? JSON.stringify(h.elenco) : /You are the casting director/.test(t) ? JSON.stringify({ characters: [...new Set([...String(c.messages.at(-1).content).matchAll(/^- (.+?) \((human|animal|creature)\)/gmu)].map((m) => m[1]))].map((n) => ({ name: n, description: h.casting ?? (/dragon/.test(n) ? 'a giant dragon with emerald scales and amber eyes, a distinctive golden bell hangs from its neck' : 'a sturdy figure with a round face and brown eyes, a distinctive golden bell hangs from the belt') })) }) : /You are a cinematographer/.test(t) ? JSON.stringify({ descriptions: h.planos }) : /continuity supervisor/.test(t) ? '{"scenes":[]}' : /inspect ONE still/.test(t) ? JSON.stringify({ seen: 'x', medium: 'photo', people_visible: 1, subject_kind_ok: true })
      : js === 'sujeito_do_pedido' && h.assunto ? JSON.stringify({ reasoning: 'dragon', word_use: 'literal', subject: h.assunto, subject_visual_no_people: h.assunto, subject_visual: h.assunto, head_noun: 'dragon', kind: 'creature', has_human: false, real_person: false, mention_words: ['dragon'], request_language: 'en' }) : null } })
  assert.equal(r.status, 200, h.id + ' ' + JSON.stringify(r.json).slice(0, 200))
  const linhas = r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt).join('\n').split('\n').filter((l) => /\(shot \d+, hard cut\)/.test(l)), fotos = r.envios.filter((x) => /fal-ai\/(?:flux|nano)/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt), foto = r.envios.some((x) => /gemini-omni[^ ]*image-to-video/.test(x))
  return { linhas, fotos, foto }
}
async function defeitos(h, source) {
  const e = [], { linhas, fotos, foto } = await filmar(h, source); assert.equal(linhas.length, 3, h.id)
  for (const re of h.nao) { linhas.forEach((l, i) => { if (re.test(l)) e.push(`${h.id} · cena ${i + 1} diz "${re.exec(l)[0]}"`) }); if (fotos.some((f) => re.test(f))) e.push(`${h.id} · foto diz "${re.exec(fotos.find((f) => re.test(f)))[0]}"`) }
  for (const re of foto ? h.naCena ?? [] : []) linhas.forEach((l, i) => { if (re.test(l)) e.push(`${h.id} · cena ${i + 1} inventa "${re.exec(l)[0]}" com a foto pronta`) })
  for (const s of h.sim) if (!linhas.some((l) => l.includes(s))) e.push(`${h.id} · perdeu a ação "${s}"`)
  if (h.quem && foto && !h.quem.test(linhas[2])) e.push(`${h.id} · a última cena não aponta para a pessoa da foto`)
  if (h.assuntoSoEm) linhas.forEach((l, i) => { if (/Main subject clearly visible/.test(l) && !h.assuntoSoEm.includes(i)) e.push(`${h.id} · o assunto na cena ${i + 1}, antes da hora`) })
  for (const l of linhas) { const n = [...l.matchAll(/Identity: ([^,.]+)/g)].map((m) => m[1].toLowerCase()); if (new Set(n.map((x) => x.split(' ').pop())).size !== n.length) e.push(`${h.id} · duas fichas da mesma pessoa: ${n.join(' | ')}`) }
  return [...new Set(e)]
}
if (process.env.SO_LISTA) { for (const h of HISTORIAS) { const a = await defeitos(h, (r, t) => (r === IDEIA ? t.replace("ModoElencoDaIdeia2612 = 'public'", "ModoElencoDaIdeia2612 = 'off'") : t)), d = await defeitos(h); console.log(h.id, 'antes', a.length, 'depois', d.length); for (const x of a) console.log('   antes: ' + x); for (const x of d) console.log('   DEPOIS: ' + x) } process.exit(0) }
/** As regras, frase por frase. */
async function regras(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), M = L('@/' + IDEIA), P = L('@/' + PLANO), C = HISTORIAS[0].idea
  for (const [h, n, certo] of [[C, 'horse', true], [C, 'the horse', true], [C, 'dragon', false], ['He has no horse. Then a horse appears.', 'horse', false], ['Ele não tem nada, nem um cavalo.', 'cavalo', true], ['A man without a dog walks.', 'dog', true], ['No one saw the dog.', 'dog', false], ['The dog has no owner.', 'dog', false], ['The horse is not a dog.', 'horse', false], ['Nothing here.', 'horse', false]]) assert.equal(M.negadoNaHistoria2612(h, n), certo, n + ' em ' + h)
  for (const [h, papel, ap] of [[C, 'knight', ['coward']], ['A young baker finds a key.', 'baker', []], ['The boys run home.', null, null], ['One morning, a lonely fisherman catches a fish. The poor man cries.', 'fisherman', []], ['The storm was strong.', null, null], ['A knight walks. A coward runs. The hero smiles.', 'knight', []], ['The worst player walks. A giant dragon lands. The champion bows.', 'player', []], ['The player walks. The player becomes the champion. The champion bows.', 'player', ['champion']], ['The knight rescues the girl. The girl hugs the knight.', 'knight', []], ['The knight was a coward. The knight fights the coward.', 'knight', []], ['The knight enters the arena. The champion laughs.', 'knight', []], ['The knight was a brave man. The man wins.', 'knight', ['man']], ['The knight was a brave man. Another man wins.', 'knight', []]]) { const p = M.protagonistaDaAbertura2612(h); assert.equal(p, papel, h); if (p) assert.deepEqual(J(M.apelidosDe2612(h, p)), ap, h) }
  const A = 'An artist paints ships. Her father cries in the front row.'; assert.ok(M.apelidosDe2612(A, 'artist').includes('daughter'))
  assert.equal(M.comUmNomeSo2612('The daughter smiles. His daughter waves. Her father cries.', 'artist', M.apelidosDe2612(A, 'artist')), 'The artist smiles. The artist waves. Her father cries.')
  assert.ok(!M.apelidosDe2612('An artist paints. Her father cries. Her daughter sings.', 'artist').includes('daughter'), 'a história tem uma filha de verdade')
  assert.equal(M.comUmNomeSo2612('The coward runs.', 'Ruth', ['coward']), 'Ruth runs.')
  assert.equal(M.comUmNomeSo2612('The knight stands while the coward runs. The coward falls.', 'knight', ['coward']), 'The knight stands while the coward runs. The knight falls.')
  // "her" só é a protagonista quando não há outra pessoa na história
  for (const h of ['An artist paints a girl. Her father cries.', 'An artist meets Maria. Her father cries.', 'An artist sings. Maria smiles. Her father cries.', 'The artist rescues the boy. His father cries.']) assert.deepEqual(J(M.apelidosDe2612(h, 'artist')), [], h)
  assert.deepEqual(J(M.apelidosDe2612('An artist paints ships. His father cries.', 'artist')).sort(), ['child', 'son', 'stepson'])
  assert.deepEqual(J(M.apelidosDe2612(M.soAHistoria2612('An artist paints ships', 'For ten years an artist works. Her father cries.'), 'artist')).includes('daughter'), true, 'ideia sem ponto final')
  const F = (nome, canonica, origem = 'modelo') => ({ nome, nucleo: nome.replace('the ', ''), canonica, origem, tipo: 'humano', genero: 'man', protagonista: true })
  assert.equal(M.semObjetoDaHistoria2612(F('the dragon', 'the dragon, a giant dragon with emerald scales and amber eyes, a distinctive golden bell hangs from its neck; a living creature'), C).canonica, 'the dragon, a giant dragon with emerald scales and amber eyes; a living creature')
  for (const x of [F('Tom', 'Tom, a man with a golden bell', 'autor'), F('Tom', 'Tom, as the request describes: a man with a golden bell'), F('Tom', 'Tom, a man with brown hair, wearing a green coat')]) assert.equal(M.semObjetoDaHistoria2612(x, C), x, 'o que o cliente escreveu, e o que a história não cita, ficam')
  { const I = F('Irene', 'Irene, a woman in their late sixties with curly black hair, round face, wearing a green coat'); assert.equal(M.semObjetoDaHistoria2612(I, 'A woman called Irene is late again. The face of the clock is black.'), I, 'idade, rosto e cor não são objeto') }
  for (const [de, para] of [["The dragon bows its head, exclaiming, 'Master!'", 'The dragon bows its head.'], ['She smiles and says: "Come in." Then she opens the door.', 'She smiles. Then she opens the door.'], ['He whispers "run" to the boy', 'He gestures to the boy'], ['He turns. "Who is there?" The door opens.', 'He turns. The door opens.'], ["The baker's oven glows, it's warm.", null], ["Ruth's cat looks at Ruth's shoes.", null], ['A sign that says "OPEN" hangs.', null]]) assert.equal(M.semFalaNaCena2612(de), para ?? de)
  const p1 = 'Photoreal film. Main subject clearly visible in frame: a giant dragon. A player walks.', p2 = 'Main subject clearly visible in frame: a giant dragon. The dragon lands.'
  assert.equal(M.semAssuntoAdiantado2612(p1, [p1, p2]), 'Photoreal film. A player walks.'); assert.equal(M.semAssuntoAdiantado2612(p2, [p1, p2]), p2); assert.equal(M.semAssuntoAdiantado2612(p1, [p1]), p1, 'nenhuma cena mostra: fica')
  // D9: a foto já mostra a pessoa; a ficha inventada não a descreve de novo, a do pedido sim, e quem só entra depois fica com a ficha
  const N = F('Nico', 'Nico, ' + MOLDE), R = F('Ruth', 'Ruth, as the request describes: a woman with grey hair'), D = { ...F('the dragon', 'the dragon, a green dragon'), tipo: 'criatura' }, film = (a, b) => 'Film.\n0-5 s (shot 1, hard cut): ' + a + ' no readable text.\n5-9 s (shot 2, hard cut): ' + b + ' no readable text.'
  const com = (a, b, foto) => P.blocoFiel2612(film(a, b), [N, R, D], 'public', foto).split('\n')[2]
  assert.ok(com('Nico walks.', 'Nico runs.', true).includes('Identity: Nico, exactly the same person as in the opening image.')); assert.ok(com('Nico walks.', 'Nico runs.', false).includes('wavy chestnut'))
  assert.ok(com('Ruth walks.', 'Ruth runs.', true).includes('a woman with grey hair')); assert.ok(com('Nico walks.', 'The dragon lands.', true).includes('the dragon, a green dragon'))
}
await regras()
for (const h of HISTORIAS) assert.deepEqual(await defeitos(h), [], h.id)
const muda = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  [muda(IDEIA, "ELENCO_DA_IDEIA_2612: ModoElencoDaIdeia2612 = 'public'", "ELENCO_DA_IDEIA_2612: ModoElencoDaIdeia2612 = 'off'"), ['cavaleiro']], [muda(IDEIA, 'vezes.length > 0 && vezes.every(', 'vezes.some('), null], [muda(IDEIA, 'for (const k of parentescoDe2612(historia, papel, [...achados])) achados.add(k)', ''), ['artista']],
  [muda(IDEIA, 'if (temOutraPessoa(historia, papel, iguais)) return []', ''), null], [muda(IDEIA, '(i > 0 || generoDoNome(n) !== null)', 'i > 0'), null], [muda(IDEIA, 'if (frases.some((s) => naFrase(s, papel) && naFrase(s, a))) achados.delete(a)', ''), null], [muda(IDEIA, '(naFrase(frase, papel) ? frase :', '(false ? frase :'), null], [muda(IDEIA, '/^her$/iu.test(de) ? HOMEM : /^his$/iu.test(de) ? MULHER : /^$/u', '/^$/u'), null], [muda(IDEIA, '  for (const k of parentescoDe2612(', "  for (const m of historia.matchAll(new RegExp('(?<![\\\\p{L}])the\\\\s+(' + APELIDOS + ')(?![\\\\p{L}])', 'giu'))) achados.add(m[1].toLowerCase())\n  for (const k of parentescoDe2612("), ['cavaleiro e menina']], [muda(IDEIA, "if (f.origem === 'autor' || f.canonica.includes(DO_PEDIDO_2612)) return f", ''), null], [muda(IDEIA, 'return !mostra(plano) && todos.some(mostra)', 'return !mostra(plano)'), null],
  [muda(IDEIA, " : ' gestures' + (p ?? '')", " : p ?? ''"), null], [muda(PLANO, "a.naAbertura?.includes(f.nome) && !f.canonica.includes(DO_PEDIDO_2612)", 'a.naAbertura?.includes(f.nome)'), null], [muda(PLANO, "const naAbertura = comAbertura ?", 'const naAbertura = false ?'), null],
  [muda(ROTA, 'blocoFiel2612(textoDaIdeia2612(p), elencoDoPlano2612(), undefined, comFoto2612)', 'blocoFiel2612(p, elencoDoPlano2612(), undefined, comFoto2612)'), ['cavaleiro']], [muda(ROTA, 'fotoFiel2612(textoDaIdeia2612(limpo2612), elencoDoPlano2612())', 'fotoFiel2612(limpo2612, elencoDoPlano2612())'), ['cavaleiro', 'artista']],
]
const vivos = []
for (const [i, [m, quais]] of MUTANTES.entries()) { const source = (r, t) => (m[r] ? m[r] : t.replace(/\r\n/g, '\n')); let caiu = false; if (quais) { for (const id of quais) if ((await defeitos(HISTORIAS.find((h) => h.id === id), source)).length) { caiu = true; break } } else try { await regras(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: elenco da ideia (${HISTORIAS.length} histórias, ${MUTANTES.length} contraprovas reprovadas)`)
