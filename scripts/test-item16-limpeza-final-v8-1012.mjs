// KINEO-LIMPEZA-FINAL-V8-1012 [Item 16, Lista de 10 · V8] — guardião + mutantes.
// Garante que lib/acaoAteOFim3011.ts limpa a câmera parada do NOSSO molde do último plano ("…fully recognizable, slow pull-back")
// e o enchimento contemplativo morto (", evoking…", ", capturing the vastness…"), com a chave LIMPEZA_FINAL_V8_1012 = 'public'
// (KINEO-ABRE-ESQUECIDAS-2712), preservando ações físicas (contraprovas do kineo 3d: jar+spirit, bird, lantern light, actor holds
// still), a câmera que a pessoa pediu (V8-4), pontuação limpa (zero "., " / ";," / espaço duplo) e teto de 512 cp. O molde limpo
// continua reconhecido pelas peças que consertam cor e ação no plano pronto (V8-13).
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/acaoAteOFim3011.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (trocas = {}) => {
  const ld = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    source: (rel, text) => (trocas[rel] ? trocas[rel](lf(text)) : text),
  })
  return { A: ld('@/' + MOD), K: ld('@/lib/kling4Trial.ts'), C: ld('@/lib/cinematic/cenaKling4.ts'), ld }
}

const P = (x) => `Photoreal film. ${x}, no readable text, letters, numbers, labels or signage anywhere in the frame. Mouth closed, no speaking.`
// KINEO-CAMERA-DO-MOLDE-2712 — o molde do último plano, como o código o escreve, e o mesmo sem a câmera parada
const MOLDE = 'Clear well-lit shot of the final moment with the subject fully recognizable, slow pull-back'
const MOLDE_LIMPO = 'Clear well-lit shot of the final moment with the subject fully recognizable'
const PM = (x) => P(`${MOLDE}. ${x}`)

