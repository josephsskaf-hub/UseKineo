// KINEO-OBJETO-E-ROUPA-2612 — guardião offline: a garrafa de vidro continua de vidro, e a ficha não veste a pessoa com a roupa do outro.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/objetoERoupa2612.ts', SUP = 'lib/cinematic/superficieSemTexto.ts', TRAVA = 'lib/cinematic/elencoTrava.ts'
const mundo = (troca = null) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    const s = t.replace(/\r\n/g, '\n')
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { M: L(MOD), S: L(SUP), T: L(TRAVA), E: L('lib/cinematic/elencoEpoca.ts'), K: L('lib/cinematic/cenaKling4.ts'), st: L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('x') }
}
const LISA = 'every bottle, box and package is one plain solid colour', MATERIAL = 'every bottle, box and package keeps its described material and colour, unprinted'
function prova(g) {
  for (const t of ['She lifts a blue glass bottle.', 'An old leather package on a table.', 'Two old clay jars by the well.', 'A bottle made of dark glass on the sand.']) { const f = g.S.frasesDeSuperficie(t); assert.ok(f.includes(MATERIAL) && !f.includes(LISA), t) }
  for (const t of ['Bottles on a pharmacy shelf.', 'A blue package on a chair.', 'She opens a package near the glass door.', 'Through the glass door she carries one more package.', 'Pill bottles in a row.']) { const f = g.S.frasesDeSuperficie(t); assert.ok(f.includes(LISA) && !f.includes(MATERIAL), t) }
  assert.deepEqual([...g.S.frasesDeSuperficie('A lamp on a hill.')], [])
  // a frase entra uma vez e o plano que perde a imagem própria sabe tirá-la
  const plano = 'She lifts a blue glass bottle, no readable text, letters. Every bottle, box and package keeps its described material and colour, unprinted.'
  assert.equal(g.S.semSuperficieAlheia0412(plano), plano)
  assert.ok(!g.S.semSuperficieAlheia0412(plano.replace('a blue glass bottle', 'a lamp')).includes('keeps its described'))
  for (const op of [undefined, { gemini: true }]) { const p = g.K.promptDaCenaKling4('Film visual medium: photorealistic, ultra-detailed. photorealistic, ultra-detailed. She lifts a blue glass bottle, no readable text, letters, numbers, labels or signage anywhere in the frame.', g.st, 1, false, op); assert.equal(p.split('keeps its described material and colour, unprinted').length, 2, p); assert.ok(!/plain solid colour/.test(p)) }
  const L = (d, t, n = null) => g.M.roupaDeQuem2612(d, t, n)
  const D30 = '1930s dress: fedoras, wide-lapel suits, bias-cut dresses, wool overcoats'
  assert.equal(L(D30, 'a tall young woman with a black bun'), '1930s dress: bias-cut dresses, wool overcoats')
  assert.equal(L(D30, 'an old man with a grey beard'), '1930s dress: fedoras, wide-lapel suits, wool overcoats')
  assert.equal(L(D30, 'tall, with short black hair', 'woman'), '1930s dress: bias-cut dresses, wool overcoats')
  assert.equal(L(D30, 'tall, with short black hair'), D30); assert.equal(L(D30, 'a woman and her son'), D30)
  // só o que a ficha diz da pessoa: parente citado, foto na mão e "filho de" não trocam a roupa dela; prova dos dois lados = a lista inteira
  const D20 = '1920s dress: cloche hats, drop-waist dresses, double-breasted suits, newsboy caps', MOCA = '1920s dress: cloche hats, drop-waist dresses', MOCO = '1920s dress: double-breasted suits, newsboy caps'
  for (const [f, n, quer] of [
    ['Maria, a ten-year-old schoolgirl with braids, holding a photograph of a missing brother', 'woman', MOCA], ['Zed, a ten-year-old schoolgirl with braids, holding a photograph of a missing brother', null, MOCA],
    ['a small child with braids, holding a photograph of a missing brother', null, D20], ['Maria, holding a photograph of her father, a soldier, a tall man', 'woman', MOCA],
    ['Tom, a schoolboy of eight, whose mother and sister work at the mill', 'man', MOCO], ['Tom, eight, son of a widow', 'man', MOCO], ['a tired widow, mother of three boys', null, MOCA],
    ['Maria, exactly as the author wrote; as the request describes: tall young woman with a loose bun, next to an old man', 'woman', MOCA], ['a fisherman in a wool coat, looking for his daughter', null, MOCO],
    ['Zed, exactly as the author wrote; origin: an American person; as the request describes: tall young woman with a loose bun', null, MOCA],
    ['Zed, ten years old, carrying a wounded soldier, a tired man', null, D20],     ['Zed, ten years old, beside her grandfather, an elderly man with a cane', null, D20], ['Zed, ten years old, next to Maria, an old woman', null, D20], ['Zed, ten years old, with two friends, a tall boy', null, D20], ['Zed, his grandfather gone, an elderly woman', null, D20], ['Zed, ten years old, with her parents. A tired man', null, D20],
    ['Zed, a schoolgirl beside her grandfather, an elderly man with a cane', null, MOCA], ['Zed, with short hair, an old man', null, MOCO], ['a woman, a man', null, D20],
    ['Zed, ten years old, helping her grandfather button his coat', null, D20], ['Zed, ten years old, helps her grandfather', null, D20], ['Zed, ten years old, dressed by her mother, a tired woman', null, D20], ['Zed and his father', null, D20], ['Zed, loved by every girl', null, D20], ['Zed, tall, not a man', null, D20],
    ['Zed, a smiling young woman, holding a baby boy', null, MOCA], ['Zed, tall boy', null, MOCO], ['a woman', null, MOCA],
    ['Zed, her grandson, wearing his father’s coat', null, MOCO], ["Zed, her grandson, wearing his father's coat", null, MOCO], ['Noor, his granddaughter, ten years old', null, MOCA], ['Zed, her stepson, tall', null, MOCO], ['Zed, his godmother, sixty', null, MOCA],
    ['Zed, ten years old, her coat too big', null, D20], ['Zed, short hair, his boots muddy', null, D20], ['Zed, her great-grandson and her granddaughter', null, D20],
    ['Maria, an old man with a grey beard', 'woman', D20], ['a man dressed as a woman', null, D20],
  ]) assert.equal(L(D20, f, n), quer, f)
  assert.equal(L('1960s dress: slim suits with skinny ties, shift dresses, beehive and bouffant hair, horn-rimmed glasses', 'a boy with freckles'), '1960s dress: slim suits with skinny ties, horn-rimmed glasses')
  assert.equal(L('1970s dress: flared trousers, wide collars', 'a woman'), '1970s dress: flared trousers, wide collars')
}
prova(mundo())
// na ficha de verdade, pela função que a rota usa
const g = mundo(), T = g.T
const nomeFn = Object.keys(T).find(k => typeof T[k] === 'function' && /epoca/i.test(k) && /ficha/i.test(k))
assert.ok(nomeFn, 'a função da época na ficha existe')
const epoca = g.E.epocaDaHistoria('In 1931 a storm hits the coast.')
const vestida = T[nomeFn]({ nome: 'Ida', tipo: 'humano', origem: 'autor', canonica: 'Ida, a tall young woman with a loose black bun' }, epoca).canonica
assert.ok(/1930s hairstyle and clothing \(1930s dress: bias-cut dresses, wool overcoats\)/.test(vestida), vestida)
const off = mundo([MOD, "OBJETO_E_ROUPA_2612: ModoObjetoERoupa2612 = 'public'", "OBJETO_E_ROUPA_2612: ModoObjetoERoupa2612 = 'off'"])
assert.ok(off.S.frasesDeSuperficie('She lifts a blue glass bottle.').includes(LISA)); assert.ok(/fedoras/.test(off.T[nomeFn]({ nome: 'Ida', tipo: 'humano', origem: 'autor', canonica: 'Ida, a tall young woman' }, epoca).canonica))
const MUTANTES = [
  [SUP, ' && recipienteComMaterial2612(p)', ' && false'], [SUP, '    EMBALAGEM_DO_MATERIAL_2612, // KINEO-OBJETO-E-ROUPA-2612\n', ''],
  [MOD, 'person$/u.test(trecho.trim())) continue', 'person$/u.test(trecho.trim())) return r'], [MOD, 'if (GESTO.test(trecho)) return r', ''], [MOD, 'OUTRA_PESSOA.test(resto) || ', ''], [MOD, " || /(?<![\\p{L}])\\p{Lu}\\p{Ll}/u.test(n === 0 && !corte ? '' : resto)", ''], [MOD, 'mulher === homem ? null :', 'mulher === homem ? generoDoNome :'], [MOD, " || generoDoNome === 'woman'", ''], [MOD, 'if (m?.[1]) r.mulher = true', ''], [MOD, 'if (m?.[2]) r.homem = true', ''], [MOD, '(?:school|cow|flower|news|show)?girl', 'girl'],
  [MOD, '(?!(?:an?|the|his|her|their|my|your|our|and|or|as|not|like)\\s)', ''], [MOD, '(?:great-)?(?:grand|step|god)?(?:son|father)', '(?:son|father)'],
  [MOD, "quem === 'woman' ? DELE : DELA", 'DELE'], [MOD, String.raw`\s+(?:[a-z-]+\s+){0,2}${'${RECIPIENTE}'}\b|`, String.raw`[^.]*${'${RECIPIENTE}'}\b|`],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { prova(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 70)); caiu++ }
console.log(`ok: objeto e roupa (${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
