// KINEO-ABERTURA-SUJEITO-SEGUINTE-0412 (N5-a) — guardião sem rede e sem custo.
// Prova nos casos reais do ENSAIO-PARTE-A-N4-0412.md (A1, A2, A3) e da varredura de 60 filmes:
//   1. A1 (mistério 70 anos + foggy forest path -> silver airliner na cena 2): dispara, enriquece descritor + supervisor e a rede
//      determinística promove "a silver airliner" para a 1ª frase da cena 1 se o descritor ainda devolver trilha vazia.
//   2. A2 (nobody expected + rainy street neon -> Mia, a young baker na cena 2): dispara e promove "Mia, a young baker".
//   3. Controles (NÃO disparam): A3 (farol já nomeado na fala 1), a756350f ("empty exhibition hall" é o assunto literal),
//      7dca80fb (Mary Celeste nomeada na fala 1), cena 1 que JÁ mostra o sujeito da cena 2.
//   4. Chave ABERTURA_SUJEITO_SEGUINTE_0412 = false: devolve null / entrada byte a byte igual à origin/main.
//   5. Mutantes em lib/cinematic/aberturaSujeito0412.ts: todos mortos.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/aberturaSujeito0412.ts'
const SUP = 'lib/cinematic/speechImageAlign.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'

const carrega = (mut = null) => createOfflineLoader({
  source: (rel, text) => (mut && rel === MOD ? mut(text) : text),
})

const A1 = [
  { voiceover: 'A seventy-year-old mystery still has no answer.', stockSearchQuery: 'foggy forest path', aiPrompt: 'A misty forest path stretches into the distance, shrouded in fog, evoking a sense of unresolved mystery.' },
  { voiceover: 'In 1955, a silver airliner vanished over the sea.', stockSearchQuery: 'silver airliner over sea', aiPrompt: 'A vintage silver airliner disappears into dark stormy ocean waters.' },
]
const A2 = [
  { voiceover: 'Nobody expected what happened that night.', stockSearchQuery: 'rainy street neon', aiPrompt: 'A rain-soaked city street, illuminated by flickering neon lights, with water pooling around the curbs.' },
  { voiceover: 'Mia, a young baker, keeps her shop open late.', stockSearchQuery: 'cozy bakery night', aiPrompt: 'Inside a cozy bakery, Mia kneads dough.' },
]
const A3_CTRL = [
  { voiceover: 'This lighthouse has been dark for forty years.', stockSearchQuery: 'misty grey morning sky', aiPrompt: 'A weathered lighthouse stands against a misty grey morning sky.' },
  { voiceover: 'Then he climbed the stairs and was never seen again.', stockSearchQuery: 'spiraling wooden stairs', aiPrompt: 'Close-up of stairs.' },
]
const HALL_CTRL = [
  { voiceover: 'Five days ago this exhibition hall was completely empty.', stockSearchQuery: 'empty exhibition hall', aiPrompt: 'An expansive empty exhibition hall.' },
  { voiceover: 'Workers arrived to mark the floor and build stands.', stockSearchQuery: 'workers marking floor', aiPrompt: 'Workers marking the floor.' },
]
const MARY_CTRL = [
  { voiceover: 'The Mary Celeste was found drifting quietly on a calm sea.', stockSearchQuery: 'misty ocean waves', aiPrompt: 'Wide shot of the abandoned Mary Celeste.' },
  { voiceover: 'The deck was empty and lifeboats were missing.', stockSearchQuery: 'empty ship deck', aiPrompt: 'Medium shot of empty deck.' },
]
const AVIAO_CONCRETO_CTRL = [
  { voiceover: 'A plane vanished—an unsolved mystery for seventy years.', stockSearchQuery: 'foggy forest', aiPrompt: 'A plane vanishing above a foggy forest.' },
  { voiceover: 'In 1950, search boats combed the dark lake.', stockSearchQuery: 'search boats on water', aiPrompt: 'Search boats on dark water.' },
]

