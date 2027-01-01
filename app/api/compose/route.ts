import { accountSuspended, confirmedSuspension, suspendedError } from '@/lib/safety/accountSuspension'
import { isRiverFilm, companionVoice } from '@/lib/cinematic/continuityPilot1412'
import { FREE15_GATE_VERSION } from '@/lib/free15Gate' // KINEO-FILME15-PERFEITO-2610
import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { createClient } from '@/lib/supabase/server'
import { retryOwnReadOnSkew } from '@/lib/jwtSkewFallback'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
// sprint-v1v4 #21 — o degrau que faltava na escada de resgate do roteiro, e o
// nome da causa quando nem ele salva. Ver o cabecalho de lib/voiceoverSalvage.ts.
import { narracaoDasLegendas, diagnosticarPerda } from '@/lib/voiceoverSalvage'
import { episodeNarrationForMemory } from '@/lib/episodeMemory'
// sprint-v1v4 #22 — a recusa repetida deixa de repetir a licao que ja falhou.
// Ver o cabecalho de lib/refusalSpiral.ts.
import {
  avaliarEspiral,
  historicoDeParedes,
  mensagemComEspiral,
} from '@/lib/refusalSpiral'
// KINEO-MULTIFORMATO-2026-09-02 — enquadramento do master (9:16 · 16:9 · 1:1 · 4:5).
import { normalizeAspect } from '@/lib/aspect'
import { findBrandLogoUrl, withBrandLogo } from '@/lib/brandLogo' // KINEO-LOGO-DA-MARCA-2026-10-01
import { doClaim0101, garantirSom0101, trilhaCalada0101 } from '@/lib/cinematic/filmeCalado0101'
import { clipeComSom0101, iniciarSom0101 } from '@/lib/cinematic/somDeCena0101'
import { iniciarMusica0101 } from '@/lib/cinematic/musicaCalada0101'
import { falaNiveladaLigada2612, nivelarFala2612 } from '@/lib/cinematic/volumeDaFala2612' // KINEO-VOLUME-DA-FALA-2612
import { guardarFalaNivelada2612 } from '@/lib/cinematic/volumeDaFalaGuardar2612' // KINEO-VOLUME-DA-FALA-2612
import { withHookFirstFrame, hookNarration, semGancho1Q } from '@/lib/hookFirstFrame' // KINEO-GANCHO-1Q-2026-10-03
import { contaDaCasaExata, isConfirmedFounder, isInternalEmail } from '@/lib/internalAccounts' // KINEO-GANCHO-1Q-2026-10-03
import { idiomaDaLegendaDeSentido } from '@/lib/filmes/legendaSentido'
import { resolverFaceless15, aplicarFaceless15, aplicarGanchoFaceless15 } from '@/lib/filmes/faceless15' // KINEO-FILMES-F1-F4-1910 [TRAVA 8.2 — vai do fundador 19/10 "vai, sim pra tudo"] — a receita "Faceless 15 s" (F1 legenda · F2 gancho · F3 som · F4 5 planos), fase a fase, atrás de interruptores
import { captionFontFor } from '@/lib/textLanguage' // KINEO-GANCHO-1Q-2026-10-03
import { decidirLegenda, tirarLegendaEGancho } from '@/lib/semLegenda' // KINEO-SEM-LEGENDA-2026-10-06
import { registrarVersaoDaCasa, registrarSemLegendaIgnorado } from '@/lib/semLegendaServer' // KINEO-SEM-LEGENDA-2026-10-06
import { guardarFonteDoFilme } from '@/lib/freeRedo/fonteDoFilme' // KINEO-META95-REFAZER-1910 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — o RenderScript assinado do filme clássico, para a refação grátis de uma cena
import { pedirCopiaLimpaNoCompose } from '@/lib/copiaLimpa0712Server' // KINEO-COPIA-LIMPA-0712 — fonte para a cópia limpa do filme grátis
import {
  buildCreatomateSource,
  anexarTelaDoFim2812,
  CreatomateSubmitError,
  // KINEO-HOLLYWOOD-2026-07-09 — Hollywood Mode source builder + types.
  buildHollywoodCreatomateSource,
  estimateMp3DurationSeconds,
  generateTTS,
  velocidadeDaPersonaNaTts1112, // KINEO-VOZ-PISO-PERSONA-1112
  pollCreatomateRender,
  scaleVoiceoverScript,
  submitCreatomateRender,
  targetWordCount,
  transcribeTTSWithTimestamps,
  // KINEO-LIPSYNC-CAPTIONS-2026-08-17 — Whisper no mp4 da cena de fala.
  contarPalavrasDoClipe0101,
  transcribeClipWithTimestamps,
  transcribeClipWithTimestampsAndDuration,
  uploadVoiceoverToSupabase,
  // Kineo-AudioCache-2026 — TTS + Whisper content-hash cache (fail-open).
  computeVoiceoverCacheKey,
  resolveTtsVoiceIdentity,
  lookupCachedVoiceover,
  prenderNaReserva2612, // VOZ-INGLES-TEMPO-2612
  prenderNoTempo2712, // FALA-QUE-CABE-2712
  storeCachedVoiceover,
  predictTtsSecondsFromWords,
  type CachedVoiceoverEntry,
  type ComposeInputs,
  type HollywoodClipInput,
  type HollywoodNarrationBlock,
  type WhisperWord,
  setActiveCaptionFont, // KINEO-IDIOMAS-15
} from '@/lib/compose'
// Kineo-AudioCache-2026 — the model id that WILL be used for this tier keeps
// the cache key correct across the OpenAI vs ElevenLabs providers.
import { ttsModelForTier } from '@/lib/narration/elevenlabs'
import { salvageScriptNarration, stripScriptMarkers } from '@/lib/scriptParser'
import { fetchUserPlan } from '@/lib/plan'
import { cinematicSceneSeconds, trimNarratedSupport, assertCinematicTimeline, CinematicTimelineError, signedSceneMetadata } from '@/lib/cinematic/timelineContract'
import { rejectCinematicQuality, readVerifiedQualityRejection, type CinematicQualityReason } from '@/lib/cinematic/qualityRejection'
import { catalogo3112, getBackgroundMusicUrl } from '@/lib/pixabayMusic'
import { resolveMusicDirection } from '@/lib/musicDirection'
import { selectMusicForScript } from '@/lib/musicScore'
import { montagem2912 } from '@/lib/esperaDoFilme2912'
import { CHECK_LIMIT_MS, enabled as firstLookEnabled, firstLook } from '@/lib/firstLook2912'
import { velocidade2912 } from '@/lib/velocidade2912'
import { montagemComAudioDoClique } from '@/lib/audioNoClique' // [TRAVA 8.2 — vai do fundador 17/10 "vai pra tudo"] KINEO-FILME-RAPIDO-1710 — voz e música no clique (linha própria)
import { esperarLyria, LYRIA_WAIT_BUDGET_MS } from '@/lib/lyriaMusic' // KINEO-FILME-RAPIDO-1710 (linha própria)
import { medirTrilha3112, reciboDaTrilha3112 } from '@/lib/trilhaEntregue3112'
import { entrarNaMusica2712, medirPonto2712, musicaNoPontoLigada2712 } from '@/lib/musicaNoPonto2712' // MUSICA-NO-PONTO-2712
import { letras2812, linhasDaTela2812, telaLigada2812 } from '@/lib/telaDoFim2812'
import { COMPOSE_STAGE_TIMING_EVENT, cronometroDaMontagem } from '@/lib/tempoDaMontagem' // KINEO-FILME-RAPIDO-1710 · tempo — tempo por etapa da montagem (linha própria)
import { captionStyleOverrides, isAdCaptionStyle, isCaptionElement } from '@/lib/ads/adStyle' // KINEO-ADS-ESTILO-2026-09-26
import { alinharGrafiaDoRoteiro } from '@/lib/captionScriptSpelling' // KINEO-LEGENDA-GRAFIA-DO-ROTEIRO-2026-09-28
import { roteiroInteiroNaLegenda } from '@/lib/captionScriptSpelling' // KINEO-LEGENDA-LINGUAS-2810
import { marcarFimDeFraseDoRoteiro } from '@/lib/captionScriptSpelling' // KINEO-LEGENDA-FIM-DE-FRASE-2312
import { inRepairPilot, repairTinyGaps } from '@/lib/cinematic/sceneRepair'
import { reviewTimeline, shortStandardCut } from '@/lib/cinematic/deliveryReview'
import { narrationEndCheck, restoreNarrationTail } from '@/lib/cinematic/finalNarrationCheck'
import { conferirVoz2212, notaDaVoz2212, VOZ_CONFERIDA_EVENTO_2212 } from '@/lib/vozConferida2212' // VOZ-CONFERIDA-2212
import { assessOwnTtsCaptionEvidence, selectOwnTtsCaptionSource, quarantineCachedNarration, recoverPilotNarration, canTryPortugueseVoice, verifiedPilotTake } from '@/lib/captionEvidenceGuard'
import { escritaDivergente, legendaNaEscritaDoRoteiro } from '@/lib/escritaDaLegenda' // [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] KINEO-META95-ESCRITA-2010 — a legenda sai na escrita do roteiro (linha própria)
import { transcreverNoIdiomaDoFilme } from '@/lib/whisperNaEscrita' // KINEO-META95-ESCRITA-2010 · KINEO-FILME15-FIEL-2610 — Whisper com o idioma que a escrita do roteiro diz (linha própria)
import { selectPersonaForScript } from '@/lib/narration/niche-mapping'
import { speechRateFor, speechFamilyForQuality } from '@/lib/speechRate' // KINEO-RITMO-POR-VOZ-2026-09-15
// KINEO-CREDIT-INTENT-2026-07-11 — record the authoritative engine + intended
// cost for every render, keyed by render_id, the moment it is created. This is
// the trusted source /api/compose/status bills from (instead of the client's
// ?quality / ?deducted query params). creditCostFor is the shared price table.
import { creditCostFor, creditCostForDuration as custoPorDuracao } from '@/lib/credits/engineCost' // KINEO-CREDITO-POR-SEGUNDO-2612 — o nome creditCostForDuration, nesta rota, é o preço pela regra assinada no filme (mais abaixo)
import { lerRegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
// KINEO-CREATOMATE-BLACKOUT-2026-08-10 — o Creatomate era o único fornecedor do
// caminho de render sem alarme, e é o que entra em 100% dos vídeos.
import { alertCreatomateDown } from '@/lib/creatomateAlert'
// KINEO-CREATOMATE-QUOTA-METER-2026-08-10 — o alarme acima toca quando o
// fornecedor JÁ recusou. Este mede o teto CHEGANDO: em 10/08 o painel marcava
// "10.0K of 10.0K credits used" e o produto estava parado havia 30h. O teto de
// cota é o único modo de falha do render que é 100% previsível.
import { checkCreatomateQuota } from '@/lib/creatomateQuota'
import { inspectActiveComposeCreditHolds } from '@/lib/credits/composeHold'
import { loadVerifiedCinematicClaim, cinematicJobsAreTerminal, isKling4PromoCinematicClaim, type CinematicClaim } from '@/lib/cinematic/claim'
import { kling4PaidCredits } from '@/lib/kling4PaidPricing'
import { verifyKling4PromoReservation } from '@/lib/kling4PromoServer'
import { duracaoDoFilmeAssinada } from '@/lib/cinematic/duracaoDoFilme' // KINEO-PARCEIRO-EYEBIBLE-1410
import { sobretaxaAssinadaDaEstrela } from '@/lib/estrelaDoFilme' // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
import { sobretaxaAssinadaDoHd1080_2412 } from '@/lib/create/hd1080Filme2412' // KINEO-HD1080-2412
import { readVerifiedSceneRetryHold, releaseSceneRetryMutex, type SceneRetryMutex } from '@/lib/cinematic/sceneRetry'
import { faltaBloco2612 } from '@/lib/cinematic/blocoPerdido2612' // KINEO-BLOCO-PERDIDO-2612
import { classicSceneRetryHoldResolvable } from '@/lib/classicSceneRetry' // KINEO-CENA-CLASSICA-2026-09-28
import { alignSignedClipPlan } from '@/lib/cinematic/klingShots' // KINEO-KLING25-PLANOS-5S-2026-09-28
import { isVeoClaim, veoAlignSignedClipPlan } from '@/lib/cinematic/veoShots' // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — claim do Veo assina 4|6|8
import { alignSignedClipPlanWith } from '@/lib/cinematic/klingShots' // [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29
import { isSeedanceShortClaim, SEEDANCE_SHORT_CLIP_STEPS } from '@/lib/durationByEngine' // [TRAVA 8.2 — "vai" do 3x6] claim do Seedance a 15 s assina 6|7|8
import { ehClaimOmniMultiBloco0612, OMNI_MULTIBLOCO_SIGNED_STEPS } from '@/lib/cinematic/omniMultiBlocoDespacho0612' // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 — claim multi-bloco Omni assina 4..15 s por bloco
import { kling4TrialEngineFromClaim, kling4TrialClipSecondsFromClaim } from '@/lib/kling4TrialClaim' // KINEO-K4-GRATIS-20S-1711: + kling4TrialClipSecondsFromClaim
import { recordKling4TrialFilm } from '@/lib/kling4TrialBudget'
import { gravarSeloDoFilmeGratis2511 } from '@/lib/kling4TrialBudget' // KINEO-GEMINI-NA-ESTEIRA-2511 [revisora 25/11, conserto 1]
import { seloDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212
import { gravarSeloDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212Server' // KINEO-FILME-15S-SEM-H3-0212
import { montagemFalada2511, conferirFala2511, legendaDaDupla2812, type LinhaDeFala2511 } from '@/lib/cinematic/falaDosPersonagens2511' // KINEO-FALA-DOS-PERSONAGENS-2511
import { conferirTrecho2412, emendaDaFalaLonga2412, falaLongaCompleta2412, lerMarcaDaFalaLonga2412, palavrasDoFilme2412, type EmendaDaFalaLonga2412 } from '@/lib/cinematic/falaLonga30_2412' // KINEO-FALA-LONGA-30-2412
import { semRotulosDaFala2611, falaPedidaNoClaim2611 } from '@/lib/cinematic/falaDosPersonagens2511' // KINEO-FALA-PARA-CLIENTE-2611 (1) e (4)
import { gravarConferenciaDaFala2511 } from '@/lib/cinematic/claim' // KINEO-FALA-DOS-PERSONAGENS-2511
import { chaveApertada2712, chaveDaReserva2212 } from '@/lib/vozGemini2212' // VOZ-INGLES-TEMPO-2612 · FALA-QUE-CABE-2712
import { tempoDaVozJusta2712 } from '@/lib/kling4TrialScript' // FALA-QUE-CABE-2712
import { vozAssinadaDoClaim } from '@/lib/vozDoFilmeCurto' // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-VOZ-15S-MESMA-DA-MONTAGEM-2026-09-29
import { generoDoNarradorNoClaim } from '@/lib/narration/generoDoNarrador0112' // KINEO-FILTROS-2-3-0112 (c)
import { captionWordsForNarrated15, collectSceneNarrations, verifyObservedSpeech } from '@/lib/cinematic/speechContract'
// KINEO-COMPOSE-REJECT-NOREFUND-2026-08-10 — ver o cabeçalho do arquivo: numa
// recusa TERMINAL do fornecedor nenhum render_id nasce, logo /api/compose/status
// nunca é chamado e o estorno ao vivo de lá é inalcançável. Sem isto, o único
// caminho de volta é o cron de 3h.
import { refundCinematicBirthOnProviderRejection } from '@/lib/cinematic/refundOnRejection'
import {
  loadPrepaidAvatarClaimForGeneration,
  type VerifiedAvatarBirthClaim,
} from '@/lib/avatar/reservation'
import { recordRenderIntent } from '@/lib/credits/renderIntent'
import {
  COMPOSE_CLAIM_EVENT,
  COMPOSE_CLAIM_PATH,
  composeClaimId,
  signComposeClaim,
  validComposeGenerationId,
  verifyComposeClaim,
} from '@/lib/composeClaim'
import {
  countFreeFastUsage,
  countUndeliveredReservations,
} from '@/lib/freeFastQuota'
// sprint-v1v4 #17 — o horario em que a vaga free volta. Funcao pura, sem I/O,
// que so olha os `created_at` que a auditoria de cota JA leu para recusar.
import { quandoLiberaVaga, fraseDaVolta, minutosAteLiberar } from '@/lib/freeQuotaReset'
// [KINEO-TRIAL-SWAP-2026-08-07] — o limite/janela/copy do free tier agora vêm
// da MESMA fonte que toda a copy pública (lib/freeTierOffer.ts), decididos pela
// flag KINEO_REVERSE_TRIAL_ENABLED:
//   OFF → 3 Fast/24h (idêntico a FREE_FAST_PREVIEW_LIMIT/FREE_FAST_WINDOW_MS —
//         diff de runtime zero);
//   ON  → 1 Fast por janela rolante de 30 dias, 15s máx, watermark (o watermark
//         do free Fast já existe — isFreePlanFast abaixo). 480p PENDENTE: o
//         builder Creatomate não tem knob de resolução (ver docs/SPRINT do dia).
import { getFreeTierOffer } from '@/lib/freeTierOffer'
import { kineo1GateReason, KINEO1_RETIRED_EVENT, KINEO1_RETIRED_MESSAGE, KINEO1_RETIRED_REASON } from '@/lib/kineo1Gate' // KINEO-E4-SAIDA-B-2026-09-29
import { RENDER_REJECTED_MESSAGE } from '@/lib/render/rejectionMessage'
// KINEO-TRIAL-BLOCKERS-2026-08-07 — BLOQUEADORES #1 e #2 DO QA DE 07/08.
// Esta rota decide marca d'água, clamp de duração, cota do free tier e o 402 do
// motor de AI — e até hoje NÃO SABIA que o reverse trial existe. Uma conta em
// trial ativo tem `plan='free' has_paid=false` no banco (a ativação não escreve
// plano, de propósito: escrever contaminaria MRR e coortes), então TODOS os
// predicados abaixo a liam como free. Resultado medido pelo QA: Seedance
// debitava 20 créditos e tomava 402 aqui (estorno só no sweep do dia seguinte),
// e o Fast saía com marca d'água, cortado em 15s e queimando a cota de 1/30d.
// O comentário que afirmava "contas em trial ativo não passam por aqui" era
// FALSO e foi corrigido junto com o código.
// getEffectiveEntitlement é a fonte única; `isPaidAccount` continua sendo o
// predicado LOCAL desta rota (PAID_PLANS daqui), então com a flag OFF o termo
// novo vale false e o comportamento é idêntico byte a byte.
import {
  getEffectiveEntitlement,
  isTrialActive,
  REVERSE_TRIAL_ENABLED,
  TRIAL_ENTITLEMENT_COLUMNS,
} from '@/lib/reverseTrial'
// KINEO-HOLLYWOOD-HOST-2026-07-13 — HOLLYWOOD HOST MODE v3.5: the hollywood
// narration blocks are synthesized with ONE pinned voice, resolved from the
// full voiceover_script — the SAME resolution the cinematic route ran for the
// host lines, so host speech and b-roll narration share a single narrator.
// Failure preserves the clips for recovery; it never selects a different voice.
import { hollywoodVoiceFromClaim, resolveHollywoodVoice, synthesizeHostSpeech, type HollywoodVoice } from '@/lib/hollywood/hostVoice'
import { hostVoiceTemVelocidadeFinal, velocidadePinadaNoCompose } from '@/lib/kling4PaidSilence' // KINEO-K4-PAGO-SILENCIO-0211e [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
import { narrationLanguage, resolveNarrationLanguage, narrationWordCount } from '@/lib/textLanguage' // KINEO-IDIOMAS-15-2026-09-17 · KINEO-FILME15-FIEL-2610

export const maxDuration = 300

// Push #434 — FORCE-WATERMARK list. Accounts here ALWAYS get the watermark,
// regardless of plan or engine, so Joseph can post self-promo videos from his
// own paid account that advertise the site. Kept fully separate from the
// customer watermark rules below — adding/removing an email here changes
// nothing for real users. To stop watermarking his videos, delete the email.
const FORCE_WATERMARK_EMAILS = new Set<string>([
  'josephsskaf@gmail.com',
])

// Push #064 — durations bumped to 30 / 45 / 60 in lockstep with
// /api/generate-video. Legacy 10 / 50 kept here for backward
// compatibility with any in-flight requests from the old client.
// Push #234 — added 90: the client offers 45/60/90, and without 90 here a
// 90s request silently coerced to 45 → the script was sized for 45s and the
// final video came out ~half the requested length.
// KINEO-DURACAO-2026-08-20 — 35 entra como tier curto oficial do /studio.
// Os demais ficam por compatibilidade com links e clientes antigos.
// KINEO-SEEDANCE-15S-2026-09-29 (B7) — 15 entra: o filme de 15 s do Seedance 1.5. Sem ele, o 15 virava 45 aqui e o
// filme só compunha a 15 s pendurado na ponte do claim (que NÃO age no resgate do finish-stranded-renders: o filme
// resgatado era montado a 45 s).
const SUPPORTED_DURATIONS = [10, 15, 30, 35, 45, 50, 60, 90] as const

// [KINEO-TRIAL-SWAP-2026-08-07] — resolvido no módulo (runtime de servidor; na
// Vercel a env é fixa por deployment, então isto nunca muda no meio da vida do
// processo). Flag OFF ⇒ { limit: 3, windowMs: 24h, maxFreeFastSeconds: null }.
const FREE_OFFER = getFreeTierOffer()

// Push #234 — how far the measured narration may stray from the requested
// duration before we re-synthesize the TTS at an adjusted speed to pull it
// back in line. ±3s matches the product tolerance.
const DURATION_TOLERANCE_SECONDS = 3

// PUSH #94 — VOICEOVER CACHE ENGINE VERSION.
//
// computeVoiceoverCacheKey() (lib/compose.ts) hashes the script text as it
// exists BEFORE the per-section TTS splicing runs. PUSH #93 changed that
// splicing — every section except the last now gets a trailing ellipsis so
// OpenAI renders natural tail silence inside the section's own mp3, killing the
// audible click at each splice point. Because the hashed input never changed,
// every previously-cached voiceover kept serving the old click-y audio forever
// and the #93 fix never reached an existing user.
//
// Salting the key with this constant invalidates the pre-#93 entries EXACTLY
// ONCE: old objects are simply never looked up again (they are not deleted, and
// no other cache — clip vault, video cache, Pixabay memo — is touched). The
// first render after deploy re-synthesizes and re-stores under the new key.
//
// ⚠️ BUMP THIS STRING whenever TTS text preprocessing changes in a way that
// alters the audio for an unchanged script: section splicing/joining, ellipsis
// or pause insertion, marker stripping, SSML, normalization, chunk boundaries.
// Anything already part of the hash (script text, voice, speed, model) does NOT
// need a bump — those invalidate themselves.
// KINEO-PREAQUECER-VOZ-2026-08-28 — a salt migrou para lib/compose (fonte
// única, compartilhada com /api/prewarm-voiceover). Ver comentário lá.
import { VOICEOVER_ENGINE_VERSION } from '@/lib/compose'
import { CARD_ENTRY_CHECKOUT_PATH, CARD_ENTRY_ONLY } from '@/lib/entryPolicy'
// KINEO1-PRIMEIRO-FILME-VIDEO-2026-09-17 — clipes Seedance do primeiro filme são esperados aqui, não na rota fast.
import { FIRST_FILM_AI_CLIPS_EVENT, FIRST_FILM_AI_CLIPS_RESULT_EVENT, FIRST_FILM_AI_CLIPS_AWAIT_MS, SEEDANCE_720P_5S_USD, parsePendingAiClips, awaitPendingAiClips, spliceAiClips } from '@/lib/fastAiClips'
import { writeServerEvent } from '@/lib/serverEvents'
import { restaurarNumerosNaLegenda } from '@/lib/falaNumeros' // KINEO-NUMEROS-FALADOS-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar todos, universalizar"]: a TTS fala o número por extenso, a legenda volta à grafia do roteiro
import { sondarDuracaoDosClipes } from '@/lib/mp4Duration' // KINEO-FRENTE-A-SEM-LOOP-0311 [TRAVA 8.2 — fundador 03/11 "universalizar"]: a duração REAL de cada clipe de b-roll do hollywood (cabeçalho mvhd), para a montagem nunca voltar ao quadro zero
import { cartoonSeriesReceipt } from '@/lib/library/cartoonSeriesServer'
import { desenhoDoClaim, kidsMusicQuieter } from '@/lib/kidsCartoon/kidsCartoon' // KINEO-DESENHO-SOM-2110 [TRAVA 8.2 — vai do fundador 21/10 "experiência no mínimo 9"] — o desenho infantil assinado no claim: legenda opcional e trilha mais baixa
import { vale2612, modoPara2612 } from '@/lib/cinematic/chaveCasa2612' // KINEO-FIM-CASA-2612
import { filmeFicariaCurto2612 } from '@/lib/filmeComEstaVoz2612' // KINEO-FIM-DA-VOZ-2612
import { conferirFim2612, fimDaVoz2612, repartirFim2612, FIM_DA_VOZ_2612, FIM_DA_VOZ_EVENTO_2612 } from '@/lib/fimDaVoz2612' // KINEO-FIM-DA-VOZ-2612
import { aceleracaoNaOrdem2612, maisAceleracao2612, tetoDaVoz2612, VOZ_MAX_2612, ORDEM_DO_FIM_2612, ORDEM_DO_FIM_VERSAO_2612 } from '@/lib/cinematic/ordemDoFim2612' // KINEO-ORDEM-DO-FIM-2612
import { velocidadeDaMontagem2412, segundosEmCameraLenta2612, EVENTO_FIM_INTEIRO_2412, FIM_INTEIRO_IMAGEM_LENTA_2412_VERSAO } from '@/lib/cinematic/fimInteiroImagemLenta2412' // KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412
import { desaceleracaoDaVoz1112, aceitaVozLenta1112, VOZ_LENTA_VERSAO_1112, VOZ_LENTA_EVENTO_1112 } from '@/lib/cinematic/vozLentaMultiBloco1112' // KINEO-VOZ-LENTA-1112
import { VOZ_PISO_EFETIVO } from '@/lib/vozPisoEfetivo' // KINEO-VOZ-PISO-EFETIVO-1112
import { reguaDoMultiBloco0912, claimEhMultiBloco0912, palavrasAlvoDoMultiBloco0912, maxPalavrasDoMultiBloco0912, garantirTetoNoEscalador0912, aceleracaoDaVozNoMultiBloco0912, imagemUtilDoMultiBloco0912, blocosDe0912 } from '@/lib/cinematic/reguaMultiBloco0912' // KINEO-REGUA-MULTIBLOCO-0912 · KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912
import { acelerarPronta2912, narracaoAtiva2912 } from '@/lib/create/ritmoNarracao2912'

// FREE_FAST_PREVIEW_LIMIT e FREE_FAST_WINDOW_MS moraram aqui até 06/08/2026.
// Agora vêm de lib/freeFastQuota.ts, junto da contagem que os usa — o cron
// send-credits-back lia os mesmos números de uma cópia separada.

// ═══════════════════════════════════════════════════════════════════════════
// KINEO-REFUSAL-TELEMETRY-2026-07-30 — TORNAR VISÍVEL A RECUSA
// ═══════════════════════════════════════════════════════════════════════════
// MEDIDO em produção (cqqukkvjjrguayiyjvhh, 30 dias encerrando 30/07):
//
//   244 pessoas clicaram em analisar
//   243 pessoas dispararam Generate  ·  1367 disparos (5,6 por pessoa)
//   135 pessoas saíram com vídeo concluído
//   → 108 PESSOAS (44%) apertaram o botão e não receberam nada
//
//   E apenas ~8 dessas pessoas têm QUALQUER evento de falha registrado
//   (generation_stage_error 5 · video_generation_failed 3 · generate_failed 3).
//
// Ou seja: ~100 pessoas por mês falham em SILÊNCIO. Nada no banco sabe que
// elas falharam, nem por quê.
//
// A causa de o buraco existir é estrutural e está nesta rota: /api/compose tem
// 77 pontos de retorno de erro e, até esta linha, ZERO chamadas de telemetria.
// A rota que decide se um vídeo passa a existir era cega do lado da recusa.
//
// Um detalhe do mesmo levantamento fecha o diagnóstico: no período,
// videos_criados = videos_ok = 256. O render NUNCA falha depois que a linha de
// vídeo existe. Toda a perda é ANTES disso — exatamente aqui.
//
// A hipótese mais forte para o maior pedaço são os 5,6 disparos por pessoa
// contra um teto de 3 por 24h: gente batendo no limite do free. Mas isso é
// HIPÓTESE, e este log existe justamente para deixar de ser. Sem medir a
// recusa não se pode nem consertá-la nem vendê-la — e quem apertou Generate e
// levou "não" é o prospecto mais quente que este produto tem.
//
// Best-effort por projeto: nunca lança, nunca atrasa a resposta ao usuário.
// Uma falha de telemetria não pode virar uma falha de produto.
async function logComposeEvent(
  eventName: string,
  reason: string,
  userId: string | null,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    if (!userId) return
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return
    const db = createAdminClient(url, key, { auth: { persistSession: false } })
    await db.from('events').insert({
      user_id: userId,
      name: eventName,
      path: '/api/compose',
      // Os campos de diagnóstico do próprio evento vêm DEPOIS do spread do call
      // site, nunca antes (lição 4 da sprint 21h de 08/08: `...metadata` por
      // último é colisão silenciosa — `reason` já foi sobrescrito uma vez neste
      // repositório e o evento de falha passou meses gravando outra coisa).
      metadata: { ...metadata, reason },
    })
  } catch (err) {
    console.warn(
      '[compose] refusal telemetry failed (ignorado):',
      err instanceof Error ? err.message : String(err),
    )
  }
}

async function logComposeRefusal(
  reason: string,
  userId: string | null,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  return logComposeEvent('compose_refused', reason, userId, metadata)
}

// KINEO-CREATOMATE-BLACKOUT-2026-08-10 — a recusa do PROVEDOR, vista do lado do
// servidor, com o status e a mensagem que só ele conhece.
//
// Por que um evento novo, e por que com ESTE nome: em 22h de apagão, tudo o que
// o banco guardou foram 55 linhas de `generation_stage_error` escritas pelo
// CLIENTE com `reason='compose_not_ok'` e `http_status=502` — o 502 é o NOSSO,
// e o motivo do Creatomate ia inteiro para `console.error`, ou seja para os
// logs de runtime da Vercel, que nesta conta dão timeout em qualquer janela
// (PROMPT-DIARIO, 30/07 regra 5). O incidente foi diagnosticável em "o
// fornecedor recusou" e em NADA além disso.
//
// O nome é `generation_stage_error` de propósito, e não um nome novo: é o nome
// que a RECUPERAÇÃO (`/api/cron/send-blackout-winback`) lê, tanto para achar o
// marcador de apagão quanto para achar as vítimas. Um marcador com nome próprio
// seria a terceira vez que detecção e recuperação conhecem conjuntos diferentes
// de sintomas — o defeito que o comentário de `BLACKOUT_MARKER_REASONS` existe
// para impedir.
//
// ⚠️ CONSEQUÊNCIA ACEITA E DECLARADA: nesta classe de falha o mesmo evento
// passa a ter DUAS linhas (a do cliente, `compose_not_ok`, e esta,
// `creatomate_rejected`). Contagem por `reason` continua exata; só o total bruto
// de `generation_stage_error` dobra para esta classe. Vale o preço porque a
// linha do cliente só existe se a aba dele sobreviver ao POST — e a que carrega
// o motivo do fornecedor é esta.
//
// DOIS `reason`, e a diferença NÃO é cosmética:
//   · `creatomate_rejected`  — a pessoa PERDEU o vídeo agora (resposta 502).
//     Este é o único que entra em `BLACKOUT_MARKER_REASONS`, porque o win-back
//     existe para pedir desculpa a quem ficou sem nada.
//   · `creatomate_unverified` — recusa ambígua com claim próprio: a resposta é
//     `409 pending` e o cliente ainda vai repolar. Fica registrado e ALERTA o
//     fundador (a detecção não pode depender do formato do apagão), mas não
//     dispara win-back: quem repolou e terminou não perdeu nada, e marcá-lo como
//     vítima transformaria um soluço de 1s do provedor em campanha de e-mail.
// Cobertura conferida: uma recusa ambígua SEM claim próprio cai no `else` e sai
// como 502 — ou seja, um apagão puramente ambíguo continua produzindo
// marcadores terminais para quem não é dono do claim. O par não tem buraco.
//
// AWAIT, nunca `void`: esta escrita nasce dentro de um `catch` que responde na
// linha seguinte, e lambda que responde pode ser congelada antes de a promessa
// resolver. Um instrumento que só grava quando dá sorte é o defeito que ele
// veio consertar (PROMPT-DIARIO, 07/08: "fallback nunca exercitado não é
// fallback"). O custo é irrelevante: este caminho JÁ é o caminho do erro.
async function logCreatomateRejection(
  userId: string | null,
  metadata: { terminal: boolean } & Record<string, unknown>,
): Promise<void> {
  return logComposeEvent(
    'generation_stage_error',
    metadata.terminal ? 'creatomate_rejected' : 'creatomate_unverified',
    userId,
    // `clips_ready` e não `composing`: é o MESMO instante que o cliente já
    // carimba como `clips_ready`/`compose_not_ok`. Dois vocabulários para o
    // mesmo momento fazem o join dar zero (lição 8 da sprint 21h de 08/08).
    { stage: 'clips_ready', ...metadata },
  )
}
// feature/ai-avatar — 'avatar' = premium talking-head render (VEED Fabric).
// Checkpoint 1: no credit cost wired yet (billing lands in checkpoint 2).
// KINEO-HOLLYWOOD-2026-07-09 — 'cinematic_hollywood' added (per-scene engines,
// native audio, block TTS).
type Quality = 'fast' | 'basic' | 'basic_ai' | 'pro' | 'cinematic_ai' | 'cinematic_kling' | 'cinematic_veo' | 'cinematic_sora' | 'cinematic_hollywood' | 'cinematic_h3' | 'cinematic_h3max' | 'cinematic_omni' | 'cinematic_s25' | 'avatar' | 'presenter' // KINEO-H3MAX-2026-10-13

type SubmissionCacheEntry = { promise: Promise<string>; expiresAt: number }
const composeSubmissionCache = new Map<string, SubmissionCacheEntry>()

type SubmissionClaimResult =
  | { kind: 'acquired' }
  | { kind: 'existing'; response: NextResponse }
  | { kind: 'unavailable'; response: NextResponse }

// Creatomate does not document an idempotency key for render creation. Collapse
// racing/retried requests for the same authenticated generation inside a warm
// server instance, and retain the resolved render id briefly so a lost HTTP
// response can be replayed without creating another paid job.
import { endereco3112 } from '@/lib/cinematic/aviso3112'
function submitCreatomateOnce(
  source: Record<string, unknown>,
  key: string | undefined,
  { webhook, owner }: { webhook?: string; owner: { email?: string | null; userId: string } },
): Promise<string> {
  if (!key) return submitCreatomateRender(source, webhook, owner)
  const now = Date.now()
  for (const [cachedKey, entry] of composeSubmissionCache) {
    if (entry.expiresAt <= now) composeSubmissionCache.delete(cachedKey)
  }
  const cached = composeSubmissionCache.get(key)
  if (cached) return cached.promise

  const entry: SubmissionCacheEntry = {
    promise: Promise.resolve(''),
    expiresAt: now + 30_000,
  }
  entry.promise = submitCreatomateRender(source, webhook, owner).then(
    (renderId) => {
      entry.expiresAt = Date.now() + 5 * 60 * 1000
      return renderId
    },
    (error) => {
      // Hold only ambiguous failures. An explicit provider rejection can be
      // retried after the durable claim is released.
      if (error instanceof CreatomateSubmitError && error.ambiguous) {
        entry.expiresAt = Date.now() + 30_000
      } else {
        composeSubmissionCache.delete(key)
      }
      throw error
    },
  )
  composeSubmissionCache.set(key, entry)
  return entry.promise
}

interface ComposeBody {
  cartoon_parent?: unknown
  generationId?: string
  /** KINEO-ADS-SEM-LEGENDA-2026-09-26 — false = sem legenda na tela (hoje só o Studio Ads manda). */
  captions?: boolean
  /** KINEO-ADS-ESTILO-2026-09-26 — estilo da legenda (lib/ads/adStyle) e clima da trilha (vocabulário de lib/musicDirection). */
  caption_style?: string
  music_mood?: string
  clip_urls?: string[]
  voiceover_script?: string
  scene_captions?: string[]
  duration?: number
  topic?: string
  film_title?: string // KINEO-NOME-SEM-FALANTE-2412 — o título do plano; só dá nome ao filme falado
  quality?: string
  // Push #235 — explicit TTS speed from a user-authored script ("speed: 1.05").
  // When present, compose uses the narration verbatim at this speed and skips
  // both the word-count scaling and the duration corrective re-synthesis.
  speed?: number
  // Push #316 — output language (en | pt | es). The OpenAI TTS model is
  // multilingual and auto-detects the language of the input text, so the same
  // 'onyx' voice narrates in Portuguese or Spanish when the script is in that
  // language. We accept and log the param for observability but no voice switch
  // is required.
  language?: string
  // Phase 1 Narration Engine — content vertical hint (e.g. 'mystery', 'finance',
  // 'geography'). Forwarded from analyze-idea via GenerateClient so the persona
  // selector can pick the right voice + speed profile for the niche.
  vertical?: string
  // feature/ai-avatar — avatar mode (quality === 'avatar'). The narration mp3
  // ALREADY exists (generated in /api/generate-avatar and lip-synced by VEED),
  // so compose must NOT re-synthesize TTS — a new mp3 would have different
  // timing and break lip sync. avatar_url is the VEED talking-head MP4 that
  // becomes the main video track.
  avatar_url?: string
  voiceover_url?: string
  real_audio_duration?: number
  // Face-app wave 1 (12/06) — Hook Avatar: the avatar MP4 only covers the
  // first ~N seconds; b-roll tiles the rest. Forwarded to buildCreatomateSource.
  avatar_hook_seconds?: number
  // KINEO-HOLLYWOOD-2026-07-09 — per-scene metadata, PARALLEL to clip_urls
  // (quality === 'cinematic_hollywood' only). scene_engines routes the per-clip
  // volume (dialogue 100% / cinematic 55% / support 35%); scene_narrations is
  // the TTS text per scene (null = native audio only — NEVER TTS over a
  // dialogue scene); scene_seconds is each scene's planned timeline length.
  // KINEO-HOLLYWOOD-HOST-2026-07-13 — 'host' accepted in scene_engines: an
  // anchored dialogue scene rendered on Kling AI Avatar v2 with our TTS baked
  // in (one voice for the whole video). Treated like dialogue for volume/
  // narration/captions, but its scene_seconds are the MEASURED audio length
  // and are honored exactly (no 5|10 snap).
  scene_engines?: string[]
  scene_narrations?: (string | null)[]
  scene_seconds?: number[]
  // KINEO-HOLLYWOOD-21-2026-07-10 (bug b) — the EXACT spoken line per dialogue
  // scene (null for cinematic/support), parallel to clip_urls. It is checked
  // against the clip transcript; captions never substitute for missing audio.
  scene_dialogues?: (string | null)[]
  // KINEO-OWN-VOICE-2026-07-10 (Prioridade 3, cliente $200/mês) —
  // Level A: the user's OWN pre-recorded narration (our public storage URL).
  // Compose skips TTS entirely and captions come from Whisper transcription
  // of the real audio instead of the script text.
  user_voiceover_url?: string
  // Level B: narrate with the user's CLONED voice (profiles.voice_clone_id,
  // created in Avatar Studio). An explicit voice cannot become a default voice.
  use_cloned_voice?: boolean
  // KINEO-LEGENDA-GRAFIA-DO-ROTEIRO-2026-09-28 — 'tts' = o áudio de user_voiceover_url é TTS do próprio
  // voiceover_script (hoje só o Studio Ads manda, pelo modo serviço). Sem o campo, voz enviada = gravação humana.
  narration_source?: string
}

export async function POST(req: NextRequest) {
  if (req.headers?.get('x-kineo-wait') === 'early') {
    const { stream3112 } = await import('@/lib/preview3112')
    return stream3112((send, withdraw) => submitCompose(req, send, withdraw))
  }
  return submitCompose(req)
}

async function submitCompose(req: NextRequest, sendPreview?: import('@/lib/preview3112').SendPreview3112, withdrawPreview?: () => void) {
  // ═══ KINEO-COMPOSE-FALHA-COM-NOME-2026-09-22 — o compose passa a GRAVAR por que morreu ═══
  // Proposta de 22/09 (docs/PROPOSTA-MOTORES-VOLTA-2026-09-22.md): H3 15/09 (2×) e Omni 16/09 despacharam 7/7 e
  // 11/11 na fal e morreram ~40 s depois do claim de compose — o cliente viu `stage=failed` sem texto e o ledger
  // sintetizou `unreported_stage_failure`. Em 30 dias: 637 claims, 137 recusas, ZERO evento de falha do compose.
  // O catch final devolvia "Something went wrong" e não gravava nada. Agora: o contexto (quem, qual motor, qual
  // geração, em que estágio) vive fora do try, e a exceção vira `compose_failed` com a mensagem — para os 8 motores.
  const inicioDaRota2212 = Date.now() // VOZ-CONFERIDA-2212
  let aceito2912 = 0
  const composeCtx: { userId: string | null; quality: string | null; generationId: string | null; stage: string } = { userId: null, quality: null, generationId: null, stage: 'start' }
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'AI service is not configured.' },
        { status: 500 }
      )
    }
    if (!process.env.CREATOMATE_API_KEY) {
      return NextResponse.json(
        { error: 'Render service is not configured.' },
        { status: 500 }
      )
    }
    // Push #049 — fail fast if the service-role key is missing. Without
    // it the voiceover upload cannot reach Supabase storage and we'd
    // burn an OpenAI TTS call on a job we can't finish.
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('[compose] SUPABASE_SERVICE_ROLE_KEY is not configured — refusing to start render.')
      return NextResponse.json(
        { error: 'Voiceover storage is not configured. Please contact support.' },
        { status: 500 }
      )
    }
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      console.error('[compose] NEXT_PUBLIC_SUPABASE_URL is not configured.')
      return NextResponse.json(
        { error: 'Storage backend is not configured.' },
        { status: 500 }
      )
    }

    // KINEO-SERVICE-FINISH-2026-08-19 — modo serviço do finisher de renders
    // órfãos (cron finish-stranded-renders): `Authorization: Bearer CRON_SECRET`
    // + `x-kineo-service-user` identificam o DONO REAL da geração abandonada.
    // Fail-closed: sem CRON_SECRET no env o modo não existe; header errado cai
    // no fluxo normal de cookie. O segredo substitui SÓ o cookie — toda a
    // cadeia de assinaturas (claim HMAC, authorized_completed_urls, custo por
    // tier) roda idêntica com o userId informado, então o pior que um portador
    // do segredo consegue é COMPLETAR o render que o próprio dono já pagou.
    const serviceSecret = process.env.CRON_SECRET
    const serviceUserHeader = (req.headers.get('x-kineo-service-user') ?? '').trim()
    const isServiceFinish =
      !!serviceSecret &&
      req.headers.get('authorization') === `Bearer ${serviceSecret}` &&
      /^[0-9a-f-]{36}$/i.test(serviceUserHeader)
    // `supabase` e `user` alimentam TODO o resto da rota. Auditoria de
    // 19/08: cada uso downstream filtra explicitamente por user.id (.eq) —
    // nenhum depende de RLS implícito — então o client admin no modo serviço
    // mantém o mesmo escopo de dados do client de cookie.
    let supabase: SupabaseClient
    let user: { id: string; email?: string | null; email_confirmed_at?: string | null }
    if (isServiceFinish) {
      const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (!svcUrl || !svcKey) {
        return NextResponse.json({ error: 'Service mode unavailable.' }, { status: 503 })
      }
      supabase = createAdminClient(svcUrl, svcKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
      if (await confirmedSuspension(supabase.auth.admin, serviceUserHeader)) return NextResponse.json(suspendedError, { status: 403 })
      const { data: svcProfile } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', serviceUserHeader)
        .maybeSingle()
      user = { id: serviceUserHeader, email: svcProfile?.email ?? null }
      console.log(`[compose] service-finish mode for user=${serviceUserHeader.slice(0, 8)}`)
    } else {
      supabase = createClient()
      const {
        data: { user: cookieUser },
      } = await supabase.auth.getUser()
      if (accountSuspended(cookieUser)) return NextResponse.json(suspendedError, { status: 403 })
      if (!cookieUser) {
        return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
      }
      user = cookieUser
    }
    const authenticatedUserId = user.id

    let body: ComposeBody
    try {
      body = (await req.json()) as ComposeBody
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }

    // feature/ai-avatar — avatar requests are validated below (quality parse +
    // URL allow-list); they may legitimately carry ZERO stock clips because
    // the talking head fills the whole timeline.
    // KINEO-PRESENTER-2026-07-10 — 'presenter' (Kling AI Avatar v2, 60cr) is
    // an avatar-shaped request: same payload contract, cheaper engine.
    const isAvatarReq =
      ((body.quality ?? '').toString() === 'avatar' || (body.quality ?? '').toString() === 'presenter') &&
      typeof body.avatar_url === 'string' &&
      body.avatar_url.trim().length > 0

    const clipUrls = Array.isArray(body.clip_urls)
      ? body.clip_urls.filter((u) => typeof u === 'string' && u.trim().length > 0)
      : []
    if (clipUrls.length === 0 && !isAvatarReq) {
      return NextResponse.json({ error: 'clip_urls is required.' }, { status: 400 })
    }

    // Push #236 — sanitize at the boundary so NO script marker ([Pexels: ...],
    // [Scene], [HOOK]), directive line (speed:/duration:/...), or markdown can
    // reach TTS or the on-screen captions. This is the single server-side
    // chokepoint every narration path flows through before it is both spoken
    // (generateTTS) and rendered as caption text (buildCreatomateSource).
    // Idempotent: verbatim scripts are already clean; raw-prompt fallbacks are
    // cleaned here.
    // KINEO-VOICEOVER-SALVAGE-2026-08-13 — o 400 mais caro da casa.
    //
    // Medido em produção: um cadastro novo vindo de `chatgpt.com` (13/08
    // 08:25Z) colou o próprio roteiro, chegou a `clips_ready` — roteiro pronto,
    // B-roll pago e baixado — e levou `voiceover_script is required.` na tela
    // 3min40 depois de se cadastrar. Tentou de novo, levou o mesmo erro, abriu
    // a página de preços e nunca mais voltou. Zero vídeos.
    //
    // A causa é uma junta entre duas defesas corretas: o cliente garante texto
    // NÃO-VAZIO ANTES do saneamento (KINEO-VOICEOVER-FALLBACK-2026-06-30) e o
    // servidor decide o 400 DEPOIS dele. `cleanNarration` derruba a linha
    // inteira em `- bullet`, `## header` e MAIÚSCULAS — que é, literalmente, o
    // formato em que o ChatGPT escreve roteiro. O texto some por completo e a
    // pessoa recebe uma mensagem de erro de desenvolvedor.
    //
    // Ordem de resgate, do mais fiel ao mais bruto — cada degrau só existe
    // porque o anterior devolveu string vazia:
    //   1. saneamento normal (idêntico ao de sempre — nada regride);
    //   2. saneamento tolerante: desembrulha `-`/`#`/cercas e mantém as
    //      palavras, mas ainda derruba `speed:`, specs de formato, seções de
    //      metadados e a linha que é só "HOOK";
    //   3. o `topic` do próprio usuário, saneado.
    // Só depois dos três o 400 continua sendo a resposta certa: aí realmente
    // não havia nada para narrar.
    const rawVoiceover = (body.voiceover_script ?? '').toString()
    let voiceoverScript = stripScriptMarkers(rawVoiceover)
    let voiceoverRecovery: 'none' | 'lenient' | 'captions' | 'topic' = 'none'
    if (!voiceoverScript && rawVoiceover.trim()) {
      const salvaged = salvageScriptNarration(rawVoiceover)
      if (salvaged) {
        voiceoverScript = salvaged
        voiceoverRecovery = 'lenient'
      }
    }
    // ═══ sprint-v1v4 #21 — DEGRAU 3: AS LEGENDAS DE CENA ═══════════════════
    // O MESMO pedido que chegou sem narracao traz `scene_captions`, que foram
    // escritas A PARTIR da narracao. Se o roteiro sumiu e as legendas
    // sobreviveram, elas SAO o roteiro. Entra ANTES do `topic` porque `topic` e
    // a ideia crua que ela digitou, e a legenda e o roteiro dela. Passa pelo
    // MESMO limpador dos outros degraus — nada afrouxa.
    if (!voiceoverScript) {
      const fromCaptions = narracaoDasLegendas(body.scene_captions, stripScriptMarkers)
      if (fromCaptions) {
        voiceoverScript = fromCaptions
        voiceoverRecovery = 'captions'
      }
    }
    if (!voiceoverScript) {
      const fromTopic = stripScriptMarkers((body.topic ?? '').toString())
      if (fromTopic) {
        voiceoverScript = fromTopic
        voiceoverRecovery = 'topic'
      }
    }
    if (voiceoverRecovery !== 'none') {
      // Sem este log o conserto é invisível: o sucesso dele é a AUSÊNCIA de um
      // evento. Aqui fica quantas vezes por dia o saneamento comeu um roteiro
      // inteiro — e, se `topic` virar o degrau comum, é sinal de que o modo
      // tolerante ainda está apertado demais.
      console.log('[compose] voiceover recovered', JSON.stringify({
        via: voiceoverRecovery,
        raw_len: rawVoiceover.trim().length,
        out_len: voiceoverScript.length,
        user: authenticatedUserId,
      }))
    }
    if (!voiceoverScript) {
      // ═══ sprint-v1v4 #21 — O 400 MAIS CARO DA CASA GANHA UMA CAUSA ═══════
      // Medido: 4 pessoas em 30 dias, TODAS com `mode=fast` e `duration=45`,
      // todas ja em `clips_ready` (B-roll pago e baixado). E ate hoje este
      // `return` nao gravava NADA — nem log, nem evento. Tres semanas depois do
      // resgate de 13/08 ainda nao se sabia qual metade quebra: o texto nao
      // chega (defeito de ESTADO no cliente) ou chega e o limpador come
      // (defeito do LIMPADOR). `diagnosticarPerda` responde isso em uma
      // palavra. Best-effort: telemetria nunca atrasa nem derruba a resposta.
      const perda = diagnosticarPerda({
        brutoRecebido: body.voiceover_script,
        legendasRecebidas: body.scene_captions,
        topicoRecebido: body.topic,
      })
      console.warn('[compose] voiceover PERDIDO', JSON.stringify({
        causa: perda.causa, ...perda.detalhes, user: authenticatedUserId,
      }))
      // ═══ sprint-v1v4 #22 — E SE ESTA JA E A SEGUNDA EM CINCO MINUTOS? ═══
      // O caso real de 31/08: 23:03:53 este mesmo 400 com duration=45, e
      // 23:04:15 ELE DE NOVO com duration=35. A pessoa mudou o que a primeira
      // mensagem mandou mudar e levou a mesma parede 22 segundos depois.
      // Nao ha mensagem de cliente aqui (o 400 e literal de desenvolvedor),
      // entao o sufixo VIRA a mensagem — e so a partir da segunda vez.
      let espiralCompose: ReturnType<typeof avaliarEspiral> = null
      try {
        const urlEsp = process.env.NEXT_PUBLIC_SUPABASE_URL
        const keyEsp = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (urlEsp && keyEsp && authenticatedUserId) {
          const dbEsp = createAdminClient(urlEsp, keyEsp, { auth: { persistSession: false } })
          const agoraEsp = Date.now()
          espiralCompose = avaliarEspiral({
            historico: await historicoDeParedes(dbEsp, authenticatedUserId, agoraEsp),
            paredeAtual: 'roteiro_perdido',
            agora: agoraEsp,
          })
          if (espiralCompose) {
            await dbEsp.from('events').insert({
              user_id: authenticatedUserId,
              name: 'refusal_spiral',
              path: '/api/compose',
              metadata: {
                posicao: espiralCompose.posicao,
                parede: espiralCompose.parede,
                parede_anterior: espiralCompose.paredeAnterior,
                mesma_parede: espiralCompose.mesmaParede,
                minutos_desde_ultima: espiralCompose.minutosDesdeUltima,
                paredes: espiralCompose.paredes,
                sufixo_entregue: espiralCompose.sufixo !== null,
              },
            })
          }
        }
      } catch { /* espiral nunca derruba nem atrasa a recusa */ }
      // Read only PAST refusals: the current one is counted by avaliarEspiral.
      await logComposeRefusal('voiceover_lost', authenticatedUserId, {
        causa: perda.causa,
        ...perda.detalhes,
        duration: Number(body.duration) || null,
      })
      return NextResponse.json(
        { error: mensagemComEspiral('voiceover_script is required.', espiralCompose) },
        { status: 400 },
      )
    }

    const sceneCaptions = Array.isArray(body.scene_captions)
      ? body.scene_captions
          .map((c) => (typeof c === 'string' ? c.trim() : ''))
          .filter((c) => c.length > 0)
      : []

    // KINEO-MULTIFORMATO-2026-09-02 — enquadramento do master. Ausente ou
    // inválido = '9:16': todo render existente, todo cron de resgate e todo
    // retry antigo continuam byte-a-byte iguais.
    let aspectRequested = normalizeAspect((body as { aspect?: unknown }).aspect)
    const requestedDuration = Number(body.duration) || 45
    // Avatar duration fix (02/07, TAAFT reviewer bug) — avatar renders follow
    // the REAL narration length (a 4s verbatim line is a ~4s video), so the
    // requested duration is only sanity-clamped for them instead of coerced to
    // the Shorts whitelist. The old coercion turned a short verbatim request
    // (e.g. duration=4 from AvatarStudioClient) into 45, and combined with the
    // ">4s" plausibility gate below produced a 45s render where the avatar
    // speaks for ~4s and the remaining ~40s is black screen.
    // [KINEO-TRIAL-SWAP-2026-08-07] — `let`, não `const`: o free tier com a
    // flag do reverse trial ligada limita o Fast grátis a 15s, e a decisão
    // "este request é free" só existe depois do lookup de plano (isFreePlanFast,
    // abaixo). O clamp acontece lá, ANTES de qualquer reserva/TTS. Flag OFF:
    // nenhuma reatribuição — valor idêntico ao de sempre.
    let duration = isAvatarReq
      ? Math.max(3, Math.min(90, Math.round(requestedDuration)))
      : (SUPPORTED_DURATIONS as readonly number[]).includes(requestedDuration)
        ? requestedDuration
        : 45

    let quality: Quality = ((): Quality => {
      const q = (body.quality ?? 'basic_ai').toString()
      // Push #315 — added cinematic_ai for fal.ai Wan 2.1 mode (3 credits).
      // feature/ai-avatar — 'avatar' accepted ONLY when the request actually
      // carries an avatar payload (validated above).
      if (q === 'avatar') return isAvatarReq ? 'avatar' : 'basic_ai'
      // KINEO-PRESENTER-2026-07-10 — 'presenter' accepted with the same
      // avatar-payload validation (unlisted quality would collapse to
      // basic_ai and silently undercharge — the #315 revenue-leak lesson).
      if (q === 'presenter') return isAvatarReq ? 'presenter' : 'basic_ai'
      // KINEO-HOLLYWOOD-2026-07-09 — cinematic_hollywood accepted.
      // KINEO-H3-FIX-2026-08-19 — sem 'cinematic_h3' aqui o normalize colapsava
      // o render H3 para 'basic_ai' (8 creditos) e a composicao errada.
      return q === 'fast' || q === 'basic' || q === 'pro' || q === 'cinematic_ai' || q === 'cinematic_kling' || q === 'cinematic_veo' || q === 'cinematic_sora' || q === 'cinematic_hollywood' || q === 'cinematic_h3' || q === 'cinematic_h3max' || q === 'cinematic_omni' || q === 'cinematic_s25' ? q : 'basic_ai' // KINEO-H3MAX-2026-10-13
    })()

    // Push #316 — output language. OpenAI TTS auto-detects from the script text.
    const idiomaDoFilme = resolveNarrationLanguage(body.language, voiceoverScript) // KINEO-FILME15-FIEL-2610 — a MESMA regra da rota de geração: escolha explícita vence; "en" (a interface) cede ao idioma claro do roteiro. Pena dourada (26/10): roteiro em português, interface em inglês → voz inglesa, Whisper sem idioma, legenda em outra língua
    let language = idiomaDoFilme.language // KINEO-IDIOMAS-15: qualquer código do catálogo · KINEO-FILME15-FIEL-2610 (era const narrationLanguage(body.language) ?? 'en'; o claim assinado pode corrigir logo abaixo)
    if (idiomaDoFilme.switched) console.warn(`[compose] KINEO-FILME15-FIEL-2610: interface pediu ${String(body.language ?? 'en')}, o roteiro está em ${language} (confiança ${idiomaDoFilme.confidence}) — o filme segue o roteiro`) // KINEO-FILME15-FIEL-2610
    const rawGenerationId = typeof body.generationId === 'string' ? body.generationId.trim() : ''
    if (!validComposeGenerationId(rawGenerationId)) {
      return NextResponse.json(
        { error: 'This generation is missing its safety id. Please start it again.' },
        { status: 400 },
      )
    }
    const generationId = rawGenerationId
    composeCtx.userId = authenticatedUserId; composeCtx.generationId = generationId; composeCtx.quality = quality; composeCtx.stage = 'claimed' // KINEO-COMPOSE-FALHA-COM-NOME
    const submissionKey = `${authenticatedUserId}:${generationId}`
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      console.error('[compose] distributed submission guard unavailable: service-role env missing')
      return NextResponse.json(
        { error: 'Render safety check is temporarily unavailable. Nothing was submitted. Please retry.' },
        { status: 503 },
      )
    }
    const composeAdmin: SupabaseClient = createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const tempo = cronometroDaMontagem() // KINEO-FILME-RAPIDO-1710 · tempo — voz, transcrição, música e envio ao Creatomate, em ms (evento compose_stage_timing)
    let trilha3112: ReturnType<typeof reciboDaTrilha3112> | undefined
    const audioDoClique = montagemComAudioDoClique({ db: composeAdmin, generationId, lookup: lookupCachedVoiceover, esperarLyria, orcamentoLyriaMs: LYRIA_WAIT_BUDGET_MS }) // KINEO-FILME-RAPIDO-1710 — a trilha e a voz pedidas no clique (lib/audioNoClique): pega o pronto, espera um pouco o que está a caminho, senão gera como sempre
    let cinematicBirthClaim: CinematicClaim | null = null
    // KINEO-CREDITO-POR-SEGUNDO-2612 — a montagem confere e reserva pela regra ASSINADA no nascimento do filme, nunca pela conta: quem comprou um plano no meio não
    // muda o preço do filme que já começou. Filme sem a marca = 'filme'. A função de custo entra com outro nome no import, então um preço sem regra não compila.
    const creditCostForDuration = (quality: Parameters<typeof custoPorDuracao>[0], pago: boolean, segundos: number): number =>
      custoPorDuracao(quality, pago, segundos, lerRegraDoCredito(cinematicBirthClaim?.response?.credit_rule))
    let paidKling4PriceVerified = false
    let paidKling4PromoVerified = false
    let paidKling4EngineUsed: string | null = null
    // KINEO-KLING25-PLANOS-5S-2026-09-28 — segundos de cada clipe e onde a fala de cada um começa, SÓ do claim assinado
    // (nunca do corpo): null = montagem de hoje
    let signedClipPlan: ReturnType<typeof alignSignedClipPlan> = null
    let cinematicSceneMetadataInvalid = false
    let avatarBirthClaim: VerifiedAvatarBirthClaim | null = null
    const cinematicClaimLoad = await loadVerifiedCinematicClaim({
      db: composeAdmin,
      secret: serviceRoleKey,
      userId: authenticatedUserId,
      generationId,
    })
    if (!cinematicClaimLoad.ok) {
      console.error('[compose] cinematic birth lookup failed:', cinematicClaimLoad.error)
      return NextResponse.json(
        { error: 'AI clip ownership could not be verified. Nothing was submitted.' },
        { status: 503 },
      )
    }
    cinematicBirthClaim = cinematicClaimLoad.claim
    // A conta autenticada continua dona da montagem. Só a direção segue o modo do filme.
    const comoCliente3112 = cinematicBirthClaim?.response?.como_cliente === true
    const emailDaConta = user.email
    if (comoCliente3112) user = { ...user, email: null }
    // KINEO-SEM-LEGENDA-2026-10-06 — captions:false = versão B (sem legenda e sem título-gancho) SÓ para conta interna; o Studio Ads segue tirando a legenda
    // como desde 26/09 (modo serviço + narration_source 'tts'); cliente que mandar é ignorado — filme como hoje — e o servidor grava o rastro. KINEO-SEM-LEGENDA-2026-10-06
    const calado0101 = cinematicBirthClaim?.userId === authenticatedUserId ? doClaim0101(cinematicBirthClaim.response) : null
    const semVoz0101 = calado0101?.narration === 'none'
    const semLegenda = decidirLegenda({ captions: calado0101 ? false : body.captions, interna: isInternalEmail(user.email), studioAds: isServiceFinish && body.narration_source === 'tts', pedidoAssinado: !!calado0101 }) // KINEO-SEM-LEGENDA-2026-10-06
    if (semLegenda.motivo === 'ignorado_cliente') { await registrarSemLegendaIgnorado({ userId: authenticatedUserId, generationId, quality }); delete body.captions } // KINEO-SEM-LEGENDA-2026-10-06
    const avisoMontagem = () => ({
      webhook: cinematicBirthClaim ? endereco3112('creatomate', authenticatedUserId, generationId, emailDaConta) : undefined,
      owner: { email: emailDaConta, userId: authenticatedUserId },
    })
    // KINEO-FALA-PARA-CLIENTE-2611 [CEO 26/11] (4) o filme que vai sair FALADO (o claim pediu, o Gemini entregou sem queda, um clipe só) não gera nem guarda o TTS
    // da narração, que não toca: sem custo à toa e sem o 502 do upload. (1) O filme pedido falado que sai NARRADO lê a narração sem os rótulos "Nome:".
    // Sem a fala pedida no claim, nada muda (byte a byte).
    const falaPedida2611 = typeof falaPedidaNoClaim2611 === 'function' && falaPedidaNoClaim2611(cinematicBirthClaim?.response)
    // KINEO-FALA-LONGA-30-2412 — o filme falado de dois trechos (só a casa): a marca está no claim assinado. Vai pelo mesmo caminho do falado de 15 s: sem narração.
    const falaLonga2412 = typeof lerMarcaDaFalaLonga2412 === 'function' ? lerMarcaDaFalaLonga2412(cinematicBirthClaim?.response) : null
    const faladoPrevisto2611 = !!falaLonga2412 || falaPedida2611 && typeof montagemFalada2511 === 'function' && montagemFalada2511((cinematicBirthClaim?.response?.kling4_trial ?? null) as Record<string, unknown> | null, cinematicBirthClaim?.falModels?.[0]) && clipUrls.filter((u) => typeof u === 'string' && u.trim()).length === 1
    if (falaPedida2611 && !faladoPrevisto2611 && typeof semRotulosDaFala2611 === 'function') voiceoverScript = semRotulosDaFala2611(voiceoverScript) || voiceoverScript
    const trialEngine = kling4TrialEngineFromClaim(cinematicBirthClaim?.response)
    if (trialEngine !== null) {
      aspectRequested = '9:16'
      // Recovery can reach compose without replaying birth; restore its one-per-film event too.
      const marker = cinematicBirthClaim!.response!.kling4_trial as { country?: string | null; cost_usd: number }
      const porta0212 = (marker as { porta_0212?: unknown }).porta_0212 // KINEO-FILME-15S-SEM-H3-0212 — o filme padrão de 15 s na esteira do grátis: nada no razão do grátis; o evento próprio
      if (typeof porta0212 === 'string') await gravarSeloDoFilme15s0212(composeAdmin, { userId: authenticatedUserId, generationId, metadata: seloDoFilme15s0212(marker as unknown as Record<string, unknown>, cinematicBirthClaim!.falModels ?? [], { generationId, porta: porta0212 }) }) // KINEO-FILME-15S-SEM-H3-0212
      else { // KINEO-FILME-15S-SEM-H3-0212 — o grátis de sempre, byte a byte
      await recordKling4TrialFilm(composeAdmin, { jobId: generationId, userId: authenticatedUserId,
        country: marker.country, engineUsed: trialEngine, costUsd: marker.cost_usd })
      if (typeof gravarSeloDoFilmeGratis2511 === 'function') await gravarSeloDoFilmeGratis2511(composeAdmin, { jobId: generationId, userId: authenticatedUserId, marker }) // KINEO-GEMINI-NA-ESTEIRA-2511 [revisora 25/11, conserto 1]
      } // KINEO-FILME-15S-SEM-H3-0212
    }
    { // KINEO-FILME15-FIEL-2610 — o idioma que a rota de geração resolveu viaja no claim assinado e VENCE o da interface (pena dourada 26/10: rota pt, compose 'en' → voz inglesa, Whisper sem idioma, legenda errada)
      const idiomaDoClaim = narrationLanguage((cinematicBirthClaim?.response as { language?: unknown } | undefined)?.language) // KINEO-FILME15-FIEL-2610
      if (idiomaDoClaim && idiomaDoClaim !== language) { // KINEO-FILME15-FIEL-2610
        console.warn(`[compose] KINEO-FILME15-FIEL-2610: idioma do claim ${idiomaDoClaim} vence ${language} (interface ${String(body.language ?? 'en')})`) // KINEO-FILME15-FIEL-2610
        language = idiomaDoClaim // KINEO-FILME15-FIEL-2610
      } // KINEO-FILME15-FIEL-2610
    } // KINEO-FILME15-FIEL-2610
    const qualityFailureResponse =(facts: Record<string, unknown>, message?: string): NextResponse => NextResponse.json({
      ...facts, qualityCheckFailed: true, generationId, retryable: false,
      error: message ?? 'This generation did not pass the final quality check. No final video was submitted. Review the recovery details below.',
    }, { status: 422 })
    const cinematicQualities = new Set<Quality>([
      'cinematic_ai', 'cinematic_kling', 'cinematic_veo',
      'cinematic_sora', 'cinematic_hollywood', 'cinematic_h3', 'cinematic_h3max', 'cinematic_omni', 'cinematic_s25', // KINEO-H3MAX-2026-10-13
    ])
    const clientRequestedCinematic = cinematicQualities.has(quality)
    if (cinematicBirthClaim) {
      if (cinematicBirthClaim.status !== 'settled') {
        if (cinematicBirthClaim.status === 'released') {
          const resolved = await readVerifiedQualityRejection({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId })
          return qualityFailureResponse(resolved ? { ...resolved } : {
            reason: 'generation_closed', refunded: false, refundConfirmed: false, claimReleased: true,
            outcome: 'quality_rejection_support_pending',
          }, 'This generation is closed. It will not be submitted again. Your script is kept; review the recovery details below.')
        }
        return NextResponse.json(
          { error: 'Your AI scenes are still being finalized.', pending: true, retry_after_ms: 2500 },
          { status: 409 },
        )
      }
      const trustedQuality = cinematicBirthClaim.quality as Quality
      const authorizedUrls = cinematicBirthClaim.authorizedCompletedUrls
        .filter((url): url is string => typeof url === 'string' && url.length > 0)
      if (!isAvatarReq && faltaBloco2612(cinematicBirthClaim.response, authorizedUrls.length, cinematicBirthClaim.falRequestIds.length)) { // KINEO-BLOCO-PERDIDO-2612 — última porta: com um bloco a menos nada é montado; a consulta das cenas refaz ou devolve
        return NextResponse.json({ error: 'Your AI scenes are still being finalized.', pending: true, retry_after_ms: 2500 }, { status: 409 })
      }
      const inputsMatch =
        authorizedUrls.length === clipUrls.length &&
        authorizedUrls.every((url, index) => url === clipUrls[index])
      // ═══ KINEO-DEGRAU-2026-09-03 — A DURAÇÃO ASSINADA VENCE O BOTÃO ═══════
      // O generate-video-cinematic agora pode DESCER a duração sozinho quando
      // a fala verbatim não enche o botão (35→30, 60→40…), e o claim nasce com
      // o custo dessa duração EFETIVA (`response.duration`, assinado no hash).
      // O navegador continua mandando o botão que apertou (35/60/90) — e este
      // valor também é o que o clamp acima coerce para 45 quando não está no
      // seletor. Sem esta ponte, a regra dura logo abaixo compararia o custo
      // de 30s do claim com o custo de 35s do botão → "clips do not match" →
      // filme com todas as cenas prontas nunca montado (a regressão de 02/09,
      // agora em escala). A ponte só age quando (a) o claim traz uma duração
      // MENOR que a pedida e (b) o custo do claim é EXATAMENTE o custo dessa
      // duração — ou seja, só reconhece um degrau legítimo do servidor, nunca
      // deixa o cliente esticar o filme. A regra dura continua sendo aplicada
      // logo abaixo, agora contra a duração que o claim assinou; e a duração
      // do compose (TTS, timeline, corte) passa a ser a do filme real.
      // [TRAVA 8.2 — Tarefa 0 do pedido de 01/10] KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01 — a "Estrela do filme" cobra filme + sobretaxa
      // (38 + 6 = 44) e assina a sobretaxa na resposta do claim; as duas conferências de preço abaixo somam ESSE número (lido [KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01]
      // do claim assinado, nunca do corpo). Sem estrela ou claim antigo = 0 → as linhas de sempre decidem. [KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01]
      const estrelaSobretaxaAssinada = sobretaxaAssinadaDaEstrela(cinematicBirthClaim.response, cinematicBirthClaim.creditCost) // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
      const sobretaxaAssinada = estrelaSobretaxaAssinada + sobretaxaAssinadaDoHd1080_2412(cinematicBirthClaim.response, cinematicBirthClaim.creditCost) // KINEO-HD1080-2412
      const paidMarker = cinematicBirthClaim.response?.kling4_paid as Record<string, unknown> | undefined
      if (paidMarker?.version === 'kling4_paid_2810' && trustedQuality === 'cinematic_hollywood') {
        const paidDuration = Number(cinematicBirthClaim.response?.duration)
        if (![15, 30, 60].includes(paidDuration) || paidMarker.seconds !== paidDuration ||
          !['kling4', 'seedance15_fallback'].includes(String(paidMarker.engine_used)) ||
          cinematicBirthClaim.falRequestIds.length !== clipUrls.length ||
          cinematicBirthClaim.authorizedCompletedUrls.some((url, i) => !url || url !== clipUrls[i])) {
          return NextResponse.json({ error: 'The complete signed Kling 4.0 film is required.' }, { status: 400 })
        }
        paidKling4PromoVerified = isKling4PromoCinematicClaim(cinematicBirthClaim) && await verifyKling4PromoReservation(composeAdmin,
          { userId: authenticatedUserId, jobId: generationId, kind: 'film', seconds: paidDuration })
        paidKling4PriceVerified = paidKling4PromoVerified || cinematicBirthClaim.creditCost === kling4PaidCredits(paidDuration)
        if (!paidKling4PriceVerified) return NextResponse.json({ error: 'Kling 4.0 billing could not be verified.' }, { status: 503 })
        paidKling4EngineUsed = String(paidMarker.engine_used)
        duration = paidDuration
      }
      {
        const claimDurationRaw = Number(cinematicBirthClaim.response?.duration)
        const claimDuration = Number.isFinite(claimDurationRaw) && claimDurationRaw > 0 ? claimDurationRaw : null
        if (
          !isServiceFinish &&
          claimDuration !== null &&
          claimDuration < duration &&
          cinematicBirthClaim.creditCost === creditCostForDuration(trustedQuality, true, claimDuration) + sobretaxaAssinada && // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
          (sobretaxaAssinada > 0 || // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
          cinematicBirthClaim.creditCost === creditCostForDuration(trustedQuality, true, claimDuration)
          ) // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
        ) {
          console.warn(`[compose] KINEO-DEGRAU: botao ${duration}s, claim assinado em ${claimDuration}s — compondo em ${claimDuration}s`)
          duration = claimDuration
        }
      }
      if (
        !cinematicQualities.has(trustedQuality) || quality !== trustedQuality ||
        // ⚠️ KINEO-DURACAO-FIX-2026-08-20 — BLOQUEADOR DE COBRANÇA.
        // Esta linha comparava o custo do claim com o preço FIXO de 60s. Desde
        // que o crédito passou a escalar com a duração, um render de 35s (12cr)
        // ou de 90s (30cr) nascia com um custo que NUNCA batia com o de 60s
        // (20cr) — e a compose recusava com "These AI clips do not match their
        // signed generation" DEPOIS de o crédito já ter sido debitado.
        // Ou seja: os dois tiers novos estavam quebrados em produção, e do pior
        // jeito possível (cobra e não entrega). Pego na auditoria, não por
        // cliente — mas era questão de minutos.
        // A verificação continua existindo e continua dura: ela só passa a usar
        // a MESMA função que criou o claim.
        // ═══ KINEO-RESGATE-CUSTO-2026-09-02 — REGRESSAO DO #39, PEGA NO 1o DIA ═══
        // O auto-start pede 45s (valor que o seletor nao tem); o claim nasce com
        // o custo de 45s (19cr); o #39 (17:51 de 01/09) passou a aterrissar o
        // alvo fantasma em 35s; e o RESGATE do servidor (finish-stranded) chega
        // aqui com duration=35 → 15cr ≠ 19cr → "clips do not match" → filme
        // com TODAS as cenas prontas nunca montado (wummm709, 02/09 02:53,
        // trial inteiro preso). O navegador ainda manda 45 e por isso os outros
        // passaram. Em modo de resgate o custo de confianca e o DO CLAIM (ja
        // debitado, assinado) — recalcular pela duracao aqui nao protege
        // ninguem, so nega a entrega. Cliente comum continua na regra dura.
        (!paidKling4PriceVerified && !isServiceFinish && cinematicBirthClaim.creditCost !== creditCostForDuration(trustedQuality, true, duration) + sobretaxaAssinada) || // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
        sobretaxaAssinada === 0 && // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
        (!paidKling4PriceVerified && !isServiceFinish && cinematicBirthClaim.creditCost !== creditCostForDuration(trustedQuality, true, duration)) ||
        !inputsMatch
      ) {
        return NextResponse.json(
          { error: 'These AI clips do not match their signed generation.' },
          { status: 400 },
        )
      }
      quality = trustedQuality
      // KINEO-KLING25-PLANOS-5S-2026-09-28 — o Kling 2.5 assina `clip_seconds` (5|10 por cena) e `clip_word_starts` (onde
      // a fala de cada cena começa em `voiceover_script`, também assinado). Alinhados às URLs que acabaram de bater com
      // authorized_completed_urls (cliente, cron de resgate e retomada passam todos por aqui). Claim sem o campo (Seedance,
      // Veo, Sora e todo Kling de antes deste deploy) = null = a montagem de sempre.
      signedClipPlan = alignSignedClipPlan(cinematicBirthClaim.response, cinematicBirthClaim.authorizedCompletedUrls, clipUrls)
      // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o claim do Veo 3.1 (fal_model veo3.1/…) assina 4|6|8 por cena: o alinhador do Kling
      // (5|10) devolve null para ele, e só então o do Veo alinha. Todo outro claim para na linha acima, byte a byte.
      if (!signedClipPlan && isVeoClaim(cinematicBirthClaim.response)) signedClipPlan = veoAlignSignedClipPlan(cinematicBirthClaim.response, cinematicBirthClaim.authorizedCompletedUrls, clipUrls)
      // [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29 — o filme de 15 s do Seedance 1.5 assina 6|7|8 por clipe e
      // o início da fala de cada cena (os mesmos campos do Kling e do Veo): o compose monta pela linha do tempo por nível
      // d'água com corte no início da fala, sem reciclar o clipe 0 enquanto houver imagem não usada (canário de 29/09 04:34
      // UTC: 2 × 10 s, 17,8 s de fala, o clipe 0 voltou nos últimos 2,9 s). Os alinhadores do Kling (5|10) e do Veo devolvem
      // null para esse claim; todo outro claim para nas linhas acima, byte a byte.
      if (!signedClipPlan && isSeedanceShortClaim(cinematicBirthClaim.response)) signedClipPlan = alignSignedClipPlanWith(cinematicBirthClaim.response, cinematicBirthClaim.authorizedCompletedUrls, clipUrls, SEEDANCE_SHORT_CLIP_STEPS)
      if (!signedClipPlan && ehClaimOmniMultiBloco0612(cinematicBirthClaim.response)) signedClipPlan = alignSignedClipPlanWith(cinematicBirthClaim.response, cinematicBirthClaim.authorizedCompletedUrls, clipUrls, OMNI_MULTIBLOCO_SIGNED_STEPS) // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 — preserva clip_seconds [15,15]/[15,15,15]/[15,15,15,15] no Creatomate sem reciclar em 10 s
      // Server recovery and browser submission must use the same original scene
      // indexes. A missing middle scene must not move its voice onto its neighbor.
      if (cinematicBirthClaim.response) {
        try {
          const aligned = signedSceneMetadata(cinematicBirthClaim.response, cinematicBirthClaim.authorizedCompletedUrls, clipUrls,
            ['cinematic_hollywood', 'cinematic_h3', 'cinematic_h3max', 'cinematic_omni', 'cinematic_s25'].includes(trustedQuality)) // KINEO-H3MAX-2026-10-13
          Object.assign(body, aligned)
        } catch {
          // Defer rejection until this request owns the compose mutex. Never
          // invent a 10-second scene from missing signed metadata or let a
          // losing concurrent request unwind the winner's paid generation.
          cinematicSceneMetadataInvalid = true
        }
      }
    } else if (clientRequestedCinematic) {
      return NextResponse.json(
        { error: 'These premium AI clips are missing their signed generation.' },
        { status: 400 },
      )
    } else if (
      quality === 'fast' &&
      clipUrls.some((url) => /^https:\/\/([a-z0-9-]+\.)*fal\.(media|run|ai)\//i.test(url))
    ) {
      return NextResponse.json(
        { error: 'AI-generated clips cannot be submitted as Fast footage.' },
        { status: 400 },
      )
    }
    // ═══ KINEO-RESGATE-CUSTO-2 (sprint-assinaturas #17, 02/09) ══════════════
    // O #7/489b2a66 fez o resgate do servidor ACEITAR o claim com custo
    // diferente do recalculado por duracao — mas continuou ESCREVENDO o custo
    // recalculado no claim de compose (wummm709: nascimento 19, compose 15).
    // O /api/compose/status confere `birth.creditCost === compose.cost`
    // (loadSettledCinematicClaimForRender) e devolvia 503 "billing
    // verification" para um MP4 pronto: filme montado, pago na fal e no
    // Creatomate, nunca persistido, estornado 2h depois. Regra: quando existe
    // claim de nascimento, o custo do compose E O DO NASCIMENTO (ja debitado,
    // ja assinado). Para o cliente comum os dois numeros ja sao iguais (a
    // checagem dura acima garante); a diferenca so existe no resgate.
    const cinematicPrepaidCost: number | null = cinematicBirthClaim ? cinematicBirthClaim.creditCost : null
    if (isAvatarReq) {
      const loadedAvatar = await loadPrepaidAvatarClaimForGeneration({
        db: composeAdmin,
        secret: serviceRoleKey,
        userId: authenticatedUserId,
        generationId,
      })
      if (!loadedAvatar.ok) {
        console.error('[compose] avatar birth lookup failed:', loadedAvatar.error)
        return NextResponse.json(
          { error: 'Avatar ownership and billing could not be verified. Nothing was submitted.' },
          { status: 503 },
        )
      }
      avatarBirthClaim = loadedAvatar.claim
      const avatarUrl = (body.avatar_url ?? '').trim()
      const voiceoverUrl = (body.voiceover_url ?? '').trim()
      const signedVoiceoverUrl = typeof avatarBirthClaim?.response?.voiceover_url === 'string'
        ? avatarBirthClaim.response.voiceover_url.trim()
        : ''
      if (
        !avatarBirthClaim || avatarBirthClaim.quality !== quality ||
        avatarBirthClaim.creditCost !== creditCostFor(quality, true) ||
        avatarBirthClaim.completedVideoUrl !== avatarUrl ||
        !signedVoiceoverUrl || signedVoiceoverUrl !== voiceoverUrl
      ) {
        return NextResponse.json(
          { error: 'This avatar video or voiceover does not match its signed paid generation.' },
          { status: 400 },
        )
      }
    }
    const cinematicUpstreamDebited = cinematicBirthClaim?.status === 'settled'
    let composeProviderAttempted = false
    const avatarUpstreamDebited = avatarBirthClaim !== null
    // KINEO-AVATAR-PRESO-2010 [TRAVA 8.2 — vai do fundador 20/10 "vai pra tudo"] — o avatar/apresentador pré-pago monta pelo custo do NASCIMENTO
    // KINEO-AVATAR-PRESO-2010 — (claim assinado do generate-avatar: 70 ou 110, já debitado), nunca pela régua de duração: o claim de montagem com
    // KINEO-AVATAR-PRESO-2010 — 18 (15 s) contra 70 no nascimento fazia o /api/compose/status responder 503 para sempre (render 9087456e, 20/10).
    const avatarPrepaidCost: number | null = avatarBirthClaim ? avatarBirthClaim.creditCost : null // KINEO-AVATAR-PRESO-2010
    const claimId = composeClaimId(authenticatedUserId, generationId)
    const submissionOwner = randomUUID()
    let submissionAuthority = ''
    let ownsSubmissionClaim = false
    let submissionClaimIsCreditHold = false

    const replayOrPending = (renderId: string): NextResponse => {
      if (!renderId || renderId.startsWith('pending:')) {
        return NextResponse.json(
          { error: 'This render is already being submitted.', pending: true, retry_after_ms: 2500 },
          { status: 409 },
        )
      }
      console.log(`[compose] replaying existing generation_id=${generationId} render_id=${renderId}`)
      return NextResponse.json({
        render_id: renderId,
        quality,
        duration,
        voiceover_url: '',
        resumed: true,
      })
    }

    const unavailableClaimResponse = () => NextResponse.json(
      { error: 'Render safety check is temporarily unavailable. Nothing was submitted. Please retry.' },
      { status: 503 },
    )

    const responseForClaimRow = async (row: unknown): Promise<NextResponse> => {
      const claim = row as { id?: unknown; name?: unknown; user_id?: unknown; path?: unknown; session_id?: unknown; metadata?: unknown } | null
      if (
        claim?.id !== claimId || claim.name !== COMPOSE_CLAIM_EVENT ||
        claim.user_id !== authenticatedUserId || claim.path !== COMPOSE_CLAIM_PATH ||
        claim.session_id !== generationId
      ) {
        console.error(`[compose] deterministic claim collision id=${claimId}`)
        return unavailableClaimResponse()
      }
      const metadata = claim.metadata && typeof claim.metadata === 'object'
        ? claim.metadata as Record<string, unknown>
        : {}
      const renderId = typeof metadata.render_id === 'string' ? metadata.render_id.trim() : ''
      const claimStatus = metadata.status === 'done' ? 'done' : metadata.status === 'pending' ? 'pending' : null
      const claimCost = typeof metadata.cost === 'number' && Number.isFinite(metadata.cost) ? metadata.cost : null
      const claimIsCreditHold = metadata.credit_hold === true
      const claimGenerationId = typeof metadata.generation_id === 'string' ? metadata.generation_id : ''
      const claimQuality = typeof metadata.quality === 'string' ? metadata.quality : ''
      if (
        !claimStatus || claimCost === null || claimGenerationId !== generationId || claimQuality !== quality ||
        !verifyComposeClaim(serviceRoleKey, {
          claimId,
          userId: authenticatedUserId,
          generationId,
          status: claimStatus,
          ...(renderId ? { renderId } : {}),
          quality: claimQuality,
          cost: claimCost,
        }, metadata.authority)
      ) {
        console.error(`[compose] rejected unsigned/invalid claim id=${claimId}`)
        return unavailableClaimResponse()
      }
      if (!renderId) {
        if (metadata.scene_retry) {
          const hold = await readVerifiedSceneRetryHold({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId })
          if (hold) {
            const elapsed = Date.now() - Date.parse(hold.startedAt)
            // ═══ KINEO-CENA-CLASSICA-2026-09-28 — hold de retomada CLÁSSICA não prende o filme ═══
            // Revisão adversarial de 27/09: com um 503 da fal na retomada de uma cena Seedance, esta linha respondia 422
            // "Contact support" a cada tentativa, para sempre — o filme (1 de 2 cenas pronta) nunca saía e o refund-sweep
            // o via como ambíguo. A retomada clássica agora solta o mutex sozinha; o que chega aqui é o resto: liberação que
            // falhou duas vezes (fase final anotada) ou lambda morta ('submitting' com mais de 120 s — a retomada tem
            // maxDuration 60). Na família clássica a cena perdida é sobrevivível e o claim de nascimento só fica terminal
            // com ela falhada ou pronta, então desfazer o hold é seguro: apaga SÓ a linha do mutex (dono + assinatura do
            // marcador conferidos em releaseSceneRetryMutex) e devolve 409 pendente — a próxima chamada (aba ou cron de
            // resgate) monta com as cenas prontas. Hollywood nunca entra aqui: lá o hold segue esperando confirmação.
            if (classicSceneRetryHoldResolvable(metadata.scene_retry, hold.phase, elapsed)) {
              const cleared = await releaseSceneRetryMutex({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId },
                { id: claimId, authority: String(metadata.authority ?? ''), metadata, marker: metadata.scene_retry as SceneRetryMutex['marker'] })
              if (cleared) {
                await writeServerEvent({ name: 'classic_scene_retry_hold_cleared', userId: authenticatedUserId, path: '/api/compose', sessionId: generationId,
                  metadata: { phase: hold.phase, elapsed_ms: Number.isFinite(elapsed) ? elapsed : null } })
                return NextResponse.json({ pending: true, retry_after_ms: 2500 }, { status: 409 })
              }
            }
            if (hold.phase === 'submitting' && elapsed >= 0 && elapsed < 120_000) {
              return NextResponse.json({ pending: true, retry_after_ms: 2500 }, { status: 409 })
            }
            return NextResponse.json({ ...hold, sceneRetryPending: true, supportPending: true,
              error: 'A scene retry could not be confirmed. No final film was submitted. Contact support before trying this attempt again.',
            }, { status: 422 })
          }
          return unavailableClaimResponse()
        }
        if (metadata.quality_rejection && typeof metadata.quality_rejection === 'object') {
          const resolved = await readVerifiedQualityRejection({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId })
          return qualityFailureResponse(resolved ? { ...resolved } : {
            reason: 'generation_quality_review', refunded: false, refundConfirmed: false, claimReleased: false,
            outcome: 'quality_rejection_support_pending',
          })
        }
        // Recover a provider id that was durably linked in broll_metrics even
        // if the final claim metadata write was interrupted. This closes the
        // cold-instance replay gap without ever issuing another provider POST.
        const { data: linkedMetric, error: linkedMetricError } = await composeAdmin
          .from('broll_metrics')
          .select('render_id')
          .eq('generation_id', generationId)
          .eq('user_id', authenticatedUserId)
          .maybeSingle()
        if (!linkedMetricError) {
          const linkedRenderId = typeof linkedMetric?.render_id === 'string'
            ? linkedMetric.render_id.trim()
            : ''
          if (linkedRenderId && linkedRenderId.length <= 160) {
            const intentStored = await recordRenderIntent({
              renderId: linkedRenderId,
              userId: authenticatedUserId,
              quality,
              cost: claimCost,
            })
            const claimStored = await completeGenerationClaim(
              linkedRenderId,
              claimCost,
              true,
              claimIsCreditHold,
            )
            if (cinematicUpstreamDebited ? claimStored : (intentStored || claimStored)) {
              return replayOrPending(linkedRenderId)
            }
          }
        } else {
          console.warn('[compose] pending-claim recovery lookup failed:', linkedMetricError.message)
        }

        // If this retry lands on the same warm instance after the provider POST
        // succeeded but our DB publication failed, recover from the collapsed
        // promise and durably publish it now. Never issue another provider POST.
        const cached = composeSubmissionCache.get(submissionKey)
        const cachedCost = claimCost
        if (cached && cached.expiresAt > Date.now() && cachedCost !== null) {
          try {
            const cachedRenderId = await cached.promise
            const intentStored = await recordRenderIntent({
              renderId: cachedRenderId,
              userId: authenticatedUserId,
              quality,
              cost: cachedCost,
            })
            const claimStored = await completeGenerationClaim(cachedRenderId, cachedCost, true, claimIsCreditHold)
            if (cinematicUpstreamDebited ? claimStored : (intentStored || claimStored)) {
              return replayOrPending(cachedRenderId)
            }
          } catch {
            // Ambiguous cached failures remain pending and are never re-posted.
          }
        }
      }
      return replayOrPending(renderId)
    }

    // The events PK is our cross-instance mutex. Every mode (Fast, cinematic,
    // Avatar and Presenter) reaches this table, unlike broll_metrics. A DB error
    // fails closed before any provider POST.
    try {
      const { data: existingClaim, error: existingClaimError } = await composeAdmin
        .from('events')
        .select('id,name,user_id,path,session_id,metadata')
        .eq('id', claimId)
        .maybeSingle()
      if (existingClaimError) {
        console.error('[compose] distributed claim preflight failed:', existingClaimError.message)
        return unavailableClaimResponse()
      }
      if (existingClaim) return await responseForClaimRow(existingClaim)
    } catch (preflightError) {
      console.error('[compose] distributed claim preflight threw:', preflightError instanceof Error ? preflightError.message : String(preflightError))
      return unavailableClaimResponse()
    }

    // Existing signed recovery holds are read above before testing the scene
    // batch. Partial URL authorization is not proof that paid jobs finished.
    // Gate BEFORE acquiring a new mutex, ASR/TTS or any quality/refund action.
    if (cinematicBirthClaim && !cinematicJobsAreTerminal(cinematicBirthClaim)) {
      return NextResponse.json(
        { error: 'Your AI scenes are still being finalized.', pending: true, retry_after_ms: 2500 },
        { status: 409 },
      )
    }

    // Backward-compatible replay for Fast generations completed before this
    // distributed guard existed. This is not the lock; events remains the
    // authoritative safety boundary for every new submission.
    try {
      const { data: legacyMetric, error: legacyMetricError } = await composeAdmin
        .from('broll_metrics')
        .select('render_id')
        .eq('generation_id', generationId)
        .eq('user_id', authenticatedUserId)
        .maybeSingle()
      if (legacyMetricError) {
        console.warn('[compose] legacy broll replay lookup failed:', legacyMetricError.message)
      } else {
        const legacyRenderId = typeof legacyMetric?.render_id === 'string' ? legacyMetric.render_id.trim() : ''
        if (legacyRenderId && legacyRenderId.length <= 160) return replayOrPending(legacyRenderId)
      }
    } catch (legacyLookupError) {
      console.warn('[compose] legacy broll replay lookup threw:', legacyLookupError instanceof Error ? legacyLookupError.message : String(legacyLookupError))
    }

    async function claimGenerationSubmission(cost: number, creditHold = false): Promise<SubmissionClaimResult> {
      submissionAuthority = signComposeClaim(serviceRoleKey, {
        claimId, userId: authenticatedUserId, generationId, status: 'pending', quality, cost,
      })
      const { error: claimError } = await composeAdmin.from('events').insert({
        id: claimId,
        user_id: authenticatedUserId,
        name: COMPOSE_CLAIM_EVENT,
        path: COMPOSE_CLAIM_PATH,
        session_id: generationId,
        metadata: {
          generation_id: generationId,
          status: 'pending',
          submission_owner: submissionOwner,
           quality,
           cost,
           credit_hold: creditHold,
           duration,
          // ═══ KINEO-TITULO-SOBREVIVE-2026-08-22 ═══════════════════════════
          // O TEMA E A DESCRIÇÃO PASSAM A MORAR NO CLAIM, e não só na URL.
          //
          // Medido hoje: vídeos nascendo como "Untitled Short" no My Videos.
          // Dias 15→18/08: ZERO. Dia 19: 2. Dia 20: 5. Dia 21: 12 de 27 (44%).
          // A curva começa exatamente quando o cron finish-stranded-renders
          // entrou no ar.
          //
          // A CAUSA: `/api/compose/status/[renderId]` lê o tema de
          // `?topic=` — um QUERY PARAM. Quem chama por outro caminho que não
          // a aba original (o cron de resgate, o demo-render) não tem esses
          // parâmetros, e o vídeo é gravado com o campo vazio.
          //
          // ⚠️ ESTE DEFEITO JÁ TINHA SIDO DIAGNOSTICADO E CONSERTADO PELA
          // METADE. O comentário KINEO-DURACAO-REAL-2026-08-20, logo ao lado
          // da leitura do `topic` naquele arquivo, diz com todas as letras:
          // "Quem chama sem `?duration=` (o cron de resgate, que hoje monta
          // boa parte dos filmes) caía direto nele". Consertaram a DURAÇÃO e
          // deixaram o TEMA e a DESCRIÇÃO na mesma armadilha. Reconhecer a
          // classe do bug e corrigir só a instância que doía naquele dia é
          // como o mesmo defeito volta com outra roupa duas semanas depois.
          //
          // Query param é frágil por natureza: ele existe enquanto existir a
          // requisição do cliente. O claim é durável e TODO caminho passa por
          // ele — cliente, cron de resgate e demo-render. Guardar aqui é
          // guardar onde a informação sobrevive.
          topic: (body.topic ?? '').toString().slice(0, 1000) || null,
          ...(typeof body.film_title === 'string' && body.film_title.trim() ? { film_title: body.film_title.trim().slice(0, 120) } : {}), // KINEO-NOME-SEM-FALANTE-2412
          // ═══ sprint-retencao #4 (2026-09-04) — A NARRAÇÃO PASSA A SOBREVIVER ═══
          // Medido: `videos.script` = 0 de 1013 filmes entregues em 45 dias,
          // numa coluna que o comentário do INSERT canônico já lista como real.
          // Sem isto, o episódio 2 é escrito por um gerador PROIBIDO de repetir
          // o episódio 1 e que nunca soube o que o episódio 1 disse.
          // Mora no claim pelo MESMO motivo que o tema mora (bloco abaixo): é o
          // único lugar durável por onde TODO caminho passa — aba do cliente,
          // cron de resgate e worker de demo. Ver lib/episodeMemory.ts.
          narration: episodeNarrationForMemory(voiceoverScript),
          // ⚠️ SÓ O TEMA, NÃO A DESCRIÇÃO — e o tsc é que me ensinou isto.
          // Eu tinha escrito `body.youtubeDescription` aqui por simetria, e o
          // compilador recusou: esse campo NÃO EXISTE no ComposeBody. Ou seja,
          // a descrição do YouTube nunca passa pelo /api/compose — ela é gerada
          // no /api/analyze-idea e viaja do CLIENTE direto para o status. Não
          // há como o claim guardá-la, porque ela nunca chega aqui.
          // Para o caminho de resgate a descrição continua nascendo vazia, e
          // isso é coberto por outro mecanismo: o /api/video-summary preenche
          // depois (ver o comentário do campo em persistCompletedVideo).
          // Registrado para ninguém "completar a simetria" depois e quebrar o
          // build de novo procurando um campo que não existe.
          authority: signComposeClaim(serviceRoleKey, {
            claimId,
            userId: authenticatedUserId,
            generationId,
            status: 'pending',
            quality,
            cost,
          }),
        },
      })
      if (!claimError) {
        ownsSubmissionClaim = true
        submissionClaimIsCreditHold = creditHold
        // A retry may have retargeted a paid scene between the first birth
        // read and this INSERT. The mutex now excludes retries; validate the
        // same signed snapshot again before ANY ASR/TTS/final-render work.
        if (cinematicBirthClaim) {
          const fresh = await loadVerifiedCinematicClaim({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId })
            .catch(() => ({ ok: false as const, error: 'post_lock_read_unavailable' }))
          if (!fresh.ok || !fresh.claim || fresh.claim.status !== 'settled' ||
              fresh.claim.authority !== cinematicBirthClaim.authority || !cinematicJobsAreTerminal(fresh.claim)) {
            await releaseGenerationClaim()
            return { kind: 'unavailable', response: NextResponse.json({
              error: 'Your AI scene state changed. No final video was submitted.', pending: true, retry_after_ms: 2500,
            }, { status: 409 }) }
          }
        }
        return { kind: 'acquired' }
      }
      if ((claimError as { code?: string }).code !== '23505') {
        console.error('[compose] distributed submission claim failed:', claimError.message)
        return { kind: 'unavailable', response: unavailableClaimResponse() }
      }
      const { data: current, error: currentError } = await composeAdmin
        .from('events')
        .select('id,name,user_id,path,session_id,metadata')
        .eq('id', claimId)
        .maybeSingle()
      if (currentError || !current) {
        console.error('[compose] distributed claim recheck failed:', currentError?.message ?? 'claim row missing')
        return { kind: 'unavailable', response: unavailableClaimResponse() }
      }
      return { kind: 'existing', response: await responseForClaimRow(current) }
    }

    async function releaseGenerationClaim(): Promise<void> {
      if (!ownsSubmissionClaim) return
      const { data: released, error: releaseError } = await composeAdmin
        .from('events')
        .delete()
        .eq('id', claimId)
        .eq('user_id', authenticatedUserId)
        .eq('name', COMPOSE_CLAIM_EVENT)
        .eq('path', COMPOSE_CLAIM_PATH)
        .eq('session_id', generationId)
        .eq('metadata->>status', 'pending')
        .eq('metadata->>submission_owner', submissionOwner)
        .eq('metadata->>authority', submissionAuthority)
        .select('id')
        .maybeSingle()
      if (releaseError || released?.id !== claimId) {
        console.error('[compose] explicit-rejection claim release unconfirmed; keeping fail-closed')
        return
      }
      ownsSubmissionClaim = false
      submissionClaimIsCreditHold = false
    }

    async function completeGenerationClaim(
      renderId: string,
      cost: number,
      recoverExisting = false,
      creditHold = submissionClaimIsCreditHold,
    ): Promise<boolean> {
      if (!ownsSubmissionClaim && !recoverExisting) return false
      const metadata = {
        generation_id: generationId,
        status: 'done',
        render_id: renderId,
        ...(trilha3112 !== undefined ? { trilha3112 } : {}),
        quality,
        cost,
        credit_hold: creditHold,
        duration,
        language, // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-PONTAS-15S-IDIOMA-2026-09-29 — a língua da narração: é deste claim (o único que a busca por render_id acha) que o render_delivered_measured do /api/compose/status a lê (era null em 100 % das linhas)
        // ⚠️ KINEO-TITULO-SOBREVIVE-2026-08-22 — REPETIDOS AQUI DE PROPÓSITO.
        // Este objeto SUBSTITUI o metadata inteiro do claim (não faz merge),
        // então qualquer campo que não seja re-listado aqui é APAGADO no
        // momento em que o render é confirmado — exatamente o momento em que
        // o `render_id` aparece e o claim se torna localizável. Omitir os dois
        // aqui deixaria o fallback compilando, passando na revisão e falhando
        // em 100% dos casos reais, porque o único claim que a busca encontra é
        // este. Mexeu num, mexe no outro.
        topic: (body.topic ?? '').toString().slice(0, 1000) || null,
        ...(typeof body.film_title === 'string' && body.film_title.trim() ? { film_title: body.film_title.trim().slice(0, 120) } : {}), // KINEO-NOME-SEM-FALANTE-2412
        // sprint-retencao #4 — REPETIDO AQUI PELO MESMO MOTIVO QUE O TEMA: este
        // objeto SUBSTITUI o metadata inteiro, e este é o ÚNICO claim que a
        // busca por `metadata->>render_id` encontra. Omitir aqui deixaria a
        // narração compilando e sumindo em 100% dos casos reais.
        narration: episodeNarrationForMemory(voiceoverScript),
        ...cartoonSeriesReceipt(serviceRoleKey, authenticatedUserId, renderId, cinematicBirthClaim?.response, body.cartoon_parent),
        completed_at: new Date().toISOString(),
        authority: signComposeClaim(serviceRoleKey, {
          claimId,
          userId: authenticatedUserId,
          generationId,
          status: 'done',
          renderId,
          quality,
          cost,
        }),
      }
      let lastError = ''
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const { data: completed, error: completeError } = await composeAdmin
          .from('events')
          .update({ metadata })
          .eq('id', claimId)
          .eq('user_id', authenticatedUserId)
          .eq('name', COMPOSE_CLAIM_EVENT)
          .select('id')
          .maybeSingle()
        if (!completeError && completed?.id === claimId) {
          ownsSubmissionClaim = false
          submissionClaimIsCreditHold = false
          return true
        }
        lastError = completeError?.message ?? 'claim row missing'
      }
      // The current response can still safely carry the accepted render id and
      // the warm-instance cache can replay it. Never release/re-POST here.
      console.error(`[compose] accepted render claim completion failed id=${claimId}: ${lastError}`)
      return false
    }

    async function rejectBeforeProviderSubmission(response: NextResponse): Promise<NextResponse> {
      if (response.status === 422) withdrawPreview?.()
      const detail = await response.clone().json().catch(() => null)
      const qualityReasons: Record<string, CinematicQualityReason> = {
        cinematic_timeline_too_short: 'cinematic_timeline_too_short',
        scene_speech_exceeds_footage: 'scene_speech_exceeds_footage',
        cinematic_scene_metadata_invalid: 'cinematic_scene_metadata_invalid',
        cinematic_dialogue_unverified: 'native_dialogue_unverified',
        cinematic_speech_missing: 'scene_narration_missing',
        cinematic_voice_unavailable: 'scene_narration_failed',
        cinematic_narration_unverified: 'scene_narration_failed',
        requested_voice_unavailable: 'scene_narration_failed',
      }
      const reason = qualityReasons[String(detail?.reason ?? detail?.code ?? '')]
      // KINEO-OMNI-ETAPA1-2026-10-13 — a recusa ANTES do fornecedor também vira `compose_failed` com estágio e mensagem. Os 2
      // filmes Omni que "morreram no compose sem motivo" (8a519488 15/09: cinematic_timeline_too_short — 6 de 7 cenas, 1 job [KINEO-OMNI-ETAPA1-2026-10-13]
      // terminal na fal; e7918140 16/09: scene_narration_failed — TTS da cena 8) passaram por AQUI, não pelo catch geral de [KINEO-OMNI-ETAPA1-2026-10-13]
      // 22/09: o motivo só ficou em compose_submission_claim.quality_rejection.reason, sem a frase, e o cliente gravou [KINEO-OMNI-ETAPA1-2026-10-13]
      // `no_detail:unreported_stage_failure`. Mesmo buraco no H3 7127d8b4 (25/09, scene_speech_exceeds_footage). AWAIT: este [KINEO-OMNI-ETAPA1-2026-10-13]
      // caminho responde na linha seguinte (void morre na Vercel). logComposeEvent nunca lança. [KINEO-OMNI-ETAPA1-2026-10-13]
      await logComposeEvent('compose_failed', reason ?? String(detail?.reason ?? detail?.code ?? `http_${response.status}`), authenticatedUserId, { // KINEO-OMNI-ETAPA1-2026-10-13
        kind: 'rejected_before_provider', quality, generation_id: generationId, stage: composeCtx.stage, http_status: response.status, // KINEO-OMNI-ETAPA1-2026-10-13
        code: typeof detail?.code === 'string' ? detail.code : null, message: String(detail?.error ?? '').slice(0, 400), // KINEO-OMNI-ETAPA1-2026-10-13
        upstream_debited: cinematicUpstreamDebited, // KINEO-OMNI-ETAPA1-2026-10-13
      }) // KINEO-OMNI-ETAPA1-2026-10-13
      if (reason && cinematicUpstreamDebited) {
        const facts = await rejectCinematicQuality({
          db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId,
          ownsComposeClaim: ownsSubmissionClaim, composeProviderAttempted, reason,
        })
        // A retained terminal mutex stops stale concurrent requests that saw
        // birth=settled before the refund. NEVER delete it, including success.
        return qualityFailureResponse({ ...facts, code: detail?.code }, detail?.error)
      }
      // Free Fast reserves its distributed claim before any paid TTS/render work
      // so parallel generation ids cannot all pass the daily limit. Explicit
      // local validation/provider-rejection failures release that reservation.
      await releaseGenerationClaim()
      if (reason) return qualityFailureResponse({
        reason, code: detail?.code, refunded: false, refundConfirmed: false,
        claimReleased: !ownsSubmissionClaim, noDebit: !ownsSubmissionClaim,
      }, detail?.error)
      return response
    }

    async function reserveFreeFastPreviewSlot(): Promise<NextResponse | null> {
      // `videos` is written only after the client polls a successful render, so
      // it cannot serialize concurrent submissions. Reserve this generation in
      // the existing events PK mutex first, then audit the rolling window. Each
      // concurrent request commits its own unique claim before it counts; at
      // most FREE_OFFER.limit claims can observe a count within quota.
      const reservation = await claimGenerationSubmission(0)
      if (reservation.kind !== 'acquired') return reservation.response

      const since = new Date(Date.now() - FREE_OFFER.windowMs).toISOString()
      // KINEO-RETRY-INTERNO-2026-08-28 — este par de leituras devolvia 503
      // "Please retry" no PRIMEIRO soluço do banco, terceirizando o retry
      // para o dedo do cliente (o raio-X de 30d mostrou gente obedecendo o
      // "retry" até 9 vezes seguidas). Blip transiente se resolve com UMA
      // segunda tentativa 400ms depois, do nosso lado, invisível. Falhou as
      // duas? Aí sim o 503 é honesto.
      const auditarQuotaFree = () => Promise.all([
        composeAdmin
          .from('events')
          .select('id,metadata,created_at')
          .eq('user_id', authenticatedUserId)
          .eq('name', COMPOSE_CLAIM_EVENT)
          .eq('path', COMPOSE_CLAIM_PATH)
          .eq('metadata->>quality', 'fast')
          .eq('metadata->>cost', '0')
          .gte('created_at', since),
        composeAdmin
          .from('videos')
          // sprint-v1v4 #17 — `created_at` entra no SELECT (o filtro .gte
          // abaixo ja usava a coluna; ela so nunca vinha de volta). Sem ela,
          // uma vaga ocupada por linha de `videos` fica sem carimbo e o
          // calculo do horario de liberacao se cala por prudencia.
          .select('id,render_id,quality_mode,credits_used,created_at')
          .eq('user_id', authenticatedUserId)
          .eq('quality_mode', 'fast')
          .eq('credits_used', 0)
          .gte('created_at', since),
      ])
      let [claimsResult, videosResult] = await auditarQuotaFree()
      if (claimsResult.error || videosResult.error) {
        await new Promise((r) => setTimeout(r, 400))
        ;[claimsResult, videosResult] = await auditarQuotaFree()
      }

      if (claimsResult.error || videosResult.error) {
        console.error('[compose] free Fast quota audit failed:',
          claimsResult.error?.message ?? videosResult.error?.message ?? 'unknown database error')
        await releaseGenerationClaim()
        return NextResponse.json(
          { error: 'Free preview limit could not be verified. Nothing was submitted. Please retry.' },
          { status: 503 },
        )
      }

      // KINEO-DEAD-RESERVATION-2026-08-06 — a contagem saiu daqui e virou
      // lib/freeFastQuota.ts, fonte única compartilhada com send-credits-back.
      // A REGRA NÃO MUDOU: toda reserva na janela continua ocupando vaga, como
      // antes. A tentativa de mudá-la (devolver a vaga de reserva que não virou
      // vídeo) foi descartada na revisão adversarial — `videos` é escrito pelo
      // CLIENTE no polling, então "sem linha em videos" não prova falha nossa,
      // prova apenas que o cliente não avisou. Ver o cabeçalho daquele arquivo.
      const claimRows = Array.isArray(claimsResult.data) ? claimsResult.data : []
      const videoRows = Array.isArray(videosResult.data) ? videosResult.data : []
      const usageByUser = countFreeFastUsage({
        claims: claimRows,
        videos: videoRows,
        defaultUserId: authenticatedUserId,
      })
      const reservedOrCompleted = usageByUser.get(authenticatedUserId) ?? 0

      if (reservedOrCompleted > FREE_OFFER.limit) {
        // Calculado ANTES do release e fora do argumento de logComposeRefusal:
        // como argumento ele seria avaliado fora do try/catch que protege a
        // telemetria, e uma exceção aqui transformaria um 402 legítimo em 500.
        const undeliveredReservations = countUndeliveredReservations({
          claims: claimRows,
          videos: videoRows,
          now: Date.now(),
          defaultUserId: authenticatedUserId,
        }).get(authenticatedUserId) ?? 0

        await releaseGenerationClaim()

        // ═══ sprint-v1v4 #17 — A HORA EM QUE A PAREDE ABRE ══════════════════
        // As mesmas linhas que acabaram de RECUSAR sabem quando a vaga volta.
        // Monta a lista contada com a MESMA dedupe da regra (claim manda;
        // video so entra se o render_id dele nao veio de uma claim) para que
        // o horario nunca discorde do numero que recusou.
        const agoraMs = Date.now()
        const renderIdsDeClaims = new Set<string>()
        for (const linha of claimRows) {
          const meta = linha && typeof linha === 'object'
            ? (linha as Record<string, unknown>).metadata
            : null
          const rid = meta && typeof meta === 'object'
            ? (meta as Record<string, unknown>).render_id
            : null
          if (typeof rid === 'string' && rid.trim()) renderIdsDeClaims.add(rid.trim())
        }
        const linhasContadas: unknown[] = [...claimRows]
        for (const linha of videoRows) {
          const rid = linha && typeof linha === 'object'
            ? (linha as Record<string, unknown>).render_id
            : null
          if (typeof rid === 'string' && renderIdsDeClaims.has(rid.trim())) continue
          linhasContadas.push(linha)
        }
        const liberaEm = quandoLiberaVaga({
          linhas: linhasContadas,
          limite: FREE_OFFER.limit,
          janelaMs: FREE_OFFER.windowMs,
          agora: agoraMs,
        })
        const fraseVolta = fraseDaVolta(liberaEm, agoraMs)
        // A copy da oferta e do Codex e continua INTACTA byte a byte: a frase
        // de tempo e ACRESCENTADA, nunca substitui.
        const mensagem402 = fraseVolta
          ? `${FREE_OFFER.copy.limitHitError} ${fraseVolta}`
          : FREE_OFFER.copy.limitHitError

        // KINEO-REFUSAL-TELEMETRY-2026-07-30 — ver logComposeRefusal.
        await logComposeRefusal('free_fast_limit', authenticatedUserId, {
          used: reservedOrCompleted,
          limit: FREE_OFFER.limit,
          // sprint-v1v4 #17 — a metrica desta rodada. `null` = o servidor nao
          // soube dizer a hora, e a pessoa leu a frase antiga.
          reset_in_minutes: minutosAteLiberar(liberaEm, agoraMs),
          reset_at: liberaEm ? new Date(liberaEm).toISOString() : null,
          // sprint-v1v4 #35 — a metrica desta rodada. `reset_in_minutes` diz
          // se o servidor SOUBE a hora; este campo diz se ele a FALOU. Os dois
          // divergem de proposito quando a espera passa de 36h (ver
          // TETO_DE_FALA_MS): sabemos, e escolhemos calar porque "just come
          // back" seria mentira. Sem este campo, uma frase silenciada e um
          // horario desconhecido chegam identicos ao banco.
          reset_phrase_shown: fraseVolta !== null,
          // INSTRUMENTO, não regra: quantas das vagas contadas acima são
          // reservas sem linha em `videos` e já fora do período de graça. Mede
          // quanto desta recusa é potencialmente indevida, para a próxima
          // sprint cruzar com o status real do render no Creatomate. Campo
          // NOVO — `reason` e `used` seguem significando o mesmo de sempre,
          // porque instrumento novo não pode inflar métrica antiga.
          undelivered_reservations: undeliveredReservations,
        })
        return NextResponse.json(
          {
            // [KINEO-TRIAL-SWAP-2026-08-07] — copy do 402 vem da mesma fonte
            // que a promessa pública (flag OFF = frase antiga byte a byte).
            // sprint-v1v4 #17 — mais a hora da volta, quando ela e conhecida.
            // O cliente ja renderiza `data.error` nos dois ramos de 402 do
            // GenerateClient, entao a frase aparece SEM UMA LINHA de mudanca
            // na zona compartilhada.
            error: mensagem402,
            free_quota_reset_at: liberaEm ? new Date(liberaEm).toISOString() : null,
            upsell: 'credits',
            outOfCredits: true,
            // KINEO-SISTEMA-DE-COMPRA-2026-09-08 — versão B: a recusa É a porta de $1.
            cardEntry: CARD_ENTRY_ONLY,
            upgrade: CARD_ENTRY_ONLY ? CARD_ENTRY_CHECKOUT_PATH : '/pricing',
          },
          { status: 402 },
        )
      }

      console.log(`[compose] free Fast quota reserved: ${reservedOrCompleted}/${FREE_OFFER.limit} in rolling window of ${Math.round(FREE_OFFER.windowMs / 3600000)}h`)
      return null
    }

    async function reservePaidCreditSlot(cost: number): Promise<NextResponse | null> {
      if (!Number.isInteger(cost) || cost <= 0 || cost > 1000) {
        return NextResponse.json(
          { error: 'This engine cost could not be verified. Nothing was submitted.' },
          { status: 503 },
        )
      }

      // The deterministic event claim is both the provider idempotency mutex and
      // the credit hold. It must exist before TTS/Whisper/Creatomate so parallel
      // generation ids cannot all spend the same balance.
      const reservation = await claimGenerationSubmission(cost, true)
      if (reservation.kind !== 'acquired') return reservation.response

      const holds = await inspectActiveComposeCreditHolds({
        db: composeAdmin,
        secret: serviceRoleKey,
        userId: authenticatedUserId,
        currentClaimId: claimId,
      })
      if (!holds.ok || !holds.currentSeen) {
        console.error('[compose-hold] admission audit failed:', holds.ok ? 'current claim missing' : holds.error)
        await releaseGenerationClaim()
        return NextResponse.json(
          { error: 'Your credit reservation could not be verified. Nothing was submitted. Please retry.' },
          { status: 503 },
        )
      }

      const { data: creditProfile, error: creditProfileError } = await composeAdmin
        .from('profiles')
        // KINEO-TRIAL-BLOCKERS-2026-08-07 — as colunas de trial entram no
        // SELECT porque o gate logo abaixo passou a consultá-las. Sem elas
        // isTrialActive() lê undefined e nega — a falha seria silenciosa e do
        // lado caro (trial pagando 402 no próprio crédito).
        .select(`video_credits, plan, has_paid, ${TRIAL_ENTITLEMENT_COLUMNS}`)
        .eq('id', authenticatedUserId)
        .single()
      if (creditProfileError || typeof creditProfile?.video_credits !== 'number') {
        console.error('[compose-hold] balance lookup failed:', creditProfileError?.message ?? 'invalid balance')
        await releaseGenerationClaim()
        return NextResponse.json(
          { error: 'Your credit balance could not be verified. Nothing was submitted. Please retry.' },
          { status: 503 },
        )
      }

      const balance = Math.max(0, creditProfile.video_credits)
      const plan = String(creditProfile.plan ?? 'free').toLowerCase()
      const paidPlans = new Set([
        'starter', 'starter_trial', 'basic', 'basic_trial',
        'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
      ])
      // KINEO-TRIAL-BLOCKERS-2026-08-07 — o trial ativo é entitlement PAGO
      // aqui. Sem este termo, corrigir `isFreePlanFast` abaixo (bloqueador #2)
      // TROCARIA um defeito por outro pior: o Fast do trial deixaria de ser
      // "free com marca d'água" e passaria a cair nesta reserva paga, que o
      // recusaria com 402 "Clean and premium exports require a paid plan" —
      // ou seja, o trial perderia o Fast POR COMPLETO em vez de recebê-lo sujo.
      // Flag OFF ⇒ isTrialActive() é false ⇒ predicado idêntico ao anterior.
      const hasPaidEntitlement =
        paidPlans.has(plan) || creditProfile.has_paid === true || isTrialActive(creditProfile)
      const heldByOtherJobs = Math.max(0, holds.totalHeld - cost)
      const availableBalance = Math.max(0, balance - heldByOtherJobs)
      if (!hasPaidEntitlement || holds.totalHeld > balance) {
        await releaseGenerationClaim()
        return NextResponse.json(
          {
            error: !hasPaidEntitlement
              ? 'Clean and premium exports require a paid plan.'
              : `This export needs ${cost} credit${cost === 1 ? '' : 's'}. ${heldByOtherJobs > 0 ? 'Your active renders already reserve part of your balance. ' : ''}You have ${availableBalance} available.`,
            outOfCredits: hasPaidEntitlement,
            upgrade: '/pricing',
          },
          { status: 402 },
        )
      }

      console.log(`[compose-hold] reserved ${cost} credits; active=${holds.totalHeld}/${balance}`)
      return null
    }

    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-VOZ-15S-MESMA-DA-MONTAGEM-2026-09-29 — o filme de 15 s do
    // Seedance 1.5 traz no claim assinado a voz que o portão da rota mediu (`narration_voice`: o `vertical` que a escolheu e
    // o fator de velocidade que a deixa na régua da casa). Como nas cenas assinadas (Object.assign(body, aligned)), o claim
    // vence o corpo ANTES de `vertical` e `explicitSpeed` nascerem: régua, cache, TTS e corretivo de sempre falam essa voz —
    // no navegador, na retomada e no resgate do cron (que não manda `vertical`). Sem o campo: null, o corpo do cliente intacto.
    const vozAssinada = vozAssinadaDoClaim(cinematicBirthClaim?.response)
    // KINEO-FILTROS-2-3-0112 (c) [dono 01/12 22:47] — o gênero do narrador que o pedido escreveu ("male narrator", "narradora"), assinado no claim pela rota do
    // filme: a régua, a chave do cache e o TTS falam a voz desse gênero (lib/narration/generoDoNarrador0112). Sem o campo: null, a voz de sempre.
    // VOZ-INGLES-TEMPO-2612 — a fala deste filme foi medida na voz de antes: é ela que se monta, mesmo que a Gemini chegue depois.
    const vozDaReserva2612 = (cinematicBirthClaim?.response?.kling4_trial as { narration_fit?: { reserva?: unknown } } | null | undefined)?.narration_fit?.reserva === true
    const generoDoNarrador = generoDoNarradorNoClaim(cinematicBirthClaim?.response)
    if (vozAssinada) { body.vertical = vozAssinada.vertical; body.speed = vozAssinada.speed }
    // Phase 1 Narration Engine — content vertical from analyze-idea (e.g. 'mystery',
    // 'finance', 'geography'). Used by selectPersonaForScript() inside generateTTS()
    // to pick the right voice persona for the niche.
    const vertical = typeof body.vertical === 'string' && body.vertical.trim()
      ? body.vertical.trim().toLowerCase()
      : undefined
    // Map render quality → narration tier so premium/cinematic users get better personas.
    const narrationTier: 'free' | 'premium' | 'cinematic' =
      quality === 'cinematic_ai' || quality === 'cinematic_kling' || quality === 'cinematic_veo' || quality === 'cinematic_sora' || quality === 'cinematic_hollywood' || quality === 'cinematic_h3' || quality === 'cinematic_h3max' || quality === 'cinematic_omni' || quality === 'cinematic_s25' ? 'cinematic' : quality === 'pro' ? 'premium' : 'free' // KINEO-H3MAX-2026-10-13

    // Push #235 — explicit user speed. When supplied (verbatim mode), the
    // narration is the user's exact text spoken at this rate; we don't rewrite
    // the word count and we don't slow the voice to fill the requested duration.
    // Clamped to the same natural band generateTTS() enforces.
    const explicitSpeed: number | null = (() => {
      const s = Number(body.speed)
      return Number.isFinite(s) && s > 0 ? Math.max(0.7, Math.min(1.3, s)) : null
    })()

    // Push #087 — Cinematic-tier renders (anything other than 'fast') must
    // come from a Pro user. Fast Mode renders skip the gate so Free + Basic
    // users can still produce videos via the Pexels pipeline.
    // Push #088 — Cinematic also requires a cinematic_token to have been
    // reserved upstream. /api/generate-video already does the consume on
    // the way in, so by the time we reach /api/compose the user paid for
    // the render. We do NOT decrement again here. We only verify the
    // upstream gate held (plan === pro) as defense in depth.
    // Push #315 — cinematic_ai (fal.ai mode) uses credits, not Pro plan.
    // Only the old Runway-based modes (basic, basic_ai, pro) require Pro.
    // feature/ai-avatar — 'avatar' is exempt from the Pro gate: it is paid via
    // the separate avatar-credits add-on (checkpoint 2), never the Pro plan.
    // KINEO-HOLLYWOOD-2026-07-09 — cinematic_hollywood is credit-based (Studio
    // gate enforced upstream in generate-video-cinematic), so it's exempt here
    // like the other fal engines.
    if (quality !== 'fast' && quality !== 'cinematic_ai' && quality !== 'cinematic_kling' && quality !== 'cinematic_veo' && quality !== 'cinematic_sora' && quality !== 'cinematic_hollywood' && quality !== 'cinematic_h3' && quality !== 'cinematic_h3max' && quality !== 'cinematic_omni' && quality !== 'cinematic_s25' && quality !== 'avatar' && quality !== 'presenter') { // KINEO-H3MAX-2026-10-13
      const plan = await fetchUserPlan(supabase, user.id)
      if (!plan.isPro) {
        return NextResponse.json(
          {
            error: 'Cinematic mode requires the Pro plan.',
            currentPlan: plan.tier,
            upgrade: '/pricing',
          },
          { status: 403 }
        )
      }
    }

    // PUSH #20 — one entitlement truth, resolved server-side. Never-paid free
    // accounts get FREE_OFFER.limit watermarked Fast videos per FREE_OFFER
    // rolling window (flag OFF: 3/24h; reverse trial ON: 1/30d). Active plans
    // and prior buyers with remaining credits get clean exports and pay the
    // documented credit cost. Premium AI has no free trial.
    let isFreePlanFast = false
    // KINEO-CLAMP-FALADO-2026-08-28 — preenchida no bloco de entitlement,
    // lida na resposta final (mesmo padrão do isTrialRender logo abaixo).
    let freeDurationClamped: { from: number; to: number } | null = null
    // ⚠️ KINEO-TETO-HOTFIX-2026-08-20 — `ent` é declarado dentro do bloco de
    // entitlement (~linha 1271) e NÃO existe no escopo do builder, lá embaixo.
    // Usei `ent.isTrial` direto no `watermark` e derrubei TODO render em
    // produção com "Could not assemble the render: ent is not defined" — pego
    // no LIVE por uma pessoa nova, vinda do ChatGPT, no primeiro vídeo dela.
    // O tsc não pegou porque `ent` EXISTE no arquivo (só que noutro escopo), e
    // o TypeScript resolve o nome antes de saber que o bloco não alcança.
    // Espelha exatamente o padrão de `isFreePlanFast`: declarada aqui fora,
    // atribuída lá dentro, lida no builder.
    let isTrialRender = false
    // KINEO-FREE-CLEAN-LEAK-2026-09-07 — o buraco que a ordem do fundador
    // ("liga marca d'água no trial") deixou aberto do lado GRANDE. Medido em
    // 30 dias, contas externas, cruzando `video_downloaded` com
    // `videos.quality_mode`: contas `plan='free'`, `has_paid=false`, trial JÁ
    // ENCERRADO (`trial_status='downgraded'`) baixaram **143 filmes
    // cinematic_ai LIMPOS, 72 pessoas** — 5,5x a coorte de trial ATIVO no
    // mesmo motor (23 filmes / 13 pessoas), que foi a única que o conserto das
    // 17:00 (`9f2822b0`) alcançou. O motivo é aritmético: `isFreePlanFast` só
    // é atribuído no ramo `fast` e `isTrialRender` exige `ent.isTrial`, que é
    // FALSO depois que o trial vence — então `watermarkApplied` nascia
    // `false || false || false` para quem já usou o produto inteiro e não
    // pagou. Espelha o padrão das duas irmãs acima: declarada aqui fora,
    // atribuída no bloco de entitlement, lida no builder (o `ent` não alcança
    // o escopo do builder — ver o comentário do KINEO-TETO-HOTFIX).
    let isFreePlanCinematic = false
    // KINEO-TRIAL-WATERMARK-2026-09-07 — a VERDADE do asset, resolvida uma
    // vez e devolvida na resposta. A tela decidia sozinha se o filme tinha
    // marca (`planTier === 'free' && quality === 'fast' && …`) e errava
    // justamente na coorte nova: trial + Seedance. Predicado reconstruído no
    // cliente é predicado que diverge do servidor — este campo existe para
    // que não haja dois donos da mesma verdade.
    let watermarkApplied = false
    let withEndCard = false
    if (quality === 'cinematic_ai' || quality === 'fast') {
      let { data: prof, error: profileAccessError } = await supabase
        .from('profiles')
        // KINEO-TRIAL-BLOCKERS-2026-08-07 — colunas de trial no SELECT: é
        // delas que sai `ent` abaixo. Constante compartilhada em vez de lista
        // redigitada, porque esquecer UMA delas falha em silêncio e do lado
        // caro (trial_ends_at ausente = relógio lido como vencido).
        .select(`video_credits, plan, has_paid, ${TRIAL_ENTITLEMENT_COLUMNS}`)
        .eq('id', user.id)
        .single()
      // KINEO-JWT-SKEW-2026-08-28 — em 28/08 o PostgREST recusou todo token
      // recém-emitido (PGRST303 "JWT issued at future", relógio do Supabase
      // adiantado) e ESTE 503 derrubou 100% dos cadastros novos que tentaram
      // gerar: 3 pessoas vindas do ChatGPT bateram 24 vezes em "could not be
      // verified" com os 25 créditos intactos na conta. O usuário JÁ passou
      // por auth.getUser() (que não usa PostgREST); a releitura via chave de
      // serviço, filtrada pelo id verificado, lê o mesmo dado por um túnel
      // cujo relógio não quebra. Racional completo em lib/jwtSkewFallback.ts.
      if (profileAccessError) {
        const rescued = await retryOwnReadOnSkew(profileAccessError, 'compose', (admin) =>
          admin.from('profiles')
            .select(`video_credits, plan, has_paid, ${TRIAL_ENTITLEMENT_COLUMNS}`)
            .eq('id', user.id)
            .single(),
        )
        if (rescued) { prof = rescued as typeof prof; profileAccessError = null }
      }
      if (profileAccessError) {
        console.error('[compose] entitlement lookup failed:', profileAccessError.message)
        return NextResponse.json(
          { error: 'Your video access could not be verified. Nothing was submitted. Please retry.' },
          { status: 503 },
        )
      }
      const PAID_PLANS = new Set([
        'starter', 'starter_trial', 'basic', 'basic_trial',
        'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
      ])
      const isFreePlan = !PAID_PLANS.has((prof?.plan ?? 'free').toLowerCase())
      const hasPaid = (prof as { has_paid?: boolean } | null)?.has_paid === true
      const creditBalance = Math.max(0, Number(prof?.video_credits ?? 0))
      // KINEO-TRIAL-BLOCKERS-2026-08-07 — ENTITLEMENT EFETIVO (bloqueadores #1
      // e #2). `isPaidAccount` recebe o predicado LOCAL desta rota, o mesmo de
      // sempre; o helper só acrescenta o termo do trial. Com a flag OFF
      // `ent.isTrial` é false e `ent.treatAsPaid === !isFreePlan || hasPaid`
      // não altera nenhuma decisão abaixo.
      const ent = getEffectiveEntitlement(prof, { isPaidAccount: !isFreePlan || hasPaid })
      // BLOQUEADOR #1: `|| ent.isTrial`. Sem ele, a conta em trial já debitada
      // em 20 créditos por /api/generate-video-cinematic tomava 402 aqui e só
      // era estornada pelo cron `refund-sweep` das 09:30 do dia seguinte. O
      // saldo em si continua sendo cobrado pela checagem logo abaixo — o trial
      // nasce com 40 créditos e paga o Seedance com eles, que é como o teto de
      // 40 se aplica sozinho (ver invariante 3 em lib/reverseTrial.ts).
      //
      // ⚠️ `|| cinematicUpstreamDebited` — ACHADO DA 1ª REVISÃO ADVERSARIAL
      // DESTA PRÓPRIA CORREÇÃO, e sem ele o bloqueador #1 SOBREVIVERIA no caso
      // que mais importa: o ÚLTIMO Seedance do trial.
      //   trial com used=20, saldo 20 → /api/generate-video-cinematic aprova
      //   (isTrialActive true, 20 < 40), debita 20 → used=40 ⇒ o teto expira o
      //   trial NA MESMA request (expiração passiva, por desenho) ⇒ quando o
      //   cliente chama /api/compose logo em seguida, ent.isTrial já é FALSE,
      //   o saldo é 0 e o 402 volta — com os 20 créditos JÁ gastos.
      // O mesmo vale para o trial cujo relógio vence nos segundos entre as duas
      // rotas. A regra certa não é "trial?", é: CRÉDITO JÁ COBRADO ⇒ ENTREGA.
      // `cinematicUpstreamDebited` é `cinematicBirthClaim.status === 'settled'`,
      // uma linha de claim assinada e verificada no servidor (lib/cinematic/
      // claim.ts) — o cliente não consegue forjá-la, então isto não abre porta
      // para free nenhum: só honra um débito que o nosso próprio backend já fez.
      //
      // ⚠️ POR QUE `REVERSE_TRIAL_ENABLED &&` NA FRENTE — 2ª REVISÃO
      // ADVERSARIAL. A 1ª versão deste termo NÃO era gateada pela flag, e a
      // conferência de "flag OFF ⇒ diff zero" achou UM caso hoje alcançável em
      // que ele mudaria comportamento com a flag desligada: comprador de
      // PACOTE (`plan='free'`, `has_paid=true`) cujo saldo era exatamente 20 e
      // acabou de gastá-lo no Seedance — `creditBalance > 0` vira false depois
      // do débito e ele toma 402 num render que JÁ PAGOU, com estorno só no
      // sweep do dia seguinte. É o mesmo defeito do bloqueador #1, atingindo um
      // cliente pagante, e é ANTERIOR ao reverse trial.
      // NÃO foi corrigido aqui de propósito: esta correção fecha os
      // bloqueadores do QA e nada além disso, e a flag é a fronteira de
      // rollback do sprint inteiro — alargar um gate para contas fora do trial
      // sairia junto num rollback que deveria devolver a produção ao estado
      // exato de hoje. Registrado como dívida em
      // docs/QA-REVERSE-TRIAL-2026-08-07.md para o fundador decidir.
      const hasPaidCreditAccess =
        paidKling4PromoVerified ||
        !isFreePlan ||
        (hasPaid && creditBalance > 0) ||
        ent.isTrial ||
        (hasPaid && cinematicUpstreamDebited) || // KINEO-COMPRA-AVULSA-2410 — paid exact-balance film: the owned, HMAC-verified settled birth above already paid; trial rollback cannot refuse delivery.
        (REVERSE_TRIAL_ENABLED && cinematicUpstreamDebited)

      if (quality === 'cinematic_ai') {
        // KINEO-TRIAL-WATERMARK-2026-09-07 — ORDEM DO FUNDADOR (07/09):
        // "liga marca d'água no trial". MEDIDO em 7 dias: trial ativo baixou
        // 31 filmes COM marca (todos Kineo 1, ramo `fast` logo abaixo) e 29
        // LIMPOS — todos Seedance, que é ESTE ramo. A política KINEO-TETO
        // ("o trial recebe o filme, o plano recebe o export limpo") existia
        // pela metade: `isTrialRender` era atribuído SÓ no ramo fast, e o
        // `cinematic_ai` nunca o preenchia — nascia false por omissão.
        // É só o booleano: régua, motor, prompt de cena, crédito e preço
        // ficam exatamente onde estavam. O par obrigatório desta linha é o
        // rebuild fiel em /api/compose/unlock (mesmo builder, MESMA quality)
        // — sem ele a casa venderia um "limpo" que volta com outra montagem.
        isTrialRender = ent.isTrial && !ent.isPaidAccount
        // KINEO-FREE-CLEAN-LEAK-2026-09-07 — a política da casa já é "plano
        // grátis sai marcado": `lib/freeTierOffer.ts` promete ao cliente
        // "Films come out watermarked; a plan removes the watermark", e o ramo
        // `fast` cumpre isso desde sempre. Este ramo NUNCA cumpriu — não por
        // decisão, mas porque conta grátis historicamente não alcançava o
        // Seedance; o caminho do reverse trial abriu a porta e a regra ficou
        // para trás. Isto NÃO é preço novo nem oferta nova: é a frase que a
        // casa já diz passando a ser verdade.
        // `!ent.isPaidAccount` é o predicado do COBRADOR, não uma redigitação:
        // sai do mesmo `getEffectiveEntitlement` que decide crédito e acesso
        // nesta rota, e é ele que protege o comprador do trial de $1 (plan
        // `basic` + assinatura `trialing`) de receber marca no filme que
        // acabou de pagar.
        // O PAR OBRIGATÓRIO desta linha já está em produção: `REBUILD_QUALITIES`
        // em /api/compose/unlock aceita `cinematic_ai` desde `9f2822b0`, com o
        // MESMO builder e a MESMA quality — logo o "Download clean" que esta
        // linha faz aparecer é entregável. Não estou criando um caso de unlock
        // novo; estou pondo mais gente num caso que já foi construído e testado.
        isFreePlanCinematic = isFreePlan && !hasPaid && !ent.isPaidAccount
        // KINEO-SEEDANCE-15S-2026-09-29 — o piso de saldo escala pela duração, com a MESMA função que o cinematic cobra
        // (creditCostForDuration): o filme de 15 s pede 7 cr, não o preço de 60 s.
        const requiredCredits = creditCostForDuration('cinematic_ai', true, duration)
        if (!hasPaidCreditAccess) {
          return NextResponse.json(
            { error: 'AI Generated videos are available on paid plans. Upgrade to continue.', upgrade: '/pricing' },
            { status: 402 },
          )
        }
        if (!cinematicUpstreamDebited && creditBalance < requiredCredits) {
          // KINEO-REFUSAL-TELEMETRY-2026-07-30 — ver logComposeRefusal.
          await logComposeRefusal('insufficient_credits_ai', authenticatedUserId, {
            required: requiredCredits, balance: creditBalance, quality,
          })
          return NextResponse.json(
            {
              error: `AI Generated needs ${requiredCredits} credits. You have ${creditBalance}.`,
              outOfCredits: true,
              upgrade: '/pricing',
            },
            { status: 402 },
          )
        }
      } else {
        // quality === 'fast'
        // BLOQUEADOR #2: `&& !ent.isTrial`. Este booleano é o interruptor
        // MESTRE do free tier — dele saem, nesta ordem, a marca d'água (linha
        // ~1810), o end card, o clamp de 15s, a reserva de cota (1 Fast/30d com
        // a flag ON) e o preço 0 do render (creditCostFor(quality, !isFreePlanFast)).
        // Uma conta em trial batia nos CINCO. O trial agora segue o caminho
        // PAGO: export limpo, sem clamp, sem cota, e o Fast custa 1 crédito de
        // verdade — que é o que faz o render aparecer no teto de 40 (um Fast
        // grátis seria invisível para o próprio cap do trial).
        // Flag OFF ⇒ ent.isTrial false ⇒ predicado idêntico ao anterior.
        isFreePlanFast = isFreePlan && !hasPaid && !ent.isTrial
        // KINEO-TRIAL-WATERMARK-2026-09-07 — `&& !ent.isPaidAccount`. Era
        // `ent.isTrial` puro, e o trial de $1 (plan `basic` + assinatura
        // `trialing`) satisfaz OS DOIS: conta paga E trial ativo. Quem acabou
        // de pôr o cartão recebia marca d'água no filme que comprou. O
        // predicado do cobrador não se redigita: `isPaidAccount` sai do mesmo
        // getEffectiveEntitlement que decide todo o resto desta rota.
        isTrialRender = ent.isTrial && !ent.isPaidAccount
        // ═══ KINEO-E4-SAIDA-B-2026-09-29 — PORTÃO DO KINEO 1 no ramo free-plan-fast (a mesma régua da generate-video-fast,
        // lib/kineo1Gate.ts). A cota de Kineo 1 morreu (FREE_OFFER.limit 0): a conta grátis comum é recusada AQUI, com
        // nome, antes do clamp, da reserva de cota, do TTS e do Creatomate. Passa só a casa (lista exata) e o Autopilot sem
        // has_paid, que seguem para o caminho de sempre. compose/status e compose/unlock NÃO são tocados. Em modo serviço
        // o e-mail vem de profiles (editável): não vale como casa.
        // KINEO-E4-CONSERTO-2026-09-29 (revisão de dinheiro, achados 1 e 2):
        //   (1) o portão vale para o ramo `fast` INTEIRO, não só para o free-plan-fast. Trial ativo tem
        //       isFreePlanFast=false e caía no ramo de crédito: um POST direto com clipes de stock (ou o composePayload
        //       guardado no estágio `submitting`) saía Kineo 1 com o crédito do trial — a mesma conta que toma 403 na
        //       generate-video-fast. Duas réguas; agora uma.
        //   (2) em modo serviço o e-mail que decide "casa" é o do AUTH (auth.admin.getUserById), nunca o de profiles
        //       (editável). Anular o e-mail barrava o Studio Ads da conta da casa em plano grátis que o adsAccessReason
        //       já tinha liberado pelo e-mail do auth. Só é lido quando o resto recusaria (custo zero no caso comum).
        let kineo1Porta = kineo1GateReason({ email: isServiceFinish ? null : emailDaConta ?? null, plan: prof?.plan ?? null, hasPaid })
        if (kineo1Porta === 'retired' && isServiceFinish) {
          const { data: authData, error: authErr } = await supabase.auth.admin.getUserById(user.id)
          if (!authErr) kineo1Porta = kineo1GateReason({ email: authData?.user?.email ?? null, plan: prof?.plan ?? null, hasPaid })
        }
        if (kineo1Porta === 'retired') {
          await logComposeRefusal(KINEO1_RETIRED_REASON, authenticatedUserId, { plan: prof?.plan ?? null, quality, duration, event: KINEO1_RETIRED_EVENT, trial: ent.isTrial })
          return NextResponse.json(
            { error: KINEO1_RETIRED_MESSAGE, reason: KINEO1_RETIRED_REASON, charged: false, retryable: false, upgrade: '/pricing', alternative_engine: 'seedance' },
            { status: 403 },
          )
        }
        if (isFreePlanFast) {
          // The downloadable watermark + end card are the organic distribution
          // loop. Paid Starter/Creator/Studio and pack-credit renders stay clean.
          withEndCard = true
          // [KINEO-TRIAL-SWAP-2026-08-07] — free tier do reverse trial: Fast
          // grátis limitado a 15s. Clamp ANTES da reserva de cota (o claim
          // grava `duration` no metadata) e antes de TTS/word-count, que
          // escalam pelo mesmo número. Flag OFF: maxFreeFastSeconds é null e
          // nada muda.
          // ⚠️ KINEO-TRIAL-BLOCKERS-2026-08-07 — este comentário AFIRMAVA
          // "contas em trial ativo não passam por aqui — trial gera com crédito
          // (caminho pago)". Era FALSO: nada no caminho de `fast` consultava o
          // trial, e o QA de 07/08 mediu a conta em trial recebendo clamp,
          // marca d'água e a cota free (bloqueador #2). Agora a afirmação é
          // VERDADE, e ela é verdade por causa do `!ent.isTrial` no
          // `isFreePlanFast` acima — não por causa desta frase. Comentário que
          // descreve uma garantia sem apontar o código que a impõe é como esta
          // linha ficou errada por um dia inteiro em produção.
          // KINEO-TRIAL-BLOCKERS-2026-08-07 — o clamp passou a vir de
          // `ent.maxDurationSeconds` em vez de `FREE_OFFER.maxFreeFastSeconds`
          // direto. Dentro deste ramo os dois são o MESMO valor por construção
          // (aqui `treatAsPaid` é necessariamente false: isFreePlanFast implica
          // plano free, sem has_paid e sem trial), então o runtime não muda —
          // o que muda é que a regra "quem sofre clamp" deixa de ser reconstruída
          // aqui e passa a ser lida de onde ela mora. Foi a divergência entre
          // "quem é free para o clamp" e "quem é free para o trial" que
          // produziu o bloqueador #2.
          const maxFreeSeconds = ent.maxDurationSeconds
          if (maxFreeSeconds !== null && duration > maxFreeSeconds) {
            // KINEO-CLAMP-FALADO-2026-08-28 — o corte era MUDO: a pessoa
            // escolhia 60s no seletor, recebia 15s, e a única testemunha era
            // este console.log que morre com a lambda. Ela lia o vídeo curto
            // como PRODUTO QUEBRADO — não como limite do plano grátis — e ia
            // embora sem saber que upgrade resolveria. Agora o corte viaja na
            // resposta (free_duration_clamped, o cliente avisa) e vira evento
            // no banco (medível: quantas pessoas batem nesse teto por semana
            // é exatamente o argumento de preço que a casa nunca teve).
            freeDurationClamped = { from: duration, to: maxFreeSeconds }
            duration = maxFreeSeconds
            console.log(`[compose] free tier duration clamped to ${duration}s (reverse-trial free tier)`)
            // AUDITORIA 28/08: era `supabase` (cliente do usuário) — e a
            // tabela events é service_role-only desde o lockdown de 26/08.
            // O insert falhava MUDO e a métrica nascia morta. composeAdmin.
            void composeAdmin.from('events').insert({
              user_id: user.id,
              name: 'free_duration_clamped',
              path: '/api/compose',
              metadata: freeDurationClamped,
            }).then(() => undefined, () => undefined)
          }
          // KINEO-E4-CONSERTO-2026-09-29 (achado 2) — com a cota de Kineo 1 em 0 (FREE_OFFER.limit), a reserva recusava
          // TODO free-plan-fast, inclusive quem o portão acima deixou passar sem pagar: conta da casa em plano grátis
          // (depois de a generate-video-fast já ter gasto OpenAI/Pixabay/fal) e Autopilot sem has_paid. Esses dois não
          // passam mais pela contagem da cota (seguem com marca d'água e o corte acima), mas continuam tomando o MESMO
          // claim de submissão de custo 0 que a reserva toma (mutex/dedupe do render); nenhum outro chega aqui (portão).
          // (As duas linhas da reserva ficam como na base — só ACRESCENTADAS as linhas marcadas em volta.)
          if (kineo1Porta === 'internal' || kineo1Porta === 'autopilot') {
            const houseReservation = await claimGenerationSubmission(0)
            if (houseReservation.kind !== 'acquired') return houseReservation.response
          } else {
          const quotaResponse = await reserveFreeFastPreviewSlot()
          if (quotaResponse) return quotaResponse
          } // KINEO-E4-CONSERTO-2026-09-29 — fim do desvio da casa/Autopilot
        } else {
          const requiredCredits = creditCostForDuration('fast', true, duration)
          if (creditBalance < requiredCredits) {
            // KINEO-REFUSAL-TELEMETRY-2026-07-30 — ver logComposeRefusal.
            await logComposeRefusal('insufficient_credits_fast', authenticatedUserId, {
              required: requiredCredits, balance: creditBalance,
            })
            return NextResponse.json(
              {
                error: `Fast needs ${requiredCredits} credit. You have ${creditBalance}. Upgrade or renew to keep creating clean exports.`,
                outOfCredits: true,
                upgrade: '/pricing',
              },
              { status: 402 },
            )
          }
        }
      }
    }

    const isCreditBilledQuality =
      quality === 'cinematic_ai' || quality === 'cinematic_kling' ||
      quality === 'cinematic_veo' || quality === 'cinematic_sora' ||
      quality === 'cinematic_hollywood' || quality === 'cinematic_h3' || quality === 'cinematic_h3max' || quality === 'cinematic_omni' || quality === 'cinematic_s25' || quality === 'avatar' || // KINEO-H3MAX-2026-10-13
      quality === 'presenter' || (quality === 'fast' && !isFreePlanFast)
    if (isCreditBilledQuality && !ownsSubmissionClaim) {
      if (cinematicUpstreamDebited || avatarUpstreamDebited) {
        // ⚠️ KINEO-DURACAO-FIX2-2026-08-21 — ESTE ERA O BUG QUE SOBROU.
        // Ontem consertei a VERIFICAÇÃO (linha ~687) mas não a RESERVA. O
        // resultado, medido numa pessoa real às 04:47 de hoje: o birth claim
        // nascia com 27 créditos (H3 a 35s = 45 × 35/60) e o compose reservava
        // 45 (o preço de 60s). Números diferentes para o mesmo render ⇒ "These
        // AI clips do not match their signed generation", duas vezes, e 54
        // créditos presos (dois holds de 27). Ela se cadastrou às 04:35,
        // tentou três vezes e foi embora sem UM vídeo.
        // Toda reserva/cobrança tem de sair da MESMA função que criou o claim.
        const prepaidReservation = await claimGenerationSubmission(cinematicPrepaidCost ?? avatarPrepaidCost ?? creditCostForDuration(quality, true, duration), false) // KINEO-AVATAR-PRESO-2010 — avatar: o custo do nascimento; cinematic: o custo assinado, inclusive promoção de custo zero
        if (prepaidReservation.kind !== 'acquired') return prepaidReservation.response
      } else {
        const paidReservation = await reservePaidCreditSlot(creditCostForDuration(quality, true, duration))
        if (paidReservation) return paidReservation
      }
    }

    // ── feature/ai-avatar — validate the avatar payload URLs ──────────────
    // voiceover_url must be OUR public storage object (it was uploaded by
    // /api/generate-avatar); avatar_url must be the fal CDN output or our
    // storage. Anything else is rejected — no arbitrary-URL render surface.
    // KINEO-PRESENTER-2026-07-10 — presenter renders through the same avatar path.
    const avatarMode = quality === 'avatar' || quality === 'presenter'
    const avatarUrlBody = (body.avatar_url ?? '').trim()
    const voiceoverUrlBody = (body.voiceover_url ?? '').trim()
    if (avatarMode) {
      const storagePrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`
      const falCdn = /^https:\/\/([a-z0-9-]+\.)*fal\.(media|run|ai)\//i
      if (!voiceoverUrlBody.startsWith(storagePrefix)) {
        return rejectBeforeProviderSubmission(
          NextResponse.json({ error: 'Invalid voiceover for avatar render.' }, { status: 400 }),
        )
      }
      if (!falCdn.test(avatarUrlBody) && !avatarUrlBody.startsWith(storagePrefix)) {
        return rejectBeforeProviderSubmission(
          NextResponse.json({ error: 'Invalid avatar video URL.' }, { status: 400 }),
        )
      }
    }

    // KINEO-OWN-VOICE-2026-07-10 — Level A: the user's OWN narration audio.
    // Must be OUR public storage (uploaded via /api/footage — no arbitrary
    // URLs). Behaves like avatar mode for every AUDIO decision: no scaling,
    // no TTS, no corrective pass, reuse the stored file, Whisper captions.
    const userVoiceUrlBody = (body.user_voiceover_url ?? '').trim()
    const hasUserVoice = !(typeof semVoz0101 !== 'undefined' && semVoz0101) && !avatarMode && userVoiceUrlBody.length > 0
    if (hasUserVoice) {
      const storagePrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`
      if (!userVoiceUrlBody.startsWith(storagePrefix)) {
        return rejectBeforeProviderSubmission(
          NextResponse.json({ error: 'Invalid voiceover URL.' }, { status: 400 }),
        )
      }
    }
    // The pre-existing audio file (avatar lip-synced mp3 OR user upload).
    const externalVoiceUrl = avatarMode ? voiceoverUrlBody : hasUserVoice ? userVoiceUrlBody : ''
    if (body.use_cloned_voice === true && !avatarMode && !hasUserVoice) {
      return rejectBeforeProviderSubmission(NextResponse.json({
        error: 'Cloned voices are unavailable for films. Choose a narrator or upload your own recording.',
        code: 'requested_voice_unavailable', qualityCheckFailed: true, recoverable: true,
      }, { status: 422 }))
    }

    const linhas2812 = telaLigada2812(contaDaCasaExata(user.email) || cinematicBirthClaim?.response?.casa_2612 === true)
      ? linhasDaTela2812(cinematicBirthClaim?.response?.tela_do_fim_2812) : null
    const registrarTela2812 = () => {
      if (linhas2812) void writeServerEvent({ name: 'tela_do_fim_2812', userId: authenticatedUserId, path: '/api/compose',
        sessionId: generationId ?? null, metadata: { linhas: linhas2812.length, letras: letras2812(linhas2812) } }).catch(() => false)
    }
    // ── KINEO-HOLLYWOOD-2026-07-09 — HOLLYWOOD MODE compose path ────────────
    // Dedicated pipeline: the clips carry NATIVE audio (Kling3 voice on
    // dialogue scenes, ambience on the rest), so we do NOT run the standard
    // single-mp3 TTS-over-everything flow.
    // KINEO-HOLLYWOOD-24-2026-07-10 — one TTS mp3 PER NARRATED SCENE (was: one
    // per contiguous BLOCK of narrated scenes). With block-level mp3s, a TTS
    // that came out shorter than the block dumped ALL the leftover silence at
    // the END of the block — i.e. an entire trailing support scene (~10s of
    // chart b-roll with no voice, the round-4 defect). Per-scene mp3s pin each
    // narration to ITS OWN scene offset with a hard cap at that scene's end
    // (+0.5s tolerance), so residual silence can only ever be that scene's own
    // tail (<=2-3s), never 10 accumulated seconds. Whisper captions ride the
    // same per-scene mp3 (offset = scene start). Dialogue scenes are never
    // narrated over. Speech failures stop before composition; silent scenes
    // and captions copied from a requested line are not successful delivery.
    if (quality === 'cinematic_hollywood' || quality === 'cinematic_h3' || quality === 'cinematic_h3max' || quality === 'cinematic_omni' || quality === 'cinematic_s25') { // KINEO-H3MAX-2026-10-13
      if (cinematicSceneMetadataInvalid) {
        return rejectBeforeProviderSubmission(NextResponse.json({
          error: 'The saved scene timing or speech metadata is incomplete. We will not invent narration or a shorter film.',
          qualityCheckFailed: true, reason: 'cinematic_scene_metadata_invalid',
        }, { status: 422 }))
      }
      const rawEngines = Array.isArray(body.scene_engines) ? body.scene_engines : []
      const rawNarrations = Array.isArray(body.scene_narrations) ? body.scene_narrations : []
      const rawSeconds = Array.isArray(body.scene_seconds) ? body.scene_seconds : []
      // KINEO-HOLLYWOOD-21-2026-07-10 (bug b) — real spoken line per scene.
      const rawDialogues = Array.isArray(body.scene_dialogues) ? body.scene_dialogues : []

      // Arrays are parallel to clip_urls. Missing narration is rejected below,
      // never silently downgraded to an unvoiced support scene.
      // KINEO-HOLLYWOOD-HOST-2026-07-13 — 'host' accepted (presenter-rendered
      // dialogue scene, speech baked in, seconds = measured audio length).
      const hollywoodClips: HollywoodClipInput[] = clipUrls.map((url, i) => {
        const e = typeof rawEngines[i] === 'string' ? rawEngines[i] : 'support'
        const engine: HollywoodClipInput['engine'] =
          e === 'dialogue' || e === 'cinematic' || e === 'support' || e === 'host' ? e : 'support'
        const sec = Number(rawSeconds[i])
        // KINEO-HOLLYWOOD-21-2026-07-10 (bug b) — dialogue scenes carry their
        // real spoken line (sanitized at the boundary like every script text).
        // KINEO-HOLLYWOOD-HOST-2026-07-13 — host scenes speak a real line too.
        const dlg = (engine === 'dialogue' || engine === 'host') && typeof rawDialogues[i] === 'string'
          ? (rawDialogues[i] as string).trim()
          : ''
        return {
          url,
          engine,
          seconds: Number.isFinite(sec) && sec > 0 ? sec : engine === 'cinematic' ? 8 : 10,
          // Raw body array (NOT the filtered sceneCaptions — filtering empties
          // would shift indices and misalign captions with scenes).
          caption: (Array.isArray(body.scene_captions) && typeof body.scene_captions[i] === 'string'
            ? body.scene_captions[i]
            : '').trim(),
          ...(dlg ? { dialogueLine: dlg } : {}),
        }
      })
      // Verify already-generated speech before any additional narration work.
      // KINEO-LIPSYNC-CAPTIONS-2026-08-17 — transcreve o AUDIO NATIVO das
      // cenas de fala (Whisper direto no mp4 do clipe). A requested line is
      // not evidence of speech: reject absent/different audio before rendering.
      for (const [sceneIdx, c] of hollywoodClips.entries()) {
        if ((c.engine === 'dialogue' || c.engine === 'host') && c.url) {
          // KINEO-DURACAO-REAL-DO-CLIPE-2026-09-14 (Board): a fala só pode crescer
          // até onde o ARQUIVO realmente vai — a duração vem do cabeçalho do MP4,
          // não do timestamp da transcrição.
          composeCtx.stage = `hollywood_clip_transcription:${sceneIdx + 1}` // KINEO-COMPOSE-FALHA-COM-NOME
          const lido = await transcribeClipWithTimestampsAndDuration(c.url).catch(() => ({ words: [] as WhisperWord[], durationSeconds: null as number | null }))
          const words = lido.words
          const mediaSeconds = lido.durationSeconds
          // Fundador 14/09 (direção da sprint): com a duração do arquivo DESCONHECIDA
          // (cabeçalho ilegível), a cena não cresce além do que já estava autorizado
          // — só o timestamp do Whisper não basta. Nesse caso o teto é a própria
          // duração declarada da cena; a recusa preserva os clipes. E a duração
          // nunca é "medida" quando a leitura falhou: `medicao: 'desconhecida'`.
          const medicao: 'mvhd' | 'desconhecida' = mediaSeconds != null && mediaSeconds > 0 ? 'mvhd' : 'desconhecida'
          const autorizado = cinematicSceneSeconds(c)
          const tetoReal = (s: number) => (medicao === 'mvhd' ? Math.min(s, mediaSeconds as number) : Math.min(s, autorizado))
          const speech = verifyObservedSpeech(c.dialogueLine, words, { maxEndSeconds: tetoReal(cinematicSceneSeconds(c)) })
          if (!speech.ok && speech.reason === 'speech_overruns_clip') {
            // KINEO-FALA-ALEM-DO-CLIPE-2026-09-14 (auditoria, item 7): o áudio existe
            // (o Whisper leu as palavras) mas termina depois dos segundos declarados;
            // a cena cresce até cobrir a última palavra (teto do engine em
            // cinematicSceneSeconds) em vez de cortar o fim da fala.
            const lastEnd = Math.max(...words.map((w) => w.end))
            const antes = cinematicSceneSeconds(c)
            c.seconds = Math.round((lastEnd + 0.3) * 10) / 10
            // Board 14/09: cinematicSceneSeconds tem teto (diálogo 15 s, host 20 s).
            // Re-confere com os segundos que o montador VAI usar; se a fala ainda
            // passa do teto, recusa honesta — nunca cortar o fim da fala em silêncio.
            const recheck = verifyObservedSpeech(c.dialogueLine, words, { maxEndSeconds: tetoReal(cinematicSceneSeconds(c)) })
            if (!recheck.ok) {
              console.warn('[compose] KINEO-FALA-ALEM-DO-CLIPE: fala passa do teto da cena mesmo depois de crescer', { scene_index: sceneIdx, antes, teto: tetoReal(cinematicSceneSeconds(c)), media_seconds: mediaSeconds, medicao, last_word_end: lastEnd, reason: recheck.reason })
              return rejectBeforeProviderSubmission(NextResponse.json({
                error: `Scene ${sceneIdx + 1}'s speech runs ${lastEnd.toFixed(1)}s, longer than the ${tetoReal(cinematicSceneSeconds(c))}s this scene can hold. Your generated clips are preserved; nothing was cut or narrated over.`,
                code: 'cinematic_dialogue_overruns_clip', recoverable: true,
              }, { status: 422 }))
            }
            console.warn('[compose] KINEO-FALA-ALEM-DO-CLIPE: cena cresce para cobrir a fala', { scene_index: sceneIdx, antes, depois: cinematicSceneSeconds(c), media_seconds: mediaSeconds, medicao, last_word_end: lastEnd })
          } else if (!speech.ok) {
            console.warn('[compose] native speech verification failed', { scene_index: sceneIdx, reason: speech.reason })
            return rejectBeforeProviderSubmission(NextResponse.json({
              error: `Scene ${sceneIdx + 1}'s spoken audio could not be verified against the script. Your generated clips are preserved; no replacement voice was added.`,
              code: 'cinematic_dialogue_unverified', recoverable: true,
            }, { status: 422 }))
          }
          c.speechWords = words
          if (c.dialogueLine) c.speechWords = restaurarNumerosNaLegenda(words, c.dialogueLine, language) // KINEO-NUMEROS-FALADOS-0311 — depois da conferência: só a grafia da legenda muda, nunca o veredito
        }
      }
      console.log(`[compose] hollywood lipsync captions: ${hollywoodClips.filter((c) => c.speechWords).length} cena(s) de fala transcritas`)
      const originalFootageSeconds = hollywoodClips.map(cinematicSceneSeconds) // depois da verificação: uma cena de fala pode ter crescido
      // KINEO-FRENTE-A-SEM-LOOP-0311 — a duração REAL de cada clipe de b-roll (support/cinematic), lida do cabeçalho mvhd: quando o
      // clipe da fal é mais curto que a janela da cena, a montagem segura o fim em vez de recomeçar o clipe (lib/compose.ts).
      // Falha aberta: sem leitura (prazo, formato), mediaSeconds fica vazio e a montagem é a de sempre. As falas nunca mudam.
      composeCtx.stage = 'hollywood_clip_media_seconds' // KINEO-FRENTE-A-SEM-LOOP-0311
      const duracaoReal = await sondarDuracaoDosClipes(hollywoodClips.map((c) => (c.engine === 'support' || c.engine === 'cinematic' ? c.url : null))) // KINEO-FRENTE-A-SEM-LOOP-0311
      hollywoodClips.forEach((c, i) => { const d = duracaoReal[i]; if (typeof d === 'number' && d > 0) c.mediaSeconds = d }) // KINEO-FRENTE-A-SEM-LOOP-0311

      // Timeline offsets (pre-trim — only the LAST scene is ever trimmed by
      // the builder, which never moves earlier offsets).
      // KINEO-HOLLYWOOD-21-2026-07-10 (bug a) — dialogue can now be 5s or 10s
      // (sized to the line); MUST mirror secondsFor in buildHollywoodCreatomateSource
      // or the narration-block offsets drift from the real timeline.
      // KINEO-HOLLYWOOD-HOST-2026-07-13 — host scenes use their MEASURED audio
      // seconds exactly (clamp 2..20, mirrors the builder — snapping would
      // re-introduce the silence/cut-speech defect the host path removes).
      // KINEO-CONTRATO-C2-2026-08-18 — o molde velho (dialogue 5|10, cinematic
      // 8 fixo, support teto 10) ENCOLHIA o plano: 51s planejados viravam
      // 44-46s compostos. MOTORMAX: os motores aceitam duracao exata — o
      // compose agora HONRA os segundos do plano (so clamps de seguranca).
      // MUST mirror secondsFor in lib/compose.ts.
      const secondsOf = cinematicSceneSeconds

      // Do this before TTS, music, or another provider submission. Keep the
      // existing paid clips; an undersized partial film is not a successful 60s film.
      composeCtx.stage = 'hollywood_timeline' // KINEO-COMPOSE-FALHA-COM-NOME
      try {
        assertCinematicTimeline(hollywoodClips, duration)
      } catch (error) {
        if (!(error instanceof CinematicTimelineError)) throw error
        console.warn('[compose-quality]', { reason: error.message, planned_seconds: error.actualSeconds, requested_seconds: error.requestedSeconds, generation_id: generationId })
        return rejectBeforeProviderSubmission(NextResponse.json({
          error: `Your completed scenes cover ${Math.round(error.actualSeconds)}s, below the requested ${error.requestedSeconds}s. The existing clips have been kept; no final render was submitted. Contact support to recover this generation.`,
          qualityCheckFailed: true, reason: 'cinematic_timeline_too_short', retryable: false,
          generationId,
        }, { status: 422 }))
      }

      // KINEO-HOLLYWOOD-24-2026-07-10 — one pending TTS entry PER narrated
      // scene (no more contiguous-block grouping), placed at that scene's own
      // offset. endCap = end of the SAME scene + 0.5s tolerance: the builder
      // cuts the mp3 there, so narration can never bleed into the next scene
      // and short TTS can never pool silence onto a later scene.
      // KINEO-GAPFIX-2026-08-17 — os OFFSETS agora sao calculados DEPOIS do
      // TTS (ver bloco abaixo): a cena de apoio e cortada no tamanho REAL da
      // narracao medida (+0.6s de respiro), entao o rabo de silencio que o
      // fundador ouviu como "apagao" deixa de existir estruturalmente. Este
      // bloco so coleta o TEXTO por cena; tempos vem depois do ajuste.
      let pendingScenes: Array<{ sceneIdx: number; text: string }>
      composeCtx.stage = 'hollywood_narrations' // KINEO-COMPOSE-FALHA-COM-NOME
      try {
        pendingScenes = collectSceneNarrations(hollywoodClips, rawNarrations)
      } catch {
        return rejectBeforeProviderSubmission(NextResponse.json({
          error: 'A scene is missing its narration. Your generated clips are preserved; the film was not submitted.',
          code: 'cinematic_speech_missing', recoverable: true,
        }, { status: 422 }))
      }

      // KINEO-HOLLYWOOD-HOST-2026-07-13 — ONE NARRATOR VOICE. generateTTS
      // re-selects a persona per call by keyword-scanning the text it gets,
      // so two narration blocks could land on two different voices — and none
      // of them was guaranteed to match the HOST voice the cinematic route
      // synthesized at submit time. Resolution is pinned HERE from the full
      // voiceoverScript (the identical string the route resolved from —
      // stripScriptMarkers is idempotent and runs on both sides), with the
      // same vertical/language, so host speech and narration share one voice.
      // Never re-select a per-block persona if the pinned voice fails.
      let hollywoodPinnedVoice: HollywoodVoice | null = null
      if (pendingScenes.length > 0) {
        try {
          // KINEO-VOZ-NA-BOCA-2026-09-11 — a rota gravou a voz escolhida pela ficha
          // do personagem em host_voice (claim assinado). Usar a mesma aqui é o que
          // garante que narrador e personagem têm UMA voz. Claim antigo (sem o
          // campo) cai na resolução por roteiro, como antes.
          hollywoodPinnedVoice = hollywoodVoiceFromClaim(cinematicBirthClaim?.response?.host_voice)
            ?? resolveHollywoodVoice(voiceoverScript, language, vertical)
          // KINEO-K4-PAGO-SILENCIO-0211e — o Kling 4 pago de 15 s pina a velocidade FINAL (a que encaixa a fala no clipe): o speed do corpo
          // (que nem todo chamador manda — resgate do cron, caminho não-verbatim) não multiplica; pinada × speed = a final, sempre.
          if (hostVoiceTemVelocidadeFinal(cinematicBirthClaim?.response?.host_voice)) hollywoodPinnedVoice = { ...hollywoodPinnedVoice, defaultSpeed: velocidadePinadaNoCompose(hollywoodPinnedVoice.defaultSpeed, explicitSpeed) }
          console.log(
            `[compose] hollywood pinned narration voice: persona=${hollywoodPinnedVoice.personaId} voice=${hollywoodPinnedVoice.voice}`,
          )
        } catch {
          return rejectBeforeProviderSubmission(NextResponse.json({
            error: 'The narration voice could not be prepared. Your generated clips are preserved; no replacement voice was added.',
            code: 'cinematic_voice_unavailable', recoverable: true,
          }, { status: 422 }))
        }
      }

      // One TTS + upload + Whisper per narrated SCENE (sequential — 2-4
      // scenes typical, still cheap). If NO scene carries narration, TTS is
      // skipped entirely (native audio only).
      // KINEO-GAPFIX-2026-08-17 — TTS roda ANTES dos offsets: mede a fala,
      // ENCOLHE a cena de apoio pro tamanho dela (+0.6s), e so entao a
      // timeline e montada. Fala de 7.8s em cena planejada de 10s = cena de
      // 8.4s — zero rabo de silencio ("apagao" do fundador).
      const measured: Array<{ sceneIdx: number; url: string; dur: number; text: string; words?: WhisperWord[] }> = []
      for (const pending of pendingScenes) {
        // KINEO-TTS-TENTA-DE-NOVO-2026-09-16 — render Omni e7918140 (16/09 04:35Z): 11 clipes pagos ao fal (~US$ 11,86) e a
        // narração da cena 8 falhou UMA vez (TTS/upload transitório) → 422, 150 cr estornados, clipes perdidos. Um tropeço
        // de rede não pode custar o filme: cada cena tenta a síntese até 3 vezes (0,8 s e 1,6 s de espera) antes da
        // recusa honesta. O detalhe do erro do fornecedor continua fora do log (só o número da tentativa).
        let tentativasCena = 0
        let cenaFeita = false
        while (!cenaFeita) {
        tentativasCena++
        try {
          if (!hollywoodPinnedVoice) throw new Error('Narration voice unavailable')
          if (tentativasCena === 1) { const daCena = await audioDoClique.cena(pending.text, hollywoodPinnedVoice.voice, hollywoodPinnedVoice.defaultSpeed * (explicitSpeed ?? 1.0), language /* KINEO-VOZ-NATIVA-HOLLYWOOD-0211b — a voz do clique só serve se for da MESMA língua */); if (daCena) { measured.push({ sceneIdx: pending.sceneIdx, url: daCena.voiceoverUrl, dur: daCena.audioDuration, text: pending.text, words: daCena.words.length > 0 && verifyObservedSpeech(pending.text, daCena.words).ok ? daCena.words : undefined }); cenaFeita = true; continue } } // KINEO-FILME-RAPIDO-1710 — a voz desta cena saiu no clique (mesmo texto, voz e velocidade = a mesma síntese; a transcrição passa pela MESMA conferência)
          composeCtx.stage = 'hollywood_host_tts' // KINEO-COMPOSE-FALHA-COM-NOME
          const buf = await synthesizeHostSpeech({
            text: pending.text,
            voice: hollywoodPinnedVoice.voice,
            speed: hollywoodPinnedVoice.defaultSpeed * (explicitSpeed ?? 1.0),
            language,
          })
          if (!buf || buf.length === 0) throw new Error('Narration audio unavailable')
          const dur = estimateMp3DurationSeconds(buf)
          if (!(dur > 0.3)) throw new Error('Narration audio is empty')
          // This exact buffer was synthesized from pending.text with the pinned
          // voice. ASR is optional timing evidence, not authority to reject or
          // rewrite trusted TTS (e.g. "22" versus "twenty-two"). If it cannot
          // align, caption the canonical TTS text over this same measured audio.
          const observed = await transcribeTTSWithTimestamps(buf).catch(() => [] as WhisperWord[])
          const words = verifyObservedSpeech(pending.text, observed).ok ? observed : undefined
          const url = await uploadVoiceoverToSupabase(user.id, buf)
          measured.push({
            sceneIdx: pending.sceneIdx,
            url,
            dur,
            text: pending.text,
            words,
          })
          cenaFeita = true
        } catch {
          if (tentativasCena < 3) {
            console.warn(`[compose] narration scene ${pending.sceneIdx} attempt ${tentativasCena} failed — retrying`)
            await new Promise<void>((r) => (typeof setTimeout === 'function' ? setTimeout(r, 800 * tentativasCena) : r())) // guardião roda em vm sem timers
            continue
          }
          console.warn('[compose] narration verification failed', { scene_index: pending.sceneIdx, attempts: tentativasCena })
          return rejectBeforeProviderSubmission(NextResponse.json({
            error: `Scene ${pending.sceneIdx + 1}'s narration could not be verified. Your generated clips are preserved; no replacement voice was added.`,
            code: 'cinematic_narration_unverified', recoverable: true,
          }, { status: 422 }))
        }
        }
      }
      // ═══ KINEO-FALA-CABE-2026-09-15 — a fala que estourou o clipe POR POUCO cabe, nunca é recusada depois de paga ═══
      // Render H3 7bb62a29 (fundador, 15/09): 7 clipes aceitos e pagos ao fal (~$4,36), e a
      // narração medida + 0,6 s passou da footage em 3 cenas por 0,3–1,2 s (persona idosa,
      // onyx 0,94, mais lenta que os 2,3 pal/s do plano). O TAIL-GROW abaixo para na footage
      // e o filme era RECUSADO (scene_speech_exceeds_footage) com 45 cr estornados e o custo
      // dos clipes perdido. O clipe NÃO estica: o builder hollywood (lib/compose.ts) monta a
      // cena com loop:true — passar da footage REPETIRIA o começo do clipe, imagem repetida
      // que o fundador proibiu; e "o Creatomate segura o último frame" nunca foi verificado.
      // Remédio (o mesmo do Push #234 no caminho clássico, por cena): a fala precisa caber
      // com 0,4 s de respiro; estouro de até 10 % → a cena é re-sintetizada na velocidade
      // exata que cabe (persona × fator; 0,94 vira no máximo 1,034: natural) e re-medida.
      // Nenhuma palavra é cortada, o texto é o mesmo. Estouro maior que 10 % ou re-síntese
      // que não melhora → a recusa honesta abaixo continua.
      // Render a791cb45 (15/09 19:29Z, clipes reaproveitados do 7bb62a29): a 1ª versão
      // media com o respiro de 0,6 s e teto ×1,08 — a cena 1 (8,2 s de fala num clipe de
      // 8 s) dava ×1,10 e foi recusada; com 0,4 s de respiro é ×1,075. O TAIL-GROW abaixo
      // continua crescendo a cena até fala + 0,6 s quando a footage permite.
      const FALA_CABE_RESPIRO_S = 0.4
      const FALA_CABE_MAX_FATOR = 1.1
      // ═══ KINEO-FALA-ATRAVESSA-O-CORTE-2026-09-25 (parte 1) — acelerar até o teto natural só vale se o RESTO couber na travessia ═══
      // Render H3 7127d8b4 (fundador, 25/09 17:18Z, furacão Polo, 12 clipes pagos ~US$ 5,70): a cena 7 mediu 10,9 s num clipe
      // de 10 s (×1,13) — 0,03 acima do teto — e o filme inteiro foi recusado. Um documentário não corta a voz no corte de
      // imagem: a fala ATRAVESSA o corte (J-cut: começa na cauda muda da cena anterior; L-cut: avança sobre a cabeça da
      // seguinte, que espera). Aqui, quando o estouro passa do teto de aceleração, a cena ainda é re-sintetizada a ×1,10
      // (voz natural) SE o que sobra couber na folga das vizinhas — senão fica como está e a recusa honesta decide. A conta
      // da travessia em si vive na parte 2 (antes do 422), sobre a timeline final. O clipe nunca recomeça (loop:true).
      // re-síntese da cena na velocidade `fator` (persona × fator), texto idêntico; devolve true se a fala encurtou
      const resintetizar = async (m: (typeof measured)[number], fator: number, footage: number): Promise<boolean> => {
        if (!hollywoodPinnedVoice) return false
        try {
          composeCtx.stage = 'hollywood_host_tts' // KINEO-COMPOSE-FALHA-COM-NOME
          const buf = await synthesizeHostSpeech({
            text: m.text,
            voice: hollywoodPinnedVoice.voice,
            speed: hollywoodPinnedVoice.defaultSpeed * (explicitSpeed ?? 1.0) * fator,
            language, // KINEO-VOZ-NATIVA-HOLLYWOOD-0211 — a re-síntese da FALA-CABE fala na MESMA voz nativa
          })
          const dur = buf && buf.length > 0 ? estimateMp3DurationSeconds(buf) : 0
          if (!(dur > 0.3) || dur >= m.dur) {
            console.warn(`[compose] KINEO-FALA-CABE: re-síntese da cena ${m.sceneIdx + 1} não melhorou (${dur.toFixed(1)}s vs ${m.dur.toFixed(1)}s) — mantendo o original`)
            return false
          }
          const observed = await transcribeTTSWithTimestamps(buf).catch(() => [] as WhisperWord[])
          const words = verifyObservedSpeech(m.text, observed).ok ? observed : undefined
          const url = await uploadVoiceoverToSupabase(user.id, buf)
          console.log(`[compose] KINEO-FALA-CABE: cena ${m.sceneIdx + 1} fala ${m.dur.toFixed(1)}s + ${FALA_CABE_RESPIRO_S} > clipe ${footage}s → re-sintetizada a ×${fator} (${dur.toFixed(1)}s), texto idêntico`)
          m.url = url
          m.dur = dur
          m.words = words
          return true
        } catch (e) {
          console.warn(`[compose] KINEO-FALA-CABE: re-síntese da cena ${m.sceneIdx + 1} falhou — mantendo o original:`, e instanceof Error ? e.message : String(e))
          return false
        }
      }
      for (const m of measured) {
        const c = hollywoodClips[m.sceneIdx]
        if (!c || (c.engine !== 'support' && c.engine !== 'cinematic') || !hollywoodPinnedVoice) continue
        const footage = originalFootageSeconds[m.sceneIdx]
        const need = m.dur + FALA_CABE_RESPIRO_S
        if (!(footage > 0) || need <= footage) continue
        const fator = Math.round((need / footage) * 1000) / 1000
        if (fator > FALA_CABE_MAX_FATOR) {
          // KINEO-FALA-ATRAVESSA-O-CORTE (parte 3): acima do teto quem decide é a travessia, sobre a timeline FINAL — se ela
          // recusar por esta cena e a sobra couber no vão que ela mesma mediu, a cena é re-sintetizada a ×1,10 e a montagem é
          // refeita. (Revisão adversarial de 25/09: a estimativa feita aqui, antes do TAIL e dos L-cuts anteriores, gastava uma
          // síntese e contradizia o log — ou deixava de salvar filme que cabia.)
          console.log(`[compose] KINEO-FALA-CABE: cena ${m.sceneIdx + 1} fala ${m.dur.toFixed(1)}s + ${FALA_CABE_RESPIRO_S} > clipe ${footage}s (×${fator} > ${FALA_CABE_MAX_FATOR}) — acima do teto: a travessia do corte decide`)
          continue
        }
        await resintetizar(m, fator, footage)
      }
      // ═══ KINEO-FALA-ATRAVESSA-O-CORTE-2026-09-25 (parte 3) — a montagem é refeita depois de cada aceleração ═══
      // Encolhe/cresce, KINEO-TAIL e a travessia (parte 2) são funções do slot pós-verificação e das falas medidas. Quando a
      // travessia recusa numa cena que passou do teto de ×1,10 e a sobra cabe no vão que ELA mediu, a cena é re-sintetizada a
      // ×1,10 (texto idêntico) e tudo roda de novo do mesmo ponto de partida — a re-síntese só encurta a fala, então nada
      // piora; cada cena acelera no máximo uma vez; a recusa que sobrar vem da mesma conta que o log.
      const RESPIRO_TRAVESSIA_S = FALA_CABE_RESPIRO_S // o respiro que se quer entre duas falas (0,4 s)
      const RESPIRO_MINIMO_S = 0.2 // o que se aceita quando a vizinha está apertada — nunca menos (duas vozes coladas)
      let janelas = new Map<number, { time: number; endCap: number; antecipa: number; avanca: number }>()
      let recusaTravessia: { sceneIdx: number; sobra: number; slot: number; dur: number; capacidade: number; adiado: number } | null = null
      const aceleradasNaTravessia = new Set<number>()
      for (let rodada = 1; rodada <= measured.length + 1; rodada++) {
      if (rodada > 1) hollywoodClips.forEach((c, i) => { c.seconds = originalFootageSeconds[i] })
      janelas = new Map()
      recusaTravessia = null
      // Encolhe SUPPORT pro tamanho real da fala (piso 3s; nunca cresce alem
      // do planejado). Cinematic (Veo) fica nos 8s fixos do builder; dialogo/
      // host tem a fala DENTRO do clipe e nao mudam.
      for (const m of measured) {
        const c = hollywoodClips[m.sceneIdx]
        // ⚠️ KINEO-H3-DURACAO-2026-08-20 — NO H3 O ENCOLHIMENTO E PROIBIDO.
        // O GAPFIX encolhe a cena pro tamanho da narração medida (+0.6s). No
        // Kling isso rouba pouco: as cenas de diálogo (não narradas, fala
        // nativa) seguram a duração. No H3 TODA cena é narrada — então TODAS
        // encolhiam, e o primeiro render real saiu com 54s de um plano de 65s
        // (medido: os 9 clipes da fal vieram EXATOS, 5.18/10.14s; os 11s
        // sumiram aqui). 54s < 60s = fora do TikTok Creator Rewards, a regra
        // de negócio nº1 da casa. Com os clipes mudos (muteClipAudio) e a
        // cama musical, o respiro pós-narração é música — não silêncio, não
        // voz fantasma. O clipe preenche os segundos que o plano prometeu.
        if (c && c.engine === 'support' && quality !== 'cinematic_h3' && quality !== 'cinematic_h3max') { // KINEO-H3MAX-2026-10-13
          c.seconds = trimNarratedSupport(hollywoodClips, m.sceneIdx, m.dur, duration)
        }
        // KINEO-TAIL-GROW-2026-08-25 (parte 2, cenas do MEIO) — o endCap
        // (cena + 0.5s) guilhotina narração que estourar a cena em QUALQUER
        // posição, não só na última. Os offsets são computados DEPOIS deste
        // loop ("Timeline FINAL pós-ajuste"), então crescer cena aqui é
        // seguro: nada desincroniza. Cena narrada (support/cinematic, em
        // TODAS as famílias — h3 proíbe encolher, crescer é outro verbo)
        // cresce até a fala medida + 0.6s, NUNCA além da footage (15/09: o builder
        // monta a cena com loop:true — além da footage o clipe recomeçaria; o que
        // estoura por pouco é re-sintetizado no KINEO-FALA-CABE acima). Palavra
        // engolida entre cenas morre aqui.
        if (c && (c.engine === 'support' || c.engine === 'cinematic')) {
          const need = Math.min(originalFootageSeconds[m.sceneIdx], Math.round((m.dur + 0.6) * 10) / 10)
          if (need > secondsOf(c)) {
            console.log(`[compose] KINEO-TAIL-GROW meio: cena ${m.sceneIdx + 1} ${secondsOf(c)}s → ${need.toFixed(1)}s (fala medida ${m.dur.toFixed(1)}s)`)
            c.seconds = need
          }
        }
      }

      // ═══ KINEO-TAIL-2026-08-20 — O APAGÃO DO FINAL (feedback do Joyita) ═══
      // O fundador assistiu o primeiro Kling 3 pós-Contrato: 1 minuto ✓,
      // legendas ✓, música ✓ — e "um apagão de 3-4 segundos NA MESMA CENA, no
      // final, porque acho que faltou história ali". Diagnóstico dele exato:
      // o C2 estica o plano até o piso de 60s+, mas a NARRAÇÃO é o roteiro
      // verbatim (C1) e acaba quando o texto acaba. A última cena fica com um
      // rabo mudo — e o fim é o pior lugar possível para silêncio, porque é o
      // momento do "follow" e a última memória do vídeo.
      //
      // O CONSERTO NEGOCIA ENTRE OS DOIS CONTRATOS: apara o rabo mudo da
      // ÚLTIMA cena narrada até o fim real da fala (+0.8s de respiro), mas
      // NUNCA deixa o total cair abaixo de 61s (o piso do TikTok Rewards com
      // margem). Se aparar tudo furaria o piso, apara só até o piso — melhor
      // 1-2s de música de fechamento do que perder a monetização do vídeo
      // inteiro. Cena 'host'/'dialogue' no final não é tocada: a fala DELA já
      // é o clipe.
      {
        const TIKTOK_FLOOR_S = duration >= 60 && duration < 90 ? Math.max(61, duration) : duration
        const last = hollywoodClips[hollywoodClips.length - 1]
        const lastIdx = hollywoodClips.length - 1
        const lastMeasured = measured.find((m) => m.sceneIdx === lastIdx)
        if (last && lastMeasured && (last.engine === 'support' || last.engine === 'cinematic')) {
          const totalNow = hollywoodClips.reduce((acc, c) => acc + secondsOf(c), 0)
          const speechEnd = Math.round((lastMeasured.dur + 0.8) * 10) / 10
          const tail = secondsOf(last) - speechEnd
          // ═══ KINEO-TAIL-GROW-2026-08-25 — O INVERSO DO APAGÃO: A GUILHOTINA ═══
          // Flagrado pelo fundador no 1º render Omni aprovado (Flight 19):
          // "falou 'Follow' e cortou". O caso espelho do KINEO-TAIL: a voz
          // real fala MAIS DEVAGAR que os 2.3 pal/s do plano, a narração da
          // última cena estoura o fim da cena, e o endCap (cena + 0.5s, logo
          // abaixo) guilhotina as últimas palavras — que são exatamente o
          // "follow", o convite mais valioso do vídeo. O gapfix só ENCOLHIA;
          // agora a ÚLTIMA cena narrada também CRESCE até cobrir a fala
          // medida (+0.8s de respiro), até a footage do clipe (15/09: o builder
          // usa loop:true — além da footage o clipe recomeçaria; a fala que
          // estoura por pouco é re-sintetizada no KINEO-FALA-CABE acima).
          if (tail < 0) {
            const grow = Math.round(-tail * 10) / 10
            last.seconds = Math.min(originalFootageSeconds[lastIdx], Math.round((secondsOf(last) + grow) * 10) / 10)
            console.log(`[compose] KINEO-TAIL-GROW: última cena cresceu ${grow.toFixed(1)}s para cobrir a fala medida (${lastMeasured.dur.toFixed(1)}s) — nenhuma palavra final guilhotinada`)
          }
          if (tail > 1) {
            // quanto dá pra aparar sem furar o piso
            const maxTrim = Math.max(0, totalNow - TIKTOK_FLOOR_S)
            const trim = Math.min(tail, maxTrim)
            if (trim > 0.5) {
              last.seconds = Math.round((secondsOf(last) - trim) * 10) / 10
              console.log(`[compose] KINEO-TAIL: última cena aparada em ${trim.toFixed(1)}s (rabo mudo era ${tail.toFixed(1)}s; total ${totalNow.toFixed(1)}s → ${(totalNow - trim).toFixed(1)}s, piso ${TIKTOK_FLOOR_S}s preservado)`)
            }
          }
        }
      }

      // Timeline FINAL (pos-ajuste) → offsets e endCaps das narracoes.
      // A slot capped by its engine cannot swallow the last word or overlap
      // another speaker. Do not submit a knowingly truncated narration.
      // ═══ KINEO-FALA-ATRAVESSA-O-CORTE-2026-09-25 (parte 2) — a fala que não coube atravessa o corte antes de qualquer recusa ═══
      // Sobre a timeline final (depois do FALA-CABE, do encolhe e do TAIL-GROW), cada narração que ainda passa do próprio
      // slot ganha janela: (J-cut) começa na cauda MUDA da cena anterior — só se a anterior é narrada por TTS, não avançou
      // sobre esta, e sobra respiro; (L-cut) o resto avança sobre a cabeça da cena seguinte, e a narração dela começa depois,
      // com o mesmo respiro — só se a seguinte é narrada por TTS e tem folga. Diálogo/host (voz nativa) nunca cede nem
      // recebe. O que ainda não couber é a recusa honesta de sempre, agora com evento e cena nomeada. Nenhuma palavra
      // cortada, nenhum clipe repetido (o slot da imagem não muda; só a voz atravessa o corte, como em qualquer documentário).
      {
        const starts: number[] = []
        let cursor = 0
        hollywoodClips.forEach((c) => {
          starts.push(cursor)
          cursor = Math.round((cursor + secondsOf(c)) * 1000) / 1000
        })
        const r3 = (v: number) => Math.round(v * 1000) / 1000
        // quanto ainda dá para tomar de um vão mudo `livre` (do qual `jaTomado` já foi usado) guardando `respiro`.
        // (Polo com a voz real: 6 cenas 0,1-0,3 s acima do clipe em cascata — com o respiro fixo em 0,4 s a travessia
        // parava a 0,03 s do fim e recusava um filme de 12 clipes pagos por três centésimos de segundo)
        const tomar = (falta: number, livre: number, jaTomado: number, respiro: number) => Math.min(falta, Math.max(0, r3(livre - jaTomado - respiro)))
        const porCena = new Map(measured.map((m) => [m.sceneIdx, m] as const))
        const atraso = new Map<number, number>() // início adiado porque a fala anterior avançou (L-cut)
        for (const m of [...measured].sort((a, b) => a.sceneIdx - b.sceneIdx)) {
          const i = m.sceneIdx
          const c = hollywoodClips[i]
          if (!c) continue
          const slot = secondsOf(c)
          const adiado = atraso.get(i) ?? 0
          let falta = r3(m.dur - (slot - adiado))
          let antecipa = 0
          let avanca = 0
          const narradaTts = c.engine === 'support' || c.engine === 'cinematic'
          const prev = hollywoodClips[i - 1]
          const ant = porCena.get(i - 1)
          const next = hollywoodClips[i + 1]
          const prox = porCena.get(i + 1)
          // a cauda muda da anterior (só se ela é narrada por TTS e não avançou sobre esta) e a cabeça livre da seguinte
          const vaoAnterior = adiado === 0 && prev && ant && (prev.engine === 'support' || prev.engine === 'cinematic') ? r3(secondsOf(prev) - (atraso.get(i - 1) ?? 0) - ant.dur) : null
          const vaoSeguinte = next && prox && (next.engine === 'support' || next.engine === 'cinematic') ? r3(secondsOf(next) - prox.dur) : null
          // a cena seguinte, quando adiada, precisa guardar respiro ANTES e DEPOIS da narração dela (revisão adversarial de
          // 25/09: o L-cut entregava a cabeça inteira e a narração adiada terminava colada na próxima voz — ou no último frame
          // do filme, onde ficam pelo menos 0,2 s antes do fim; a música cobre o resto do fade)
          if (falta > 0.01 && narradaTts) {
            // duas passadas: primeiro guardando o respiro cheio dos dois lados; o mínimo só se ainda faltar
            for (const respiro of [RESPIRO_TRAVESSIA_S, RESPIRO_MINIMO_S]) {
              if (falta <= 0.01) break
              if (vaoAnterior !== null) { const mais = tomar(falta, vaoAnterior, antecipa, respiro); antecipa = r3(antecipa + mais); falta = r3(falta - mais) }
              if (falta > 0.01 && vaoSeguinte !== null) { const mais = tomar(falta, vaoSeguinte, avanca, respiro + respiro); avanca = r3(avanca + mais); falta = r3(falta - mais) }
            }
            // a narração adiada começa depois do avanço + respiro (cheio se der, nunca menos que o mínimo) e ainda guarda o respiro DEPOIS dela
            if (avanca > 0 && vaoSeguinte !== null) atraso.set(i + 1, r3(avanca + Math.min(RESPIRO_TRAVESSIA_S, Math.max(RESPIRO_MINIMO_S, vaoSeguinte - avanca - RESPIRO_MINIMO_S))))
            if (falta > 0.01) {
              // capacidade = o que a travessia tomou + o que as vizinhas ainda cedem com o respiro mínimo (a parte 3 decide com isto)
              recusaTravessia ??= { sceneIdx: i, sobra: falta, slot, dur: m.dur, adiado, capacidade: r3(antecipa + avanca + (vaoAnterior !== null ? Math.max(0, vaoAnterior - antecipa - RESPIRO_MINIMO_S) : 0) + (vaoSeguinte !== null ? Math.max(0, vaoSeguinte - avanca - 2 * RESPIRO_MINIMO_S) : 0)) }
            } else {
              console.log(`[compose] KINEO-FALA-ATRAVESSA-O-CORTE: cena ${i + 1} fala ${m.dur.toFixed(1)}s > ${r3(slot - adiado).toFixed(1)}s disponíveis → começa ${antecipa.toFixed(1)}s antes (cauda muda da cena ${i}) e avança ${avanca.toFixed(1)}s sobre a cena ${i + 2}${avanca > 0 ? ` (narração dela adiada ${(atraso.get(i + 1) ?? 0).toFixed(1)}s)` : ''}; nenhuma palavra cortada, nenhum clipe repetido`)
            }
          } else if (falta > 0.01) {
            recusaTravessia ??= { sceneIdx: i, sobra: falta, slot, dur: m.dur, adiado, capacidade: 0 }
          }
          // respiro antes da PRÓXIMA voz — narração TTS (adiada ou não) ou fala nativa de diálogo/host, que começa no
          // primeiro frame do clipe dela: se esta fala termina a menos do respiro mínimo da próxima e a cauda muda da anterior
          // deixa, recua mais um pouco (J-cut). Vale para toda cena narrada por TTS, inclusive a que só foi acelerada a ×1,10
          // e ficou a 0,1 s do corte (revisão adversarial de 25/09). Sem cauda disponível, fica como o compose sempre deixou.
          if (falta <= 0.01 && narradaTts && next) {
            const fim = r3(starts[i] + adiado - antecipa + m.dur)
            const proximoInicio = r3(starts[i + 1] + (atraso.get(i + 1) ?? 0))
            let faltaRespiro = r3(RESPIRO_MINIMO_S - (proximoInicio - fim))
            if (faltaRespiro > 0.01 && vaoAnterior !== null) { const recuo = tomar(faltaRespiro, vaoAnterior, antecipa, RESPIRO_MINIMO_S); antecipa = r3(antecipa + recuo); faltaRespiro = r3(faltaRespiro - recuo) }
            // sem cauda atrás, a narração seguinte (TTS) espera o que falta — desde que guarde o próprio respiro depois dela
            if (faltaRespiro > 0.01 && vaoSeguinte !== null && avanca === 0) { const espera = Math.min(faltaRespiro, Math.max(0, r3(vaoSeguinte - RESPIRO_MINIMO_S))); if (espera > 0.01) atraso.set(i + 1, r3((atraso.get(i + 1) ?? 0) + espera)) }
          }
          const time = r3(starts[i] + adiado - antecipa)
          janelas.set(i, { time, endCap: r3(starts[i] + slot + avanca + (avanca > 0 ? 0.05 : 0)), antecipa, avanca })
        }
      }
      if (!recusaTravessia) break
      // parte 3: a cena recusada passou do teto e ainda não acelerou? Se a fala a ×1,10 couber no vão medido, re-sintetiza e refaz
      {
        const rt = recusaTravessia
        const m = measured.find((x) => x.sceneIdx === rt.sceneIdx)
        const ck = hollywoodClips[rt.sceneIdx]
        const footage = originalFootageSeconds[rt.sceneIdx] ?? 0
        if (!m || !ck || (ck.engine !== 'support' && ck.engine !== 'cinematic') || !hollywoodPinnedVoice || aceleradasNaTravessia.has(rt.sceneIdx) || !(footage > 0)) break
        const fator = Math.round(((m.dur + FALA_CABE_RESPIRO_S) / footage) * 1000) / 1000
        if (fator <= FALA_CABE_MAX_FATOR) break // dentro do teto já passou pelo FALA-CABE; acelerar de novo não é natural
        const sobra = Math.round((m.dur / FALA_CABE_MAX_FATOR - (rt.slot - rt.adiado)) * 1000) / 1000
        if (sobra > rt.capacidade + 0.01) {
          console.warn(`[compose] KINEO-FALA-ATRAVESSA-O-CORTE: cena ${rt.sceneIdx + 1} fala ${m.dur.toFixed(1)}s (×${fator} > ${FALA_CABE_MAX_FATOR}) — mesmo a ×${FALA_CABE_MAX_FATOR} sobrariam ${sobra}s e as vizinhas só cedem ${rt.capacidade}s: recusa honesta`)
          break
        }
        aceleradasNaTravessia.add(rt.sceneIdx)
        console.log(`[compose] KINEO-FALA-ATRAVESSA-O-CORTE: cena ${rt.sceneIdx + 1} fala ${m.dur.toFixed(1)}s (×${fator}) — a travessia recusou por ${rt.sobra}s; acelera até ×${FALA_CABE_MAX_FATOR} (o resto, ${Math.max(0, sobra).toFixed(2)}s, cabe nos ${rt.capacidade}s das vizinhas) e refaz a montagem (rodada ${rodada + 1})`)
        if (!(await resintetizar(m, FALA_CABE_MAX_FATOR, footage))) break
      }
      }
      if (recusaTravessia) {
        const rt = recusaTravessia
        // KINEO-RECUSA-COM-NOME-2026-09-25: esta recusa não deixava linha no banco (30 dias: zero eventos com o reason;
        // a tela sintetizava `unreported_stage_failure`). Agora o motivo, a cena e o estouro ficam registrados.
        await logComposeRefusal('scene_speech_exceeds_footage', authenticatedUserId, {
          generation_id: generationId, quality, scene: rt.sceneIdx + 1, scene_seconds: rt.slot, speech_seconds: Math.round(rt.dur * 100) / 100, overflow_seconds: rt.sobra, scenes: hollywoodClips.length,
        })
        return rejectBeforeProviderSubmission(NextResponse.json({
          error: `Scene ${rt.sceneIdx + 1}'s narration runs ${rt.sobra.toFixed(2)}s longer than its generated clip and the neighbouring scenes have no room to absorb it. Your clips are kept; no final render was submitted. Contact support to recover the complete narration.`,
          qualityCheckFailed: true, reason: 'scene_speech_exceeds_footage', retryable: false, generationId,
        }, { status: 422 }))
      }
      const narrationBlocks: HollywoodNarrationBlock[] = []
      {
        const starts: number[] = []
        let cursor = 0
        hollywoodClips.forEach((c) => {
          starts.push(cursor)
          cursor = Math.round((cursor + secondsOf(c)) * 1000) / 1000
        })
        for (const m of measured) {
          const c = hollywoodClips[m.sceneIdx]
          if (!c) continue
          const janela = janelas.get(m.sceneIdx)
          const time = janela?.time ?? starts[m.sceneIdx]
          const block: HollywoodNarrationBlock = {
            time,
            endCap: janela?.endCap ?? Math.round((time + secondsOf(c)) * 1000) / 1000,
            url: m.url,
            audioDuration: m.dur,
            text: m.text,
            words: restaurarNumerosNaLegenda(m.words, m.text, language), // KINEO-NUMEROS-FALADOS-0311 — "nineteen eighty-three" do Whisper volta a "1983" na legenda (tempo medido)
          }
          if (duration === 15) block.words = captionWordsForNarrated15(block.words, block.text, block.audioDuration)
          narrationBlocks.push(block)
        }
      }
      console.log(
        `[compose] hollywood: ${hollywoodClips.length} scenes (${hollywoodClips.map((c) => c.engine[0]).join('')}), ${narrationBlocks.length}/${pendingScenes.length} per-scene narration mp3(s), gapfix ativo`,
      )

      // Watermark / end card: hollywood users are paying Studio users, so only
      // the FORCE list (Joseph's self-promo accounts) applies — same behavior
      // as the other premium fal engines.
      const forced = FORCE_WATERMARK_EMAILS.has((emailDaConta ?? '').toLowerCase())


      // Emotion before theme; same immutable narration and author directives
      // as classic/unlock. No music failures may interrupt the delivered voice.
      let hollywoodMusicUrl: string | null = null
      tempo.inicio('musica') // KINEO-FILME-RAPIDO-1710 · tempo
      try {
        hollywoodMusicUrl = await selectMusicForScript({
          allowGeneration: !paidKling4EngineUsed,
          script: voiceoverScript,
          rawScript: `${rawVoiceover}\n${String(body.topic ?? '')}`,
          vertical,
          seed: voiceoverScript,
          escolhaDoClique: audioDoClique.escolhaDoClique,
          listarFaixas: pasta => composeAdmin.storage.from('music').list(pasta),
          lyriaPronta: audioDoClique.musica, // KINEO-FILME-RAPIDO-1710 — a trilha pedida no clique, só com o MESMO prompt
        })
      } catch {
        console.warn('[compose] hollywood music unavailable; preserving narration')
      }
      tempo.fim('musica') // KINEO-FILME-RAPIDO-1710 · tempo

      let hollywoodSource: Record<string, unknown>
      try {
        setActiveCaptionFont(language) // KINEO-IDIOMAS-15
        hollywoodSource = buildHollywoodCreatomateSource({
          captionLanguage: language,
          clips: hollywoodClips,
          requestedDuration: duration,
          narrationBlocks,
          watermark: forced,
          endCard: forced,
          musicUrl: hollywoodMusicUrl,
          aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
        // KINEO-H3-AUDIO-2026-08-20 — ver o comentário no builder.
        muteClipAudio: Boolean(paidKling4EngineUsed) || quality === 'cinematic_h3' || quality === 'cinematic_h3max' /* KINEO-H3MAX-2026-10-13 */ || quality === 'cinematic_omni' || quality === 'cinematic_s25', // Paid Kling4 uses the approved narrator, like the trial; never mix provider speech underneath.
        })
      } catch (err) {
        if (err instanceof CinematicTimelineError) {
          return rejectBeforeProviderSubmission(NextResponse.json({
            error: 'The scene timeline is shorter than the duration you selected. Your existing clips were kept; no final render was submitted. Contact support to recover this generation.',
            qualityCheckFailed: true, reason: 'cinematic_timeline_too_short', retryable: false, generationId,
          }, { status: 422 }))
        }
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[compose] hollywood source build failed:', msg)
        return rejectBeforeProviderSubmission(
          NextResponse.json({ error: `Could not assemble the render: ${msg}` }, { status: 500 }),
        )
      }
      // [TRAVA 8.2 — "vamos fazer isso rápido agora", fundador 01/10] KINEO-LOGO-DA-MARCA-2026-10-01 — o logo da empresa da conta entra depois de montado (como o "sem legenda" do Ads); lib/compose não muda; busca que falha = filme sem logo.
      const pontoHollywood = hollywoodMusicUrl && audioDoClique.comEscolha && medirTrilha3112(hollywoodMusicUrl) && musicaNoPontoLigada2712(contaDaCasaExata(user.email))
        ? medirPonto2712(hollywoodMusicUrl, Number(hollywoodSource.duration) + 3) : null
      withBrandLogo(hollywoodSource, await findBrandLogoUrl(authenticatedUserId, composeAdmin)) // KINEO-LOGO-DA-MARCA-2026-10-01
      // KINEO-GANCHO-1Q-2026-10-03 (pedido da sessão CEO em nome do fundador, 03/10) — a 1ª frase da narração escrita no topo de 0 a 2,5 s (o público do TikTok sai em 0:02); só contas internas enquanto GANCHO_1Q_PUBLIC=false; entra depois de montado e depois do logo (a posição é medida contra ele); lib/compose não muda.
      { const g = withHookFirstFrame(hollywoodSource, { interna: isInternalEmail(user.email), narration: hookNarration(narrationBlocks, voiceoverScript), font: captionFontFor(language) }); if (g.applied) console.log(`[compose] KINEO-GANCHO-1Q-2026-10-03 hollywood: "${g.phrase}" y=${g.y}`) } // KINEO-GANCHO-1Q-2026-10-03
      if (semLegenda.tirarLegenda || semLegenda.tirarGancho) { const sl = tirarLegendaEGancho(hollywoodSource, { legenda: semLegenda.tirarLegenda, gancho: semLegenda.tirarGancho }); hollywoodSource = sl.source; console.log(`[compose] KINEO-SEM-LEGENDA-2026-10-06 hollywood (${semLegenda.motivo}): ${sl.legendas} legenda(s) e ${sl.gancho} gancho retirados`) } // KINEO-SEM-LEGENDA-2026-10-06

      // Submit once per authenticated generation. Retrying a provider POST
      // after an ambiguous response can create and charge two render jobs.
      // KINEO-DURACAO-FIX2-2026-08-21 — o caminho Hollywood/H3 também escala.
      const hollywoodCost = cinematicPrepaidCost ?? creditCostForDuration(quality, true, duration)
      const hollywoodClaim: SubmissionClaimResult = ownsSubmissionClaim
        ? { kind: 'acquired' }
        : await claimGenerationSubmission(hollywoodCost)
      if (hollywoodClaim.kind !== 'acquired') return hollywoodClaim.response
      if (pontoHollywood && hollywoodMusicUrl) hollywoodSource = entrarNaMusica2712(hollywoodSource, hollywoodMusicUrl, await pontoHollywood)
      if (linhas2812) hollywoodSource = anexarTelaDoFim2812(hollywoodSource, linhas2812, language)
      let hollywoodRenderId: string
      try {
        composeProviderAttempted = true
        tempo.inicio('envio_creatomate') // KINEO-FILME-RAPIDO-1710 · tempo
        if (audioDoClique.comEscolha) trilha3112 = reciboDaTrilha3112(hollywoodSource, audioDoClique.trilha)
        hollywoodRenderId = await submitCreatomateOnce(hollywoodSource, submissionKey, avisoMontagem())
        aceito2912 = Date.now()
        registrarTela2812()
        tempo.fim('envio_creatomate') // KINEO-FILME-RAPIDO-1710 · tempo
        void writeServerEvent({ name: COMPOSE_STAGE_TIMING_EVENT, userId: authenticatedUserId, path: '/api/compose', metadata: tempo.metadados({ generation_id: generationId, render_id: hollywoodRenderId, quality, family: 'hollywood', service: isServiceFinish, audio_do_clique: audioDoClique.relato }) }) // KINEO-FILME-RAPIDO-1710 · tempo
      } catch (err) {
        const hollywoodMsg = err instanceof Error ? err.message : String(err)
        console.error('[compose] hollywood Creatomate submit failed:', hollywoodMsg)
        // KINEO-CREATOMATE-BLACKOUT-2026-08-10 — mesmo instrumento do caminho
        // padrão. Este `catch` é o par do de baixo: achar um defeito num deles e
        // corrigir só um é a armadilha do "código copiado em N telas".
        {
          const providerStatus = err instanceof CreatomateSubmitError ? err.status : undefined
          const terminal = !(err instanceof CreatomateSubmitError && err.ambiguous && ownsSubmissionClaim)
          await logCreatomateRejection(authenticatedUserId, {
            provider: 'creatomate',
            provider_status: typeof providerStatus === 'number' ? providerStatus : null,
            http_status: terminal ? 502 : 409,
            ambiguous: err instanceof CreatomateSubmitError ? err.ambiguous : false,
            terminal,
            quality,
            error: hollywoodMsg.slice(0, 300),
          })
          await alertCreatomateDown({ context: `compose hollywood quality=${quality}`, status: providerStatus, message: hollywoodMsg })
        }
        if (err instanceof CreatomateSubmitError && err.ambiguous && ownsSubmissionClaim) {
          return NextResponse.json(
            { error: 'Render submission is still being verified.', pending: true, retry_after_ms: 3000 },
            { status: 409 },
          )
        }
        // KINEO-COMPOSE-REJECT-NOREFUND-2026-08-10 — gêmeo do caminho padrão.
        // Só no ramo TERMINAL: acima, o ramo ambíguo já retornou 409. Release
        // ANTES do estorno — a nota de ORDEM está no gêmeo e vale igual aqui.
        await releaseGenerationClaim()
        const hollywoodRefunded = await refundCinematicBirthOnProviderRejection({
          db: composeAdmin,
          secret: serviceRoleKey,
          userId: authenticatedUserId,
          claim: cinematicBirthClaim,
          context: 'compose_hollywood',
          composeQuality: quality,
        })
        return NextResponse.json({
          error: RENDER_REJECTED_MESSAGE +
            (hollywoodRefunded > 0 ? ` Your ${hollywoodRefunded} credits were automatically refunded.` : ''),
        }, { status: 502 })
      }

      // Same best-effort broll_metrics link as the standard path.
      if (generationId) {
        try {
          const metricsClient = composeAdmin
          let linkQuery = metricsClient
            .from('broll_metrics')
            .update({ render_id: hollywoodRenderId, vertical: vertical ?? null, submitted_at: new Date().toISOString() })
            .eq('generation_id', generationId)
            .eq('user_id', user.id)
          const { error: linkError } = await linkQuery
          if (linkError) console.warn('[broll_metrics] hollywood link failed:', linkError.message)
        } catch (linkError) {
          console.warn('[broll_metrics] hollywood link threw:', linkError instanceof Error ? linkError.message : String(linkError))
        }
      }

      // KINEO-CREDIT-INTENT-2026-07-11 — pin the engine + intended cost to this
      // render_id BEFORE the client can poll status. Hollywood = 150 credits,
      // charged on SUCCESS in /api/compose/status from THIS record (never the
      // client ?quality param). Best-effort (never throws), loud on failure.
      const hollywoodIntentStored = await recordRenderIntent({
        renderId: hollywoodRenderId,
        userId: user.id,
        quality,
        cost: hollywoodCost,
      })
      // Publish the accepted render only after its server-side billing intent
      // exists, so a cross-instance replay cannot race ahead of that record.
      const hollywoodClaimStored = await completeGenerationClaim(hollywoodRenderId, hollywoodCost)
      await registrarVersaoDaCasa({ userId: authenticatedUserId, generationId, renderId: hollywoodRenderId, quality, decisao: semLegenda, source: hollywoodSource }) // KINEO-SEM-LEGENDA-2026-10-06 — conta interna: versão gerada + RenderScript da versão B; cliente: nada
      if (
        (!hollywoodIntentStored && !hollywoodClaimStored) ||
        (cinematicUpstreamDebited && !hollywoodClaimStored)
      ) {
        return NextResponse.json(
          { error: 'Your render was accepted and is being recovered safely.', pending: true, retry_after_ms: 5000 },
          { status: 503 },
        )
      }

      return NextResponse.json({
        render_id: hollywoodRenderId,
        ...montagem2912(tempo.metadados(), inicioDaRota2212, aceito2912, audioDoClique.relato),
        quality,
        ...(paidKling4EngineUsed ? { engine_used: paidKling4EngineUsed, engine_label: paidKling4EngineUsed === 'kling4' ? 'Kling 4.0' : 'Seedance 1.5' } : {}),
        duration,
        voiceover_url: narrationBlocks[0]?.url ?? '',
        // KINEO-TRIAL-WATERMARK-2026-09-07 — o caminho hollywood marca APENAS
        // as contas do #434 (`forced`). O trial premium continua saindo limpo
        // DE PROPÓSITO nesta entrega: /api/compose/unlock só reconstrói pelo
        // builder clássico, e prometer "limpo" para um Kling 3 devolveria
        // outro filme. Dívida registrada no PEDIDOS; o campo já diz a verdade.
        watermark: forced,
      })
    }
    // ── end KINEO-HOLLYWOOD-2026-07-09 ──────────────────────────────────────

    // KINEO-TRIAL-WATERMARK-2026-09-07 — a decisão de marca d'água mora AQUI,
    // uma única vez, lida pelo builder logo abaixo E pela resposta lá no fim.
    // `FORCE_WATERMARK_EMAILS` (#434) segue como último termo: as contas de
    // autopromoção do fundador sempre saem marcadas.
    watermarkApplied =
      isFreePlanFast ||
      isTrialRender ||
      isFreePlanCinematic ||
      FORCE_WATERMARK_EMAILS.has((emailDaConta ?? '').toLowerCase())
    let source: Record<string, unknown>

    // Only the owner of the accepted submission can start this one extra check.
    // Overlap it with narration and submission. A late verdict is never usable.
    const previewClip = quality === 'cinematic_ai' && !isServiceFinish && !avatarMode &&
      firstLookEnabled(contaDaCasaExata(user.email)) && req.headers.get('x-kineo-first-look') === '1' &&
      cinematicBirthClaim?.userId === authenticatedUserId && cinematicBirthClaim.response?.duration === 15 &&
      cinematicBirthClaim.falRequestIds.length === 1 && clipUrls.length === 1 &&
      cinematicBirthClaim.authorizedCompletedUrls[0] === clipUrls[0] &&
      !falaPedida2611 && !faladoPrevisto2611 && !desenhoDoClaim(cinematicBirthClaim.response) &&
      !claimEhMultiBloco0912(cinematicBirthClaim.response) && !linhas2812 && process.env.OPENAI_API_KEY
        ? clipUrls[0] : null
    const early = previewClip && req.headers.get('x-kineo-wait') === 'early' && sendPreview &&
      (await import('@/lib/espera3112')).esperaAtiva3112(contaDaCasaExata(user.email))
    let approved: { veredito: string; ms: number; usd: number } | null = null
    if (early && previewClip && sendPreview) {
      const seconds = kling4TrialClipSecondsFromClaim(cinematicBirthClaim?.response)
      const { earlyCheck3112 } = await import('@/lib/preview3112')
      const { renderOutputSpecFor } = await import('@/lib/renderProfile')
      const { aspectSpec } = await import('@/lib/aspect')
      earlyCheck3112(async remaining => {
        const { conferirNudezDoVideo, extrairQuadrosParaNudez, lerQuadroNoModerador } = await import('@/lib/safety/videoNudity')
        return conferirNudezDoVideo(previewClip, seconds, {
          extrair: (url, length) => remaining() ? extrairQuadrosParaNudez(url, length, { timeoutMs: remaining() }) : Promise.resolve(null),
          ler: (url, timeout) => remaining() ? lerQuadroNoModerador(url, Math.min(remaining(), timeout ?? 8000))
            : Promise.resolve({ sexual: null, flagged: null }),
        })
      }, ({ veredito, ms, usd }) => {
        approved = { veredito, ms, usd }
        sendPreview(previewClip, watermarkApplied, renderOutputSpecFor(aspectRequested).width, aspectSpec(aspectRequested).watermarkY)
      })
    }
    const previewCheck = previewClip && !early ? (async () => {
      const started = Date.now()
      const seconds = kling4TrialClipSecondsFromClaim(cinematicBirthClaim?.response)
      let timer: ReturnType<typeof setTimeout> | undefined
      try {
        const check = import('@/lib/safety/videoNudity').then(({ conferirNudezDoVideo, extrairQuadrosParaNudez }) =>
          conferirNudezDoVideo(previewClip, seconds, {
            extrair: (url, length) => extrairQuadrosParaNudez(url, length, { timeoutMs: CHECK_LIMIT_MS }),
          }))
        const result = await Promise.race([check, new Promise<null>(resolve => {
          timer = setTimeout(() => resolve(null), CHECK_LIMIT_MS)
        })])
        if (!result || Date.now() - started > CHECK_LIMIT_MS) return null
        const { veredito, ms, usd } = result
        return { veredito, ms, usd }
      } catch { return null } finally { clearTimeout(timer) }
    })() : null

    // Só o dono desta montagem. A prévia e a capa nunca recebem a faixa.
    const clipe0101 = typeof clipeComSom0101 === 'function' && ownsSubmissionClaim && generationId &&
      quality === 'cinematic_ai' && !avatarMode && !faladoPrevisto2611 && !falaPedida2611 &&
      cinematicBirthClaim?.userId === authenticatedUserId
      ? clipeComSom0101(cinematicBirthClaim, clipUrls) : null
    const som0101 = clipe0101 && generationId ? iniciarSom0101({
      principal: (typeof semVoz0101 !== 'undefined' && semVoz0101), clipe: clipe0101, userId: authenticatedUserId, generationId,
      contar: contarPalavrasDoClipe0101, guardar: guardarFalaNivelada2612,
    }) : null

    // Step 1 — Scale the voiceover script to the right word count.
    // Push #235 — verbatim mode (explicit speed) skips scaling entirely: the
    // user wrote the exact narration, so rewriting it to a word-count target
    // would defeat the purpose. The video length then tracks the user's script
    // spoken at their chosen speed.
    // feature/ai-avatar — avatar mode also skips scaling: the script passed in
    // is EXACTLY what the already-rendered mp3 narrates (captions derive from it).
    // ═══ KINEO-VERBATIM-NAO-REESCREVE-2026-09-12 — decisão do fundador (12/09):
    // "Use my script as is" é literal. O vigia de 11/09 mediu que o corpo do
    // texto do cliente era REESCRITO aqui quando ficava fora de ±15% de 3,1
    // pal/s × s (c636e7a0: conto em PT-BR, 143 palavras para 60 s); o pente
    // fino de $0 de 12/09 reproduziu com o mesmo roteiro nos 4 clássicos. O
    // caminho cinematic grava `verbatim` na resposta assinada do claim — é
    // ela que manda, não o `speed` opcional que o cliente encaminha.
    // ═══ KINEO-RITMO-POR-VOZ-2026-09-15 — a régua clássica anda no passo da persona que VAI falar ═══
    // Seedance d6e8e8b3 (15/09): 198 palavras "para 60 s" pela régua de 3,1 pal/s; a persona
    // dark-mystery (onyx 0,92) fala ~2,3 pal/s → 86 s entregues. Kling 8bf45931: 193 → 81,9 s.
    // A persona é resolvida como o generateTTS resolve; onyx medido em 2,5 pal/s a 1,0
    // (lib/speechRate). Escalador, previsão e corretivo passam a usar esta régua no clássico;
    // o hollywood (voz por cena, régua 2,3) não muda aqui.
    let multiBlocoNaMontagem0912 = false // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — a régua em blocos valeu nesta montagem (o alvo e o teto abaixo)
    const composeRate = (() => {
      const family = speechFamilyForQuality(quality)
      try {
        const p = selectPersonaForScript(voiceoverScript, vertical, narrationTier, language, generoDoNarrador) // KINEO-FILTROS-2-3-0112 (c)
        const r = speechRateFor({ family, speed: explicitSpeed, language, voice: p.voice, personaSpeed: p.defaultSpeed })
        // KINEO-REGUA-MULTIBLOCO-0912 [CEO 09/12] — o filme despachado em blocos ao Gemini fala a ~2,8 pal/s (medido): o escalador mira essa régua
        // (a mesma da rota) e deixa de cortar a narração da IA para 2,3 × segundos. Chave 'off' ou outro caminho = null, a régua de sempre.
        const multiBloco0912 = reguaDoMultiBloco0912({ ehMultiBloco: claimEhMultiBloco0912(cinematicBirthClaim?.response), family, personaSpeed: p.defaultSpeed, speed: explicitSpeed, language })
        if (multiBloco0912 != null) console.log(`[compose] KINEO-REGUA-MULTIBLOCO-0912: Gemini em blocos → régua ${r.wordsPerSecond} → ${multiBloco0912} pal/s`)
        multiBlocoNaMontagem0912 = multiBloco0912 != null // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912
        return { ...r, ...(multiBloco0912 != null ? { wordsPerSecond: multiBloco0912 } : {}), personaSpeed: p.defaultSpeed }
      } catch { return { ...speechRateFor({ family, speed: explicitSpeed, language }), personaSpeed: 1 } }
    })()
    // KINEO-ORDEM-DO-FIM-2612 — o filme é em blocos? Quem diz é o registro assinado, em qualquer língua; multiBlocoNaMontagem0912 só diz que a régua de PALAVRAS (inglês) valeu.
    const tomada0101 = cinematicBirthClaim?.response?.tomada_longa_0101 as { corte: number; chaveVoz: string } | undefined
    const corte0101 = tomada0101?.corte
    const casa2612 = contaDaCasaExata(user.email) || cinematicBirthClaim?.response?.casa_2612 === true // KINEO-FIM-CASA-2612 — a conta exata da casa, ou o filme assinado como dela (o servidor termina sem e-mail)
    const emBlocos2612 = vale2612(ORDEM_DO_FIM_2612, casa2612) && composeRate.family === 'classic' && claimEhMultiBloco0912(cinematicBirthClaim?.response)
    const pronta2912 = narracaoAtiva2912(casa2612) && cinematicBirthClaim?.response?.narracao_pronta_2912 === true
    // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [CEO 09/12] — em blocos o alvo é (imagem útil − 1,2 s) × régua e o teto (imagem útil − 0,5 s) × régua, com os
    // blocos do claim assinado (a mesma conta da rota): segundos × régua passava da imagem e a montagem cortava o fim da narração.
    const blocosDoClaim0912 = (() => { const b = (cinematicBirthClaim?.response?.omni_multibloco_0612 as { blocos_segundos?: unknown } | undefined)?.blocos_segundos; return Array.isArray(b) && b.every((x) => typeof x === 'number') ? (b as number[]) : null })()
    const alvoMultiBloco0912 = multiBlocoNaMontagem0912 ? palavrasAlvoDoMultiBloco0912({ segundos: duration, blocos: blocosDoClaim0912, palavrasPorSegundo: composeRate.wordsPerSecond }) : null
    const tetoMultiBloco0912 = multiBlocoNaMontagem0912 ? maxPalavrasDoMultiBloco0912({ segundos: duration, blocos: blocosDoClaim0912, palavrasPorSegundo: composeRate.wordsPerSecond }) : null
    if (alvoMultiBloco0912 != null) console.log(`[compose] KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: em blocos → alvo ${alvoMultiBloco0912} palavras, teto ${tetoMultiBloco0912}`)
    const composeTargetWords = alvoMultiBloco0912 ?? (composeRate.family === 'classic' ? Math.round(Math.max(5, Math.min(120, Math.round(duration))) * composeRate.wordsPerSecond) : targetWordCount(duration))
    if (composeRate.family === 'classic' && composeTargetWords !== targetWordCount(duration)) console.log(`[compose] KINEO-RITMO-POR-VOZ: régua ${composeRate.wordsPerSecond} pal/s para esta voz → alvo ${composeTargetWords} palavras em ${duration}s (era ${targetWordCount(duration)})`)
    const claimVerbatim = cinematicBirthClaim?.response?.verbatim === true
    let scaledScript: string
    if (avatarMode || hasUserVoice) {      scaledScript = voiceoverScript
      console.log(`[compose] ${avatarMode ? 'avatar mode' : 'user voiceover'} — narration audio already exists, skipping scaling`)
    } else if (typeof semVoz0101 !== 'undefined' && semVoz0101) {
      scaledScript = voiceoverScript
    } else if (explicitSpeed != null || claimVerbatim) {
      scaledScript = voiceoverScript
      console.log(
        `[compose] verbatim narration (speed=${explicitSpeed ?? 'default'}, claim_verbatim=${claimVerbatim}) — skipping word-count scaling`,
      )
    } else {
      const casaCorteFrase1012 = contaDaCasaExata(user.email) || (!comoCliente3112 && isServiceFinish ? await (async () => {
        try {
          const { data, error } = await composeAdmin.auth.admin.getUserById(authenticatedUserId)
          return !error && contaDaCasaExata(data?.user?.email)
        } catch { return false }
      })() : false) // KINEO-CORTE-FRASE-VOZ-1012
      try {
        if (casaCorteFrase1012) {
          scaledScript = await scaleVoiceoverScript(voiceoverScript, composeTargetWords, { ...(tetoMultiBloco0912 != null ? { teto: tetoMultiBloco0912 } : {}), contaDaCasa: true }) // KINEO-CORTE-FRASE-VOZ-1012
        } else {
          scaledScript = tetoMultiBloco0912 != null ? await scaleVoiceoverScript(voiceoverScript, composeTargetWords, { teto: tetoMultiBloco0912 }) /* KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 */ : await scaleVoiceoverScript(voiceoverScript, composeTargetWords) // KINEO-RITMO-POR-VOZ-2026-09-15
        }
        if (!scaledScript) scaledScript = voiceoverScript
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[compose] script scaling failed:', msg)
        // Non-fatal — fall back to the raw script.
        scaledScript = voiceoverScript
      }
      // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [revisor 09/12, defeito 3 (a)] — no filme em blocos o teto é conferido DEPOIS do escalador: o GPT devolve
      // "about N" ±10 % e, se o escalador falhou, voltou o texto cru. Acima do teto, o escalador roda uma vez mais com o alvo reduzido pelo excesso.
      if (alvoMultiBloco0912 != null && tetoMultiBloco0912 != null) {
        const rede0912 = await garantirTetoNoEscalador0912({
          texto: scaledScript, alvo: alvoMultiBloco0912, teto: tetoMultiBloco0912,
          contar: (t) => narrationWordCount(t, language),
          escalar: (t, alvo, teto) => scaleVoiceoverScript(t, alvo, { teto }),
          ...(casaCorteFrase1012 ? { escalar: (t: string, alvo: number, teto: number) => scaleVoiceoverScript(t, alvo, { teto, contaDaCasa: true }) } : {}),
        })
        if (rede0912.chamou) {
          console.log(`[compose] KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: escalador entregou ${rede0912.antes} palavras (teto ${tetoMultiBloco0912}) → 2ª passada ${rede0912.depois}${rede0912.erro ? ` (erro: ${rede0912.erro})` : ''}`)
          scaledScript = rede0912.texto
          void writeServerEvent({ name: 'multibloco_escalador_acima_do_teto', userId: authenticatedUserId, path: '/api/compose', metadata: { version: 'regua_multibloco_calibrada_0912', antes: rede0912.antes, depois: rede0912.depois, alvo: alvoMultiBloco0912, teto: tetoMultiBloco0912, erro: rede0912.erro } }).catch(() => false)
        }
      }
    }

    // KINEO-VOZ-PISO-PERSONA-1112 [VOLTA do kineo 3d 18:07, FILA-DO-GPT 3317; CEO 19:06] — o piso efetivo do corretivo e da voz lenta usa a persona
    // que o generateTTS aplica ao texto que ele RECEBE (scaledScript), e não a da régua (composeRate, sobre voiceoverScript, antes do escalador).
    const personaDaTts1112 = velocidadeDaPersonaNaTts1112(scaledScript, vertical, narrationTier, language, generoDoNarrador)

    // Step 2 — Generate TTS.
    // feature/ai-avatar — SKIPPED in avatar mode: the narration mp3 already
    // exists (made in /api/generate-avatar) and VEED lip-synced the talking
    // head to that exact file. Re-synthesizing here would produce different
    // timing and desync the lips. We re-download the mp3 only to measure its
    // duration + run Whisper for drift-free captions (both best-effort).
    let audioBuffer: Buffer | null = null
    // KINEO-OWN-VOICE — tracks whether the mp3 came from the user's CLONED
    // voice (the corrective re-synthesis pass must not overwrite it with the
    // default TTS voice).
    // Kineo-AudioCache-2026 — populated ONLY for the standard default-TTS path
    // (never avatar/user-voice/cloned). On a cache hit we skip TTS + Whisper +
    // upload entirely and reuse the stored mp3, Whisper words and duration.
    // Check the original transcription before spelling correction, never captions.
    // Only the internal narrated 15 s pilot. A background finish must prove
    // ownership against Auth, never against an email supplied by the caller.
    const ownPilotTts = !avatarMode && !hasUserVoice && !faladoPrevisto2611 && !(typeof semVoz0101 !== 'undefined' && semVoz0101)
    let verifiedServiceFounder = false
    const voicePilot = quality === 'cinematic_ai' && duration === 15 && ownPilotTts &&
      /^(pt|en|es)(?:-|$)/i.test(language) && contaDaCasaExata(user.email) &&
      (!isServiceFinish || await (async () => {
        try {
          const { data, error } = await composeAdmin.auth.admin.getUserById(authenticatedUserId)
          verifiedServiceFounder = !error && data?.user?.id === authenticatedUserId && isConfirmedFounder(data.user)
          return !error && contaDaCasaExata(data?.user?.email)
        } catch { return false }
      })())
    const pilotEvidence = (words: readonly WhisperWord[] | undefined) => ({
      quality, duration, ownTts: ownPilotTts, language, script: scaledScript, words,
    })
    const portuguesePilot = voicePilot && cinematicBirthClaim?.userId === authenticatedUserId &&
      canTryPortugueseVoice(pilotEvidence(undefined), isServiceFinish ? verifiedServiceFounder : isConfirmedFounder(user),
        desenhoDoClaim(cinematicBirthClaim.response)?.character, Date.now())
    const rejectVoiceForReuse = (words: readonly WhisperWord[] | undefined, seconds: number) =>
      portuguesePilot ? !verifiedPilotTake(pilotEvidence(words), seconds) :
        voicePilot && quarantineCachedNarration(pilotEvidence(words), true)
    // Never submit the same failed Portuguese take twice. An alternate recording
    // replaces the existing retry, whether the failure came from cache or fresh TTS.
    const recordReplacement = async () => {
      if (!portuguesePilot) return generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, narrationTier, language, generoDoNarrador, { novaTomada: true /* VOZ-GEMINI-2212 */ })
      const { synthesizeElevenVoice } = await import('@/lib/ttsFallback')
      return synthesizeElevenVoice(scaledScript, 'Aria', { userId: authenticatedUserId }, 'pt')
    }
    let discardedVoiceCache = false
    let voiceoverCacheKey: string | null = null
    let cachedVoiceover: CachedVoiceoverEntry | null = null
    if (avatarMode || hasUserVoice) {
      try {
        const audioRes = await fetch(externalVoiceUrl)
        if (audioRes.ok) {
          audioBuffer = Buffer.from(await audioRes.arrayBuffer())
          console.log(`[compose] ${avatarMode ? 'avatar' : 'user'} voiceover fetched for analysis: ${audioBuffer.length} bytes`)
        } else {
          console.warn(`[compose] external voiceover fetch HTTP ${audioRes.status} — proportional captions fallback`)
        }
      } catch (err) {
        console.warn('[compose] external voiceover fetch failed — proportional captions fallback:', err instanceof Error ? err.message : String(err))
      }
      // Level A hard requirement: a USER voiceover that can't be fetched must
      // fail loudly (there is no TTS to fall back to — the audio IS the video).
      if (hasUserVoice && (!audioBuffer || audioBuffer.length === 0)) {
        return rejectBeforeProviderSubmission(
          NextResponse.json({ error: 'Could not load your voiceover file. Please re-upload it.' }, { status: 502 }),
        )
      }
    } else if (!(typeof semVoz0101 !== 'undefined' && semVoz0101)) {
      console.log(
        `[compose] voiceover generation started: user=${user.id.slice(0, 8)} script_words=${scaledScript.split(/\s+/).filter(Boolean).length} duration=${duration}s language=${language}`,
      )
      // Only default narration reaches this branch. User audio is handled above.
      {
        try {
          const model = ttsModelForTier(narrationTier)
          const identity = resolveTtsVoiceIdentity(
            scaledScript,
            explicitSpeed ?? 1.0,
            vertical,
            narrationTier,
            language,
            model,
            generoDoNarrador, // KINEO-FILTROS-2-3-0112 (c)
          )
          // PUSH #94 — mix VOICEOVER_ENGINE_VERSION into the hashed identity so
          // the #93 splice fix invalidates pre-#93 entries. Only the value fed
          // to the hash is salted — `model` itself is untouched, so the real TTS
          // call and persona resolution are unaffected. Both the lookup and the
          // store below use this same key variable, so they stay in sync.
          voiceoverCacheKey = computeVoiceoverCacheKey({
            script: scaledScript,
            voice: identity.voice,
            speed: identity.speed,
            model: `${model}|engine=${VOICEOVER_ENGINE_VERSION}`,
          })
          if (typeof vozDaReserva2612 !== 'undefined' && vozDaReserva2612) { voiceoverCacheKey = chaveDaReserva2212(voiceoverCacheKey); prenderNaReserva2612() } // VOZ-INGLES-TEMPO-2612 — a guardada e toda regravação deste filme
          const justa2712 = typeof tempoDaVozJusta2712 === 'function' ? tempoDaVozJusta2712(cinematicBirthClaim?.response) : null // FALA-QUE-CABE-2712 — medido com as pausas apertadas: a mesma voz, na chave dela
          if (justa2712 !== null) { voiceoverCacheKey = chaveApertada2712(voiceoverCacheKey); prenderNoTempo2712(justa2712) }
          if (typeof tomada0101 !== 'undefined') voiceoverCacheKey = tomada0101.chaveVoz
          cachedVoiceover = await lookupCachedVoiceover(voiceoverCacheKey)
          if (!cachedVoiceover) cachedVoiceover = await audioDoClique.voz(voiceoverCacheKey) // KINEO-FILME-RAPIDO-1710 — a MESMA chave pode estar sendo feita agora pelo clique: espera um pouco por ela
          if (cachedVoiceover && rejectVoiceForReuse(cachedVoiceover.words, cachedVoiceover.audioDuration)) {
            discardedVoiceCache = true
            voiceoverCacheKey = null
            cachedVoiceover = null
          }
          if (cachedVoiceover && escritaDivergente(cachedVoiceover.words, scaledScript)) { console.warn('[compose] KINEO-META95-ESCRITA-2010: voz em cache com o Whisper em outra escrita (ex.: urdu sobre roteiro em hindi) — sintetiza de novo e regrava a chave'); cachedVoiceover = null } // KINEO-META95-ESCRITA-2010 — cache antigo não herda a escrita errada
          if (cachedVoiceover) {
            console.log('[compose] reusing cached voiceover — skipping TTS + Whisper')
          }
        } catch (cacheErr) {
          console.warn('[compose] audio cache preflight failed — synthesizing fresh:', cacheErr instanceof Error ? cacheErr.message : String(cacheErr))
          cachedVoiceover = null
        }
      }

      // KINEO-ESTORNO-NARRACAO-2026-10-13 — a recusa de narração só vai ao finalizador quando ele consegue AMARRAR o débito:
      // rejectCinematicQuality exige custo do claim do compose (reservado acima por creditCostForDuration) == custo do [KINEO-ESTORNO-NARRACAO-2026-10-13]
      // nascimento. Onde os dois diferem (resgate do cron com custo antigo, Estrela do filme com sobretaxa) o finalizador [KINEO-ESTORNO-NARRACAO-2026-10-13]
      // devolveria support_pending com o mutex RETIDO e a varredura de 100 min veria um compose 'ambíguo' para sempre — ali [KINEO-ESTORNO-NARRACAO-2026-10-13]
      // fica o 502 de sempre (mutex solto → varredura estorna), que é exatamente o comportamento de hoje. [KINEO-ESTORNO-NARRACAO-2026-10-13]
      const narracaoNoFinalizador = cinematicUpstreamDebited && cinematicBirthClaim?.creditCost === creditCostForDuration(quality, true, duration) // KINEO-ESTORNO-NARRACAO-2026-10-13
      tempo.inicio('voz') // KINEO-FILME-RAPIDO-1710 · tempo
      try {
        if (typeof tomada0101 !== 'undefined' && !cachedVoiceover) throw new Error('voz_medida_indisponivel')
        if (!cachedVoiceover && !(typeof faladoPrevisto2611 !== 'undefined' && faladoPrevisto2611)) { // KINEO-FALA-PARA-CLIENTE-2611 (4)
          if (discardedVoiceCache && portuguesePilot) audioBuffer = await recordReplacement()
          else audioBuffer = await generateTTS(scaledScript, explicitSpeed ?? 1.0, vertical, narrationTier, language, generoDoNarrador) // KINEO-FILTROS-2-3-0112 (c)
        }
        if (!cachedVoiceover) {
          console.log(
            `[compose] TTS response received: bytes=${audioBuffer?.length ?? 0} mime=audio/mpeg speed=${explicitSpeed ?? 1.0}`,
          )
        }
      } catch (err) {
        // Surface the FULL error object so OpenAI-side issues (rate limit,
        // quota, auth) are diagnosable without redeploying.
        console.error('[compose] TTS failed:', err instanceof Error
          ? JSON.stringify({ name: err.name, message: err.message, stack: err.stack?.split('\n').slice(0, 3).join(' | ') })
          : String(err))
        // KINEO-PLANO-B-OPENAI-2026-09-28 — OpenAI sem crédito/5xx/conexão: a voz sai pela fal em vez do 502.

        // KINEO-ESTORNO-NARRACAO-2026-10-13 — o filme cinematográfico JÁ foi debitado no nascimento (claim 'settled').
        // Sem o `code`, este 502 só soltava o mutex do compose: o débito ficava vivo, o cron de resgate repetia o [KINEO-ESTORNO-NARRACAO-2026-10-13]
        // mesmo erro 2×, desistia, e só a varredura de 100 min (refund-sweep, :30 de cada hora) devolvia — 1h45 depois [KINEO-ESTORNO-NARRACAO-2026-10-13]
        // no caso de 11/10, e nunca antes do fundador devolver à mão no de 13/10. Com o `code` o pedido entra pelo [KINEO-ESTORNO-NARRACAO-2026-10-13]
        // MESMO finalizador que a estrada hollywood já usa para voz indisponível (rejectCinematicQuality: estorno [KINEO-ESTORNO-NARRACAO-2026-10-13]
        // idempotente pelo RPC refund_render_credits, claim de nascimento 'released', mutex retido) — e o estorno [KINEO-ESTORNO-NARRACAO-2026-10-13]
        // devolve o filme grátis de região junto (regionFreeFilmExclusive conta débito cinematic-* NÃO estornado). [KINEO-ESTORNO-NARRACAO-2026-10-13]
        // Sem débito upstream (Kineo 1 / fast) a resposta segue a de sempre, byte a byte. [KINEO-ESTORNO-NARRACAO-2026-10-13]
        return rejectBeforeProviderSubmission(
          NextResponse.json(
            narracaoNoFinalizador // KINEO-ESTORNO-NARRACAO-2026-10-13
              ? { error: 'Voiceover generation failed. No film was assembled; see the credit details below. Your script is kept.', code: 'cinematic_voice_unavailable' } // KINEO-ESTORNO-NARRACAO-2026-10-13
              : // KINEO-ESTORNO-NARRACAO-2026-10-13
            { error: 'Voiceover generation failed. Please try again.' },
            { status: 502 },
          ),
        )
      }

      if (!cachedVoiceover && (!audioBuffer || audioBuffer.length === 0) && !(typeof faladoPrevisto2611 !== 'undefined' && faladoPrevisto2611)) { // KINEO-FALA-PARA-CLIENTE-2611 (4)
        console.error('[compose] TTS produced an empty buffer — refusing to upload.')
        return rejectBeforeProviderSubmission(
          NextResponse.json(
            narracaoNoFinalizador // KINEO-ESTORNO-NARRACAO-2026-10-13 — mesmo finalizador do bloco acima (débito upstream vivo e amarrável)
              ? { error: 'Voiceover generation returned no audio. No film was assembled; see the credit details below. Your script is kept.', code: 'cinematic_voice_unavailable' } // KINEO-ESTORNO-NARRACAO-2026-10-13
              : // KINEO-ESTORNO-NARRACAO-2026-10-13
            { error: 'Voiceover generation returned no audio. Please try again.' },
            { status: 502 },
          ),
        )
      }
    }

    // Push #158 — measure the REAL narration length so captions key to the
    // actual audio, not the requested duration (which assumed 2.5 wps).
    // Kineo-AudioCache-2026 — on a cache hit the duration was measured + stored
    // at synthesis time, so reuse it (no buffer to re-measure).
    // Uma única seleção por montagem, com o texto e o tema originais.
    const escolherMusica2912 = async () => {
      if (typeof semVoz0101 !== 'undefined' && semVoz0101 && typeof calado0101 !== 'undefined' && calado0101?.semMusica) return null
      let musicUrl: string | null = null
      tempo.inicio('musica') // KINEO-FILME-RAPIDO-1710 · tempo
      try {
        musicUrl = await selectMusicForScript({
          script: voiceoverScript,
          rawScript: `${rawVoiceover}\n${String(body.topic ?? '')}`,
          vertical,
          seed: voiceoverScript,
          // KINEO-ADS-ESTILO-2026-09-26 — clima escolhido no Studio Ads; musicDirection só aceita o vocabulário controlado.
          ...(typeof body.music_mood === 'string' ? { musicMood: body.music_mood.slice(0, 40) } : {}),
          escolhaDoClique: audioDoClique.escolhaDoClique,
          listarFaixas: pasta => composeAdmin.storage.from('music').list(pasta),
          lyriaPronta: audioDoClique.musica, // KINEO-FILME-RAPIDO-1710 — a trilha pedida no clique, só com o MESMO prompt
        })
      } catch {
        console.warn('[compose] music unavailable; preserving narration')
      }
      tempo.fim('musica') // KINEO-FILME-RAPIDO-1710 · tempo
      return musicUrl
    }
    const junto2912 = typeof velocidade2912 !== 'undefined' && velocidade2912.musica && !voicePilot && ownPilotTts && !!cinematicBirthClaim
    let musicaEmCurso2912 = junto2912 && cachedVoiceover ? escolherMusica2912() : null

    let velocidadeDoAudio0912 = explicitSpeed ?? 1.0 // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — a velocidade com que o áudio atual foi sintetizado
    let realAudioDuration = cachedVoiceover
      ? cachedVoiceover.audioDuration
      : audioBuffer
        ? estimateMp3DurationSeconds(audioBuffer)
        : 0
    // Avatar duration fix (02/07) — threshold dropped 4s → 0.5s: a legitimately
    // SHORT verbatim line (one sentence ≈ 3s of speech) was being treated as a
    // failed measurement and replaced with the requested duration, so the final
    // video ballooned to 45s with a black tail after the avatar stopped talking.
    // 0.5s still catches real measurement failures (estimateMp3DurationSeconds
    // returns 0 for unparseable buffers).
    if ((avatarMode || hasUserVoice) && !(realAudioDuration > 0.5)) {
      // External-audio fallback chain: measured → value sent by caller → requested.
      const sent = Number(body.real_audio_duration)
      realAudioDuration = Number.isFinite(sent) && sent > 0.5 ? sent : duration
    }
    console.log(
      `[compose] estimated TTS duration: ${realAudioDuration.toFixed(1)}s (requested ${duration}s)`,
    )

    // Push #234 — corrective pass. The final video length tracks the audio
    // length (see buildCreatomateSource), so if the first narration drifts more
    // than the tolerance from the requested duration we re-synthesize once at an
    // adjusted speed. duration scales as 1/speed, so speed = measured/requested
    // pulls the length toward the target (clamped to a natural band in
    // generateTTS). This is best-effort: any failure, or a result that isn't
    // actually closer, keeps the original audio so compose never regresses.
    // Kineo-AudioCache-2026 — predict length from the word count FIRST. When the
    // scaled script is already sized on-target (its predicted narration length is
    // within tolerance of the requested duration), a measured drift is just pace
    // variance and re-synthesizing at an adjusted speed isn't worth a 2nd full
    // TTS — skip it. This avoids firing the corrective pass unnecessarily.
    const scaledWordCount = scaledScript.split(/\s+/).filter(Boolean).length
    // KINEO-RITMO-POR-VOZ-2026-09-15 — a previsão usa a régua da voz (clássico); o hollywood mantém a antiga.
    const predictedDuration = composeRate.family === 'classic' && composeRate.wordsPerSecond > 0 ? scaledWordCount / composeRate.wordsPerSecond : predictTtsSecondsFromWords(scaledWordCount)
    // KINEO-KLING-DURACAO-2026-09-15 — Kling 2.5, render 8bf45931 (fundador, 15/09,
    // nota 8,8 "entregou 82 s quando pedi 60"): 193 palavras previam 62 s pela régua
    // (3,1 pal/s), o "bem dimensionado" acima calou o passe corretivo, e a voz real
    // (persona dark-mystery, onyx a 0,92) falou a 2,35 pal/s → 81,9 s medidos; o
    // filme segue o áudio. Diferença de +22 s não é "variação de ritmo": é a
    // previsão errada para essa voz. O atalho de custo só vale quando o MEDIDO
    // também está perto (≤ 2× a tolerância); fora disso o corretivo roda como
    // sempre rodou (Push #234): uma re-síntese na velocidade medido/pedido.
    const measuredNearRequest = realAudioDuration > 4 && Math.abs(realAudioDuration - duration) <= 2 * DURATION_TOLERANCE_SECONDS
    const scriptWellSized =
      predictedDuration > 0 && Math.abs(predictedDuration - duration) <= DURATION_TOLERANCE_SECONDS && measuredNearRequest
    if (predictedDuration > 0 && !measuredNearRequest && Math.abs(predictedDuration - duration) <= DURATION_TOLERANCE_SECONDS) {
      console.log(`[compose] KINEO-KLING-DURACAO: previsão ${predictedDuration.toFixed(1)}s (régua) mas medido ${realAudioDuration.toFixed(1)}s para ${duration}s pedidos — a régua errou para esta voz, passe corretivo liberado`)
    }
    if (
      !cachedVoiceover && // never re-synthesize a cache hit (no buffer, already corrected)
      !(discardedVoiceCache && portuguesePilot) && // the replacement has its own measured duration check
      !avatarMode && // feature/ai-avatar — never re-synthesize the lip-synced mp3
      !hasUserVoice && // KINEO-OWN-VOICE — the user's file IS the narration
      !scriptWellSized && // word count already predicts an on-target length → don't re-synth
      explicitSpeed == null &&
      !(emBlocos2612 && realAudioDuration > duration) && // KINEO-ORDEM-DO-FIM-2612 — em blocos, voz longa: a imagem cede antes, na regra logo abaixo
      !claimVerbatim && // KINEO-VERBATIM-NAO-REESCREVE — texto literal também não muda de ritmo
      realAudioDuration > 4 &&
      Math.abs(realAudioDuration - duration) > DURATION_TOLERANCE_SECONDS
    ) {
      // KINEO-VOZ-NAO-ARRASTA-2026-09-15 — Kling 976eb60d (15/09): 119 palavras para 60 s, o corretivo
      // pediu 0,795 sobre a persona a 0,92 = voz EFETIVA a 0,73, arrastada. Tempo se enche com PALAVRAS
      // (escalador ≥ 92 % do alvo, lib/compose) e nunca com voz abaixo de 0,85 efetivo: abaixo disso
      // o filme sai um pouco mais curto (o TIKTOK-61 estica a imagem), mas ninguém ouve uma voz bêbada.
      const CORRETIVO_PISO_EFETIVO = VOZ_PISO_EFETIVO // KINEO-VOZ-PISO-EFETIVO-1112 — 0,85, o mesmo piso da voz lenta (lib/vozPisoEfetivo.ts)
      const correctiveRaw = realAudioDuration / duration
      const correctiveSpeed = Math.max(CORRETIVO_PISO_EFETIVO / (personaDaTts1112 || 1), correctiveRaw) // KINEO-VOZ-PISO-PERSONA-1112: a persona da TTS
      if (correctiveSpeed !== correctiveRaw) console.log(`[compose] KINEO-VOZ-NAO-ARRASTA: corretivo ${correctiveRaw.toFixed(3)} × persona ${personaDaTts1112} ficaria abaixo de ${CORRETIVO_PISO_EFETIVO} efetivo — travado em ${correctiveSpeed.toFixed(3)}`)
      console.log(
        `[compose] duration off by ${(realAudioDuration - duration).toFixed(1)}s — re-synthesizing at speed=${correctiveSpeed.toFixed(3)}`,
      )
      try {
        // KINEO-CORRETIVO-TENTA-DE-NOVO-2026-09-15 — Seedance d6e8e8b3: a 2ª TTS deu "Request timed
        // out" e o filme saiu com 86 s para 60 pedidos. Uma segunda tentativa antes de aceitar o
        // áudio errado; só depois de duas falhas o original é mantido (como antes).
        let retryBuffer: Awaited<ReturnType<typeof generateTTS>> | null = null
        for (let tentativa = 1; tentativa <= 2 && !retryBuffer; tentativa++) {
          try {
            retryBuffer = await generateTTS(scaledScript, correctiveSpeed, vertical, narrationTier, language, generoDoNarrador) // KINEO-FILTROS-2-3-0112 (c)
          } catch (e) {
            if (tentativa === 2) throw e
            console.warn('[compose] corrective TTS pass failed once — retrying:', e instanceof Error ? e.message : String(e))
          }
        }        if (retryBuffer && retryBuffer.length > 0) {
          const retryDuration = estimateMp3DurationSeconds(retryBuffer)
          const improved =
            retryDuration > 4 &&
            Math.abs(retryDuration - duration) < Math.abs(realAudioDuration - duration)
          if (improved) {
            audioBuffer = retryBuffer
            realAudioDuration = retryDuration
            velocidadeDoAudio0912 = correctiveSpeed // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — a velocidade do áudio que ficou (a rede (b) acelera a partir dela)
            console.log(
              `[compose] corrected TTS duration: ${retryDuration.toFixed(1)}s (requested ${duration}s)`,
            )
          } else {
            console.log(
              `[compose] corrective pass not closer (${retryDuration.toFixed(1)}s) — keeping original`,
            )
          }
        }
      } catch (retryErr) {
        const msg = retryErr instanceof Error ? retryErr.message : String(retryErr)
        console.warn('[compose] corrective TTS pass failed — keeping original:', msg)
      }
    }

    // ═══ KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [revisor 09/12, defeito 3 (b)] — último recurso: a voz MEDIDA do filme em blocos passa da imagem útil ═══
    // A montagem termina na última imagem (limitarFimOmniMultiBloco0612) e cortava o fim da narração. Não há atempo no compose; o que existe é a
    // re-síntese da MESMA fala mais rápida (KINEO-FALA-CABE, teto natural ×1,10, no hollywood; o corretivo Push #234 no clássico, que pula o verbatim).
    // Aqui, só no filme em blocos e inclusive no texto literal (texto idêntico, só o ritmo muda): mira acabar 0,5 s antes da imagem; acima de ×1,10
    // registra o evento e acelera mesmo assim (até ×1,25) — um pouco mais rápido em vez de cortar. Cache, voz clonada e voz reserva não re-sintetizam (evento).
    let vozAceleradaNoMultiBloco1112 = false // KINEO-FIM-INTEIRO-1112
    let chaveDaVozBoa2212: string | null = null, ritmoDaVoz2212 = 1 // VOZ-CONFERIDA-2212
    const velocidadeBase2612 = velocidadeDoAudio0912 // KINEO-ORDEM-DO-FIM-2612 — os limites de 1,15 e 1,25 contam daqui: a velocidade que a pessoa escolheu, ou a normal
    if (typeof corte0101 === 'undefined') // a tomada longa já chega com a voz medida
    if ((multiBlocoNaMontagem0912 || emBlocos2612) && !avatarMode && !hasUserVoice) {
      const util0912 = imagemUtilDoMultiBloco0912({ segundos: duration, blocos: blocosDoClaim0912 })
      const blocos2612 = blocosDe0912({ segundos: duration, blocos: blocosDoClaim0912 })
      const ajuste2912 = pronta2912 && emBlocos2612 && language === 'en' ? acelerarPronta2912(realAudioDuration, duration) : null
      const ordem2612 = ajuste2912 ?? aceleracaoNaOrdem2612({ vozSegundos: realAudioDuration, blocos: blocos2612, modo: emBlocos2612 ? 'public' : 'off' }) // KINEO-ORDEM-DO-FIM-2612 — primeiro a imagem mais lenta, depois a voz
      const acel0912 = ordem2612 ?? aceleracaoDaVozNoMultiBloco0912({ vozSegundos: realAudioDuration, imagemUtilSegundos: util0912 })
      if (acel0912.precisa) {
        const vozAntes0912 = realAudioDuration
        // KINEO-FIM-INTEIRO-1112 [CEO 11/12, f40a5486 e b6513e02] — o cache NÃO impede mais a re-síntese: a voz do cache é a nossa TTS do MESMO
        // texto na velocidade da chave (explicitSpeed ?? 1 = velocidadeDoAudio0912), então refazê-la mais rápida é seguro. Antes, a régua pedia
        // ×1,08 (cobria tudo), o cache pulava, e 2,2 s do fim sumiam. Ao trocar, o cache sai de cena (Whisper e upload da voz nova).
        const semResintese0912 = hasUserVoice || avatarMode ? 'voz_externa' : null
        const doCache0912 = !!cachedVoiceover // KINEO-FIM-INTEIRO-1112
        let vozDepois0912: number | null = null
        const velocidadeDeAntes2612 = velocidadeDoAudio0912
        let fator2612: number | null = acel0912.fator, fatorUsado2612 = acel0912.fator
        for (let volta = 1; !semResintese0912 && fator2612 !== null && volta <= (ordem2612 ? 2 : 1); volta++) { // KINEO-ORDEM-DO-FIM-2612 — mede a voz refeita e, se ainda sobra demais, acelera uma vez mais
          const fator = fator2612
          fator2612 = null
          try {
            const buf0912 = await generateTTS(scaledScript, velocidadeDeAntes2612 * fator, vertical, narrationTier, language, generoDoNarrador)
            const d0912 = buf0912 && buf0912.length > 0 ? estimateMp3DurationSeconds(buf0912) : 0
            if (d0912 > 0.5 && d0912 < realAudioDuration) {
              audioBuffer = buf0912
              realAudioDuration = d0912
              velocidadeDoAudio0912 = velocidadeDeAntes2612 * fator
              fatorUsado2612 = fator
              vozDepois0912 = d0912
              cachedVoiceover = null // KINEO-FIM-INTEIRO-1112 — a voz do cache foi trocada: legenda (Whisper) e upload saem da voz nova
              vozAceleradaNoMultiBloco1112 = true // KINEO-FIM-INTEIRO-1112 — não grava a voz acelerada na chave da velocidade normal
            }
            if (ordem2612) fator2612 = maisAceleracao2612({ vozMedida: realAudioDuration, fator, blocos: blocos2612 }) // KINEO-ORDEM-DO-FIM-2612
          } catch (e) {
            console.warn('[compose] KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: voz acelerada falhou — mantendo o original:', e instanceof Error ? e.message : String(e))
          }
        }
        console.log(`[compose] KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: voz ${vozAntes0912.toFixed(1)}s > imagem útil ${util0912}s → ×${acel0912.fator}${acel0912.acimaDoNatural ? ' (acima do natural ×1,10)' : ''} = ${vozDepois0912 != null ? vozDepois0912.toFixed(1) + 's' : 'sem re-síntese (' + (semResintese0912 ?? 'não encurtou') + ')'}`)
        void writeServerEvent({ name: 'multibloco_voz_acelerada', userId: authenticatedUserId, path: '/api/compose', metadata: { do_cache: doCache0912 /* KINEO-FIM-INTEIRO-1112 */, version: ordem2612 ? ORDEM_DO_FIM_VERSAO_2612 : 'regua_multibloco_calibrada_0912', voz_antes: vozAntes0912, voz_depois: vozDepois0912, imagem_util: util0912, fator: fatorUsado2612, acima_do_natural: acel0912.acimaDoNatural, cobre_tudo: acel0912.cobreTudo, sem_resintese: semResintese0912 } }).catch(() => false)
      }
      // ═══ KINEO-VOZ-LENTA-1112 [CEO 11/12 17:16] — o espelho: a voz MEDIDA ficou abaixo de 95% do alvo (a614d9da: 30,67 s para 35) ═══
      // A MESMA fala re-sintetizada mais devagar (piso ×0,92), mirando 97% do alvo e nunca depois de (imagem útil − 0,5 s); o fim v2
      // (KINEO-FIM-ATE-A-IMAGEM-1112) estica o filme até o último bloco. Fica só se a voz nova ficou mais longa e coube. Voz clonada e
      // voz reserva não re-sintetizam (evento). Como na aceleração: o cache sai de cena e a voz lenta não grava na chave da velocidade normal.
      if (!acel0912.precisa && multiBlocoNaMontagem0912) {
        const lenta1112 = desaceleracaoDaVoz1112({ vozSegundos: realAudioDuration, alvoSegundos: duration, imagemUtilSegundos: util0912, velocidadeAtual: velocidadeDoAudio0912, personaSpeed: personaDaTts1112 /* KINEO-VOZ-PISO-PERSONA-1112 */ }) // KINEO-VOZ-PISO-EFETIVO-1112: + velocidade e persona
        if (lenta1112.motivo === 'piso_efetivo') {
          // KINEO-VOZ-PISO-EFETIVO-1112 — a voz é curta, mas desacelerar a deixaria abaixo de 0,85 efetivo (persona lenta ou corretivo no piso): fica, com evento
          console.log(`[compose] KINEO-VOZ-PISO-EFETIVO-1112: voz ${realAudioDuration.toFixed(1)}s < 95% de ${duration}s, mas a voz efetiva já está a ${lenta1112.velocidadeEfetivaAntes} — sem re-síntese`)
          void writeServerEvent({ name: VOZ_LENTA_EVENTO_1112, userId: authenticatedUserId, path: '/api/compose', metadata: { version: VOZ_LENTA_VERSAO_1112, generation_id: generationId ?? null, motivo: 'piso_efetivo', alvo: duration, imagem_util: util0912 ?? null, voz_antes: realAudioDuration, voz_depois: null, fator_pedido: null, velocidade_antes: velocidadeDoAudio0912, persona: personaDaTts1112, persona_da_regua: composeRate.personaSpeed, velocidade_efetiva_antes: lenta1112.velocidadeEfetivaAntes, velocidade_efetiva_depois: null, ficou: false, sem_resintese: 'piso_efetivo' } })
        }
        if (!pronta2912 && lenta1112.precisa && typeof util0912 === 'number') {
          const vozAntes1112 = realAudioDuration
          const semResintese1112 = hasUserVoice || avatarMode ? 'voz_externa' : null
          const doCache1112 = !!cachedVoiceover
          const velocidadeAntes1112 = velocidadeDoAudio0912
          let vozDepois1112: number | null = null
          let ficou1112 = false
          if (!semResintese1112) {
            try {
              const buf1112 = await generateTTS(scaledScript, velocidadeDoAudio0912 * lenta1112.fator, vertical, narrationTier, language, generoDoNarrador)
              const d1112 = buf1112 && buf1112.length > 0 ? estimateMp3DurationSeconds(buf1112) : 0
              vozDepois1112 = d1112 > 0 ? d1112 : null
              if (d1112 > 0.5 && aceitaVozLenta1112({ vozAntes: vozAntes1112, vozDepois: d1112, imagemUtilSegundos: util0912 })) {
                audioBuffer = buf1112
                realAudioDuration = d1112
                velocidadeDoAudio0912 = velocidadeDoAudio0912 * lenta1112.fator
                cachedVoiceover = null // a voz do cache foi trocada: legenda (Whisper) e upload saem da voz nova
                vozAceleradaNoMultiBloco1112 = true // não grava a voz lenta na chave da velocidade normal
                ficou1112 = true
              }
            } catch (e) {
              console.warn('[compose] KINEO-VOZ-LENTA-1112: voz lenta falhou — mantendo a original:', e instanceof Error ? e.message : String(e))
            }
          }
          console.log(`[compose] KINEO-VOZ-LENTA-1112: voz ${vozAntes1112.toFixed(1)}s < 95% de ${duration}s → ×${lenta1112.fator} = ${vozDepois1112 != null ? vozDepois1112.toFixed(1) + 's' + (ficou1112 ? '' : ' (descartada)') : 'sem re-síntese (' + (semResintese1112 ?? 'falhou') + ')'}`)
          void writeServerEvent({ name: VOZ_LENTA_EVENTO_1112, userId: authenticatedUserId, path: '/api/compose', metadata: { version: VOZ_LENTA_VERSAO_1112, generation_id: generationId ?? null, alvo: duration, imagem_util: util0912, voz_antes: vozAntes1112, voz_alvo: lenta1112.vozAlvo, voz_prevista: lenta1112.vozPrevista, voz_depois: vozDepois1112, fator_pedido: lenta1112.fator, velocidade_antes: velocidadeAntes1112, velocidade_pedida: velocidadeAntes1112 * lenta1112.fator, persona: personaDaTts1112, persona_da_regua: composeRate.personaSpeed, velocidade_efetiva_antes: lenta1112.velocidadeEfetivaAntes, velocidade_efetiva_depois: ficou1112 ? lenta1112.velocidadeEfetivaDepois : lenta1112.velocidadeEfetivaAntes, motivo: ficou1112 ? 'lenta' : (semResintese1112 ?? 'descartada'), /* KINEO-VOZ-PISO-EFETIVO-1112 */ ficou: ficou1112, do_cache: doCache1112, sem_resintese: semResintese1112 } })
        }
      }
    }

    // Step 2b + Step 3 — Fix 3 (12/06): Whisper transcription and the
    // voiceover upload are INDEPENDENT (Whisper reads the in-memory buffer,
    // the upload writes the same buffer to storage), but they used to run
    // back-to-back on the hot path, adding their latencies (~2s + ~1s) to
    // every render. They now run in PARALLEL — same outputs, same fallbacks,
    // 1–3s less user-facing wait per video.
    //
    // Whisper (Push #258): word-level timestamps for DIRECT caption building
    // (no drift from number expansion). Non-fatal — proportional fallback.
    // Upload: avatar mode reuses the mp3 already in storage (zero work).
    // Kineo-AudioCache-2026 — on a cache HIT we already have the Whisper words +
    // the stored mp3 URL, so skip both the transcription and the upload.
    let whisperWords: WhisperWord[] | undefined
    let voiceoverUrl: string
    if (cachedVoiceover) {
      whisperWords = cachedVoiceover.words.length > 0 ? cachedVoiceover.words : undefined
      voiceoverUrl = cachedVoiceover.voiceoverUrl
      console.log(`[compose] cache hit — voiceover reused from ${voiceoverUrl.slice(0, 80)}`)
    } else {
      tempo.fim('voz') // KINEO-FILME-RAPIDO-1710 · tempo
      composeCtx.stage = 'voiceover_whisper_and_upload' // KINEO-COMPOSE-FALHA-COM-NOME
      tempo.inicio('transcricao') // KINEO-FILME-RAPIDO-1710 · tempo — Whisper + upload da voz, em paralelo
      const whisperPromise: Promise<WhisperWord[] | undefined> = audioBuffer
        ? transcreverNoIdiomaDoFilme(audioBuffer, scaledScript, language) // KINEO-META95-ESCRITA-2010 — mesmo contrato (nunca lança; [] = plano B); roteiro em devanágari → language=hi, bengali → bn… · KINEO-FILME15-FIEL-2610 — escrita latina fora do inglês: Whisper com o idioma do filme (pena dourada 26/10: legenda em outra língua)
            .then((words) => {
              if (words.length > 0) {
                console.log(`[compose] Whisper sync: ${words.length} words for direct caption build`)
                return words
              }
              console.warn('[compose] Whisper returned 0 words — proportional fallback')
              return undefined
            })
            .catch((whisperErr) => {
              console.warn('[compose] Whisper step threw — proportional fallback:', whisperErr)
              return undefined
            })
        : Promise.resolve(undefined)

      // Pilot only: defer upload until the recording has passed the severe mismatch check.
      const uploadPromise: Promise<{ url: string } | { uploadError: unknown }> =
        voicePilot || (typeof semVoz0101 !== 'undefined' && semVoz0101) || (typeof faladoPrevisto2611 !== 'undefined' && faladoPrevisto2611 && !audioBuffer)
          ? Promise.resolve({ url: '' })
          : (avatarMode || hasUserVoice) // KINEO-FALA-PARA-CLIENTE-2611 (4) nada a guardar
          ? Promise.resolve({ url: externalVoiceUrl })
          : uploadVoiceoverToSupabase(user.id, audioBuffer as Buffer)
            .then((url) => {
              console.log(`[compose] voiceover stored at: ${url}`)
              return { url }
            })
            .catch((err: unknown) => ({ uploadError: err }))

      // O upload ainda pode encerrar o pedido. Só depois do sucesso a trilha
      // pode acompanhar o resto da transcrição, o cache e as conferências.
      if (junto2912 && !musicaEmCurso2912) {
        musicaEmCurso2912 = uploadPromise.then(r => 'uploadError' in r ? null : escolherMusica2912())
      }
      const [words, uploadResult] = await Promise.all([whisperPromise, uploadPromise])
      tempo.fim('transcricao') // KINEO-FILME-RAPIDO-1710 · tempo

      if ('uploadError' in uploadResult) {
        const err = uploadResult.uploadError
        // Surface FULL error object — name, message, stack head — so the
        // root cause (bucket missing, RLS, network) is visible in Vercel
        // logs. Never log the service key itself.
        console.error('[compose] voiceover upload failed:', err instanceof Error
          ? JSON.stringify({ name: err.name, message: err.message, stack: err.stack?.split('\n').slice(0, 3).join(' | ') })
          : String(err))
        return rejectBeforeProviderSubmission(
          NextResponse.json(
            { error: 'Could not store the voiceover. Please try again.' },
            { status: 502 },
          ),
        )
      }
      whisperWords = words
      voiceoverUrl = uploadResult.url
      if (voicePilot && audioBuffer) {
        const recovery = await recoverPilotNarration(
          pilotEvidence(words), voicePilot, discardedVoiceCache ? realAudioDuration : null, async () => {
            const audio = await recordReplacement()
            const seconds = estimateMp3DurationSeconds(audio)
            const observed = seconds > 0.5 && seconds <= duration
              ? await transcreverNoIdiomaDoFilme(audio, scaledScript, language) : []
            return { audio, seconds, words: observed }
          },
          portuguesePilot ? realAudioDuration : undefined,
        )
        if (recovery.kind !== 'keep' || discardedVoiceCache) {
          console.info('[voice-pilot]', { recovery: recovery.kind, discardedVoiceCache, portuguesePilot })
        }
        if (recovery.kind === 'stop') {
          return rejectBeforeProviderSubmission(NextResponse.json({
            error: 'We could not confirm the narration. Your script is kept.',
            code: 'cinematic_narration_unverified',
          }, { status: 502 }))
        }
        if (recovery.kind === 'replace') {
          audioBuffer = recovery.audio
          realAudioDuration = recovery.seconds
          whisperWords = recovery.words
          voiceoverCacheKey = null
        }
        try {
          voiceoverUrl = await uploadVoiceoverToSupabase(user.id, audioBuffer)
        } catch {
          return rejectBeforeProviderSubmission(NextResponse.json({
            error: 'Could not store the voiceover. Please try again.', code: 'cinematic_voice_unavailable',
          }, { status: 502 }))
        }
      }

      // Kineo-AudioCache-2026 — best-effort: populate the cache for future
      // identical renders (only the default-TTS path is cacheable). Awaited so
      // the small mp3 upload completes before the function can be frozen, but
      // wrapped so it can NEVER break a render that already succeeded.
      // KINEO-PLANO-B-OPENAI-2026-09-28 — a voz reserva NUNCA entra no cache: a chave é a da voz da OpenAI,
      // e o próximo filme com o mesmo roteiro (já com a OpenAI de volta) herdaria a voz errada.
      const cacheable = !avatarMode && !hasUserVoice && !!voiceoverCacheKey && !vozAceleradaNoMultiBloco1112 // KINEO-FIM-INTEIRO-1112 — a voz acelerada é deste filme, não da chave
      const embolada2212 = !faladoPrevisto2611 && notaDaVoz2212(scaledScript, whisperWords, language).estado === 'embolada' // VOZ-CONFERIDA-2212 — fala embolada não vira a voz guardada do roteiro
      const semFim2612 = vale2612(FIM_DA_VOZ_2612, casa2612) && !faladoPrevisto2611 && fimDaVoz2612(scaledScript, whisperWords, realAudioDuration, language).estado === 'falta' // KINEO-FIM-DA-VOZ-2612 — a voz sem a última palavra não vira a voz guardada do roteiro
      chaveDaVozBoa2212 = cacheable && (embolada2212 || semFim2612) ? voiceoverCacheKey : null
      if (cacheable && !embolada2212 && !semFim2612 && voiceoverCacheKey && audioBuffer && realAudioDuration > 0 && !rejectVoiceForReuse(whisperWords, realAudioDuration)) {
        try {
          await storeCachedVoiceover(voiceoverCacheKey, audioBuffer, whisperWords ?? [], realAudioDuration)
        } catch (storeErr) {
          console.warn('[compose] audio cache store failed (non-fatal):', storeErr instanceof Error ? storeErr.message : String(storeErr))
        }
      }
    }

    // VOZ-CONFERIDA-2212 — a voz embolada é regravada para TODAS as contas (a da casa segue no piloto acima). Nunca recusa o filme.
    if (typeof corte0101 === 'undefined' && !avatarMode && !hasUserVoice && !voicePilot && !faladoPrevisto2611 && !(typeof semVoz0101 !== 'undefined' && semVoz0101) && typeof conferirVoz2212 === 'function') {
      try {
        const conferida2212 = await conferirVoz2212<Buffer, WhisperWord>({
          roteiro: scaledScript, palavras: whisperWords, segundos: realAudioDuration, lingua: language, restanteMs: maxDuration * 1000 - (Date.now() - inicioDaRota2212),
          tetoSegundos: (emBlocos2612 ? tetoDaVoz2612(blocosDe0912({ segundos: duration, blocos: blocosDoClaim0912 }), 'public') : null) /* KINEO-ORDEM-DO-FIM-2612 */ ?? Math.min(duration, duracaoDoFilmeAssinada({ pedida: duration, quality, claimResponse: cinematicBirthClaim?.response }), multiBlocoNaMontagem0912 ? imagemUtilDoMultiBloco0912({ segundos: duration, blocos: blocosDoClaim0912 }) ?? duration : duration),
          gravar: async (_tentativa, ritmo) => {
            ritmoDaVoz2212 = ritmo
            const audio = await generateTTS(scaledScript, emBlocos2612 ? Math.min(velocidadeBase2612 * VOZ_MAX_2612, velocidadeDoAudio0912 * ritmo) /* KINEO-ORDEM-DO-FIM-2612 — a regravação conta da mesma base e também não passa de 1,25 dela */ : velocidadeDoAudio0912 * ritmo, vertical, narrationTier, language, generoDoNarrador, { novaTomada: ritmo === 1 /* VOZ-GEMINI-2212 */ })
            return { audio, segundos: estimateMp3DurationSeconds(audio), palavras: await transcreverNoIdiomaDoFilme(audio, scaledScript, language) }
          },
        })
        let trocou2212 = false, guardou2212 = false
        if (conferida2212.trocar) {
          const url2212 = await uploadVoiceoverToSupabase(user.id, conferida2212.trocar.audio) // endereço novo: o da chave fica 24 h na borda
          voiceoverUrl = url2212
          audioBuffer = conferida2212.trocar.audio
          realAudioDuration = conferida2212.trocar.segundos
          whisperWords = conferida2212.trocar.palavras
          trocou2212 = true
          // Só a chave que ainda não tem voz guardada, na velocidade normal: por cima de uma antiga, a borda serviria 24 h a fala velha com os tempos da nova.
          if (chaveDaVozBoa2212 && ritmoDaVoz2212 === 1 && conferida2212.depois?.estado === 'ok' && !(vale2612(FIM_DA_VOZ_2612, casa2612) && fimDaVoz2612(scaledScript, whisperWords, realAudioDuration, language).estado === 'falta') /* KINEO-FIM-DA-VOZ-2612 — fala certa mas sem a última palavra também não é guardada */) guardou2212 = !!(await storeCachedVoiceover(chaveDaVozBoa2212, conferida2212.trocar.audio, conferida2212.trocar.palavras, conferida2212.trocar.segundos))
        }
        if (conferida2212.antes.estado === 'embolada') void writeServerEvent({ name: VOZ_CONFERIDA_EVENTO_2212, userId: authenticatedUserId, path: '/api/compose', metadata: { generation_id: generationId ?? null, language, duration, antes: conferida2212.antes, depois: conferida2212.depois, tentativas: conferida2212.tentativas, trocou: trocou2212, guardou: guardou2212 } })
      } catch (e) {
        console.warn('[compose] VOZ-CONFERIDA-2212: a regravação falhou, segue a voz original:', e instanceof Error ? e.message : String(e))
      }
    }

    // KINEO-FIM-DA-VOZ-2612 — as três últimas palavras do roteiro têm de estar na voz. Faltou a última: grava uma vez de novo; faltou de novo, o filme segue com o áudio inteiro que há. Vale para todas as contas.
    if (typeof corte0101 === 'undefined' && !avatarMode && !hasUserVoice && !voicePilot && !faladoPrevisto2611 && !(typeof semVoz0101 !== 'undefined' && semVoz0101) && typeof conferirFim2612 === 'function') {
      try {
        const fim2612 = await conferirFim2612<Buffer, WhisperWord>({ modo: modoPara2612(FIM_DA_VOZ_2612, casa2612), roteiro: scaledScript, palavras: whisperWords, segundos: realAudioDuration, lingua: language, restanteMs: maxDuration * 1000 - (Date.now() - inicioDaRota2212),
          curto: (t) => filmeFicariaCurto2612(cinematicBirthClaim?.response, { clipUrls, clipSeconds: signedClipPlan?.seconds ?? null, clipSpeech: signedClipPlan?.wordStarts ? { narrationWords: signedClipPlan.narrationWords, wordStarts: signedClipPlan.wordStarts } : null, voiceoverScript: scaledScript,
            duration: duracaoDoFilmeAssinada({ pedida: duration, quality, claimResponse: cinematicBirthClaim?.response }), aspect: aspectRequested, quality, omniMultiBloco: ehClaimOmniMultiBloco0612(cinematicBirthClaim?.response), seedanceShortFilm: quality === 'cinematic_ai' && isSeedanceShortClaim(cinematicBirthClaim?.response),
            kling4TrialEngine: kling4TrialEngineFromClaim(cinematicBirthClaim?.response), kling4TrialClipSeconds: kling4TrialClipSecondsFromClaim(cinematicBirthClaim?.response), fimDaCasa2612: casa2612 }, t, language) /* o filme com a tomada nova, montado em seco com os mesmos dados da montagem */,
          gravar: async () => { const audio = await generateTTS(scaledScript, velocidadeDoAudio0912, vertical, narrationTier, language, generoDoNarrador, { novaTomada: true }); return { audio, segundos: estimateMp3DurationSeconds(audio), palavras: await transcreverNoIdiomaDoFilme(audio, scaledScript, language) } } })
        if (fim2612?.trocar) {
          voiceoverUrl = await uploadVoiceoverToSupabase(user.id, fim2612.trocar.audio) // endereço novo: o da chave fica 24 h na borda
          audioBuffer = fim2612.trocar.audio
          realAudioDuration = fim2612.trocar.segundos
          whisperWords = fim2612.trocar.palavras
          if (chaveDaVozBoa2212 && ritmoDaVoz2212 === 1 && velocidadeDoAudio0912 === (explicitSpeed ?? 1)) await storeCachedVoiceover(chaveDaVozBoa2212, fim2612.trocar.audio, fim2612.trocar.palavras, fim2612.trocar.segundos)
        }
        // a legenda do fim: o tempo que a transcrição perdeu, ou amassou, volta para as palavras; a voz não é tocada
        const legenda2612 = fim2612 && whisperWords ? repartirFim2612(scaledScript, whisperWords, realAudioDuration, 'public') : null
        if (legenda2612?.motivo) whisperWords = legenda2612.palavras
        if (fim2612) void writeServerEvent({ name: FIM_DA_VOZ_EVENTO_2612, userId: authenticatedUserId, path: '/api/compose', metadata: { generation_id: generationId ?? null, language, duration, voz_segundos: realAudioDuration, antes: fim2612.antes, depois: fim2612.depois, tentou: fim2612.tentou, trocou: !!fim2612.trocar, legenda: legenda2612?.motivo ?? null, legenda_palavras: legenda2612?.quantas ?? 0 } }).catch(() => false)
      } catch (e) {
        console.warn('[compose] KINEO-FIM-DA-VOZ-2612: a conferência falhou, segue a voz que há:', e instanceof Error ? e.message : String(e))
      }
    }

    // FREE15-CAPTION-2610: compare raw ASR before spelling repair; cache hits too.
    // Founder approved C's voice/images after listening: mismatch is a caption fallback,
    // NOT a rejected film. Missing evidence stays unverified; never overwrite the ASR.
    const originalTtsWords = whisperWords?.map(({ word, start, end }) => ({ word, start, end }))
    const captionEvidenceLida2212 = assessOwnTtsCaptionEvidence({
      quality, duration, ownTts: !(typeof semVoz0101 !== 'undefined' && semVoz0101) && !avatarMode && !hasUserVoice, // VOZ-CONFERIDA-2212 — a montagem feita pelo servidor usa a MESMA voz nossa: também confere (4d684a6e saiu com a legenda embolada)
      language, script: scaledScript, words: whisperWords,
    })
    // VOZ-CONFERIDA-2212 — a régua acima só conhece inglês, português e espanhol: voz que seguiu embolada em qualquer língua usa a legenda do roteiro.
    const captionEvidence = !(typeof semVoz0101 !== 'undefined' && semVoz0101) && !avatarMode && !hasUserVoice && !faladoPrevisto2611 && notaDaVoz2212(scaledScript, whisperWords, language).estado === 'embolada'
      ? { ...captionEvidenceLida2212, status: 'mismatch' as const, reason: 'voz_embolada_2212' } : captionEvidenceLida2212
    if (captionEvidence.status !== 'not_applicable') console.log('[compose-caption-evidence]', captionEvidence)

    // Phase 5 — Detect persona for response metadata (observability + future UI).
    const detectedPersonaId: string | undefined = vertical
      ? selectPersonaForScript(scaledScript, vertical, narrationTier, language, generoDoNarrador).id // KINEO-FILTROS-2-3-0112 (c)
      : undefined

    // Step 4 — Build the Creatomate source.
    //
    // Push #158 (Fix #158) — captions are re-derived from the FINAL scaled
    // script (the exact text the TTS reads) by buildCreatomateSource's
    // buildCaptionSegments pipeline. This reverses Push #132, which used the
    // original per-scene `scene_captions`: whenever scaleVoiceoverScript
    // rewrote the narration, the voice said one thing while the caption
    // showed the pre-rewrite scene text. `scene_captions` is now passed only
    // as a fallback for when the scaled script can't be segmented.
    const haveSceneCaptions = sceneCaptions.length > 0
    console.log(
      '[compose] scenes:',
      JSON.stringify(
        sceneCaptions.map((caption, i) => ({
          scene: i + 1,
          voiceover: scaledScript, // shared TTS source — per-scene split not available at this layer
          caption,
        })),
      ),
    )
    console.log('[compose] captions being sent:', JSON.stringify(sceneCaptions))
    console.log(
      `[compose] caption source: re-segmented scaled script (${scaledScript.split(/\s+/).filter(Boolean).length} words); scene_captions fallback available=${haveSceneCaptions}`,
    )

    // ═══ KINEO1-PRIMEIRO-FILME-VIDEO-2026-09-17 — clipes Seedance do primeiro filme, esperados AQUI ═══
    // A rota do Kineo 1 submete (cena 1 + cenas fracas) e grava `fast_ai_clips_pending` com o generation_id.
    // O TTS/Whisper acima já consumiu 30-60 s; a Seedance costuma fechar em 60-120 s. Espera com teto,
    // copia para o nosso bucket e encaixa cada clipe ABRINDO a sua cena (o stock segue). Falha aberta em
    // tudo: sem evento, sem clipe pronto ou erro de banco, o filme é o de sempre. Só o servidor escreve o
    // evento; a leitura é pelo generation_id + user_id, nunca pelo corpo do cliente.
    let composeClipUrls: string[] = clipUrls
    if (quality === 'fast' && !avatarMode && generationId) {
      try {
        const { data: pendRow } = await composeAdmin
          .from('events')
          .select('metadata')
          .eq('name', FIRST_FILM_AI_CLIPS_EVENT)
          .eq('user_id', authenticatedUserId)
          .eq('session_id', generationId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        const pending = parsePendingAiClips(pendRow?.metadata)
        if (pending.length > 0) {
          const t0 = Date.now()
          const ready = await awaitPendingAiClips(pending, FIRST_FILM_AI_CLIPS_AWAIT_MS)
          const ok = ready.filter((r) => !!r.url)
          composeClipUrls = spliceAiClips(clipUrls, ready)
          console.log(`[ai-clips] compose: ${ok.length}/${pending.length} ready in ${Date.now() - t0}ms → scenes=${ok.map((r) => r.scene).join(',') || 'none'} clips=${clipUrls.length}→${composeClipUrls.length}`)
          await writeServerEvent({
            name: FIRST_FILM_AI_CLIPS_RESULT_EVENT,
            userId: authenticatedUserId,
            sessionId: generationId,
            path: '/api/compose',
            metadata: { generation_id: generationId, pending: pending.length, ready: ok.length, waited_ms: Date.now() - t0, scenes: ready.map((r) => ({ scene: r.scene, ok: !!r.url, ms: r.ms })), est_usd: Math.round(pending.reduce((soma, p) => soma + (typeof p.usd === 'number' ? p.usd : SEEDANCE_720P_5S_USD), 0) * 100) / 100, replaced: ready.filter((r) => !!r.url && typeof r.replace_index === 'number').length }, // KINEO1-IMAGEM-V2-2026-09-28: o custo de cada clipe (4-12 s) e quantos TROCARAM o stock
          })
        }
      } catch (err) {
        console.warn('[ai-clips] compose merge failed (non-blocking):', err instanceof Error ? err.message : String(err))
        composeClipUrls = clipUrls
      }
    }

    // Background score is best-effort and deterministic for the same narration.
    // The generated MP3 is not persisted here: clean rebuild can preserve the
    // direction/catalog choice, but cannot promise the original generated track.
    // Resolve from the original narration, never a TTS-scaled rewrite: clean
    // export receives the same input and must not silently choose another mood.
    const musicUrl = await (musicaEmCurso2912 ?? escolherMusica2912())
    // MUSICA-NO-PONTO-2712 — a trilha gerada começa com 20 a 50 s quase mudos: mede onde ela já está inteira enquanto o resto da montagem anda
    const pontoDaMusica2712 = musicUrl && medirTrilha3112(musicUrl) && musicaNoPontoLigada2712(contaDaCasaExata(user.email)) ? medirPonto2712(musicUrl, Math.max(duration, realAudioDuration ?? 0) + 3) : null

    // ═══ KINEO-LEGENDA-GRAFIA-DO-ROTEIRO-2026-09-28 — a legenda escreve a marca como o roteiro escreve ═══
    // Os 10 anúncios Kineo 1 de 28/09 saíram com 12 marcas erradas na tela (ADMITIWE, SHIVSHANKER, UNATI, RUUS,
    // ECREDIT NG, "12 OVER 4") com a narração certa: o texto da legenda era o que o Whisper ouviu. Aqui as palavras do
    // Whisper ganham a grafia do texto que o TTS LEU (scaledScript) e mantêm o tempo medido; os cortes não mudam, e na
    // dúvida (âncoras < 70%, trecho sem âncora > 4) o Whisper fica como está (lib/captionScriptSpelling.ts).
    // Só quando o áudio é TTS de scaledScript: nunca avatar (o mp3 é dele), nunca voz gravada pela pessoa — a legenda
    // não pode mentir sobre o que ela disse. A exceção é o Studio Ads, cuja voz enviada é TTS do voiceover_script: ele
    // declara narration_source 'tts' e só chega pelo modo serviço (o segredo é do servidor). O cache de voz continua
    // guardando o Whisper bruto; o caminho hollywood já retornou lá em cima e não passa por aqui.
    const legendaPelaGrafiaDoRoteiro = !avatarMode && (!hasUserVoice || (isServiceFinish && body.narration_source === 'tts'))
    // KINEO-NUMEROS-FALADOS-0311 — a TTS leu o número por extenso (lib/falaNumeros, só en/pt/es); a legenda volta à grafia do roteiro
    // ("nineteen" + "eighty-three," → "1983,", tempo medido). Depois da evidência de legenda (que compara o Whisper BRUTO) e só quando o áudio é TTS do scaledScript.
    if (legendaPelaGrafiaDoRoteiro) whisperWords = restaurarNumerosNaLegenda(whisperWords, scaledScript, language) // KINEO-NUMEROS-FALADOS-0311
    const grafia = legendaPelaGrafiaDoRoteiro && whisperWords ? alinharGrafiaDoRoteiro(whisperWords, scaledScript) : null
    if (grafia) {
      console.log(`[compose] legenda com a grafia do roteiro: ${grafia.motivo} ancoras=${grafia.ancoras}/${grafia.palavrasDoRoteiro} trocadas=${grafia.trocadas} mantidos=${grafia.trechosMantidos}`)
    }
    if (grafia) { const inteiro = roteiroInteiroNaLegenda(grafia.words, scaledScript); if (inteiro.aplicada) grafia.words = inteiro.words; if (inteiro.motivo !== 'ja_inteiro') console.log(`[compose] KINEO-LEGENDA-LINGUAS-2810 roteiro inteiro na legenda: ${inteiro.motivo} palavras=${grafia.words.length}`) } // KINEO-LEGENDA-LINGUAS-2810 — filme hindi 25999984 (28/10): o Whisper ouviu "रात के ठी बजे" e a trava da grafia (62% de âncoras) mandava isso para a tela; agora, quando a legenda não carrega todas as letras/marcas/dígitos do roteiro que o TTS leu, as palavras são as do roteiro no tempo do Whisper (mesmos cortes)
    if (grafia) grafia.words = marcarFimDeFraseDoRoteiro(grafia.words, scaledScript) // KINEO-LEGENDA-FIM-DE-FRASE-2312 — o bloco da legenda não atravessa o fim de frase do roteiro; texto, tempo, cortes e gancho não mudam
    const legendaWords: WhisperWord[] | undefined = legendaNaEscritaDoRoteiro(grafia ? grafia.words : whisperWords, scaledScript) // KINEO-META95-ESCRITA-2010 — rede final: Whisper em outra escrita não vai para a tela (plano B: o texto do roteiro no tempo do áudio)
    if (whisperWords && whisperWords.length > 0 && !legendaWords) console.warn('[compose] KINEO-META95-ESCRITA-2010: Whisper em outra escrita que o roteiro — legenda pelo texto do roteiro (plano B)') // KINEO-META95-ESCRITA-2010

    // KINEO-FALA-DOS-PERSONAGENS-2511 [CEO 25/11 18:00] o filme FALADO (o claim pediu e o Gemini entregou o pedido falado, sem queda): a legenda vem do Whisper do
    // ÁUDIO DO CLIPE (a fala do motor), e o mesmo Whisper confere as palavras ditas × as escritas e GRAVA no claim (1ª entrega: não bloqueia). Sem a fala no
    // claim, ou com a queda para o Kling 4 = nada disto roda (o filme narrado de hoje).
    const marcadorDaFala2511 = (cinematicBirthClaim?.response?.kling4_trial ?? null) as Record<string, unknown> | null
    const falaMontada2511 = typeof montagemFalada2511 === 'function' && montagemFalada2511(marcadorDaFala2511, cinematicBirthClaim?.falModels?.[0]) && composeClipUrls.filter((u) => typeof u === 'string' && u.trim()).length === 1
    if (typeof faladoPrevisto2611 !== 'undefined' && faladoPrevisto2611 && !falaMontada2511 && !(typeof falaLonga2412 !== 'undefined' && falaLonga2412) && !voiceoverUrl) { // KINEO-FALA-PARA-CLIENTE-2611 (4) sem TTS e sem a fala do motor = nada a tocar
      return rejectBeforeProviderSubmission(NextResponse.json(cinematicUpstreamDebited && cinematicBirthClaim?.creditCost === creditCostForDuration(quality, true, duration)
        ? { error: 'Voiceover generation failed. No film was assembled; see the credit details below. Your script is kept.', code: 'cinematic_voice_unavailable' }
        : { error: 'Voiceover generation failed. Please try again.' }, { status: 502 }))
    }
    let palavrasDoMotor2511: WhisperWord[] | null = null
    const falasDoMotor2511 = falaMontada2511 ? ((marcadorDaFala2511?.fala_2511 as { falas?: LinhaDeFala2511[][] } | undefined)?.falas ?? []) : []
    // KINEO-FALA-LONGA-30-2412 — a legenda e a emenda saem do áudio dos DOIS clipes. Faltou um, ou um veio sem a fala escrita: devolve o crédito, nunca um filme pela metade.
    let falaLongaPronta2412: { palavras: WhisperWord[]; emenda: EmendaDaFalaLonga2412; texto: string } | null = null
    if (typeof falaLonga2412 !== 'undefined' && falaLonga2412) {
      const semFala2412 = () => rejectBeforeProviderSubmission(NextResponse.json({ error: 'The characters could not talk in this film, so it was not assembled; see the credit details below. Your script is kept.', code: 'cinematic_dialogue_unverified' }, { status: 502 }))
      if (composeClipUrls !== clipUrls || !falaLongaCompleta2412(clipUrls, cinematicBirthClaim?.falModels)) return semFala2412()
      const ouvir2412 = (u: string) => transcribeClipWithTimestampsAndDuration(u).catch(() => ({ words: [] as WhisperWord[], durationSeconds: null as number | null }))
      const conferir2412 = async (u: string, k: number) => { const lido = await ouvir2412(u); return { lido, nota: conferirTrecho2412(lido.words.map((w) => w.word), falaLonga2412.falas[k], lido.durationSeconds, falaLonga2412.falas.flat(2)) } }
      const trechos2412 = await Promise.all(clipUrls.map(async (u, k) => { const a = await conferir2412(u, k); return a.nota.ok ? a : conferir2412(u, k) })) // não passou: escuta mais uma vez antes de devolver o crédito
      const lidos = trechos2412.map((t) => t.lido), notas = trechos2412.map((t) => t.nota)
      void writeServerEvent({ name: 'fala_longa_30_2412_conferida', userId: authenticatedUserId, path: '/api/compose', sessionId: generationId, metadata: { generation_id: generationId, versao: falaLonga2412.versao, trechos: notas } }).catch(() => false)
      const [s1, s2] = notas.map((n) => n.segundos)
      if (notas.some((n) => !n.ok) || s1 === null || s2 === null) return semFala2412()
      const palavras2412 = [lidos[0].words, lidos[1].words] as const, emenda = emendaDaFalaLonga2412({ palavras: palavras2412, segundos: [s1, s2] })
      const texto2412 = falaLonga2412.falas.flat(2).map((l) => l.texto).join(' ')
      falaLongaPronta2412 = { emenda, texto: texto2412, palavras: marcarFimDeFraseDoRoteiro(palavrasDoFilme2412(palavras2412, emenda), texto2412) } // o bloco da legenda não junta a fala de um com a do outro
    }
    if (falaMontada2511) {
      const lido = await transcribeClipWithTimestampsAndDuration(composeClipUrls.find((u) => typeof u === 'string' && u.trim())!).catch(() => ({ words: [] as WhisperWord[], durationSeconds: null as number | null }))
      palavrasDoMotor2511 = lido.words.length ? lido.words : null
      const conferencia = { ...conferirFala2511(lido.words.map((w) => w.word), falasDoMotor2511), transcrita: lido.words.length > 0, em: new Date().toISOString() }
      if ((marcadorDaFala2511?.fala_2511 as { dupla2812?: boolean } | undefined)?.dupla2812 === true && palavrasDoMotor2511) palavrasDoMotor2511 = legendaDaDupla2812(palavrasDoMotor2511, falasDoMotor2511, conferencia)
      try { await gravarConferenciaDaFala2511({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, generationId, conferencia }) } catch { /* gravar nunca derruba o filme */ }
      void writeServerEvent({ name: 'fala_dos_personagens_2511_conferida', userId: authenticatedUserId, path: '/api/compose', sessionId: generationId, metadata: { generation_id: generationId, ...conferencia } }).catch(() => false)
    }
    // KINEO-VOLUME-DA-FALA-2612 — o som da fala a -14 LUFS, medido clipe a clipe; não deu, o clipe sobe pela folga medida ou toca como veio (lib/compose)
    const filmeFalado2612 = Boolean((typeof falaMontada2511 !== 'undefined' && falaMontada2511) || (typeof falaLongaPronta2412 !== 'undefined' && falaLongaPronta2412))
    const falaNivelada2612 = filmeFalado2612 && generationId && falaNiveladaLigada2612(contaDaCasaExata(user.email))
      ? await nivelarFala2612(composeClipUrls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0).map((url, k) => ({ url, segundos: falaLongaPronta2412?.emenda.clipes[k] ?? 15 })), { userId: authenticatedUserId, nome: `${generationId}-fala`, guardar: guardarFalaNivelada2612 }) : null
    let composeInputs: ComposeInputs
    try {
      setActiveCaptionFont(language) // KINEO-IDIOMAS-15
      composeInputs = {
        falaNivelada: typeof falaNivelada2612 !== 'undefined' && falaNivelada2612 && 'sons' in falaNivelada2612 ? falaNivelada2612.sons : null, // KINEO-VOLUME-DA-FALA-2612 — o builder só lê no filme falado
        volumeDaFala: typeof falaNivelada2612 !== 'undefined' && falaNivelada2612 && 'volumes' in falaNivelada2612 ? falaNivelada2612.volumes : null, // KINEO-VOLUME-DA-FALA-2612
        captionLanguage: language,
        clipUrls: composeClipUrls, // KINEO1-PRIMEIRO-FILME-VIDEO — com os clipes Seedance encaixados (ou o original)
        clipSeconds: composeClipUrls === clipUrls ? signedClipPlan?.seconds ?? null : null, // KINEO-KLING25-PLANOS-5S-2026-09-28 — plano de 5 s nunca ocupa mais de 5 s
        // KINEO-KLING25-PLANOS-5S-2026-09-28 (revisão adversarial) — cada plano entra quando a SUA fala começa
        clipSpeech: composeClipUrls === clipUrls && signedClipPlan?.wordStarts ? { narrationWords: signedClipPlan.narrationWords, wordStarts: signedClipPlan.wordStarts } : null,
        voiceoverUrl,
        voiceoverScript: scaledScript,
        sceneCaptions,
        duration: duracaoDoFilmeAssinada({ pedida: duration, quality, claimResponse: cinematicBirthClaim?.response }), // KINEO-PARCEIRO-EYEBIBLE-1410 — verbatim clássico que o servidor desceu (35 s assinados) não estica para 61,5 s
        aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
        quality,
        realAudioDuration,
        seedanceShortFilm: quality === 'cinematic_ai' && isSeedanceShortClaim(cinematicBirthClaim?.response),
        fimDaCasa2612: casa2612, // KINEO-FIM-CASA-2612
        narracaoPronta2912: pronta2912,
        omniMultiBloco: ehClaimOmniMultiBloco0612(cinematicBirthClaim?.response), // KINEO-OMNI-MULTIBLOCO-FIM-SEM-RECICLAR-0612 — termina no fim da filmagem útil ou da voz sem reciclar o bloco 1
        ...(typeof corte0101 === 'number' && { corte0101 }),
        kling4TrialEngine: kling4TrialEngineFromClaim(cinematicBirthClaim?.response),
        kling4TrialClipSeconds: kling4TrialClipSecondsFromClaim(cinematicBirthClaim?.response), // KINEO-K4-GRATIS-20S-1711 — 15 quando o claim não traz o campo (todo filme de hoje)
        whisperWords: legendaWords, // KINEO-LEGENDA-GRAFIA-DO-ROTEIRO-2026-09-28 — tempo do Whisper, grafia do roteiro
        musicUrl,
        avatarUrl: avatarMode ? avatarUrlBody : null,
        // Hook Avatar (12/06) — validated: only meaningful in avatar mode and
        // when plausibly inside the timeline.
        avatarHookSeconds:
          avatarMode &&
          typeof body.avatar_hook_seconds === 'number' &&
          body.avatar_hook_seconds > 2 &&
          body.avatar_hook_seconds < 30
            ? body.avatar_hook_seconds
            : null,
        // ═══ KINEO-TETO-2026-08-20 — A MARCA D'ÁGUA VIRA O PAYWALL ══════
        // Par obrigatório do KINEO-TETO em generate-video-cinematic (que abriu
        // Kling 3/Veo/H3 para o trial). Modelo copiado do OpusClip e adaptado:
        // eles entregam o clipe e cobram pela POSSE (o vídeo grátis deixa de
        // ser exportável em 3 dias). A gente entrega o filme inteiro — motor
        // caro incluído — e cobra pelo EXPORT LIMPO.
        //
        // Por que marca d'água e não expiração, que era o jeito deles:
        //   1. expiração gera raiva (a pessoa sente que perdeu trabalho);
        //   2. o vídeo com marca d'água que ela postar vira propaganda nossa.
        //      O OpusClip não pode usar isso — o vídeo é do cliente dele. O
        //      nosso é criado do zero e leva a nossa marca com orgulho.
        //
        // ⚠️ SE ISTO FOR REVERTIDO, REVERTER O KINEO-TETO JUNTO. Motor caro
        // liberado SEM marca d'água = produto inteiro de graça, e o trial de
        // 80 créditos passa a custar até $11,85 por pessoa sem nada em troca.
        watermark: watermarkApplied,
        // Free growth-loop videos and Joseph's self-promo accounts carry the
        // end card. Every paid export is clean.
        endCard:
          withEndCard ||
          FORCE_WATERMARK_EMAILS.has((emailDaConta ?? '').toLowerCase()),
      }
      // KINEO-FALA-DOS-PERSONAGENS-2511 — o filme FALADO: a legenda vem do Whisper do som do motor (reserva: o texto das falas), e o builder liga a fala do motor
      if (typeof falaLongaPronta2412 !== 'undefined' && falaLongaPronta2412) composeInputs = { ...composeInputs, whisperWords: falaLongaPronta2412.palavras, voiceoverScript: falaLongaPronta2412.texto, falaDoMotor: true, falaLonga: falaLongaPronta2412.emenda, clipSeconds: null, clipSpeech: null } // KINEO-FALA-LONGA-30-2412
      if (typeof falaMontada2511 !== 'undefined' && falaMontada2511) composeInputs = { ...composeInputs, whisperWords: palavrasDoMotor2511 ?? undefined, voiceoverScript: falasDoMotor2511.flat().map((l) => l.texto).join(' '), falaDoMotor: true }
      source = buildCreatomateSource(composeInputs)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[compose] source build failed:', msg)
      return rejectBeforeProviderSubmission(
        NextResponse.json(
          { error: `Could not assemble the render: ${msg}` },
          { status: 500 },
        ),
      )
    }
    const faceless15 = resolverFaceless15({ interna: isInternalEmail(user.email), pedido: (body as { formatFlags?: unknown; format_flags?: unknown }).formatFlags ?? (body as { format_flags?: unknown }).format_flags, quality, duration, aspect: aspectRequested, avatar: avatarMode, studioAds: isServiceFinish && body.narration_source === 'tts' }) // KINEO-FILMES-F1-F4-1910 — só Seedance 1.5 de 15 s em 9:16; fase pública (FACELESS15_PUBLIC) ou pedida por conta interna (formatFlags); cliente que manda o campo é ignorado
    if (composeInputs.kling4TrialEngine === 'kling4') faceless15.fases = faceless15.fases.filter(f => f !== 'f4' && f !== 'cta')
    // KINEO-FALA-DOS-PERSONAGENS-2511 [revisora 52b12696, A] o filme FALADO: o F1 refazia a legenda com o Whisper da narração TTS (que não toca) e o F3 punha música
    // e efeitos sonoros por cima da fala do motor. Os dois saem: a legenda fica a do builder, feita com as palavras do motor, no tempo da fala; nada por cima.
    if (typeof falaMontada2511 !== 'undefined' && falaMontada2511) faceless15.fases = faceless15.fases.filter(f => f !== 'f1' && f !== 'f3')
    if (typeof falaLongaPronta2412 !== 'undefined' && falaLongaPronta2412) faceless15.fases = [] // KINEO-FALA-LONGA-30-2412 — idem no falado de dois trechos
    const idiomaDeSentido = faceless15.formato
      ? await idiomaDaLegendaDeSentido(language, contaDaCasaExata(user.email), !comoCliente3112 && isServiceFinish ? async () => {
          const { data, error } = await composeAdmin.auth.admin.getUserById(authenticatedUserId)
          return !error && contaDaCasaExata(data?.user?.email)
        } : undefined)
      : undefined
    const faceless15Relato = aplicarFaceless15(source, faceless15, { idiomaDeSentido, whisperWords: legendaWords ?? null, captionLanguage: language, clipSeconds: composeClipUrls === clipUrls ? signedClipPlan?.seconds ?? null : null, font: captionFontFor(language) }) // KINEO-FILMES-F1-F4-1910 — F1/F3/F4 em cima do source montado (lib/compose intocada), SÍNCRONO, antes de qualquer espera assíncrona (quadro/fonte da mesma montagem); fase desligada = source intacto, byte a byte
    // FREE15-CAPTION-TEXT-2610: rebuild only caption text with measured audio duration.
    // Preserve the original assembled film, including ASR-guided cuts, music and voice.
    // KINEO-FALA-DOS-PERSONAGENS-2511 — no filme falado a legenda é a da fala do motor: as duas reconstruções pela narração (TTS) abaixo não rodam
    const captionSelection = selectOwnTtsCaptionSource({
      source, compose: composeInputs, evidence: falaMontada2511 ? { ...captionEvidence, status: 'not_applicable' } : captionEvidence, build: buildCreatomateSource,
      ...(typeof falaLongaPronta2412 !== 'undefined' && falaLongaPronta2412 ? { evidence: { ...captionEvidence, status: 'not_applicable' as const } } : {}), // KINEO-FALA-LONGA-30-2412
      decorate: canonical => {
        const relato = aplicarFaceless15(canonical, faceless15, { idiomaDeSentido, whisperWords: null, captionLanguage: language, clipSeconds: composeInputs.clipSeconds, font: captionFontFor(language) })
        if (relato.f1) faceless15Relato.f1 = relato.f1
      },
    })
    source = captionSelection.source
    if (musicUrl && pontoDaMusica2712 && composeInputs.falaDoMotor !== true) { // MUSICA-NO-PONTO-2712 — Só o começo da trilha muda; volume, fades, voz e legenda ficam. Não mediu = toca do começo, como antes
      const ponto = await pontoDaMusica2712
      source = entrarNaMusica2712(source, musicUrl, ponto)
      void writeServerEvent({ name: 'musica_no_ponto_2712', userId: authenticatedUserId, path: '/api/compose', sessionId: generationId ?? null, metadata: { generation_id: generationId, ...ponto, filme: Number(source.duration) || null } }).catch(() => false)
    }
    { // KINEO-FIM-INTEIRO-IMAGEM-LENTA-2412 — só registra; a montagem já saiu pronta do builder
      const velocidade2412 = velocidadeDaMontagem2412(source)
      if (velocidade2412 !== null && (multiBlocoNaMontagem0912 || emBlocos2612) /* KINEO-FOLGA-NO-FIM-2612 — o filme de um clipe também tem velocidade agora */) void writeServerEvent({ name: EVENTO_FIM_INTEIRO_2412, userId: authenticatedUserId, path: '/api/compose', metadata: { version: FIM_INTEIRO_IMAGEM_LENTA_2412_VERSAO, generation_id: generationId ?? null, speed: velocidade2412, tail_slow_seconds: segundosEmCameraLenta2612(source) /* KINEO-ORDEM-DO-FIM-2612 */, voice_seconds: realAudioDuration, film_seconds: typeof source.duration === 'number' ? source.duration : null, requested_seconds: duration } }).catch(() => false)
    }
    // KINEO-FILME15-PERFEITO-2610: production caption audit found blind 4-word
    // proportional fallbacks ending on connectors. Group canonical text before
    // the FIRST assembly too; only replace captions, never the approved voice/cuts.
    if (!(typeof falaMontada2511 !== 'undefined' && falaMontada2511) && quality === 'cinematic_ai' && (isSeedanceShortClaim(cinematicBirthClaim?.response) || kling4TrialEngineFromClaim(cinematicBirthClaim?.response) !== null) &&
      (!legendaWords?.length || captionSelection.alignment?.source === 'canonical_tts_script')) {
      const { buildFree15CanonicalCaptions } = await import('@/lib/free15CanonicalCaptions')
      const { repairGateCaptions } = await import('@/lib/free15Gate')
      const canonicalCaptions = buildFree15CanonicalCaptions({ script: scaledScript, audioSeconds: realAudioDuration, source, captionLanguage: language, idiomaDeSentido })
      source = repairGateCaptions(source, canonicalCaptions) ?? source
    }
    if (captionSelection.alignment) console.log('[compose-caption-alignment]', captionSelection.alignment)
    if (faceless15.ativo) console.log(`[compose] KINEO-FILMES-F1-F4-1910 fases=${faceless15.fases.join(',')} ${JSON.stringify(faceless15Relato)}`) // KINEO-FILMES-F1-F4-1910
    // [TRAVA 8.2 — "vamos fazer isso rápido agora", fundador 01/10] KINEO-LOGO-DA-MARCA-2026-10-01 — idem no caminho clássico (Kineo 1, Seedance, Kling 2.5, Veo, Avatar).
    withBrandLogo(source, await findBrandLogoUrl(authenticatedUserId, composeAdmin)) // KINEO-LOGO-DA-MARCA-2026-10-01
    // KINEO-GANCHO-1Q-2026-10-03 — idem no caminho clássico, com o texto que o TTS leu (scaledScript); avatar (rosto no quadro) e Studio Ads (narration_source 'tts' no modo serviço) ficam de fora.
    { const g = withHookFirstFrame(source, { interna: isInternalEmail(user.email), narration: scaledScript, font: captionFontFor(language), skip: avatarMode || (isServiceFinish && body.narration_source === 'tts') }); if (g.applied) console.log(`[compose] KINEO-GANCHO-1Q-2026-10-03: "${g.phrase}" y=${g.y}`) } // KINEO-GANCHO-1Q-2026-10-03
    { const g2 = aplicarGanchoFaceless15(source, faceless15, { narration: scaledScript, font: captionFontFor(language) }); if (faceless15.ativo) console.log(`[compose] KINEO-FILMES-F1-F4-1910 F2 ${g2.motivo}${g2.frase ? ` "${g2.frase}" y=${g2.y}` : ''}`) } // KINEO-FILMES-F1-F4-1910 — F2: no formato o gancho escrito segue a fase (ligada = entra também para quem não é interno; desligada = sai mesmo da conta interna, uma variável por vez); fora do formato, nada muda
    if (composeInputs.falaDoMotor === true) semGancho1Q(source) // KINEO-VOLUME-DA-FALA-2612 — no filme falado o rosto mora no alto do quadro (o cartão cobria a testa e os olhos) e a legenda já diz a mesma frase
    if (faceless15.ativo) void writeServerEvent({ name: 'faceless15_fases', userId: authenticatedUserId, sessionId: generationId ?? null, path: '/api/compose', metadata: { fases: faceless15.fases, pedidas: faceless15.pedidas, ignoradas: faceless15.ignoradas, relato: faceless15Relato } }) // KINEO-FILMES-F1-F4-1910 — rastro por filme (medir % ≥95 antes × depois, fase a fase); nunca bloqueia a entrega

    // KINEO-ADS-SEM-LEGENDA-2026-09-26 — fundador: "tem que ter opção de sem legenda". As legendas saem do montador
    // (lib/compose, trava 8.2) como elementos de texto nas trilhas 5 (palavra falada) e 7 (destaques). Quando o
    // pedido diz captions:false, elas são retiradas AQUI, depois de montadas: a narração, a música, o cartão final e a
    // marca d'água (trilha 9) não mudam. Sem o campo, nada muda para nenhum outro produto.
    if (body.captions === false) {
      const els = (source as { elements?: unknown }).elements
      if (Array.isArray(els)) {
        const kept = els.filter((e) => !(e && typeof e === 'object' && (e as { type?: unknown }).type === 'text' && [5, 7].includes(Number((e as { track?: unknown }).track))))
        console.log(`[compose] captions:false — ${els.length - kept.length} caption element(s) removed`)
        source = { ...source, elements: kept }
      }
    } else if (isAdCaptionStyle(body.caption_style)) {
      // KINEO-ADS-ESTILO-2026-09-26 — o estilo troca só cor, contorno e caixa das legendas (trilhas 5/7), depois de montar.
      const overrides = captionStyleOverrides(body.caption_style)
      const els = (source as { elements?: unknown }).elements
      if (overrides && Array.isArray(els)) {
        source = { ...source, elements: els.map((e) => (isCaptionElement(e) ? { ...(e as Record<string, unknown>), ...overrides } : e)) }
      }
    }
    if (semLegenda.tirarLegenda || semLegenda.tirarGancho) { const sl = tirarLegendaEGancho(source, { legenda: semLegenda.tirarLegenda, gancho: semLegenda.tirarGancho }); source = sl.source; console.log(`[compose] KINEO-SEM-LEGENDA-2026-10-06 (${semLegenda.motivo}): ${sl.legendas} legenda(s) e ${sl.gancho} gancho retirados`) } // KINEO-SEM-LEGENDA-2026-10-06
    const desenhoAssinado = desenhoDoClaim(cinematicBirthClaim?.response) // KINEO-DESENHO-SOM-2110 — só o claim assinado decide (null = filme comum: nada abaixo roda)
    if (desenhoAssinado && !desenhoAssinado.captions && !semLegenda.tirarLegenda) { const sl = tirarLegendaEGancho(source, { legenda: true, gancho: false }); source = sl.source; console.log(`[compose] KINEO-DESENHO-SOM-2110 desenho sem legenda: ${sl.legendas} legenda(s) retirada(s)`) } // KINEO-DESENHO-SOM-2110 — a marca d'água (trilha 9) fica
    if (desenhoAssinado) { const q = kidsMusicQuieter(source); source = q.source; console.log(`[compose] KINEO-DESENHO-SOM-2110 trilha do desenho mais baixa: ${q.changed}`) } // KINEO-DESENHO-SOM-2110

    // Inspect the final edit, after all caption and style passes. Native dialogue
    // uses the same image timeline but never an inferred voice-over clock.
    const bilingual = quality === 'cinematic_ai' && language === 'pt' && !hasUserVoice && !avatarMode &&
      cinematicBirthClaim?.userId === authenticatedUserId && !!cinematicBirthClaim.response?.omni_multibloco_0612 &&
      isRiverFilm(contaDaCasaExata(user.email), cinematicBirthClaim.response?.duration, cinematicBirthClaim.response?.voiceover_script)
    if (bilingual) source = tirarLegendaEGancho(source, { legenda:true, gancho:true }).source
    const repairPilot = cinematicBirthClaim?.userId === authenticatedUserId &&
      Array.isArray(cinematicBirthClaim.response?.pilot_scene_repairs) &&
      inRepairPilot(user.email, cinematicBirthClaim.response?.duration, cinematicBirthClaim.response?.prompt)
    if (quality === 'cinematic_ai' && cinematicBirthClaim && !avatarMode &&
        (repairPilot || (!isServiceFinish && (composeInputs.duration === 15 || composeInputs.omniMultiBloco)))) {
      if (repairPilot && !composeInputs.falaDoMotor) repairTinyGaps(source)
      const review = reviewTimeline(source, cinematicBirthClaim.response?.duration)
      if (review && (review.duration === 'short' || review.outside || review.clipped || (review.gapMs ?? 0) > 80)) {
        console.warn('[standard-timeline-review]', review)
      }
    }

    // The server-signed target is independent of the browser duration and the TTS clock.
    if (quality === 'cinematic_ai' && !isServiceFinish && !avatarMode && !hasUserVoice && !composeInputs.falaDoMotor &&
        cinematicBirthClaim?.userId === authenticatedUserId && shortStandardCut(cinematicBirthClaim.response, source.duration)) {
      return rejectBeforeProviderSubmission(NextResponse.json({
        error: 'The assembled scenes are too short for the selected duration. The final render was stopped.',
        qualityCheckFailed: true, reason: 'cinematic_timeline_too_short', retryable: false, generationId,
      }, { status: 422 }))
    }

    // Use only the server's Standard claim and our final, unedited narration.
    if (quality === 'cinematic_ai' && cinematicBirthClaim && !avatarMode && !hasUserVoice &&
        !isServiceFinish && !composeInputs.falaDoMotor && !(typeof semVoz0101 !== 'undefined' && semVoz0101) && (composeInputs.duration === 15 || composeInputs.omniMultiBloco)) {
      restoreNarrationTail(source, realAudioDuration, originalTtsWords, scaledScript)
      const ending = narrationEndCheck(source, realAudioDuration, originalTtsWords, scaledScript)
      if (ending === 'missing_word') {
        return rejectBeforeProviderSubmission(NextResponse.json({
          error: 'The last word falls outside the film. The final render was stopped to protect your narration.',
          qualityCheckFailed: true, reason: 'scene_speech_exceeds_footage', retryable: false, generationId,
        }, { status: 422 }))
      }
      if (ending !== 'fits') console.warn('[compose-narration-end]', ending, composeInputs.duration)
    }

    // Step 5 — Submit to Creatomate once per authenticated generation. The
    // provider has no documented idempotency key, so a blind retry after an
    // ambiguous response can create and charge two jobs.
    // Mesmo motivo do bloco acima: o custo pretendido registrado no intent
    // precisa bater com o do claim, senão o settle diverge lá na frente.
    const intendedCost = cinematicPrepaidCost ?? avatarPrepaidCost ?? creditCostForDuration(quality, quality === 'fast' ? !isFreePlanFast : false, duration) // KINEO-AVATAR-PRESO-2010 — o claim de montagem e o intent do avatar levam o custo do nascimento
    const claim: SubmissionClaimResult = ownsSubmissionClaim
      ? { kind: 'acquired' }
      : await claimGenerationSubmission(intendedCost)
    if (claim.kind !== 'acquired') return claim.response
    if (linhas2812) source = anexarTelaDoFim2812(source, linhas2812, language)
    if (typeof semVoz0101 !== 'undefined' && semVoz0101) source = trilhaCalada0101(source)
    const fonteDaPrevia0101 = source
    const nivelar0101 = typeof semVoz0101 !== 'undefined' && semVoz0101
      ? iniciarMusica0101(source, authenticatedUserId, generationId + '-musica', calado0101?.semMusica) : null
    let relatoSom0101
    if (typeof som0101 === 'function') {
      if (Array.isArray(source.elements)) source = { ...source, elements: [...source.elements] }
      relatoSom0101 = await som0101(source)
    }
    let musica0101 = !!musicUrl
    if (nivelar0101) {
      const clima = audioDoClique.trilha.clima
      const nivelCena = relatoSom0101?.nivel
      const som = await garantirSom0101(source, () => getBackgroundMusicUrl(voiceoverScript,
        clima ? catalogo3112[clima] : resolveMusicDirection({ script: voiceoverScript, rawScript: rawVoiceover, vertical, musicMood: body.music_mood }).mood),
        (url, inicio) => nivelar0101(url, inicio, nivelCena),
        calado0101?.semMusica)
      if (!som) {
        // Libera só a montagem. A próxima consulta reaproveita as tomadas e o débito do filme.
        await releaseGenerationClaim()
        await writeServerEvent({ name: 'filme_calado_0101', userId: authenticatedUserId, sessionId: generationId,
          path: '/api/compose', metadata: { generation_id: generationId, motivo: 'sem_audio_refazer_montagem' } }).catch(() => false)
        return NextResponse.json({ pending: true, retry_after_ms: 2500, reason: 'missing_film_audio' }, { status: 409 })
      }
      musica0101 = som.musica
      if (som.source !== source) fonteDaPrevia0101.elements = som.source.elements
      source = som.source
    }
    let renderId: string
    try {
      composeProviderAttempted = true
      tempo.inicio('envio_creatomate') // KINEO-FILME-RAPIDO-1710 · tempo
      if (audioDoClique.comEscolha) trilha3112 = reciboDaTrilha3112(source, audioDoClique.trilha)
      renderId = await submitCreatomateOnce(source, submissionKey, avisoMontagem())
      aceito2912 = Date.now()
      // Uma vez por montagem aceita, mesmo com nova tentativa após recusa do fornecedor.
      if (typeof calado0101 !== 'undefined' && calado0101) void writeServerEvent({ name: 'filme_calado_0101', userId: authenticatedUserId,
        sessionId: generationId, path: '/api/compose', metadata: { generation_id: generationId, render_id: renderId,
          ...calado0101, som: calado0101.semMusica && !relatoSom0101?.entrou ? 'nenhum'
            : relatoSom0101?.motivo ?? ((typeof semVoz0101 !== 'undefined' && semVoz0101) ? 'sem_som_autorizado' : 'narrado'),
          musica: musica0101 } }).catch(() => false)
      if (relatoSom0101) void writeServerEvent({ name: 'som_de_cena_0101', userId: authenticatedUserId,
        sessionId: generationId, path: '/api/compose', metadata: { generation_id: generationId, ...relatoSom0101 } }).catch(() => false)
      registrarTela2812()
      tempo.fim('envio_creatomate') // KINEO-FILME-RAPIDO-1710 · tempo
      void writeServerEvent({ name: COMPOSE_STAGE_TIMING_EVENT, userId: authenticatedUserId, path: '/api/compose', metadata: tempo.metadados({ generation_id: generationId, render_id: renderId, quality, family: 'classic', service: isServiceFinish, audio_do_clique: audioDoClique.relato, caption_alignment: captionSelection.alignment }) }) // KINEO-FILME-RAPIDO-1710 · tempo
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[compose] Creatomate submit failed:', msg)
      // KINEO-CREATOMATE-BLACKOUT-2026-08-10 — telemetria + alarme ANTES do
      // ramo de ambiguidade, de propósito. Se o Creatomate cair devolvendo 5xx
      // (ambíguo), toda a coorte sai por `409 pending` e NUNCA chega no 502 lá
      // embaixo: um detector pendurado só no 502 nasceria amarrado ao sintoma
      // exato do incidente que o gerou e ficaria mudo no apagão seguinte
      // (PROMPT-DIARIO, 05/08: "detector nasce amarrado ao SINTOMA"). O campo
      // `terminal` guarda a diferença que importa — se a pessoa perdeu o vídeo
      // agora ou se o cliente ainda vai repolar.
      {
        const providerStatus = err instanceof CreatomateSubmitError ? err.status : undefined
        const terminal = !(err instanceof CreatomateSubmitError && err.ambiguous && ownsSubmissionClaim)
        await logCreatomateRejection(authenticatedUserId, {
          provider: 'creatomate',
          provider_status: typeof providerStatus === 'number' ? providerStatus : null,
          http_status: terminal ? 502 : 409,
          ambiguous: err instanceof CreatomateSubmitError ? err.ambiguous : false,
          terminal,
          quality,
          error: msg.slice(0, 300),
        })
        await alertCreatomateDown({ context: `compose quality=${quality}`, status: providerStatus, message: msg })
      }
      if (err instanceof CreatomateSubmitError && err.ambiguous && ownsSubmissionClaim) {
        return NextResponse.json(
          { error: 'Render submission is still being verified.', pending: true, retry_after_ms: 3000 },
          { status: 409 },
        )
      }
      await releaseGenerationClaim()
      // KINEO-COMPOSE-REJECT-NOREFUND-2026-08-10 — o crédito cinematográfico foi
      // debitado no NASCIMENTO do clipe (generate-video-cinematic, antes do fal).
      // Aqui o render morre sem nunca existir: sem render_id o cliente não tem o
      // que polar, e o estorno ao vivo de /api/compose/status é inalcançável.
      // Devolver agora tira 3–4h de espera do cron. Só no ramo TERMINAL — o
      // ramo ambíguo já retornou 409 acima, e ali o job pode existir no
      // fornecedor.
      const refundedOnRejection = await refundCinematicBirthOnProviderRejection({
        db: composeAdmin,
        secret: serviceRoleKey,
        userId: authenticatedUserId,
        claim: cinematicBirthClaim,
        context: 'compose',
        composeQuality: quality,
      })
      // ⚠️ ORDEM — release ANTES do estorno, e isto é deliberado. A 1ª revisão
      // adversarial mandou inverter (estornar primeiro) para fechar a janela em
      // que um retry imediato da mesma aba encontra o claim cinematográfico
      // ainda `settled`. A 2ª revisão derrubou a própria correção da 1ª:
      //   · a janela é INÓCUA — `refund_render_credits` reivindica a linha com
      //     UPDATE condicional em `refunded_at`, então o segundo estorno devolve
      //     0. Crédito em dobro é impossível por construção;
      //   · inverter, porém, põe 1 RPC + até 2 releases + 1 insert ANTES do
      //     único DELETE que destrava a pessoa. Se a função serverless morrer no
      //     meio (justamente o que acontece quando o fornecedor está fora e tudo
      //     fica lento), o claim de submissão fica preso e a pessoa passa a
      //     receber "This render is already being submitted" — fail-closed.
      // Trocar uma corrida inofensiva por um travamento real é mau negócio.
      // O DELETE é barato e garantido; o estorno vem depois e nunca lança.
      return NextResponse.json(
        {
          error: RENDER_REJECTED_MESSAGE +
            (refundedOnRejection > 0 ? ` Your ${refundedOnRejection} credits were automatically refunded.` : ''),
        },
        { status: 502 }
      )
    }

    // Best-effort sanity check — confirm the render actually exists.
    if (!velocidade2912.entrega) try {
      await pollCreatomateRender(renderId)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.warn('[compose] post-submit poll warning:', msg)
    }


    // Push #355 — Link the broll_metrics row (created in generate-video-fast)
    // to this Creatomate render so compose/status can write render_time_ms.
    // Best-effort: never blocks the render response.
    if (generationId) {
      try {
        const metricsClient = composeAdmin
        let linkQuery = metricsClient
          .from('broll_metrics')
          .update({
            render_id:    renderId,
            vertical:     vertical ?? null,
            submitted_at: new Date().toISOString(),
          })
          .eq('generation_id', generationId)
          .eq('user_id', user.id)
        const { error: metricsErr } = await linkQuery
        if (metricsErr) {
          console.warn('[broll_metrics] compose update failed:', metricsErr.message)
        } else {
          console.log(`[broll_metrics] linked generation_id=${generationId} → render_id=${renderId}`)
        }
      } catch (metricsEx) {
        console.warn('[broll_metrics] compose update threw:', metricsEx instanceof Error ? metricsEx.message : String(metricsEx))
      }
    }

    // KINEO-CREDIT-INTENT-2026-07-11 — pin the engine + intended cost to this
    // render_id BEFORE the client can poll status, so the billing decision in
    // /api/compose/status reads the ENGINE from here and ignores the client's
    // ?quality / ?deducted params. For Fast, the intended cost mirrors the
    // watermark decision's paid-user resolution (isFreePlanFast): paid → 1,
    // free → 0. Premium engines are deterministic. Best-effort, never throws.
    let free15ContextStored = true
    // KINEO-FILME15-PERFEITO-2610: bind the final source and raw narration evidence
    // to the owner/render before status can expose the final MP4.
    if (quality === 'cinematic_ai' && (isSeedanceShortClaim(cinematicBirthClaim?.response) || kling4TrialEngineFromClaim(cinematicBirthClaim?.response) !== null) && cinematicBirthClaim?.response?.free15_gate_version === FREE15_GATE_VERSION) {
      const { storeFree15Gate } = await import('@/lib/free15GateServer')
      const { buildFree15CanonicalCaptions, FREE15_CANONICAL_CAPTION_TIMING } = await import('@/lib/free15CanonicalCaptions')
      // KINEO-FALA-DOS-PERSONAGENS-2511 — no filme falado o portão conhece a FALA escrita (e os 15 s do clipe), nunca a narração que não toca
      const textoDoPortao2511 = falaMontada2511 ? falasDoMotor2511.flat().map((l) => l.texto).join(' ') : scaledScript
      const captionElements = typeof calado0101 !== 'undefined' && calado0101 ? [] : buildFree15CanonicalCaptions({ script: textoDoPortao2511, audioSeconds: falaMontada2511 ? 15 : realAudioDuration, source, captionLanguage: language, idiomaDeSentido })
      const stored = await storeFree15Gate({ db: composeAdmin, secret: serviceRoleKey, userId: authenticatedUserId, renderId, state: {
        version: FREE15_GATE_VERSION, status: 'ready', source, captionElements, captionTiming: FREE15_CANONICAL_CAPTION_TIMING,
        ...(kling4TrialEngineFromClaim(cinematicBirthClaim?.response) !== null ? { minimumSeconds: 15 as const } : {}),
        captionEvidence: typeof falaMontada2511 !== 'undefined' && falaMontada2511 ? { ...captionEvidence, status: 'not_applicable' as const } : captionEvidence /* KINEO-FALA-DOS-PERSONAGENS-2511: a TTS do falado não toca */, attempted: false, reason: 'awaiting_final_assembly', updatedAt: Date.now(),
        ...(typeof calado0101 !== 'undefined' && calado0101 && { noCaptions: true, captionEvidence: null }),
        context: { asked: String(cinematicBirthClaim?.response?.prompt ?? body.topic ?? ''), narration: textoDoPortao2511, language },
      } })
      free15ContextStored = stored
    }
    const intentStored = await recordRenderIntent({
      renderId,
      userId: user.id,
      quality,
      cost: intendedCost,
    })
    const claimStored = await completeGenerationClaim(renderId, intendedCost)
    if (bilingual && claimStored) {
      try { await companionVoice(composeAdmin, authenticatedUserId, generationId) }
      catch { console.warn('[continuity-pilot] Spanish track unavailable') }
    }
    await registrarVersaoDaCasa({ userId: authenticatedUserId, generationId, renderId, quality, decisao: semLegenda, source }) // KINEO-SEM-LEGENDA-2026-10-06 — conta interna: versão gerada + RenderScript da versão B; cliente: nada
    await guardarFonteDoFilme({ userId: authenticatedUserId, generationId, renderId, quality, source }) // KINEO-META95-REFAZER-1910 — todo filme clássico (Seedance 1.5, Kling 2.5, Veo 3.1): o RenderScript exato, assinado, para "Refazer uma cena (grátis, 1×)"; nunca lança, resposta igual
    if (!free15ContextStored || (!intentStored && !claimStored) || (cinematicUpstreamDebited && !claimStored)) {
      return NextResponse.json(
        { error: 'Your render was accepted and is being recovered safely.', pending: true, retry_after_ms: 5000 },
        { status: 503 },
      )
    }

    // KINEO-CREATOMATE-QUOTA-METER-2026-08-10 — o medidor fica AQUI, e a
    // posição é o ponto inteiro. A primeira versão deste commit o colocou logo
    // depois do submit, ANTES de `broll_metrics`, `recordRenderIntent` e
    // `completeGenerationClaim` — a revisão adversarial derrubou: se a lambda
    // morresse dentro do medidor, o claim ficaria em `pending:` e a pessoa
    // passaria a receber "This render is already being submitted" com o render
    // pago e sem `render_id` para pollar. Fail-closed, o modo de falha que o
    // comentário de ordem 20 linhas acima existe para evitar — reintroduzido
    // por uma linha de instrumentação.
    //
    // Aqui não há mais nada a perder: todas as escritas de recuperação já
    // aconteceram e a única coisa depois disto é serializar a resposta. Ainda
    // assim o medidor tem teto de 6s próprio, porque durante um incidente o
    // Supabase é lento e o instrumento não pode virar latência para o usuário.
    // Throttle de 15 min por lambda; um e-mail por patamar por ciclo.
    await pedirCopiaLimpaNoCompose({ userId: authenticatedUserId, email: emailDaConta, renderMarcado: renderId, watermark: watermarkApplied, source }) // KINEO-COPIA-LIMPA-0712 — preserva o RenderScript da montagem aceita
    await checkCreatomateQuota(composeAdmin)

    const preview = previewClip && (early || previewCheck) && !filmeFalado2612
      ? firstLook(fonteDaPrevia0101, previewClip, watermarkApplied, early ? approved : await previewCheck) : null
    return NextResponse.json({
      render_id: renderId,
      ...(preview ? { first_look: preview } : {}),
      ...montagem2912(tempo.metadados(), inicioDaRota2212, aceito2912, audioDoClique.relato),
      quality,
      duration,
      voiceover_url: voiceoverUrl,
      persona_id: detectedPersonaId,
      ...(captionSelection.alignment ? { caption_alignment: captionSelection.alignment } : {}),
      // KINEO-TRIAL-WATERMARK-2026-09-07 — a tela para de adivinhar.
      watermark: watermarkApplied,
      // KINEO-CLAMP-FALADO-2026-08-28 — presente = o free cortou a duração;
      // o cliente mostra o aviso honesto em vez de deixar a pessoa achar que
      // o produto entregou errado.
      ...(freeDurationClamped ? { free_duration_clamped: freeDurationClamped } : {}),
    })
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error)
    console.error('[compose] unexpected error:', msg)
    // KINEO-COMPOSE-FALHA-COM-NOME-2026-09-22 — a exceção vira evento com nome (quem, motor, geração, estágio,
    // mensagem) e a resposta carrega `reason` + `detail`, para o ledger do cliente nunca mais sintetizar
    // `unreported_stage_failure` para uma falha que o servidor conhecia. ESPERADO (void antes do return morre na Vercel).
    await logComposeEvent('compose_failed', 'compose_unexpected_error', composeCtx.userId, {
      quality: composeCtx.quality,
      generation_id: composeCtx.generationId,
      stage: composeCtx.stage,
      message: msg.slice(0, 400),
      stack_head: error instanceof Error && error.stack ? error.stack.split('\n').slice(1, 4).join(' | ').slice(0, 400) : null,
    })
    return NextResponse.json(
      { error: 'Something went wrong while preparing the render.', reason: 'compose_unexpected_error', stage: composeCtx.stage, detail: msg.slice(0, 200), generationId: composeCtx.generationId },
      { status: 500 }
    )
  }
}