function checagens({ A, K, C }, rotaSrc) {
  const f = []
  let okCount = 0
  const ok = (c, m) => { if (c) okCount++; else f.push(m) }

  // 1. [KINEO-ABRE-ESQUECIDAS-2712, CEO 27/12] chave em 'public': o cliente recebe. O controle "sem a limpeza" é o cliente com a chave em 'internal' (o de antes); 'off' = byte a byte
  const ANTES = { contaDaCasa: false, modoLimpezaV8: 'internal' }
  ok(A.LIMPEZA_FINAL_V8_1012 === 'public', `V8-1 chave deveria estar 'public' (veio ${A.LIMPEZA_FINAL_V8_1012})`)
  ok(C.PLANOS_DO_FILME_GRATIS.find(([f]) => f === 'final')[1] === MOLDE && C.MOLDE_DO_FIM_2712 === MOLDE && C.MOLDE_DO_FIM_SEM_CAMERA_2712 === MOLDE_LIMPO, 'V8-1 o molde do último plano mudou: conferir a limpeza e quem o reconhece')
  ok(A.limpezaFinalV8Ligada('internal', true) === true, 'V8-1 internal + casa deveria ligar')
  ok(A.limpezaFinalV8Ligada('internal', false) === false, 'V8-1 internal + cliente externo não pode ligar')
  ok(A.limpezaFinalV8Ligada('off', true) === false, 'V8-1 off + casa não pode ligar')
  ok(A.limpezaFinalV8Ligada('public', false) === true, 'V8-1 public + cliente deveria ligar')

  const planoComPullBack = PM('A weathered lighthouse keeper raises a brass lantern on the cliff edge')
  const planosCurto = [PM('The boat crosses the harbor'), planoComPullBack]
  const deAntes = A.comAcaoAteOFim(planosCurto, [4, 4], ANTES)
  ok(deAntes[1] === planoComPullBack, 'V8-2 cliente externo (chave internal) mudou o último plano')
  const semOpcao = A.comAcaoAteOFim(planosCurto, [4, 4])
  ok(semOpcao[1] === planoComPullBack.replace(MOLDE, MOLDE_LIMPO), `V8-2 cliente com a chave de hoje: só a câmera do molde deveria sair: ${semOpcao[1]}`)
  const offCasa = A.comAcaoAteOFim(planosCurto, [4, 4], { contaDaCasa: true, modoLimpezaV8: 'off' })
  ok(offCasa[1] === planoComPullBack, 'V8-2 modo off mudou o último plano')

  // 2. Câmera parada removida no último plano curto (< 5 s), planos anteriores intactos, sem injetar FRASE_ACAO_ATE_O_FIM
  const casaCurto = A.comAcaoAteOFim(planosCurto, [4, 4], { contaDaCasa: true })
  ok(casaCurto[0] === planosCurto[0], 'V8-3 plano anterior mudou (só o último deve limpar)')
  ok(!/slow pull-?back/iu.test(casaCurto[1]) && casaCurto[1].includes('raises a brass lantern on the cliff edge'), `V8-3 slow pull-back não saiu: ${casaCurto[1]}`)
  ok(!casaCurto[1].includes(A.FRASE_ACAO_ATE_O_FIM), 'V8-3 plano curto (4 s) não deveria ganhar FRASE_ACAO_ATE_O_FIM')
  ok(casaCurto[1].includes('no readable text') && casaCurto[1].endsWith('Mouth closed, no speaking.'), 'V8-3 perdeu proteção final')

  // 3. [KINEO-CAMERA-DO-MOLDE-2712, CEO 27/12: "que ela não apaga câmera que a pessoa pediu"] fora do nosso molde a câmera pode ter vindo do pedido, em qualquer língua: fica, letra por letra
  const pedidas = [
    ['slow pull back', P('A runner crosses the finish tape under stadium floodlights, slow pull back')],
    ['camera slowly pulls back', P('A sailor unties the heavy rope at dawn, camera slowly pulls back')],
    ['static shot', P('The clockmaker turns the brass gear with tweezers, static shot')],
    ['static final frame', P('The blacksmith plunges glowing iron into water, static final frame')],
    ['locked-off camera', P('A train glides past snow-covered pines, locked-off camera')],
    ['still frame', P('Raindrops strike the tin roof in silver rings, still frame')],
    ['frozen frame', P('A dancer leaps over sunlit dust motes, frozen frame')],
    ['camera holds still', P('The painter sweeps cobalt blue across canvas, camera holds still')],
    ['shot lingers quietly', P('The lantern swings in the sea wind, shot lingers quietly')],
    ['fades to black', P('The expedition crosses the stone bridge at dusk, fades to black')],
    ['slow pull-back no começo', P('Slow pull-back from the pier as the boat leaves the bay')],
    ['static shot no começo', P('A static shot of the empty pier at dusk')],
  ]
  for (const [rotulo, entrada] of pedidas) {
    ok(A.limparDesfechoEstaticoV8(entrada, { ativo: true }) === entrada, `V8-4 apagou a câmera pedida "${rotulo}": ${A.limparDesfechoEstaticoV8(entrada, { ativo: true })}`)
    // o nosso molde entra por cima de câmera que ele não reconhece ("static shot"): sai a dele, a da pessoa fica inteira
    const comMolde = entrada.replace('Photoreal film. ', `Photoreal film. ${MOLDE}. `)
    ok(A.limparDesfechoEstaticoV8(comMolde, { ativo: true }) === entrada.replace('Photoreal film. ', `Photoreal film. ${MOLDE_LIMPO}. `), `V8-4 com o molde por cima, a câmera pedida "${rotulo}" mudou`)
  }
  // e o pedido inteiro: a câmera da pessoa chega ao motor, a do molde não
  { const k4 = K.buildKling4TrialInput(A.planosComLimpezaFinalV8([P('A boat crosses the bay'), P('The crew pulls the net'), PM('A static shot of the empty pier at dusk')], { contaDaCasa: false }), [], { voiceovers: ['One boat.', 'One net.', 'One empty pier.'], wordsPerSecond: 2.5 }).input.multi_prompt.at(-1).prompt
    ok(k4.includes('A static shot of the empty pier at dusk') && !/slow pull-back/iu.test(k4), `V8-4 no pedido do motor: ${k4}`) }

  // 4. Enchimento contemplativo morto removido (incluindo capturing/reflecting claramente abstratos)
  const abstratos = [
    [P("A solitary astronaut looks out over curved blue horizon, capturing the vastness of creation's beauty"), /capturing the vastness/iu],
    [P('The hiker climbs the snowy ridge at sunrise, evoking quiet awe'), /evoking quiet awe/iu],
    [P('The lantern glows above the harbor, symbolizing resilience'), /symbolizing resilience/iu],
    [P('Waves crash against black basalt cliffs, creating a sense of wonder'), /creating a sense of wonder/iu],
    [P('The pioneer drives the wooden wagon west, capturing the spirit of adventure'), /capturing the spirit of adventure/iu],
    [P('A lone wolf walks across moonlit snow, reflecting the deep solitude of winter'), /reflecting the deep solitude/iu],
    [P('Columns rise into mist, highlighting the sheer grandeur of the temple'), /highlighting the sheer grandeur/iu],
  ]
  for (const [entrada, re] of abstratos) {
    const out = A.limparDesfechoEstaticoV8(entrada, { ativo: true })
    ok(!re.test(out) && out.includes('no readable text'), `V8-5 enchimento abstrato ficou: ${out}`)
  }

  // 5. CONTRAPROVAS DO kineo 3d (ações físicas e reflexos visuais PRESERVADOS 100%)
  const contraprovas = [
    ['spirit na jarra', P('She seals the glass jar, capturing the spirit inside it')],
    ['pássaro na rede', P('He swings the woven net, capturing the bird mid-flight')],
    ['águia sem contenção', P('The photographer leans forward, capturing the golden eagle perched on the cliff')],
    ['reflexo de lanterna', P('The wet cobblestones shimmer, reflecting the lantern light in the alley')],
    ['reflexo de neon', P('Rain puddles gleam, reflecting the neon sign above the street')],
    ['ator parado escondido', P('The scout crouches behind the mossy boulder and holds still while the wolf walks past')],
    ['ação concreta com highlighting', P('The navigator points across the deck, highlighting the red route on the parchment map')],
  ]
  for (const [rotulo, entrada] of contraprovas) {
    const out = A.limparDesfechoEstaticoV8(entrada, { ativo: true })
    ok(out === entrada, `V8-6 contraprova física "${rotulo}" foi alterada: ${out}`)
  }

  // 6. Higiene de pontuação (zero "., " / ";," / ".." / espaço duplo) e proteção no COMEÇO preservada
  // o enchimento sai sem levar a câmera pedida, e uma lista não fica pela metade
  const sem = (t) => A.limparDesfechoEstaticoV8('Photoreal film. ' + t + ', no readable text anywhere. Mouth closed, no speaking.', { ativo: true })
  ok(sem('She opens the old door, evoking wonder as the camera pulls back').includes('She opens the old door as the camera pulls back') , 'V8-9 a câmera pedida saiu junto: ' + sem('She opens the old door, evoking wonder as the camera pulls back'))
  ok(sem('A long tracking shot follows the runner, capturing the vastness of the land while the sun rises').includes('follows the runner while the sun rises'), 'V8-9 a oração seguinte saiu junto')
  for (const t of ['The child smiles at the sea, evoking wonder, hope and joy', 'The child smiles at the sea, evoking wonder, hope, and joy']) ok(sem(t).includes('evoking wonder, hope'), 'V8-9 lista pela metade: ' + sem(t))
  ok(!/evoking/iu.test(sem('The child runs to the sea, evoking wonder')) && !/evoking/iu.test(sem('The child runs to the sea, evoking wonder, then stops')), 'V8-9 deixou de limpar o caso comum')
  const pontoAntes = 'Photoreal film. Wide shot of a wooden boat crossing the bay., evoking quiet awe, no readable text anywhere. Mouth closed, no speaking.'
  const limpoPonto = A.limparDesfechoEstaticoV8(pontoAntes, { ativo: true })
  ok(!/evoking/iu.test(limpoPonto) && !/\.,|\.;|;,|\.\s*\.|\s{2,}/u.test(limpoPonto) && limpoPonto.includes('no readable text anywhere'), `V8-7 pontuação quebrou: ${limpoPonto}`)

  const pontoAntesComPonto = 'Photoreal film. Wide shot of a wooden boat crossing the bay., evoking quiet awe., no readable text anywhere. Mouth closed, no speaking.'
  const limpoPonto2 = A.limparDesfechoEstaticoV8(pontoAntesComPonto, { ativo: true })
  ok(!/evoking/iu.test(limpoPonto2) && !/\.,|\.;|;,|\.\s*\.|\s{2,}/u.test(limpoPonto2) && limpoPonto2.includes('bay. no readable text anywhere'), `V8-7 junção ". ," quebrou: ${limpoPonto2}`)

  const protComeco = 'Photoreal film, no readable text anywhere. A long tracking shot follows the runner up the hill, evoking quiet awe.'
  const limpoComeco = A.limparDesfechoEstaticoV8(protComeco, { ativo: true })
  ok(limpoComeco.startsWith('Photoreal film, no readable text anywhere. A long tracking shot follows the runner up the hill') && !/evoking/iu.test(limpoComeco), `V8-7 proteção do começo quebrou: ${limpoComeco}`)
  // [KINEO-ABRE-ESQUECIDAS-2712] nada a limpar = nem a pontuação do cliente muda (reticências, espaço duplo, espaço antes da vírgula)
  for (const intacto of ['He waits... then the door opens  slowly', 'The bell rings , and rings .. again', 'The sign says nothing; . the rain stops']) ok(A.limparDesfechoEstaticoV8(P(intacto), { ativo: true }) === P(intacto), `V8-7 mexeu em plano sem nada a limpar: ${A.limparDesfechoEstaticoV8(P(intacto), { ativo: true })}`)

  // 7. Orçamento: último plano longo perto do teto (442 cp) só cabe FRASE_ACAO_ATE_O_FIM depois que V8 limpa o enchimento
  const pertoDoTeto = PM('A weathered wooden tall ship cuts through dark Atlantic swells while the crew hauls wet canvas sails, capturing the vastness of quiet ocean solitude')
  const semLimpeza = A.comAcaoAteOFim([planosCurto[0], pertoDoTeto], [5, 8], ANTES)
  const comLimpeza = A.comAcaoAteOFim([planosCurto[0], pertoDoTeto], [5, 8], { contaDaCasa: true })
  ok(!semLimpeza[1].includes(A.FRASE_ACAO_ATE_O_FIM), `V8-8 caso controle deveria estar acima do teto sem limpeza (${Array.from(pertoDoTeto).length} cp)`)
  ok(comLimpeza[1].includes(A.FRASE_ACAO_ATE_O_FIM) && !/slow pull-?back/iu.test(comLimpeza[1]) && Array.from(comLimpeza[1]).length <= A.TETO_COM_A_FRASE_3011, `V8-8 limpeza deveria liberar espaço para FRASE_ACAO_ATE_O_FIM: ${comLimpeza[1]}`)
  // O cliente perde só a câmera do nosso molde. A frase fica inteira: ela pode levar junto a ação, o objeto ou a cor que a pessoa descreveu.
  ok(A.LIMPEZA_DE_FRASES_2712 === 'internal', 'V8-8 a limpeza de frases abriu para o cliente')
  const doCliente = A.comAcaoAteOFim([planosCurto[0], pertoDoTeto], [5, 8], { contaDaCasa: false })[1]
  ok(!/slow pull-?back/iu.test(doCliente) && doCliente.includes('capturing the vastness of quiet ocean solitude') && doCliente.replace('subject fully recognizable. ', 'subject fully recognizable, slow pull-back. ') === pertoDoTeto, 'V8-8 o cliente deveria perder só a câmera do molde: ' + doCliente)
  for (const t of ['She stares at the letter, conveying her grief as she tears it in half', 'The camera pulls back, highlighting the contrast between her red umbrella and the gray crowd', 'The child smiles at the sea, evoking wonder, hope and joy']) {
    ok(A.planosComLimpezaFinalV8([planosCurto[0], P(t)], { contaDaCasa: false })[1] === P(t), 'V8-8 mexeu na frase do cliente: ' + t)
    ok(A.planosComLimpezaFinalV8([planosCurto[0], PM(t)], { contaDaCasa: false })[1].includes(t), 'V8-8 mexeu na frase do cliente com o molde: ' + t)
  }
  ok(A.comAcaoAteOFim([planosCurto[0], pertoDoTeto], [5, 8], { contaDaCasa: false, modoFrases: 'public' })[1] === comLimpeza[1], 'V8-8 com a chave das frases aberta, o cliente recebe a mesma da casa')

  // 8. Nunca apaga "slow push-in" da própria FRASE_ACAO_ATE_O_FIM + idempotência + guarda de mínimo de 12 letras
  const idemp = A.comAcaoAteOFim(comLimpeza, [5, 8], { contaDaCasa: true })
  ok(idemp[1] === comLimpeza[1] && idemp[1].includes('slow push-in'), 'V8-9 não é idempotente ou apagou slow push-in')
  const curtoDemais = 'Rain, evoking quiet awe, no readable text. Mouth closed, no speaking.'
  ok(A.limparDesfechoEstaticoV8(curtoDemais, { ativo: true }) === curtoDemais, 'V8-9 guarda de mínimo de 12 letras falhou')

  // 9. planosComAcaoAteOFim propaga opcoes.contaDaCasa e funciona com 'public' sem opcoes
  const falas = ['First short line.', 'Second longer sentence that takes the final six seconds of this film to complete the action clearly.']
  const t = { voiceovers: falas, wordsPerSecond: 2.5 }
  const viaCasa = A.planosComAcaoAteOFim(planosCurto, t, { contaDaCasa: true })
  const viaCliente = A.planosComAcaoAteOFim(planosCurto, t)
  const viaAntes = A.planosComAcaoAteOFim(planosCurto, t, ANTES)
  ok(!/slow pull-?back/iu.test(viaCasa[1]) && viaCasa[1].includes(A.FRASE_ACAO_ATE_O_FIM), `V8-10 planosComAcaoAteOFim(casa) falhou: ${viaCasa[1]}`)
  ok(viaCliente[1] === viaCasa[1], 'V8-10 planosComAcaoAteOFim(cliente) deveria limpar com a chave public')
  ok(/slow pull-?back/iu.test(viaAntes[1]), 'V8-10 planosComAcaoAteOFim(cliente) não deveria limpar em internal')

  // 10. PROVA NO CHAMADOR REAL (kling4PorSecao + k4EnsaioRelato dry-run -> buildKling4TrialInput)
  const planos3 = [
    P('A sailor lights the brass lantern on deck'),
    P('Dark waves roll past the wooden bow at dusk'),
    PM('A weathered lighthouse keeper raises a brass lantern on the cliff edge, evoking timeless solitude'),
  ]
  const timing3 = { voiceovers: ['Night falls fast.', 'The tide turns cold.', 'He lifts the lantern high against the rising gale until the distant ship answers.'], wordsPerSecond: 2.5 }
  const payloadCasa = K.buildKling4TrialInput(A.planosComAcaoAteOFim(A.planosComLimpezaFinalV8(planos3, { contaDaCasa: true }), timing3), [], timing3).input
  const payloadExt = K.buildKling4TrialInput(A.planosComAcaoAteOFim(A.planosComLimpezaFinalV8(planos3, { contaDaCasa: false }), timing3), [], timing3).input
  const payloadAntes = K.buildKling4TrialInput(A.planosComAcaoAteOFim(A.planosComLimpezaFinalV8(planos3, ANTES), timing3, ANTES), [], timing3).input
  const payloadOff = K.buildKling4TrialInput(A.planosComAcaoAteOFim(planos3, timing3, { modoLimpezaV8: 'off' }), [], timing3).input
  const ultCasa = payloadCasa.multi_prompt[payloadCasa.multi_prompt.length - 1].prompt
  ok(!/slow pull-?back|evoking timeless solitude/iu.test(ultCasa) && ultCasa.includes(A.FRASE_ACAO_ATE_O_FIM) && ultCasa.includes('no readable text') && ultCasa.endsWith('Mouth closed, no speaking.') && Array.from(ultCasa).length <= 512, `V8-11 payload casa falhou: ${ultCasa}`)
  const ultExt = payloadExt.multi_prompt.at(-1).prompt
  ok(!/slow pull-?back/iu.test(ultExt) && ultExt.includes('evoking timeless solitude') && ultExt.includes('no readable text') && Array.from(ultExt).length <= 512, `V8-11 o pedido do CLIENTE deveria perder só a câmera do molde: ${ultExt}`)
  ok(JSON.stringify(payloadAntes) === JSON.stringify(payloadOff) && /evoking timeless solitude/iu.test(payloadAntes.multi_prompt.at(-1).prompt), 'V8-11 com a chave internal o cliente deveria sair byte a byte como com a chave desligada')
  // V8-12 a função que a rota chama limpa SOZINHA só o último plano do cliente, sem depender do reforço de comAcaoAteOFim
  const direto = A.planosComLimpezaFinalV8(planos3, { contaDaCasa: false })
  ok(!/slow pull-?back/iu.test(direto[2]) && direto[2].includes('brass lantern on the cliff edge, evoking timeless solitude') && direto[0] === planos3[0] && direto[1] === planos3[1], `V8-12 planosComLimpezaFinalV8(cliente) deveria limpar só o último plano: ${direto[2]}`)
  ok(A.planosComLimpezaFinalV8(planos3, ANTES)[2] === planos3[2], 'V8-12 com a chave internal o cliente não pode ser limpo')
  ok(/r\.prompts = planosComLimpezaFinalV8\(r\.prompts, \{ contaDaCasa: contaDaCasaExata2511\(user\.email\) \}\)/.test(rotaSrc), 'V8-11 rota (kling4PorSecao) não repassa contaDaCasa para planosComLimpezaFinalV8')
  ok(/motor1411\.kling4 = planosComLimpezaFinalV8\(motor1411\.kling4, \{ contaDaCasa: contaDaCasaExata2511\(user\.email\) \}\)/.test(rotaSrc), 'V8-11 rota (dry-run k4EnsaioRelato) não repassa contaDaCasa para planosComLimpezaFinalV8')

  return { f, okCount }
}

