// KINEO-CORTE-FRASE-VOZ-1012 [CEO 10/12 17:50 · filme acba18f5 nota 5,5] — guardião + mutantes + prova no chamador real.
// Verifica o corte de voz na última frase inteira em lib/compose.ts:557-558 e :597 (fallback do scaleVoiceoverScript),
// atrás de CORTE_FRASE_VOZ_1012 — desde 11/12 em 'public' (KINEO-CONSERTO-LIGA-PARA-TODOS-1112, dono: "tem que ligar para todas as contas"):
// o cliente externo tem o mesmo corte da casa; só o 'off' explícito guarda o slice cego de antes, byte a byte;
// casa = última frase inteira que cabe em targetWords; senão última vírgula ou travessão fechando com ponto;
// nunca termina em preposição, artigo, número solto ou "$". Zero rede, zero banco, zero gasto.
import fs from 'node:fs'
import { createOfflineLoader } from './test-support/offline-ts-loader.mjs'

const MOD_CORTE = 'lib/cinematic/corteFraseVoz1012.ts'
const MOD_COMPOSE = 'lib/compose.ts'
const ROTA_COMPOSE = 'app/api/compose/route.ts'
const lf = (s) => s.replace(/\r\n/g, '\n')

// Texto de 80 palavras reproduzindo exatamente o filme acba18f5 (FILA-GEMINI-VIDEO.md:167, LISTA.md:91, NOTAS.md:131):
// 12 s (targetWordCount(12) = 37 palavras), fim inteiro em "…until 2028. ... The story continues. Follow for more.",
// e o slice cego em 37 palavras decepa literalmente em "He forfeited $189 million in unvested".
const ROTEIRO_ACBA18F5_80W = [
  'Nvidia CEO Jensen Huang is back on a $1 base salary today.',
  'Wall Street froze as the board revealed a sweeping new pay deal reshaping executive accountability at the chip giant.',
  'He forfeited $189 million in unvested stock awards and gave up every cash bonus until 2028.',
  'Meanwhile, Nvidia faces intense federal scrutiny over advanced AI chip exports to overseas buyers and tightening restrictions.',
  'Is this a bold reset or a much deeper crisis?',
  'The story continues.',
  'Follow for more.',
].join(' ')

// KINEO-CORTE-FRASE-VOZ-1012 v3 — contraprova da VOLTA de kineo 3d 10/12 23:29 (FILA-DO-GPT.md:1881): roteiro de 115 palavras aberto por oração
// subordinada e SEM nenhuma pontuação, LLM recusado, scaleVoiceoverScript(alvo 32, teto 37) devolvia as 115 e a 2ª passada do
// garantirTetoNoEscalador0912 também (lib/compose.ts:605: `cortado || 1ª frase || texto inteiro`).
const ROTEIRO_115_SUBORDINADA_SEM_PONTO = [
  'Although the old fishing boat had been taking on water for hours while the storm kept rolling in from the north and the radio stayed silent',
  'the captain refused to turn back toward the harbor because his younger brother was still somewhere out there in the dark waves',
  'clinging to a broken mast that the coast guard had stopped searching for after midnight when the wind grew too strong for their helicopters',
  'so he tied a lantern to the bow and kept rowing through the freezing spray shouting his brother name into the storm until his voice was gone',
  'and just before dawn a small light blinked back at him from the black rocks below',
].join(' ')
// A recusa do modelo como ela chega (texto, não exceção) — KINEO-RECUSA-IA-2011.
const RECUSA_DO_LLM = "I'm sorry, but I can't assist with that request."
let MODO_LLM = 'erro' // 'erro' = a chamada lança (timeout); 'recusa' = o GPT responde com a recusa; 'longo' = responde, mas acima do teto (v4)
// v4 [VOLTA kineo 3d 11/12 06:30]: o GPT respondeu com SUCESSO e 48 palavras para alvo 32 e teto 37; a 2ª passada pediu de novo e veio 48.
const RESPOSTA_LONGA_48 = 'The storm hit the harbor just after midnight. The old captain refused to leave his boat. Waves crashed over the deck while the crew begged him to come ashore. He tied himself to the mast and waited. By dawn the sea was calm and the boat still floated.'

const carrega = (trocas = {}) => {
  const ld = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    mocks: {
      '@/lib/openai': {
        openai: {
          chat: {
            completions: {
              create: async () => {
                if (MODO_LLM === 'recusa') return { choices: [{ message: { content: RECUSA_DO_LLM } }] }
                if (MODO_LLM === 'longo') return { choices: [{ message: { content: RESPOSTA_LONGA_48 } }] }
                throw new Error('simulated OpenAI timeout')
              },
            },
          },
        },
        buildCaptionSegments: () => [],
        pickHighlightWord: () => -1,
        OPENAI_TTS_TIMEOUT_MS: 30000,
        OPENAI_WHISPER_TIMEOUT_MS: 30000,
      },
    },
    source: (rel, text) => (trocas[rel] ? trocas[rel](lf(text)) : text),
  })
  return {
    C: ld('@/' + MOD_CORTE),
    COMP: ld('@/' + MOD_COMPOSE),
    TL: ld('@/lib/textLanguage.ts'),
    IA: ld('@/lib/internalAccounts.ts'),
    RB: ld('@/lib/cinematic/reguaMultiBloco0912.ts'), // KINEO-CORTE-FRASE-VOZ-1012 v3 — a 2ª passada real da rota (garantirTetoNoEscalador0912)
  }
}

