// KINEO-RUBRICA-NAO-E-ROTEIRO-0512 [05/12, alerta 0512-1029-0af3ecea (1,5) + 0312-0043-56f480ec (1,0)] — guardião offline.
// Prova determinística (sem rede, sem OpenAI, sem fal, sem gasto) sobre os 3 arquivos reais:
//   1. lib/pastedScript.ts              (RUBRICA_NAO_E_ROTEIRO_0512)
//   2. lib/meta95/ideiaNoEscritor.ts    (META_RUBRICA_FALA_0512)
//   3. app/api/generate-script/route.ts (fiação atrás de RUBRICA_NAO_E_ROTEIRO_0512)
// Cobre: OFF = origin/main (2b7eba9b6) byte a byte reproduzindo todas as falhas reais; ON consertando
// TAMR SAUDI (parágrafo, brief cru, brief embrulhado por temaParaOEscritor, rótulos Style:/Camera:/Dialogue:),
// Q-version chinês 0312-0043, idioma pedido na rubrica ('ur'/'es'), bloqueio de meta-rubrica na fala,
// controles negativos (diálogos reais Hindi/EN, prosa histórica longa, ideia curta) e 8 mutantes.
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const lf = (s) => String(s).replace(/\r\n/g, '\n')
const PASTED = 'lib/pastedScript.ts'
const IDEIA = 'lib/meta95/ideiaNoEscritor.ts'
const ROTA = 'app/api/generate-script/route.ts'

const carrega = (mutacoes = {}) => {
  const L = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    source: (rel, text) => {
      const r = rel.replace(/\\/g, '/')
      const fn = mutacoes[r]
      return fn ? fn(lf(text)) : text
    },
  })
  return {
    P: L('@/' + PASTED),
    I: L('@/' + IDEIA),
  }
}

const troca = (src, de, para) => {
  if (!src.includes(de)) throw new Error('mutante não aplicou: ' + de.slice(0, 80))
  return src.replace(de, para)
}

// ═══ Casos reais ═════════════════════════════════════════════════════════════════════════════════════════════
const CASO_A_PARAGRAFO =
  'A 15-second premium comedic commercial for TAMR SAUDI, single continuous shot, no cuts. A Pakistani delivery worker is struggling to carry an enormous wholesale box to a modern house doorstep. He looks directly at the customer and loudly speaks in authentic Pakistani Urdu language. The customer responds warmly with a friendly smile.'

const CASO_A_BRIEF =
  'Create a 15-second premium comedic commercial for TAMR SAUDI in a single continuous shot, no cuts. A Pakistani delivery worker is struggling to carry an enormous wholesale box to a modern house doorstep. He looks directly at the customer and loudly speaks in authentic Pakistani Urdu language. The customer responds warmly with a friendly smile.'

const CASO_A_SO_COMERCIAL =
  'Create a funny commercial for TAMR SAUDI showing a delivery man carrying a giant box to a modern house where the customer laughs at the doorstep and opens the box to find fresh dates inside while neighbors watch from across the quiet street.'

const CASO_B_ROTULOS = [
  'Style: Premium comedic commercial, single continuous shot, no cuts',
  'Subject: A Pakistani delivery worker struggling to carry an enormous TAMR SAUDI wholesale box',
  'Camera: Handheld tracking shot, 9:16 vertical',
  'Dialogue: He looks directly at the customer and loudly speaks in authentic Pakistani Urdu language',
].join('\n')

const CASO_C_CHINES =
  'Q版3D动画风格，幽默搞笑：一位25岁左右的亚洲年轻男性，身穿黑色运动服，在现代健身房里举哑铃，随后看向镜子，注意到裆部有异常凸起，低头看并睁大眼睛露出惊讶和疑惑的表情；眨眼和动作流畅，镜头从中景缓慢推近，竖屏9:16，无对白，无字幕。'

const NARRACAO_REAL_0512_1029 = [
  "HOOK: [Pexels: delivery worker box] A Pakistani delivery worker is struggling to manage an enormous box at the customer's doorstep.",
  'MICRO REWARD 1: [Pexels: man talking doorstep] He looks directly at the customer and loudly speaks in authentic Pakistani Urdu language.',
  'PAYOFF: [Pexels: smiling customer doorstep] The customer responds warmly, completing the humorous exchange with a friendly smile on his face.',
].join('\n')

