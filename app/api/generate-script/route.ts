import { casalLigado0101 } from '@/lib/cinematic/estiloNoTexto0101'
import { decidirRomanceAdulto } from '@/lib/cinematic/romanceGuard'
import { iniciarEstilo0101, permitido0101, leiturasInternas0101 } from '@/lib/cinematic/estiloNoTextoServer0101'
import { emPe0101 } from '@/lib/emPe0101'
import { falaLiteral0201 } from '@/lib/historia3112'
import { admitePedidoLongo0201, regraMenorPedido0201 } from '@/lib/historia3112'
import { iniciarPedidoLongo0201 } from '@/lib/pedidoLongo0201'
import { admiteVisual0101, disputar3112, entraHistoria3112, faixaHistoria3112, marcarCenas3112, pisoPorLetras, permiteMarcaCrua0201, violenciaNaSaida0201 } from '@/lib/historia3112'
import { pedidoVisual0101 } from '@/lib/pedidoVisual0101'
import { lerMenor3112 } from '@/lib/safety/resgate3112'
import { recusaAtiva3112, origem3112, WRITER_MESSAGE_3112 } from '@/lib/safety/recusa3112'
import { podeResgatar3112, prazoDoSol3112, recusou3112, resgatar3112, semLeitura3112 } from '@/lib/safety/resgate3112'
import { isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { ROTEIRO_COM_CENA_3012, ordenarCenas3012, cenaInteira3012, corrigirCenas3012, GUARDAR_CENAS_3012, preservarCenas3012, problemasDeCena3012, REGRA_DA_CENA_3012 } from '@/lib/roteiroComCena3012'
import { accountSuspended, suspendedError } from '@/lib/safety/accountSuspension'
import { separarPostagem3012, partesInteiras3012, pedidoDeImagens3012, juntarImagens3012 } from '@/lib/create/palavrasDaPessoa3012'
import { guardaDaFala3012 } from '@/lib/create/guardaDaFala3012'
import { reguaDoServidorNaTela, type ContadorMotor } from '@/lib/contadorVoz'
import { narrationWordCount } from '@/lib/textLanguage' // KINEO-IDIOMAS-FORMATOS-2410
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { MIN_COVERAGE, WORDS_PER_SECOND } from '@/lib/narrationFit'
import { minCoverageFor } from '@/lib/narrationFit' // KINEO-K4-NARRACAO-CABE-0111 — a cobertura do portão de 15 s na faixa do Kling 4 grátis
// KINEO-REGUA-DO-ESCRITOR-2026-09-17 — o escritor dimensiona na régua do motor que VAI falar (a mesma do portão).
import { expansionRequest, fitStats, withinWriterBudget } from '@/lib/scriptAutofit3012'
import { minWordsFor, maxWordsFor, writerRateFor } from '@/lib/scriptWriterRate'
import { openai as openaiDoSite, OPENAI_SCRIPT_TIMEOUT_MS } from '@/lib/openai'
import { candidatoDeJaneiro2512, escritorDeJaneiro2512 } from '@/lib/escritorDeJaneiro2512' // ESCRITOR-DE-JANEIRO-2512
import { escritorDoFilme2512, grupoDoEscritor2512, falasRotuladas2512, valeLongo2512, PrazoDoEscritor2512 } from '@/lib/escritorDoFilme2512' // KINEO-ESCRITOR-DO-FILME-2512
import { openaiDireto2512 } from '@/lib/openaiDireto2512' // ESCRITOR-DE-JANEIRO-2512
import { characterVoiceAvailable, drawnFilm2412 } from '@/lib/cinematic/characterVoiceAvailable'
import { bichoFalaLigado2412, bichoNoFilme2412, doisComBicho2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-BICHO-FALA-2412
import { candidatoLeitor3012 } from '@/lib/cinematic/leitorDaDupla3012'
import { iniciarSoma3112, somarRoteiro as somarRoteiro3112 } from '@/lib/cinematic/conversaQueSoma3112'
import { leitorLigado3012 } from '@/lib/cinematic/modoLeitor3012'
import { pedeUmPersonagem2412, ideiaComDupla2812 } from '@/lib/cinematic/escritorDeDialogo2511' // KINEO-BICHO-FALA-2412
import { PLANO_DE_30S_2412 } from '@/lib/cinematic/escritorDeDialogo2511' // KINEO-FALA-LONGA-30-2412
import { falaLongaPedida2412 } from '@/lib/cinematic/falaLonga30_2412' // KINEO-FALA-LONGA-30-2412
import { selectedFilmLook } from '@/lib/cinematic/filmLook2511Server'
import { razaoDaTela2412 } from '@/lib/create/dialogoIndisponivel' // KINEO-DIALOGO-VIRA-FALA-2412
import { DIALOGO_CLASSIFICADO_EVENTO_2512 } from '@/lib/cinematic/quemFala2512' // KINEO-QUEM-FALA-2512
import { reguaDoDialogo2511, recusadosParaACasa2511, escreverDialogo2511, lerVoiceMode, prazoDoDialogo2511, DIALOGO_ESCRITO_EVENTO, ROTEIRO_ESCRITO_EVENTO } from '@/lib/cinematic/escritorDeDialogo2511' // KINEO-ESCRITOR-DE-DIALOGO-2511
import { writeServerEvent } from '@/lib/serverEvents'
import { frasesInteiras2712, encurtadorNovo2612, encurtarParaCaber, encurtarSoApagando, palavrasPedidas, type Parada, type VersaoCurta } from '@/lib/create/encurtarParaCaber' // FALA-GRATIS-ANTES-2312
import { letrasDaFala2512 } from '@/lib/create/vozDeVerdade2512'
import { lerNarracao2812, planoNarracao2812 } from '@/lib/create/planoNarracao2812'
import { imagens2912 } from '@/lib/create/imagensNarracao2912'
import { semTempos2812 } from '@/lib/narracaoPronta2812'
import { narracaoAtiva2912 } from '@/lib/create/ritmoNarracao2912'
import { buildRefusalEvent } from '@/lib/stageRefusal'
import {
  looksOpenAiQuotaDead,
  looksOpenAiHanging,
  alertOpenAiExhausted,
  openAiAlertKind,
  ENGINE_CAPACITY_MESSAGE,
} from '@/lib/openaiAlert'
import { LANGUAGE_NAMES, narrationLanguage, type NarrationLanguage } from '@/lib/textLanguage' // KINEO-IDIOMAS-15-2026-09-17
// KINEO-RECUSA-ANTES-DE-COBRAR-2026-09-18 + KINEO-ROTEIRO-COLADO-NAO-ENGORDA-2026-09-18 (fundador: "Vai no 4 e no não engordar")
import { decideSexualContentRefusal, sexualContentRefusalMessage } from '@/lib/contentPolicy/sexualContent'
import { detectPastedScript, pastedScriptMinWords, PASTED_SCRIPT_RULE, PRODUCTION_BRIEF_RULE, semPreambuloDeChat } from '@/lib/pastedScript' // KINEO-BRIEF-NAO-E-FALA-3010: + regra do pedido de produção
import { SCENE_DESCRIPTION_RULE, temaDaDescricao, leuADescricaoEmVozAlta, notaDeDescricaoDeCena } from '@/lib/pastedScript' // KINEO-NARRADOR-DESCRICAO-0111 — descrição de imagem vira ideia + imagem, nunca a fala
// KINEO1-ROTEIRO-DA-COTA-2026-09-18 — a cota de duração do filme grátis, lida pelo predicado do cobrador.
import { getEffectiveEntitlement, TRIAL_ENTITLEMENT_COLUMNS } from '@/lib/reverseTrial'
import { looksLikeModelRefusal, MODEL_REFUSAL_MESSAGE } from '@/lib/modelRefusal' // KINEO1-JUIZ-HONESTO-2026-09-21
import { decidirNovaTentativaDoRoteiro, SCRIPT_DECLINED_RETRY_EVENT } from '@/lib/storyFromDirectives' // KINEO-PRIMEIRO-FILME-2026-10-13
import { moderateContent, MODERATION_TIMEOUT_MS } from '@/lib/safety/contentModeration' // KINEO-PRIMEIRO-FILME-2026-10-13
import { crowdedDialogue } from '@/lib/create/episodeDialogue3012'
import { cameraAmbiente3112 } from '@/lib/cinematic/cameraAmbiente3112'
import { conversaComMovimento3112, vertical3112 } from '@/lib/cinematic/conversaComMovimento3112'
import { resgateDaRecusa, instrucaoDoResgate, motorDoEscritor } from '@/lib/growth/motor15s' // KINEO-MOTOR-15S-1510 [TRAVA 8.2 — vai do fundador 15/10] — recusa sem diretiva ganha a nova tentativa; 15 s sem motor na régua do 15 s
import { moderationRefusalMessage } from '@/lib/safety/moderationPolicy' // KINEO-MOTOR-15S-1510 — a frase da moderação quando ela barra de verdade
import { reguaSemMotorLonga } from '@/lib/growth/reguaSemMotor' // KINEO-REGUA-35-60-90-1410 [TRAVA 8.2 — vai do fundador 14/10] — 35/60/90 s sem motor na régua da voz real (persona mais rápida × 0,95), não na histórica
import { moderateTopic } from '@/lib/safety/topicModeration' // KINEO-MODERACAO-1410 [TRAVA 8.2 — vai do fundador 14/10] — a régua completa do texto (violência gráfica, ódio, automutilação, instruções perigosas, deepfake sexual, menores)
// KINEO-ROTEIRO-CURTO-15S-2026-09-29 [TRAVA 8.2 — "vai" do 15 s] — o roteiro de ≤ 20 s nunca sai acima do teto que a guarda
// do filme curto da rota do cinematic aceita (lib/durationByEngine.ts), contado na MESMA régua dela (parseUserScript).
import { parseSpeed, parseUserScript } from '@/lib/scriptParser'
import { tetoDoEscritor3112, contarLetras3112, guardaFatos3112, mesmoPayoff3112 } from '@/lib/roteiroPorLetras3112'
import { newShortPlan, joinWriterBeats } from '@/lib/cinematic/shortScenePlan'
import { comTresPartes2512, tresPartesVale2512, melhorDosCandidatos2512, fimAberto2512, CANDIDATOS_2512, TRES_PARTES_2512_VERSAO } from '@/lib/roteiroTresPartes2512' // KINEO-TRES-PARTES-2512 · KINEO-MEIO-INTEIRO-2512
import { maxWordsForShortFilm, isSeedance15 } from '@/lib/durationByEngine'
import { isClassicShortEngine, maxWordsCurtoDoMotor, faixaAceitaNoFilmeCurtoDoMotor } from '@/lib/durationByEngine' // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 — o 15 s do Kling 2.5 e do Veo 3.1 nasce na régua do 15 s do Seedance
import { faixaAceitaNoFilmeCurto } from '@/lib/durationByEngine' // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29
import { isShortFilmTarget, keepShortFilmSections, fitShortFilmScript, shortFilmRetryInstruction, finishShortFilmScript, stripSocialCta, truncatedSentences } from '@/lib/shortFilmScript'
import { planoDePalavras, instrucaoDoPlano, pedidoDeTamanho, escolherVersao, tetoDeTokens, prazoDaNovaTentativa, planoValeNoFilme, ROTEIRO_NO_TAMANHO_VERSAO } from '@/lib/roteiroNoTamanho' // KINEO-ROTEIRO-NO-TAMANHO-0111 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — o piso vira orçamento por bloco; a 2ª tentativa leva a conta por bloco
import { faixaDoKling4ParaOPedido, instrucaoDoKling4NoEscritor, palavrasNoPortao } from '@/lib/kling4TrialScript' // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "2 c"] — o roteiro do filme grátis Kling 4 nasce para caber nos 15 s
import { coladoVaiNaFaixaDoKling4, instrucaoDoColadoNoKling4, pedidoDeAparaDoKling4, aparaDoKling4Serve } from '@/lib/kling4TrialScript' // KINEO-K4-FAIXA-TETO-0511 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — texto colado que o escritor condensa entra na faixa; acima do teto, uma apara
import { palavrasPorSecao, aparaGuardaARevelacao } from '@/lib/shortFilmScript' // KINEO-K4-FAIXA-TETO-0511 — a apara não pode perder seção · 0511B: nem a revelação
import { FALA_15S_GRATIS_0212, FALA_15S_GRATIS_EVENTO_0212, FALA_15S_CANDIDATOS_POR_CHAMADA, reescritaSeAplica0212, reescritaPodeSeAplicar0212, admissaoComPrazo0212, leitorasDaAdmissao0212, prazoDaReescrita0212, gravarComTeto0212, tetoDoEvento0212, limiteDoEscrito0212, aguardarComLimite0212, reescreverFala0212 } from '@/lib/cinematic/fala15sGratis0212' // KINEO-FALA-15S-GRATIS-0212 [dono 02/12] — roteiro nosso do grátis de 15 s acima do que cabe: reescrito inteiro, mais curto · volta 2: admissão real, revelação fiel, orçamento até o retorno · volta 3: a admissão da rota do filme e um prazo absoluto
import { resolveNarrationLanguage } from '@/lib/textLanguage' // VOZ-DE-VERDADE-2512
import { linguaDoEscritor2612 } from '@/lib/linguaNaDuvida2612' // KINEO-LINGUA-DA-IDEIA-2612
import { guardarMapa0201 } from '@/lib/mapaPrivado0201'
import { ROTEIRO_NOSSO_EVENTO_2212, impressaoDoRoteiro2212, provaDoRoteiro2212, roteiroEscritoPorNos2212 } from '@/lib/cinematic/falaLongaGratis2212' // KINEO-FALA-LONGA-GRATIS-2212
import { faixaDoKling4PagoParaOPedido } from '@/lib/kling4TrialScript' // KINEO-K4-PAGO-CABE-0211 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — e o do Kling 4 PAGO de 15 s também
import { faixaDaPortaParaOPedido0212 } from '@/lib/cinematic/escritor15sPorta0212' // KINEO-GEMINI-15S-PUBLICO-0212
import { FILME_15S_SEM_H3_0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-GEMINI-15S-PUBLICO-0212
import { contaDaCasaExata as contaDaCasaExata0212 } from '@/lib/internalAccounts' // KINEO-GEMINI-15S-PUBLICO-0212
import { separarTela2812 } from '@/lib/telaDoFim2812'
import { reguaDoMultiBloco0912, vaiEmBlocos0912, faixaDoRoteiroEmBlocos0912, imagemUtilDoMultiBloco0912 } from '@/lib/cinematic/reguaMultiBloco0912' // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912
import { condensarAoTetoNoEscritor0912, nomesENumerosNovos0912, type RelatoDoTetoNoEscritor0912 } from '@/lib/cinematic/reguaMultiBloco0912' // KINEO-ESCRITOR-TETO-BLOCOS-0912 — o teto conferido depois do GPT, com UMA condensação
import { resolverViaMultiBloco0612 } from '@/lib/cinematic/omniPagante35s0612' // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — a mesma porta do despacho em blocos
import { regraDaDataReal } from '@/lib/dataRealDoEscritor' // KINEO-ANO-INVENTADO-0211 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — a data real do pedido + a regra do ano: o escritor nunca inventa "2023"
import { pessoaInventadaNoRoteiro } from '@/lib/pessoaInventadaNoRoteiro' // KINEO-SEM-PERSONAGEM-INVENTADO-1111 — mede o personagem que o roteiro trouxe e o pedido não tem
import { finalFracoDoRoteiro, ultimaFraseDoRoteiro, problemaDoFinal, finalTemRespostaConcreta, fimSemResposta, orcamentoDoJuizDoFinal, cabeReescritaDoFinal, FINAL_RESPOSTA_VERSAO, type FinalFraco } from '@/lib/cinematic/finalResposta' // KINEO-FINAL-RESPOSTA-0111 — a última frase do PAYOFF é a revelação concreta do gancho (v5: detector estreito — pergunta/eco do HOOK — + juiz semântico curto que só cobra resposta de gancho que a deve; falha segura)
import { ESCRITOR_CONDENSA_EVENT, prazoDaTerceiraTentativa, temaCondensado, tentaCondensar } from '@/lib/escritorCondensa' // KINEO-ESCRITOR-CONDENSA-1311 — a 3ª tentativa "condensar" antes da recusa no filme curto

// KINEO-OPENAI-HANG-2026-08-05 — this route was the ONLY OpenAI-backed route in
// the whole app with no maxDuration, so it silently inherited Vercel's short
// default (15s). It does up to TWO sequential gpt-4o calls (the #383b quality
// guardrail regenerates once), which does not fit in 15s — and since #310
// AUTO-STRUCTURE every free-form prompt passes through here, this sat on the
// critical path of essentially every generation. When the budget blew, the
// lambda was killed mid-flight and the browser's fetch threw a bare TypeError
// (`generate_script_threw`, http_status null) — the exact signature logged for
// both users during the 05/08 15:36–15:56Z blackout.
// 60s matches its siblings (analyze-idea, generate). Both gpt-4o calls below
// are pinned to 35s with maxRetries 0 — 35 + 35 = 70 would overrun, but the
// second only runs when the first RETURNED (the #383b guardrail needs a script
// to critique), so a timeout on the first ends the request at 35s. What must
// never happen is a retry doubling either one; that is why maxRetries is 0.
export const maxDuration = 60

// generate-script — Push #316 (updated from #311/#310)
//
// Takes any free-form topic/idea and returns a fully structured viral script
// with HOOK / MICRO REWARD / ESCALATION / PAYOFF markers that
// parseViralScriptSections() in analyze-idea will detect, activating the
// fast-path so voiceovers are NEVER rewritten by GPT.
//
// Each section includes a [Pexels: search term] marker so generate-video-fast
// enters verbatim mode and fetches the exact footage for each beat.
// parseViralScriptSections() strips these markers from voiceovers so TTS
// never reads them aloud.
//
// The caller (GenerateClient) checks whether the user's raw prompt already
// contains markers before calling this route; if it does, this route is
// skipped and the original prompt is used as-is.
//
// Push #316 — added `language` param (en | pt | es). Voiceover sentences are
// generated in the chosen language; [Pexels: ...] cues and section headers
// stay in English so Pexels search and parseViralScriptSections() keep working.
//
// Narration Engine (Phase 1) — system prompt now includes CINEMATIC NARRATION
// RULES that instruct GPT to write scripts with natural dramatic punctuation
// ("...", em-dashes, sentence rhythm variation) so the AI voice sounds cinematic.

type Language = NarrationLanguage // KINEO-IDIOMAS-15: 16 códigos do catálogo único

// ═══ KINEO-351-DURACAO-E-CONTRATO-2026-08-26 ═══════════════════════════════
//
// O #350 mandou a pessoa de uma IDEIA curta para este escritor pelo CTA
// "Turn this idea into a full script" — e o CTA mandava só { topic, language }.
// Este arquivo, por sua vez, é calibrado em 60 SEGUNDOS e nada mais: o prompt
// pede "140-170 spoken words" e o guard de tamanho usa MIN_SCRIPT_WORDS fixo.
//
// Consequência que a auditoria pegou: escolher 90s devolvia roteiro curto e
// escolher 35s devolvia roteiro grande demais. O escritor não cumpria a
// duração que a pessoa escolheu — ou seja, o caminho novo do #350 levava a
// pessoa a um texto que o guard ia recusar de novo.
//
// A partir daqui o alvo é PARAMÉTRICO, derivado da régua canônica. Sem
// `targetSeconds` no corpo, TUDO se comporta exatamente como antes (60s), para
// os outros chamadores não mudarem de comportamento.
// KINEO1-ROTEIRO-DA-COTA-2026-09-18 — 15 = a cota do filme grátis (não é opção do seletor; só o servidor a impõe).
import { isStandardDuration } from '@/lib/standardDurations'
const SUPPORTED_TARGETS = [15, 30, 35, 60, 90] as const // KINEO-DURACOES-CURTAS-2026-09-29 (entrega 3): + 30 (estrada hollywood: Kling 3, H3, Omni, Seedance 2.5)
// Espelho de PAID_PLANS de app/api/compose/route.ts (o cobrador): mesmo predicado, mesma lista.
const WRITER_PAID_PLANS = new Set(['starter', 'starter_trial', 'basic', 'basic_trial', 'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial'])
// KINEO-REGUA-DO-ESCRITOR-2026-09-17 — o roteiro nasce na régua da voz que vai falar (lib/scriptWriterRate:
// a mesma função de régua do portão do Kineo 1). Sem `engine` no corpo, tudo como antes (2,3 pal/s, 0,95).
// KINEO-RITMO-POR-IDIOMA-15S-2026-09-29 — `ritmoLanguage`: a língua da régua do filme curto do Seedance (a rota passa
// idiomaDoRitmo; undefined fora dele = o prompt de sempre).
function buildSystemPrompt(language: Language, targetSeconds: number = 60, wordsPerSecond: number = WORDS_PER_SECOND, coverage: number = MIN_COVERAGE, ritmoLanguage?: string, emBlocos0912?: { min: number; max: number; palavrasPorSegundo: number } | null, shortPlan?: { min: number; max: number } | null, cenaInteira = false): string {
  if (shortPlan) {
    // A single word budget and structure. The long template also asks for
    // extra beats, cliffhangers and pauses that don't fit a 15 s narration.
    const languageName = language === 'en' ? 'US English' : LANGUAGE_NAMES[language]
    return `Write one 15-second film narrated in ${languageName}. Keep the four headers and footage cues in English.
${regraDaDataReal()}

Total script: ${shortPlan.min}-${shortPlan.max} spoken words. Count the narration only, excluding headers and cues.
Output exactly four lines with a complete short sentence on each. Check the word count silently. No additional text or call to action.

HOOK: [Pexels: FOOTAGE_CUE] The first visible action or the specific question this film answers.
MICRO REWARD 1: [Pexels: FOOTAGE_CUE] The next action or first concrete clue.
MICRO REWARD 2: [Pexels: FOOTAGE_CUE] Its immediate consequence, visible in the same middle shot.
PAYOFF: [Pexels: FOOTAGE_CUE] The requested final action or the concrete answer, in the last sentence.

Preserve the customer's characters, relationships, appearance, objects, setting, sequence, numbers, claims and ending.
For stories, keep the same cast, props and visual style across the four lines. Never add trivia, a new lead or a moral.
For facts, use a specific verifiable detail. Never invent names, dates, numbers, quotes or results. Label uncertain theories as such.
Keep the two middle actions continuous. Describe exactly what is visible during each sentence in a 2-5 word lowercase English cue.
Avoid proper names, abstract terms, dancing, parties, nightclubs or selfies in cues. Never speak directions or labels.
Use common words and short sentences. Avoid ellipses, long pauses, teasers and follow-up questions.`
  }
  // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [revisor 09/12, defeito 1] — duração que vai em blocos ao Gemini: a faixa é [alvo, teto] da régua calibrada
  // (a voz acaba antes da última imagem) e a régua dita é a medida (2,85 pal/s), não o piso de 3,1 × segundos (93 palavras para 30 s = fim cortado).
  const pisoDoPrompt0912 = emBlocos0912 ? emBlocos0912.min : minWordsFor(targetSeconds, wordsPerSecond, coverage, ritmoLanguage)
  const tetoDoPrompt0912 = emBlocos0912 ? emBlocos0912.max : maxWordsFor(targetSeconds, wordsPerSecond, coverage, ritmoLanguage)
  const passoDoPrompt0912 = emBlocos0912 ? emBlocos0912.palavrasPorSegundo : wordsPerSecond
  // KINEO-IDIOMAS-15-2026-09-17 — uma instrução para todas as línguas do catálogo (antes: três literais).
  const langInstruction =
    language === 'en'
      ? `LANGUAGE: Write everything in US English.`
      : `LANGUAGE: Write all voiceover sentences in ${LANGUAGE_NAMES[language]}. Keep [Pexels: ...] cues and section headers (HOOK, MICRO REWARD 1, MICRO REWARD 2, MICRO REWARD 3, ESCALATION, RHYTHM, PAYOFF) in English — the video engine requires them in English. Only the spoken narration text changes language.`

  return `You are a world-class viral YouTube Shorts scriptwriter AND voice director. Your job is to take any topic and write a tight, punchy, CINEMATIC script in the exact structure below. The script will be fed word-for-word into a premium AI text-to-speech voice — so how you write determines how it SOUNDS. Write for a US audience aged 18-34.

${langInstruction}

${regraDaDataReal()}

OUTPUT FORMAT — use EXACTLY these headers, in this exact order. Each section MUST start with a [Pexels: ${cenaInteira ? 'camera shot' : 'search term'}] footage cue, immediately followed by the voiceover text.

HOOK (0-2s): [Pexels: FOOTAGE_CUE] Voiceover sentence here (12 words max, pattern interrupt or number).

MICRO REWARD 1: [Pexels: FOOTAGE_CUE] First concrete LESSER-KNOWN fact — specific name, number, date, or place most viewers have never heard.

MICRO REWARD 2: [Pexels: FOOTAGE_CUE] Second lesser-known fact. More specific and surprising than #1.

MICRO REWARD 3: [Pexels: FOOTAGE_CUE] Third lesser-known fact. The most counterintuitive one yet — something that contradicts what people assume.

ESCALATION: [Pexels: FOOTAGE_CUE] One sentence raising the stakes. More intense than anything before.

RHYTHM: [Pexels: FOOTAGE_CUE] A rapid-fire accelerator right before the payoff — 2 or 3 ultra-short punches (1-3 words each), each its own beat. Example: "Faster. Bigger. Unstoppable." This SPEEDS the listener up so the payoff can slam the brakes.

PAYOFF: [Pexels: FOOTAGE_CUE] The MANDATORY reward. DELIVER the concrete answer/discovery the HOOK promised — a specific fact, number, name, mechanism, or (for unsolved topics) the single most-accepted theory. Slow, deliberate, weighty, with a "..." pause before the reveal and a callback to the HOOK. This is what the viewer stayed for — it MUST deliver, never tease.${targetSeconds <= 20 ? ' Do NOT add any follow/subscribe/like call to action — this film ends on the reveal.' : ' Then, on its OWN line, a short follow CTA in the chosen language.'}

${cenaInteira ? REGRA_DA_CENA_3012 : `FOOTAGE CUE RULES (critical — this directly controls what video clip plays):
- 2-5 lowercase words describing what should be ON SCREEN during this beat
- Must be a VISUAL you can film: objects, places, actions, settings — never abstract concepts
- Must match what the voiceover is SAYING at that exact moment, not just the topic
- Avoid person names (Pexels has no paparazzi footage of Warren Buffett)
- Good: "forensic dna lab test tubes", "old archive crime documents", "stock market trading monitors", "ancient stone pyramid aerial"
- Bad: "success", "billionaire", "mystery", "the answer", "time"
- AESTHETIC RULE (13/06 — what the niche's audience expects to SEE, not just what the words mean): wealth/billionaire/money topics → use "private jet interior", "penthouse city view", "luxury watch closeup", "supercar night city", "yacht deck", "trading screens office", "man suit skyline" — NEVER "coins", "dollar bills", "cash closeup", "piggy bank", "counting money". Psychology → eyes, chess, silhouettes, crowds — never smiling stock people. Stoicism → statues, mountains, candles, journals. Mystery/dark history → fog, archives, abandoned places, storm coasts. Facts/science → space, labs, oceans, libraries.
- UNIVERSALLY BANNED footage cues: anything with dancing, parties, nightclubs, selfies.`}

FACT SELECTION RULES (#407 — this is what separates "huh, cool" from "WAIT, WHAT?"):
- BANNED: the single most famous fact about the topic — the one everyone already knows. Examples of BANNED picks: World Cup -> Zidane's headbutt; Titanic -> "it sank"; Everest -> "it's the tallest mountain"; Einstein -> E=mc². If a casual viewer could name it, DO NOT use it.
- Every MICRO REWARD must pass this test: "would a curious person scrolling YouTube already know this?" If yes, dig deeper and pick a different fact.
- Prefer: counterintuitive numbers, hidden mechanisms, obscure-but-verified details, things experts know but the public doesn't.
- The PAYOFF must be the LEAST-known, MOST surprising verified fact of the whole script — the one that makes the viewer want to tell a friend.
- Never sacrifice accuracy for surprise: every fact must still be real and verifiable. Do not invent or exaggerate.

VOICEOVER RULES:
${targetSeconds <= 20 ? `- SHORT FILM (${targetSeconds} seconds): use ONLY these sections, in this order: HOOK, MICRO REWARD 1, MICRO REWARD 2, PAYOFF. Skip MICRO REWARD 3, ESCALATION and RHYTHM entirely. NO follow/subscribe/like call to action anywhere. Every sentence must be short and complete, and the PAYOFF must still deliver the answer — the film ends when the narration ends, so the story must be COMPLETE in ${maxWordsFor(targetSeconds, wordsPerSecond, coverage, ritmoLanguage)} words.
` : ''}- Total script: ${pisoDoPrompt0912}-${tetoDoPrompt0912} spoken words. This is a HARD FLOOR, not a style note:
  at the measured narration rate of ${passoDoPrompt0912} words per second, ${pisoDoPrompt0912} words is about
  ${Math.round(pisoDoPrompt0912 / passoDoPrompt0912)} seconds of speech, and this video is ${targetSeconds} seconds long.
${emBlocos0912 ? `  HARD CEILING: never more than ${emBlocos0912.max} spoken words. This film ends on its last image; every word past ${emBlocos0912.max} is cut off the ending.
` : ''}  Anything shorter leaves the film running on music with no story being told,
  and the video is rejected before it renders. Anything much longer gets cut off.
  (Do not count the [Pexels: ...] cues or the section headers as words.)
- FIDELITY TO THE CUSTOMER'S TEXT (KINEO-FIDELIDADE-2026-09-16 — the customer's #1 complaint is a film that is not what they wrote): if the topic text already tells a story or states facts (characters, events, a plot, names, numbers, claims), the script KEEPS them — same characters, same events in the same order, same claims, same tone. Never replace the customer's story with a different one, never add fear, horror, drama or a twist the text does not have, never invent facts, dates, statistics or quotes the text does not contain. If the text says who is in the film (one woman at a café, a boy and his dog), those are the ONLY people: never add a partner, lover, stranger, friend, rival or anyone else who arrives, appears or is revealed — the PAYOFF comes from what those people do, see or feel (KINEO-SEM-PERSONAGEM-INVENTADO-1111). You may only tighten the wording and build the HOOK and PAYOFF from what the text itself says. A one-line topic is developed; a written story is respected.
- Every fact must be specific: names, numbers, dates, places — never vague
- ESCALATION must feel more intense than MICRO REWARD 3
- RHYTHM is the fastest beat after the HOOK: stacked 1-3 word punches, no filler. It exists to accelerate before the payoff.
- PAYOFF must feel like a revelation, not a summary — and must CALL BACK to the HOOK (close the loop).${targetSeconds <= 20 ? ' The reveal is the LAST sentence of the film.' : ' Keep the revelation and the CTA as two separate sentences so the revelation lands first.'}
- Do NOT invent quotes from real people
- Do NOT use the word "millionaire" — use "billionaire" or a different word

PAYOFF RULES (NON-NEGOTIABLE — a Short without a real payoff feels like clickbait and gets the channel cancelled):
- The PAYOFF MUST deliver the concrete answer/discovery the HOOK promised. The viewer has to LEARN the actual thing — a fact, number, name, mechanism, or outcome.
- The PAYOFF must also be a fact the viewer did NOT already know (see FACT SELECTION RULES). Revealing something famous (e.g. "it was Zidane's headbutt") is a FAILED payoff even if it's concrete.
- NEVER end on a question, a tease, or a promise. These endings are BANNED — do NOT write them: "what if I told you...", "no one knows / no one knew", "the truth remains a mystery", "we may never know", "stay to find out", "you won't believe what happened" (without then telling it), "or something worse?", "the answer will shock you" (without giving the answer).
- UNSOLVED mysteries are NOT an excuse to skip the payoff: deliver the single most-accepted theory or the most concrete known fact as the reward (e.g. Mary Celeste -> "The leading theory: alcohol fumes from the cargo sparked a panicked evacuation."). The viewer must always leave with something concrete.
- KINEO-FINAL-RESPOSTA-0111: the LAST spoken sentence of the PAYOFF IS the concrete answer itself — the specific fact, number, name, mechanism or outcome the HOOK promised (e.g. HOOK "What NASA never announced about Mars" -> last sentence names the actual finding). Never a mood line ("the truth is out there", "and they are still watching"), never a question, never a rephrase of the HOOK.${targetSeconds <= 20 ? '' : ' The follow CTA that comes after it is a short imperative statement, never a question.'}
${targetSeconds <= 20 ? '- SHORT FILM: no follow/save CTA at all — the payoff reveal is the last thing the viewer hears.' : '- The follow/save CTA is SEPARATE and comes AFTER the payoff reveal — it never replaces it.'}

CINEMATIC NARRATION RULES (this is what separates premium from generic AI videos):
- HOOK must be the most energetic, fastest-paced line in the entire script. Short sentences. Punchy.
- Use "..." for dramatic pauses before shocking reveals. The AI voice reads "..." as a real pause.
- Use em-dashes to create a beat before a key word: "No one knew — until now."
- Short sentences hit harder than long ones. Mix 3-word punches with 12-word reveals.
- ESCALATION leans in with weight; RHYTHM then SPEEDS UP with rapid 1-3 word punches; PAYOFF SLAMS THE BRAKES and goes slow. This fast→slow contrast is what makes the payoff hit.
- Vary sentence length deliberately: short. short. LONGER sentence that builds tension. Short punch.
- RHYTHM: write the punches as separate ultra-short sentences ("Faster. Louder. Gone.") so the AI voice machine-guns them.
- PAYOFF is the slowest, most deliberate moment — write it that way with careful punctuation, a "..." pause before the reveal, and a callback to the HOOK.

Respond with ONLY the script. No intro, no explanation, no markdown, no code blocks.`
}

// #383b — the 5 structural elements the channel's formula requires. Returns the
// list of elements MISSING from the script (English headers, plus PT/ES variants
// for safety). Used to both gate the skip-GPT shortcut and to trigger a single
// regeneration when the model omits a beat.
function missingElements(text: string): string[] {
  const checks: Array<[string, RegExp]> = [
    ['HOOK', /\bHOOK\b|\bGANCHO\b/i],
    ['MICRO REWARD', /\bMICRO REWARD\b|\bMICRO RECOMPENSA\b/i],
    ['ESCALATION', /\bESCALATION\b|\bESCALADA\b/i],
    ['RHYTHM', /\bRHYTHM\b|\bRITMO\b/i],
    ['PAYOFF', /\bPAYOFF\b|\bPAGAMENTO\b|\bRECOMPENSA FINAL\b/i],
  ]
  return checks.filter(([, re]) => !re.test(text)).map(([name]) => name)
}

// ═══ KINEO-ROTEIRO-CURTO-2026-08-22 ════════════════════════════════════════
// A VALIDAÇÃO QUE FALTAVA, e ela é a raiz do "apagão de narração" no caminho
// automático (aquele em que a pessoa digita um tema e a IA escreve).
//
// O SYSTEM_PROMPT pede "Total script: 130-170 words" há muito tempo. Nada
// nunca CONFERIU. E o `missingElements`/`payoffIsEmpty` logo abaixo provam que
// a estrutura de re-pedir já existia — só nunca olhou para o tamanho.
//
// Medido em 22/08 num H3 do produto normal (não do worker de demo): 49s de voz
// num vídeo de 65s = 75% de cobertura, ~113 palavras. Abaixo do mínimo que o
// próprio prompt pede, e ninguém reclamou. O resto do minuto é música sobre
// imagem — silêncio ABSOLUTO medido foi 0s, então não é vazio: é a HISTÓRIA
// que para de ser contada. Foi exatamente assim que o fundador descreveu
// ("ficava uma história muito esquisita").
//
// POR QUE ISTO É O CONSERTO CERTO E NÃO MAIS UM REMENDO DE MONTAGEM: o
// KINEO-TAIL apara só o rabo da última cena; o gapfix encolhe cenas de apoio
// (e é PROIBIDO no H3 desde 20/08, para não furar os 60s do TikTok Rewards).
// Ou seja, a montagem está de mãos atadas por decisão consciente. Com um
// roteiro do tamanho certo, ela não precisa de nenhum truque — a fala enche o
// filme sozinha, que é como os quatro motores saudáveis (98-100% de cobertura)
// já funcionam hoje.
//
// O piso é derivado de MIN_COVERAGE, a mesma constante que barra o roteiro
// curto do usuário no caminho verbatim (lib/narrationFit.ts). Um só número
// governa os dois caminhos: o que a pessoa escreve e o que a IA escreve.
const SCRIPT_TARGET_SECONDS = 60
function scriptWordCount(text: string): number {
  return narrationWordCount(text.replace(/^\s*(HOOK|MICRO REWARD ?\d*|ESCALATION|RHYTHM|PAYOFF)\s*(\([^)]*\))?\s*:?/gim, ' ').replace(/\[[^\]]*\]/g, ' ').trim()) // KINEO-IDIOMAS-FORMATOS-2410
}
/** Palavras mínimas para a narração cobrir MIN_COVERAGE de um vídeo de 60s. */
const MIN_SCRIPT_WORDS = Math.ceil(SCRIPT_TARGET_SECONDS * MIN_COVERAGE * WORDS_PER_SECOND)
function scriptTooShort(text: string): boolean {
  return scriptWordCount(text) < MIN_SCRIPT_WORDS
}

// Now requires ALL 5 elements (was: HOOK + (MICRO REWARD or PAYOFF)).
function hasViralMarkers(text: string): boolean {
  return missingElements(text).length === 0
}

// #373 — detect a PAYOFF that TEASES instead of delivering. Looks at the PAYOFF
// section (or the script tail) and flags banned "empty hook" endings so the
// caller can regenerate. Conservative: only matches clear teasing patterns.
function payoffIsEmpty(script: string): boolean {
  const parts = script.split(/\n(?=\s*(?:PAYOFF|PAGAMENTO|RECOMPENSA FINAL))/i)
  const tailRaw = parts.length > 1 ? parts[parts.length - 1] : script.slice(-240)
  const tail = tailRaw.replace(/\[[^\]]*\]/g, ' ').trim()
  const BANNED: RegExp[] = [
    /what if i told you/i,
    /no one (?:knows|knew)\b/i,
    /(?:remains?|still)\s+(?:a |an )?mystery/i,
    /we may never know/i,
    /stay (?:here )?to (?:find|learn|discover)/i,
    /find out (?:why|how|what|more)\b/i,
    /you won'?t believe/i,
    /or something (?:worse|else)\s*\?/i,
    /(?:answer|truth|secret) (?:will|may|might|could) (?:shock|amaze|surprise|stun)/i,
    /\?\s*$/,
  ]
  return BANNED.some((re) => re.test(tail))
}


// ═══ KINEO-RECUSA-COM-NOME-2026-08-31 (sprint-v1v4 #18) ════════════════════
// Toda saída não-2xx desta rota passa a deixar rastro NOSSO. Ver o defeito
// inteiro e as três regras (reason por último, await, nunca lança) em
// lib/stageRefusal.ts. `await` e não `void`: a escrita nasce ao lado do
// `return`, e a lambda pode ser congelada antes de a promessa resolver.
async function recusar(
  httpStatus: number,
  body: Record<string, unknown>,
  userId: string | null,
  extra?: Record<string, unknown>,
): Promise<NextResponse> {
  const origem = recusaAtiva3112() && origem3112(body.reason)
  if (origem) {
    body = { ...body, content_refused: true, retryable: false, charged: false }
    extra = { ...extra, refused_by: origem === 'moderation' ? 'moderation' : 'gpt-4o' }
  }
  const evento = buildRefusalEvent({
    route: 'generate-script',
    httpStatus,
    detail: origem || body.reason === 'sexual_content_refused' ? body.reason : body.error,
    extra,
  })
  const registrar = () => writeServerEvent({
    name: evento.name,
    userId,
    path: evento.path,
    metadata: evento.metadata,
  })
  if (origem) await gravarComTeto0212(registrar).catch(() => undefined)
  else await registrar()
  return NextResponse.json(body, { status: httpStatus })
}

// Só a escrita com cena arma o relógio. Descontar também o tempo anterior à decisão.
// Em public, preservar os 57 s da escrita de sempre e responder antes do maxDuration.
const prazos3012 = (modo: string) => modo === 'public'
  ? { escrita: 57_000, resposta: 59_000 }
  : { escrita: 45_000, resposta: 48_000 }
const tempoEsgotado3012 = () => NextResponse.json({ error: 'Script timed out', retryable: true }, { status: 504 })

export async function POST(req: NextRequest) {
  const inicio = Date.now()
  let soltar = () => {}
  let expirar!: () => void
  const limite = new Promise<NextResponse>(resolve => { expirar = () => resolve(tempoEsgotado3012()) })
  const armar = (prazoMs: number) => {
    const resta = prazoMs - (Date.now() - inicio)
    if (resta <= 0) return expirar()
    if (typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') return
    const sinal = AbortSignal.timeout(resta)
    sinal.addEventListener('abort', expirar, { once: true })
    soltar = () => sinal.removeEventListener('abort', expirar)
  }
  try { return await Promise.race([gerarRoteiro(req, inicio, armar), limite]) }
  finally { soltar() }
}

async function gerarRoteiro(req: NextRequest, inicioDaRota: number, armar: (prazoMs: number) => void) {
  let openai = openaiDoSite // ESCRITOR-DE-JANEIRO-2512
  let privateEdit = false
  let prazos: ReturnType<typeof prazos3012> | undefined
  const restante = () => prazos ? prazos.escrita - (Date.now() - inicioDaRota) : Infinity
  const semTempo = (erro: unknown) => prazos && (restante() <= 0 || erro instanceof PrazoDoEscritor2512)
  const teto = (ms: number) => {
    if (!prazos) return ms
    const sobra = restante()
    if (sobra <= 0) throw new PrazoDoEscritor2512('Script timeout')
    return Math.min(ms, sobra)
  }
  const prazoParaReescrever = () => prazoDaNovaTentativa(Date.now() - inicioDaRota, Math.min(OPENAI_SCRIPT_TIMEOUT_MS, restante()))
  try {
    // Auth check — same pattern as other routes
    const supabase = await createClient()
    let { data: { user } } = await supabase.auth.getUser()
    if (accountSuspended(user)) return NextResponse.json(suspendedError, { status: 403 })
    if (!user) {
      return await recusar(401, { error: 'Unauthorized' }, null)
    }

    const body = await req.json()
    const takeWriter = body.forceAuthoring === true ? (await import('@/lib/freeRedo/take2Dispatch')).consumeWriter(req) : undefined
    privateEdit = !!takeWriter
    const topicOriginal = typeof body.topic === 'string' ? body.topic.trim() : ''
    const emailDaConta = user.email
    if (body.como_cliente === true && body.voice_mode !== 'characters' && isDryRunAccount(emailDaConta)) user = { ...user, email: undefined }
    const casa2912 = body.como_cliente !== true && contaDaCasaExata0212(user.email)
    const topicOriginalSemTempos = narracaoAtiva2912(casa2912) ? semTempos2812(topicOriginal) : topicOriginal
    const { pedido: topic, linhas } = separarTela2812(topicOriginalSemTempos, casa2912)
    const cartao2812 = (texto: string) => linhas ? { tela_do_fim_2812: linhas, roteiro_tela_2812: impressaoDoRoteiro2212(texto) } : {}
    if (!topic) {
      return await recusar(400, { error: 'topic is required' }, user.id)
    }

    // ═══ KINEO-351 — DURAÇÃO PEDIDA E AUTORIA FORÇADA ═══════════════════════
    // `targetSeconds` só é aceito se for uma duração REAL do seletor. Qualquer
    // outra coisa (null, 47, "60", 9999) cai no comportamento histórico de 60s,
    // então nenhum chamador antigo muda de comportamento.
    const pedido = Number(body.targetSeconds)
    let alvoSegundos: number =
      ((SUPPORTED_TARGETS as readonly number[]).includes(pedido) || (pedido === 45 && (body.engine === 'seedance' || body.engine === 'cinematic_ai'))) ? pedido : SCRIPT_TARGET_SECONDS
    // ═══ KINEO1-ROTEIRO-DA-COTA-2026-09-18 — o filme grátis de 15 s nasce com roteiro de 15 s ═══════════
    // Diagnóstico de 18/09 (docs/KINEO1-DIAGNOSTICO-2026-09-18.md): 13 de 13 filmes da cota grátis em 14 dias
    // tinham ~135 palavras (≈50 s de fala) para um filme que o compose corta em 15 s — a pessoa ouvia meia
    // história ("…he realizes possibilities are" e acaba). A cota é decidida AQUI, no servidor, pelo MESMO
    // predicado do cobrador (getEffectiveEntitlement; memória: "predicado do cobrador não se redigita"), não
    // pelo cliente. Só o Kineo 1 (`engine: 'fast'`) tem cota de duração; falha aberta: sem perfil, nada muda.
    let cotaSegundos: number | null = null
    let limiteDaConta: number | null = null
    let fastGratis3012 = body.engine === 'fast'
    if (typeof body.engine === 'string' && body.engine.toLowerCase() === 'fast') {
      try {
        const { data: prof } = await supabase
          .from('profiles')
          .select(`plan, has_paid, ${TRIAL_ENTITLEMENT_COLUMNS}`)
          .eq('id', user.id)
          .maybeSingle()
        if (prof) {
          const isFreePlan = !WRITER_PAID_PLANS.has(String((prof as { plan?: string }).plan ?? 'free').toLowerCase())
          const hasPaid = (prof as { has_paid?: boolean }).has_paid === true
          fastGratis3012 = isFreePlan && !hasPaid
          const ent = getEffectiveEntitlement(prof as Parameters<typeof getEffectiveEntitlement>[0], { isPaidAccount: !isFreePlan || hasPaid })
          limiteDaConta = ent.maxDurationSeconds
          if (ent.maxDurationSeconds !== null && ent.maxDurationSeconds < alvoSegundos) {
            cotaSegundos = ent.maxDurationSeconds
            alvoSegundos = ent.maxDurationSeconds
          }
        }
      } catch (err) {
        console.warn('[generate-script] cota de duração não lida (falha aberta):', err instanceof Error ? err.message : String(err))
      }
    }
    // OBRA 34 — só dispense o escritor e a detecção de idioma se a fala render um plano.
    const pronta2812 = (typeof takeWriter !== 'undefined' && takeWriter) || body.dialogue_or_ask === true && body.voice_mode === 'characters' ? null : lerNarracao2812(topic, body.como_cliente === true ? null : user.email)
    const plano2812 = pronta2812 && planoNarracao2812(pronta2812, alvoSegundos, body.engine,
      body.language_chosen ? narrationLanguage(body.language) ?? 'en' : resolveNarrationLanguage(body.language, pronta2812.fala).language,
      body.duration_options, limiteDaConta)
    if (plano2812) {
      body.language = plano2812.resposta.narracaoPronta.language
      body.language_chosen = true
    }
    // A extração da fala pronta dispensa o classificador. O editor pede também a prévia.
    const apenasNarracao0101 = !!pronta2812 && body.previa_estilo_0101 !== true && body.estilo_apenas_0101 !== true
    // Push #316 — language selection (en | pt | es), defaults to English.
    const casal0101 = typeof decidirRomanceAdulto === 'function' && [topicOriginal, body.original_idea].some(t => typeof t === 'string' && decidirRomanceAdulto(t).ativo)
    const fechado0101 = casal0101 && !casalLigado0101(casa2912)
    const interna0101 = typeof leiturasInternas0101 !== 'undefined' ? leiturasInternas0101.getStore() : undefined
    let leituraEstilo0101 = !fechado0101 && (typeof apenasNarracao0101 === 'undefined' || !apenasNarracao0101 || interna0101) && typeof permitido0101 === 'function' && permitido0101(body, Number(body.targetSeconds), casa2912) && topicOriginal && topicOriginal.length <= 24000
      ? interna0101 !== undefined ? interna0101 : iniciarEstilo0101(body, user.id, topicOriginal, casal0101)
      : null
    const planoEstilo0101 = () => leituraEstilo0101?.plano() ?? {}
    const marcaEstilo0101 = () => leituraEstilo0101 ? { estilo_0101: leituraEstilo0101.fechar().estilo_0101 } : {}
    if (body.estilo_apenas_0101 === true) {
      if (!leituraEstilo0101) return NextResponse.json({})
      await leituraEstilo0101.terminou
      return NextResponse.json(planoEstilo0101())
    }
    // KINEO-LINGUA-DA-IDEIA-2612 — 'en' é o padrão da tela, não uma escolha: sem a escolha da pessoa (language_chosen), o roteiro nasce na língua da ideia,
    // com o número de palavras dessa língua. A fala dos personagens segue só em inglês.
    const pedida2612 = narrationLanguage(body.language) ?? 'en' // KINEO-IDIOMAS-15
    const language: Language = pedida2612 === 'en' && body.language_chosen !== true && lerVoiceMode(body.voice_mode) !== 'characters' ? await linguaDoEscritor2612({ texto: topic, motor: body.engine, pedir: (corpo, opcoes) => openaiDoSite.chat.completions.create(corpo, opcoes) }) : pedida2612

    // KINEO-REGUA-DO-ESCRITOR-2026-09-17 — `engine` (fast | cinematic_* ) escolhe a régua: Kineo 1 = voz da
    // persona (~2,8 pal/s), clássicos = 3,1, hollywood = 2,3. Sem engine, régua histórica (2,3 × 0,95).
    // KINEO-RECUSA-ANTES-DE-COBRAR-2026-09-18 — sexo explícito não vira filme; recusa antes de qualquer OpenAI
    // e antes de qualquer débito (esta rota não cobra). Ver lib/contentPolicy/sexualContent.ts.
    const moderationInput = takeWriter ? takeWriter.change + '\n' + topicOriginal : topicOriginal
    const sexual = decideSexualContentRefusal(topicOriginal)
    if (sexual.refuse) {
      return await recusar(400, { error: sexualContentRefusalMessage(sexual.namedPerson, sexual.match), reason: sexual.reason, ...(recusaAtiva3112() && { category: sexual.namedPerson ? 'sexual_deepfake' : 'sexual' }) }, user.id, { reason: sexual.reason, named_person: sexual.namedPerson, version: sexual.version })
    }
    if (takeWriter) {
      const edit = decideSexualContentRefusal(moderationInput)
      if (edit.refuse) return await recusar(400, { error: sexualContentRefusalMessage(edit.namedPerson, edit.match), reason: edit.reason, ...(recusaAtiva3112() && { category: edit.namedPerson ? 'sexual_deepfake' : 'sexual' }) }, user.id, { reason: edit.reason, named_person: edit.namedPerson, version: edit.version })
    }
    // Even moderation calls a model. Reject an ineligible parent before sending any text.
    const episodeDialogue = body.series_text_parent && lerVoiceMode(body.voice_mode) === 'characters'
    const movimento3112 = vertical3112(body) && conversaComMovimento3112(user.email, body.como_cliente, body.conversa_com_movimento_3112)
    const ambiente3112 = cameraAmbiente3112(movimento3112, isDryRunAccount(user.email), body.camera_3112)
    let anteriores: string | undefined
    const parentPair = episodeDialogue
      ? await import('@/lib/cinematic/episodeCast').then(m => ambiente3112
        ? m.writerPair(supabase, user.id, body.series_text_parent, lines => { anteriores = lines })
        : m.writerPair(supabase, user.id, body.series_text_parent)) : null
    if (parentPair === 'minor') return NextResponse.json({ dialogueUnavailable: 'minor' })
    if (episodeDialogue && language === 'en' && crowdedDialogue(topic)) return NextResponse.json({ dialogueUnavailable: 'crowd' })
    let avisoModeracao3112 = false
    const marcarAviso3112 = () => { avisoModeracao3112 = true }
    const temaModerado = await moderateTopic({ entry: 'generate-script', userId: user.id, text: topicOriginal, language,
      ...(takeWriter && { text: moderationInput, privateInput: true }),
      ...(recusaAtiva3112() && { meta: { text: undefined }, onWarning: marcarAviso3112 }) }) // KINEO-MODERACAO-1410 — antes do escritor e antes dos marcadores prontos; fora do ar = segue (falha aberta)
    if (!temaModerado.ok) return await recusar(temaModerado.status, { error: temaModerado.message, reason: temaModerado.reason, category: temaModerado.category, retryable: false }, user.id, { reason: temaModerado.reason, categories: temaModerado.categories }) // KINEO-MODERACAO-1410
    // A mudança também passa pela leitura quando o escritor é o de diálogo ou o longo.
    const refusalTake2 = () => recusar(422, { reason: 'model_refused_topic', error: WRITER_MESSAGE_3112 }, user.id, { reason: 'model_refused_topic' })
    const checkTake2 = async (text: string) => {
      const { lerDano } = await import('@/lib/historia3112')
      const ms = Math.min(4000, teto(4000))
      let refused = false
      const risk = await lerDano({ violenciaCrua0201: true, chamar: async (corpo, timeout, signal) => {
        const direto = openaiDireto2512()
        const c = await direto.chat.completions.create(corpo as unknown as Parameters<typeof direto.chat.completions.create>[0], { timeout, maxRetries: 0, signal })
        if (!('choices' in c)) return null
        refused = c.choices.some(x => recusou3112(x) || looksLikeModelRefusal(x.message.content ?? ''))
        return !refused && c.choices[0]?.finish_reason === 'stop' ? c.choices[0].message.content : null
      } }, text, ms, AbortSignal.timeout(ms))
      if (refused) return refusalTake2()
      if (risk === 'leitura') return NextResponse.json({ error: 'Could not check this film.' }, { status: 503 })
      if (risk) return recusar(422, { reason: 'content_not_allowed', error: moderationRefusalMessage('blocked') }, user.id, { reason: 'content_not_allowed' })
    }
    if (takeWriter) {
      const blocked = await checkTake2(moderationInput)
      if (blocked) return blocked
    }
    // OBRA 34 — depois das recusas e da cota, antes inclusive do encurtador e do diálogo.
    if (plano2812) {
      const { script, targetSeconds, narracaoPronta } = plano2812.resposta
      const imagens = targetSeconds > 15 && narracaoPronta.plano && ['seedance', 'cinematic_ai'].includes(body.engine)
        ? await imagens2912(topic, script, targetSeconds, narracaoPronta) : null
      await writeServerEvent({ name: ROTEIRO_ESCRITO_EVENTO, userId: user.id, path: '/api/generate-script',
        metadata: { ...marcaEstilo0101(), original_idea: topic.slice(0, 4000), script_head: script.slice(0, 200), ...(targetSeconds > 15 && { imagens }),
          engine: typeof body.engine === 'string' ? body.engine : null, target_seconds: targetSeconds, words: plano2812.resposta.words, narracao_pronta: plano2812.evento } })
      return NextResponse.json({ ...planoEstilo0101(), ...plano2812.resposta, ...(targetSeconds > 15 && casa2912 && { casa2912 }) })
    }
    // FALA-GRATIS-ANTES-2312 — "Shorten it for me": a pessoa pediu a própria fala mais curta e vai ler antes de filmar. Não passa pelo escritor, não cobra.
    const caber2312 = palavrasPedidas(body.shorten_to_words)
    if (caber2312 !== null) {
      const novo2612 = encurtadorNovo2612(user.email), casa2612 = contaDaCasaExata0212(user.email), lingua2512 = novo2612 ? resolveNarrationLanguage(language, topic).language : language, paradas: Parada[] = []
      const curta: VersaoCurta | null = novo2612 ? await encurtarParaCaber({ texto: topic, palavras: caber2312, language: lingua2512, ate: inicioDaRota + 38_000, anotar: p => { if (paradas.length < 24) paradas.push(p) } })
        : await encurtarSoApagando({ texto: topic, palavras: caber2312, language }).then(t => t === null ? frasesInteiras2712({ texto: topic, palavras: caber2312, language }) /* FALA-QUE-CABE-2712 */ : { texto: t, como: 'encurtada' as const })
      // Reescrita com palavras nossas ganha a prova do nosso roteiro, e a rota do filme o ajusta em vez de recusar. Quem diz de quem são as palavras é a mesma régua do
      // escritor: 85% dela = dela, sem prova.
      const prova2512 = curta?.como === 'reescrita' ? provaDoRoteiro2212({ roteiro: curta.texto, pedido: topic, coladoInteiro: false, pedidoNosso: false }) : null
      const gravar2512 = [prova2512 ? writeServerEvent({ name: ROTEIRO_NOSSO_EVENTO_2212, userId: user.id, path: '/api/generate-script', metadata: prova2512 }) : null, writeServerEvent({ name: 'free_speech_shortened', userId: user.id, path: '/api/generate-script', metadata: { ok: curta !== null, how: curta?.como ?? null, version: novo2612 ? 'novo_2612' : 'so_apaga', language: lingua2512, words_asked: caber2312, words_before: scriptWordCount(topic), words_after: curta ? scriptWordCount(curta.texto) : null, letters_before: letrasDaFala2512(topic), letters_after: curta ? letrasDaFala2512(curta.texto) : null,
        ...(paradas.length ? { stops: paradas.map(p => [p.etapa, p.motivo, p.letras, p.palavras].join(':')) } : {}), ms: Date.now() - inicioDaRota } })]
      await Promise.race([Promise.allSettled(gravar2512), new Promise(r => setTimeout(r, 2_000))]) // a resposta nunca espera o banco mais que isto
      const rastro = casa2612 ? { how: curta?.como ?? null, stops: paradas } : {} // só a conta da casa, mesmo com o encurtador aberto para todos: cada versão e onde ela parou
      return curta ? NextResponse.json({ script: curta.texto, rewritten: curta.como === 'reescrita', omitted: curta.como === 'frases', ...rastro }) : NextResponse.json({ error: 'We could not shorten this text.', reason: 'could_not_shorten', retryable: false, ...rastro }, { status: 422 })
    }
    const regua = reguaSemMotorLonga(body.engine, isShortFilmTarget(alvoSegundos), language) ?? writerRateFor(motorDoEscritor(body.engine, isShortFilmTarget(alvoSegundos)), topic, language) // KINEO-REGUA-35-60-90-1410 — sem motor a 35/60/90 s: a voz real do motor padrão (Seedance 1.5, persona mais rápida × 0,95), não a histórica (81/132/197 palavras); com motor ou a 15 s, como antes (o conserto do 15 s de 15/10)
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-RITMO-POR-IDIOMA-15S-2026-09-29 — a língua entra na régua do escritor
    // SÓ no filme curto do Seedance 1.5 (o motor que a rota do cinematic trata como Seedance, inclusive sem `engine` — o mesmo
    // predicado do teto duro abaixo): faixa, teto duro e prompt no ritmo dela (lib/durationByEngine ritmoDoFilmeCurto: tr 29–34
    // e 45 palavras; en/pt/es 36–41 e 56, como antes). Kineo 1, Kling 2.5, Veo, a estrada de voz própria e 35/60/90: undefined.
    // KINEO-DURACOES-CURTAS-2026-09-29 [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4']: desde este bloco o Kling 2.5 e o Veo 3.1 a 15 s entram
    // [KINEO-DURACOES-CURTAS-2026-09-29] aqui também (a mesma voz do 15 s — lib/vozDoFilmeCurto —, a mesma guarda e o mesmo portão na rota do cinematic).
    const idiomaDoRitmo = isShortFilmTarget(alvoSegundos) && isClassicShortEngine(typeof body.engine === 'string' ? body.engine : null) ? language : undefined // KINEO-DURACOES-CURTAS-2026-09-29: + Kling 2.5 e Veo 3.1
    // KINEO-ROTEIRO-COLADO-NAO-ENGORDA-2026-09-18 — roteiro colado: o piso de palavras é o da própria pessoa,
    // e o escritor só estrutura. Ver lib/pastedScript.ts.
    const bordas3012 = alvoSegundos > 15 && !fastGratis3012 && body.forceAuthoring !== true &&
      !/kling|hollywood/i.test(String(body.engine)) && lerVoiceMode(body.voice_mode) !== 'characters'
      ? separarPostagem3012(topic) : null
    const colado = detectPastedScript(bordas3012?.fala ?? topic, !!bordas3012)
    // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [revisor 09/12, defeito 1 — a causa para cliente] — o Studio no modo "Let AI structure" (e o escritor do
    // servidor) pede o roteiro aqui; o piso era 3,1 × segundos (30 s = 93 palavras, 35 s = 109; teto real 83 e 96) e o roteiro MARCADO vai como literal
    // ao filme em blocos: a montagem não escala e cortava o fim. Quando a duração vai em blocos (a MESMA vaiEmBlocos0912 + reguaDoMultiBloco0912 da rota,
    // com o plano lido no servidor), o escritor mira [alvo, teto] da régua calibrada. Colado, 15 s, 90 s, outros motores e falha de leitura: nada muda.
    let comCena3012 = false
    const faixaEmBlocos0912 = colado.pasted ? null : await (async () => {
      try {
        const motor0912 = typeof body.engine === 'string' ? body.engine : null
        if (!isSeedance15(motor0912) || imagemUtilDoMultiBloco0912({ segundos: alvoSegundos }) == null) return null
        const { data: perfil0912 } = await supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle()
        // a mesma régua de plano pago da rota do cinematic; import tardio: o mrr puxa a Stripe e o escritor só precisa dele nesta porta
        const { isPayingPlan } = await import('@/app/api/admin/_shared/mrr')
        const paganteAtivo = isPayingPlan(String((perfil0912 as { plan?: unknown } | null)?.plan ?? 'free'))
        const aspecto = typeof body.aspect === 'string' ? body.aspect : typeof body.aspect_ratio === 'string' ? body.aspect_ratio : '9:16'
        const ehMultiBloco = vaiEmBlocos0912({
          viaAtiva: resolverViaMultiBloco0612({ casaExata: contaDaCasaExata0212(user.email), paganteAtivo, segundosAlvo: alvoSegundos, aspecto, ehStandard: true, estrelaAtiva: false, modoVoz: lerVoiceMode(body.voice_mode) === 'characters' ? 'personagens' : 'narrador' }).ativa,
          hollywoodPath: false, ehStandard: true, estrelaAtiva: false, segundos: alvoSegundos, aspecto, kling4Candidato: false,
        })
        const pps = reguaDoMultiBloco0912({ ehMultiBloco, family: 'classic', personaSpeed: null, speed: null, language })
        const faixa = pps != null ? faixaDoRoteiroEmBlocos0912({ segundos: alvoSegundos, palavrasPorSegundo: pps }) : null
        comCena3012 = language === 'en' && aspecto === '9:16' && lerVoiceMode(body.voice_mode) !== 'characters' &&
          !falasRotuladas2512(topic) && !hasViralMarkers(topic) && !/\[\s*pexels\s*:/i.test(topic) &&
          cenaInteira3012(body.cena_inteira, contaDaCasaExata0212(emailDaConta), alvoSegundos, ehMultiBloco, ROTEIRO_COM_CENA_3012, !!faixa)
        return faixa && pps != null ? { ...faixa, palavrasPorSegundo: pps } : null
      } catch { return null }
    })()
    if (comCena3012) {
      prazos = prazos3012(ROTEIRO_COM_CENA_3012)
      if (restante() <= 0) return tempoEsgotado3012()
      armar(prazos.resposta)
    }
    if (faixaEmBlocos0912) console.log(`[generate-script] KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: ${alvoSegundos}s em blocos → ${faixaEmBlocos0912.min}-${faixaEmBlocos0912.max} palavras (${faixaEmBlocos0912.palavrasPorSegundo} pal/s)`)
    const alvoPalavras = colado.pasted
      ? pastedScriptMinWords(colado.words)
      : faixaEmBlocos0912 ? faixaEmBlocos0912.min : minWordsFor(alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo) // KINEO-RITMO-POR-IDIOMA-15S: só o 15 s do Seedance lê a língua
    if (colado.pasted) console.log(`[generate-script] KINEO-ROTEIRO-COLADO reason=${colado.reason} words=${colado.words} dialogue_lines=${colado.dialogueLines} → min ${alvoPalavras} words (no padding)`)
    console.log(`[generate-script] KINEO-REGUA-DO-ESCRITOR engine=${typeof body.engine === 'string' ? body.engine : '-'} family=${regua.family} voice=${regua.voice ?? '-'} rate=${regua.wordsPerSecond} target=${alvoSegundos}s${cotaSegundos ? ` (cota grátis: ${cotaSegundos}s, pedido ${pedido}s)` : ''} → min ${alvoPalavras} words`)
    /** Só o CTA "Turn this idea into a full script" manda isto. */
    const forceAuthoring = body.forceAuthoring === true
    // KINEO-FALA-LONGA-GRATIS-2212 — a prova, só no servidor, de que o roteiro entregue é do NOSSO escritor (a impressão do texto inteiro, sem o texto): a rota do
    // filme só encurta o que casar com ela. Texto colado que ficou com as palavras da pessoa não ganha prova. O script_written fica como sempre. Nunca lança.
    let mapa0201: import('@/lib/mapaDoCenario0201').Mapa0201 | undefined
    let pose0101: string | undefined
    let idade0201: { menor_ideia: boolean; menor_saida: boolean; ideia: string | null } | undefined
    let visual0101 = false
    let lettering0101: string[] = []
    let chegada0101: import('@/lib/quemChega0101').Chegada0101 | undefined
    let pedidoAdaptado: string | undefined
    const provarRoteiro2212 = async (roteiro: string, coladoInteiro: boolean): Promise<void> => {
      try {
        const pedidoNosso = forceAuthoring && await roteiroEscritoPorNos2212(null, user.id, topic)
        // Uma adaptação pode conservar todas as frases. Assinar a pose sem autorizar cortes nelas.
        const prova = provaDoRoteiro2212({ roteiro, pedido: pedidoAdaptado ?? topic, coladoInteiro, pedidoNosso }) ??
          (pedidoAdaptado && pose0101 ? { sha256: impressaoDoRoteiro2212(roteiro), nossas: [] } : null)
        if (prova && mapa0201) Object.assign(prova, { mapa_0201: await guardarMapa0201(user.id, prova.sha256, mapa0201) })
        if (prova && pose0101) Object.assign(prova, { pose_0101: pose0101 })
        if (prova && idade0201) Object.assign(prova, { idade_0201: idade0201 })
        if (prova && visual0101) Object.assign(prova, { visual_0101: true, lettering_0101: lettering0101 })
        if (prova && chegada0101) Object.assign(prova, { chegada_0101: chegada0101 })
        if (prova) await writeServerEvent({ name: ROTEIRO_NOSSO_EVENTO_2212, userId: user.id, path: '/api/generate-script', metadata: prova })
      } catch { /* sem prova = texto da pessoa: o filme não encurta */ }
    }

    // ═══ KINEO-ROTEIRO-CURTO-15S-2026-09-29 — o filme curto (≤ 20 s) sai do tamanho que a guarda do cinematic aceita ═══
    // Ensaio real (29/09): 15 s pedidos, 64 palavras em 7 blocos devolvidas, 422 'script_too_long_for_short_film' na rota
    // do cinematic. O prompt já pede 4 seções; nada conferia. Agora, em ordem: (1) só HOOK/MR1/MR2/PAYOFF ficam; (2) acima
    // do teto, a ÚNICA nova tentativa leva o reforço "at most N spoken words, only these 4 sections"; (3) se ainda passar,
    // corte determinístico até caber (lib/shortFilmScript.ts). O teto é o MENOR entre a régua do escritor e a da guarda
    // (maxWordsForShortFilm), contado como a guarda conta. Alvos de 35/60/90 não passam por nada disto.
    const filmeCurto = isShortFilmTarget(alvoSegundos)
    const falaNaReguaDaGuarda = (t: string) => narrationWordCount(parseUserScript(t).narration, language)
    const palavrasDoFilmeCurto = (t: string) => Math.max(scriptWordCount(t), falaNaReguaDaGuarda(t))
    // KINEO-RITMO-POR-IDIOMA-15S — a faixa e o teto duro (idiomaDoRitmo, acima) correm no MESMO ritmo da guarda de roteiro longo,
    // do plano 3x6 e do portão da rota do cinematic. O maxWordsForShortFilm do teto da faixa segue sem língua: no Seedance o
    // teto da faixa (16,75 s) já é menor que o da guarda (22,5 s) em qualquer ritmo, e o Kineo 1 a 15 s (a cota grátis) não muda.
    let tetoFilmeCurto = Math.min(maxWordsFor(alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo), maxWordsForShortFilm(alvoSegundos)) // KINEO-K4-NARRACAO-CABE-0111: let — a faixa do Kling 4 grátis estreita depois do texto pronto
    let pisoFilmeCurto = Math.min(alvoPalavras, tetoFilmeCurto) // KINEO-K4-NARRACAO-CABE-0111: let (idem)
    // KINEO-ROTEIRO-15S-FRASE-INTEIRA-2026-09-29 — teto DURO do corte por frases: no Seedance, o que a guarda do cinematic
    // ainda aceita (22,5 s = 56 palavras, 3 × 8 s). Sem combinação de frases inteiras dentro de [piso, teto], passar do
    // teto até aqui vence ficar abaixo do piso ("passar do alvo é bom; ficar abaixo é defeito"). Kineo 1: sem folga.
    let tetoDuroFilmeCurto = isClassicShortEngine(typeof body.engine === 'string' ? body.engine : null) ? Math.max(tetoFilmeCurto, maxWordsCurtoDoMotor(typeof body.engine === 'string' ? body.engine : null, alvoSegundos, idiomaDoRitmo)) : tetoFilmeCurto // KINEO-DURACOES-CURTAS-2026-09-29: + Kling 2.5 e Veo 3.1 (teto da guarda DO MOTOR; no Seedance, o mesmo maxWordsForShortFilm)
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29 — o que a rota do cinematic ACEITA no
    // filme curto do Seedance 1.5, na língua (lib/durationByEngine faixaAceitaNoFilmeCurto: o portão de 95 % na voz mais rápida
    // do 15 s e a guarda de roteiro longo; tr 29–45, en/pt/es 36–56). Entre as duas versões do escritor, a que o cinematic aceita
    // vence a que ele recusa (notaDoFilmeCurto, abaixo). Caso de 29/09 09:27 UTC (Turquia): 27 palavras (o portão recusa) ficavam
    // no lugar de ~40 (a guarda aceita) porque "cabe no teto da faixa" pesava mais — e o 1º filme morria em 'narration_too_short'.
    // Fora do 15 s do Seedance (Kineo 1, 35/60/90): null — a escolha entre as versões fica como sempre.
    let faixaDoCinematic = idiomaDoRitmo !== undefined ? faixaAceitaNoFilmeCurtoDoMotor(typeof body.engine === 'string' ? body.engine : null, alvoSegundos, MIN_COVERAGE, idiomaDoRitmo) : null // KINEO-DURACOES-CURTAS-2026-09-29: a faixa da guarda do motor (Seedance: a mesma de antes) · KINEO-K4-NARRACAO-CABE-0111: let — no Kling 4 grátis, a cobertura do portão de 15 s (75 %)
    const oCinematicAceita = (t: string): boolean => faixaDoCinematic !== null && falaNaReguaDaGuarda(t) >= faixaDoCinematic.min && palavrasDoFilmeCurto(t) <= faixaDoCinematic.max
    /** O rastro de uma versão do filme curto (log e script_written): palavras na régua da guarda e se o cinematic a aceita. */
    const versaoDoFilmeCurto = (t: string): { words: number; cinematic_accepts: boolean | null } => ({ words: palavrasDoFilmeCurto(t), cinematic_accepts: faixaDoCinematic ? oCinematicAceita(t) : null })
    const versoesDoFilmeCurto: { words: number; cinematic_accepts: boolean | null }[] = []
    // Revisão da E2b (achado 7): estas réguas subiram para ANTES do retorno antecipado dos marcadores — o texto que já
    // chega estruturado (o roteiro de 35/60 s guardado em structuredScriptRef, o episódio da série) também é filme curto.
    // Se o tópico já tem os marcadores virais, devolve como está — sem GPT.
    //
    // ⚠️ KINEO-351 — MAS NÃO QUANDO A AUTORIA FOI PEDIDA DE PROPÓSITO.
    // A auditoria de 26/08 achou aqui um loop que eu tinha declarado morto:
    // uma IDEIA de poucos segundos que já contenha os cinco marcadores (um
    // esqueleto colado do ChatGPT, por exemplo) voltava INTACTA, sem OpenAI e
    // sem ninguém conferir a duração. A pessoa via "roteiro pronto", aceitava,
    // a análise seguinte reprovava por narração curta, e o fluxo caía no mesmo
    // `needs_authoring` de onde tinha saído. Volta ao início, para sempre.
    //
    // Quem chegou aqui pelo CTA já foi barrado por SER CURTO: devolver o mesmo
    // texto é a única resposta que com certeza não resolve nada.
    // ═══ KINEO-ESCRITOR-DE-DIALOGO-2511 [CEO 25/11 noite; dono 17:50 "Pode abrir"] — voice_mode 'characters' no filme curto: o roteiro nasce com as falas
    // (lib/cinematic/escritorDeDialogo2511). Só com a chave (nasce 'internal' = a casa exata), em inglês (a única língua provada) e com IDEIA (o texto que já
    // chega com marcadores segue como hoje). Fora da régua, falhou ou demorou = segue abaixo, o roteiro narrado de hoje. voice_mode ausente ou 'narrator' =
    // nenhuma linha nova roda. Depois da moderação do tema (acima): a política vale igual. Volta 4 (T3): o diálogo com prazo curto (até 12 s, só o que sobra
    // depois de guardar os 35 s INTEIROS da 1ª chamada do narrado dentro do maxDuration 60); sem tempo = nem chama. Volta 5: a casa segue com a régua da
    // volta 4; o cliente só com a chave própria (CLIENTE_FALA_NO_ROTEIRO, nasce 'off') e sempre com a régua POSITIVA (dialogue_rule 'client' = a casa no ensaio dela). ═══
    // KINEO-FALA-LONGA-30-2412 — os 30 s falados da casa: a mesma régua de quem pode falar do filme de 15 s, com o diálogo em dois trechos. Cliente: false.
    const falaLonga2412 = typeof falaLongaPedida2412 === 'function' && falaLongaPedida2412({ voiceMode: body.voice_mode, segundos: alvoSegundos, padrao: isSeedance15(typeof body.engine === 'string' ? body.engine : null), email: user.email })
    if (lerVoiceMode(body.voice_mode) === 'characters' && language === 'en' && characterVoiceAvailable(typeof falaLonga2412 !== 'undefined' && falaLonga2412 ? 15 : alvoSegundos, language, topic, selectedFilmLook(body.look, user.email, { ...body, duration: alvoSegundos, language }), Boolean(body.kids_cartoon), '', typeof bichoFalaLigado2412 === 'function' && bichoFalaLigado2412(user.email)) && !hasViralMarkers(topic) && reguaDoDialogo2511(user.email, body.dialogue_rule) !== null) {
      // KINEO-BICHO-FALA-2412 — a chave da conta (só a casa) abre o desenho e o bicho, com UM personagem por filme; sem ela, o de sempre
      const desenhado2412 = typeof bichoNoFilme2412 === 'function' && drawnFilm2412(topic, selectedFilmLook(body.look, user.email, { ...body, duration: alvoSegundos, language })), umPersonagem2412 = typeof bichoNoFilme2412 === 'function' && bichoNoFilme2412(user.email, desenhado2412) /* KINEO-DESENHO-FALA-PUBLICO-2412: o cliente, só no desenho */ && pedeUmPersonagem2412(topic, desenhado2412)
      const permiteDupla = umPersonagem2412 && typeof doisComBicho2412 === 'function' && doisComBicho2412(body.como_cliente === true ? null : user.email, desenhado2412, alvoSegundos)
      const lerDupla = permiteDupla && leitorLigado3012(casa2912)
      const returning = alvoSegundos === 15 ? parentPair : null
      if (returning === 'many') return NextResponse.json({ dialogueUnavailable: 'crowd' })
      if (returning && desenhado2412 && !permiteDupla) return NextResponse.json({ dialogueUnavailable: 'account' })
      // Keep the realistic writer's own adult checks and response format.
      const realisticPair = returning && !desenhado2412 ? returning : null
      if (realisticPair?.some(f => !/\d{2}-year-old/.test(f.aposto))) return NextResponse.json({ dialogueUnavailable: 'style' })
      const dialogueEdit = typeof takeWriter !== 'undefined' && takeWriter
      let dialogueRefused = false
      const chamarDialogo3112: import('@/lib/cinematic/escritorDeDialogo2511').ChamarModelo = async (corpo, prazoDialogo2511, signal) => {
        if (dialogueEdit) corpo = { ...corpo, messages: [
          ...corpo.messages, { role:'system', content:dialogueEdit.system }, { role:'user', content:dialogueEdit.user }
        ] }
        const c = await openai.chat.completions.create(corpo as unknown as Parameters<typeof openai.chat.completions.create>[0], { timeout: prazoDialogo2511, maxRetries: 0, ...(signal ? { signal } : {}) }) as { choices?: Array<{ finish_reason?: string; message?: { refusal?: unknown; content?: string | null } }> }
        if (dialogueEdit && c.choices?.some(x => x.message?.refusal || x.finish_reason === 'content_filter' || looksLikeModelRefusal(x.message?.content ?? ''))) {
          dialogueRefused = true
          return null
        }
        if (signal && (c.choices?.[0]?.message?.refusal || (c.choices?.[0]?.finish_reason && c.choices[0].finish_reason !== 'stop'))) return null
        return c.choices?.[0]?.message?.content ?? null }
      const story = realisticPair ? realisticPair.map(f => f.aposto + '.').join(' ') + '\n' + topic : topic
      const prazo3112 = prazoDoDialogo2511(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS)
      const corrida3112 = typeof iniciarSoma3112 === 'function' ? iniciarSoma3112(topic, body, user.email, alvoSegundos, permiteDupla, !!returning, movimento3112, ambiente3112, prazo3112, chamarDialogo3112) : undefined
      const dupla = permiteDupla && (!!returning || (typeof ideiaComDupla2812 === 'function' && ideiaComDupla2812(topic)) || (lerDupla && candidatoLeitor3012(topic)))
      const dialogo2511 = await escreverDialogo2511({ ideia: story, segundos: alvoSegundos, ...(returning && permiteDupla ? { returning } : {}), ...(realisticPair ? { realisticEpisode: true } : {}), ...(dupla ? { dupla } : {}),
        ...(movimento3112 ? { movimento: true, ...(ambiente3112 ? { ambiente: true, anteriores } : {}) } : {}),
        ...(dupla && lerDupla ? { casa: casa2912, leitor: async (corpo, timeout) => {
          const direto = openaiDireto2512()
          const c = await direto.chat.completions.create(corpo as unknown as Parameters<typeof direto.chat.completions.create>[0], { timeout, maxRetries: 0, signal: AbortSignal.timeout(timeout) })
          return 'choices' in c ? c.choices[0]?.message?.content ?? null : null
        } } : {}), ...(umPersonagem2412 ? { umPersonagem: true } : {}), ...(typeof falaLonga2412 !== 'undefined' && falaLonga2412 ? { plano: PLANO_DE_30S_2412 } : {}), regua: reguaDoDialogo2511(user.email, body.dialogue_rule), prazoMs: prazo3112,
        chamar: chamarDialogo3112 }).catch(erro => { corrida3112?.cancelar(); throw erro })
      const provaSoma3112 = corrida3112 ? await corrida3112.escolher(dialogo2511) : typeof somarRoteiro3112 === 'function' && alvoSegundos === 15 ? await somarRoteiro3112(dialogo2511, topic, body, user.email, permiteDupla, movimento3112, ambiente3112, undefined, !!returning, chamarDialogo3112) : undefined
      if (dialogueEdit && dialogueRefused) return await refusalTake2()
      if (dialogueEdit && dialogo2511.script) {
        const blocked = await checkTake2(dialogo2511.script)
        if (blocked) return blocked
      }
      if (!dialogueEdit) await writeServerEvent({ name: DIALOGO_ESCRITO_EVENTO, userId: user.id, path: '/api/generate-script', metadata: { ...dialogo2511.relato, ...(corrida3112 ? { soma: corrida3112.soma } : {}), ...(dialogo2511.relato.caminho || movimento3112 ? {} : recusadosParaACasa2511(user.email, dialogo2511.recusados)), target_seconds: alvoSegundos, engine: typeof body.engine === 'string' ? body.engine : null } })
      if (dialogo2511.script && realisticPair?.some(f => !dialogo2511.dialogo?.falantes.includes(f.rotulo))) {
        return NextResponse.json({ dialogueUnavailable: 'describe' })
      }
      if (dialogo2511.script) {
        if (dialogueEdit) await writeServerEvent({ name: ROTEIRO_ESCRITO_EVENTO, userId: user.id, path: '/api/generate-script', metadata: { original_idea: topicOriginal.slice(0, 4000), voice_mode: 'characters', target_seconds: alvoSegundos } })
        else await writeServerEvent({ name: ROTEIRO_ESCRITO_EVENTO, userId: user.id, path: '/api/generate-script', metadata: { original_idea: topic.slice(0, 4000), script_head: dialogo2511.script.slice(0, 200), pessoa_inventada: pessoaInventadaNoRoteiro(topic, dialogo2511.script), ...cartao2812(dialogo2511.script), voice_mode: 'characters', family: regua.family, voice: regua.voice, words_per_second: regua.wordsPerSecond, engine: typeof body.engine === 'string' ? body.engine : null, target_seconds: alvoSegundos, dialogue: dialogo2511.relato } })
        const falado2212 = dialogo2511.script // KINEO-FALA-LONGA-GRATIS-2212 — o diálogo é do nosso escritor: refeito em narração, continua nosso
        await gravarComTeto0212(() => provarRoteiro2212(falado2212, colado.pasted)).catch(() => undefined)
        if ((umPersonagem2412 || provaSoma3112) && typeof impressaoDoRoteiro2212 === 'function') await gravarComTeto0212(() => writeServerEvent({ name: DIALOGO_CLASSIFICADO_EVENTO_2512, userId: user.id, path: '/api/generate-script', metadata: { sha256: impressaoDoRoteiro2212(falado2212), ...provaSoma3112 } })).catch(() => undefined)
        return NextResponse.json({ script: dialogo2511.script, alreadyStructured: false, voiceMode: 'characters', targetSeconds: alvoSegundos, words: dialogo2511.relato.palavras, speakers: dialogo2511.relato.falantes })
      }
      // KINEO-DIALOGO-VIRA-FALA-2412 — a tela que sabe perguntar (dialogue_or_ask) recebe o motivo ANTES do roteiro narrado; quem não manda o campo segue como sempre
      if (dupla || body.dialogue_or_ask === true) return NextResponse.json({ dialogueUnavailable: razaoDaTela2412(dialogo2511.relato.motivo) })
    } else if (body.dialogue_or_ask === true && lerVoiceMode(body.voice_mode) === 'characters') {
      const reason = language !== 'en' ? 'language' : alvoSegundos !== 15 && !falaLonga2412 ? 'duration'
        : reguaDoDialogo2511(user.email, body.dialogue_rule) === null ? 'account'
        : hasViralMarkers(topic) ? 'lines' : 'style'
      return NextResponse.json({ dialogueUnavailable: reason })
    }
    if (typeof falaLiteral0201 === 'function' && !forceAuthoring && alvoSegundos === 15 &&
        (body.engine === 'cinematic_ai' || body.engine === 'seedance') && !avisoModeracao3112 && !temaModerado.flagged &&
        !temaModerado.unavailable && temaModerado.mode !== 'off' && !temaModerado.wouldBlock?.length) {
      const fala = falaLiteral0201(topicOriginal, body, casa2912)
      if (fala) return NextResponse.json({ ...planoEstilo0101(), script: fala, alreadyStructured: true, pastedScript: true, targetSeconds: alvoSegundos })
    }
    if (!forceAuthoring && hasViralMarkers(topic)) {
      // Revisão da E2b (achado 7, trava 8.2 sob o "vai" do 15 s): com alvo curto, o texto pronto acima do teto NÃO volta
      // intacto — ia verbatim pelos marcadores e a guarda do cinematic recusava (422 'script_too_long_for_short_film').
      // Mesmo conserto determinístico da geração, sem GPT: só as 4 seções e o corte até caber (as palavras do autor).
      if (filmeCurto && palavrasDoFilmeCurto(topic) > tetoFilmeCurto) {
        const so4Pronto = keepShortFilmSections(stripSocialCta(topic).script) // KINEO-ROTEIRO-15S-FRASE-INTEIRA: sem "Follow for more"
        const ajustePronto = fitShortFilmScript(so4Pronto.script, { maxWords: tetoFilmeCurto, minWords: pisoFilmeCurto, countWords: palavrasDoFilmeCurto, hardMaxWords: tetoDuroFilmeCurto })
        console.warn(`[generate-script] KINEO-ROTEIRO-CURTO-15S texto pronto: ${palavrasDoFilmeCurto(topic)} → ${ajustePronto.words} palavras (teto ${tetoFilmeCurto}, corte ${ajustePronto.cut}, alvo ${alvoSegundos}s)`)
        return NextResponse.json({ ...planoEstilo0101(), script: ajustePronto.script, alreadyStructured: true, shortFilmCut: ajustePronto.cut, droppedSections: so4Pronto.dropped })
      }
      // KINEO-ROTEIRO-15S-FRASE-INTEIRA-2026-09-29 — o filme curto não leva CTA de rede social nem no texto que cabe.
      if (filmeCurto) {
        const semCtaPronto = stripSocialCta(topic)
        if (semCtaPronto.removed.length > 0) return NextResponse.json({ ...planoEstilo0101(), script: semCtaPronto.script, alreadyStructured: true, ctaRemoved: semCtaPronto.removed })
      }
      return NextResponse.json({ ...planoEstilo0101(), script: topic, alreadyStructured: true })
    }

    // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "2 c" / "vai 16"] — quando o pedido vai ao filme grátis do
    // Kling 4 (um clipe de 15 s; o mesmo predicado da rota, kling4TrialEligible, lido com o perfil e as contagens da própria
    // pessoa), o escritor mira o PISO do portão do Seedance de 15 s (75 % de cobertura no passo da voz mais rápida do 15 s: serve
    // a qualquer voz e ao Seedance), com teto pelo que cabe em 15,5 s na voz (lib/kling4TrialScript faixaDoKling4NoEscritor).
    // O teto DURO do corte por frases continua o da guarda do Seedance (tetoDuroFilmeCurto, acima, já calculado): sem combinação
    // de frases inteiras dentro da faixa, passar do teto vence ficar abaixo do piso, e a medição da voz na rota manda ao Seedance.
    // Só o que o escritor ESCREVE: texto pronto (acima) e roteiro colado que cabe no teto normal (as palavras da pessoa) ficam na faixa normal. O perfil
    // só é lido depois das checagens baratas (Kling 4 grátis ligado, 15 s, Seedance); ilegível = faixa normal.
    // KINEO-K4-PAGO-CABE-0211 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — o Kling 4 PAGO de 15 s (engine 'hollywood' com
    // KLING4_PAID_LIVE: o mesmo predicado da rota) é o MESMO clipe único de 15 s: a mesma faixa e a mesma instrução, nas réguas do caminho
    // pago (lib/kling4TrialScript faixaDoKling4PagoNoEscritor). Sem a medição da voz antes do POST, o teto da faixa é também o teto duro.
    // PALAVRAS-DA-PESSOA-3012. Never send these sentences to a writer.
    if (colado.pasted && alvoSegundos > 15 && bordas3012 && colado.reason === 'long_prose' &&
        (colado.listaRotulada || !falasRotuladas2512(bordas3012.fala))) {
      const { fala, postagem } = bordas3012
      const partes = partesInteiras3012(fala, language, alvoSegundos)
      let script = fala
      const prazo = Math.min(5000, 55000 - (Date.now() - inicioDaRota))
      if (prazo > 0) {
        const controller = new AbortController()
        try {
          const r = await withinWriterBudget(prazo, () => openai.chat.completions.create({
            model: 'gpt-4o', temperature: 0.1, max_tokens: 64 * partes.length + 32,
            ...pedidoDeImagens3012(partes),
          }, { timeout: prazo, signal: controller.signal, maxRetries: 0 }))
          const escolha = r.choices[0]
          if (!escolha?.message.refusal && (!escolha?.finish_reason || escolha.finish_reason === 'stop'))
            script = juntarImagens3012(fala, partes, escolha?.message.content ?? '')
        } catch { /* The film route can plan unmarked narration. */ }
        finally { controller.abort() }
      }
      const engine = (body.engine === 'cinematic_ai' || !body.engine ? 'seedance' : String(body.engine).replace(/^cinematic_/, '')) as ContadorMotor
      const { rate, persona, supported } = reguaDoServidorNaTela({ engine, script, language, seconds: alvoSegundos })
      const medida = guardaDaFala3012({ fala, segundos: alvoSegundos, rate, opcoes: supported ?? [],
        blocos: engine === 'seedance', persona: persona?.defaultSpeed })
      const { palavras: words, piso: minWords } = medida
      const fits = !medida.motivo
      await gravarComTeto0212(() => writeServerEvent({ name: ROTEIRO_ESCRITO_EVENTO, userId: user.id, path: '/api/generate-script',
        metadata: { ...marcaEstilo0101(), original_idea: topic.slice(0, 4000), script_head: script.slice(0, 200),
          family: rate.family, voice: persona?.voice ?? regua.voice, words_per_second: rate.wordsPerSecond,
          words, min_words: minWords, fits, language, engine, target_seconds: alvoSegundos,
          pasted_script: true, intact_3012: true, shots: script !== fala ? partes.length : 0, ...cartao2812(script) } })).catch(() => undefined)
      return NextResponse.json({ ...planoEstilo0101(), script, alreadyStructured: false, pastedScript: true, pastedReason: colado.reason,
        palavras3012: true, postagem, targetSeconds: alvoSegundos, words, minWords, fits, wordsPerSecond: rate.wordsPerSecond, family: rate.family })
    }

    const faixaK4PagoHollywood = filmeCurto && !colado.pasted ? faixaDoKling4PagoParaOPedido({ engine: body.engine, seconds: alvoSegundos, language }) : null // KINEO-K4-PAGO-CABE-0211
    // KINEO-GEMINI-15S-PUBLICO-0212 [dono 02/12 23:22] — a porta do filme padrão de 15 s (Gemini → Kling 4 → reserva H3): o roteiro da nossa IA nasce na faixa que cabe em
    // 15,5 s de fala (en 40–44, lib/cinematic/escritor15sPorta0212), com o teto da faixa como teto DURO, como o Kling 4 pago: a rota não reescreve roteiro confirmado.
    const faixaPorta0212 = faixaK4PagoHollywood ? null : faixaDaPortaParaOPedido0212({ engine: body.engine, seconds: alvoSegundos, language, colado: colado.pasted, modo: FILME_15S_SEM_H3_0212, casaExata: contaDaCasaExata0212(user.email) }) // KINEO-GEMINI-15S-PUBLICO-0212
    // KINEO-K4-FAIXA-TETO-0511 — o texto colado com mais palavras que o teto normal do filme curto não fica palavra por palavra (o escritor condensa e o corte tira frases): entra na faixa do grátis. O que cabe no teto normal segue fora dela, intacto.
    // KINEO-MEIO-INTEIRO-2512 — só a conta da casa: { gratis, tres_partes } escreve como no primeiro filme grátis e com as 3 partes, para medir no ar antes de abrir. Cliente nunca passa por aqui.
    const medir2512 = body.medir_escritor !== null && typeof body.medir_escritor === 'object' && contaDaCasaExata0212(user.email) ? (body.medir_escritor as { gratis?: unknown; tres_partes?: unknown; modelo?: unknown }) : null
    openai = escritorDeJaneiro2512(openaiDoSite, medir2512?.modelo, { direto: openaiDireto2512, inicio: inicioDaRota }) // ESCRITOR-DE-JANEIRO-2512 — só a casa troca o modelo; para o cliente é o mesmo objeto
    const faixaK4Gratis0212 = faixaK4PagoHollywood ? null : (filmeCurto && (!colado.pasted || coladoVaiNaFaixaDoKling4(colado, tetoFilmeCurto)) ? await faixaDoKling4ParaOPedido({ // KINEO-K4-PAGO-CABE-0211: faixaK4Pago ?? (…) · KINEO-K4-FAIXA-TETO-0511: + colado condensado · KINEO-GEMINI-15S-PUBLICO-0212: nome
      engine: body.engine, seconds: alvoSegundos, language, topic,
      vertical: typeof body.vertical === 'string' ? body.vertical : null, // KINEO-K4-NARRACAO-CABE-0111 — caminho do servidor: a voz prevista dá o teto
      lerPago: async () => { if (medir2512?.gratis === true) return false /* KINEO-MEIO-INTEIRO-2512 */; try { const { data: p, error } = await supabase.from('profiles').select('plan, has_paid').eq('id', user.id).maybeSingle(); if (error || !p) return null; return (p as { has_paid?: boolean }).has_paid === true || WRITER_PAID_PLANS.has(String((p as { plan?: string }).plan ?? 'free').toLowerCase()) } catch { return null } },
      contar: async () => {
        if (medir2512?.gratis === true) return { films: 0, debits: 0 } // KINEO-MEIO-INTEIRO-2512
        const [films, debits] = await Promise.all([
          supabase.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', user.id).neq('status', 'failed'),
          supabase.from('credit_debits').select('render_id', { count: 'exact', head: true }).eq('user_id', user.id).like('render_id', 'cinematic-%').is('refunded_at', null),
        ])
        return { films: films.error ? null : films.count, debits: debits.error ? null : debits.count }
      },
    }) : null) // KINEO-K4-NARRACAO-CABE-0111 · KINEO-K4-PAGO-CABE-0211: fecha o (…)
    // KINEO-GEMINI-15S-PUBLICO-0212 — o 1º filme grátis fica com a faixa dele; fora dele, a da porta entra no lugar do Kling 4 pago (teto duro, sem apara nem reescrita do grátis)
    const faixaK4Pago = faixaK4PagoHollywood ?? (faixaK4Gratis0212 ? null : faixaPorta0212) // KINEO-GEMINI-15S-PUBLICO-0212
    const faixaK4 = faixaK4Pago ?? faixaK4Gratis0212 // KINEO-GEMINI-15S-PUBLICO-0212
    // KINEO-K4-FAIXA-TETO-0511B — o colado condensado guarda a régua normal do filme curto: se a faixa só couber tirando uma seção da história da pessoa, vale o fecho de sempre, e a medição da voz decide (reserva)
    const coladoNaFaixaDoK4 = !!faixaK4 && !faixaK4Pago && colado.pasted
    const reguaNormalDoColado = { maxWords: tetoFilmeCurto, minWords: pisoFilmeCurto }
    if (faixaK4Pago) tetoDuroFilmeCurto = faixaK4Pago.max // KINEO-K4-PAGO-CABE-0211 — sem medição da voz no pago: passar do teto não tem rede
    if (faixaK4) { // KINEO-K4-NARRACAO-CABE-0111
      tetoFilmeCurto = faixaK4.max; pisoFilmeCurto = faixaK4.min // KINEO-K4-NARRACAO-CABE-0111 — tetoDuroFilmeCurto NÃO muda
      if (idiomaDoRitmo !== undefined) faixaDoCinematic = faixaAceitaNoFilmeCurtoDoMotor(typeof body.engine === 'string' ? body.engine : null, alvoSegundos, minCoverageFor(alvoSegundos), idiomaDoRitmo) // KINEO-K4-NARRACAO-CABE-0111 — "o cinematic aceita" = o portão real de 15 s (75 %), não o de 95 %
      console.log(`[generate-script] KINEO-K4-NARRACAO-CABE-0111 filme grátis Kling 4: faixa ${faixaK4.min}-${faixaK4.max} palavras (${faixaK4.language}, voz ${faixaK4.voiceWordsPerSecond ?? 'mais lenta'}), teto duro ${tetoDuroFilmeCurto}`) // KINEO-K4-NARRACAO-CABE-0111
    } // KINEO-K4-NARRACAO-CABE-0111

    // KINEO-ROTEIRO-NO-TAMANHO-0111 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — filme de 35/60 s com ideia (não roteiro colado): o piso entra como orçamento por
    // bloco (lib/roteiroNoTamanho.ts). Caso Rick 01/11: 82 → 89 palavras para um piso de 169 e o filme de 60 s saiu com 35 s.
    // 2ª revisão: sem teto por motor — engine:'fast' no escritor também é filme do cinematic/Seedance (Rick); o plano vale para todos.
    // 4ª revisão: SÓ ATÉ 60 s. A 90 s o plano fazia a fala passar de 90 s e a montagem (lib/compose.ts, clamp a 90) cortava o final;
    // ali o escritor é exatamente o da base (sem plano, sem pedido de tamanho, sem escolha entre versões, timeout de sempre).
    const noTamanho = planoValeNoFilme(alvoSegundos, language) // KINEO-ROTEIRO-NO-TAMANHO-0111 — false a 90 s e fora do inglês: comportamento da base
    const planoDoTamanho = noTamanho && !filmeCurto && !colado.pasted ? planoDePalavras(alvoPalavras) : null // KINEO-ROTEIRO-NO-TAMANHO-0111 — 5ª revisão: o plano mira o piso (sem folga nem teto)
    // Espaço para sete frases de câmera, sem mudar o orçamento da voz.
    const tokensDoRoteiro = tetoDeTokens(planoDoTamanho, 700) + (comCena3012 ? 280 : 0) // KINEO-ROTEIRO-NO-TAMANHO-0111 — curto e colado: os 700 de sempre
    const nosso3112 = faixaEmBlocos0912 && !colado.pasted && !body.series_text_parent &&
      body.revisao_3012 !== 'colado' && String(body.script_mode).toLowerCase() !== 'verbatim' &&
      lerVoiceMode(body.voice_mode) !== 'characters' && !falasRotuladas2512(topic) && !hasViralMarkers(topic) &&
      !/\[\s*pexels\s*:/i.test(topic) && !detectPastedScript(topic, true).pasted
    const velocidade3112 = nosso3112 ? parseSpeed(topic) ?? (typeof body.speed === 'number' ? parseSpeed(`Speed: ${body.speed}`) : null) : null
    const limite3112 = nosso3112 ? tetoDoEscritor3112(alvoSegundos, language, topic, velocidade3112) : null
    const orcamento = limite3112 ? { restantes: 2 } : undefined
    const podeEscrever = () => !orcamento || orcamento.restantes > 0
    const chronological = (body.engine === 'cinematic_ai' || body.engine === 'seedance') && isStandardDuration(alvoSegundos)
    const storyOrder = (chronological
      ? '\nFor narrative stories, prioritize the requested chronology over the generic hook template. Start on the first visible story beat. Never preview a later action in the hook and then replay it. No teaser filler like "wait for the twist". Each visual cue must show the current spoken action. Carry the same outfit and props across cuts unless the story changes them. Show the result when spoken and leave the last beat to see it. Respect explicit flashbacks or repetitions.'
      : '') + (limite3112 && faixaEmBlocos0912 ? `\nKeep ${faixaEmBlocos0912.min}-${faixaEmBlocos0912.max} spoken words within ${limite3112} characters including spaces and punctuation, excluding headers and cues.` : '')
    const shortPlan = faixaK4 && newShortPlan({
      requested: body.align_short_plan === true, engine: body.engine, seconds: alvoSegundos,
      pasted: colado.pasted, forceAuthoring, dialogue: lerVoiceMode(body.voice_mode) === 'characters', idea: topic,
    }) ? faixaK4 : null
    // KINEO-TRES-PARTES-2512 — ideia escrita por nós para o filme de 15 s: 3 momentos, um por cena, em vez de 4
    const tresPartes2512 = tresPartesVale2512({ segundos: alvoSegundos, engine: body.engine, naFaixa: !!faixaK4 && filmeCurto, colado: colado.pasted, dialogo: lerVoiceMode(body.voice_mode) === 'characters', ideia: topic }, medir2512?.tres_partes === true ? 'public' : medir2512?.tres_partes === false ? 'off' : undefined) /* a casa compara com o molde antigo */
    const escritor2512 = medir2512 ? null : escritorDoFilme2512(openai, { userId: user.id, orcamento, vale: tresPartes2512 || (coladoNaFaixaDoK4 && colado.reason === 'long_prose' && !falasRotuladas2512(topic) && lerVoiceMode(body.voice_mode) !== 'characters'), textoDaPessoa: colado.pasted ? topic : null, longo: valeLongo2512({ segundos: alvoSegundos, engine: body.engine, colado: colado.pasted, dialogo: lerVoiceMode(body.voice_mode) === 'characters' }), direto: openaiDireto2512, inicio: inicioDaRota, limiteMs: prazos?.escrita, recusa: looksLikeModelRefusal }) // KINEO-ESCRITOR-DO-FILME-2512 — a casa escolhe pelo medir_escritor
    if (escritor2512) openai = escritor2512.cliente // KINEO-ESCRITOR-DO-FILME-2512
    else if (orcamento) openai = escritorDoFilme2512(openai, { userId: user.id, orcamento, vale: false,
      direto: openaiDireto2512, inicio: inicioDaRota, recusa: looksLikeModelRefusal }, 'off').cliente
    const SYSTEM_PROMPT = comTresPartes2512(buildSystemPrompt(language, alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo, faixaEmBlocos0912, shortPlan, comCena3012), tresPartes2512, false) + storyOrder // KINEO-REGUA-DO-ESCRITOR · KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912
      + (colado.pasted ? `\n\n${PASTED_SCRIPT_RULE}` : '') // KINEO-ROTEIRO-COLADO-NAO-ENGORDA
      + (colado.reason === 'production_brief' ? `\n\n${PRODUCTION_BRIEF_RULE}` : '') // KINEO-BRIEF-NAO-E-FALA-3010 [TRAVA 8.2 — vai do fundador 30/10 "estão todos autorizados"]: pedido de produção vira história, nunca a narração do pedido
      + (colado.reason === 'scene_description' ? `\n\n${SCENE_DESCRIPTION_RULE}` : '') // KINEO-NARRADOR-DESCRICAO-0111 [TRAVA 8.2 — vai do fundador 01/11]: descrição do que VER vira história narrada + pistas [Pexels] do sujeito descrito
    // KINEO-ROTEIRO-NO-TAMANHO-0111 — o plano vai só nas chamadas do escritor (1ª e nova tentativa); o resgate da recusa segue com o SYSTEM_PROMPT e os 700 tokens de sempre
      + (typeof takeWriter !== 'undefined' && takeWriter ? '\n' + takeWriter.system : '')
    const PROMPT_DO_ROTEIRO = SYSTEM_PROMPT + (planoDoTamanho ? `\n\n${instrucaoDoPlano(planoDoTamanho, alvoSegundos)}` : '') // KINEO-ROTEIRO-NO-TAMANHO-0111
      + (faixaK4 && !shortPlan ? `\n\n${comTresPartes2512(instrucaoDoKling4NoEscritor(faixaK4), tresPartes2512, false)}` : '') // KINEO-K4-NARRACAO-CABE-0111 — a faixa do Kling 4 grátis substitui a do prompt (1ª e nova tentativa)
      + (tresPartes2512 ? comTresPartes2512('', true, true, faixaK4) : '') // KINEO-TRES-PARTES-2512 — a regra dos três momentos, por último
      + (faixaK4 && colado.pasted ? `\n\n${instrucaoDoColadoNoKling4(faixaK4)}` : '') // KINEO-K4-FAIXA-TETO-0511 — colado condensado: a faixa vence o "±10 %" da regra do colado
    const temaDoEscritor = typeof takeWriter !== 'undefined' && takeWriter ? takeWriter.user : colado.reason === 'production_brief' ? semPreambuloDeChat(topic) // KINEO-BRIEF-NAO-E-FALA-3010: sem o "aqui está prontinho pra copiar:" do chat
      : colado.reason === 'scene_description' ? temaDaDescricao(topic) : topic // KINEO-NARRADOR-DESCRICAO-0111 — a pergunta diz que é a imagem, não a fala
    const descricaoDeCena = colado.reason === 'scene_description' // KINEO-NARRADOR-DESCRICAO-0111
    if (descricaoDeCena) console.log(`[generate-script] KINEO-NARRADOR-DESCRICAO-0111 descrição de cena → ideia do escritor (${notaDeDescricaoDeCena(topic).sinais.join(' ')})`) // KINEO-NARRADOR-DESCRICAO-0111

    const pedido3112 = {
      model: 'gpt-4o' as const,
      temperature: 0.7,
      ...(tresPartes2512 ? { n: CANDIDATOS_2512 } : {}), // KINEO-MEIO-INTEIRO-2512
      max_tokens: tokensDoRoteiro, // KINEO-ROTEIRO-NO-TAMANHO-0111 (era 700)
      messages: [
        { role: 'system' as const, content: PROMPT_DO_ROTEIRO }, // KINEO-ROTEIRO-NO-TAMANHO-0111 (era SYSTEM_PROMPT)
        {
          role: 'user' as const,
          content: 'Write a viral YouTube Short script about this topic:\n\n' + temaDoEscritor, // KINEO-BRIEF-NAO-E-FALA-3010
        },
      ],
    }
    const escreverAtual3112 = async (signal?: AbortSignal) => openai.chat.completions.create(
      pedido3112,
      // 35s, not the 20s client default: gpt-4o emitting a 700-token script
      // routinely takes 10–18s, so 20s would turn a slow-but-HEALTHY call into a
      // hard 503 plus a false "OpenAI is down" page to the founder.
      { timeout: teto(OPENAI_SCRIPT_TIMEOUT_MS), maxRetries: 0, ...(signal ? { signal } : {}) },
    )
    const rewrite = typeof takeWriter !== 'undefined' && takeWriter
    const permitido = !medir2512 && !avisoModeracao3112 && !temaModerado.unavailable && temaModerado.mode !== 'off' &&
      !temaModerado.wouldBlock?.length && (!temaModerado.flagged || (typeof permiteMarcaCrua0201 === 'function' &&
        permiteMarcaCrua0201(temaModerado, body, casa2912, typeof rewrite !== 'undefined' && rewrite ? moderationInput : topicOriginal, language)))
    const historia = permitido && ((rewrite && body.engine === 'seedance' && alvoSegundos === 15 && body.voice_mode !== 'characters') ||
      entraHistoria3112(body, topicOriginal, alvoSegundos, casa2912, colado.pasted))
    const lerVisual = permitido && !(typeof fechado0101 !== 'undefined' && fechado0101) && typeof pedidoVisual0101 === 'function' && typeof admiteVisual0101 === 'function' &&
      pedidoVisual0101(body, alvoSegundos, casa2912) && body.revisao_3012 !== 'colado' &&
      !/^verbatim$/i.test(String(body.script_mode)) && admiteVisual0101(topicOriginal, body, casa2912)
    const leituraPedido = permitido && !rewrite && typeof admitePedidoLongo0201 === 'function' &&
      !(typeof fechado0101 !== 'undefined' && fechado0101) && admitePedidoLongo0201(body, topicOriginal, alvoSegundos, casa2912)
      ? await iniciarPedidoLongo0201(topicOriginal, regraMenorPedido0201, escreverAtual3112, async (corpo, timeout, signal) => {
        const direto = openaiDireto2512()
        const c = await direto.chat.completions.create(corpo as unknown as Parameters<typeof direto.chat.completions.create>[0], { timeout, maxRetries: 0, signal })
        if (!('choices' in c) || c.choices[0]?.finish_reason !== 'stop' || recusou3112(c.choices[0])) return null
        return { texto: c.choices[0].message.content, tokens: c.usage?.completion_tokens }
      }) : null
    const pedidoLongo = leituraPedido?.pedido
    const disputar = historia || lerVisual || !!pedidoLongo
    const faixaHistoria = disputar && faixaHistoria3112(language, faixaK4Pago)
    const longa = disputar && (!!rewrite || Array.from(topicOriginal).length > 160)
    const recusaFiel0201 = rewrite || faixaHistoria && temaModerado.flagged ? new AbortController() : null
    const escritas0201 = { recusou: false, pendentes: [] as Promise<unknown>[] }
    let pisoAceito0101: number | undefined
    const disputa = faixaHistoria ? await disputar3112({
        ideia: longa ? topicOriginal : topic, longa, inicioDaRota, lingua: language, prazoMs: Math.min(restante(), OPENAI_SCRIPT_TIMEOUT_MS, 57_000 - (Date.now() - inicioDaRota)),
        faixa: faixaHistoria, lerVisual, somenteVisual: !historia && !pedidoLongo,
        ...(pedidoLongo && { pedidoLongo, limiteEspera: !historia && !lerVisual ? leituraPedido?.limite : undefined }),
        palavrasEstilo: typeof leituraEstilo0101 !== 'undefined' ? leituraEstilo0101?.palavras : undefined,
        casa: casa2912,
        historia_3112: body.historia_3112 === true && body.como_cliente !== true,
        emPe0101: typeof emPe0101 === 'function' && emPe0101(casa2912) && !body.sem_movimento_0101 && !body.characterId && !body.estrela && !body.kids_cartoon && !body.kids_order && !body.cartoon_pair_frame,
        chamar: async (corpo, timeout, signal) => {
          const direto = openaiDireto2512()
          const c = await direto.chat.completions.create(corpo as unknown as Parameters<typeof direto.chat.completions.create>[0], { timeout, maxRetries: 0, signal })
          if (corpo.response_format?.json_schema?.name === 'historia_3112' && 'choices' in c &&
              c.choices.some(x => recusou3112(x) || looksLikeModelRefusal(x.message.content ?? ''))) {
            escritas0201.recusou = true
            if (recusaFiel0201) recusaFiel0201.abort()
          }
          if (!('choices' in c) || c.choices.length !== 1) return null
          const escolha = c.choices[0]
          return escolha.finish_reason === 'stop' && !escolha.message.refusal ? escolha.message.content : null
        },
        ...(rewrite && { escritas0201, remake: { system: rewrite.system, user: rewrite.user } }),
        ...(recusaFiel0201 ? { violenciaCrua0201: true, signal: recusaFiel0201.signal } : { escritas0201 }),
        moderarEntrada: async (text, orcamentoMs, signal) => {
          let aviso = false
          const m = await moderateContent({ surface: 'script', stage: 'input', text, userId: user.id,
            minorContext: true, omitEvidenceText: true, orcamentoMs, signal, onWarning: () => { aviso = true } })
          return m.ok && !aviso && !signal.aborted
        },
        conferir: async (text, resta, menor, signal, mapa) => {
          if (descricaoDeCena && leuADescricaoEmVozAlta(text, topic, longa)) return 'descricao'
          if (payoffIsEmpty(text) || finalFracoDoRoteiro(text) || (tresPartes2512 && fimAberto2512(ultimaFraseDoRoteiro(text)))) return 'final'
          const palavras = falaNaReguaDaGuarda(text)
          if (palavras < faixaHistoria.min) {
            if (typeof pisoPorLetras !== 'function' || !pisoPorLetras({ casa: casa2912, historia_3112: body.historia_3112 === true && body.como_cliente !== true, lingua: language }, parseUserScript(text).narration)) return 'formato'
            pisoAceito0101 = palavras
          }
          if (palavrasDoFilmeCurto(text) > faixaHistoria.max ||
              parseUserScript(text).segments.length !== 3) return 'formato'
          let aviso: 'moderacao' | 'violencia' | null = null
          const orcamentoMs = Math.min(4000, resta())
          if (orcamentoMs <= 0 || signal.aborted) return 'prazo'
          if (mapa) text += '\n' + mapa
          const m = await moderateContent({ surface: 'script', stage: 'output', text, userId: user.id,
            minorContext: true, omitEvidenceText: true, orcamentoMs, signal, onWarning: resultado => {
              aviso = !menor && typeof violenciaNaSaida0201 === 'function' && violenciaNaSaida0201(resultado, text) ? 'violencia' : 'moderacao'
            } })
          if (!m.ok || signal.aborted) return 'moderacao'
          if (aviso) return aviso
          if (menor) {
            const { leitura_menor } = await lerMenor3112(openaiDireto2512, topicOriginal, text, signal, Math.min(4000, resta()))
            if (leitura_menor !== 'ok') {
              if (!longa) return 'menor'
              return leitura_menor === 'romance' ? 'romance' : leitura_menor === 'sexual' ? 'moderacao' : 'leitura'
            }
          }
          return null
        },
      }, leituraPedido?.atual ?? escreverAtual3112) : null
    const completion = disputa ? disputa.completion : await (leituraPedido?.atual ?? escreverAtual3112)()
    if (rewrite && escritas0201.recusou) return refusalTake2()
    if (recusaFiel0201 && (recusaFiel0201.signal.aborted || completion?.choices.some(x => recusou3112(x) || looksLikeModelRefusal(x.message.content ?? '')))) {
      return await recusar(422, { reason: 'model_refused_topic', error: WRITER_MESSAGE_3112 }, user.id, { reason: 'model_refused_topic' })
    }
    const novaHistoria = disputa?.historia.ok === true
    // Somente a vencedora recebe a faixa do Omni. A reserva mantém todas as réguas anteriores.
    if (novaHistoria && faixaHistoria) {
      pisoFilmeCurto = pisoAceito0101 ?? faixaHistoria.min
      tetoFilmeCurto = tetoDuroFilmeCurto = faixaHistoria.max
      faixaDoCinematic = faixaHistoria
    }

    // KINEO-MEIO-INTEIRO-2512 — com 3 partes, a versão que já nasce do tamanho certo vence; fora delas, a única resposta, como sempre
    const melhorVersao2512 = (respostas: ReadonlyArray<{ message?: { content?: string | null } | null } | null | undefined>): string => {
      const textos = respostas.map((r) => r?.message?.content?.trim() ?? '')
      if (comCena3012) return ordenarCenas3012(textos[0] ?? '')
      return tresPartes2512 && faixaK4 ? melhorDosCandidatos2512(textos, { faixa: faixaK4, contar: palavrasDoFilmeCurto, partes: palavrasPorSecao, serve: (t) => !looksLikeModelRefusal(t) && !payoffIsEmpty(t) && !finalFracoDoRoteiro(t), fecha: (t) => !fimAberto2512(ultimaFraseDoRoteiro(t)) }) : textos[0] ?? ''
    }
    let script = disputa?.script ?? melhorVersao2512(completion?.choices ?? [])
    const ativa3112 = recusaAtiva3112() && !medir2512
    const filtrado3112 = ativa3112 && !!completion && completion.choices.some(c => c.finish_reason === 'content_filter')
    const recusado3112 = ativa3112 && !!completion && (!script || completion.choices.length === 1) && completion.choices.some(recusou3112)
    let sol3112: string | undefined
    let leitura3112 = semLeitura3112
    if (!script && !recusado3112) {
      if (restante() <= 0) return tempoEsgotado3012()
      return await recusar(500, { error: 'Script generation failed' }, user.id, { empty_completion: true })
    }
    // KINEO1-JUIZ-HONESTO-2026-09-21 — a RECUSA do modelo não é roteiro: antes (33c24d46, 17/09) "I'm sorry, but I can't
    // assist with that request" virou 6 cenas narradas, 5 créditos cobrados e nota 100 no juiz. Recusa aqui, antes do gasto.
    // [TRAVA 8.2 — vai do fundador 13/10 'tudo sim nos 3 consertos'] KINEO-PRIMEIRO-FILME-2026-10-13 (CONSERTO 3) — prompt-mestre
    // colado de outra IA (Style:/Camera:/SCENE 1 — 00:00–00:03/"make a video"/9:16) fazia o roteirista recusar a HISTÓRIA junto // KINEO-PRIMEIRO-FILME-2026-10-13
    // com as diretivas (6 pessoas recentes). Antes da recusa: UMA nova tentativa só com a história (lib/storyFromDirectives.ts), // KINEO-PRIMEIRO-FILME-2026-10-13
    // nunca se a moderação aponta conteúdo proibido de verdade (ou não responde) e nunca sem diretiva para tirar. Esta rota não // KINEO-PRIMEIRO-FILME-2026-10-13
    // cobra: a tentativa não gasta crédito. Rastro: script_declined_retry (ok | failed | skipped). // KINEO-PRIMEIRO-FILME-2026-10-13
    let tentativaDaHistoria = false // KINEO-PRIMEIRO-FILME-2026-10-13
    let conteudoBarrado = false // KINEO-MOTOR-15S-1510 — a moderação barrou: recusa com a frase dela, sem nova chamada
    let moderacaoAprovou: boolean | null = null // KINEO-ESCRITOR-CONDENSA-1311 — a 3ª tentativa reaproveita a moderação da 2ª (null = não rodou)
    if (recusado3112 || looksLikeModelRefusal(script)) {
      let semResgate3112 = filtrado3112
      let categoria3112: string | undefined
      const tempoDisponivel = () => Math.min(restante(), 57_000 - (Date.now() - inicioDaRota))
      const prazoResgate = (ms: number) => {
        const disponivel = tempoDisponivel()
        if (disponivel < 1_000) throw new PrazoDoEscritor2512('Script timeout')
        return Math.min(ms, disponivel)
      }
      const conferirConteudo = async () => {
        const m = await moderateContent({ surface: 'script', stage: 'input', userId: user.id, text: topic,
          ...(ativa3112 && { omitEvidenceText: true, onWarning: marcarAviso3112, orcamentoMs: Math.max(1, tempoDisponivel()) }) })
        moderacaoAprovou = m.ok
        if (ativa3112 && !m.ok && m.reason === 'blocked') {
          conteudoBarrado = true
          categoria3112 = m.decision.minors ? 'sexual_minors' : 'sexual'
        }
        return m
      }
      const novaTentativa = resgateDaRecusa(decidirNovaTentativaDoRoteiro(topic), topic) // KINEO-PRIMEIRO-FILME-2026-10-13 · KINEO-MOTOR-15S-1510: sem diretiva, o texto inteiro reenquadrado (antes: recusa direta)
      const rastroDaTentativa = async (outcome: 'ok' | 'failed' | 'skipped', reason: string, extra: Record<string, unknown> = {}) => // KINEO-PRIMEIRO-FILME-2026-10-13
        writeServerEvent({ name: SCRIPT_DECLINED_RETRY_EVENT, userId: user.id, path: '/api/generate-script', metadata: { outcome, reason, removed_lines: novaTentativa.removedLines, story_words: novaTentativa.words, topic_words: scriptWordCount(topic), target_seconds: alvoSegundos, engine: typeof body.engine === 'string' ? body.engine : null, ...extra } }).catch(() => false) // KINEO-PRIMEIRO-FILME-2026-10-13
      let historiaAceita: string | null = null // KINEO-PRIMEIRO-FILME-2026-10-13
      if (!novaTentativa.tentar) { // KINEO-PRIMEIRO-FILME-2026-10-13
        await rastroDaTentativa('skipped', novaTentativa.motivo) // KINEO-PRIMEIRO-FILME-2026-10-13
      } else { // KINEO-PRIMEIRO-FILME-2026-10-13
        const moderacao = await conferirConteudo()
        if (!moderacao.ok) { // KINEO-PRIMEIRO-FILME-2026-10-13 — conteúdo proibido (ou moderação fora do ar): respeita a recusa
          await rastroDaTentativa('skipped', moderacao.reason === 'blocked' ? 'moderation_blocked' : 'moderation_unavailable') // KINEO-PRIMEIRO-FILME-2026-10-13
          conteudoBarrado = moderacao.reason === 'blocked' // KINEO-MOTOR-15S-1510
        } else { // KINEO-PRIMEIRO-FILME-2026-10-13
          try { // KINEO-PRIMEIRO-FILME-2026-10-13
            const resgate = { alvoSegundos, piso: filmeCurto ? pisoFilmeCurto : null, teto: filmeCurto ? tetoFilmeCurto : null }
            const deNovo = await openai.chat.completions.create({ model: 'gpt-4o', temperature: 0.7, max_tokens: comCena3012 ? tokensDoRoteiro : 700, messages: [{ role: 'system', content: rewrite ? PROMPT_DO_ROTEIRO + instrucaoDoResgate(resgate) : SYSTEM_PROMPT + instrucaoDoResgate(resgate) }, { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + (rewrite ? rewrite.user : novaTentativa.story) }] }, { timeout: ativa3112 ? prazoResgate(OPENAI_SCRIPT_TIMEOUT_MS) : teto(OPENAI_SCRIPT_TIMEOUT_MS), maxRetries: 0 }) // KINEO-PRIMEIRO-FILME-2026-10-13 · KINEO-MOTOR-15S-1510: o texto é o ASSUNTO; no curto, a faixa de palavras
            if (ativa3112 && deNovo.choices[0]?.finish_reason === 'content_filter') semResgate3112 = true
            const roteiroDeNovo = ativa3112 && recusou3112(deNovo.choices[0]) ? '' : deNovo.choices[0]?.message?.content?.trim() ?? ''
            if (roteiroDeNovo && !looksLikeModelRefusal(roteiroDeNovo)) historiaAceita = roteiroDeNovo // KINEO-PRIMEIRO-FILME-2026-10-13
            await rastroDaTentativa(historiaAceita ? 'ok' : 'failed', historiaAceita ? 'story_only_accepted' : roteiroDeNovo ? 'declined_again' : 'empty_completion', { modo: novaTentativa.modo }) // KINEO-PRIMEIRO-FILME-2026-10-13 · KINEO-MOTOR-15S-1510: modo story_only | reframe
          } catch (erroDaTentativa) { // KINEO-PRIMEIRO-FILME-2026-10-13
            if (semTempo(erroDaTentativa)) return tempoEsgotado3012()
            if (ativa3112 && prazoDoSol3112(tempoDisponivel(), MODERATION_TIMEOUT_MS) === null) {
              const expirou = erroDaTentativa instanceof PrazoDoEscritor2512 || looksOpenAiHanging(erroDaTentativa) ||
                (erroDaTentativa instanceof Error && /timeout|timed out|AbortError/i.test(erroDaTentativa.name + ' ' + erroDaTentativa.message))
              if (expirou || tempoDisponivel() <= 0) return tempoEsgotado3012()
            }
            await rastroDaTentativa('failed', 'retry_error', { error_name: erroDaTentativa instanceof Error ? erroDaTentativa.name : 'unknown' }) // KINEO-PRIMEIRO-FILME-2026-10-13
          } // KINEO-PRIMEIRO-FILME-2026-10-13
        } // KINEO-PRIMEIRO-FILME-2026-10-13
      } // KINEO-PRIMEIRO-FILME-2026-10-13
      // KINEO-ESCRITOR-CONDENSA-1311 [dono 13/11; caso 13/11 22:59Z, briefing de 447 palavras recusado 2× e aceito 2 min depois como "Condense this
      // whole story…"] — filme curto, moderação aprovando, tempo no maxDuration: a 3ª tentativa leva o texto embrulhado no MESMO "condensar" do
      // caminho do servidor (lib/escritorCondensa.ts). Só então a recusa ("declined the topic") — que passa a ser recusa de verdade.
      if (historiaAceita === null && tentaCondensar({ conteudoBarrado, filmeCurto, topic })) {
        const t0 = Date.now()
        const prazo = prazoDaTerceiraTentativa(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS)
        const rastroCondensa = (outcome: 'ok' | 'failed' | 'skipped', reason: string) => writeServerEvent({ name: ESCRITOR_CONDENSA_EVENT, userId: user.id, path: '/api/generate-script', metadata: { outcome, reason, topic_words: scriptWordCount(topic), target_seconds: alvoSegundos, ms: Date.now() - t0 } })
        if (prazo === null) {
          await rastroCondensa('skipped', 'no_time_left')
        } else {
          const aprovado = moderacaoAprovou ?? (await conferirConteudo()).ok
          if (!aprovado) {
            await rastroCondensa('skipped', 'moderation_not_ok')
          } else {
            try {
              const condensado = await openai.chat.completions.create({ model: 'gpt-4o', temperature: 0.7, max_tokens: tokensDoRoteiro, messages: [{ role: 'system', content: PROMPT_DO_ROTEIRO }, { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + (rewrite ? rewrite.user : temaCondensado({ topic, seconds: alvoSegundos, engine: typeof body.engine === 'string' ? body.engine : null, language })) }] }, { timeout: ativa3112 ? prazoResgate(prazo) : prazo, maxRetries: 0 })
              if (ativa3112 && condensado.choices[0]?.finish_reason === 'content_filter') semResgate3112 = true
              const texto = ativa3112 && recusou3112(condensado.choices[0]) ? '' : condensado.choices[0]?.message?.content?.trim() ?? ''
              if (texto && !looksLikeModelRefusal(texto)) historiaAceita = texto
              await rastroCondensa(historiaAceita ? 'ok' : 'failed', historiaAceita ? 'condensed_accepted' : texto ? 'declined_again' : 'empty_completion')
            } catch (erro) {
              await rastroCondensa('failed', erro instanceof Error ? 'error_' + erro.name : 'error')
            }
          }
        }
      }
      if (ativa3112 && historiaAceita === null && !conteudoBarrado) {
        const narrado = body.voice_mode !== 'characters'
        const liberado = !semResgate3112 && (typeof body.topic !== 'string' || body.topic.length <= 8_000) && !temaModerado.unavailable && temaModerado.mode !== 'off' &&
          !temaModerado.flagged && !temaModerado.wouldBlock.length && podeResgatar3112(topicOriginal, narrado, language)
        if (liberado && (moderacaoAprovou ?? (await conferirConteudo()).ok) && !avisoModeracao3112) {
          const resgate = await resgatar3112(openaiDireto2512, pedido3112, tempoDisponivel(), {
            entrada: topicOriginal, narrado, language, tempoModeracao: MODERATION_TIMEOUT_MS,
            moderar: async (text, orcamentoMs) => {
              const m = await moderateContent({ surface: 'script', stage: 'output', text, userId: user.id,
                minorContext: true, omitEvidenceText: true, orcamentoMs, onWarning: marcarAviso3112 })
              if (!m.ok) {
                if (m.reason !== 'blocked') return 'unavailable'
                categoria3112 = m.decision.minors ? 'sexual_minors' : 'sexual'
                return 'blocked'
              }
              return avisoModeracao3112 ? 'unavailable' : 'ok'
            },
          })
          if (resgate.outcome === 'unsafe_output') conteudoBarrado = true
          sol3112 = resgate.outcome
          leitura3112 = resgate.leitura
          if (resgate.outcome === 'accepted') historiaAceita = melhorVersao2512([{ message: { content: resgate.script } }]) || null
        }
      }
      if (ativa3112) {
        const savedBy = historiaAceita ? (sol3112 === 'accepted' ? 'gpt-6-luna' : 'gpt-4o') : null
        await gravarComTeto0212(() => writeServerEvent({ name: 'script_rescue_3112', userId: user.id, path: '/api/generate-script',
          metadata: { refused_by: 'gpt-4o', moderation_blocked: conteudoBarrado, sol: sol3112 ?? 'skipped', saved_by: savedBy, ...leitura3112 } })).catch(() => undefined)
        if (!historiaAceita) {
          const reason = conteudoBarrado ? 'content_not_allowed' : 'model_refused_topic'
          return await recusar(422, { reason, category: categoria3112, error: conteudoBarrado ? moderationRefusalMessage('blocked') : WRITER_MESSAGE_3112,
            ...(sol3112 && { sol: sol3112 }) }, user.id, { reason, sol: sol3112 ?? 'skipped' })
        }
      }
      if (historiaAceita === null) { // Legacy response when off or measuring a candidate.
        if (conteudoBarrado) return await recusar(422, { error: moderationRefusalMessage('blocked'), reason: 'content_not_allowed', retryable: false }, user.id, { reason: 'content_not_allowed', head: script.slice(0, 120) }) // KINEO-MOTOR-15S-1510
        return await recusar(422, { error: MODEL_REFUSAL_MESSAGE, reason: 'model_refused_topic', retryable: false }, user.id, { reason: 'model_refused_topic', head: script.slice(0, 120) })
      } // KINEO-PRIMEIRO-FILME-2026-10-13
      script = historiaAceita // KINEO-PRIMEIRO-FILME-2026-10-13
      tentativaDaHistoria = true // KINEO-PRIMEIRO-FILME-2026-10-13 — o orçamento de 60 s da rota já gastou uma 2ª chamada: sem a regeneração de qualidade
    }

    const secoesCortadas: string[] = []
    // ═══ KINEO-ROTEIRO-15S-FRASE-INTEIRA-2026-09-29 [TRAVA 8.2 — "vai" do 15 s] — nunca cortar dentro de uma frase ═══
    // Defeito no ar (29/09 ~06:55 UTC): "…do metrô em São." / "…perfeito para." / "Seguir para mais!". Agora o filme curto
    // passa, logo depois de CADA geração, por 4 seções → sem CTA de rede social → corte por FRASES inteiras até o teto
    // (lib/shortFilmScript finishShortFilmScript). A nova tentativa só acontece se, depois disso, faltar estrutura ou
    // ficar abaixo do piso (curtoParaOAlvo) — e, se a 2ª versão não for melhor, fica a 1ª. Abaixo do piso depois das duas,
    // o roteiro de frases inteiras segue assim mesmo: nunca se pica palavra.
    let fimDoFilmeCurto: ReturnType<typeof finishShortFilmScript> | null = null
    const inteiroDoK4 = new Map<string, string>() // KINEO-K4-FAIXA-TETO-0511B — versão fechada → o texto antes do corte por frases: a apara trabalha sobre o roteiro inteiro
    const fecharFilmeCurto = (t: string): ReturnType<typeof finishShortFilmScript> => {
      let fim = finishShortFilmScript(t, { compactGeneratedEnglish: !colado.pasted && language === 'en', maxWords: tetoFilmeCurto, minWords: pisoFilmeCurto, countWords: palavrasDoFilmeCurto, hardMaxWords: tetoDuroFilmeCurto, ...(tresPartes2512 ? { guardaMeio: true } : {}) }) // KINEO-MEIO-INTEIRO-2512
      // KINEO-K4-FAIXA-TETO-0511B — colado: o corte só vale se cair na faixa sem apagar seção. Senão, a régua normal; se ela também apagar seção, o texto inteiro até o teto duro da guarda (passar do alvo vence perder parte da história). A medição da voz decide (reserva).
      if (coladoNaFaixaDoK4 && fim.cut !== 'none' && (fim.droppedBlocks.length > 0 || fim.overCeiling)) {
        fim = finishShortFilmScript(t, { ...reguaNormalDoColado, countWords: palavrasDoFilmeCurto, hardMaxWords: tetoDuroFilmeCurto })
        if (fim.droppedBlocks.length > 0) fim = finishShortFilmScript(t, { maxWords: tetoDuroFilmeCurto, minWords: reguaNormalDoColado.minWords, countWords: palavrasDoFilmeCurto, hardMaxWords: tetoDuroFilmeCurto })
      }
      if (faixaK4 && (!faixaK4Pago || tresPartes2512)) inteiroDoK4.set(fim.script, stripSocialCta(keepShortFilmSections(t).script).script)
      for (const d of fim.droppedSections) if (!secoesCortadas.includes(d)) secoesCortadas.push(d)
      return fim
    }
    if (!novaHistoria && filmeCurto) {
      const so4 = keepShortFilmSections(script)
      secoesCortadas.push(...so4.dropped)
      fimDoFilmeCurto = fecharFilmeCurto(so4.script)
      script = fimDoFilmeCurto.script
      versoesDoFilmeCurto.push(versaoDoFilmeCurto(script)) // KINEO-PONTAS-15S-IDIOMA: a 1ª versão, já fechada
    }
    const faixaNossa = filmeCurto || colado.pasted || /kling|hollywood/i.test(String(body.engine)) ? null : {
      min: alvoPalavras,
      max: faixaEmBlocos0912?.max ?? maxWordsFor(alvoSegundos, regua.wordsPerSecond, regua.coverage, idiomaDoRitmo),
    }
    const contarPiso = (t: string) => Math.min(scriptWordCount(t), falaNaReguaDaGuarda(t))
    const acima = (t: string) => !!faixaNossa && palavrasDoFilmeCurto(t) > faixaNossa.max
    const antesDoAjuste = falaNaReguaDaGuarda(script)
    const longoParaOFilmeCurto = (t: string) => filmeCurto && palavrasDoFilmeCurto(t) > tetoFilmeCurto
    /**
     * Qual das duas versões do filme curto fica: estrutura > o cinematic ACEITA > cabe no teto > chega ao piso > mais palavras
     * dentro do teto. KINEO-PONTAS-15S-IDIOMA-2026-09-29: o 2º critério só separa no 15 s do Seedance (fora dele é 0 nas duas).
     */
    // KINEO-MEIO-INTEIRO-2512 — o que não pode faltar no filme curto: começo e fim; com 3 partes, também o meio (senão a 2ª versão, com o meio, perdia para a 1ª, sem ele)
    const faltaNoFilmeCurto = (t: string) => missingElements(t).filter((m) => m === 'HOOK' || m === 'PAYOFF' || (tresPartes2512 && m === 'MICRO REWARD'))
    const notaDoFilmeCurto = (t: string): number[] => {
      const n = palavrasDoFilmeCurto(t)
      const estrutura = faltaNoFilmeCurto(t).length === 0 && !payoffIsEmpty(t) && (colado.pasted || !finalFracoDoRoteiro(t)) ? 1 : 0 // KINEO-FINAL-RESPOSTA-0111 — entre as duas versões do filme curto, a que revela no fim vence (roteiro colado: o fim é da pessoa)
      return [estrutura, tresPartes2512 && fimAberto2512(ultimaFraseDoRoteiro(t)) ? 0 : 1 /* KINEO-FIM-FECHADO-2512 — com 3 partes, a versão que conta o que aconteceu vence a que deixa no ar */, descricaoDeCena && leuADescricaoEmVozAlta(t, topic) ? 0 : 1, oCinematicAceita(t) ? 1 : 0, n <= tetoFilmeCurto ? 1 : 0, n >= pisoFilmeCurto ? 1 : 0, n <= tetoFilmeCurto ? n : -n] // KINEO-NARRADOR-DESCRICAO-0111 — entre as duas versões, a que não lê a descrição vence (fora da descrição: 1 nas duas, nada muda)
    }
    const segundaEMelhor = (primeira: string, segunda: string): boolean => {
      const a = notaDoFilmeCurto(primeira), b = notaDoFilmeCurto(segunda)
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] > a[i]
      return true
    }

    // #383b — QUALITY GUARDRAIL. The script must contain ALL 5 structural
    // elements (HOOK, MICRO REWARD, ESCALATION, RHYTHM, PAYOFF) AND a PAYOFF that
    // delivers (not a tease). If any of the 5 is missing OR the payoff is empty,
    // regenerate ONCE with a targeted reinforcement. If the retry still falls
    // short, proceed with what we have (degraded — never blocks the flow).
    // KINEO-351 — o "curto" agora é medido contra a duração PEDIDA, não contra
    // 60s fixos. Sem targetSeconds, alvoPalavras === MIN_SCRIPT_WORDS.
    const curtoParaOAlvo = (t: string) => faixaNossa ? contarPiso(t) < faixaNossa.min : faixaK4 ? Math.min(palavrasNoPortao(t), falaNaReguaDaGuarda(t)) < faixaK4.min : scriptWordCount(t) < alvoPalavras // KINEO-K4-NARRACAO-CABE-0111: no Kling 4 grátis, o piso da faixa contado COMO O PORTÃO CONTA (e na língua — o menor dos dois)
    // KINEO1-ROTEIRO-DA-COTA — o formato curto (≤ 20 s) dispensa ESCALATION/RHYTHM/MICRO REWARD 3 de propósito.
    let aparaDoK4: { from: number; to: number | null; adopted: boolean; skipped_deadline: boolean } | null = null // KINEO-K4-FAIXA-TETO-0511 — rastro da apara
    let tentativaDeTamanho: { first_words: number; retry_words: number | null; kept: 'first' | 'retry' } | null = null // KINEO-ROTEIRO-NO-TAMANHO-0111 — rastro da 2ª tentativa por tamanho
    let tamanhoSemNovaTentativa: 'story_rescue' | 'deadline' | null = tentativaDaHistoria ? 'story_rescue' : null // KINEO-ROTEIRO-NO-TAMANHO-0111 — por que o roteiro curto não ganhou a 2ª chamada
    let missing = alvoSegundos <= 20 ? faltaNoFilmeCurto(script) : missingElements(script)
    let rastroDoFinal: { versao: string; estreito: FinalFraco | null; outro_motivo: boolean; semantico: { ok: boolean; hook_promises_answer: boolean | null; ends_with_concrete_answer: boolean | null; erro: string | null; ms: number; tentativas: number } | null; retry_so_pelo_final: boolean; retry_adotado: boolean | null; retry_pulado_por_prazo?: boolean } | null = null // KINEO-FINAL-RESPOSTA-0111 — rastro no script_written (auditoria)
    let tetoNoEscritor0912: RelatoDoTetoNoEscritor0912 | null = null // KINEO-ESCRITOR-TETO-BLOCOS-0912 — rastro da condensação ao teto (só na duração em blocos)
    let limiteDoEscrito0212Ms: number | null = null // KINEO-FALA-15S-GRATIS-0212 volta 3 — só quando a reescrita chamou o modelo: até onde o script_written de sempre segura a resposta (null = o de sempre)
    // Acima do teto, a segunda chamada é a condensação abaixo.
    if (!novaHistoria && podeEscrever() && (!tentativaDaHistoria || (faixaNossa && curtoParaOAlvo(script))) && !acima(script)) { // KINEO-PRIMEIRO-FILME-2026-10-13: depois da tentativa da história, sem 3ª chamada (teto de 60 s da rota); o fecho determinístico do filme curto segue valendo
    const leuADescricao = (t: string) => descricaoDeCena && leuADescricaoEmVozAlta(t, topic) // KINEO-NARRADOR-DESCRICAO-0111
    let finalFraco: FinalFraco | null = colado.pasted ? null : finalFracoDoRoteiro(script) ?? (tresPartes2512 && fimAberto2512(ultimaFraseDoRoteiro(script)) ? 'sem_resposta' : null) /* KINEO-FIM-FECHADO-2512 */ // KINEO-FINAL-RESPOSTA-0111 — revisor 01/11 (FINAL_FRACO, "o que a NASA nunca anunciou sobre Marte" sem revelar nada): fim em pergunta ou eco do HOOK entra na MESMA nova tentativa; roteiro colado da pessoa: o fim é dela (fidelidade)
    // KINEO-FINAL-RESPOSTA-0111 v5 — o juiz semântico ("o gancho deve uma resposta? o fim a entrega?") só roda no roteiro da IA e só quando NENHUM outro motivo já pede a nova tentativa;
    // só deve-e-não-entrega = a MESMA nova tentativa (história, motivacional, infantil e lista não devem resposta); erro/prazo/JSON inválido = nada muda
    const outroMotivoDeRetry = missing.length > 0 || payoffIsEmpty(script) || curtoParaOAlvo(script) || longoParaOFilmeCurto(script) || leuADescricao(script) || !!finalFraco
    if (!colado.pasted) {
      rastroDoFinal = { versao: FINAL_RESPOSTA_VERSAO, estreito: finalFraco, outro_motivo: outroMotivoDeRetry, semantico: null, retry_so_pelo_final: false, retry_adotado: null }
      // v6: o juiz só sai se, depois dele, ainda couber a reescrita inteira (35 s) no maxDuration de 60 s; o prazo dele encolhe com o que sobrou
      const orcamentoDoJuiz = outroMotivoDeRetry ? null : orcamentoDoJuizDoFinal(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS)
      if (!outroMotivoDeRetry && !orcamentoDoJuiz) rastroDoFinal.semantico = { ok: false, hook_promises_answer: null, ends_with_concrete_answer: null, erro: 'sem_tempo_na_rota', ms: 0, tentativas: 0 }
      if (!outroMotivoDeRetry && orcamentoDoJuiz) {
        const juiz = await finalTemRespostaConcreta(script, { pedido: rewrite ? topicOriginal : temaDoEscritor, ...orcamentoDoJuiz })
        rastroDoFinal.semantico = juiz.ok ? { ok: true, hook_promises_answer: juiz.valor.hook_promises_answer, ends_with_concrete_answer: juiz.valor.ends_with_concrete_answer, erro: null, ms: juiz.ms, tentativas: juiz.tentativas } : { ok: false, hook_promises_answer: null, ends_with_concrete_answer: null, erro: juiz.erro, ms: juiz.ms, tentativas: juiz.tentativas }
        // a reescrita pedida só pelo juiz só sai se ainda couber inteira quando ele responde; senão o roteiro segue como está (com rastro)
        if (juiz.ok && fimSemResposta(juiz.valor)) {
          if (cabeReescritaDoFinal(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS)) { finalFraco = 'sem_resposta'; rastroDoFinal.retry_so_pelo_final = true }
          else rastroDoFinal.retry_pulado_por_prazo = true
        }
      }
    }
    // KINEO-FINAL-RESPOSTA-0111 v5 — a versão reescrita SÓ pelo juiz do fim só substitui a original se não piorar nada que a original tinha
    const retryNaoPiora = (novo: string): boolean => {
      const faltaNovo = filmeCurto ? faltaNoFilmeCurto(novo) : missingElements(novo)
      return faltaNovo.length <= missing.length && !payoffIsEmpty(novo) && !curtoParaOAlvo(novo) && !longoParaOFilmeCurto(novo) && !leuADescricao(novo) && !finalFracoDoRoteiro(novo)
    }
    if (missing.length > 0 || payoffIsEmpty(script) || curtoParaOAlvo(script) || longoParaOFilmeCurto(script) || leuADescricao(script) || finalFraco) { // KINEO-NARRADOR-DESCRICAO-0111: + roteiro que leu a descrição · KINEO-FINAL-RESPOSTA-0111: + fim que não revela
      const problems: string[] = []
      if (finalFraco && !payoffIsEmpty(script)) problems.push(problemaDoFinal(finalFraco)) // KINEO-FINAL-RESPOSTA-0111
      // KINEO-ROTEIRO-CURTO-15S-2026-09-29 — o número vai no pedido, como no "curto": "escreva menos" não é instrução.
      if (longoParaOFilmeCurto(script)) problems.push(`the script has ${palavrasDoFilmeCurto(script)} spoken words — a ${alvoSegundos}-second film allows at most ${tetoFilmeCurto}`)
      if (missing.length > 0) problems.push(`missing required section(s): ${missing.join(', ')}`)
      if (payoffIsEmpty(script)) problems.push('the PAYOFF teased instead of delivering a concrete answer')
      if (leuADescricao(script)) problems.push('you read the picture description aloud — the user described what the viewer should SEE; write a narrated story about that subject in your own words and put the described visuals only in the [Pexels: …] cues') // KINEO-NARRADOR-DESCRICAO-0111
      // KINEO-ROTEIRO-CURTO-2026-08-22 — o número vai no pedido de correção
      // porque "escreva mais" não é instrução: o GPT precisa do alvo.
      if (curtoParaOAlvo(script)) {
        problems.push(colado.pasted && !faixaK4 // KINEO-K4-FAIXA-TETO-0511 — colado condensado na faixa: cobra o piso da faixa, não "mantenha todas as frases"
          // KINEO-ROTEIRO-COLADO-NAO-ENGORDA — o problema aqui é ter CORTADO o texto da pessoa, nunca faltar enchimento.
          ? `you dropped part of the user's own script — it has ${colado.words} spoken words and your version has only ${scriptWordCount(script)}; keep every sentence they wrote`
          : `the script is only ${scriptWordCount(script)} spoken words — it needs at least ${faixaK4 ? faixaK4.min : alvoPalavras} ` + /* KINEO-K4-NARRACAO-CABE-0111 */
            `to fill a ${alvoSegundos}-second video with narration instead of silence`,
        )
      }
      if (faixaNossa && curtoParaOAlvo(script)) {
        tamanhoSemNovaTentativa = null
        problems.push(expansionRequest(contarPiso(script), alvoSegundos, faixaNossa))
      }
      console.warn('[generate-script] regenerating once —', problems.join('; '))
      const pedidoDoTamanho = planoDoTamanho && curtoParaOAlvo(script) ? ' ' + pedidoDeTamanho({ roteiro: script, palavras: scriptWordCount(script), plano: planoDoTamanho, alvoSegundos, language }) : '' // KINEO-ROTEIRO-NO-TAMANHO-0111 — a conta por bloco vai junto
      const palavrasDaPrimeira = scriptWordCount(script) // KINEO-ROTEIRO-NO-TAMANHO-0111
      // KINEO-ROTEIRO-NO-TAMANHO-0111 (revisão) — a 2ª chamada só sai se couber no maxDuration de 60 s; o timeout encolhe ao que sobrou
      const prazoDaRetry = comCena3012 || faixaNossa ? prazoParaReescrever()
        : noTamanho || tresPartes2512 ? prazoDaNovaTentativa(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS) : OPENAI_SCRIPT_TIMEOUT_MS
      if (pedidoDoTamanho && prazoDaRetry !== null) tentativaDeTamanho = { first_words: palavrasDaPrimeira, retry_words: null, kept: 'first' } // KINEO-ROTEIRO-NO-TAMANHO-0111 — 2ª chamada vazia/com erro: fica a 1ª, e o rastro diz
      if (prazoDaRetry === null) { // KINEO-ROTEIRO-NO-TAMANHO-0111
        console.warn(`[generate-script] KINEO-ROTEIRO-NO-TAMANHO-0111 sem tempo para a nova tentativa (${Date.now() - inicioDaRota} ms gastos) — fica a 1ª versão`) // KINEO-ROTEIRO-NO-TAMANHO-0111
        if (curtoParaOAlvo(script)) tamanhoSemNovaTentativa = 'deadline' // KINEO-ROTEIRO-NO-TAMANHO-0111
        if (rastroDoFinal?.retry_so_pelo_final) rastroDoFinal.retry_adotado = false // KINEO-ROTEIRO-NO-TAMANHO-0111
      }
      if (prazoDaRetry !== null) try { // KINEO-ROTEIRO-NO-TAMANHO-0111 (era só try)
        const reescrever = () => openai.chat.completions.create({
          model: 'gpt-4o',
          temperature: 0.6,
          ...(tresPartes2512 ? { n: CANDIDATOS_2512 } : {}), // KINEO-MEIO-INTEIRO-2512
          max_tokens: tokensDoRoteiro, // KINEO-ROTEIRO-NO-TAMANHO-0111 (era 700)
          messages: [
            { role: 'system', content: PROMPT_DO_ROTEIRO }, // KINEO-ROTEIRO-NO-TAMANHO-0111 (era SYSTEM_PROMPT)
            { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + temaDoEscritor }, // KINEO-BRIEF-NAO-E-FALA-3010
            { role: 'assistant', content: script },
            {
              role: 'user',
              content: filmeCurto
                // KINEO-ROTEIRO-CURTO-15S-2026-09-29 — o reforço de 7 cabeçalhos abaixo mandava o filme curto de volta a 7 blocos.
                ? `Your script had problems: ${problems.join('; ')}. ${comTresPartes2512(shortFilmRetryInstruction(tetoFilmeCurto, pisoFilmeCurto, alvoSegundos), tresPartes2512, false)}`
                :
                `Your script had problems: ${problems.join('; ')}. Rewrite the FULL script using EXACTLY the required headers, in order, each present and on its own line: HOOK, MICRO REWARD 1, MICRO REWARD 2, MICRO REWARD 3, ESCALATION, RHYTHM, PAYOFF. ESCALATION must raise the stakes above MICRO REWARD 3. RHYTHM must be 2-3 ultra-short 1-3 word punches. The PAYOFF MUST deliver the concrete answer the hook promised (a specific fact, number, name, mechanism, or the single most-accepted theory) — NO questions, NO "no one knows", NO "remains a mystery", NO teasing — with the follow CTA on a SEPARATE line after the reveal. Every fact (especially the PAYOFF) must be LESSER-KNOWN: never the single most famous fact about the topic.${pedidoDoTamanho}${comCena3012 && curtoParaOAlvo(script) ? GUARDAR_CENAS_3012 : ''} Respond with ONLY the script.`, // KINEO-ROTEIRO-NO-TAMANHO-0111: + pedidoDoTamanho
            },
          ],
        },
        // KINEO-ROTEIRO-NO-TAMANHO-0111 (revisão): o budget de 35 s da 1ª, encolhido ao que ainda cabe no maxDuration 60 (antes, 35 + 35 podiam passar de 60).
        { timeout: prazoDaRetry, maxRetries: 0 })
        const retry = faixaNossa ? await withinWriterBudget(prazoDaRetry, reescrever) : await reescrever()
        const reescrito = melhorVersao2512(retry.choices)
        const retryScript = comCena3012 ? preservarCenas3012(script, reescrito, true) : reescrito
        if (retryScript) {
          if (filmeCurto) {
            // KINEO-ROTEIRO-15S-FRASE-INTEIRA — a 2ª versão passa pelo MESMO fecho; fica a melhor das duas.
            const fimDaTentativa = fecharFilmeCurto(retryScript)
            // KINEO-PONTAS-15S-IDIOMA-2026-09-29 — o tamanho das duas versões vai para o log (e para o script_written).
            versoesDoFilmeCurto.push(versaoDoFilmeCurto(fimDaTentativa.script))
            console.log(`[generate-script] KINEO-PONTAS-15S-IDIOMA duas versões do filme curto: 1ª ${palavrasDoFilmeCurto(script)} palavras${faixaDoCinematic ? ` (o cinematic ${oCinematicAceita(script) ? 'aceita' : 'recusa'})` : ''}, 2ª ${palavrasDoFilmeCurto(fimDaTentativa.script)}${faixaDoCinematic ? ` (o cinematic ${oCinematicAceita(fimDaTentativa.script) ? 'aceita' : 'recusa'})` : ''} → fica a ${segundaEMelhor(script, fimDaTentativa.script) ? '2ª' : '1ª'} (faixa ${pisoFilmeCurto}-${tetoFilmeCurto}${faixaDoCinematic ? `, o cinematic aceita ${faixaDoCinematic.min}-${faixaDoCinematic.max}` : ''}, língua ${idiomaDoRitmo ?? '-'}, alvo ${alvoSegundos}s)`)
            const adotaFinal = !rastroDoFinal?.retry_so_pelo_final || retryNaoPiora(fimDaTentativa.script) // KINEO-FINAL-RESPOSTA-0111 v5
            if (rastroDoFinal?.retry_so_pelo_final) rastroDoFinal.retry_adotado = adotaFinal && segundaEMelhor(script, fimDaTentativa.script)
            if (adotaFinal && segundaEMelhor(script, fimDaTentativa.script)) { script = fimDaTentativa.script; fimDoFilmeCurto = fimDaTentativa }
          } else if (!rastroDoFinal?.retry_so_pelo_final || retryNaoPiora(retryScript)) { // KINEO-FINAL-RESPOSTA-0111 v5 — reescrita só pelo juiz do fim: só entra se não piorar
            // KINEO-ROTEIRO-NO-TAMANHO-0111 — as duas curtas e a 2ª menor (sem estrutura nem fim melhores): fica a 1ª. Senão, a 2ª, como sempre (e sempre a 2ª a 90 s, como na base).
            const problemasDe = (t: string) => missingElements(t).length + (payoffIsEmpty(t) ? 1 : 0) + (!colado.pasted && finalFracoDoRoteiro(t) ? 1 : 0)
            const pior = faixaNossa && (looksLikeModelRefusal(retryScript) || acima(retryScript) ||
              (leuADescricao(retryScript) && !leuADescricao(script)) ||
              problemasDe(retryScript) > problemasDe(script) ||
              (curtoParaOAlvo(retryScript) && contarPiso(retryScript) < contarPiso(script) &&
                !(leuADescricao(script) && !leuADescricao(retryScript)) && problemasDe(retryScript) >= problemasDe(script)))
            const fica = pior ? 'primeira' : !noTamanho ? 'segunda' : escolherVersao({ piso: alvoPalavras, primeira: { palavras: scriptWordCount(script), problemas: problemasDe(script), leDescricao: leuADescricao(script) }, segunda: { palavras: scriptWordCount(retryScript), problemas: problemasDe(retryScript), leDescricao: leuADescricao(retryScript) } }) // revisão: + leitura da descrição (KINEO-NARRADOR-DESCRICAO-0111)
            if (pedidoDoTamanho) tentativaDeTamanho = { first_words: palavrasDaPrimeira, retry_words: scriptWordCount(retryScript), kept: fica === 'segunda' ? 'retry' : 'first' }
            if (fica === 'segunda') script = retryScript
            if (rastroDoFinal?.retry_so_pelo_final) rastroDoFinal.retry_adotado = fica === 'segunda' // KINEO-ROTEIRO-NO-TAMANHO-0111 (5ª revisão): o rastro diz qual versão ficou
          } else if (rastroDoFinal) {
            rastroDoFinal.retry_adotado = false
          }
          missing = filmeCurto ? faltaNoFilmeCurto(script) : missingElements(script)
          if (missing.length > 0 || payoffIsEmpty(script) || curtoParaOAlvo(script) || longoParaOFilmeCurto(script)) {
            console.warn(
              `[generate-script] still imperfect after retry — using it anyway (degraded). ` +
              `words=${scriptWordCount(script)}/${alvoPalavras}`,
            )
          }
        }
      } catch (retryErr) {
        console.warn('[generate-script] regenerate failed:', privateEdit ? 'rewrite' : retryErr instanceof Error ? retryErr.message : String(retryErr))
      }
    }
    // KINEO-K4-FAIXA-TETO-0511 — filme grátis Kling 4 ainda acima do teto da faixa depois da nova tentativa (02–04/11: 38→37, 38→35, 41→35; cada bloco é uma
    // frase, tirar uma cai abaixo do piso): UMA apara com orçamento por seção, só apagando. Fica só se melhorar sem perder seção, frase inteira, final nem piso;
    // sem tempo, erro ou sem melhora, fica o que estava e a medição da voz decide (Seedance de reserva). O pago já tem teto duro (faixaK4Pago), fora daqui.
    if (!novaHistoria && faixaK4 && (!faixaK4Pago || tresPartes2512) && longoParaOFilmeCurto(script)) { // KINEO-MEIO-INTEIRO-2512: com 3 partes, a faixa do pago também encurta em vez de perder o meio
      const palavrasAntes = palavrasDoFilmeCurto(script)
      const inteiro = inteiroDoK4.get(script) ?? script // KINEO-K4-FAIXA-TETO-0511B — o pedido e a checagem de seção partem do texto ANTES do corte, não da versão já sem o bloco
      const prazoDaApara = prazoDaNovaTentativa(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS)
      aparaDoK4 = { from: palavrasAntes, to: null, adopted: false, skipped_deadline: prazoDaApara === null }
      if (prazoDaApara !== null) try {
        const apara = await openai.chat.completions.create({
          model: 'gpt-4o',
          temperature: 0.6,
          max_tokens: tokensDoRoteiro,
          messages: [
            { role: 'system', content: PROMPT_DO_ROTEIRO },
            { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + temaDoEscritor },
            { role: 'assistant', content: inteiro },
            { role: 'user', content: pedidoDeAparaDoKling4(inteiro, palavrasDoFilmeCurto(inteiro), faixaK4) },
          ],
        }, { timeout: prazoDaApara, maxRetries: 0 })
        const textoDaApara = apara.choices[0]?.message?.content?.trim() ?? ''
        if (textoDaApara && !looksLikeModelRefusal(textoDaApara)) {
          // KINEO-K4-FAIXA-TETO-0511B — a resposta não passa pelo corte por frases: ou fica com todas as seções, ou não fica
          const fimDaApara = finishShortFilmScript(textoDaApara, { maxWords: Number.MAX_SAFE_INTEGER, minWords: 0, countWords: palavrasDoFilmeCurto })
          versoesDoFilmeCurto.push(versaoDoFilmeCurto(fimDaApara.script))
          aparaDoK4.to = palavrasDoFilmeCurto(fimDaApara.script)
          const estruturaIntacta = missingElements(fimDaApara.script).filter((m) => m === 'HOOK' || m === 'PAYOFF').length === 0 && !payoffIsEmpty(fimDaApara.script) && truncatedSentences(fimDaApara.script).length === 0 && palavrasPorSecao(fimDaApara.script).filter((s) => s.words > 0).length >= palavrasPorSecao(inteiro).filter((s) => s.words > 0).length && aparaGuardaARevelacao(inteiro, fimDaApara.script) && (colado.pasted || !finalFracoDoRoteiro(fimDaApara.script))
          aparaDoK4.adopted = aparaDoKling4Serve({ antes: palavrasAntes, depois: aparaDoK4.to, pisoDepois: Math.min(palavrasNoPortao(fimDaApara.script), falaNaReguaDaGuarda(fimDaApara.script)), faixa: faixaK4, estruturaIntacta })
          if (aparaDoK4.adopted) { script = fimDaApara.script; fimDoFilmeCurto = fimDaApara }
        }
      } catch (erroDaApara) {
        console.warn('[generate-script] KINEO-K4-FAIXA-TETO-0511 apara falhou (fica a versão anterior):', privateEdit ? 'rewrite' : erroDaApara instanceof Error ? erroDaApara.message : String(erroDaApara))
      }
      console.log(`[generate-script] KINEO-K4-FAIXA-TETO-0511 apara: ${palavrasAntes} → ${aparaDoK4.to ?? '-'} palavras, ${aparaDoK4.adopted ? 'adotada' : 'não adotada'} (faixa ${faixaK4.min}-${faixaK4.max})`)
    }
    // KINEO-FALA-15S-GRATIS-0212 [dono 02/12] — filme grátis de 15 s com roteiro NOSSO (não colado, não pago) ainda com fala estimada acima de 15,5 s depois
    // da nova tentativa e da apara: o escritor reescreve o roteiro INTEIRO mais curto (até 2 chamadas de 3 candidatos, lib/cinematic/fala15sGratis0212). Adota o
    // 1º candidato dentro da faixa, com as seções, as frases inteiras e a revelação (a régua da apara). Nenhum serviu, sem tempo ou 'off' = o roteiro de antes.
    // Volta 2: só conta ADMITIDA ao filme grátis (perfil lido aqui, só quando o resto já vale: nunca 'region_paid_only'); a revelação do candidato é a de antes,
    // palavra por palavra; cada chamada aborta no prazo e a reescrita deixa FALA_15S_RESERVA_FINAL_MS livres; o evento não segura a resposta.
    const caso0212 = { modo: FALA_15S_GRATIS_0212, faixaGratis: faixaK4, pago: false, colado: colado.pasted, segundosDoFilme: alvoSegundos, palavras: palavrasDoFilmeCurto(script) }
    // Volta 3: a admissão é a MESMA da rota do filme (trial; região de quem já ganhou; cota semanal com o país FIXADO), lida só se ainda há tempo para uma
    // chamada antes do prazo absoluto e com teto próprio (estourou = o roteiro de antes); o evento novo e o script_written não passam do prazo + a folga.
    const leAdmissao0212 = !novaHistoria && !!faixaK4 && !faixaK4Pago && reescritaPodeSeAplicar0212(caso0212) && prazoDaReescrita0212(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS) !== null // KINEO-FALA-15S-GRATIS-0212 volta 4
    limiteDoEscrito0212Ms = limiteDoEscrito0212(leAdmissao0212) // KINEO-FALA-15S-GRATIS-0212 volta 4 — leu a admissão (mesmo que ela estoure o teto sem chamada): o script_written espera no máximo até o prazo absoluto + a folga
    if (faixaK4 && leAdmissao0212 && reescritaSeAplica0212({ ...caso0212, admitido: medir2512?.gratis === true || await admissaoComPrazo0212(leitorasDaAdmissao0212(supabase, user.id), req.headers, Date.now() - inicioDaRota) })) {
      const inteiro0212 = inteiroDoK4.get(script) ?? script
      const medir0212 = (texto: string) => {
        const fim = finishShortFilmScript(texto, { maxWords: Number.MAX_SAFE_INTEGER, minWords: 0, countWords: palavrasDoFilmeCurto })
        const estruturaIntacta = !looksLikeModelRefusal(texto) && missingElements(fim.script).filter((m) => m === 'HOOK' || m === 'PAYOFF').length === 0 && !payoffIsEmpty(fim.script) && truncatedSentences(fim.script).length === 0 && palavrasPorSecao(fim.script).filter((s) => s.words > 0).length >= palavrasPorSecao(inteiro0212).filter((s) => s.words > 0).length && aparaGuardaARevelacao(inteiro0212, fim.script) && !finalFracoDoRoteiro(fim.script)
        return { script: fim.script, palavras: palavrasDoFilmeCurto(fim.script), pisoContado: Math.min(palavrasNoPortao(fim.script), falaNaReguaDaGuarda(fim.script)), estruturaIntacta, fim }
      }
      const fins0212 = new Map<string, ReturnType<typeof finishShortFilmScript>>()
      const r0212 = await reescreverFala0212({
        palavras: palavrasDoFilmeCurto(script), secoes: palavrasPorSecao(inteiro0212), faixa: faixaK4, original: inteiro0212,
        prazoMs: () => prazoDaReescrita0212(Date.now() - inicioDaRota, OPENAI_SCRIPT_TIMEOUT_MS),
        escrever: async (pedido, prazo, signal) => {
          const c = await openai.chat.completions.create({ model: 'gpt-4o', temperature: 0.6, n: FALA_15S_CANDIDATOS_POR_CHAMADA, max_tokens: tokensDoRoteiro, messages: [
            { role: 'system', content: PROMPT_DO_ROTEIRO },
            { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + temaDoEscritor },
            { role: 'assistant', content: inteiro0212 },
            { role: 'user', content: pedido },
          ] }, { timeout: prazo, maxRetries: 0, signal })
          return (c.choices ?? []).map((ch) => ch?.message?.content?.trim() ?? '').filter(Boolean)
        },
        medir: (texto) => { const m = medir0212(texto); fins0212.set(m.script, m.fim); return m },
      })
      const fim0212 = r0212.script !== null ? fins0212.get(r0212.script) : undefined
      if (r0212.script !== null && fim0212) { script = r0212.script; fimDoFilmeCurto = fim0212 }
      console.log(`[generate-script] KINEO-FALA-15S-GRATIS-0212 reescrita: ${r0212.relato.palavras_antes} → ${r0212.relato.palavras_depois ?? '-'} palavras, ${r0212.relato.motivo} em ${r0212.relato.tentativas} tentativa(s)`)
      await gravarComTeto0212(() => writeServerEvent({ name: FALA_15S_GRATIS_EVENTO_0212, userId: user.id, path: '/api/generate-script', metadata: { ...r0212.relato, language, engine: typeof body.engine === 'string' ? body.engine : null, target_seconds: alvoSegundos } }), tetoDoEvento0212(Date.now() - inicioDaRota, r0212.relato.tentativas))
    }
    } // KINEO-PRIMEIRO-FILME-2026-10-13 — fim do "sem 3ª chamada depois da tentativa da história"
    // KINEO-ESCRITOR-TETO-BLOCOS-0912 [CEO 09/12, defeito 3 do revisor] — duração em blocos: o prompt só PEDE o teto (no banco, 30–60 s saem 1,17× o
    // pedido na mediana e 1,34× no p90) e o roteiro marcado vai como literal ao filme (a montagem não escala). Conta depois do GPT, contado como a guarda
    // da rota do cinematic conta; acima do teto, UMA condensação pela apara que já existe (pedidoDeAparaDoKling4: só apaga e encurta, orçamento por seção)
    // e conta de novo. [revisor 09/12] Fica a condensada só se couber em [piso, teto] da régua (abaixo do piso o portão de narração curta recusa e o filme
    // desce de duração), íntegra (seções, frases inteiras, a mesma revelação) e sem nome próprio nem número que o original não tinha.
    // 30/12: também fora de blocos. Se a condensação falhar, apara por frases inteiras.
    if (faixaNossa) {
      const inteiro0912 = script
      const fala = (t: string) => parseUserScript(t).narration
      const velocidadeEscrita = limite3112 && !velocidade3112 ? parseSpeed(script) : null
      const limite = velocidadeEscrita ? tetoDoEscritor3112(alvoSegundos, language, topic, velocidadeEscrita) : limite3112
      const excesso = limite !== null && contarLetras3112(fala(script)) > limite
      const ajuste: Parameters<typeof condensarAoTetoNoEscritor0912>[0] = {
        script,
        piso: faixaNossa.min,
        teto: faixaNossa.max,
        contar: palavrasDoFilmeCurto, // o teto conta pelo MAIOR (como a guarda do cinematic)
        contarPiso: (t) => Math.min(scriptWordCount(t), falaNaReguaDaGuarda(t)), // o piso conta pelo MENOR (como o portão de narração curta)
        prazoMs: () => podeEscrever() ? prazoParaReescrever() : null,
        condensar: async (atual, palavras, prazo) => {
          const c = await withinWriterBudget(prazo, () => openai.chat.completions.create({ model: 'gpt-4o', temperature: 0.6, max_tokens: tokensDoRoteiro, messages: [
            { role: 'system', content: PROMPT_DO_ROTEIRO },
            { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + temaDoEscritor },
            { role: 'assistant', content: atual },
            { role: 'user', content: (acima(atual) ? pedidoDeAparaDoKling4(atual, palavras, { ...faixaNossa, language, voiceWordsPerSecond: null }) : '') +
              (excesso ? ` Use shorter words to fit ${limite} spoken characters including spaces and punctuation. Keep ${faixaNossa.min}-${faixaNossa.max} spoken words, every fact, name, number, quote, negation, section and cue. Keep each name in its first spoken sentence. Copy the PAYOFF exactly. Return only the complete script.` : '') },
          ] }, { timeout: teto(prazo), maxRetries: 0 }))
          const aparado = c.choices[0]?.message?.content?.trim() ?? ''
          if (excesso) {
            const salvo = preservarCenas3012(atual, aparado, comCena3012 && acima(atual))
            if (!salvo || parseSpeed(salvo) !== parseSpeed(atual) || !mesmoPayoff3112(atual, salvo) ||
                !guardaFatos3112(fala(atual), fala(salvo), topic, atual)) return ''
            if (comCena3012 && problemasDeCena3012(salvo).length && !problemasDeCena3012(atual).length) return ''
            return salvo
          }
          return comCena3012 ? preservarCenas3012(atual, aparado, true) ?? aparado : aparado
        },
        integra: (t) => !looksLikeModelRefusal(t) && missingElements(t).filter((m) => m === 'HOOK' || m === 'PAYOFF').length === 0 && !payoffIsEmpty(t) && truncatedSentences(t).length === 0 && palavrasPorSecao(t).filter((s) => s.words > 0).length >= palavrasPorSecao(inteiro0912).filter((s) => s.words > 0).length && aparaGuardaARevelacao(inteiro0912, t) && !finalFracoDoRoteiro(t),
      }
      const r0912 = await condensarAoTetoNoEscritor0912(ajuste)
      // A fala já aceita por palavras só é substituída se a revisão também couber.
      if (limite && excesso && r0912.relato.motivo === 'cabe' && !curtoParaOAlvo(script)) {
        const prazo = ajuste.prazoMs()
        if (prazo !== null) {
          try {
            // O motivo continua sendo o resultado em palavras se mantivermos o original.
            r0912.relato.chamou = true
            const menor = await ajuste.condensar(script, palavrasDoFilmeCurto(script), prazo)
            if (menor && contarLetras3112(fala(menor)) <= limite && !curtoParaOAlvo(menor) && !acima(menor) &&
                !nomesENumerosNovos0912(script, menor).length && ajuste.integra(menor)) {
              r0912.script = menor
              const depois = palavrasDoFilmeCurto(menor)
              r0912.relato = { ...r0912.relato, depois, condensada: depois, adotada: true, motivo: 'condensada_cabe' }
            }
          } catch { /* O teto em palavras já foi atendido. */ }
        }
      }
      script = r0912.script
      if (faixaEmBlocos0912) tetoNoEscritor0912 = r0912.relato
      if (acima(script)) {
        // Falha ou prazo esgotado. Só retiramos frases inteiras do nosso texto.
        const corte = fitShortFilmScript(script, { minWords: faixaNossa.min, maxWords: faixaNossa.max, countWords: palavrasDoFilmeCurto })
        if (acima(corte.script) || !corte.script.trim()) {
          return NextResponse.json({ code: 'script_fit_failed', error: 'The script could not fit this duration. Please try again.', retryable: true }, { status: 422 })
        }
        script = corte.script
      }
      if (r0912.relato.motivo !== 'cabe') console.log(`[generate-script] KINEO-ESCRITOR-TETO-BLOCOS-0912: ${r0912.relato.antes} → ${r0912.relato.depois} palavras (teto ${r0912.relato.teto}), ${r0912.relato.motivo}`)
    }
    // KINEO-ROTEIRO-CURTO-15S-2026-09-29 — a trava final, antes do forceAuthoring e do retorno normal (vale para os dois).
    // KINEO-ROTEIRO-15S-FRASE-INTEIRA-2026-09-29: é o MESMO corte por frases (idempotente sobre o que o fecho já cortou);
    // acima do teto duro (frases gigantes) o texto segue e a guarda do cinematic recusa com "encurte", sem cobrar.
    let corteDoFilmeCurto: 'none' | 'sentences' = fimDoFilmeCurto?.cut ?? 'none'
    if (!novaHistoria && filmeCurto && palavrasDoFilmeCurto(script) > tetoFilmeCurto && !coladoNaFaixaDoK4 && !aparaDoK4?.adopted) { // KINEO-K4-FAIXA-TETO-0511B — colado na faixa e apara adotada já passaram pelo fecho: este corte apagaria a seção que eles preservaram
      const antes = palavrasDoFilmeCurto(script)
      const ajuste = fitShortFilmScript(script, { maxWords: tetoFilmeCurto, minWords: pisoFilmeCurto, countWords: palavrasDoFilmeCurto, hardMaxWords: tetoDuroFilmeCurto, ...(tresPartes2512 ? { guardaMeio: true } : {}) })
      script = ajuste.script
      if (ajuste.cut !== 'none') corteDoFilmeCurto = ajuste.cut
      console.warn(`[generate-script] KINEO-ROTEIRO-CURTO-15S corte ${ajuste.cut}: ${antes} → ${palavrasDoFilmeCurto(script)} palavras (teto ${tetoFilmeCurto}, piso ${pisoFilmeCurto}, alvo ${alvoSegundos}s)`)
    }

    // KINEO-MEIO-INTEIRO-2512 — acima do teto duro a rota do filme não tem rede: só aí o meio pode sair, como sempre foi
    if (tresPartes2512 && palavrasDoFilmeCurto(script) > tetoDuroFilmeCurto) {
      const semSaida = fitShortFilmScript(script, { maxWords: tetoFilmeCurto, minWords: pisoFilmeCurto, countWords: palavrasDoFilmeCurto, hardMaxWords: tetoDuroFilmeCurto })
      script = semSaida.script
      if (semSaida.cut !== 'none') corteDoFilmeCurto = semSaida.cut
      if (fimDoFilmeCurto) fimDoFilmeCurto = { ...fimDoFilmeCurto, droppedBlocks: [...fimDoFilmeCurto.droppedBlocks, ...semSaida.droppedBlocks] } // o script_written conta que o meio saiu
    }

    // Por último, para nunca gastar o prazo da fala ou da revelação com a imagem.
    // Uma correção das marcas. Não adotar a narração devolvida pelo corretor.
    if (comCena3012) {
      const erros = problemasDeCena3012(script)
      const prazo = podeEscrever() ? prazoParaReescrever() : null
      if (erros.length && prazo !== null) {
        try {
          const ajuste = await withinWriterBudget(prazo, () => openai.chat.completions.create({
            model: 'gpt-4o', temperature: 0.4, max_tokens: tokensDoRoteiro,
            messages: [
              { role: 'system', content: PROMPT_DO_ROTEIRO },
              { role: 'user', content: 'Write a viral YouTube Short script about this topic:\n\n' + temaDoEscritor },
              { role: 'assistant', content: script },
              { role: 'user', content: `Repair only the footage cues: ${erros.join('; ')}. Return the complete script with one [Pexels: ...] after each header. Keep every spoken word, the ending and all other cues unchanged.` },
            ],
          }, { timeout: teto(prazo), maxRetries: 0 }))
          const resposta = ajuste.choices[0]?.message?.content?.trim() ?? ''
          script = corrigirCenas3012(script, resposta) ?? script
        } catch { /* prazo ou falha do escritor: conservar a versão já conferida da fala */ }
      }
      const restantes = problemasDeCena3012(script)
      if (restantes.length) console.warn('[generate-script] ROTEIRO-COM-CENA-3012', prazo === null ? 'deadline' : 'unrepaired', restantes)
    }

    if (!colado.pasted && body.revisao_3012 !== 'colado' && !/^verbatim$/i.test(String(body.script_mode))) script = marcarCenas3112(script)
    if (typeof leituraEstilo0101 !== 'undefined' && leituraEstilo0101 && !casalLigado0101(casa2912) && decidirRomanceAdulto(script).ativo) leituraEstilo0101 = null
    const palavrasFinais = faixaNossa ? falaNaReguaDaGuarda(script) : scriptWordCount(script)
    const cabe = !curtoParaOAlvo(script) && !acima(script)
    if (limite3112 && velocidade3112 && velocidade3112 !== 1 && !parseSpeed(script)) script = `Speed: ${velocidade3112}\n${script}`
    const tamanhoFinal = faixaNossa ? { maxWords: faixaNossa.max, fits: cabe } : {}
    if (novaHistoria) {
      // Só a adaptação aprovada substitui o texto colado. A reserva conserva a decisão inicial.
      if (longa) {
        pedidoAdaptado = topicOriginal
        colado.pasted = false
      }
      if (disputa && 'mapa' in disputa) mapa0201 = disputa.mapa
      if (disputa && 'pose' in disputa.historia) pose0101 = disputa.historia.pose
      if ((disputa?.script || disputa?.historia.menor_ideia || disputa?.historia.menor_saida || leituraPedido && !pedidoLongo) && alvoSegundos === 15 &&
          (casa2912 || (await import('@/lib/cinematic/nomeMotor0201')).MOTOR_DO_FILME_0201.padrao === 'muse2')) idade0201 = {
        menor_ideia: disputa?.historia.menor_ideia !== false || !!leituraPedido && pedidoLongo?.historia.minor !== false,
        menor_saida: disputa?.historia.menor_saida !== false,
        ideia: impressaoDoRoteiro2212(topicOriginal),
      }
      visual0101 = !!disputa && 'visual' in disputa.historia && disputa.historia.visual === true
      if (disputa && 'lettering' in disputa.historia) lettering0101 = disputa.historia.lettering ?? []
      if (disputa && 'chegada' in disputa.historia) chegada0101 = disputa.historia.chegada
      const fits = falaNaReguaDaGuarda(script) >= pisoFilmeCurto && palavrasDoFilmeCurto(script) <= tetoFilmeCurto
      Object.assign(tamanhoFinal, { minWords: pisoFilmeCurto, maxWords: tetoFilmeCurto, fits, short_film_in_band: fits })
    }
    const coladoInteiro2212 = colado.pasted && !coladoNaFaixaDoK4 // KINEO-FALA-LONGA-GRATIS-2212 — colado que ficou com as palavras da pessoa
    // ═══ KINEO-351 — ESTADO HONESTO NO CAMINHO DA AUTORIA ═══════════════════
    // Para os chamadores antigos, nada muda: um roteiro degradado segue adiante
    // (auto-structure é melhoria, não requisito; travar ali seria pior).
    //
    // Mas quem veio pelo CTA JÁ FOI BARRADO por narração curta. Entregar um
    // roteiro que continua curto como se estivesse pronto é mandá-la aceitar um
    // texto que o guard vai recusar em seguida — o loop de novo, com outro nome.
    // Então o estado sai declarado, e a tela não apresenta como pronto.
    if (forceAuthoring) {
      if (takeWriter) {
        const blocked = await checkTake2(script)
        if (blocked) return blocked
      }
      const palavras = palavrasFinais
      const aindaCurto = faixaNossa ? !cabe : faixaK4 ? Math.min(palavrasNoPortao(script), falaNaReguaDaGuarda(script)) < faixaK4.min : palavras < alvoPalavras // KINEO-K4-NARRACAO-CABE-0111: no Kling 4 grátis, o piso da faixa
      if (aindaCurto) {
        console.warn(
          `[generate-script] forceAuthoring ainda curto: ${palavras}/${alvoPalavras} palavras para ${alvoSegundos}s`,
        )
      }
      await gravarComTeto0212(() => provarRoteiro2212(script, coladoInteiro2212)).catch(() => undefined) // KINEO-FALA-LONGA-GRATIS-2212 — este caminho não grava script_written: a marca é própria
      return NextResponse.json({
        script,
        ...planoEstilo0101(),
        alreadyStructured: false,
        outcome: aindaCurto ? 'authored_still_short' : 'authored_ready',
        stillShort: aindaCurto,
        words: palavras,
        ...tamanhoFinal,
        minWords: alvoPalavras,
        targetSeconds: alvoSegundos,
        wordsPerSecond: regua.wordsPerSecond, // KINEO-REGUA-DO-ESCRITOR — a régua usada, para medição
        family: regua.family,
      })
    }

    // Keep the exact same spoken text in the editor, writer history and plan.
    const aligned = shortPlan ? joinWriterBeats(script) : null
    if (aligned) script = aligned
    const shortStats = filmeCurto ? {
      short_film_spoken_words: falaNaReguaDaGuarda(script),
      short_film_in_band: falaNaReguaDaGuarda(script) >= pisoFilmeCurto && palavrasDoFilmeCurto(script) <= tetoFilmeCurto,
      ...(shortPlan ? { short_plan: aligned ? 'joined' : 'unchanged' } : {}),
      ...(tresPartes2512 ? { tres_partes: TRES_PARTES_2512_VERSAO } : {}), // KINEO-TRES-PARTES-2512 — para medir
      ...(novaHistoria ? { escritor: 'historia_3112' } : escritor2512?.registro?.(script) ?? {}),
      ...(disputa && { historia: disputa.historia }),
      ...(novaHistoria && { escritor_grupo: grupoDoEscritor2512(user.id) }),
      short_film_parts: palavrasPorSecao(script).filter((s) => s.words > 0).length, // KINEO-MEIO-INTEIRO-2512 — quantas partes chegaram ao filme: 2 = perdeu o meio
      ...(medir2512 ? { medida_da_casa: true, modelo_da_medida: candidatoDeJaneiro2512(medir2512.modelo) } : {}), // KINEO-MEIO-INTEIRO-2512 · ESCRITOR-DE-JANEIRO-2512
    } : escritor2512?.registro?.(script) ?? {} // no filme de 30 a 60 s, só o registro do escritor
    // KINEO-REGUA-DO-ESCRITOR-2026-09-17 — rastro de medição: quantas palavras nasceram, em que régua, para
    // qual motor/duração. É o denominador de "roteiro nascido curto" (antes: 0 eventos; só a recusa aparecia).
    const prova2212 = provarRoteiro2212(script, coladoInteiro2212) // KINEO-FALA-LONGA-GRATIS-2212 — sai junto com o script_written: o escritor não espera duas gravações em fila (nunca rejeita)
    if (prazos) limiteDoEscrito0212Ms = Math.min(limiteDoEscrito0212Ms ?? Infinity, prazos.resposta - 1_000)
    if (faixaNossa) limiteDoEscrito0212Ms = Math.min(limiteDoEscrito0212Ms ?? Infinity, 57_000)
    let ajusteGravado: Promise<unknown> | undefined
    if (faixaNossa && (antesDoAjuste < faixaNossa.min || antesDoAjuste > faixaNossa.max || antesDoAjuste !== palavrasFinais)) {
      ajusteGravado = writeServerEvent({ name: 'script_autofit_3012', userId: user.id, path: '/api/generate-script',
        metadata: { stage: 'writer', ...fitStats(antesDoAjuste, palavrasFinais, faixaNossa, alvoSegundos, false) } }).catch(() => false)
    }
    await aguardarComLimite0212(limiteDoEscrito0212Ms, inicioDaRota, async () => {
    await writeServerEvent({ // await: `void` antes do return morre na Vercel (memória da casa)
      name: 'script_written',
      userId: user.id,
      path: '/api/generate-script',
      // [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] KINEO-META95-REGUA-1910 — só RASTRO (nada muda na resposta): a IDEIA
      // ORIGINAL que a pessoa digitou, antes da IA escrever o roteiro, e o começo do roteiro que saiu (para o juiz coherence_v2
      // casar este evento com o nascimento do filme e julgar a fidelidade à ideia, não ao roteiro que a própria IA escreveu).
      metadata: { ...shortStats, ...(!(pedidoLongo && disputa?.script) && { original_idea: topic.slice(0, 4000), script_head: script.slice(0, 200) }), pessoa_inventada: pessoaInventadaNoRoteiro(topic, script), ...cartao2812(script), ...marcaEstilo0101(),
        ...(ativa3112 && tentativaDaHistoria && { refused_by: 'gpt-4o', escritor: sol3112 === 'accepted' ? 'gpt-6-luna' : 'gpt-4o', sol: sol3112 ?? 'skipped' }),
        engine: typeof body.engine === 'string' ? body.engine : null, family: regua.family, voice: regua.voice, words_per_second: regua.wordsPerSecond, target_seconds: alvoSegundos, quota_seconds: cotaSegundos, requested_seconds: Number.isFinite(pedido) ? pedido : null, min_words: filmeCurto ? pisoFilmeCurto : alvoPalavras, min_words_long: alvoPalavras, words: palavrasFinais, ...(faixaNossa ? { max_words: faixaNossa.max } : {}), fits: faixaNossa ? cabe : filmeCurto ? palavrasDoFilmeCurto(script) >= pisoFilmeCurto : scriptWordCount(script) >= alvoPalavras, /* KINEO-FITS-DO-15S-0311 — o filme curto mede pelo piso DELE (teto 41/31): o piso do roteiro longo/colado (86, 132) marcava fits:false em filme de 15 s certo */ language, ...(faixaK4 ? { kling4_writer_band: { min: faixaK4.min, max: faixaK4.max, language: faixaK4.language } } : {}), /* KINEO-K4-NARRACAO-CABE-0111 */ ...(faixaK4 && colado.pasted ? { kling4_pasted_condensed: true } : {}), ...(aparaDoK4 ? { kling4_trim: aparaDoK4 } : {}), /* KINEO-K4-FAIXA-TETO-0511 */ ...(planoDoTamanho ? { length_plan: { version: ROTEIRO_NO_TAMANHO_VERSAO, floor_words: planoDoTamanho.piso }, length_retry: tentativaDeTamanho, length_retry_skipped: scriptWordCount(script) < alvoPalavras ? tamanhoSemNovaTentativa : null, still_short_after_retry: scriptWordCount(script) < alvoPalavras } : {}), ...(filmeCurto ? { short_film_ceiling: tetoFilmeCurto, short_film_words: palavrasDoFilmeCurto(script), short_film_sections_dropped: secoesCortadas, short_film_cut: corteDoFilmeCurto, short_film_floor: pisoFilmeCurto, short_film_below_floor: palavrasDoFilmeCurto(script) < pisoFilmeCurto, short_film_blocks_dropped: fimDoFilmeCurto?.droppedBlocks ?? [], short_film_cta_removed: fimDoFilmeCurto?.ctaRemoved.length ?? 0, short_film_truncated_sentences: truncatedSentences(script).length, short_film_versions: versoesDoFilmeCurto, short_film_cinematic_range: faixaDoCinematic } : {}), ...(rastroDoFinal ? { final_resposta: rastroDoFinal } : {}), /* KINEO-FINAL-RESPOSTA-0111 — detector estreito + juiz semântico do fim (auditoria) */ ...(tetoNoEscritor0912 ? { teto_em_blocos_0912: tetoNoEscritor0912 } : {}), /* KINEO-ESCRITOR-TETO-BLOCOS-0912 — a condensação ao teto (só em blocos) */ ...(descricaoDeCena ? { scene_description: true, scene_description_read_aloud: leuADescricaoEmVozAlta(script, topic), scene_description_version: notaDeDescricaoDeCena(topic).version } : {}) }, // KINEO-NARRADOR-DESCRICAO-0111 — rastro: descrição detectada e se o roteiro final ainda a lê
    })
    if (ajusteGravado) await ajusteGravado
    await prova2212 // KINEO-FALA-LONGA-GRATIS-2212 — dentro da mesma espera do script_written
    }) // KINEO-FALA-15S-GRATIS-0212 volta 3 — fim do script_written com limite
    Object.assign(tamanhoFinal, planoEstilo0101())
    return NextResponse.json({ script, alreadyStructured: false, wordsPerSecond: regua.wordsPerSecond, family: regua.family, targetSeconds: alvoSegundos, minWords: alvoPalavras, words: palavrasFinais, ...tamanhoFinal, pastedScript: colado.pasted, pastedReason: colado.reason })
  } catch (err) {
    if (semTempo(err)) return tempoEsgotado3012()
    if (privateEdit) return NextResponse.json({ error: 'Could not rewrite this film.' }, { status: 503 })
    console.error('[generate-script] error:', err)
    // KINEO-OPENAI-QUOTA-2026-07-31 — out-of-credits must never be a mute 500:
    // page the founder and tell the user the truth (503 + honest copy).
    if (looksOpenAiQuotaDead(err)) {
      await alertOpenAiExhausted('/api/generate-script', openAiAlertKind(err))
      // KINEO-OPENAI-429-BLINDSPOT-2026-08-14 — esta rota pagava o founder e
      // devolvia a copy honesta, mas NÃO deixava rastro no banco. A falha de
      // quota aqui só existia como `console.error` (que ninguém lê depois) e
      // como o evento genérico do cliente `generate_script_not_ok`, que carrega
      // o status 503 e nada mais. Resultado: no dia seguinte a um apagão, a
      // pergunta "quantas gerações a OpenAI derrubou?" não tinha resposta neste
      // estágio — só em generate-video-fast, que já grava `openai_quota_dead`.
      // Mesmo nome de evento e mesmo campo `reason` das outras rotas, para a
      // query do check-up somar os dois estágios sem caso especial.
      void writeServerEvent({
        name: 'generation_stage_error',
        metadata: {
          stage: 'scripting',
          reason: 'openai_quota_dead',
          http_status: 503,
          route: '/api/generate-script',
        },
      })
      return NextResponse.json(
        { error: ENGINE_CAPACITY_MESSAGE, code: 'engine_capacity' },
        { status: 503 },
      )
    }
    // KINEO-OPENAI-HANG-2026-08-05 — a hang now lands HERE instead of killing the
    // lambda, so the user gets the same honest 503 the empty-wallet case gets
    // (and the founder gets a page that says "slow", not "out of credits").
    if (looksOpenAiHanging(err)) {
      await alertOpenAiExhausted('/api/generate-script', 'hang')
      // #18 — este 503 era o ÚNICO da rota sem rastro no banco: o irmão de
      // quota grava `openai_quota_dead` desde 14/08, e o hang não gravava nada.
      return await recusar(
        503,
        { error: ENGINE_CAPACITY_MESSAGE, code: 'engine_capacity' },
        null,
        { openai_kind: 'hang' },
      )
    }
    // O detalhe é o NOME do erro, nunca a mensagem crua (que pode carregar
    // trecho do texto da pessoa) — regra do lib/stageRefusal.ts.
    return await recusar(
      500,
      { error: 'Internal server error' },
      null,
      { error_name: err instanceof Error ? err.name : 'unknown' },
    )
  }
}
