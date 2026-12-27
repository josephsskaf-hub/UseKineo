// MARCADOR-SEM-ACAO-2712 — o roteiro com mais partes que cenas: a metade de uma cena dividida ia ao motor só com o marcador de busca ("Main subject of this shot: …, shown in motion."). O texto do Gemini recebe a
// ação daquela parte: a já escrita para ela ou, sem ela, o pedaço da cena que fala dela. A reserva do Kling 4 sai letra por letra. Histórias nossas, módulos e rota de verdade, sem rede.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'
import { pedirFilme } from './test-support/rota-do-filme-2412.mjs'
const lf = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), ACAO = 'lib/cinematic/acaoInteira2412.ts', ROTA = 'app/api/generate-video-cinematic/route.ts', QUATRO = 'lib/kling4QuatroPlanos.ts'
const PROT = 'no readable text, letters, numbers, labels or signage Mouth closed, no speaking.', FICHA = 'Identity: Otto, an old sailor with a grey beard, a yellow raincoat and tall rubber boots; a real person filmed in photorealistic live action.'
const CENAS = ['A gull lands on a wet post.', 'Otto stands on the pier, soaked clothes clinging to his arms, staring at the waves, a broken rope swinging behind him, dripping on the wood.', 'Otto walks home under the first light.'].map((a) => `Film visual medium: photorealistic, ultra-detailed. Tracking shot gliding alongside the subject, steady lateral travelling. ${a} 9:16 vertical framing, no watermark, no readable text`)
const curtoDoFim = 'sailor staring at waves', linha = (n, t) => `${n * 3 - 3}-${n * 3} s (shot ${n}, hard cut): ${t}`
const SECO = (p) => `Main subject of this shot: ${p}, shown in motion.`