// V8-13 [KINEO-CAMERA-DO-MOLDE-2712] na ordem da rota (molde → plano curto → limpeza → frase do fim → pedido do Kling 4 → pedido do Gemini → omni15), a limpeza só pode tirar a câmera do molde. As peças de 13 a 19/12
// (shotFidelity, visualMemory, finalShotAudit) leem o plano pronto pelo molde: sem aceitar a forma limpa, a cor e a ação que elas consertam no último plano voltavam ao erro.
const HISTORIAS = [
  { nome: 'a cor da fala', shots: ['A fox looks at the box. Warm light.', 'A girl carries a blue umbrella.', 'The girl holds a blue umbrella inside a cafe.'], falas: ['A raposa abre a caixa.', 'A menina leva um guarda-chuva vermelho.', 'A menina segura o mesmo guarda-chuva.'], tem: 'red umbrella inside a cafe' },
  { nome: 'a ação da fala', shots: ['A girl carries a red umbrella.', 'The boy watches the ball.', 'A fox looks at the box.'], falas: ['A girl carries a red umbrella.', 'The boy kicks the ball.', 'A fox opens the box.'], tem: 'A fox opens the box' },
  { nome: 'a ação da fala (es)', shots: ['The boy watches the ball.', 'A girl carries a red umbrella.', 'The robot looks at the key.'], falas: ['El niño patea la pelota.', 'La niña lleva un paraguas rojo.', 'El robot levanta la llave.'], tem: 'The robot lifts the key' },
]
function reconhecimento({ A, K, C, ld }) {
  const f = [], ok = (c, m) => { if (!c) f.push(m) }
  const { deriveStyleAnchor } = ld('@/lib/cinematic/sceneStyle.ts'), { geminiDoGratis0212 } = ld('@/lib/cinematic/geminiNaEsteira2511.ts'), { TRIAL_OMNI_0212 } = ld('@/lib/cinematic/trialOmni0212.ts')
  const { aplicarOmni15Nota95_0812 } = ld('@/lib/cinematic/omni15Nota95_0812.ts'), { inspectFinalShots } = ld('@/lib/cinematic/finalShotAudit.ts'), { photoContinuity } = ld('@/lib/cinematic/visualMemory.ts')
  for (const { nome, shots, falas, tem } of HISTORIAS) for (const look of ['photoreal', 'animated3d']) {
    const estilo = deriveStyleAnchor('A fox', '', look), timing = { voiceovers: falas, wordsPerSecond: 2.5 }
    const planos = C.eixosDoFilmeGratis(shots, estilo).map((p, i) => C.promptDaCenaKling4(p, estilo, i, true))
    const pedido = (modoLimpezaV8) => {
      const o = { contaDaCasa: false, modoLimpezaV8 }, w = K.buildKling4TrialInput(A.planosComAcaoAteOFim(A.planosComLimpezaFinalV8(planos, o), timing, o), [], timing), g = geminiDoGratis0212(TRIAL_OMNI_0212, w.model, w.input)
      return { kling: w.input.multi_prompt.map((x) => x.prompt).join('\n'), gemini: aplicarOmni15Nota95_0812(g.entrada.prompt, { casaExata: false, look, falas, manualShots: false, plannerShots: false, noVisualReference: true }) }
    }
    const sem = pedido('off'), com = pedido(undefined)
    ok(planos.at(-1).includes(MOLDE), `V8-13 ${nome}: o caso precisa do molde no último plano`)
    for (const motor of ['kling', 'gemini']) {
      ok(sem[motor].includes(MOLDE) && com[motor].includes(tem) && com[motor] === sem[motor].split(MOLDE).join(MOLDE_LIMPO), `V8-13 ${nome} · ${look} · ${motor}: mudou mais do que a câmera do molde\n  sem: ${sem[motor].split('\n').at(-1).slice(0, 260)}\n  com: ${com[motor].split('\n').at(-1).slice(0, 260)}`)
    }
    const medida = (p) => JSON.stringify(inspectFinalShots(p, falas, 15) ?? null)
    ok(medida(com.gemini) === medida(sem.gemini), `V8-13 ${nome} · ${look}: a conferência do último plano mudou: ${medida(sem.gemini)} → ${medida(com.gemini)}`)
  }
  // a conferência do último plano lê a ação depois do molde: conta os mesmos quatro planos e acha a mesma cor errada (com a peça antiga: 3 contados, 1 pulado, nenhum erro)
  const quatro = (molde) => `15-second vertical 9:16 film, 4 shots with hard cuts.\n0-3 s (shot 1, hard cut): Photoreal film. A boy kicks the ball. Mouth closed, no speaking.\n3-7 s (shot 2, hard cut): Photoreal film. A girl holds the book. Mouth closed, no speaking.\n7-11 s (shot 3, hard cut): Photoreal film. A robot lifts the key. Mouth closed, no speaking.\n11-15 s (shot 4, hard cut): Photoreal film. ${molde}. A girl carries a blue umbrella. Mouth closed, no speaking.`
  const conferida = (molde) => inspectFinalShots(quatro(molde), ['A boy kicks the ball.', 'A girl holds the book.', 'A robot lifts the key.', 'A girl carries a red umbrella.'], 15)
  ok(conferida(MOLDE_LIMPO)?.checked === 4 && conferida(MOLDE_LIMPO)?.color === 1 && JSON.stringify(conferida(MOLDE_LIMPO)) === JSON.stringify(conferida(MOLDE)), `V8-13 a conferência pulou o último plano com o molde limpo: ${JSON.stringify(conferida(MOLDE_LIMPO))}`)
  // a memória de quem volta em foto de referência lê a ação depois do molde
  const comFoto = (molde) => ['Photoreal film. The person in the first reference image opens the door.', 'Photoreal film. A train crosses the bridge.', `Photoreal film. ${molde}. The person in the first reference image waves.`]
  const memoria = (molde) => photoContinuity(comFoto(molde), 1, 'She opens the door. A train crosses the bridge. She waves.')
  ok(memoria(MOLDE_LIMPO) === memoria(MOLDE), `V8-13 a memória da foto mudou com o molde limpo: ${memoria(MOLDE)} → ${memoria(MOLDE_LIMPO)}`)
  return f
}

