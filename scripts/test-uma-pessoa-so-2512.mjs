// KINEO-UMA-PESSOA-SO-2512 — três respostas: nada mostra outra pessoa em cena, mesmo citada = a ordem de sempre, byte a byte; certeza de mais gente = sem ordem; sinal sem certeza = a neutra.
// Na dúvida entre uma e duas fica a ordem de hoje: repetir o protagonista é o defeito que o cliente mais vê (CEO, 25/12).
// Cena de uma pessoa NUNCA recebe "other people". O filme sem elenco não muda. Offline.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { ATAQUE_SOLO, GRADE_COISA, DUPLA_VOLTA_2, DUPLA_VOLTA_3, GRADE_ACOMPANHADA, GRADE_SOLO, MAIS_GENTE, SOLO_VOLTA_2, SOLO_VOLTA_3, UMA_SO } from './test-support/mais-gente-2512-casos.mjs'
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
  const conta = (fala, marcador = '') => M.quantaGentePorPlano2512([{ fala, marcador }])[0]
  for (const t of [...MAIS_GENTE, ...DUPLA_VOLTA_2, ...DUPLA_VOLTA_3, ...Object.values(GRADE_ACOMPANHADA).flat()]) assert.notEqual(conta(t), 'uma', 'a segunda pessoa seria apagada: ' + t)
  for (const t of [...UMA_SO, ...SOLO_VOLTA_2, ...SOLO_VOLTA_3, ...Object.values(GRADE_SOLO).flat()]) assert.equal(conta(t), 'uma', 'a cena de uma pessoa perdeu a ordem de hoje: ' + t)
  for (const [t, m] of ATAQUE_SOLO) assert.equal(conta(t, m), 'uma', t)
  // a grade das voltas do GPT: quem faz × o verbo × uma coisa que só CITA gente. Nenhuma perde a ordem de hoje
  if (!troca) for (const s of GRADE_COISA.quem) for (const v of GRADE_COISA.verbo) for (const o of GRADE_COISA.coisa) assert.equal(conta(`${s} ${v} ${o}.`), 'uma', `${s} ${v} ${o}`)
  // com certeza só onde o texto conta gente; quem não cita ninguém fica com a ordem de sempre
  for (const t of ['Two strangers huddle under an umbrella.', 'A couple dances in the kitchen.', 'Maria and John run through the rain.', 'The bride and groom cut the cake.', 'A boy and his father fix the boat.', 'They embrace, grateful for the reunion.', 'Um homem e uma mulher discutem.', 'Eles se abraçam.', 'Zwei Brüder lachen.', 'Два брата смеются.', 'זוג רוקד.']) assert.equal(conta(t), 'mais', t)
  for (const t of ['A shy baker leaves a loaf of bread outside.', 'He opens the door slowly.', 'The old man, a fisherman, waits by the sea.', 'She becomes a queen.', 'Ele é um velho pescador.', 'Um menino caminha sozinho.', 'Ella era una niña.', 'Elle suit la lumière.', 'Er ist ein alter Mann.', 'Он несёт фонарь.', 'ילד הולך לבד.', 'He said: "My brothers are gone."', 'He cooks and guards the fire.']) assert.equal(conta(t), 'uma', t)
  for (const m of ['family laughing together', 'crowd reacting', 'man enters room, woman changes dress']) assert.equal(conta('The night goes on.', m), 'duvida', m); assert.equal(conta('The night goes on.', 'lonely woman, tired baker'), 'uma')
  assert.equal(conta('The night goes on.', 'two people with kites'), 'mais')
  for (const m of ['woman alone apartment', 'man in black shirt', 'basket on doorstep', 'taxi interior, rain outside']) assert.equal(conta('The night goes on.', m), 'uma', m)
  const seq = (...f) => [...M.quantaGentePorPlano2512(f.map((fala) => ({ fala })))]
  assert.deepEqual(seq('Two strangers huddle under an umbrella.', 'They start talking.', 'They laugh.'), ['mais', 'mais', 'mais'])
  assert.deepEqual(seq('The stars shine.', 'They guide him home.'), ['uma', 'uma'])
  assert.deepEqual(seq('She opens the letter her mother wrote.', 'The words stay with her. They guide her through the dark.', 'They fade.'), ['uma', 'uma', 'uma'], 'quem só é citado não contagia o plano seguinte'); assert.deepEqual(seq('He hugs her.', 'They glow.', 'They fade.'), ['duvida', 'duvida', 'duvida'], 'a dúvida nunca vira certeza')
  assert.deepEqual(seq('Two friends part ways.', 'She keeps the stones. They guide her home.', 'They glow.'), ['mais', 'duvida', 'duvida'], 'a memória desce com a dúvida')
  assert.deepEqual(seq('Two friends part ways.', 'She walks home.', 'They glow.'), ['mais', 'uma', 'duvida'], 'e com o plano de uma pessoa'); assert.deepEqual(seq('Two friends run.', 'Rain falls.', 'They laugh.'), ['mais', 'uma', 'mais']); assert.deepEqual(seq('Two strangers meet.', 'The baker opens both ovens.', 'They glow.'), ['mais', 'uma', 'duvida'], 'o sujeito mudou')
  // a frase neutra: sem "other people", e os leitores do plano não a tomam por cena sem gente nem por ação
  const N = M.ORDEM_NEUTRA_2512, limpo = 'A woman holds a letter by the window.'
  assert.ok(!/other people|together|nobody|no one/i.test(N)); assert.equal(L('lib/cinematic/folhaDePersonagem.ts').planoNegaGente(N), false)
  assert.equal(M.semOrdemNeutra2512('X. ' + N + limpo), 'X. ' + limpo); assert.equal(M.semOrdemNeutra2512(limpo), limpo)
  const Q = L('lib/cinematic/filmQuality.ts'), ESTILO = L('lib/cinematic/sceneStyle.ts').deriveStyleAnchor('A woman reads a letter.'), longo = 'Film visual medium: photorealistic live action. ' + limpo + ' She folds it slowly. '.repeat(12)
  assert.equal(Q.promptCurtoDoFilmeKling4(longo.replace(limpo, N + limpo), ESTILO), Q.promptCurtoDoFilmeKling4(longo, ESTILO), 'o plano curto guarda o espaço para a ação')
  // todo plano do Kling 4 (e o do Gemini, que nasce dele) passa pelo encurtador: lib/kling4Trial.ts nunca vê a frase
  assert.ok(!L('lib/cinematic/cenaKling4.ts').promptDaCenaKling4(longo.replace(limpo, N + limpo), ESTILO, 1).includes('physically present'))
  const AI = L('lib/cinematic/acaoInteira2412.ts'), acao = 'A woman in a grey coat walks along the quiet harbour wall and stops beside the red boat, then she lifts the lantern.', linha = 'cabeçalho\n0-5 s (shot 1, hard cut): A woman in a grey coat walks along the quiet harbour wall and stops'
  assert.deepEqual(AI.acaoInteiraNoGemini2412(linha, [acao + ' ' + N]), AI.acaoInteiraNoGemini2412(linha, [acao])); assert.equal(AI.acaoInteiraNoGemini2412(linha, [acao]).planos.length, 1)
  // no FIM da linha: a sequência da rota (protagonista em toda cena → fichas → ordem), com e sem a leitura do texto
  const roda = (elenco, falas, visuals, com = true, marcas = []) => {
    const p = E.protagonistaEmTodaCena({ visuals, elenco, porNome: false, mostraGente: A.visualMostraAlguem, mostraPessoa: A.visualMostraPessoa, ...(com ? { textos: falas.map((fala, i) => ({ fala, marcador: marcas[i] ?? '' })) } : {}) })
    const a = A.ajustarPromptsDoElenco({ prompts: visuals.map((v) => 'P: ' + v), visuals: p.visuals, falas, elenco }); for (const i of p.forcadas) a.prompts[i] = E.ORDEM_DO_PROTAGONISTA(elenco[0].canonica) + a.prompts[i]; for (const i of p.neutras ?? []) a.prompts[i] = N + a.prompts[i]
    return [...a.prompts]
  }
  const guarda = [[ficha('the new friend')], ['Two strangers huddle under an umbrella, waiting for the bus.', 'As they start talking, they see their bus drive away.', 'They laugh in the rain.'], ['A close-up shot of two strangers huddled under a colorful umbrella.', 'The two strangers look surprised as they see their bus pulling away.', 'A tracking shot following the two strangers as they share a laugh.']]
  assert.ok(roda(...guarda, false).every((x) => x.startsWith(ORDEM)), 'o defeito, reproduzido'); assert.deepEqual(roda(...guarda), guarda[2].map((v) => 'P: ' + v), 'o plano de duas pessoas vai como foi descrito, sem ordem e sem ficha nova')
  const padeiro = [[ficha('the baker')], ['Every night, a shy baker leaves a loaf of bread outside.', 'He finds a mysterious key.', 'The key opens a hidden pantry.'], ['A loaf in a basket under moonlight.', 'A man holds a key in the morning light.', 'A key turns in a wooden door.']]
  assert.deepEqual(roda(...padeiro), roda(...padeiro, false), 'filme de uma pessoa: byte a byte'); assert.ok(roda(...padeiro).every((x) => x.startsWith(ORDEM)))
  // toda cena solo que cita alguém, nas sete línguas: nunca "other people", nunca "together with", e a ficha entra no máximo uma vez
  for (const [t, m] of [...ATAQUE_SOLO, ...[...UMA_SO, ...SOLO_VOLTA_2, ...SOLO_VOLTA_3, ...Object.values(GRADE_SOLO).flat()].map((x) => [x])]) for (const v of ['A woman stands by the window in soft light.', 'A watch lies on a wooden table.']) {
    const [x] = roda([ficha('Ana')], [t], [v], true, [m])
    assert.ok(!/other people|together with|people in the shot|people —/i.test(x), 'cena solo com "other people": ' + t); assert.ok(x.startsWith(ORDEM), t); assert.equal(x, roda([ficha('Ana')], [t], [v], false)[0], 'a ordem de sempre, byte a byte')
  }
  for (const t of Object.values(GRADE_ACOMPANHADA).flat()) assert.ok(!roda([ficha('Ana')], [t], ['A quiet square at noon.'])[0].includes(ORDEM), t)
  for (const [fala, visual] of [['She opens another door.', 'A dim hallway with a door.'], ...['folds another baby stroller', 'folds another baby dress', 'folds another baby sling', 'finds another toy soldier in the box', 'finds another soldier in the box'].map((x) => [`Ana ${x}.`, 'A woman stands by the window in soft light.']), ['She closes both eyes.', 'A woman in soft light.']]) { const r = E.protagonistaEmTodaCena({ visuals: [visual], elenco: [ficha('Ana')], porNome: false, mostraGente: A.visualMostraAlguem, mostraPessoa: A.visualMostraPessoa, textos: [{ fala }] }); assert.deepEqual([[...r.forcadas], r.neutras], [[0], undefined], fala) }
  { const r = E.protagonistaEmTodaCena({ visuals: ['two engines humming'], elenco: [ficha('Ana')], porNome: false, mostraGente: A.visualMostraAlguem, mostraPessoa: A.visualMostraPessoa, textos: [{ fala: 'She watches two engines as they both run.' }] }); assert.deepEqual([[...r.forcadas], r.neutras], [[0], undefined], 'motores não são gente') }
  { const r = E.protagonistaEmTodaCena({ visuals: ['A dim hallway.'], elenco: [ficha('Ana')], porNome: false, textos: [{ fala: 'He hugs her.' }] }); assert.deepEqual([[...r.forcadas], [...r.neutras]], [[], [0]]) }
  // a mãe entra e o filho fica, com UMA ficha; a mãe sozinha não leva a ficha do filho
  const mae = roda([ficha('Leo')], ['His mother hugs him.', 'His mother waits by the door.'], ['A woman hugs a boy in a kitchen.', 'A woman sits in the dark.'])
  assert.ok(mae[0].startsWith(N) && mae[0].split('Leo, a person').length === 2); assert.equal(mae[1], N + 'P: A woman sits in the dark.')
  assert.equal(roda([ficha('the king')], ['Two armies of men march.'], ['A vast battlefield under a stormy sky.'])[0].includes('No people'), false)
  assert.equal(roda([ficha('the king')], ['Two soldiers march.'], ['A vast battlefield under a stormy sky.'])[0], 'P: A vast battlefield under a stormy sky.', 'o cliente disse que há gente: sem "no people"')
  for (const v of [[], ['']]) { const r = E.protagonistaEmTodaCena({ visuals: v, elenco: [], textos: v.map((fala) => ({ fala })) }); assert.deepEqual([[...r.forcadas], r.neutras], [[], undefined], 'sem elenco (filme sem rosto): nada') }
  for (const x of ['a man '.repeat(1500), 'he '.repeat(3000), 'his '.repeat(3000), 'a'.repeat(9000), 'the big '.repeat(1500) + 'king', ': A'.repeat(2000), 'ele ve '.repeat(1500), 'que a '.repeat(2000) + 'dois irmãos']) { const t0 = performance.now(); conta(x, x); assert.ok(performance.now() - t0 < 400, 'lento: ' + x.slice(0, 10)) }
}
prova()
const contra = [
  [MOD, "ModoUmaPessoaSo2512 = 'public'", "ModoUmaPessoaSo2512 = 'off'"], [MOD, 'SOZINHO_OU_PASSADO.test(t) || EM_IMAGEM.test(t) || dizOSozinho2512(fala)', 'dizOSozinho2512(fala)'], [MOD, 'ABRE_A_ORACAO.test(antes) && ', ''], [MOD, 'casalDeGente(t, m))\n', 'true)\n'], [MOD, ' && !contaCoisa(m[0]))\n', ')\n'],
  [MOD, '  if (SOZINHO_OU_PASSADO.test(t)) return false\n', ''], [MOD, '  if (EM_IMAGEM.test(t)) return false\n', ''], [MOD, 'return !AUSENTE.test(antes) && !E_COISA', 'return !E_COISA'], [MOD, '!eDono(antes) && ', ''], [MOD, ' && !PESSOA.test(m[0])', ''], [MOD, 'if (abre && nomes.some', 'if (false && nomes.some'], [MOD, '!EXPLICA_OBJETO.test(antes) && ', ''], [MOD, 'fala.replace(DE_FORA, \' \')', 'fala'],
  [MOD, 'DOIS_GENEROS.some(([a, b]) => a.test(presentes) && b.test(presentes)) || ', ''], [MOD, '(todas([QUANTIFICA], t).some(filtroBase) && todas([SEM_DIZER_QUEM], t).some((m) => ABRE_A_ORACAO.test(t.slice(0, m.index)))) || ', ''], [MOD, 'todas([QUANTIFICA], t).some(filtroBase) && ', ''], [MOD, 'todas([SEM_DIZER_QUEM], t).some((m) => ABRE_A_ORACAO.test(t.slice(0, m.index)))', 'todas([SEM_DIZER_QUEM, /both|another/giu], t).length > 0'], [MOD, ' && naCena(antes, depois) }', ' }'], [MOD, ' || INTERAGE.test(antes) }', ' }'], [MOD, 'BONECO.test(antes + m) ||', ''], [MOD, 'TERMINA_EM_PESSOA.test(m) && !SEGUE_PESSOA.test(depois)', 'false'], [MOD, '(ALGUEM.test(t) && dizOSozinho2512(fala)) || ', ''], [MOD, ' || CHEGA_OUTRO.test(t)) return true', ') return true'], [MOD, 'HOMEM.test(marca) && MULHER.test(marca)', 'false'], [MOD, ' || GRUPO_NA_MARCA.test(marca)', ''],
  [MOD, ' && !E_A_MESMA.test(antes)', ''], [MOD, "ANAFORA.test(t) && antes !== 'uma'", 'ANAFORA.test(t)'], [MOD, "antes === 'mais' && (dizOSozinho2512(fala) || PESSOA.test(t)) ? 'duvida' : antes", 'antes'], [MOD, ', ...NOVO_E_PRONOME', ''], [MOD, 'do not add anyone else. ', 'nobody else is added. '],
  [F15, 'neutras.push(i)', ''], [F15, "if (gente[i] === 'mais' || gente[i] === 'duvida') {", "if (gente[i] === 'mais') {"], [F15, 'if (gente[i] === \'mais\') return dito', 'if (true) return dito'], [F15, 'vazio ? `people — ${v}` : v', 'v'],
  ['lib/cinematic/filmQuality.ts', 'semOrdemNeutra2512(prompt)', 'prompt'],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 90)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8'); assert.equal(rota.split('for (const i of protagonista15.neutras ?? []) if (classicScenePrompts[i]) classicScenePrompts[i] = ORDEM_NEUTRA_2512 + classicScenePrompts[i]').length, 2, 'a rota põe a ordem neutra'); assert.equal(rota.split("textos: scenes.map((s) => ({ fala: s.voiceover ?? '', marcador: s.stockSearchQuery ?? '' }))").length, 3, 'a fala e a marcação do plano, nunca o visual que nós escrevemos')
console.log(`ok: uma pessoa só (${MAIS_GENTE.length} frases com mais gente, ${UMA_SO.length} com uma só, grade de ${Object.values(GRADE_SOLO).flat().length} solo e ${Object.values(GRADE_ACOMPANHADA).flat().length} acompanhada em 7 línguas, ${contra.length}/${contra.length} contraprovas reprovadas)`)
