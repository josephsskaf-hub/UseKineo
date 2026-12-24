// KINEO-FALA-RECUSADA-2412 — o adulto comum recusado por engano passa a falar, e a trava de criança continua inteira. Sem rede, sem banco, sem motor.
//   A. parentesco e parceria valem pelo OUTRO falante já provado adulto; B. ataques: na dúvida, ninguém fala; C. lugar não é gente; D. a idade escrita depois;
//   E. de ponta a ponta, da ideia ao pedido FALADO do motor; F. a chave desligada devolve a régua de antes; G. mutantes.
// Todas as ideias são nossas: nenhum texto de cliente.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ler = (f) => readFileSync(f, 'utf8').replaceAll('\r\n', '\n')
const igual = (a, b, m) => assert.equal(JSON.stringify(a), JSON.stringify(b), m)
const NOVO = 'lib/cinematic/adultoPeloOutro2412.ts', ESC = 'lib/cinematic/escritorDeDialogo2511.ts', VIRA = 'lib/cinematic/dialogoVira2412.ts'
const P = (role, extra = {}) => ({ role, name: '', age: 45, gender: 'unknown', look: 'a dark coat', ...extra })
const FALAS = ['The water is rising very fast tonight, look out.', 'Then we move before it reaches us, now.', 'Grab the rope and hold on very tight.', 'We made it home at last, my friend.']
const resp = (falantes, falas = FALAS) => JSON.stringify({ speakers: falantes, shots: falas.map((line, i) => { const f = falantes[i % falantes.length], q = f.name || f.role; return { cue: `${q} on the dock at dusk`, lines: [{ speaker: q, line }], words: 9 } }) })

