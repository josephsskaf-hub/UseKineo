// KINEO-ORCAMENTO-FICHA-OBJETO-V6-1012 [Item 17, Lista de 10 · V6: 0412-1035 c2 "logbook"] — guardião + mutantes.
// Garante que promptCurtoDoFilmeKling4 encurta a ficha secundária / cauda da ficha (respeitando PISO_FICHA_PRINCIPAL_V6)
// antes de decepar o 3º objeto concreto da 1ª frase da ação (", and an open logbook."), atrás de ORCAMENTO_FICHA_OBJETO_V6_1012 = 'internal'.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD = 'lib/cinematic/filmQuality.ts'
const CENA = 'lib/cinematic/cenaKling4.ts'
const ROTA = 'app/api/generate-video-cinematic/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')
const carrega = (trocas = {}) => {
  const ld = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    source: (rel, text) => (trocas[rel] ? trocas[rel](lf(text)) : text),
  })
  return { Q: ld('@/' + MOD), S: ld('@/lib/cinematic/sceneStyle.ts'), C: ld('@/' + CENA), K: ld('@/lib/kling4Trial.ts') }
}

const CAUDA_TEXTO = ', no readable text, letters, numbers, labels or signage anywhere in the frame, same photorealistic look in every scene, one consistent color grade and lighting, same lens and film grain'