function unidade(f = {}) {
  const L = createOfflineLoader({ source: (r, t) => f[r] ?? t }), I = L('@/' + ACAO), Q = L('@/' + QUATRO)
  // o marcador que a divisão de verdade escreve (as duas saídas de kling4QuatroPlanos) é visto como plano sem ação
  const cenaSemAcao = `Photoreal film. ${FICHA} ${PROT}`, comLugar = `Photoreal film. Place: an old harbor. ${FICHA} ${PROT}`
  for (const [cena, pista] of [[cenaSemAcao, 'sailor staring at waves'], [comLugar, 'broken rope on pier'], [cenaSemAcao, 'Mt. Everest climbers']]) {
    const metade = Q.promptDaSecao(cena, { voiceover: 'He never came back.', pexelsQuery: pista }, { objetoConcreto: true })
    assert.ok(metade.includes(SECO(pista)), 'a divisão ainda escreve este marcador: ' + metade); assert.equal(I.planoSemAcao2712(metade.slice(0, metade.indexOf('no readable text'))), true, metade)
  }
  assert.equal(I.planoSemAcao2712('Photoreal film. Main subject of this shot: sailor on pier. Otto pulls the rope.'), false, 'foco com ação continua como está')
  // SEM A AÇÃO PRONTA, uma regra só: cada oração do pedaço cita UMA parte, e só ela. Palavra dos dois marcadores não conta; oração que não cita ninguém fica de fora; a que cita duas e não se corta com segurança
  // deixa os dois planos como estão. Na dúvida, cala (null = o plano fica como hoje).
  const P = (acao, ps) => ps.map((_, i) => I.pedacoDaParte2712(acao, ps, i))
  const CENAS_DA_REGRA = [
    // de cada oração, a sua parte
    ['A close-up of a cracked oven with rust and soot, while a baker sighs in the corner, wrapping himself in a thin apron.', ['cracked oven closeup', 'baker sighing indoors'], ['A close-up of a cracked oven with rust and soot', 'A baker sighs in the corner']],
    ['An old man sits on a bench, his hands folded over a cane.', ['old man sitting', 'old man hands'], ['An old man sits on a bench', 'His hands folded over a cane']],
    ['A dog runs across the yard, stops at the gate and barks at the mail truck.', ['dog running', 'dog stops'], ['A dog runs across the yard', 'Stops at the gate and barks at the mail truck']],
    ['A street lies empty at dawn, two kids run past a shop.', ['empty street', 'people running'], ['A street lies empty at dawn', 'Two kids run past a shop']],
    ['A woman opens a letter at the table, and a man watches her from the doorway.', ['woman opening letter', 'man watching doorway'], [null, null]],
    ['A chef stirs a pot of soup, steam rising, and then tastes it with a wooden spoon.', ['chef stirring soup', 'chef tasting'], ['A chef stirs a pot of soup', 'Tastes it with a wooden spoon']],
    ['Two boys kick a ball in the rain and then fall into the mud.', ['boys kicking ball', 'boys falling mud'], ['Two boys kick a ball in the rain', 'Fall into the mud']],
    ['A tired nurse reading a letter in the hallway, her hands shaking as she folds it slowly.', ['paper closeup', 'tired nurse reading letter'], [null, 'A tired nurse reading a letter in the hallway']],
    ['A wolf howls on the hill, the moon rises behind it.', ['moon rising', 'wolf howling'], ['The moon rises behind it', 'A wolf howls on the hill']],
    // GPT, 27/12 05:36: o "and" entre duas orações
    ['A girl opens the door and a dog jumps onto her.', ['girl opening door', 'dog jumping'], [null, null]],
    ['Smoke rises from the chimney and Rosie runs home through the snow.', ['chimney smoke', 'girl running snow'], [null, null]],
    ['The boy laughs and the crowd cheers.', ['boy laughing', 'crowd cheering'], [null, null]],
    ['A mother sings and rocks the cradle, and a storm shakes the roof and the windows.', ['mother singing cradle', 'storm roof'], [null, null]],
    // GPT, 27/12 06:45: "and" nunca corta, nem depois de vírgula. "And then" e ponto final separam duas ações
    ['A dog sits between a boy and a girl who smiles at him.', ['dog sitting', 'girl smiling'], [null, null]], ['A dog sits between a boy, and a girl who smiles at him.', ['dog sitting', 'girl smiling'], [null, null]],
    ['The boy sleeps, and then the dog barks.', ['boy sleeping', 'dog barking'], ['The boy sleeps', 'The dog barks']], ['The boy sleeps. And the dog barks.', ['boy sleeping', 'dog barking'], ['The boy sleeps', 'The dog barks']],
    // Gemini, 27/12 06:17: o segundo lado é um objeto, com plural ou adjetivo em -ing. Não é oração, e não se corta
    ['Ana inspects the old brass key and the rusted iron locks.', ['woman inspecting key', 'iron locks closeup'], [null, null]], ['Ana inspects the old brass key and the rusted iron locks.', ['woman inspecting key', 'man locking gate'], [null, null]],
    ['The girl carries a heavy basket and a small smiling wooden puppet.', ['girl carrying basket', 'puppet smiling'], [null, null]], ['A knight lifts his sword and the dragon opens its eyes.', ['knight sword', 'dragon eyes'], [null, null]],
    ['A girl opens the door and a boy opens the window.', ['girl opening door', 'old lamp'], ['A girl opens the door and a boy opens the window', null]], ['An old man and two kids run along the pier.', ['old man walking', 'kids running'], [null, null]], ['The man sits and slowly drinks his tea.', ['man sitting', 'man drinking'], [null, null]],
    ['A girl opens the door and the girl steps into the light.', ['girl opening door', 'old lamp'], ['A girl opens the door and the girl steps into the light', null]],
    ['The man sits and drinks.', ['man sitting', 'empty glass'], ['The man sits and drinks', null]],
    ['The man sits and drinks.', ['man sitting', 'man drinking'], [null, null]], ['The man sits at the bar and drinks from two glasses.', ['man sitting bar', 'man drinking'], [null, null]],
    ['An old man and his dog walk along the beach.', ['old man walking', 'dog beach'], [null, null]], ['The old boys and a dog run along the pier.', ['old boys group', 'dog running'], [null, null]],
    ['A dog sits between a wall and a car parked in the street.', ['dog sitting', 'car parked street'], [null, null]], ['A soldier hugs his wife and his son on the platform.', ['soldier hugging wife', 'boy son platform'], [null, null]],
    // GPT, 27/12 05:54
    ['A girl opens the door and water rushes in.', ['girl opening door', 'flood water'], [null, null]],
    ['The boy sleeps in bed. Then the boy raises his hand in class.', ['boy asleep', 'boy at school'], [null, null]],
    // dez para quebrar a regra: a ação de uma parte nunca aparece na outra
    ['A girl opens the door as water rushes in.', ['girl opening door', 'flood water'], [null, null]],
    ['The boy sleeps in bed. Then the boy raises his hand in class.', ['boy sleeping', 'boy at school'], ['The boy sleeps in bed', null]],
    ['A girl opens the door, water rushing over the floor, a clock stops.', ['girl opening door', 'clock closeup'], ['A girl opens the door', 'A clock stops']],
    ['A red car stops at the light, a car passes slowly, a blue car turns the corner.', ['red car street', 'blue car street'], ['A red car stops at the light', 'A blue car turns the corner']],
    ['A mother calls from the kitchen, smoke filling the hall.', ['kitchen fire', 'mother calling'], [null, null]],
    ['Children play on the floor and rain runs down the window.', ['children playing', 'rain window'], [null, null]],
    ['A man holds a lamp and an old map.', ['man holding lamp', 'old map table'], [null, null]],
    ['The dog is chased by a cat.', ['dog running', 'cat chasing'], [null, null]],
    ['A cat sleeps on a chair.', ['cat bed', 'cat window'], [null, null]],
    ['The dog, a brown dog, leaps into the arms of the man.', ['man running platform', 'dog jumping man'], [null, null]], // sobrava só "The dog, a brown dog": sem verbo não é ação
    ['A train leaves the station, a woman cries on the platform, a flag waves.', ['train station', 'woman crying', 'empty platform'], ['A train leaves the station', null, null]],
    // boas que calam, e tudo bem: a palavra do lugar está no outro marcador
    ['A red kite dances above the beach, a girl running below with the string in her hand.', ['girl running beach', 'red kite sky'], [null, null]], ['A girl waves from the platform as the train leaves the station.', ['train leaving', 'girl waving'], [null, null]],
    ['Omar stands in a dim cellar, holding an old lamp and a stack of maps.', ['casa oscura', 'sótano polvoriento'], [null, null]],
  ]
  for (const [acao, ps, quer] of CENAS_DA_REGRA) assert.deepEqual(P(acao, ps), quer, acao)
  // o pedido ao Gemini: quatro planos, três cenas
  const partes = [{ cena: 0, pista: 'gull on post' }, { cena: 1, pista: 'sailor staring at waves' }, { cena: 1, pista: 'broken rope closeup' }, { cena: 2, pista: 'sailor walking home' }]
  const pedido = (a = `Photoreal film. ${FICHA} ${SECO(partes[1].pista)}`, b = `Photoreal film. Wide shot. ${SECO(partes[2].pista)}`) => ['15-second vertical 9:16 film, 4 shots with hard cuts.', linha(1, `Photoreal film. A gull lands on a wet post. ${PROT}`), linha(2, `${a} ${PROT}`), linha(3, `${b} ${PROT}`), linha(4, `Photoreal film. Otto walks home under the first light. ${PROT}`)].join('\n')
  const faz = (o = {}, p = pedido()) => I.acaoInteiraNoGemini2412(p, CENAS, { partes, ...o }), L_ = (r) => r.prompt.split('\n')
  const semPronta = faz(); assert.deepEqual([...semPronta.planos], [2, 3])
  assert.equal(L_(semPronta)[2], linha(2, `Photoreal film. ${FICHA} Main subject of this shot: sailor staring at waves. Staring at the waves. ${PROT}`), 'a ficha e as proteções ficam, e o foco também')
  assert.equal(L_(semPronta)[3], linha(3, `Photoreal film. Wide shot. Main subject of this shot: broken rope closeup. A broken rope swinging behind him. ${PROT}`))
  for (const k of [0, 1, 4]) assert.equal(L_(semPronta)[k], pedido().split('\n')[k], 'as outras linhas não mudam')
  const PRONTA = 'An old sailor leans on the rail and watches the dark waves roll in.', com = faz({ partes: partes.map((p, i) => (i === 1 ? { ...p, pronta: PRONTA } : p)) })
  assert.equal(L_(com)[2], linha(2, `Photoreal film. ${FICHA} ${PRONTA} ${PROT}`), 'a ação escrita para a parte vem primeiro, sem o marcador'); assert.equal(L_(com)[3], L_(semPronta)[3])
  for (const ruim of ['He shouts "Come back!" at the sea.', 'A sign reads CLOSED on the door.', '', null, 'photorealistic, ultra-detailed.']) assert.equal(L_(faz({ partes: partes.map((p, i) => (i === 1 ? { ...p, pronta: ruim } : p)) }))[2], L_(semPronta)[2], 'fala, letreiro ou nada: vale o pedaço da cena · ' + ruim)
  assert.equal(L_(faz({ limpar: (t) => t.replace('Staring at the waves', 'Looking at the waves') }))[2].includes('sailor staring at waves. Looking at the waves.'), true, 'a limpeza de nomes passa no plano novo')
  const cheio = pedido(`Photoreal film. ${FICHA} Otto ties a knot.`); assert.equal(L_(faz({}, cheio))[2], cheio.split('\n')[2], 'plano com ação fica byte a byte')
  // sem saber de quem é cada plano, ou desligado: nada muda
  for (const o of [{ partes: null }, { partes: partes.slice(0, 3) }, { ativo: false }]) assert.equal(faz(o).prompt, pedido(), JSON.stringify(o).slice(0, 40))
  // cena dividida: o fim que faltou é da outra metade? não volta. É desta? volta
  const dividida = (meio) => L_(faz({}, pedido(`Photoreal film. ${FICHA} ${meio}`)))[2]
  assert.ok(dividida('Otto stands on the pier, soaked clothes clinging to his arms,').endsWith(`clinging to his arms, staring at the waves. ${PROT}`), 'só até onde vai a parte dele: ' + dividida('Otto stands on the pier, soaked clothes clinging to his arms,'))
  assert.equal(dividida('Otto stands on the pier, soaked clothes clinging to his arms, staring at the waves,'), linha(2, `Photoreal film. ${FICHA} Otto stands on the pier, soaked clothes clinging to his arms, staring at the waves, ${PROT}`), 'a corda quebrada é do plano seguinte: não se repete aqui')
  // o pedaço começa em "while": o fim cortado volta à metade que é dele, e só a ela
  { const FORNO = 'A cracked oven stands in a dark kitchen full of soot,', cenas = [CENAS[0], CENAS[1].replace(/Otto stands[^.]*\./, `${FORNO} while a baker sighs in the corner, wrapping himself in a thin apron.`), CENAS[2]], ps = [{ cena: 0, pista: 'gull' }, { cena: 1, pista: 'cracked oven' }, { cena: 1, pista: 'baker sighing corner' }, { cena: 2, pista: 'home' }]
    const de = (qual) => { const t = ['cabeçalho', linha(1, `Photoreal film. A gull lands on a wet post. ${PROT}`), ...[1, 2].map((i) => linha(i + 1, `Photoreal film. ${i === qual ? FORNO : 'A dark street under heavy rain.'} ${PROT}`)), linha(4, `Photoreal film. Otto walks home under the first light. ${PROT}`)].join('\n'); return L_(I.acaoInteiraNoGemini2412(t, cenas, { partes: ps }))[qual + 1] }
    assert.ok(de(2).includes(`${FORNO} while a baker sighs in the corner. no readable`), de(2)); assert.ok(!de(1).includes('baker'), de(1)) }
  // a oração cortada no meio: volta só até onde vai a parte dela, e o salto do cachorro fica para o plano seguinte
  for (const [liga, volta] of [[', then', true], [' and', false]]) { const cenas = [CENAS[0], CENAS[1].replace(/Otto stands[^.]*\./, `A girl in a long yellow raincoat opens the old kitchen door${liga} a wet dog jumps onto her.`), CENAS[2]], ps = [{ cena: 0, pista: 'gull' }, { cena: 1, pista: 'girl opening door' }, { cena: 1, pista: 'dog jumping' }, { cena: 2, pista: 'home' }]
    const t = ['cabeçalho', linha(1, `Photoreal film. A gull lands on a wet post. ${PROT}`), linha(2, `Photoreal film. A girl in a long yellow raincoat opens the old ${PROT}`), linha(3, `Photoreal film. ${SECO('dog jumping')} ${PROT}`), linha(4, `Photoreal film. Otto walks home under the first light. ${PROT}`)].join('\n'), l = L_(I.acaoInteiraNoGemini2412(t, cenas, { partes: ps }))
    if (volta) { assert.equal(l[2], linha(2, `Photoreal film. A girl in a long yellow raincoat opens the old kitchen door. ${PROT}`)); assert.ok(l[3].includes('A wet dog jumps onto her.') && !l[3].includes('yellow raincoat'), l[3]) } else assert.deepEqual(l.slice(2, 4), t.split('\n').slice(2, 4), 'a oração cita as duas partes: os dois planos ficam como estão') }
  // a ação entra no lugar do marcador, antes da frase do fim do filme
  const FIM = 'The action keeps moving through the final seconds of this shot, and the camera keeps a slow push-in until the last frame.', noFim = L_(faz({}, pedido(`Photoreal film. Wide shot. ${SECO(curtoDoFim)} ${FIM}`)))[2]
  assert.equal(noFim, linha(2, `Photoreal film. Wide shot. Main subject of this shot: sailor staring at waves. Staring at the waves. ${FIM} ${PROT}`), noFim)
  // a pessoa escreveu a cena inteira no colchete: o marcador é a cena. Não é rótulo, e só volta o que já está no que ela escreveu
  const DELA = 'an old sailor in soaked clothes stares at the waves while a rope swings', curto = 'sailor staring at waves'
  assert.deepEqual([I.cenaEscrita2712(DELA), I.cenaEscrita2712(curto), I.cenaEscrita2712('gray cat walking'), I.cenaEscrita2712(''), I.cenaEscrita2712(null), I.cenaEscrita2712('empty street, no people'), I.cenaEscrita2712('calle vacía sin gente'), I.cenaEscrita2712('snow on the nose')], [true, false, false, false, false, true, true, false])
  assert.equal(L_(faz({ partes: partes.map((p, i) => (i === 1 ? { ...p, pista: 'empty pier, no people' } : p)) }, pedido(`Photoreal film. ${SECO('empty pier, no people')}`)))[2], linha(2, `Photoreal film. ${SECO('empty pier, no people')} ${PROT}`), 'ela pediu sem gente: o marinheiro do planejador não entra')
  assert.equal(I.planoSemAcao2712(`Photoreal film. ${SECO(DELA)}`), false, 'a cena dela já diz o que acontece')
  // GPT, 27/12: o marcador proíbe. A palavra proibida está no próprio marcador, e isso não é prova de que ela possa voltar: nada volta, nas duas vias
  for (const pista of ['old harbor street, no people', 'old harbor street without people', 'calle vieja del puerto sin gente', 'rua velha do porto sem pessoas', 'vieille rue du port sans personne', 'alte Hafenstraße ohne Menschen', 'old harbor street, nobody there', 'old harbor street, zero people', 'people-free old harbor street', "old harbor street, don't show people"]) {
    const RUA = 'The camera moves slowly along the old harbor street', cenas = [CENAS[0], CENAS[1].replace(/Otto stands[^.]*\./, `${RUA}, with people in the background.`), CENAS[2]], so = (meio) => ['cabeçalho', linha(1, `Photoreal film. A gull lands on a wet post. ${PROT}`), linha(2, `Photoreal film. ${meio} ${PROT}`), linha(3, `Photoreal film. Otto walks home under the first light. ${PROT}`)].join('\n')
    const passa = (meio, p) => ['partes', 'marcadores'].map((como) => L_(I.acaoInteiraNoGemini2412(so(meio), cenas, como === 'partes' ? { partes: ['gull', p, 'home'].map((x, i) => ({ cena: i, pista: x })) } : { marcadores: ['gull', p, 'home'] }))[2])
    for (const meio of [RUA, 'Main subject clearly visible in frame: an old street.', SECO(pista)]) assert.deepEqual(passa(meio, pista), [so(meio).split('\n')[2], so(meio).split('\n')[2]], `${pista} · ${meio}`)
    assert.ok(passa(RUA, 'old harbor street').every((l) => l.includes('with people in the background.')), 'sem a proibição, o fim cortado volta')
  }
  const comDela = pedido(`Photoreal film. ${FICHA} ${SECO(DELA)}`), pd = partes.map((p, i) => (i === 1 ? { ...p, pista: DELA, pronta: 'A young captain laughs at a table full of maps.' } : p))
  assert.equal(L_(faz({ partes: pd }, comDela))[2], comDela.split('\n')[2], 'nem a ação do planejador entra no lugar da cena dela')
  const reforco = pedido(`Photoreal film. ${FICHA} Main subject clearly visible in frame: an old sailor.`), comReforco = (pista) => L_(faz({ partes: partes.map((p, i) => (i === 1 ? { ...p, pista } : p)) }, reforco))[2]
  assert.ok(comReforco(curto).includes('Main subject of this shot: sailor staring at waves. Staring at the waves.')); assert.equal(comReforco(DELA), reforco.split('\n')[2], 'plano só com o reforço, e a cena é dela: nada do planejador entra')
  const CORTADO = 'Otto stands on the pier, soaked clothes clinging to his arms,', cortado = pedido(`Photoreal film. ${FICHA} ${CORTADO}`), volta = (pista) => L_(faz({ partes: partes.map((p, i) => (i === 1 ? { ...p, pista } : p)) }, cortado))[2]
  assert.ok(volta(curto).includes('clinging to his arms, staring at the waves. no readable'), 'marcador curto: o fim cortado volta · ' + volta(curto))
  assert.equal(volta('a tall chef in a red coat drops a silver plate on the floor'), cortado.split('\n')[2], 'o que o planejador escreveu não está no que ela escreveu: não volta')
  assert.ok(volta('otto stares at waves, a broken rope swinging behind him and dripping on the old wood of the pier').includes('dripping on the wood.'), 'contido no que ela escreveu: volta')
  const semDivisao = [linha(1, `Photoreal film. A gull lands on a wet post. ${PROT}`), linha(2, `Photoreal film. ${FICHA} ${CORTADO} ${PROT}`), linha(3, `Photoreal film. Otto walks home under the first light. ${PROT}`)], p3 = ['cabeçalho', ...semDivisao].join('\n')
  assert.deepEqual([...I.acaoInteiraNoGemini2412(p3, CENAS, { marcadores: ['gull', curto, 'home'] }).planos], [2]); assert.deepEqual([...I.acaoInteiraNoGemini2412(p3, CENAS, { marcadores: ['gull', DELA, 'home'] }).planos], [], 'sem saber de que parte é o plano, vale o conjunto do que ela escreveu')
  const outraLingua = faz({ partes: partes.map((p) => ({ ...p, pista: ['gaviota', 'marinero', 'cuerda', 'casa'][partes.indexOf(p)] })) }, pedido(`Photoreal film. ${FICHA} ${SECO('marinero')}`, `Photoreal film. ${SECO('cuerda')}`)); assert.deepEqual([...outraLingua.planos], [], 'marcador em outra língua, sem a ação pronta: o texto de hoje')
}

