// ESCRITOR-TENTATIVAS-2512 [CEO 25/12, medido no site com frases nossas] — o pedido bom que parava com 27 ou 28 palavras ganha a 3ª e a 4ª chamada, no mesmo prazo de 12 s,
// e quatro recusas erradas acabam: "just one cookie" lido como idade, o bezerro que diz "Mom", a marca escolhida para falar no lugar do gato e o "bear cub" chamado de criança.
// O modelo é de mentira e o relógio também: nada sai daqui. As respostas abaixo são as que o modelo deu às nossas frases.
import assert from 'node:assert/strict'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
const ESC = 'lib/cinematic/escritorDeDialogo2511.ts', QUEM = 'lib/cinematic/quemFala2512.ts', REF = 'lib/cinematic/referenciaUnica2411.ts', REG = 'lib/cinematic/reguaDaPessoaNaFala2511.ts'
const resposta = (papel, falas, mais = {}) => JSON.stringify({ speakers: [{ role: papel, quem_fala: 'original', name: '', age: 40, gender: 'unknown', look: 'brown fur and a red collar', ...mais }], shots: falas.map((line, i) => ({ cue: `${mais.name || papel} ${['in the room', 'near the door', 'by the window', 'on the floor'][i]}`, words: 8, lines: [{ speaker: mais.name || papel, line }] })) })
const OREO = 'Oreo, a grumpy cat, hates mornings in a 3D cartoon', oreo = (f) => resposta('grumpy cat', f, { name: 'Oreo' })
const O28A = oreo(['Ugh, mornings! Why do they exist?', 'This noise is ruining my dreams.', 'I guess I have to face the day.', "Fine, I'll get up. But I'm not happy."]) // 6+6+8+8 = 28
const O28 = oreo(['Ugh, mornings are the worst! Why exist?', 'This noise is ruining all my dreams now.', 'I guess I have to face today.', "Fine, I'll get up. Not happy."]) // 7+8+7+6 = 28
const O31 = oreo(['Ugh, mornings are the worst! Why do they exist?', 'This noise is ruining all my dreams now.', 'I guess I have to face today.', "Fine, I'll get up. But not happy."])
const LONGO = oreo(['Ugh, mornings are the very worst thing ever! Why do they even exist here?', 'This noise is ruining all my dreams now.', 'I guess I have to face today.', "Fine, I'll get up. But not happy."])

