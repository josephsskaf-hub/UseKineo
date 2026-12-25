// KINEO-TERCEIRA-PESSOA-2512 — a 3ª e a 4ª pessoa têm aparência fixa no texto do motor, sem tirar uma letra da ação; até duas pessoas, nada muda. Offline, nomes inventados.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const CENA = 'lib/cinematic/pessoaEmCena2512.ts', MOD = 'lib/cinematic/terceiraPessoa2512.ts', OMNI = 'lib/cinematic/omniMultiBloco0612.ts'
const carrega = (troca) => createOfflineLoader({ evaluationTimeoutMs: 60000, source: (r, texto) => {
  const t = texto.replace(/\r\n/g, '\n')
  if (!troca || r !== troca[0]) return t
  assert.equal(t.split(troca[1]).length, 2, 'contraprova sem alvo único: ' + troca[1].slice(0, 80))
  return t.replace(troca[1], () => troca[2])
} })
const h = (name, mais = {}) => ({ name, role: null, role_text: null, kind: 'human', species: 'human', species_text: null, gender: null, age_text: null, ...mais })
const f = (nome) => ({ nome, nucleo: nome, tipo: 'humano', origem: 'modelo', canonica: `${nome}, a woman with straight black hair, wearing a red coat`, protagonista: true, genero: null })
const lidos = (...p) => ({ protagonist: p[0], supporting: p.slice(1), places_and_orgs: [] })
const ROTEIRO = 'Mina finds a key. Rolf hides it. Greta watches from the bridge. Otto laughs.'
// [nome, plano]: a cena só cita a pessoa, ou o nome é outra coisa → nada muda
const SO_CITADA = [['Greta', "Close-up of Greta's empty chair by the window."], ['Greta', 'A letter from Greta lies on the table.'], ['Greta', 'The room without Greta, dust in the light.'], ['Greta', 'Without Greta, the kitchen is dark.'], ['Greta', 'Before Greta arrives, the room is silent.'],
  ['Greta', 'Mina looks at a photo of Greta.'], ['Greta', 'Mina holds a photo of herself with Greta.'], ['Greta', 'Mina sees Greta in an old photograph.'], ['Greta', "Mina looks at Greta's face in the locket."], ['Greta', 'A mural of Rolf and Greta covers the wall.'], ['Greta', 'A close-up of the last photo in the strip, revealing Greta, smiling.'], ['Greta', 'A tombstone engraved with Greta.'],
  ['Greta', 'Mina waits for Greta on the platform.'], ['Greta', 'Mina writes to Greta by candlelight.'], ['Greta', 'Mina holds a letter addressed to Greta.'], ['Greta', "Mina walks past Greta's old school."], ['Greta', "Mina hears Greta's voice."], ['Greta', 'Snow covers the bench where Greta sat.'], ['Greta', 'Greta is gone, the bed is empty.'],
  ['Greta', 'The boat Greta sails under the bridge.'], ['Greta', 'The note reads "Goodbye. Greta runs home."'], ['Greta', "Close-up of Greta's hand-written recipe."], ['Will', 'Will the lamp survive the storm?'], ['April', 'In April the river breaks its ice.'], ['Rose', 'Rose light fills the empty valley.'], ['Rose', 'Rose petals fall slowly over the table.'], ['June', 'June brings heavy rain.'], ['Faith', 'Faith keeps the village together.'], ['Sky', 'Sky turns red above the city.']]
const EM_CENA = [['Greta', 'Greta opens the door and smiles.'], ['Greta', 'Mina hugs Greta at the station.'], ['Greta', "Greta's hands hold the lamp."], ['Greta', "Tears roll down Greta's cheeks."], ['Greta', 'Close on Greta, tired, by the window.'], ['Greta', 'Wide shot of Mina, Rolf and Greta on the beach.'], ['Greta', 'Behind Mina, Greta locks the door.'], ['Greta', 'Mina hands a letter to Greta.'], ['Greta', 'Greta looks at a photo of Mina.'],
  ['Greta', 'A dark corridor, empty except for Rolf and Greta walking side by side.'], ['Greta', 'An empty chair across from Greta.'], ['Greta', 'His son Greta (the person in the second reference image) clearly visible.'], ['Greta', 'Now Greta holds the crown.'], ['Greta', 'A shadowy figure of Greta in the background.'], ['Mrs. Lund', 'Mrs. Lund pours tea in the garden.'], ['Rose', 'Rose opens the window and smiles.'], ['Will', 'Will runs down the stairs.'], ['April', 'Mina hugs April in the rain.'], ['Lily', 'Lily and Mina run through the field.']]