const ROTEIRO_LIMPO = [
  'HOOK: [Pexels: wooden sailing ship fog] On a foggy night in 1872, Captain Elena Ward boards the silent ship Mary Celeste.',
  'MICRO REWARD 1: [Pexels: ship cabin table] The table is set, the clock still ticks, and the logbook lies open on the wood.',
  'PAYOFF: [Pexels: ship helm ocean mist] She grips the cold wheel as alcohol fumes from the cargo explain the panicked escape.',
].join('\n')

const DIALOGO_HINDI = "मोटू: 'चुटकी, भीम घर पर है क्या?'\nचुटकी: 'हाँ मोटू, वह अंदर लड्डू खा रहा है!'"
const DIALOGO_EN = 'Alice: Where did you leave the archive key?\nBob: Under the brass lamp beside the door.'
const PROSA_LONGA =
  'In December 1872, the merchant brigantine Mary Celeste was discovered adrift in the Atlantic Ocean with every sail set and her cargo of industrial alcohol completely intact. ' +
  'The lifeboat was missing, yet six months of food and water remained untouched inside the galley. Investigators examined the cabin logbook and found no record of a storm, fire, or mutiny. ' +
  'Decades later, historians proposed that volatile alcohol fumes triggered a sudden fear of explosion, pushing the crew into the open sea.'

