// KINEO-ESCRITA-EM-OBJETO-1112 — guardião offline [CEO 11/12 19:06]. TEXTO_NA_TELA_ERRADO em 3 de 3 longos de cliente de 11/12. Casos
// reconstruídos do pedido REAL (cinematic_submission_claim → scene_prompts), com outros nomes e sem texto de cliente:
//  · c38b31d9 — bilhete 'The note: "<pedido de casamento>" crossed out.' e o plano que era só a fala citada; o motor escreveu as duas erradas.
//  · a70e1fd3 — calendário do jejum (já com a proteção do planejador) e monitores com código.
//  · 7d4baa98 / 34d687f4 — placas do mercado ilegíveis.
//  · kineo 3d 17:39 — "a placa diz SAÍDA": a narração pede a palavra; ela fica legível, SEM a proibição geral (nada de contradição).
// Zero rede, zero gasto. DRYRUN=1 imprime o texto do pedido que iria à fal.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

let ok = 0
const falhas = []
const checa = (nome, cond) => { if (cond) { ok++; console.log('  ok  ' + nome) } else { falhas.push(nome); console.log('  FALHA ' + nome) } }

const MOD = 'lib/cinematic/escritaEmObjeto1112.ts'
const PLAN = 'lib/cinematic/omniMultiBloco0612.ts'
const DESP = 'lib/cinematic/omniMultiBlocoDespacho0612.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const BASE = 'e37577f87' // a main de que o ramo nasceu: 'off' = este código, byte a byte
const antigo = (rel) => execFileSync('git', ['show', `${BASE}:${rel}`], { encoding: 'utf8', maxBuffer: 64 << 20 }).replace(/\r\n/g, '\n')
const carrega = (alvo, muts = {}) => createOfflineLoader({
  globals: { AbortController, setTimeout, clearTimeout },
  source: (rel, text) => { const t = text.replace(/\r\n/g, '\n'); return muts[rel] ? muts[rel](t) : t },
})(alvo)
const troca = (de, para) => (t) => { const n = t.split(de).length - 1; if (n !== 1) throw new Error(`mutante: âncora ${n}x: ${de.slice(0, 80)}`); return t.replace(de, () => para) }

const cortesOriginais = Object.fromEntries([PLAN,DESP,MOD].map(file => {
  const raw = execFileSync('git', ['show', 'd6c70bcc3582a3e894800b8d5a4fa72f68cb7c51:'+file], { encoding:'utf8', maxBuffer:64<<20 }).replace(/\r\n/g,'\n')
  return [file, () => file === MOD ? troca("ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'public'", "ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'off'")(raw) : raw]
}))
const ESTILO = 'photorealistic, ultra-detailed, same photorealistic look in every scene, one consistent color grade and lighting'
// extras: texto que só o PLANO tem (a narração não diz) — como o planejador e o juiz escrevem
const cenas = (frases, extras = {}) => frases.map((f, i) => ({ prompt: `Photoreal film. Depict this exact action and setting: ${f}${extras[i] ? ` ${extras[i]}` : ''} Mouth closed, no speaking.`, voiceover: f, seconds: 7, stillUrl: `https://v3b.fal.media/files/b/still-${i}.png` }))
const args = (frases, extra = {}, extras = {}) => ({ modo: 'public', casaExata: false, ehStandard: true, estrelaAtiva: false, segundosAlvo: 35, aspecto: '9:16', cenas: cenas(frases, extras), narracaoCompleta: frases.join(' '), estiloVisual: ESTILO, referencias: [], guias0812: true, ...extra })
const despacha = async (D, frases, revisar = null, extra = {}, extras = {}) => {
  const enviados = []
  const res = await D.despacharOmniMultiBloco0612({ ...args(frases, extra, extras), submit: async (input, model) => { enviados.push({ model, input: JSON.parse(JSON.stringify(input)) }); return { requestId: `r${enviados.length}`, model } }, ...(revisar ? { revisarBlocos1112: revisar } : {}) })
  return { res, enviados, texto: enviados.map((x) => String(x.input.prompt)).join('\n') }
}
const planos = (texto) => texto.split('\n').filter((l) => /^\d+(?:\.\d+)?-\d+(?:\.\d+)?\s+s\s+\(shot\s+\d+,\s+hard\s+cut\):\s/.test(l))