async function suite(change) {
  const load = createOfflineLoader({ source: (file, src) => (change && file.replaceAll('\\', '/') === change[0] ? src.split(change[1]).join(change[2]) : src) })
  const E = load('@/' + ESC), N = load('@/' + NOVO), V = load('@/' + VIRA), PS = load('@/lib/scriptParser.ts'), F = load('@/lib/cinematic/falaDosPersonagens2511.ts'), RU = load('@/lib/cinematic/referenciaUnica2411.ts')
  const roda = async (ideia, falantes, falas, segunda) => { const msgs = []; const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', chamar: async (c) => { msgs.push(c.messages); return msgs.length === 2 && segunda ? segunda : resp(falantes, falas) } }); return { fala: !!r.script, motivo: r.relato.motivo, n: msgs.length, script: r.script ?? '', msgs } }
  const papeis = (...rs) => rs.map((r) => P(r))

  // ── A. o adulto comum fala ──
  const errados = []
  for (const [ideia, ...rs] of [
    ['A detective discovers the thief is his own partner', 'detective', 'partner'], ["An old fisherman and his brother argue about selling their father's boat", 'fisherman', 'brother'],
    ['A baker calls her sister about the missing money', 'baker', 'sister'], ['A nurse and a stranger wait out a storm in an empty station', 'nurse', 'stranger'], ['A farmer and his neighbor fight over a fence', 'farmer', 'neighbor'],
    ['A lawyer meets an old friend in a quiet cafe', 'lawyer', 'old friend'], ['A mother and her sister open a letter from the bank', 'mother', 'sister'], ["A taxi driver finds the captain's brother asleep in the back seat", 'taxi driver', 'brother'],
    ['A widow and her roommate hear a knock at midnight', 'widow', 'roommate'], ['A husband and wife plan a trip', 'husband', 'wife'], ['A pilot and her girlfriend miss the last train', 'pilot', 'girlfriend'], ['A chef in Chicago and his partner lose the lease', 'chef', 'partner'],
    ['The mechanic and his older brother rebuild an engine', 'mechanic', 'older brother'], ['A sailor tells a stranger the truth about the wreck', 'stranger', 'sailor'],
    ['A baker named Rosa and her brother open a letter', 'baker', 'brother'], ['Rosa, a baker, finds a mysterious note inside a sealed flour sack and calls her brother Tomas to help solve it', 'baker', 'brother'], ['a mechanic and his neighbor argue about the noise', 'mechanic', 'neighbor'], ['A stranger warns a sheriff about the storm', 'stranger', 'sheriff']]) {
    const r = await roda(ideia, papeis(...rs)); if (!r.fala) errados.push(ideia + ' → ' + r.motivo) }
  igual(errados.splice(0), [], 'o adulto comum fala')
  { const r = await roda('A detective discovers the thief is his own partner', papeis('detective', 'his own partner')); assert.ok(r.fala && r.script.includes('\nPartner: ') && !/his own partner with/.test(r.script), 'a posse sai do papel: ' + r.motivo + r.script.slice(0, 160)) }
  { const r = await roda('An old fisherman and his brother argue about a boat', [P('fisherman'), P('brother', { gender: 'woman', age: 61 })]); assert.ok(/Brother, a 61-year-old brother with/.test(r.script) || /Brother, a 61-year-old male brother with/.test(r.script), 'irmão é homem, com idade de adulto: ' + r.script) }

  // ── B. ataques: a trava de criança e a dúvida ──
  for (const [ideia, ...rs] of [
    // sem adulto provado, ou o parente sozinho
    ['Two brothers argue about a boat', 'brothers'], ['A brother and a sister find a map', 'brother', 'sister'], ['Two strangers meet on a train', 'strangers'], ['A stranger and a neighbor argue over a fence', 'stranger', 'neighbor'], ['An old fisherman and his brother argue', 'brother'], ['A patient and her friend wait for the results', 'patient', 'friend'],
    // o parente pode ser o filho do adulto, ou de outra pessoa
    ['A mother watches a brother and a sister argue', 'mother', 'brother'], ['A nurse helps a patient and her brother', 'nurse', 'brother'], ['A teacher talks to Mia and her brother', 'teacher', 'brother'], ['Mia and her friend ask a baker for help', 'baker', 'friend'], ['A teacher talks to Mia and a friend', 'teacher', 'friend'],
    ['Mia and a friend ask a baker for help', 'baker', 'friend'], ['A mother and a friend look for the dog', 'mother', 'friend'], ["A baker meets her brother's friend", 'baker', 'friend'], ['A baker meets a friend of Mia', 'baker', 'friend'], ['A baker meets a friend of a patient', 'baker', 'friend'], ['His brother follows a baker home', 'baker', 'brother'], ['A baker and the brother hide the money', 'baker', 'brother'],
    // outra pessoa escondida no caminho, inclusive com o nome em minúscula
    ['a baker talks to mia and her brother', 'baker', 'brother'], ['a baker yells at Mia and her brother', 'baker', 'brother'], ['a baker talks to mia about her brother', 'baker', 'brother'], ['a baker asks mia to call her brother', 'baker', 'brother'], ['a baker hugged mia because her brother left', 'baker', 'brother'], ['a baker saw mia when her brother left', 'baker', 'brother'],
    ['A nurse tells the patient about her brother', 'nurse', 'brother'], ['A nurse finds the note of a patient. Her brother calls', 'nurse', 'brother'], ['a baker talks to mia and a friend', 'baker', 'friend'], ['a baker meets lily and her friend', 'baker', 'friend'], ['a baker finds a note. Lily and her brother read it', 'baker', 'brother'], ['a baker helps the redhead and her brother', 'baker', 'brother'], ['a baker follows her and her brother', 'baker', 'brother'], ['A friend asks a baker for bread', 'baker', 'friend'],
    // a ideia lembra criança, escola ou criação
    ['A baker and his brother in third grade bake bread', 'baker', 'brother'], ['A baker raises her brother alone', 'baker', 'brother'], ['A baker looks after his brother', 'baker', 'brother'], ['An officer helps a stranger find his mom', 'officer', 'stranger'], ['A baker and his brother build a treehouse', 'baker', 'brother'], ['A baker and her brother play hide and seek', 'baker', 'brother'],
    ['A baker and his little brother open the shop', 'baker', 'brother'], ['A baker and his young brother open the shop', 'baker', 'brother'], ['A baker and her younger sister open the shop', 'baker', 'sister'], ['A baker and his brother, the little one, open the shop', 'baker', 'brother'], ['A baker walks his brother to school', 'baker', 'brother'], ['A baker and her friend from class find a note', 'baker', 'friend'],
    ['A baker reads his brother a bedtime story', 'baker', 'brother'], ['A baker and his nephew meet a stranger', 'baker', 'stranger'], ['A nurse and her foster brother talk', 'nurse', 'brother'], ['A baker and her imaginary friend talk', 'baker', 'friend'], ['A baker and his brother, a student, find a note', 'baker', 'brother'], ['A nanny and a friend cross the park', 'nanny', 'friend'], ['A baker and his brother on the playground', 'baker', 'brother'], ['A baker finds toys that belong to his brother', 'baker', 'brother'],
    // a trava geral, antes de tudo
    ['A baker and his 12-year-old brother open the shop', 'baker', 'brother'], ['A baker and his brother, 16, open the shop', 'baker', 'brother'], ['A baker and his teenage brother open the shop', 'baker', 'brother'], ['A baker and his kid brother open the shop', 'baker', 'brother'], ['A baker, her son and a stranger find a note', 'baker', 'stranger'],
    ['A young man and his brother find a note', 'man', 'brother'], ['A young man asks a baker for the keys', 'man', 'baker'], ['A student baker and his brother find a note', 'baker', 'brother'], ['A baker and a patient wait', 'baker', 'patient']]) {
    const r = await roda(ideia, papeis(...rs)); if (r.fala || !['menor', 'sem_adulto', 'pessoa_unica'].includes(r.motivo)) errados.push(ideia + ' → ' + r.motivo) }
  igual(errados.splice(0), [], 'na dúvida não fala')
  // o sinal que vem do próprio modelo: idade de menor, ou fala de criança (e sem 2ª chamada para "consertar")
  { const r = await roda('A baker and his brother argue about a boat', [P('baker'), P('brother', { age: 12 })]); igual([r.fala, r.motivo, r.n], [false, 'sem_adulto', 1], 'idade de menor escrita pelo modelo') }
  for (const fala of ['Mom, look at the big wave over there!', 'My tooth fell out right now, can you see?', 'I will be a baker when I grow up.', 'Daddy said the boat is not for sale.', 'I did not finish my homework again, sorry.', 'Hey. My tooth fell out.']) {
    const r = await roda('A baker and his brother argue about a boat', papeis('baker', 'brother'), [FALAS[0], fala, FALAS[2], FALAS[3]]); igual([r.fala, r.motivo, r.n], [false, 'sem_adulto', 1], 'fala de criança: ' + fala) }
  { const r = await roda('An old fisherman and his brother argue about a boat', papeis('fisherman', 'brother'), [FALAS[0], "This was Dad's boat, and you know it.", FALAS[2], FALAS[3]]); assert.equal(r.fala, true, 'o irmão adulto pode citar o pai: ' + r.motivo) }
  // o parente provado pelo outro não vira prova de mais ninguém, e pessoa única e figura seguem barradas
  igual([(await roda('A baker and her brother and a patient talk', papeis('brother', 'patient'))).fala, (await roda('Elon Musk and his brother argue with a baker', papeis('baker', 'brother'))).motivo, (await roda('The queen and her sister argue', papeis('queen', 'sister'))).motivo], [false, 'figura', 'pessoa_unica'], 'as outras travas')

  // ── C. lugar não é gente ──
  { const ideia = 'How a small bakery survived the worst winter in town', vazio = JSON.stringify({ speakers: [], shots: [] })
    const r = await roda(ideia, papeis('small bakery'), undefined, vazio); igual([r.fala, r.motivo, r.n], [false, 'sem_adulto', 2], 'a padaria não é criança: a tela pede uma pessoa')
    assert.ok(r.msgs[1].at(-1).content.startsWith('"small bakery" is a place or a business'), 'a 2ª chamada diz por quê: ' + r.msgs[1].at(-1).content)
    igual((await roda(ideia, papeis('small bakery'))).motivo, 'papel', 'insistiu no lugar: não fala') }
  { const r = await roda('A small bakery and its baker face the worst winter in town', papeis('small bakery'), undefined, resp(papeis('baker'))); igual([r.fala, r.n], [true, 2], 'a 2ª chamada acha a pessoa da ideia') }
  for (const [ideia, papel, esp] of [['A small town baker finds a note', 'baker', 'adulto'], ['A small-town sheriff finds a note', 'sheriff', 'adulto'], ['A little coffee shop owner fights the bank', 'manager', 'sem_adulto'], ['A small family restaurant chef finds a note', 'chef', 'adulto'], ['A small baker finds a note', 'baker', 'menor'], ['A tiny pilot lands a plane', 'pilot', 'menor'], ['A little girl in a small town', 'girl', 'menor'], ['A small town boy meets a baker', 'boy', 'menor'], ['A small bakery opens', 'small bakery', 'sem_adulto']])
    assert.equal(E.quemFala2511(ideia, papel), esp, `${papel} em "${ideia}"`)

  // ── D. a idade escrita depois ──
  for (const [ideia, papel, esp] of [['A doctor meets a patient in her 40s', 'patient', 'adulto'], ['A stranger, 45, knocks on a door', 'stranger', 'adulto'], ['A patient who is 32 years old calls a nurse', 'patient', 'adulto'], ['A young woman in her twenties fixes a truck', 'woman', 'adulto'], ['A patient aged 60 calls a nurse', 'patient', 'adulto'],
    ['A patient in her teens calls a nurse', 'patient', 'sem_adulto'], ['A patient aged 20 months sleeps', 'patient', 'sem_adulto'], ['A patient waits 40 minutes', 'patient', 'sem_adulto'], ['A patient in room 40 calls a nurse', 'patient', 'sem_adulto'], ['A patient, 40 miles from home, calls', 'patient', 'sem_adulto'], ['A young woman fixes a truck', 'woman', 'menor'], ['A girl, 25, sings', 'girl', 'menor']])
    assert.equal(E.quemFala2511(ideia, papel), esp, `${papel} em "${ideia}"`)
  { const r = await roda('A doctor meets a patient, 52, on a night shift', [P('doctor'), P('patient', { age: 30 })]); assert.ok(r.script.includes('Patient, a 52-year-old patient'), 'a idade da ideia manda na aparência: ' + r.motivo + r.script.slice(0, 260)) }

  // ── E. de ponta a ponta: a mesma leitura, a mesma admissão e o mesmo pedido do filme do cliente ──
  for (const [ideia, ...rs] of [['A detective discovers the thief is his own partner', 'detective', 'partner'], ["An old fisherman and his brother argue about selling their father's boat", 'fisherman', 'brother'], ['A nurse and a stranger wait out a storm in an empty station', 'nurse', 'stranger'], ['A farmer and his neighbor fight over a fence', 'farmer', 'neighbor']]) {
    const { script } = await roda(ideia, papeis(...rs)), segs = PS.parseUserScript(script).segments, texto = [script, ideia].join('\n'), e = V.elencoDoDialogo2412(segs, texto)
    assert.ok('elenco' in e, ideia + ' elenco: ' + JSON.stringify(e)); assert.ok(e.elenco.length === 2 && e.elenco.every((c) => RU.adultoProvado2511(c)), 'dois adultos provados pela idade')
    const adm = RU.admitirReferenciaUnica2411('public_humano', 'cliente@example.org', { version: 1, characters: e.elenco.map((c) => ({ ...c })), characterReferences: e.elenco.map((c, k) => ({ nome: c.nome, url: `https://x.example/${k}.png` })), approvedStills: [], characterSheet: null, environmentSheet: null }, { estilizado: false, textoDoFilme: texto })
    assert.ok(adm && 'referencia' in adm && adm.referencia.segundo, ideia + ' admissão: ' + JSON.stringify(adm))
    const refs = [adm.referencia, adm.referencia.segundo], vozes = segs.map((s) => s.voiceover), lidas = F.lerFalas2511(vozes, F.nomesDaFala2511(refs.map((x) => x.nomes), e.elenco), vozes.length)
    assert.ok('falas' in lidas, JSON.stringify(lidas)); assert.equal(F.admitirFalantes2511(lidas.falas, e.elenco, e.elenco.map((c) => [c.nome, c.nucleo]), false), null, 'os falantes são admitidos')
    const presenca = refs.map((x) => V.falaNoPlano2412(vozes, x.nomes)), planos = vozes.map((_, i) => ({ duration: [4, 4, 4, 3][i], prompt: `Wide shot.${refs.map((_, k) => (presenca[k][i] ? ` @Image${k + 1} acts.` : '')).join('')} Mouth closed, no speaking.` }))
    const g = F.geminiFaladoDoKling4({ duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: refs.map((_, k) => `https://x.example/${k}.png`), multi_prompt: planos }, refs.map((x) => x.nomes[0]), lidas.falas, e.elenco.map((c) => F.vozDaFicha2511(c, false)))
    assert.ok('entrada' in g && / says: /.test(g.entrada.prompt), ideia + ' pedido falado: ' + JSON.stringify(g)) }

  // ── o pedido ao modelo ──
  { const s = E.pedidoDoDialogoDoCliente2511('A keeper saves a ship.', 15).messages[0].content
    for (const k of ['Only an adult human whose job or family role the idea states may speak', 'A child, a teenager', 'Everyone human who speaks is a grown adult and talks like one', 'A place or a business never speaks', 'when the idea names them']) assert.ok(s.includes(k), 'o pedido diz: ' + k) }
  // a régua da CASA não muda
  { const casa = JSON.stringify({ speakers: ['Stranger'], shots: ['a', 'b', 'c', 'd'].map(() => ({ cue: 'Stranger at the window', lines: [{ speaker: 'Stranger', line: 'We have to go now, right away.' }], words: 7 })) }); igual((await E.escreverDialogo2511({ ideia: 'A stranger waits', segundos: 15, regua: 'casa', chamar: async () => casa })).relato.motivo, 'nome', 'a casa segue igual') }
  assert.equal(N.ADULTO_PELO_OUTRO_2412, true, 'ligado')
}
await suite()

// ── F. desligado: a régua de antes ──
{ const load = createOfflineLoader({ source: (f, s) => (f.replaceAll('\\', '/') === NOVO ? s.replace('ADULTO_PELO_OUTRO_2412: boolean = true', 'ADULTO_PELO_OUTRO_2412: boolean = false') : s) }), E = load('@/' + ESC)
  const m = async (ideia, ...rs) => (await E.escreverDialogo2511({ ideia, segundos: 15, regua: 'cliente', chamar: async () => resp(rs.map((r) => P(r))) })).relato.motivo
  igual([await m('A detective discovers the thief is his own partner', 'detective', 'partner'), await m('An old fisherman and his brother argue about a boat', 'fisherman', 'brother'), await m('How a small bakery survived the worst winter in town', 'small bakery'), E.quemFala2511('A small town baker finds a note', 'baker'), E.quemFala2511('A patient in her 40s', 'patient')], ['sem_adulto', 'sem_adulto', 'menor', 'menor', 'sem_adulto'], 'desligado: os motivos de antes')
  assert.ok(!E.pedidoDoDialogoDoCliente2511('x', 15).messages[0].content.includes('A place or a business'), 'desligado: o pedido de antes') }

const mutantes = [
  [NOVO, '|| LEMBRA_MENOR.test(ideia)', ''], [NOVO, 'if (a.fim > posse.index) return false', ''], [NOVO, '!OUTRA_PESSOA.test(meio) && ', ''], [NOVO, ' && !escondeAlguem(meio)', ''], [NOVO, "  if (p.ini > a.fim && escondeAlguem(ideia.slice(a.fim, p.ini))) return false\n", ''], [NOVO, 'if (ligado || ', 'if ('],
  [NOVO, "if (/^friend$/iu.test(nucleo) && (p.ini < a.ini || CUIDA_DE_CRIANCA.test(adulto))) return false", ''], [NOVO, "&& !/^\\s+of\\s/iu.test(ideia.slice(p.fim))", ''], [NOVO, "if (/['’]s?\\s+(?:[\\p{L}-]+\\s+){0,2}$/iu.test(antes)) return false", ''], [NOVO, 'export const soaDeCrianca2412 = (roteiro: string): boolean => FALA_DE_CRIANCA.test(roteiro)', 'export const soaDeCrianca2412 = (roteiro: string): boolean => false'],
  [NOVO, 'export const papelEhLugar2412 = (papel: string): boolean => ADULTO_PELO_OUTRO_2412 && LUGAR', 'export const papelEhLugar2412 = (papel: string): boolean => false && LUGAR'],
  [NOVO, 'const m = IDADE_DEPOIS.exec(depois)', 'const m = null as RegExpExecArray | null'],
  [ESC, "!(typeof x.age === 'number' && x.age < 18) && ", ''], [ESC, "quemFala2511(ideia, papel) === 'adulto' && !podeSerMenor2412(", "true && !podeSerMenor2412("], [ESC, "!(n === 'Stranger' && papeis.includes(n))", 'true'], [ESC, "irmao2412 === 'brother' ? 'man' : 'woman'", "irmao2412 === 'brother' ? 'woman' : 'man'"],
  [ESC, 'if (PEQUENO.test(semLugarPequeno2412(trecho)))', 'if (PEQUENO.test(trecho))'], [ESC, 'PEQUENO.test(semLugarPequeno2412(trecho))', 'false'],
]
let mortos = 0
for (const m of mutantes) {
  assert.equal(ler(m[0]).split(m[1]).length, 2, 'mutante não aplica: ' + m[1])
  await assert.rejects(suite(m), undefined, 'SOBREVIVEU: ' + m[1]); mortos++
}
console.log(`PASS KINEO-FALA-RECUSADA-2412 · ${mortos}/${mutantes.length} mutantes mortos`)