function checagens({ P, I }, rotaSrc) {
  const f = []
  const ok = (c, msg) => { if (!c) f.push(msg) }

  // C2: detecção de rubrica/brief em lib/pastedScript.ts
  const dA = P.detectPastedScript(CASO_A_PARAGRAFO)
  ok(dA.pasted === false && dA.reason === 'production_brief', `C2a TAMR SAUDI parágrafo: ${JSON.stringify(dA)}`)

  const dBrief = P.detectPastedScript(CASO_A_BRIEF)
  ok(dBrief.pasted === false && dBrief.reason === 'production_brief', `C2b TAMR SAUDI brief cru: ${JSON.stringify(dBrief)}`)

  const dComercial = P.detectPastedScript(CASO_A_SO_COMERCIAL)
  ok(dComercial.pasted === false && dComercial.reason === 'production_brief', `C2c comercial com verbo create: ${JSON.stringify(dComercial)}`)

  const briefEmbrulhado = I.temaParaOEscritor({ ideia: 'Create a video about a quiet bakery in Paris that opens every morning before dawn and serves warm buttery croissants to tired jazz musicians returning home from late night shows across the river while snow falls softly over the cobblestones and streetlamps flicker along the empty boulevard until sunrise arrives.', seconds: 15, engine: 'seedance', language: 'en' }).tema
  ok(briefEmbrulhado.startsWith('Condense this whole story'), 'C2d fixture deve vir embrulhada por temaParaOEscritor')
  const dWrap = P.detectPastedScript(briefEmbrulhado)
  ok(dWrap.pasted === false && dWrap.reason === 'production_brief', `C2d brief embrulhado por temaParaOEscritor: ${JSON.stringify(dWrap)}`)

  const dB = P.detectPastedScript(CASO_B_ROTULOS)
  ok(dB.pasted === false && dB.reason === 'production_brief' && dB.dialogueLines === 0, `C2e rótulos Style/Camera/Dialogue: ${JSON.stringify(dB)}`)

  const dC = P.detectPastedScript(CASO_C_CHINES)
  ok(dC.pasted === false && dC.reason === 'production_brief', `C2f chinês Q-version 0312-0043: ${JSON.stringify(dC)}`)

  // Idioma pedido dentro da rubrica
  ok(P.idiomaPedidoNaRubrica0512(CASO_A_PARAGRAFO) === 'ur', `C2g idioma Urdu no parágrafo: ${P.idiomaPedidoNaRubrica0512(CASO_A_PARAGRAFO)}`)
  ok(P.idiomaPedidoNaRubrica0512(CASO_B_ROTULOS) === 'ur', `C2h idioma Urdu nos rótulos: ${P.idiomaPedidoNaRubrica0512(CASO_B_ROTULOS)}`)
  ok(P.idiomaPedidoNaRubrica0512('Create a 15-second commercial with dialogue in Spanish about fresh coffee.') === 'es', 'C2i idioma Spanish em brief')
  ok(P.idiomaPedidoNaRubrica0512('Maria speaks in Spanish to her neighbors in the old village every Sunday morning.') === null, 'C2j texto comum sem brief não troca idioma')

  // Meta-rubrica vazada na fala
  ok(P.falaContemRubrica0512(NARRACAO_REAL_0512_1029) === true, 'C2k falaContemRubrica0512 pega 0512-1029')
  ok(P.falaContemRubrica0512('HOOK: [Pexels: gym] Q版3D动画，竖屏9:16，无对白。') === true, 'C2l falaContemRubrica0512 pega rubrica chinesa')
  ok(P.falaContemRubrica0512(ROTEIRO_LIMPO) === false, 'C2m roteiro limpo não dispara falaContemRubrica0512')
  ok(P.falaContemRubrica0512('HOOK: [Pexels: market] Maria speaks Spanish fluently at the market. In 1945, the treaty was written in French.') === false, 'C2n narração legítima sobre língua não dispara')

  // Controles negativos preservados
  const dHindi = P.detectPastedScript(DIALOGO_HINDI)
  ok(dHindi.pasted === true && dHindi.reason === 'dialogue', `C2o diálogo Hindi preservado: ${JSON.stringify(dHindi)}`)
  const dEn = P.detectPastedScript(DIALOGO_EN)
  ok(dEn.pasted === true && dEn.reason === 'dialogue', `C2p diálogo EN preservado: ${JSON.stringify(dEn)}`)
  const dProsa = P.detectPastedScript(PROSA_LONGA)
  ok(dProsa.pasted === true && dProsa.reason === 'long_prose', `C2q prosa longa preservada: ${JSON.stringify(dProsa)}`)
  const dCurta = P.detectPastedScript('Why Rome fell in 476')
  ok(dCurta.pasted === false && dCurta.reason === 'short_idea', `C2r ideia curta preservada: ${JSON.stringify(dCurta)}`)
  ok(P.ehBriefDeDirecao0512(ROTEIRO_LIMPO) === false, 'C2s roteiro marcado não é brief')

  // C3: guarda de meta-rubrica em lib/meta95/ideiaNoEscritor.ts
  const limpo = I.roteiroSemMetaTexto(NARRACAO_REAL_0512_1029)
  ok(limpo.removidas.length === 2, `C3a roteiroSemMetaTexto deve remover as 2 frases de rubrica de 0512-1029, veio: ${JSON.stringify(limpo.removidas)}`)
  ok(limpo.removidas.some((r) => /Pakistani Urdu language/i.test(r)), 'C3b remove frase "speaks in authentic Pakistani Urdu language"')
  ok(limpo.removidas.some((r) => /completing the humorous exchange/i.test(r)), 'C3c remove frase "completing the humorous exchange"')
  const avalRuim = I.avaliarRoteiroEscrito({ script: NARRACAO_REAL_0512_1029, engine: 'seedance', seconds: 15, language: 'en' })
  ok(avalRuim.ok === false && avalRuim.motivo === 'meta_texto', `C3d avaliarRoteiroEscrito barra 0512-1029 como meta_texto: ${JSON.stringify(avalRuim)}`)
  const avalBom = I.avaliarRoteiroEscrito({ script: ROTEIRO_LIMPO, engine: 'seedance', seconds: 15, language: 'en' })
  ok(avalBom.ok === true, `C3e roteiro limpo segue aprovado: ${JSON.stringify(avalBom)}`)
  // Volta Kineo Ceo 06/12: 5 frases narrativas legítimas NUNCA podem dar falso positivo (nem em ehMetaTextoDeFala nem em falaContemRubrica0512)
  const NARRATIVAS_LEGITIMAS = [
    'My grandmother speaks warmly in Spanish.',
    'He speaks in English and everyone listens.',
    'She responds in Arabic before stepping outside.',
    'The traveler talks softly in French while pouring tea.',
    'In Tokyo, the old craftsman replies in Japanese.',
  ]
  for (const frase of NARRATIVAS_LEGITIMAS) {
    ok(I.ehMetaTextoDeFala(frase) === false, `C3f narrativa comum não pode ser removida em ideiaNoEscritor: ${frase}`)
    ok(P.falaContemRubrica0512(`HOOK: [Pexels: street] ${frase}`) === false, `C3g narrativa comum não pode disparar falaContemRubrica0512: ${frase}`)
  }
  ok(I.ehMetaTextoDeFala('He delivers his line in Spanish.') === true && I.ehMetaTextoDeFala('The vendor replies warmly in Hindi language.') === true && I.ehMetaTextoDeFala('She speaks loudly in authentic Urdu.') === true, 'C3h rubricas explícitas (delivers his line / language / authentic) seguem bloqueadas')

  // C4: integração já existente em app/api/generate-script/route.ts (rota 100% intocada) + regras exportadas
  ok(P.PRODUCTION_BRIEF_RULE.includes('NEVER narrate stage directions'), 'C4a PRODUCTION_BRIEF_RULE inclui trava anti-rubrica')
  ok(P.SCENE_DESCRIPTION_RULE.includes('NEVER narrate stage directions'), 'C4b SCENE_DESCRIPTION_RULE inclui trava anti-rubrica')
  ok(!P.semPreambuloDeChat(briefEmbrulhado).startsWith('Condense this whole story'), 'C4c semPreambuloDeChat desembrulha moldura de condensar para temaDoEscritor')
  ok(P.leuADescricaoEmVozAlta(NARRACAO_REAL_0512_1029, 'unrelated short description') === true, 'C4d leuADescricaoEmVozAlta pega rubrica na fala mesmo parafraseada')
  ok(rotaSrc.includes('detectPastedScript(bordas3012?.fala ?? topic, !!bordas3012)') && rotaSrc.includes('PRODUCTION_BRIEF_RULE') && rotaSrc.includes('semPreambuloDeChat(topic)') && rotaSrc.includes('leuADescricaoEmVozAlta(t, topic)'), 'C4e rota já consome todas as exportações sem alteração de linha')

  return f
}

