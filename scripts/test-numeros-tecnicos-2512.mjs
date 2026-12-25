// NUMEROS-TECNICOS-2512 — "Duration: 15 seconds", "Step 1" e "Top 5 reasons" não são idade; a idade ao lado continua valendo. Sem rede.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const NUM = 'lib/cinematic/numerosTecnicos2512.ts', VIRA = 'lib/cinematic/dialogoVira2412.ts'
const BASE = 'A chef and a waiter, both in their forties, argue about a soup.'
// as 22 medidas pela CEO, as comuns que não estavam nelas e as mesmas em espanhol, alemão, francês e italiano
const TECNICAS = `Duration: 15 seconds | Vertical 9:16~Create Part 1 of a series~Hook in the first 2 seconds~5 sec The chef shouts~They wait 10 minutes~Exactly 15 seconds~Top 5 reasons~3 facts about soup~Step 1: boil water~Only 2 characters~Use 2 characters~Episode 1 of 10~Table number 9~12 seconds~15s~No more than 8 words per line~MICRO REWARD 1: the lid~Season 1~Act 3~7 spices~3 camera angles~Take 2
~Length: 15s~Vertical 9:16, 15 seconds, cinematic~Target length is 15 seconds~A reel of 15 seconds~At 5 seconds the lid opens~fifteen seconds~Two characters, 4 lines each~Each line max 8 words~3 shots~In 3 acts~Video 2~Speaker 1: chef~He counts to 3~Pause for 1 second~a 2 second pause~Use 1 camera~Lens 14mm~#1 chef~5 star review~Part 2 of the story~the top 10 mistakes
~15 Sekunden~Dauer: 15 Sekunden~3 Fakten über Suppe~Folge 1~Staffel 2~Schritt 3: rühren~Nur 2 Figuren~Szene 1: Küche~Duración: 15 segundos~3 datos sobre la sopa~Episodio 1~Paso 2: hervir~Solo 2 personajes~Durée : 15 secondes~3 faits sur la soupe~Épisode 1~Étape 2 : servir~2 personnages~Durata: 15 secondi~3 fatti sulla zuppa~Puntata 1~Passo 2: servire~2 personaggi`.split('~').map((x) => x.trim())
const MISTAS = ['15 seconds. Ana, 15, sings', 'Ana, 15, sings for 15 seconds', 'Duration: 15 seconds | Ana is 15', '15 seconds, Ana 15', 'Step 15: Ana, 15, sings', 'Top 15 reasons Ana, 15, sings', '3 facts about Ana, 12', 'Episode 12 of 15: Ana is 12', '15 Sekunden, Ana ist 15', '15s video of Ana, 15', 'Only 2 characters: Ana (12) and Tom', 'Take 2. Ana turned 12', 'Episode 12: a boy sings', '10 minutes with Ana, 9', 'Table number 9: Ana, 9, eats', 'Folge 12: Ana, 12, singt', 'Speaker 1: Ana, 14', '1. Ana, 12, sings\n2. Tom laughs']
// a palavra técnica usada como verbo, ou colada à idade de alguém
const PERSEGUIDAS = ['A cashier aged 17 steps in to stop a robbery', 'A cashier of 16 steps outside', 'A pilot at 17 clips the wing', 'The cashier is 16 acts tough', 'A baker of 16 seconds the motion', 'A cashier, 16 second shift this week, sings', 'A cashier aged 16 second video store', 'A baker who acts 12 finds a note', 'Version 12 y.o. baker sings', 'A cashier in her 10s finds a wallet', 'Ana, 15s, sings', 'Act 12. A baker cries', 'A baker aged 16 minutes the meeting', 'A waiter 16 minutes the meeting', 'Part 12 year old baker', '15 seconds old', 'Folge 12 Jahre alt', 'A baker in this scene 15 and lonely', 'Make her act 12 in the shop', 'Ana can take 15 when asked', 'Luna is on top 9 and brave', 'Meet Ana\n15. She sings', 'A chef, only 15, cooks', 'Take 14 and lonely: a baker cries']
const suite = async (mutante) => {
  const L = createOfflineLoader({ evaluationTimeoutMs: 60000, ...(mutante ? { source: (f, s) => (f === mutante[0] ? s.split(mutante[1]).join(mutante[2]) : s) } : {}) })
  const E = L('@/lib/cinematic/escritorDeDialogo2511.ts'), M = E.menorNaIdeiaDoCliente2412
  const juntas = (t) => [BASE + ' ' + t, BASE + '\n' + t + '\n', t + '. ' + BASE, t + '\n' + BASE]
  assert.deepEqual(TECNICAS.filter((t) => juntas(t).some(M)), [], 'instrução do pedido não é idade'); assert.equal(M('1. The chef shouts\n2. The waiter cries\n3) They laugh'), false)
  assert.deepEqual([MISTAS.filter((t) => !M(t)), PERSEGUIDAS.filter((t) => !M(t))], [[], []], 'a idade ao lado da instrução continua valendo')
  // cada palavra que também é verbo, colada à idade de alguém
  const escapou = []
  for (const w of 'seconds minutes hours reasons acts words lines angles spices tips questions sentences shots steps parts clips slides rules cuts signs points'.split(' ')) for (const p of ['A baker aged #', 'A baker is #', 'Ana, #,', 'A baker of #', 'A baker at #', 'Ana turned #', 'A baker who acts #', 'Ana, #', 'Ana #', 'A baker, #', 'She was #', 'A baker and Ana #']) for (const d of ['the waiter', 'her boss', 'a cake']) for (const k of [9, 15]) { const t = `${p.replace('#', k)} ${w} ${d}`; if (!M(t)) escapou.push(t) }
  assert.deepEqual(escapou, [])
  // o caminho inteiro: com a instrução, o escritor é chamado; com a idade ao lado, não
  const chama = async (ideia) => { let n = 0; const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', agora: () => 0, prazoMs: 12000, chamar: async () => { n++; return 'x' } }); return [n > 0, r.relato.motivo === 'menor'] }
  for (const t of ['Duration: 15 seconds | Vertical 9:16', 'Step 1: boil water', 'Top 5 reasons']) { assert.deepEqual(await chama(`${BASE} ${t}`), [true, false], t); assert.deepEqual(await chama(`${BASE} ${t}. Ana, 15, listens.`), [false, true], t + ' + Ana, 15') }
  assert.equal(L('@/' + VIRA).semNumerosDeProducao2412('a' + ' '.repeat(8000) + 'b'), 'a  b')
  const t0 = performance.now(); for (const p of ['15 ', '15 seconds ', 'episode 1 ', '1 of ', '    ', 'top 1 a', '- ', 'only ', '15 simple ', '\n', '1. ', '15 seconds the ']) M(p.repeat(2000)); assert.ok(performance.now() - t0 < 4000, 'texto hostil não trava')
}
const MUTANTES = [
  [VIRA, '  ...NUMEROS_TECNICOS_2512,', '  '], [VIRA, 'semItensNumerados2512(semEspaco', '(semEspaco'], [VIRA, 'semItensNumerados2512(semEspacoSobrando2512(', 'semItensNumerados2512(('], [NUM, "/(?:^|\\n)[^\\S\\n]*1[.)/](?=\\s)/u.test(t) ?", 'true ?'],
  [NUM, "re(ANTES + TEMPO_LIVRE + N + '\\\\s*' + TEMPO_EN + FIM + NAO_IDADE + DEPOIS_DO_TEMPO)", "re(ANTES + TEMPO_LIVRE + N + '\\\\s*' + TEMPO_EN + FIM + NAO_IDADE)"], [NUM, "|sekunden|", '|'], [NUM, "ROTULO_VERBO + '\\\\s*#?\\\\s*\\\\d{1,2}(?![\\\\p{N}\\\\p{L}%])' + DE_QUANTOS + PONTO", "ROTULO_VERBO + '\\\\s*#?\\\\s*\\\\d{1,2}(?![\\\\p{N}\\\\p{L}%])' + DE_QUANTOS"],
  [NUM, "#?\\\\s*[1-5](?!", "#?\\\\s*\\\\d{1,2}(?!"], [NUM, "ANTES_DO_S + '\\\\d{1,3}s'", "'\\\\d{1,3}s'"], [NUM, "ANTES_DA_CONTAGEM + N + '\\\\s+' + ADJ + VERBO + FIM + SEM_OBJETO", "N + '\\\\s+' + ADJ + VERBO + FIM"], [NUM, "ANTES_DO_NOME + N", "'(?!)' + N"], [NUM, "'(?![^\\\\S\\\\n]+(?:the|an?|his|her|their)(?!\\\\p{L}))'),", "'(?!\\\\s+(?:the|an?|his|her|their)(?!\\\\p{L}))'),"],
]
await suite(); console.log('ok suíte')
let mortos = 0
for (const m of MUTANTES) { assert.equal(readFileSync(m[0], 'utf8').replace(/\r\n/g, '\n').split(m[1]).length, 2, 'mutante sem alvo único: ' + m[1]); await assert.rejects(suite(m), undefined, 'SOBREVIVEU: ' + m[1]); mortos++ }
console.log(`PASS NUMEROS-TECNICOS-2512 · ${TECNICAS.length} instruções passam · ${MISTAS.length + PERSEGUIDAS.length} idades ficam · ${mortos}/${MUTANTES.length} defeitos plantados pegos`)