// c38b31d9 (reconstruído): o bilhete riscado e a frase citada
const NOIVA = ['Clara waited alone at the airport with a small velvet box.', 'She remembered the night he left without a word.', 'The note: "Clara, will you marry me?" crossed out.', '"I hope he makes you happy."', 'She boarded the plane and never looked back.']
// a70e1fd3 (reconstruído): monitores e calendário (este já com a proteção do planejador)
const MES = ['Engineers stare at monitors full of code late at night.', 'The chip that changed the market was born in that room.', 'A close-up of a fasting calendar with dates marked.', 'Families gather at sunset to break the fast.', 'The month ends with quiet prayers.']
// 7d4baa98 / 34d687f4 (reconstruído): placas do mercado
const MERCADO = ['Leo walks with his mother through a busy market.', 'Colorful shop signs hang above every stall.', 'He points at a basket of red apples.', 'His mother laughs and buys two.', 'They walk home under the warm evening light.']
// kineo 3d 17:39: a narração pede a palavra da placa
const SAIDA = ['O prédio ficou em silêncio depois do alarme.', 'A velha placa de madeira junto à porta diz SAÍDA em letras amarelas.', 'Ana corre pelo corredor escuro.', 'Ela empurra a porta e sente o ar frio.', 'Lá fora, a cidade ainda dorme.']
// a placa que o PLANO inventa (a narração não diz a palavra)
const SAIDA_INVENTADA = ['O prédio ficou em silêncio depois do alarme.', 'Ana chega à porta dos fundos.', 'Ana corre pelo corredor escuro.', 'Ela empurra a porta e sente o ar frio.', 'Lá fora, a cidade ainda dorme.']
const PLACA_NO_PLANO = { 1: 'The old wooden sign by the door says SAÍDA in yellow letters.' }
const NAO_LEGIVEL = 'Any writing in this shot stays blurred, never legible.'

