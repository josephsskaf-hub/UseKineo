// KINEO-ROUPA-DA-DECADA-2612 — guardião offline: a ficha não veste a pessoa com a roupa do outro; sem prova, ou com prova dos dois lados, a lista de sempre.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/roupaDaDecada2612.ts', TRAVA = 'lib/cinematic/elencoTrava.ts'
const mundo = (troca = null) => {
  const L = createOfflineLoader({ source: (rel, t) => {
    const s = t.replace(/\r\n/g, '\n')
    if (!troca || rel !== troca[0]) return s
    assert.equal(s.split(troca[1]).length, 2, 'alvo único: ' + troca[1])
    return s.replace(troca[1], () => troca[2])
  } })
  return { M: L(MOD), T: L(TRAVA), E: L('lib/cinematic/elencoEpoca.ts') }
}
const D20 = '1920s dress: cloche hats, drop-waist dresses, double-breasted suits, newsboy caps', MOCA = '1920s dress: cloche hats, drop-waist dresses', MOCO = '1920s dress: double-breasted suits, newsboy caps'
// [ficha, nome, gênero que a ficha traz, o que sai]
const CASOS = [
  ['Zed, a tall young woman with a black bun', 'Zed', null, MOCA], ['Zed, an old man with a grey beard', 'Zed', null, MOCO], ['Zed, a ten-year-old schoolgirl with braids, holding a photograph of a missing brother', 'Zed', null, MOCA],
  ['Zed, tall, thin, bearded man', 'Zed', null, MOCO], ['Zed, woman with short dark hair', 'Zed', null, MOCA], ['Zed, a young woman wearing a blue dress', 'Zed', null, MOCA],
  ['Zed, exactly as the author wrote; as the request describes: slim young woman with a loose auburn braid', 'Zed', null, MOCA],
  ['Max, with short hair', 'Max', null, MOCO], ['Max, a smiling young man', 'Max', null, MOCO],
  ['Zed, with short hair', 'Zed', 'woman', MOCA], ['Maria, with short hair', 'Maria', null, MOCA], ['Zed, her grandson', 'Zed', 'man', MOCO], ['Zed, a baker', 'Zed', 'man', MOCO],
  // ninguém diz: a lista inteira
  ['Zed, with short hair', 'Zed', null, D20], ['Zed, ten years old, helping her grandfather button his coat', 'Zed', null, D20], ['Zed, ten years old, beside her grandfather, an elderly man with a cane', 'Zed', null, D20], ['Zed, ten years old, next to Maria, an old woman', 'Zed', null, D20],
  ['Zed, her grandson, wearing his father’s coat', 'Zed', null, D20], ['Zed, loved by every girl', 'Zed', null, D20], ['Zed, not a man', 'Zed', null, D20], ['Zed, a woman and her son', 'Zed', null, D20], ['Zed, son of a widow', 'Zed', null, D20], ['Zed, dressed as a woman', 'Zed', null, D20], ['Zed, a boy scout leader', 'Zed', null, D20], ['Zed, carrying a wounded man', 'Zed', null, D20], ['Zed, small, guarding one old man', 'Zed', null, D20], ['Zed, tired, her lost boy', 'Zed', null, D20],
  // dois discordam: a lista inteira
  ['Max, a smiling young woman wearing a blue dress', 'Max', null, D20], ['Max, tired, her coat too big', 'Max', null, D20], ['Maria, a smiling old man', 'Maria', null, D20],
  ['Max, a young woman wearing a blue dress', 'Max', null, D20], ['Maria, an old man with a grey beard', 'Maria', null, D20], ['Zed, a tall young woman', 'Zed', 'man', D20], ['Maria, tall', 'Maria', 'man', D20],
]
function prova(g) {
  const roupa = (lista, ficha, nome, genero) => g.M.roupaDeQuem2612(lista, { ficha, nome, genero, generoDoNome: g.E.generoDoNome(nome) })
  assert.equal(g.E.generoDoNome('Zed'), null); assert.equal(g.E.generoDoNome('Maria'), 'woman'); assert.equal(g.E.generoDoNome('Max'), 'man')
  for (const [ficha, nome, genero, quer] of CASOS) assert.equal(roupa(D20, ficha, nome, genero), quer, ficha + ' · ' + genero)
  assert.equal(roupa('1960s dress: slim suits with skinny ties, shift dresses, beehive and bouffant hair, horn-rimmed glasses', 'Zed, a boy with freckles', 'Zed', null), '1960s dress: slim suits with skinny ties, horn-rimmed glasses')
  assert.equal(roupa('1970s dress: flared trousers, wide collars', 'Zed, a woman', 'Zed', null), '1970s dress: flared trousers, wide collars')
  // na ficha de verdade, pela função que a rota usa
  const epoca = g.E.epocaDaHistoria('In 1931 a storm hits the coast.')
  const veste = (nome, canonica, genero = null) => g.T.fichaNaEpoca({ nome, tipo: 'humano', origem: 'autor', canonica, genero }, epoca).canonica
  assert.ok(veste('Zed', 'Zed, a tall young woman with a loose black bun').endsWith('clothing (1930s dress: bias-cut dresses, wool overcoats)'))
  assert.ok(veste('Zed', 'Zed, tall', 'man').endsWith('clothing (1930s dress: fedoras, wide-lapel suits, wool overcoats)'))
  assert.ok(veste('Zed', 'Zed, tall').endsWith('clothing (1930s dress: fedoras, wide-lapel suits, bias-cut dresses, wool overcoats)'))
}
prova(mundo())
const off = mundo([MOD, "ROUPA_DA_DECADA_2612: ModoRoupaDaDecada2612 = 'public'", "ROUPA_DA_DECADA_2612: ModoRoupaDaDecada2612 = 'off'"])
for (const [ficha, nome, genero] of CASOS) assert.equal(off.M.roupaDeQuem2612(D20, { ficha, nome, genero, generoDoNome: off.E.generoDoNome(nome) }), D20, 'desligado')
const MUTANTES = [
  [MOD, 'ditos.size !== 1', 'ditos.size < 1'], [MOD, 'pessoa.genero, pessoa.generoDoNome,', 'pessoa.generoDoNome,'], [MOD, 'pessoa.genero, pessoa.generoDoNome,', 'pessoa.genero,'], [MOD, 'const abertura = quemPelaAbertura2612(pessoa.ficha, pessoa.nome)', 'const abertura = null as Quem'],
  [MOD, "ditos.has('woman') ? DELE : DELA", 'DELE'], [MOD, '|[\\p{L}-]+ing)[\\s,]', ')[\\s,]'], [MOD, 'his|her|their|my|your|our|', ''], [MOD, '(?=\\s+(?:with|in|wearing|of|who|aged)\\s|\\s*[,.;]|\\s*$)', ''], [MOD, '/as the request describes:', '/nunca:'],
  [MOD, "pessoa.generoDoNome === 'man' ? FALA_DELA : FALA_DELE", 'FALA_DELA'], [MOD, "pessoa.generoDoNome === 'man' ? FALA_DELA : FALA_DELE", 'FALA_DELE'],
  [TRAVA, 'genero: f.genero ?? null, ', 'genero: null, '],
]
let caiu = 0
for (const m of MUTANTES) { let passou = true; try { prova(mundo(m)) } catch (e) { if (/alvo único/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova passou: ' + m[1].slice(0, 70)); caiu++ }
console.log(`ok: roupa da década (${CASOS.length} fichas, ${caiu}/${MUTANTES.length} contraprovas reprovadas)`)