async function checagens({ C, COMP, TL, IA, RB }, rotaSrc) {
  const f = []
  let okCount = 0
  const ok = (c, m) => {
    if (c) okCount++
    else f.push(m)
  }

  // 1. Chave nasce em 'internal' e isola cliente externo
  ok(C.CORTE_FRASE_VOZ_1012 === 'public', `CF-1 a chave vale para o cliente: 'public' (veio ${C.CORTE_FRASE_VOZ_1012})`) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ok(COMP.CORTE_FRASE_VOZ_1012 === 'public', 'CF-1 lib/compose.ts deveria reexportar CORTE_FRASE_VOZ_1012 em public')
  ok(C.corteFraseVozLigado1012('internal', true) === true, 'CF-1 internal + casa deveria ligar')
  ok(C.corteFraseVozLigado1012('internal', false) === false, 'CF-1 internal + externo não pode ligar')
  ok(C.corteFraseVozLigado1012('off', true) === false, 'CF-1 off + casa não pode ligar')
  ok(C.corteFraseVozLigado1012('public', false) === true, 'CF-1 public + externo deveria ligar')

  // 2. Caso real acba18f5 (80 palavras, alvo 12 s = 37 palavras -> fallback body-only em lib/compose.ts:557-558)
  const n80 = TL.narrationWordCount(ROTEIRO_ACBA18F5_80W)
  const alvo12s = COMP.targetWordCount(12)
  ok(n80 === 80, `CF-2 fixture acba18f5 deveria ter exatamente 80 palavras (tem ${n80})`)
  ok(alvo12s === 37, `CF-2 alvo 12 s deveria ser 37 palavras (veio ${alvo12s})`)

  const extAcba = await COMP.scaleVoiceoverScript(ROTEIRO_ACBA18F5_80W, alvo12s)
  const offAcba = await COMP.scaleVoiceoverScript(ROTEIRO_ACBA18F5_80W, alvo12s, { contaDaCasa: true, modoCorteFrase: 'off' })
  const casaAcba = await COMP.scaleVoiceoverScript(ROTEIRO_ACBA18F5_80W, alvo12s, { contaDaCasa: true })
  const pubAcba = await COMP.scaleVoiceoverScript(ROTEIRO_ACBA18F5_80W, alvo12s, { contaDaCasa: false, modoCorteFrase: 'public' })

  ok(extAcba === casaAcba, 'CF-2 cliente externo (chave public) = a casa: o corte de frase chega ao cliente') // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ok(offAcba.endsWith('He forfeited $189 million in unvested'), `CF-2 controle off deveria reproduzir o corte exato de acba18f5 (saiu: ${offAcba})`)
  ok(casaAcba.endsWith('accountability at the chip giant.'), `CF-2 casa deveria cortar na última frase inteira antes de 37 palavras (saiu: ${casaAcba})`)
  ok(!casaAcba.includes('He forfeited $189 million in unvested'), 'CF-2 casa ainda decepou no meio da frase')
  ok(TL.narrationWordCount(casaAcba) <= alvo12s, `CF-2 casa passou de ${alvo12s} palavras (${TL.narrationWordCount(casaAcba)})`)
  ok(pubAcba === casaAcba, 'CF-2 public divergiu de internal+casa')

  // 3. Fallback inteiro em lib/compose.ts:597 (sem conseguir isolar hook curto: 1ª frase > targetWords ou sem ponto)
  const fraseLongaComVirgula =
    'Nvidia CEO Jensen Huang stepped back on a $1 salary, forfeiting $189 million in unvested stock awards — while facing U.S. chip export scrutiny across every major overseas market today.'
  const extInteiro = await COMP.scaleVoiceoverScript(fraseLongaComVirgula, 16, { modoCorteFrase: 'off', modoRecusa: 'off' }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 — o controle cego agora é o 'off' explícito
  const extPadrao1112 = await COMP.scaleVoiceoverScript(fraseLongaComVirgula, 16)
  const casaInteiro = await COMP.scaleVoiceoverScript(fraseLongaComVirgula, 16, { contaDaCasa: true })
  ok(!extInteiro.endsWith('.'), `CF-3 controle cego (597) deveria cortar sem ponto (saiu: ${extInteiro})`)
  ok(extPadrao1112 === casaInteiro, 'CF-3 cliente externo (chave public) = a casa no fallback 597') // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ok(
    casaInteiro === 'Nvidia CEO Jensen Huang stepped back on a $1 salary.' && TL.narrationWordCount(casaInteiro) <= 16,
    `CF-3 fallback 597 deveria cortar na última vírgula e fechar com ponto (saiu: ${casaInteiro})`,
  )

  // Travessão quando não há frase inteira nem vírgula posterior dentro do limite
  const fraseTravessao =
    'Wall Street froze instantly — investors scrambled for answers as the sudden pay overhaul shook markets worldwide.'
  const resTravessao = await COMP.scaleVoiceoverScript(fraseTravessao, 8, { contaDaCasa: true })
  ok(resTravessao === 'Wall Street froze instantly.', `CF-3 corte no travessão deveria fechar com ponto (saiu: ${resTravessao})`)

  // Múltiplas frases no fallback 597 (sem ponto na 1ª frase curta -> texto inteiro com 2 frases no limite via helper direto)
  const duasFrases = 'Nvidia shocked Wall Street today. The board cut executive bonuses until 2028. Investors reacted fast to the sudden shift across Asia and Europe.'
  ok(
    C.cortarVozEmFraseInteira1012(duasFrases, 16) === 'Nvidia shocked Wall Street today. The board cut executive bonuses until 2028.',
    `CF-3 duas frases inteiras no limite falhou: ${C.cortarVozEmFraseInteira1012(duasFrases, 16)}`,
  )

  // 4. Nunca terminar em preposição, artigo, número solto ou "$" (sem frase nem vírgula dentro do limite)
  const casosCauda = [
    ['termina em preposição in', 'He forfeited massive executive equity in unvested stock awards worldwide', 6, 'He forfeited massive executive equity.'],
    ['termina em artigo the', 'Wall Street watched the sweeping pay restructuring across the global market', 4, 'Wall Street watched.'],
    ['termina em número solto / $189', 'He forfeited $189 million in unvested stock awards worldwide', 3, 'He forfeited.'],
    ['termina em $ solto', 'Nvidia paid $ 1 base salary to its chief executive today', 3, 'Nvidia paid.'],
    ['termina em número solto 2028', 'Bonuses remain paused until 2028 under the new executive contract', 5, 'Bonuses remain paused.'],
    ['português: termina em preposição + artigo (para o)', 'O executivo abriu mão do bônus para o novo plano anual da empresa', 8, 'O executivo abriu mão do bônus.'],
  ]
  for (const [rotulo, txt, lim, esp] of casosCauda) {
    const got = C.cortarVozEmFraseInteira1012(txt, lim)
    ok(got === esp, `CF-4 ${rotulo}: esperado "${esp}", veio "${got}"`)
  }

  // Vírgula seguida de cauda proibida ("He forfeited $189, and then..." -> tira $189 e fecha com ponto)
  const virgulaComNumero = C.cortarVozEmFraseInteira1012('He forfeited $189, and gave up bonuses for the next five years', 4)
  ok(virgulaComNumero === 'He forfeited.', `CF-4 vírgula após $189 deveria limpar número solto: ${virgulaComNumero}`)

  // 5. Abreviação (U.S., Dr.) e decimal ($1.5) NÃO são tratados como fim de frase
  const comAbrev = 'The U.S. chip export rules tightened after $1.5 billion in orders vanished overnight across global markets.'
  const corteAbrev = C.cortarVozEmFraseInteira1012(comAbrev, 10)
  ok(corteAbrev !== 'The U.S.' && corteAbrev.endsWith('.') && !/\b(?:in|of|the|a|an|\$|1\.5)\.$/i.test(corteAbrev), `CF-5 quebrou em abreviação U.S.: ${corteAbrev}`)

  // 5b. Contraprovas exatas da VOLTA 19:01 de kineo 3d (FILA-DO-GPT.md:1035):
  // (1) Oração subordinada antes da vírgula NUNCA vira frase completa ("Although the water was rising.")
  const subVirgula = 'Although the water was rising, the captain kept rowing through the storm. Meanwhile, the coast guard watched from shore.'
  const sub7 = C.cortarVozEmFraseInteira1012(subVirgula, 7)
  ok(sub7 === '', `CF-5b oração subordinada de 7 palavras deveria devolver saída explícita "" (veio: "${sub7}")`)
  // Mas quando há segunda pausa depois da oração principal dentro do teto, corta na pausa completa
  const subComPrincipal = 'Although the water was rising, the captain kept rowing, refusing to abandon the battered ship.'
  ok(
    C.cortarVozEmFraseInteira1012(subComPrincipal, 10) === 'Although the water was rising, the captain kept rowing.',
    `CF-5b subordinada + principal completa na 2ª vírgula falhou: "${C.cortarVozEmFraseInteira1012(subComPrincipal, 10)}"`,
  )
  // (2) Inversão restritiva sem vírgula + auxiliar solto ("Only after the gate slammed shut did...") NUNCA vira "…shut did."
  const inversaoDid = 'Only after the gate slammed shut did the travelers realize the truth. Outside, rain drenched the courtyard.'
  const inv7 = C.cortarVozEmFraseInteira1012(inversaoDid, 7)
  ok(inv7 === '', `CF-5b inversão + auxiliar solto "did" em 7 palavras deveria devolver "" (veio: "${inv7}")`)
  // (3) Auxiliar solto em oração principal comum (sem subordinada): recua o auxiliar/conjunção e fecha limpo
  const auxPrincipal = 'The travelers waited and did not leave before dawn broke over the mountains.'
  ok(
    C.cortarVozEmFraseInteira1012(auxPrincipal, 5) === 'The travelers waited.',
    `CF-5b auxiliar solto "did" em oração principal deveria recuar para "The travelers waited." (veio: "${C.cortarVozEmFraseInteira1012(auxPrincipal, 5)}")`,
  )
  // (4) Adjunto preposicional inicial antes da vírgula ("In 1997, ...") não vira frase "In 1997."
  const adjuntoPrep = 'In 1997, Wall Street braced for shockwaves across every major Asian currency market.'
  ok(C.cortarVozEmFraseInteira1012(adjuntoPrep, 4) === '', `CF-5b adjunto preposicional "In 1997" não pode virar desfecho (veio: "${C.cortarVozEmFraseInteira1012(adjuntoPrep, 4)}")`)
  // (5) Saída explícita nos dois chamadores reais de lib/compose.ts quando nenhum trecho completo cabe no teto:
  //     - :557-558 (body-only) mantém hook completo sem anexar subordinada incompleta
  const hookMaisSub = 'The hull groaned in the dark. Although the water was rising, the captain kept rowing through the storm.'
  const resHookCasa = await COMP.scaleVoiceoverScript(hookMaisSub, 13, { contaDaCasa: true })
  ok(resHookCasa === 'The hull groaned in the dark.', `CF-5b body-only deveria manter só o hook completo quando body subordinado não cabe (veio: "${resHookCasa}")`)
  //     - :597 (whole-script) nunca decepa em "Although the water was rising." ou "…shut did." — v3 (VOLTA 23:29): e também nunca passa do
  //       teto. A "1ª frase completa" de antes tinha 13 e 12 palavras para um teto de 7 (o mesmo defeito das 115); agora sai a frase INTEIRA
  //       seguinte que cabe, do próprio texto.
  const resSubWhole = await COMP.scaleVoiceoverScript(subVirgula, 7, { contaDaCasa: true })
  ok(
    resSubWhole === 'Meanwhile, the coast guard watched from shore.' && TL.narrationWordCount(resSubWhole) <= 7,
    `CF-5b whole-script: nada do começo cabe inteiro em 7 → a frase inteira seguinte que cabe (veio: "${resSubWhole}")`,
  )
  const resInvWhole = await COMP.scaleVoiceoverScript(inversaoDid, 7, { contaDaCasa: true })
  ok(
    resInvWhole === 'Outside, rain drenched the courtyard.' && TL.narrationWordCount(resInvWhole) <= 7,
    `CF-5b whole-script inversão: a frase inteira seguinte que cabe em 7 (veio: "${resInvWhole}")`,
  )
  //     - paridade externa preservada nos dois casos
  const resSubExt = await COMP.scaleVoiceoverScript(subVirgula, 7, { modoCorteFrase: 'off', modoRecusa: 'off' }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ok(resSubExt === 'Although the water was rising, the captain', `CF-5b controle externo deveria manter slice cego (veio: "${resSubExt}")`)

  // 5c. v3 — CONTRAPROVA DA VOLTA 23:29 (kineo 3d): 115 palavras, subordinada sem pontuação, LLM recusado, alvo 32, teto 37.
  //     A saída da casa nunca passa do teto, começa pelo começo do texto (gancho e ordem das cenas), não inventa palavra e fecha limpo;
  //     o cliente e o 'off' seguem byte a byte o corte de antes.
  const n115 = TL.narrationWordCount(ROTEIRO_115_SUBORDINADA_SEM_PONTO)
  ok(n115 === 115 && !/[.,;:!?…—–]/.test(ROTEIRO_115_SUBORDINADA_SEM_PONTO), `CF-7 a contraprova tem 115 palavras e nenhuma pontuação (tem ${n115})`)
  const palavrasDe = (s) => s.toLowerCase().replace(/[.,]/g, '').split(/\s+/).filter(Boolean)
  const doTexto = (s) => palavrasDe(ROTEIRO_115_SUBORDINADA_SEM_PONTO).join(' ').startsWith(palavrasDe(s).join(' '))
  const caudaLimpa = (s) => /[.!?]$/.test(s) && !/\b(?:the|a|an|and|or|but|to|of|in|on|at|for|from|with|by|into|toward|was|were|had|did|is|his|her|their|that|which|while|when|because|so)\.$/i.test(s)
  for (const modo of ['erro', 'recusa']) {
    MODO_LLM = modo
    try {
      // 1ª passada da rota (:3027): scaleVoiceoverScript(texto, alvo, { teto, contaDaCasa })
      const casa1 = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37, contaDaCasa: true })
      const n1 = TL.narrationWordCount(casa1)
      ok(n1 >= 1 && n1 <= 32, `CF-7 [LLM ${modo}] casa, 1ª passada: ${n1} palavras (alvo 32, teto 37; antes 115)`)
      ok(doTexto(casa1) && caudaLimpa(casa1), `CF-7 [LLM ${modo}] casa: o começo do próprio texto, sem palavra inventada, fechado limpo ("${casa1}")`)
      ok(!/sorry|assist/i.test(casa1), `CF-7 [LLM ${modo}] casa: a recusa do GPT nunca vira narração`)
      const ganchoCurto = await COMP.scaleVoiceoverScript('A storm was coming to the quiet harbor town. ' + ROTEIRO_115_SUBORDINADA_SEM_PONTO + '.', 32, { teto: 37, contaDaCasa: true }) // v4: gancho + recusa caberia no limite
      ok(!/sorry|assist/i.test(ganchoCurto) && ganchoCurto.startsWith('A storm was coming to the quiet harbor town.'), `CF-7 [LLM ${modo}] casa, gancho curto + corpo: a recusa não entra nem quando caberia ("${ganchoCurto}")`)
      // 2ª passada real da rota (:3037–3053): garantirTetoNoEscalador0912 com o escalador da casa, partindo das 115 (o pior caso)
      const rede = await RB.garantirTetoNoEscalador0912({ texto: ROTEIRO_115_SUBORDINADA_SEM_PONTO, alvo: 32, teto: 37, contar: (t) => TL.narrationWordCount(t),
        escalar: (t, alvo, teto) => COMP.scaleVoiceoverScript(t, alvo, { teto, contaDaCasa: true }) })
      ok(rede.chamou && rede.depois <= 37 && TL.narrationWordCount(rede.texto) === rede.depois && !rede.erro, `CF-7 [LLM ${modo}] casa, 2ª passada do teto: ${rede.antes} → ${rede.depois} (teto 37)`)
      // paridade: cliente externo = 'off' byte a byte (o corte cego de antes, ou a mesma resposta do GPT)
      const ext = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37, modoCorteFrase: 'off', modoRecusa: 'off' }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 — o de antes = 'off' explícito
      const extPadrao = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37 }), casaPadrao = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37, contaDaCasa: true })
      ok(extPadrao === casaPadrao && !/sorry|assist/i.test(extPadrao), `CF-7 [LLM ${modo}] cliente externo (chave public) = a casa: corte limpo e a recusa nunca vira narração`)
      const off = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37, contaDaCasa: true, modoCorteFrase: 'off', modoRecusa: 'off' /* KINEO-RECUSA-NO-ESCALADOR-1112: off = o de antes */ })
      const antes = modo === 'erro' ? TL.joinNarrationTokens(TL.narrationTokens(ROTEIRO_115_SUBORDINADA_SEM_PONTO).slice(0, 32)) : RECUSA_DO_LLM
      ok(ext === off && ext === antes, `CF-7 [LLM ${modo}] cliente externo = off = o comportamento de antes, byte a byte`)
      const ext2 = await RB.garantirTetoNoEscalador0912({ texto: ROTEIRO_115_SUBORDINADA_SEM_PONTO, alvo: 32, teto: 37, contar: (t) => TL.narrationWordCount(t), escalar: (t, alvo, teto) => COMP.scaleVoiceoverScript(t, alvo, { teto, modoCorteFrase: 'off', modoRecusa: 'off' }) })
      const off2 = await RB.garantirTetoNoEscalador0912({ texto: ROTEIRO_115_SUBORDINADA_SEM_PONTO, alvo: 32, teto: 37, contar: (t) => TL.narrationWordCount(t), escalar: (t, alvo, teto) => COMP.scaleVoiceoverScript(t, alvo, { teto, contaDaCasa: true, modoCorteFrase: 'off', modoRecusa: 'off' /* KINEO-RECUSA-NO-ESCALADOR-1112: off = o de antes */ }) })
      ok(JSON.stringify(ext2) === JSON.stringify(off2), `CF-7 [LLM ${modo}] 2ª passada: cliente externo = off, byte a byte`)
      // uma frase só de 115 palavras com ponto final (a "1ª frase inteira" de antes = 115): também no teto
      const umaFrase = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO + '.', 32, { teto: 37, contaDaCasa: true })
      ok(TL.narrationWordCount(umaFrase) <= 32 && doTexto(umaFrase) && caudaLimpa(umaFrase), `CF-7 [LLM ${modo}] uma frase de 115 com ponto: ${TL.narrationWordCount(umaFrase)} palavras ("${umaFrase}")`)
      // gancho + corpo (:557) nunca passam do alvo: o piso de 8 palavras do corpo furava (12 + 8 = 20 para 16)
      const ganchoLongo = 'The radio crackled once and then the whole harbor went completely silent. Fishermen ran toward the dark pier. Nobody answered. The coast guard boat left the dock at midnight with four divers aboard.'
      const g = await COMP.scaleVoiceoverScript(ganchoLongo, 16, { contaDaCasa: true })
      ok(TL.narrationWordCount(g) <= 16 && g.startsWith('The radio crackled once and then the whole harbor went completely silent.') && !/sorry/i.test(g), `CF-7 [LLM ${modo}] gancho de 12 + corpo no alvo 16: ${TL.narrationWordCount(g)} palavras ("${g}")`)
      const gExt = await COMP.scaleVoiceoverScript(ganchoLongo, 16, { modoCorteFrase: 'off', modoRecusa: 'off' }), gOff = await COMP.scaleVoiceoverScript(ganchoLongo, 16, { contaDaCasa: true, modoCorteFrase: 'off', modoRecusa: 'off' /* KINEO-RECUSA-NO-ESCALADOR-1112: off = o de antes */ })
      ok(gExt === gOff, `CF-7 [LLM ${modo}] gancho: cliente externo = off, byte a byte`)
    } finally { MODO_LLM = 'erro' }
  }
  // 5d. v4 — VOLTA 06:30 (kineo 3d): o GPT RESPONDE com sucesso, mas 48 palavras (alvo 32, teto 37). A resposta aceita também fica no limite.
  MODO_LLM = 'longo'
  try {
    const n48 = TL.narrationWordCount(RESPOSTA_LONGA_48)
    ok(n48 === 48, `CF-8 a resposta simulada do GPT tem 48 palavras (tem ${n48})`)
    const doGpt = (s) => palavrasDe(RESPOSTA_LONGA_48).join(' ').startsWith(palavrasDe(s).join(' '))
    // roteiro inteiro (sem gancho isolável): a contraprova de 115 sem pontuação
    const w = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37, contaDaCasa: true })
    ok(TL.narrationWordCount(w) <= 37 && doGpt(w) && caudaLimpa(w), `CF-8 casa, roteiro inteiro: resposta de 48 → ${TL.narrationWordCount(w)} (teto 37), o começo da resposta, fecho limpo ("${w}")`)
    const rede = await RB.garantirTetoNoEscalador0912({ texto: RESPOSTA_LONGA_48, alvo: 32, teto: 37, contar: (x) => TL.narrationWordCount(x), escalar: (x, alvo, teto) => COMP.scaleVoiceoverScript(x, alvo, { teto, contaDaCasa: true }) })
    ok(rede.chamou && rede.depois <= 37 && !rede.erro, `CF-8 casa, 2ª passada real do teto partindo das 48: ${rede.antes} → ${rede.depois} (era 48 → 48)`)
    // gancho + corpo: o corpo devolvido é longo; o gancho fica e o total cabe
    const comGancho = 'A storm was coming to the quiet harbor town. ' + ROTEIRO_115_SUBORDINADA_SEM_PONTO + '.'
    const h = await COMP.scaleVoiceoverScript(comGancho, 32, { teto: 37, contaDaCasa: true })
    ok(TL.narrationWordCount(h) <= 37 && h.startsWith('A storm was coming to the quiet harbor town. The storm hit the harbor') && caudaLimpa(h), `CF-8 casa, gancho + corpo de 48: ${TL.narrationWordCount(h)} palavras, gancho intacto ("${h}")`)
    // sem teto: o limite é a faixa do atalho (+25 % do alvo)
    const s = await COMP.scaleVoiceoverScript(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 20, { contaDaCasa: true })
    ok(TL.narrationWordCount(s) <= 25 && doGpt(s), `CF-8 casa sem teto, alvo 20: ${TL.narrationWordCount(s)} palavras (limite 25)`)
    // cliente externo = off = a resposta do GPT como sempre, byte a byte
    for (const [nome, txt, alvo, o] of [['inteiro', ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32, { teto: 37 }], ['gancho', comGancho, 32, { teto: 37 }], ['sem teto', ROTEIRO_115_SUBORDINADA_SEM_PONTO, 20, {}]]) {
      const ext = await COMP.scaleVoiceoverScript(txt, alvo, { ...o, modoCorteFrase: 'off', modoRecusa: 'off' }), off = await COMP.scaleVoiceoverScript(txt, alvo, { ...o, contaDaCasa: true, modoCorteFrase: 'off' }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
      ok(ext === off && ext.includes(RESPOSTA_LONGA_48), `CF-8 cliente externo = off = a resposta inteira do GPT (${nome}), byte a byte`)
    }
  } finally { MODO_LLM = 'erro' }
  ok(C.frasesInteirasQueCabem1012('One two three four five six seven eight. Nine ten. Eleven twelve thirteen.', 5) === 'Nine ten. Eleven twelve thirteen.', 'CF-7 frasesInteirasQueCabem1012: a 1ª frase que cabe e as seguintes enquanto couberem')
  ok(C.frasesInteirasQueCabem1012('The U.S. team won the long final today. Fans cheered.', 3) === 'Fans cheered.', 'CF-7 frasesInteirasQueCabem1012: abreviação U.S. não quebra frase')
  ok(C.frasesInteirasQueCabem1012(ROTEIRO_115_SUBORDINADA_SEM_PONTO, 32) === '', 'CF-7 frasesInteirasQueCabem1012: sem frase inteira que caiba = ""')

  // 6. PROVA NO CHAMADOR REAL (app/api/compose/route.ts + contaDaCasaExata)
  const houseEmail = IA.INTERNAL_EXACT_EMAILS[0]
  const extEmail = 'external-customer@example.com'
  const viaCasa = await COMP.scaleVoiceoverScript(ROTEIRO_ACBA18F5_80W, alvo12s, { contaDaCasa: IA.contaDaCasaExata(houseEmail) })
  const viaExt = await COMP.scaleVoiceoverScript(ROTEIRO_ACBA18F5_80W, alvo12s, { contaDaCasa: IA.contaDaCasaExata(extEmail) })
  ok(viaCasa === casaAcba && viaExt === extAcba, 'CF-6 prova com contaDaCasaExata falhou')
  ok(rotaSrc.includes('const casaCorteFrase1012 = contaDaCasaExata(user.email)'), 'CF-6 compose/route.ts não calcula casaCorteFrase1012 com contaDaCasaExata')
  ok(
    rotaSrc.includes('scaledScript = await scaleVoiceoverScript(voiceoverScript, composeTargetWords, { ...(tetoMultiBloco0912 != null ? { teto: tetoMultiBloco0912 } : {}), contaDaCasa: true })'),
    'CF-6 compose/route.ts não repassa contaDaCasa: true para scaleVoiceoverScript (:3020)',
  )
  ok(
    rotaSrc.includes('...(casaCorteFrase1012 ? { escalar: (t: string, alvo: number, teto: number) => scaleVoiceoverScript(t, alvo, { teto, contaDaCasa: true }) } : {}),'),
    'CF-6 compose/route.ts não repassa contaDaCasa: true para garantirTetoNoEscalador0912 (:3034)',
  )

  // ── CF-9 KINEO-RECUSA-NO-ESCALADOR-1112 [CEO 11/12 09:45, item 6] — a recusa do GPT não vira a narração do CLIENTE ──
  // Ligada para o cliente ('public'), a recusa segue o caminho da falha do GPT de sempre daquele cliente (o mesmo do timeout), byte a byte;
  // a resposta que não é recusa fica byte a byte; na chave de nascença ('internal') o cliente segue o de hoje; a casa segue o corte.
  ok(C.RECUSA_NO_ESCALADOR_1112 === 'public', `CF-9 a chave da recusa vale para o cliente: 'public' (veio ${C.RECUSA_NO_ESCALADOR_1112})`) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ok(C.recusaNoEscaladorLigada1112('internal', true) && !C.recusaNoEscaladorLigada1112('internal', false) && C.recusaNoEscaladorLigada1112('public', false) && !C.recusaNoEscaladorLigada1112('off', true), 'CF-9 recusaNoEscaladorLigada1112: internal só na casa, public para todos, off ninguém')
  const GANCHO_E_CORPO_1112 = `A storm was coming to the quiet harbor town. ${ROTEIRO_115_SUBORDINADA_SEM_PONTO}`
  for (const [nome, roteiro, opcoes] of [
    ['roteiro inteiro com teto', ROTEIRO_115_SUBORDINADA_SEM_PONTO, { teto: 37 }],
    ['gancho + corpo com teto', GANCHO_E_CORPO_1112, { teto: 37 }],
    ['roteiro inteiro sem teto (generate-avatar, unlock)', ROTEIRO_115_SUBORDINADA_SEM_PONTO, {}],
    ['gancho + corpo sem teto', GANCHO_E_CORPO_1112, {}],
  ]) {
    try {
      MODO_LLM = 'erro'
      const falhaCliente = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes })
      MODO_LLM = 'recusa'
      const publico = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes, modoRecusa: 'public' })
      ok(publico === falhaCliente && !/sorry|assist/i.test(publico), `CF-9 [${nome}] cliente com a chave ligada: a recusa segue a falha do GPT (veio "${publico.slice(0, 80)}")`)
      const nascenca = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes })
      const desligada = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes, modoRecusa: 'off' })
      ok(nascenca === publico && !/sorry|assist/i.test(nascenca), `CF-9 [${nome}] cliente na chave padrão (public) = ligada: a recusa nunca vira narração`) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
      const casaSemCorte = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes, contaDaCasa: true, modoCorteFrase: 'off' })
      MODO_LLM = 'erro'
      const casaSemCorteFalha = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes, contaDaCasa: true, modoCorteFrase: 'off' })
      ok(casaSemCorte === casaSemCorteFalha && !/sorry|assist/i.test(casaSemCorte), `CF-9 [${nome}] casa com o corte desligado: a chave própria barra a recusa (veio "${casaSemCorte.slice(0, 80)}")`)
      MODO_LLM = 'longo'
      const pubLongo = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes, modoCorteFrase: 'off', modoRecusa: 'public' }) // KINEO-CONSERTO-LIGA-PARA-TODOS-1112 — isola a chave da recusa (o corte, agora public, cortaria as duas)
      const offLongo = await COMP.scaleVoiceoverScript(roteiro, 32, { ...opcoes, modoCorteFrase: 'off', modoRecusa: 'off' })
      ok(pubLongo === offLongo && pubLongo.includes(RESPOSTA_LONGA_48), `CF-9 [${nome}] resposta que não é recusa: ligada = desligada, byte a byte`)
    } finally { MODO_LLM = 'erro' }
  }
  {
    MODO_LLM = 'recusa'
    try {
      const rede = await RB.garantirTetoNoEscalador0912({ texto: ROTEIRO_115_SUBORDINADA_SEM_PONTO, alvo: 32, teto: 37, contar: (x) => TL.narrationWordCount(x), escalar: (x, alvo, teto) => COMP.scaleVoiceoverScript(x, alvo, { teto, modoRecusa: 'public' }) })
      ok(!/sorry|assist/i.test(rede.texto) && rede.depois <= 37, `CF-9 2ª passada do teto (cliente, ligada): a recusa não entra (${rede.antes} → ${rede.depois})`)
    } finally { MODO_LLM = 'erro' }
  }

  return { f, okCount }
}