const rotaBase = lf(fs.readFileSync(ROTA, 'utf8'))
const base = checagens(carrega(), rotaBase)
base.f.push(...reconhecimento(carrega()))
base.okCount += 1
if (base.f.length) {
  console.error('FAIL\n' + base.f.join('\n'))
  process.exit(1)
}
console.log(`ok · ${base.okCount} checagens passam na ponta`)

const MUT = [
  ['M1 chave volta a internal (o cliente perde a limpeza)', (s) => s.replace("export const LIMPEZA_FINAL_V8_1012: ModoLimpezaFinalV8 = 'public'", "export const LIMPEZA_FINAL_V8_1012: ModoLimpezaFinalV8 = 'internal'")],
  ['M2 internal liga para cliente externo', (s) => s.replace("modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo === 'public' || modo === 'internal'")],
  ['M3 limpeza desplugada de comAcaoAteOFim', (s) => s.replace(/(if \(k >= 0 && segundos\.length === out\.length[^\n]*\n)\s*out\[k\] = limparDesfechoEstaticoV8\([^\n]*\n/, '$1    void 0\n')],
  ['M3b a limpeza de frases abre para o cliente', (s) => s.replace("LIMPEZA_DE_FRASES_2712: ModoLimpezaFinalV8 = 'internal'", "LIMPEZA_DE_FRASES_2712: ModoLimpezaFinalV8 = 'public'")],
  ['M3c o cliente não perde nem a câmera do molde', (s) => s.replace('if (opcoes.frases === false) return semCameraDoMolde2712(plano)', 'if (opcoes.frases === false) return plano')],
  ['M4 a câmera do molde não sai na casa', (s) => s.replace('limpa = semCameraDoMolde2712(limparSeguro(ENCHIMENTO_REFLECTING_V8_RE)(limpa))', 'limpa = limparSeguro(ENCHIMENTO_REFLECTING_V8_RE)(limpa)')],
  ['M4b qualquer câmera parada sai (apaga a que a pessoa pediu)', (s) => s.replace('limpa = semCameraDoMolde2712(', "limpa = ((x) => x.replace(/(?:[,;]\\s*|\\s+)?\\b(?:slow\\s+pull[- ]?back|static\\s+(?:final\\s+)?(?:shot|camera|frame)|locked[- ]off\\s+(?:shot|camera)|fades?\\s+to\\s+black)\\b/giu, ''))(")],
  ['M4c a pontuação muda mesmo sem nada a limpar', (s) => s.replace('  if (limpa === acao) return plano\n', '')],
  ['M5 ENCHIMENTO_SEMPRE_ABSTRATO_V8_RE desativada', (s) => s.replace('.replace(ENCHIMENTO_SEMPRE_ABSTRATO_V8_RE, \'\')', '')],
  ['M6 ENCHIMENTO_EDITORIAL_V8_RE desativada', (s) => s.replace('.replace(ENCHIMENTO_EDITORIAL_V8_RE, \'\')', '')],
  ['M7 ENCHIMENTO_CAPTURING_V8_RE desativada', (s) => s.replace('limpa = limparSeguro(ENCHIMENTO_CAPTURING_V8_RE)(limpa)', '')],
  ['M8 ENCHIMENTO_REFLECTING_V8_RE desativada', (s) => s.replace('semCameraDoMolde2712(limparSeguro(ENCHIMENTO_REFLECTING_V8_RE)(limpa))', 'semCameraDoMolde2712(limpa)')],
  ['M9 capturing volta a engolir spirit/bird físicos', (s) => s.replace('const ENCHIMENTO_CAPTURING_V8_RE = new RegExp(', 'const ENCHIMENTO_CAPTURING_V8_RE = /,\\s*capturing\\b[^,.]*/giu; const _unusedCap = new RegExp(')],
  ['M10 reflecting volta a engolir lantern light', (s) => s.replace('const ENCHIMENTO_REFLECTING_V8_RE = new RegExp(', 'const ENCHIMENTO_REFLECTING_V8_RE = /,\\s*reflecting\\b[^,.]*/giu; const _unusedRef = new RegExp(')],
  ['M11 quebra junção ". ," antes da proteção', (s) => s.replace("if (/[.!?]$/u.test(limpa) && /^,/u.test(prot)) return `${limpa} ${prot.replace(/^,\\s*/u, '')}`", '')],
  ['M12 remove guarda de mínimo de 12 letras', (s) => s.replace("|| limpa.replace(/[^\\p{L}]+/gu, '').length < 12", '')],
  ['M13 planosComAcaoAteOFim ignora opcoes', (s) => s.replace('if (opcoes) return comAcaoAteOFim(planos, segundos, opcoes)', '')],
  ['M14 ignora guarda de proteção do começo', (s) => s.replace('.find((x) => soProtecaoFim(plano.slice(x.index ?? 0)))', '.find(() => true)')],
  ['M15 planosComLimpezaFinalV8 não limpa o último plano', (s) => s.replace('if (k < 0 || !limpezaFinalV8Ligada(opcoes?.modoLimpezaV8 ?? LIMPEZA_FINAL_V8_1012, opcoes?.contaDaCasa === true)) return out', 'return out')],
]

let vivos = 0
for (const [nome, troca] of MUT) {
  const src = lf(fs.readFileSync(MOD, 'utf8'))
  if (troca(src) === src) {
    console.error('MUTANTE NÃO APLICOU: ' + nome)
    vivos++
    continue
  }
  const r = checagens(carrega({ [MOD]: troca }), rotaBase)
  if (!r.f.length) {
    console.error('MUTANTE VIVO: ' + nome)
    vivos++
  } else {
    console.log('morto · ' + nome)
  }
}

const MUT_ROTA = [
  ['M16 rota remove planosComLimpezaFinalV8 no envio (kling4PorSecao)', (r) => r.replace("r.prompts = planosComLimpezaFinalV8(r.prompts, { contaDaCasa: contaDaCasaExata2511(user.email) })", 'void 0')],
  ['M17 rota remove planosComLimpezaFinalV8 no dry-run (k4EnsaioRelato)', (r) => r.replace("motor1411.kling4 = planosComLimpezaFinalV8(motor1411.kling4, { contaDaCasa: contaDaCasaExata2511(user.email) })", 'void 0')],
]
for (const [nome, troca] of MUT_ROTA) {
  const m = troca(rotaBase)
  if (m === rotaBase) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  const r = checagens(carrega(), m)
  if (!r.f.length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}

// KINEO-CAMERA-DO-MOLDE-2712 — as três peças que reconhecem o molde: sem a forma limpa, o conserto do último plano se perde
const MUT_PECAS = [
  ['M18 a fidelidade de cor e ação não reconhece o molde limpo', 'lib/cinematic/shotFidelity.ts', (s) => s.split('fully recognizable(?:, slow pull-back)?').join('fully recognizable, slow pull-back')],
  ['M19 a memória da foto não reconhece o molde limpo', 'lib/cinematic/visualMemory.ts', (s) => s.replace(', MOLDE_DO_FIM_SEM_CAMERA_2712])', '])')],
  ['M20 a conferência do último plano não reconhece o molde limpo', 'lib/cinematic/finalShotAudit.ts', (s) => s.replace(', MOLDE_DO_FIM_SEM_CAMERA_2712])', '])')],
]
for (const [nome, arquivo, troca] of MUT_PECAS) {
  const src = lf(fs.readFileSync(arquivo, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  if (!reconhecimento(carrega({ [arquivo]: troca })).length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}

const TOTAL = MUT.length + MUT_ROTA.length + MUT_PECAS.length
if (vivos) {
  console.error(`FAIL · ${vivos} mutante(s) vivo(s)`)
  process.exit(1)
}
console.log(`PASS · ${base.okCount} ok · ${TOTAL}/${TOTAL} mutantes mortos`)
process.exit(0)