// a rota inteira: história nossa de quatro partes e três cenas, com a ficha ocupando o plano
const PORTA = "e.timing?.manualShots === true && (typeof planScenes === 'undefined' || planScenes.length > 0 || body.globalStyle !== undefined) /* MARCADOR-SEM-ACAO-2712 — só a cena que a pessoa editou na tela fica como está; o roteiro com marcadores de busca não é plano escrito à mão */ && !("
const ANTES = (r, t) => (r === ROTA ? (assert.equal(t.split(PORTA).length, 2, 'a porta mudou de texto'), t.replace(PORTA, 'e.timing?.manualShots === true && !(')) : t)
const H = { idea: 'Tomas is a baker who gives his last bread away.', partes: [['baker kneading dough', 'Tomas bakes only ten loaves every single day.', 'A baker kneads dough on a wooden table, flour rising in the morning light'], ['empty shelf', 'Today, one loaf is left on the shelf.', 'A single round loaf sits on a bare plank, steam curling from the crust'], ['cold boy street', 'A cold boy watches it from the street.', 'A boy in a thin sweater presses his hands against the window, his breath fogging the glass'], ['baker giving bread', 'Tomas walks out and breaks it in two.', 'The baker kneels in the snow and breaks the loaf in half, handing the bigger piece to the boy']] }
const LONGO = 'a tall chef in a red coat drops a silver plate on the kitchen floor'
async function rota(source, { nomes = true, nosso = false, escrita = false, proibida = false, naTela = false } = {}) {
  const quem = { name: 'Tomas', role_text: 'baker', role_en: 'baker', kind: 'human', species: null, species_en: null, appearance_from_text: 'curly dark hair and a white apron', appearance_en: 'curly dark hair and a white apron', gender_if_stated: 'male', age_text: null, on_screen: true }
  const script = H.partes.map(([p, f], i) => `${['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'PAYOFF'][i]}: [Pexels: ${escrita && i === 1 ? LONGO : proibida && i === 1 ? 'empty shelf, no people' : p}] ${f}`).join('\n\n')
  const r = await pedirFilme({ email: 'a@example.org', source, idea: H.idea, script, folha: { medium: 'photo_or_realistic_render', characters: 1, traits: [] }, corpo: { duration: 15, voice_mode: 'narrator', dialogue_or_ask: undefined, dialogue_idea: undefined, script_mode: nosso ? 'ai' : 'verbatim' /* "Use my script as is" = a pessoa colou */, look: 'photoreal', look_source: 'create_film', ...(naTela ? { globalStyle: { lighting: 'warm light' } } : {}) },
    iaAntes: (t, c) => { const u = String(c.messages?.at(-1)?.content ?? '')
      if (/return its CAST/.test(t)) return JSON.stringify({ protagonist: quem, supporting: [], places_and_orgs: [] })
      if (/You are the casting director/.test(t)) return JSON.stringify({ characters: [{ name: 'Tomas', description: 'a man in his 40s with curly dark hair, a short beard, a white apron over a blue shirt, rolled sleeves, flour on his hands, a silver wedding ring and worn brown leather shoes' }] })
      if (/You check short video-generation prompts/.test(t)) return nomes ? JSON.stringify({ achados: [] }) : null
      if (/You are a cinematographer/.test(t)) return JSON.stringify({ descriptions: u.split(/\n\n(?=Scene \d+:)|Scenes:\n/).filter((x) => /^Scene \d+:/.test(x)).map((x) => { const ps = H.partes.filter(([, f]) => x.includes(f.slice(0, 24))); return ps.map(([, , a], i) => (i ? 'while ' + a.charAt(0).toLowerCase() + a.slice(1) : a)).map((a) => (ps.length > 1 ? a.split(',')[0] : a)).join(', ') + '.' }) })
      return /continuity supervisor/.test(t) ? '{"scenes":[]}' : /inspect ONE still/.test(t) ? JSON.stringify({ seen: 'x', medium: 'photo', people_visible: 1, subject_kind_ok: true }) : /You check ONE still/.test(t) ? JSON.stringify({ verdict: 'PASS', issues: [], reason: '', score: 95 }) : null } })
  assert.equal(r.status, 200, JSON.stringify(r.json).slice(0, 200))
  const motor = r.envios.filter((x) => /google\/gemini-omni/.test(x)).map((x) => JSON.parse(x.slice(x.indexOf('{'))).prompt)[0], c = r.tabelas.events.filter((e) => e.name === 'cinematic_submission_claim').map((e) => (typeof e.metadata === 'string' ? JSON.parse(e.metadata) : e.metadata))[0].response
  const envio = r.tabelas.events.filter((e) => e.name === 'gemini_esteira_envio').map((e) => (typeof e.metadata === 'string' ? JSON.parse(e.metadata) : e.metadata))[0]
  return { porta: envio?.acao_porta_2712, devolvidos: envio?.acao_inteira_2412 ?? [], secos: motor.split('\n').filter((l) => /, shown in motion\./.test(l)).length, linhas: motor.split('\n').slice(1), reserva: JSON.stringify(c.kling4_trial?.kling4_reserva ?? null) }
}
async function pelaRota(source = (r, t) => t, so = null) {
  const CASOS = { // com a checagem de nome fora do ar, a ação pronta não chega: vale o pedaço da cena
    nosso: [{ nosso: true, nomes: false }, 'marcador_nosso', true], colado: [{ nomes: false }, 'marcador_da_pessoa', true], escrita: [{ escrita: true, nomes: false }, 'marcador_da_pessoa', false], proibida: [{ proibida: true, nomes: false }, 'marcador_da_pessoa', false], 'na tela': [{ naTela: true, nomes: false }, 'cena_editada_na_tela', false] }
  for (const [nome, [o, porta, muda]] of Object.entries(CASOS)) { if (so && !so.includes(nome)) continue
    const hoje = await rota(ANTES, o), novo = await rota(source, o)
    assert.ok(hoje.reserva.length > 200 && novo.reserva === hoje.reserva, nome + ': a reserva do Kling 4 sai letra por letra igual'); assert.equal(novo.linhas.length, hoje.linhas.length); assert.equal(novo.porta, porta, nome)
    if (muda) { assert.ok(hoje.secos > novo.secos, nome + ': o plano só com o marcador recebe a ação · ' + novo.linhas.join('\n')); assert.ok(novo.devolvidos.length > 0 && novo.linhas.some((l) => /A boy in a thin sweater presses his hands against the window/.test(l)), nome) }
    if (nome === 'na tela') assert.deepEqual(novo.linhas, hoje.linhas, 'a cena editada na tela fica como estava')
    if (nome === 'proibida') { const i = 1; assert.equal(novo.linhas[i], hoje.linhas[i], 'o plano do marcador que proíbe fica como estava'); assert.ok(novo.secos < hoje.secos || novo.devolvidos.length === 0, 'os outros planos seguem a regra') }
    if (nome === 'escrita') { const dela = (l) => l.linhas.filter((x) => x.includes('tall chef') || x.includes(LONGO)); assert.deepEqual(dela(novo), dela(hoje), 'a cena que a pessoa escreveu no colchete fica como estava'); assert.ok(!novo.linhas[1].includes('round loaf') || hoje.linhas[1].includes('round loaf'), 'nada do planejador entra no lugar') }
  }
}
unidade(); await pelaRota()
if (process.env.SO_A_SUITE) process.exit(0)
const troca = (x, de, para) => { const t = lf(x); assert.equal(t.split(de).length, 2, 'contraprova sem alvo único: ' + de.slice(0, 80)); return { [x]: t.replace(de, () => para) } }
const MUTANTES = [
  troca(ACAO, " : ' '))\nconst ROTULOS", " : m))\nconst ROTULOS"), troca(ACAO, 'semNada = semMarcador(semReforco)', 'semNada = semReforco'), troca(ACAO, 'if (pronta) return pronta', ''), troca(ACAO, 'if (!daCena || irmas.length < 2) return daCena', 'return daCena'),
  troca(ACAO, 'if (citadas.length > 1) return null', ''), troca(ACAO, 'if (citadas.length > 1) return null', 'if (citadas.length > 1) continue'), troca(ACAO, 'if (!citadas.includes(qual)) continue', 'if (citadas.length && !citadas.includes(qual)) continue'), troca(ACAO, '!alvos.some((b, j) => j !== i && b.has(w))', 'true'), troca(ACAO, "w.replace(/(?:ing|ed|es|s)$/u, '')", 'w'),
  troca(ACAO, ".replace(/([b-df-hj-np-tv-z])\\1$/u, '$1')", ''), troca(ACAO, 'const t = semLigacao(meu.join(\' \'))', 'const t = meu.join(\' \')'), troca(ACAO, '(?<!\\band)\\s+(?=(?:and\\s+)?', '\\s+(?='), troca(ACAO, "const t = semLigacao(o.replace(/^[\\s,;]+|[\\s,;:.!?]+$/gu, ''))", "const t = o.replace(/^[\\s,;]+|[\\s,;:.!?]+$/gu, '')"),
  troca(ACAO, 'opcoes.partes?.length === linhas.length - 1 ? opcoes.partes : null', 'opcoes.partes ?? null'), troca(ACAO, '?? []).length >= 8', '?? []).length >= 80'), troca(ACAO, '(?:no|not|non|without|', '(?:without|'), troca(ACAO, 'if (pistas.some(proibeAlgo2712)) return false', ''),
  troca(ACAO, 'ws.length >= 2 && (temVerbo(ws[0]) || verboEm(ws) >= 0)', 'ws.length >= 2'), troca(ACAO, '(temVerbo(ws[0]) || verboEm(ws) >= 0)', 'verboEm(ws) >= 0'), troca(ACAO, "|zero|don['’]?t|\\p{L}+-free|free\\s+of|", '|'), troca(ACAO, 'if (!acao || !cabe(acao, k)) continue', 'if (!acao) continue'), troca(ACAO, ' || !cabe(resto, a.linha)) continue', ') continue'), troca(ACAO, 'partes ? restoDaParte(a.resto, partes, a.linha - 1, acoes) : a.resto', 'a.resto'), troca(ACAO, 'semNada === semReforco ? semReforco : semReforco.replace(MARCADOR, () => ` ${fecho}`)', 'semNada'), troca(ACAO, "pistas.filter(cenaEscrita2712).join(' ')", "''"), troca(ACAO, 'every((w) => r.has(w))', 'some((w) => r.has(w))'), troca(ACAO, 'acaoDaCena(limpo(String(p.pronta ?? \'\')))', "limpo(String(p.pronta ?? '')) || null"),
  troca(ACAO, '(?<=[,;])\\s+(?!and\\s)', '(?<=[,;])\\s+'), troca(ACAO, '|(?<!\\band)\\s+(?=(?:and\\s+)?', '|\\s+(?=and\\s)|(?<!\\band)\\s+(?=(?:and\\s+)?'), troca(ACAO, '(?<=[.!?])\\s+|', '(?<=[.!?])\\s+(?!and\\s)|'),
]
const vivos = []; for (const [i, m] of MUTANTES.entries()) { let caiu = false; try { unidade(m) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(i + 1) }
for (const [nome, m, so] of [['a porta fechada', { [ROTA]: ANTES(ROTA, lf(ROTA)) }, ['colado']], ['sem dizer de que parte é o plano', troca(ROTA, '{ partes: partes2712, marcadores:', '{ marcadores:'), ['colado']], ['a cena da tela também muda', troca(ROTA, '|| planScenes.length > 0 || body.globalStyle !== undefined) /*', ') /*'), ['na tela']]]) { let caiu = false; try { await pelaRota((r, t) => m[r] ?? t.replace(/\r\n/g, '\n'), so) } catch (e) { caiu = e.code === 'ERR_ASSERTION' } if (!caiu) vivos.push(nome) }
assert.deepEqual(vivos, [], 'contraprovas que sobreviveram')
console.log(`ok: marcador sem ação (${MUTANTES.length + 3} contraprovas reprovadas)`)