function checa(M, S, rota) {
  // 1. A1 e A2 disparam e enriquecem
  const d1 = M.detectarAberturaVaga0412(A1)
  assert.ok(d1 && /silver airliner/i.test(d1.temaSeguinte) && d1.entorno === 'foggy forest path', 'A1 detectado')
  const e1 = M.enriquecerDescritorAbertura0412('SYS', 'USR', A1)
  assert.ok(e1.system.includes('KINEO-ABERTURA-SUJEITO-0412') && e1.userMsg.includes('silver airliner'), 'A1 enriquece descritor')
  const g1 = M.garantirSujeitoNaAbertura0412(A1)
  assert.ok(g1.corrigido && g1.novoPrompt && /silver airliner/i.test(g1.novoPrompt) && /misty forest path/i.test(g1.novoPrompt), 'A1 rede promove sujeito na cena 1')

  const d2 = M.detectarAberturaVaga0412(A2)
  assert.ok(d2 && /Mia, a young baker/i.test(d2.temaSeguinte), 'A2 detectado')
  const g2 = M.garantirSujeitoNaAbertura0412(A2)
  assert.ok(g2.corrigido && g2.novoPrompt && /Mia, a young baker/i.test(g2.novoPrompt), 'A2 rede promove Mia na cena 1')

  // Se o descritor JÁ incluiu o sujeito na cena 1, a rede NÃO mexe
  const a1JaOk = [{ ...A1[0], aiPrompt: 'A silver airliner emerges above a misty forest path at dusk.' }, A1[1]]
  assert.equal(M.garantirSujeitoNaAbertura0412(a1JaOk).corrigido, false, 'A1 já com avião não duplica')

  // 2. Controles NÃO disparam (zero falso positivo)
  assert.equal(M.detectarAberturaVaga0412(A3_CTRL), null, 'A3 farol não dispara')
  assert.equal(M.detectarAberturaVaga0412(HALL_CTRL), null, 'empty exhibition hall não dispara')
  assert.equal(M.detectarAberturaVaga0412(MARY_CTRL), null, 'Mary Celeste não dispara')
  assert.equal(M.detectarAberturaVaga0412(AVIAO_CONCRETO_CTRL), null, 'fala 1 com plane + mystery não dispara')

  // 3. Chave OFF = byte a byte origin/main
  assert.equal(M.detectarAberturaVaga0412(A1, false), null, 'chave OFF: detectar = null')
  const offE = M.enriquecerDescritorAbertura0412('SYS', 'USR', A1, false)
  assert.equal(JSON.stringify(offE), JSON.stringify({ system: 'SYS', userMsg: 'USR', abertura: null }), 'chave OFF: descritor byte a byte')
  assert.equal(M.garantirSujeitoNaAbertura0412(A1, false).corrigido, false, 'chave OFF: rede não corrige')

  // 4. Supervisor com e sem openingSubject
  const semOp = S.buildAlignMessages({ topic: 'T', scenes: [{ voiceover: A1[0].voiceover, shot: A1[0].aiPrompt }] })
  const comOp = S.buildAlignMessages({ topic: 'T', scenes: [{ voiceover: A1[0].voiceover, shot: A1[0].aiPrompt }], openingSubject: d1.temaSeguinte })
  assert.ok(!semOp[0].content.includes('KINEO-ABERTURA-SUJEITO-0412') && !semOp[1].content.includes('opening_subject_from_scene_2'), 'supervisor sem openingSubject = main')
  assert.ok(comOp[0].content.includes('KINEO-ABERTURA-SUJEITO-0412') && comOp[1].content.includes(`opening_subject_from_scene_2: "${d1.temaSeguinte}"`), 'supervisor com openingSubject')

  // 5. Rota ligada nos 3 pontos (descritor, supervisor, rede pós-supervisor)
  assert.ok(rota.includes('enriquecerDescritorAbertura0412(system, userMsg, scenes)'), 'rota liga descritor')
  assert.ok(rota.includes('openingSubject: aberturaVagaClassica0412.temaSeguinte'), 'rota liga supervisor')
  assert.ok(rota.includes('garantirSujeitoNaAbertura0412(scenes)'), 'rota liga rede pós-supervisor')
}

const rota = readFileSync(ROTA, 'utf8')
const L0 = carrega(null)
checa(L0('@/' + MOD), L0('@/' + SUP), rota)
console.log('ok · N5-a passa na ponta')

// Mutantes
const MUTS = [
  ['chave desligada na fonte', (s) => s.replace('export const ABERTURA_SUJEITO_SEGUINTE_0412: boolean = true', 'export const ABERTURA_SUJEITO_SEGUINTE_0412: boolean = false')],
  ['sem trava de sujeito concreto na fala 1', (s) => s.replace('if (SUJEITO_CONCRETO_FALA1_RE.test(vo)) return false', 'if (false && SUJEITO_CONCRETO_FALA1_RE.test(vo)) return false')],
  ['rede pós-supervisor inerte', (s) => s.replace('return { corrigido: true, novoPrompt, abertura: ab }', 'return { corrigido: false, novoPrompt: null, abertura: ab }')],
]
for (const [nome, fn] of MUTS) {
  const src = readFileSync(MOD, 'utf8')
  assert.notEqual(fn(src), src, `mutante não aplicou: ${nome}`)
  let morreu = false
  try { const L = carrega(fn); checa(L('@/' + MOD), L('@/' + SUP), rota) } catch { morreu = true }
  assert.ok(morreu, `MUTANTE VIVO: ${nome}`)
  console.log('morto · ' + nome)
}
console.log(`PASS · N5-a (${MUTS.length} mutantes mortos)`)