function checagens({ Q, S, C, K }, rotaSrc) {
  const f = []
  let okCount = 0
  const ok = (c, m) => { if (c) okCount++; else f.push(m) }

  const style = S.deriveStyleAnchor('photorealistic live-action film')

  // 1. Chave nasce 'internal'; cliente externo e 'off' = byte a byte
  ok(Q.ORCAMENTO_FICHA_OBJETO_V6_1012 === 'internal', `V6-1 chave deveria nascer 'internal' (veio ${Q.ORCAMENTO_FICHA_OBJETO_V6_1012})`)
  ok(Q.orcamentoFichaObjetoV6Ligado('internal', true) === true, 'V6-1 internal + casa deveria ligar')
  ok(Q.orcamentoFichaObjetoV6Ligado('internal', false) === false, 'V6-1 internal + cliente externo não pode ligar')
  ok(Q.orcamentoFichaObjetoV6Ligado('off', true) === false, 'V6-1 off + casa não pode ligar')
  ok(Q.orcamentoFichaObjetoV6Ligado('public', false) === true, 'V6-1 public + cliente deveria ligar')

  // 2. Caso real 0412-1035 c2 (ficha ~214 chars + 3º objeto ", and an open logbook." com proteção de página/superfície + no subtitles)
  const ficha214 = 'Captain Elena Ward, a weathered woman in her forties with dark braided hair and navy wool coat; dressed for the role: heavy wool coat, brass buttons, weathered leather belt; scar on left cheek; a real person filmed in photorealistic live action'
  const acaoLogbook = "Inside the dimly lit captain's cabin of the drifting brigantine, the scarred oak table is set with warm dinner plates, a tarnished brass compass, and an open logbook. Soft storm rain taps against the porthole."
  const promptLogbook = `Film visual medium: ${style.lookPhrase}. Period setting: 1872. ${acaoLogbook}${CAUDA_TEXTO}, no subtitles, no watermarks. The same main character appears in this scene, consistent design: ${ficha214}.`

  const semV6 = Q.promptCurtoDoFilmeKling4(promptLogbook, style)
  const offV6 = Q.promptCurtoDoFilmeKling4(promptLogbook, style, { contaDaCasa: true, modoOrcamentoV6: 'off' })
  const comV6 = Q.promptCurtoDoFilmeKling4(promptLogbook, style, { contaDaCasa: true })
  const pubV6 = Q.promptCurtoDoFilmeKling4(promptLogbook, style, { contaDaCasa: false, modoOrcamentoV6: 'public' })

  ok(semV6 === offV6, 'V6-2 cliente externo (default internal) diferiu de off')
  ok(!/open logbook/iu.test(semV6), `V6-2 caso controle sem V6 deveria decepar "open logbook" (veio: ${semV6})`)
  ok(/open logbook/iu.test(comV6), `V6-2 com V6 deveria resgatar "open logbook": ${comV6}`)
  ok(comV6 === pubV6, 'V6-2 public deveria produzir o mesmo texto que internal+casa')
  ok(comV6.includes('Captain Elena Ward') && comV6.includes('dark braided hair') && comV6.includes('navy wool coat') && comV6.includes('scar on left cheek'), `V6-2 perdeu traços principais da ficha: ${comV6}`)
  ok(!comV6.includes('dressed for the role'), `V6-2 manteve "dressed for the role" duplicado em vez de limpar: ${comV6}`)
  ok(comV6.includes('no readable text') && comV6.endsWith('Mouth closed, no speaking.'), `V6-2 perdeu proteção ou boca fechada: ${comV6}`)
  ok(Array.from(comV6).length <= 455 && !/\.,|\.;|;,|\s{2,}/u.test(comV6), `V6-2 estourou tamanho (${Array.from(comV6).length}) ou quebrou pontuação: ${comV6}`)

  // 3. Caso sem boilerplate na ficha (força o 4º degrau: corte controlado da cauda secundária respeitando PISO_FICHA_PRINCIPAL_V6)
  const fichaSemBoilerplate = 'Mateo Silva, a wiry historian in his thirties with curly black hair and olive canvas jacket, faded denim trousers, worn brown leather satchel strap, scuffed desert boots and a thin copper bracelet on his left wrist'
  const acaoLantern = 'In the dusty archive room, the oak desk holds a silver pocket watch, a folded coastal map, and a glowing brass lantern. Dust floats in sunbeams.'
  const promptLantern = `Film visual medium: ${style.lookPhrase}. ${acaoLantern}${CAUDA_TEXTO}. The same main character appears in this scene, consistent design: ${fichaSemBoilerplate}.`
  const semV6L = Q.promptCurtoDoFilmeKling4(promptLantern, style)
  const comV6L = Q.promptCurtoDoFilmeKling4(promptLantern, style, { contaDaCasa: true })
  ok(!/brass lantern/iu.test(semV6L), `V6-3 controle sem V6 deveria decepar "brass lantern": ${semV6L}`)
  ok(/brass lantern/iu.test(comV6L), `V6-3 com V6 deveria resgatar "brass lantern": ${comV6L}`)
  ok(comV6L.includes('Mateo Silva') && comV6L.includes('curly black hair') && comV6L.includes('olive canvas jacket'), `V6-3 perdeu cabelo/roupa principal: ${comV6L}`)
  const idMatch = /Identity: ([^.]+)\./.exec(comV6L)
  ok(!!idMatch && Array.from(idMatch[1]).length >= Q.PISO_FICHA_PRINCIPAL_V6 - 20, `V6-3 ficha encurtou abaixo do piso seguro: ${idMatch?.[1]}`)

  // 3b. Piso mínimo da ficha (PISO_FICHA_PRINCIPAL_V6 = 110): mesmo quando a ação é enorme (220 chars), a ficha nunca encolhe abaixo do piso
  const acaoGigante = 'Inside the sunlit cathedral hall, the stone altar holds gilded candlesticks, embroidered red banners, ancient bronze bells, carved cedar chalices, woven silk tapestries, and an open illuminated manuscript resting on velvet.'
  const promptGigante = `Film visual medium: ${style.lookPhrase}. ${acaoGigante}${CAUDA_TEXTO}. The same main character appears in this scene, consistent design: ${fichaSemBoilerplate}.`
  const comV6Gig = Q.promptCurtoDoFilmeKling4(promptGigante, style, { contaDaCasa: true })
  const idGig = /Identity: ([^.]+)\./.exec(comV6Gig)
  ok(!!idGig && Array.from(idGig[1]).length >= 90 && comV6Gig.includes('curly black hair') && comV6Gig.includes('olive canvas jacket'), `V6-3b piso da ficha violado: ${comV6Gig}`)

  // 4. Controle: quando a 1ª frase já cabe inteira (mesmo com 2ª frase muito longa estourando coreBudget e "exactly as the author wrote"), V6 NÃO encurta a ficha
  const fichaControle = 'Captain Elena Ward, exactly as the author wrote, a weathered woman in her forties with dark braided hair and navy wool coat'
  const acaoCurtaComSegundaLonga = 'Elena opens the wooden chest in the cabin. Distant waves roll steadily beneath the dark timber hull while silver moonlight glints across the wet oak railing, coiled hemp ropes, brass lanterns, and fluttering canvas sails across the silent deck.'
  const promptControle = `Film visual medium: ${style.lookPhrase}. ${acaoCurtaComSegundaLonga}${CAUDA_TEXTO}. The same main character appears in this scene, consistent design: ${fichaControle}.`
  ok(Q.promptCurtoDoFilmeKling4(promptControle, style, { contaDaCasa: true }) === Q.promptCurtoDoFilmeKling4(promptControle, style), 'V6-4 encurtou ficha sem ter perdido objeto da 1ª frase')

  // 5. perdeuObjetoDaPrimeiraFraseV6 unit checks
  ok(Q.perdeuObjetoDaPrimeiraFraseV6(acaoLogbook, "Inside the dimly lit captain's cabin of the drifting brigantine, the scarred oak table is set with warm dinner plates, a tarnished brass compass", ficha214) === true, 'V6-5 deveria detectar perda de ", and an open logbook"')
  ok(Q.perdeuObjetoDaPrimeiraFraseV6(acaoLogbook, "Inside the dimly lit captain's cabin of the drifting brigantine, the scarred oak table is set with warm dinner plates, a tarnished brass compass, and an open logbook.", ficha214) === false, 'V6-5 não deveria acusar quando 1ª frase inteira está presente')
  ok(Q.perdeuObjetoDaPrimeiraFraseV6('A quiet corridor stretches ahead into shadow. Another door opens far away.', 'A quiet corridor stretches ahead into shadow.', ficha214) === false, 'V6-5 não deveria acusar quando só a 2ª frase foi cortada')

  // 6. Caso elenco (cast) com 2 personagens (protagonista + secundário) + 1ª frase > 150 chars com 3º objeto concreto
  const cast2 = 'Characters in this shot: Captain Elena Ward, a weathered woman in her forties with dark braided hair and navy wool coat, holding the glowing teddy bear; First Mate Jonah Reed, a bearded sailor in his fifties wearing a patched oilskin slicker, heavy knit sweater, wool cap and scarred canvas gloves — clearly visible in frame.'
  const acaoCastLonga = 'Inside the lantern-lit chartroom of the drifting schooner, the scarred oak table displays warm tin plates, a weathered brass sextant, a rolled coastal map, and an open logbook.'
  const promptCast = `Film visual medium: ${style.lookPhrase}. ${cast2} ${acaoCastLonga}${CAUDA_TEXTO}.`
  const comV6Cast = Q.promptCurtoDoFilmeKling4(promptCast, style, { contaDaCasa: true })
  const semV6Cast = Q.promptCurtoDoFilmeKling4(promptCast, style)
  ok(comV6Cast.includes('open logbook'), `V6-6 cast com V6 deveria preservar "open logbook": ${comV6Cast}`)
  ok(comV6Cast.includes('Captain Elena Ward') && comV6Cast.includes('holding the glowing teddy bear'), `V6-6 cast perdeu protagonista ou relation: ${comV6Cast}`)
  ok(Array.from(comV6Cast).length <= 455 && comV6Cast.includes('no readable text') && comV6Cast.endsWith('Mouth closed, no speaking.'), `V6-6 cast estourou ou perdeu proteção: ${comV6Cast}`)
  // Protagonista recebe mais orçamento que secundário quando ambos competem no elenco
  const visMatch = /Visible: ([^.]+?)(?:,\s*no readable text|\.)/.exec(comV6Cast)
  if (visMatch && visMatch[1].includes('; ')) {
    const [p1, p2] = visMatch[1].split('; ')
    ok(p1.length > p2.length, `V6-6 protagonista (${p1.length}) deveria ter > orçamento que secundário (${p2.length}): ${visMatch[1]}`)
  } else {
    ok(false, `V6-6 Visible não manteve os 2 personagens: ${comV6Cast}`)
  }
  ok(semV6Cast !== comV6Cast, 'V6-6 cast deveria diferir do baseline 50/50')

  // 6b. Cast com 1ª frase > 150 chars sem superfície extra: actionBudget sobe acima de 150 para fechar Visible: limpo com ponto antes da proteção
  const cast1Long = 'Character in this shot: Captain Elena Ward, a weathered woman in her forties with dark braided hair, heavy navy wool coat, weathered leather belt, silver compass chain and tall leather sea boots — clearly visible in frame.'
  const acaoCastTelescopio = 'Inside the lantern-lit chartroom of the drifting schooner, the scarred oak table displays warm tin plates, a tarnished brass compass, a rolled nautical chart, and a brass telescope. Soft storm rain taps against the brass porthole.'
  const promptCastTel = `Film visual medium: ${style.lookPhrase}. ${cast1Long} ${acaoCastTelescopio}${CAUDA_TEXTO}.`
  const comV6Tel = Q.promptCurtoDoFilmeKling4(promptCastTel, style, { contaDaCasa: true })
  const semV6Tel = Q.promptCurtoDoFilmeKling4(promptCastTel, style)
  ok(comV6Tel.includes('brass telescope') && /Visible: [^.]+\. no readable text/.test(comV6Tel) && comV6Tel !== semV6Tel, `V6-6b actionBudget V6 deveria fechar Visible com ponto limpo (e diferir do 150): ${comV6Tel}`)

  // 7. PROVA NO CHAMADOR REAL (eixosDoFilmeGratis -> promptDaCenaKling4 -> buildKling4TrialInput)
  const cenasReais = [
    `Film visual medium: ${style.lookPhrase}. Wide shot of the drifting brigantine in Atlantic mist${CAUDA_TEXTO}.`,
    promptLogbook,
    `Film visual medium: ${style.lookPhrase}. Close-up of a brass lantern swinging above an empty wooden deck${CAUDA_TEXTO}.`,
  ]
  const comEixos = C.eixosDoFilmeGratis(cenasReais, style)
  const timing = { voiceovers: ['The ship drifted silently.', 'Inside the cabin sat plates, a compass, and an open logbook.', 'No crew was ever found.'], wordsPerSecond: 2.5 }
  const payloadCasa = K.buildKling4TrialInput(comEixos.map((p, i) => C.promptDaCenaKling4(p, style, i, true, { contaDaCasa: true })), [], timing).input
  const payloadExt = K.buildKling4TrialInput(comEixos.map((p, i) => C.promptDaCenaKling4(p, style, i, true, { contaDaCasa: false })), [], timing).input
  const payloadSemOp = K.buildKling4TrialInput(comEixos.map((p, i) => C.promptDaCenaKling4(p, style, i, true)), [], timing).input
  const c2Casa = payloadCasa.multi_prompt[1].prompt
  const c2Ext = payloadExt.multi_prompt[1].prompt
  ok(/open logbook/iu.test(c2Casa) && c2Casa.includes('Captain Elena Ward') && c2Casa.includes('no readable text') && c2Casa.endsWith('Mouth closed, no speaking.') && Array.from(c2Casa).length <= 512, `V6-7 payload real da casa perdeu logbook/ficha/proteção: ${c2Casa}`)
  ok(!/open logbook/iu.test(c2Ext), `V6-7 controle externo deveria manter comportamento base sem V6: ${c2Ext}`)
  ok(JSON.stringify(payloadExt) === JSON.stringify(payloadSemOp), 'V6-7 payload cliente externo diferiu byte a byte da base')
  ok(/promptDaCenaKling4\(p, styleAnchor, i, true, \{ contaDaCasa: contaDaCasaExata2511\(user\.email\) \}\)/.test(rotaSrc), 'V6-7 rota (dry-run motor1411) não repassa contaDaCasa')
  ok(/promptDaCenaKling4\(classicScenePrompts\[i\], styleAnchor, i, true, \{ contaDaCasa: contaDaCasaExata2511\(user\.email\) \}\)/.test(rotaSrc), 'V6-7 rota (envio grátis kling4Prompts) não repassa contaDaCasa')

  return { f, okCount }
}

