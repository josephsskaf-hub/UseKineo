// KINEO-BICHO-SEM-NOME-2512 — história só de bicho não vira história de gente, e gente ao lado de bicho nunca vira o bicho. Offline; histórias inventadas.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const MOD = 'lib/cinematic/bichoSemNome2512.ts'
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 60000, source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const ficha = (nome, canonica, mais = {}) => ({ nome, nucleo: nome, tipo: 'humano', origem: 'modelo', protagonista: true, genero: null, canonica, ...mais })
const CASAL = 'Create a 15-second 3D cartoon. A lovely grey female owl with round glasses, a red scarf and big green eyes wakes up beside her sleeping husband, a brown spotted owl with yellow eyes and a long blue cape. It is Monday morning. She looks at him, smiles and kisses his forehead. He snores.'
const ROTEIRO = 'HOOK: [Pexels: sunrise over forest] Morning light touches the forest.\n\nMICRO REWARD 1: [Pexels: woman smiling in bed] She smiles, kisses his forehead gently.\n\nMICRO REWARD 2: [Pexels: man cuddling pillow] He snores softly.\n\nPAYOFF: [Pexels: couple by window] They greet the day.'
const SEM_ESPECIE = { // [pedido, roteiro]: nada muda
  'gente e bicho': ['A black cat waits for a woman.', 'A: [Pexels: woman in bed] She smiles.'], 'gente com nome e bicho': ['Emma feeds a black cat by the window. She smiles.', 'A: [Pexels: woman by window] She smiles.'],
  'o cliente pôs gente na marcação': ['A tiny orange fox with a blue scarf looks for her home.', 'A: [Pexels: The same blonde woman stops] She waited.'],
  'marcação com roupa de gente': ['A tiny orange fox looks for her home.', 'A: [Pexels: woman in a red coat] She waited.'],
  'nome desconhecido e bicho': ['Zorin feeds a black cat by the window.', 'A: [Pexels: man by window] He smiles.'],
  'profissão numa frase, bicho na outra': ['A baker works alone all night. A grey cat keeps watch.', 'A: [Pexels: young woman at window] The storm arrives.'],
  'profissão antes do bicho': ['The lighthouse keeper never smiled until a grey cat arrived.', 'A: [Pexels: young woman at window] The storm arrives.'],
  'plural sem artigo': ['Nurses feed a grey cat behind the hospital.', 'A: [Pexels: woman smiling] The storm arrives.'],
  'gente depois da preposição': ['A grey cat lives with sailors on a ship.', 'A: [Pexels: man smiling] The storm arrives.'],
  'plural depois do verbo': ['A grey owl teaches villagers to read.', 'A: [Pexels: man smiling] The storm arrives.'],
  'nome no meio': ['A grey cat waits quietly, Zorin smiles.', 'A: [Pexels: man smiling] The storm arrives.'],
  'gato de alguém': ["The baker's grey cat waits by the door.", 'A: [Pexels: woman smiling] The storm arrives.'],
  'estátua': ['A stone lion waits by the gate.', 'A: [Pexels: woman smiling] The storm arrives.'],
  'profissão em português': ['O velho padeiro trabalha a noite toda. Um gato cinza espera na porta.', 'A: [Pexels: woman smiling] The storm arrives.'],
  'dois bichos sem saber quem é quem': ['A black cat sleeps. A white cat jumps.', ROTEIRO], 'três bichos': ['A black cat, a red fox and a grey owl share a bed.', ROTEIRO],
  'a voz fala de gente': [CASAL, ROTEIRO.replace('He snores softly.', 'The man snores softly.')], 'roteiro do próprio cliente': [ROTEIRO, ROTEIRO], 'sem bicho': ['Two robots of light.', ROTEIRO],
}
function prova(troca) {
  const L = carrega(troca), M = L(MOD), estilo = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('photoreal story')
  // no FIM da linha: ficha, trava de estilo e época, moldura, elenco, corte de 512
  const acao = 'walks slowly along the empty platform while the last train of the night leaves, holding a small brass key.'
  const motor = (f, pedido) => {
    const g = L('lib/cinematic/elencoTrava.ts').travarEstiloDaFicha(f, estilo, pedido), visual = `${f.nome} ${acao}`
    const p = L('lib/cinematic/visualPromptPolicy.ts').buildClassicVisualPrompt(visual, { mode: 'character_story', style: estilo, aspect: '9:16', character: g.canonica })
    const q = L('lib/cinematic/personagemAjuste.ts').ajustarPromptsDoElenco({ prompts: [p], visuals: [visual], falas: [`${f.nome} walks.`], elenco: [g] }).prompts[0]
    return L('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(q, estilo, 0)
  }
  // a espécie: a marcação volta a ser bicho, a fala não muda uma letra, e a trava de romance sai pela regra dela mesma
  const e = M.roteiroComEspecie2512(ROTEIRO, CASAL), fala = (t) => t.replace(/\[[^\]]*\]/g, '[]')
  assert.equal(fala(e.roteiro), fala(ROTEIRO)); assert.doesNotMatch(e.roteiro, /woman|\bman\b|couple/); assert.match(e.roteiro, /grey female owl smiling in bed/); assert.match(e.roteiro, /brown spotted owl cuddling/)
  const romance = L('lib/cinematic/romanceGuard.ts').decidirRomanceAdulto; assert.equal(romance(ROTEIRO).ativo, true); assert.equal(romance(e.roteiro).ativo, false)
  const plano = M.comEspecie2512("A close-up of a woman smiling as she leans down to kiss a man's forehead.", e.bichos, true)
  assert.equal(plano, "A close-up of a grey female owl smiling as she leans down to kiss a brown spotted owl's forehead. The brown spotted owl: brown spotted owl with yellow eyes and a long blue cape.")
  assert.equal(M.comEspecie2512('A man cuddles a pillow.', e.bichos, true), 'A brown spotted owl with yellow eyes and a long blue cape cuddles a pillow.'.replace(/^A/, 'a'))
  assert.equal(M.comEspecie2512('A slow pan over a forest.', e.bichos, true), 'A slow pan over a forest.')
  const bicho = M.elencoComBichos2512([ficha('the grey female owl', 'the grey female owl, a owl with natural colours', { nucleo: 'owl', tipo: 'animal' })], e.bichos).elenco[0], final = motor(bicho, CASAL)
  assert.match(final, /lovely grey female owl with round glasses, a red scarf and big green eyes/); assert.doesNotMatch(final, /\b(?:woman|man)\b/)
  const so = M.roteiroComEspecie2512('A: [Pexels: person walking in snow] Snow falls.', 'A tiny orange fox with a blue scarf looks for her home.'); assert.match(so.roteiro, /orange fox walking in snow/)
  for (const p of ['A grey cat waits by the window every night.', 'A small red fox learns to skate on a frozen lake.', 'A clever raccoon opens a bakery in the forest.', 'A brave white rabbit steals the moon.', 'A shy penguin builds a snow castle.']) assert.ok(M.bichosDoPedido2512(p), 'história só de bicho perdida: ' + p)
  for (const [caso, [pedido, roteiro]] of Object.entries(SEM_ESPECIE)) assert.deepEqual({ ...M.roteiroComEspecie2512(roteiro, pedido) }, { roteiro, bichos: null }, caso)
  // texto hostil não trava
  for (const x of ['a '.repeat(2000), 'Nilo '.repeat(800), 'Nilo, '.repeat(600), `a ${'big '.repeat(1000)}cat`, '['.repeat(4000), `Nilo — ${'de '.repeat(1200)}`, `a boy named Nilo with ${'red '.repeat(900)}`, `A cat with ${'red, '.repeat(900)}`]) { const t0 = performance.now(); M.bichosDoPedido2512(x); assert.ok(performance.now() - t0 < 200, `lento: ${Math.round(performance.now() - t0)} ms em ${x.slice(0, 20)}`) }
}
prova()
const contra = [
  [MOD, "ModoBichoSemNome2512 = 'public'", "ModoBichoSemNome2512 = 'off'"],
  [MOD, 'temNome(t) || !soOBichoAge(t)', 'temNome(t)'], // o defeito da CEO: a profissão que a lista não tem vira o bicho
  [MOD, 'temNome(t) || !soOBichoAge(t)', '!soOBichoAge(t)'],
  [MOD, 'if (DE_PEDRA.test(pedido)) return false', ''],
  [MOD, 'return estranhas.length === 0 && segue', 'return estranhas.length === 0'],
  [MOD, 'if (GENTE_NO_PEDIDO.test(fala)) return igual', ''],
  [MOD, '.test(m) || TRACO_2512.test(m)', '.test(m)'],
  [MOD, '|| /(?<!\\p{L})(?:blond\\p{L}*|brunette|redhead|same)(?!\\p{L})/iu.test(m)', ''],
  [MOD, 'a.femea === null || a.femea === b.femea || ', ''],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80) + ' → ' + c[2].slice(0, 60)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replace(/\r\n/g, '\n')
const pos = (t) => { assert.equal(rota.split(t).length, 2, 'rota: ' + t.slice(0, 90)); return rota.indexOf(t) }
assert.ok(pos('roteiroComEspecie2512(prompt, pedidoTodo2512 ?? body.original_idea)') < pos('const romanceAdulto = decidirRomanceAdulto(prompt)'), 'a espécie volta antes da trava de romance')
pos('comEspecie2512(s.aiPrompt, especie2512.bichos, true)'); assert.ok(pos('const bicho2512 = elencoComBichos2512(') > pos('const dele2512 = elencoComDescricaoDoCliente2512(')); pos('const bicho15 = elencoComBichos2512(')
console.log(`ok: bicho sem nome (casal e 6 histórias só de bicho mudam, ${Object.keys(SEM_ESPECIE).length} com gente ou dúvida iguais, ${contra.length}/${contra.length} contraprovas reprovadas)`)