const rotaReal = lf(fs.readFileSync(ROTA, 'utf8'))
const base = checagens(carrega(), rotaReal)
if (base.length) {
  console.error('FAIL na ponta:\n' + base.join('\n'))
  process.exit(1)
}
console.log('ok · C2-C4 passam na ponta')

// ═══ C1: OFF = origin/main (2b7eba9b6) byte a byte + reprodução dos defeitos ═════════════════════════════════
{
  const mOff = carrega({
    [PASTED]: (s) => troca(s, 'export const RUBRICA_NAO_E_ROTEIRO_0512: boolean = true', 'export const RUBRICA_NAO_E_ROTEIRO_0512: boolean = false'),
    [IDEIA]: (s) => troca(s, 'export const META_RUBRICA_FALA_0512: boolean = true', 'export const META_RUBRICA_FALA_0512: boolean = false'),
  })
  const orig = (arq) => lf(execFileSync('git', ['show', `1335829cce70bf0554cf566f56415f0cae97f337:${arq}`], { encoding: 'utf8' }))
  const mMain = carrega({
    [PASTED]: () => orig(PASTED),
    [IDEIA]: () => orig(IDEIA),
  })

  for (const [nome, texto] of [
    ['CASO_A_PARAGRAFO', CASO_A_PARAGRAFO],
    ['CASO_A_BRIEF', CASO_A_BRIEF],
    ['CASO_B_ROTULOS', CASO_B_ROTULOS],
    ['CASO_C_CHINES', CASO_C_CHINES],
    ['DIALOGO_HINDI', DIALOGO_HINDI],
    ['PROSA_LONGA', PROSA_LONGA],
  ]) {
    const a = JSON.stringify(mOff.P.detectPastedScript(texto))
    const b = JSON.stringify(mMain.P.detectPastedScript(texto))
    if (a !== b) {
      console.error(`FAIL C1 detectPastedScript OFF != origin/main em ${nome}:\nOFF:  ${a}\nMAIN: ${b}`)
      process.exit(1)
    }
  }
  if (mOff.P.detectPastedScript(CASO_A_PARAGRAFO).pasted !== true || mOff.P.detectPastedScript(CASO_B_ROTULOS).reason !== 'dialogue' || mOff.P.detectPastedScript(CASO_C_CHINES).pasted !== true) {
    console.error('FAIL C1 OFF não reproduziu os defeitos reais de 0512-1029 e 0312-0043')
    process.exit(1)
  }
  const limpoOff = mOff.I.roteiroSemMetaTexto(NARRACAO_REAL_0512_1029)
  const limpoMain = mMain.I.roteiroSemMetaTexto(NARRACAO_REAL_0512_1029)
  if (JSON.stringify(limpoOff) !== JSON.stringify(limpoMain) || limpoOff.removidas.length !== 0) {
    console.error('FAIL C1 ideiaNoEscritor OFF != origin/main')
    process.exit(1)
  }
  if (mOff.P.PRODUCTION_BRIEF_RULE !== mMain.P.PRODUCTION_BRIEF_RULE || mOff.P.SCENE_DESCRIPTION_RULE !== mMain.P.SCENE_DESCRIPTION_RULE || mOff.P.semPreambuloDeChat(CASO_A_PARAGRAFO) !== mMain.P.semPreambuloDeChat(CASO_A_PARAGRAFO)) {
    console.error('FAIL C1 regras/semPreambuloDeChat OFF != origin/main')
    process.exit(1)
  }
  console.log('ok · C1 chaves OFF = origin/main (2b7eba9b6) byte a byte e reproduzem 0512-1029 + 0312-0043')
}