function prova(troca) {
  const L = carrega(troca), M = L(MOD), menor = L('lib/cinematic/referenciaUnica2411.ts').textoDizMenor2511
  const le = (p, elenco = [f('Mina'), f('Rolf')], pedido = ROTEIRO, mais = {}) => M.pessoasSemFicha2512({ lidos: lidos(...p), elenco, pedido, roteiro: ROTEIRO, ...mais })
  const quatro = le([h('Mina'), h('Rolf'), h('Greta', { gender: 'female' }), h('Otto', { gender: 'male' })])
  assert.deepEqual([...quatro].map((p) => p.nome), ['Greta', 'Otto']); assert.match(quatro[0].frases[0], /^Greta is a woman with .*hair.*, wearing a plain \w+ \w+\.$/); assert.match(quatro[1].frases[0], /^Otto is a man with /)
  assert.doesNotMatch(quatro[0].frases[0], /straight black hair|red coat/, 'repetiu a cara da protagonista'); assert.equal(JSON.stringify(quatro), JSON.stringify(le([h('Mina'), h('Rolf'), h('Greta', { gender: 'female' }), h('Otto', { gender: 'male' })])), 'não é fixa')
  const elas = ['Greta', 'Selma', 'Nadia', 'Ilse', 'Brit', 'Tove', 'Runa', 'Odile']; for (const x of elas) for (const y of elas) if (x < y) { const [p, q] = le([h('Mina'), h('Rolf'), h(x, { gender: 'female' }), h(y, { gender: 'female' })]).map((z) => z.frases[0].replace(/^\S+ is a woman with /, '').split(', wearing ')); assert.ok(p[0] !== q[0] && p[1] !== q[1], `${x} e ${y} saíram iguais`) }
  // o que inventamos nunca diz de onde a pessoa é: nenhuma cor de cabelo, para nome nenhum
  for (const x of [...elas, 'Kenji', 'Aiko', 'Ngozi', 'Tunde', 'Priyanka', 'Ravi', 'Xiu', 'Soledad', 'Bjorn']) for (const gender of ['female', 'male', null]) for (const s of le([h('Mina'), h('Rolf'), h(x, { gender })])[0].frases) assert.doesNotMatch(s, /(?:blond|red|brown|black|dark|auburn|ginger|silver|grey|gray|white|fair)[\w-]* (?:\S+ )?hair|skin|eyes/, s)
  // o papel: quem é idoso tem cabelo grisalho; quem tem roupa própria é o papel; o que é de outra pessoa não é dela
  const papel = (role, mais = {}) => le([h('Mina'), h('Rolf'), h('Greta', { gender: 'female', role, role_text: role, ...mais })])[0]?.frases[0] ?? ''
  for (const p of ['grandmother', 'great-grandmother', 'old fisherwoman', 'elderly neighbour', 'village elder', 'velha pescadora idosa', 'abuela']) assert.match(papel(p), /^Greta is an elderly woman.* with grey hair, wearing a plain /, p)
  for (const [p, q] of [['nun', 'a nun'], ['the knight', 'a knight'], ['head nurse', 'a head nurse'], ['drag queen', 'a drag queen'], ['ghost', 'a ghost'], ['guardian angel', 'a guardian angel'], ['fantasma', 'a ghost'], ['witch doctor', 'a witch doctor'], ['Security Guard', 'a security guard'], ['evil queen', 'an evil queen'], ['45-year-old police officer', 'a 45-year-old police officer'], ['old king', 'an elderly king with grey hair'], ['police officer', 'a police officer'], ['queen of the north', 'a queen'], ['freira', 'a nun'], ['caballero', 'a knight'], ['enfermera', 'a nurse'], ["her grandmother's nurse", 'a nurse']]) assert.equal(papel(p), 'Greta is ' + q + '.', p)
  assert.equal(papel('elderly nun'), 'Greta is an elderly nun with grey hair.')
  for (const p of ["the king's daughter", "soldier's widow", 'wife of a police officer', "doctor's assistant", 'retired nurse', 'former soldier', 'fake doctor', 'mother of the bride', 'friend of the nun', 'chess king fan']) assert.doesNotMatch(papel(p), /\b(?:king|soldier|police officer|doctor|nurse|bride|nun)\b/, p)
  for (const p of ['old friend', 'old classmate', '35-year-old teacher', 'elder sister', 'old rival', 'Old Town baker', 'velho amigo', 'young wife of an old king', 'oldest daughter', 'mother of a 70-year-old man']) assert.doesNotMatch(papel(p), /elderly|grey hair|70-year/, p)
  for (const p of ['student', 'little sister', 'daughter', 'classmate', 'best friend']) assert.doesNotMatch(papel(p), /woman|girl|child|year/, p + ': idade que ninguém disse')
  assert.match(papel('mother of a 5-year-old boy'), /^Greta is a woman with /); assert.match(papel('teacher'), /^Greta is a woman, a teacher, with .*, wearing /)
  assert.match(papel('soldier', { age_text: '17 years old' }), /^Greta is a 17-year-old girl .*wearing a plain /)
  const turma = le([h('Mina'), h('Rolf'), h('Greta', { gender: 'female' })], [{ ...f('Mina'), canonica: 'Mina, a 9-year-old girl' }, f('Rolf')])[0]; assert.doesNotMatch(turma.frases.join(' '), /woman/, 'numa história de criança, sem papel, ninguém vira adulto')
  assert.deepEqual([...le([h('Mina'), h('Rolf'), h('Greta')], [f('Mina')])].map((p) => p.nome), ['Rolf', 'Greta']) // o elenco só levou uma
  // até duas pessoas, sem leitura, sem elenco: nada
  for (const x of [le([h('Mina'), h('Rolf')]), le([h('Mina'), h('Rolf')], [f('Mina')]), le([h('Mina')], [f('Mina')]), M.pessoasSemFicha2512({ lidos: null, elenco: [f('Mina'), f('Rolf')], pedido: '', roteiro: ROTEIRO }), le([h('Mina'), h('Rolf'), h('Greta')], [])]) assert.equal(x.length, 0)
  for (const t of ['Photoreal film. Greta waits.', '']) assert.equal(M.comPessoas2512(t, [], 512), t)
  // o que o autor escreveu vence; a idade é a dita, e ninguém ganha idade que não foi dita
  const g = (mais, pedido, extra) => le([h('Mina'), h('Rolf'), h('Greta', mais)], undefined, pedido, extra)[0]
  assert.equal(g({}, 'GRETA: Teenage girl with brown hair, pink hoodie, and dark pants. Shy.\nMina runs.').frases[0], 'Greta: teenage girl with brown hair, pink hoodie, and dark pants.')
  assert.doesNotMatch(g({ gender: 'female' }, 'Greta waits in a yellow coat.').frases[0], /wearing/); assert.doesNotMatch(g({ gender: 'female' }, 'Greta has long red braids.').frases[0], /hair/)
  const crianca = g({ gender: 'female', age_text: 'a 9-year-old' }); assert.match(crianca.frases[0], /^Greta is a 9-year-old girl .*wearing a plain /); for (const x of [...crianca.frases, ...crianca.semRoupa]) { assert.match(x, /9-year-old girl/); assert.ok(menor(x)) }
  assert.match(g({ gender: 'male', role: 'teenager' }).frases[0], /is a boy .*wearing a plain /); assert.match(g({ age_text: 'an 11-year-old' }).frases[0], /is an 11-year-old child/)
  for (const p of quatro) for (const x of p.frases) assert.doesNotMatch(x, /\d|years|thirties|twenties|young|old/)
  const semSexo = g({}); assert.match(semSexo.frases[0], /is a person with /); assert.doesNotMatch(semSexo.frases.join(' '), /dress|skirt|is a person\./)
  assert.match(g({ gender: 'female' }, ROTEIRO, { roupaDaEpoca: 'period-accurate medieval clothing' }).frases[0], /wearing period-accurate medieval clothing\.$/)
  assert.equal(g({ kind: 'animal', species: 'goat' }).frases[0], 'Greta is a goat.')
  // no texto do motor: só no plano que cita, antes da cauda, a ação inteira, e nunca passa do teto
  const plano = 'Photoreal film. Identity: Mina, a woman. Greta leans in close and whispers to Mina while the rain falls. no readable text, letters, numbers, labels or signage Mouth closed, no speaking.'
  const acao = 'Greta leans in close and whispers to Mina while the rain falls.'
  for (const teto of [512, 260, 220, 190, 100]) { const x = M.comPessoas2512(plano, quatro, teto); assert.ok(x.includes(acao), 'a ação perdeu letra'); assert.ok(x.length <= Math.max(teto, plano.length)); assert.match(x, /no readable text, letters, numbers, labels or signage Mouth closed, no speaking\.$/); assert.equal(M.comPessoas2512(x, quatro, teto), x); if (teto === 512) assert.ok(x.includes(quatro[0].frases[0]) && !x.includes('Otto')); if (teto === 100) assert.equal(x, plano) }
  // sem espaço, quem cede é a repetição do estilo na ficha, nunca a ação; e só no plano que já abre dizendo que é filmagem real
  const cheio = (meio) => `${meio} Identity: Mina, a woman with straight black hair, wearing a red coat; a real person filmed in photorealistic live action, natural skin texture and real fabric clothing. ${acao} no readable text, letters, numbers, labels or signage Mouth closed, no speaking.`
  const real = M.comPessoas2512(cheio('Photoreal film.'), quatro, 330); assert.doesNotMatch(real, /a real person filmed/); assert.ok(real.includes('Mina, a woman with straight black hair, wearing a red coat. ' + acao) && real.includes(quatro[0].frases[0]) && real.length <= 330, real)
  const desenho = cheio('3D animated film.'); assert.equal(M.comPessoas2512(desenho, quatro, 330), desenho); assert.ok(M.comPessoas2512(cheio('Photoreal film.'), quatro, 512).includes('a real person filmed'), 'com espaço, nada sai')
  assert.equal(M.comPessoas2512('Photoreal film. Mina walks. Mouth closed, no speaking.', quatro, 512), 'Photoreal film. Mina walks. Mouth closed, no speaking.')
  const vestida = M.comPessoas2512('Photoreal film. Greta, dressed in a silver gown, laughs. No other characters, no animals, no people, no added props. Mouth closed, no speaking.', quatro, 512); assert.doesNotMatch(vestida, /wearing|No other characters/); assert.match(vestida, /Greta is a woman with/)
  assert.equal(M.citaPessoaSemFicha2512('Greta runs.', quatro), true); assert.equal(M.citaPessoaSemFicha2512('Gretas run.', quatro), false)
  // a pessoa só ganha aparência quando está na cena: nos dois caminhos, plano e cabeçalho
  for (const [casos, quer] of [[SO_CITADA, false], [EM_CENA, true]]) for (const [nome, plano] of casos) {
    const dela = [{ nome, frases: [nome + ' is a woman with short hair, wearing a plain green shirt.'], semRoupa: [nome + ' is a woman with short hair.'] }], filme = 'Photoreal film.\n0-5 s (shot 1, hard cut): ' + plano
    assert.equal(M.comPessoas2512(plano, dela, 512) !== plano, quer, 'plano: ' + plano); assert.equal(M.comPessoasNoFilme2512(filme, dela) !== filme, quer, 'filme: ' + plano); assert.equal(M.citaPessoaSemFicha2512(plano, dela), quer, 'cita: ' + plano)
  }
  for (const x of ['a '.repeat(3000), 'Greta '.repeat(800), 'Greta, '.repeat(700), `to ${'x '.repeat(2000)} Greta`, "Greta's ".repeat(700), '('.repeat(3000) + 'Greta']) { const t0 = performance.now(); L(CENA).pessoaEmCena2512(x, 'Greta'); assert.ok(performance.now() - t0 < 200, 'lento: ' + x.slice(0, 12)) }
  // no FIM da linha: os blocos do Omni em 35 e 60 s, com a mesma aparência em todo plano que cita a pessoa
  const falas = ['Mina finds a silver key under the old bridge at dawn. Rolf hides it inside his long grey coat before anyone sees.', 'Greta leans in close and whispers the secret to the whole silent crowd. Otto laughs so loudly that the pigeons fly away.', 'Mina opens the last door with the silver key. Greta waits alone on the other side of the bridge.']
  const blocos = (pessoas, seg) => L(OMNI).montarBlocosOmni0612({ segundosAlvo: seg, aspecto: '9:16', cenas: falas.map((voiceover) => ({ voiceover, prompt: `Photoreal film. ${voiceover.split('. ')[0]}. Mouth closed, no speaking.`, seconds: seg / 3, ...(pessoas ? { pessoas } : {}) })), narracaoCompleta: falas.join(' '), estiloVisual: 'photorealistic', modo: 'public' }).blocos.map((b) => String(b.input?.prompt ?? b.prompt))
  for (const seg of [35, 60]) {
    const com = blocos(quatro, seg), sem = blocos(null, seg); assert.equal(com.length, sem.length); let citados = 0
    com.forEach((x, i) => {
      const planos = (y) => y.slice(y.indexOf('\n')), cabeca = x.slice(0, x.indexOf('\n')); assert.equal(planos(x), planos(sem[i]), 'um plano mudou') // a ação inteira, letra por letra
      for (const p of quatro) { const cita = new RegExp(p.nome).test(planos(x)); assert.equal(cabeca.includes(p.frases[0]), cita, p.nome + ' no bloco ' + i); if (cita) citados++ }
      if (!/Greta|Otto/.test(planos(x))) assert.equal(x, sem[i])
    })
    assert.ok(citados >= 2, 'nenhum bloco cita a terceira pessoa')
  }
  const filme = '15-second film, 2 shots.\n0-7 s (shot 1, hard cut): Mina walks.\n7-15 s (shot 2, hard cut): Greta, dressed in a silver gown, laughs.', nele = M.comPessoasNoFilme2512(filme, quatro)
  assert.ok(nele.endsWith(filme.slice(filme.indexOf('\n')))); assert.match(nele.split('\n')[0], /only in the shots where they are on screen: Greta is a woman with [^.]*\.$/); assert.doesNotMatch(nele.split('\n')[0], /Otto|wearing/); assert.equal(M.comPessoasNoFilme2512(nele, quatro), nele)
  assert.equal(M.comPessoasNoFilme2512('film\nMina walks.', quatro), 'film\nMina walks.'); assert.equal(M.comPessoasNoFilme2512(filme, []), filme)
}
prova()
const contra = [
  [MOD, "ModoTerceiraPessoa2512 = 'public'", "ModoTerceiraPessoa2512 = 'off'"],
  [MOD, 'if (a.elenco.length + fora.length < 3) return []', ''],
  [MOD, "if (!usados.includes(v)) return v", 'return v'],
  [MOD, "if (dele && (CABELO.test(dele) || ROUPA.test(dele)))", 'if (false)'],
  [MOD, "ROUPA.test(dito) ? '' : ", ''],
  [MOD, "CABELO.test(dito) ? '' : ", ''],
  [MOD, "PECAS[menor ? 'menor' : 'adulto']", "['dress'] && ['dress', 'dress', 'dress']"],
  [MOD, "'short hair combed back', 'short side-parted hair'", "'short red hair', 'short side-parted hair'"],
  [MOD, "forma && idoso ? 'grey hair' : forma", 'forma'],
  [MOD, 'm && m.index + m[0].length === s.length ? ', 'm ? '],
  [MOD, ".replace(/^.*['’]s\\s+/iu, '')", ''],
  [MOD, "menor || NAO_VESTE.test(`${p.role ?? ''} ${p.role_text ?? ''}`) ? null", 'menor ? null'],
  [MOD, 'if (farda) {', 'if (false) {'],
  [MOD, 'inteiro(diz(COM_ROUPA_PROPRIA))', 'diz(COM_ROUPA_PROPRIA)'],
  [MOD, 'if (emDuvida) {', 'if (false) {'],
  [MOD, 'IDOSO.test(n) || VELHO.test(n)', 'IDOSO.test(n) || /old/iu.test(n)'],
  [MOD, 'formas.find((f) => cps(onde) + cps(f) + 1 <= teto)', 'formas[0]'],
  [MOD, "ROUPA.test(trecho) ? p.semRoupa : p.frases", 'p.frases'],
  [MOD, "t.replace(REPETE_O_ESTILO, '')", 't'],
  [MOD, "/^Photoreal film\\./u.test(t.trim())", 'true'],
  [MOD, "limpo.replace(SOZINHA, '')", 'limpo'],
  [OMNI, 'const p = comPessoasNoFilme2512(promptBloco, cenasOriginais[0].pessoas)', 'const p = promptBloco'],
  [MOD, 'pessoaEmCena2512(planos, p.nome) && !p.frases', '!p.frases'],
  [MOD, 'pessoaEmCena2512(planos, p.nome) && !p.frases', 'nomeEm(p.nome).test(planos) && !p.frases'], // o defeito da CEO, no cabeçalho
  [MOD, 'pessoas.filter((p) => pessoaEmCena2512(limpo, p.nome))', 'pessoas.filter((p) => nomeEm(p.nome).test(limpo))'], // e no plano
  [CENA, 'if (DENTRO_DA_IMAGEM.test(depois.split(/[,;]/u)[0]) || AUSENTE.test(depois.trimStart())) return false', ''],
  [CENA, '(IMAGEM_DE.test(antes) && !PARA_ELA.test(antes))', 'false'],
  [CENA, 'if (comum) return VERBO_DE_GENTE', 'if (false) return VERBO_DE_GENTE'],
  [CENA, 'frases(semCitacoes(', 'frases(('],
]
for (const c of contra) { let passou = true; try { prova(c) } catch (e) { if (/sem alvo/.test(e.message)) throw e; passou = false } assert.equal(passou, false, 'contraprova sobreviveu: ' + c[1].slice(0, 80)) }
const rota = fs.readFileSync('app/api/generate-video-cinematic/route.ts', 'utf8').replace(/\r\n/g, '\n')
const pos = (t, n = 1) => { assert.equal(rota.split(t).length - 1, n, 'rota: ' + t.slice(0, 90)); return rota.indexOf(t) }
assert.ok(pos('const pessoas2512 = !qualidadeHerdada') < pos('protagonista15.forcadas.splice(k, 1)')); assert.ok(pos('protagonista15.forcadas.splice(k, 1)') < pos('ORDEM_DO_PROTAGONISTA(p15.canonica)'))
pos('comPessoas2512(t, pessoas2512, 2400)'); pos('pronto.prompts.map((p) => comPessoas2512(p, pessoas2512, 445))'); pos('{ pessoas: pessoas2512 } : {}', 3); pos('comPessoasNoFilme2512(simples0212.entrada.prompt, pessoas2512)'); pos('comPessoasNoFilme2512(g16x9.entrada.prompt, pessoas2512)'); pos('comPessoasNoFilme2512(entrada2511.prompt, pessoas2512)')
console.log(`ok: terceira pessoa (${contra.length}/${contra.length} contraprovas reprovadas)`)
