// KINEO-TEXTO-SEM-ROSTO-2512 — filme sem rosto: a negação fica inteira, o grupo sai com o nome certo e ninguém de costas "sorri para a câmera". Offline, frases inventadas.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/textoSemRosto2512.ts', POL = 'lib/cinematic/visualPromptPolicy.ts'
const carrega = (troca) => createOfflineLoader({ source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
} })
const CASOS = {
  'An empty kitchen at dawn, no other characters, no animals, no people, no added props.': 'An empty kitchen at dawn, no other characters, no animals, no people, no added props.',
  'A dim road without people.': 'A dim road without people.',
  'A group of people in parkas watch the sun rise over the ice.': 'A group of people seen from behind in parkas watch the sun rise over the ice.',
  'A busy market filled with people carrying baskets.': 'A busy market filled with people seen from behind carrying baskets.',
  'A band plays to a cheering crowd of fans.': 'A band plays to a cheering crowd of fans seen from behind.',
  'A crowd of people waves flags.': 'A crowd of people seen from behind waves flags.',
  'A family in thick parkas smiles at the first sunrise, their faces lit gold.': 'A family seen from behind as distant silhouettes in thick parkas looks at the first sunrise.',
  'A man and a woman stand on a pier, both smiling, with waves behind them.': 'A man and a woman seen from behind as distant silhouettes stand on a pier, with waves behind them.',
  'A woman with a warm smile opens a door.': 'A woman seen in silhouette from behind opens a door.',
  'A man smiles softly and opens a book.': 'A man seen in silhouette from behind opens a book.',
  'A young woman smiles enthusiastically at the camera in a modern home.': 'A young woman seen in silhouette from behind in a modern home.',
  'A boy grinning at his friends on the beach.': 'A boy seen in silhouette from behind looking at his friends on the beach.',
  'A woman, holding a pen, demonstrating its colors with a smile.': 'A woman, seen only as hands in close-up, holding a pen, demonstrating its colors.',
  'People gather around a fire. Their eyes shine in the dark.': 'People seen from behind as distant silhouettes gather around a fire.',
}
// sem os três casos, o texto de hoje não muda uma letra
const IGUAIS = ['A statue of a rider seen from behind, his face worn by rain.', 'Children walk to school along a snowy road.', 'A crowd cheers in a stadium under bright lights.', 'A man counts coins at a wooden table.', 'A close-up of a man and a woman standing by a lake.', "A man's hands hold a map.", 'A lamp glows on a table, its face cracked.', 'A clock face shows midnight, its eyes painted blue.', 'Napoleon stands on a hill.', 'A foggy pier at night.', 'An old photograph lies on a desk.']
const antes = carrega([MOD, "ModoTextoSemRosto2512 = 'public'", "ModoTextoSemRosto2512 = 'off'"])(POL)
function prova(troca) {
  const M = carrega(troca)(POL)
  for (const [v, quero] of Object.entries(CASOS)) assert.equal(M.sujeitoSemRosto(v), quero)
  for (const v of IGUAIS) assert.equal(M.sujeitoSemRosto(v), antes.sujeitoSemRosto(v))
  // a promessa continua: ninguém volta a aparecer de frente, e o que sai não muda ao passar de novo na negação
  for (const v of Object.keys(CASOS)) { const s = M.sujeitoSemRosto(v); if (/\b(?:people|family|crowd|man|woman)\b/i.test(v) && !/\b(?:no|without) (?:other |any )?people/.test(v)) assert.match(s, /from behind|only as hands/); assert.doesNotMatch(s, /smil|their faces|[\u0000-\u0008\uE000-\uF8FF]/i); assert.doesNotMatch(s, /of a distant silhouetted figure/) }
  // o plano inteiro do filme sem rosto leva a frase nova e a mesma cauda
  const P = { mode: 'documentary_faceless', style: { look: 'photoreal', lookPhrase: 'photorealistic, ultra-detailed', suffix: '' }, aspect: '9:16' }
  const plano = M.buildClassicVisualPrompt('A group of people watch a harbor.', P); assert.match(plano, /A group of people seen from behind watch a harbor/); assert.match(plano, /no foreground human faces/)
  const historia = 'A group of people smile at a harbor, their faces lit gold.'; assert.ok(M.buildClassicVisualPrompt(historia, { ...P, mode: 'character_story' }).includes('their faces lit gold')) // filme com personagem: intocado
}
assert.notEqual(antes.sujeitoSemRosto('A group of people wait.'), 'A group of people seen from behind wait.')
prova()
const contra = [
  [MOD, "ModoTextoSemRosto2512 = 'public'", "ModoTextoSemRosto2512 = 'off'"],
  [MOD, '.replace(NEGACAO, (m: string) => guarda(m))', ''],
  [MOD, '    .replace(MULTIDAO, (m: string) => { deCostas = true; return guarda(`${m} seen from behind`) })\n', ''],
  [MOD, "deCostas = true; return `${pede} ${guarda(`${grupo} seen from behind`)}`", "deCostas = true; return `${pede} ${guarda(grupo)}`"],
  [MOD, "i === 0 || !ROSTO.test(p) || ", 'i >= 0 || '],
  [MOD, "(DE_COSTAS.test(t) && !DE_COSTAS.test(original))", 'true'],
  [MOD, "'gi'), 'looks $2')", "'gi'), 'smiles $2')"],
  [MOD, '(?:camera|viewer|lens)', '(?:viewer|lens)'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
console.log(`ok: texto sem rosto (${contra.length}/${contra.length} contraprovas reprovadas)`)