async function bateria(muts = {}, dry = false) {
  const E = carrega(MOD, muts), D = carrega(DESP, muts)
  const rota = (() => { const s = fs.readFileSync(ROTA, 'utf8').replace(/\r\n/g, '\n'); return muts[ROTA] ? muts[ROTA](s) : s })()
  const r = {}
  r.E1_chave_public = E.ESCRITA_EM_OBJETO_1112 === 'public' && E.escritaEmObjetoLigada1112('public', false) && !E.escritaEmObjetoLigada1112('off', true) && !E.escritaEmObjetoLigada1112('internal', false) && E.escritaEmObjetoLigada1112('internal', true)

  // E2 — c38b31d9: o texto do bilhete e a frase citada SAEM do pedido de imagem; a fala continua na narração; o plano diz "nunca legível"
  const noiva = await despacha(D, NOIVA)
  if (dry) { console.log('\n--- DRY-RUN c38b31d9 (reconstruído): texto do pedido ---\n' + noiva.texto + '\n') }
  const pNoiva = planos(noiva.texto)
  r.E2_bilhete_sem_o_texto = noiva.res?.ok === true && !noiva.texto.includes('will you marry me') && !noiva.texto.includes('I hope he makes you happy') &&
    pNoiva.some((l) => l.includes('note: its handwritten words crossed out') && l.includes(NAO_LEGIVEL)) &&
    noiva.res.narracoes.join(' ').includes('"Clara, will you marry me?"') && noiva.res.narracoes.join(' ').includes('"I hope he makes you happy."')
  r.E3_plano_so_fala_vira_o_momento = pNoiva.some((l) => l.includes(`Depict this exact action and setting: ${E.ACAO_SEM_A_FALA_1112}.`) && l.includes(NAO_LEGIVEL))
  const cNoiva = noiva.res?.escritaEmObjeto1112 ?? {}
  r.E4_contagem_no_resultado = cNoiva.textosTirados >= 2 && cNoiva.textoPedidoLongo >= 1 && cNoiva.planosComObjeto >= 1 &&
    rota.includes('escrita_em_objeto_1112: despachoMultiBloco0612.escritaEmObjeto1112 ?? null')

  // E5 — a70e1fd3 e o mercado: objeto de escrita sem proteção ganha a cláusula; o plano que já vem protegido não repete
  const mes = await despacha(D, MES.map((f, i) => i === 2 ? f.replace(/\.$/, ', no readable text, letters, numbers, labels or signage, writing out of focus and unreadable.') : f))
  const mercado = await despacha(D, MERCADO)
  const pMes = planos(mes.texto), pMerc = planos(mercado.texto)
  r.E5_objeto_ganha_a_clausula = pMes.some((l) => l.includes('monitors full of code') && l.includes(NAO_LEGIVEL)) && pMerc.some((l) => l.includes('shop signs') && l.includes(NAO_LEGIVEL))
  r.E6_protegido_nao_repete = pMes.some((l) => l.includes('fasting calendar') && l.includes('writing out of focus and unreadable') && !l.includes(NAO_LEGIVEL))
  r.E7_sem_escrita_byte_a_byte = pMerc.some((l) => l.includes('red apples') && l.endsWith('He points at a basket of red apples. Mouth closed, no speaking.') && !l.includes(NAO_LEGIVEL))

  // E8 — kineo 3d: a narração pede "SAÍDA" → fica legível, escrita exata, e o plano NÃO proíbe escrita (sem contradição)
  const saida = await despacha(D, SAIDA)
  if (dry) { console.log('--- DRY-RUN placa SAÍDA (kineo 3d): texto do pedido ---\n' + saida.texto + '\n') }
  const lPlaca = planos(saida.texto).find((l) => l.includes('placa de madeira')) ?? ''
  r.E8_placa_pedida_fica_legivel = lPlaca.includes('diz SAÍDA') && lPlaca.includes('Only "SAÍDA" is legible, spelled exactly') && !lPlaca.includes(NAO_LEGIVEL) && !/\bno (?:readable )?text\b|no letters|no signage/i.test(lPlaca) && saida.res.escritaEmObjeto1112.textosPedidosLegiveis >= 1
  // E9 — a placa que o PLANO inventou (a narração não diz SAÍDA) → a palavra sai, a placa fica borrada
  const inventada = await despacha(D, SAIDA_INVENTADA, null, {}, PLACA_NO_PLANO)
  const lInv = planos(inventada.texto).find((l) => l.includes('porta dos fundos')) ?? ''
  r.E9_placa_inventada_sem_a_palavra = !inventada.texto.includes('SAÍDA') && lInv.includes('sign by the door') && lInv.includes(NAO_LEGIVEL)

  // E10 — texto pedido LONGO (mais de 4 palavras): sai do pedido e fica CONTADO, nunca borrão em silêncio
  const longo = await despacha(D, ['The banner over the gate reads "Welcome home to the brave fire crew" in red paint.', 'The crowd cheers as the trucks arrive.', 'Children wave small flags.', 'The chief steps down and smiles.', 'The town sleeps well tonight.'])
  r.E10_pedido_longo_contado = !longo.texto.includes('Welcome home to the brave fire crew') && longo.res.escritaEmObjeto1112.textoPedidoLongo === 1

  // E11 — o juiz reescreve o pedido: a regra passa de novo no texto dele
  const juiz = async (e) => ({ prompts: e.blocos.map((b, i) => i === 1 ? b.prompt.replace(/(\(shot 1, hard cut\): )/, '$1A shop sign reads "OPEN 24 HOURS" above the door. ') : b.prompt), narracoes: e.blocos.map((b) => b.narracaoDoBloco), protagonista: null })
  const comJuiz = await despacha(D, MERCADO, juiz)
  r.E11_texto_do_juiz_passa_pela_regra = comJuiz.res?.ok === true && !comJuiz.texto.includes('OPEN 24 HOURS') && planos(comJuiz.enviados[1].input.prompt)[0].includes(NAO_LEGIVEL) && comJuiz.res.escritaEmObjeto1112.textosTirados >= 1

  // E12 — idempotente e dentro do teto de 512 por plano, com "Mouth closed, no speaking." no fim
  const bloco = noiva.enviados[2]?.input?.prompt ?? ''
  r.E12_idempotente = E.escritaEmObjetoNoBloco1112(bloco, args(NOIVA).narracaoCompleta).prompt === bloco
  const comprido = `Photoreal film. ${'A crowded newsroom with stacks of papers on every desk and a wall of glowing monitors, '.repeat(6)}Mouth closed, no speaking.`.slice(0, 500).replace(/\s\S*$/, '') + ' Mouth closed, no speaking.'
  const cortado = E.escritaEmObjetoNoPlano1112(comprido, '', 512).plano
  r.E13_teto_512 = Array.from(cortado).length <= 512 && cortado.endsWith(`${NAO_LEGIVEL} Mouth closed, no speaking.`)

  // KINEO-ESCRITA-VOLTA-1112 [VOLTA do kineo 3d 20:07 + sonda da CEO 20:07, CEO 20:27]
  const pl = (p, n = '') => E.escritaEmObjetoNoPlano1112(p, n, 512).plano
  // E15 — fala com sujeito que fala nunca vira texto legível (o caso do 3d, no despacho real); placa que fala continua escrita
  const jo = await despacha(D, ['Jo opens the front door after a long day.', 'Jo says "I am home" and drops the keys.', 'The dog runs to greet Jo.', 'They sit together on the old sofa.', 'The house is quiet again.'])
  r.E15_fala_nao_vira_legivel = jo.res?.ok === true && !jo.texto.includes('I am home') && !jo.texto.includes('spelled exactly') && jo.texto.includes('Jo drops the keys') &&
    pl('Jo says "I am home" and drops the keys.', 'Jo says "I am home" and drops the keys.') === `Jo drops the keys. ${NAO_LEGIVEL}` &&
    pl('She says I AM HOME.', 'She says I AM HOME.') === `She, the moment itself, without any visible writing. ${NAO_LEGIVEL}` && // v4: o verbo órfão sai e a frase ganha o momento
    pl('The old sign by the door says EXIT in red letters.', 'The old sign by the door says EXIT.').includes('Only "EXIT" is legible, spelled exactly') &&
    pl('A note on the fridge says "Back at six".', 'Mom left a note.') === `A note on the fridge. ${NAO_LEGIVEL}` &&
    !pl('She holds the letter and says "I love you".', 'She says "I love you".').includes('spelled exactly') // sujeito que fala, mesmo com a carta na oração
  // E16 — texto pedido legível SUBSTITUI a proteção geral do plano (nunca "No readable text" e "Only EXIT is legible" juntos)
  const exit = await despacha(D, ['The alarm stops and the building goes silent.', 'The old sign by the door says EXIT in red letters.', 'Ana runs down the dark corridor.', 'She pushes the door open into the cold air.', 'Outside, the city is still asleep.'], null, {}, { 1: 'No readable text, letters or signage.' })
  const planoExit = planos(exit.texto).find((l) => l.includes('EXIT')) ?? ''
  r.E16_excecao_substitui_protecao = planoExit.includes('Only "EXIT" is legible, spelled exactly') && !/no readable text|no text|signage/i.test(planoExit) &&
    pl('Cinematic hallway, no readable text, letters or signage anywhere. The sign by the door says "EXIT".', 'The sign says EXIT.') === 'Cinematic hallway. The sign by the door says "EXIT". Only "EXIT" is legible, spelled exactly; any other writing stays blurred.' &&
    pl('A busy market, writing out of focus and unreadable. Colorful shop signs hang above every stall.') === 'A busy market, writing out of focus and unreadable. Colorful shop signs hang above every stall.' // sem pedido legível, a proteção fica
  // E17 — teto exato: o ponto que entra depois é reservado; o plano chega a 512 e nunca a 513
  const BASE_TETO = 'Ana reads the old letter at the desk while rain taps the window and the lamp flickers over the wooden floor of the quiet room and '
  let maxTeto = 0, chegou512 = false
  for (let n = 400; n <= 520; n++) { const corpo = BASE_TETO.repeat(6).slice(0, n).replace(/\s+$/, ''); const r2 = pl(`${corpo} Mouth closed, no speaking.`); const k = Array.from(r2).length; maxTeto = Math.max(maxTeto, k); if (k === 512) chegou512 = true }
  r.E17_teto_exato = maxTeto === 512 && chegou512 && Array.from(pl(`Letter:${'x'.repeat(600)} Mouth closed, no speaking.`)).length <= 512 // sem espaço: o corte duro também reserva o ponto
  // E18 — nome entre aspas fica sem as aspas; E19 verbo e sentido não escrito não chamam a cláusula, o objeto de verdade chama
  r.E18_nome_sem_aspas = pl('A weathered boat named "Sea Witch" rocks at the pier.') === 'A weathered boat named Sea Witch rocks at the pier.' &&
    pl('The dog they call "Biscuit" jumps into the lake.') === 'The dog they call Biscuit jumps into the lake.' &&
    pl('The cook known as "Mama Rose", stirs the pot.') === 'The cook known as Mama Rose, stirs the pot.' &&
    pl('Um barco chamado “Estrela” balança no cais.') === 'Um barco chamado Estrela balança no cais.'
  const SEM_ESCRITA = ['He notes the time on his watch.', 'Three high notes ring out in the hall.', 'The letter carrier walks up the path.', 'He books a flight on the old sofa.', 'Emma notes the time.', 'She quickly signs to her deaf brother.', 'At dawn, he books a flight home.']
  const COM_ESCRITA = ['She reads the letter by the window.', 'Sticky notes cover the fridge door.', 'He opens a book on the desk.', 'A sign hangs above the stall.']
  r.E19_falso_objeto = SEM_ESCRITA.every((p) => pl(p) === p) && COM_ESCRITA.every((p) => pl(p).endsWith(NAO_LEGIVEL)) && E.ESCRITA_EM_OBJETO_1112_VERSAO === 'escrita_em_objeto_1112_v4'

  // KINEO-ESCRITA-V3-1112 [VOLTA do kineo 3d 21:07 + sonda da CEO, CEO 21:36]
  // E21 — o objeto de escrita só manda quando É o sujeito de says/diz; complemento de outro verbo ou "on the phone" = fala (os 5 casos)
  const V3_FALA = [
    ['Jo holds a note in one hand and says "I am home".', 'Jo holds a note in one hand.'],
    ['Mom reads the letter and says "I love you".', 'Mom reads the letter.'],
    ['The man on the phone says "Come now".', 'The man on the phone, the moment itself, without any visible writing.'],
    ['Grandpa closes the book and says "Goodnight".', 'Grandpa closes the book.'],
    ['O menino segura o cartaz e diz "Obrigado".', 'O menino segura o cartaz.'],
    ['Holding a letter, Jo says "Hi there".', 'Holding a letter, Jo, the moment itself, without any visible writing.'], // o objeto antes do sujeito: mata M32
    ['He, letter in hand, says "Hi there".', 'He, letter in hand, the moment itself, without any visible writing.'],
    ['A mulher com o jornal diz "Bom dia".', 'A mulher com o jornal, the moment itself, without any visible writing.'], // KINEO-ESCRITA-V4-1112: "com" é complemento (sonda da CEO 21:44) // pronome sem coordenada: mata M17
  ]
  const V3_ESCRITA = [['The old sign by the door says EXIT in red letters.', 'EXIT'], ['A placa da porta diz SAÍDA.', 'SAÍDA'], ['The note on the fridge says "Back at six".', 'Back at six'], ['The screen still says ERROR.', 'ERROR']]
  r.E21_sujeito_de_says = V3_FALA.every(([p, esperado]) => pl(p, p) === `${esperado} ${NAO_LEGIVEL}`) &&
    V3_ESCRITA.every(([p, w]) => pl(p, p).includes(`Only "${w}" is legible, spelled exactly`))
  const mae = await despacha(D, ['Mom comes home after the night shift.', 'Mom reads the letter and says "I love you".', 'The kids run to hug her.', 'They eat breakfast together.', 'The morning light fills the kitchen.'])
  r.E21b_despacho_real = mae.res?.ok === true && !mae.texto.includes('I love you') && !mae.texto.includes('spelled exactly') && mae.texto.includes('Mom reads the letter.')
  // E22 — depois do juiz: a decisão nova (legível) troca o borrão da passada anterior; repetir não muda nada
  const juizExit = async (e) => ({ prompts: e.blocos.map((b) => b.prompt.split('\n').map((l) => (l.includes('old wooden sign') && /hard cut\): /.test(l) ? l.replace(/(hard cut\): )/, '$1The wooden sign reads EXIT. ') : l)).join('\n')), narracoes: e.blocos.map((b) => b.narracaoDoBloco), protagonista: null })
  const exitJuiz = await despacha(D, ['The alarm stops and the building goes silent.', 'Ana runs past an old wooden sign by the stairs, the EXIT is close.', 'She pushes the heavy door open.', 'Cold air hits her face.', 'Outside, the city is still asleep.'], juizExit)
  const planoJ = planos(exitJuiz.texto).find((l) => l.includes('reads EXIT')) ?? ''
  const reproc = E.escritaEmObjetoNoPlano1112('The wooden sign reads EXIT. Any writing in this shot stays blurred, never legible. Mouth closed, no speaking.', 'The wooden sign reads EXIT.', 512).plano
  r.E22_juiz_troca_o_borrao = planoJ.includes('Only "EXIT" is legible, spelled exactly') && !planoJ.includes(NAO_LEGIVEL) &&
    reproc === 'The wooden sign reads EXIT. Only "EXIT" is legible, spelled exactly; any other writing stays blurred. Mouth closed, no speaking.' &&
    E.escritaEmObjetoNoPlano1112(reproc, 'The wooden sign reads EXIT.', 512).plano === reproc
  // E23 — verbo de fala órfão: "Jo says." e "She says HELLO and smiles." não sobram; antes de complemento ele fica
  r.E23_verbo_orfao = pl('Jo says "I am home".', 'x') === `Jo, the moment itself, without any visible writing. ${NAO_LEGIVEL}` &&
    pl('Depict this exact action and setting: Jo says "I am home". Mouth closed, no speaking.', 'Jo says "I am home".') === `Depict this exact action and setting: Jo, the moment itself, without any visible writing. ${NAO_LEGIVEL} Mouth closed, no speaking.` &&
    E.ESCRITA_EM_OBJETO_1112_VERSAO === 'escrita_em_objeto_1112_v4' && pl('She says HELLO and smiles.', 'x') === `She smiles. ${NAO_LEGIVEL}` && pl('Jo says "hi" to Mom.', 'x') === `Jo says to Mom. ${NAO_LEGIVEL}`

  // KINEO-CENA-COM-ACAO-1112 — E20 a cláusula não corta a ação nem o vínculo da referência (a ficha encurta antes, depois o vínculo)
  const FICHA = 'Main character in the foreground of this shot, clearly visible and doing the action: Mara, a tall woman in her forties with short silver hair, a long green wool coat with brass buttons, a red knitted scarf, brown leather boots, round tortoiseshell glasses and a silver ring on her left hand, always carrying a worn canvas satchel over one shoulder.'
  const VINC = 'Mara (the person in the first reference image) is clearly visible in the foreground performing the action.'
  const longo1 = pl(`Photoreal film, warm tungsten light. ${FICHA} Depict this exact action and setting: Mara reads the old letter at the kitchen table while rain hits the window. ${VINC} Mouth closed, no speaking.`)
  const corpo2 = 'Photoreal film, warm tungsten light, shallow depth of field, slow push-in. Depict this exact action and setting: Mara reads the old letter at the kitchen table while rain hits the window and the kettle starts to whistle behind her on the old iron stove, steam rising past the curtains and slowly and slowly and slowly and slowly.'
  const longo2 = pl(`${corpo2} ${VINC} Mouth closed, no speaking.`)
  r.E20_acao_nao_corta = Array.from(longo1).length <= 512 && longo1.includes('Depict this exact action and setting: Mara reads the old letter at the kitchen table while rain hits the window.') &&
    longo1.includes('Main character in the foreground: Mara (long green wool coat).') && longo1.endsWith(`${NAO_LEGIVEL} Mouth closed, no speaking.`) &&
    Array.from(longo2).length <= 512 && longo2 === `${corpo2} Mara (first reference image) is clearly visible in the foreground. ${NAO_LEGIVEL} Mouth closed, no speaking.`

  // KINEO-APOSTO-COM-ACAO-1112 — E20b: a frase que é ficha E ação encurta só o aposto quando a cláusula não cabe
  const longo3 = pl('Photoreal film, warm tungsten light, shallow depth of field, slow push-in, soft rain on the glass. Mara, a tall woman with silver-streaked black hair, a navy wool coat, a red scarf, worn leather gloves and a canvas satchel, slams the ledger shut, grabs the lantern and runs down the flooded corridor toward the screaming. She reads the old letter by the window. ' + VINC + ' Mouth closed, no speaking.')
  r.E20b_aposto_com_acao_fica = Array.from(longo3).length <= 512 && longo3.includes('Mara (navy wool coat) slams the ledger shut, grabs the lantern and runs down the flooded corridor toward the screaming.') && longo3.endsWith(`${NAO_LEGIVEL} Mouth closed, no speaking.`)

  // E14 — preserve o par da introdução e isole a transformação na esteira de hoje.
  if (!muts.__semOff) {
    const Doff = carrega(DESP, { ...muts, [MOD]: (t) => (muts[MOD] ? muts[MOD](t) : t).replace("export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'public'", "export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'off'") })
    const Dvelho = carrega(DESP, { [PLAN]: () => antigo(PLAN), [DESP]: () => antigo(DESP) })
    const semTransformacao = carrega(DESP, { ...muts, [MOD]: t => troca(
      'if (!escritaEmObjetoLigada1112(opts.modo ?? ESCRITA_EM_OBJETO_1112, opts.casaExata === true)) return { prompt: promptBloco, contagem: contagemVazia1112() }',
      'return { prompt: promptBloco, contagem: contagemVazia1112() }'
    )(t) })
    const publicado = Object.keys(muts).length ? null : carrega(DESP, cortesOriginais)
    let iguais = true
    for (const [frases, juizA, extras] of [[NOIVA, null, {}], [SAIDA, null, {}], [SAIDA_INVENTADA, null, PLACA_NO_PLANO], [MERCADO, juiz, {}]]) {
      const a = await despacha(Doff, frases, juizA, {}, extras), b = await despacha(semTransformacao, frases, juizA, {}, extras)
      if (publicado) {
        const ontem = await despacha(Dvelho, frases, juizA, {}, extras)
        const entrega = await despacha(publicado, frases, juizA, {}, extras)
        if (JSON.stringify(entrega.enviados) !== JSON.stringify(ontem.enviados)) iguais = false
      }
      if (JSON.stringify(a.enviados) !== JSON.stringify(b.enviados)) iguais = false
    }
    r.E14_off_byte_a_byte = iguais
  }
  return r
}