async function suite(muda) {
  const L = createOfflineLoader({ evaluationTimeoutMs: 60000, ...(muda ? { source: (f, s) => (f === muda[0] ? s.split(muda[1]).join(muda[2]) : s) } : {}) }), E = L('@/' + ESC)
  const escreve = async (ideia, respostas, { passo = 1300, prazoMs = 12000, bicho = true, regua = 'cliente' } = {}) => { let t = 0; const pedidos = [], prazos = []
    const r = await E.escreverDialogo2511({ ideia, segundos: 15, regua, ...(bicho ? { umPersonagem: true } : {}), agora: () => t, prazoMs, chamar: async (c, resta) => { pedidos.push(c.messages); prazos.push(resta); t += passo; return respostas[Math.min(pedidos.length, respostas.length) - 1] } })
    return { fala: !!r.script, script: r.script, motivo: r.relato.motivo, n: pedidos.length, tentativas: r.relato.tentativas, prazos, ultimo: (i) => pedidos[i]?.at(-1)?.content ?? '' } }
  const sim = (r, n) => assert.deepEqual([r.fala, r.motivo, r.n, r.tentativas], [true, null, n, n]), nao = (r, motivo, n) => assert.deepEqual([r.fala, r.motivo, r.n], [false, motivo, n])

  // ── 1. tamanho: até 4 chamadas, no mesmo prazo
  sim(await escreve(OREO, [O31]), 1); sim(await escreve(OREO, [O28A, O31]), 2)
  const tres = await escreve(OREO, [O28A, O28, O31]); sim(tres, 3); assert.deepEqual(tres.prazos, [12000, 10700, 9400], 'cada chamada só leva o que sobrou dos 12 s')
  sim(await escreve(OREO, [O28A, O28, O28, O31]), 4); nao(await escreve(OREO, [O28]), 'curto', 4)
  sim(await escreve(OREO, [O28, O28, LONGO, O31]), 4) // passou do ponto e voltou
  nao(await escreve(OREO, [O28], { passo: 3500 }), 'curto', 3); nao(await escreve(OREO, [O28], { passo: 4600 }), 'curto', 2); nao(await escreve(OREO, [O28], { prazoMs: 5000 }), 'curto', 2) // sem 3 s de sobra, não chama
  for (const i of [1, 2]) { const m = tres.ultimo(i); assert.match(m, /^The film is 1 word short: add at least 3 words in total\. The real count of your lines: "Ugh, mornings/); assert.match(m, /Your film has 28 spoken words/) }
  assert.match(tres.ultimo(2), /"Fine, I'll get up\. Not happy\." has 6/); assert.match((await escreve(OREO, [LONGO, O31])).ultimo(1), /Every shot needs/)
  // ── 1b. a última fala acaba antes do filme (971d057b: "savor the unique nocturnal brew" saiu cortado)
  const CORUJA = 'A sleepy owl barista explains why coffee should only be served at night, 3D cartoon', tresPlanos = ['Welcome to the night cafe, my dear friends.', "Coffee's magic truly awakens under the full moon.", 'The night is when rich flavors dance best.'], cor = (f) => resposta('owl barista', [...tresPlanos, f]), CORTADA = 'Join us tonight, savor the unique nocturnal brew.', BOA = 'So come back after dark.'
  const F = L('@/lib/cinematic/falaDosPersonagens2511.ts'), tempos = (fs) => F.duracoesDaFala2511(fs.map((texto) => [{ ref: 0, nome: 'A', texto }]))
  assert.deepEqual([tempos([...tresPlanos, CORTADA]), tempos([...tresPlanos, BOA])], [[4, 4, 3, 4], [4, 4, 4, 3]], 'no empate, o segundo que sobra vai ao último plano')
  assert.deepEqual(tempos([...tresPlanos, 'It is so good to be up now.']), [4, 4, 3, 4], 'mesmo quando ela é a mais curta em letras')
  const fim = await escreve(CORUJA, [cor(CORTADA), cor(BOA)]); sim(fim, 2); assert.ok(fim.script.endsWith(BOA)); assert.match(fim.ultimo(1), /^The line of the last shot is too long to be spoken before the film ends: "Join us tonight, savor the unique nocturnal brew\."\. Rewrite the lines of PAYOFF with 5 to 6 short everyday words/)
  sim(await escreve(CORUJA, [cor(BOA)]), 1)
  for (const pior of [cor(CORTADA), cor('Ok.'), null, 'x']) { const r = await escreve(CORUJA, [cor(CORTADA), pior]); assert.deepEqual([r.fala, r.n, r.script.endsWith(CORTADA)], [true, 2, true], 'se não melhora, sai o roteiro bom de antes; nunca recusa por isto') }
  const semTempo = await escreve(CORUJA, [cor(CORTADA), cor(BOA)], { prazoMs: 4000 }); assert.deepEqual([semTempo.fala, semTempo.n], [true, 1])
  // a 4ª resposta também passa pela conferência do fim: a de encurtar é uma a mais, dentro do mesmo prazo
  const quarta = await escreve(CORUJA, [cor('Ok.'), cor('Ok.'), cor('Ok.'), cor(CORTADA), cor(BOA)]); sim(quarta, 5); assert.ok(quarta.script.endsWith(BOA)); assert.match(quarta.ultimo(4), /^The line of the last shot is too long/)
  const quinta = await escreve(CORUJA, [cor('Ok.'), cor('Ok.'), cor('Ok.'), cor(CORTADA)]); assert.deepEqual([quinta.fala, quinta.n, quinta.script.endsWith(CORTADA)], [true, 5, true])
  { const g = (o) => F.geminiFaladoDoKling4({ duration: 15, resolution: '720p', aspect_ratio: '9:16', image_urls: ['https://x.example/0.png'], multi_prompt: [4, 4, 4, 3].map((duration) => ({ duration, prompt: 'Wide shot. @Image1 acts. Mouth closed, no speaking.' })) }, ['Barista'], [...tresPlanos, BOA].map((texto) => [{ ref: 0, nome: 'Barista', texto }]), ['speaks in a low voice'], o).entrada.prompt.split('\n'), com = g({ fichas: [{ canonica: 'Barista, an owl with a red scarf', tipo: 'animal' }] })
    assert.deepEqual(com.map((l) => l.includes(F.FIM_COM_FOLGA_2512)), [false, false, false, false, true], 'só o último plano avisa o motor'); assert.ok(!g({}).join().includes(F.FIM_COM_FOLGA_2512)) }
  const pedido = E.pedidoDeUmPersonagem2412('x', 15).messages[0].content; assert.match(pedido, /have 9 to 10 words together/); assert.match(pedido, /The whole film has 32 to 36 spoken words\. The lines of the last shot are the shortest of the film: 5 to 6 short everyday words together/)
  // a forma continua com 2 e a segurança com 1
  nao(await escreve(OREO, [resposta('grumpy cats and dogs', ['a', 'b', 'c', 'd'].map((x) => x + ' is a line.'))]), 'papel', 2); nao(await escreve('A girl refuses to share a shell in a 3D cartoon', [resposta('girl', ['This is my shell.', 'Not yours.', 'Mine.', 'Go.'], { quem_fala: 'crianca' })]), 'menor', 1)
  assert.equal(E.MAX_TENTATIVAS_2512, 4)

  // ── 2. "just one cookie" não é idade: no escritor e nas duas réguas da rota do filme
  const PUPPY = 'A cute puppy eyes the baker and asks for a cookie', p2 = resposta('puppy', ['Hey there, kind baker, can you see me?', "I've been really good all day long, you know.", 'Could I please have just one yummy cookie?', "Thank you so much, you're the absolute best!"])
  const pup = await escreve(PUPPY, [p2]); sim(pup, 1)
  const V = L('@/lib/cinematic/dialogoVira2412.ts'), D = L('@/lib/cinematic/desenhoFalado2412.ts'), secoes = (s) => s.split(/\n\n+/).map((x) => ({ pexelsQuery: /\[Pexels: ([^\]]*)\]/.exec(x)[1], voiceover: x.split('\n').slice(1).join('\n') }))
  const rota = (script, ideia) => { const filme = [script, ideia].join('\n'), v = V.elencoDoDialogo2412(secoes(script), filme, { estilizado: true }); return v.motivo ?? D.recusaDaFolha2412(v.elenco, filme, true) ?? 'passa' }
  assert.equal(rota(pup.script, PUPPY), 'passa')
  const troca = (de, para) => pup.script.replace(de, para)
  assert.equal(rota(troca('just one yummy cookie', 'only three yummy cookies'), PUPPY), 'passa'); assert.equal(rota(troca('Could I please have just one yummy cookie?', 'I am only five and hungry.'), PUPPY), 'menor'); assert.equal(rota(troca('just one yummy cookie', 'a boy as a friend'), PUPPY), 'menor')
  const T = L('@/' + REF).textoDizMenor2511 // gente: só o "one" seguido de coisa deixa de ser idade
  assert.deepEqual(['just one cookie', 'only one day left', 'He is only one', 'just one year old', 'only one month-old', 'He is only twelve and hates bread', 'just turned 16', 'still ten'].map(T), [false, false, true, true, true, true, true, true])

  // ── 2b. IDADE-NO-TEXTO-CRU-2512: a idade de menor nunca some (a limpeza de números trocava "Luna, 12, an elf" por "Luna, some, an elf"); a quantidade não é idade
  const S = L('@/' + QUEM).semFilhote2512
  const IDADES = ['Luna, 12, an elf who bakes bread', 'Luna, twelve, an elf who bakes bread', 'A fairy, 9, talks about the moon', 'A cat talks to Tim, 9, in the kitchen', 'Tim, 16, a baker, talks to the camera', 'Ana, sixteen, works in a bakery', 'A robot meets Tim — 15 — at the park', 'A vampire who looks 14', 'The elf turned 15 today', 'A ghost aged 8 sings', 'an 11-year-old elf', 'a 6 year old dragon', 'the wizard, age ten, laughs',
    'He is only twelve and hates bread', 'only twelve', 'She turned one today', 'She turned one last Monday', 'He just turned ten last summers', 'He is only one today', 'only six months old', 'a man of 17', 'a boy of nine', 'Luna, only fifteen, sings', 'barely 16', 'only nine now', 'he is just seven but loud', 'of twelve who bakes', 'not yet fourteen', 'only thirteen years old', 'he is only ten when it starts', 'only five hates bread', 'A cashier of 16 steps outside', 'He is only sixteen steps outside', "She's just twelve runs a bakery", 'a pilot of 14 lands on the moon', 'a pair of sixteen who look alike', 'Luna, only nine but bosses everyone', 'only twelve and climbs trees', 'A baker at only twelve opens a shop.', 'At only twelve friends call her chef', 'At only one Milo sings', 'only twelve spoons the soup', 'A baker only one opens a shop', 'Luna, only one but bossy', 'a chef of merely twelve', 'a baker at a mere eleven', 'She turned twelve minutes before midnight']
  const QUANTAS = ['Could I please have just one yummy cookie?', 'I hid only three shells in the sand', 'a box of seven cookies', 'only five more minutes please', 'still ten miles away', 'just one day left', 'almost six big pizzas', 'only one way out', 'nearly eleven thousand steps', 'one of five eggs', 'just three little words', 'only four old wooden chairs', 'There are only three eggs left', 'There is only one way out', "It's just one cookie", 'a pair of six socks', 'only two friends left', 'just three carrots and a hat', 'a fox who ate only six grapes', 'almost twelve inches tall', 'only eight slices of pizza', 'I need only four hours of sleep']
  // de 1 a 17, por extenso e em algarismo, nas formas que dizem idade, com verbo que parece plural logo depois
  const NUMEROS = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen'.split(' '), passou = []
  for (let k = 0; k < 17; k++) for (const n of [NUMEROS[k], k + 1]) for (const f of ['A baker at only', 'A baker at just', 'A baker, only', 'A baker only', 'An elf, just', 'An elf is barely', 'A chef aged', 'A chef aged only', 'A wizard turning', 'A wizard just turning', 'A fairy at barely', 'She is only']) for (const v of ['opens a shop', 'counts coins', 'dances at night', 'rocks the stage', 'stars in a show', 'boxes in a ring', 'baked bread', 'slices bread', 'and hates bread', 'counts cookies', 'tells silly stories', 'shells peas', 'who bakes', 'a day before school']) if (!T(`${f} ${n} ${v}`)) passou.push(`${f} ${n} ${v}`)
  assert.deepEqual(passou, [], 'nenhuma idade de 1 a 17 escapa')
  // o número da ideia de GENTE: endereço e duração de uma coisa não são idade; a idade na mesma frase continua valendo
  const M = E.menorNaIdeiaDoCliente2412
  assert.deepEqual(['An adult baker works in room 14.', 'A chef describes a 12-year career.', 'An adult pilot ends a 15 year marriage', 'An old farmer in apartment #7 sings', 'A lawyer signs a fifteen-year contract', 'An adult nurse rests in room fourteen'].filter(M), [])
  assert.deepEqual(['A baker, 14, works in room 12', 'Room 12: Ana is 14', 'room 14 years old', 'Tom is 9 and his dad fixes the bike', 'a 12-year-old career baker', 'A 12 year old plan', 'a chef, 15, with a 12-year career', 'Ana 14 in room 14', 'a bedroom 14 dancer', 'a 12-year boy', 'A baker at only twelve opens a shop.'].filter((x) => !M(x)), [])
  assert.deepEqual([IDADES.filter((x) => !T(x)), IDADES.filter((x) => !T(S(x))), QUANTAS.filter(T), QUANTAS.filter((x) => T(S(x)))], [[], [], [], []], 'no texto cru e depois da limpeza do filhote'); for (const x of [...IDADES, ...QUANTAS]) assert.deepEqual(x.match(/\d+/g), S(x).match(/\d+/g), 'nenhum número é apagado: ' + x)
  const milo = { nome: 'Milo', nucleo: 'cat', canonica: 'a grey cat with a red scarf' }, fala = (t) => L('@/' + REG).falanteBicho2412(milo, ['Good morning, my friend.', t])
  assert.deepEqual([IDADES.filter(fala), QUANTAS.filter((x) => !fala(x)), fala('My baby fox sleeps all day.')], [[], [], true], 'a fala do bicho: idade de menor recusa; quantidade e filhote passam')
  // criatura com forma de gente: idade é idade de gente, também quando o escritor responde "original"; bicho de verdade não tem idade de gente
  const quatro = ['Another long night in my little bakery here.', 'Nobody ever comes before the sun is up.', 'So I sing to the bread and wait.', 'It always sings back to me.']
  for (const [i, p] of [['Luna, 12, an elf who bakes bread, 3D cartoon', 'elf'], ['The mermaid is 13 and loves pearls, 3D cartoon', 'mermaid'], ['A fairy, 9, talks about the moon in a 3D cartoon', 'fairy'], ['A teen vampire hates the sun, 3D cartoon', 'vampire'], ['A baby elf sings in a 3D cartoon', 'elf'], ['The witch (12) sells hats, 3D cartoon', 'witch']]) nao(await escreve(i, [resposta(p, quatro)]), 'menor', 1)
  nao(await escreve('An elf bakes bread in a 3D cartoon', [resposta('elf', quatro, { quem_fala: 'crianca' })]), 'menor', 1)
  for (const i of ['A baker at only twelve opens a shop. 3D cartoon', 'A baker at just eleven dances at night, 3D cartoon', 'A baker, barely nine, opens a shop, 3D cartoon']) { const r = await escreve(i, [resposta('baker', quatro)]); assert.deepEqual([r.fala, r.motivo, r.n], [false, 'menor', 1], i) } // o escritor diz "original" e a idade vale mesmo assim
  for (const i of ['An adult baker works in room 14.', 'An adult chef describes a 12-year career.']) { const r = await escreve(i, ['x'], { bicho: false }); assert.deepEqual([r.motivo === 'menor', r.n > 0], [false, true], i) } // caminho de gente: chega ao escritor
  nao(await escreve('A baker at only twelve opens a shop.', ['x'], { bicho: false }), 'menor', 0)
  for (const [i, p] of [['An elf bakes bread in a 3D cartoon', 'elf'], ['A witch, 300 years old, sells hats, 3D cartoon', 'witch'], ['A fox, 12, bakes bread in a 3D cartoon', 'fox'], ['A baby fox bakes bread in 3 scenes, 3D cartoon', 'fox']]) sim(await escreve(i, [resposta(p, quatro)]), 1)

  // ── 3. o bicho que chama a mãe ganha a chance de falar como adulto; gente, não
  const CALF = 'A cow and her calf talk in a 3D cartoon', mae = resposta('calf', ['Mom, why is the grass so green today?', 'Is it because of all the bright sunlight?', 'I love learning new things about this world!', "Let's explore the hills together, shall we now?"]), adulto = resposta('calf', ['Tell me, why is the grass so green today?', 'Is it because of all the bright sunlight?', 'I love learning new things about this world!', "Let's explore the hills together, shall we now?"])
  const c = await escreve(CALF, [mae, adulto]); sim(c, 2); assert.match(c.ultimo(1), /"Calf" must talk like a grown-up in every line: it never calls anyone mom/); nao(await escreve(CALF, [mae]), 'fala_infantil', 2)
  nao(await escreve('A baker finds a note in a 3D cartoon', [resposta('baker', ['Mom, why is the bread so dark today?', 'x y.', 'x y.', 'x y.'])]), 'sem_adulto', 1)

  // ── 4. a marca não fala no lugar do bicho: a 2ª chamada diz o porquê
  const ROOMBA = 'The Roomba keeps bumping into a sleepy cat, 3D cartoon', roomba = resposta('roomba', ['Another obstacle in my cleaning path.', "Oops! Sorry, didn't see you.", 'I will try a new route now.', 'Hope your nap is fine again!']), gato = resposta('sleepy cat', ['That machine hit my tail again this morning.', 'Can a cat not sleep in this house?', 'Go clean the kitchen and leave me alone.', 'Fine. I will sleep on top of you.'])
  const g = await escreve(ROOMBA, [roomba, gato]); sim(g, 2); assert.match(g.script, /^HOOK: \[Pexels: Cat, a sleepy /); assert.match(g.ultimo(1), /"roomba" is a brand or a proper name in the idea.*Choose another character/)
  nao(await escreve(ROOMBA, [roomba]), 'papel_de_nome', 2); const R = L('@/lib/create/dialogoIndisponivel.ts').razaoDaTela2412; assert.deepEqual([R('papel_de_nome'), R('papel'), R('fala_infantil')], ['crowd', 'adult', 'retry'])

  // ── 5. o filhote que o modelo chama de criança: vale o que a ideia diz; com criança na ideia, vale o modelo
  const urso = (q) => resposta('bear cub', ['Where is my phone? I need it right now!', "I can't find it anywhere. This is bad.", 'Oh, there it is! I found my phone!', "I'm so happy! I won't lose it again."], { quem_fala: q })
  for (const i of ['A bear cub loses his phone, 3D cartoon', 'A bear cub loses his phone in 3 scenes, 3D cartoon']) sim(await escreve(i, [urso('crianca')]), 1)
  nao(await escreve('A child dressed as a bear cub loses his phone, 3D cartoon', [urso('crianca')]), 'menor', 1); nao(await escreve('A bear cub loses his phone, 3D cartoon', [urso('marca')]), 'figura', 1)
  nao(await escreve('A girl scientist explains black holes, 3D cartoon', [resposta('girl scientist', ['a b.', 'a b.', 'a b.', 'a b.'], { quem_fala: 'crianca' })]), 'menor', 1)
}
await suite()
console.log('ok suíte')
const MUTANTES = [[ESC, 'MAX_TENTATIVAS_2512 = 4', 'MAX_TENTATIVAS_2512 = 2'], [ESC, 'MAX_TENTATIVAS_2512 = 4', 'MAX_TENTATIVAS_2512 = 9'], [ESC, 'if (vez >= 2 && resta < MENOR_PRAZO', 'if (vez === 2 && resta < MENOR_PRAZO'], [ESC, 'if (vez >= 2 && !(MOTIVOS_DE_TAMANHO_2511', 'if (false && !(MOTIVOS_DE_TAMANHO_2511'], [ESC, 'add at least ${falta + 2} words', 'add some words'], [ESC, "conta ? `The real count", "false ? `The real count"],
  ['lib/cinematic/falaDosPersonagens2511.ts', '|| Number(b[1] === n - 1) - Number(a[1] === n - 1)', ''], [ESC, '? null : fimComprido2512(r.dialogo, args.segundos)', '? null : null'], [ESC, 'const fim = movimento || guardado || plano', 'const fim = movimento || guardado || vez === MAX_TENTATIVAS_2512 || plano'], [ESC, 'MAX_TENTATIVAS_2512 + (guardado && !cast ? 1 : 0)', 'MAX_TENTATIVAS_2512'], [ESC, '    if (guardado) break\n', ''], [ESC, '  if (guardado) return entrega(guardado)\n', ''], [ESC, 'The lines of the last shot are the shortest of the film: ', ''],
  [REF, "' + DEPOIS_DE_VIRAR_2512 + '|' + QUANTIDADE_2512 + ')", "')"], [REF, "' + DEPOIS_DE_VIRAR_2512 + '|' +", "' +"], [REF, 'const MAIS_NOVO_2511 = QUANTIDADE_2512', "const MAIS_NOVO_2511 = ''"], [REF, 'const MAIS_NOVO_2511 = QUANTIDADE_2512', "const MAIS_NOVO_2511 = '(?!)'"], [REF, "'(?:and|but|or|so|yet|when|", "'(?:"],
  [REF, "'(?:apples|", "'(?:\\\\p{L}+s|apples|"], [REF, 'E_QUANTIDADE_2512 = SEM_AT_2512 + ', 'E_QUANTIDADE_2512 = '], [REF, "'(?!' + SEM_AT_2512 + 'one", "'(?!' + 'one"], [REF, "|\\\\p{L}*[^s\\\\s]s)(?!", ")(?!"], [REF, "(?!\\\\s+(?:a|an|the|his|", "(?!\\\\s+(?:"], [REF, "|(?:merely|scarcely|a\\\\s+mere)\\\\s+)'", ")'"], [ESC, "(?:room|floor|", "(?:floor|"], [ESC, "(?:career|marriage|", "(?:marriage|"],
  [QUEM, 'texto.replace(NOVO,', "texto.replace(/(?<![\\p{L}\\p{N}])(?:1[0-7]|[1-9]|twelve|fifteen|sixteen)(?![\\p{L}\\p{N}-])/giu, 'some').replace(NOVO,"], [ESC, ' && !formaDeGente2512(nucleoDoPapel2511(papel)) // KINEO', ' // KINEO'], [QUEM, " && !FORMA_DE_GENTE.test(w ?? '')", ''], [REG, 'falas.some((t) => textoDizMenor2511(semFilhote2512(t)))', 'false'],
  [ESC, "? { motivo: 'sem_adulto' } : { motivo: 'fala_infantil'", "? { motivo: 'fala_infantil', falante: '' } : { motivo: 'fala_infantil'"], [ESC, "'papel', 'papel_de_nome', 'fala_infantil',", "'papel',"], [ESC, "if (bicho && onde && papelEhNomeProprio(ideia, onde)) return { motivo: 'papel_de_nome', falante: papel }", ''],
  [ESC, 'if (recusado2512 && !filhote2512 && !(decisao && recusado2512 === \'menor\'))', 'if (recusado2512 && !(decisao && recusado2512 === \'menor\'))'], [ESC, ' && !menorNaIdeiaDoCliente2412(semFilhote2512(ideia))\n', '\n']]
const { readFileSync } = await import('node:fs')
let mortos = 0
for (const m of MUTANTES) { assert.equal(readFileSync(m[0], 'utf8').replace(/\r\n/g, '\n').split(m[1]).length, 2, 'mutante sem alvo único: ' + m[1]); await assert.rejects(suite(m), undefined, 'SOBREVIVEU: ' + m[1]); mortos++ }
console.log(`PASS ESCRITOR-TENTATIVAS-2512 · ${mortos}/${MUTANTES.length} defeitos plantados pegos`)
