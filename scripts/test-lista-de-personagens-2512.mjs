// KINEO-LISTA-DE-PERSONAGENS-2512 — a pessoa descrita em lista no pedido ("OWEN (Main Character): Teenage boy with…") chega à ficha. Offline, histórias inventadas.
// Executa o leitor e a ficha reais; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/listaDePersonagens2512.ts', FICHA = 'lib/cinematic/fichaDoPedido.ts'
const carregador = (troca) => createOfflineLoader({ source: (r, texto) => {
  if (!troca || r !== troca[0]) return texto
  const t = texto.replace(/\r\n/g, '\n')
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 70))
  return t.replace(troca[1], () => troca[2])
} })
const PEDIDO = `THE LAST LIGHTHOUSE

Duration: 60 seconds
Visual style: 3D animation with expressive characters, a red coat of paint on every door.

CHARACTERS

OWEN (Main Character): Teenage boy with black hair, red raincoat, grey pants, and white sneakers. Curious, clever, and brave.

- **Mira**: girl with a brown braid of hair, yellow hoodie, and dark pants. Owen's best friend.
THE KEEPER: Mysterious man wearing a black suit and silver mask. Controls the lamp.
Father – tall man, thick moustache, green sweater.
MAIN CHARACTER — PILAR:
A nine-year-old girl with curly hair and a blue apron.

SCENE 1
OWEN: The black coat is gone, I saw it.
MIRA: "My red hat!"
KEEPER: Then he opens the door in his coat.
`
const ficha = (nome, canonica, mais = {}) => ({ nome, tipo: 'humano', nucleo: nome, genero: null, canonica, protagonista: false, origem: 'modelo', ...mais })
function prova(troca) {
  const load = carregador(troca), L = load(MOD), F = load(FICHA)
  const d = (nome, outros = [], pedido = PEDIDO) => L.descricaoNaLista2512(pedido, nome, outros)
  assert.equal(d('Owen', ['Owen', 'Mira']), 'teenage boy with black hair, red raincoat, grey pants, and white sneakers')
  assert.equal(d('Mira', ['Owen', 'Mira']), 'girl with a brown braid of hair, yellow hoodie, and dark pants')
  assert.match(d('the keeper'), /^mysterious man wearing a black suit and silver mask$/)
  assert.equal(d('the father'), 'tall man, thick moustache, green sweater')
  assert.equal(d('Pilar'), 'A nine-year-old girl with curly hair and a blue apron')
  assert.equal(d('Iris', [], 'IRIS: mulher de 40 anos, cabelos grisalhos curtos, casaco verde. Ela sorri pouco.'), 'mulher de 40 anos, cabelos grisalhos curtos, casaco verde')
  // o que não descreve ninguém fica de fora
  assert.equal(d('Noel'), null); assert.equal(d('Owe'), null)
  assert.equal(d('Bram', [], 'BRAM: I left my black coat at home with my hat.'), null)
  assert.equal(d('Bram', [], 'BRAM: “Black hair and a red coat”'), null)
  assert.equal(d('Bram', [], 'BRAM: Curious, clever and very brave.'), null)
  assert.equal(d('Bram', [], 'BRAM: suddenly opens the old wooden box in his coat.'), null)
  assert.equal(d('Bram', [], 'BRAM: tall man with red hair.\nBRAM: short man with a white beard.'), null) // duas descrições: não se escolhe
  assert.equal(d('Bram', ['Bram', 'Tess'], 'BRAM: tall man with red hair beside Tess in a coat.'), null) // outra pessoa na frase
  // na ficha: o cliente vence o sorteio e a ficha que só tinha o papel; as outras fichas não mudam
  const elenco = [ficha('Owen', 'Owen, Keeper, exactly as the author wrote', { origem: 'autor', protagonista: true }), ficha('Mira', 'Mira, a woman in her thirties with neatly combed hair, wearing an olive jacket'), ficha('Noel', 'Noel, a man in his forties with grey hair')]
  const r = F.elencoComFichaDoPedido(PEDIDO, elenco, { aparencia1311: true })
  assert.equal(r.elenco[0].canonica, 'Owen, exactly as the author wrote: "teenage boy with black hair, red raincoat, grey pants, and white sneakers"')
  assert.match(r.elenco[1].canonica, /yellow hoodie/); assert.doesNotMatch(r.elenco[1].canonica, /thirties|olive/)
  assert.equal(r.elenco[2].canonica, elenco[2].canonica)
  assert.deepEqual([...r.trocas].map((x) => x[0]), [elenco[0].canonica, elenco[1].canonica]) // os planos já escritos trocam a ficha antiga pela nova
  assert.equal(load('lib/cinematic/elencoTrava.ts').fichaRala(r.elenco[0]), false) // com aparência escrita, a folha não inventa outra
  assert.equal(load('lib/cinematic/elencoTrava.ts').fichaRala(elenco[0]), true)
  assert.equal(F.elencoComFichaDoPedido(PEDIDO, r.elenco, { aparencia1311: true }).trocas.length, 0) // repetir não muda
  // o aposto de antes segue igual
  assert.match(F.elencoComFichaDoPedido('At noon Mara, a young guard with braided hair, enters.', [ficha('Mara', 'Mara, a man with short hair')]).elenco[0].canonica, /"young guard with braided hair"/)
}
prova()
const contra = [
  [MOD, "ModoListaDePersonagens2512 = 'public'", "ModoListaDePersonagens2512 = 'off'"],
  [MOD, 'TRACO.test(f) && !FALA.test(f)', 'TRACO.test(f)'],
  [MOD, ' && !ACAO.test(f)', ''],
  [MOD, 'TRACO.test(f) && ', ''],
  [MOD, 'if (achadas.size !== 1) return null', 'if (achadas.size < 1) return null'],
  [MOD, ".replace(/^the\\s+/i, '') // \"the father\"", " // \"the father\""],
  [MOD, 'lista(escapa(n)).test(retrato)', 'false'],
  [FICHA, 'if (daLista && !f.canonica.includes(daLista)) {', 'if (false) {'],
  [FICHA, 'daLista && !f.canonica.includes(daLista)', 'daLista'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[2].slice(0, 80)) }
console.log(`ok: lista de personagens (${contra.length}/${contra.length} contraprovas reprovadas)`)
