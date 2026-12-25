// KINEO-UMA-PESSOA-SO-2512 — o plano em que o cliente pôs mais gente não recebe "the only person in this shot"; o de uma pessoa continua com a ordem; o filme sem elenco não muda. Offline.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { MAIS_GENTE, UMA_SO } from './test-support/mais-gente-2512-casos.mjs'
const MOD = 'lib/cinematic/maisGente2512.ts', F15 = 'lib/filmes/filme15Elenco.ts'
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 60000, source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const ficha = (nome, tipo = 'humano') => ({ nome, nucleo: nome.split(' ').pop(), tipo, origem: 'modelo', canonica: `${nome}, a person with short dark hair, wearing a grey coat`, protagonista: true, genero: null })
const ORDEM = 'The only person in this shot is the same main character'
function prova(troca) {
  const L = carrega(troca), M = L(MOD), E = L(F15), A = L('lib/cinematic/personagemAjuste.ts')
  const conta = (fala, marcador = '') => M.maisGentePorPlano2512([{ fala, marcador }])[0]
  for (const t of MAIS_GENTE) assert.equal(conta(t), true, 'não viu a segunda pessoa: ' + t)
  for (const t of UMA_SO) assert.equal(conta(t), false, 'viu gente que não está: ' + t)
  // a marcação curta, sem artigo; e "they" só depois de já haver mais gente
  for (const m of ['man enters room, woman changes dress', 'boy walks through frozen city, old woman', 'family laughing together', 'crowd reacting', 'two people with kites']) assert.equal(conta('The night goes on.', m), true, m)
  for (const m of ['woman alone apartment', 'man in black shirt', 'family house exterior', 'basket on doorstep', 'taxi interior, rain outside']) assert.equal(conta('The night goes on.', m), false, m)
  const tres = (...f) => [...M.maisGentePorPlano2512(f.map((fala) => ({ fala })))]
  assert.deepEqual(tres('Two strangers huddle under an umbrella.', 'They start talking.', 'They laugh.'), [true, true, true]); assert.deepEqual(tres('The stars shine.', 'They guide him home.'), [false, false])
  assert.deepEqual(tres('A taxi driver sees the face of a passenger.', 'The passenger smiles.', 'The driver watches the passenger leave.'), [true, false, true])
  // no FIM da linha: a sequência da rota (protagonista em toda cena → fichas → ordem), com e sem a leitura do texto
  const roda = (elenco, falas, visuals, com = true) => {
    const p = E.protagonistaEmTodaCena({ visuals, elenco, porNome: false, mostraGente: A.visualMostraAlguem, mostraPessoa: A.visualMostraPessoa, ...(com ? { textos: falas.map((fala) => ({ fala })) } : {}) })
    const a = A.ajustarPromptsDoElenco({ prompts: visuals.map((v) => 'P: ' + v), visuals: p.visuals, falas, elenco }); for (const i of p.forcadas) a.prompts[i] = E.ORDEM_DO_PROTAGONISTA(elenco[0].canonica) + a.prompts[i]
    return [...a.prompts]
  }
  const guarda = [[ficha('the new friend')], ['Two strangers huddle under an umbrella, waiting for the bus.', 'As they start talking, they see their bus drive away.', 'They laugh in the rain.'], ['A close-up shot of two strangers huddled under a colorful umbrella.', 'The two strangers look surprised as they see their bus pulling away.', 'A tracking shot following the two strangers as they share a laugh.']]
  assert.ok(roda(...guarda, false).every((x) => x.startsWith(ORDEM)), 'o defeito, reproduzido'); assert.deepEqual(roda(...guarda), guarda[2].map((v) => 'P: ' + v), 'o plano de duas pessoas vai como foi descrito, sem ordem e sem ficha nova')
  const padeiro = [[ficha('the baker')], ['Every night, a shy baker leaves a loaf of bread outside.', 'He finds a mysterious key.', 'The key opens a hidden pantry.'], ['A loaf in a basket under moonlight.', 'A man holds a key in the morning light.', 'A key turns in a wooden door.']]
  assert.deepEqual(roda(...padeiro), roda(...padeiro, false), 'filme de uma pessoa: byte a byte'); assert.ok(roda(...padeiro).every((x) => x.startsWith(ORDEM)))
  // a mãe entra e o filho fica, com UMA ficha; a mãe sozinha não leva a ficha do filho
  const mae = roda([ficha('Leo')], ['His mother hugs him.', 'His mother waits by the door.'], ['A woman hugs a boy in a kitchen.', 'A woman sits in the dark.'])
  assert.ok(!mae[0].includes(ORDEM) && mae[0].split('Leo, a person').length === 2); assert.equal(mae[1], 'P: A woman sits in the dark.')
  assert.equal(roda([ficha('the king')], ['The army marches.'], ['A vast battlefield under a stormy sky.'])[0], 'P: A vast battlefield under a stormy sky.', 'o cliente disse que há gente: sem "no people"')
  for (const v of [[], ['']]) assert.deepEqual([...E.protagonistaEmTodaCena({ visuals: v, elenco: [], textos: v.map((fala) => ({ fala })) }).forcadas], [], 'sem elenco (filme sem rosto): nada')
  for (const x of ['a man '.repeat(1500), 'he '.repeat(3000), 'his '.repeat(3000), 'a'.repeat(9000), 'the big '.repeat(1500) + 'king', ': A'.repeat(2000)]) { const t0 = performance.now(); conta(x, x); assert.ok(performance.now() - t0 < 300, 'lento: ' + x.slice(0, 10)) }
}
prova()
const contra = [
  [MOD, "ModoUmaPessoaSo2512 = 'public'", "ModoUmaPessoaSo2512 = 'off'"], [MOD, "!AUSENTE.test(t.slice(0, m.index)) && !E_COISA.test(t.slice((m.index ?? 0) + m[0].length))", 'true'], [MOD, '!(r === PLURAL && TAMBEM_VERBO.test(m[0]))', 'true'],
  [MOD, ' || E_A_MESMA.test(antes)', ''], [MOD, '(jaHavia && ANAFORA.test(t))', 'ANAFORA.test(t)'], [MOD, 'new Set(papeis).size > 1 || ', ''], [MOD, 'falantes.size > 1 ||', ''], [MOD, 'GRUPO_NA_MARCA.test(marca) || ', ''],
  [MOD, 'const novos = pares(t)', 'const novos: Array<[string, string]> = []'], [MOD, 'out.push(...DOIS_PELO_PRONOME', 'if (false) out.push(...DOIS_PELO_PRONOME'], [MOD, 'E_OUTRO, E_OUTRO_FORA, COM_OUTRO_FORA]', 'E_OUTRO]'],
  [F15, 'if (maisGente[i]) return', 'if (false) return'], [F15, "dizOSozinho2512(args.textos?.[i]?.fala ?? '') ?", 'true ?'], [F15, 'args.mostraGente && !args.mostraGente(v) ? `people in the shot — ${v}` : v', 'v'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 90)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'); assert.equal(rota.split("textos: scenes.map((s) => ({ fala: s.voiceover ?? '', marcador: s.stockSearchQuery ?? '' }))").length, 3, 'a fala e a marcação do plano, nunca o visual que nós escrevemos')
console.log(`ok: uma pessoa só (${MAIS_GENTE.length} frases com mais gente, ${UMA_SO.length} com uma só, ${contra.length}/${contra.length} contraprovas reprovadas)`)