// ═══ Mutantes (8) ════════════════════════════════════════════════════════════════════════════════════════════
const MUTANTES_LIMPOS = [
  ['M1 RUBRICA_NAO_E_ROTEIRO_0512 desligado', PASTED, (s) => troca(s, 'export const RUBRICA_NAO_E_ROTEIRO_0512: boolean = true', 'export const RUBRICA_NAO_E_ROTEIRO_0512: boolean = false')],
  ['M2 rótulos de produção voltam a contar como dialogueLines', PASTED, (s) => troca(s, '&& !(RUBRICA_NAO_E_ROTEIRO_0512 && ROTULO_DE_PRODUCAO_0512_RE.test(l))', '&& true')],
  ['M3 semPreambuloDeChat não desembrulha semMolduraDoCondensar', PASTED, (s) => troca(s, 'const t = RUBRICA_NAO_E_ROTEIRO_0512 ? semMolduraDoCondensar(bruto) : bruto', 'const t = bruto')],
  ['M4 PEDIDO_COMERCIAL_0512_RE desligado', PASTED, (s) => troca(s, "if (PEDIDO_COMERCIAL_0512_RE.test(linhas[0] ?? '')) return true", 'if (false) return true')],
  ['M5 idiomaPedidoNaRubrica0512 sem guarda isProductionBrief', PASTED, (s) => troca(s, 'if (!t || !isProductionBrief(t)) return null', 'if (!t) return null')],
  ['M6 falaContemRubrica0512 sempre false', PASTED, (s) => troca(s, 'return RUBRICA_NA_FALA_0512_RES.some((re) => re.test(limpa))', 'return false')],
  ['M7 META_RUBRICA_FALA_0512 desligado', IDEIA, (s) => troca(s, 'export const META_RUBRICA_FALA_0512: boolean = true', 'export const META_RUBRICA_FALA_0512: boolean = false')],
  ['M8 META_RUBRICA_0512 sem "completing the humorous exchange"', IDEIA, (s) => troca(s, 'completing|finishing|ending|continuing', 'zzzz_never_match')],
  ['M9 META_RUBRICA_0512 volta a aceitar {0,2} sem marcador (falso positivo nas 5 narrativas)', IDEIA, (s) => troca(s, 'broken|clear|pure)\\s+){1,2}', 'broken|clear|pure)\\s+){0,2}')],
  ['M10 RUBRICA_NA_FALA_0512_RES volta a aceitar {0,2} sem marcador (falso positivo nas 5 narrativas)', PASTED, (s) => troca(s, 'broken|clear|pure)\\s+){1,2}', 'broken|clear|pure)\\s+){0,2}')],
]

let vivos = 0
for (const [nome, arq, fn] of MUTANTES_LIMPOS) {
  try {
    const src = lf(fs.readFileSync(arq, 'utf8'))
    fn(src)
    const res = checagens(carrega({ [arq]: fn }), rotaReal)
    if (res.length === 0) {
      console.error('MUTANTE VIVO: ' + nome)
      vivos++
    } else {
      console.log(`morto · ${nome} (${res[0].split(':')[0]})`)
    }
  } catch (err) {
    console.error('MUTANTE ERRO: ' + nome + ' — ' + err.message)
    vivos++
  }
}

if (vivos > 0) {
  console.error(`FAIL · ${vivos} mutante(s) vivo(s)`)
  process.exit(1)
}
console.log(`PASS · ${MUTANTES_LIMPOS.length}/${MUTANTES_LIMPOS.length} mutantes mortos`)
process.exit(0)
