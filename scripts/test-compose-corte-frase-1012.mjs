// KINEO-CORTE-FRASE-VOZ-1012 [CEO 10/12 17:50 · filme acba18f5 nota 5,5] — guardião + mutantes + prova no chamador real.
// Verifica o corte de voz na última frase inteira em lib/compose.ts:557-558 e :597 (fallback do scaleVoiceoverScript),
// atrás de CORTE_FRASE_VOZ_1012 = 'internal': cliente externo e 'off' = slice cego byte a byte;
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

const carrega = (trocas = {}) => {
  const ld = createOfflineLoader({
    evaluationTimeoutMs: 120000,
    mocks: {
      '@/lib/openai': {
        openai: {
          chat: {
            completions: {
              create: async () => {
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
  }
}

async function checagens({ C, COMP, TL, IA }, rotaSrc) {
  const f = []
  let okCount = 0
  const ok = (c, m) => {
    if (c) okCount++
    else f.push(m)
  }

  // 1. Chave nasce em 'internal' e isola cliente externo
  ok(C.CORTE_FRASE_VOZ_1012 === 'internal', `CF-1 chave deveria nascer 'internal' (veio ${C.CORTE_FRASE_VOZ_1012})`)
  ok(COMP.CORTE_FRASE_VOZ_1012 === 'internal', 'CF-1 lib/compose.ts deveria reexportar CORTE_FRASE_VOZ_1012')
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

  ok(extAcba === offAcba, 'CF-2 cliente externo diferiu byte a byte de off')
  ok(extAcba.endsWith('He forfeited $189 million in unvested'), `CF-2 controle cego deveria reproduzir o corte exato de acba18f5 (saiu: ${extAcba})`)
  ok(casaAcba.endsWith('accountability at the chip giant.'), `CF-2 casa deveria cortar na última frase inteira antes de 37 palavras (saiu: ${casaAcba})`)
  ok(!casaAcba.includes('He forfeited $189 million in unvested'), 'CF-2 casa ainda decepou no meio da frase')
  ok(TL.narrationWordCount(casaAcba) <= alvo12s, `CF-2 casa passou de ${alvo12s} palavras (${TL.narrationWordCount(casaAcba)})`)
  ok(pubAcba === casaAcba, 'CF-2 public divergiu de internal+casa')

  // 3. Fallback inteiro em lib/compose.ts:597 (sem conseguir isolar hook curto: 1ª frase > targetWords ou sem ponto)
  const fraseLongaComVirgula =
    'Nvidia CEO Jensen Huang stepped back on a $1 salary, forfeiting $189 million in unvested stock awards — while facing U.S. chip export scrutiny across every major overseas market today.'
  const extInteiro = await COMP.scaleVoiceoverScript(fraseLongaComVirgula, 16)
  const casaInteiro = await COMP.scaleVoiceoverScript(fraseLongaComVirgula, 16, { contaDaCasa: true })
  ok(!extInteiro.endsWith('.'), `CF-3 controle cego (597) deveria cortar sem ponto (saiu: ${extInteiro})`)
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
  //     - :597 (whole-script) mantém a 1ª frase completa em vez de decepar em "Although the water was rising." ou "…shut did."
  const resSubWhole = await COMP.scaleVoiceoverScript(subVirgula, 7, { contaDaCasa: true })
  ok(
    resSubWhole === 'Although the water was rising, the captain kept rowing through the storm.',
    `CF-5b whole-script deveria usar saída explícita da 1ª frase completa (veio: "${resSubWhole}")`,
  )
  const resInvWhole = await COMP.scaleVoiceoverScript(inversaoDid, 7, { contaDaCasa: true })
  ok(
    resInvWhole === 'Only after the gate slammed shut did the travelers realize the truth.',
    `CF-5b whole-script inversão deveria usar saída explícita da 1ª frase completa (veio: "${resInvWhole}")`,
  )
  //     - paridade externa preservada nos dois casos
  const resSubExt = await COMP.scaleVoiceoverScript(subVirgula, 7)
  ok(resSubExt === 'Although the water was rising, the captain', `CF-5b controle externo deveria manter slice cego (veio: "${resSubExt}")`)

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
  ['M1 chave nasce public em vez de internal', MOD_CORTE, (s) => s.replace("export const CORTE_FRASE_VOZ_1012: ModoCorteFraseVoz1012 = 'internal'", "export const CORTE_FRASE_VOZ_1012: ModoCorteFraseVoz1012 = 'public'")],
  ['M2 internal liga para cliente externo', MOD_CORTE, (s) => s.replace("modo === 'public' || (modo === 'internal' && contaDaCasa === true)", "modo === 'public' || modo === 'internal'")],
  ['M3 volta ao slice cego em lib/compose.ts:557-558 (body-only fallback)', MOD_COMPOSE, (s) => s.replace('if (corteFraseAtivo1012) {\n        const bodyCortado = cortarVozEmFraseInteira1012(body, bodyTargetWords)\n        return bodyCortado ? `${hook} ${bodyCortado}`.trim() : hook\n      }', '')],
  ['M4 volta ao slice cego em lib/compose.ts:597 (whole-script fallback)', MOD_COMPOSE, (s) => s.replace('if (corteFraseAtivo1012) { const cortado = cortarVozEmFraseInteira1012(cleanInput, targetWords); return cortado || primeiraFraseInteira1012(cleanInput) || cleanInput }', '')],
  ['M5 pula corte na última frase inteira', MOD_CORTE, (s) => s.replace('if (melhorFrase) return melhorFrase', '')],
  ['M6 pula corte na última vírgula/travessão', MOD_CORTE, (s) => s.replace('if (melhorClausula) return melhorClausula', '')],
  ['M7 não fecha com ponto ao cortar na vírgula/travessão', MOD_CORTE, (s) => s.replace("return /[.!?…][\"'”’)\\]]?$/u.test(s) ? s : `${s}.`", 'return s')],
  ['M8 aceita terminar em preposição/artigo', MOD_CORTE, (s) => s.replace('return PALAVRA_SOLTA_FIM_1012.has(limpo.toLowerCase())', 'return false')],
  ['M9 aceita terminar em número solto ou "$"', MOD_CORTE, (s) => s.replace('if (/[$€£¥₹]/.test(limpo)) return true\n  if (MOEDA_OU_NUMERO_SOLTO_1012_RE.test(limpo)) return true', '')],
  ['M10 quebra em abreviação U.S. como fim de frase', MOD_CORTE, (s) => s.replaceAll('if (ABREV_FIM_1012_RE.test(semAspas)) continue', '')],
  ['M13 aceita oração subordinada antes da vírgula como desfecho (Although the water was rising.)', MOD_CORTE, (s) => s.replace('function clausulaPausaIncompleta1012(trecho: string): boolean {', 'function clausulaPausaIncompleta1012(trecho: string): boolean { return false;')],
  ['M14 corta no meio de inversão/subordinada sem pausa (Only after the gate slammed shut did.)', MOD_CORTE, (s) => s.replace("if (comecaComSubordinadaOuInversao1012(recorte) || ADJUNTO_PREP_INICIO_1012_RE.test(recorte)) return ''", '')],
  ['M15 aceita auxiliar solto "did" no fim da frase', MOD_CORTE, (s) => s.replace("'do', 'does', 'did', 'have', 'has', 'had',", "'do', 'does', 'have', 'has', 'had',")],
  ['M16 remove saída explícita primeiraFraseInteira1012 em lib/compose.ts:597', MOD_COMPOSE, (s) => s.replace('return cortado || primeiraFraseInteira1012(cleanInput) || cleanInput', 'return cortado')],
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