const rotaBase = lf(fs.readFileSync(ROTA, 'utf8'))
const base = checagens(carrega(), rotaBase)
if (base.f.length) {
  console.error('FAIL\n' + base.f.join('\n'))
  process.exit(1)
}
console.log(`ok · ${base.okCount} checagens passam na ponta`)

const MUT = [
  ['M1 chave nasce public em vez de internal', (s) => s.replace("export const ORCAMENTO_FICHA_OBJETO_V6_1012: ModoOrcamentoFichaV6 = 'internal'", "export const ORCAMENTO_FICHA_OBJETO_V6_1012: ModoOrcamentoFichaV6 = 'public'")],
  ['M2 internal liga para cliente externo', (s) => s.replace("modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo === 'public' || modo === 'internal'")],
  ['M3 desliga bloco V6 em identity', (s) => s.replace('if (v6Ativo) {\n        const acaoAtualV6 =', 'if (false && v6Ativo) {\n        const acaoAtualV6 =')],
  ['M4 remove 4º degrau caudaCortada (quebra ficha sem boilerplate)', (s) => s.replace('[fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil, true), curtaV6, curtaSemReal, curtaSemPapel, caudaCortada]', '[fichaCurtaDoTextoCurto0312(identity[1], !!periodoUtil, true), curtaV6, curtaSemReal, curtaSemPapel]')],
  ['M5 zera PISO_FICHA_PRINCIPAL_V6', (s) => s.replace('export const PISO_FICHA_PRINCIPAL_V6 = 110', 'export const PISO_FICHA_PRINCIPAL_V6 = 20')],
  ['M6 ignora perdeuObjetoDaPrimeiraFraseV6 (sempre encurta ficha)', (s) => s.replace('if (perdeuObjetoDaPrimeiraFraseV6(action, acaoAtualV6, identity[1])) {', 'if (true) {')],
  ['M7 quebra regex OBJETO_CONCRETO_CAUDA_V6_RE', (s) => s.replace('return OBJETO_CONCRETO_CAUDA_V6_RE.test(caudaPerdida)', 'return false')],
  ['M8 quebra verificação cortadaLimpa.includes(primeiraFrase)', (s) => s.replace('if (cortadaLimpa.includes(primeiraFrase)) return false', '')],
  ['M9 desliga aumento de actionBudget no cast', (s) => s.replace('const actionBudget = v6Ativo && cast && firstActionLen > 150', 'const actionBudget = false && v6Ativo && cast && firstActionLen > 150')],
  ['M10 reverte proporção 60/40 para 25/75 (favorece secundário sobre protagonista)', (s) => s.replace('Math.floor(avail * 0.6)', 'Math.floor(avail * 0.25)').replace('Math.floor(avail * 0.6)', 'Math.floor(avail * 0.25)')],
  ['M11 desliga remoção de dressed for the role duplicado', (s) => s.replace('const curtaSemPapel = jaTemRoupaAntes ? curtaSemReal.replace(/;\\s*dressed for the role:[^;]*/i, \'\').trim() : curtaSemReal', 'const curtaSemPapel = curtaSemReal')],
  ['M12 zera v6Ativo no promptCurtoDoFilmeKling4', (s) => s.replace('const v6Ativo = orcamentoFichaObjetoV6Ligado(', 'const v6Ativo = false && orcamentoFichaObjetoV6Ligado(')],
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

const MUT_CENA = [
  ['M13 cenaKling4.ts deixa de repassar opcoes para promptCurtoDoFilmeKling4', (s) => s.replace('opcoes ? (p, s) => promptCurtoDoFilmeKling4(p, s, opcoes) : promptCurtoDoFilmeKling4', 'promptCurtoDoFilmeKling4')],
]
for (const [nome, troca] of MUT_CENA) {
  const src = lf(fs.readFileSync(CENA, 'utf8'))
  if (troca(src) === src) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  const r = checagens(carrega({ [CENA]: troca }), rotaBase)
  if (!r.f.length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}

const MUT_ROTA = [
  ['M14 rota dry-run deixa de repassar contaDaCasa em promptDaCenaKling4', (r) => r.replace('promptDaCenaKling4(p, styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) })', 'promptDaCenaKling4(p, styleAnchor, i, true)')],
  ['M15 rota envio grátis deixa de repassar contaDaCasa em promptDaCenaKling4', (r) => r.replace('promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) })', 'promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true)')],
]
for (const [nome, troca] of MUT_ROTA) {
  const m = troca(rotaBase)
  if (m === rotaBase) { console.error('MUTANTE NÃO APLICOU: ' + nome); vivos++; continue }
  const r = checagens(carrega(), m)
  if (!r.f.length) { console.error('MUTANTE VIVO: ' + nome); vivos++ } else console.log('morto · ' + nome)
}

if (vivos) {
  console.error(`FAIL · ${vivos} mutante(s) vivo(s)`)
  process.exit(1)
}
const totalMut = MUT.length + MUT_CENA.length + MUT_ROTA.length
console.log(`PASS · ${base.okCount} ok · ${totalMut}/${totalMut} mutantes mortos`)
process.exit(0)