const rotaBase = lf(fs.readFileSync(ROTA_COMPOSE, 'utf8'))
const base = await checagens(carrega(), rotaBase)
if (base.f.length) {
  console.error('FAIL\n' + base.f.join('\n'))
  process.exit(1)
}
console.log(`ok · ${base.okCount} checagens passam na ponta`)

const MUT_ARQ = [
  ['M1 a chave do corte volta a internal (o cliente perde o conserto)', MOD_CORTE, (s) => s.replace("export const CORTE_FRASE_VOZ_1012: ModoCorteFraseVoz1012 = 'public'", "export const CORTE_FRASE_VOZ_1012: ModoCorteFraseVoz1012 = 'internal'")], // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ['M2 internal liga para cliente externo', MOD_CORTE, (s) => s.replace("modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo === 'public' || modo === 'internal'")],
  ['M3 volta ao slice cego em lib/compose.ts:557-558 (body-only fallback)', MOD_COMPOSE, (s) => s.replace(/if \(corteFraseAtivo1012\) \{\n        const bodyCortado = [^\n]*\n        return bodyCortado \? `\$\{hook\} \$\{bodyCortado\}`\.trim\(\) : hook\n      \}/, '')],
  ['M4 volta ao slice cego em lib/compose.ts:597 (whole-script fallback)', MOD_COMPOSE, (s) => s.replace(/    if \(corteFraseAtivo1012\) return cortarVozNoTeto1012\(cleanInput, targetWords\)[^\n]*\n/, '')],
  ['M5 pula corte na última frase inteira', MOD_CORTE, (s) => s.replace('if (melhorFrase) return melhorFrase', '')],
  ['M6 pula corte na última vírgula/travessão', MOD_CORTE, (s) => s.replace('if (melhorClausula) return melhorClausula', '')],
  ['M7 não fecha com ponto ao cortar na vírgula/travessão', MOD_CORTE, (s) => s.replace("return /[.!?…][\"'”’)\\]]?$/u.test(s) ? s : `${s}.`", 'return s')],
  ['M8 aceita terminar em preposição/artigo', MOD_CORTE, (s) => s.replace('return PALAVRA_SOLTA_FIM_1012.has(limpo.toLowerCase())', 'return false')],
  ['M9 aceita terminar em número solto ou "$"', MOD_CORTE, (s) => s.replace('if (/[$€£¥₹]/.test(limpo)) return true\n  if (MOEDA_OU_NUMERO_SOLTO_1012_RE.test(limpo)) return true', '')],
  ['M10 quebra em abreviação U.S. como fim de frase', MOD_CORTE, (s) => s.replaceAll('if (ABREV_FIM_1012_RE.test(semAspas)) continue', '')],
  ['M13 aceita oração subordinada antes da vírgula como desfecho (Although the water was rising.)', MOD_CORTE, (s) => s.replace('function clausulaPausaIncompleta1012(trecho: string): boolean {', 'function clausulaPausaIncompleta1012(trecho: string): boolean { return false;')],
  ['M14 corta no meio de inversão/subordinada sem pausa (Only after the gate slammed shut did.)', MOD_CORTE, (s) => s.replace("if (comecaComSubordinadaOuInversao1012(recorte) || ADJUNTO_PREP_INICIO_1012_RE.test(recorte)) return ''", '')],
  ['M15 aceita auxiliar solto "did" no fim da frase', MOD_CORTE, (s) => s.replace("'do', 'does', 'did', 'have', 'has', 'had',", "'do', 'does', 'have', 'has', 'had',")],
  ['M16 fallback 597 volta a `cortado || 1ª frase || texto inteiro` (a VOLTA 23:29: 115 palavras)', MOD_COMPOSE, (s) => s.replace('if (corteFraseAtivo1012) return cortarVozNoTeto1012(cleanInput, targetWords)', 'if (corteFraseAtivo1012) { const cortado = cortarVozEmFraseInteira1012(cleanInput, targetWords); return cortado || primeiraFraseInteira1012(cleanInput) || cleanInput }')],
  ['M17 cortarVozNoTeto1012 sem as frases inteiras seguintes', MOD_CORTE, (s) => s.replace('  if (cabe(seguintes)) return seguintes\n', '')],
  ['M18 cortarVozNoTeto1012 devolve o texto inteiro quando nada completo cabe', MOD_CORTE, (s) => s.replace('const tokens = narrationTokens(limpo).slice(0, teto)', 'const tokens = narrationTokens(limpo)')],
  ['M19 cortarVozNoTeto1012 sem limpar a cauda (volta ao corte cego no teto)', MOD_CORTE, (s) => s.replace('  if (cabe(comeco)) return comeco\n', '')],
  ['M20 a recusa do GPT vira narração da casa (texto inteiro)', MOD_COMPOSE, (s) => s.replace('if (scaled && !(recusaBarrada1112 && looksLikeModelRefusal(scaled))) return noLimite1012(scaled)', 'if (scaled) return noLimite1012(scaled)') /* v4: reancorado só no texto */],
  ['M21 a recusa do GPT vira narração da casa (corpo)', MOD_COMPOSE, (s) => s.replace('if (scaledBody && !(recusaBarrada1112 && looksLikeModelRefusal(scaledBody))) return', 'if (scaledBody) return')],
  ['M22 o corpo volta ao piso de 8 palavras (gancho + corpo passa do alvo)', MOD_COMPOSE, (s) => s.replace('cortarVozEmFraseInteira1012(body, targetWords - hookWords) || frasesInteirasQueCabem1012(body, targetWords - hookWords)', 'cortarVozEmFraseInteira1012(body, bodyTargetWords) || frasesInteirasQueCabem1012(body, bodyTargetWords)')],
  ['M23 o corpo aceita fragmento do começo (Although the water was rising.)', MOD_COMPOSE, (s) => s.replace('|| frasesInteirasQueCabem1012(body, targetWords - hookWords)', '|| cortarVozNoTeto1012(body, targetWords - hookWords)')],
  ['M24 frasesInteirasQueCabem1012 quebra em abreviação', MOD_CORTE, (s) => s.replace('      if (ABREV_FIM_1012_RE.test(semAspas)) continue\n      const depois = limpo.slice(fimIdx).trimStart()\n      if (INICIAL_FIM_1012_RE.test(semAspas) && /^[A-Z]/.test(depois)) continue\n    }\n    const frase', '    }\n    const frase')],
  ['M25 v4: gancho + corpo aceito sem limite (48 passa)', MOD_COMPOSE, (s) => s.replace('return noLimite1012(`${hook} ${scaledBody}`.trim())', 'return (`${hook} ${scaledBody}`.trim())')],
  ['M26 v4: roteiro inteiro aceito sem limite (48 passa)', MOD_COMPOSE, (s) => s.replace('return noLimite1012(scaled)', 'return (scaled)')],
  ['M27 v4: limite ignora o teto (só +25 % do alvo)', MOD_COMPOSE, (s) => s.replace('const limite1012 = teto != null ? Math.min(hi, teto) : hi', 'const limite1012 = hi')],
  ['M29 recusa: a chave própria não barra nada (só o corte barra)', MOD_COMPOSE, (s) => s.replace('const recusaBarrada1112 = corteFraseAtivo1012 || recusaNoEscaladorLigada1112(', 'const recusaBarrada1112 = corteFraseAtivo1012 || false && recusaNoEscaladorLigada1112(')],
  ['M30 recusa: a chave volta a internal (o cliente perde a guarda)', MOD_CORTE, (s) => s.replace("export const RECUSA_NO_ESCALADOR_1112: ModoRecusaNoEscalador1112 = 'public'", "export const RECUSA_NO_ESCALADOR_1112: ModoRecusaNoEscalador1112 = 'internal'")], // KINEO-CONSERTO-LIGA-PARA-TODOS-1112
  ['M31 recusa: a chave barra também resposta que não é recusa', MOD_COMPOSE, (s) => s.replace('if (scaled && !(recusaBarrada1112 && looksLikeModelRefusal(scaled))) return', 'if (scaled && !recusaBarrada1112) return')],
  ['M32 recusa: internal liga para todos', MOD_CORTE, (s) => s.replace("modo === 'public' || (modo === 'internal' && contaDaCasa === true)\n\n", "modo === 'public' || modo === 'internal'\n\n").replace("  modo === 'public' || (modo === 'internal' && contaDaCasa === true)\n", "  modo === 'public' || modo === 'internal'\n")],
  ['M28 v4: o limite vale também para o cliente', MOD_COMPOSE, (s) => s.replace('(corteFraseAtivo1012 && narrationTokens(t).length > limite1012 ?', '(narrationTokens(t).length > limite1012 ?')],
]

