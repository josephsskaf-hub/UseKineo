// KINEO-LISTA-DE-PERSONAGENS-2512 — a pessoa descrita em lista no pedido ("OWEN (Main Character): Teenage boy with…") chega à ficha. Offline, histórias inventadas.
// Executa o leitor e a ficha reais; cada contraprova troca uma linha e tem de reprovar.
import assert from 'node:assert/strict'
import fs from 'node:fs'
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
async function prova(troca) {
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
  // casos do Gemini: linha de fala não é ficha, com ou sem jeito de falar entre parênteses
  for (const l of ['The red raincoat hung by the door.', 'Dark hair suits the winter storm.', 'A red coat gleamed near the old man.', 'Tall man in a black coat, I saw you.', 'The old man hung his red coat.', 'A tall man loves the red coat.', 'Boy with black hair, he opens the red coat.', 'O casaco vermelho caiu no chão.', 'El abrigo rojo cayó al suelo.'])
    for (const jeito of ['', ' (whispering)', ' (V.O.)']) assert.equal(d('Bram', [], `BRAM${jeito}: ${l}`), null, jeito + l)
  assert.equal(d('Bram', [], 'BRAM (Main Character): The red raincoat hung by the door.'), null)
  assert.equal(d('Bram', [], 'BRAM: Old man, curious and very brave.'), null) // sem aparência não há retrato
  assert.equal(d('Bram', [], 'BRAM (whispering): Red raincoat, black hat, wet boots.'), null) // jeito de falar não é papel
  // quem é, logo no começo; ou o papel entre parênteses
  assert.equal(d('Bram', [], 'BRAM: Adult man, approximately 35 years old, short dark hair, black coat. He never smiles.'), 'adult man, approximately 35 years old, short dark hair, black coat')
  assert.equal(d('Bram', [], 'BRAM: menino de 9 anos com cabelo curto e camiseta azul'), 'menino de 9 anos com cabelo curto e camiseta azul')
  assert.equal(d('Bram', [], 'BRAM (protagonist): Black hair, red raincoat, grey pants.'), 'black hair, red raincoat, grey pants')
  assert.equal(d('Bram', [], 'BRAM: Black hair, red raincoat, grey pants.'), null)
  assert.equal(d('Bram', [], 'BRAM: Tall man with a beard. Wearing a blue robe. The red raincoat gleamed softly.'), 'tall man with a beard, Wearing a blue robe')
  // no FIM da linha: o texto curto que vai ao motor traz o retrato inteiro e a ação, e nada da linha de fala
  const estilo = load('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story'), acao = 'Bram walks slowly along the empty platform while the last train of the night leaves the station behind him, holding a small brass key in his hand.'
  const retratoLongo = 'dult man, approximately 35 years old, short dark hair, thick grey beard, long black wool coat, red scarf, dark trousers and brown leather boots, cold eyes'
  const doFim = (pedido) => { const e = L.elencoComListaDoPedido2512(pedido, [ficha('Bram', 'Bram, a man in his thirties, wearing an olive jacket', { protagonista: true })]).elenco; return load('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(load('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(acao, { mode: 'character_story', style: estilo, aspect: '9:16', character: e[0].canonica }), estilo, 0) }
  const fim = doFim(`BRAM (Main Character): A${retratoLongo}. He never smiles.\nBRAM: The red raincoat hung by the door.`)
  assert.ok(fim.includes(`"a${retratoLongo}"`), fim); assert.ok(fim.includes(acao), fim); assert.doesNotMatch(fim, /raincoat|olive/)
  assert.match(doFim('BRAM: The red raincoat hung by the door.'), /olive jacket/) // só fala: a ficha de antes
  // texto hostil não trava o servidor
  for (const x of ['*'.repeat(20000), `BRAM${'*'.repeat(20000)}`, `BRAM:${' '.repeat(20000)}`, ' '.repeat(20000), '\n'.repeat(20000), '['.repeat(20000), `BRAM: ${'a '.repeat(10000)}`, `BRAM: ${'a'.repeat(20000)}`, '- '.repeat(10000), `BRAM (${'x'.repeat(20000)}`]) {
    const t0 = performance.now(); d('Bram', [], x); L.pedidoParaALista2512('', x); const ms = performance.now() - t0; assert.ok(ms < 150, `lento: ${Math.round(ms)} ms em ${JSON.stringify(x.slice(0, 8))}`)
  }
  assert.equal(d('Bram', [], 'BRAM: tall man with red hair.\nBRAM: short man with a white beard.'), null) // duas descrições: não se escolhe
  assert.equal(d('Bram', ['Bram', 'Tess'], 'BRAM: tall man with red hair beside Tess in a coat.'), null) // outra pessoa na frase
  const depois = (e) => F.elencoComFichaDoPedido(PEDIDO.slice(0, 200), e, { aparencia1311: true }).elenco.map((f) => f.canonica) // o leitor de sempre, com o pedido cortado, não desfaz a lista
  // na ficha: o cliente vence o sorteio e a ficha que só tinha o papel; as outras fichas não mudam
  const elenco = [ficha('Owen', 'Owen, Keeper, exactly as the author wrote', { origem: 'autor', protagonista: true }), ficha('Mira', 'Mira, a woman in her thirties with neatly combed hair, wearing an olive jacket'), ficha('Noel', 'Noel, a man in his forties with grey hair')]
  const r = L.elencoComListaDoPedido2512(PEDIDO, elenco)
  assert.equal(r.elenco[0].canonica, 'Owen, exactly as the author wrote: "teenage boy with black hair, red raincoat, grey pants, and white sneakers"')
  assert.match(r.elenco[1].canonica, /yellow hoodie/); assert.doesNotMatch(r.elenco[1].canonica, /thirties|olive/)
  assert.equal(r.elenco[2].canonica, elenco[2].canonica)
  assert.deepEqual([...depois(r.elenco)].slice(0, 2), r.elenco.slice(0, 2).map((f) => f.canonica))
  assert.deepEqual([...r.trocas].map((x) => x[0]), [elenco[0].canonica, elenco[1].canonica]) // os planos já escritos trocam a ficha antiga pela nova
  assert.equal(load('lib/cinematic/elencoTrava.ts').fichaRala(r.elenco[0]), false) // com aparência escrita, a folha não inventa outra
  assert.equal(load('lib/cinematic/elencoTrava.ts').fichaRala(elenco[0]), true)
  assert.equal(L.elencoComListaDoPedido2512(PEDIDO, r.elenco).trocas.length, 0) // repetir não muda
  // a tela corta o pedido em 600: a linha partida não vale, e o pedido inteiro traz quem ficou de fora
  const longo = `${'A quiet town by the sea waits for its light. '.repeat(11)}\nCHARACTERS\nOWEN: boy with black hair and a red raincoat.\nMIRA: girl with brown hair, yellow hoodie, dark pants, white shoes and a silver whistle on a cord.\nNOEL: old man with a white beard and a blue coat.\n`
  const tela = longo.slice(0, 600)
  assert.ok(tela.includes('MIRA: girl with brown hair') && !tela.includes('NOEL'), 'o corte cai na linha da Mira')
  const curto = L.elencoComListaDoPedido2512(tela, elenco).elenco
  assert.match(curto[0].canonica, /red raincoat/); assert.equal(curto[1].canonica, elenco[1].canonica); assert.equal(curto[2].canonica, elenco[2].canonica)
  const cheio = L.elencoComListaDoPedido2512(tela, elenco, longo).elenco
  assert.match(cheio[1].canonica, /silver whistle/); assert.match(cheio[2].canonica, /white beard/)
  const I = createOfflineLoader({ source: (r, x) => (troca && r === troca[0] ? x.replace(/\r\n/g, '\n').replace(troca[1], () => troca[2]) : x), mocks: { '@supabase/supabase-js': { createClient: () => null } } })('lib/cinematic/ideiaDoEscritor1311.ts')
  const pede = []; const ler = (devolve) => async (...a) => { pede.push(a); return devolve }
  assert.equal(await I.pedidoInteiro2512('u', tela, 'roteiro', ler(longo)), longo); assert.equal(pede[0][2].maxChars, 4000)
  assert.equal(await I.pedidoInteiro2512('u', 'curta', 'roteiro', ler(longo)), null); assert.equal(pede.length, 1) // pedido curto: nenhuma leitura
  assert.equal(await I.pedidoInteiro2512('u', tela, 'roteiro', ler(`Another story. ${longo}`)), null) // outro pedido
  assert.equal(await I.pedidoInteiro2512('u', tela, 'roteiro', async () => { throw new Error('banco') }), null)
  // a rota: a lista entra antes do leitor de sempre, e os planos já escritos trocam a ficha
  const rota = fs.readFileSync(new URL('../app/api/generate-video-cinematic/route.ts', import.meta.url), 'utf8')
  const pos = (x) => { const i = rota.indexOf(x); assert.ok(i > 0, x); return i }
  assert.ok(pos('pedidoInteiro2512(user.id, body.original_idea, body.prompt)') < pos('elencoComListaDoPedido2512(body.original_idea, personagemElenco.elenco'))
  assert.ok(pos('elencoComListaDoPedido2512(body.original_idea, personagemElenco.elenco') < pos('elencoComFichaDoPedido(body.original_idea, personagemElenco.elenco'))
  assert.ok(pos('elencoComListaDoPedido2512(body.original_idea, elencoDoAjuste') < pos('trocarFichaNoPrompt(classicScenePrompts[i], lista15_2512.trocas)'))
  // o aposto de antes segue igual
  assert.match(F.elencoComFichaDoPedido('At noon Mara, a young guard with braided hair, enters.', [ficha('Mara', 'Mara, a man with short hair')]).elenco[0].canonica, /"young guard with braided hair"/)
}
await prova()
const contra = [
  [MOD, "ModoListaDePersonagens2512 = 'public'", "ModoListaDePersonagens2512 = 'off'"],
  [MOD, 'TRACO.test(f) && !FALA.test(f)', 'TRACO.test(f)'],
  [MOD, ' && !ACAO.test(f)', ''],
  [MOD, ' && TRACO.test(f) && ', ' && '],
  [MOD, 'if (!temPapel && !COMECA_POR_QUEM.test(corpo)) continue', ''],
  [MOD, '(COMECA_POR_QUEM.test(f) || COMECA_POR_TRACO.test(f)) && ', ''],
  [MOD, "const temPapel = PAPEL.test(m[1] ?? '')", "const temPapel = Boolean(m[1])"],
  [MOD, '(?:[*•·#>\\\\-–—][*•·#>\\\\-–— \\\\t]*)?', '[*•·#> ]*\\\\**'], // o defeito da lentidão, plantado de volta
  [MOD, 'if (achadas.size !== 1) return null', 'if (achadas.size < 1) return null'],
  [MOD, ".replace(/^the\\s+/i, '') // \"the father\"", " // \"the father\""],
  [MOD, 'lista(escapa(n)).test(retrato)', 'false'],
  [MOD, 'if (!linha || f.canonica.includes(linha)) return', 'return'],
  [MOD, '!linha || f.canonica.includes(linha)', '!linha'],
  [MOD, 'return { ...f, canonica, origem', 'return { ...f, origem'],
  [MOD, 'cortado ? texto.slice(0, Math.max(0, texto.lastIndexOf(\'\\n\'))) : texto', 'texto'],
  [MOD, "(typeof inteiro === 'string' && inteiro) || ", ''],
  ['lib/cinematic/ideiaDoEscritor1311.ts', ' && norma(inteiro).startsWith(norma(ideiaDaTela).slice(0, 400))', ''],
]
for (const c of contra) { let passou = true; try { await prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[2].slice(0, 80)) }
console.log(`ok: lista de personagens (${contra.length}/${contra.length} contraprovas reprovadas)`)