const base = await bateria({}, process.env.DRYRUN === '1')
for (const [k, v] of Object.entries(base)) checa(k, v === true)

const MUTANTES = {
  M1_aspas_do_bilhete_voltam: { [MOD]: troca("t = t.replace(ESCRITA_COM_DOIS_PONTOS_1112_RE, (m, obj, a, b, d, e) => (fica(a ?? b ?? d ?? e ?? '') ? m : `${obj}: its handwritten words`))", '') },
  M2_fala_citada_vai_a_imagem: { [MOD]: troca("if (legiveis.includes(q)) return m; c.textosTirados++; return ''", 'return m') },
  M3_objeto_sem_clausula: { [MOD]: troca('((temObjeto || escritaVista || c.textosTirados > 0) && !JA_PROTEGIDO_1112_RE.test(t))', 'false') },
  M4_sem_a_excecao_do_pedido: { [MOD]: troca('if (pedido && contaPalavras(bruto) <= MAX_PALAVRAS_LEGIVEIS_1112)', 'if (false)') },
  M5_contradicao_volta: { [MOD]: troca('const clausula = legiveis.length > 0 ? clausulaSoEssasPalavras1112(legiveis) : CLAUSULA_ESCRITA_BORRADA_1112', 'const clausula = CLAUSULA_ESCRITA_BORRADA_1112') },
  M6_pedido_longo_em_silencio: { [MOD]: troca('if (pedido) c.textoPedidoLongo++', '') },
  M7_planejador_sem_a_regra: { [PLAN]: troca('    const original = escritaDoBloco1112.prompt\n', '    const original = `${cabecalhoFinal}\\n${linhas.join(\'\\n\')}`\n') },
  M8_juiz_escapa_da_regra: { [DESP]: troca('reviewedPrompt(b, escritaDoJuiz1112[i].prompt, verified)', 'reviewedPrompt(b, rev.prompts[i], verified)') },
  M9_teto_ignorado: { [MOD]: troca('const espaco = teto - cps(cauda) - cps(clausula) - 1', 'const espaco = Number.MAX_SAFE_INTEGER') },
  M10_chave_internal: { [MOD]: troca("export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'public'", "export const ESCRITA_EM_OBJETO_1112: ModoEscritaEmObjeto1112 = 'internal'") },
  M11_off_nao_desliga: { [MOD]: troca('  if (!escritaEmObjetoLigada1112(opts.modo ?? ESCRITA_EM_OBJETO_1112, opts.casaExata === true)) return { prompt: promptBloco, contagem: contagemVazia1112() }\n', '') },
  M12_rota_sem_o_evento: { [ROTA]: troca(', escrita_em_objeto_1112: despachoMultiBloco0612.escritaEmObjeto1112 ?? null', '') },
  // KINEO-ESCRITA-VOLTA-1112
  M14_fala_vira_escrita: { [MOD]: troca('if (VERBO_DE_FALA_1112_RE.test(m) && !sujeitoEhEscrita1112(s.slice(0, off)))', 'if (false)') },
  M15_caixa_alta_fala_vira_escrita: { [MOD]: troca('    if (!sujeitoEhEscrita1112(s.slice(0, off))) { c.textosTirados++;', '    if (false) { c.textosTirados++;') },
  M16_placa_vira_fala: { [MOD]: troca("  return new RegExp(`^(?:${OBJETO_DE_ESCRITA_1112_RE.source.replace(/^\\\\b|\\\\b$/g, '')})$`, 'iu').test(nucleo)", '  return false') }, // reancorado na v3
  M17_pronome_e_objeto: { [MOD]: troca('  if (SUJEITO_QUE_FALA_1112_RE.test(sintagma)) return false\n', '') }, // reancorado na v3
  M18_protecao_e_excecao_juntas: { [MOD]: troca('  if (legiveis.length > 0) t = semProibicaoDeTexto1112(t) // (2) KINEO-ESCRITA-VOLTA-1112\n', '') },
  M19_tira_protecao_sempre: { [MOD]: troca('  if (legiveis.length > 0) t = semProibicaoDeTexto1112(t)', '  t = semProibicaoDeTexto1112(t)') },
  M20_ponto_nao_reservado: { [MOD]: troca('  if (cps(corpoCabe) + ponto(corpoCabe) > espaco) {', '  if (cps(corpoCabe) > espaco) {') },
  M21_corte_sem_folga: { [MOD]: troca('Array.from(corpoCabe).slice(0, Math.max(0, espaco - 1))', 'Array.from(corpoCabe).slice(0, Math.max(0, espaco))') },
  M22_nome_volta_a_sumir: { [MOD]: troca("  t = t.replace(NOME_ENTRE_ASPAS_1112_RE, (m, antes, a, b, d, e) => `${antes}${String(a ?? b ?? d ?? e ?? '').trim()}`) // (a) KINEO-ESCRITA-ASPAS-1112\n", '') },
  M23_sem_falso_objeto: { [MOD]: troca("s.replace(FALSO_OBJETO_PRONOME_1112_RE, ' ').replace(FALSO_OBJETO_NOME_1112_RE, ' ').replace(FALSO_OBJETO_SENTIDO_1112_RE, ' ')", 's') },
  M24_sem_sentido_nao_escrito: { [MOD]: troca(".replace(FALSO_OBJETO_SENTIDO_1112_RE, ' ')", '') },
  M25_sem_nome_proprio: { [MOD]: troca(".replace(FALSO_OBJETO_NOME_1112_RE, ' ')", '') },
  M26_sem_pronome: { [MOD]: troca("s.replace(FALSO_OBJETO_PRONOME_1112_RE, ' ')", 's') },
  M27_and_fica: { [MOD]: troca("  t = t.replace(/\\u0000\\s+(?:and|e)\\s+/gu, ' ')", "  t = t.replace(/\\u0000/gu, 'says')") },
  // KINEO-ESCRITA-V3-1112
  M31_sem_tirar_lugar: { [MOD]: troca("  for (let i = 0; i < 3; i++) { const sem = sintagma.replace(COMPLEMENTO_DE_LUGAR_1112_RE, ''); if (sem === sintagma) break; sintagma = sem }\n", '') },
  M32_qualquer_objeto_na_oracao: { [MOD]: troca("  return new RegExp(`^(?:${OBJETO_DE_ESCRITA_1112_RE.source.replace(/^\\\\b|\\\\b$/g, '')})$`, 'iu').test(nucleo)", "  return OBJETO_DE_ESCRITA_1112_RE.test(sintagma)") },
  M33_idempotente_cego: { [MOD]: troca("    t = t.replace(CLAUSULAS_1112_RE, '').replace(/\\s{2,}/g, ' ').trim()\n", "    return { plano: t, contagem: c }\n") },
  M34_orfao_fica: { [MOD]: troca("return '\\u0001' // no fim", "return tiraCitacao(m).replace(/[\\s:,]+$/u, '') // no fim") },
  M35_and_de_antes_fica: { [MOD]: troca("  t = t.replace(/,?\\s+(?:and|e)\\s+\\u0001/gu, '')", "  t = t") },
  M37_sem_com: { [MOD]: troca('|entre|sob|com)', '|entre|sob)') }, // KINEO-ESCRITA-V4-1112
  M38_sujeito_sem_momento: { [MOD]: troca(".replace(/\\s*\\u0001/gu, `, ${ACAO_SEM_A_FALA_1112}`)", ".replace(/\\u0001/gu, '')") },
  M36_sem_adverbio: { [MOD]: troca("  sintagma = sintagma.replace(ADVERBIO_ANTES_DO_VERBO_1112_RE, '')\n", '') },
  M28_acao_cortada: { [MOD]: troca('  if (cps(corpoCabe) + ponto(corpoCabe) > espaco && cenaComAcaoLigada1112()) {', '  if (false) {') },
  M29_vinculo_nao_encurta: { [MOD]: troca('    if (cps(corpoCabe) + ponto(corpoCabe) > espaco) corpoCabe = vinculoCurto1112(corpoCabe)\n', '') },
  M13_protegido_repete: { [MOD]: troca('&& !JA_PROTEGIDO_1112_RE.test(t))', ')') },
}
let mortos = 0
for (const [nome, muts] of Object.entries(MUTANTES)) {
  let morto = false
  try { const r = await bateria(muts); morto = Object.values(r).some((v) => v !== true) } catch (e) { morto = !String(e?.message ?? e).startsWith('mutante:'); if (!morto) console.log('  âncora quebrada: ' + nome + ' — ' + e.message) }
  if (morto) mortos++
  checa(`mutante ${nome} morto`, morto)
}
console.log(`\n${ok} ok · mutantes ${mortos}/${Object.keys(MUTANTES).length}`)
if (falhas.length) { console.log('FALHAS: ' + falhas.join(', ')); process.exit(1) }
console.log('PASS')