let vivos = 0
for (const [nome, arq, troca] of MUT_ARQ) {
  const src = lf(fs.readFileSync(arq, 'utf8'))
  if (troca(src) === src) {
    console.error('MUTANTE NÃO APLICOU: ' + nome)
    vivos++
    continue
  }
  const r = await checagens(carrega({ [arq]: troca }), rotaBase)
  if (!r.f.length) {
    console.error('MUTANTE VIVO: ' + nome)
    vivos++
  } else {
    console.log('morto · ' + nome)
  }
}

const MUT_ROTA = [
  ['M11 compose/route.ts deixa de passar contaDaCasa em scaleVoiceoverScript (:3020)', (r) => r.replace('scaledScript = await scaleVoiceoverScript(voiceoverScript, composeTargetWords, { ...(tetoMultiBloco0912 != null ? { teto: tetoMultiBloco0912 } : {}), contaDaCasa: true })', 'scaledScript = await scaleVoiceoverScript(voiceoverScript, composeTargetWords)')],
  ['M12 compose/route.ts deixa de passar contaDaCasa em garantirTetoNoEscalador0912 (:3034)', (r) => r.replace('...(casaCorteFrase1012 ? { escalar: (t: string, alvo: number, teto: number) => scaleVoiceoverScript(t, alvo, { teto, contaDaCasa: true }) } : {}),', '')],
]
for (const [nome, troca] of MUT_ROTA) {
  const m = troca(rotaBase)
  if (m === rotaBase) {
    console.error('MUTANTE NÃO APLICOU: ' + nome)
    vivos++
    continue
  }
  const r = await checagens(carrega(), m)
  if (!r.f.length) {
    console.error('MUTANTE VIVO: ' + nome)
    vivos++
  } else {
    console.log('morto · ' + nome)
  }
}

if (vivos) {
  console.error(`FAIL · ${vivos} mutante(s) vivo(s)`)
  process.exit(1)
}
const totalMut = MUT_ARQ.length + MUT_ROTA.length
console.log(`PASS · ${base.okCount} ok · ${totalMut}/${totalMut} mutantes mortos`)
process.exit(0)
