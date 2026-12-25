import { directNarratedShots } from '@/lib/cinematic/shotFidelity'
import { retiredVideoModel, standardFilmSupported, unavailableFilm } from '@/lib/cinematic/newFilmPolicy'
import { checkedPair } from '@/lib/kidsCartoon/pair1312'
import { semFamosoNoTextoDoMotor2511 } from '@/lib/hollywood/realPeople' // KINEO-FAMOSO-FORA-DO-TEXTO-2511
import { narrationWordCount } from '@/lib/textLanguage' // KINEO-IDIOMAS-FORMATOS-2410
// Push #315 — Cinematic Mode: fal.ai Wan 2.1 AI video generation.
// Submits each scene to fal.ai queue (async), returns request IDs immediately.
// Client polls /api/cinematic-clip-status until all clips are ready, then
// hands off to /api/compose exactly like Fast Mode. Cost: 3 credits.
import { NextRequest, NextResponse } from 'next/server'
// KINEO-QUALIDADE-TODOS-MOTORES-2910 — shared quality and owner-bound continuation.
import { decidirQualidadeDoFilme, prepararQualidadeDoFilme, travarEstiloDoFilme, promptCurtoDoFilmeKling4, limitarPromptDoFilmeKling25, referenciaDaCena, FILM_QUALITY_VERSION } from '@/lib/cinematic/filmQuality'
import { prepararEpocaVisual, aplicarEpocaVisual } from '@/lib/cinematic/epocaVisual2411'
import { promptDaCenaKling4 } from '@/lib/cinematic/cenaKling4' // KINEO-CENA-PEDIDO-3010
import { eixosDoFilmeGratis, semEixoDoFilmeGratis } from '@/lib/cinematic/cenaKling4' // KINEO-REPETICAO-FREE15-1011 (linha própria)
import { KLING4_PROMPT_MAX } from '@/lib/cinematic/cenaKling4' // KINEO-ELENCO-CANONICO-0112 — o teto do plano do Kling 4 (a trava nunca o passa)
import { pedidoSoDeBichos, semGenteInventada0112, planoSoDeBichos, semFraseSoDeBichos0112, EVENTO_SO_BICHOS_0112 } from '@/lib/cinematic/elencoCanonico0112' // KINEO-FILTROS-2-3-0112 (b) — filme de bicho sem gente
import { generoDoNarradorPedido } from '@/lib/narration/generoDoNarrador0112' // KINEO-FILTROS-2-3-0112 (c) — o gênero do narrador pedido
import { planoComCloseSemMarca0112 } from '@/lib/cinematic/closeSemMarca0112' // KINEO-FILTROS-2-3-0112 (d) — close de relógio, placa ou documento sem marca nem letra
import { travarElencoCanonico, pedidoSemGente, planoComElencoCanonico, elencoCanonicoLigado, ELENCO_CANONICO_0112_VERSAO, EVENTO_ELENCO_CANONICO_0112, type ElencoCanonico } from '@/lib/cinematic/elencoCanonico0112' // KINEO-ELENCO-CANONICO-0112 [dono 01/12 18:49 "B: só construir"] — uma ficha por personagem, descritor fixo, sem gente na maquete
import { comSuperficieSemTexto } from '@/lib/cinematic/superficieSemTexto' // KINEO-CENA-PEDIDO-3010
import { comSuperficieNoPlano } from '@/lib/cinematic/superficieSemTexto' // KINEO-BALAO-SEM-LETRA-1111
import { semMarcoAnacronico } from '@/lib/cinematic/marcoAnacronico' // KINEO-MARCO-ANACRONICO-1111
import { lugarDasCenas, lugarAridoDosPlanos, comLugarDoFilme } from '@/lib/cinematic/pessoaDoPedido' // KINEO-LUGAR-UNICO-1111
import { KLING4_PLANO_FINAL, KLING4_PLANO_FINAL_VERSAO, planoFinalLigado, planoFinalEmMovimento } from '@/lib/kling4PlanoFinal' // KINEO-K4-PLANO-FINAL-1111
import { ELENCO_PROVA_DE_GENTE, provaDeGenteLigada, generoDoNomeDaFolha } from '@/lib/cinematic/provaDeGente' // KINEO-ELENCO-PROVA-DE-GENTE-1211
import { escalaDoPlano } from '@/lib/kling4PlanoVariado' // KINEO-K4-PLANO-FINAL-1111
import { TRIAL_PEDIDO_REFUSAL, TRIAL_PEDIDO_STATUS } from '@/lib/trialPedido' // KINEO-TRIAL-A-PEDIDO-0411
import { escritaLatina, conferenciaDaLeitura, elencoConferido, CONFERENCIA_ELENCO_VERSAO, EVENTO_CONFERENCIA_ELENCO } from '@/lib/cinematic/conferenciaDoElenco' // KINEO-SO-GENTE-NA-FICHA-0411
import { ancoraHerdadaDaCena } from '@/lib/cinematic/filmQualityReference' // KINEO-QUALIDADE-TODOS-MOTORES-2910
import { julgarStillDoFilme, stillFoiAprovado } from '@/lib/cinematic/filmQualityJudge'
import { loadFilmCompleteQuality } from '@/lib/filmComplete/server'
import type { FilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance'
import { readFilmQualitySnapshot } from '@/lib/filmComplete/qualityInheritance' // KINEO-QUALIDADE-TODOS-MOTORES-2910
import { KLING4_TRIAL_LIVE, kling4TrialEligible } from '@/lib/kling4TrialPolicy'
import { KLING4_TRIAL_MAX_SECONDS, KLING4_TRIAL_MAX_SECONDS_ENSAIO, kling4TrialTetoDaFala, kling4TrialClipSeconds, kling4TrialClipCostUsd } from '@/lib/kling4TrialPolicy' // KINEO-K4-GRATIS-20S-1711
import { submitKling4TrialVideo, orchestrateKling4Trial, buildKling4TrialInput, kling4TrialSceneDurations, kling4TrialClipTotal /* KINEO-K4-GRATIS-20S-1711 */, approvedKling4TrialStills, KLING4_DURACAO_PELA_VOZ, duracaoPelaVozLigada, type Kling4TrialResult } from '@/lib/kling4Trial' // KINEO-K4-DURACAO-PELA-VOZ-1311: + interruptor
import { reserveKling4Trial, recordKling4TrialFilm } from '@/lib/kling4TrialBudget'
import { roteiroFaladoNoPortao2511, falasDoRoteiroSemElenco2511, PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 } from '@/lib/cinematic/roteiroFalado2511' // KINEO-FALA-DOS-PERSONAGENS-2511 — o piso próprio do falado nos portões de tamanho
import { characterVoiceAvailable, drawnFilm2412 } from '@/lib/cinematic/characterVoiceAvailable'
import { bichoFalaLigado2412, bichoNoFilme2412 } from '@/lib/cinematic/bichoFala2412' // KINEO-BICHO-FALA-2412
import { EMAIL_DO_ENSAIO_2412, bichoForaDoDesenho2412, ensaioComoCliente2412, filhoteNoPedido2412, modoDaFolhaFalada2412, motivoDaFolha2412, recusaDaFolha2412 } from '@/lib/cinematic/desenhoFalado2412' // KINEO-DESENHO-FALA-PUBLICO-2412
import { elencoDoDialogo2412, elencoDoEpisodio2412, falaNoPlano2412, DIALOGO_VIRA_2412_VERSAO } from '@/lib/cinematic/dialogoVira2412' // KINEO-DIALOGO-VIRA-FALA-2412
import { registroDaFala2412 } from '@/lib/cinematic/falaPerdida2412' // KINEO-DIALOGO-VIRA-FALA-2412
import { enviarSoFalado2412, falaExigidaNoPedido2412, paradasDaFala2412, pararSemFala2412, PARADAS_LIMITE_2412 } from '@/lib/cinematic/paradaDaFala2412' // KINEO-DIALOGO-VIRA-FALA-2412
import { lerRazaoDaTela2412, razaoDaTela2412 } from '@/lib/create/dialogoIndisponivel' // KINEO-DIALOGO-VIRA-FALA-2412
import { FALA_DOS_PERSONAGENS_2511, FALA_DOS_PERSONAGENS_2511_VERSAO, falaDosPersonagensLigada, vozPedida2511, lerFalas2511, vozDaFicha2511, geminiFaladoDoKling4, falaSemAspasLigada, FALA_SEM_ASPAS_3011, admitirFalantes2511, nomesDaFala2511, type MarcadorDaFala2511 } from '@/lib/cinematic/falaDosPersonagens2511' // KINEO-FALA-DOS-PERSONAGENS-2511 — o modo "personagens falam" (só a casa)
import { ensaioDaFala2611, descricoesDasMarcas2611 } from '@/lib/cinematic/falaDosPersonagens2511' // KINEO-FALA-NO-ENSAIO-2611 — o dry_run da casa prevê o falado
import { motorDoFilmeGratis2511 } from '@/lib/cinematic/chaveDoMotor2511' // KINEO-TOMADA-DO-MOTOR-2511 — o motor do filme grátis sem deploy
import { DESENHO_FICHA_ROTA_0312, DESENHO_FICHA_ROTA_0312_VERSAO, decidirDesenhoFicha0312 } from '@/lib/cinematic/desenhoFichaRota0312' // KINEO-DESENHO-FICHA-ROTA-0312
import { FILME_15S_SEM_H3_0212, FILME_15S_SEM_H3_0212_VERSAO, FILME_15S_USD_POR_S_0212, filme15sSemH3Ligado, portaDoFilme15s0212, ordemDaPorta0212, kling4DaPortaCabe0212, type PortaDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212
import { reservarKling4DaPorta0212, kling4DaPortaHoje0212, gravarSeloDoFilme15s0212 } from '@/lib/cinematic/filme15sSemH30212Server' // KINEO-FILME-15S-SEM-H3-0212
import { cobrancaDoNascimento0212, seloDoNascimentoH3_0212 } from '@/lib/cinematic/filme15sSemH30212' // KINEO-FILME-15S-SEM-H3-0212 etapa 2
import { FATIA_16S_SEM_H3_0612, portaFatia16s0612, tentarRitmoFatia16s0612, adaptarEntradaGemini16x9_0612, relatoEnsaioFatia16s0612, type PortaFatia16s0612, type EntradaGemini16x9_0612 } from '@/lib/cinematic/fatia16sSemH30612' // KINEO-FATIA-16S-SEM-H3-0612
import { ASSINANTE_SEM_H3_0712_EVENTO, assinanteSemH3Ligado0712, decidirRitmoAssinante15s0712, insistirNoEncaixeAssinante0712, planoFalaLongaAssinante0712, decidirBloqueioH3Assinante0712, relatoEnsaioAssinanteSemH3_0712 } from '@/lib/cinematic/assinanteSemH3_0712' // KINEO-ASSINANTE-SEM-H3-0712
import { KLING4_16X9_RESERVA_0612, kling4Reserva16x9Ligada0612, validarReservaKling4_16x9_0612 } from '@/lib/cinematic/kling4Reserva16x9_0612' // KINEO-KLING4-16X9-SEM-H3-0612
import { gravarSeloDoFilmeGratis2511 } from '@/lib/kling4TrialBudget' // KINEO-GEMINI-NA-ESTEIRA-2511 [revisora 25/11, conserto 1]
import { approvedShortPace } from '@/lib/kling4TrialScript'
import { MAX_NEW_FILM_SECONDS } from '@/lib/create/publicFilmControls1112' // ROTEIRO-LONGO-2312
import { letrasEnchem, palavrasNoRitmo } from '@/lib/create/falaDoFilmeGratis' // FALA-GRATIS-ANTES-2312
import { medirFalaDoKling4Trial as medirFalaK4Crua } from '@/lib/kling4TrialScript' // KINEO-K4-SEMPRE-0511 [TRAVA 8.2 — fundador 05/11 "vai"]
import { K4_REGUA_DO_FECHO_1911, reguaDoFechoLigada } from '@/lib/kling4TrialEncaixe' // KINEO-REGUA-DO-FECHO-1911
import { FALA_GRATIS_EVENTO_2212, acelerarNoGratis2212, desfechoDaFala2212, falaDoGratis2212, ritmoDoGratis2212, roteiroEscritoPorNos2212 } from '@/lib/cinematic/falaLongaGratis2212' // KINEO-FALA-LONGA-GRATIS-2212
import { encaixarFalaNoKling4, ENCAIXE_FALHOU_EVENTO, type EncaixeK4 } from '@/lib/kling4TrialEncaixe' // KINEO-K4-SEMPRE-0511 · KINEO-K4-ENCAIXE-MOTIVO-1111: ENCAIXE_FALHOU_EVENTO
import { kling4TrialEngineFromClaim } from '@/lib/kling4TrialClaim'
import { kling4GratisPassaNaTrava } from '@/lib/kling4GratisTravaServer' // KINEO-TRAVA-K4-GRATIS-1111
import { kling4GratisDentroDoTeto } from '@/lib/kling4GratisTetoServer' // KINEO-TETO-K4-GRATIS-1111
import { kling4TetoEhRobo, retomadaDoGratisSemH3_1012 } from '@/lib/kling4GratisTeto' // KINEO-RETOMADA-SEM-H3-1012
import { novaTentativaDoGratis1412, reservarNovaTentativaDoGratis1412 } from '@/lib/kling4GratisNovaTentativa1412Server' // KINEO-NOVA-TENTATIVA-GRATIS-1412
import { medirFalaDoKling4Trial, type FalaK4 } from '@/lib/kling4TrialScript' // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "2 c"]
import { fixedCharacterEnabled, fixedCharacterReference, referenceRehearsal } from '@/lib/cinematic/kling4PersonagemFixo'
import { KLING4_REFERENCE_MODEL, type Kling4CharacterReference } from '@/lib/kling4Trial'
import { aberturaAprovada2212 } from '@/lib/cinematic/aberturaAprovada2212' // IMAGEM-APROVADA-2212
import { Kling4TrialRefusedError } from '@/lib/kling4Trial' // KINEO-FILME-15S-SEM-H3-0212 — o teto do Kling 4 da porta sai pela recusa (a reserva H3 de hoje, sem cobrança do Kling 4)
import { GEMINI_NA_ESTEIRA_2511, GEMINI_NA_ESTEIRA_2511_VERSAO, GEMINI_ENVIO_EVENTO, GEMINI_OMNI_REF_MODEL, GEMINI_OMNI_REF_USD_PER_S_720P, GeminiRecusadoNoEnvio, geminiDoKling4, ajustarPromptRefBicho0412, geminiNaEsteiraLigado, geminiRefNaturalLigada, GEMINI_REF_NATURAL_3011, submitGeminiTrialVideo, type EntradaDoGemini, geminiDoGratis0212, TRIAL_OMNI_0212, TRIAL_OMNI_0212_VERSAO, ehModeloGeminiDoGratis, type EntradaGeminiSimples } from '@/lib/cinematic/geminiNaEsteira2511' // KINEO-GEMINI-NA-ESTEIRA-2511 · KINEO-TRIAL-OMNI-0212
import { aplicarOmni15Nota95_0812, falaSemRotuloLigada0812, rotulosDeFalante0812, semRotulosDeFalante0812 } from '@/lib/cinematic/omni15Nota95_0812' // KINEO-OMNI15-NOTA95-0812
import { acaoInteiraNoGemini2412 } from '@/lib/cinematic/acaoInteira2412' // KINEO-ACAO-INTEIRA-NO-GEMINI-2412
import { inspectFinalShots } from '@/lib/cinematic/finalShotAudit'
import { ELENCO_E_FIGURINO_2411, FIGURINO_DO_PEDIDO_2411, elencoEFigurinoLigado, elencoComNomeCompleto, aceitaPapelSemPista, fichaComDescricaoDoPedido, relatoDoElenco2411, medidaDaLeitura2411, medidaDaRegra2411, type MedidaDaLeitura2411, ELENCO_E_FIGURINO_2411_VERSAO } from '@/lib/cinematic/elencoEFigurino2411' // KINEO-ELENCO-E-FIGURINO-2411
import { FOLHA_DA_REFERENCIA_2411, folhaDaReferenciaLigada, folhaServeAReferencia2411, retratoDaReferencia2411 } from '@/lib/cinematic/folhaDaReferencia2411' // KINEO-FOLHA-DA-REFERENCIA-2411
import { LEITOR_DO_ELENCO_2411, LEITOR_DO_ELENCO_2411_VERSAO, elencoDoLeitor2411, prepararPapeisVisuais2411 } from '@/lib/cinematic/elencoEFigurino2411' // KINEO-LEITOR-DO-ELENCO-2411
import { velocidadeLigada, FOLHA_ADIANTADA_3011, chaveDaFolha, novoCadernoDeFolhas, novasVagasDaFolha, FOTOS_COM_FOLHA_3011 } from '@/lib/velocidade3011' // KINEO-VELOCIDADE-3011 — a folha de personagem sai junto com as fotos-base
import { FICHA_SEM_NOME_2511, fichaSemNomeLigada } from '@/lib/cinematic/fichaSemNome2511' // KINEO-FICHA-SEM-NOME-2511
import { JUIZ_DA_FOLHA_2411, JUIZ_DA_FOLHA_2411_VERSAO, juizDaFolhaLigado, julgarAFolha, lerAFolha, retratoSemFolhaReprovada2411, type RelatoDaFolha, FORMA_DA_FOLHA_2511, formaNoFilme } from '@/lib/cinematic/juizDaFolha2411' // KINEO-JUIZ-DA-FOLHA-2411 · KINEO-FORMA-NOS-FILMES-2511
import { QUEM_APARECE_2511, quemApareceLigado, lerQuemAparece, presencaPorPlano, presencaDe as presencaDe2511, relatoQuemAparece, pisoDaPresenca, citadosPeloNome, type ChamadaDePresenca, type PresencaDosPlanos, type PisoDaPresenca } from '@/lib/cinematic/quemAparece2511' // KINEO-QUEM-APARECE-2511
import { REFERENCIA_UNICA_2411, FRASE_SEGUNDA_PESSOA, admitirReferenciaUnica2411, admitirReferenciaComDesenho0312 /* KINEO-DESENHO-FICHA-ROTA-0312 */, relatoReferenciaUnica, relatoClienteSemReferencia2411, entradaDoJuiz2411, type ReferenciaUnica2411, type MotivoClienteSemReferencia2411 } from '@/lib/cinematic/referenciaUnica2411' // KINEO-REFERENCIA-UNICA-2411 · KINEO-REFERENCIA-UNICA-HUMANO-2411
import { KLING4_PAID_LIVE } from '@/lib/kling4PaidPolicy'
import { kling4PaidCredits, kling4PaidFalExtrasMilliUsd, kling4PaidBudget } from '@/lib/kling4PaidPricing'
import { isKling4PaidFilmSeconds, prepareKling4PaidFilm, kling4PaidFallbackPrompts } from '@/lib/kling4PaidFilm'
import { usaReguaDoKling4Pago, falaDoKling4Pago, vozPinadaDoKling4Pago, hostVoiceDoKling4Pago, reguaDoKling4Pago, segundosDoFilmeNaReguaDeDuracao, type ReguaDoKling4Pago } from '@/lib/kling4PaidSilence' // KINEO-K4-PAGO-SILENCIO-0211 — o Kling 4 pago de 15 s é UM clipe com a fala inteira, julgado na voz da montagem
import { reserveKling4Promo, verifyKling4PromoReservation, recordKling4PaidUse } from '@/lib/kling4PromoServer'
import { claimKling4PaidSlot, finishKling4PaidSlot } from '@/lib/kling4PaidQueue'
import { ensureKling4PromoBudgetToday } from '@/lib/kling4PromoCarry'
import { creditCostFor, creditCostForDuration, type Quality } from '@/lib/credits/engineCost'
import { isConfirmedFounder, isInternalEmail } from '@/lib/internalAccounts'
import { selectedFilmLook } from '@/lib/cinematic/filmLook2511Server'
import { comPeloFacialDoTexto } from '@/lib/cinematic/peloFacialDoTexto' // KINEO-PELO-FACIAL-DO-TEXTO-1211
import { KLING4_PLANO_DA_FALA_1911, planoDaFalaLigado, REGRA_DO_PLANO_DA_FALA, secoesParaODescritor, descricoesPorSecao, topicoComoDado, descricoesCompletas } from '@/lib/kling4PlanoDaFala1911' // KINEO-PLANO-DA-FALA-1911 (A1)
import { soSemFicha, cenaTemFicha, prazoDoA1A2, A1A2_ESPERA_DO_DESCRITOR_MS, A1A2_REESCRITA_MS, PLANO_DA_FALA_EVENTO, KLING4_PLANO_DA_FALA_VERSAO, comFichaPeloCaminhoNovo, PLANO_DA_FALA_COM_FICHA_0312, PLANO_DA_FALA_COM_FICHA_0312_VERSAO, acaoDaMetadeVale, acoesDasMetades2312, ACAO_DA_METADE_ESPERA_MS, ACAO_DA_METADE_NOMES_MS, ACAO_DA_METADE_2312_VERSAO, type PrazoDoA1A2 } from '@/lib/kling4PlanoDaFala1911' // [revisor 19/11, "pode com condição"] modo só sem ficha, prazo e rastro do A1/A2
import { KLING4_DESCRITOR_FORTE_1911, MODELO_DO_DESCRITOR_FORTE, A2_TETO_DO_JUIZ_MS, A2_EVENTO, promptsDeCenaInteira, topicoDoDescritorA2, planosComNomeProprio, revisarPlanosA2, custoDoUso } from '@/lib/kling4PlanoDaFala1911' // KINEO-DESCRITOR-FORTE-1911 (A2)
import { descricoesSemRosto, descricaoSemRosto, rostoNaDescricao, SEM_ROSTO_MOTIVO } from '@/lib/kling4PlanoDaFala1911' // KINEO-SEM-ROSTO-2011 — a descrição do A1/A2 no modo sem rosto passa pela troca da cena
import { CAMERA_NO_DESLOCAMENTO_2511, cameraNoDeslocamentoLigado, REGRA_DA_CAMERA_2511 } from '@/lib/kling4PlanoDaFala1911' // KINEO-CAMERA-NO-DESLOCAMENTO-2511
import { REGRA_DO_PLANO_DA_FALA_COM_CAMERA_2511, CAMERA_POR_SECAO_2511_VERSAO, CAMERA_NO_DESLOCAMENTO_2511_VERSAO } from '@/lib/kling4PlanoDaFala1911' // KINEO-CAMERA-POR-SECAO-2511
import { contaDaCasaExata as contaDaCasaExataCamera2511 } from '@/lib/internalAccounts' // KINEO-CAMERA-NO-DESLOCAMENTO-2511 — a casa EXATA
import { sistemaPorSecao, notaDoEspaco, secoesQueNaoCabem } from '@/lib/kling4PlanoDaFala1911' // [ensaio A2 19/11] sem câmera nomeada; a seção que não coube é pedida de novo
import { promptMostraOSujeito, comSujeitoNaCena, sujeitoDoFilme, sujeitoExigidoNoUltimo } from '@/lib/cinematic/sujeitoObrigatorio' // [ensaio A2 19/11] o sujeito do pedido no último plano do A2 · [2º ensaio] só o sujeito do FILME (1ª ou última fala o cita)
import { FICHA_REPROVADA_NO_HOJE_2011, fichaReprovada } from '@/lib/cinematic/fichaReprovada1911' // KINEO-FICHA-REPROVADA-NO-HOJE-2011
import { fichaReprovadaLigada, FICHA_REPROVADA_1911, fichaQueVaiAoMotor, FICHA_REPROVADA_EVENTO, referenciaSemFicha, limiteDaImagem } from '@/lib/cinematic/fichaReprovada1911' // KINEO-FICHA-REPROVADA-1911 — ficha reprovada pelo juiz não vai ao motor
import { vozQueCabe, vozQueCabeLigada, VOZ_QUE_CABE_3011 } from '@/lib/vozQueCabe3011' // KINEO-VOZ-QUE-CABE-3011
import { TETO_COM_A_FRASE_3011, acaoAteOFimLigada, ACAO_ATE_O_FIM_3011, planosComAcaoAteOFim, planosComLimpezaFinalV8 } from '@/lib/acaoAteOFim3011' // KINEO-ACAO-ATE-O-FIM-3011 · KINEO-LIMPEZA-FINAL-V8-1012
import { linguaDaNarracao, linguaPelaEscritaLigada, LINGUA_PELA_ESCRITA_3011 } from '@/lib/linguaPelaEscrita3011' // KINEO-LINGUA-PELA-ESCRITA-3011
import { fichaSoOndeCita, fichaSoOndeCitaLigada, FICHA_SO_ONDE_CITA_3011, FICHA_SO_ONDE_CITA_EVENTO, elencoDepoisDoPasse, type RelatoFichaSoOndeCita, UM_ROSTO_POR_PAPEL_1012, umRostoPorPapelLigado, presencaSemUmRosto1012 } from '@/lib/cinematic/fichaSoOndeCita3011' // KINEO-FICHA-SO-ONDE-CITA-3011
import { KLING4_PLANO_POR_SECAO, KLING4_PLANO_POR_SECAO_VERSAO, planoPorSecaoLigado, planosPorSecao } from '@/lib/kling4QuatroPlanos' // KINEO-K4-PLANO-POR-SECAO-1111
import { comSujeitoNasMetades } from '@/lib/kling4QuatroPlanos' // KINEO-SUJEITO-APARENCIA-1311 (b)
import { KLING4_PLANO_VARIADO, KLING4_PLANO_VARIADO_VERSAO, planoVariadoLigado, planosComEscalaVariada } from '@/lib/kling4PlanoVariado' // KINEO-K4-PLANO-VARIADO-1111
import { S25_PUBLIC, enginePaused, engineRetired, engineRetiredForHouse, engineOffered, ENGINE_RETIRED_EVENT, ENGINE_RETIRED_REASON } from '@/lib/engineLaunch' // KINEO-VEO-DESLIGA-1711: engineRetiredForHouse
import { seedance15sVisible } from '@/lib/engineLaunchAccess' // KINEO-SEEDANCE-15S-2026-09-29
import { S25_PAID_ONLY_EVENT, S25_PAID_ONLY_MESSAGE, S25_PAID_ONLY_REASON, s25UpgradeHref } from '@/lib/engineLaunch' // KINEO-S25-ABRE-2026-10-06
import { s25AccessFor } from '@/lib/s25Access' // KINEO-S25-ABRE-2026-10-06 — o 2.5 só para quem paga (isPayingPlan), recusa antes do débito
import { isPayingPlan } from '@/app/api/admin/_shared/mrr' // KINEO-OMNI-PAGANTE-35S-0612 — mesma régua de plano pago ativo do servidor (exclui free, *_trial e pacote avulso)
import { isActivePartner } from '@/lib/partnerAccess' // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09 — e para o parceiro ativo em cortesia (fundador, 09/10: "pode abrir tudo para ele fazer o que ele quiser dentro")
import { duracoesCurtasVisible } from '@/lib/engineLaunchAccess' // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29
// [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-ESTRELA-DO-FILME-2026-09-29 — as fotos do rosto viram o protagonista:
// a régua pura (quem, motor, preço ANTES do débito, quais cenas, o pedido ao edit) e o servidor (assinar, gerar, moderar). [KINEO-ESTRELA-DO-FILME-2026-09-29]
import { estrelaVisible } from '@/lib/engineLaunchAccess' // KINEO-ESTRELA-DO-FILME-2026-09-29
import { h3maxVisible } from '@/lib/engineLaunchAccess' // KINEO-H3MAX-2026-10-13
import { h3TurboNoFilmePadrao } from '@/lib/engineLaunchAccess' // KINEO-H3-TURBO-0511
import { H3_TURBO_I2V_MODEL, H3_TURBO_T2V_MODEL } from '@/lib/classicSceneRetry' // KINEO-H3-TURBO-0511 · KINEO-SEEDANCE-SAI-1111: H3_TURBO_T2V_MODEL
import { inRepairPilot, repairDirections } from '@/lib/cinematic/sceneRepair'
import { promptH3EmPe0612 } from '@/lib/cinematic/quadroEmPeH30612' // KINEO-QUADRO-EM-PE-H3-0612
import { OMNI_MULTIBLOCO_0612, montarEnsaioOmniMultiBloco0612 } from '@/lib/cinematic/omniMultiBlocoRota0612' // KINEO-OMNI-MULTIBLOCO-ROTA-0612
import { custoEm1080_2412 } from '@/lib/cinematic/hd1080Omni2412' // KINEO-HD1080-2412
import { decidirHd1080_2412, hd1080Aberto2412, sobretaxaHd1080_2412 } from '@/lib/create/hd1080Filme2412' // KINEO-HD1080-2412
import { despacharOmniMultiBloco0612, extrairReferenciasMultiBloco0612, untimedAuditSummary, type DespachoOmniMultiBlocoResultado0612 } from '@/lib/cinematic/omniMultiBlocoDespacho0612' // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612
import { aplicarG2NaPrimeiraLinhaOmni0812, OMNI_HERANCA_SEGUNDO_0812 } from '@/lib/cinematic/motoresGuias0812' // KINEO-MOTORES-GUIAS-0812 · KINEO-LONGO-JA-1112 G7
import { OMNI_MULTIBLOCO_PAGANTE_35S_0612, OMNI_PAGANTE_35S_EVENTO, OMNI_PAGANTE_35S_MAX_SEGUNDOS, OMNI_PAGANTE_35S_MIN_SEGUNDOS, montarEnsaioOmniPagante35s0612, montarEventoOmniPagante35s0612, resolverDesfechoDespachoMultiBloco0612, resolverViaMultiBloco0612 } from '@/lib/cinematic/omniPagante35s0612' // KINEO-OMNI-PAGANTE-35S-0612
import { reguaDoMultiBloco0912, vaiEmBlocos0912, palavrasAlvoDoMultiBloco0912, maxPalavrasDoMultiBloco0912, imagemUtilDoMultiBloco0912, faixaDoEscritorMultiBloco0912, faixasPorCenaMultiBloco0912, pisoDoEscritorEmBlocos0912, cabeNoMultiBloco0912, mensagemRoteiroLongoMultiBloco0912, MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912 } from '@/lib/cinematic/reguaMultiBloco0912' // KINEO-REGUA-MULTIBLOCO-0912 · KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912
import { HERANCA_DO_PERSONAGEM_0612, combinarReferenciasEpisodio2_0612, herancaPersonagemAtiva0612, lerSeriesParentVideoId0612, relatoEnsaioHeranca0612, type HerancaDoPersonagem0612 } from '@/lib/cinematic/herancaPersonagem0612' // KINEO-HERANCA-DO-PERSONAGEM-0612
import { carregarHerancaDoFilme1_0612 } from '@/lib/cinematic/herancaPersonagemServer0612' // KINEO-HERANCA-DO-PERSONAGEM-0612
import { CARTOON_DUAS_PORTAS_0612, CARTOON_TIPO_POR_ID_0612, filtrarQuadrosReprovadosIdentidadeCartoon0612, garantirEscolhidoNoPlanoCartoon0612, referenciasCartoonParaBlocos0612, relatoEnsaioCartoonDuasPortas0612, resolverPortaCartoon0612 } from '@/lib/cinematic/cartoonDuasPortas0612' // KINEO-CARTOON-DUAS-PORTAS-0612
import { decideEstrelaRequest, estrelaPedida, estrelaSobretaxa, estrelaFingerprintSuffix, formatoComEstrela, fichaDaEstrela, planoDaEstrela, promptRetratoEstrela, relatoDaEstrela, motorDaEstrela, ESTRELA_VERSION } from '@/lib/estrelaDoFilme' // KINEO-ESTRELA-DO-FILME-2026-09-29
import { assinarFotosDaEstrela, gerarStillsDaEstrela, ESTRELA_STILL_USD } from '@/lib/estrelaServer' // KINEO-ESTRELA-DO-FILME-2026-09-29
import { mentionsContemporaryFigure } from '@/lib/hollywood/router' // KINEO-ESTRELA-DO-FILME-2026-09-29 — celebridade atual nomeada + estrela = recusa
import { isMultiBlockDuration } from '@/lib/standardDurations'
import { checarDuracao, checarFalaDoFilmeCurto, supportedDurationsFor, mensagemDaRecusaDeDuracao, scriptTooLongForShortFilmMessage } from '@/lib/durationByEngine' // KINEO-SEEDANCE-15S-2026-09-29
import { SEEDANCE_SHORT_SECONDS, SEEDANCE_SHORT_CLIPS, seedanceShortSpeechSeconds, seedanceShortClipSeconds, isSeedance15 } from '@/lib/durationByEngine' // [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29
import { rostoFixoNoFilme15 } from '@/lib/filmes/filme15RostoFixo' // KINEO-FILME15-ROSTO-2610
import { elencoDoFilme15, protagonistaEmTodaCena, ORDEM_DO_PROTAGONISTA } from '@/lib/filmes/filme15Elenco' // KINEO-FILME15-ELENCO-2610
import { ritmoDaVozNoIdioma, fatorDoRitmoDoIdioma, ritmoDoFilmeCurto } from '@/lib/durationByEngine' // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-RITMO-POR-IDIOMA-15S-2026-09-29
import { SEEDANCE_720P_USD_PER_SECOND } from '@/lib/fastAiClips' // [TRAVA 8.2 — "vai" do 3x6] preço por segundo do Seedance 720p sem áudio (só o ensaio de $0 o mostra)
// sprint-v1v4 #27 — a MESMA funcao de resgate que o seletor usa desde a #13.
// Gate de servidor e gate de UI sao um PAR (licao ja registrada no
// GenerateClient): se a tela oferece um desvio ANTES do clique, a recusa
// DEPOIS do clique tem que oferecer o MESMO desvio, pela MESMA regra — senao
// as duas superficies contam historias diferentes para a mesma pessoa.
import { planoDeResgate } from '@/lib/engineAffordability'
import { createClient } from '@/lib/supabase/server'
import { createClient as createAdminClient, type SupabaseClient } from '@supabase/supabase-js'
import { PARKED_EVENT, PARKED_MESSAGE, PARKED_VERSION, decidirEstacionamento, pedidoEstacionavel } from '@/lib/filaQuedaFal' // KINEO-FILA-QUEDA-FAL-2810 — fal sem saldo/capacidade: o filme é estacionado, não perdido
import { anexarFixDaRecusa } from '@/lib/recusaBotao' // KINEO-RECUSA-BOTAO-3110 — a recusa vira botão (lib pura, a mesma que o cliente lê)
import { falaLongaTrancada2212 } from '@/lib/cinematic/falaLongaGratis2212' // KINEO-FALA-LONGA-GRATIS-2212 (trava)
import { estornoPorSaldo } from '@/lib/cinematic/resfriamentoSaldo' // KINEO-RESFRIAMENTO-SALDO-1111
import { alertarFundadorFalSemSaldo } from '@/lib/filaQuedaFalServer' // KINEO-FILA-QUEDA-FAL-2810 — alarme horário do fundador (fora do finalizador: ele tem guardião próprio)
// KINEO-SALVAGE-2026-08-17 — fingerprint da retomada + status-check das cenas
// guardadas (mesmo padrão do cinematic-clip-status).
import { createHash } from 'crypto'
import { AsyncLocalStorage } from 'node:async_hooks'
import { writeServerEvent } from '@/lib/serverEvents'
import { fichaAntesDoRenderLigada, refazerPlanoDaFicha, juizLeuOMesmoTexto, FICHA_ANTES_EVENTO } from '@/lib/cinematic/fichaAntesDoRender1311' // KINEO-FICHA-ANTES-DO-RENDER-1311
import { FICHA_POR_PLANO_2011, fichaPorPlanoLigada, novaFichaCortada, guardarFichaCortada, elencoSemFichaCortada } from '@/lib/cinematic/fichaAntesDoRender1311' // KINEO-FICHA-POR-PLANO-2011 · [rv21] o corte não volta pela trava nem pela folha
import { waitUntilDaRequisicao } from '@/lib/posResposta' // KINEO-FICHA-ANTES-DO-RENDER-1311 (C1)
import { atributosLigados, atributosEmTodoPlano, ATRIBUTOS_EVENTO } from '@/lib/cinematic/atributosDoPedido1311' // KINEO-ATRIBUTOS-DO-PEDIDO-1311
import { estadoNegadoLigado, estadoNegadoNoFilme, ESTADO_NEGADO_EVENTO } from '@/lib/cinematic/estadoNegado1311' // KINEO-ESTADO-NEGADO-1311
import { escopoDaHistoriaReal, obraRealNoElenco, genteNomeadaDoAutor, nomesDaGenteNomeadaDoAutor, historiaTemEpoca, PAPEL_E_O_NOMEADO_1411 } from '@/lib/cinematic/historiaReal1411' // KINEO-HISTORIA-REAL-1411
import { nomesPersonificados } from '@/lib/cinematic/seresFieis' // KINEO-HISTORIA-REAL-1411
import { iniciarJuizDoPlano, esperarJuizDoPlano, planoDoEnvio, JUIZ_PLANO_EVENT, type JuizPlanoVeredito } from '@/lib/juizDoPlano' // KINEO-JUIZ-PLANO-0111 [TRAVA 8.2 — vai do fundador 01/11 "concordo vai"] — juiz do plano v2 (perguntas sim/não sobre o texto que foi à fal), SÓ OBSERVAR, depois do envio
import { FREE_WEEKLY_FILM_ADMITTED_EVENT, FREE_WEEKLY_FILM_COUNTRY_EVENTS, FREE_WEEKLY_FILM_EXCLUSIVE_REFUSED_EVENT, FREE_WEEKLY_FILM_IN_USE_MESSAGE, FREE_WEEKLY_FILM_QUALITY, FREE_WEEKLY_FILM_SECONDS, FREE_WEEKLY_FILM_WINDOW_MS, freeWeeklyCountryMatches, freeWeeklyFilmAdmissible, freeWeeklyFilmEligibility, freeWeeklyFilmExclusive } from '@/lib/freeWeeklyFilm' // KINEO-E4-SAIDA-B-2026-09-29 [TRAVA 8.2]
import { paisDoRequest, REGION_PAID_ONLY_REFUSAL, REGION_PAID_ONLY_TRIAL_STATUS } from '@/lib/freeFilmPolicy' // KINEO-E4-SAIDA-B-2026-09-29
import { REGION_FREE_FILM_IN_USE_MESSAGE, REGION_FREE_FILM_LIVE, REGION_FREE_FILM_QUALITY, REGION_FREE_FILM_REFUSAL, REGION_FREE_FILM_REFUSED_EVENT, REGION_FREE_FILM_SECONDS, REGION_FREE_FILM_USED_EVENT, regionFreeFilmAdmissible, regionFreeFilmEligibility, regionFreeFilmExclusive } from '@/lib/freeFilmPolicy' // KINEO-SAIDA-REGIAO-2026-10-07
import { regionFreeFilmEligibilityFor, regionFreeFilmNeedsGrantRead } from '@/lib/freeFilmPolicy' // KINEO-DECISOES-PRECO-3110 [TRAVA 8.2 — vai do fundador 31/10 "1 sim, 2 não, 3 sim, 4 sim"]
import { readRegionFreeFilmGrantOnRecord } from '@/lib/regionFreeFilmGrant' // KINEO-DECISOES-PRECO-3110
import { SCENE_WRITER_INPUT_MAX_CHARS } from '@/lib/analyzeLimits' // V3-ESCRITOR-LE-O-BRIEFING-2026-09-23
// KINEO-353A — classificacao pura da falha de cena (sem rede, sem banco).
import {
  classifyProviderFailure,
  accepted as acceptedScene,
  providerSpendPossible,
  safeLogFields,
  type ReasonClass,
  type SceneOutcome,
} from '@/lib/cinematic/sceneDisposition'
import { notAttempted as notAttemptedScene, failed as failedScene } from '@/lib/cinematic/sceneDisposition' // KINEO-K4-DESPACHO-0211 — ledger do despacho do Kling 4 pago (linha própria)
// KINEO-FAL-SALDO-ALERTA-2026-09-28 — o alarme de saldo é UM só, em lib/falAlert (a cópia local com o e-mail cravado
// e o throttle na memória da lambda morreu). looksExhausted segue a classe de sceneDisposition.
import { alertDispatchDefect, alertFalExhausted, looksExhausted } from '@/lib/falAlert'
// KINEO-353A.1 — a orquestracao (retry, fallback de modelo, vetor por cena)
// vive num modulo importavel para o teste de contrato exercitar ESTA logica.
import {
  buildContextualSafeVisualPrompt,
  dispatchOneSceneWithSafeVisualRetry,
  hasRenderableClassicScene,
  invarianteFecha,
  montarPlano,
  resumirPlano,
  type AttemptRecord,
} from '@/lib/cinematic/dispatchScenes'
import { resolveVerbatimSegments } from '@/lib/cinematic/verbatimBeats'
import { seedanceShortMarkedScenes } from '@/lib/durationByEngine' // [TRAVA 8.2 — "vai" do 15 s] KINEO-CONTAGEM-FALA-15S-2026-09-29 (linha própria: a rota só GANHA linhas)
import { decidirPlanoDeBroll } from '@/lib/cinematic/planoDeBroll' // [TRAVA 8.2 — vai do fundador 16/10 "vai nos 2"] KINEO-TRILHA-15S (linha própria)
import { checarFalaCurtaDoMotor, scriptTooLongForShortFilmMessageDoMotor, pistasDosTrechos } from '@/lib/durationByEngine' // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 (linha própria)
import { describeScenesCovered, completeSceneDescriptions, hasSpeechArtifacts, type DescriptionCoverage } from '@/lib/cinematic/sceneDescriptions' // [TRAVA 8.2] KLING25-DESCRICOES-2026-09-28
import { kling25FootageNeeded, kling25ShotCount, kling25SceneSeconds, kling25ClipsUsd, kling25WriterBudget, kling25AlignBudget, kling25AverageShotSeconds, kling25VerbatimPlan, kling25VisualHint, kling25SceneWordStarts, kling25PlanPace, kling25WordsFit, KLING25_CLIP_LOSS_SECONDS, kling25ApplyShotAxis, kling25StripShotAxis } from '@/lib/cinematic/klingShots' // KINEO-KLING25-PLANOS-5S-2026-09-28 · KINEO-KLING25-VARIEDADE-2026-09-28
import { resolveCharacterVoice } from '@/lib/hollywood/characterVoice'
import { veoVerbatimPlan, veoVisualHint, veoSceneSeconds, veoAssignedWords, veoClipsUsd, veoApplyShotAxis, veoStripShotAxis, veoFilmSeconds } from '@/lib/cinematic/veoShots' // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — só wantsVeo
import { veoFootageNeededAI, veoShotCountAI, veoAverageShotSecondsAI, veoAiPlan, VEO_MAX_SHOTS } from '@/lib/cinematic/veoShots' // [TRAVA 8.2] VEO-MODO-IA-2026-09-29 — só wantsVeo && !verbatim (linha própria: a rota só GANHA linhas)
import { veoMaxShots, veoMarkedBeats, veoMarkedPlan } from '@/lib/cinematic/veoShots' // [TRAVA 8.2] VEO-MARCADO-2026-09-29 — só wantsVeo && verbatim && parsedScript.segments.length > 0 (linha própria: a rota só GANHA linhas)
import { detectarPlanoNaRota0612 as detectShotSpec } from '@/lib/cinematic/roteiroDaCasaNaoEPlano0612' // KINEO-ROTEIRO-DA-CASA-NAO-E-PLANO-0612 — roteiro da casa com fala nunca é plano de câmera nas chamadas da rota (shotSpec.ts intacto)
import { classicDryRunReport, isDryRunAccount } from '@/lib/cinematic/classicDryRun'
import { wordsPerSceneFor } from '@/lib/cinematic/sceneWords'
import { FREE15_GATE_VERSION } from '@/lib/free15Gate' // KINEO-FILME15-PERFEITO-2610 — signed birth opt-in; old films never trigger retroactive refunds
import { sanitizarObjetos15 } from '@/lib/cinematic/objetosSemTexto15' // KINEO-FILME15-PERFEITO-2610
import { planoDeAcrescimo15, aceitarAcrescimo15 } from '@/lib/cinematic/filme15Perfeito' // KINEO-FILME15-PERFEITO-2610
import { resolveNarrationLanguage, narrationLanguage as narrationLanguageCode, isHollywoodLanguage, LANGUAGE_NAMES, type HollywoodLanguage } from '@/lib/textLanguage'
import { isSeriesContinuationPrompt, enrichSeriesContinuationPrompt } from '@/lib/seriesContinuation' // KINEO-EPISODIO-COM-ASSUNTO-2026-09-22
import { findPreviousEpisode } from '@/lib/episodeSubject' // KINEO-EPISODIO-COM-ASSUNTO-2026-09-22
import { stripIdeaPrefix } from '@/lib/cinematic/promptIntake'
import { looksLikeBrief } from '@/lib/scriptParser'
import { sceneNarrationsForPlan } from '@/lib/cinematic/speechContract'
import { aplicarEixoVisual } from '@/lib/hollywood/varietyAxis'
import { decidirFormato, permiteApresentador, TAG_FACELESS, proibidosPorModo, type VisualMode } from '@/lib/cinematic/visualMode'
import { FORMATO_DA_IDEIA, formatoDaIdeiaLigado, formatoComFalaDaIdeia } from '@/lib/cinematic/formatoDaIdeia' // KINEO-FORMATO-DA-IDEIA-1211
import { IDEIA_NA_FICHA, ideiaNaFichaLigada, fichaDaIdeia, comIdeiaNaCena } from '@/lib/cinematic/ideiaNaFicha' // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C)
import { formatoComPessoaDoPedido, pessoaDoPedido, fichaDaPessoa, elencoComPessoaDoPedido, luzDoPedido, comLuzDoPedido, lugarDoPedido as lugarDoPedidoDoCliente, comLugarDoPedido } from '@/lib/cinematic/pessoaDoPedido' // KINEO-PESSOA-DO-PEDIDO-1111
import { relogioComPonteiros } from '@/lib/cinematic/relogioComPonteiros' // KINEO-RELOGIO-PONTEIROS-1111
import { garantirAcaoCentral, silenciarFalaNoPrompt, apararComFolga, removerDatasInventadas } from '@/lib/hollywood/fidelidade'
import { planejarCenasS25, montarPromptS25, ambienteComEpoca, epocaDoFilmeS25, S25_CENA_EVENTO } from '@/lib/hollywood/s25Cena' // KINEO-S25-NOTA95-2026-10-06
import { juizStillLigado, novoFilmeDoJuiz, julgarFotoBase, anterioresDoJuiz, resumoDoJuizStill, JUIZ_STILL_EVENTO, JUIZ_STILL_RESUMO_EVENTO } from '@/lib/hollywood/juizStill' // KINEO-JUIZ-STILL-2026-10-06
import { ehPedidoDeStills, lerPedidoDoBanco, verificarExpectativas, pontuarCaso, custoDoCasoUsd, BANCO_PROVA_EVENTO, BANCO_PROVA_VERSAO, BANCO_PROVA_MOTIVO_ESTORNO } from '@/lib/cinematic/bancoProva' // KINEO-BANCO-PROVA-2710 [TRAVA 8.2 — vai do fundador 27/10 "aprovo banco"] — dry_run:'stills': o banco de pedidos-prova para no still
import { modoDoCriticoDoStill, criticoNaFamiliaHollywood, novoFilmeDoCritico, criticarStill, esperarCriticos, esperaMaximaDoCritico, STILL_CRITIC_EVENTO, STILL_CRITIC_ORCAMENTO_SERIAL_MS, type RelatoCriticoStill, relatoStillNoClaim, decisaoFinalStill, type EvidenciaStillFinal } from '@/lib/cinematic/criticoStill' // KINEO-JUIZ-STILL-1410
import { stillPodeAnimar } from '@/lib/cinematic/reprovadaNaoAnima' // KINEO-REPROVADA-NAO-ANIMA-1111
import { elencoComFichaLiteral, trocarFichaNoPrompt, novoJuizFicha, julgarSemFolha, folhaErrada, metadadoSemFolha, relatoJuizFicha, stillsFinaisDaFolha } from '@/lib/cinematic/juizFicha' // KINEO-JUIZ-FICHA-2710 [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"] — itens 1 e 2: a ficha leva as palavras do cliente; still reprovado 2x em identidade não segue (texto puro sem folha)
// KINEO-MULTIFORMATO-2026-09-02 — enquadramento pedido (9:16 · 16:9 · 1:1 · 4:5).
import { aspectSpec, normalizeAspect } from '@/lib/aspect'
import { montarContrato, aplicarContrato, severidadeDe } from '@/lib/cinematic/sceneTruth'
import { alignShotsToSpeech, SPEECH_IMAGE_ALIGN_EVENT, SPEECH_IMAGE_ALIGN_VERSION, type AlignReport } from '@/lib/cinematic/speechImageAlign' // KINEO-FALA-X-IMAGEM-2026-09-16
import { fal } from '@fal-ai/client'
import { generateScenes, shortCaptionFromVoiceover, expandVoiceoversToTargets, appendNarrationToTargets, FILLER_LINE_RE } from '@/lib/runway'
import { juizDoMultiBloco1112, JUIZ_MULTIBLOCO_EVENTO_1112 } from '@/lib/cinematic/juizMultiBloco1112' // KINEO-JUIZ-MULTIBLOCO-1112
import { roteiroSemRubrica1112, cenasSemRubrica1112, rubricaLigada1112, RUBRICA_NAO_VIRA_FALA_1112, RUBRICA_NAO_VIRA_FALA_VERSAO_1112, RUBRICA_NAO_VIRA_FALA_EVENTO_1112 } from '@/lib/cinematic/rubricaNaoViraFala1112' // KINEO-RUBRICA-NAO-VIRA-FALA-1112
import { escreverIdeiaNoServidor, cenasSemMetaTexto, CENA_META_TEXTO_EVENTO } from '@/lib/meta95/ideiaNoEscritor' // KINEO-META95-IDEIA-1910 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — a ideia solta passa pelo escritor marcado e a fala segue verbatim
import { POST as escritorMarcadoDoGenerateScript } from '@/app/api/generate-script/route' // KINEO-META95-IDEIA-1910 — o MESMO escritor do /api/generate-script (prompt, régua por motor, recusa, filme curto, script_written com a ideia)
import { looksLikeInstruction } from '@/lib/momentumTopic'
// KINEO-CAPACITY-2026-08-08 — teto GLOBAL diário de renders de IA (disjuntor).
import { checkAiRenderDailyCap, AI_RENDER_CAP_MESSAGE } from '@/lib/aiRenderCircuitBreaker'
import { parseUserScript } from '@/lib/scriptParser'
import { cartoonShotPolicy } from '@/lib/cinematic/cartoonShotContinuity'
import { longEditorApproval, protectEditorCartoon15 } from '@/lib/kidsCartoon/editorContinuity'
import { ownIdentity, returningIdentity, snapshotCast, withOwnIdentity, withOwnShot } from '@/lib/cinematic/characterContinuity'
import { condensarRoteiroDaIa1112, cabeNasGuardasCurtas1112, IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO, IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO } from '@/lib/cinematic/iaEstruturaSemRecusa1112' // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112
import { temMarcaDeBusca, REGRA_DA_PISTA } from '@/lib/cinematic/pistaNaoManda' // KINEO-PISTA-NAO-MANDA-0411
import { REGRA_DA_PISTA_CLIMA_2511 } from '@/lib/cinematic/pistaNaoManda' // KINEO-PLANO-SEM-LUGAR-2511 (A)
import { detectarAberturaVaga0412, enriquecerDescritorAbertura0412, garantirSujeitoNaAbertura0412 } from '@/lib/cinematic/aberturaSujeito0412' // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412
import { PLANO_SEM_LUGAR_2511, planoSemLugarLigado, comLugarNasMetades2511 } from '@/lib/kling4QuatroPlanos' // KINEO-PLANO-SEM-LUGAR-2511
import { PLANO_SEM_LUGAR_METADE_0412 } from '@/lib/kling4QuatroPlanos' // KINEO-PLANO-SEM-LUGAR-METADE-0412 — a parte B com chave própria
import { contaDaCasaExata as contaDaCasaExata2511 } from '@/lib/internalAccounts' // KINEO-PLANO-SEM-LUGAR-2511 — a casa EXATA
import { anotarCena, planoParaOEvento, type CenaGravada } from '@/lib/cinematic/planoGravado' // KINEO-PISTA-COM-FALA-1211 — o plano que foi ao motor, no dispatch_result
import { reviewRequestFidelity, briefRequiresReview, sceneDescriptionReviewMessage } from '@/lib/requestFidelity' // PEDIDO-FIEL-2610
// KINEO-NARRACAO-ENCHE-2026-08-22 — a aritmética que impede um roteiro curto
// demais de virar um filme com imagem muda. Ver o cabeçalho do módulo para a
// medição que originou a regra.
import { narrationTooShortMessage, MIN_COVERAGE, minCoverageFor } from '@/lib/narrationFit'
import { speechRateFor, narrationFitAt, autofitDownAt } from '@/lib/speechRate'
import { vozDoFilmeCurto, campoDaVozAssinada } from '@/lib/vozDoFilmeCurto' // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-VOZ-15S-MESMA-DA-MONTAGEM-2026-09-29
import { selectPersonaForScript } from '@/lib/narration/niche-mapping' // KINEO-RITMO-POR-VOZ-2026-09-15
import { agendarAudioNoClique } from '@/lib/audioNoCliqueServer' // [TRAVA 8.2 — vai do fundador 17/10 "vai pra tudo"] KINEO-FILME-RAPIDO-1710 — voz e música no clique (linha própria)
// KINEO-DEGRAU-2026-09-03 — o gate vira degrau: fala que não enche o botão
// desce o alvo ANTES do custo em vez de recusar. Ver o rodapé do módulo.
import { AUTOFIT_DOWN_FLOOR_SECONDS, AUTOFIT_DOWN_FLOOR_SECONDS_HOLLYWOOD } from '@/lib/narrationFit'
// sprint-v1v4 #11 — a alternativa oferecida na recusa vem da MESMA lista que
// desenha os botoes de duracao do produto. Ver a nota em lib/narrationFit.ts.
import { SUPPORTED_DURATIONS, largestFittingDuration } from '@/lib/expandPolicy'
// sprint-v1v4 #20 — o alvo fantasma de 45s. Ver o cabecalho de lib/durationGhost.ts.
// sprint-v1v4 #39 - quando NENHUMA duracao real cabe, o #20 desistia e a
// recusa seguia medindo contra o fantasma. `deveAterrissar` traz a regua para
// o PISO do seletor. Nao libera video nenhum: so faz o numero dito ser verdade.
import { deveResgatar, deveAterrissar } from '@/lib/durationGhost'
import { decideDurationFollowsScript, DURATION_FOLLOWED_SCRIPT_EVENT, CAPACIDADE_NATURAL_DA_VOZ_1112, recusaPorFalaMaior1112, mensagemDaRecusaPorFalaMaior1112 } from '@/lib/durationFollowsScript' // KINEO-DURACAO-SEGUE-O-ROTEIRO-2026-09-19 · KINEO-FIM-INTEIRO-1112
import { fitCinematicPlanFloor, planSilenceReport, SILENCE_SCENE_MAX_SECONDS, SILENCE_TOTAL_MAX_SECONDS } from '@/lib/cinematic/timelineContract'
import { openai } from '@/lib/openai'
// KINEO-HOLLYWOOD-2026-07-09 — Hollywood Mode 2.0: per-scene engine routing
// with native audio. KINEO-HOLLYWOOD-22-2026-07-10: Kling3 dialogue+support /
// Veo3.1 cinematic (1-2 epic shots max) — Seedance is OUT (visual coherence).
// KINEO-HOLLYWOOD-30-2026-07-10 — HOLLYWOOD 3.0 "UM MUNDO": two image anchors
// (canonical presenter portrait + empty environment still) generated BEFORE
// the scenes; every scene then runs Kling O3 Pro IMAGE-to-video seeded with
// its anchor → same face + same world across every cut. Fail-open: no anchors
// → the v2.4 t2v path below runs unchanged.
import {
  HOLLYWOOD_MODELS,
  KLING3_I2V_MODEL,
  // KINEO-H3-2026-08-19 — MiniMax H3 entra pela MESMA estrada cinematográfica
  // para herdar o Contrato Hollywood inteiro. Ver o bloco no router.
  H3_I2V_MODEL,
  H3_MODELS,
  H3_PROMPT_EXPANSION,
  H3_RESOLUTION,
  H3MAX_I2V_MODEL, // KINEO-H3MAX-2026-10-13
  H3MAX_MODELS, // KINEO-H3MAX-2026-10-13
  H3MAX_RESOLUTION, // KINEO-H3MAX-2026-10-13
  OMNI_I2V_MODEL, // KINEO-OMNI-2026-08-25
  S25_T2V_MODEL, // KINEO-S25-2026-09-01
  S25_I2V_MODEL,
  S25_RESOLUTION,

  cinematicSceneModel,
  type CinematicFamily,
  mentionsRealPerson,
  sanitizeRealPeople,
  planHollywoodScenes,
  logHollywoodCost,
  type HollywoodPlan,
} from '@/lib/hollywood/router'
import { generateHollywoodAnchors, generateCinematicSceneStill, ANCHORS_USD, type HollywoodAnchors } from '@/lib/hollywood/anchors'
// KINEO-CINEMATIC-ANCHOR-2026-07-24 — flag that gates the classic-Kling anchor
// (FLUX still) + image-to-video path. OFF by default → pure t2v, byte-identical.
import { CINEMATIC_ANCHOR_ENABLED } from '@/lib/flags'
// KINEO-REVERSE-TRIAL-P1-2026-08-06 — reverse trial: entitlement Creator
// durante o trial (Studio NUNCA) + débito pelo wrapper único que soma no hard
// cap de 40 (ADENDO A1 de 06/08). Com KINEO_REVERSE_TRIAL_ENABLED OFF,
// isTrialActive() é sempre
// false e debitVideoCredits é byte-idêntico ao rpc direto.
import { isTrialActive, trialUiState, TRIAL_ENTITLEMENT_COLUMNS } from '@/lib/reverseTrial'
import { debitVideoCredits } from '@/lib/credits/debit'
// KINEO-HOLLYWOOD-HOST-2026-07-13 — HOLLYWOOD HOST MODE v3.5: anchored
// dialogue scenes get ONE voice. The scene's line is synthesized with OUR TTS
// (same persona the compose narration resolves — see lib/hollywood/hostVoice)
// and lip-synced onto the canonical portrait via Kling AI Avatar v2 (the AI
// Presenter engine, $0.0562/s vs O3's $0.168/s). ANY failure on this path
// falls back per-scene to the O3 i2v native-audio submit below (v3.0).
import {
  buildHostPerformancePrompt,
  resolveHollywoodVoice,
  synthesizeHostSpeech,
  type HollywoodVoice,
} from '@/lib/hollywood/hostVoice'
import {
  AvatarSubmitError,
  PRESENTER_MODEL as HOST_PRESENTER_MODEL,
  submitAvatarJob,
} from '@/lib/avatar/veed'
import { estimateMp3DurationSeconds, uploadVoiceoverToSupabase } from '@/lib/compose'
import {
  ACTIVE_COMPOSE_CREDIT_HOLD_TTL_MS,
  inspectActiveComposeCreditHolds,
} from '@/lib/credits/composeHold'
import { refundRenderCredits, sweepAbandonedCinematicDebits } from '@/lib/credits/refund'
import { classifyHold, inFlightMessage } from '@/lib/credits/heldRender'
// sprint-v1v4 #22 — a segunda recusa em 5 minutos deixa de repetir a licao da
// primeira. 54% das 283 falhas de 30d vieram a menos de 5 min da anterior DA
// MESMA PESSOA. Ver o cabecalho de lib/refusalSpiral.ts.
import {
  avaliarEspiral,
  classificarParede,
  historicoDeParedes,
  mensagemComEspiral,
} from '@/lib/refusalSpiral'
import { closingSceneVariation, deriveStoryCharacter, deriveExplicitCharacter, deriveStyleAnchor, visualTextForFilmLook, textSafetySuffix, NO_TEXT_OBJECT_DIRECTION } from '@/lib/cinematic/sceneStyle'
import { buildClassicVisualPrompt, classicVisualNegativePrompt, isStylizedLook, scrubInventedSetting, visualDescriptionDirection, type VisualPromptPolicy } from '@/lib/cinematic/visualPromptPolicy'
import { ancoraDoLugar, ancorarLugarNoPrompt, comVocabularioDoLugar, lugarPrincipal, pedidoDeTourNarrado, promptTemOLugar } from '@/lib/cinematic/monumentoReal' // KINEO-MONUMENTO-2026-10-13
import { pedidoDeFilmeDoPlano, ehPrimeiroFilme } from '@/lib/cinematic/planoNoPrimeiroFilme' // KINEO-PLANO-PRIMEIRO-FILME-1111
import { precisaTraducao, traduzirAssunto, vocabularioDoAssunto } from '@/lib/cinematic/assuntoTraduzido' // KINEO-META95-ASSUNTO-1910 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] (linha própria)
import { filtrarFalaSemBuraco } from '@/lib/cinematic/falaSemBuraco' // KINEO-META95-ASSUNTO-1910 (linha própria)
import { aplicarRomanceAdulto, decidirRomanceAdulto, negativoRomanceAdulto, textoParaModeracao, ROMANCE_ADULT_SUFFIX, ROMANCE_ADULTO_VERSAO } from '@/lib/cinematic/romanceGuard' // KINEO-ROMANCE-ADULTO-2026-10-13
import { forcePhotorealAnchor, lineArtBrief15 } from '@/lib/cinematic/sceneStyle' // KINEO-ROMANCE-ADULTO-2026-10-13
import { derivarElenco } from '@/lib/cinematic/elencoDaHistoria' // KINEO-PARCEIRO-EYEBIBLE-2-1410
import { pedidoDePersonagem, decidirPersonagem, elencoDeterministico, elencoComCasting, fichaDoProtagonista, elencoSecundario, cenasComPersonagem, promptDaFolha, promptDoStillComFolha, relatoDoPersonagem, ensaioDoPersonagem, PERSONAGEM_PUBLIC, PERSONAGEM_EVENTO, PERSONAGEM_MAX_STILLS, type FichaDePersonagem, type RelatoPersonagem } from '@/lib/cinematic/folhaDePersonagem' // KINEO-META95-PERSONAGEM-2010 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — a folha de personagem (só conta interna, por pedido)
import { gerarStillDaEstrela } from '@/lib/estrelaServer' // KINEO-META95-PERSONAGEM-2010 — o edit com referência da Estrela (POST único + moderação de saída), com a folha no lugar das fotos
import { elencoDoRoteiro, elencoComCastingAjuste, cenasDoElenco, ajustarPromptsDoElenco, promptDoStillComFolhaAjuste, relatoDoAjuste, ensaioDoPersonagemAjuste, PERSONAGEM_CRITICO_TETO_CENA_MS, PERSONAGEM_REGERACAO_JANELA_MS, PERSONAGEM_REGERACAO_MIN_MS, PERSONAGEM_CRITICO_PRAZO_MS, type MotivoStillComFolha } from '@/lib/cinematic/personagemAjuste' // KINEO-META95-PERSONAGEM-AJUSTE-2010 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — os 6 consertos da folha (formato, moderação, figura conhecida, fala, refação, cena sem gente)
import { gerarStillComFolha } from '@/lib/cinematic/personagemAjusteServer' // KINEO-META95-PERSONAGEM-AJUSTE-2010 — o still com folha: edit + formato conferido + moderação com a reconferência da criatura
import { textoDoLook, textoDoPedido, travarEstiloDoElenco, trocasDaFicha, fichaRala, fichaComAncoras, lerAncorasDaFolha, garantirFichasNoPrompt, vizinhaDoElenco, planoDaRetentativa, ELENCO_TRAVA_VERSAO, type DecisaoDaReferencia, type RelatoElencoTrava } from '@/lib/cinematic/elencoTrava' // KINEO-ELENCO-TRAVA-0311 — o personagem nomeado não troca entre as cenas: estilo travado na ficha, âncoras lidas da folha, still que falhou refaz/usa a vizinha, ficha em toda cena
import { moodDoTom } from '@/lib/cinematic/tomDaCena' // KINEO-PARCEIRO-EYEBIBLE-2-1410
import { REGRAS_DO_ESCRITOR_DE_CENAS } from '@/lib/cinematic/cenarioDoFilme' // KINEO-CASA-FICHA-SEM-LETRAS-0211 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — regra única dos escritores de cena: sentido da frase, época/lugar de cada cena, sem letras/figura pública
import { aplicarElencoEEpoca, type RelatoElencoEpoca } from '@/lib/cinematic/elencoEpoca' // KINEO-ELENCO-EPOCA-2710 [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"] — elenco nomeado em cena, época nas roupas/carros, geleia ≠ jellyfish (estrada clássica)
import { tomDoRoteiro } from '@/lib/musicDirection' // KINEO-PARCEIRO-EYEBIBLE-2-1410
import { moderateContent } from '@/lib/safety/contentModeration' // KINEO-ROMANCE-ADULTO-2026-10-13
import { decideSexualContentRefusal, sexualContentRefusalMessage } from '@/lib/contentPolicy/sexualContent' // KINEO-FILTRO-NUDEZ-3011
import { moderationRefusalMessage, moderationRefusalStatus } from '@/lib/safety/moderationPolicy' // KINEO-ROMANCE-ADULTO-2026-10-13
import { cobrirFalaComImagem, SEEDANCE_COBRE_VARIACAO } from '@/lib/cinematic/seedanceCobreAFala' // KINEO-MONUMENTO-2026-10-13 (duração)
import { faixaDoEscritorNoLugar } from '@/lib/cinematic/escritorNoLugar' // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
import { classifyEngineFit } from '@/lib/engineFit'
import { FalQueueSubmitError, submitFalQueueOnce } from '@/lib/falQueue'
import { fechadoPorSaldo, pedidoAindaVivo, respostaDoPedidoFechado } from '@/lib/cinematic/pedidoFechado2412' // PEDIDO-FECHADO-2412
import { lerPedido2412 } from '@/lib/cinematic/pedidoFechado2412Server' // PEDIDO-FECHADO-2412
import {
  acquireCinematicClaim,
  cinematicClaimId,
  cinematicRequestFingerprint,
  completeCinematicClaim,
  releaseCinematicClaim,
  settleCinematicClaim,
  validCinematicGenerationId,
  type CinematicClaim,
  type CinematicRequestId,
} from '@/lib/cinematic/claim'
import { decideEngineGate, engineGateMessage } from '@/lib/enginePlanGate'
import { kidsRecusaSemPlano } from '@/lib/kidsVenda/planoDoDesenho' // KINEO-CARTOON-SO-PLANO-0411
import { kidsOrderAdmits } from '@/lib/kidsVenda/server' // KINEO-KIDS-VENDA-2010 [TRAVA 8.2 — vai do fundador 20/10 "três sim"] — a admissão do pedido infantil pago/grátis (run pendente presa a este generationId)
import { KIDS_NARRATION_VERTICAL, kidsClaimField } from '@/lib/kidsCartoon/kidsCartoon' // KINEO-DESENHO-SOM-2110 [TRAVA 8.2 — vai do fundador 21/10 "experiência no mínimo 9"] — o som do desenho infantil (voz contadora, trilha infantil, legenda opcional)
import { vozQueOComposeEscolhe } from '@/lib/vozDoFilmeCurto' // KINEO-DESENHO-SOM-2110 — a voz do desenho de 35 s assinada como a do 15 s
import { KIDS_CARTOON_LIVE, comPersonagemInfantil, desenhoInfantilDoPedido, kidsCartoonOn } from '@/lib/kidsCartoon/kidsCartoon' // KINEO-BEBE-QUE-FALA-2010 [TRAVA 8.2 — vai do fundador 20/10 "começa hoje"] — o desenho infantil 3D: estilo e personagem em TODA cena
import { withBulldogTrio } from '@/lib/kidsCartoon/bulldogTrio'
import { ancoraDaHistoria, elencoDoDesenho, prefixoDoProtagonista, travarDesenhoInfantil } from '@/lib/kidsCartoon/kidsCartoon' // KINEO-DESENHO-LEO-0111 — o personagem escolhido é o protagonista de toda cena; objeto e cenário da história fixos
import { velocidadeFixadaParaMedir, falaCurtaSemEscala, velocidadeAssinadaNoClaim } from '@/lib/kling4TrialReserva1911' // KINEO-RESERVA-GRATIS-1911 (a) — o filme grátis de roteiro não literal também é medido antes de decidir
import { sujeitoNoKling4, pedidoOriginalDoSujeito, sujeitoAparenciaLigada } from '@/lib/cinematic/sujeitoObrigatorio' // KINEO-K4-SUJEITO-0111 — o tema central do PEDIDO ORIGINAL (avião, criança com caneta 3D, vida sob o gelo) em pelo menos 1 cena do Kling 4, antes do POST pago; nunca lido do roteiro nem das pistas [Pexels]; v4: lido por UMA chamada semântica curta (falha segura); v5: só depois da reserva do teste
import { PORTAO_DO_SUJEITO_1911, portaoDoSujeitoLigado, pedidoOriginalDoSujeito1911 } from '@/lib/cinematic/sujeitoObrigatorio' // KINEO-PORTAO-DO-SUJEITO-1911 (B1a)
import { sujeitoEmTodosOsMotores, SUJEITO_TODOS_EVENTO } from '@/lib/cinematic/sujeitoTodosMotores' // KINEO-SUJEITO-TODOS-0311 [TRAVA 8.2 — fundador 03/11 "universalizar"]: o sujeito do pedido em todos os motores
import { sujeitoQueAlimentaAFicha } from '@/lib/cinematic/sujeitoTodosMotores' // KINEO-SUJEITO-DA-FALA-SEGUINTE-1711 (volta 2) [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
import { ehIdeiaSolta } from '@/lib/meta95/ideiaNoEscritor' // KINEO-K4-SUJEITO-0111 — ideia solta que chegou crua = o pedido original
import { segundaLeituraDaGente, segundaLeituraLigada, SEGUNDA_LEITURA_DA_GENTE_1911, SEGUNDA_LEITURA_EVENTO } from '@/lib/cinematic/segundaLeituraDaGente1911' // KINEO-SEGUNDA-LEITURA-DA-GENTE-1911 — B1(c)
import { ancorasComIdadeDoTexto, fichaIdadeLigada, FICHA_IDADE_ESCRITA_1911, nomesComIdadeEscrita, idadeEscritaDoNome } from '@/lib/cinematic/elencoTrava' // KINEO-FICHA-IDADE-ESCRITA-1911 — B1(b)
import { pedirElencoSemantico, CONFERENCIA_ELENCO_VERSAO_LEITOR_SEGURO, aplicarElencoSemantico, relatoDoElencoSemantico, fichaLiteralConferida, aceitaPapelDasCenas } from '@/lib/cinematic/elencoSemantico' // KINEO-PROTAGONISTA-SEEDANCE-0111 — o elenco lido pelo sentido (protagonista nomeado), falha segura = o determinístico
import { aparenciaLigada, KINEO_APARENCIA_DO_PEDIDO_1311, APARENCIA_1311_VERSAO } from '@/lib/cinematic/aparenciaDoPedido1311' // KINEO-APARENCIA-DO-PEDIDO-1311
import { recuperarIdeiaDoEscritor, statusDaIdeiaDoFilme, FILM_IDEA_STATUS_EVENT } from '@/lib/cinematic/ideiaDoEscritor1311' // KINEO-APARENCIA-DO-PEDIDO-1311 · KINEO-IDEIA-VIAJA-1311
import { protagonistaLigado, temProtagonista, lerSinaisDoProtagonista, textoParaOSujeito, fichaDoSujeitoVivo, PROTAGONISTA_1311_EVENTO, PROTAGONISTA_1311_VERSAO } from '@/lib/cinematic/protagonista1311' // KINEO-PROTAGONISTA-1311
import { lerSujeitoDoPedido } from '@/lib/cinematic/sujeitoObrigatorio' // KINEO-PROTAGONISTA-1311
import { EVENTO_FICHA_SEM_CONTRADICAO_2412, FICHA_SEM_CONTRADICAO_2412_VERSAO } from '@/lib/cinematic/fichaSemContradicao2412' // KINEO-FICHA-SEM-CONTRADICAO-2412 — a ficha sorteada não contradiz o pedido (idade, gênero, roupa, traço)
import { elencoComFichaDoPedido } from '@/lib/cinematic/fichaDoPedido' // KINEO-FICHA-DO-PEDIDO-0911 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — o que o cliente escreveu sobre o personagem no PEDIDO ORIGINAL chega à ficha quando o roteiro automático resumiu o texto
import { pedirOrigemDoElenco, montarOrigemDoFilme, origemLigadaNoFilme, elencoComOrigem, origemParaCenas, sheetComOrigem, relatoDaOrigem, EVENTO_ORIGEM_DO_ELENCO } from '@/lib/cinematic/origemDoElenco' // KINEO-ORIGEM-DO-ELENCO-0311 [TRAVA 8.2 — fundador 03/11: "Conserta a etnia agora, universal de todas as etnias"] — de onde é quem está em cena, provado pelas palavras do texto, em todos os motores
import { looksLikeModelRefusal, algumaRecusaDoModelo, recusaNaFalaDePersonagem, reescritaSemRecusa, MODEL_REFUSAL_MESSAGE } from '@/lib/modelRefusal' // KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — a recusa do modelo nunca vira filme
import { visualMostraAlguem, visualMostraPessoa } from '@/lib/cinematic/personagemAjuste' // KINEO-PROTAGONISTA-SEEDANCE-0111 — o detector de gente no visual do 15 s (rodada 15) e o de pessoa (rodada 16: protagonista bicho não apaga a pessoa)

// KINEO-POLL-FATAL-2026-08-17 — era 60. Na noite do fal travado a rota morreu
// em "Task timed out after 60 seconds" DEPOIS do débito e ANTES do estorno
// (cobrança presa até o cron). O caminho Hollywood (planner + até 2 replans +
// âncoras + host TTS + 7 submits) pode passar de 60s legitimamente; compose já
// roda com 300. Mesmo teto aqui: timeout deixa de ser modo de falha realista.
export const maxDuration = 300

type CachedCinematicSubmission = {
  fingerprint: string
  creditCost: number
  quality: string
  engine: string
  response: Record<string, unknown>
  requestIds: CinematicRequestId[]
  models: string[]
  expiresAt: number
}

// Recovers the narrow case where Fal accepted a job but publishing the signed
// response to events briefly failed on the same warm serverless instance.
const cinematicSubmissionCache = new Map<string, CachedCinematicSubmission>()

// Push #402 — two user-selectable engines with different credit costs.
// KINEO-REBASE-2026-07-10 — CREDIT REBASE 2:1: every engine cost divided by 2
// (Seedance 40→20, Kling 90→45, Veo 180→90, Sora 200→100). USD value per video
// is unchanged because plan credits halved in lockstep (lib/pricing.ts).
// Free trial only ever uses Seedance.
// KINEO-V6.1-2026-08-25 — o espelho morre: a rota LÊ a régua única (#296).
const SEEDANCE_CREDIT_COST = creditCostFor('cinematic_ai')
const KLING_CREDIT_COST = 50 // KINEO-PRICING-V3B-2026-07-10 — 45 → 50 cr (margin bump). Keep in sync with creditCostFor('cinematic_kling') in compose/status.
// Push #489/#491 — premium cinematic engines (Veo 3.1 Fast, Sora 2) via fal.
// KINEO-REBASE-2026-07-10 — 90/100 new credits = 180/200 old (same USD value).
const VEO_CREDIT_COST = creditCostFor('cinematic_veo') // KINEO-V6.1: lê a régua
const SORA_CREDIT_COST = 100 // Sora segue BLOQUEADO (KINEO-SORA-REMOVED) — valor só por consistência.
// KINEO-HOLLYWOOD-22-2026-07-10 — custo real: support saiu do Seedance
// ($0.052/s) e foi pro Kling 3 ($0.168/s) pela coerência visual. Típico 55s
// ≈ $8.90-10.20 (Hollywood 3.0 i2v).
// KINEO-REBASE-2026-07-10 — HOLLYWOOD = 150 créditos: preço FINAL aprovado 10/07
// (equivale a 300 old-credits ≈ $28 de crédito → margem saudável sobre ~$10 de fal).
const HOLLYWOOD_CREDIT_COST = 150

// KINEO-H3-2026-08-19 — MiniMax H3, 768p. Espelha creditCostFor('cinematic_h3')
// em lib/credits/engineCost.ts, que é onde o raciocínio dos 45 créditos está
// escrito por extenso. ⚠️ Mexeu num, mexe no outro — a divergência entre o
// preço que a rota cobra e o que o settle cobra é a classe de bug que o próprio
// engineCost.ts foi criado para matar.
const H3_CREDIT_COST = 45
const H3MAX_CREDIT_COST = creditCostFor('cinematic_h3max') // KINEO-H3MAX-2026-10-13 — lê a régua única (60 a 60 s), sem espelho digitado
// KINEO-S25-2026-09-01 — espelha creditCostFor('cinematic_s25'); ver o porque
// dos 250 la (a $0.462/s, 150cr seria prejuizo). TRANCADO a contas internas.
const S25_CREDIT_COST = 150

// fal.ai model — Wan 2.5 text-to-video (commercial, supports 9:16, $0.05/s).
// #368 — Seedance 1.5 Pro. The earlier 'submit error' (#366) was fal EXHAUSTED
// BALANCE (403 'User is locked'), NOT a param/access bug — confirmed via the
// detailed error log. With balance topped up, re-enabling Seedance: better
// visual quality, ~48% cheaper than Wan ($0.13 vs $0.25/clip @720p no audio),
// faster (~30-45s/clip). Same { video: { url } } output. Fallback = Wan.
// KINEO-SEEDANCE-SLUG-2026-08-17 — alavanca de upgrade sem deploy de codigo:
// o Seedance 2.5 (rei do i2v na arena de ago/2026, clipes nativos de 30s) ja
// esta no fal. Pra testar em stage/preview: setar KINEO_SEEDANCE_SLUG no env
// do Vercel (ex.: 'fal-ai/bytedance/seedance-2.5/text-to-video' — validar o
// slug exato e o schema ANTES no llms.txt do modelo; docs/MOTOR-MAX.md).
// Sem a env, producao segue byte-identica no 1.5.
const SEEDANCE_MODEL = process.env.KINEO_SEEDANCE_SLUG || 'fal-ai/bytedance/seedance/v1.5/pro/text-to-video'
// Push #401 — premium engine for the Pro plan. Kling 2.5 Turbo Pro is more
// cinematic (motion/physics/prompt adherence) than Seedance. Same { video: { url } }
// output shape. Kling has no `resolution`/`generate_audio` params and is silent
// by default, so our TTS narration (added in compose) stays the only audio.
const KLING_MODEL = 'fal-ai/kling-video/v2.5-turbo/pro/text-to-video'
// KINEO-CINEMATIC-ANCHOR-2026-07-24 — the CLASSIC Kling image-to-video
// counterpart of KLING_MODEL: same Kling 2.5 Turbo Pro family, confirmed in use
// by Animate (ANIMATE_MODEL in lib/avatar/veed.ts). Silent by default (no
// generate_audio), so compose's TTS narration stays the only audio — exactly
// like the Kling t2v path. Used ONLY on the flag-gated anchored path: each scene
// is seeded with its OWN FLUX still so the clips share one world/palette.
// NOTE (cross-file): to poll these clips, this model string must ALSO be present
// in ALLOWED_MODELS in app/api/cinematic-clip-status/route.ts (that file is
// outside this change's edit scope — see the PR notes / report).
const KLING_I2V_MODEL = 'fal-ai/kling-video/v2.5-turbo/pro/image-to-video'
// KINEO-ANCORA-3-MOTORES-2026-09-16 — ordem do fundador ("vai nos dois") depois de VALIDAR o Kling 2.5 com âncora (8fb284ac):
// a mesma imagem-âncora por cena vai para Seedance 1.5 e Veo 3.1. Schemas lidos em fal.ai/models/…/api em 16/09:
//   seedance v1.5 pro image-to-video: prompt* image_url* aspect_ratio(enum, default 16:9 → mandar 9:16) resolution(480p|720p|1080p)
//   duration(enum 4..12) generate_audio(default TRUE → false explícito) seed.
//   veo3.1/fast image-to-video: prompt* image_url*(≥720p, 9:16) aspect_ratio(auto|16:9|9:16) duration('4s'|'6s'|'8s')
//   resolution(720p|1080p|4k) generate_audio(default TRUE → false) negative_prompt seed safety_tolerance.
const SEEDANCE_I2V_MODEL = 'fal-ai/bytedance/seedance/v1.5/pro/image-to-video'
const VEO_I2V_MODEL = 'fal-ai/veo3.1/fast/image-to-video'
// Push #489 — Veo 3.1 Fast: Google's cinematic text-to-video on fal. 9:16, 8s,
// audio off; identical { video: { url } } output, same fal.queue submit/poll.
const VEO_MODEL = 'fal-ai/veo3.1/fast'
// Push #491 — Sora 2 (OpenAI) text-to-video on fal. Same { video: { url } }
// output + fal.queue pattern. Has native audio, but compose mutes every clip
// track (volume 0%), so the TTS narration stays the only audio.
const SORA_MODEL = 'fal-ai/sora-2/text-to-video'
// KINEO-HOLLYWOOD-2026-07-09 — Kling 3 Pro (native voice + lip sync) drives
// the Hollywood dialogue scenes. Same { video: { url } } output + fal.queue.
const KLING3_MODEL = HOLLYWOOD_MODELS.dialogue
// Back-compat: other modules import FAL_MODEL.
const FAL_MODEL = SEEDANCE_MODEL

// ═══ KINEO-353A-ESTADO-LOCAL-2026-08-26 ════════════════════════════════════
//
// ANTES: `let FAL_EXHAUSTED = false` vivia AQUI, no escopo do módulo, e era
// zerado no topo do POST. Em serverless o escopo de módulo é compartilhado
// entre invocações concorrentes na mesma instância: duas requisições ao mesmo
// tempo e o reset de uma apaga a flag da outra — ou a flag de uma vaza para a
// outra, trocando um 502 honesto por "estamos com alta demanda" e disparando
// o alarme de saldo pelo usuário errado. Risco provado em código, nunca
// observado em produção (e agora impossível por construção).
//
// AGORA: o estado nasce e morre dentro da requisição.
interface DispatchContext {
  balanceExhausted: boolean
  /** Disposicoes FINAIS, uma por cena planejada. Preenchido pelo dispatcher. */
  outcomes: SceneOutcome[]
  /** Historico de tentativas, index-alinhado com `outcomes`. */
  attempts: AttemptRecord[][]
  totalPosts: number
  planned: number
  /** Identidade e desfecho — preenchidos conforme a requisicao avanca. */
  userId: string | null
  generationId: string | null
  claimId: string | null
  billingReference: string | null
  engine: string | null
  quality: string | null
  claimAction: string
  shortVoice?: { mode: 'approved' | 'generated' | 'dialogue'; paced: boolean; fits: boolean; seconds: number | null; suggestedWords?: number }
  refundConfirmed: boolean | null
  /** KINEO-STORY-MODE-2026-09-09 — o prompt EXATO submetido por cena (cortado em 240), para nunca mais adivinhar o que foi ao fornecedor. */
  submittedPrompts: string[]
  /** KINEO-PISTA-COM-FALA-1211 — por cena: o prompt FINAL enviado (≤ 700), a pista visual e o modelo (lib/cinematic/planoGravado). */
  planoDasCenas: (CenaGravada | null)[] // KINEO-PISTA-COM-FALA-1211
  /** KINEO-VIGIA-CENARIO-2026-09-11 — lugar/época fora da história removidos por cena (vazio = nada inventado). */
  cenarioRemovido: string[]
  assuntoTraduzido?: { precisou: boolean; ok: boolean; ms: number | null; nomes: string[]; filtro_pulado: boolean } | null // KINEO-META95-ASSUNTO-1910 — o pedido traduzido que o filtro anti-invenção leu (null = não precisou)
  monumento?: { lugar: string; curado: boolean; cenas: number; com_nome: number; reparadas: number[] } | null // KINEO-MONUMENTO-2026-10-13
  leitura2411?: MedidaDaLeitura2411 | null // KINEO-LEITURA-2411 — medida da contagem da leitura semântica e da regra da pista (só números, booleanos e códigos de língua)
  elencoEpoca?: RelatoElencoEpoca | null // KINEO-ELENCO-EPOCA-2710 — quem entrou em que cena, a época aplicada, os falsos amigos trocados (null = não rodou) — lugar real ancorado (cenas com o nome / reparadas pela verificação)
  /** KINEO-MOTIVO-REAL-2026-09-16 — a última recusa EXPLÍCITA classificada por submitToFal (status + classe). O laço
   *  hollywood lê isto logo depois de um `null` para o ledger dizer "balance_quota 403" em vez de "unknown null". */
  ultimaRecusa: { model: string; status: number | null; reason_class: ReasonClass; message: string } | null
  /** Ja registrou? Impede evento duplicado se algum caminho chamar duas vezes. */
  registrado: boolean
}
function novoContextoDeDespacho(): DispatchContext {
  return {
    balanceExhausted: false, outcomes: [], attempts: [], totalPosts: 0, planned: 0,
    userId: null, generationId: null, claimId: null, billingReference: null,
    engine: null, quality: null, claimAction: 'unknown', refundConfirmed: null,
    registrado: false, submittedPrompts: [], cenarioRemovido: [], ultimaRecusa: null,
    planoDasCenas: [], // KINEO-PISTA-COM-FALA-1211
  }
}
// AsyncLocalStorage e a ferramenta certa aqui: da localidade de requisicao
// REAL sob concorrencia, sem trocar a assinatura de submitToFal (chamada em
// dezenas de lugares neste arquivo). Uma variavel "contexto atual" de modulo
// NAO resolveria — a requisicao B sobrescreveria o ponteiro da A.
const despacho = new AsyncLocalStorage<DispatchContext>()
/** Contexto da requisicao em curso. Fora de uma request, devolve um descartavel. */
function ctxDespacho(): DispatchContext {
  return despacho.getStore() ?? novoContextoDeDespacho()
}

/**
 * ═══ KINEO-353A.1 — PONTO ÚNICO DE FINALIZAÇÃO ═══════════════════════════
 *
 * O #353A gravava telemetria em TRÊS pontos escolhidos a dedo (dois FAILFAST
 * e o sucesso clássico). Ficaram de fora: sucesso Hollywood, salvage,
 * ambiguidade e erro genérico do catch externo, e todo return posterior ao
 * nascimento da claim. Pior: no sucesso clássico ele gravava 200/pending
 * ANTES de `publishCinematicResponse`, que pode devolver 402, 409 ou 503 e
 * pode terminar `settled` — ou seja, o banco registrava um desfecho que não
 * foi o desfecho.
 *
 * Agora existe UM finalizador, e ele recebe a Response REALMENTE devolvida.
 * `app_http_status` é o status final de verdade; `claim_action` é o estado
 * financeiro realmente alcançado (o corpo da requisição escreve no contexto
 * conforme avança).
 *
 * FAILURE-ISOLATED: telemetria é awaitada, mas nunca transforma uma resposta
 * válida do cliente em erro. Se o banco de analytics cair, o vídeo segue.
 */
async function finalizarDespacho(ctx: DispatchContext, res: Response): Promise<void> {
  if (ctx.registrado) return
  ctx.registrado = true
  // KINEO-FAL-SALDO-ALERTA-2026-09-28 — números do alarme, lidos do MESMO resumo que vai para o evento.
  let saldoRecusadas: number | null = null
  let aceitas: number | null = null
  let planejadas: number | null = null
  try {
    const plano = {
      outcomes: ctx.outcomes,
      requestIds: [],
      models: [],
      attempts: ctx.attempts,
      totalPosts: ctx.totalPosts,
    }
    const resumo = resumirPlano(plano as never)
    saldoRecusadas = resumo.reason_histogram.balance_quota ?? 0
    aceitas = resumo.accepted
    planejadas = ctx.planned || resumo.planned
    await writeServerEvent({
      name: 'cinematic_dispatch_result',
      userId: ctx.userId ?? undefined,
      metadata: {
        app_http_status: res.status,
        claim_action: ctx.claimAction,
        refund_confirmed: ctx.refundConfirmed,
        generation_id: ctx.generationId,
        claim_id: ctx.claimId,
        billing_reference: ctx.billingReference,
        engine: ctx.engine,
        quality: ctx.quality,
        deploy_sha: process.env.VERCEL_GIT_COMMIT_SHA ?? 'local',
        planned: ctx.planned || resumo.planned,
        attempted: resumo.attempted,
        accepted: resumo.accepted,
        rejected: resumo.rejected,
        ambiguous: resumo.ambiguous,
        not_attempted: (ctx.planned || resumo.planned) - resumo.accepted - resumo.rejected - resumo.ambiguous,
        total_posts: resumo.total_posts,
        ...(ctx.shortVoice ? { short_voice: ctx.shortVoice } : {}),
        // Histogramas: nunca um "representante" pescado com find(), que
        // juntava reason_class de uma cena com status de outra.
        reason_histogram: resumo.reason_histogram,
        provider_status_histogram: resumo.provider_status_histogram,
        invariant_ok: invarianteFecha({ ...resumo, planned: ctx.planned || resumo.planned }),
        provider_spend_possible: providerSpendPossible(ctx.outcomes),
        balance_exhausted: ctx.balanceExhausted,
        scenes: ctx.outcomes.map(safeLogFields),
        submitted_prompts: ctx.submittedPrompts.map((x) => (typeof x === 'string' ? x.slice(0, 240) : null)),
        scene_plan: planoParaOEvento(ctx.planoDasCenas), // KINEO-PISTA-COM-FALA-1211 — o prompt FINAL de cada cena (≤ 700), a pista e o modelo; null = nada foi enviado
        setting_scrubbed: ctx.cenarioRemovido.map((x) => x.slice(0, 160)),
        subject_translation: ctx.assuntoTraduzido ?? null, // KINEO-META95-ASSUNTO-1910 — medição: precisou? deu certo? o filtro foi pulado por falta de tradução?
        monument: ctx.monumento ?? null, // KINEO-MONUMENTO-2026-10-13
        leitura_2411: ctx.leitura2411 ?? null, // KINEO-LEITURA-2411 — medida (todas as contas); nada do filme depende disto
        named_cast_era: ctx.elencoEpoca ?? null, // KINEO-ELENCO-EPOCA-2710 — medição: elenco inserido por cena, época, falsos amigos
      },
    })
  } catch (e) {
    console.error('[cinematic] telemetria falhou (resposta do cliente preservada):',
      e instanceof Error ? e.name : 'unknown')
  }
  // ═══ KINEO-FAL-SALDO-ALERTA-2026-09-28 — O ALARME DE SALDO MORA AQUI, E SÓ AQUI ═══
  //
  // Antes: três chamadas espalhadas (Hollywood FAILFAST, clássico parcial, clássico zero aceitas) e DUAS que não
  // eram saldo (EMPTY_PLAN, ZERO_POSTS mandavam "balance EXHAUSTED"). E um buraco: Hollywood com recusa de saldo que
  // ainda cobria ≥ 90% dos segundos seguia em frente SEM alarme. O finalizador roda em TODA resposta desta rota,
  // com a flag que só a classe balance_quota liga — um lugar cobre os quatro caminhos. Fora do try: telemetria que
  // cai não cala o alarme. alertFalExhausted nunca lança, tem teto de 3 s e manda um e-mail por janela de 6 h.
  if (ctx.balanceExhausted) {
    await alertFalExhausted({
      source: 'cinematic',
      engine: ctx.engine,
      userId: ctx.userId,
      generationId: ctx.generationId,
      scenesRefused: saldoRecusadas,
      context: `app_http=${res.status} claim=${ctx.claimAction} accepted=${aceitas ?? '?'}/${planejadas ?? '?'}`,
      path: '/api/generate-video-cinematic',
    })
  }
}
// KINEO-FAL-SALDO-ALERTA-2026-09-28 — aqui moravam `looksExhausted` e `alertFalExhausted` LOCAIS: e-mail do fundador
// cravado em código, throttle de 30 min na memória da lambda e nenhuma linha no banco (12 despachos e 36 cenas
// recusadas por saldo em 30 dias, e nenhum e-mail provável). Agora os dois vêm de lib/falAlert, e o alarme dispara
// num lugar só: finalizarDespacho, quando ctx.balanceExhausted.

// KINEO-SEEDANCE-720-CREATOR-2026-07-06 — margin fix. Seedance v1.5 pro at 1080p
// runs ~$0.62-0.74/clip on fal; a Creator video is 6-9 clips, which breaks the
// Creator ($24.90/240cr → $0.59/clip break-even). Dropping Seedance to 720p
// (~$0.26/clip) is imperceptible on a 9:16 phone Short and keeps Creator safely
// profitable. Studio keeps 1080p as its premium differentiator (hd=true).
// Build the per-model fal input (params differ between Seedance and Kling).
// KINEO-HOLLYWOOD-2026-07-09 — `hollywood` flips the audio-on variants: clips
// carry NATIVE audio (voice/ambience) instead of being silent for TTS-over.
// `seconds` = planned scene length (support scenes only; dialogue/cinematic are
// fixed at 10s/8s by their engines). Defaults keep every existing call intact.
// KINEO-HOLLYWOOD-30-2026-07-10 — `imageUrl` (optional): the anchor image for
// the Kling O3 Pro image-to-video branch (Hollywood 3.0). Unused by every
// other model — all existing calls stay byte-identical.
function buildFalInput(
  model: string,
  prompt: string,
  hd: boolean = true,
  hollywood: boolean = false,
  seconds?: number,
  imageUrl?: string,
  // KINEO-SEED-2026-07-24 — one deterministic seed per generation, shared by
  // every classic scene so the clips read as one coherent look/world instead of
  // independent random draws. Confirmed param name is `seed` on all three
  // classic fal models (Seedance v1.5 pro t2v, Kling 2.5 Turbo Pro t2v, Veo 3.1
  // Fast). Only added when provided → every existing call stays byte-identical,
  // and Hollywood (which never passes it) is untouched.
  seed?: number,
  // KINEO-UNIVERSAL-2026-08-25 — true quando o PLANNER decidiu que o filme é
  // deliberadamente VFX/CGI (robôs, criaturas, sci-fi): os termos anti-CGI
  // saem do negative_prompt, que senão lutaria contra o visual pedido.
  // ÚLTIMO parâmetro de propósito: os call sites posicionais existentes
  // (seed em 7º) continuam byte-idênticos.
  stylized?: boolean,
  // ═══ KINEO-MULTIFORMATO-2026-09-02 ══════════════════════════════════════
  // O enquadramento pedido. ÚLTIMO parâmetro, de novo pelo mesmo motivo: os
  // call sites posicionais existentes continuam byte-idênticos e, sem ele,
  // `aspectSpec(undefined)` resolve para 9:16 — exatamente o literal que
  // estava chumbado em 10 lugares deste arquivo.
  //
  // POR QUE ISTO É BARATO PARA NÓS E CARO PARA O MERCADO: OpusClip cobra
  // US$ 29/mês para reenquadrar, porque precisa RASTREAR um sujeito num vídeo
  // que já existe. Nossas cenas são GERADAS — o quadro certo é um campo de
  // string no payload. Ver o cabeçalho de lib/aspect.ts.
  aspect?: string | null,
  visualMode: VisualMode = 'documentary_faceless',
): Record<string, unknown> {
  const frame = aspectSpec(aspect)
  // KINEO-HOLLYWOOD-30-2026-07-10 — HOLLYWOOD 3.0 anchored scenes. Kling O3
  // Pro image-to-video: `image_url` (confirmed — NOT `start_image_url`) is the
  // canonical portrait (dialogue) or the environment still (support/
  // cinematic); duration is a STRING '3'..'15' (scene seconds are 5/8/10, all
  // in range — passed EXACTLY, no 5|10 snap: i2v bills per second, $0.168/s
  // audio-on); generate_audio true (dialogue speaks its quoted line natively,
  // b-roll gets ambience). Aspect follows the 9:16 anchor image, so no
  // aspect_ratio param. Only the confirmed params are sent (no negative_prompt
  // — the zero-readable-text rule rides in the prompt suffix from the router).
  // ═══ KINEO-H3-2026-08-19 — MINIMAX H3 ═══════════════════════════════════
  // Schema oficial fal: prompt (até 7.000 caracteres), duration 5-15 (inteiro),
  // resolution 480P|768P|2K|4K, aspect_ratio. O caminho ancorado (i2v) recebe
  // image_url e herda a proporção da imagem, então não manda aspect_ratio.
  //
  // ⚠️ O ÁUDIO NATIVO ENTRA MUDO, E ISSO É DELIBERADO. O H3 gera diálogo,
  // trilha e foley próprios — e o Contrato Hollywood C1 diz que a narração é a
  // do usuário, palavra por palavra. Deixar o modelo falar por cima quebraria
  // o contrato mais importante que temos, e do jeito pior: o cliente ouviria
  // uma voz que ele não escreveu dizendo algo que ele não pediu.
  // A trilha dele como AMBIÊNCIA sob a nossa narração é ganho real e fica para
  // a segunda rodada — depois de medir, não junto com a estreia do motor.
  // ═══ KINEO-OMNI-2026-08-25 — GEMINI OMNI FLASH i2v ════════════════════════
  // A AUSÊNCIA deste ramo foi a causa do primeiro render reprovado (25/08,
  // 12:42Z): sem ramo, o modelo caía no builder default e o payload ia SEM
  // image_url → 422 "Field required" em 8 de 8 cenas, $0 gasto (FAILFAST
  // estornou os 150). Schema oficial (fal.ai/models/google/gemini-omni-flash/
  // image-to-video/api, lido 25/08): prompt* + image_url* obrigatórios;
  // aspect_ratio enum 16:9|9:16 com DEFAULT 16:9 — ao contrário do Kling, NÃO
  // herda a proporção da âncora, então o 9:16 vai EXPLÍCITO ou o filme sai
  // deitado; duration INTEIRO 3-10 (o teto 10 também governa o planner via
  // SCENE_CAP/DIALOGUE_CAP). Sem generate_audio no schema: o áudio nativo vem
  // sempre — o mute V1 vive no compose (muteClipAudio), não aqui.
  // ═══ KINEO-S25-2026-09-01 — SEEDANCE 2.5 ════════════════════════════════
  // Schema OpenAPI conferido em 01/09. As TRES armadilhas do schema, todas
  // desarmadas aqui: (1) duration e STRING '4'..'30' — numero puro seria 422
  // em toda cena, o massacre do primeiro render Omni de novo; e 'auto'
  // deixaria o FORNECEDOR escolher quantos segundos nos cobra. (2) t2v tem
  // aspect_ratio default 'auto' — sem 9:16 explicito o filme sai deitado.
  // (3) generate_audio default TRUE — falso explicito: a narracao e a do
  // usuario, palavra por palavra (C1); o mute do compose e a 2a trava.
  if (model === S25_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      duration: String(Math.max(4, Math.min(30, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 8)))),
      resolution: S25_RESOLUTION,
      generate_audio: false,
    }
  }
  if (model === S25_T2V_MODEL) {
    return {
      prompt,
      duration: String(Math.max(4, Math.min(30, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 8)))),
      resolution: S25_RESOLUTION,
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      generate_audio: false,
    }
  }
  if (model === OMNI_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      duration: Math.max(3, Math.min(10, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 8))),
    }
  }
  // KINEO-H3-SEM-REESCRITA-2026-09-16 (fundador: "melhorar os motores de baixo da tabela… nem sempre o motor vem
  // pronto"): o schema oficial da fal (minimax/h3/*/api, lido 16/09) tem `prompt_expansion_mode` com PADRÃO
  // "balanced" — a fal REESCREVE o nosso prompt antes de gerar. O contrato C1 (fala verbatim redistribuída por
  // cena) e o contrato de cena (fala × imagem) só valem se o texto chegar literal: com o expansor ligado, a
  // fala entre aspas e as proibições ("no on-screen text") podem sair reescritas. 'disabled' = o prompt vai como
  // está. Custo zero; validar no primeiro render H3 pela nota visual do /admin/coerencia.
  if (model === H3_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      duration: Math.max(5, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10))),
      resolution: H3_RESOLUTION,
      prompt_expansion_mode: H3_PROMPT_EXPANSION,
      // H3 native audio has no generate_audio switch in its official schema.
      // https://fal.ai/models/minimax/h3/image-to-video/api (2026-09-11)
    }
  }
  if (model === H3_MODELS.dialogue) {
    return {
      prompt,
      duration: Math.max(5, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10))),
      resolution: H3_RESOLUTION,
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      prompt_expansion_mode: H3_PROMPT_EXPANSION, // KINEO-H3-SEM-REESCRITA
      // https://fal.ai/models/minimax/h3/text-to-video/api (2026-09-11):
      // no generate_audio/audio_url input. Verify native dialogue in compose.
    }
  }
  // KINEO-H3MAX-2026-10-13 — MiniMax H3 Max: o MESMO payload do H3 (768P, prompt literal, duração inteira 5–15 da cena),
  // KINEO-H3MAX-2026-10-13 — só o endpoint muda. A duração do schema é decimal; mandamos o inteiro que o plano assinou e a
  // KINEO-H3MAX-2026-10-13 — sobra de até ~0,7 s que o modelo devolve sai na montagem (o compose corta no segundo da cena).
  // KINEO-H3MAX-2026-10-13 — https://fal.ai/models/minimax/h3-max/image-to-video/api · …/text-to-video/api (lidos 13/10)
  if (model === H3MAX_I2V_MODEL) { // KINEO-H3MAX-2026-10-13
    return { // KINEO-H3MAX-2026-10-13
      image_url: imageUrl, // KINEO-H3MAX-2026-10-13
      prompt, // KINEO-H3MAX-2026-10-13
      duration: Math.max(5, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10))), // KINEO-H3MAX-2026-10-13
      resolution: H3MAX_RESOLUTION, // KINEO-H3MAX-2026-10-13
      prompt_expansion_mode: H3_PROMPT_EXPANSION, // KINEO-H3MAX-2026-10-13 — mesmo interruptor do H3 ('disabled')
    } // KINEO-H3MAX-2026-10-13
  } // KINEO-H3MAX-2026-10-13
  if (model === H3MAX_MODELS.dialogue) { // KINEO-H3MAX-2026-10-13
    return { // KINEO-H3MAX-2026-10-13
      prompt, // KINEO-H3MAX-2026-10-13
      duration: Math.max(5, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10))), // KINEO-H3MAX-2026-10-13
      resolution: H3MAX_RESOLUTION, // KINEO-H3MAX-2026-10-13
      aspect_ratio: frame.falAspectRatio, // KINEO-H3MAX-2026-10-13 — t2v tem padrão 16:9: o 9:16 vai explícito
      prompt_expansion_mode: H3_PROMPT_EXPANSION, // KINEO-H3MAX-2026-10-13
    } // KINEO-H3MAX-2026-10-13
  } // KINEO-H3MAX-2026-10-13
  if (model === KLING3_I2V_MODEL) {
    const sec = Math.max(3, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10)))
    return {
      image_url: imageUrl,
      prompt,
      duration: String(sec),
      generate_audio: true,
    }
  }
  // KINEO-HOLLYWOOD-2026-07-09 — Kling 3 Pro dialogue scenes: 9:16, native
  // audio ON (the model generates the character's voice + lip sync from the
  // quoted line inside the prompt). No people-banning negative prompt here —
  // fictional people are the POINT of Hollywood Mode.
  // KINEO-HOLLYWOOD-21-2026-07-10 (bug a) — duration follows the planned scene
  // seconds (5 or 10, sized to the dialogue line by the router; default 10) so
  // a short line never leaves the person mute for half the clip.
  // KINEO-HOLLYWOOD-21-2026-07-10 (bug d) — anti-Chinese-text terms appended to
  // the EXISTING negative_prompt (Kling 3 is a Chinese model; on-screen text
  // renders in Chinese).
  // KINEO-HOLLYWOOD-22-2026-07-10 — this branch now ALSO serves hollywood
  // 'support' scenes (Seedance is out): same model, prompt is visual-only (no
  // quoted line), so generate_audio:true yields ambient sound, not speech.
  // Duration snap ≤6s→'5' covers both dialogue (exact 5|10) and support.
  // KINEO-UNIVERSAL-2026-08-25 — negativos anti-CGI viram condicionais.
  const antiCgi = stylized ? '' : 'cartoon, anime, illustration, 3d render, '
  if (model === KLING3_MODEL) {
    // KINEO-KLING3-IMAGENS-2026-09-17 — cena SEM fala (não tem `says: "`) leva o silêncio no negative_prompt, que é
    // onde o Kling 3 obedece; o prefixo de 17 palavras saiu da frente do prompt (rota). Cena de diálogo fica intacta.
    const semFala = !/says:\s*"/.test(prompt)
    const silencioNegativo = semFala ? 'talking, speaking, lip movement, mouth moving, lip sync, dialogue, ' : ''
    // KINEO-MOTORMAX-2026-08-16 — schema oficial: duration aceita QUALQUER
    // inteiro 3-15 (o snap 5|10 criava dead air ou fala cortada) e cfg_scale
    // (default 0.5) aumenta aderencia ao prompt — menos cena aleatoria/gemea.
    return {
      prompt,
      duration: String(Math.max(3, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10)))),
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      generate_audio: true,
      cfg_scale: 0.6,
      negative_prompt: antiCgi + silencioNegativo + 'blur, distort, low quality, watermark, text, logo, caption, chinese text, foreign text, on-screen text, readable signs, subtitles, captions, phone screen with text, rotated frame, sideways composition, vertical horizon, tilted horizon, soft focus, out of focus',
    }
  }
  if (model === SORA_MODEL) {
    return {
      prompt,
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      resolution: '720p',
      duration: 8,
    }
  }
  if (model === VEO_MODEL) {
    // KINEO-HOLLYWOOD-2026-07-09 — Hollywood cinematic scenes: native ambient
    // audio ON, and NO people ban in the negative prompt (fictional people are
    // allowed in Hollywood Mode). The classic faceless Veo path is unchanged.
    if (hollywood) {
      // KINEO-HOLLYWOOD-21-2026-07-10 (bug d) — anti-on-screen-text terms
      // appended to the existing negative_prompt.
      return {
        prompt,
        aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
        duration: '8s',
        // KINEO-VEO-1080-2026-08-16 — schema oficial fal veo3.1/fast: enum
        // 720p|1080p|4k e o PRECO E O MESMO em 720p e 1080p ($0.10/s
        // silencioso; 4k que dobra). Upgrade de qualidade gratis, ligado
        // antes do TAAFT (decisao do fundador 16/08). Creditos inalterados.
        resolution: '1080p',
        generate_audio: true,
        negative_prompt: antiCgi + 'blur, distort, low quality, watermark, text, logo, caption, chinese text, foreign text, on-screen text, readable signs, subtitles, captions, phone screen with text, rotated frame, sideways composition, vertical horizon, tilted horizon, soft focus, out of focus',
      }
    }
    // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o Veo 3.1 (t2v e i2v) recebe os segundos do PLANO: '4s' | '6s' | '8s' (schema da
    // fal do veo3.1/fast, US$ 0,10/s); sem `seconds` (modo IA, claim antigo, qualquer outro caminho) = '8s', exatamente o de
    // antes. Espelho de veoFalDuration (lib/cinematic/veoShots.ts): a regra fica escrita aqui porque guardiões executam
    // este builder isolado, sem imports. O ramo hollywood do Veo (acima) segue em '8s' fixo, byte a byte.
    return {
      prompt,
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      duration: typeof seconds === 'number' && seconds > 0 && seconds <= 4 ? '4s' : typeof seconds === 'number' && seconds > 0 && seconds <= 6 ? '6s' : '8s',
      // KINEO-VEO-720-2026-07-06 — era 720p por margem. KINEO-VEO-1080-2026-08-16:
      // fal cobra IGUAL em 720p e 1080p no veo3.1/fast (schema oficial conferido)
      // — Full HD ligado sem custo extra, antes do TAAFT.
      resolution: '1080p',
      generate_audio: false,
      // KINEO-MOTORMAX-2026-08-16 — safety_tolerance 5 (default 4): menos
      // bloqueio espurio de moderacao = menos cena dropada. Nossos prompts
      // sao b-roll documental — o filtro default e calibrado pra UGC livre.
      safety_tolerance: '5',
      negative_prompt: classicVisualNegativePrompt(visualMode, stylized === true),
      // KINEO-SEED-2026-07-24 — shared per-generation seed for cross-clip coherence.
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  // KINEO-CINEMATIC-ANCHOR-2026-07-24 — CLASSIC Kling image-to-video (2.5 Turbo
  // Pro i2v — the same endpoint Animate uses, lib/avatar/veed.ts). `image_url`
  // is THIS scene's own FLUX still; the clip animates it, so all scenes share
  // one palette/world without every scene opening on the same frame. Aspect
  // follows the 9:16 still (no aspect_ratio param, exactly like the O3 i2v
  // branch above). negative_prompt/cfg_scale mirror the Kling t2v branch so the
  // faceless brand carries over; the shared seed keeps retries stable. Only sent
  // for this model → every other (existing) call stays byte-identical.
  // KINEO-H3-TURBO-0511 — schema lido em 05/11: prompt, image_url, duration número até 15, resolution 768P, prompt_expansion_mode. O formato vem do quadro. O som nativo do clipe é zerado na montagem clássica (volume 0%).
  // KINEO-SEEDANCE-SAI-1111 — schema lido em 11/11 (fal.ai/models/minimax/h3-max-turbo/text-to-video/api): prompt, duration número 0,92–15,
  // resolution 480P|768P|1080P, aspect_ratio 21:9|16:9|4:3|1:1|3:4|9:16 (4:5 não existe → 3:4, o mais próximo), prompt_expansion_mode, seed.
  // Sem negative_prompt e sem áudio pedido (o som do clipe é zerado na montagem clássica, como no i2v).
  if (model === H3_TURBO_T2V_MODEL) {
    return {
      prompt,
      aspect_ratio: frame.falAspectRatio === '4:5' ? '3:4' : frame.falAspectRatio,
      duration: Math.max(2, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10))),
      resolution: '768P',
      prompt_expansion_mode: 'disabled',
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  if (model === H3_TURBO_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      duration: Math.max(2, Math.min(15, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10))),
      resolution: '768P',
      prompt_expansion_mode: 'disabled',
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  if (model === SEEDANCE_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      aspect_ratio: frame.falAspectRatio, // schema: default 16:9 — o still é 9:16, o pedido também
      resolution: process.env.KINEO_SEEDANCE_RESOLUTION || '720p',
      duration: String(Math.max(4, Math.min(12, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10)))),
      generate_audio: false,
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  if (model === VEO_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      aspect_ratio: frame.falAspectRatio, // schema: default 'auto'
      duration: typeof seconds === 'number' && seconds > 0 && seconds <= 4 ? '4s' : typeof seconds === 'number' && seconds > 0 && seconds <= 6 ? '6s' : '8s', // [TRAVA 8.2] VEO-PLANOS-2026-09-29 (ver o ramo t2v acima)
      resolution: '1080p',
      generate_audio: false,
      safety_tolerance: '5',
      negative_prompt: classicVisualNegativePrompt(visualMode, stylized === true),
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  // KINEO-KLING25-PLANOS-5S-2026-09-28 — o Kling 2.5 (t2v e i2v) recebe os segundos do PLANO: '5' no plano de 5 s, '10' no
  // plano longo e em todo chamador sem `seconds` (claim antigo, qualquer outro caminho) — exatamente o de antes. Schema da
  // fal do 2.5 turbo: duration '5' | '10' (US$ 0,07/s, docs/PRECOS-MOTORES-V4.md). Espelho de kling25FalDuration
  // (lib/cinematic/klingShots.ts): a regra fica escrita aqui porque guardiões executam este builder isolado, sem imports.
  if (model === KLING_I2V_MODEL) {
    return {
      image_url: imageUrl,
      prompt,
      duration: typeof seconds === 'number' && seconds > 0 && seconds <= 5 ? '5' : '10',
      negative_prompt: classicVisualNegativePrompt(visualMode, stylized === true),
      cfg_scale: 0.6,
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  if (model === KLING_MODEL) {
    return {
      prompt,
      duration: typeof seconds === 'number' && seconds > 0 && seconds <= 5 ? '5' : '10', // KINEO-KLING25-PLANOS-5S-2026-09-28 (ver o ramo i2v acima)
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      negative_prompt: classicVisualNegativePrompt(visualMode, stylized === true),
      cfg_scale: 0.6,
      // KINEO-SEED-2026-07-24 — shared per-generation seed for cross-clip coherence.
      ...(typeof seed === 'number' ? { seed } : {}),
    }
  }
  // KINEO-HOLLYWOOD-2026-07-09 — Hollywood support scenes on Seedance: native
  // ambient audio ON + duration follows the planned scene length (Seedance
  // accepts 5s/10s — round down to 5 only for short closers). Classic path below
  // is untouched.
  // KINEO-HOLLYWOOD-22-2026-07-10 — UNREACHABLE for hollywood since support
  // moved to Kling 3 (KLING3_MODEL branch above). Kept as-is in case support
  // ever needs to fall back to Seedance for cost reasons.
  if (hollywood) {
    // KINEO-HOLLYWOOD-21-2026-07-10 (bug d) — Seedance v1.5 pro has NO
    // negative_prompt param (verified against the fal schema in #440; adding
    // one risks a 422). The zero-readable-text rule rides in the POSITIVE
    // prompt suffix the router appends to every scene.
    return {
      prompt,
      aspect_ratio: frame.falAspectRatio, // KINEO-MULTIFORMATO-2026-09-02 — '9:16' sem `aspect`
      resolution: '720p',
      // KINEO-MOTORMAX-2026-08-16 — duration continua 4-12 no schema; exata =
      // sem dead air E mais barata (preco por token ∝ duracao).
      duration: String(Math.max(4, Math.min(12, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10)))),
      generate_audio: true,
    }
  }
  // Seedance (default).
  // ⚠️ KINEO-SEEDANCE-720-MARGEM-2026-08-20 — 1080p → 720p, e esta é a reversão
  // consciente do KINEO-1080-GERAL-2026-08-17. Aquele commit já avisava que o
  // custo dobrava e que "o pricing novo reequilibra"; o reequilíbrio nunca veio
  // — e a V6 (19/08) ainda BAIXOU o preço. Resultado medido hoje na sessão de
  // margem: o motor MAIS USADO da casa rodava a +5% de margem, praticamente no
  // zero, e cada trial de sucesso nos custava mais dinheiro.
  //
  // A CONTA, pela fórmula pública do fal (tokens = w×h×fps×s/1024, $1,20/M sem
  // áudio — conferida no schema oficial hoje, não estimada):
  //   1080×1920: cena de 8s = $0,467 → vídeo de 6 cenas = $2,80 → margem  +5%
  //    720×1280: cena de 8s = $0,207 → vídeo de 6 cenas = $1,24 → margem +52%
  //
  // POR QUE ISSO NÃO É REBAIXAR O PRODUTO:
  //   1. O ARQUIVO ENTREGUE CONTINUA 1080×1920 — o Creatomate monta no perfil
  //      de saída (lib/renderProfile), que não muda. O que muda é a resolução
  //      da FONTE de cada cena.
  //   2. O destino é TikTok/Shorts, que recomprime tudo para perto de 720p. A
  //      gente estava pagando 2,25× por pixels que a plataforma joga fora.
  //   3. O caminho para nitidez de verdade agora é PRODUTO, não custo
  //      escondido: o ✨HD Enhance (Topaz Proteus, 10cr) reconstrói detalhe em
  //      vez de só ter mais pixels — entrega mais que 1080p nativo e é
  //      receita, não despesa.
  //
  // Reversível sem deploy se o fundador não gostar do resultado visual:
  // KINEO_SEEDANCE_RESOLUTION=1080p na Vercel.
  return {
    prompt,
    // KINEO-MULTIFORMATO-2026-09-02 — este é o RETURN DEFAULT (Seedance 1.5, o
    // motor de 33% dos primeiros vídeos da casa) e foi o único dos 11 que
    // escapou da troca automática, por estar com indentação diferente dos
    // outros ramos. Sem esta linha, um pedido de 16:9 sairia deitado em todo
    // motor MENOS o mais usado — o pior tipo de defeito, o parcial.
    aspect_ratio: frame.falAspectRatio,
    resolution: process.env.KINEO_SEEDANCE_RESOLUTION || '720p',
    // KINEO-MOTORMAX-2026-08-16 — duracao exata 4-12 (schema): sem dead air e
    // ~20% mais barata quando a cena planejada e de 8s (preco por token).
    duration: String(Math.max(4, Math.min(12, Math.round(typeof seconds === 'number' && seconds > 0 ? seconds : 10)))),
    generate_audio: false,
    // KINEO-SEED-2026-07-24 — shared per-generation seed for cross-clip coherence.
    ...(typeof seed === 'number' ? { seed } : {}),
  }
}

// KINEO-ERA-LOCK-2026-07-09 (system-level, not GPT-dependent) — real failure:
// a Battle of Waterloo (1815) video rendered TANKS on the field and a made-up
// "Napoleon" face (frame-checked by Joseph, sent to a live Upwork client).
// Prompt-side instructions in analyze-idea help but the model/GPT can ignore
// words — so this is enforced IN CODE on every prompt before it reaches fal:
//  (a) visualPromptPolicy: faceless titled/famous figures become a silhouetted
//      figure seen from behind (AI can never match a real likeness anyway);
//  (b) eraLockSuffix(): if the script mentions a pre-1940 year or era word,
//      every scene prompt gets a hard period-accuracy tail (Seedance has no
//      negative_prompt param, so the positive prompt is the only lever).
// KINEO-GATE-FALSE-POSITIVE-2026-08-20 — mesma correção do router: a flag `i`
// anulava o [A-Z] da heurística título+Nome e "the captain radioed" virava
// pessoa real (bloqueou o render do fundador). Título+Nome agora é
// case-sensitive; só a lista de nomes explícitos mantém o `i`.

const ERA_YEAR_RE = /(?<![×✕*xX]\s{0,2})\b(?:1[0-8][0-9]{2}|19[0-3][0-9])\b(?!\s{0,2}(?:[×✕*xX]\s{0,2}\d|p\b|px\b|pixels?\b|fps\b|hz\b))/ // years 1000–1939 — KINEO-ROMANCE-ADULTO-2026-10-13: nunca um lado de resolução (1080 × 1920, 1080p, 1920px)
const ERA_WORD_RE =
  /\b(ancient|medieval|middle\s+ages|renaissance|victorian|napoleonic|roman\s+empire|byzantine|colonial\s+era|civil\s+war|revolutionary\s+war|b\.?c\.?e?\b|\d{1,2}(?:st|nd|rd|th)\s+century)\b/i
// KINEO-ROMANCE-ADULTO-2026-10-13 — d.hein.0 (13/10): "Resolution: 1080 × 1920" no pedido virou "period piece set strictly in
// KINEO-ROMANCE-ADULTO-2026-10-13 — the year 1080" (castelo medieval num romance de hoje). A especificação de tela sai do contexto
// KINEO-ROMANCE-ADULTO-2026-10-13 — antes da busca de ano: "resolution: 1080", "1080 x 1920", "1080 by 1920", "1080p", "1920px".
const RESOLUCAO_NO_PEDIDO_RE = /\b(?:resolution|resolução|resolucao|resolución|resolucion|res)\s*[:=]?\s*\d{3,4}(?:\s*(?:[×✕*xX]|by|por)\s*\d{3,4})?|\b\d{3,4}\s*(?:[×✕*xX]|by|por)\s*\d{3,4}\b|\b\d{3,4}\s*(?:p|px|pixels?|fps|hz)\b/gi // KINEO-ROMANCE-ADULTO-2026-10-13

// KINEO-ELENCO-ATE-O-FIM-0511 — "ancient hieroglyphics" (comparação) num filme de geladeira inteligente virava "period piece, absolutely no modern objects". Objeto de hoje na história: palavra de era sozinha não trava a época; ano escrito continua travando.
// KINEO-EPOCA-POSITIVA-1111 — ano antigo com era escrita (79 AD, 44 BC, 79 d.C., 44 a.C., 79 г. н.э.): o ERA_YEAR_RE só pega 1000–1939.
const ERA_ANTIGA_RE = /\b(\d{1,4})\s?(AD|A\.D\.|CE|BC|B\.C\.|BCE|d\.\s?C\.|a\.\s?C\.)(?![\p{L}])|(?<![\p{L}\p{N}])(\d{1,4})\s?(?:год\s?|г\.\s?)?(до\s?н\.\s?э\.|н\.\s?э\.)/iu
const OBJETO_DE_HOJE_RE = /\b(?:smart[\s-]?(?:fridge|phone|home|tv|watch|vacuum|speaker|device)s?|smartphones?|iphones?|wi-?fi|laptops?|robot vacuums?|auto-update|software update)\b/i
function eraLockSuffix(context: string): string {
  const ctx = (context || '').slice(0, 4000).replace(RESOLUCAO_NO_PEDIDO_RE, ' ') // KINEO-ROMANCE-ADULTO-2026-10-13 — era (context || '').slice(0, 4000)
  const yearMatch = ctx.match(ERA_YEAR_RE)
  const antigo = ctx.match(ERA_ANTIGA_RE) // KINEO-EPOCA-POSITIVA-1111 — "79 AD" sozinho também liga a trava
  if (!yearMatch && !antigo && (!ERA_WORD_RE.test(ctx) || OBJETO_DE_HOJE_RE.test(ctx))) return '' // KINEO-ELENCO-ATE-O-FIM-0511 · KINEO-EPOCA-POSITIVA-1111: + !antigo
  // KINEO-EPOCA-POSITIVA-1111 [CEO 11/11, ordem do dono: "Kling 7,5–8"] — a lista "no tanks, no cars, no trucks…" ia no prompt POSITIVO da imagem-chave
  // (FLUX) e do clipe (Kling 4, H3, S25: nenhum tem campo negativo) e CONVIDAVA o objeto: as duas Pompeias de 11/11 saíram com carro
  // moderno (6db4c2ca, 4 de 8 quadros) e TANQUES de guerra (4306e307, 3 de 8) — as imagens-chave já nasceram assim. A mesma lição do
  // "no phone" que desenhava o celular e do tanque de melaço de Boston. Agora a época vai em POSITIVO, sem nomear objeto de hoje, e o
  // ano antigo ("79 AD", "44 a.C.") vira o ano da trava em vez de "the historical era being narrated".
  const era = yearMatch ? `the year ${yearMatch[0]}` : antigo ? `the year ${antigo[1] ?? antigo[3]} ${/^(?:b|a\.?\s?c|до)/i.test(antigo[2] ?? antigo[4] ?? '') ? 'BC' : 'AD'}` : 'the historical era being narrated' // KINEO-EPOCA-POSITIVA-1111
  return (
    `, period piece set strictly in ${era}: every person, building, street, vehicle and object belongs to that exact time — ` +
    `period clothing, period architecture and period transport only, as it really looked then` // KINEO-EPOCA-POSITIVA-1111 — era: "…absolutely no modern objects, no tanks, no cars, no trucks, …"
  )
}

// #441 — AI Gen quality. The verbatim path (default flow: auto-structured
// script with [Pexels:] markers) had NO cinematic description — both the
// description and the query were the raw stock-search keywords, which produce
// flat, incoherent AI video (and invite the random-person bug). This turns each
// scene's NARRATION into one real cinematic SHOT description for Seedance, so
// the model gets a shot to direct instead of keyword soup. One gpt-4o-mini call
// for all scenes; on failure the caller uses the existing visual hint.
// The same approved mode/style governs descriptions, stills and video prompts.
// [TRAVA 8.2] KLING25-DESCRICOES-2026-09-28 — render real (Kling 2.5, 18 planos): o modelo devolveu 17 descrições e a cena 18
// subiu com a FALA crua ("a monster like this… Follow for the next one") → dinossauro num filme de furacão. Esta função
// continua sendo UMA chamada (o laço de 2 tentativas abaixo é o de sempre); quem a chama acima de 12 cenas é
// describeScenesCovered (lib/cinematic/sceneDescriptions): 2 lotes em paralelo + re-pedido só das faltantes. `lote` traz
// os números REAIS das cenas (1-based) e o total do filme — sem ele, a chamada é a de sempre, byte a byte.
// KINEO-PLANO-SEM-LUGAR-2511 (A) — as políticas visuais (uma por pedido, objeto novo a cada pedido) cujo pedido tem a chave ligada. WeakSet: some com o pedido.
const PISTA_DE_CLIMA_2511 = new WeakSet<object>()
// KINEO-CAMERA-NO-DESLOCAMENTO-2511 — as políticas visuais (uma por pedido, objeto novo a cada pedido) cujo pedido tem a chave ligada. WeakSet: some com o pedido.
const CAMERA_NO_DESLOCAMENTO_POLITICAS_2511 = new WeakSet<object>()
/** KINEO-CAMERA-POR-SECAO-2511 — quantas chamadas POR SEÇÃO ao descritor foram com a regra da câmera, por política do pedido (o carimbo do ensaio lê). */
const CAMERA_POR_SECAO_ENVIADA_2511 = new WeakMap<object, number>()
async function generateCinematicDescriptions(
  scenes: { voiceover: string; stockSearchQuery?: string; description: string }[],
  topic: string,
  visualPolicy: VisualPromptPolicy,
  lote?: { numeros: number[]; total: number },
  desenhoProtagonista?: { name: string; sheet: string } | null, // KINEO-DESENHO-LEO-0111 — só o desenho infantil: o personagem escolhido é o sujeito de todo plano
  kling4Gratis?: boolean, // KINEO-K4-SUJEITO-0111 v6 — só o Kling 4 grátis recebe a regra do sujeito central (nos outros motores clássicos ela não teve render de validação)
  porSecao?: boolean, // KINEO-PLANO-DA-FALA-1911 (A1) — cada item é uma SEÇÃO do roteiro (um plano curto do Kling 4 grátis): a regra do plano da fala
  modelo?: string, // KINEO-DESCRITOR-FORTE-1911 (A2) — o modelo forte (AI_TEXT_MODELS.planner) só no filme grátis com o interruptor; ausente = gpt-4o-mini, como sempre
  aoUsar?: (u: { model: string; usage: unknown; ms: number }) => void, // KINEO-DESCRITOR-FORTE-1911 (A2) — o ensaio do dry_run mede os tokens de cada chamada
): Promise<string[]> {
  const pistaDeClima2511 = typeof PISTA_DE_CLIMA_2511 !== 'undefined' && PISTA_DE_CLIMA_2511.has(visualPolicy) // KINEO-PLANO-SEM-LUGAR-2511 (A) — só com a chave (só a casa): a pista que é só entorno nunca vira o plano inteiro
  const cameraNoDeslocamento2511 = typeof CAMERA_NO_DESLOCAMENTO_POLITICAS_2511 !== 'undefined' && CAMERA_NO_DESLOCAMENTO_POLITICAS_2511.has(visualPolicy) // KINEO-CAMERA-NO-DESLOCAMENTO-2511 — só com a chave (só a casa)
  const list = scenes
    .map((s, i) => {
      const vo = (s.voiceover || '').trim()
      const hint = (s.stockSearchQuery || s.description || '').trim()
      return `Scene ${lote?.numeros[i] ?? i + 1}:\n  narration: ${vo || '(none)'}\n  visual hint: ${hint || '(none)'}`
    })
    .join('\n\n')

  let system = `You are a cinematographer. For each scene's narration line, write ONE vivid cinematic SHOT description (12-24 words) to feed a text-to-video AI.

RULES:
- Anchor the shot on the subject of that scene's narration (the exact place, object, event, number, or concept being said), as MEANT in the context of the whole script (KINEO-CASA-FICHA-0211).${temMarcaDeBusca(topic) ? `
- ${REGRA_DA_PISTA}` : ''}
${temMarcaDeBusca(topic) && typeof pistaDeClima2511 !== 'undefined' && pistaDeClima2511 === true ? `- ${REGRA_DA_PISTA_CLIMA_2511}
` : ''}- Approved visual direction: ${visualDescriptionDirection(visualPolicy)} Never invent an unrelated person to fill the scene.
- In scene 1, immediately show the literal subject/event of the opening narration, not a generic establishing landscape. Do not add events or claims absent from the scene.
- NEVER add a real-world landmark, named house, city, decade, year, brand or model that the narration or topic does not mention (no "Winchester Mystery House", "Amityville", "1910 farmhouse", "Nokia 3310" unless the narration says so). If the narration gives no era, the setting is PRESENT-DAY with present-day objects (a phone that receives a text message is a smartphone, never a rotary phone). Keep one consistent setting across scenes unless the narration moves.
- KINEO-CENA-ACAO-LADO-3110: show the ACTION the narration says (who does what to what), not only the subject or the setting, and put the camera on the side where that action is visible (a diver who knocks on a submarine window from outside = the diver outside in the dark water, knuckles on the glass). The narration can be in any language; always write the shot in English.
- KINEO-CENA-ACAO-LADO-3110: the LAST scene shows how the story ends (the outcome the last narration line says), in a different place, moment or angle from scene 1 — never repeat the opening shot.
- KINEO-FINAL-RESPOSTA-0111: when the opening narration promises an answer (a question, a secret, a mystery, "what they never told you"), the LAST scene SHOWS that concrete answer — the very object, place, creature or event the last narration line reveals — as the clear subject of the frame; never a mood shot, fog, a silhouette or a repeat of the opening.${kling4Gratis ? `
- KINEO-K4-SUJEITO-0111: the central subject the topic asks for (a vehicle, a creature, an object, or a child) is clearly visible in at least one shot, preferably the shot whose narration names it; a vehicle is shown as the machine itself, intact and in use (the missing aircraft flying in the sky), never replaced by people talking about it.` : ''}${desenhoProtagonista ? `
- KINEO-DESENHO-LEO-0111: ${desenhoProtagonista.name} (${desenhoProtagonista.sheet}) is the main subject of EVERY shot, clearly visible and doing the action; any animal or other character the narration mentions appears only beside ${desenhoProtagonista.name}, smaller, never alone and never instead of ${desenhoProtagonista.name}. Keep the same key object (same colour and pattern) and the same place, season and weather in every shot unless the narration changes them.` : ''}
- Include a camera move (aerial, slow push-in, tracking, pan, or macro), plus lighting and mood.
- VARY the camera move and framing across scenes — do not repeat the same shot type; rotate aerial / tracking / slow push-in / macro / wide / low-angle.
${typeof cameraNoDeslocamento2511 !== 'undefined' && cameraNoDeslocamento2511 === true ? `- ${REGRA_DA_CAMERA_2511}\n` : ''}- Keep the approved look, mood, color palette and lighting across all scenes, as if from the same film.
- Frame the subject in the upper two-thirds; keep the lower third uncluttered for on-screen captions.
- ${aspectSpec(visualPolicy.aspect).promptFraming}. No on-screen text, captions, or logos.
- ${NO_TEXT_OBJECT_DIRECTION}
${REGRAS_DO_ESCRITOR_DE_CENAS}
- Output ONLY valid JSON: { "descriptions": ["...", "..."] } with EXACTLY ${scenes.length} items, in scene order.`

  const userMsg = `Topic: ${topic.slice(0, 12000)}\n\nScenes:\n${list}${lote ? `\n\n(These are scenes ${lote.numeros.join(', ')} of a ${lote.total}-scene film; the other scenes are described in a separate call — keep the same look and vary the framing within this set.)` : ''}` // PEDIDO-FIEL-2610 — same route input cap; retain cast/constraints beyond character 200.

  // KINEO-VIGIA-DESCRICAO-2026-09-11 — render 802f024e: o modelo devolveu 2
  // descrições para 5 cenas e as cenas 3-5 subiram para a fal com o pedaço
  // CRU da narração como prompt visual. Contagem errada é violação do
  // contrato ("EXACTLY N items"), não falha de transporte: uma segunda
  // chamada, cobrando a contagem, antes de o chamador cair no texto cru.
  // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412 — fora do bloco recortado pelos guardiões antigos: abertura com fala vaga + entorno puxa sujeito da cena 2
  const ab0412 = (!lote || lote.numeros[0] === 1) && typeof enriquecerDescritorAbertura0412 === 'function' ? enriquecerDescritorAbertura0412(system, userMsg, scenes) : { system, userMsg, abertura: null }
  system = ab0412.system
  const userDescritor0412 = ab0412.userMsg
  let best: string[] = []
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const t0Descritor1911 = Date.now() // KINEO-DESCRITOR-FORTE-1911 (A2)
    // KINEO-CAMERA-POR-SECAO-2511 — a chamada por seção com a chave da câmera leva a regra do plano da fala COM a câmera, e o pedido conta a chamada (carimbo)
    const camPorSecao2511 = porSecao === true && typeof cameraNoDeslocamento2511 !== 'undefined' && cameraNoDeslocamento2511 === true && typeof REGRA_DO_PLANO_DA_FALA_COM_CAMERA_2511 === 'string'
    if (camPorSecao2511 && typeof CAMERA_POR_SECAO_ENVIADA_2511 !== 'undefined') CAMERA_POR_SECAO_ENVIADA_2511.set(visualPolicy, (CAMERA_POR_SECAO_ENVIADA_2511.get(visualPolicy) ?? 0) + 1)
    const completion = await openai.chat.completions.create(
      {
        model: modelo ?? 'gpt-4o-mini', // KINEO-DESCRITOR-FORTE-1911 (A2): ausente = o de sempre
        messages: [
          { role: 'system', content: porSecao ? sistemaPorSecao(system) + (camPorSecao2511 ? REGRA_DO_PLANO_DA_FALA_COM_CAMERA_2511 : REGRA_DO_PLANO_DA_FALA) : system }, // KINEO-CAMERA-POR-SECAO-2511 (camPorSecao2511: só com a chave) // KINEO-PLANO-DA-FALA-1911 (A1): só na chamada por seção · [ensaio A2 19/11] sem as linhas de câmera ("aerial" abria 34 de 47)
          { role: 'user', content: tentativa === 0 ? userDescritor0412 : `${userDescritor0412}\n\nYour previous answer had ${best.length} descriptions. Return EXACTLY ${scenes.length} descriptions, one per scene, in order.` },
        ],
        temperature: 0.6,
        max_tokens: Math.max(1000, 90 * scenes.length + 200), // [TRAVA 8.2] KLING25-DESCRICOES: espelho de descriptionTokenBudget (lib/cinematic/sceneDescriptions) — era 1000 fixo
        response_format: { type: 'json_object' },
      },
      // KINEO-DESC-RETRY-2026-07-24 — one retry so a single transient failure
      // (429/5xx/timeout) doesn't collapse the verbatim path to raw keyword-soup
      // queries. The caller's try/catch keeps the keyword fallback as last resort.
      { timeout: 15000, maxRetries: 1 },
    )
    try { aoUsar?.({ model: modelo ?? 'gpt-4o-mini', usage: (completion as { usage?: unknown }).usage ?? null, ms: Date.now() - t0Descritor1911 }) } catch { /* medir nunca derruba */ } // KINEO-DESCRITOR-FORTE-1911 (A2)

    const raw = completion.choices[0]?.message?.content?.trim() ?? ''
    if (!raw) continue
    const data = JSON.parse(raw) as { descriptions?: unknown }
    const arr = Array.isArray(data.descriptions) ? data.descriptions : []
    const got = arr.map((d) => (typeof d === 'string' ? d.trim() : ''))
    if (got.filter(Boolean).length > best.filter(Boolean).length) best = got
    if (best.filter(Boolean).length >= scenes.length) break
    console.warn(`[cinematic] #441 descritor devolveu ${best.filter(Boolean).length}/${scenes.length} cenas (tentativa ${tentativa + 1})`)
  }
  return best
}

// #369 — clip count = ceil(duration/9), capped 2..6. One ~9-10s clip per
// timeline slot so a 45s video gets 5 distinct clips and a 60s video gets 6
// (no looping/repetition in compose).
// Push #445 — cap raised 6→9. AI Gen clips are unique ~10s gens; a 60s video
// needs ~6-7 and a 90s needs ~9 distinct clips so compose (CLIP_LEN=10 for AI
// Gen) can cover the whole timeline without recycling/repeating. 45s→5, 60s→7,
// 90s→9 (was all capped at 6, which forced repetition on longer videos).
function clipCountForDuration(d: number): number {
  return Math.max(2, Math.min(9, Math.ceil(d / 9)))
}

// KINEO-SEED-2026-07-24 — deterministic per-generation seed. Derived from the
// stable claim/billing reference (cinematic-<claimId>, itself a pure function of
// user id + generationId) so a retried submit of the SAME generation always
// produces the SAME seed — the paid job is never re-diced. FNV-1a 32-bit hash
// (Math.imul, integer-safe) folded into a non-negative 31-bit int (mod 2^31);
// NOT Math.random (non-deterministic → breaks retry stability + reproducibility).
// A single shared seed across every classic scene is what makes the clips read
// as one coherent look/world instead of independent random draws.
function deterministicSeed(input: string): number {
  let h = 2166136261 // FNV-1a offset basis
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) % 2147483648 // 2^31 → [0, 2147483647]
}

// KINEO-HOLLYWOOD-2026-07-09 — `hollywood`/`seconds` forwarded to buildFalInput
// (audio-on variants); defaults keep every existing call byte-identical.
// KINEO-HOLLYWOOD-30-2026-07-10 — `imageUrl` forwarded to buildFalInput (Kling
// O3 i2v anchor); default keeps every existing call byte-identical.
// KINEO-MULTIFORMATO-2026-09-02 — `aspect` entra como ÚLTIMO parâmetro, pelo
// mesmo motivo dos anteriores: todo call site posicional existente continua
// idêntico e, sem ele, o payload sai com '9:16' — o literal que estava
// chumbado em 10 ramos deste arquivo.
// KINEO-KLING3-RETRY-2026-09-09 — erro transitório do fornecedor (capacidade,
// 429, 5xx, timeout de rede) ganha UMA segunda chance. Ambíguo nunca: o job
// pode existir e re-POSTar duplicaria a cobrança.
function isTransientSubmitError(e: unknown): boolean {
  if (e instanceof FalQueueSubmitError) {
    if (e.ambiguous) return false
    if (e.status === 429 || (typeof e.status === 'number' && e.status >= 500)) return true
    return /timeout|timed out|ETIMEDOUT|ECONNRESET|capacity|overloaded|try again/i.test(e.message)
  }
  const msg = e instanceof Error ? e.message : String(e)
  return /timeout|timed out|ETIMEDOUT|ECONNRESET|503|502|504|capacity|overloaded/i.test(msg)
}
async function submitToFalWithOneRetry(run: () => Promise<string | null>, label: string): Promise<string | null> {
  try {
    return await run()
  } catch (e) {
    if (!isTransientSubmitError(e)) throw e
    console.warn(`[cinematic] ${label}: erro transitório do fornecedor, retentando em 2,5 s —`, (e as Error)?.message)
    await new Promise((r) => setTimeout(r, 2500))
    return await run()
  }
}

async function submitToFal(prompt: string, model: string = SEEDANCE_MODEL, hd: boolean = true, hollywood: boolean = false, seconds?: number, imageUrl?: string, seed?: number, stylized?: boolean, aspect?: string | null, recordInput?: (input: Record<string, unknown>) => void): Promise<string | null> {
  try {
    const input = buildFalInput(model, prompt, hd, hollywood, seconds, imageUrl, seed, stylized, aspect)
    if (typeof input.prompt === 'string') input.prompt = promptH3EmPe0612(model, input.prompt) // KINEO-QUADRO-EM-PE-H3-0612
    recordInput?.(input) // KINEO-CENA-RETRY-3010 — exact replay, including any seed; never re-plan a failed scene.
    const id = await submitFalQueueOnce(
      model,
      input,
    )
    // KINEO-353A.1 — NAO empurra mais nada no vetor de cenas aqui.
    // O #353A fazia `outcomes.push(cenaAceita(outcomes.length, ...))`, e
    // `outcomes.length` e ORDEM DE CONCLUSAO, nao indice de cena: num pool de
    // 3, a cena 5 virava "cena 0". Alem disso submitToFal e usada por stills,
    // Hollywood e salvage — cada push criava uma CENA FANTASMA no vetor do
    // plano classico. Quem registra cena agora e o dispatcher, com o indice
    // real vindo do chamador.
    return id
  } catch (err) {
    // #366 — surface the FULL fal error (status + body + message) so a model /
    // param / access issue is diagnosable straight from Vercel logs (the bare
    // object stringified to "[object]" before, hiding the real cause).
    const e = err as { status?: number; body?: unknown; message?: string; name?: string }
    const status = err instanceof FalQueueSubmitError ? err.status ?? undefined : e?.status
    // KINEO-353A — REDACAO. O #366 imprimia `body` (o corpo cru da Fal) para
    // diagnosticar de dentro do log da Vercel. Isso some: corpo de fornecedor
    // pode conter prompt, URL de midia e eco de header. O que fica e a
    // CLASSIFICACAO, que e o que a gente realmente precisava ler — e que agora
    // tambem e persistida, em vez de morrer no console em 1 hora.
    const classe = classifyProviderFailure({
      status: status ?? null,
      ambiguous: err instanceof FalQueueSubmitError ? err.ambiguous : true,
      message: e?.message,
    })
    console.error('[cinematic] fal submit falhou:', JSON.stringify({
      model,
      provider_http_status: status ?? null,
      disposition: classe.disposition,
      reason_class: classe.reason_class,
      retry_safety: classe.retry_safety,
    }))
    // KINEO-FAL-ALARM-2026-07-06 — flag an exhausted-balance failure so the POST
    // handler alerts the founder + soft-queues instead of hard-erroring.
    // KINEO-353A — agora exige a CLASSE saldo; 403 de acesso nao entra mais aqui.
    if (looksExhausted({ status, message: e?.message })) ctxDespacho().balanceExhausted = true
    // KINEO-MOTIVO-REAL-2026-09-16 (fundador: "melhorar os motores de baixo da tabela"): o render Omni de 16/09 04:48
    // gravou 5 cenas "unknown / http null" no ledger; o log da Vercel dizia 403 balance_quota (saldo do fal). A classe
    // morria aqui, no console. Agora fica no contexto para o registro da cena.
    ctxDespacho().ultimaRecusa = { model, status: status ?? null, reason_class: classe.reason_class, message: (e?.message ?? '').slice(0, 160) }
    // A transport/408/5xx or a success response without an id cannot prove
    // that Fal did not accept the paid job. Never re-POST that scene.
    if (!(err instanceof FalQueueSubmitError) || err.ambiguous) throw err
    return null
  }
}

// ═══ KINEO-TRIAL-STALL-2026-08-14 ═══════════════════════════════════════════
// A ROTA DO MOTOR DE 20 CRÉDITOS NÃO TINHA UMA ÚNICA LINHA DE TELEMETRIA DE
// RECUSA. Medido hoje: `compose_refused` tem 39 linhas em 45 dias e TODAS as 39
// são `free_fast_limit`. Zero `insufficient_credits_ai` — não porque a recusa
// não aconteça, mas porque quem recusa o AI Generated é ESTA rota, e
// `logComposeRefusal` mora em /api/compose. A operação vinha deduzindo o
// encalhe do trial por aritmética sobre `credit_debits` (sprint das 13h)
// porque não existe evento nenhum para ele.
//
// NOME DE EVENTO REUSADO DE PROPÓSITO (`compose_refused`, não um nome novo):
// mesma decisão de KINEO-EXAMPLES-PROVA-SEM-PORTA — a recusa entra no placar
// que a operação JÁ lê em vez de viver num evento só dela. O `path` distingue
// a origem, e o `reason` continua sendo a chave de agrupamento.
//
// AWAIT, nunca `void`: a linha seguinte responde 402 e uma lambda que responde
// pode ser congelada antes da promessa resolver — instrumento que só grava
// quando dá sorte não é instrumento. O custo é irrelevante num caminho que já
// é o caminho do erro, e o try/catch garante que a telemetria nunca vire a
// causa de uma recusa virar 500.
// ═══ KINEO-TRIAL-STALL-FALSO-2026-08-15 ═══════════════════════════════════
// POR QUE ESTA FUNÇÃO EXISTE — um caso REAL, medido, com carimbo de hora.
//
// O paywall `trial_credits_stalled` (KINEO-TRIAL-STALL-2026-08-14) DISPAROU
// PELA PRIMEIRA VEZ NA HISTÓRIA DO BANCO em 15/08 — e a estreia dele foi um
// FALSO POSITIVO. 5 eventos, 1 pessoa, uma sessão só:
//
//   16:41:04  credit_debits: −20 (render `cinematic-b911…`)  saldo 39 → 19
//   16:42:37  compose_refused balance=19 needed=20 → "Your trial has 19
//             credits left and an AI video needs 20. Add a plan…" + modal
//   …×5 até 16:45:58 (a pessoa insistiu 5 vezes)
//   17:30:57  refunded_at gravado — o crédito VOLTOU, 49 min depois
//
// Ou seja: durante 49 minutos a conta tinha 39 créditos e um render morto
// segurando 20 deles, e a tela vendeu um plano usando o número temporário
// como se fosse o fim do trial. A pessoa JÁ TINHA clicado em checkout às
// 16:15 e abandonado; recebeu mais 5 pedidos de compra baseados numa conta
// que o próprio sistema sabia que ia se desfazer sozinha.
//
// O saldo NÃO está errado — 19 é mesmo o que dá para gastar naquele segundo,
// e por isso a recusa continua sendo 402. O que está errado é o DIAGNÓSTICO:
// isto não é "seu trial acabou", é "o seu outro vídeo está segurando".
//
// ⚠️ A ARMADILHA QUE A 1ª PASSADA CAIU, registrada para nunca mais:
// `refunded_at IS NULL` NÃO significa "em voo". Um render BEM-SUCEDIDO fica
// `refunded_at NULL` PARA SEMPRE (o débito de 1 crédito das 16:08 desta mesma
// conta está assim, e entregou vídeo). Usar só esse predicado prometeria a
// volta de um crédito que a pessoa GASTOU de verdade — mentira pior do que a
// que estamos consertando, porque essa nunca se resolve sozinha.
//
// ⚠️ A SEGUNDA ARMADILHA: `trial_credits_used` também não serve de sinal. Ele
// acompanha o DÉBITO, não a entrega (lib/reverseTrial:22 soma no débito e o
// estorno subtrai), então às 16:42 ele valia 21 e só voltou a 1 às 17:30 —
// `granted − used` daria os mesmos 19 e não veria nada.
//
// O TESTE QUE DECIDE é o da ENTREGA, por TEMPO e não por render_id: um débito
// de cinematic nasce com um id (`cinematic-…`) e o vídeo final é composto com
// OUTRO id (é por isso que sweepStuckRenderDebits exclui `cinematic-%` e
// delega para sweepAbandonedCinematicDebits). Logo "existe linha em `videos`
// com esse render_id" é inútil aqui. "A conta ganhou ALGUM vídeo depois deste
// débito" é o teste certo e é uma consulta indexada por (user_id, created_at).
//
// JANELA: CINEMATIC_ABANDON_CUTOFF_MS (45 min) + 60 min de folga, porque a
// varredura é HORÁRIA — 105 min é o pior caso real de um crédito preso. Um
// débito mais velho que isso não desculpa nada e cai no fluxo antigo.
//
// FAIL-CLOSED em tudo: qualquer erro de leitura devolve 0 e o comportamento
// volta a ser exatamente o de antes. Esta função NUNCA libera geração, NUNCA
// devolve crédito e NUNCA muda preço — ela só decide QUAL FRASE o usuário lê.
//
// ⚠️ ATUALIZAÇÃO 03/09 (sprint-assinaturas #5): a frase acima continua valendo
// para ESTA função, mas não descreve mais o caminho inteiro. Quem devolve
// crédito agora é a irmã `releaseHeldCreditsNow`, logo abaixo — e ela devolve
// chamando a MESMA varredura do cron horário, com a mesma prova de abandono.
// Este helper continua sendo só o diagnóstico; a decisão de agir é da outra.
const HELD_CREDIT_LOOKBACK_MS = 45 * 60 * 1000 + 60 * 60 * 1000
const EMPTY_HOLD: UnsettledHold = { held: 0, newestAgeMs: null }
// KINEO-CREDITO-PRESO-2026-09-03 — a régua dos 12 minutos e a decisão de
// "render ainda no forno" moram em lib/credits/heldRender.ts, junto com os 16
// casos de produção que as justificam. Aqui só se usa.
//
// Este helper passa a devolver TAMBÉM a idade do débito
// mais NOVO que segura crédito. É essa idade que separa os dois casos que hoje
// recebem a mesma frase: render ainda no forno (mediana medida: 2 minutos —
// 11 das 16 recusas) e render velho que já morreu. Fail-closed continua
// devolvendo held=0, que preserva o comportamento antigo inteiro.
// A tela reconecta com o MESMO generationId quando o fetch cai (aba em segundo plano, rede do celular). // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
// Esse pedido já debitou, então o saldo lido é o de DEPOIS do próprio filme. Caso real (TR, 13/10 19:36): débito de 9, reconexão 10 s // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
// depois → saldo 5 < 9 → 402 credits_held_by_render pelo crédito do PRÓPRIO filme → tela "failed" e painel FAILED com 3/3 cenas no forno. // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
// Débito vivo desta geração = reconexão: o portão de saldo não vale, e o claim logo abaixo (replay/pending) decide sem debitar de novo // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
// (débito idempotente pelo mesmo render_id). Geração nova nunca tem débito. Erro de leitura → false → portão antigo (fail-closed). // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
async function geracaoJaDebitada(userId: string, generationId: string): Promise<boolean> { // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
  try { // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    if (!url || !key) return false // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    const db = createAdminClient(url, key, { auth: { persistSession: false } }) // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    const { data, error } = await db.from('credit_debits').select('user_id, refunded_at').eq('render_id', `cinematic-${cinematicClaimId(userId, generationId)}`).maybeSingle() // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    if (error || !data) return false // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    return data.user_id === userId && !data.refunded_at // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
  } catch { return false } // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
} // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
// KINEO-PLANO-PRIMEIRO-FILME-1111 — quantos filmes a conta já recebeu (o mesmo critério do Kling 4 grátis: videos sem 'failed'). Erro de leitura → null →
// a recusa de sempre (nunca adivinha "1º filme"). Só é chamada quando o pedido é um plano de câmera (raro).
async function filmesEntreguesDaConta(userId: string): Promise<number | null> { // KINEO-PLANO-PRIMEIRO-FILME-1111
  try { // KINEO-PLANO-PRIMEIRO-FILME-1111
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY // KINEO-PLANO-PRIMEIRO-FILME-1111
    if (!url || !key) return null // KINEO-PLANO-PRIMEIRO-FILME-1111
    const db = createAdminClient(url, key, { auth: { persistSession: false } }) // KINEO-PLANO-PRIMEIRO-FILME-1111
    const { count, error } = await db.from('videos').select('id', { count: 'exact', head: true }).eq('user_id', userId).neq('status', 'failed') // KINEO-PLANO-PRIMEIRO-FILME-1111
    return error || typeof count !== 'number' ? null : count // KINEO-PLANO-PRIMEIRO-FILME-1111
  } catch { return null } // KINEO-PLANO-PRIMEIRO-FILME-1111
} // KINEO-PLANO-PRIMEIRO-FILME-1111
type UnsettledHold = { held: number; newestAgeMs: number | null }
async function creditsHeldByUnsettledRender(userId: string): Promise<UnsettledHold> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return EMPTY_HOLD
    const db = createAdminClient(url, key, { auth: { persistSession: false } })
    const since = new Date(Date.now() - HELD_CREDIT_LOOKBACK_MS).toISOString()

    const { data: debits, error } = await db
      .from('credit_debits')
      .select('amount, created_at')
      .eq('user_id', userId)
      .eq('kind', 'video')
      .is('refunded_at', null)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(5)
    if (error || !debits || debits.length === 0) return EMPTY_HOLD

    // O débito mais ANTIGO da janela define o corte: se a conta não recebeu
    // NENHUM vídeo desde então, nenhum destes débitos entregou.
    const oldest = debits[debits.length - 1]
    const { data: delivered, error: vidErr } = await db
      .from('videos')
      .select('created_at')
      .eq('user_id', userId)
      .gte('created_at', String(oldest.created_at))
      .order('created_at', { ascending: false })
      .limit(1)
    if (vidErr) return EMPTY_HOLD // fail-closed: sem prova de não-entrega, não afirma nada

    // ⚠️ 2ª passada: comparar os instantes como NÚMERO, nunca como string.
    // ISO lexicográfico só coincide com a ordem cronológica quando os dois
    // lados têm exatamente o mesmo formato (mesmo offset, mesmas casas de
    // fração) — um "Z" contra um "+00:00", ou 6 casas contra 3, inverte a
    // comparação em silêncio e o `tsc` fica verde.
    //
    // ⚠️ E O SENTIDO DA FALHA IMPORTA (2ª passada, contra a minha própria
    // linha anterior): um `created_at` ilegível NÃO pode ser tratado como
    // "não entregue", porque isso SOMA no `held` e a soma é o que gera a
    // promessa de crédito de volta. Débito que não dá para datar é PULADO —
    // no máximo a pessoa lê a frase antiga, nunca uma promessa inventada.
    const lastVideoMs =
      delivered && delivered.length > 0 ? Date.parse(String(delivered[0].created_at)) : NaN
    let held = 0
    let newestMs: number | null = null
    for (const d of debits) {
      const debitMs = Date.parse(String(d.created_at))
      if (!Number.isFinite(debitMs)) continue
      // Entregou = existe vídeo com created_at >= o deste débito.
      if (Number.isFinite(lastVideoMs) && lastVideoMs >= debitMs) continue
      const amount = typeof d.amount === 'number' ? d.amount : Number(d.amount)
      if (Number.isFinite(amount) && amount > 0) {
        held += amount
        // `debits` vem ordenado do mais novo para o mais antigo, mas não
        // dependo disso: pego o MAIOR instante entre os que realmente somam.
        if (newestMs === null || debitMs > newestMs) newestMs = debitMs
      }
    }
    return { held, newestAgeMs: newestMs === null ? null : Math.max(0, Date.now() - newestMs) }
  } catch (err) {
    console.warn(
      '[cinematic] held-credit lookup failed (ignorado):',
      err instanceof Error ? err.message : String(err),
    )
    return EMPTY_HOLD
  }
}

// ═══ KINEO-CREDITO-PRESO-2026-09-03 (sprint-assinaturas #5) ═════════════════
// O ESTORNO DEIXA DE ESPERAR A VARREDURA HORÁRIA.
//
// A frase que estas duas funções existem para apagar: "A video you already
// started is still holding N credits. If it doesn't finish, they come back
// automatically within the hour." Ela é VERDADE — e mata o cliente. Medido em
// produção (`compose_refused` reason='credits_held_by_render', externos):
// 16 recusas · 10 pessoas · ZERO viraram filme em 24h · 8 das 10 nunca viram
// um filme da Kineo · 16 de 16 débitos estornados DEPOIS, com a pessoa já
// fora. Uma delas (ferruxezimzade) levou a mesma parede 5 vezes em 84
// segundos. Ninguém espera uma hora por um produto que acabou de dizer não.
//
// Aqui a rota chama a MESMA varredura do cron horário, escopada nesta pessoa,
// antes de recusar. Se o estorno acontece, o saldo é relido e o filme sai
// AGORA. Se não acontece (render ainda vivo, prova de morte ausente), nada
// muda: a recusa continua, só com a frase certa.
//
// Zero risco financeiro novo: mesmo cutoff, mesma cadeia de prova de
// não-entrega e mesmo estorno idempotente do cron. Esta função NUNCA relaxa
// critério; ela só antecipa o relógio.
type LiveHoldRelease = { attempted: boolean; refunded: number; creditsReturned: number; error: string | null }
const NO_LIVE_RELEASE: LiveHoldRelease = { attempted: false, refunded: 0, creditsReturned: 0, error: null }

async function releaseHeldCreditsNow(userId: string): Promise<LiveHoldRelease> {
  try {
    // limit 5: o helper de `held` também olha 5 débitos. Mais que isso nesta
    // janela não é caso de crédito preso, é outra coisa — e o cron pega.
    const swept = await sweepAbandonedCinematicDebits({ userId, limit: 5 })
    return { attempted: true, refunded: swept.refunded, creditsReturned: swept.creditsReturned, error: null }
  } catch (err) {
    // Fail-closed: qualquer erro devolve "não estornei nada" e a recusa segue
    // exatamente como era antes desta jogada.
    return { attempted: true, refunded: 0, creditsReturned: 0, error: err instanceof Error ? err.name : 'unknown' }
  }
}

/** Saldo relido do banco depois do estorno ao vivo. `null` = não deu para ler
 *  (e aí o saldo antigo continua valendo — nunca se INVENTA crédito). */
async function rereadVideoCredits(userId: string): Promise<number | null> {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return null
    const db = createAdminClient(url, key, { auth: { persistSession: false } })
    const { data, error } = await db.from('profiles').select('video_credits').eq('id', userId).maybeSingle()
    if (error || !data) return null
    const v = (data as { video_credits?: unknown }).video_credits
    const n = typeof v === 'number' ? v : Number(v)
    return Number.isFinite(n) ? n : null
  } catch {
    return null
  }
}

/** KINEO-CREDITO-PRESO-2026-09-03 — o desfecho do estorno ao vivo vira linha
 *  em `events`, com `unblocked` dizendo se o filme saiu no mesmo clique. É por
 *  este campo que a jogada é medida (ver diário #5). Telemetria NUNCA derruba
 *  geração: try/catch e segue. */
async function logHeldCreditRelease(userId: string | null, metadata: Record<string, unknown>): Promise<void> {
  try {
    if (!userId) return
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) return
    const db = createAdminClient(url, key, { auth: { persistSession: false } })
    await db.from('events').insert({
      user_id: userId,
      name: 'credits_held_release_attempted',
      path: '/api/generate-video-cinematic',
      metadata,
    })
  } catch (err) {
    console.warn(
      '[cinematic] held-release telemetry failed (ignorado):',
      err instanceof Error ? err.message : String(err),
    )
  }
}

async function logCinematicRefusal(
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
      name: 'compose_refused',
      path: '/api/generate-video-cinematic',
      // `reason` DEPOIS do spread, sempre: `...metadata` por último é colisão
      // silenciosa (lição de 08/08 — um `reason` já foi sobrescrito neste
      // repositório e o evento gravou outra coisa por meses).
      metadata: { ...metadata, reason },
    })
  } catch (err) {
    console.warn(
      '[cinematic] refusal telemetry failed (ignorado):',
      err instanceof Error ? err.message : String(err),
    )
  }
}

export async function POST(req: NextRequest) {
  // KINEO-353A — TODO o corpo roda dentro de um contexto proprio. Duas
  // requisicoes simultaneas na mesma instancia nao se enxergam mais.
  return despacho.run(novoContextoDeDespacho(), async () => {
    const ctx = ctxDespacho()
    const res = await manipularPost(req)
    // A Response REAL — inclusive 402/409/503 vindos do publish/settlement.
    await finalizarDespacho(ctx, res)
    if (ctx.balanceExhausted) await alertarFundadorFalSemSaldo({ engine: ctx.engine }) // KINEO-FILA-QUEDA-FAL-2810 — 1 e-mail/hora em PT com o placar (teto 3 s, nunca lança); o de 6 h do falAlert segue no finalizador
    if (!res.ok) return await anexarFixDaRecusa(res) // KINEO-RECUSA-BOTAO-3110 — toda recusa com conserto conhecido leva `fix` (código + números) para o botão de 1 clique; o finalizador já leu a Response real acima
    return res
  })
}

async function manipularPost(req: NextRequest) {
  let activeBirthClaim: {
    db: SupabaseClient
    secret: string
    userId: string
    generationId: string
    billingReference: string
    debitConfirmed: boolean
  } | null = null
  let providerSubmissionMayExist = false
  // Unlike providerSubmissionMayExist (also true for a known accepted ID),
  // this records an unbound/unknown paid scene. A null slot alone is NOT
  // evidence of rejection. Publish the distinction inside the signed response.
  let cinematicSubmissionUncertain = false
  // ═══ sprint-assinaturas #14 (04/09) — O CLIQUE QUE MORRE COM A ABA ═══════
  // Medido em produção (14d, externos): 407 cliques em gerar, 25 deles (21
  // pessoas, 19 SEM UM FILME NA VIDA) não deixaram UM ÚNICO registro no
  // servidor — nem claim, nem despacho, nem erro, nem recusa. Não é falha do
  // motor: é a requisição morrendo junto com a aba. Quando tudo vai bem o
  // claim nasce 20s depois do clique (p90 60s), e a MEDIANA de tempo até essas
  // pessoas saírem da tela é de 7 SEGUNDOS — 13 das 25 sumiram em menos de 60s.
  // A casa ficava cega: nenhuma rede de segurança pode resgatar o que nunca
  // existiu. Este par de marcadores é a caixa-preta. O de abertura é gravado
  // ANTES de qualquer trabalho caro (o client admin nasce ~1s depois de a
  // requisição chegar; tudo antes dele é parse e leitura barata) e o de fecho
  // no finally, que roda em TODO caminho de saída — sucesso, 4xx, 5xx e
  // exceção. Aberto e nunca fechado = a função foi morta no meio, e a Fase 5
  // do cron de resgate avisa a pessoa. NÃO muda uma linha de geração.
  let attemptTrace: { db: SupabaseClient; userId: string; generationId: string } | null = null
  let releaseActiveBirthClaim: ((reason: string) => Promise<boolean>) | null = null
  try {
    if (!process.env.FAL_KEY) {
      return NextResponse.json(
        { error: 'Cinematic mode is not configured. Please contact support.' },
        { status: 500 }
      )
    }

    // KINEO-FILA-QUEDA-FAL-2810 — modo serviço: o cron resume-parked-renders retoma o filme estacionado (fal sem saldo/capacidade)
    // com o MESMO contrato do finish-orphan-jobs → generate-video-fast: Bearer CRON_SECRET + x-kineo-service-user. O e-mail vem
    // do auth (autoritativo), nunca de profiles (editável). Sem os dois cabeçalhos, o caminho é o de sempre, byte a byte.
    const serviceUserHeader = (req.headers.get('x-kineo-service-user') ?? '').trim() // KINEO-FILA-QUEDA-FAL-2810
    const isServiceJob = !!process.env.CRON_SECRET && req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}` && /^[0-9a-f-]{36}$/i.test(serviceUserHeader) // KINEO-FILA-QUEDA-FAL-2810
    let supabase: SupabaseClient // KINEO-FILA-QUEDA-FAL-2810
    let user: { id: string; email?: string | null; email_confirmed_at?: string | null } | null // KINEO-FILA-QUEDA-FAL-2810
    if (isServiceJob) { // KINEO-FILA-QUEDA-FAL-2810
      const svcUrl = process.env.NEXT_PUBLIC_SUPABASE_URL // KINEO-FILA-QUEDA-FAL-2810
      const svcKey = process.env.SUPABASE_SERVICE_ROLE_KEY // KINEO-FILA-QUEDA-FAL-2810
      if (!svcUrl || !svcKey) return NextResponse.json({ error: 'Service mode unavailable.' }, { status: 503 }) // KINEO-FILA-QUEDA-FAL-2810
      supabase = createAdminClient(svcUrl, svcKey, { auth: { persistSession: false, autoRefreshToken: false } }) // KINEO-FILA-QUEDA-FAL-2810 — as leituras abaixo filtram por user.id
      const { data: svcUser } = await supabase.auth.admin.getUserById(serviceUserHeader) // KINEO-FILA-QUEDA-FAL-2810
      user = svcUser?.user ? { id: svcUser.user.id, email: svcUser.user.email ?? null, email_confirmed_at: svcUser.user.email_confirmed_at } : null // KINEO-FILA-QUEDA-FAL-2810
      // O país do CLIQUE (gravado no render_parked) volta como x-vercel-ip-country: a Vercel reescreve esse cabeçalho pelo IP de quem
      // chama (a lambda do cron), e a cota grátis por país (lib/freeFilmPolicy paisDoRequest, 5 leituras nesta rota) decidiria errado.
      const svcCountry = (req.headers.get('x-kineo-service-country') ?? '').trim().toUpperCase() // KINEO-FILA-QUEDA-FAL-2810
      if (/^[A-Z]{2}$/.test(svcCountry)) { const h = new Headers(req.headers); h.set('x-vercel-ip-country', svcCountry); req = new NextRequest(req.url, { method: req.method, headers: h, body: await req.text() }) } // KINEO-FILA-QUEDA-FAL-2810
      console.log(`[cinematic] service-job mode for user=${serviceUserHeader.slice(0, 8)} country=${svcCountry || '-'}`) // KINEO-FILA-QUEDA-FAL-2810
    } else { // KINEO-FILA-QUEDA-FAL-2810
      supabase = createClient() // KINEO-FILA-QUEDA-FAL-2810 — era: const supabase = createClient()
      const { data: { user: cookieUser } } = await supabase.auth.getUser() // KINEO-FILA-QUEDA-FAL-2810
      user = cookieUser // KINEO-FILA-QUEDA-FAL-2810
    } // KINEO-FILA-QUEDA-FAL-2810
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 })
    }
    // The account can change in another tab while the editor waits. The
    // optional owner can only reject a mismatch, never authenticate a request.
    const clickOwner = req.headers.get('x-kineo-film-owner')
    if (clickOwner != null && clickOwner !== user.id) {
      return NextResponse.json({ error: 'The signed-in account has changed. Check your account before continuing.' }, { status: 409 })
    }

    // KINEO-HOLLYWOOD-2026-07-09 — `language` accepted (already sent by the
    // client) so the Hollywood planner knows the input language.
    // KINEO-CHARACTER-LOCK-2026-07-10 — characterId: a saved character (My
    // Characters) whose portrait replaces the generated Hollywood PORTRAIT
    // anchor → the SAME person appears across every video the user makes.
    // KINEO-HOLLYWOOD-HOST-2026-07-13 — two new OPTIONAL fields (absent →
    // byte-identical behavior): `vertical` (the analyze-idea niche, forwarded
    // by the client) pins the SAME narrator persona here and in /api/compose;
    // `brollScenes[].userFootageUrl` (My Footage, same contract as
    // generate-video-fast) is the prepared hook for demo scenes using the
    // user's own clips.
    // KINEO-VERBATIM-SEM-MARCADOR-2026-08-24: `script_mode` ('verbatim'|'ai')
    // e `dry_run` (validador de $0, só contas do fundador) entram no contrato.
    let body: { look?: unknown; generationId?: string; prompt?: string; duration?: number; allow_shorter_duration?: boolean; engine?: string; language?: string; vertical?: string; characterId?: string; script_mode?: string; k4_personagem_fixo?: boolean; k4_reference_plan?: unknown; k4_gratis_ensaio?: boolean; /* KINEO-K4-GRATIS-20S-1711 — só isDryRunAccount: o filme grátis do Kling 4 com teto de 20 s neste pedido */ dry_run?: boolean | 'stills'; /* KINEO-BANCO-PROVA-2710 — 'stills' = o banco de pedidos-prova (para no still, só conta do ensaio) */ brollScenes?: Array<{ sceneNumber?: number; brollPrompt?: string; shotType?: string; negativePrompt?: string; userFootageUrl?: string }>; globalStyle?: { mood?: string; lighting?: string; cameraStyle?: string }; /* KINEO-K4-SUJEITO-0111 — a ideia de onde o roteiro estruturado pelo cliente nasceu (só o sujeito obrigatório do Kling 4 lê) */ original_idea?: string }
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
    }
    // KINEO-DESENHO-FALA-PUBLICO-2412 — `como_cliente` no dry_run da casa: o pedido anda com o e-mail neutro (nenhuma chave da casa) até o relatório do ensaio, que não gasta.
    const contaDaCasaNoEnsaio2412 = ensaioComoCliente2412(body, isDryRunAccount(user.email)) ? user.email ?? null : null
    if (contaDaCasaNoEnsaio2412) user.email = EMAIL_DO_ENSAIO_2412
    const ensaioPersonagemFixo = fixedCharacterEnabled(user.email, body.k4_personagem_fixo)
    if (body.k4_personagem_fixo === true && body.dry_run === true) {
      if (!ensaioPersonagemFixo) return NextResponse.json({ error: 'Rehearsal disabled.' }, { status: 403 })
      const preview = referenceRehearsal(body.k4_reference_plan)
      return preview ? NextResponse.json(preview) : NextResponse.json({
        reason: 'prepared_reference_plan_required', charged: false,
      }, { status: 422 })
    }
    // KINEO-APARENCIA-DO-PEDIDO-1311 (peça 1) [CEO 13/11] — a tela não mandou a ideia, mas o roteiro despachado começa com o que o nosso escritor
    // gravou dela (script_head do script_written da pessoa, até 6 h; lib/cinematic/ideiaDoEscritor1311): a ideia volta, como a tela mandaria.
    // Antes da cópia estacionada, para a retomada levar a mesma.
    const aparencia1311 = aparenciaLigada(KINEO_APARENCIA_DO_PEDIDO_1311, isInternalEmail(user.email)) // KINEO-APARENCIA-DO-PEDIDO-1311
    // KINEO-IDEIA-VIAJA-1311 [CEO 13/11: "de cada 10 filmes grátis novos, quantos nascem com a ideia do cliente"] — até aqui ninguém gravava se a
    // ideia CHEGOU: o fonte_do_pedido 'ideia_solta' do sujeito também sai quando a ideia chegou e é longa (Milo). A origem fica no evento
    // film_idea_status de todo filme (tela / recuperada / ausente), com o sinal de defeito da tela "a ideia é o próprio roteiro".
    const ideiaDaTela1311 = typeof body.original_idea === 'string' && body.original_idea.trim() ? body.original_idea : null // KINEO-IDEIA-VIAJA-1311
    if (aparencia1311 && !(typeof body.original_idea === 'string' && body.original_idea.trim())) { // KINEO-APARENCIA-DO-PEDIDO-1311
      const ideiaDoEscritor = await recuperarIdeiaDoEscritor(user.id, body.prompt) // KINEO-APARENCIA-DO-PEDIDO-1311 — nunca lança; sem par exato = null
      if (ideiaDoEscritor) { body.original_idea = ideiaDoEscritor; void writeServerEvent({ name: 'original_idea_recovered', userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: APARENCIA_1311_VERSAO, chars: ideiaDoEscritor.length, generation_id: typeof body.generationId === 'string' ? body.generationId : null } }) } // KINEO-APARENCIA-DO-PEDIDO-1311
    } // KINEO-APARENCIA-DO-PEDIDO-1311
    void writeServerEvent({ name: FILM_IDEA_STATUS_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: statusDaIdeiaDoFilme({ daTela: ideiaDaTela1311, final: body.original_idea, roteiro: body.prompt, generationId: body.generationId, dryRun: body.dry_run === true, servico: isServiceJob }) }) // KINEO-IDEIA-VIAJA-1311
    // KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — d700489f (19/11, filme grátis DE): o escritor recusou e a tela
    // mandou "I'm sorry, I can't assist with that." como roteiro; virou título, fala em russo e filme. Antes de escritor, cobrança e motor: com a ideia do
    // cliente o filme nasce da IDEIA, como se a tela a tivesse mandado sozinha; sem ela, 422 e nada é cobrado.
    // VOLTA 3 [correção da CEO 20/11]: em "Use my script as is" (verbatim) o texto é do CLIENTE, não do modelo — passa como veio, sem esta guarda.
    const verbatimDoCliente2011 = typeof body.script_mode === 'string' && body.script_mode.toLowerCase() === 'verbatim'
    // VOLTA 4 (b): todo disparo de guarda de recusa grava model_refusal_blocked (guarda, rota, 120 caracteres do texto barrado, se houve estorno);
    // gravar nunca quebra o fluxo (writeServerEvent já engole erro; o try/catch e o .catch são a segunda rede).
    const registrarRecusa2011 = (guarda: string, texto: unknown, refunded: boolean | null, extra: Record<string, unknown> = {}): void => {
      try { void writeServerEvent({ name: 'model_refusal_blocked', userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: 'recusa_ia_2011', guarda, rota: '/api/generate-video-cinematic', head: String(texto ?? '').slice(0, 120), refunded, generation_id: typeof body.generationId === 'string' ? body.generationId : null, dry_run: body.dry_run === true, ...extra } }).catch(() => false) } catch { /* nunca quebra o fluxo */ }
    }
    // VOLTA 5: aqui o modo lido do pedido é o certo — a guarda de entrada roda ANTES de a rota trocar o modo para 'ai' (monumento, plano de câmera)
    if (!verbatimDoCliente2011 && looksLikeModelRefusal(body.prompt)) {
      const ideiaDoCliente2011 = typeof body.original_idea === 'string' && body.original_idea.trim() && !looksLikeModelRefusal(body.original_idea) ? body.original_idea.trim() : null
      const usarIdeia2011 = !!ideiaDoCliente2011
      registrarRecusa2011('entrada', body.prompt, false, { outcome: usarIdeia2011 ? 'idea_used' : 'refused', idea_chars: ideiaDoCliente2011?.length ?? 0 })
      if (!usarIdeia2011 || !ideiaDoCliente2011) return NextResponse.json({ error: MODEL_REFUSAL_MESSAGE, reason: 'model_refused_topic', code: 'model_refused_topic', charged: false, retryable: false }, { status: 422 })
      body.prompt = ideiaDoCliente2011
    }
    // KINEO-PORTAO-DO-SUJEITO-1911 (B1a) — o roteiro literal foi escrito pelo NOSSO escritor? (o script_written casado pelo começo, as regras da ideia original).
    // Só lido com o portão ligado: decide se o sujeito obrigatório do Kling 4 grátis pode usar a ideia original. Desligado = nenhuma leitura a mais.
    const PORTAO_LEITURA_TETO_MS_1911 = 2_000 // [revisor 19/11, condição 6] a leitura da ideia do escritor no banco
    const planoSemLugar2511 = planoSemLugarLigado(PLANO_SEM_LUGAR_2511, contaDaCasaExata2511(user.email)) // KINEO-PLANO-SEM-LUGAR-2511 — A (descritor e supervisor) e B (metade sem lugar), só a casa exata
    const planoSemLugarMetade0412 = planoSemLugarLigado(PLANO_SEM_LUGAR_METADE_0412, contaDaCasaExata2511(user.email)) // KINEO-PLANO-SEM-LUGAR-METADE-0412 — só a parte B (a metade sem lugar), com chave própria; a A segue na de cima
    const cameraNoDeslocamento2511 = cameraNoDeslocamentoLigado(CAMERA_NO_DESLOCAMENTO_2511, contaDaCasaExataCamera2511(user.email)) // KINEO-CAMERA-NO-DESLOCAMENTO-2511 — só a casa exata
    const portaoDoSujeito1911 = portaoDoSujeitoLigado(PORTAO_DO_SUJEITO_1911, isDryRunAccount(user.email)) // 'internal' = só os 3 e-mails exatos do ensaio (a régua larga abria para e-mail parecido, revisor 19/11)
    // [CEO 19/11, 2º ensaio do A2] o ensaio roda na conta do fundador com o roteiro de um cliente: o script_written é do cliente, não do fundador. Só o dry_run da
    // conta do ensaio pode declarar "roteiro do nosso escritor" (a lista do ensaio prova: a ideia veio do script_written casado); cliente nunca.
    // [CEO 19/11, prova paga, opção (a)] vale também no render REAL da conta exata do ensaio, só no modo ensaio (k4_gratis_ensaio): o MESMO roteiro do cliente,
    // com A1, A2 e o portão do sujeito, contra o filme do defeito. Revisor: é mudança de porta (só a conta exata; cliente continua sem o parâmetro).
    // [revisor 19/11, condição 6] em 'public' o portão leria `events` em TODO pedido da rota, sem prazo: 2 s, e passou = sem a ideia (o caminho de hoje)
    const roteiroDoEscritor1911 = portaoDoSujeito1911 ? (Boolean(await Promise.race([recuperarIdeiaDoEscritor(user.id, body.prompt), new Promise<null>((ok) => setTimeout(() => ok(null), PORTAO_LEITURA_TETO_MS_1911))])) || (isDryRunAccount(user.email) && body.k4_gratis_ensaio === true && (body as { k4_roteiro_do_escritor?: unknown }).k4_roteiro_do_escritor === true)) : false
    const explicitFilmLook = selectedFilmLook(body.look, user.email, body)
    const pedidoEstacionado = pedidoEstacionavel({ ...body, look: explicitFilmLook }) // KINEO-FILA-QUEDA-FAL-2810 — a cópia fechada do pedido, ANTES de a rota mexer no body (script_mode do monumento etc.); null = não estaciona

    // KINEO-FACELESS-2026-08-25 — tag [faceless] no script = filme SEM avatar:
    // desliga a conversão HOOK/PAYOFF-on-camera no planner. A tag é REMOVIDA
    // aqui, antes de tudo (verbatim, fingerprint, narração) — nunca é falada.
    const promptRaw = (body.prompt ?? '').trim()
    const tagFacelessPresente = TAG_FACELESS.test(promptRaw)
    // KINEO-IDEIA-COLADA-2026-09-12 — ideia de 1 clique colada na frente do texto da pessoa não é o tema.
    const intake = stripIdeaPrefix(promptRaw.replace(/\[faceless\]/gi, '').trim())
    const requestReview = reviewRequestFidelity({ prompt: intake.text, scriptMode: body.script_mode, duration: Number(body.duration) || 45, language: body.language }) // PEDIDO-FIEL-2610 — before transformation, writer, claim and debit.
    if (requestReview) return NextResponse.json(requestReview, { status: 422 })
    if (intake.strippedIdea) await writeServerEvent({ name: 'idea_prefix_stripped', userId: user.id, path: '/api/generate-video-cinematic', metadata: { idea: intake.strippedIdea.slice(0, 80), rest_chars: intake.text.length } })
    let prompt = intake.text // KINEO-EPISODIO-COM-ASSUNTO: `let` — o pedido de continuação ganha o episódio anterior abaixo
    // ═══ KINEO-EPISODIO-COM-ASSUNTO-2026-09-22 — "próximo episódio" recebe o ASSUNTO, não só o gancho (ver generate-video-fast) ═══
    if (isSeriesContinuationPrompt(prompt)) {
      const anterior = await findPreviousEpisode(supabase, user.id, prompt)
      const enriched = enrichSeriesContinuationPrompt(prompt, anterior)
      void writeServerEvent({ name: 'series_continuation_enriched', userId: user.id, path: '/api/generate-video-cinematic', metadata: { found: !!anterior, matched_by: anterior?.matchedBy ?? null, previous_video_id: anterior?.id ?? null, added_chars: enriched.length - prompt.length } })
      prompt = enriched
    }
    // ═══ DIRETOR DE FORMATO — 2026-08-27 ═════════════════════════════════
    // ANTES: `facelessRequested` so era true com a tag `[faceless]` escrita a
    // mao. Nenhum cliente conhece essa tag, entao o padrao de fabrica era
    // APRESENTADOR PARA TODO MUNDO — e o prompt de sistema do planner ainda
    // reforcava (`hostFits=true for documentary/mysteries/history/facts`),
    // com default true no parse. Resultado medido no render 37c8d832: um
    // roteiro de misterio/noticia sobre naufragios da Segunda Guerra ganhou
    // host falando na lente e rostos humanos em cenas de apoio, sem que o
    // roteiro pedisse nada disso.
    // AGORA: o formato e inferido do CONTEUDO. Documentario, misterio,
    // ciencia e noticia nascem faceless; apresentador so por pedido
    // explicito. A tag antiga continua valendo para quem ja a usa.
    // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-ESTRELA-DO-FILME-2026-09-29 — com a estrela o filme MOSTRA a pessoa:
    // documentary_faceless vira character_story (pessoa muda em cena). Pedido de estrela recusado mais abaixo volta antes de [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // qualquer trabalho; sem `estrela` no corpo, formatoComEstrela devolve a decisão de sempre (o mesmo objeto). [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // KINEO-PEDIDO-DO-CLIENTE-1111 [CEO 11/11, tabela de cobertura] — pessoa e luz liam SÓ body.original_idea, que só o /generate manda: ideia solta escrita no servidor (ideiaNoEscritor), conector e roteiro colado chegavam sem ele e os dois consertos ficavam desligados em qualquer motor. Agora: a ideia de onde o roteiro nasceu quando ela vem; senão, o texto que o cliente mandou (intake, antes do escritor), menos pedido de continuação de série.
    const pedidoDoCliente = typeof body.original_idea === 'string' && body.original_idea.trim() ? body.original_idea : isSeriesContinuationPrompt(intake.text) ? null : intake.text // KINEO-PEDIDO-DO-CLIENTE-1111
    const ideiaNaFicha = ideiaNaFichaLigada(IDEIA_NA_FICHA, isInternalEmail(user.email)) ? fichaDaIdeia(pedidoDoCliente, prompt) : null // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C) — a pessoa e o produto descritos na ideia viram a ficha única de todos os planos; 'internal' até os filmes pagos de prova (lib/cinematic/ideiaNaFicha)
    const pessoaPedida = pessoaDoPedido(pedidoDoCliente) ?? ideiaNaFicha?.pessoa ?? null // KINEO-PESSOA-DO-PEDIDO-1111 · KINEO-IDEIA-FICHA-ASSUNTO-1211 — ligado e a leitura de sempre vazia: a da ideia, com os complementos colados à pessoa ("A woman in her late twenties with …") — a pessoa sem nome do pedido original (24564d97: "a young blonde woman … pastel pink outfit" virou silhueta morena)
    const formatoVisual = formatoComEstrela(formatoComPessoaDoPedido(decidirFormato(prompt, tagFacelessPresente), pessoaPedida), estrelaPedida((body as { estrela?: unknown }).estrela)) // KINEO-ESTRELA-DO-FILME-2026-09-29
    if (formatoDaIdeiaLigado(FORMATO_DA_IDEIA, isInternalEmail(user.email))) Object.assign(formatoVisual, formatoComFalaDaIdeia({ ...formatoVisual }, pedidoDoCliente, tagFacelessPresente)) // KINEO-FORMATO-DA-IDEIA-1211 — o pedido explícito de pessoa falando para a câmera ("UGC", "speaks to the camera") escrito na ideia original vale para o formato; 'internal' até os 2 filmes pagos de prova (lib/cinematic/formatoDaIdeia)
    // KINEO-ROMANCE-ADULTO-2026-10-13 — pedido romântico (lib/cinematic/romanceGuard; só o texto do CLIENTE): mostra as duas pessoas
    // KINEO-ROMANCE-ADULTO-2026-10-13 — (character_story, nunca o faceless que apagava "man/woman"); a tag [faceless] e o apresentador pedido vencem.
    const romanceAdulto = decidirRomanceAdulto(prompt) // KINEO-ROMANCE-ADULTO-2026-10-13
    if (romanceAdulto.ativo && !tagFacelessPresente && formatoVisual.modo === 'documentary_faceless') Object.assign(formatoVisual, { modo: 'character_story', motivo: `${romanceAdulto.motivo}: as duas pessoas aparecem, mudas, adultas` }) // KINEO-ROMANCE-ADULTO-2026-10-13
    // KINEO-META95-PERSONAGEM-2010 — a folha de personagem pedida (conta interna + formatFlags "personagem"; PERSONAGEM_PUBLIC=false) e um roteiro COM personagem: o filme mostra o personagem
    // KINEO-META95-PERSONAGEM-2010 — (character_story, como a Estrela e o romance fazem) — o faceless apagava o protagonista (C5 do diagnóstico). Cliente que manda o campo: nada muda.
    const filme15RostoFixo = rostoFixoNoFilme15({ duration: body.duration, engine: body.engine, interna: isInternalEmail(user.email) }) // KINEO-FILME15-ROSTO-2610 — o filme grátis de 15 s pede a folha de personagem sozinho (fase 1: só conta interna)
    const personagemPedido = decidirQualidadeDoFilme({ tagFaceless: tagFacelessPresente, estrelaAtiva: false, folhaLegada: false }).ficha // KINEO-QUALIDADE-TODOS-MOTORES-2910
    const provaDeGente = provaDeGenteLigada(ELENCO_PROVA_DE_GENTE, isInternalEmail(user.email)) // KINEO-ELENCO-PROVA-DE-GENTE-1211 — 'internal' até os 2 filmes pagos de prova: cliente byte a byte o de antes
    if (personagemPedido && !tagFacelessPresente && formatoVisual.modo === 'documentary_faceless' && elencoDeterministico(prompt, provaDeGente ? { generoDoNome: generoDoNomeDaFolha } : false).length > 0) Object.assign(formatoVisual, { modo: 'character_story', motivo: `folha de personagem: o roteiro tem personagem nomeado ou protagonista (antes: ${formatoVisual.motivo})` }) // KINEO-META95-PERSONAGEM-2010
    const facelessRequested = !permiteApresentador(formatoVisual.modo)
    console.log(`[formato] visual_mode=${formatoVisual.modo} — ${formatoVisual.motivo}`)
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 })
    }
    // KINEO-PROMPT-LONGO-0312 [CEO 03/12, afiliado 8a686106 em 02/12: 4 recusas mudas "Prompt is too long." em 60 s] — o teto (12.000, o mesmo de
    // CINEMATIC_DISPATCH_MAX_CHARS em lib/diretor/suggest) vale para o texto que o CLIENTE mandou (intake.text), não para o que NÓS colamos depois (o episódio
    // anterior da série, até ~1.400 caracteres). A recusa diz o limite e o tamanho (reason/max_chars, como /api/generate-video-fast) e grava só números.
    if (intake.text.length > 12000) {
      void writeServerEvent({ name: 'cinematic_prompt_too_long', userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: 'prompt_longo_0312', prompt_length: intake.text.length, dispatched_length: prompt.length, max_chars: 12000, script_mode: typeof body.script_mode === 'string' ? body.script_mode : null, engine: typeof body.engine === 'string' ? body.engine : null } }) // KINEO-PROMPT-LONGO-0312 — nunca o texto
      return NextResponse.json({ error: `Your text is ${intake.text.length.toLocaleString('en-US')} characters, ${(intake.text.length - 12000).toLocaleString('en-US')} over the 12,000 limit for AI films. Trim it and try again. Nothing was charged.`, reason: 'prompt_too_long', max_chars: 12000, prompt_length: intake.text.length, charged: false }, { status: 400 }) // KINEO-PROMPT-LONGO-0312
    }
    // ═══ KINEO-MONUMENTO-2026-10-13 — LUGAR REAL QUE O PÚBLICO RECONHECE (lib/cinematic/monumentoReal.ts) ═══ [KINEO-MONUMENTO-2026-10-13]
    // Parceiro Logan, 11/10 21:01–21:07 UTC: 3 pedidos de "drone tour" do Palácio de Versalhes com linhas "Style:" e "Camera:" [KINEO-MONUMENTO-2026-10-13]
    // (617–669 palavras, modo "as is") recusados aqui embaixo como plano de clipe (shot_spec_detected keyed_shot_spec). [KINEO-MONUMENTO-2026-10-13]
    // Plano sobre lugar real é pedido de FILME: as linhas de plano viram uma linha de direção visual, o pedido ganha [KINEO-MONUMENTO-2026-10-13]
    // "The story of <lugar>, told as a narrated cinematic tour", e o modo vira IA (a narradora nunca lê o plano). [KINEO-MONUMENTO-2026-10-13]
    // Plano SEM lugar real segue recusado como antes. `lugarDoPedido` também ancora o lugar nos prompts das cenas, abaixo. [KINEO-MONUMENTO-2026-10-13]
    const lugarDoPedido = lugarPrincipal(prompt) // KINEO-MONUMENTO-2026-10-13
    const contaSemFilmeNoPlano = detectShotSpec(prompt).isShotSpec && ehPrimeiroFilme(await filmesEntreguesDaConta(user.id)) // KINEO-PLANO-PRIMEIRO-FILME-1111 — uma leitura só, e só quando o pedido é plano de câmera
    if (lugarDoPedido && detectShotSpec(prompt).isShotSpec) { // KINEO-MONUMENTO-2026-10-13
      if (body.script_mode !== 'ai' && !contaSemFilmeNoPlano) return NextResponse.json(briefRequiresReview(body.language), { status: 422 }) // PEDIDO-FIEL-2610 — no silent conversion of a literal script into an AI tour. · KINEO-PLANO-PRIMEIRO-FILME-1111: no 1º filme, nunca recusa (vira o tour narrado no modo IA)
      const planoOriginal = detectShotSpec(prompt) // KINEO-MONUMENTO-2026-10-13
      prompt = pedidoDeTourNarrado(prompt, lugarDoPedido) // KINEO-MONUMENTO-2026-10-13
      body.script_mode = 'ai' // KINEO-MONUMENTO-2026-10-13
      void writeServerEvent({ name: 'shot_spec_place_admitted', userId: user.id, path: '/api/generate-video-cinematic', metadata: { place: lugarDoPedido.id, place_name: lugarDoPedido.nome, curated: lugarDoPedido.curado, reason: planoOriginal.reason, keys: planoOriginal.keys.slice(0, 6), prompt_length: prompt.length, version: 'monumento_v1' } }) // KINEO-MONUMENTO-2026-10-13
    } // KINEO-MONUMENTO-2026-10-13
    // ═══ KINEO-TRES-MODOS-2026-09-11 — PLANO COLADO NÃO VIRA NARRAÇÃO ══════
    // Render 802f024e (11/09): a pessoa colou um plano JSON (clip/duration/
    // action/camera/vfx) e a narradora LEU O JSON em voz alta. Um prompt de
    // plano só entra pelo modo clipe (/api/generate-clip). Aqui: 422 antes de
    // qualquer débito, com a saída certa na mensagem.
    {
      const shot = detectShotSpec(prompt)
      const planoEmContaSemFilme = shot.isShotSpec && contaSemFilmeNoPlano // KINEO-PLANO-PRIMEIRO-FILME-1111
      if (planoEmContaSemFilme) { // KINEO-PLANO-PRIMEIRO-FILME-1111 — regra do dono: o 1º filme nunca recusa. O plano vira filme narrado no modo IA; a narradora não lê o plano.
        void writeServerEvent({ name: 'shot_spec_first_film_admitted', userId: user.id, path: '/api/generate-video-cinematic', metadata: { reason: shot.reason, keys: shot.keys, seconds: shot.seconds, prompt_length: prompt.length, script_mode_before: body.script_mode ?? null, charged: false } }) // KINEO-PLANO-PRIMEIRO-FILME-1111
        prompt = pedidoDeFilmeDoPlano(prompt) // KINEO-PLANO-PRIMEIRO-FILME-1111
        body.script_mode = 'ai' // KINEO-PLANO-PRIMEIRO-FILME-1111
      } else if (shot.isShotSpec) { // KINEO-PLANO-PRIMEIRO-FILME-1111 — conta que já tem filme: a recusa de sempre
        await writeServerEvent({ name: 'shot_spec_detected', userId: user.id, path: '/api/generate-video-cinematic', metadata: { reason: shot.reason, keys: shot.keys, seconds: shot.seconds, prompt_length: prompt.length } })
        return NextResponse.json({
          error: `This looks like a shot plan (${shot.keys.slice(0, 4).join(', ')}), not a story to narrate. Kineo would read it out loud over the footage. Use "Just this clip (no narration)" in Studio to render exactly this shot (${shot.seconds} s), or write the story you want narrated.`,
          reason: 'shot_spec_detected', clip_seconds: shot.seconds, clip_prompt: shot.prompt.slice(0, 600), retryable: false,
        }, { status: 422 })
      }
    }
    const generationId = typeof body.generationId === 'string' ? body.generationId.trim() : ''
    if (!validCinematicGenerationId(generationId)) {
      return NextResponse.json(
        { error: 'This AI generation is missing its safety id. Please start it again.' },
        { status: 400 },
      )
    }

    // KINEO-DISPATCH-ENTRY-2026-09-05 — irmão do evento do /generate-video-fast.
    // Prova de SERVIDOR de que este POST chegou, emitida ANTES de qualquer
    // trabalho caro e antes do claim. É o par que faltava do
    // `cinematic_dispatch_result`: sem ele, um despacho que morre antes do
    // planner é indistinguível de um POST que nunca saiu do navegador — os dois
    // deixam o mesmo silêncio. Carrega o `generation_id` justamente para casar
    // com o `cinematic_dispatch_result` do mesmo despacho.
    void writeServerEvent({
      name: 'generation_dispatch_received',
      userId: user.id,
      path: '/api/generate-video-cinematic',
      metadata: {
        engine: 'cinematic',
        generation_id: generationId,
        prompt_length: prompt.length,
        requested_duration: Number((body as { duration?: unknown }).duration) || null,
        // KINEO-VIGIA-FORMATO-2026-09-11 — o quadro pedido nunca era gravado em
        // evento nenhum; sem isto 'formato respeitado' nao se mede no banco.
        requested_aspect: normalizeAspect((body as { aspect?: unknown }).aspect),
      },
    })

    // PEDIDO-FECHADO-2412 — a tela reconectou com um pedido que o servidor já fechou: a resposta é o motivo verdadeiro, antes de qualquer portão.
    const pedido2412 = await lerPedido2412(user.id, generationId) // PEDIDO-FECHADO-2412
    const responderFechado2412 = (motivo: string) => { // PEDIDO-FECHADO-2412
      const c = ctxDespacho(); c.userId = user.id; c.generationId = generationId; c.claimId = cinematicClaimId(user.id, generationId) // PEDIDO-FECHADO-2412
      const r = respostaDoPedidoFechado({ generationId, resolutionReason: motivo }) // PEDIDO-FECHADO-2412
      return NextResponse.json(r.body, { status: r.status }) // PEDIDO-FECHADO-2412
    } // PEDIDO-FECHADO-2412
    if (pedido2412?.status === 'released' && !fechadoPorSaldo(pedido2412.resolutionReason)) return responderFechado2412(pedido2412.resolutionReason) // PEDIDO-FECHADO-2412
    // sprint-v1v4 #20 — `let` porque o guard de narracao abaixo pode trocar um
    // alvo FANTASMA (duracao que nenhum botao da tela oferece, tipicamente 45)
    // pela maior duracao real que a narracao enche, em vez de recusar a pessoa.
    // KINEO-MULTIFORMATO-2026-09-02 — enquadramento pedido. Ausente = '9:16'
    // (todo o comportamento anterior). Viaja para: payload da fal
    // (`aspect_ratio`), prompt do planner e geometria do compose.
    let aspectRequested = normalizeAspect((body as { aspect?: unknown }).aspect)
    let duration = Number(body.duration) || 45
    // Runtime-validate optional director data before any OpenAI/Fal work. A TS
    // annotation is not a JSON boundary: null/malformed scene entries used to
    // crash only after paid Hollywood anchors had already been generated.
    const rawPlanScenes: unknown = body.brollScenes
    if (
      rawPlanScenes !== undefined &&
      (!Array.isArray(rawPlanScenes) || rawPlanScenes.length > 12 || rawPlanScenes.some((scene) =>
        !scene || typeof scene !== 'object' || Array.isArray(scene)
      ))
    ) {
      return NextResponse.json({ error: 'Invalid cinematic scene plan.' }, { status: 400 })
    }
    const planScenes = (Array.isArray(rawPlanScenes) ? rawPlanScenes : []).map((raw) => {
      const scene = raw as Record<string, unknown>
      const optionalString = (value: unknown, max: number) =>
        typeof value === 'string' && value.trim().length > 0
          ? value.trim().slice(0, max)
          : undefined
      return {
        sceneNumber: typeof scene.sceneNumber === 'number' && Number.isInteger(scene.sceneNumber)
          ? Math.max(1, Math.min(99, scene.sceneNumber))
          : undefined,
        brollPrompt: optionalString(scene.brollPrompt, 1200),
        shotType: optionalString(scene.shotType, 120),
        negativePrompt: optionalString(scene.negativePrompt, 500),
        userFootageUrl: optionalString(scene.userFootageUrl, 4096),
      }
    })
    const rawStyle: unknown = body.globalStyle
    if (rawStyle !== undefined && (!rawStyle || typeof rawStyle !== 'object' || Array.isArray(rawStyle))) {
      return NextResponse.json({ error: 'Invalid cinematic style.' }, { status: 400 })
    }
    const styleRecord = (rawStyle ?? {}) as Record<string, unknown>
    const styleString = (value: unknown) => typeof value === 'string' ? value.trim().slice(0, 200) : undefined
    const gStyle = rawStyle === undefined ? undefined : {
      mood: styleString(styleRecord.mood),
      lighting: styleString(styleRecord.lighting),
      cameraStyle: styleString(styleRecord.cameraStyle),
    }
    const moodDaCena = moodDoTom(gStyle?.mood, tomDoRoteiro(prompt)) // KINEO-PARCEIRO-EYEBIBLE-2-1410 — guerra/luto/mistério: o 'energetic' fixo do plano de b-roll não vai para a cena
    const styleSuffix = gStyle && (moodDaCena || gStyle.lighting || gStyle.cameraStyle) ? `, ${[moodDaCena, gStyle.lighting, gStyle.cameraStyle].filter(Boolean).join(', ')}, consistent color grade across all scenes` : '' // KINEO-PARCEIRO-EYEBIBLE-2-1410
    // Push #402 — explicit engine choice from the UI. 'kling' = Cinematic AI
    // (50 cr); anything else = AI Generated (Seedance, 20 cr).
    // Board 14/09 (ajuste 1): dry_run:true de conta NÃO autorizada é rejeitado aqui,
    // antes de qualquer reserva de crédito — nunca vira geração real em silêncio.
    // KINEO-FILTRO-NUDEZ-3011 — o texto do cliente que pede nudez/sexo é recusado AQUI também, antes de qualquer reserva ou débito: o roteirista
    // (/api/generate-script) e a análise já recusavam, mas "Use my script as is", o MCP e o autopilot chegam direto a esta rota. Nada é cobrado.
    const pedidoSexual = decideSexualContentRefusal([prompt, typeof body.original_idea === 'string' ? body.original_idea : '', ...(Array.isArray(body.brollScenes) ? body.brollScenes.map((s) => (typeof s?.brollPrompt === 'string' ? s.brollPrompt : '')) : [])].join('\n')) // KINEO-FILTRO-NUDEZ-3011
    if (pedidoSexual.refuse) { // KINEO-FILTRO-NUDEZ-3011
      await logCinematicRefusal(pedidoSexual.reason, user.id, { named_person: pedidoSexual.namedPerson, version: pedidoSexual.version, charged: false }) // KINEO-FILTRO-NUDEZ-3011
      return NextResponse.json({ error: sexualContentRefusalMessage(pedidoSexual.namedPerson), reason: pedidoSexual.reason, retryable: false, charged: false }, { status: 400 }) // KINEO-FILTRO-NUDEZ-3011
    } // KINEO-FILTRO-NUDEZ-3011
    if (typeof contaDaCasaNoEnsaio2412 === 'undefined' || !contaDaCasaNoEnsaio2412) // KINEO-DESENHO-FALA-PUBLICO-2412 — já conferida lá em cima, com o e-mail de verdade
    if (body.dry_run === true && !isDryRunAccount(user.email)) {
      void writeServerEvent({ name: 'dry_run_not_authorized', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: body.engine ?? 'seedance', charged: false } })
      return NextResponse.json({ error: 'Dry-run is only available to internal accounts. Send the request without dry_run to generate a video.', reason: 'dry_run_not_authorized', retryable: false }, { status: 403 })
    }
    if (ehPedidoDeStills(body.dry_run) && !isDryRunAccount(user.email)) { // KINEO-BANCO-PROVA-2710 — 'stills' de conta não autorizada: o mesmo 403 do dry_run, antes de qualquer reserva (gate à parte: a linha do dry_run de sempre é âncora de guardiões)
      void writeServerEvent({ name: 'dry_run_not_authorized', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: body.engine ?? 'seedance', charged: false, stills: true } }) // KINEO-BANCO-PROVA-2710
      return NextResponse.json({ error: 'Dry-run is only available to internal accounts. Send the request without dry_run to generate a video.', reason: 'dry_run_not_authorized', retryable: false }, { status: 403 }) // KINEO-BANCO-PROVA-2710
    } // KINEO-BANCO-PROVA-2710
    // ═══ KINEO-BANCO-PROVA-2710 [TRAVA 8.2 — vai do fundador 27/10 "aprovo banco"] — dry_run:'stills' = o banco de pedidos-prova ═══
    // Só conta do ensaio de $0 (gate acima). O pedido segue o caminho REAL do cliente (planner, prompts por cena, still FLUX, // KINEO-BANCO-PROVA-2710
    // crítico, folha do 15 s) e para no último ponto antes do 1º POST de clipe (bloco no fim do caminho clássico), com estorno. // KINEO-BANCO-PROVA-2710
    // `body.dry_run === true` segue byte a byte: 'stills' é false em todas as comparações de sempre. // KINEO-BANCO-PROVA-2710
    const bancoProvaStills = ehPedidoDeStills(body.dry_run) && isDryRunAccount(user.email) // KINEO-BANCO-PROVA-2710
    const bancoProvaPedido = lerPedidoDoBanco((body as { banco_prova?: unknown }).banco_prova) // KINEO-BANCO-PROVA-2710 — { caso, espera[], seed? }
    const bancoProvaT0 = Date.now() // KINEO-BANCO-PROVA-2710
    const wantsKling = body.engine === 'kling'
    const wantsVeo = body.engine === 'veo'
    const wantsSora = body.engine === 'sora'
    // KINEO-HOLLYWOOD-2026-07-09 — Hollywood Mode 2.0 (per-scene engine routing).
    const wantsHollywood = body.engine === 'hollywood'
    const paidKling4 = wantsHollywood && KLING4_PAID_LIVE
    const expectedKlingEngine = (body as unknown as Record<string, unknown>).kling4_expected_engine
    if (wantsHollywood && typeof expectedKlingEngine === 'string' && expectedKlingEngine !== (paidKling4 ? 'kling4' : 'kling3')) {
      return NextResponse.json({ error: 'The film engine changed. Refresh the engine card before generating.', reason: 'kling4_engine_changed', charged: false }, { status: 409 })
    }
    // KINEO-CARTOON-SO-PLANO-0411 [TRAVA 8.2 — fundador 05/11: "só dentro do plano com crédito (plano comprado)"] — sem kids_cartoon no pedido, nada é lido e o caminho é o de sempre. Com ele e sem plano: recusa aqui, antes de tradução, escritor, débito, claim e fornecedor.
    if ((body as { kids_cartoon?: unknown }).kids_cartoon === 'cora' && !isConfirmedFounder(user)) {
      return NextResponse.json({ error: 'Not found.', charged: false }, { status: 404 })
    }
    const pairBody = body as { cartoon_pair_frame?: unknown; kids_cartoon?: unknown }
    const privatePair = pairBody.cartoon_pair_frame === undefined ? null
      : checkedPair(pairBody.cartoon_pair_frame, isConfirmedFounder(user), pairBody.kids_cartoon, body.duration, body.prompt)
    if (pairBody.cartoon_pair_frame !== undefined && !privatePair) {
      return NextResponse.json({ error: 'Choose the approved cast image and identify Mia as a squirrel in the story. Nothing was charged.', charged: false }, { status: 422 })
    }
    delete pairBody.cartoon_pair_frame
    const kidsSemPlano = await kidsRecusaSemPlano({ raw: (body as { kids_cartoon?: unknown }).kids_cartoon, kidsOrder: (body as { kids_order?: unknown }).kids_order, userId: user.id, email: user.email, generationId, engine: body.engine, duration: Number(body.duration), language: body.language }) // KINEO-CARTOON-SO-PLANO-0411
    if (kidsSemPlano) { void writeServerEvent({ name: 'kids_cartoon_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { reason: kidsSemPlano.corpo.reason, charged: false } }); return NextResponse.json(kidsSemPlano.corpo, { status: kidsSemPlano.status }) } // KINEO-CARTOON-SO-PLANO-0411
    // KINEO-H3-2026-08-19 — o H3 é uma FAMÍLIA do caminho Hollywood, não um
    // caminho novo: `hollywoodPath` é o que liga o planner, o Contrato de
    // duração, a narração verbatim e a variedade determinística. `family` só
    // decide QUAL modelo cada cena chama.
    if ((body as { use_cloned_voice?: unknown }).use_cloned_voice === true) {
      return NextResponse.json({
        error: 'Cloned voices are unavailable for films. Choose a narrator or upload a recording. No credits charged.',
        code: 'requested_voice_unavailable', charged: false, retryable: false,
      }, { status: 422 })
    }
    if (retiredVideoModel(body.engine) || wantsVeo || wantsSora || body.engine === 's25') {
      return NextResponse.json(unavailableFilm, { status: 422 })
    }
    const wantsH3 = body.engine === 'h3'
    // KINEO-H3MAX-2026-10-13 — MiniMax H3 Max: família própria na MESMA estrada (endpoint e custo dele; o resto é a regra do H3).
    const wantsH3Max = body.engine === 'h3max' // KINEO-H3MAX-2026-10-13
    // KINEO-OMNI-2026-08-25 — Gemini Omni Flash: #1 do ranking de agosto,
    // mesma estrada do Hollywood/H3 (familia nova, nunca caminho novo).
    const wantsOmni = body.engine === 'omni'
    // KINEO-S25-2026-09-01 — Seedance 2.5: familia nova na MESMA estrada
    // (planner, verbatim, piso 95%, variedade e contrato de cena de graca).
    const wantsS25 = body.engine === 's25'
    // ═══ KINEO-MOTOR-EM-MANUTENCAO-2026-09-15 — decisão do fundador: H3, Omni e S25 pausados para novas gerações.
    // Aqui é ANTES de qualquer reserva/débito de crédito e de qualquer POST ao fornecedor. O ensaio de $0 de conta
    // interna continua (é como se testa o conserto sem gastar); render real é recusado para TODOS, com a alternativa.
    {
      const pausa = enginePaused(body.engine)
      // KINEO-MANUTENCAO-INTERNA-2026-09-15 — ordem do fundador ("vai no Omni"): a conta interna passa pelo gate também no render
      // real (é como se prova o conserto de um motor pausado); todo mundo mais continua recebendo o 423 sem débito.
      if (pausa && isDryRunAccount(user.email) && body.dry_run !== true) console.log(`[cinematic] KINEO-MANUTENCAO-INTERNA: ${body.engine} pausado ao público; render real de conta interna segue`)
      if (pausa && !isDryRunAccount(user.email)) {
        void writeServerEvent({ name: 'engine_paused_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: body.engine, alternative: pausa.alternative.key, charged: false, since: pausa.since } })
        return NextResponse.json({ error: pausa.message, reason: 'engine_paused', engine: body.engine, alternative: pausa.alternative, retryable: false, charged: false, refunded: false }, { status: 423 })
      }
    }
    // KINEO-MOTORES-SAEM-0511 [TRAVA 8.2 — fundador 05/11 "3 sim"] — Kling 2.5 e Veo 3.1 fora da oferta: pedido NOVO é recusado aqui, antes de qualquer
    // reserva/débito e de qualquer POST, com a alternativa e charged:false. Filme já em andamento não passa por este portão (polling e compose são outras rotas). A conta da casa segue passando: é como a bateria e os validadores de $0 provam os motores.
    {
      const aposentado = engineRetired(body.engine)
      if (aposentado && (!isDryRunAccount(user.email) || engineRetiredForHouse(body.engine))) { // KINEO-VEO-DESLIGA-1711: o Veo recusa a casa também
        void writeServerEvent({ name: ENGINE_RETIRED_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: body.engine, alternative: aposentado.alternative.key, charged: false, since: aposentado.since } })
        return NextResponse.json({ error: aposentado.message, reason: ENGINE_RETIRED_REASON, engine: body.engine, alternative: aposentado.alternative, retryable: false, charged: false, refunded: false }, { status: 410 })
      }
    }
    // KINEO-H3MAX-2026-10-13 — o interruptor do H3 Max (lib/engineLaunch.ts H3MAX_PUBLIC) vale também aqui, ANTES de qualquer
    // KINEO-H3MAX-2026-10-13 — reserva/débito e de qualquer POST: com a flag desligada só a casa usa; o resto recebe a recusa sem cobrança.
    if (wantsH3Max && !h3maxVisible(user.email)) { // KINEO-H3MAX-2026-10-13
      void writeServerEvent({ name: 'h3max_not_public_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: 'h3max', charged: false } }) // KINEO-H3MAX-2026-10-13
      return NextResponse.json({ error: 'MiniMax H3 Max is not available right now. MiniMax H3 is the closest engine. Nothing was charged.', reason: 'h3max_not_public', engine: 'h3max', alternative: { key: 'h3', label: 'MiniMax H3' }, retryable: false, charged: false, refunded: false }, { status: 400 }) // KINEO-H3MAX-2026-10-13
    } // KINEO-H3MAX-2026-10-13
    // ═══ KINEO-IDIOMA-DO-TEXTO-2026-09-12 — a voz fala a língua do texto (ver
    // generate-video-fast). Escolha explícita vence; "en" cede ao texto claro.
    const linguaPelaEscrita3011 = linguaPelaEscritaLigada(LINGUA_PELA_ESCRITA_3011, isDryRunAccount(user.email)) && (!isDryRunAccount(user.email) || body.dry_run === true || (body as { direcao_3011?: unknown }).direcao_3011 === true) // KINEO-LINGUA-PELA-ESCRITA-3011 · KINEO-VIRAR-PACOTE2-3011: cliente entra com 'all'; a casa só com o pedido
    const narrationLanguage = linguaDaNarracao(body.language, prompt, linguaPelaEscrita3011) // KINEO-LINGUA-PELA-ESCRITA-3011 [CEO 30/11, filme 01 em turco saiu 'en'] — desligado = resolveNarrationLanguage byte a byte
    // KINEO-META95-ASSUNTO-1910 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — o filtro anti-invenção lê o pedido TRADUZIDO. Causa C2 do
    // KINEO-META95-ASSUNTO-1910 — diagnóstico (51% dos filmes abaixo de 95): "Ottoman" apagado com o pedido "Osmanlı", "Bermuda Triangle" com a fala
    // KINEO-META95-ASSUNTO-1910 — "Triângulo das Bermudas". Língua do filme fora do inglês ou escrita não latina → UMA chamada barata (gpt-4o-mini, 6 s)
    // KINEO-META95-ASSUNTO-1910 — por filme, memoizada; falhou → null e o filtro NÃO apaga (na dúvida, o assunto fica). Inglês puro: a mesma string, sem chamada.
    let assuntoTraduzidoPromessa: Promise<string | null> | null = null // KINEO-META95-ASSUNTO-1910
    const contextoDoFiltro = async (contexto: string): Promise<string | null> => { // KINEO-META95-ASSUNTO-1910 — string = contexto (+ assunto em inglês); null = precisava traduzir e não deu
      if (!precisaTraducao(contexto, narrationLanguage.language)) return contexto // KINEO-META95-ASSUNTO-1910
      if (!assuntoTraduzidoPromessa) assuntoTraduzidoPromessa = traduzirAssunto(contexto).then((t) => { ctxDespacho().assuntoTraduzido = { precisou: true, ok: !!t, ms: t?.ms ?? null, nomes: t?.nomes.slice(0, 20) ?? [], filtro_pulado: !t }; if (!t) console.warn('[cinematic] KINEO-META95-ASSUNTO: tradução do assunto falhou — o filtro anti-invenção NÃO apaga neste filme'); else console.log(`[cinematic] KINEO-META95-ASSUNTO: assunto traduzido em ${t.ms} ms (${t.nomes.length} nome(s): ${t.nomes.slice(0, 8).join(', ')})`); return t ? vocabularioDoAssunto(t) : null }) // KINEO-META95-ASSUNTO-1910
      const v = await assuntoTraduzidoPromessa // KINEO-META95-ASSUNTO-1910
      return v === null ? null : `${contexto} ${v}` // KINEO-META95-ASSUNTO-1910
    } // KINEO-META95-ASSUNTO-1910
    if (narrationLanguage.switched) {
      await writeServerEvent({ name: 'narration_language_autodetected', userId: user.id, path: '/api/generate-video-cinematic', metadata: { requested: body.language ?? null, detected: narrationLanguage.detected, confidence: narrationLanguage.confidence, engine: body.engine ?? 'seedance' } })
    }
    const hollywoodPath = wantsHollywood || wantsH3 || wantsH3Max || wantsOmni || wantsS25 // KINEO-H3MAX-2026-10-13: o H3 Max anda na estrada hollywood (planner, verbatim, piso 95%, contrato de cena)
    // KINEO-IDIOMAS-15-2026-09-17 — os motores de voz própria (Kling 3, H3, Omni, Seedance 2.5) só têm prova em
    // inglês, português e espanhol. As outras 13 línguas do catálogo saem pelos clássicos (TTS da casa). Recusa
    // ANTES de qualquer débito, com a saída certa na mensagem.
    if (hollywoodPath && !isHollywoodLanguage(narrationLanguage.language)) {
      await writeServerEvent({ name: 'narration_language_engine_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { language: narrationLanguage.language, engine: typeof body.engine === 'string' ? body.engine : null } })
      return NextResponse.json({
        error: `${LANGUAGE_NAMES[narrationLanguage.language]} narration is available on Kineo 1, Seedance 1.5, Veo 3.1 and Kling 2.5. Kling 3, MiniMax H3, MiniMax H3 Max and Seedance 2.5 speak English, Portuguese and Spanish for now — pick one of those engines, or switch the narration language.`, // KINEO-H3MAX-2026-10-13 (o Omni saiu da oferta em 12/10; o H3 Max entra na lista)
        reason: 'language_not_supported_by_engine', language: narrationLanguage.language, retryable: false,
      }, { status: 422 })
    }
    // ═══ KINEO-ESTRELA-DO-FILME-2026-09-29 [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] — o pedido da estrela ═══
    // Tudo ANTES do custo, do claim e do débito: interruptor (conta de fora = 403), motor com âncora (Kineo 1/Sora/S25 = 422), [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // consentimento do servidor, 1-3 fotos da pasta da PRÓPRIA conta (lib/imageReference isOwnReferencePath) e as URLs [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // assinadas (15 min) já na mão — foto sumida = 400, nada cobrado. Sem `estrela` no corpo: inativa, nada muda. [KINEO-ESTRELA-DO-FILME-2026-09-29]
    const estrelaDecisao = decideEstrelaRequest({ // KINEO-ESTRELA-DO-FILME-2026-09-29
      raw: (body as { estrela?: unknown }).estrela, // KINEO-ESTRELA-DO-FILME-2026-09-29
      engine: body.engine, // KINEO-ESTRELA-DO-FILME-2026-09-29
      userId: user.id, // KINEO-ESTRELA-DO-FILME-2026-09-29
      visible: estrelaVisible(user.email), // KINEO-ESTRELA-DO-FILME-2026-09-29
      anchorEnabled: wantsHollywood || wantsH3 || wantsH3Max || wantsOmni || wantsS25 || CINEMATIC_ANCHOR_ENABLED, // KINEO-ESTRELA-DO-FILME-2026-09-29 (estrada hollywood = âncora sempre; clássicos = o interruptor) · KINEO-H3MAX-2026-10-13
    }) // KINEO-ESTRELA-DO-FILME-2026-09-29
    if (!estrelaDecisao.ok) { // KINEO-ESTRELA-DO-FILME-2026-09-29
      void writeServerEvent({ name: 'estrela_requested', userId: user.id, path: '/api/generate-video-cinematic', metadata: { outcome: 'refused', code: estrelaDecisao.code, engine: motorDaEstrela(body.engine), charged: false, version: ESTRELA_VERSION } }) // KINEO-ESTRELA-DO-FILME-2026-09-29
      return NextResponse.json({ error: estrelaDecisao.error, reason: estrelaDecisao.code, retryable: false, charged: false, refunded: false }, { status: estrelaDecisao.status }) // KINEO-ESTRELA-DO-FILME-2026-09-29
    } // KINEO-ESTRELA-DO-FILME-2026-09-29
    const estrelaAtiva = estrelaDecisao.ativa // KINEO-ESTRELA-DO-FILME-2026-09-29
    // A exceção da regra REAL PEOPLE é só do protagonista SEM nome. Celebridade atual nomeada no texto + fotos de rosto = o [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // caminho de um deepfake: recusa aqui, em QUALQUER motor (o portão anti-deepfake de sempre só cobre a estrada hollywood). [KINEO-ESTRELA-DO-FILME-2026-09-29]
    if (estrelaAtiva && mentionsContemporaryFigure(prompt)) { // KINEO-ESTRELA-DO-FILME-2026-09-29
      void writeServerEvent({ name: 'estrela_requested', userId: user.id, path: '/api/generate-video-cinematic', metadata: { outcome: 'refused', code: 'estrela_real_person', engine: motorDaEstrela(body.engine), charged: false, version: ESTRELA_VERSION } }) // KINEO-ESTRELA-DO-FILME-2026-09-29
      return NextResponse.json({ error: 'Star of the film is for a private person with their permission — your text names a public figure. Remove the name or turn off Star of the film. Nothing was charged.', reason: 'estrela_real_person', sanitized_prompt: sanitizeRealPeople(prompt), retryable: false, charged: false, refunded: false }, { status: 400 }) // KINEO-ESTRELA-DO-FILME-2026-09-29
    } // KINEO-ESTRELA-DO-FILME-2026-09-29
    let estrelaFotos: string[] = [] // KINEO-ESTRELA-DO-FILME-2026-09-29
    if (estrelaDecisao.ativa) { // KINEO-ESTRELA-DO-FILME-2026-09-29
      const assinadas = await assinarFotosDaEstrela(estrelaDecisao.paths) // KINEO-ESTRELA-DO-FILME-2026-09-29
      if (!assinadas || assinadas.length !== estrelaDecisao.paths.length) { // KINEO-ESTRELA-DO-FILME-2026-09-29
        void writeServerEvent({ name: 'estrela_requested', userId: user.id, path: '/api/generate-video-cinematic', metadata: { outcome: 'refused', code: 'estrela_missing', engine: estrelaDecisao.engine, charged: false, version: ESTRELA_VERSION } }) // KINEO-ESTRELA-DO-FILME-2026-09-29
        return NextResponse.json({ error: 'Star photo not found — upload it again. Nothing was charged.', reason: 'estrela_missing', retryable: false, charged: false, refunded: false }, { status: 400 }) // KINEO-ESTRELA-DO-FILME-2026-09-29
      } // KINEO-ESTRELA-DO-FILME-2026-09-29
      estrelaFotos = assinadas // KINEO-ESTRELA-DO-FILME-2026-09-29
    } // KINEO-ESTRELA-DO-FILME-2026-09-29
    /** A sobretaxa da estrela nesta duração (0 sem estrela). A MESMA função que a tela do /studio soma ao preço. [KINEO-ESTRELA-DO-FILME-2026-09-29] */
    const estrelaSobretaxaDe = (segundos: number): number => (estrelaAtiva ? estrelaSobretaxa(body.engine, segundos) : 0) // KINEO-ESTRELA-DO-FILME-2026-09-29
    // KINEO-META95-PERSONAGEM-2010 — a decisão da folha (lib/cinematic/folhaDePersonagem decidirPersonagem): pedido interno (ou público), motor clássico com still por cena, âncora ligada, sem Estrela, sem [faceless]
    const personagemLegado = decidirPersonagem({ interna: isInternalEmail(user.email) || filme15RostoFixo, pedido: filme15RostoFixo ? ['personagem'] : (body as { formatFlags?: unknown; format_flags?: unknown }).formatFlags ?? (body as { format_flags?: unknown }).format_flags, engine: body.engine, /* KINEO-FILME15-ROSTO-2610 — filme de 15 s: pedido implícito da folha */ anchorEnabled: CINEMATIC_ANCHOR_ENABLED, estrelaAtiva, tagFaceless: tagFacelessPresente }) // KINEO-META95-PERSONAGEM-2010 // KINEO-QUALIDADE-TODOS-MOTORES-2910
    const qualidadeFilme = decidirQualidadeDoFilme({ tagFaceless: tagFacelessPresente, estrelaAtiva, folhaLegada: personagemLegado.ativo }) // KINEO-QUALIDADE-TODOS-MOTORES-2910
    const personagem = { ativo: qualidadeFilme.ficha, motivo: "qualidade_comum" } // KINEO-QUALIDADE-TODOS-MOTORES-2910
    if (personagemPedido) console.log(`[personagem] gen=${generationId} folha ${personagem.ativo ? 'LIGADA' : `desligada (${personagem.motivo})`}`) // KINEO-META95-PERSONAGEM-2010
    // ═══ KINEO-SEEDANCE-15S-2026-09-29 [TRAVA 8.2 — "vai" nominal do fundador para o 15 s] ═══
    // 15 s é só do Seedance 1.5. Nos outros motores um alvo abaixo de 35 é RECUSADO aqui — antes do custo (mais abaixo,
    // `const cost = creditCostForDuration(`), do claim e do débito —, nunca trocado por 35 em silêncio (a tela mostrou o
    // preço de 15 s; subir depois do clique é cobrança-surpresa). Fecha também o furo antigo: Kling 3 pedido a 15 s
    // planejava ~34 s (Math.max(30, …)+4) e cobrava 15 s. Revisão E2a: no Seedance, alvo < 15 (ou não finito) também é
    // recusa ('duration_not_offered') — duration 10 pagava 5 cr (piso de 10 s da conta) por 2 clipes de IA.
    // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 — desde este bloco o 15 s vale também no Kling 2.5 e no
    // [KINEO-DURACOES-CURTAS-2026-09-29] Veo 3.1 (e 15/30 s na estrada hollywood): a tabela motor × durações é lib/durationByEngine supportedDurationsFor; fora dela, a mesma recusa.
    {
      const checagemDuracao = checarDuracao(typeof body.engine === 'string' ? body.engine : null, duration)
      if (!checagemDuracao.ok) {
        await writeServerEvent({ name: 'duration_engine_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: typeof body.engine === 'string' ? body.engine : null, requested_seconds: duration, suggested_seconds: checagemDuracao.sugestao, charged: false, version: 'seedance_15s_20260929' } })
        return NextResponse.json({ error: mensagemDaRecusaDeDuracao(checagemDuracao, typeof body.engine === 'string' ? body.engine : null), reason: checagemDuracao.recusa, engine: typeof body.engine === 'string' ? body.engine : null, requested_seconds: duration, suggested_seconds: checagemDuracao.sugestao, retryable: false, charged: false, refunded: false }, { status: 422 }) // KINEO-DURACOES-CURTAS-2026-09-29
      }
    }
    // KINEO-BEBE-QUE-FALA-2010 [TRAVA 8.2 — vai do fundador 20/10 "começa hoje"] — `kids_cartoon` (o template /kids-cartoon): só com o produto aberto
    // KINEO-BEBE-QUE-FALA-2010 — (KIDS_CARTOON_LIVE ou conta da casa), personagem da lista, Seedance 1.5, 15/35 s e texto inocente; recusa ANTES do custo,
    // KINEO-BEBE-QUE-FALA-2010 — do claim e do débito. Sem o campo: inativo, nada muda (lib/kidsCartoon/kidsCartoon.ts desenhoInfantilDoPedido).
    const desenhoInfantil = desenhoInfantilDoPedido({ raw: (body as { kids_cartoon?: unknown }).kids_cartoon, engine: body.engine, duration, aberto: kidsCartoonOn(KIDS_CARTOON_LIVE, isInternalEmail(user.email)), texto: prompt, coraAllowed: isConfirmedFounder(user) }) // KINEO-BEBE-QUE-FALA-2010
    if (desenhoInfantil.recusa) { await writeServerEvent({ name: 'kids_cartoon_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { reason: desenhoInfantil.recusa.reason, engine: typeof body.engine === 'string' ? body.engine : null, requested_seconds: duration, charged: false } }); return NextResponse.json({ error: desenhoInfantil.recusa.error, reason: desenhoInfantil.recusa.reason, retryable: false, charged: false, refunded: false }, { status: desenhoInfantil.recusa.status }) } // KINEO-BEBE-QUE-FALA-2010
    if (desenhoInfantil.ativo) body.vertical = KIDS_NARRATION_VERTICAL // KINEO-DESENHO-SOM-2110 — ANTES da voz ser medida (vozCurta/classicPersona logo abaixo): a contadora calorosa e a trilha infantil; o pedido do cliente não escolhe isto
    const family: CinematicFamily = wantsH3 ? 'h3' : wantsH3Max ? 'h3max' : wantsOmni ? 'omni' : wantsS25 ? 's25' : 'hollywood' // KINEO-H3MAX-2026-10-13

    // Parse script for verbatim mode
    // KINEO-DEGRAU-2026-09-03 — o parse e a decisão "é verbatim?" subiram para
    // cá (viviam logo antes da trava de narração, ~900 linhas abaixo), porque
    // o degrau abaixo precisa dos dois ANTES do custo. A trava lá embaixo
    // continua lendo estas mesmas variáveis.
    // KINEO-RECONEXAO-MESMO-PEDIDO-1311 [dono 13/11 ~20:10: "quero saber porque todo cliente que falha… e já ter uma solução"; caso de 13/11 23:03Z, conta nova da
    // França] — a impressão digital do pedido (claimFingerprint, lá embaixo) é o que a PESSOA pediu, nunca o roteiro que o servidor escreve com a IA
    // aqui embaixo: esse texto muda a cada chamada. A tela reenvia o MESMO pedido quando a 1ª resposta demora ("Reconnecting to the same
    // submission…"); com o roteiro novo na impressão, a reconexão virava 409 "generation id belongs to a different cinematic request" e a
    // pessoa via a tela de falha enquanto o 1º envio terminava bem (200, Kling 4, 10 s depois). Com o pedido da pessoa, a reconexão cai em
    // 'pending' → "already being submitted" → a tela espera e recebe o resultado do 1º envio.
    const promptDoPedido = prompt
    const lineArt15 = duration === 15 && isSeedance15(body.engine) && !desenhoInfantil.ativo &&
      (!explicitFilmLook || explicitFilmLook === 'animated3d') && (body as { voice_mode?: unknown }).voice_mode !== 'characters'
      ? lineArtBrief15(prompt, body.original_idea, verbatimDoCliente2011) : null
    // KINEO-FALA-DOS-PERSONAGENS-2511 [CEO 25/11] o pedido FALADO (voice_mode 'characters' + a chave da fala para a conta + inglês): os portões de tamanho usam o piso
    // próprio do falado quando as falas estão no formato. Fora disso = nada muda.
    const faladoPedido2511 = (body as { voice_mode?: unknown }).voice_mode === 'characters' && typeof falaDosPersonagensLigada === 'function' && falaDosPersonagensLigada(FALA_DOS_PERSONAGENS_2511, user.email) && narrationLanguage.language === 'en'
      && characterVoiceAvailable(duration, narrationLanguage.language, textoDoLook(prompt, body.original_idea), explicitFilmLook, desenhoInfantil.ativo, styleSuffix, typeof bichoFalaLigado2412 === 'function' && bichoFalaLigado2412(user.email) /* KINEO-BICHO-FALA-2412: o desenho, só com a chave da conta */)
    const perguntaDaFala2412: { razao: unknown } = { razao: null } // KINEO-DIALOGO-VIRA-FALA-2412 — o motivo do escritor, quando a tela pediu para ser avisada
    const ideiaNoEscritor = await escreverIdeiaNoServidor({ ...(faladoPedido2511 ? { falado: true } : {}), prompt, scriptMode: body.script_mode, engine: typeof body.engine === 'string' ? body.engine : null, seconds: duration, language: narrationLanguage.language, escritor: async (corpo) => { const r = await escritorMarcadoDoGenerateScript(new NextRequest(new URL('/api/generate-script', req.url), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...corpo, ...(typeof body.vertical === 'string' && body.vertical.trim() ? { vertical: body.vertical } : {}), ...(faladoPedido2511 ? { voice_mode: 'characters', ...(explicitFilmLook ? { look: explicitFilmLook } : {}), ...((body as { dialogue_or_ask?: unknown }).dialogue_or_ask === true ? { dialogue_or_ask: true } : {}) } : {}) /* KINEO-FALA-DOS-PERSONAGENS-2511 — o escritor de diálogo (2c5749dd) escreve "Nome: fala" */ }) /* KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "vai 16"] — o vertical do pedido: a voz prevista dá o teto da faixa do Kling 4 grátis */ })); const json = await r.json().catch(() => null); if (json?.dialogueUnavailable) perguntaDaFala2412.razao = json.dialogueUnavailable; return { status: r.status, json } }, registrar: (name, metadata) => writeServerEvent({ name, userId: user.id, path: '/api/generate-video-cinematic', metadata: { ...metadata, generation_id: generationId, dry_run: body.dry_run === true } }) }) // KINEO-META95-IDEIA-1910 — ideia solta (o caminho verbatim=false, 0 filmes ≥ 95 em 7 dias) → roteiro marcado do generate-script no tamanho do filme e na régua do motor; dali em diante a fala é verbatim (o filtro anti-invenção do caminho clássico só roda com verbatim=false); qualquer tropeço = o caminho de antes, com o motivo em idea_written_on_server
    if (ideiaNoEscritor.usar) prompt = ideiaNoEscritor.prompt // KINEO-META95-IDEIA-1910
    // The writer sees the full request. Do not speak or caption a standalone
    // style tag. Never edit literal scripts or structured section markers.
    if (lineArt15 && !verbatimDoCliente2011 && !parseUserScript(prompt).hasMarkers) {
      prompt = prompt === promptDoPedido ? lineArt15.script : lineArtBrief15(prompt, null, false)?.script ?? prompt
    }
    const rubricaLigada1112Rota = rubricaLigada1112(RUBRICA_NAO_VIRA_FALA_1112, contaDaCasaExata2511(user.email)) && String(body.script_mode ?? '').toLowerCase() !== 'verbatim' // KINEO-RUBRICA-NAO-VIRA-FALA-1112 [CEO 11/12 15:40, c38b31d9: "an Instagram logo appears" narrado]
    if (rubricaLigada1112Rota && parseUserScript(prompt).hasMarkers) { // KINEO-RUBRICA-SO-NO-NOSSO-ROTEIRO-1112 [revisão da CEO 11/12 15:58]: fora do 'Use my script as is' (rubricaLigada1112Rota já exclui o verbatim): o filtro tira frase de história ('Cut to the chase…', 'Her text appears on my phone…') e o texto do cliente é literal // o texto É o roteiro (pistas ou "use my script"): rubrica de tela/montagem sai como frase inteira, antes do parse — voz, legenda, blocos e pedido ao motor leem daqui
      const rub1112 = roteiroSemRubrica1112(prompt)
      if (rub1112.removidas.length > 0 && rub1112.script.trim()) {
        prompt = rub1112.script
        void writeServerEvent({ name: RUBRICA_NAO_VIRA_FALA_EVENTO_1112, userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: RUBRICA_NAO_VIRA_FALA_VERSAO_1112, generation_id: generationId, onde: 'roteiro', removed: rub1112.removidas.map((r) => r.slice(0, 160)), engine: typeof body.engine === 'string' ? body.engine : null } }).catch(() => {})
      }
    } // KINEO-RUBRICA-NAO-VIRA-FALA-1112
    // ═══ KINEO-IA-ESTRUTURA-SEM-RECUSA-1112 [CEO 11/12 15:15, cliente c38b31d9] — no "Let AI structure" o roteiro é NOSSO: nunca recusa por tamanho ═══
    // As pistas [Pexels: …] do nosso roteiro o tornam verbatim (hasMarkers) e as guardas de roteiro longo do filme curto, abaixo, recusavam o texto
    // que o NOSSO escritor (ou o resgate) escreveu. Agora, só no script_mode 'ai', o roteiro que passaria delas é condensado até caber (frases
    // inteiras; oração ou palavra só se nenhuma combinação de frases couber) e o filme segue. "Use my script as is" continua recusando.
    { // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112
      const motorIa1112 = typeof body.engine === 'string' ? body.engine : null
      const fitWriter = duration === 15 && typeof planScenes !== 'undefined' && planScenes.length === 0 &&
        !faladoPedido2511 && !parseUserScript(promptDoPedido).hasMarkers &&
        !(typeof body.original_idea === 'string' && parseUserScript(body.original_idea).hasMarkers)
      const condensa1112 = condensarRoteiroDaIa1112({ scriptMode: body.script_mode, roteiro: prompt, language: narrationLanguage.language, target: fitWriter ? { engine: motorIa1112, seconds: duration } : undefined, cabe: (t) => cabeNasGuardasCurtas1112({ roteiro: t, engine: motorIa1112, seconds: duration, language: narrationLanguage.language }) })
      if (condensa1112.mudou) {
        prompt = condensa1112.roteiro
        await writeServerEvent({ name: IA_ESTRUTURA_SEM_RECUSA_1112_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: IA_ESTRUTURA_SEM_RECUSA_1112_VERSAO, engine: motorIa1112, requested_seconds: duration, words_before: condensa1112.palavrasAntes, words_after: condensa1112.palavrasDepois, cut: condensa1112.corte, generation_id: typeof body.generationId === 'string' ? body.generationId : null, refusal_avoided: true } })
      }
    } // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112
    const parsedScript = parseUserScript(prompt)
    const falaSemRotulo0812 = typeof falaSemRotuloLigada0812 === 'function' && falaSemRotuloLigada0812({ casaExata: contaDaCasaExata2511(user.email), falado: faladoPedido2511 }) // KINEO-OMNI15-NOTA95-0812 — rótulo de quem fala fora da voz e da legenda (só a casa; nunca no falado)
    if (falaSemRotulo0812) { const r0812 = rotulosDeFalante0812(parsedScript.narration); if (r0812.length) parsedScript.narration = semRotulosDeFalante0812(parsedScript.narration, r0812) } // KINEO-OMNI15-NOTA95-0812
    // Only adapt visuals the server planned. Keep submitted shot directions,
    // including those in the original idea before the writer ran.
    const submittedShots = planScenes.length > 0 || (promptDoPedido === prompt
      ? parsedScript.hasMarkers : parseUserScript(promptDoPedido).hasMarkers) ||
      (typeof body.original_idea === 'string' && parseUserScript(body.original_idea).hasMarkers)
    // KINEO-REGUA-UNICA-2026-09-14 — portão, degrau e dry-run medem com a régua da
    // família (clássicos 3,1 / hollywood 2,3, × velocidade). Estimativa, não áudio.
    // KINEO-RITMO-POR-VOZ-2026-09-15 — no clássico a régua anda no passo da persona que o
    // compose vai escolher (mesma resolução: selectPersonaForScript por nicho/vertical/idioma,
    // tier cinematic). Seedance d6e8e8b3: 198 palavras "para 60 s" a 3,1 viraram 86 s com a
    // dark-mystery (onyx 0,92 ≈ 2,3 pal/s). Fail-open: sem persona, a régua da família.
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-VOZ-15S-MESMA-DA-MONTAGEM-2026-09-29 — no filme de 15 s do
    // Seedance 1.5 a régua do portão é a voz que a MONTAGEM vai falar: a regra do compose (narração limpa + `vertical`;
    // sem ele, onyx × 1,0), com o passo limitado à régua da casa (2,5 pal/s — só a futuristic-ai muda, 1,04 → 0,98), e essa
    // voz vai assinada no claim (`narration_voice`, na resposta clássica abaixo) para o /api/compose falar exatamente ela.
    // Antes: persona escolhida sobre o pedido inteiro (pistas [Pexels] inclusas) — 36 palavras de ciência/IA eram
    // recusadas medidas a 2,65 pal/s enquanto a montagem sem `vertical` falava a 2,5. Todo outro pedido: null, nada muda.
    // (null fora do 15 s do Seedance 1.5 — Kling/Veo/Sora/hollywood a 15 s já foram recusados acima por checarDuracao; fail-open como a persona)
    const vozCurtaBase3011 = (() => { try { return vozDoFilmeCurto({ engine: body.engine, seconds: duration, narration: parsedScript.narration || prompt, vertical: typeof body.vertical === 'string' ? body.vertical : null, language: narrationLanguage.language }) } catch { return null } })()
    // KINEO-VOZ-QUE-CABE-3011 [CEO 30/11, opção A] — a voz curta desacelera só quando ficaria abaixo de 95% do alvo, até 0,85 (só a casa exata, com o pedido explícito)
    const vozCurta = vozCurtaBase3011 && vozQueCabeLigada(VOZ_QUE_CABE_3011, isDryRunAccount(user.email)) && (!isDryRunAccount(user.email) || body.dry_run === true || (body as { direcao_3011?: unknown }).direcao_3011 === true) // KINEO-VIRAR-PACOTE2-3011
      ? vozQueCabe(vozCurtaBase3011, (v) => { const ps = ritmoDaVozNoIdioma(speechRateFor({ family: 'classic', speed: parsedScript.speed, language: narrationLanguage.language, voice: vozCurtaBase3011.voice, personaSpeed: v }).wordsPerSecond, narrationLanguage.language); return ps > 0 ? narrationWordCount(parsedScript.narration || prompt, narrationLanguage.language) / ps : 0 }, duration)
      : vozCurtaBase3011 // KINEO-VOZ-QUE-CABE-3011
    // KINEO-FILTROS-2-3-0112 (c) [dono 01/12 22:47] — o gênero do narrador que o pedido escreve ("male narrator", "voz masculina", "narradora"): vai assinado no
    // claim (response.narration_gender) e o /api/compose fala a voz desse gênero (lib/narration/generoDoNarrador0112); a régua daqui mede a mesma voz.
    const generoPedido0112 = (() => { try { return generoDoNarradorPedido(`${pedidoDoCliente ?? ''}
${prompt}`) } catch { return null } })()
    const classicPersona = hollywoodPath ? null : (() => {
      if (vozCurta) return vozCurta
      try { return selectPersonaForScript(prompt, typeof body.vertical === 'string' && body.vertical.trim() ? body.vertical.trim().toLowerCase() : undefined, 'cinematic', narrationLanguage.language, generoPedido0112) } catch { return null } // KINEO-FILTROS-2-3-0112 (c)
    })()
    const narrationRate = speechRateFor({ family: hollywoodPath ? 'hollywood' : 'classic', speed: parsedScript.speed, language: narrationLanguage.language, voice: classicPersona?.voice, personaSpeed: classicPersona?.defaultSpeed })
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-RITMO-POR-IDIOMA-15S-2026-09-29 — no filme de 15 s do Seedance 1.5
    // (vozCurta ≠ null) a régua anda no ritmo da LÍNGUA: o passo da voz × (ritmo da língua ÷ 2,5) (lib/durationByEngine
    // ritmoDaVozNoIdioma — a MESMA fonte do escritor, da guarda de roteiro longo e do plano 3x6). Caso de 29/09 09:27 UTC
    // (Turquia, log da Vercel): 27 palavras turcas na persona documentary (echo × 0,96 = 2,45 pal/s) = "speech=11s" → recusa; no
    // ritmo do turco (2,45 × 2,03 ÷ 2,5 = 1,98) são 13,6 s — faltam 2 palavras, não 8. Em en/pt/es (e em toda língua sem
    // medida) o fator é 1 e nada muda; fora do 15 s do Seedance (vozCurta null: 35/60/90, Kling, Veo, Sora e a estrada de voz
    // própria), idem.
    if (vozCurta) narrationRate.wordsPerSecond = ritmoDaVozNoIdioma(narrationRate.wordsPerSecond, narrationLanguage.language)
    if (classicPersona && narrationRate.wordsPerSecond !== 3.1) console.log(`[cinematic] KINEO-RITMO-POR-VOZ: persona ${classicPersona.id} (${classicPersona.voice} ${classicPersona.defaultSpeed}) → régua ${narrationRate.wordsPerSecond} pal/s (${Math.round(duration * narrationRate.wordsPerSecond)} palavras para ${duration}s)`)
    // ═══ KINEO-VERBATIM-SEM-MARCADOR-2026-08-24 ═════════════════════════════
    // O Contrato C1 dizia "com script verbatim, o texto falado é o roteiro do
    // usuário" — mas a porta de entrada do contrato era `hasMarkers`: só
    // roteiro no formato da casa (HOOK/MICRO REWARD) contava como verbatim.
    // Quem clicava "Use my script as is" com PROSA LIMPA (o caso mais comum de
    // roteiro próprio) caía no caminho antigo: o GPT planejava as cenas E
    // escolhia o que falar — no render do fundador desta noite, usou 4 de 9
    // cenas e descartou justamente o clímax (Proteus/Nereus, a frase final, o
    // gancho do próximo episódio). 24s de filme mudo, 150cr, $7 de fal.
    // Agora o pedido explícito do usuário TAMBÉM liga o contrato: verbatim =
    // formato da casa OU botão apertado. `script_mode` chega do client (que
    // sempre soube — só não contava).
    const userSaysVerbatim = ((body.script_mode ?? '') as string).toLowerCase() === 'verbatim'
    // KINEO-BRIEF-NAO-E-FALA-2026-09-12 — um BRIEFING (ficha de personagem +
    // instruções, sem rótulo de fala) nunca é narrado palavra por palavra, mesmo
    // que o cliente diga verbatim (9bac0a81: a voz leu "Voz infantil feminina,
    // doce…" como fala, 25cr). Vira modo IA: o escritor recebe o brief inteiro.
    const briefDetected = userSaysVerbatim && !parsedScript.hasMarkers && looksLikeBrief(prompt)
    if (briefDetected) await writeServerEvent({ name: 'brief_detected_ai_mode', userId: user.id, path: '/api/generate-video-cinematic', metadata: { prompt_length: prompt.length, engine: body.engine ?? 'seedance' } })
    const verbatim = (parsedScript.hasMarkers && parsedScript.segments.length > 0) || (userSaysVerbatim && !briefDetected)
    // Resolve once from the original request. A rewritten narration cannot
    // authorize an action the author ruled out, even at the last camera pass.
    const plannerShots = typeof cartoonShotPolicy === 'function' && typeof promptDoPedido === 'string' &&
      typeof body !== 'undefined' && typeof verbatimDoCliente2011 === 'boolean' && typeof planScenes !== 'undefined' &&
      cartoonShotPolicy(promptDoPedido, body.original_idea, verbatimDoCliente2011, planScenes)
    const manualShots = submittedShots || body.globalStyle !== undefined ||
      (verbatimDoCliente2011 ? !verbatim : !plannerShots)
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-RITMO-POR-IDIOMA-15S-2026-09-29 — a guarda de roteiro longo no RITMO
    // DA LÍNGUA (lib/durationByEngine ritmoDoFilmeCurto, a mesma régua do escritor, do plano 3x6 e do portão): 46 palavras turcas
    // são ~22,7 s de fala (46 ÷ 2,03), acima dos 22,5 s que 3 × 8 s cobrem — a guarda de 2,5 pal/s logo abaixo as deixava passar
    // e mandava "encurtar para 56 palavras". Só nas línguas de palavra longa (fator < 1: tr, de, ru, uk, id, pl, nl); em en/pt/es
    // nada roda aqui e a guarda de baixo é a de sempre. Linhas só acrescentadas: a guarda de baixo fica byte a byte e, por ser
    // mais frouxa, nunca recusa o que esta aceitou.
    if (fatorDoRitmoDoIdioma(narrationLanguage.language) < 1) {
      const falaCurtaNaLingua = checarFalaDoFilmeCurto({ engine: typeof body.engine === 'string' ? body.engine : null, seconds: duration, verbatim, narration: parsedScript.narration, language: narrationLanguage.language })
      if (!falaCurtaNaLingua.ok) {
        await writeServerEvent({ name: 'short_film_script_too_long_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: typeof body.engine === 'string' ? body.engine : 'seedance', requested_seconds: duration, est_speech_seconds: Math.round(falaCurtaNaLingua.estSeconds), limit_seconds: falaCurtaNaLingua.limitSeconds, suggested_seconds: falaCurtaNaLingua.sugestao, charged: false, version: 'seedance_15s_20260929', language: narrationLanguage.language, words_per_second: ritmoDoFilmeCurto(narrationLanguage.language), ruler: 'ritmo_por_idioma_15s_20260929' } })
        return NextResponse.json({ error: scriptTooLongForShortFilmMessage(duration, falaCurtaNaLingua.estSeconds, creditCostForDuration('cinematic_ai', true, falaCurtaNaLingua.sugestao), narrationLanguage.language), reason: falaCurtaNaLingua.recusa, requested_seconds: duration, est_speech_seconds: Math.round(falaCurtaNaLingua.estSeconds), suggested_seconds: falaCurtaNaLingua.sugestao, retryable: false, charged: false, refunded: false }, { status: 422 })
      }
    }
    // ═══ KINEO-SEEDANCE-15S-2026-09-29 [TRAVA 8.2 — "vai" do 15 s] — roteiro longo pedido como filme curto ═══
    // Em verbatim o filme segue a FALA (#442 abaixo: clipes = fala ÷ 10 s, até 9; o compose deixa o áudio ir a 90 s), mas o
    // preço fica selado na duração pedida. Seedance a 15 s com fala estimada > 22,5 s (mesma régua do #442: palavras ÷ 2,5)
    // é recusado AQUI, antes do custo, do claim e do débito, sugerindo 35 s — sem isto, 150 palavras viravam um filme de
    // ~60 s por 7 cr (de graça no trial).
    {
      const falaCurta = checarFalaDoFilmeCurto({ engine: typeof body.engine === 'string' ? body.engine : null, seconds: duration, verbatim, narration: parsedScript.narration })
      if (!falaCurta.ok) {
        await writeServerEvent({ name: 'short_film_script_too_long_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: typeof body.engine === 'string' ? body.engine : 'seedance', requested_seconds: duration, est_speech_seconds: Math.round(falaCurta.estSeconds), limit_seconds: falaCurta.limitSeconds, suggested_seconds: falaCurta.sugestao, charged: false, version: 'seedance_15s_20260929' } })
        return NextResponse.json({ error: scriptTooLongForShortFilmMessage(duration, falaCurta.estSeconds, creditCostForDuration('cinematic_ai', true, falaCurta.sugestao)), reason: falaCurta.recusa, requested_seconds: duration, est_speech_seconds: Math.round(falaCurta.estSeconds), suggested_seconds: falaCurta.sugestao, retryable: false, charged: false, refunded: false }, { status: 422 })
      }
    }

    // ═══ KINEO-DEGRAU-2026-09-03 — O GATE VIRA DEGRAU, E DESCE ANTES DO CUSTO ═══
    // Medido em 03/09: a trava de narração (mais abaixo) recusou 34 renders de
    // ~30 pessoas em 30d; 24 deles tinham ≥60% de cobertura — "faltam 2
    // palavras". Em vez de recusar, o servidor desce o alvo para o múltiplo de
    // 5 que a fala enche (FLOOR: a fala fica ACIMA do novo alvo, nunca
    // abaixo — "passar do alvo é bom, ficar abaixo é defeito", fundador 02/09)
    // e renderiza. É o espelho do `script_duration_autofit` do cliente.
    //
    // ⚠️ AQUI, E NÃO NA TRAVA: `creditCostForDuration` (abaixo) é linear nos
    // segundos e o claim sela esse valor. Descer a duração depois do claim
    // faria a pessoa pagar 35s e receber 30s — cobrança-surpresa, a classe de
    // erro que KINEO-DURACAO-2026-08-20 existe para matar. Com a descida
    // aqui, custo, claim, débito, planner, compose e resposta usam TODOS a
    // mesma duração efetiva. Zero drift financeiro.
    //
    // Só no caminho verbatim (texto do USUÁRIO, Contrato C1 — não podemos
    // reescrevê-lo; no automático o gerador produz o tamanho certo). Quando
    // não desce (cobertura <60%, alvo <piso, régua reprova), NADA muda: a
    // trava de hoje recusa com o 422 educativo, exatamente como antes.
    // Regra e constantes em lib/narrationFit.ts (`autofitDown`).
    const requestedDuration = duration
    // 11/09 founder decision supersedes the automatic descent described above.
    // A normal request keeps its selected duration. Existing guided expansion /
    // explicit shorter-duration buttons remain available before any debit.
    const degrau = body.allow_shorter_duration === true && verbatim && parsedScript.narration
      ? autofitDownAt(parsedScript.narration, requestedDuration, narrationRate, {
          // O planner hollywood trava o alvo em `Math.max(30, …)` — descer
          // abaixo de 30 ali seria puxado de volta e a fala voltaria a faltar.
          // KINEO-DURACOES-CURTAS-2026-09-29 (entrega 3): o piso do alvo virou 15, mas o do degrau fica 30 — 20/25 s não existem no seletor (lib/narrationFit).
          floorSeconds: hollywoodPath ? AUTOFIT_DOWN_FLOOR_SECONDS_HOLLYWOOD : AUTOFIT_DOWN_FLOOR_SECONDS,
        })
      : null
    if (degrau?.applied) {
      duration = degrau.effectiveSeconds
      console.warn(
        `[narracao] DEGRAU: ${Math.round(degrau.speechSeconds)}s de fala nao enche ${requestedDuration}s ` +
        `(cobertura ${(degrau.coverage * 100).toFixed(0)}%); alvo desce para ${duration}s` +
        `${degrau.lost60sFloor ? ' (saiu do piso de 60s do TikTok Rewards)' : ''}.`,
      )
    }
    // ═══ KINEO-FIM-INTEIRO-1112 [CEO 11/12, decisão A] — roteiro próprio maior que a duração pedida: RECUSA antes do custo, do claim e do débito ═══
    // Nunca amputa e nunca cobra a diferença em silêncio (plugin do ChatGPT, MCP e API chegam sem tela). Só verbatim, fora do Kling 4 pago e do filme
    // falado; a regra e a mensagem em lib/durationFollowsScript (recusaPorFalaMaior1112: até ×1,25 a voz acelera e cabe).
    // KINEO-IA-ESTRUTURA-SEM-RECUSA-1112 [CEO 11/12 15:15, cliente c38b31d9] — fora do "Let AI structure" (script_mode 'ai'): ali o roteiro é NOSSO (escritor
    // da tela, resgate da recusa ou escritor do servidor) e as pistas [Pexels: …] o tornam verbatim; quem não escreveu o texto nunca é recusado por ele.
    if (verbatim && parsedScript.narration && !paidKling4 && faladoPedido2511 !== true && body.script_mode !== 'ai') {
      const motorRecusa1112 = typeof body.engine === 'string' ? body.engine : null
      const recusa1112 = recusaPorFalaMaior1112({ speechSeconds: narrationFitAt(parsedScript.narration, duration, narrationRate).speech, requestedSeconds: duration, duracoes: supportedDurationsFor(motorRecusa1112) })
      if (recusa1112) {
        const temBotao2312 = !recusa1112.nenhumaCabe && recusa1112.precisa <= MAX_NEW_FILM_SECONDS // ROTEIRO-LONGO-2312 — 90 s existe para a API, mas nenhuma tela o oferece
        await writeServerEvent({ name: 'narration_guard_blocked', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: motorRecusa1112, reason: 'script_too_long_for_duration', version: 'fim_inteiro_1112_recusa', requested_seconds: duration, speech_seconds: recusa1112.falaSegundos, needed_seconds: recusa1112.precisa, fits_any_duration: !recusa1112.nenhumaCabe, dry_run: body.dry_run === true } })
        return NextResponse.json({ error: mensagemDaRecusaPorFalaMaior1112(recusa1112.precisa, temBotao2312 ? undefined : { falaSegundos: recusa1112.falaSegundos, pedida: duration }), reason: 'script_too_long_for_duration', requested_seconds: duration, speech_seconds: recusa1112.falaSegundos, needed_seconds: recusa1112.precisa, ...(temBotao2312 ? { suggestedDuration: recusa1112.precisa } : { fits_any_duration: !recusa1112.nenhumaCabe }), retryable: false, charged: false }, { status: 422 })
      }
    }
    // #442 — base clip count on the selected duration for now; in verbatim mode
    // we re-size it to the actual SCRIPT length below (the video follows the
    // script, not the button), so footage always covers the narration.
    // (KINEO-DEGRAU: lê a duração já descida — o clip count segue o filme real.)
    let clipCount = clipCountForDuration(duration)
    // ═══ KINEO-VEO-90-2026-09-14 — SÓ VEO (Board: Sora fica fora dos oito) ═══
    // APROVADO pelo fundador em 15/09/2026 ("O ajuste separado do Veo a 90
    // segundos também está autorizado […] desde que o orçamento seja reconfirmado
    // e registrado antes da publicação, sem mudar o preço público"). Orçamento
    // reconfirmado abaixo; preço público (150 cr a 90 s) inalterado.
    // Dry-run de 14/09: Veo a 90 s = 9 clipes × 8 s = 72 s de footage para 88,7 s
    // de fala — o compose repetiria cena. O mesmo roteiro passa no Seedance e no
    // Kling 2.5 (9 × 10 s). Acima de 64 s o Veo precisa de mais clipes: teto 12
    // (= 96 s).
    // ORÇAMENTO — ESTIMATIVA (nenhum valor abaixo é fatura medida):
    //   · clipe Veo: $0,10/s × 8 s = $0,80 — fonte: docs/PRECOS-MOTORES-V4.md
    //     (fal-ai/veo3.1/fast; a tabela pública do fornecedor pode mudar).
    //   · clipes por filme de 90 s: hoje 9 (clipCountForDuration) = $7,20 e o
    //     filme sai curto; com este ajuste 12 = $9,60 (+$2,40).
    //   · TTS + compose ≈ $0,30 por filme — estimativa da casa (não medida).
    //   · custo completo estimado ≈ $9,90 por filme de 90 s.
    //   · preço em créditos: creditCostForDuration('cinematic_veo', pago, 90) =
    //     100 × 90/60 = 150 cr — fonte: lib/credits/engineCost.ts.
    //   · RECEITA ALOCADA por crédito (preço de tabela ÷ créditos do plano,
    //     lib/checkoutPricing V5): Starter $9,90/60 → $0,165/cr → 150 cr = $24,75;
    //     Creator $19,90/150 → $19,90; Studio $39,90/300 → $19,95; trial = $0.
    //     Isto é ALOCAÇÃO, não recebimento: o recebimento líquido desconta taxas
    //     da Stripe (≈ 2,9% + $0,30), comissão de afiliado quando houver, descontos
    //     (welcome20 etc.) e câmbio BRL — a margem após taxas/comissões/descontos
    //     NÃO está calculada aqui; a margem bruta estimada sobre a alocação fica
    //     ≈ 50-60% nos planos pagos (com 9 clipes ≈ 63-71%, mas com filme curto).
    // KINEO-VEO-COBRE-A-FALA-2026-09-15 — ensaio de $0 de 15/09: Veo a 60 s = 7 × 8 s = 56 s de imagem para
    // 60 s pedidos → o compose repetiria cena (o defeito "repetição artificial" que o fundador mandou
    // caçar). O mesmo furo existia em 35 s (4 × 8 = 32) e 45 s (5 × 8 = 40). A regra dos 90 s vale para
    // toda duração: clipes = ⌈s/8⌉ + 1 (60 s → 9 = 72 s de imagem; 35 s → 6; 45 s → 7; 90 s → 12).
    // CUSTO ESTIMADO (fonte: docs/PRECOS-MOTORES-V4.md, $0,10/s): 60 s passa de $5,60 para $7,20 (+$1,60);
    // preço público (100 cr a 60 s) inalterado — autorizado pelo fundador em 15/09/2026 ("melhorias
    // necessárias em duração", complemento à prioridade dos sete motores).
    if (wantsVeo) clipCount = Math.max(clipCount, Math.min(12, Math.ceil(duration / 8) + 1))
    // ═══ KINEO-OMNI-TETO10-2026-08-25 — LIÇÃO DO PRIMEIRO RENDER (422 em 8/8) ═══
    // Schema oficial fal do google/gemini-omni-flash/image-to-video: duration é
    // INTEIRO 3-10 (não 15 como Kling 3, não 12 como o teto da casa). Cena
    // planejada de 12s viraria clipe de 10s = 2s de apagão POR CENA — o
    // fantasma do #310 voltando pela porta do motor novo. O teto de cena vira
    // PROPRIEDADE DA FAMÍLIA e todo dimensionamento do C2 usa estas constantes
    // (nunca um 12/15 literal novo): omni=10, resto mantém 12 (apoio) e 15
    // (fala nativa). Fonte: fal.ai/models/google/gemini-omni-flash/
    // image-to-video/api, lido em 25/08 — "Supports 3-10 second durations".
    const SCENE_CAP = family === 'omni' ? 10 : 12
    const DIALOGUE_CAP = family === 'omni' ? 10 : 15
    // ═══ KINEO-FALA-MAIOR-QUE-A-CENA-2026-09-13 ══════════════════════════════
    // Render do fundador no H3 (e26160a2, 22:34): 225 palavras verbatim → o laço
    // de sobra parava em 9 cenas e COLAVA o resto na última (61 palavras = 22 s
    // de fala num clipe de 12 s). As 9 cenas ficaram prontas em 9 min, US$ 5,56
    // na fal, e o compose recusou (scene_speech_exceeds_footage). O dry-run
    // tinha dito PASS porque só media silêncio, nunca excesso. Agora: até 12
    // cenas, sobra distribuída em cena com espaço, e roteiro que não cabe em
    // 12 cenas é barrado ANTES de gastar — no dry-run e no render pago.
    const MAX_VERBATIM_SCENES = 12

    // KINEO-HOLLYWOOD-2026-07-09 — anti-deepfake gate. Hollywood renders REAL
    // fictional people with native voice, so a prompt naming a real person is
    // blocked outright (cheap check, before any credit/plan work).
    if (hollywoodPath && mentionsRealPerson(prompt)) {
      // KINEO-FIX-IT-FOR-ME-2026-08-24 (pacote noturno 2, UI#1) — a trava
      // devolvia o problema pro cliente ("descreva uma pessoa fictícia") sem
      // dizer qual nome travou nem como consertar. O fundador bateu nela hoje
      // com o Cyclops (George Worley/Wilson) e precisou de MIM para reescrever
      // — cliente do trial não tem um eu e desiste. A lib JÁ TINHA o
      // sanitizador (sanitizeRealPeople); agora a resposta carrega a versão
      // corrigida e o client oferece "Fix it for me" de 1 clique.
      return NextResponse.json(
        {
          error: "Hollywood Mode can't depict real people. Describe a fictional person instead.",
          reason: 'real_person_blocked',
          sanitized_prompt: sanitizeRealPeople(prompt),
        },
        { status: 400 },
      )
    }

    // Upfront paid-entitlement + balance check. Premium AI has no free trial;
    // the authoritative atomic debit happens below, immediately before any
    // paid provider work, and is keyed to this protected generation.
    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      // KINEO-REVERSE-TRIAL-P1-2026-08-06 — trial_* lidos para o entitlement
      // do reverse trial (colunas criadas por migração aditiva em 06/08).
      // KINEO-TRIAL-PAYWALL-2026-08-06 — `trial_credits_granted` entra na
      // leitura porque trialUiState() precisa dele para o paywall contextual
      // dizer QUANTOS créditos a pessoa teve. O número mora na LINHA, não na
      // constante: um trial ativado antes de um teto novo recebeu outro valor.
      .select('video_credits, plan, has_paid, trial_status, trial_ends_at, trial_credits_used, trial_credits_granted, created_at')
      .eq('id', user.id)
      .single()

    if (profileErr && profileErr.code !== 'PGRST116') {
      console.error('[cinematic] credit fetch failed:', profileErr.message)
    }
    // KINEO-CREDITO-PRESO-2026-09-03 — `let` porque o estorno ao vivo do
    // crédito preso (mais abaixo) pode aumentar este número ANTES da recusa.
    // Nenhum outro caminho reatribui.
    let balance = profile?.video_credits ?? 0

    // KINEO-REBASE-2026-07-10 — UNIVERSAL ENGINE GATES. The old plan ladder
    // (Seedance=Creator+, Kling/Veo/Hollywood=Studio) is retired: ANY paying
    // user with an active plan, or a previous buyer with remaining purchased
    // credits, can use any engine as long as the balance covers the full cost.
    const planVal = (profile?.plan ?? 'free') as string
    const PAID_PLANS = new Set([
      'starter', 'starter_trial', 'basic', 'basic_trial',
      'pro', 'pro_trial', 'creator', 'creator_trial', 'studio', 'studio_trial',
    ])
    const isPaidUser = profile?.has_paid === true || PAID_PLANS.has(planVal)
    // KINEO-FOLHA-PAGANTE-0311 [TRAVA 8.2 — fundador 03/11: "arrumar todos os defeitos conhecidos, universalizar"] — a folha de personagem (a imagem de referência
    // KINEO-FOLHA-PAGANTE-0311 — que gera cada still: o rosto travado) era só de conta interna e do filme grátis de 15 s (PERSONAGEM_PUBLIC=false). O PAGANTE do motor
    // KINEO-FOLHA-PAGANTE-0311 — clássico ficava sem: gapozweb (Rick, anual, 03/11, Seedance 60→90 s, nota 4,5, 3ª vez) teve ~7 Rolands diferentes com o nome e a aparência
    // KINEO-FOLHA-PAGANTE-0311 — no pedido. Agora conta paga ganha a folha nas mesmas regras de sempre (motor seedance/kling/veo, âncora ligada, sem Estrela, sem [faceless]).
    if (isPaidUser && !qualidadeFilme.gerarFolha && decidirPersonagem({ interna: true, pedido: ['personagem'], engine: body.engine, anchorEnabled: CINEMATIC_ANCHOR_ENABLED, estrelaAtiva, tagFaceless: tagFacelessPresente }).ativo) qualidadeFilme.gerarFolha = true // KINEO-FOLHA-PAGANTE-0311
    // KINEO-REVERSE-TRIAL-P1-2026-08-06 — reverse trial ativo = direitos do
    // CREATOR (Seedance liberado abaixo), mas NUNCA os motores Studio: o gate
    // Kling/Veo/Hollywood continua exigindo conta PAGA de verdade — trialActive
    // não o satisfaz de propósito. Expiração passiva: isTrialActive() já nega
    // trial vencido no relógio OU no cap de 40 (ADENDO A1 de 06/08; este
    // comentário dizia 60 e ficou para trás quando o teto baixou — número em
    // comentário envelhece, por isso o valor vivo é TRIAL_CREDIT_CAP). Flag OFF
    // ⇒ trialActive é sempre false e nada aqui muda.
    const trialActive = isTrialActive(profile)
    // KINEO-TRIAL-PAYWALL-2026-08-06 (fase 2, item 3) — a fase do trial vai
    // junto da recusa para o cliente escolher a copy certa. O SERVIDOR não
    // escreve preço: `lib/pricing.priceLabel` é USD fixo e esta rota atende
    // BRL e INR, então um preço nascido aqui seria a moeda errada para uma
    // parte real da base. Quem imprime o número é o cliente, que já resolve a
    // moeda em /api/geo.
    const trialUi = trialUiState(profile)
    // `creditsGranted > 0` NAO e zelo: sem ele, um perfil com
    // trial_status='active' e trial_ends_at NULL/ilegivel cai em 'ending' (o
    // trialClockExpired trata data ilegivel como vencida, de proposito) e a
    // copy contextual diria "o motor de AI era do seu trial" a alguem que nunca
    // teve trial funcional. So fala de PERDA quem comprovadamente RECEBEU.
    const trialEnded =
      (trialUi.phase === 'downgraded' || trialUi.phase === 'ending') && trialUi.creditsGranted > 0
    // ═══ KINEO-S25-ABRE-2026-10-06 — SEEDANCE 2.5 SÓ PARA QUEM PAGA (aposta A do fundador, 06/10) ═══════════════
    // O 2.5 é motor PAGO EXTRA: página e seletor são públicos (S25_PUBLIC, a isca), mas usar exige plano pago — [KINEO-S25-ABRE-2026-10-06]
    // isPayingPlan via lib/s25Access.ts. O trial de cadastro (o TRIAL_UNLOCKS_PREMIUM abaixo NÃO vale para ele), o [KINEO-S25-ABRE-2026-10-06]
    // *_trial de cortesia e o pacote avulso ficam de fora. Fica ANTES do gate dos motores premium, do custo, do claim e de [KINEO-S25-ABRE-2026-10-06]
    // qualquer débito: recusar aqui custa zero. Mesmo formato das recusas de portão (402 + upsell 'studio', que o [KINEO-S25-ABRE-2026-10-06]
    // /studio/create já abre como caixa de planos) e evento de SERVIDOR com o motivo. Os outros motores não passam por aqui. [KINEO-S25-ABRE-2026-10-06]
    // Com S25_PUBLIC=false vale o portão antigo do canário (mais abaixo, 's25_internal_only'). [KINEO-S25-ABRE-2026-10-06]
    if (wantsS25 && S25_PUBLIC) { // KINEO-S25-ABRE-2026-10-06
      // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09 — parceiro ativo (cortesia ativa + afiliado ativo, lib/partnerAccess.ts) usa o 2.5 com o
      // crédito da cortesia; o débito e o preço abaixo são os de sempre. Só lê para plano de cortesia; falha = não é parceiro [KINEO-PARCEIRO-ABRE-TUDO-2026-10-09]
      // (a recusa de baixo continua idêntica para quem não é). [KINEO-PARCEIRO-ABRE-TUDO-2026-10-09]
      const parceiroS25 = await isActivePartner(user.id, planVal) // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09
      const acessoS25 = s25AccessFor({ email: user.email, plan: planVal, partner: parceiroS25 }) // KINEO-S25-ABRE-2026-10-06 · KINEO-PARCEIRO-ABRE-TUDO-2026-10-09
      if (!acessoS25.allowed) { // KINEO-S25-ABRE-2026-10-06
        await writeServerEvent({ name: S25_PAID_ONLY_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: 's25', reason: acessoS25.reason, plan: planVal, has_paid: profile?.has_paid === true, trial_active: trialActive, balance, dry_run: body.dry_run === true, charged: false, version: 's25_abre_20261006' } }) // KINEO-S25-ABRE-2026-10-06
        return NextResponse.json({ error: S25_PAID_ONLY_MESSAGE, upsell: 'studio', reason: S25_PAID_ONLY_REASON, engine: 's25', upgradeHref: s25UpgradeHref('server'), balance, retryable: false, charged: false, refunded: false }, { status: 402 }) // KINEO-S25-ABRE-2026-10-06
      } // KINEO-S25-ABRE-2026-10-06
    } // KINEO-S25-ABRE-2026-10-06

    // ═══ KINEO-TETO-2026-08-20 — O TRIAL PASSA A MOSTRAR O TETO ═══════════
    // Inversão do modelo, decidida com o fundador depois do estudo dos cinco
    // concorrentes. O padrão vencedor da categoria (OpusClip) NÃO raciona o
    // produto: entrega o vídeo pronto e cobra pela POSSE dele — o clipe grátis
    // deixa de ser exportável em 3 dias. Quem paga, paga para não perder uma
    // coisa que já é sua; é aversão à perda, não expectativa de ganho.
    //
    // O QUE ESTÁVAMOS FAZENDO ERA O CONTRÁRIO, e contra nós mesmos: o trial só
    // abria o Kineo 1 e o Seedance, ou seja, a pessoa julgava a Kineo pelo
    // PISO do catálogo e concluía que somos medianos. Só que o nosso
    // diferencial mora no TETO — Kling 3 com voz nativa e lip sync é
    // exatamente o que nenhum desses concorrentes tem (eles cortam vídeo
    // alheio; nós fazemos filme do zero).
    //
    // Agora o trial abre TUDO. O que segura a conversão não é mais o bloqueio
    // do motor, é a MARCA D'ÁGUA + o download limpo (ver app/api/compose:
    // `watermark`). A pessoa faz o filme cinematográfico dela, assiste, se
    // encanta — e o botão de baixar pede o plano.
    //
    // O custo disso é real e foi aceito de olhos abertos: um Kling 3 custa
    // ~$11,85 de fornecedor e o trial de 80 créditos NÃO alcança os 150 dele
    // (por isso o gate de crédito abaixo continua sendo o freio de verdade).
    // Quem alcança é o H3 (45cr) e o Veo (90cr) — os dois já são teto o
    // suficiente para vender, e cabem no orçamento do trial.
    //
    // Marca d'água ligada para trial: KINEO-TETO no compose. Se um dia isso
    // for revertido, REVERTER OS DOIS JUNTOS — liberar motor caro sem marca
    // d'água é dar o produto inteiro de graça.
    const TRIAL_UNLOCKS_PREMIUM = true
    if ((wantsKling || wantsVeo || hollywoodPath) && !isPaidUser && !(TRIAL_UNLOCKS_PREMIUM && trialActive)) {
      return NextResponse.json(
        {
          error: trialActive
            ? 'Kling, Veo and Hollywood are Studio engines — not included in your trial. Upgrade to unlock them.'
            : 'Premium engines (Kling, Veo, Hollywood) are available on every paid plan. Upgrade to use them.',
          // KINEO-TRIAL-PAYWALL-2026-08-06 — DEFEITO CORRIGIDO: este gate é o
          // dos motores Studio e mandava `upsell: 'creator'`, que no cliente
          // abre a headline "Unlock AI-generated videos 🤖" — a resposta errada
          // para quem JÁ tinha AI liberado e pediu Kling/Veo/Hollywood. O
          // cliente já tinha a headline certa ('studio') e ela nunca era
          // alcançada por esta rota. Copy e payload agora dizem a mesma coisa.
          upsell: 'studio',
          reason: trialActive ? 'trial_studio_engine' : 'plan_studio_engine',
          balance,
        },
        { status: 402 },
      )
    }

    // KINEO-PLANOS-9-19-29-2026-09-08 — motores caros só do Studio para conta
    // nova (lib/enginePlanGate.ts). Starter/Creator = Kineo 1 + Seedance; é o
    // que fecha a margem dos planos de $9/$19. Conta criada antes de
    // ENGINE_GATE_SINCE não perde nada (grandfather). Roda ANTES de qualquer
    // reserva de crédito: recusar aqui custa zero.
    const gateEngineKey = wantsS25 ? 's25' : wantsOmni ? 'omni' : wantsH3 ? 'h3' : wantsH3Max ? 'h3max' : wantsHollywood ? 'hollywood' : wantsKling ? 'kling' : wantsVeo ? 'veo' : 'seedance' // KINEO-H3MAX-2026-10-13
    const engineGate = decideEngineGate({
      engine: gateEngineKey,
      plan: planVal,
      profileCreatedAt: (profile as { created_at?: string | null } | null)?.created_at ?? null,
    })
    if (!engineGate.allowed) {
      console.log(`[cinematic] studio-engine gate: user=${user.id.slice(0, 8)} engine=${gateEngineKey} plan=${planVal}`)
      return NextResponse.json(
        {
          error: engineGateMessage(gateEngineKey),
          upsell: 'studio',
          reason: 'studio_engine_plan_gate',
          requiredTier: 'pro',
          engine: gateEngineKey,
          balance,
        },
        { status: 402 },
      )
    }
    // KINEO-SORA-REMOVED-2026-07-06 — Sora is pulled from the menu until its fal
    // endpoint cost is confirmed (margin guard). Reject any direct/stale call.
    // KINEO-S25-GATE-2026-09-01 — o 2.5 so abre ao publico com os 4 carimbos
    // (dry-run PASS, canario validado, selo conferido, preco batido pelo
    // fundador — 250cr e etiqueta provisoria). Ate la: so contas internas.
    if (wantsS25 && !S25_PUBLIC && !isInternalEmail(user.email)) {
      return NextResponse.json(
        { error: 'Seedance 2.5 is coming soon. Pick another engine for now.', reason: 's25_internal_only' },
        { status: 400 },
      )
    }
    if (wantsSora) {
      return NextResponse.json(
        { error: 'Sora is temporarily unavailable. Use Kling or AI Generated.', balance },
        { status: 400 },
      )
    }

    // Push #402 — per-engine cost. KINEO-PRICING-V3B-2026-07-10: Hollywood 150,
    // Kling 50, Veo 90, Sora 100 (blocked), Seedance 20 — valores de REFERÊNCIA
    // para 60s. A cobrança real escala com a duração (abaixo).
    // Paid Kling4 fixes the offered duration before quote/reservation/claim. A short own-script must never
    // descend later to the legacy 35-second option after its 60-second promotion budget was reserved.
    if (paidKling4) {
      if (!isKling4PaidFilmSeconds(duration)) return NextResponse.json({ error: 'Choose 15, 30 or 60 seconds for Kling 4.0.', reason: 'kling4_paid_duration_not_offered', charged: false }, { status: 422 })
      if (verbatim && parsedScript.narration) {
        const paidFit = narrationFitAt(parsedScript.narration, duration, narrationRate)
        if (!paidFit.ok) return NextResponse.json({ error: `This script does not fill the selected ${duration}-second Kling 4.0 film. Choose a shorter offered duration or add about ${paidFit.missingWords} words.`,
          reason: 'kling4_paid_script_duration_mismatch', requested_seconds: duration, missing_words: paidFit.missingWords,
          offered_seconds: [15, 30, 60], charged: false }, { status: 422 })
      }
    }
    const baseCost = wantsS25 ? S25_CREDIT_COST : wantsH3 ? H3_CREDIT_COST : wantsH3Max ? H3MAX_CREDIT_COST : wantsHollywood ? HOLLYWOOD_CREDIT_COST : wantsKling ? KLING_CREDIT_COST : wantsVeo ? VEO_CREDIT_COST : wantsSora ? SORA_CREDIT_COST : SEEDANCE_CREDIT_COST // KINEO-H3MAX-2026-10-13
    // ═══ KINEO-DURACAO-2026-08-20 — O SERVIDOR COBRA O QUE A TELA MOSTROU ═══
    // O /studio calcula o "Estimated cost" com creditCostForDuration; se esta
    // linha usasse outro número, a pessoa veria 30 e seria debitada 20 (ou o
    // contrário) — cobrança-surpresa, a mesma classe de erro que passamos o dia
    // caçando. Uma função, dois lados.
    // O custo do fornecedor é linear nos segundos gerados: 35s ≈ 60% de um 60s,
    // 90s ≈ 150%. Sem esta escala, o tier de 90s (que o dado do TikTok mostra
    // render 4× mais views) viraria o mais barato por segundo e derreteria a
    // margem justamente no formato que todo mundo passaria a escolher.
    const costQuality: Quality = wantsS25
      ? 'cinematic_s25'
      : wantsH3
      ? 'cinematic_h3'
      : wantsH3Max // KINEO-H3MAX-2026-10-13
      ? 'cinematic_h3max' // KINEO-H3MAX-2026-10-13
      : wantsOmni
        ? 'cinematic_omni'
      : wantsHollywood
        ? 'cinematic_hollywood'
        : wantsKling
          ? 'cinematic_kling'
          : wantsVeo
            ? 'cinematic_veo'
            : 'cinematic_ai'
    // KINEO-HD1080-2412 [dono 24/12 "O dobro dos créditos"] — imagem em 1080p a pedido do assinante. Recusa aqui, antes do claim e do débito, o que não pode sair em 1080p.
    const hd1080Decisao = decidirHd1080_2412((body as { hd_1080?: unknown }).hd_1080,
      hd1080Aberto2412({ pagante: isPayingPlan(planVal), casa: contaDaCasaExata2511(user.email) }),
      { standard: costQuality === 'cinematic_ai' && !wantsSora && !desenhoInfantil.ativo, segundos: duration, formato: aspectRequested, narrador: vozPedida2511(body) === 'narrador', estrela: estrelaAtiva })
    if (!hd1080Decisao.ok) return NextResponse.json({ error: hd1080Decisao.erro, reason: hd1080Decisao.motivo, retryable: false, charged: false, refunded: false }, { status: 422 })
    const hd1080SobretaxaDe = (segundos: number): number => sobretaxaHd1080_2412(creditCostForDuration(costQuality, true, segundos), segundos, hd1080Decisao.ligado)
    let cost = creditCostForDuration(costQuality, true, duration) + estrelaSobretaxaDe(duration) // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-ESTRELA-DO-FILME-2026-09-29: + a sobretaxa da estrela (0 sem estrela), ANTES do claim e do débito
    cost += hd1080SobretaxaDe(duration) // KINEO-HD1080-2412
    let paidKling4Promo: Awaited<ReturnType<typeof reserveKling4Promo>> | null = null
    let paidKling4Admin: SupabaseClient | null = null
    const duracaoCobrada = duration // V2-PRECO-DA-DURACAO-ENTREGUE-2026-09-23: a duração que o `cost` precifica
    void baseCost // mantido para leitura: é o valor de referência a 60s
    // KINEO-ESTRELA-DO-FILME-2026-09-29 — o pedido aceito, com a sobretaxa já dentro do `cost` (contagens; nunca caminho ou URL).
    if (estrelaDecisao.ok && estrelaDecisao.ativa) void writeServerEvent({ name: 'estrela_requested', userId: user.id, path: '/api/generate-video-cinematic', metadata: { outcome: 'accepted', engine: estrelaDecisao.engine, seconds: duration, photos: estrelaDecisao.paths.length, surcharge_cr: estrelaSobretaxaDe(duration), cost, dry_run: body.dry_run === true, version: ESTRELA_VERSION } }) // KINEO-ESTRELA-DO-FILME-2026-09-29
    // ═══ KINEO-DURACOES-CURTAS-2026-09-29 [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] — roteiro longo pedido como filme curto ═══
    // [KINEO-DURACOES-CURTAS-2026-09-29] A guarda do Seedance 15 s (acima, byte a byte) nos outros motores com duração curta (Kling 2.5 e Veo 3.1 a 15 s; a estrada
    // [KINEO-DURACOES-CURTAS-2026-09-29] hollywood a 15/30 s): em verbatim o filme segue a fala, o preço fica selado na duração pedida. Fala estimada > alvo × 1,25 =
    // [KINEO-DURACOES-CURTAS-2026-09-29] recusa AQUI, antes do claim e do débito, com o custo real da duração sugerida (creditCostForDuration do MESMO motor).
    { // KINEO-DURACOES-CURTAS-2026-09-29
      const falaCurtaDoMotor = checarFalaCurtaDoMotor({ engine: typeof body.engine === 'string' ? body.engine : null, seconds: duration, verbatim, language: narrationLanguage.language, narration: parsedScript.narration }) // KINEO-DURACOES-CURTAS-2026-09-29
      if (!falaCurtaDoMotor.ok) { // KINEO-DURACOES-CURTAS-2026-09-29
        await writeServerEvent({ name: 'short_film_script_too_long_refused', userId: user.id, path: '/api/generate-video-cinematic', metadata: { engine: typeof body.engine === 'string' ? body.engine : null, requested_seconds: duration, est_speech_seconds: Math.round(falaCurtaDoMotor.estSeconds), limit_seconds: falaCurtaDoMotor.limitSeconds, suggested_seconds: falaCurtaDoMotor.sugestao, words_per_second: falaCurtaDoMotor.wordsPerSecond, charged: false, version: 'duracoes_curtas_20260929' } }) // KINEO-DURACOES-CURTAS-2026-09-29
        return NextResponse.json({ error: scriptTooLongForShortFilmMessageDoMotor(falaCurtaDoMotor, duration, creditCostForDuration(costQuality, true, falaCurtaDoMotor.sugestao)), reason: falaCurtaDoMotor.recusa, requested_seconds: duration, est_speech_seconds: Math.round(falaCurtaDoMotor.estSeconds), suggested_seconds: falaCurtaDoMotor.sugestao, retryable: false, charged: false, refunded: false }, { status: 422 }) // KINEO-DURACOES-CURTAS-2026-09-29
      } // KINEO-DURACOES-CURTAS-2026-09-29
    } // KINEO-DURACOES-CURTAS-2026-09-29

    if (paidKling4) {
      if (!isKling4PaidFilmSeconds(duration) || !kling4PaidBudget(duration).marginFloorMet) {
        return NextResponse.json({ error: 'Kling 4.0 films are available at 15, 30 or 60 seconds.', reason: 'kling4_paid_duration_not_offered', charged: false }, { status: 422 })
      }
      // Identity edit is separately priced and cannot silently spend the promotion's bounded fal budget.
      if (estrelaAtiva) return NextResponse.json({ error: 'Use the regular character workflow for reference-face films.', reason: 'kling4_reference_workflow_unavailable', charged: false }, { status: 422 })
      if (aspectRequested !== '9:16') return NextResponse.json({ error: 'Kling 4.0 currently produces vertical 9:16 films.', reason: 'kling4_paid_portrait_only', charged: false }, { status: 422 })
      const paidUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const paidKey = process.env.SUPABASE_SERVICE_ROLE_KEY
      if (!paidUrl || !paidKey) return NextResponse.json({ error: 'Film safety is temporarily unavailable.', charged: false }, { status: 503 })
      paidKling4Admin = createAdminClient(paidUrl, paidKey, { auth: { persistSession: false, autoRefreshToken: false } })
      if (!body.dry_run) paidKling4Promo = await reserveKling4Promo(paidKling4Admin, { userId: user.id, jobId: generationId,
        kind: 'film', seconds: duration, falExtrasMilliUsd: kling4PaidFalExtrasMilliUsd(duration) })
      if ((body as unknown as Record<string, unknown>).kling4_expect_promo === true && !paidKling4Promo?.isFree) {
        return NextResponse.json({ error: 'The free Kling 4.0 allowance is unavailable. Review the credit price before generating.', reason: paidKling4Promo?.reason ?? 'promo_unavailable', charged: false, credits_required: kling4PaidCredits(duration) }, { status: 409 })
      }
      cost = paidKling4Promo?.isFree ? 0 : kling4PaidCredits(duration)
    }

    // ═══ KINEO-SAIDA-REGIAO-2026-10-07 (a) [TRAVA 8.2 — "vai pra tudo" do fundador 07/10] — ADMISSÃO DO FILME GRÁTIS DE REGIÃO ═══
    // [KINEO-SAIDA-REGIAO-2026-10-07] UM Seedance 1.5 de 15 s por conta 'region_paid_only' (lib/freeFilmPolicy.ts, interruptor REGION_FREE_FILM_LIVE):
    // [KINEO-SAIDA-REGIAO-2026-10-07] só costQuality 'cinematic_ai', só 15 s, só conta elegível (região, sem pagar, plano grátis) e só se ela NUNCA
    // [KINEO-SAIDA-REGIAO-2026-10-07] teve vídeo não-falho — sem janela, não é a cota semanal do bloco abaixo. Contagem que falha = não admite. O
    // [KINEO-SAIDA-REGIAO-2026-10-07] débito é o de sempre (os créditos que o cadastro deu) e a trava de pedidos simultâneos reconfere depois do
    // [KINEO-SAIDA-REGIAO-2026-10-07] claim (mais abaixo). Motores Studio continuam pagos (gate acima). Desligado: false, sem consulta ao banco.
    // [KINEO-SAIDA-REGIAO-2026-10-07] Toda linha desta entrega na rota leva a marca; tiradas as marcadas, a rota volta à base byte a byte.
    // KINEO-DECISOES-PRECO-3110 [TRAVA 8.2 — vai do fundador 31/10 "1 sim, 2 não, 3 sim, 4 sim"] — com o filme de região DESLIGADO para conta nova, quem JÁ ganhou (evento region_free_film_granted até o corte) usa o seu. Leitura que falha = null = não admite.
    const regionGrantOnRecord3110: boolean | null = !isPaidUser && !trialActive && regionFreeFilmNeedsGrantRead(profile) ? await readRegionFreeFilmGrantOnRecord(user.id) : false // KINEO-DECISOES-PRECO-3110
    const regionFreeFilmAdmitted: boolean = (REGION_FREE_FILM_LIVE || regionGrantOnRecord3110 === true) && !isPaidUser && !trialActive && costQuality === REGION_FREE_FILM_QUALITY && duration === REGION_FREE_FILM_SECONDS // KINEO-SAIDA-REGIAO-2026-10-07
      ? await (async (): Promise<boolean> => { // KINEO-SAIDA-REGIAO-2026-10-07
        const elegivelRegiao = regionFreeFilmEligibilityFor(profile, regionGrantOnRecord3110) // KINEO-SAIDA-REGIAO-2026-10-07 · KINEO-DECISOES-PRECO-3110: com REGION_FREE_FILM_LIVE é a régua de sempre
        let filmesAntes: number | null = null // KINEO-SAIDA-REGIAO-2026-10-07
        if (elegivelRegiao === 'eligible') { // KINEO-SAIDA-REGIAO-2026-10-07
          const { count: nFilmes, error: filmesErr } = await supabase // KINEO-SAIDA-REGIAO-2026-10-07
            .from('videos') // KINEO-SAIDA-REGIAO-2026-10-07
            .select('id', { count: 'exact', head: true }) // KINEO-SAIDA-REGIAO-2026-10-07
            .eq('user_id', user.id) // KINEO-SAIDA-REGIAO-2026-10-07
            .neq('status', 'failed') // KINEO-SAIDA-REGIAO-2026-10-07
          filmesAntes = filmesErr || typeof nFilmes !== 'number' ? null : nFilmes // KINEO-SAIDA-REGIAO-2026-10-07
        } // KINEO-SAIDA-REGIAO-2026-10-07
        return regionFreeFilmAdmissible({ quality: costQuality, durationSeconds: duration, eligibility: elegivelRegiao, priorFilms: filmesAntes }) // KINEO-SAIDA-REGIAO-2026-10-07
      })() // KINEO-SAIDA-REGIAO-2026-10-07
      : false // KINEO-SAIDA-REGIAO-2026-10-07
    // ═══ KINEO-E4-SAIDA-B-2026-09-29 [TRAVA 8.2 — "vai E4" do fundador] — ADMISSÃO DA COTA SEMANAL NOVA ═══
    // 1 Seedance 1.5 de 15 s por semana para conta grátis de país da lista (lib/freeWeeklyFilm.ts). ESTREITA de
    // propósito: só costQuality 'cinematic_ai', só 15 s, só conta elegível (nunca 'region_paid_only', país do PEDIDO na
    // lista) e só se ela não tiver filme Seedance não-falho nos últimos 7 dias — contagem que falha = não admite. O
    // débito é o de sempre (os 7 cr que a recarga semanal do /api/credits deu); motores Studio seguem pagos (gate acima).
    let freeWeeklyAdmitted = false
    if (!isPaidUser && !trialActive && costQuality === FREE_WEEKLY_FILM_QUALITY && duration === FREE_WEEKLY_FILM_SECONDS) {
      const semanal = freeWeeklyFilmEligibility(profile, paisDoRequest(req.headers))
      let recentes: number | null = null
      if (semanal === 'eligible') {
        const { count: nRecentes, error: recentesErr } = await supabase
          .from('videos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('quality_mode', FREE_WEEKLY_FILM_QUALITY)
          .neq('status', 'failed')
          .gte('created_at', new Date(Date.now() - FREE_WEEKLY_FILM_WINDOW_MS).toISOString())
        recentes = recentesErr || typeof nRecentes !== 'number' ? null : nRecentes
        // KINEO-E4-CONSERTO-2026-09-29 (achado 4) — o país FICA: o da 1ª recarga/admissão (metadata.country) tem de ser o
        // do pedido. `events` é só do service role; sem ele (ou leitura falhou) a contagem vira null = não admite.
        const admUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
        const admKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        const primeiraVez = admUrl && admKey
          ? await createAdminClient(admUrl, admKey, { auth: { persistSession: false } }).from('events').select('metadata').eq('user_id', user.id).in('name', [...FREE_WEEKLY_FILM_COUNTRY_EVENTS]).order('created_at', { ascending: true }).limit(1)
          : { data: null, error: { message: 'service role missing' } }
        const primeiraMeta = Array.isArray(primeiraVez.data) && primeiraVez.data.length > 0 ? (primeiraVez.data[0] as { metadata?: Record<string, unknown> | null }).metadata ?? null : null
        if (!freeWeeklyCountryMatches({ firstRead: !primeiraVez.error, firstCountry: primeiraMeta && typeof primeiraMeta.country === 'string' ? primeiraMeta.country : null, country: paisDoRequest(req.headers) })) recentes = null
      }
      freeWeeklyAdmitted = freeWeeklyFilmAdmissible({ quality: costQuality, durationSeconds: duration, eligibility: semanal, recentSeedanceFilms: recentes })
      if (freeWeeklyAdmitted) {
        await writeServerEvent({ name: FREE_WEEKLY_FILM_ADMITTED_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { seconds: duration, cost, balance, country: paisDoRequest(req.headers) } })
      }
    }

    // PUSH #20 — every premium AI engine is paid-only. The acquisition offer is
    // Fast (3 watermarked videos / 24h), never a hidden premium trial.
    // KINEO-REVERSE-TRIAL-P1-2026-08-06 — exceção EXPLÍCITA e flag-gated: o
    // reverse trial (Creator por 3/7 dias, cap 40 no backend) libera o Seedance.
    // KINEO-KIDS-VENDA-2010 [TRAVA 8.2 — vai do fundador 20/10 "três sim"] — `kids_order` no corpo: o despacho do cron do AI Kids Cartoon
    // KINEO-KIDS-VENDA-2010 — Stories (lib/kidsVenda/cron.ts) para um pedido ATIVO desta pessoa com run PENDENTE presa a ESTE generationId (gravada antes
    // KINEO-KIDS-VENDA-2010 — do POST). Só a amostra grátis precisa disto (conta sem plano); o crédito do filme foi financiado pelo cron logo antes e o saldo
    // KINEO-KIDS-VENDA-2010 — abaixo segue cobrando como sempre. Sem o campo, ou com qualquer coisa fora do lugar: false = a rota de antes, byte a byte.
    const kidsPedidoAdmitido = await kidsOrderAdmits({ raw: (body as { kids_order?: unknown }).kids_order, userId: user.id, generationId, engine: body.engine, duration }) // KINEO-KIDS-VENDA-2010
    if (kidsPedidoAdmitido) await writeServerEvent({ name: 'kids_order_admitted', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { order_id: String((body as { kids_order?: unknown }).kids_order), seconds: duration, cost, balance } }) // KINEO-KIDS-VENDA-2010
    if (!kidsPedidoAdmitido) { // KINEO-KIDS-VENDA-2010 — o pedido infantil admitido pula o gate de plano (o saldo abaixo segue cobrando). Só linhas ACRESCENTADAS: os gates de dentro são os da base.
    if (!regionFreeFilmAdmitted) { // KINEO-SAIDA-REGIAO-2026-10-07 — o filme grátis de região admitido pula o gate de plano (o saldo abaixo segue cobrando). Só linhas ACRESCENTADAS: o gate de dentro é o da base.
    if (!isPaidUser && !trialActive) {
      // KINEO-E4-SAIDA-B-2026-09-29 — a cota semanal nova é a única outra exceção: o admitido pula a recusa. (Só linhas
      // ACRESCENTADAS nesta rota — a linha do gate acima é a da base; scripts/test-seedance-15s-3x6 confere.)
      if (!freeWeeklyAdmitted) {
      // [KINEO-SAIDA-REGIAO-2026-10-07] Com o filme grátis de região ligado, a conta da região que NÃO foi admitida (já usou o filme, outro motor
      // [KINEO-SAIDA-REGIAO-2026-10-07] ou outra duração) ouve a recusa nova — a de baixo diria "não disponível no seu país", que deixou de ser verdade.
      if ((REGION_FREE_FILM_LIVE || regionGrantOnRecord3110 === true) && profile?.trial_status === REGION_PAID_ONLY_TRIAL_STATUS) return NextResponse.json({ error: REGION_FREE_FILM_REFUSAL, upsell: 'creator', reason: 'plan_ai_engine', region: REGION_PAID_ONLY_TRIAL_STATUS, balance }, { status: 402 }) // KINEO-SAIDA-REGIAO-2026-10-07
      // KINEO-E4-SAIDA-B-2026-09-29 — conta que nasceu fora do filme grátis ouve a verdade, não "upgrade" seco.
      if (profile?.trial_status === REGION_PAID_ONLY_TRIAL_STATUS) {
        return NextResponse.json(
          { error: REGION_PAID_ONLY_REFUSAL, upsell: 'creator', reason: 'plan_ai_engine', region: REGION_PAID_ONLY_TRIAL_STATUS, balance },
          { status: 402 },
        )
      }
      // KINEO-TRIAL-A-PEDIDO-0411 [TRAVA 8.2 — fundador 04/11: "2a"] — lado "a pedido" do teste: o filme grátis existe e está a 1 clique; nada foi cobrado.
      if (profile?.trial_status === TRIAL_PEDIDO_STATUS) return NextResponse.json({ error: TRIAL_PEDIDO_REFUSAL, upsell: 'creator', reason: 'trial_on_request', balance }, { status: 402 })
      return NextResponse.json(
        {
          // KINEO-TRIAL-PAYWALL-2026-08-06 (fase 2, item 3) — PAYWALL
          // CONTEXTUAL. Para quem NUNCA teve trial a frase segue idêntica. Para
          // quem acabou de sair de um, "AI Generated videos are on the paid
          // plans" é informação que ele já tem e não explica por que a tela que
          // funcionava ontem parou: a recusa precisa nomear a PERDA, que é o
          // único motivo pelo qual ele está aqui.
          error: trialEnded
            ? 'The AI engine was part of your trial. Reactivate it to keep making AI videos.'
            : 'AI Generated videos are on the paid plans. Upgrade to use the AI engine.',
          upsell: 'creator',
          reason: trialEnded ? 'trial_ended' : 'plan_ai_engine',
          // Créditos que a pessoa REALMENTE recebeu e gastou no trial — o
          // cliente usa para "you made N videos with your trial credits" em vez
          // de um argumento genérico de plano. Só sai quando houve trial.
          trialCreditsGranted: trialEnded ? trialUi.creditsGranted : undefined,
          trialCreditsUsed: trialEnded ? trialUi.creditsUsedForDisplay : undefined,
          balance,
        },
        { status: 402 },
      )
      } // KINEO-E4-SAIDA-B-2026-09-29 — fim do `if (!freeWeeklyAdmitted)`
    }
    } // KINEO-SAIDA-REGIAO-2026-10-07 — fim do `if (!regionFreeFilmAdmitted)`
    } // KINEO-KIDS-VENDA-2010 — fim do `if (!kidsPedidoAdmitido)`

    // ═══ KINEO-TRIAL-STALL-2026-08-14 (fase 2, item 3) ═══════════════════════
    // ESTE ERA O ÚNICO DOS QUATRO 402 DESTA ROTA SEM TRATAMENTO CONTEXTUAL E
    // SEM UMA LINHA DE TELEMETRIA — e é o que pega a coorte MAIS ENGAJADA.
    //
    // O QUE A MEDIÇÃO DE HOJE DIZ (produção, coorte fechada de 45 trials
    // resolvidos, não estimativa): 12 pessoas queimaram os 40 créditos até o
    // fim e ZERO comprou. Elas não desistiram do produto — elas chegaram ao
    // fundo dele. E o que a tela dizia para as 12, na hora exata em que
    // pediram mais um vídeo, era `This needs 20 credits. You have 0.`: um
    // extrato bancário, sem uma oferta, sem um preço, sem um link.
    //
    // Os três 402 ACIMA deste (motores Studio, plano sem IA, trial vencido)
    // receberam `reason`, `upsell` e copy que nomeia a perda em
    // KINEO-TRIAL-PAYWALL-2026-08-06. Este ficou de fora, e o cliente, sem
    // `reason`, cai no default `'credits'`, cuja headline é
    // "You're out of credits 🎉" — literalmente falsa para quem tem 18.
    //
    // ⚠️ POR QUE `trialActive && !isPaidUser` E NÃO SÓ `trialActive`: um
    // assinante NUNCA pode ler "add a plan". `isTrialActive()` deve ser false
    // para quem converteu, mas a copy de venda não é lugar para depender de
    // uma segunda função estar certa — a guarda é local e barata.
    //
    // ⚠️ `creditsGranted > 0` PELO MESMO MOTIVO DO GATE ACIMA: só fala de
    // PERDA quem comprovadamente RECEBEU. Perfil com trial ativo e concessão
    // ilegível cai na frase genérica, que continua verdadeira.
    //
    // NENHUM PREÇO NESTA STRING, de propósito: o preço vive nas linhas de
    // plano do modal, derivadas de lib/checkoutPricing por moeda e região.
    // Escrever dólar aqui seria a segunda fonte de preço que a ordem do
    // fundador proíbe.
    // ═══ KINEO-CREDITO-PRESO-2026-09-03 — o estorno vem ANTES da recusa ══════
    // Só roda quando o saldo não paga E o crédito preso é EXATAMENTE o que
    // fecha a conta (mesma condição `heldExplainsGap` de sempre). Fora disso
    // não há consulta nova nenhuma: quem tem saldo não paga nada por isto.
    let hold: UnsettledHold = EMPTY_HOLD
    let liveRelease: LiveHoldRelease = NO_LIVE_RELEASE
    // PEDIDO-FECHADO-2412 — o crédito DESTE pedido está voltando agora: o saldo lido é o de antes da volta. Espera, em vez de abrir os planos.
    if (balance < cost && pedido2412?.status === 'pending' && pedidoAindaVivo(pedido2412.startedAt, Date.now()) && !(await geracaoJaDebitada(user.id, generationId))) { // PEDIDO-FECHADO-2412 · KINEO-RECONEXAO-MESMO-FILME-2026-10-13
      const agora2412 = await lerPedido2412(user.id, generationId) // PEDIDO-FECHADO-2412
      if (agora2412?.status === 'released' && !fechadoPorSaldo(agora2412.resolutionReason)) return responderFechado2412(agora2412.resolutionReason) // PEDIDO-FECHADO-2412
      if (agora2412?.status === 'pending') return NextResponse.json({ error: 'This AI generation is still being settled.', pending: true, retry_after_ms: 2500 }, { status: 409 }) // PEDIDO-FECHADO-2412
    } // PEDIDO-FECHADO-2412
    const reconexaoDoMesmoFilme = balance < cost && await geracaoJaDebitada(user.id, generationId) // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    const saldoDaReconexao = balance // KINEO-RECONEXAO-MESMO-FILME-2026-10-13 — o saldo real volta logo depois dos dois portões
    if (reconexaoDoMesmoFilme) { balance = cost; console.info('[cinematic] reconexão da mesma geração já debitada — portão de saldo pulado') } // KINEO-RECONEXAO-MESMO-FILME-2026-10-13
    if (balance < cost) {
      hold = await creditsHeldByUnsettledRender(user.id)
      if (classifyHold({ hold, balance, cost }).explainsGap) {
        liveRelease = await releaseHeldCreditsNow(user.id)
        if (liveRelease.creditsReturned > 0) {
          const fresh = await rereadVideoCredits(user.id)
          // `fresh > balance` e não `fresh !== null`: uma leitura que DIMINUI o
          // saldo aqui só pode ser corrida com outro débito, e nesse caso o
          // valor antigo é o conservador. Crédito nunca sobe por engano.
          if (fresh !== null && fresh > balance) balance = fresh
        }
        await logHeldCreditRelease(user.id, {
          held: hold.held,
          needed: cost,
          balance_before: profile?.video_credits ?? 0,
          balance_after: balance,
          newest_hold_age_ms: hold.newestAgeMs,
          refunded: liveRelease.refunded,
          credits_returned: liveRelease.creditsReturned,
          unblocked: balance >= cost,
          error: liveRelease.error,
        })
      }
    }

    if (balance < cost) {
      const trialBuyer = trialActive && !isPaidUser && trialUi.creditsGranted > 0
      // DOIS estados, e a diferença NÃO é cosmética — eles pedem frases
      // opostas: quem tem 18 créditos não está "sem créditos", está com um
      // saldo que não compra nada do que veio comprar (o ENCALHE); quem tem 0
      // gastou o trial inteiro e é o sinal de intenção mais forte do funil.
      //
      // ⚠️ ONDE CADA UM REALMENTE ACONTECE (2ª passada — a 1ª versão deste
      // comentário vendia o `spent` como o caso principal desta rota, e é o
      // contrário): `isTrialActive()` já devolve false quando `trialCapReached`
      // (usado >= 40), então quem queimou o trial inteiro NÃO chega aqui com
      // `trialActive` true — ele cai no gate de plano logo acima, como
      // `trial_ended`, e na prática nem isso, porque o cliente barra o clique
      // antes (corrigido no MESMO commit, em openOutOfCreditsModal).
      // Nesta rota o caso VIVO é o `stalled`: saldo parcial, trial ainda de pé.
      // O `spent` fica como caminho de defesa para o resíduo real de saldo 0
      // com `usado < 40` (estorno de render falho devolve crédito e abate o
      // consumo — a coorte de 13/08 tem linhas assim).
      // ═══ KINEO-TRIAL-STALL-FALSO-2026-08-15 ═══════════════════════════════
      // ANTES de chamar qualquer coisa de "fim de trial", perguntar se o
      // buraco é explicado por um render que ainda não se resolveu. Só entra
      // quando o crédito preso REALMENTE fecha a conta (`balance + held >=
      // cost`): se mesmo com ele de volta não daria, a pessoa está sem saldo
      // de verdade e merece a frase antiga, não uma desculpa.
      //
      // Vale para TODO MUNDO, não só trial (`insufficient_credits` também
      // mentia — "This needs 20 credits. You have 19." é um extrato, não uma
      // explicação), mas a mentira cara era a do trial, que vinha com pedido
      // de dinheiro em cima.
      // `hold` já foi lido acima (e o estorno ao vivo já tentou). Reavaliar com
      // o saldo ATUAL: se o estorno devolveu parte e ainda não fecha, a frase
      // continua sendo a do crédito preso, com o número novo.
      const heldByUnsettled = hold.held
      const veredito = classifyHold({ hold, balance, cost })
      const heldExplainsGap = veredito.explainsGap
      // KINEO-CREDITO-PRESO-2026-09-03 — os dois casos que hoje leem a MESMA
      // frase e precisam de frases opostas. Mediana medida da idade do débito
      // que segura: 2 minutos (11 das 16 recusas abaixo de 5 min). Nessa faixa
      // o render não morreu — ele está no forno, e a pessoa está clicando de
      // novo porque a tela não disse isso. Dizer "seu crédito volta em uma
      // hora" para quem tem um filme cozinhando é a definição de produto
      // quebrado: ela abandona a aba, e aí o filme morre de verdade.
      const holdIsInFlight = veredito.inFlight
      const holdMinutes = veredito.minutes

      // ═══ sprint-v1v4 #27 — O SEGUNDO CAMINHO DA RECUSA DE SALDO ══════════
      //
      // MEDIDO EM PRODUCAO (60d, so externos, `compose_refused` com
      // reason='trial_credits_stalled'): 26 recusas em 15 pessoas. O saldo
      // delas ia de 9 a 62 creditos — NENHUMA estava zerada. E em 19 das 26
      // existia uma combinacao motor x duracao DESTE MESMO cardapio que o
      // saldo pagava naquele segundo (11 das 15 pessoas). A unica coisa que a
      // resposta dizia era "Add a plan".
      //
      // Ou seja: a pessoa voltou para fazer o 2o video, tinha credito no
      // bolso, e o produto mandou ela para a pagina de preco. E o 4o video e
      // o limiar onde a conversao medida salta de 0,9% para 11,8% — cobrar
      // antes de deixar ela chegar la e cobrar cedo demais.
      //
      // ⚠️ O QUE ESTE BLOCO **NAO** FAZ, e a razao de cada limite:
      //   · NAO toca no `error` de plano: a frase do Codex continua PRIMEIRA e
      //     byte a byte. A sugestao e ACRESCENTADA depois, nunca substitui.
      //   · NAO mexe em `upsell`, `reason`, `needed`, `balance` nem no modal.
      //     O caminho de compra sai daqui exatamente como entrou.
      //   · NAO fala de preco, plano, cupom, cota, trial nem "free". Diz dois
      //     numeros tecnicos (segundos e creditos), que e o lado meu da
      //     fronteira de lib/credits/engineCost.ts.
      //   · NAO inventa motor travado: `motoresDisponiveis` repete o MESMO
      //     gate de plano que roda ~80 linhas acima (TRIAL_UNLOCKS_PREMIUM).
      //     Nunca ofereco como saida algo que o cadeado do Codex tranca.
      //   · Se nada cabe (`nada_cabe`), a resposta sai IDENTICA a hoje. Sem
      //     saida real, inventar uma seria a mentira que a copy honesta
      //     proibe.
      //   · Nao entra no `credits_held_by_render`: ali o saldo VOLTA sozinho
      //     dentro da hora, e mandar a pessoa encolher o filme dela seria
      //     resolver com concessao um problema que se resolve com espera.
      //
      // A duracao usada e a MESMA lista de tres botoes do seletor
      // (DURATION_OPTIONS no GenerateClient: 35/60/90). Escrever aqui um
      // numero que o seletor nao oferece e exatamente o defeito que a #11
      // caçou — por isso a lista fica em constante nomeada, com o par citado.
      const DURACOES_DO_SELETOR = [35, 60, 90] as const
      const premiumLiberado = isPaidUser || (TRIAL_UNLOCKS_PREMIUM && trialActive)
      const MOTOR_PARA_QUALIDADE: Record<string, Quality> = {
        seedance: 'cinematic_ai',
        h3: 'cinematic_h3',
        h3max: 'cinematic_h3max', // KINEO-H3MAX-2026-10-13
        kling: 'cinematic_kling',
        veo: 'cinematic_veo',
        hollywood: 'cinematic_hollywood',
        omni: 'cinematic_omni',
        s25: 'cinematic_s25',
      }
      const NOME_PUBLICO_DO_MOTOR: Record<string, string> = {
        seedance: 'AI Generated',
        h3: 'MiniMax H3',
        h3max: 'MiniMax H3 Max', // KINEO-H3MAX-2026-10-13
        kling: 'Kling 2.5',
        veo: 'Veo 3.1',
        hollywood: 'Kling 3',
        omni: 'Omni',
        s25: 'Seedance 2.5',
      }
      const motorPedido = wantsS25 ? 's25'
        : wantsH3 ? 'h3'
        : wantsH3Max ? 'h3max' // KINEO-H3MAX-2026-10-13
        : wantsOmni ? 'omni'
        : wantsHollywood ? 'hollywood'
        : wantsKling ? 'kling'
        : wantsVeo ? 'veo'
        : 'seedance'
      // A MESMA funcao que COBRA, nunca uma tabela local (a licao do
      // "Generate · 20 credits" que debitava 30).
      const custoDe = (m: string, d: number): number =>
        creditCostForDuration(MOTOR_PARA_QUALIDADE[m] ?? 'cinematic_ai', true, d) + (estrelaAtiva ? estrelaSobretaxa(m, d) : 0) // KINEO-ESTRELA-DO-FILME-2026-09-29: o resgate por saldo precifica com a estrela
      // KINEO-SEEDANCE-15S-2026-09-29 (B10) — no Seedance, a recusa por saldo também oferece o 15 s (7 cr), mas só para
      // quem o interruptor SEEDANCE_15S_PUBLIC já mostra o botão (a casa, até o canário). Nos outros motores o 15 s não existe.
      const duracoesDoResgate: readonly number[] = motorPedido === 'seedance' && seedance15sVisible(user.email)
        ? supportedDurationsFor('seedance')
        : DURACOES_DO_SELETOR
      // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 — nos outros motores a recusa por saldo também
      // [KINEO-DURACOES-CURTAS-2026-09-29] oferece as durações curtas do motor (Kling 2.5/Veo 15 s; hollywood 15/30 s), para quem o interruptor DURACOES_CURTAS_PUBLIC mostra os botões.
      const duracoesDoResgateCurtas: readonly number[] | null = motorPedido !== 'seedance' && duracoesCurtasVisible(user.email) ? supportedDurationsFor(motorPedido) : null // KINEO-DURACOES-CURTAS-2026-09-29
      const resgateDoSaldo = heldExplainsGap
        ? ({ tipo: 'cabe' } as const)
        : planoDeResgate({
            motorAtual: motorPedido,
            duracaoAtual: duration,
            saldo: balance,
            duracoes: duracoesDoResgateCurtas ?? duracoesDoResgate, // KINEO-DURACOES-CURTAS-2026-09-29
            custoDe,
            motoresDisponiveis: premiumLiberado
              ? ['seedance', 'h3', ...(h3maxVisible(user.email) ? ['h3max'] : []), 'kling', 'veo', 'hollywood', 'omni'].filter((m) => engineOffered(m)) // KINEO-H3MAX-2026-10-13 · KINEO-MOTORES-SAEM-0511: o resgate do saldo só oferece motor da oferta
              : ['seedance'],
          })
      const fraseDoResgate =
        resgateDoSaldo.tipo === 'mesma_camera'
          // O desvio PREFERIDO: a camera que ela escolheu, filme mais curto.
          ? `A ${resgateDoSaldo.alvo.duracao}s version of the same film costs ${resgateDoSaldo.alvo.custo} credits — your balance covers that one right now.`
          : resgateDoSaldo.tipo === 'outra_camera'
            ? `${NOME_PUBLICO_DO_MOTOR[resgateDoSaldo.alvo.motor] ?? 'Another engine'} at ${resgateDoSaldo.alvo.duracao}s costs ${resgateDoSaldo.alvo.custo} credits — your balance covers that one right now.`
            : ''

      // ⚠️ KINEO-CREDITO-PRESO-2026-09-03 — O `reason` DE FIO NÃO MUDA, DE
      // PROPÓSITO. `app/(dashboard)/generate/GenerateClient.tsx` tem, desde o
      // sprint-v1v4 #33, uma SALA DE ESPERA dedicada a
      // `reason === 'credits_held_by_render'` — sem caixa de planos, com
      // rechecagem de saldo, exibindo o texto do servidor. Inventar um
      // `reason` novo aqui jogaria justamente o caso mais comum (filme no
      // forno) no painel vermelho genérico, que ainda diz "your credits have
      // been returned - you can retry safely". Seria uma regressão vestida de
      // melhoria. A distinção viaja em `holdState` (aditivo) e na telemetria.
      const stallReason = heldExplainsGap
        ? 'credits_held_by_render'
        : trialBuyer
          ? (balance > 0 ? 'trial_credits_stalled' : 'trial_credits_spent')
          : 'insufficient_credits'
      await logCinematicRefusal(stallReason, user.id, {
        needed: cost,
        balance,
        held_by_unsettled_render: heldByUnsettled,
        // KINEO-CREDITO-PRESO-2026-09-03 — sem estes três campos não dá para
        // saber, em SQL, se a recusa foi "filme no forno" ou "render morto",
        // que é a pergunta inteira desta jogada.
        hold_age_ms: hold.newestAgeMs,
        hold_in_flight: holdIsInFlight,
        live_release_credits: liveRelease.creditsReturned,
        engine: wantsS25 ? 's25' : wantsOmni ? 'omni' : wantsH3 ? 'h3' : wantsH3Max ? 'h3max' : wantsHollywood ? 'hollywood' : wantsKling ? 'kling' : wantsVeo ? 'veo' : 'seedance', // KINEO-H3MAX-2026-10-13
        trial_phase: trialUi.phase,
        trial_credits_granted: trialUi.creditsGranted,
        is_paid: isPaidUser,
        // sprint-v1v4 #27 — A METRICA DESTA RODADA. `nada_cabe` = o saldo
        // realmente nao paga nada do cardapio (a recusa saiu IDENTICA a de
        // hoje); qualquer outro valor = existia saida e a pessoa passou a ser
        // avisada. Campos NOVOS: `reason`, `used` e `balance` seguem
        // significando o mesmo de sempre, porque instrumento novo nao pode
        // inflar metrica antiga.
        rescue: resgateDoSaldo.tipo,
        rescue_engine: 'alvo' in resgateDoSaldo ? resgateDoSaldo.alvo.motor : null,
        rescue_seconds: 'alvo' in resgateDoSaldo ? resgateDoSaldo.alvo.duracao : null,
        rescue_cost: 'alvo' in resgateDoSaldo ? resgateDoSaldo.alvo.custo : null,
      })
      return NextResponse.json(
        {
          error:
            // KINEO-CREDITO-PRESO-2026-09-03 — a frase do filme que JÁ está
            // sendo feito. Nenhum preço, nenhum pedido de plano, nenhuma
            // promessa de prazo exato: só o fato, a idade real do render e a
            // única instrução que evita o segundo clique. "your film" e não
            // "your credits" de propósito — a pessoa veio fazer um filme, não
            // administrar saldo.
            holdIsInFlight
              ? inFlightMessage(holdMinutes, heldByUnsettled)
            : stallReason === 'credits_held_by_render'
              // NENHUMA PROMESSA DE PRAZO EXATO e NENHUM PREÇO. "within the
              // hour" é o que a varredura horária garante; dizer "5 minutos"
              // seria inventar. E a última frase é a que importa: a pessoa
              // precisa saber que o trial NÃO acabou.
              ? `A video you already started is still holding ${heldByUnsettled} credit${heldByUnsettled === 1 ? '' : 's'}. If it doesn't finish, they come back automatically within the hour — your trial is still running.`
              : stallReason === 'trial_credits_stalled'
                ? `Your trial has ${balance} credit${balance === 1 ? '' : 's'} left and an AI video needs ${cost}. Add a plan to keep the AI engine.${fraseDoResgate ? ` ${fraseDoResgate}` : ''}`
                : stallReason === 'trial_credits_spent'
                  ? `You've used all ${trialUi.creditsGranted} credits from your trial. Add a plan to keep making AI videos.`
                  : `This needs ${cost} credits. You have ${balance}.${fraseDoResgate ? ` ${fraseDoResgate}` : ''}`,
          needed: cost,
          balance,
          held: heldExplainsGap ? heldByUnsettled : undefined,
          // KINEO-CREDITO-PRESO-2026-09-03 — a UI pode mostrar progresso em vez
          // de erro quando isto vem preenchido. Campo aditivo: cliente antigo
          // ignora e continua exibindo `error`, que já está certo sozinho.
          // Campos ADITIVOS: cliente antigo ignora e continua certo, porque o
          // `error` já carrega a frase inteira. Servem para a sala de espera
          // poder, quando quiser, mostrar progresso em vez de contagem.
          holdState: heldExplainsGap ? (holdIsInFlight ? 'in_flight' : 'dead') : undefined,
          inFlight: holdIsInFlight ? { minutesAgo: holdMinutes, credits: heldByUnsettled } : undefined,
          retryAfterSeconds: holdIsInFlight ? 90 : undefined,
          reason: stallReason,
          // `upsell` só viaja para quem realmente precisa comprar um PLANO. Um
          // assinante sem saldo precisa de créditos, não de outro plano, e
          // mandar `upsell` abriria a headline errada para ele.
          // `heldExplainsGap` DERRUBA o upsell mesmo para quem é trialBuyer:
          // este 402 não é um momento de venda, é um aviso de estado. Sem
          // `upsell` o cliente não abre a caixa de planos (ver GenerateClient,
          // mesmo marcador) — que é o ponto inteiro desta correção.
          upsell: trialBuyer && !heldExplainsGap ? 'creator' : undefined,
          trialCreditsGranted: trialBuyer && !heldExplainsGap ? trialUi.creditsGranted : undefined,
          trialCreditsUsed: trialBuyer && !heldExplainsGap ? trialUi.creditsUsedForDisplay : undefined,
        },
        { status: 402 }
      )
    }
    if (reconexaoDoMesmoFilme) balance = saldoDaReconexao // KINEO-RECONEXAO-MESMO-FILME-2026-10-13

    // KINEO-353A.1 — MOTOR REAL. O #353A gravava `engine: 'hollywood'` no
    // FAILFAST premium, o que apagava H3 e Omni: os tres viravam a mesma linha
    // no painel, e a pergunta "qual motor esta falhando?" ficava sem resposta.
    const claimQuality = wantsS25
      ? 'cinematic_s25'
      : wantsH3
      ? 'cinematic_h3'
      : wantsH3Max // KINEO-H3MAX-2026-10-13
      ? 'cinematic_h3max' // KINEO-H3MAX-2026-10-13
      : wantsOmni
      ? 'cinematic_omni'
      : wantsHollywood
      ? 'cinematic_hollywood'
      : wantsKling
        ? 'cinematic_kling'
        : wantsVeo
          ? 'cinematic_veo'
          : 'cinematic_ai'
    // KINEO-128C-2026-09-01 — faltava o ramo do Omni: o claim do render
    // 37c8d832 gravou engine='seedance' num filme Omni e a pergunta 'qual
    // motor esta falhando?' ficou sem resposta. Agora cada familia assina.
    const claimEngine = wantsS25
      ? 's25'
      : wantsOmni
      ? 'omni'
      : wantsH3
      ? 'h3'
      : wantsH3Max // KINEO-H3MAX-2026-10-13
      ? 'h3max' // KINEO-H3MAX-2026-10-13
      : wantsHollywood
      ? paidKling4Promo?.isFree ? 'kling4-promo-v1' : paidKling4 ? 'kling4-paid-v1' : 'hollywood'
      : wantsKling
        ? 'kling'
        : wantsVeo
          ? 'veo'
          : 'seedance'
    const claimFingerprint = cinematicRequestFingerprint({
      prompt: promptDoPedido, // KINEO-RECONEXAO-MESMO-PEDIDO-1311 — o pedido da pessoa, não o roteiro reescrito (muda a cada chamada)
      duration,
      engine: claimEngine,
      language: narrationLanguageCode(body.language) ?? 'en', // KINEO-IDIOMAS-15
      vertical: typeof body.vertical === 'string' ? body.vertical.trim().toLowerCase() : '',
      characterId: (typeof body.characterId === 'string' ? body.characterId.trim() : '') + estrelaFingerprintSuffix(estrelaDecisao) + (hd1080Decisao.ligado ? '|hd1080' : ''), // KINEO-ESTRELA-DO-FILME-2026-09-29: com e sem estrela não são o mesmo pedido ('' sem estrela = impressão de sempre)
      brollScenes: planScenes,
      globalStyle: gStyle ?? null,
    })
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: 'AI generation safety is temporarily unavailable. Nothing was submitted.' },
        { status: 503 },
      )
    }
    const cinematicAdmin: SupabaseClient = paidKling4Admin ?? createAdminClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    // sprint-assinaturas #14 — a caixa-preta abre aqui. O campo session_id
    // recebe o generationId (mesma convenção dos claims), para o cron cruzar
    // os dois lotes por chave e nunca por dedução. Fire-and-forget: telemetria
    // jamais derruba a geração.
    try {
      await cinematicAdmin.from('events').insert({
        user_id: user.id,
        name: 'generation_attempt_opened',
        session_id: generationId,
        path: '/api/generate-video-cinematic',
        metadata: {
          generation_id: generationId,
          engine: claimEngine,
          duration,
          dry_run: body.dry_run === true,
          // O tema, para o aviso da Fase 5 nomear o filme que a pessoa quis.
          // topic_complete diz se estes 90 caracteres SÃO o texto inteiro: só
          // nesse caso o botão do e-mail pode voltar preenchido. Roteiro longo
          // vira nome, nunca reenvio truncado em nome da pessoa.
          topic_hint: prompt.slice(0, 90),
          topic_complete: prompt.length <= 90,
        },
      })
      attemptTrace = { db: cinematicAdmin, userId: user.id, generationId }
    } catch { /* telemetria nunca derruba a resposta */ }
    // KINEO-DEGRAU-2026-09-03 — a descida ganha evento com nome próprio no
    // PRIMEIRO ponto em que o client admin existe (a decisão foi tomada lá em
    // cima, antes do custo; `events` só aceita service_role). Sem isto o
    // degrau seria invisível no /admin e não haveria como provar que ele
    // converteu parede em vídeo. `credits_requested` × `credits_effective`
    // provam no painel que a pessoa pagou o que recebeu. Fire-and-forget.
    if (degrau?.applied) {
      try {
        await cinematicAdmin.from('events').insert({
          user_id: user.id,
          name: 'script_duration_autofit_down',
          path: '/api/generate-video-cinematic',
          metadata: {
            generation_id: generationId,
            requested_seconds: requestedDuration,
            effective_seconds: duration,
            speech_seconds: Math.round(degrau.speechSeconds),
            coverage: Number(degrau.coverage.toFixed(2)),
            engine: claimEngine,
            quality: costQuality,
            credits_requested: creditCostForDuration(costQuality, true, requestedDuration),
            credits_effective: cost,
            lost_60s_floor: degrau.lost60sFloor,
            dry_run: body.dry_run === true,
          },
        })
      } catch { /* telemetria nunca derruba a resposta */ }
    }
    const cacheKey = `${user.id}:${generationId}`
    const now = Date.now()
    for (const [key, entry] of cinematicSubmissionCache) {
      if (entry.expiresAt <= now) cinematicSubmissionCache.delete(key)
    }

    // A fully failed provider attempt is refunded, but repeated deliberately
    // failing prompts must not turn paid Fal work (especially Hollywood
    // anchors) into an unlimited free endpoint. Two signed/refunded failures
    // inside 15 minutes trigger a short cooling-off window. Query failure is
    // fail-open so an analytics outage never blocks legitimate generation.
    const cooldownCutoff = new Date(now - 15 * 60 * 1000).toISOString()
    const { data: recentClaims, error: cooldownError } = await cinematicAdmin
      .from('events')
      .select('metadata,created_at')
      .eq('name', 'cinematic_submission_claim')
      .eq('user_id', user.id)
      .gte('created_at', cooldownCutoff)
      .order('created_at', { ascending: false })
      .limit(10)
    if (cooldownError) {
      console.warn('[cinematic] refunded-attempt cooldown lookup failed:', cooldownError.message)
    } else {
      const recentRefundedFailures = (recentClaims ?? []).filter((row) => {
        const metadata = row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
          ? row.metadata as Record<string, unknown>
          : {}
        // sprint-retencao #20 — o filtro casa `provider_*_refunded` DE
        // PROPOSITO. Falha de plano vazio sai como `empty_plan_rejected_
        // refunded` e NAO conta aqui: sem POST nenhum na fal, nao ha trabalho
        // pago para transformar em endpoint gratuito, que e a unica coisa que
        // este resfriamento existe para impedir. Antes ela contava, e o
        // guarda anti-abuso trancava por 15 minutos justamente quem nao
        // tinha consumido nada.
        return metadata.status === 'released' &&
          typeof metadata.authority === 'string' && /^[a-f0-9]{64}$/i.test(metadata.authority) &&
          typeof metadata.resolution_reason === 'string' &&
          /^provider_.*_refunded$/.test(metadata.resolution_reason) &&
          !estornoPorSaldo(metadata.resolution_reason) // KINEO-RESFRIAMENTO-SALDO-1111 — a fal sem saldo é da casa, não da pessoa
      }).length
      // KINEO-FALA-LONGA-GRATIS-2212 — a recusa por fala longa sai antes do envio do vídeo e se resolve encurtando o texto: não conta acima. As imagens
      // das cenas já foram pagas nesse ponto, então ela tem um limite próprio: 4 em 15 min e, depois de 10 no dia, uma a cada 15 min.
      const falaLonga2212 = await falaLongaTrancada2212(cinematicAdmin, user.id, recentClaims, now)
      if (recentRefundedFailures >= 2 || falaLonga2212) {
        return NextResponse.json(
          {
            error: recentRefundedFailures >= 2
              ? 'Two AI attempts were just refunded. Please wait a few minutes before starting another one.'
              : 'Several attempts were just refunded because the narration ran past 15 seconds. Shorten the text, then wait a few minutes before starting another one.',
            retry_after_ms: 15 * 60 * 1000,
          },
          { status: 429 },
        )
      }
    }

    const billingReference = `cinematic-${cinematicClaimId(user.id, generationId)}`
    // KINEO-353A.1 — identidade no contexto assim que existe. O finalizador
    // unico le daqui, entao TODO caminho de saida (inclusive o catch externo)
    // sai identificado, e nao so os tres que eu tinha escolhido a dedo.
    {
      const c = ctxDespacho()
      c.userId = user.id
      c.generationId = generationId
      c.claimId = cinematicClaimId(user.id, generationId)
      c.billingReference = billingReference
    }
    // KINEO-DIALOGO-VIRA-FALA-2412 — quem pediu fala e sabe escolher: a falha da fala depois do débito para o filme (paradaDaFala2412). null = o filme de sempre.
    const falaExigida2412 = falaExigidaNoPedido2412(body, contaDaCasaExata2511(user.email))
    if (falaExigida2412 && paradasDaFala2412(recentClaims) >= PARADAS_LIMITE_2412) {
      return NextResponse.json({ error: 'The characters could not talk in your last tries. Wait a few minutes, or use a narrator. Nothing was charged.', reason: 'dialogue_not_possible', dialogueUnavailable: 'engine' }, { status: 422 })
    }
    // KINEO-TRIAL-DOUBLECOUNT-2026-08-07 — de onde veio o replay do débito.
    // O débito adiantado (`upfrontDebit`) e a "confirmação idempotente" dentro
    // de settleDebitAndRespond() são o MESMO `billingReference`. Quando os dois
    // acontecem na MESMA request (caminho feliz: debita → submete → publica →
    // settle), o RPC roda duas vezes: a segunda colide na PK de credit_debits,
    // devolve o saldo e não tira nada. Isso é correto para o dinheiro, mas era
    // contado duas vezes no teto do trial (20 + 20 = 40 em 0,5s — foi assim que
    // o 1º trial real morreu com metade dos créditos). A trava definitiva é o
    // ledger por render em lib/reverseTrial.ts; aqui só se elimina a chamada
    // redundante: se ESTA request já confirmou o débito, reusa o resultado.
    // As outras duas entradas de settleDebitAndRespond (claim já existente /
    // resposta em cache) continuam confirmando de verdade — lá o débito NÃO
    // rodou nesta request e a confirmação é a única prova que temos.
    let debitConfirmedThisRequest: { ok: true; balance: number; insufficient: false; error: '' } | null = null
    const ensureCinematicDebit = async (creditCost: number): Promise<{
      ok: boolean
      balance: number
      insufficient: boolean
      error: string
    }> => {
      if (creditCost === 0 && paidKling4Promo?.isFree) {
        const authorized = await verifyKling4PromoReservation(cinematicAdmin, { userId: user.id, jobId: generationId, kind: 'film', seconds: duration })
        return { ok: authorized, balance, insufficient: false, error: authorized ? '' : 'promotion reservation unavailable' }
      }
      const { data, error } = await debitVideoCredits(supabase, {
        userId: user.id,
        renderId: billingReference,
        cost: creditCost,
        // KINEO-RETOMADA-DEBITA-0311 [TRAVA 8.2 — fundador 03/11 "universalizar"; fal sem saldo 16:26] — a retomada do filme estacionado (cron, modo serviço, sem
        // KINEO-RETOMADA-DEBITA-0311 — sessão) chamava o RPC de sessão: auth.uid() nulo → 'not authenticated' → 503 "credit charge could not be confirmed".
        // KINEO-RETOMADA-DEBITA-0311 — 449 tentativas em 10 dias, 0 retomadas: o "seu filme começa sozinho" nunca aconteceu. A variante _service (usuário explícito).
        service: isServiceJob, // KINEO-RETOMADA-DEBITA-0311
      })
      if (error || typeof data !== 'number') {
        const message = error?.message ?? 'no balance returned'
        return {
          ok: false,
          balance: typeof data === 'number' ? data : 0,
          insufficient: /balance|credit|insufficient/i.test(message),
          error: message,
        }
      }
      return { ok: true, balance: data, insufficient: false, error: '' }
    }

    const confirmCinematicRefund = async (): Promise<boolean> => {
      if (cost === 0 && paidKling4Promo?.isFree) return true
      const refunded = await refundRenderCredits(billingReference)
      if (refunded > 0) return true
      const { data, error } = await cinematicAdmin
        .from('credit_debits')
        .select('refunded_at')
        .eq('render_id', billingReference)
        .maybeSingle()
      if (error) {
        console.error('[cinematic] refund confirmation failed:', error.message)
        return false
      }
      return typeof data?.refunded_at === 'string' && data.refunded_at.length > 0
    }

    const audioNoClique = (resp: Record<string, unknown>) => (body.dry_run === true || (resp.kling4_paid as Record<string, unknown> | undefined)?.version === 'kling4_paid_2810'
      ? Promise.resolve(false) : agendarAudioNoClique({ generationId, userId: user.id, quality: claimQuality, response: resp, bodyVertical: body.vertical, bodyLanguage: body.language })) // Paid films synthesize their pinned OpenAI voice at compose; no unreserved fal music prewarm.
    const settleDebitAndRespond = async (
      claim: CinematicClaim,
      response: Record<string, unknown>,
    ): Promise<NextResponse> => {
      // The signed response is durable before settlement. Replays repair an interrupted event write.
      if ((response.plano_da_fala as { so_no_claim?: unknown } | undefined)?.so_no_claim === true) { const { plano_da_fala: _soNoClaim2511, ...semRegistro2511 } = response; response = semRegistro2511 } // KINEO-QUEM-APARECE-2511 [CEO 25/11 10:20] o registro novo fica no claim; ao navegador, só o que já ia
      const trialEngine = kling4TrialEngineFromClaim(response)
      if (trialEngine && (claim.status === 'done' || claim.status === 'settled') && typeof (response.kling4_trial as { porta_0212?: unknown } | undefined)?.porta_0212 !== 'string') { // KINEO-FILME-15S-SEM-H3-0212 — a porta nova nunca escreve no razão do grátis
        const marker = response.kling4_trial as { country?: string | null; cost_usd: number }
        await recordKling4TrialFilm(cinematicAdmin, { jobId: generationId, userId: user.id,
          country: marker.country, engineUsed: trialEngine, costUsd: marker.cost_usd })
        if (typeof gravarSeloDoFilmeGratis2511 === 'function') await gravarSeloDoFilmeGratis2511(cinematicAdmin, { jobId: generationId, userId: user.id, marker }) // KINEO-GEMINI-NA-ESTEIRA-2511 [revisora 25/11, conserto 1] — o evento diz o motor e o custo de quem entregou; sem Gemini, nada
      }
      if (claim.status === 'released') {
        return responderFechado2412(claim.resolutionReason) // PEDIDO-FECHADO-2412
      }
      if (claim.status === 'settled') await audioNoClique(response) // KINEO-FILME-RAPIDO-1710 — replay de um despacho já liquidado: a reserva por geração não repete
      if (claim.status === 'settled') return NextResponse.json(response)
      if (claim.status !== 'done') {
        return NextResponse.json(
          { error: 'This AI generation is still being submitted.', pending: true, retry_after_ms: 2500 },
          { status: 409 },
        )
      }

      // The job was atomically debited before provider submission. Re-running
      // the same deterministic ledger key here is an idempotent recovery check
      // before exposing request IDs or allowing authenticated polling.
      // KINEO-TRIAL-DOUBLECOUNT-2026-08-07 — pulada quando esta mesma request já
      // efetuou o débito adiantado (ver o bloco em `ensureCinematicDebit`).
      const debit = debitConfirmedThisRequest ?? await ensureCinematicDebit(claim.creditCost)
      if (!debit.ok) {
        console.error('[cinematic] deterministic debit confirmation failed:', debit.error)
        return NextResponse.json(
          {
            error: debit.insufficient
              ? `Your AI scenes were reserved, but ${claim.creditCost} credits could not be confirmed. Add credits and retry this same generation.`
              : 'Your AI scenes are safe while we confirm the credit charge. Reconnecting automatically.',
            ...(debit.insufficient
              ? { balance: debit.balance, resume_same_generation: true, generationId }
              : { pending: true, retry_after_ms: 3000 }),
          },
          { status: debit.insufficient ? 402 : 503 },
        )
      }
      const settled = await settleCinematicClaim({
        db: cinematicAdmin,
        secret: serviceRoleKey,
        userId: user.id,
        generationId,
        reason: claim.creditCost === 0 && paidKling4Promo?.isFree ? 'provider_submitted_promo' : 'provider_submitted_and_debited',
        renderId: billingReference,
      })
      if (!settled.ok) {
        console.error('[cinematic] debit settled but claim publication failed:', settled.error)
        return NextResponse.json(
          { error: 'Your AI scenes are safe while we finalize the submission.', pending: true, retry_after_ms: 2500 },
          { status: 503 },
        )
      }
      activeBirthClaim = null
      cinematicSubmissionCache.delete(cacheKey)
      await audioNoClique(response) // KINEO-FILME-RAPIDO-1710 — débito confirmado e claim liquidado: voz e música no clique
      return NextResponse.json({ ...response, credits_charged: claim.creditCost, balance: debit.balance })
    }

    const acquired = await acquireCinematicClaim({
      db: cinematicAdmin,
      secret: serviceRoleKey,
      userId: user.id,
      generationId,
      fingerprint: claimFingerprint,
      creditCost: cost,
      quality: claimQuality,
      engine: claimEngine,
      ...(paidKling4Promo?.isFree ? { promoSeconds: duration } : {}),
    })
    if (acquired.kind === 'conflict') {
      return NextResponse.json({ error: acquired.error }, { status: 409 })
    }
    if (acquired.kind === 'error') {
      if (acquired.error === 'Kling4 promotion first start is no longer authorized') {
        return NextResponse.json({ error: 'The saved free allowance expired before this film started. Refresh and review the current credit price.',
          reason: 'kling4_promo_start_expired', charged: false }, { status: 409 })
      }
      console.error('[cinematic] birth claim unavailable:', acquired.error)
      return NextResponse.json(
        { error: 'AI generation safety is temporarily unavailable. Nothing was submitted.' },
        { status: 503 },
      )
    }
    if (acquired.kind === 'released') {
      return responderFechado2412(acquired.claim.resolutionReason) // PEDIDO-FECHADO-2412
    }
    if (acquired.kind === 'replay') {
      return settleDebitAndRespond(acquired.claim, acquired.response)
    }
    if (acquired.kind === 'pending') {
      const cached = cinematicSubmissionCache.get(cacheKey)
      if (
        cached && cached.expiresAt > Date.now() &&
        cached.fingerprint === claimFingerprint && cached.creditCost === cost &&
        cached.quality === claimQuality && cached.engine === claimEngine
      ) {
        const completed = await completeCinematicClaim({
          db: cinematicAdmin,
          secret: serviceRoleKey,
          userId: user.id,
          generationId,
          fingerprint: claimFingerprint,
          creditCost: cost,
          quality: claimQuality,
          engine: claimEngine,
          response: cached.response,
          falRequestIds: cached.requestIds,
          falModels: cached.models,
        })
        if (completed.ok) return settleDebitAndRespond(completed.claim, cached.response)
      }
      const pendingStartedAt = Date.parse(acquired.claim.startedAt)
      if (
        Number.isFinite(pendingStartedAt) &&
        Date.now() - pendingStartedAt > ACTIVE_COMPOSE_CREDIT_HOLD_TTL_MS
      ) {
        const { data: staleDebit, error: staleDebitError } = await cinematicAdmin
          .from('credit_debits')
          .select('user_id,amount,refunded_at')
          .eq('render_id', billingReference)
          .maybeSingle()
        if (staleDebitError) {
          console.error('[cinematic] stale pending debit lookup failed:', staleDebitError.message)
          return NextResponse.json(
            { error: 'Your previous AI submission is being reconciled. Please retry shortly.', pending: true, retry_after_ms: 5000 },
            { status: 503 },
          )
        }
        const staleAmount = typeof staleDebit?.amount === 'number'
          ? staleDebit.amount
          : Number(staleDebit?.amount)
        if (
          staleDebit &&
          (staleDebit.user_id !== user.id || !Number.isFinite(staleAmount) || staleAmount !== cost)
        ) {
          console.error('[cinematic] stale pending debit does not match signed claim')
          return NextResponse.json(
            { error: 'Your previous AI submission needs billing review. No new job was submitted.' },
            { status: 503 },
          )
        }
        const alreadyRefunded = typeof staleDebit?.refunded_at === 'string' && Boolean(staleDebit.refunded_at)
        if (staleDebit && !alreadyRefunded && !(await confirmCinematicRefund())) {
          return NextResponse.json(
            { error: 'Your previous AI submission refund is still being confirmed. Please retry shortly.', pending: true, retry_after_ms: 5000 },
            { status: 503 },
          )
        }
        const released = await releaseCinematicClaim({
          db: cinematicAdmin,
          secret: serviceRoleKey,
          userId: user.id,
          generationId,
          reason: staleDebit ? 'stale_pending_refunded' : 'stale_pending_no_debit',
          ...(staleDebit ? { reference: billingReference } : {}),
        })
        if (!released.ok) {
          console.error('[cinematic] stale pending claim release failed:', released.error)
          return NextResponse.json(
            { error: 'Your previous AI submission is being closed safely. Please retry shortly.', pending: true, retry_after_ms: 5000 },
            { status: 503 },
          )
        }
        return NextResponse.json(
          {
            error: staleDebit
              ? `Your previous AI submission expired and ${cost} credits were refunded automatically. Please start a new generation.`
              : 'Your previous AI submission expired before charging. Please start a new generation.',
            creditsRefunded: staleDebit ? cost : 0,
            start_new_generation: true,
          },
          { status: 409 },
        )
      }
      return NextResponse.json(
        { error: 'This AI generation is already being submitted.', pending: true, retry_after_ms: 2500 },
        { status: 409 },
      )
    }

    activeBirthClaim = {
      db: cinematicAdmin,
      secret: serviceRoleKey,
      userId: user.id,
      generationId,
      billingReference,
      debitConfirmed: false,
    }
    const releaseBirthClaim = async (reason: string): Promise<boolean> => {
      if (!activeBirthClaim) return true
      const current = activeBirthClaim
      let releaseReason = reason
      let reference: string | undefined
      if (current.debitConfirmed) {
        const refundConfirmed = await confirmCinematicRefund()
        if (!refundConfirmed) {
          console.error('[cinematic] refusing to release claim before refund is confirmed:', reason)
          return false
        }
        releaseReason = `${reason}_refunded`
        reference = current.billingReference
      }
      const released = await releaseCinematicClaim({
        db: current.db,
        secret: current.secret,
        userId: current.userId,
        generationId: current.generationId,
        reason: releaseReason,
        reference,
      })
      if (!released.ok) {
        console.error('[cinematic] birth claim release failed:', released.error)
        return false
      }
      activeBirthClaim = null
      return true
    }
    releaseActiveBirthClaim = releaseBirthClaim
    // KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — o escritor de cenas (generateScenes) devolveu a recusa como
    // fala de uma cena: o crédito volta pelo estorno de sempre (confirmCinematicRefund + releaseBirthClaim) e nenhuma cena vai ao motor.
    const recusaDoEscritorDeCenas2011 = async (falas: ReadonlyArray<string | null | undefined>, guarda: 'cenas' | 'planejador' = 'cenas'): Promise<NextResponse | null> => {
      if (!algumaRecusaDoModelo(falas)) return null
      const refunded = await confirmCinematicRefund()
      const released = refunded && await releaseBirthClaim('model_refused_topic')
      registrarRecusa2011(guarda, falas.find((f) => typeof f === 'string' && looksLikeModelRefusal(f)), refunded && cost > 0, { outcome: refunded ? 'refunded' : 'refund_pending', generation_id: generationId })
      return NextResponse.json({
        error: refunded ? 'The writer could not turn this idea into a script (the AI declined the topic). Your credits were returned — try rewording the idea, or paste your own script with "Use my script as is".' : 'The writer could not turn this idea into a script (the AI declined the topic). Your automatic credit refund is still being confirmed.',
        reason: 'model_refused_topic', code: 'model_refused_topic', generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
      }, { status: refunded ? 422 : 503 })
    }
    // KINEO-DIALOGO-VIRA-FALA-2412 — a parada depois do débito: solta o pedido pelo estorno de sempre (releaseBirthClaim, que confirma antes de soltar), registra o motivo e pergunta.
    const pararSemFalaAgora2412 = async (motivo: string, detalhe: string | null = null, ambiguo = false): Promise<NextResponse> => {
      const r = await pararSemFala2412(falaExigida2412 ?? { motivo: null, parada: null }, { motivo, detalhe, ambiguo, cobrado: activeBirthClaim?.debitConfirmed === true && cost > 0, generationId, versao: DIALOGO_VIRA_2412_VERSAO, soltar: releaseBirthClaim,
        registrar: (evento) => writeServerEvent({ name: 'dialogue_not_possible', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: evento }) })
      const c = ctxDespacho()
      c.claimAction = r.soltou ? 'released' : 'release_failed'
      c.refundConfirmed = r.soltou
      return NextResponse.json(r.corpo, { status: r.status })
    }
    // KINEO-RECUSA-IA-2011 VOLTA 3 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — os REESCRITORES de fala (expandVoiceoversToTargets,
    // appendNarrationToTargets) e de plano (alignShotsToSpeech): saída que é recusa, ou que ANEXOU uma recusa, vira '' / sai da lista — o chamador fica com o
    // texto de ANTES da reescrita, como em qualquer falha deles (sem 422 e sem cobrar).
    const reescritaComGuarda2011 = async <A extends ReadonlyArray<{ text: string }>, R extends unknown[]>(reescrever: (itens: A, ...resto: R) => Promise<string[]>, itens: A, ...resto: R): Promise<string[]> => (await reescrever(itens, ...resto)).map((nova, k) => { const fica = reescritaSemRecusa(itens[k]?.text ?? '', nova); if (!fica && typeof nova === 'string' && nova.trim()) registrarRecusa2011('reescritor_fala', nova, false); return fica })
    const alinhamentoSemRecusa2011 = <T extends { rewritten: Array<{ shot: string }> }>(alinhado: T | null): T | null => (alinhado ? { ...alinhado, rewritten: alinhado.rewritten.filter((c) => { const fica = reescritaSemRecusa('', c.shot) !== ''; if (!fica) registrarRecusa2011('reescritor_plano', c.shot, false); return fica }) } : alinhado)
    // ═══ KINEO-FILA-QUEDA-FAL-2810 — ESTACIONAR em vez de perder (fal sem saldo / capacidade) ═══
    // Chamado nas DUAS saídas de "nenhuma cena aceita" (Hollywood FAILFAST e clássico zero aceitas), DEPOIS do estorno
    // confirmado. Só estaciona quando toda recusa explícita é saldo (balance_quota) ou capacidade (rate_limit/429) e nenhuma
    // cena pode ter gerado gasto (lib/filaQuedaFal decidirEstacionamento). Grava o pedido fechado em `render_parked`
    // (session_id = generationId) para o cron resume-parked-renders retomar mais velho primeiro; o crédito já voltou pelo
    // releaseBirthClaim e é debitado de novo só quando o filme começa. Linha não gravada = resposta de sempre (nada prometido).
    const estacionarSePossivel = async (): Promise<NextResponse | null> => { // KINEO-FILA-QUEDA-FAL-2810
      const c = ctxDespacho() // KINEO-FILA-QUEDA-FAL-2810
      const decisao = decidirEstacionamento({ outcomes: c.outcomes, totalPosts: c.totalPosts, released: c.claimAction === 'released' && c.refundConfirmed === true }) // KINEO-FILA-QUEDA-FAL-2810
      if (!decisao.park || !pedidoEstacionado) return null // KINEO-FILA-QUEDA-FAL-2810
      const { error: parkErr } = await cinematicAdmin.from('events').insert({ // KINEO-FILA-QUEDA-FAL-2810
        user_id: user.id, name: PARKED_EVENT, path: '/api/generate-video-cinematic', session_id: generationId, // KINEO-FILA-QUEDA-FAL-2810
        metadata: { version: PARKED_VERSION, reason: decisao.reason, why: decisao.why, engine: c.engine, quality: c.quality, credits: cost, refunded: true, claim_id: c.claimId, planned: c.planned, posts: c.totalPosts, request: pedidoEstacionado, country: paisDoRequest(req.headers), deploy_sha: process.env.VERCEL_GIT_COMMIT_SHA ?? 'local' }, // KINEO-FILA-QUEDA-FAL-2810 — `country` = o x-vercel-ip-country do clique: a retomada repete o cabeçalho para a cota grátis por país decidir igual
      }) // KINEO-FILA-QUEDA-FAL-2810
      if (parkErr) { console.error('[cinematic] KINEO-FILA-QUEDA-FAL-2810: render_parked não gravado (resposta de sempre):', parkErr.message); return null } // KINEO-FILA-QUEDA-FAL-2810
      console.warn(`[cinematic] KINEO-FILA-QUEDA-FAL-2810: filme estacionado user=${user.id.slice(0, 8)} gen=${generationId} reason=${decisao.reason} posts=${c.totalPosts}`) // KINEO-FILA-QUEDA-FAL-2810
      return NextResponse.json({ queued: true, parked: true, error: PARKED_MESSAGE, reason: decisao.reason, retryable: false, charged: false, refunded: true }, { status: 503 }) // KINEO-FILA-QUEDA-FAL-2810
    } // KINEO-FILA-QUEDA-FAL-2810

    // Every concurrent generation inserts first and then audits all signed
    // holds. The last request necessarily sees the earlier reservations.
    const holds = await inspectActiveComposeCreditHolds({
      db: cinematicAdmin,
      secret: serviceRoleKey,
      userId: user.id,
      currentClaimId: acquired.claim.id,
    })
    if (!holds.ok || (!holds.currentSeen && !(cost === 0 && paidKling4Promo?.isFree))) {
      console.error('[cinematic] credit hold audit failed:', holds.ok ? 'current claim missing' : holds.error)
      await releaseBirthClaim('hold_audit_failed')
      return NextResponse.json(
        { error: 'Your credit reservation could not be verified. Nothing was submitted.' },
        { status: 503 },
      )
    }
    const { data: currentProfile, error: currentProfileError } = await cinematicAdmin
      .from('profiles')
      // KINEO-TRIAL-BLOCKERS-2026-08-07 — colunas de trial: a RELEITURA de
      // admissão (logo abaixo) tem o seu PRÓPRIO predicado de "conta paga", e
      // ele não conhecia o trial. O gate trial-aware de cima (:685) deixava a
      // conta passar e esta releitura a matava com 402 poucas linhas antes do
      // débito — dois veredictos opostos sobre a mesma conta, na mesma request.
      .select(`video_credits, plan, has_paid, ${TRIAL_ENTITLEMENT_COLUMNS}`)
      .eq('id', user.id)
      .single()
    if (currentProfileError || typeof currentProfile?.video_credits !== 'number') {
      await releaseBirthClaim('balance_lookup_failed')
      return NextResponse.json(
        { error: 'Your credit balance could not be verified. Nothing was submitted.' },
        { status: 503 },
      )
    }
    const currentPlan = String(currentProfile.plan ?? 'free').toLowerCase()
    // KINEO-TRIAL-BLOCKERS-2026-08-07 — mesmo termo do gate de entrada
    // (`trialActive`, :685), agora relido do estado FRESCO: se o trial expirou
    // entre a admissão e aqui (relógio venceu ou o teto de 40 foi atingido por
    // um débito concorrente), isTrialActive() volta false e este 402 é o
    // correto. Os motores Studio continuam FORA — quem chega aqui já passou
    // pelo gate Kling/Veo/Hollywood, que exige `isPaidUser` de verdade.
    // Flag OFF ⇒ termo false ⇒ predicado idêntico ao anterior.
    const currentPaid =
      paidKling4Promo?.isFree === true ||
      currentProfile.has_paid === true ||
      PAID_PLANS.has(currentPlan) ||
      freeWeeklyAdmitted || // KINEO-E4-SAIDA-B-2026-09-29: admitido acima pela cota semanal (15 s, Seedance, país da lista); o saldo abaixo segue cobrando
      regionFreeFilmAdmitted || // KINEO-SAIDA-REGIAO-2026-10-07: admitido acima pelo filme grátis de região (15 s, Seedance, 1 por conta); o saldo abaixo segue cobrando
      kidsPedidoAdmitido || // KINEO-KIDS-VENDA-2010: admitido acima pelo pedido infantil (run pendente deste generationId); o saldo abaixo segue cobrando o crédito que o cron financiou
      isTrialActive(currentProfile)
    const currentBalance = Math.max(0, currentProfile.video_credits)
    const heldByOtherJobs = Math.max(0, holds.totalHeld - cost)
    if (!currentPaid || (cost > 0 && holds.totalHeld > currentBalance)) {
      await releaseBirthClaim('insufficient_available_credits')
      return NextResponse.json(
        {
          error: !currentPaid
            ? 'AI Generated videos require a paid plan.'
            : `This generation needs ${cost} credits. ${heldByOtherJobs > 0 ? 'Other active renders already reserve part of your balance. ' : ''}You have ${Math.max(0, currentBalance - heldByOtherJobs)} available.`,
          needed: cost,
          balance: Math.max(0, currentBalance - heldByOtherJobs),
        },
        { status: 402 },
      )
    }

    // ═══ KINEO-SAIDA-REGIAO-2026-10-07 (a) [TRAVA 8.2 — "vai pra tudo" do fundador 07/10] — o filme grátis de região é UM por conta: a trava DEPOIS do próprio claim ═══
    // [KINEO-SAIDA-REGIAO-2026-10-07] A admissão lá em cima conta `videos`, que só nasce quando o render termina: dois pedidos juntos contavam 0.
    // [KINEO-SAIDA-REGIAO-2026-10-07] Aqui, com o claim gravado e os holds auditados: outro crédito reservado, OU qualquer débito `cinematic-*` não
    // [KINEO-SAIDA-REGIAO-2026-10-07] estornado na VIDA da conta, OU leitura que falhou → recusa sem cobrar e solta o claim. Falha estorna; o filme volta.
    if (regionFreeFilmAdmitted) { // KINEO-SAIDA-REGIAO-2026-10-07
      const { count: debitosVida, error: debitosVidaErr } = await cinematicAdmin // KINEO-SAIDA-REGIAO-2026-10-07
        .from('credit_debits') // KINEO-SAIDA-REGIAO-2026-10-07
        .select('render_id', { count: 'exact', head: true }) // KINEO-SAIDA-REGIAO-2026-10-07
        .eq('user_id', user.id) // KINEO-SAIDA-REGIAO-2026-10-07
        .like('render_id', 'cinematic-%') // KINEO-SAIDA-REGIAO-2026-10-07
        .is('refunded_at', null) // KINEO-SAIDA-REGIAO-2026-10-07
      const debitosNaVida = debitosVidaErr || typeof debitosVida !== 'number' ? null : debitosVida // KINEO-SAIDA-REGIAO-2026-10-07
      const outroPedidoRegiao = holds.totalHeld > cost // KINEO-SAIDA-REGIAO-2026-10-07
      if (!regionFreeFilmExclusive({ otherActiveHold: outroPedidoRegiao, lifetimeCinematicDebits: debitosNaVida })) { // KINEO-SAIDA-REGIAO-2026-10-07
        await releaseBirthClaim('region_free_film_in_use') // KINEO-SAIDA-REGIAO-2026-10-07
        await writeServerEvent({ name: REGION_FREE_FILM_REFUSED_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { reason: debitosNaVida === null ? 'read_failed' : outroPedidoRegiao ? 'other_hold' : 'already_used', held: holds.totalHeld, cost, lifetime_debits: debitosNaVida } }) // KINEO-SAIDA-REGIAO-2026-10-07
        return NextResponse.json({ error: REGION_FREE_FILM_IN_USE_MESSAGE, reason: 'region_free_film_in_use', charged: false, upgrade: '/pricing' }, { status: 402 }) // KINEO-SAIDA-REGIAO-2026-10-07
      } // KINEO-SAIDA-REGIAO-2026-10-07
    } // KINEO-SAIDA-REGIAO-2026-10-07
    // ═══ KINEO-E4-CONSERTO-2026-09-29 [TRAVA 8.2 — "vai E4" do fundador] (revisão de dinheiro, achado 5) ═══
    // A cota semanal é EXCLUSIVA: a admissão acima conta `videos`, que só nasce quando o render termina — dois
    // Seedance de 15 s disparados juntos contavam 0 e passavam os dois. Aqui, DEPOIS de gravar o próprio claim (o
    // "inserir e depois auditar" dos holds, logo acima), outro render dessa conta aparece como hold (antes do débito)
    // ou como débito `cinematic-*` não estornado na semana (depois). Qualquer um dos dois, ou leitura falhou → recusa
    // sem cobrar. Render que falha é estornado (refunded_at) e a semana volta.
    if (freeWeeklyAdmitted) {
      const { count: debitosSemana, error: debitosErr } = await cinematicAdmin
        .from('credit_debits')
        .select('render_id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .like('render_id', 'cinematic-%')
        .is('refunded_at', null)
        .gte('created_at', new Date(Date.now() - FREE_WEEKLY_FILM_WINDOW_MS).toISOString())
      const exclusivo = freeWeeklyFilmExclusive({ otherActiveHold: holds.totalHeld > cost, weekCinematicDebits: debitosErr || typeof debitosSemana !== 'number' ? null : debitosSemana })
      if (!exclusivo) {
        await releaseBirthClaim('free_weekly_film_in_use')
        await writeServerEvent({ name: FREE_WEEKLY_FILM_EXCLUSIVE_REFUSED_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { held: holds.totalHeld, cost, week_debits: typeof debitosSemana === 'number' ? debitosSemana : null, read_failed: Boolean(debitosErr) } })
        return NextResponse.json(
          { error: FREE_WEEKLY_FILM_IN_USE_MESSAGE, reason: 'free_weekly_film_in_use', charged: false, upgrade: '/pricing' },
          { status: 402 },
        )
      }
    }

    // KINEO-CAPACITY-2026-08-08 — DISJUNTOR GLOBAL, o último portão antes do
    // dinheiro sair. Fica DEPOIS da checagem de saldo e ANTES do débito de
    // propósito: quem bate no teto não é cobrado, não perde crédito e não
    // precisa de estorno — o caminho mais barato de todos. `releaseBirthClaim`
    // devolve o claim para a próxima tentativa não colidir consigo mesma.
    // Fail-open por dentro: só nega quando a contagem foi lida COM SUCESSO e
    // estourou. Ver a conta que justifica o número em lib/aiRenderCircuitBreaker.
    const aiCap = await checkAiRenderDailyCap(cinematicAdmin)
    if (!aiCap.allowed) {
      await releaseBirthClaim('global_daily_ai_cap')
      return NextResponse.json(
        { error: AI_RENDER_CAP_MESSAGE, code: 'global_daily_ai_cap' },
        { status: 503 },
      )
    }

    // ⚠️ KINEO-DEBITO-DEPOIS-DA-TRAVA-2026-09-02 — O DÉBITO SAIU DAQUI.
    // Ele agora acontece DEPOIS da trava de narração (procure
    // `KINEO-DEBITO-DEPOIS-DA-TRAVA` mais abaixo, logo após o guard).
    //
    // POR QUÊ: o comentário da trava sempre disse "e ela vem ANTES do débito",
    // mas o débito tinha migrado para cá e a promessa virou mentira. O preço
    // disso, medido em 02/09 na conta do albertopopacristian (chegou pelo
    // TAAFT, conta com 62 SEGUNDOS de vida): pediu 60s com 40s de fala, o
    // guard recusou — e no caminho até a recusa os 25 créditos foram
    // DEBITADOS, o teto do reverse trial foi somado, a conta foi carimbada
    // `trial_expired` por `credit_cap`, e só então tudo foi estornado e o
    // trial revivido. Três eventos de dinheiro e um "seu trial acabou" para
    // alguém que nunca chegou a renderizar nada. Ele foi olhar o preço e sumiu.
    //
    // Com o débito aqui embaixo, a recusa didática não toca em crédito nenhum:
    // não há débito, não há estorno, não há `trial_expired`, não há
    // `narration_guard_blocked` com `refunded:true`. O claim continua sendo
    // liberado pelo mesmo caminho de sempre.

    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — load only from the paid intent owned by this user.
    const filmCompleteId = (body as unknown as Record<string, unknown>).film_complete_id
    const qualidadeHerdada = typeof filmCompleteId === 'string' ? await loadFilmCompleteQuality(cinematicAdmin, user.id, filmCompleteId, generationId) : null
    if (typeof filmCompleteId === 'string' && !qualidadeHerdada) {
      await releaseBirthClaim('film_complete_quality_unavailable')
      return NextResponse.json({ error: 'The original film references could not be loaded. Please retry this same film.', reason: 'film_complete_quality_unavailable', charged: false }, { status: 409 })
    }
    // KINEO-JUIZ-ESTADOS-3010 — evidence is frozen into the existing signed response; no financial change.
    const stillDecisionReports: RelatoCriticoStill[] = []
    const stillDecisionExtras: EvidenciaStillFinal[] = []
    let qualitySnapshot: FilmQualitySnapshot | null = null
    const registrarJuizPlano = (v: JuizPlanoVeredito) => writeServerEvent({ name: JUIZ_PLANO_EVENT, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, dry_run: body.dry_run === true, ...v } }) // KINEO-JUIZ-PLANO-0111 — evento juiz_plano_verdict, UMA vez por filme, gravado depois da resposta (waitUntil); dry_run só no ensaio de $0 (dry_run:'stills' não chega ao juiz no clássico e no hollywood é render pago); só o veredito (citações ≤ 120 caracteres), nunca vai ao cliente
    let personagemRelatoFinal: RelatoPersonagem | null = null // KINEO-META95-PERSONAGEM-2010 — o relato da folha (contagens, vereditos, custo), preenchido no bloco da folha; null = nada entra na resposta
    let elencoTravaRelato: RelatoElencoTrava | null = null // KINEO-ELENCO-TRAVA-0311 — por cena: quem está, a referência que a cena teve (ok/retry_ok/vizinha/texto_ficha), as folhas e o prompt do still com folha — o portão do filme grátis lê do claim assinado
    const publishCinematicResponse = async (
      response: Record<string, unknown>,
      requestIds: CinematicRequestId[],
      models: string[],
    ): Promise<NextResponse> => {
      // KINEO-QUALIDADE-TODOS-MOTORES-2910 — resume keeps its actual snapshot; detach arrays before signing while judges finish.
      const snapshot = readFilmQualitySnapshot(response.quality_snapshot) ?? readFilmQualitySnapshot(qualitySnapshot)
      response = { ...response, submission_uncertain: cinematicSubmissionUncertain, ...(snapshot ? { quality_snapshot: snapshot } : {}) }
      // KINEO-JUIZ-ESTADOS-3010 — the actual dispatched URL wins over a late replacement or discarded sheet.
      response = { ...response, still_critic: relatoStillNoClaim(response, stillDecisionReports, stillDecisionExtras) }
      if (snapshot) snapshot.approvedStills = snapshot.approvedStills.filter(s => {
        const judged = [...stillDecisionReports].reverse().flatMap(r => [...r.tentativas].reverse()).find(t => t.url === s.url)
        return !judged || judged.veredito === 'PASS'
      })
      if (personagemRelatoFinal) response = { ...response, personagem: personagemRelatoFinal } // KINEO-META95-PERSONAGEM-2010 — só com a folha ligada (sem ela, resposta e hash de sempre)
      if (elencoTravaRelato) response = { ...response, elenco_trava: elencoTravaRelato } // KINEO-ELENCO-TRAVA-0311 — só com a folha ligada; assinado junto do claim (o portão refaz o still da cena com a folha)
      // [TRAVA 8.2 — Tarefa 0 do pedido de 01/10] KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01 — a sobretaxa que o `cost` somou vai ASSINADA na resposta do claim (hash + assinatura):
      // o /api/compose confere filme + ESTE número, sem recalcular. Sem estrela, nada entra (resposta e hash de sempre). [KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01]
      if (estrelaAtiva) response = { ...response, estrela_sobretaxa_cr: estrelaSobretaxaDe(duracaoCobrada) } // KINEO-ESTRELA-SOBRETAXA-ASSINADA-2026-10-01
      if (hd1080Decisao.ligado) response = { ...response, hd_1080_sobretaxa_cr: hd1080SobretaxaDe(duracaoCobrada) } // KINEO-HD1080-2412 — a montagem confere o preço com este número assinado
      cinematicSubmissionCache.set(cacheKey, {
        fingerprint: claimFingerprint,
        creditCost: cost,
        quality: claimQuality,
        engine: claimEngine,
        response,
        requestIds,
        models,
        expiresAt: Date.now() + 10 * 60 * 1000,
      })
      const completed = await completeCinematicClaim({
        db: cinematicAdmin,
        secret: serviceRoleKey,
        userId: user.id,
        generationId,
        fingerprint: claimFingerprint,
        creditCost: cost,
        quality: claimQuality,
        engine: claimEngine,
        response,
        falRequestIds: requestIds,
        falModels: models,
      })
      if (!completed.ok) {
        console.error('[cinematic] accepted provider claim publication failed:', completed.error)
        return NextResponse.json(
          { error: 'Your AI scenes are safe while we finalize the submission.', pending: true, retry_after_ms: 2500 },
          { status: 503 },
        )
      }
      return settleDebitAndRespond(completed.claim, response)
    }

    // KINEO-DEGRAU-2026-09-03 — `parsedScript`, `userSaysVerbatim` e `verbatim`
    // são decididos lá em cima, logo depois de `hollywoodPath` (o degrau
    // precisa deles ANTES do custo). A trava abaixo lê os mesmos valores.
    // Quando o degrau desceu a duração, `fit.ok` abaixo é verdadeiro por
    // construção (a função verifica a régua no alvo descido) e a trava passa
    // sem tocar em nada; ela continua sendo a rede para tudo que NÃO desceu.

    // ═══ KINEO-NARRACAO-ENCHE-2026-08-22 — A TRAVA, E ELA VEM ANTES DO DÉBITO ══
    //
    // O caso que mandou construir isto: o fundador reprovou um Kling 3 de 70s
    // cujo roteiro tinha 402 caracteres (73 palavras ≈ 32s de fala). Medido
    // quadro a quadro: luminância NUNCA abaixo de 44 (não havia apagão de
    // imagem, nunca houve) e ~28s de déficit de narração. O nome "apagão"
    // atrasou o diagnóstico por duas rodadas.
    //
    // A poda de cenas mudas (KINEO-CENA-MUDA, mais abaixo) conserta o SINTOMA:
    // o filme sai íntegro, só que curto. Esta trava ataca a CAUSA — e ela tem
    // de vir aqui, ANTES de `generate-video-cinematic` debitar. Um filme
    // Hollywood custa 150 créditos; entregar 28 segundos mudos por esse preço,
    // e só descobrir 6 minutos depois, é o pior desfecho possível para os dois
    // lados. Recusar em 200ms com um número acionável é o melhor.
    //
    // ⚠️ SÓ VALE PARA O CAMINHO VERBATIM, e isso é deliberado: ali o texto é do
    // USUÁRIO e nós não podemos reescrevê-lo (Contrato C1), então a única saída
    // honesta é ele decidir — escrever mais, ou aceitar um vídeo mais curto. No
    // caminho automático quem escreve é o nosso gerador, e a correção certa lá
    // é ele produzir o tamanho certo, não recusar o pedido da pessoa.
    // KINEO-FALA-DOS-PERSONAGENS-2511 [CEO 25/11] o roteiro FALADO no formato (12 a 45 palavras ditas) não passa pela cobertura do filme narrado (nem pelo resgate e
    // pela duração que segue o roteiro): a voz é do motor e o tempo dos planos sai das palavras. Fora disso, o bloco de sempre.
    const faladoNoPortao2511 = typeof roteiroFaladoNoPortao2511 === 'function' && typeof faladoPedido2511 !== 'undefined' && faladoPedido2511 === true && roteiroFaladoNoPortao2511({ voiceMode: (body as { voice_mode?: unknown }).voice_mode, ligada: true, ingles: true, secoes: parsedScript.segments.map((s) => s.voiceover), ...(typeof PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 === 'number' && !contaDaCasaExata2511(user.email) ? { piso: PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 } : {}) })
    // KINEO-FALA-PARA-CLIENTE-2611 [CEO 26/11, decisão A] o CLIENTE com o roteiro FALADO no formato e menos de 29 palavras ditas = o 422 do narrado, ANTES de despachar
    // (a régua do narrado mediria os rótulos "Nome:" como palavras e deixaria passar um falado que, na queda, sai curto). A casa segue no piso de 12.
    if (typeof falasDoRoteiroSemElenco2511 === 'function' && typeof faladoPedido2511 !== 'undefined' && faladoPedido2511 === true && !faladoNoPortao2511 && !contaDaCasaExata2511(user.email)) {
      const falas2611 = falasDoRoteiroSemElenco2511(parsedScript.segments.map((s) => s.voiceover))
      if (falas2611 && falas2611.palavras < PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611) {
        // [revisora 52b12696, volta] o claim de nascimento já existe (pendente) aqui: o 422 o devolve, como o 422 do narrado logo abaixo (KINEO-GUARD-DEVOLVE-2026-08-25);
        // sem isto, a nova tentativa na mesma geração levava 409 "already being submitted" até o claim expirar. Nada foi cobrado.
        await releaseBirthClaim('fala_curta_cliente_no_charge')
        return NextResponse.json({
        error: `Your dialogue has ${falas2611.palavras} spoken words; a 15-second talking film needs at least ${PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611}. Add a line or two so the characters fill the film.`,
        narrationTooShort: true, reason: 'fala_curta_cliente', missingWords: PALAVRAS_MIN_NO_FILME_FALADO_CLIENTE_2611 - falas2611.palavras, suggestedDuration: 0,
      }, { status: 422 })
      }
    }
    // KINEO-DIALOGO-VIRA-FALA-2412 — quem fala sai do PRÓPRIO roteiro (idade e aparência na marca). Se o filme não pode sair falado e a tela sabe
    // perguntar (dialogue_or_ask), ela pergunta AGORA: nada foi despachado nem cobrado. Sem o campo, ou na conta da casa, o de sempre.
    // KINEO-DESENHO-FALA-PUBLICO-2412 — este filme é desenho em que quem não é gente pode falar? Uma decisão só, lida aqui, na folha, no envio e no ensaio.
    const desenhado2412 = typeof bichoNoFilme2412 === 'function' && drawnFilm2412(textoDoLook(prompt, body.original_idea), explicitFilmLook, styleSuffix)
    const bichoDoFilme2412 = typeof bichoNoFilme2412 === 'function' && bichoNoFilme2412(user.email, desenhado2412)
    let elencoFalado2412 = typeof elencoDoDialogo2412 === 'function' && typeof faladoPedido2511 !== 'undefined' && faladoPedido2511 === true && !qualidadeHerdada && !estrelaAtiva
      ? elencoDoDialogo2412(parsedScript.segments, [prompt, pedidoDoCliente ?? ''].join('\n'), bichoDoFilme2412 ? { estilizado: desenhado2412 } : null /* KINEO-BICHO-FALA-2412 */) : null
    // KINEO-DESENHO-FALA-PUBLICO-2412 — a régua que barraria a folha depois da cobrança é lida agora: a pergunta vem antes, sem débito.
    if (typeof recusaDaFolha2412 === 'function' && bichoDoFilme2412 && !contaDaCasaExata2511(user.email) && elencoFalado2412 && 'elenco' in elencoFalado2412) {
      const recusa2412 = recusaDaFolha2412(elencoFalado2412.elenco, [prompt, pedidoDoCliente ?? ''].join('\n'), desenhado2412)
      if (recusa2412) elencoFalado2412 = { motivo: motivoDaFolha2412(recusa2412) }
      else if (filhoteNoPedido2412(elencoFalado2412.elenco, pedidoDoCliente ?? prompt)) elencoFalado2412 = { motivo: 'menor' }
    }
    // As falas passam pela moderação (grátis) ainda antes da cobrança; a conferência de antes do envio continua lá.
    let falaBarrada2412: 'blocked' | 'engine' | null = null
    if (bichoDoFilme2412 && !contaDaCasaExata2511(user.email) && (body as { dialogue_or_ask?: unknown }).dialogue_or_ask === true && elencoFalado2412 && 'elenco' in elencoFalado2412) {
      const crivo2412 = await moderateContent({ surface: 'script', stage: 'input', userId: user.id, text: parsedScript.segments.map((s) => s.voiceover).join('\n'), meta: { route: 'generate-video-cinematic', check: 'desenho_falado_2412', generation_id: generationId } }).catch(() => ({ ok: false as const, reason: 'unavailable' as const }))
      if (!crivo2412.ok) falaBarrada2412 = crivo2412.reason === 'unavailable' ? 'engine' : 'blocked'
    }
    if ((body as { dialogue_or_ask?: unknown }).dialogue_or_ask === true && (body as { voice_mode?: unknown }).voice_mode === 'characters' && !qualidadeHerdada && !contaDaCasaExata2511(user.email)
      && (!elencoFalado2412 || 'motivo' in elencoFalado2412 || !personagem.ativo || (typeof falaBarrada2412 !== 'undefined' && falaBarrada2412))) {
      const motivo = typeof falaBarrada2412 !== 'undefined' && falaBarrada2412 ? 'fala_moderada' : elencoFalado2412 && 'motivo' in elencoFalado2412 ? elencoFalado2412.motivo : narrationLanguage.language === 'en' ? 'estilo' : 'lingua' // sem elenco = o servidor nem abriu a fala (outra língua, desenho, estrela ou sem rosto)
      const bichoEmFoto2412 = motivo === 'sem_descricao' && !bichoDoFilme2412 && typeof bichoForaDoDesenho2412 === 'function' && bichoForaDoDesenho2412(parsedScript.segments, [prompt, pedidoDoCliente ?? ''].join('\n')) // KINEO-DESENHO-FALA-PUBLICO-2412
      const razao = perguntaDaFala2412.razao ? lerRazaoDaTela2412(perguntaDaFala2412.razao) : typeof falaBarrada2412 !== 'undefined' && falaBarrada2412 ? falaBarrada2412 : bichoEmFoto2412 ? 'animal' : razaoDaTela2412(motivo)
      await releaseBirthClaim('dialogue_not_possible_no_charge')
      void writeServerEvent({ name: 'dialogue_not_possible', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, versao: DIALOGO_VIRA_2412_VERSAO, razao, motivo } }).catch(() => false)
      return NextResponse.json({ error: 'The characters cannot speak in this film. Nothing was charged.', reason: 'dialogue_not_possible', dialogueUnavailable: razao }, { status: 422 })
    }
    if (verbatim && parsedScript.narration && !paidKling4 && !faladoNoPortao2511) {
      let fit = narrationFitAt(parsedScript.narration, duration, narrationRate)
      // FALA-GRATIS-ANTES-2312 — no filme de 15 s, poucas palavras compridas enchem a voz: sem isto, quem encurta até o número que a recusa da fala longa sugere ouviria "curto demais".
      if (!fit.ok && duration === SEEDANCE_SHORT_SECONDS && isSeedance15(typeof body.engine === 'string' ? body.engine : null) && letrasEnchem(parsedScript.narration, duration * minCoverageFor(duration))) fit = { ...fit, ok: true, missingWords: 0 }
      // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 — a duração curta que o MOTOR oferece (15 s; 30 s na
      // [KINEO-DURACOES-CURTAS-2026-09-29] hollywood — lib/durationByEngine supportedDurationsFor) não é "alvo fantasma": sem isto o resgate/aterrissagem abaixo trocava o
      // [KINEO-DURACOES-CURTAS-2026-09-29] 15 pedido por 35 só para escrever a recusa ("you asked for a 35-second video" a quem pediu 15). Fora dos curtos, a lista de sempre.
      const oferecidasDoPortao: readonly number[] = !SUPPORTED_DURATIONS.includes(duration as (typeof SUPPORTED_DURATIONS)[number]) && supportedDurationsFor(typeof body.engine === 'string' ? body.engine : null).includes(duration) ? [...SUPPORTED_DURATIONS, duration] : SUPPORTED_DURATIONS // KINEO-DURACOES-CURTAS-2026-09-29
      // ═══ sprint-v1v4 #20 — NAO RECUSE POR UM NUMERO QUE ELA NAO ESCOLHEU ═══
      // 11 das 15 recusas de narracao em 14 dias mediram o roteiro contra 45s,
      // e 45 nao existe no seletor (35/60/90) desde 20/08. Antes de recusar, o
      // servidor pergunta se o alvo e um alvo que o produto OFERECE. Se nao e,
      // troca pelo maior alvo REAL que a fala enche e segue. Nada de preco,
      // credito ou plano muda (engineCost nao olha duracao). Detalhes e a
      // prova de zero-regressao no cabecalho de lib/durationGhost.ts.
      const resgate = deveResgatar({
        fitOk: fit.ok,
        alvoPedido: duration,
        falaSegundos: fit.speech,
        oferecidas: oferecidasDoPortao, // KINEO-DURACOES-CURTAS-2026-09-29
        maiorQueCabe: largestFittingDuration(fit.speech),
      })
      if (resgate) {
        duration = resgate.alvo
        fit = narrationFitAt(parsedScript.narration, duration, narrationRate)
        console.warn(
          `[narracao] ALVO FANTASMA RESGATADO: pedido ${resgate.fantasma}s nao existe no seletor ` +
          `(${SUPPORTED_DURATIONS.join('/')}); ${resgate.fala}s de fala -> alvo ${resgate.alvo}s.`,
        )
        // Evento com nome proprio: sem isto o resgate seria invisivel e nao
        // haveria como provar (ou desmentir) que ele converteu parede em video.
        try {
          await cinematicAdmin.from('events').insert({
            user_id: user.id,
            name: 'duration_ghost_rescued',
            path: '/api/generate-video-cinematic',
            metadata: {
              ghost_seconds: resgate.fantasma,
              rescued_to_seconds: resgate.alvo,
              speech_seconds: resgate.fala,
              still_short: !fit.ok,
            },
          })
        } catch { /* telemetria nunca derruba a resposta */ }
      }
      // ═══ sprint-v1v4 #39 — SE NADA CABE, ATERRISSA NO PISO ANTES DE RECUSAR ═
      // O resgate acima so age quando ALGUMA duracao do seletor cabe. Quando
      // nenhuma cabe ele devolve null, e ate hoje a recusa saia medida contra o
      // fantasma: houh70985 (01/09 18:00 UTC) ouviu que faltavam 23 palavras
      // para 45s quando, contra os 35s que o produto realmente vende, faltava
      // UMA. A aterrissagem nao aprova nada — `fit` continua reprovado, por
      // construcao — mas o numero da mensagem, o `missing_words` que viaja para
      // o expansor e a duracao do render passam a ser os reais.
      if (!fit.ok) {
        const pouso = deveAterrissar({
          fitOk: fit.ok,
          alvoPedido: duration,
          falaSegundos: fit.speech,
          oferecidas: oferecidasDoPortao, // KINEO-DURACOES-CURTAS-2026-09-29
          maiorQueCabe: largestFittingDuration(fit.speech),
        })
        if (pouso) {
          const faltavamAntes = fit.missingWords
          duration = pouso.alvo
          fit = narrationFitAt(parsedScript.narration, duration, narrationRate)
          console.warn(
            `[narracao] ATERRISSOU NO PISO: alvo ${pouso.fantasma}s nao existe no seletor e ` +
            `nenhuma duracao cabe em ${pouso.fala}s de fala; medindo contra o piso ${pouso.alvo}s ` +
            `(faltavam ${faltavamAntes} palavras, faltam ${fit.missingWords}).`,
          )
          try {
            await cinematicAdmin.from('events').insert({
              user_id: user.id,
              name: 'duration_ghost_floored',
              path: '/api/generate-video-cinematic',
              metadata: {
                ghost_seconds: pouso.fantasma,
                floored_to_seconds: pouso.alvo,
                speech_seconds: pouso.fala,
                missing_words_before: faltavamAntes,
                missing_words_after: fit.missingWords,
                // Tripwire do contrato: aterrissar NUNCA pode aprovar. Se isto
                // vier true uma vez, a prova do cabecalho esta errada.
                unblocked: fit.ok,
              },
            })
          } catch { /* telemetria nunca derruba a resposta */ }
        }
      }
      // KINEO-DURACAO-SEGUE-O-ROTEIRO-2026-09-19 — roteiro da própria pessoa (este bloco só roda em verbatim) e
      // uma duração do seletor cabe na fala → desce e renderiza, em vez de recusar e pedir palavras. Caso Axel:
      // 34 s de fala, seletor em 60 s, duas recusas sem filme. Ver lib/durationFollowsScript.ts.
      if (!fit.ok) {
        const seguir = decideDurationFollowsScript({
          fitOk: fit.ok,
          ownScript: true,
          requestedSeconds: duration,
          speechSeconds: fit.speech,
          largestFitting: largestFittingDuration(fit.speech),
          floorSeconds: hollywoodPath ? AUTOFIT_DOWN_FLOOR_SECONDS_HOLLYWOOD : 15,
          capacidade: { fator: CAPACIDADE_NATURAL_DA_VOZ_1112, duracoes: SUPPORTED_DURATIONS }, // KINEO-FIM-INTEIRO-1112 — nunca descer para baixo da fala (b6513e02: 51 s de fala num filme de 35 s)
        })
        // Standard episodes keep their chosen length. Fall through to the existing
        // pre-debit editor choices unless the caller expressly accepts a shorter cut.
        const keepSelection = costQuality === 'cinematic_ai' && !wantsKling && !wantsVeo && !wantsSora &&
          isMultiBlockDuration(requestedDuration) && body.allow_shorter_duration !== true
        if (seguir && !keepSelection) {
          const faltavam = fit.missingWords
          duration = seguir.to
          fit = narrationFitAt(parsedScript.narration, duration, narrationRate)
          if (seguir.cabePelaVoz === true && !fit.ok) fit = { ...fit, ok: true, missingWords: 0 } // KINEO-FIM-INTEIRO-1112 — a fala inteira cabe; o resto é imagem (passar do alvo é bom, cortar o fim nunca)
          console.warn(`[narracao] DURACAO SEGUE O ROTEIRO: ${seguir.speechSeconds}s de fala, seletor em ${seguir.from}s → filme de ${seguir.to}s (faltavam ${faltavam} palavras; agora ${fit.ok ? 'cabe' : 'ainda falta'}).`)
          try {
            await cinematicAdmin.from('events').insert({
              user_id: user.id,
              name: DURATION_FOLLOWED_SCRIPT_EVENT,
              path: '/api/generate-video-cinematic',
              metadata: { version: seguir.version, from_seconds: seguir.from, to_seconds: seguir.to, speech_seconds: seguir.speechSeconds, missing_words_before: faltavam, fits_now: fit.ok, engine: body.engine ?? null, cabe_pela_voz: seguir.cabePelaVoz === true /* KINEO-FIM-INTEIRO-1112 */ },
            })
          } catch { /* telemetria nunca derruba a resposta */ }
        }
      }
      if (!fit.ok) {
        // ═══ KINEO-GUARD-DEVOLVE-2026-08-25 — O GUARD COBRAVA E NÃO DEVOLVIA ═══
        // O comentário acima dizia "antes do débito", mas o claim+débito
        // migraram para ANTES deste ponto (linha ~1448) e a promessa
        // envelheceu virando prisão: pedrohscordeiro (trial de 25cr, 25/08
        // 14:03) escreveu roteiro de 25s, pediu 35s, levou o 422 educativo —
        // e ficou com 12cr PRESOS num claim pending eterno, que o painel
        // ainda mostrava como "RENDERING". Primeiro contato com o produto:
        // metade do trial confiscada por uma recusa didática. O release é o
        // mesmo caminho do dry-run/FAILFAST: estorna e libera na hora.
        await releaseBirthClaim('narration_too_short_no_charge')
        // N1 16/11: o histórico contém só recusas ANTERIORES. Ler depois do insert
        // abaixo fazia a primeira recusa contar como duas (corpus real de 30 dias).
        // A leitura é best-effort dentro de historicoDeParedes; não altera o portão.
        const agoraEsp = Date.now()
        const historicoGuard = await historicoDeParedes(cinematicAdmin, user.id, agoraEsp)
        // KINEO-GUARD-VISIVEL-2026-08-25 (fundador: "isso precisa refletir pra
        // mim no adm") — o bloqueio educativo ganha um evento com NOME próprio,
        // porque o /admin/live só enxerga nomes: sem isto, o guard aparecia
        // como um FAILED genérico + RENDERING eterno, ilegível. Fire-and-forget.
        try {
          await cinematicAdmin.from('events').insert({
            user_id: user.id,
            name: 'narration_guard_blocked',
            path: '/api/generate-video-cinematic',
            // KINEO-DEBITO-DEPOIS-DA-TRAVA-2026-09-02 — `refunded` era `true`
            // chumbado. Agora a trava roda ANTES do débito, então o normal é
            // NÃO ter havido cobrança nenhuma: o campo passa a dizer a verdade
            // (`charged` é o que o claim registrou de fato) e `refunded` só é
            // true se, por algum caminho, o débito tiver acontecido antes.
            metadata: {
              speech_seconds: Math.round(fit.speech),
              target_seconds: duration,
              missing_words: fit.missingWords,
              charged: activeBirthClaim?.debitConfirmed === true,
              refunded: activeBirthClaim?.debitConfirmed === true,
            },
          })
        } catch { /* telemetria nunca derruba a resposta */ }
        console.warn(
          `[narracao] RECUSADO (claim liberado, crédito devolvido): ${Math.round(fit.speech)}s de fala para ` +
          `alvo de ${duration}s (cobertura ${(fit.coverage * 100).toFixed(0)}%, ` +
          `mínimo ${(MIN_COVERAGE * 100).toFixed(0)}%).`,
        )
        // ═══ sprint-v1v4 #22 — ESTA RECUSA SABE SE JA HOUVE OUTRA ═══════════
        // Medido: 154 das 283 falhas de 30d aconteceram a menos de CINCO
        // minutos da falha anterior da mesma pessoa, e quem falha 3+ vezes faz
        // 0,66 videos contra 1,29 de quem falha uma. A segunda mensagem
        // repetia a licao da primeira — que ja tinha se provado inutil.
        // Best-effort integral: qualquer tropeco devolve a mensagem de hoje,
        // byte a byte. Posicao 1 (a maioria) tambem devolve a de hoje.
        const msgGuard = narrationTooShortMessage(fit, SUPPORTED_DURATIONS)
        let espiralGuard: ReturnType<typeof avaliarEspiral> = null
        try {
          espiralGuard = avaliarEspiral({
            historico: historicoGuard,
            paredeAtual: 'narracao_curta',
            agora: agoraEsp,
          })
          if (espiralGuard) {
            await cinematicAdmin.from('events').insert({
              user_id: user.id,
              name: 'refusal_spiral',
              path: '/api/generate-video-cinematic',
              metadata: {
                posicao: espiralGuard.posicao,
                parede: espiralGuard.parede,
                parede_anterior: espiralGuard.paredeAnterior,
                mesma_parede: espiralGuard.mesmaParede,
                minutos_desde_ultima: espiralGuard.minutosDesdeUltima,
                paredes: espiralGuard.paredes,
                sufixo_entregue: espiralGuard.sufixo !== null,
              },
            })
          }
        } catch { /* espiral nunca derruba nem atrasa a recusa */ }
        return NextResponse.json(
          {
            error: mensagemComEspiral(msgGuard, espiralGuard),
            narrationTooShort: true,
            // A UI usa estes para oferecer o botão "usar Xs" sem a pessoa ter
            // de fazer conta nenhuma.
            speechSeconds: Math.round(fit.speech),
            // sprint-v1v4 #11 — era um arredondamento cru para multiplo de 5,
            // que podia (a) nao existir no seletor e (b) nem passar na regua:
            // com 11s de fala isto devolvia 15s, e 11/15 = 73% seria recusado
            // outra vez. Agora e a maior duracao DO SELETOR que a fala enche,
            // ou 0 (a UI ja trata 0 como 'nao ha botao honesto').
            suggestedDuration: largestFittingDuration(fit.speech) ?? 0,
            missingWords: fit.missingWords,
            // KINEO-REGUA-DO-PORTAO-0812 — a régua desta recusa; a expansão mede com ela (lib/gateRuler0812.ts).
            wordsPerSecond: narrationRate.wordsPerSecond,
          },
          { status: 422 },
        )
      }
    }

    // ═══ KINEO-DEBITO-DEPOIS-DA-TRAVA-2026-09-02 ════════════════════════════
    // Este bloco vivia ~60 linhas acima, ANTES da trava de narração (ver a nota
    // no lugar de onde ele saiu). O valor cobrado é o MESMO `cost` calculado na
    // linha ~1386 a partir da duração PEDIDA — o resgate de alvo fantasma acima
    // pode ter mudado `duration`, e mudar o preço aqui quebraria o contrato de
    // custo que o claim assinou e que o /api/compose confere (regressão de
    // 02/09 de manhã: "clips do not match"). Preço não muda; só a ORDEM mudou.
    //
    // Close the gap between an in-memory/events hold and every other debit
    // route. The database RPC atomically spends this generation's credits
    // before OpenAI/Fal work begins; concurrent spenders cannot double-use the
    // same balance. The deterministic key makes retries safe.
    // Resolve eligibility once, after duration adjustments and claim replay, before the first debit.
    const requestedFilmAspect = aspectRequested
    const seedanceShortFilm = duration === SEEDANCE_SHORT_SECONDS && isSeedance15(typeof body.engine === 'string' ? body.engine : null) && !wantsKling && !wantsVeo && !wantsSora
    let kling4TrialCandidate = false
    let retomadaSemH3_1012 = false // KINEO-RETOMADA-SEM-H3-1012 — a retomada do robô do filme grátis: esteira Gemini → Kling 4 sem o razão do grátis e NUNCA o H3 (lib/kling4GratisTeto.ts)
    const refDoDebito1412 = (job: string) => `cinematic-${cinematicClaimId(user.id, job)}` // KINEO-NOVA-TENTATIVA-GRATIS-1412 — a referência do débito de um pedido desta conta (a mesma de billingReference)
    let novaTentativa1412 = false // KINEO-NOVA-TENTATIVA-GRATIS-1412 [dono 14/12: "Sim, opção A"] — a conta grátis barrada pelo teto de 24 h depois de falha nossa (reservas da janela todas estornadas) segue no filme grátis de sempre (lib/kling4GratisNovaTentativa1412.ts)
    const prior0212: { filmes: number | null; debitos: number | null; barrado: boolean } = { filmes: null, debitos: null, barrado: false } // KINEO-FILME-15S-SEM-H3-0212 — a contagem que o grátis já faz (nenhuma leitura nova)
    // KINEO-K4-GRATIS-20S-1711 — o ensaio do fundador: `k4_gratis_ensaio: true` de conta isDryRunAccount põe ESTE pedido no caminho do Kling 4 grátis
    // (mesmo com filmes e plano na conta, e também com dry_run) e com o teto de KLING4_TRIAL_MAX_SECONDS_ENSAIO. Qualquer outra conta: ignorado.
    const k4GratisEnsaio = body.k4_gratis_ensaio === true && isDryRunAccount(user.email) // KINEO-K4-GRATIS-20S-1711
    const k4GratisMaxSeconds = k4GratisEnsaio ? KLING4_TRIAL_MAX_SECONDS_ENSAIO : KLING4_TRIAL_MAX_SECONDS // KINEO-K4-GRATIS-20S-1711 — 15 = hoje
    if (k4GratisEnsaio && KLING4_TRIAL_LIVE && seedanceShortFilm && !kidsPedidoAdmitido) { kling4TrialCandidate = true; aspectRequested = '9:16' } // KINEO-K4-GRATIS-20S-1711
    else if (typeof contaDaCasaNoEnsaio2412 !== 'undefined' && contaDaCasaNoEnsaio2412 && KLING4_TRIAL_LIVE && seedanceShortFilm && !kidsPedidoAdmitido) { kling4TrialCandidate = true; aspectRequested = '9:16' } // KINEO-DESENHO-FALA-PUBLICO-2412 — o ensaio como cliente supõe a conta com direito ao filme; só dry_run chega aqui
    else if (KLING4_TRIAL_LIVE && seedanceShortFilm && !isPaidUser && currentProfile.has_paid !== true &&
        !PAID_PLANS.has(currentPlan) && !kidsPedidoAdmitido &&
        (trialActive || regionFreeFilmAdmitted || freeWeeklyAdmitted) && !body.dry_run) {
      try {
        const [films, debits] = await Promise.all([
          cinematicAdmin.from('videos').select('id', { count: 'exact', head: true })
            .eq('user_id', user.id).neq('status', 'failed'),
          cinematicAdmin.from('credit_debits').select('render_id', { count: 'exact', head: true })
            .eq('user_id', user.id).like('render_id', 'cinematic-%').is('refunded_at', null)
            .neq('render_id', billingReference),
        ])
        kling4TrialCandidate = kling4TrialEligible({ paid: isPaidUser, admitted: true, shortFilm: seedanceShortFilm,
          priorFilms: films.error ? null : films.count, priorDebits: debits.error ? null : debits.count })
        prior0212.filmes = films.error ? null : films.count ?? null; prior0212.debitos = debits.error ? null : debits.count ?? null // KINEO-FILME-15S-SEM-H3-0212
      } catch { /* Unproven first film keeps Seedance, with no paid Kling request. */ }
      prior0212.barrado = kling4TrialCandidate // KINEO-FILME-15S-SEM-H3-0212 — elegível ao grátis: se a trava ou o teto abaixo o tirarem, fica FORA da porta nova (antifraude intocada)
      if (kling4TrialCandidate) kling4TrialCandidate = await kling4GratisPassaNaTrava(cinematicAdmin, { userId: user.id, email: user.email }) // KINEO-TRAVA-K4-GRATIS-1111 — "+", relay, aparelho repetido ou caixa repetida: o MESMO filme grátis, no motor barato (lib/kling4GratisTrava.ts)
      const passouNaTrava1412 = kling4TrialCandidate // KINEO-NOVA-TENTATIVA-GRATIS-1412 — só quem passou na trava antifraude pode ganhar a nova tentativa (abaixo, depois do teto)
      retomadaSemH3_1012 = kling4TrialCandidate && retomadaDoGratisSemH3_1012(kling4TetoEhRobo({ modoServico: isServiceJob, generationId })); if (kling4TrialCandidate) kling4TrialCandidate = await kling4GratisDentroDoTeto(cinematicAdmin, { userId: user.id, email: user.email, generationId, modoServico: isServiceJob, pago: isPaidUser }); retomadaSemH3_1012 = retomadaSemH3_1012 && !kling4TrialCandidate; if (retomadaSemH3_1012) kling4TrialCandidate = true // KINEO-RETOMADA-SEM-H3-1012 — o robô passou na trava e o teto o tirou do razão (regra (a)): segue candidato à esteira do grátis, com a reserva sem razão abaixo e sem H3 · KINEO-TETO-K4-GRATIS-1111 — retomada do robô da fila ou 2º envio em 24 h (conta ou aparelho): o MESMO filme grátis, no motor barato (lib/kling4GratisTeto.ts)
      if (!kling4TrialCandidate && passouNaTrava1412 && !retomadaSemH3_1012 && typeof novaTentativaDoGratis1412 === 'function') { novaTentativa1412 = await novaTentativaDoGratis1412(cinematicAdmin, { userId: user.id, email: user.email, generationId, modoServico: isServiceJob, pago: isPaidUser, refDoDebito: refDoDebito1412 }); if (novaTentativa1412) kling4TrialCandidate = true } // KINEO-NOVA-TENTATIVA-GRATIS-1412 — o teto de 24 h barrou e TODA reserva da janela foi estornada (falha nossa): o MESMO filme grátis, até 2 novas tentativas por conta, com a reserva no razão do dia (US$ 60) · typeof: as fatias dos guardiões
      if (kling4TrialCandidate) aspectRequested = '9:16'
    }
    // ═══ KINEO-FILME-15S-SEM-H3-0212 [dono 02/12, "Caminho A"] — o filme padrão de 15 s que ia direto ao H3 Turbo entra na esteira do grátis (Gemini → Kling 4 → reserva H3),
    // SEM o razão do filme grátis (a reserva desta porta não toca kling4_trial_films) e com o MESMO débito do filme padrão de 15 s (o `cost` acima não muda: 10 créditos desde 02/12). Chave 'off' = nada aqui.
    if (prior0212.barrado && kling4TrialCandidate) prior0212.barrado = false // KINEO-FILME-15S-SEM-H3-0212 — passou na trava e no teto: é o grátis de sempre
    const casaExata0212 = contaDaCasaExata2511(user.email) // KINEO-FILME-15S-SEM-H3-0212
    const hd1080_2412 = hd1080SobretaxaDe(duration) > 0 // KINEO-HD1080-2412 — só quem pagou por esta duração
    // KINEO-LONGO-JA-1112 G7 [CEO 11/12 15:40 + Fable] — o multibloco do cliente recebe os guias: cada guia continua decidido pela PRÓPRIA chave
    // (G7 OMNI_HERANCA_SEGUNDO_0812 'public' → herança do 1º e do 2º personagem em todo bloco; G1 e G3 'internal' → só a casa, como antes).
    // Antes: guias0812 = casaExata0212, e o cliente nunca chegava à chave do G7; o despacho da fala longa do assinante nem passava o campo.
    const porta0212Base: PortaDoFilme15s0212 | null = KLING4_TRIAL_LIVE ? portaDoFilme15s0212({ ligado: filme15sSemH3Ligado(FILME_15S_SEM_H3_0212, casaExata0212), filme15s: seedanceShortFilm, candidatoGratis: kling4TrialCandidate, // KINEO-FILME-15S-SEM-H3-0212
      desenhoInfantil: kidsPedidoAdmitido || desenhoInfantil.ativo /* KINEO-GEMINI-15S-PUBLICO-0212 [revisão 03/12, achado 3] — o template /kids-cartoon também fica fora da porta (só o preço mudou, não o motor) */, ensaioK4: k4GratisEnsaio, estrela: estrelaAtiva, aspecto: aspectRequested, casaExata: casaExata0212, pago: isPaidUser || currentProfile.has_paid === true || PAID_PLANS.has(currentPlan), // KINEO-FILME-15S-SEM-H3-0212
      admitidoGratis: trialActive || regionFreeFilmAdmitted || freeWeeklyAdmitted, filmesAntes: prior0212.filmes, debitosAntes: prior0212.debitos, barradoNaTrava: prior0212.barrado }) : null // KINEO-FILME-15S-SEM-H3-0212
    const fatia16s0612: PortaFatia16s0612 | null = !porta0212Base && KLING4_TRIAL_LIVE ? portaFatia16s0612({
      cartoonNarradoAssinante: desenhoInfantil.ativo && !kidsPedidoAdmitido && isPayingPlan(planVal) &&
        vozPedida2511(body) === 'narrador' && filme15sSemH3Ligado(FILME_15S_SEM_H3_0212, casaExata0212),
      casaExata: casaExata0212, filme15s: seedanceShortFilm, candidatoGratis: kling4TrialCandidate,
      desenhoInfantil: kidsPedidoAdmitido || desenhoInfantil.ativo, ensaioK4: k4GratisEnsaio, estrela: estrelaAtiva, aspecto: aspectRequested,
      pago: isPaidUser || currentProfile.has_paid === true || PAID_PLANS.has(currentPlan),
      admitidoGratis: trialActive || regionFreeFilmAdmitted || freeWeeklyAdmitted, filmesAntes: prior0212.filmes, debitosAntes: prior0212.debitos, barradoNaTrava: prior0212.barrado
    }) : null // KINEO-FATIA-16S-SEM-H3-0612
    const porta0212: PortaDoFilme15s0212 | null = porta0212Base ?? fatia16s0612?.porta ?? null // KINEO-FATIA-16S-SEM-H3-0612 — off/cliente = porta0212Base byte a byte
    if (porta0212) kling4TrialCandidate = true
    const ehStandardMultiBloco0612 = !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai' // KINEO-OMNI-PAGANTE-35S-0612
    const paganteAtivoMultiBloco0612 = isPayingPlan(planVal) // KINEO-OMNI-PAGANTE-35S-0612 — plano pago ativo no servidor (mesma fonte do débito, nunca do cliente)
    const viaMultiBloco0612 = resolverViaMultiBloco0612({ // KINEO-OMNI-PAGANTE-35S-0612 — casa via OMNI_MULTIBLOCO_0612='internal'; pagante 17..35 s 9:16 Standard narrador via OMNI_MULTIBLOCO_PAGANTE_35S_0612
      casaExata: casaExata0212,
      paganteAtivo: paganteAtivoMultiBloco0612,
      segundosAlvo: duration,
      aspecto: aspectRequested,
      ehStandard: ehStandardMultiBloco0612,
      estrelaAtiva,
      modoVoz: vozPedida2511(body),
    })
    if (ehStandardMultiBloco0612 && (!standardFilmSupported({
      seconds: duration, aspect: requestedFilmAspect,
      shortEligible: kling4TrialCandidate && aspectRequested === requestedFilmAspect,
      multiEligible: viaMultiBloco0612.ativa, star: estrelaAtiva,
    }) || (duration === 15 && await motorDoFilmeGratis2511(cinematicAdmin) === 'reserva'))) {
      await releaseBirthClaim('film_engine_unavailable')
      // A prior free-film check (account, device or admission) has already
      // refused this request. Changing aspect ratio cannot clear that gate.
      // Never disclose the specific check, promise an unlock time or retry.
      if (duration === 15 && prior0212.barrado && !kling4TrialCandidate && !isPaidUser) {
        return NextResponse.json({
          ...unavailableFilm, freeAttemptUnavailable: true,
          error: 'A free film is unavailable right now. No credits were used for this attempt. If your first film never arrived, contact Kineo support.',
        }, { status: 422 })
      }
      return NextResponse.json(unavailableFilm, { status: 422 })
    }

    // KINEO-DIALOGO-VIRA-FALA-2412 — só o caminho do Gemini fala: sem ele o filme sairia narrado. A última pergunta possível, ainda antes do débito.
    if ((body as { dialogue_or_ask?: unknown }).dialogue_or_ask === true && (body as { voice_mode?: unknown }).voice_mode === 'characters' && !contaDaCasaExata2511(user.email) && !kling4TrialCandidate) {
      await releaseBirthClaim('dialogue_no_engine_no_charge')
      void writeServerEvent({ name: 'dialogue_not_possible', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, versao: DIALOGO_VIRA_2412_VERSAO, razao: 'style', motivo: 'motor' } }).catch(() => false)
      return NextResponse.json({ error: 'The characters cannot speak in this film. Nothing was charged.', reason: 'dialogue_not_possible', dialogueUnavailable: 'style' }, { status: 422 })
    }
    const upfrontDebit = await ensureCinematicDebit(cost)
    if (!upfrontDebit.ok) {
      console.error('[cinematic] upfront debit failed:', upfrontDebit.error)
      await releaseBirthClaim('upfront_debit_rejected')
      return NextResponse.json(
        {
          error: upfrontDebit.insufficient
            ? `This generation needs ${cost} credits. Your available balance changed before it could start.`
            : 'Your credit charge could not be confirmed. Nothing was submitted.',
          needed: cost,
          balance: upfrontDebit.balance,
        },
        { status: upfrontDebit.insufficient ? 402 : 503 },
      )
    }
    if (activeBirthClaim) activeBirthClaim.debitConfirmed = true
    // KINEO-TRIAL-DOUBLECOUNT-2026-08-07 — o débito desta request está feito e
    // confirmado; settleDebitAndRespond() não precisa repetir o mesmo RPC.
    debitConfirmedThisRequest = { ok: true, balance: upfrontDebit.balance, insufficient: false, error: '' }
    // KINEO-SAIDA-REGIAO-2026-10-07 (a) — o filme grátis de região foi GASTO neste render (débito confirmado). Falha depois = estorno, e o filme volta.
    if (regionFreeFilmAdmitted) await writeServerEvent({ name: REGION_FREE_FILM_USED_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, quality: costQuality, seconds: duration, cost, balance_after: upfrontDebit.balance, country: paisDoRequest(req.headers) } }) // KINEO-SAIDA-REGIAO-2026-10-07

    // ═══ V2-PRECO-DA-DURACAO-ENTREGUE-2026-09-23 — autorização nominal do fundador ("vai v2 e v3", 23/09, trava 8.2) ═══
    // O `cost` é assinado no claim com a duração PEDIDA e não pode mudar aqui (KINEO-DEBITO-DEPOIS-DA-TRAVA: mudar o preço
    // quebra o contrato que o /api/compose confere — "clips do not match", 02/09). Mas "a duração segue o roteiro" e o
    // resgate de alvo fantasma podem ENCURTAR o filme depois do preço: caso axel.dickburt (19/09), Veo pedido a 60 s, filme de
    // 35 s, cobrado 100 em vez de 59 (reembolsado à mão em 23/09). Agora a diferença volta NA HORA, pelo mesmo RPC atômico
    // de crédito, uma vez por geração (evento com a referência de cobrança), sem tocar claim nem débito.
    // Limite conhecido e aceito: se este render ainda falhar depois e for estornado INTEIRO, a pessoa fica com a diferença
    // a mais (a favor dela, só no caso raro de filme encurtado + falha).
    if (duration < duracaoCobrada) {
      const precoEntregue = creditCostForDuration(costQuality, true, duration) + estrelaSobretaxaDe(duration) + hd1080SobretaxaDe(duration) // KINEO-ESTRELA-DO-FILME-2026-09-29: a estrela da duração entregue (a diferença dela volta junto)
      const diferenca = cost - precoEntregue
      if (diferenca > 0) {
        try {
          const { data: jaAjustado } = await cinematicAdmin
            .from('events').select('id').eq('user_id', user.id).eq('name', 'cinematic_duration_price_adjusted')
            .eq('metadata->>billing_reference', billingReference).limit(1)
          if (!jaAjustado || jaAjustado.length === 0) {
            const { error: ajusteErr } = await cinematicAdmin.rpc('add_video_credits', { p_user: user.id, p_amount: diferenca })
            if (ajusteErr) throw new Error(ajusteErr.message)
            void writeServerEvent({ name: 'cinematic_duration_price_adjusted', userId: user.id, path: '/api/generate-video-cinematic', metadata: { billing_reference: billingReference, engine: claimEngine, quality: costQuality, requested_seconds: duracaoCobrada, delivered_seconds: duration, charged: cost, delivered_price: precoEntregue, refunded: diferenca, version: 'v2_preco_da_duracao_entregue_20260923' } })
            console.log(`[cinematic] V2: filme ${duracaoCobrada}s → ${duration}s; devolvidos ${diferenca} cr (cobrado ${cost}, preço entregue ${precoEntregue})`)
          }
        } catch (e) {
          // Nunca derruba o render por causa do ajuste: fica registrado para conserto à mão.
          console.error('[cinematic] V2 ajuste de preço falhou:', e instanceof Error ? e.message : String(e))
          void writeServerEvent({ name: 'cinematic_duration_price_adjust_failed', userId: user.id, path: '/api/generate-video-cinematic', metadata: { billing_reference: billingReference, requested_seconds: duracaoCobrada, delivered_seconds: duration, owed: diferenca } })
        }
      }
    }

    // #442 — in verbatim mode the final video follows the SCRIPT length, not the
    // selected duration button (the script is narrated in full). The clip count
    // was still derived from the button, so a long script + a short button
    // (e.g. 45) under-provisioned clips and compose REPEATED one to fill the gap
    // (the ~2s repeated shot). Re-size the clip count to the actual narration:
    // each Seedance clip is 10s, so we need ceil(narration_seconds / 10) clips
    // for footage to cover the whole video. Estimate is biased to slightly MORE
    // clips (lower words/sec) since extra footage is just trimmed — never repeated.
    // Stays within the tested 2..6 range; never drops below the button's count.
    if (verbatim) {
      const SECONDS_PER_CLIP = (wantsVeo || wantsSora) ? 8 : 10 // Veo/Sora 8s, Seedance/Kling 10s
      const WORDS_PER_SECOND = 2.5 // ~ElevenLabs at speed 1.05 (conservative)
      const words = narrationWordCount(parsedScript.narration)
      const estSeconds = words / WORDS_PER_SECOND
      const needed = Math.ceil(estSeconds / SECONDS_PER_CLIP)
      const sized = Math.max(clipCount, Math.min(9, needed))
      if (sized !== clipCount) {
        console.log(`[cinematic] #442 verbatim clip count ${clipCount} -> ${sized} (script ~${Math.round(estSeconds)}s, ${words} words)`)
        clipCount = sized
      }
    }

    // ═══ KINEO-KLING25-PLANOS-5S-2026-09-28 — Kling 2.5 em planos de 5 s (fundador 28/09: "mais variedade de cenas") ═══
    // Até aqui: ⌈d/9⌉ planos de 10 s (35 s → 4; 60 s → 7; 90 s → 9) e, no verbatim, ⌈fala/10⌉ (#442). Agora a imagem ÚTIL
    // necessária (o compose tira 0,16 s de cada plano) vira planos de 5 s (a fal cobra por segundo, US$ 0,07/s). Modo IA:
    // o filme do botão + 3 s de folga. Verbatim: o roteiro no passo de planejamento (≤ 2,3 pal/s, a voz mais lenta medida
    // nos filmes reais) — este número é provisório: o roteiro em prosa é dividido mais abaixo (kling25VerbatimPlan), com
    // cortes e segundos decididos juntos para CADA plano caber a sua fala. Seedance/Veo/Sora: nada roda aqui.
    // [TRAVA 8.2] KLING25-60S-TETO (28/09): teto de 12 planos só no modo IA (o escritor de cenas corta em 12); no roteiro
    // pronto o teto acompanha a imagem que o filme pede (kling25MaxShots: 60 s → 14, 90 s → 18) — o ensaio de $0 de 203
    // palavras batia no 12 e enchia com planos de 10 s; o fundador quer ~13-14 planos de 5 s num 60 s com 65-70 s de fala.
    let kling25Footage = 0
    if (wantsKling) {
      const palavrasDoRoteiro = verbatim ? narrationWordCount(parsedScript.narration) : 0
      kling25Footage = kling25FootageNeeded({ durationSeconds: duration, verbatimWords: palavrasDoRoteiro, wordsPerSecond: narrationRate.wordsPerSecond })
      const planos = kling25ShotCount(kling25Footage, { verbatim })
      console.log(`[cinematic] KLING25-PLANOS-5S: ${clipCount} planos de 10 s → ${planos} planos de 5 s (imagem necessária ${kling25Footage}s${verbatim ? `, roteiro de ${palavrasDoRoteiro} palavras` : ''})`)
      clipCount = planos
    }

    // ═══ [TRAVA 8.2] VEO-MODO-IA-2026-09-29 — o escritor do Veo 3.1 em modo IA é dimensionado para planos de ~6 s ═══
    // A linha do Veo acima (⌈s/8⌉ + 1, intocada: 35 s → 6; 60 s → 9; 90 s → 12) valia para os dois modos, e o modo IA saía
    // em '8s' fixos por cena. Agora, SÓ no Veo em modo IA ("Let AI structure my text"), o número de cenas pedido ao escritor
    // mira a média real dos planos que a imagem vai ter (lib/cinematic/veoShots veoShotCountAI: imagem útil do filme + 3 s
    // em planos de 6 s, teto 12 — 35 s → 7; 45 s → 9; 60 s → 12; 90 s → 12), o padrão de kling25ShotCount no Kling 2.5. O
    // roteiro pronto (verbatim) segue o divisor de VEO-PLANOS; Seedance/Kling/Sora: `wantsVeo` falso, nada roda aqui.
    let veoFootage = 0
    if (wantsVeo && !verbatim) {
      veoFootage = veoFootageNeededAI(duration)
      const planos = veoShotCountAI(veoFootage)
      console.log(`[cinematic] VEO-MODO-IA: ${clipCount} cenas de 8 s → ${planos} cenas de ~${veoAverageShotSecondsAI(planos, veoFootage)} s (imagem necessária ${veoFootage}s)`)
      clipCount = planos
    }

    // ═══ [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29 — o filme de 15 s no Seedance 1.5 são 3 clipes ═══
    // Fundador, 29/09: "3x6 gostei dessa opção bora fazer". Até aqui o 15 s pedia ⌈15/9⌉ = 2 clipes de 10 s (e o #442 acima
    // subia para 3 com roteiro longo); o canário de 29/09 04:34 UTC (45 palavras, 2 × 10 s) saiu com o clipe 0 repetido
    // nos últimos 2,9 s. Agora: EXATAMENTE 3 cenas, em verbatim e no modo IA; os segundos de cada clipe (6|7|8, pela fala)
    // saem mais abaixo, quando as cenas existem (seedanceClipSeconds), e vão explícitos à fal no i2v e no t2v de reserva.
    // Só duration 15 no Seedance 1.5 pelo MESMO predicado que autoriza o 15 s (isSeedance15, que checarDuracao usa acima —
    // todo outro motor a 15 s já foi recusado com 422), e nunca Kling/Veo/Sora: 35/60/90 e os outros motores não passam aqui.
    if (seedanceShortFilm) clipCount = SEEDANCE_SHORT_CLIPS

    // Admission and countries have ALREADY passed the existing gates. Count lifetime films/debits,
    // excluding this birth's own prepaid debit; a weekly repeat or a paid film never enters the experiment.
    const guiasOmniMultiBloco1112 = casaExata0212 || OMNI_HERANCA_SEGUNDO_0812 === 'public'
    // KINEO-JUIZ-MULTIBLOCO-1112 [CEO 11/12 15:32 · QUALIDADE 2] — o juiz do multibloco: confere os pedidos de bloco (texto de tela, rubrica, mesmo
    // personagem, fecho no último, estilo em todos), conserta UMA vez e segue; grava juiz_multibloco_verdict. Os dois despachos do multibloco o recebem.
    const revisarBlocos1112 = async (e: { blocos: Array<{ prompt: string; narracaoDoBloco: string }>; estiloVisual: string | null; temReferencia: boolean; planoDoStill?: string | null }) => { // KINEO-PROTAGONISTA-VOLTA-1112: + planoDoStill
      const v = await juizDoMultiBloco1112({ ...e, casaExata: casaExata0212, rubricaNaFala: rubricaLigada1112Rota }) // KINEO-JUIZ-PLANO-SO-TELA-1112: no 'Use my script as is' a fala do cliente não perde frase
      if (!v) return null
      void writeServerEvent({ name: JUIZ_MULTIBLOCO_EVENTO_1112, userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: v.versao, generation_id: generationId, modo: 'observe_conserta', blocos: e.blocos.length, com_referencia: e.temReferencia, aprovado: v.falhas.length === 0, falhas: v.falhas, consertos: v.consertos, sem_espaco: v.semEspaco, protagonista_descrito: Boolean(v.protagonista), motivo_protagonista: v.motivoProtagonista, protagonista_pessoa: v.protagonistaPessoa, protagonista_no_still: v.protagonistaNoStill, plano_do_still: Boolean(e.planoDoStill), plano_do_still_enviado: v.planoDoStillEnviado, /* KINEO-PROTAGONISTA-VOLTA-1112 */ cena_sem_acao: v.cenaSemAcao ?? [], /* KINEO-CENA-COM-ACAO-1112: bloco, plano, palavras de cena, palavras da fala, consertou */ usd: Number(v.usd.toFixed(6)), ms: v.ms, mudou: v.mudou } }).catch(() => {})
      // KINEO-PROTAGONISTA-POR-STILL-1112 — o protagonista descrito (e se aparece na Parte 1) segue ao despacho, mesmo com o plano aprovado
      return { prompts: v.prompts, narracoes: v.narracoes, protagonista: v.protagonista ? { descricao: v.protagonista, naParte1: v.protagonistaNaParte1, pessoa: v.protagonistaPessoa, noStill: v.protagonistaNoStill } : null } // KINEO-PROTAGONISTA-VOLTA-1112: + pessoa e noStill
    }
    const seriesParentVideoId0612 = !qualidadeHerdada && herancaPersonagemAtiva0612(HERANCA_DO_PERSONAGEM_0612, casaExata0212) ? lerSeriesParentVideoId0612(body) : null // KINEO-HERANCA-DO-PERSONAGEM-0612
    // Text-only continuation. The existing image-reference experiment stays independent and off.
    const castParent = !qualidadeHerdada && !seriesParentVideoId0612 && !desenhoInfantil.ativo && !body.characterId && !estrelaAtiva && !tagFacelessPresente
      ? lerSeriesParentVideoId0612({ series_parent_video_id: (body as {series_text_parent?: unknown}).series_text_parent }) : null
    const herancaPersonagem0612: HerancaDoPersonagem0612 | null = seriesParentVideoId0612
      ? await carregarHerancaDoFilme1_0612(cinematicAdmin, user.id, seriesParentVideoId0612, (n) => (typeof semFamosoNoTextoDoMotor2511 === 'function' ? semFamosoNoTextoDoMotor2511(n, { contexto: n }) : n))
      : castParent ? await import('@/lib/cinematic/episodeCast').then(m => m.readEpisodeCast(
        cinematicAdmin, serviceRoleKey, user.id, castParent, prompt, n => semFamosoNoTextoDoMotor2511(n, { contexto:n })
      )).catch(() => null) : null // KINEO-HERANCA-DO-PERSONAGEM-0612 — chave 'off' = null, zero query, 046aec7af byte a byte
    const portaCartoon0612 = desenhoInfantil.ativo
      ? resolverPortaCartoon0612({ modo: CARTOON_DUAS_PORTAS_0612, casaExata: casaExata0212, characterId: desenhoInfantil.personagem.id })
      : null // KINEO-CARTOON-DUAS-PORTAS-0612 — chave 'off' = null, 046aec7af byte a byte

    // ═══ KINEO-ESCRITOR-CLASSICO-SABE-A-DURACAO-2026-09-12 — o pente fino de $0
    // (12/09) mostrou o Seedance em modo IA nascendo com 74 palavras para 60 s
    // (24 s de fala): o mesmo "10-22 palavras por cena" que o vigia consertou no
    // Kineo 1 às 19:30 de 11/09. O compose reescrevia o corpo sob clipes PAGOS
    // da fal escolhidos para outro texto. Mesma régua (targetWordCount, 3,1
    // pal/s) e a língua do texto; só no caminho clássico (o hollywood tem o seu).
    // KINEO-REGUA-MULTIBLOCO-0912 [CEO 09/12, "Sim" do dono] — o filme Standard que vai ao Gemini em blocos fala na voz clássica a ~2,8
    // pal/s (medido), não nos 2,3 da tabela por voz: escritor de cena, ensaio de US$ 0 e (na montagem) o escalador passam a medir na
    // régua real. [revisor 09/12] Entra DEPOIS do portão do roteiro literal (nenhuma recusa ou descida nova ao cliente) e só quando o
    // despacho vai mesmo em blocos (vaiEmBlocos0912: Standard, sem estrela, 16..60 s, 9:16|16:9, sem Kling 4 grátis). 'off' = nada muda.
    // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [CEO 09/12] — o alvo (imagem útil − 1,2 s) e o teto (imagem útil − 0,5 s) do filme em blocos, na régua medida.
    let multiBlocoCalibrado0912: { alvoPalavras: number; maxPalavras: number; imagemUtilSegundos: number; tetoSegundos: number; pisoPalavrasDoEscritor?: number | null } | null = null
    {
      const reguaMultiBloco0912 = reguaDoMultiBloco0912({
        ehMultiBloco: vaiEmBlocos0912({
          viaAtiva: resolverViaMultiBloco0612({ casaExata: contaDaCasaExata2511(user.email), paganteAtivo: isPayingPlan(planVal), segundosAlvo: duration, aspecto: aspectRequested, ehStandard: !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai', estrelaAtiva, modoVoz: vozPedida2511(body) }).ativa,
          hollywoodPath,
          ehStandard: !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai',
          estrelaAtiva,
          segundos: duration,
          aspecto: aspectRequested,
          kling4Candidato: kling4TrialCandidate,
        }),
        family: narrationRate.family,
        personaSpeed: classicPersona?.defaultSpeed,
        speed: narrationRate.speed,
        language: narrationLanguage.language,
      })
      if (reguaMultiBloco0912 != null && reguaMultiBloco0912 !== narrationRate.wordsPerSecond) {
        console.log(`[cinematic] KINEO-REGUA-MULTIBLOCO-0912: Gemini em blocos → régua ${narrationRate.wordsPerSecond} → ${reguaMultiBloco0912} pal/s (${Math.round(duration * reguaMultiBloco0912)} palavras para ${duration}s)`)
        narrationRate.wordsPerSecond = reguaMultiBloco0912
      }
      if (reguaMultiBloco0912 != null) { // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912
        const alvo0912 = palavrasAlvoDoMultiBloco0912({ segundos: duration, palavrasPorSegundo: reguaMultiBloco0912 })
        const teto0912 = maxPalavrasDoMultiBloco0912({ segundos: duration, palavrasPorSegundo: reguaMultiBloco0912 })
        const util0912 = imagemUtilDoMultiBloco0912({ segundos: duration })
        if (alvo0912 != null && teto0912 != null && util0912 != null) {
          multiBlocoCalibrado0912 = { alvoPalavras: alvo0912, maxPalavras: teto0912, imagemUtilSegundos: util0912, tetoSegundos: Math.round((util0912 - MULTIBLOCO_TETO_ANTES_DO_FIM_S_0912) * 1000) / 1000, pisoPalavrasDoEscritor: pisoDoEscritorEmBlocos0912({ segundos: duration, language: narrationLanguage.language }) } // pisoPalavrasDoEscritor: KINEO-ENSAIO-PISO-BLOCOS-0912 [revisor 09/12, volta 4] — o ensaio nunca pede mais que o escritor de roteiro (que mede sem a persona)
          console.log(`[cinematic] KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912: ${duration}s em blocos → imagem útil ${util0912}s, alvo ${alvo0912} palavras, teto ${teto0912} (${reguaMultiBloco0912} pal/s)`)
        }
      }
    }
    // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 [CEO 09/12, item 3] — "Use my script as is" longo demais para o filme em blocos: hoje o despacho seguia, a
    // fal cobrava os blocos e a montagem cortava o fim da narração (30 s: 7 palavras; 45 s: 19; 60 s: 25). A saída honesta que o produto já tem para
    // roteiro longo (Kling 4 pago, plano curto, filme de 15 s): recusa ANTES da fal, créditos de volta (estorno confirmado + claim solto) e a frase com
    // quantas palavras cabem ou a próxima duração em que o texto cabe, com o preço. Nenhuma tela nova. Ensaio de US$ 0 não recusa: reprova no relatório.
    // [revisor 09/12, defeito 1] só quem ESCOLHEU "Use my script as is" (script_mode === 'verbatim' explícito). `verbatim` também fica verdadeiro com o
    // roteiro MARCADO que o Studio manda no modo "Let AI structure" (/api/generate-script) e com o do escritor do servidor: esse não é recusado aqui —
    // o escritor de roteiro mira o alvo calibrado (faixaDoRoteiroEmBlocos0912) e a montagem tem a rede (garantirTetoNoEscalador0912 + voz acelerada).
    if (multiBlocoCalibrado0912 && userSaysVerbatim && verbatim && body.dry_run !== true && !bancoProvaStills) {
      const narracao0912 = (parsedScript.narration || '').trim()
      const cabe0912 = cabeNoMultiBloco0912({
        segundos: duration,
        palavras: narracao0912.split(/\s+/).filter(Boolean).length,
        palavrasPorSegundo: narrationRate.wordsPerSecond,
        duracoesOferecidas: supportedDurationsFor(body.engine).filter((d) => imagemUtilDoMultiBloco0912({ segundos: d }) != null),
      })
      if (cabe0912 && !cabe0912.cabe) {
        const refunded = await confirmCinematicRefund()
        const released = refunded && await releaseBirthClaim('multibloco_verbatim_over_image')
        void writeServerEvent({ name: 'multibloco_verbatim_over_image', userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: 'regua_multibloco_calibrada_0912', generation_id: generationId, seconds: duration, words: cabe0912.palavras, max_words: cabe0912.maxPalavras, speech_seconds: cabe0912.falaSegundos, image_seconds: cabe0912.imagemSegundos, words_per_second: narrationRate.wordsPerSecond, suggested_seconds: cabe0912.sugestao, refunded } }).catch(() => false)
        return NextResponse.json({
          error: mensagemRoteiroLongoMultiBloco0912(cabe0912, duration, cabe0912.sugestao != null ? creditCostForDuration(costQuality, true, cabe0912.sugestao) + hd1080SobretaxaDe(cabe0912.sugestao) : null, refunded), // [revisor 09/12, defeito 2] estorno não confirmado = não diz que voltou
          qualityCheckFailed: true, reason: 'multibloco_verbatim_over_image',
          generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
          words: cabe0912.palavras, maxWords: cabe0912.maxPalavras, predictedSpeechSeconds: cabe0912.falaSegundos, imageSeconds: cabe0912.imagemSegundos,
          requested_seconds: duration, suggested_seconds: cabe0912.sugestao,
        }, { status: refunded ? 422 : 503 }) // o padrão da casa (scene_description_requires_review): estorno em confirmação = 503
      }
    }
    const classicWriterOptions = { wordsPerScene: wordsPerSceneFor(duration, clipCount, narrationRate.wordsPerSecond), language: narrationLanguage.language } // KINEO-RITMO-POR-VOZ-2026-09-15: a mesma régua do portão e do dry-run
    if (multiBlocoCalibrado0912) { const faixa0912 = faixaDoEscritorMultiBloco0912({ segundos: duration, palavrasPorSegundo: narrationRate.wordsPerSecond, cenas: clipCount }); if (faixa0912) classicWriterOptions.wordsPerScene = faixa0912 } // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — em blocos o escritor mira o alvo calibrado (imagem − 1,2 s) e nunca passa do teto (imagem − 0,5 s)
    // KINEO-ENSAIO-PISO-BLOCOS-0912 [CEO 09/12] — em blocos cada cena ganha a PRÓPRIA faixa (o resto das palavras nas primeiras): os pisos somam o alvo
    // (o piso de 95 % do filme) e os tetos o teto. Com a mesma faixa inteira em toda cena, 45 s em 6 cenas só chegava a 120 (alvo 122). As cenas são as
    // que o modelo planeja (até 7; lib/runway generateScenes); a faixa comum vira [menor piso, maior teto] para o texto não se contradizer.
    if (multiBlocoCalibrado0912) { const lista0912 = faixasPorCenaMultiBloco0912({ segundos: duration, palavrasPorSegundo: narrationRate.wordsPerSecond, cenas: Math.min(clipCount, 7) }); if (lista0912 && lista0912.length > 0) Object.assign(classicWriterOptions, { wordsPerScene: [Math.min(...lista0912.map(([p]) => p)), Math.max(...lista0912.map(([, m]) => m))] as const, wordsPerSceneList: lista0912 }) }
    // Lugar real no pedido (lugarDoPedido, acima): o escritor mira o ALVO (faixa [piso, piso]) e ouve que nome composto conta palavra // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
    // por palavra e que o orçamento vai para fato do lugar, não para enfeite (lib/cinematic/escritorNoLugar.ts). Versailles 35 s, 13/10: // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
    // 99-107 palavras para 86 (+15 % a +24 %, a 1 palavra do condensador do compose) com os nomes verdadeiros preservados. Sem lugar // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
    // real: null, nada muda (prompt byte a byte). Vale para a estrada clássica inteira (Seedance 1.5, Kling 2.5, Veo, Sora em modo IA). // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
    const escritorNoLugar = faixaDoEscritorNoLugar(classicWriterOptions.wordsPerScene, lugarDoPedido) // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
    if (escritorNoLugar) Object.assign(classicWriterOptions, escritorNoLugar) // KINEO-MONUMENTO-2026-10-13 (escritor) — KINEO-ESCRITOR-MONUMENTO-2026-10-13
    // KINEO-KLING25-PLANOS-5S-2026-09-28 — no Kling 2.5 o escritor sabe que cada fala enche um plano de ~5 s (e não ~10), e
    // acima de 9 cenas ganha teto de tokens e prazo proporcionais (12 cenas de 9 campos, ~150 tokens cada, não cabem nos
    // 1.800 fixos — o JSON sairia cortado). Seedance/Veo: objeto idêntico, prompt idêntico.
    // Revisão adversarial (28/09): no filme de 90 s 7 dos 12 planos são de 10 s e o escritor ouvia "~5-second scene" — o
    // escritor recebe a média REAL dos planos que a imagem vai ter (35/45 s → 5; 60 s → 6; 90 s → 8).
    if (wantsKling) Object.assign(classicWriterOptions, { sceneSeconds: kling25AverageShotSeconds(clipCount, kling25Footage) }, kling25WriterBudget(clipCount))
    // [TRAVA 8.2 — "vai" do 3x6] no filme de 15 s o escritor de cenas ouve "~5-second scene" (15 s ÷ 3), não o "~10" de sempre.
    if (seedanceShortFilm) Object.assign(classicWriterOptions, { sceneSeconds: duration / clipCount })
    // [TRAVA 8.2] VEO-MODO-IA-2026-09-29 — no Veo em modo IA o escritor ouve a média real dos planos (~6 s; 90 s → 8) e, com 12 cenas
    // (60/90 s), ganha o MESMO orçamento de tokens/prazo do Kling 2.5 (kling25WriterBudget: 12 cenas de 9 campos não cabem nos 1.800
    // fixos do gpt-4o — o JSON sairia cortado e generateScenes morreria sem try). A FAIXA DE PALAVRAS fica a da linha acima: a régua
    // da persona (narrationRate.wordsPerSecond), a mesma pela qual o compose escala a narração — revisão de 29/09: escrever a
    // 2,3 pal/s com persona de 2,45-2,81 dava 51-59 s de fala em 60 s, abaixo do piso de 0,92 do compose, que REESCREVIA o texto e
    // desalinhava clip_word_starts. Cada plano é medido depois (veoAiPlan, passo min(voz, 2,3)): cena de 13-15 palavras → 8 s.
    // Seedance/Kling/Sora: objeto idêntico.
    if (wantsVeo && !verbatim) Object.assign(classicWriterOptions, { sceneSeconds: veoAverageShotSecondsAI(clipCount, veoFootage) }, kling25WriterBudget(clipCount))
    // Build scenes
    // #441 — aiPrompt = the cinematic SHOT description fed to Seedance (prefer
    // it over the raw stock query). Set from generateScenes prose (non-verbatim)
    // or generated from the narration below (verbatim).
    // Resolve the user's visual intent BEFORE either existing planner call.
    const styleAnchor = deriveStyleAnchor(
      textoDoLook(prompt, body.original_idea), // KINEO-ELENCO-TRAVA-0311 — + a ideia de onde o roteiro nasceu ("Estilo animación cinematográfica 3D familiar" vivia só nela: o filme nascia fotorreal); era: prompt // KINEO-ROMANCE-ADULTO-2026-10-13 — o look vem SÓ do texto do cliente; o plano do GPT ("illustrated by their body language") não decide mais
      styleSuffix,
      explicitFilmLook,
    )
    if (lineArt15 && seedanceShortFilm) Object.assign(styleAnchor, lineArt15.style)
    if (romanceAdulto.ativo) Object.assign(styleAnchor, forcePhotorealAnchor(styleAnchor, styleSuffix)) // KINEO-ROMANCE-ADULTO-2026-10-13 — romance é sempre fotorreal
    if (desenhoInfantil.ativo) Object.assign(styleAnchor, desenhoInfantil.estilo) // KINEO-BEBE-QUE-FALA-2010 — desenho infantil: o look 3D fixo (vence o texto) e, por ser desenhado, a estrada vira character_story
    if (qualidadeHerdada?.style) Object.assign(styleAnchor, qualidadeHerdada.style) // KINEO-QUALIDADE-TODOS-MOTORES-2910
    // The resolved look and the validated catalog entry are server-side. A word in the idea cannot opt in.
    const castRequest = !qualidadeHerdada && !desenhoInfantil.ativo && !submittedShots && !estrelaAtiva &&
      !body.characterId && !tagFacelessPresente && styleAnchor.look === 'animated3d' && !privatePair
      ? ownIdentity(ideiaDaTela1311, prompt) ?? (castParent && herancaPersonagem0612
        ? returningIdentity(herancaPersonagem0612.fichas, prompt) : null) : null
    const customLead = castRequest && semFamosoNoTextoDoMotor2511(castRequest.sheet, { contexto:prompt }) === castRequest.sheet
      ? castRequest : null
    const longCartoon = styleAnchor.look === 'animated3d' && isMultiBlockDuration(duration) && !privatePair
      ? (desenhoInfantil.ativo
          ? {
              lead: desenhoInfantil.personagem, foreground: prefixoDoProtagonista(desenhoInfantil.personagem),
              editor: typeof longEditorApproval === 'function' && viaMultiBloco0612.ativa && ehStandardMultiBloco0612 &&
                verbatimDoCliente2011 && verbatim && body.globalStyle === undefined && (body as { voice_mode?: unknown }).voice_mode === 'narrator' &&
                !manualShots && !body.characterId && !estrelaAtiva && !explicitFilmLook && !filmCompleteId &&
                !seriesParentVideoId0612 && !herancaPersonagem0612 && !qualidadeHerdada
                ? longEditorApproval(body.prompt, body.original_idea,
                    portaCartoon0612?.ativa && portaCartoon0612.usarFolhaPronta ? portaCartoon0612.urlFolhaPronta : null)
                : undefined,
            }
          : customLead ? { lead: customLead, foreground: 'Lead character: ' + customLead.sheet + '. ' } : {})
      : undefined
    const visualLookOverride = explicitFilmLook && !qualidadeHerdada?.style && !desenhoInfantil.ativo ? styleAnchor.look : undefined
    if (visualLookOverride) {
      for (const segment of parsedScript.segments) segment.pexelsQuery = visualTextForFilmLook(segment.pexelsQuery, visualLookOverride)
    }
    // KINEO-PROTAGONISTA-1311 [CEO 13/11, "vai na regra do protagonista"] — o filme que ia SEM ROSTO lê, antes do modo, os dois sinais estruturados
    // (protagonista do elenco semântico; sujeito do pedido criatura/pessoa); com um deles vira character_story (ficha e folha). Só acrescenta:
    // história, apresentador, [faceless], desenho infantil e qualidade herdada ficam como estão. As leituras são reaproveitadas abaixo (elenco
    // semântico e sujeito obrigatório). lib/cinematic/protagonista1311.ts · 'off' = como antes.
    const textoSujeito1311 = textoParaOSujeito(pedidoDoCliente, prompt) // KINEO-PROTAGONISTA-1311
    const sinais1311 = protagonistaLigado() && !qualidadeHerdada && !tagFacelessPresente && !desenhoInfantil.ativo && formatoVisual.modo !== 'presenter' && formatoVisual.modo !== 'character_story' && !isStylizedLook(styleAnchor) && classifyEngineFit(prompt).verdict !== 'stock_cannot_tell' // KINEO-PROTAGONISTA-1311
      ? await lerSinaisDoProtagonista(prompt, textoSujeito1311, { elenco: (t) => pedirElencoSemantico(t, { contaDaCasa: isDryRunAccount(user.email) }), sujeito: (t) => lerSujeitoDoPedido(t) }) : null // KINEO-PROTAGONISTA-1311 — nunca lança
    const protagonista1311 = sinais1311 ? temProtagonista(sinais1311) : null // KINEO-PROTAGONISTA-1311
    if (protagonista1311?.sim) formatoVisual.modo = 'character_story' // KINEO-PROTAGONISTA-1311
    const leituraPronta1311 = () => (sinais1311?.leituraBruta ? { leituraPronta: { texto: textoSujeito1311, resultado: sinais1311.leituraBruta as Awaited<ReturnType<typeof lerSujeitoDoPedido>> } } : {}) // KINEO-PROTAGONISTA-1311 (item 4) — uma leitura do sujeito por filme
    if (sinais1311) void writeServerEvent({ name: PROTAGONISTA_1311_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { version: PROTAGONISTA_1311_VERSAO, generation_id: generationId, mudou: !!protagonista1311?.sim, motivo: protagonista1311?.motivo ?? null, elenco_ok: !!sinais1311.elenco, sujeito: sinais1311.leitura?.subject_visual ?? null, sujeito_kind: sinais1311.leitura?.kind ?? null } }) // KINEO-PROTAGONISTA-1311
    const storyMode = isStylizedLook(styleAnchor) || formatoVisual.modo === 'character_story' || classifyEngineFit(prompt).verdict === 'stock_cannot_tell'
    const storyCharacter = qualidadeHerdada ? qualidadeHerdada.characterSheet : storyMode ? fichaDaPessoa(deriveStoryCharacter(prompt), pessoaPedida) : null // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-PESSOA-DO-PEDIDO-1111 — sem personagem no roteiro, a pessoa do pedido
    const classicVisualMode: VisualMode = tagFacelessPresente ? 'documentary_faceless'
      : formatoVisual.modo === 'presenter' ? 'presenter'
        : storyMode ? 'character_story' : 'documentary_faceless'
    const classicVisualPolicy: VisualPromptPolicy = {
      mode: classicVisualMode, style: styleAnchor, character: storyCharacter, aspect: aspectRequested,
    }
    if (typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511) PISTA_DE_CLIMA_2511.add(classicVisualPolicy) // KINEO-PLANO-SEM-LUGAR-2511 (A) — o descritor deste pedido lê a regra da pista de entorno
    if (typeof cameraNoDeslocamento2511 !== 'undefined' && cameraNoDeslocamento2511) CAMERA_NO_DESLOCAMENTO_POLITICAS_2511.add(classicVisualPolicy) // KINEO-CAMERA-NO-DESLOCAMENTO-2511 — o descritor deste pedido lê a regra da câmera
    const semRosto1911 = (): boolean => classicVisualPolicy.mode === 'documentary_faceless' // KINEO-SEM-ROSTO-2011 — o modo sem rosto do filme (o mesmo que a cena usa)
    // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-ESTRELA-DO-FILME-2026-09-29 — com a estrela, o personagem de TODA cena é a pessoa
    // das fotos, com UM figurino escrito (a ficha do autor, a do cenário reconhecido ou uma genérica) — o still de cada cena é um [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // pedido independente, então a continuidade de roupa/idade tem de estar no texto. Sem estrela: a ficha de sempre. [KINEO-ESTRELA-DO-FILME-2026-09-29]
    const estrelaFicha: string | null = estrelaAtiva ? fichaDaEstrela(prompt, storyCharacter) : null // KINEO-ESTRELA-DO-FILME-2026-09-29
    // A política da estrada clássica passa a carregar a ficha da estrela (o escritor de cenas e o prompt de cada cena a repetem). [KINEO-ESTRELA-DO-FILME-2026-09-29]
    if (estrelaFicha) classicVisualPolicy.character = estrelaFicha // KINEO-ESTRELA-DO-FILME-2026-09-29
    if (desenhoInfantil.ativo) classicVisualPolicy.character = desenhoInfantil.ficha // KINEO-BEBE-QUE-FALA-2010 — a ficha canônica do personagem escolhido (o escritor de cenas e cada cena a repetem)
    if (!estrelaFicha && storyMode && !storyCharacter) { const elenco = derivarElenco(prompt); if (elenco.length > 0) classicVisualPolicy.elenco = elenco } // KINEO-PARCEIRO-EYEBIBLE-2-1410 — drama com papéis que falam e sem ficha do autor: cada papel ganha UMA aparência fixa (zero custo)
    // KINEO-META95-PERSONAGEM-2010 — com a folha ligada: o elenco do roteiro (determinístico + 1 chamada de casting ao gpt-4o-mini, 6 s, falha = o determinístico) vira a ficha de TODA cena que cita o
    // KINEO-META95-PERSONAGEM-2010 — personagem — o protagonista pela trilha de KINEO-SEEDANCE-FICHA (policy.character), os outros pela de PARCEIRO-EYEBIBLE-2 (policy.elenco). O escritor de cenas e o
    // KINEO-META95-PERSONAGEM-2010 — prompt do still/clipe passam a dizer o que o Dino É. A Estrela (fotos reais) continua vencendo; o faceless (tag) continua sem personagem.
    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — existing paid casting only where it already ran; inherited cards win.
    // KINEO-PROTAGONISTA-SEEDANCE-0111 [TRAVA 8.2 — vai do fundador 01/11 "vai personagem"] — estrada clássica em character_story (Seedance/Kling 2.5/Veo, inclusive o 15 s): UMA leitura
    // KINEO-PROTAGONISTA-SEEDANCE-0111 — semântica do elenco (gpt-4o-mini, ~4 s + 1 tentativa, lib/cinematic/elencoSemantico). Com protagonista NOMEADO conferido contra o texto, ele e o
    // KINEO-PROTAGONISTA-SEEDANCE-0111 — coadjuvante viram o elenco do pedido (BRO é pombo; Mila é gente; Max não é o filhote). Erro/prazo/JSON inválido/sem nome = o elenco determinístico de sempre.
    // KINEO-ORIGEM-DO-ELENCO-0311 — UMA chamada por filme (pedido + narração), em paralelo com o casting: nunca lança; erro/prazo = nada muda. Herdado, Estrela, [faceless] e desenho infantil não chamam.
    const origemPedida = origemLigadaNoFilme({ herdada: !!qualidadeHerdada, estrela: estrelaAtiva || !!estrelaFicha, tagFaceless: tagFacelessPresente, desenhoInfantil: desenhoInfantil.ativo }) ? pedirOrigemDoElenco(prompt, body.original_idea) : null // KINEO-ORIGEM-DO-ELENCO-0311
    const elencoBaseDoPedido: FichaDePersonagem[] = !qualidadeHerdada && personagem.ativo ? elencoDoRoteiro(prompt, provaDeGente ? { generoDoNome: generoDoNomeDaFolha } : false) : [] // KINEO-PROTAGONISTA-SEEDANCE-0111 · KINEO-ELENCO-PROVA-DE-GENTE-1211
    const usarElencoSemantico = !qualidadeHerdada && personagem.ativo && !hollywoodPath && !estrelaFicha && !desenhoInfantil.ativo && classicVisualMode === 'character_story' // KINEO-PROTAGONISTA-SEEDANCE-0111
    // KINEO-SO-GENTE-NA-FICHA-0411 [TRAVA 8.2 — fundador 04/11: "Concerta tudo, melhora todos os proximos videos"] — a mesma leitura (1 chamada) também confere o elenco nas duas estradas e nos modos sem ficha semântica: nome que ela não leu como personagem sai. "Building" e "Bay" (Lituya, 04/11) viraram gente de suéter.
    const conferirElenco = !qualidadeHerdada && !estrelaFicha && !desenhoInfantil.ativo && !tagFacelessPresente && classicVisualMode !== 'presenter' && escritaLatina(prompt) // KINEO-SO-GENTE-NA-FICHA-0411
    const pedidoSemantico = usarElencoSemantico || conferirElenco ? ((sinais1311?.elencoBruto as Awaited<ReturnType<typeof pedirElencoSemantico>> | null | undefined) ?? await pedirElencoSemantico(prompt, { contaDaCasa: isDryRunAccount(user.email) })) : null // KINEO-PROTAGONISTA-SEEDANCE-0111 — nunca lança // KINEO-SO-GENTE-NA-FICHA-0411
    // KINEO-SEGUNDA-LEITURA-DA-GENTE-1911 — B1(c) [CEO 19/11]: o leitor disse 'human' para um personagem NOMEADO → uma 2ª leitura curta com o pedido, as falas que o nomeiam e as
    // pistas visuais dessas seções (o leitor lê sem as pistas). Só troca com a citação conferida no pedido ou nas pistas; discordância sem citação = nada muda. Nunca lança.
    const segundaLeitura1911 = usarElencoSemantico && pedidoSemantico?.elenco && segundaLeituraLigada(SEGUNDA_LEITURA_DA_GENTE_1911, isDryRunAccount(user.email)) ? await segundaLeituraDaGente({ elenco: pedidoSemantico.elenco, pedido: typeof body.original_idea === 'string' ? body.original_idea : null, secoes: parsedScript.segments, texto: prompt }) : null // KINEO-SEGUNDA-LEITURA-DA-GENTE-1911
    if (segundaLeitura1911) void writeServerEvent({ name: SEGUNDA_LEITURA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, versao: segundaLeitura1911.relato.versao, status: segundaLeitura1911.relato.status, candidatos: segundaLeitura1911.relato.candidatos.length, trocados: segundaLeitura1911.relato.trocados.map((t) => ({ nome: t.nome, de: 'human', para: t.para, especie: t.especie, com_citacao: true })), recusados: segundaLeitura1911.relato.recusados.map((x) => ({ nome: x.nome, motivo: x.motivo })), ms: segundaLeitura1911.relato.ms, usd: segundaLeitura1911.relato.usd } }).catch(() => false) // [revisor 19/11, 7ª passada] a prova paga mede pelo banco: nome do personagem, tipo antes e depois e se houve citação (nunca texto do cliente)
    if (segundaLeitura1911?.elenco && pedidoSemantico) { pedidoSemantico.elenco = segundaLeitura1911.elenco; console.log(`[personagem] gen=${generationId} KINEO-SEGUNDA-LEITURA: ${segundaLeitura1911.relato.trocados.map((t) => `${t.nome}→${t.para}/${t.especie}`).join(', ')}`) } // KINEO-SEGUNDA-LEITURA-DA-GENTE-1911
    const elencoEFigurino2411 = elencoEFigurinoLigado(ELENCO_E_FIGURINO_2411, user.email) // KINEO-ELENCO-E-FIGURINO-2411 — 'off' ou conta fora da lista exata: tudo abaixo byte a byte
    const nomeCompleto2411 = elencoEFigurino2411 && pedidoSemantico?.elenco ? elencoComNomeCompleto(elencoBaseDoPedido, conferenciaDaLeitura(pedidoSemantico.elenco)?.nomes ?? [], prompt) : null // KINEO-ELENCO-E-FIGURINO-2411 (1) — Le Prince e93dcd39: "Prince" da lista é o "Louis Le Prince" da leitura quando o roteiro prova
    const elencoBase2411: FichaDePersonagem[] = nomeCompleto2411 ? nomeCompleto2411.elenco : elencoBaseDoPedido // KINEO-ELENCO-E-FIGURINO-2411 — nada provado = o mesmo array
    if (nomeCompleto2411 && nomeCompleto2411.renomeados.length > 0) console.log(`[personagem] gen=${generationId} ${ELENCO_E_FIGURINO_2411_VERSAO}: nome completo=${nomeCompleto2411.renomeados.map(([a, b]) => `${a}→${b}`).join(', ')}`) // KINEO-ELENCO-E-FIGURINO-2411
    const elencoSemantico = usarElencoSemantico && pedidoSemantico ? aplicarElencoSemantico(elencoBase2411, pedidoSemantico.elenco, prompt, { semMarcadores: kling4TrialCandidate && verbatim && parsedScript.segments.length === 0 }) : null // KINEO-PROTAGONISTA-SEEDANCE-0111 // KINEO-SO-GENTE-NA-FICHA-0411
    const conferenciaElenco = conferirElenco && !elencoSemantico ? conferenciaDaLeitura(pedidoSemantico?.elenco) : null // KINEO-SO-GENTE-NA-FICHA-0411 — sem leitura: null, nada é retirado
    if (pedidoSemantico) { try { ctxDespacho().leitura2411 = medidaDaLeitura2411({ leituraBruta: pedidoSemantico.raw, linguaResolvida: narrationLanguage.language, linguaDoDetector: narrationLanguage.detected, linguaPedida: body.language }) } catch { /* KINEO-LEITURA-2411: medida nunca derruba o filme */ } } // KINEO-LEITURA-2411
    const baseConferida = elencoConferido(elencoBase2411, conferenciaElenco) // KINEO-SO-GENTE-NA-FICHA-0411 · KINEO-ELENCO-E-FIGURINO-2411 (era elencoBaseDoPedido; desligado = o mesmo array)
    if (pedidoSemantico) void writeServerEvent({ name: EVENTO_CONFERENCIA_ELENCO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { version: pedidoSemantico.paralelas !== undefined ? CONFERENCIA_ELENCO_VERSAO_LEITOR_SEGURO : CONFERENCIA_ELENCO_VERSAO, generation_id: generationId, engine: body.engine, estrada: hollywoodPath ? 'hollywood' : 'classica', status: pedidoSemantico.status, ms: pedidoSemantico.ms, ...(pedidoSemantico.paralelas !== undefined ? { tentativas: pedidoSemantico.tentativas, tentativas_paralelas: pedidoSemantico.paralelas, venceu: pedidoSemantico.venceu ?? null, quem_venceu: pedidoSemantico.venceu_tipo ?? null, motivos: pedidoSemantico.motivos ?? [] } : {}) /* KINEO-LEITOR-SEGURO-1411: off = o evento da main, byte a byte */, conferiu: !!conferenciaElenco, lidos: conferenciaElenco?.nomes ?? null, removidos: baseConferida.removidos } }) // KINEO-SO-GENTE-NA-FICHA-0411
    if (pedidoSemantico) { const relatoSemantico = relatoDoElencoSemantico(pedidoSemantico, elencoSemantico); console.log(`[personagem] gen=${generationId} KINEO-PROTAGONISTA-SEEDANCE: status=${relatoSemantico.status} tentativas=${relatoSemantico.tentativas} ${relatoSemantico.ms} ms aplicado=${relatoSemantico.aplicado} elenco=${relatoSemantico.elenco.map((e) => `${e.nome}(${e.tipo}/${e.origem}${e.protagonista ? '/P' : ''})`).join(', ') || '-'} novas=${relatoSemantico.novas.join('+') || '-'}`) } // KINEO-PROTAGONISTA-SEEDANCE-0111
    const elencoDoPedido: FichaDePersonagem[] = comPeloFacialDoTexto(elencoSemantico ? elencoSemantico.elenco : baseConferida.elenco, `${typeof body.original_idea === 'string' ? body.original_idea : ''} ${prompt}`) // KINEO-PROTAGONISTA-SEEDANCE-0111 // KINEO-SO-GENTE-NA-FICHA-0411 · KINEO-PELO-FACIAL-DO-TEXTO-1211 — barba/bigode/barbeado que o pedido ou o roteiro citam entram na ficha ANTES da folha
    if (protagonista1311?.sim && elencoDoPedido.length === 0) { const fichaViva1311 = fichaDoSujeitoVivo(sinais1311?.leitura, pedidoDoCliente); if (fichaViva1311) elencoDoPedido.push(fichaViva1311) } // KINEO-PROTAGONISTA-1311 (pacote, itens 1 e 2) — história sem elenco (o extrator só lê inglês; o semântico pode falhar): a ficha do sujeito lido, espécie + aparência (+ o lugar em ideia de uma linha)
    if (elencoEFigurinoLigado(LEITOR_DO_ELENCO_2411, user.email) && !qualidadeHerdada && personagem.ativo && !estrelaFicha && !desenhoInfantil.ativo && !tagFacelessPresente && classicVisualMode === 'character_story') { const leitor2411 = elencoDoLeitor2411({ elenco: elencoDoPedido, pedido: body.original_idea, roteiro: prompt, lidos: pedidoSemantico?.elenco ? conferenciaDaLeitura(pedidoSemantico.elenco)?.nomes ?? [] : null, gente: pedidoSemantico?.elenco ? [pedidoSemantico.elenco.protagonist, ...pedidoSemantico.elenco.supporting].flatMap((p) => (p?.name && p.kind === 'human' ? [p.name] : [])) : null, lugares: pedidoSemantico?.elenco?.places_and_orgs ?? [] }); if (leitor2411.mudancas.length > 0) { elencoDoPedido.splice(0, elencoDoPedido.length, ...leitor2411.elenco); console.log(`[personagem] gen=${generationId} ${LEITOR_DO_ELENCO_2411_VERSAO}: ${leitor2411.mudancas.map((m) => `${m.acao}:${m.nome}(${m.tipo}/${m.fonte}/${m.forma})`).join(', ')}`) } } // KINEO-LEITOR-DO-ELENCO-2411 — Elias Ward/Mara Quinn (bf823182), Juno (9467548b), cópula do pedido (9ce9576c): quem o autor nomeou e descreveu entra com a descrição; 'off' ou conta fora da lista exata = nada (byte a byte)
    // KINEO-HISTORIA-REAL-1411 v2 [CEO 14/11, Mona Lisa b6068711; revisão independente 14/11: B1, C1, C2] — UM escopo para as três peças da história real
    // (lib/cinematic/historiaReal1411.ts): 'all' desde 14/11 12:40 (decisão da CEO; era 'gratis_ideia') = toda a estrada clássica não herdada. Dentro dele: (1) AQUI, antes da folha, do
    // casting e de toda cena, a OBRA DE ARTE do elenco de um filme não desenhado com época e gente nomeada ganha a ficha da obra real (nunca a do boneco que fala);
    // (2) e (3) na camada de época, abaixo: a data explícita com o ano por extenso trava a época e o papel sem nome não vira 2ª ficha da pessoa nomeada.
    const historiaReal1411 = escopoDaHistoriaReal({ gratis: kling4TrialCandidate, verbatim, herdado: !!qualidadeHerdada, pedido: pedidoDoCliente }) // KINEO-HISTORIA-REAL-1411
    const papelEOnomeado1411 = escopoDaHistoriaReal({ gratis: kling4TrialCandidate, verbatim, herdado: !!qualidadeHerdada, pedido: pedidoDoCliente }, PAPEL_E_O_NOMEADO_1411) // KINEO-HISTORIA-REAL-1411 v4 — a regra do papel = pessoa nomeada tem interruptor próprio
    if (historiaReal1411) { try { const obraReal = obraRealNoElenco(elencoDoPedido, { estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, temEpoca: historiaTemEpoca(prompt), personificados: nomesPersonificados(prompt) }); if (obraReal.trocados.length) { elencoDoPedido.splice(0, elencoDoPedido.length, ...obraReal.elenco); console.log(`[personagem] gen=${generationId} KINEO-HISTORIA-REAL: obra real no elenco=${obraReal.trocados.join('+')}`) } } catch (e) { console.warn('[cinematic] KINEO-HISTORIA-REAL falhou, elenco segue como estava:', e instanceof Error ? e.message : String(e)) } } // KINEO-HISTORIA-REAL-1411
    const personagemElenco: { elenco: FichaDePersonagem[]; casting: string; ms: number } = qualidadeHerdada
      ? { elenco: qualidadeHerdada.characters, casting: 'herdado', ms: 0 }
      : personagem.ativo ? qualidadeFilme.gerarFolha ? await elencoComCastingAjuste(prompt, elencoDoPedido) // KINEO-PROTAGONISTA-SEEDANCE-0111 — era elencoDoRoteiro(prompt)
        : { elenco: elencoDoPedido, casting: elencoSemantico ? 'semantico' : 'deterministico', ms: 0 } : { elenco: [], casting: 'desligado', ms: 0 } // KINEO-PROTAGONISTA-SEEDANCE-0111
    // KINEO-DESENHO-LEO-0111 — desenho infantil: o elenco lido do roteiro dizia "Leo, a squirrel…" (a espécie do coadjuvante na frase do nome) e
    // KINEO-DESENHO-LEO-0111 — a linha abaixo trocava a ficha do personagem escolhido por ela. Agora o escolhido é o protagonista (origem 'autor') + 1 coadjuvante.
    if (desenhoInfantil.ativo) { personagemElenco.elenco = elencoDoDesenho(desenhoInfantil.personagem, personagemElenco.elenco) as FichaDePersonagem[]; personagemElenco.casting = `${personagemElenco.casting}+desenho` } // KINEO-DESENHO-LEO-0111
    // KINEO-FICHA-DO-PEDIDO-0911 — 08/11 (0c36b949, Kling 4 grátis): "Mara, a young Black female security guard with braided hair" vivia só no pedido; o roteiro de 15 s dizia "Mara" e a ficha sorteou uma senhora de cabelo curto e blazer. O aposto do pedido original entra verbatim na ficha (origem 'autor') ANTES da política da cena, do juiz, da origem, da trava e do snapshot das duas estradas. Sem pedido original, sem aposto ou ficha já do autor: o elenco fica byte a byte.
    if (!qualidadeHerdada && personagem.ativo && personagemElenco.elenco.length > 0) { const fichaDoPedido = elencoComFichaDoPedido(body.original_idea, personagemElenco.elenco, { aparencia1311 }); if (fichaDoPedido.literais.length > 0) { personagemElenco.elenco = fichaDoPedido.elenco; personagemElenco.casting = `${personagemElenco.casting}+pedido`; console.log(`[personagem] gen=${generationId} KINEO-FICHA-DO-PEDIDO: fichas com as palavras do pedido=${fichaDoPedido.literais.join('+')}`) } } // KINEO-FICHA-DO-PEDIDO-0911
    if (personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story' && personagemElenco.elenco.length > 0) { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); const secundarios = elencoSecundario(personagemElenco.elenco); if (secundarios.length > 0) classicVisualPolicy.elenco = secundarios; console.log(`[personagem] gen=${generationId} elenco=${personagemElenco.elenco.map((e) => `${e.nome}(${e.tipo}/${e.origem})`).join(', ')} casting=${personagemElenco.casting} ${personagemElenco.ms} ms`) } // KINEO-META95-PERSONAGEM-2010
    if (!qualidadeHerdada && personagem.ativo && personagemElenco.elenco.length > 0) { const pessoaNoElenco = elencoComPessoaDoPedido(pessoaPedida, personagemElenco.elenco); if (pessoaNoElenco.trocas.length > 0) { personagemElenco.elenco = pessoaNoElenco.elenco; personagemElenco.casting = `${personagemElenco.casting}+pessoa`; if (!estrelaFicha && classicVisualMode === 'character_story') classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); console.log(`[personagem] gen=${generationId} KINEO-PESSOA-DO-PEDIDO: ficha com a pessoa do pedido=${pessoaNoElenco.literais.join('+')}`) } } // KINEO-PESSOA-DO-PEDIDO-1111 — 657ad797: o papel sem nome ("the woman") era sorteado ("wavy hair … dark blue jacket") e a descrição inteira do cliente ficava de fora
    // KINEO-JUIZ-FICHA-2710 — item 2: a ficha leva as PALAVRAS DO CLIENTE (lib/cinematic/juizFicha elencoComFichaLiteral). Em 27/10 "a tiny blue-skinned Lord Krishna" virou "a small and chubby soft purple creature" (a canônica determinística sorteia cor e corpo) e a folha, o still e o clipe nasceram do mascote;
    // KINEO-JUIZ-FICHA-2710 — "a beautiful strawberry girl wearing a pink dress" virou "a girl about nine years old … red t-shirt". Agora o sintagma do cliente entra verbatim na canônica (origem 'autor': o casting nunca a troca), figura conhecida (Krishna…) ganha a iconografia DEPOIS das palavras dele, e a política de cena (protagonista + elenco) é refeita com a literal.
    const fichaLiteral = !qualidadeHerdada && personagem.ativo && personagemElenco.elenco.length > 0 ? fichaLiteralConferida(prompt, personagemElenco.elenco, elencoSemantico) : null // KINEO-JUIZ-FICHA-2710 // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-PROTAGONISTA-SEEDANCE-0111 — a ficha semântica não é apagada por trecho sem aparência nem espécie ("night Pip"); sem elenco semântico = elencoComFichaLiteral
    if (fichaLiteral && fichaLiteral.literais.length > 0) { personagemElenco.elenco = fichaLiteral.elenco; personagemElenco.casting = `${personagemElenco.casting}+literal`; if (!estrelaFicha && classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(fichaLiteral.elenco); const secundariosLiterais = elencoSecundario(fichaLiteral.elenco); if (secundariosLiterais.length > 0) classicVisualPolicy.elenco = secundariosLiterais }; console.log(`[juiz-ficha] gen=${generationId} fichas literais=${fichaLiteral.literais.join('+')} natureza=${fichaLiteral.natureza ? 'sim' : 'nao'}`) } // KINEO-JUIZ-FICHA-2710
    // KINEO-ORIGEM-DO-ELENCO-0311 — cada personagem humano ganha a origem que o texto prova ANTES da trava do estilo e do snapshot: a estrada clássica (policy + elencoSecundario) e a hollywood (fichaDoProtagonista → characterHint) leem a mesma ficha. O evento diz a origem, a prova e por que não entrou.
    const origemResposta = origemPedida ? await origemPedida : null // KINEO-ORIGEM-DO-ELENCO-0311
    const origemDoFilme = montarOrigemDoFilme(origemResposta, prompt, body.original_idea, { presenter: classicVisualMode === 'presenter' }) // KINEO-ORIGEM-DO-ELENCO-0311
    const origemNasCenas = origemParaCenas(origemDoFilme, provaDeGente ? { nucleoVence: true } : undefined) // KINEO-ORIGEM-DO-ELENCO-0311 · KINEO-ELENCO-PROVA-DE-GENTE-1211
    const origemNoPedido = origemDoFilme && personagemElenco.elenco.length > 0 ? elencoComOrigem(personagemElenco.elenco, origemDoFilme, provaDeGente ? { nucleoVence: true } : undefined /* KINEO-ELENCO-PROVA-DE-GENTE-1211 */) : null // KINEO-ORIGEM-DO-ELENCO-0311
    if (origemNoPedido && origemNoPedido.trocas.length > 0) { personagemElenco.elenco = origemNoPedido.elenco; if (personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); const secundariosComOrigem = elencoSecundario(personagemElenco.elenco); if (secundariosComOrigem.length > 0) classicVisualPolicy.elenco = secundariosComOrigem } } // KINEO-ORIGEM-DO-ELENCO-0311
    if (origemResposta) { const relatoOrigem = relatoDaOrigem({ generationId, engine: body.engine, resposta: origemResposta, filme: origemDoFilme, decisoes: origemNoPedido?.decisoes ?? [] }); console.log(`[personagem] gen=${generationId} KINEO-ORIGEM-DO-ELENCO: origem=${relatoOrigem.origin ?? '-'} prova="${relatoOrigem.evidence ?? '-'}" motivo=${relatoOrigem.motive ?? '-'} fichas=${origemNoPedido?.trocas.length ?? 0} ${relatoOrigem.ms} ms`); void writeServerEvent({ name: EVENTO_ORIGEM_DO_ELENCO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: relatoOrigem }) } // KINEO-ORIGEM-DO-ELENCO-0311
    // KINEO-ELENCO-TRAVA-0311 — (c) a ficha trava o ESTILO do filme (uma linha positiva: fotorreal "a real … filmed in photorealistic live action" ou o desenho do filme), sem o "cartoon style"
    // KINEO-ELENCO-TRAVA-0311 — infantil e sem a cor sorteada que o pedido não disse. Antes do snapshot: a estrada clássica (policy) e a hollywood (fichaDoProtagonista → characterHint) leem a travada.
    const travaEstiloDoPedido = !qualidadeHerdada && personagemElenco.elenco.length > 0 ? travarEstiloDoElenco(personagemElenco.elenco, styleAnchor, textoDoPedido(prompt, body.original_idea)) : null // KINEO-ELENCO-TRAVA-0311
    if (travaEstiloDoPedido && travaEstiloDoPedido.trocas.length > 0) { personagemElenco.elenco = travaEstiloDoPedido.elenco; if (personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); const secundariosTravados = elencoSecundario(personagemElenco.elenco); if (secundariosTravados.length > 0) classicVisualPolicy.elenco = secundariosTravados }; console.log(`[personagem] gen=${generationId} KINEO-ELENCO-TRAVA: estilo ${styleAnchor.look} travado em ${travaEstiloDoPedido.trocas.length} ficha(s)`) } // KINEO-ELENCO-TRAVA-0311
    // KINEO-ELENCO-E-FIGURINO-2411 (3) — Cooper 2b17bd7f: "dark suit" vivia só no pedido original; a ficha (e a folha, e a referência única) saía sem o paletó.
    if (elencoEFigurino2411 && elencoEFigurinoLigado(FIGURINO_DO_PEDIDO_2411, user.email) && !qualidadeHerdada && personagem.ativo && !estrelaFicha && !desenhoInfantil.ativo && personagemElenco.elenco.length > 0) { const doPedido2411 = fichaComDescricaoDoPedido(body.original_idea, personagemElenco.elenco); if (doPedido2411.trocas.length > 0) { personagemElenco.elenco = doPedido2411.elenco; personagemElenco.casting = `${personagemElenco.casting}+pedido2411`; if (classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); const secundarios2411 = elencoSecundario(personagemElenco.elenco); if (secundarios2411.length > 0) classicVisualPolicy.elenco = secundarios2411 }; console.log(`[personagem] gen=${generationId} ${ELENCO_E_FIGURINO_2411_VERSAO}: a ficha do protagonista leva a descrição do pedido`) } } // KINEO-ELENCO-E-FIGURINO-2411
    // KINEO-FALA-NO-ENSAIO-2611 (2) [CEO 26/11] — no pedido FALADO (voice_mode 'characters' + chave + inglês), a ficha de cada personagem humano sai da descrição do
    // autor DENTRO da marca [Pexels: …] da 1ª seção que o descreve ("Thomas, a 65-year-old gray-bearded man in a navy coat"): a linha `Nome: fala` nunca vira
    // descrição e o "]" nunca vaza. Fora do falado, nada muda (byte a byte). Antes do retrato assinado, para o envio, a folha e o ensaio lerem a mesma ficha.
    const descritos2611: string[] = []
    if (typeof descricoesDasMarcas2611 === 'function' && typeof faladoPedido2511 !== 'undefined' && faladoPedido2511 === true && !qualidadeHerdada && personagem.ativo && personagemElenco.elenco.length > 0) {
      const humanos2611 = personagemElenco.elenco.filter((fc) => fc.tipo === 'humano')
      const doAutor2611 = descricoesDasMarcas2611(parsedScript.segments.map((sg) => sg.pexelsQuery), humanos2611.map((fc) => fc.nome))
      if (doAutor2611.size > 0) {
        personagemElenco.elenco = personagemElenco.elenco.map((fc) => { const d = fc.tipo === 'humano' ? doAutor2611.get(fc.nome) : undefined; if (!d) return fc; descritos2611.push(fc.nome); return { ...fc, canonica: d, origem: 'autor' } })
        personagemElenco.casting = `${personagemElenco.casting}+marca_falada`
        if (!estrelaFicha && classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); const sec2611 = elencoSecundario(personagemElenco.elenco); if (sec2611.length > 0) classicVisualPolicy.elenco = sec2611 }
      }
    }
    // KINEO-DIALOGO-VIRA-FALA-2412 — o elenco do filme falado é quem fala, e só quem fala: a folha, a referência e a voz saem da mesma ficha, com a idade escrita.
    const falantes2412: FichaDePersonagem[] | null = typeof elencoFalado2412 !== 'undefined' && elencoFalado2412 && 'elenco' in elencoFalado2412 && personagem.ativo && !estrelaFicha ? elencoFalado2412.elenco : null
    if (falantes2412) {
      personagemElenco.elenco = falantes2412.map((f) => ({ ...f }))
      personagemElenco.casting = `${personagemElenco.casting}+falado2412`
      descritos2611.splice(0, descritos2611.length, ...falantes2412.map((f) => f.nome))
      if (classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); classicVisualPolicy.elenco = elencoSecundario(personagemElenco.elenco) }
    }
    // KINEO-ELENCO-CANONICO-0112 (1/4) — o elenco do pedido com a ESPÉCIE de quem não é gente (F4: "Kevin, la banane" e "the pineapple boss, a man in their early
    // thirties…" entravam como 'humano'). Antes do snapshot assinado e da ficha do protagonista; a fusão de sinônimos (que precisa da narração final) é no (2/4). Erro = o de antes.
    if (!qualidadeHerdada && elencoCanonicoLigado() && personagemElenco.elenco.length > 0) {
      try {
        const canonicoDoPedido0112 = travarElencoCanonico(personagemElenco.elenco, { textoDoPedido: `${pedidoDoCliente ?? ''}
${prompt}`, narracao: null, style: styleAnchor, semContradicao: estrelaFicha ? null : { intocaveis: [customLead?.name ?? ''] } /* KINEO-FICHA-SEM-CONTRADICAO-2412 */ })
        if (canonicoDoPedido0112.relato.contradicoes?.length) void writeServerEvent({ name: EVENTO_FICHA_SEM_CONTRADICAO_2412, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { versao: FICHA_SEM_CONTRADICAO_2412_VERSAO, generation_id: generationId, engine: body.engine, momento: 'pedido', motivos: canonicoDoPedido0112.relato.contradicoes, dry_run: body.dry_run === true } }).catch(() => false) // KINEO-FICHA-SEM-CONTRADICAO-2412 — só motivos, nunca texto do cliente
        if (canonicoDoPedido0112.trocas.length > 0) {
          personagemElenco.elenco = canonicoDoPedido0112.elenco; personagemElenco.casting = `${personagemElenco.casting}+canonico0112`
          if (personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); const sec0112 = elencoSecundario(personagemElenco.elenco); if (sec0112.length > 0) classicVisualPolicy.elenco = sec0112 }
          console.log(`[personagem] gen=${generationId} KINEO-ELENCO-CANONICO-0112: espécie travada em ${canonicoDoPedido0112.trocas.length} ficha(s) (${canonicoDoPedido0112.relato.especies.join(',')})`)
        }
      } catch (erro) { console.warn('[cinematic] KINEO-ELENCO-CANONICO-0112 (1/4) falhou, elenco de antes:', erro instanceof Error ? erro.message : String(erro)) }
    }
    // The founder may already have a subscription and previous films. Only opt this
    // short narrated film into the existing trial dispatcher after identifying a human lead.
    if (ensaioPersonagemFixo && KLING4_TRIAL_LIVE && seedanceShortFilm && !kidsPedidoAdmitido &&
        classicVisualMode === 'character_story' && personagemElenco.elenco.some(f => f.protagonista && f.tipo === 'humano')) {
      kling4TrialCandidate = true
      aspectRequested = '9:16'
    }
    if (herancaPersonagem0612 && herancaPersonagem0612.fichas.length > 0 && !qualidadeHerdada) { // KINEO-HERANCA-DO-PERSONAGEM-0612 — ficha canônica do Filme 1 vence casting aleatório no Episódio 2
      if (personagemElenco.elenco.length === 0) {
        personagemElenco.elenco = [...herancaPersonagem0612.fichas]
        personagemElenco.casting = `${personagemElenco.casting}+heranca0612`
      } else {
        const mapaHerdado = new Map(herancaPersonagem0612.fichas.map((f) => [f.nome.toLowerCase(), f]))
        personagemElenco.elenco = personagemElenco.elenco.map((f) => mapaHerdado.get(f.nome.toLowerCase()) ?? f)
        personagemElenco.casting = `${personagemElenco.casting}+heranca0612`
      }
      if (personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story') {
        classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco)
        const secH0612 = elencoSecundario(personagemElenco.elenco)
        if (secH0612.length > 0) classicVisualPolicy.elenco = secH0612
      }
    }
    if (typeof falantes2412 !== 'undefined' && falantes2412 && herancaPersonagem0612) { // KINEO-DIALOGO-VIRA-FALA-2412 — série falada: o rosto do episódio anterior, só quem fala, um protagonista
      personagemElenco.elenco = elencoDoEpisodio2412(falantes2412.map((f) => ({ ...f, tipo: personagemElenco.elenco.find((x) => x.nome.toLowerCase() === f.nome.toLowerCase())?.tipo ?? f.tipo })), herancaPersonagem0612.fichas)
      if (classicVisualMode === 'character_story') { classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco); classicVisualPolicy.elenco = elencoSecundario(personagemElenco.elenco) }
    }
    if (customLead) {
      personagemElenco.elenco = withOwnIdentity(personagemElenco.elenco, customLead)
      if (personagem.ativo && classicVisualMode === 'character_story' && personagemElenco.elenco.length) {
        classicVisualPolicy.character = fichaDoProtagonista(personagemElenco.elenco)
        classicVisualPolicy.elenco = elencoSecundario(personagemElenco.elenco)
      }
    }
    // KINEO-QUALIDADE-TODOS-MOTORES-2910 — signed snapshot shared by both engine branches.
    qualitySnapshot = { version: FILM_QUALITY_VERSION, sourceGenerationId: generationId, characters: snapshotCast(personagemElenco.elenco, customLead),
      style: { ...styleAnchor }, characterReferences: [...(qualidadeHerdada?.characterReferences ?? []), ...(herancaPersonagem0612?.referencias.map((r) => ({ nome: r.nome, url: r.url })) ?? [])], approvedStills: [...(qualidadeHerdada?.approvedStills ?? [])],
      characterSheet: qualidadeHerdada?.characterSheet ?? herancaPersonagem0612?.characterSheet ?? fichaDoProtagonista(personagemElenco.elenco), styleSheet: styleAnchor.lookPhrase + styleAnchor.suffix,
      environmentSheet: qualidadeHerdada?.environmentSheet ?? null, portraitUrl: qualidadeHerdada?.portraitUrl ?? null,
      environmentUrl: qualidadeHerdada?.environmentUrl ?? null, provenance: 'snapshot', missing: [...(qualidadeHerdada?.missing ?? [])] }
    const registrarStillAprovado = (url: string, scenePrompt: string, voiceover: string, characterNames: string[]) => {
      const original = qualidadeHerdada?.approvedStills.find(s => s.url === url) // KINEO-QUALIDADE-TODOS-MOTORES-2910
      if (original) { if (qualitySnapshot && !qualitySnapshot.approvedStills.some(s => s.url === url)) qualitySnapshot.approvedStills.push(original); return }
      if (qualitySnapshot && !qualitySnapshot.approvedStills.some(s => s.url === url))
        qualitySnapshot.approvedStills.push({ url, prompt: scenePrompt, voiceover, characterNames })
    }
    const fichasDaQualidade = (scenePrompt: string, fala: string) => personagemElenco.elenco.filter(f => cenasDoElenco([scenePrompt], [fala], personagemElenco.elenco)[0]?.nomes.includes(f.nome))
    let scenes: { description: string; voiceover: string; caption: string; stockSearchQuery?: string; aiPrompt?: string; clipSeconds?: number }[] // clipSeconds: KINEO-KLING25-PLANOS-5S-2026-09-28 (só Kling 2.5)

    if (verbatim) {
      // #369 — pick `clipCount` beats EVENLY across all segments, ALWAYS
      // including the first (hook) and last (payoff) so the opening and the
      // payoff each get their OWN distinct clip. The old slice(0, 5) dropped the
      // RHYTHM + PAYOFF beats, so the payoff narrated over an escalation clip.
      // Texto livre não tem [Pexels: ...], portanto o parser não produz
      // segmentos. O botão "Use my script as is" ainda precisa gerar cenas:
      // dividimos somente a cópia visual em beats; `voiceover_script` continua
      // sendo a narração integral e verbatim do autor.
      const picked = resolveVerbatimSegments(parsedScript, clipCount)
      scenes = picked.map((seg) => ({
        description: seg.pexelsQuery,
        voiceover: seg.voiceover,
        caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery),
        stockSearchQuery: seg.pexelsQuery,
      }))
    } else {
      const generated = await generateScenes(prompt.slice(0, SCENE_WRITER_INPUT_MAX_CHARS), clipCount, hollywoodPath ? undefined : classicVisualPolicy, hollywoodPath ? undefined : classicWriterOptions)
      scenes = generated.map((s) => ({
        description: s.description,
        voiceover: s.voiceover ?? '',
        caption: s.caption ?? shortCaptionFromVoiceover(duration === 15 ? s.voiceover ?? '' : s.description),
        stockSearchQuery: s.stockSearchQuery,
        // generateScenes already returns cinematic prose — feed THAT to the AI
        // engine instead of the keyword query.
        aiPrompt: s.description,
      }))
      const recusaDasCenas2011 = await recusaDoEscritorDeCenas2011(scenes.map((s) => s.voiceover)) // KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
      if (recusaDasCenas2011) return recusaDasCenas2011 // KINEO-RECUSA-IA-2011
      // KINEO-FALA-CLASSICA-FIEL-2026-09-15 — Seedance 0d443007 narrou "The time is exactly 12:00 AM." (o pedido dizia
      // "midnight"): a mesma varredura de datas/horas e de lugares/nomes fora do pedido que protege o hollywood entra
      // aqui, na fala do escritor clássico, ANTES de o footage ser escolhido para ela. Contexto = só o pedido.
      if (!hollywoodPath) {
        const tiradas: string[] = []
        const contextoFalaClassica = comVocabularioDoLugar(prompt) // KINEO-MONUMENTO-2026-10-13 — pedido sem lugar real: a MESMA string; com lugar curado: + sub-lugares/figuras/anos verdadeiros (608449fe perdeu "Hall of Mirrors", "Treaty of Versailles", "World War I")
        const mantidas: string[] = [] // KINEO-META95-ASSUNTO-1910 — frases que ficariam com buraco: ficam inteiras, com o que a IA escreveu
        const reescritas: string[] = [] // KINEO-META95-ASSUNTO-1910 — frases reescritas sem a oração do buraco ("In the year 1923, a…" → "A…")
        for (const sc of scenes) {
          if (typeof sc.voiceover !== 'string' || !sc.voiceover.trim()) continue
          const f = filtrarFalaSemBuraco(sc.voiceover, contextoFalaClassica) // KINEO-META95-ASSUNTO-1910 — frase a frase, nunca com buraco (era removerDatasInventadas + scrubInventedSetting direto na fala: "In the year,", "No Oceano, em,", "O : uma área") [KINEO-MONUMENTO-2026-10-13]
          if (f.mantidas.length) mantidas.push(...f.mantidas) // KINEO-META95-ASSUNTO-1910 [KINEO-MONUMENTO-2026-10-13]
          if (f.reescritas.length) reescritas.push(...f.reescritas) // KINEO-META95-ASSUNTO-1910
          if (f.texto !== sc.voiceover) { sc.voiceover = f.texto; sc.caption = shortCaptionFromVoiceover(f.texto); tiradas.push(...f.removidas) } // KINEO-META95-ASSUNTO-1910
        }
        if (tiradas.length) console.log(`[cinematic] KINEO-FALA-CLASSICA-FIEL: ${tiradas.length} data(s)/hora(s)/nome(s) fora do pedido removida(s) da fala: ${tiradas.map((t) => JSON.stringify(t)).join(', ')}`)
        if (mantidas.length || reescritas.length) console.log(`[cinematic] KINEO-META95-ASSUNTO: fala sem buraco — ${reescritas.length} frase(s) reescrita(s) sem a oração do buraco, ${mantidas.length} mantida(s) inteira(s): ${[...reescritas, ...mantidas].map((t) => JSON.stringify(t.slice(0, 80))).join(', ')}`) // KINEO-META95-ASSUNTO-1910
      }
    }

    // [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29 — roteiro marcado com menos blocos que os 3 clipes (ex.: só
    // HOOK + PAYOFF): a prosa inteira é dividida nos 3 blocos de palavras equilibradas do divisor de sempre — nenhuma palavra
    // muda, a narração continua a do autor (voiceover_script = parsedScript.narration). Prosa e roteiro com 3+ blocos já saem
    // com 3 cenas de resolveVerbatimSegments(…, 3), acima.
    if (seedanceShortFilm && verbatim && scenes.length > 0 && scenes.length < SEEDANCE_SHORT_CLIPS && parsedScript.narration) {
      const blocos = resolveVerbatimSegments({ segments: [], narration: parsedScript.narration }, SEEDANCE_SHORT_CLIPS)
      if (blocos.length > scenes.length) {
        scenes = blocos.map((seg) => ({ description: seg.pexelsQuery, voiceover: seg.voiceover, caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery), stockSearchQuery: seg.pexelsQuery }))
        clipCount = scenes.length
      }
    }
    // [TRAVA 8.2 — "vai" do 15 s] KINEO-CONTAGEM-FALA-15S-2026-09-29 — roteiro marcado com MAIS blocos que os 3 clipes (o caso
    // de sempre do "Let AI structure it": HOOK, MICRO REWARD 1, MICRO REWARD 2, PAYOFF): resolveVerbatimSegments, acima,
    // sorteava 3 dos 4 (0, 2, 3) e o MICRO REWARD 1 sumia das cenas — o ensaio de $0 contava 29 das 40 palavras (FAIL falso,
    // 29/09 08:05 UTC), a pista visual do bloco nunca virava imagem e o clipe do HOOK cobria a fala dele. Agora os blocos
    // vizinhos se juntam em 3 cenas (lib/durationByEngine seedanceShortMarkedScenes): a soma das falas das cenas é a
    // narração inteira, palavra por palavra — a mesma que a voz lê (voiceover_script), a guarda e o plano 3x6 medem.
    if (seedanceShortFilm && verbatim && parsedScript.segments.length > SEEDANCE_SHORT_CLIPS) {
      const juntos = seedanceShortMarkedScenes(parsedScript, SEEDANCE_SHORT_CLIPS)
      if (juntos.length === SEEDANCE_SHORT_CLIPS) {
        scenes = juntos.map((seg) => ({ description: seg.pexelsQuery, voiceover: seg.voiceover, caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery), stockSearchQuery: seg.pexelsQuery }))
        clipCount = scenes.length
      }
    }
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-SEEDANCE-BLOCOS-2026-09-29 — o MESMO defeito do 15 s, nos filmes de
    // 35/60/90 s do Seedance 1.5: roteiro marcado com mais blocos que clipes (o de 35 s nasce com ~7 blocos para 5 clipes)
    // passava pelo sorteio por índice de resolveVerbatimSegments (0, 2, 3, 5, 6) — MICRO REWARD 1 e ESCALATION ficavam sem
    // imagem, a fala deles caía no clipe vizinho (a voz lê a narração inteira, voiceover_script) e o ensaio contava menos.
    // Agora os blocos VIZINHOS se juntam na MESMA quantidade de cenas que o sorteio já tinha (scenes.length: nenhum clipe a
    // mais ou a menos, custo igual), pela mesma lib do 15 s (seedanceShortMarkedScenes, que já recebe N): a soma das falas é
    // a narração inteira, toda pista [Pexels] vira imagem, nenhuma cena sem fala, a maior cena a menor possível, PAYOFF
    // sozinho no último clipe e HOOK no 1º quando der. Com blocos <= clipes nada muda (o sorteio devolve os blocos como
    // estão). Só o Seedance 1.5 da estrada clássica: Kling 2.5, Veo, Sora e hollywood/H3/Omni/S25 nunca entram (isSeedance15
    // já recusa os quatro da estrada hollywood; Kineo 1 é outra rota). Guardião: scripts/test-seedance-blocos-e-voz-2026-09-29.mjs.
    const seedanceClassicFilm = isSeedance15(typeof body.engine === 'string' ? body.engine : null) && !wantsKling && !wantsVeo && !wantsSora
    if (seedanceClassicFilm && !seedanceShortFilm && verbatim && scenes.length > 0 && parsedScript.segments.length > scenes.length) {
      // alinharFatias: este filme não assina clip_word_starts (o compose mostra a cena k na fatia igual k·T/N); entre cortes
      // empatados vence o que começa cada cena perto da sua fatia (revisão de be58db31: 90 s/12 blocos, atraso 29 → 12 palavras).
      const juntosLongo = seedanceShortMarkedScenes(parsedScript, scenes.length, { alinharFatias: true })
      if (juntosLongo.length === scenes.length) {
        console.log(`[cinematic] KINEO-SEEDANCE-BLOCOS: ${parsedScript.segments.length} blocos do autor em ${scenes.length} clipes — vizinhos juntos (falas ${JSON.stringify(juntosLongo.map((s) => s.voiceover.split(' ').filter(Boolean).length))}), nenhum bloco sem imagem`)
        scenes = juntosLongo.map((seg) => ({ description: seg.pexelsQuery, voiceover: seg.voiceover, caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery), stockSearchQuery: seg.pexelsQuery }))
      }
    }

    // ═══ [TRAVA 8.2] VEO-PLANOS-2026-09-29 — no Veo 3.1 o roteiro verbatim em prosa vira planos de 4/6/8 s que CABEM a
    // própria fala (lib/cinematic/veoShots veoVerbatimPlan — a mesma máquina do Kling com a tabela de passos do Veo).
    // Até aqui: ⌈s/8⌉ + 1 planos de 8 s fixos, cada um cobrindo 2-3 frases. Agora cortes e segundos saem juntos: cada
    // bloco cabe na parte útil do seu plano no passo de planejamento (≤ 2,3 pal/s; 4 s → até 8 palavras, 6 s → 12,
    // 8 s → 17), fim de frase quando o preço é o mesmo. Roteiro com marcadores mantém os blocos do autor (segundos por
    // cena mais abaixo). Seedance/Kling/Sora: `wantsVeo` falso, nada roda aqui.
    if (wantsVeo && verbatim && parsedScript.segments.length === 0 && scenes.length > 0) {
      const plano = veoVerbatimPlan(parsedScript.narration, { durationSeconds: duration, wordsPerSecond: narrationRate.wordsPerSecond })
      if (plano.chunks.length > 0) {
        scenes = plano.chunks.map((fala, i) => {
          const pista = veoVisualHint(fala)
          return { description: pista, voiceover: fala, caption: shortCaptionFromVoiceover(fala || pista), stockSearchQuery: pista, clipSeconds: plano.seconds[i] }
        })
        console.log(`[cinematic] VEO-PLANOS: verbatim em ${scenes.length} planos [${plano.seconds.join(',')}] (passo ${plano.pace} pal/s: 4/6/8 s ≤ ${plano.fit.join('/')} palavras; filme ≈ ${plano.needSeconds}s)`)
        clipCount = scenes.length
      }
    }

    // ═══ [TRAVA 8.2] VEO-MARCADO-2026-09-29 — no Veo 3.1 o roteiro MARCADO (HOOK/MICRO REWARD/… com [Pexels: …] por bloco) vira ═══
    // TODOS os blocos do autor em planos que cabem a própria fala. Auditoria de 29/09: (1) o #442 acima dimensiona o verbatim em
    // min(9, …) e resolveVerbatimSegments AMOSTRA 9 blocos por índice (não funde: descarta) — um roteiro de 12 blocos em 60 s saía
    // com 9 cenas, e os 3 blocos pulados (narrados, porque voiceover_script é a narração inteira do autor) ficavam sem plano
    // próprio, com as palavras atribuídas à cena anterior, que transbordava; (2) o bloco acima de fit8 (17 palavras a 2,3 pal/s)
    // ganhava 8 s e a fala invadia ~3 s do plano seguinte. Agora (lib/cinematic/veoShots veoMarkedBeats + veoMarkedPlan): teto =
    // veoMaxShots (12-18, pela imagem que o filme pede — o KLING25-60S-TETO do Veo); acima do teto blocos vizinhos são fundidos,
    // nunca descartados; bloco > fit8 é dividido em 2-3 planos na fronteira de frase/vírgula (descrição [Pexels: …] herdada; o
    // eixo por índice muda o enquadramento) enquanto o teto permitir. Nenhuma palavra muda; as cenas amostradas acima são
    // substituídas inteiras; os segundos viajam em `clipSeconds` pelo mesmo caminho do verbatim (o bloco dos planos do Veo, mais
    // abaixo, os lê prontos). Seedance/Kling/Sora: `wantsVeo` falso, nada roda aqui — seguem no teto 9 de sempre.
    // Guardião: scripts/test-veo-marcado-2026-09-29.mjs.
    let veoMarcadoRelato: { blocos: number; cenas_antes: number; planos: number; teto: number; fundidos: boolean; divididas: number[]; transbordam: number[] } | null = null
    if (wantsVeo && verbatim && parsedScript.segments.length > 0 && scenes.length > 0) {
      const palavrasDoRoteiro = narrationWordCount(parsedScript.narration)
      const teto = veoMaxShots({ verbatim: true, footageSeconds: veoFilmSeconds({ durationSeconds: duration, verbatimWords: palavrasDoRoteiro, wordsPerSecond: narrationRate.wordsPerSecond }) })
      const blocos = veoMarkedBeats(parsedScript.segments, teto)
      const narracaoDoFilme = parsedScript.narration ? parsedScript.narration : blocos.map((b) => b.voiceover).filter(Boolean).join(' ')
      const plano = veoMarkedPlan(narracaoDoFilme, blocos.map((b) => b.voiceover), { durationSeconds: duration, wordsPerSecond: narrationRate.wordsPerSecond, maxShots: teto })
      if (plano.shots.length > 0) {
        const cenasAntes = scenes.length
        scenes = plano.shots.map((p) => {
          const bloco = blocos[p.scene]
          return { description: bloco.pexelsQuery, voiceover: p.voiceover, caption: shortCaptionFromVoiceover(p.voiceover || bloco.pexelsQuery), stockSearchQuery: bloco.pexelsQuery, clipSeconds: p.seconds }
        })
        veoMarcadoRelato = { blocos: parsedScript.segments.length, cenas_antes: cenasAntes, planos: scenes.length, teto, fundidos: blocos.length < parsedScript.segments.length, divididas: plano.divididas.map((i) => i + 1), transbordam: plano.transbordam.map((i) => i + 1) }
        console.log(`[cinematic] VEO-MARCADO: ${parsedScript.segments.length} blocos do autor (${cenasAntes} cenas pelo teto 9) → ${scenes.length} planos [${plano.seconds.join(',')}] = ${plano.seconds.reduce((a, b) => a + b, 0)}s de imagem ≈ US$ ${veoClipsUsd(plano.seconds).toFixed(2)} de clipe (teto ${teto}, passo ${plano.pace} pal/s: 4/6/8 s ≤ ${plano.fit.join('/')} palavras; filme ≈ ${plano.needSeconds}s${veoMarcadoRelato.fundidos ? `, blocos fundidos em ${blocos.length}` : ''}${plano.divididas.length ? `, divididas: ${veoMarcadoRelato.divididas.join(',')}` : ''}${plano.transbordam.length ? `, transbordam em 8 s: ${veoMarcadoRelato.transbordam.join(',')}` : ''})`)
        clipCount = scenes.length
      }
    }

    // ═══ [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 — Kling 2.5 e Veo 3.1 a 15 s com roteiro MARCADO ═══
    // [KINEO-DURACOES-CURTAS-2026-09-29] No filme de 15 s o roteiro marcado (o "Let AI structure it" devolve 4 blocos; colado, até 7) planeja pelo divisor da PROSA do
    // [KINEO-DURACOES-CURTAS-2026-09-29] motor (kling25VerbatimPlan / veoVerbatimPlan: cada plano cabe a sua fala, o mais barato) e cada plano herda as pistas
    // [KINEO-DURACOES-CURTAS-2026-09-29] [Pexels: …] de todos os blocos que a sua fala toca (lib/durationByEngine pistasDosTrechos). Motivo — dinheiro e bloco: bloco a
    // [KINEO-DURACOES-CURTAS-2026-09-29] bloco, um HOOK de 13 palavras pedia 10 s de Kling (11 cabem em 5 s) e 4 blocos viravam 25-30 s de imagem para ~16 s de fala
    // [KINEO-DURACOES-CURTAS-2026-09-29] (15 cr ≈ US$ 2,75 contra ≈ US$ 2,80 de fal+still+voz: margem NEGATIVA, executado no guardião); pelo divisor são 20 s. E
    // [KINEO-DURACOES-CURTAS-2026-09-29] nenhum bloco some (resolveVerbatimSegments sorteava blocos quando havia mais blocos que planos). Nenhuma palavra muda: as
    // [KINEO-DURACOES-CURTAS-2026-09-29] falas dos planos somam a narração. 35/60/90, Seedance e hollywood: nada roda aqui.
    if ((wantsKling || wantsVeo) && duration === SEEDANCE_SHORT_SECONDS && verbatim && parsedScript.segments.length > 0 && parsedScript.narration) { // KINEO-DURACOES-CURTAS-2026-09-29
      const planoCurto = wantsKling ? kling25VerbatimPlan(parsedScript.narration, { durationSeconds: duration, wordsPerSecond: narrationRate.wordsPerSecond }) : veoVerbatimPlan(parsedScript.narration, { durationSeconds: duration, wordsPerSecond: narrationRate.wordsPerSecond }) // KINEO-DURACOES-CURTAS-2026-09-29
      if (planoCurto.chunks.length > 0) { // KINEO-DURACOES-CURTAS-2026-09-29
        const pistasCurtas = pistasDosTrechos(parsedScript.segments, planoCurto.chunks) // KINEO-DURACOES-CURTAS-2026-09-29
        scenes = planoCurto.chunks.map((fala, i) => ({ description: pistasCurtas[i] || fala, voiceover: fala, caption: shortCaptionFromVoiceover(fala), stockSearchQuery: pistasCurtas[i] || fala, clipSeconds: planoCurto.seconds[i] })) // KINEO-DURACOES-CURTAS-2026-09-29
        console.log(`[cinematic] KINEO-DURACOES-CURTAS: 15 s ${wantsKling ? 'Kling 2.5' : 'Veo 3.1'} marcado (${parsedScript.segments.length} blocos) em ${scenes.length} planos [${planoCurto.seconds.join(',')}] pelo divisor da fala, pistas herdadas`) // KINEO-DURACOES-CURTAS-2026-09-29
        clipCount = scenes.length // KINEO-DURACOES-CURTAS-2026-09-29
        if (wantsVeo) veoMarcadoRelato = null // KINEO-DURACOES-CURTAS-2026-09-29: o relato do VEO-MARCADO descrevia os planos substituídos
      } // KINEO-DURACOES-CURTAS-2026-09-29
    } // KINEO-DURACOES-CURTAS-2026-09-29

    // ═══ KINEO-KLING25-PLANOS-5S-2026-09-28 — no Kling 2.5 o roteiro verbatim em prosa vira planos que CABEM a própria fala
    // (lib/cinematic/klingShots kling25VerbatimPlan). Revisão adversarial (28/09, 06fe798a): o divisor por frase fazia cenas
    // de 6 a 23 palavras e dava 5 s a cenas de 15-20 (6-8 s de fala) — a imagem corria na frente da voz. Agora cortes e
    // segundos saem juntos: cada bloco cabe na parte útil do seu plano no passo de planejamento (≤ 2,3 pal/s; 5 s → até 11
    // palavras, 10 s → até 22), fim de frase quando o preço é o mesmo, vírgula dentro de frase que não cabe num plano,
    // palavra só sem outro jeito. O divisor de palavras iguais logo acima continua sendo o de Seedance/Veo, byte a byte;
    // roteiro com marcadores mantém os blocos do autor. Nenhuma palavra muda: a soma das cenas é o roteiro.
    if (wantsKling && verbatim && parsedScript.segments.length === 0 && scenes.length > 0) {
      const plano = kling25VerbatimPlan(parsedScript.narration, { durationSeconds: duration, wordsPerSecond: narrationRate.wordsPerSecond })
      if (plano.chunks.length > 0) {
        scenes = plano.chunks.map((fala, i) => {
          const pista = kling25VisualHint(fala)
          return { description: pista, voiceover: fala, caption: shortCaptionFromVoiceover(fala || pista), stockSearchQuery: pista, clipSeconds: plano.seconds[i] }
        })
        console.log(`[cinematic] KLING25-PLANOS-5S: verbatim em ${scenes.length} planos [${plano.seconds.join(',')}] (passo ${plano.pace} pal/s: 5 s ≤ ${plano.fitShort} palavras, 10 s ≤ ${plano.fitLong}; filme ≈ ${plano.needSeconds}s)`)
        clipCount = scenes.length
      }
    }

    // ═══ KINEO-ZERO-SCENES-FALLBACK-2026-09-04 — construtor vazio nao vira filme perdido ═══
    //
    // archiveunknownmedia@gmail.com (04/09) chegou ao despacho com scenes=[] TRES
    // vezes seguidas: crédito debitado, zero POSTs, estorno, e a tela culpava o
    // fornecedor (corrigido no #21). Pelo código, nenhum construtor deveria
    // devolver vazio para texto não-vazio: generateScenes preenche até o
    // clipCount e resolveVerbatimSegments só esvazia sem narração. Mas o evento
    // cinematic_dispatch_result (planned:0, http 503) prova que aconteceu, e o
    // texto original de 922 chars não fica guardado — a telemetria
    // cinematic_zero_scenes_planned do #21 é quem vai dizer o formato exato.
    //
    // Aqui: quando o construtor escolhido devolve ZERO cenas, o OUTRO tenta.
    //   verbatim → planner de IA sobre o texto cru (o cliente pediu "as is",
    //              mas não há fala a preservar; melhor um filme que erro);
    //   ai → divisor determinístico do texto, SÓ se o texto não parece uma
    //        instrução ("Create a 60-second short about...") — narrar uma
    //        instrução em voz alta seria pior que a mensagem verdadeira do #21,
    //        que manda "deixar a IA estruturar" (foi o que salvou a 4ª tentativa).
    // Para todo pedido que HOJE gera filme (scenes.length > 0) este bloco não
    // executa uma linha — trava de qualidade do fundador (03/09) preservada.
    if (scenes.length === 0 && prompt.trim().length > 0) {
      const origem = verbatim ? 'verbatim' : 'ai'
      const pareceInstrucao = looksLikeInstruction(prompt)
      let recuperadas: typeof scenes = []
      let via: 'unbracket' | 'ai_planner' | 'verbatim_split' | 'none' = 'none'
      try {
        if (verbatim) {
          // KINEO-UNBRACKET-2026-09-04 — CAUSA RAIZ REPRODUZIDA: cleanNarration
          // (lib/scriptParser.ts) apaga tudo entre colchetes, porque [Pexels: ...]
          // e direcao de cena. O ChatGPT devolve roteiros com TODA fala entre
          // colchetes ("[Narrator: ...]", "[HOOK – 0:00-0:02: ...]"): a narracao
          // vira vazia, resolveVerbatimSegments devolve [] e o filme morre com
          // credito debitado. Probes de 04/09: 3 formatos assim -> 0 chars; sem
          // os colchetes -> 107-154 chars, 7 segmentos. Primeira tentativa,
          // portanto: tirar colchetes (e faixas de tempo "0:00-0:02:", que a TTS
          // leria em voz alta) e re-parsear — sao as PALAVRAS DO CLIENTE, que e
          // o que "use my script as is" promete. So se isso tambem der vazio a
          // IA reescreve (segundo recurso abaixo).
          // Linha que e so direcao de cena ('Visual: ...', 'Camera: ...', 'Music: ...')
          // sai antes do re-parse: recuperar as palavras do cliente nao pode virar
          // uma voz lendo 'Visual: stormy sky'. Se so sobrar direcao, cai na IA.
          const DIRECAO_LINHA = /^\s*(visual|visuals|camera|shot|shots|music|sfx|sound|style|tone|lighting|title|format|duration|aspect|caption|captions|text on screen|on-screen text|b-roll|broll|scene\s*\d+)\s*[:\-\u2013]/i
          const desembrulhado = prompt
            .replace(/\b\d{1,2}:\d{2}\s*[-\u2013]\s*\d{1,2}:\d{2}\s*:?/g, ' ')
            .split(/\r?\n/)
            .map((l) => l.replace(/[\[\]]/g, ' '))
            .filter((l) => !DIRECAO_LINHA.test(l))
            .join('\n')
          const reparse = parseUserScript(desembrulhado)
          const beats = reparse.narration.trim() ? resolveVerbatimSegments(reparse, clipCount) : []
          if (beats.length > 0) {
            recuperadas = beats.map((seg) => ({
              description: seg.pexelsQuery,
              voiceover: seg.voiceover,
              caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery),
              stockSearchQuery: seg.pexelsQuery,
            }))
            via = 'unbracket'
            // [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29 — revisão de dinheiro (29/09): este resgate roda DEPOIS
            // da divisão em 3 blocos acima; um roteiro todo entre colchetes com só HOOK + PAYOFF saía com 2 cenas, cada uma com os
            // segundos pensados para 3 clipes (2 × 6 = 12 s de imagem para ~17 s de fala → reuso). A prosa desembrulhada inteira
            // vai ao mesmo divisor de palavras equilibradas, em 3 blocos; nenhuma palavra muda.
            if (seedanceShortFilm && recuperadas.length < SEEDANCE_SHORT_CLIPS) {
              const blocos3 = resolveVerbatimSegments({ segments: [], narration: reparse.narration }, SEEDANCE_SHORT_CLIPS)
              if (blocos3.length > recuperadas.length) recuperadas = blocos3.map((seg) => ({ description: seg.pexelsQuery, voiceover: seg.voiceover, caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery), stockSearchQuery: seg.pexelsQuery }))
            }
          } else {
            const generated = await generateScenes(prompt.slice(0, SCENE_WRITER_INPUT_MAX_CHARS), clipCount, hollywoodPath ? undefined : classicVisualPolicy, hollywoodPath ? undefined : classicWriterOptions)
          recuperadas = generated.map((s) => ({
            description: s.description,
            voiceover: s.voiceover ?? '',
            caption: s.caption ?? shortCaptionFromVoiceover(duration === 15 ? s.voiceover ?? '' : s.description),
            stockSearchQuery: s.stockSearchQuery,
            aiPrompt: s.description,
          }))
            const recusaDasRecuperadas2011 = await recusaDoEscritorDeCenas2011(recuperadas.map((s) => s.voiceover)) // KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]
            if (recusaDasRecuperadas2011) return recusaDasRecuperadas2011 // KINEO-RECUSA-IA-2011
            via = 'ai_planner'
          }
        } else if (!pareceInstrucao) {
          const picked = resolveVerbatimSegments(parseUserScript(prompt), clipCount)
          recuperadas = picked.map((seg) => ({
            description: seg.pexelsQuery,
            voiceover: seg.voiceover,
            caption: shortCaptionFromVoiceover(seg.voiceover || seg.pexelsQuery),
            stockSearchQuery: seg.pexelsQuery,
          }))
          via = 'verbatim_split'
        }
      } catch (e) {
        console.warn('[cinematic] zero-scenes fallback falhou:', e instanceof Error ? e.message : String(e))
      }
      if (recuperadas.length > 0) scenes = recuperadas
      try {
        await cinematicAdmin.from('events').insert({
          user_id: user.id,
          name: 'cinematic_zero_scenes_recovered',
          path: '/api/generate-video-cinematic',
          metadata: {
            generation_id: generationId,
            from: origem,
            via,
            recovered: recuperadas.length,
            clip_count: clipCount,
            looks_like_instruction: pareceInstrucao,
            has_markers: parsedScript.hasMarkers === true,
            segments: parsedScript.segments.length,
            narration_chars: parsedScript.narration.length,
            prompt_chars: prompt.length,
          },
        })
      } catch { /* telemetria nunca derruba a resposta */ }
    }
    if (!verbatim) { const metaDasCenas = cenasSemMetaTexto(scenes, shortCaptionFromVoiceover); if (metaDasCenas.removidas.length) void writeServerEvent({ name: CENA_META_TEXTO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, scenes: metaDasCenas.cenas, removed: metaDasCenas.removidas.map((f) => f.slice(0, 160)), engine: typeof body.engine === 'string' ? body.engine : 'seedance', version: 'meta95_ideia_1910' } }) } // KINEO-META95-IDEIA-1910 — caminho antigo (generateScenes, verbatim=false): fala que descreve a cena/instrução/"voiceover" (5cb320bb) sai como FRASE INTEIRA, nunca é narrada; o roteiro do cliente (verbatim) nunca é tocado
    if (rubricaLigada1112Rota) { const rc1112 = cenasSemRubrica1112(scenes, shortCaptionFromVoiceover); if (rc1112.removidas.length) void writeServerEvent({ name: RUBRICA_NAO_VIRA_FALA_EVENTO_1112, userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: RUBRICA_NAO_VIRA_FALA_VERSAO_1112, generation_id: generationId, onde: 'cenas', scenes: rc1112.cenas, removed: rc1112.removidas.map((r) => r.slice(0, 160)), verbatim, engine: typeof body.engine === 'string' ? body.engine : null } }).catch(() => {}) } // KINEO-RUBRICA-NAO-VIRA-FALA-1112 — em todo caminho: a fala que a IA escreveu cena a cena também (a legenda acompanha)
    if (falaSemRotulo0812) { const r0812 = rotulosDeFalante0812(scenes.map((s) => s.voiceover).join('\n')); if (r0812.length) scenes = scenes.map((s) => ({ ...s, voiceover: semRotulosDeFalante0812(s.voiceover, r0812), caption: semRotulosDeFalante0812(s.caption, r0812) })) } // KINEO-OMNI15-NOTA95-0812 — os mesmos rótulos saem da fala e da legenda de cada cena (o texto visual da cena fica)
    // L2B - prefer the smart BrollPlan per-scene cinematic prompt when provided
    const decisaoPlanoDeBroll = decidirPlanoDeBroll({ blocosDoPlano: planScenes.length, falasDasCenas: scenes.map((s) => s.voiceover), falasDosBlocos: parsedScript.segments.map((s) => s.voiceover), verbatim }) // KINEO-TRILHA-15S — o plano só vale se as cenas do filme SÃO os blocos dele, um por um (lib/cinematic/planoDeBroll.ts)
    const planoDeBrollAplicado = hollywoodPath ? planScenes.length > 0 : decisaoPlanoDeBroll.aplicar // KINEO-TRILHA-15S — hollywood: como sempre (o planejador dele reescreve as cenas)
    if (!hollywoodPath && planScenes.length > 0 && !planoDeBrollAplicado) { console.log(`[cinematic] KINEO-TRILHA-15S: plano de b-roll ignorado (${decisaoPlanoDeBroll.motivo}: ${planScenes.length} blocos no plano, ${scenes.length} cenas no filme) — cada imagem nasce da fala do próprio clipe`); void writeServerEvent({ name: 'broll_plan_descartado', userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, ...decisaoPlanoDeBroll, engine: typeof body.engine === 'string' ? body.engine : 'seedance', duration, verbatim, dry_run: body.dry_run === true } }) } // KINEO-TRILHA-15S
    if (planoDeBrollAplicado) { // KINEO-TRILHA-15S — era: if (planScenes.length > 0) {
      scenes = scenes.map((s, i) => { const bp = planScenes[i]?.brollPrompt; return bp && bp.trim().length > 20 ? { ...s, aiPrompt: bp.trim() } : s })
    }

    // #441 — verbatim path has no cinematic description (description === stock
    // query). Generate a shot description in the approved format from the
    // narration so Seedance gets a shot to direct, not keyword soup. Best-effort:
    // on failure each scene falls back to its stock query in submitAllScenes.
    // KINEO-HOLLYWOOD-2026-07-09 — skipped for hollywood: planHollywoodScenes
    // writes its own per-scene prompts (people allowed), so the faceless
    // description pass would be wasted work.
    // [TRAVA 8.2] KLING25-DESCRICOES-2026-09-28 — cobertura TOTAL e fallback que nunca é a fala. Render real 28/09 02:35 UTC
    // (Kling 2.5, 18 planos, 17 descrições): a cena 18 caía em `stockSearchQuery`, que no verbatim são as PALAVRAS FALADAS
    // (kling25VisualHint / verbatimBeats.pexelsQuery) — "a monster like this… Follow for the next one" virou dinossauro.
    // Agora: acima de 12 cenas o descritor vai em 2 lotes paralelos, as faltantes são re-pedidas uma vez, e a cena que
    // AINDA ficar sem descrição nasce do SUJEITO da vizinha válida com outro enquadramento (completeSceneDescriptions);
    // fala que é só CTA repete o assunto do filme. Caminho clássico (Seedance/Kling/Veo/Sora); hollywood intocado.
    const cenasSemDescricaoDoModelo = new Set<number>() // índices 0-based cujo plano veio do fallback: o supervisor fala×imagem não pode devolvê-los à criatura/CTA literal
    // KINEO-PLANO-DA-FALA-1911 (A1) [CEO 19/11] — o Kling 4 grátis com cena fundida: cada SEÇÃO ganha a sua descrição, do pedido e da fala dela, numa
    // chamada do mesmo descritor que corre EM PARALELO com a das cenas (lida só na montagem dos planos). As cenas e a reserva não mudam. 'off' = nada.
    const kling4DescritorForte1911 = kling4TrialCandidate && verbatim && planoDaFalaLigado(KLING4_DESCRITOR_FORTE_1911, isDryRunAccount(user.email)) && parsedScript.segments.length >= scenes.length && parsedScript.segments.length <= 5 // KINEO-DESCRITOR-FORTE-1911 (A2): todo plano do grátis nasce da sua seção
    const kling4PlanoDaFala1911 = kling4DescritorForte1911 || (kling4TrialCandidate && verbatim && planoDaFalaLigado(KLING4_PLANO_DA_FALA_1911, isDryRunAccount(user.email)) && parsedScript.segments.length > scenes.length)
    const usosDoDescritorA2: Array<{ model: string; usage: unknown; ms: number }> = [] // KINEO-DESCRITOR-FORTE-1911 (A2) — tokens e tempo de cada chamada do descritor por seção (o ensaio do dry_run devolve)
    const descricoesDasSecoesK4: Promise<(string | null)[]> | null = kling4PlanoDaFala1911
      ? generateCinematicDescriptions(secoesParaODescritor(parsedScript.segments), kling4DescritorForte1911 ? topicoDoDescritorA2(body.original_idea, prompt) : topicoComoDado(prompt), classicVisualPolicy, undefined, desenhoInfantil.ativo ? { name: desenhoInfantil.personagem.name, sheet: desenhoInfantil.personagem.sheet } : null, true, true, kling4DescritorForte1911 ? MODELO_DO_DESCRITOR_FORTE : undefined, (u) => { usosDoDescritorA2.push(u) })
        .then((d) => descricoesPorSecao(d, parsedScript.segments.length)).catch(() => descricoesPorSecao(null, parsedScript.segments.length))
      : null
    if (verbatim && !planoDeBrollAplicado && !hollywoodPath) { // KINEO-TRILHA-15S — era: planScenes.length === 0 (com plano fora de posição, o descritor era pulado)
      let cobertura: DescriptionCoverage = { descriptions: scenes.map(() => null), lotes: 0, repedidas: [], recuperadas: [], erros: [] }
      try {
        cobertura = await describeScenesCovered(scenes.length, async (numeros) => await generateCinematicDescriptions(numeros.map((n) => scenes[n]), prompt, classicVisualPolicy, numeros.length === scenes.length ? undefined : { numeros: numeros.map((n) => n + 1), total: scenes.length }, desenhoInfantil.ativo ? { name: desenhoInfantil.personagem.name, sheet: desenhoInfantil.personagem.sheet } : null, kling4TrialCandidate && scenes.length === 3)) // ≤ 12 cenas: sem `lote` — mensagens byte-idênticas às de hoje // KINEO-DESENHO-LEO-0111 — desenho: a regra do protagonista no descritor // KINEO-K4-SUJEITO-0111 v7 — a regra do sujeito só com as 3 cenas que o Kling 4 grátis aceita (com outra contagem o filme já cai no Seedance: fallback_plan_unavailable)
      } catch (e) {
        console.warn('[cinematic] #441 description generation skipped:', e instanceof Error ? e.message : String(e))
      }
      const completas = completeSceneDescriptions({
        descriptions: cobertura.descriptions.map((d, i) => (d && looksLikeModelRefusal(d) ? (registrarRecusa2011('descritor', d, false), null) : d ?? null) ?? scenes[i].aiPrompt ?? null), // prosa já existente (planner do zero-scenes) vale como descrição · KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)]: descrição que é recusa do descritor = sem descrição (o complemento de sempre, nunca a frase ao motor)
        scenes: scenes.map((s) => ({ voiceover: s.voiceover, hint: s.stockSearchQuery || s.description })),
        topic: prompt,
      })
      // PEDIDO-FIEL-2610 — planning is AFTER the existing debit; refund must be confirmed.
      // No empty description may fall back to raw narration or another scene's subject.
      const descriptionReview = (completas as typeof completas & { reviewRequired?: number[] }).reviewRequired ?? []
      if (descriptionReview.length) {
        const refunded = await confirmCinematicRefund()
        const released = refunded && await releaseBirthClaim('scene_description_requires_review')
        return NextResponse.json({
          error: sceneDescriptionReviewMessage(body.language, refunded),
          qualityCheckFailed: true, reason: 'scene_description_requires_review', review_required: true,
          generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
          scenes_requiring_review: descriptionReview.map(index => index + 1),
        }, { status: refunded ? 422 : 503 })
      }
      scenes = scenes.map((s, i) => ({ ...s, aiPrompt: completas.descriptions[i] }))
      for (const f of completas.fallbacks) cenasSemDescricaoDoModelo.add(f.index)
      const got = cobertura.descriptions.filter(Boolean).length
      console.log(`[cinematic] #441 cinematic descriptions: ${got}/${scenes.length} scenes (${cobertura.lotes} lote(s)${cobertura.repedidas.length ? `; re-pedidas ${cobertura.repedidas.map((i) => i + 1).join(',')} → ${cobertura.recuperadas.length} recuperada(s)` : ''}${cobertura.erros.length ? `; erros: ${cobertura.erros.join(' | ')}` : ''})`)
      if (completas.fallbacks.length) console.warn(`[cinematic] KLING25-DESCRICOES: ${completas.fallbacks.length} cena(s) sem descrição do modelo — prompt visual nasceu do sujeito, nunca da fala: ${completas.fallbacks.map((f) => `cena ${f.index + 1} (${f.source})`).join(', ')}`)
    }

    // #370 — Submit strategy is per-engine (see submitAllScenes below):
    // Seedance/Veo submit with BOUNDED CONCURRENCY (pool of 3) since they have
    // no shared-alias throttle; Kling stays SERIAL with a 450ms stagger because
    // its alias throttles per user (firing 5-6 kling submits at once tripped a
    // burst/rate limit that 4xx'd exactly one clip — the old "submitted 4/5"
    // repeated-clip bug). KINEO-RETRY-2026-07-24 — EVERY scene now gets ONE real
    // retry (submitScene): an EXPLICIT non-ambiguous reject is re-POSTed once
    // after an ~800ms backoff before the scene is dropped to null. Ambiguous
    // rejects are NEVER retried (the job may already exist) — the scene stays
    // null and its claim stays pending, preserving the no-double-charge contract.
    // Push #402 — engine is the user's explicit choice (Kling already gated to
    // Studio above). If Kling fails entirely, fall back to Seedance AND drop the
    // charge to the Seedance price so the user is never billed 50 cr for a
    // Seedance video. Single model per generation keeps the status poll simple.
    const usedModel = wantsKling ? KLING_MODEL : wantsVeo ? VEO_MODEL : wantsSora ? SORA_MODEL : SEEDANCE_MODEL

    // KINEO-SEEDANCE-720-ALL-2026-07-06 — Seedance runs 720p on EVERY plan
    // (~$0.26/clip). 1080p (~$0.62/clip) blew the Studio margin (10 videos =
    // $43.40 cost > $37.90) so it's retired for Seedance — 1080p now lives only
    // in Kling, the premium engine. hd stays false; Kling sets its own params.
    const hd = false

    // KINEO-SEED-2026-07-24 — ONE deterministic seed for this whole generation,
    // shared by every classic scene (Seedance/Kling/Veo) so the clips are drawn
    // from the same latent neighborhood and look connected instead of like
    // unrelated shots. Derived from billingReference (stable per user+generation)
    // so retrying the SAME generationId reuses the SAME seed — no re-dicing.
    const generationSeed = bancoProvaStills && bancoProvaPedido.seed !== null ? bancoProvaPedido.seed : deterministicSeed(billingReference) // KINEO-BANCO-PROVA-2710 — o banco fixa a semente por caso (mesmo caso = mesmos stills entre rodadas; só muda o que o pipeline mudou); era: deterministicSeed(billingReference)

    // KINEO-ERA-LOCK-2026-07-09 — era detected ONCE from the full narration +
    // topic, then appended to EVERY scene prompt below (code-enforced; survives
    // any GPT slip in the per-scene visual prompts).
    // KINEO-VIGIA-ERA-2026-09-11 — a era vem SÓ das palavras da história
    // (tema + fala), nunca da camada visual escrita pelo GPT. Render c636e7a0
    // (Seedance, 11/09 19:33 UTC, conto de terror em PT-BR com telefone que
    // recebe MENSAGEM): o descritor inventou "1910 New England farmhouse" numa
    // cena, o `1910` casou com ERA_YEAR_RE e as 7 cenas subiram com "period
    // piece set strictly in the year 1910, no modern objects" — para uma
    // história de hoje. O deslize do GPT que a trava devia sobreviver era
    // justamente o que a estava disparando.
    const eraSuffix = eraLockSuffix(
      `${prompt} ${scenes.map((s) => s.voiceover ?? '').join(' ')}`,
    )
    if (eraSuffix) console.log('[cinematic] era-lock active for this render')
    if (styleAnchor.look !== 'photoreal') console.log(`[cinematic] style-lock: ${styleAnchor.look}`)
    if (storyMode) console.log(`[cinematic] story-mode: look=${styleAnchor.look} character=${storyCharacter ?? '-'}`)

    // ── KINEO-HOLLYWOOD-2026-07-09 — HOLLYWOOD MODE 2.0 ─────────────────────
    // Dedicated path: GPT plans dialogue/cinematic/support scenes with ONE
    // fictional character + ONE environment + ONE styleSheet (KINEO-HOLLYWOOD-22),
    // each scene is submitted to ITS engine (Kling3 dialogue+support / Veo3.1
    // cinematic — Seedance out since 22) with NATIVE AUDIO ON, and the
    // response carries the per-scene metadata compose needs (engines,
    // narrations, seconds). buildFacelessCinematicPrompt / PERSON_NOUN_RE are
    // intentionally NOT applied — fictional people are the point here. The
    // era-lock suffix IS kept (period accuracy still matters).
    if (hollywoodPath) {
      // KINEO-VERBATIM-SEM-MARCADOR-2026-08-24 — no verbatim sem marcadores,
      // parsedScript.narration vem vazio (não há segmentos para extrair); o
      // roteiro é o PROMPT INTEIRO. Sem este fallback, o verbatim recém-ligado
      // cairia no join dos voiceovers do GPT — o exato texto que o contrato
      // proíbe de virar trilho.
      const hollywoodVoiceover = verbatim
        ? (parsedScript.narration && parsedScript.narration.trim().length > 0
            ? parsedScript.narration
            : prompt.trim())
        : scenes.map((s) => s.voiceover).filter(Boolean).join(' ')

      // KINEO-HOLLYWOOD-HOST-2026-07-13 — language/vertical hoisted (the host
      // voice resolution below needs both; the same `vertical` reaches
      // /api/compose from the client, so both routes pin the same persona).
      const hollywoodLanguage: HollywoodLanguage = isHollywoodLanguage(narrationLanguage.language) ? narrationLanguage.language : 'en' // KINEO-IDIOMA-DO-TEXTO · KINEO-IDIOMAS-15: o portão lá em cima já recusou o resto
      const hollywoodVertical =
        typeof body.vertical === 'string' && body.vertical.trim() ? body.vertical.trim().toLowerCase() : undefined

      // ── KINEO-SALVAGE-2026-08-17 — RETOMADA DE RENDER ────────────────────
      // Madrugada de 17/08: um render morreu com 4/6 cenas PRONTAS e pagas no
      // fal (~$8) e o Retry recomeçava do zero — replanejava, re-pagava e
      // re-esperava as 4 cenas que JÁ EXISTIAM. Agora todo submit Hollywood
      // grava plano+ids em hollywood_resume (chave: user+fingerprint do
      // pedido); um novo pedido IGUAL dentro de 2h reaproveita as cenas
      // completas/na fila e re-submete só as falhadas — planner e âncoras
      // nem rodam. Fail-open total: qualquer erro aqui cai no caminho normal.
      const salvageDb = (() => {
        try {
          const url = process.env.NEXT_PUBLIC_SUPABASE_URL
          const key = process.env.SUPABASE_SERVICE_ROLE_KEY
          if (!url || !key) return null
          return createAdminClient(url, key, { auth: { persistSession: false } })
        } catch { return null }
      })()
      const salvageFp = createHash('md5')
        .update(`${user.id}|hollywood${explicitFilmLook ? `:${explicitFilmLook}` : ''}|${Math.round(duration || 60)}|${prompt.trim().toLowerCase()}`)
        .digest('hex')
      // ═══ KINEO-SALVAGE-DRYRUN-2026-08-25 — DRY-RUN NUNCA ENTRA NO SALVAGE ═══
      // O caso de 12:56Z: dois dry-runs do MESMO roteiro casaram o fingerprint
      // do render 422 de 12:41, o salvage devolveu as cenas MORTAS antes do
      // gate de dry-run rodar, e cada chamada settlou + debitou 150 (300 no
      // total, estornados à mão via grant-credits). Dry-run é bancada de
      // estudo: SEMPRE plano fresco, NUNCA toca submissão guardada, NUNCA
      // despacha — por isso ele pula o salvage inteiro.
      if (salvageDb && !(body.dry_run === true && isDryRunAccount(user.email))) { // KINEO-DRY-RUN-AUTORIZADO-2026-09-14: só o ensaio AUTORIZADO pula o salvage
        try {
          const { data: sv } = await salvageDb
            .from('hollywood_resume')
            .select('response, request_ids, models, created_at')
            .eq('user_id', user.id)
            .eq('fingerprint', salvageFp)
            .maybeSingle()
          if (sv && Date.now() - new Date(sv.created_at as string).getTime() < 2 * 60 * 60 * 1000) {
            // KINEO-SALVAGE-SCOPE-2026-08-17 — flagrado pelo fundador no 1o
            // uso real: ele RE-GEROU um pedido identico apos um render
            // COMPLETO e a retomada devolveu as cenas velhas (86% em 1min,
            // "ja tinha renderizado as cenas?"). Retomada existe SO pra
            // falha: se ja existe video COMPLETO deste user com este mesmo
            // prompt desde o snapshot, o pedido novo e um refazer — snapshot
            // e descartado e o caminho normal (plano fresco) assume.
            const { data: doneVid } = await salvageDb
              .from('videos')
              .select('id')
              .eq('user_id', user.id)
              .eq('status', 'completed')
              .gte('created_at', sv.created_at as string)
              .ilike('topic', `${prompt.trim().slice(0, 60).replace(/[%_]/g, '')}%`)
              .limit(1)
              .maybeSingle()
            if (doneVid) {
              console.log('[cinematic] SALVAGE descartado: render anterior deste pedido ja COMPLETOU — refazer = plano fresco')
              await salvageDb.from('hollywood_resume').delete().eq('user_id', user.id).eq('fingerprint', salvageFp)
              throw new Error('__salvage_skip__')
            }
            const storedResp = sv.response as Record<string, unknown>
            const storedIds = (sv.request_ids as (string | null)[]) ?? []
            const storedModels = (sv.models as string[]) ?? []
            const sPrompts = (storedResp.scene_prompts as string[]) ?? []
            const sAnchors = (storedResp.scene_anchor_urls as (string | null)[]) ?? []
            const sSeconds = (storedResp.scene_seconds as number[]) ?? []
            if (storedIds.length > 0 && storedIds.length === storedModels.length) {
              const falKey = process.env.FAL_KEY
              if (falKey) fal.config({ credentials: falKey })
              const freshIds: (string | null)[] = []
              // ═══ KINEO-SALVAGE-ESTORNO-2026-09-15 — a incerteza é herdada, não inventada ═══
              // Render a791cb45 (fundador, 15/09 19:29Z): o salvage reaproveitou os 7 clipes
              // COMPLETED do 7bb62a29 (nenhum POST novo), o compose recusou por qualidade e o
              // estorno NÃO saiu — esta linha cravava submission_uncertain=true em todo salvage,
              // e o portão de estorno (lib/cinematic/qualityRejection) recusa, com razão, estornar
              // uma submissão incerta. 45 cr ficaram debitados por um filme que não existe.
              // Agora a incerteza é a da submissão ORIGINAL (assinada no claim reaproveitado);
              // um slot sem id durável (status/result/re-submissão que falhou) volta a marcá-la.
              cinematicSubmissionUncertain = storedResp.submission_uncertain !== false
              let reused = 0
              let resubmitted = 0
              for (let i = 0; i < storedIds.length; i++) {
                let keep: string | null = null
                const rid = storedIds[i]
                if (rid && falKey) {
                  try {
                    const st = (await fal.queue.status(storedModels[i], { requestId: rid })) as { status?: string }
                    // KINEO-SALVAGE-CADAVER-2026-08-25 — 'COMPLETED' NÃO basta:
                    // clipe que morreu em 422 (o caso Omni de 12:41, image_url
                    // faltando) também reporta COMPLETED — completou EM ERRO.
                    // O salvage revendeu 7 cadáveres como cenas prontas. Agora
                    // COMPLETED só conta se o RESULT devolver um vídeo de
                    // verdade; result que lança (o 422 relança aqui) = cena
                    // morta = re-submete abaixo com o prompt guardado.
                    if (st.status === 'IN_PROGRESS' || st.status === 'IN_QUEUE') {
                      keep = rid
                      reused++
                    } else if (st.status === 'COMPLETED') {
                      const res = (await fal.queue.result(storedModels[i], { requestId: rid })) as { data?: { video?: { url?: string } } }
                      const vurl = res?.data?.video?.url
                      if (typeof vurl === 'string' && vurl.startsWith('http')) {
                        keep = rid
                        reused++
                      }
                    }
                  } catch { /* status/result irrecuperável → re-submete abaixo */ }
                }
                if (!keep && sPrompts[i]) {
                  try {
                    keep = await submitToFal(sPrompts[i], storedModels[i], false, true, sSeconds[i], sAnchors[i] ?? undefined)
                    if (keep) { resubmitted++; providerSubmissionMayExist = true }
                  } catch { keep = null }
                }
                freshIds.push(keep)
              }
              if (freshIds.some((id) => !id)) cinematicSubmissionUncertain = true // slot sem prova durável: nunca autoriza estorno por qualidade
              const okSec = sSeconds.reduce((a, s, i) => a + (freshIds[i] ? (s || 0) : 0), 0)
              const totSec = sSeconds.reduce((a, s) => a + (s || 0), 0) || 1
              if (freshIds.some(Boolean) && okSec >= totSec * 0.6) {
                if (reused > 0) providerSubmissionMayExist = true
                console.log(
                  `[cinematic] SALVAGE: ${reused} cenas reaproveitadas + ${resubmitted} re-submetidas (fp=${salvageFp.slice(0, 8)}) — planner/âncoras pulados`,
                )
                const patched: Record<string, unknown> = {
                  ...storedResp,
                  generationId,
                  fal_request_ids: freshIds,
                  fal_models: storedModels,
                  fal_model: storedModels[0] ?? HOLLYWOOD_MODELS.dialogue,
                }
                { const c = ctxDespacho(); c.claimAction = 'published' } // KINEO-VIGIA-LEDGER-2026-09-11
                return publishCinematicResponse(patched, freshIds, storedModels)
              }
              console.warn('[cinematic] SALVAGE inviável (cenas insuficientes) — replanejando do zero')
            }
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e)
          // '__salvage_skip__' = descarte intencional (render anterior ja
          // completou) — segue pro plano fresco sem alarde.
          if (msg !== '__salvage_skip__') {
            // KINEO-353A.1 — sem mensagem livre: pode ser FalQueueSubmitError,
            // cuja `message` carrega ate 300 chars do corpo do fornecedor.
            console.warn('[cinematic] salvage lookup falhou (caminho normal):',
              e instanceof Error ? e.name : 'unknown')
          }
        }
      }

      // KINEO-TIKTOK-61-2026-08-17 — regra de negocio do fundador: "se a
      // gente vende 60 segundos, tem que entregar pelo menos 61" (Creator
      // Rewards do TikTok so paga acima de 1:00). O plano mira ALEM do
      // pedido (60 → 68) porque a entrega encolhe ~10% (fala real menor que
      // o planejado + gapfix). Aterrissagem esperada: 61-65s.
      // ═══ KINEO-ALVO-2026-08-20 — O ALVO PASSA A VALER ATÉ 90s ═══════════
      // O clamp era `min(60)`: pedir 90 entregava 60. Fechava o tier de maior
      // alcance antes de ele existir. Medido em 6M de vídeos do TikTok
      // (Socialinsider, jan-jun/2026): 60-90s rende 7.200 views medianas contra
      // 2.200 de 30-60s — e 90-120s rende 9.620, com engajamento SUBINDO.
      //
      // O OVERSHOOT NÃO É GORDURA, É O CONTRATO. A narração é o trilho mestre
      // (Contrato C1: o texto do usuário é lido verbatim), e fala real quase
      // nunca bate a estimativa de 2,3 palavras/segundo. Se o alvo fosse o
      // número exato, o vídeo fecharia ABAIXO dele — que foi exatamente o que
      // aconteceu com o Seedance: pedia 60, entregava 49 de média.
      // Então miramos ACIMA e deixamos a narração puxar para baixo:
      //   35s → 39  (margem de 4s; não há piso de monetização a defender aqui)
      //   60s → 68  (o Rewards do TikTok exige >60 e descarta view com <5s
      //              assistidos; 60,5s é o pior lugar possível de se estar —
      //              qualquer diferença de encoding derruba a elegibilidade.
      //              O piso operacional real é 63-65s, e 68 dá folga a isso)
      //   90s → 98  (mesma proporção de folga)
      // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 (entrega 3) — o piso do alvo era 30
      // [KINEO-DURACOES-CURTAS-2026-09-29] (Math.max(30, …)): 15 s pedidos planejavam 34 s (o furo que a rota recusava). Agora o piso é o menor alvo que a estrada
      // [KINEO-DURACOES-CURTAS-2026-09-29] oferece (15 — lib/durationByEngine HOLLYWOOD_ENGINE_DURATIONS): 15 → 17 (+2: a entrega encolhe ~10 %, 1,5 s num filme de
      // [KINEO-DURACOES-CURTAS-2026-09-29] 15; +4 seria 27 % de imagem paga a mais), 30 → 34 (+4, o tier curto de sempre). 35/60/90 → 39/68/98, byte a byte.
      const hollywoodTarget = (() => {
        const req = Math.max(15, Math.min(90, Math.round(duration || 60))) // KINEO-DURACOES-CURTAS-2026-09-29: piso 30 → 15
        if (req >= 85) return req + 8   // tier 90s
        if (req >= 55) return req + 8   // tier 60s — piso do TikTok Rewards
        if (req < 30) return req + 2    // KINEO-DURACOES-CURTAS-2026-09-29: tier 15 s
        return req + 4                  // tier curto
      })()

      // KINEO-FICHA-DO-PEDIDO-2026-09-15 — ensaio do Omni no deploy 0833bdd2: a ficha ia só na 1ª chamada e o plano final
      // vinha de um REPLAN (coerência/duração) sem ela → "25 years old, Hispanic descent". Uma constante, todas as chamadas.
      const fichaDoPedidoTexto = qualidadeHerdada ? qualidadeHerdada.characterSheet : fichaDoProtagonista(personagemElenco.elenco) ?? fichaDaPessoa(deriveExplicitCharacter(prompt), pessoaPedida) ?? (estrelaAtiva ? fichaDaEstrela(prompt, null) : null) // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-ESTRELA-DO-FILME-2026-09-29: sem ficha do autor, a da estrela (figurino + continuidade) vai ao planejador
      let plan: HollywoodPlan
      try {
        plan = await planHollywoodScenes({
          faceless: facelessRequested,
          idea: prompt,
          aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
          characterHint: fichaDoPedidoTexto, // KINEO-FICHA-DO-PEDIDO-2026-09-15
          voiceoverScript: hollywoodVoiceover || undefined,
          scenes: scenes.map((s) => ({ voiceover: s.voiceover, description: s.aiPrompt || s.description })),
          durationSeconds: hollywoodTarget,
          language: hollywoodLanguage,
        })
      } catch (e) {
        console.error('[cinematic] hollywood planner failed:', e instanceof Error ? e.message : String(e))
        const released = await releaseBirthClaim('hollywood_planner_rejected')
        if (!released) {
          return NextResponse.json(
            { error: 'Scene planning failed and your automatic refund is still being confirmed. Please retry this same generation.' },
            { status: 503 },
          )
        }
        return NextResponse.json(
          { error: 'Hollywood scene planning failed. Please try again.' },
          { status: 502 },
        )
      }

      // KINEO-SCENEVARIETY-2026-08-17 — fundador (render Krakatoa): "a mesma
      // cena do mar se repetiu por varias vezes". Nao confiamos so na regra
      // nova do planner: aqui a SOMA e conferida em codigo — Jaccard de tokens
      // entre prompts nao-dialogo (sem as sheets, que repetem por design). Um
      // par >55% igual = replaneja UMA vez nomeando o par. Ainda igual apos o
      // replan → segue (logado), nunca mata o render.
      {
        const sim = (a: string, b: string): number => {
          const strip = (p: string) => p
            .replace(plan.characterSheet ?? '', ' ')
            .replace(plan.environmentSheet ?? '', ' ')
            .toLowerCase().replace(/[^a-z0-9\s]/g, ' ')
          const tok = (p: string) => new Set(strip(p).split(/\s+/).filter((w) => w.length > 3))
          const A = tok(a), B = tok(b)
          if (A.size === 0 || B.size === 0) return 0
          let inter = 0
          for (const w of A) if (B.has(w)) inter++
          return inter / (A.size + B.size - inter)
        }
        const dupPair = (pl: typeof plan): [number, number] | null => {
          const br = pl.scenes.map((sc, idx) => ({ sc, idx })).filter((x) => x.sc.type !== 'dialogue')
          for (let a = 0; a < br.length; a++)
            for (let b = a + 1; b < br.length; b++)
              if (sim(br[a].sc.prompt, br[b].sc.prompt) > 0.55) return [br[a].idx + 1, br[b].idx + 1]
          return null
        }
        const dup = dupPair(plan)
        if (dup) {
          console.warn(`[cinematic] hollywood scenes ${dup[0]} and ${dup[1]} are near-identical — replanning once for subject variety`)
          try {
            const replanned = await planHollywoodScenes({
          faceless: facelessRequested,
              idea: prompt,
              characterHint: fichaDoPedidoTexto, // KINEO-FICHA-DO-PEDIDO-2026-09-15 (também nos replans)
              aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
              voiceoverScript: hollywoodVoiceover || undefined,
              scenes: scenes.map((sc) => ({ voiceover: sc.voiceover, description: sc.aiPrompt || sc.description })),
              durationSeconds: hollywoodTarget,
              language: hollywoodLanguage,
              shortRetryFeedback: `scenes ${dup[0]} and ${dup[1]} show the SAME visual subject. Every non-dialogue scene must depict a DIFFERENT primary subject from the story (different event, place, era or moment) — and the environmentSheet must appear ONLY in scenes set in the narrator's own location.`,
            })
            if (!dupPair(replanned)) plan = replanned
            else {
              // KINEO-CONTRATO-C3-2026-08-18 — dentes: "keeping best effort"
              // entregou o par repetido do render ef2d09bf. Replan nao
              // divergiu → divergencia DETERMINISTICA em codigo: a 2a cena do
              // par ganha um eixo visual novo (angulo/hora/escala), perde o
              // environmentSheet (a cola que repetia o mesmo mar) e mantem so
              // a cabeca do prompt original + styleSheet.
              const AXES = [
                'extreme aerial view at night, tiny lights far below',
                'macro close-up of one telling detail, shallow focus, texture filling the frame',
                'vast wide establishing shot at dawn, tiny human silhouette for scale',
                'slow-motion detail shot, dust and particles drifting through a shaft of light',
              ]
              let axed = 0
              let d: [number, number] | null = null
              while ((d = dupPair(plan)) !== null && axed < 4) {
                const sc = plan.scenes[d[1] - 1]
                // KINEO-VARIEDADE-SEM-AMPUTAR-2026-08-27 — o `.slice(0, 14)`
                // que estava aqui cortava o prompt por CONTAGEM DE PALAVRAS.
                // No render 37c8d832 a palavra 14 era `Mouth`: a proibicao
                // "Mouth closed, not speaking, no lip movement." foi decapitada
                // e o motor entregou um rosto submerso fazendo bolhas numa cena
                // sobre um submarino alemao. E os 4 sufixos de protecao
                // (boca fechada, sem texto, nitidez, horizonte estavel) iam
                // junto para o lixo. Agora o eixo e PREFIXADO e nada e amputado.
                sc.prompt = aplicarEixoVisual(sc.prompt, plan.environmentSheet, AXES[axed % AXES.length])
                console.warn(`[contrato] C3 variety enforced in code: scene ${d[1]} re-axed`)
                axed++
              }
            }
          } catch (e) {
            console.warn('[cinematic] hollywood variety replan failed (keeping first plan):', e instanceof Error ? e.message : String(e))
          }
        }
      }

      // ═══ KINEO-COERENCIA-HISTORIA-2026-09-02 — O RELOGIO E A FALA ═══════
      // Render 79a75506 do fundador (Omni Flash, 150cr, pedido 60s, modo
      // automatico): o plano dizia 59 segundos, a narracao tinha 86 PALAVRAS
      // (~37s de fala), o filme saiu com 46s e "acabou antes de completar a
      // historia". Todos os portoes abaixo medem o campo `seconds` que o GPT
      // escreve — e o GPT escreve 10 numa cena de 14 palavras. No caminho
      // verbatim a Clausula C1 redistribui o texto do usuario por aritmetica
      // e o problema nao existe; no caminho automatico ninguem media a fala.
      // Agora: soma-se as PALAVRAS faladas do plano; abaixo de 92% do que o
      // alvo exige (~2.3 pal/s), replaneja ate 2x com o deficit em numeros e a
      // ordem de FECHAR a historia. Fica o plano com mais fala.
      let coerenciaPalavras = 0
      let coerenciaReplans = 0
      if (!verbatim) {
        const WPS = 2.3
        const wordsOfScene = (sc: { voiceover?: string | null; dialogueLine?: string | null }) =>
          ((sc.voiceover ?? '') + ' ' + (sc.dialogueLine ?? '')).trim().split(/\s+/).filter(Boolean).length
        const spokenWords = (pl: typeof plan) => pl.scenes.reduce((acc, sc) => acc + wordsOfScene(sc), 0)
        const neededWords = Math.ceil(hollywoodTarget * WPS * 0.92)
        coerenciaPalavras = spokenWords(plan)
        while (coerenciaPalavras < neededWords && coerenciaReplans < 2) {
          coerenciaReplans += 1
          console.warn(
            `[coerencia] narracao curta: ${coerenciaPalavras} palavras ≈ ${Math.round(coerenciaPalavras / WPS)}s de fala ` +
            `para alvo ${hollywoodTarget}s (precisa ${neededWords}) — replan ${coerenciaReplans}/2`,
          )
          try {
            const replanned = await planHollywoodScenes({
              faceless: facelessRequested,
              idea: prompt,
              characterHint: fichaDoPedidoTexto, // KINEO-FICHA-DO-PEDIDO-2026-09-15 (também nos replans)
              aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
              voiceoverScript: hollywoodVoiceover || undefined,
              scenes: scenes.map((sc) => ({ voiceover: sc.voiceover, description: sc.aiPrompt || sc.description })),
              durationSeconds: hollywoodTarget,
              language: hollywoodLanguage,
              shortRetryFeedback:
                `the narration had only ${coerenciaPalavras} spoken words — about ${Math.round(coerenciaPalavras / WPS)} seconds of speech — ` +
                `for a ${hollywoodTarget}-second film, so the story ended before it was told. Write at least ${neededWords} spoken words in total ` +
                `(${Math.round(hollywoodTarget * WPS)} is ideal), spread across ${Math.min(8, Math.max(5, plan.scenes.length + 1))}-8 scenes at ~2.3 words per second ` +
                `(a 10s scene = 22-25 words, a 5s scene = 11-13). Keep every fact already used, ADD the missing beats of the story, ` +
                `and make the LAST scene a real ending — the resolution or reveal, spoken in full — never a cliffhanger.`,
            })
            const w = spokenWords(replanned)
            if (w > coerenciaPalavras) {
              plan = replanned
              coerenciaPalavras = w
            }
          } catch (e) {
            console.warn('[coerencia] replan por fala curta falhou (mantendo plano):', e instanceof Error ? e.message : String(e))
            break
          }
        }
        console.log(`[coerencia] fala final: ${coerenciaPalavras} palavras ≈ ${Math.round(coerenciaPalavras / WPS)}s para alvo ${hollywoodTarget}s (replans=${coerenciaReplans})`)
      }

      // KINEO-DURATIONFIX-2026-08-17 — dois renders do fundador sairam com
      // EXATOS 34s num pedido de 60s: o GPT-planejador ignora o alvo e ninguem
      // conferia a SOMA. Agora: (1) soma curta → replaneja UMA vez com o
      // feedback explicito; (2) ainda curta → estica as cenas NAO-dialogo ate
      // >=90% do alvo (os motores agora aceitam duracao exata 3-15/4-12 —
      // MOTORMAX — entao esticar funciona; dialogo nunca estica: a fala tem o
      // tamanho que tem).
      {
        const target = hollywoodTarget // KINEO-TIKTOK-61 — overshoot pro plano
        const planTotal = (pl: typeof plan) => pl.scenes.reduce((acc, sc) => acc + (sc.seconds || 0), 0)
        let total = planTotal(plan)
        if (total < Math.round(target * 0.85)) {
          console.warn(`[cinematic] hollywood plan too short: ${total}s of ${target}s target — replanning once`)
          try {
            const replanned = await planHollywoodScenes({
          faceless: facelessRequested,
              idea: prompt,
              characterHint: fichaDoPedidoTexto, // KINEO-FICHA-DO-PEDIDO-2026-09-15 (também nos replans)
              aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
              voiceoverScript: hollywoodVoiceover || undefined,
              scenes: scenes.map((sc) => ({ voiceover: sc.voiceover, description: sc.aiPrompt || sc.description })),
              durationSeconds: hollywoodTarget,
              language: hollywoodLanguage,
              shortRetryFeedback: `it totaled only ${total} seconds against a ${target}-second target. Return a plan whose scene seconds SUM to ${target - 5}-${target + 2}. Add scenes or lengthen the non-dialogue ones.`,
            })
            if (planTotal(replanned) > total) plan = replanned
            total = planTotal(plan)
          } catch (e) {
            console.warn('[cinematic] hollywood replan failed (keeping first plan):', e instanceof Error ? e.message : String(e))
          }
        }
        // Estica b-roll ate o alvo — MAS SO ATE ONDE A FALA ALCANCA.
        // KINEO-DURATIONFIX-B-2026-08-17 — era 90%; plano de 54 virava video
        // de 46 (cenas de fala usam o audio REAL, sempre menor).
        // KINEO-QUEUE-LATENCY-2026-08-17 — teto de apoio 15→12s (clipes de
        // 14-15s entupiram a fila do Kling na madrugada).
        // KINEO-NARRATION-FIT-2026-08-17 — feedback do fundador no render da
        // manha: "faltou narracao no meio, sem brilho". Raiz: o esticador
        // alongava o CLIPE mas nao a FALA — voiceover de 8s dentro de cena de
        // 12s = 2-4s de silencio morto POR CENA. Agora o teto de cada cena e
        // o MENOR entre 12s e o que a narracao dela sustenta (~2.3 pal/s +1s
        // de respiro). Duracao que faltar vem de MAIS CENAS (replan abaixo),
        // nunca de cena oca.
        const wordsOf = (sc: { voiceover?: string | null }) =>
          (sc.voiceover ?? '').trim().split(/\s+/).filter(Boolean).length
        const capFor = (sc: { type: string; voiceover?: string | null }) =>
          sc.type === 'cinematic'
            ? 8
            : Math.min(SCENE_CAP, Math.max(5, Math.round(wordsOf(sc) / 2.3) + 1)) // KINEO-OMNI-TETO10
        let guard = 60
        while (total < target && guard-- > 0) {
          const stretchable = plan.scenes.filter((sc) => sc.type !== 'dialogue' && (sc.seconds || 0) < capFor(sc))
          if (stretchable.length === 0) break
          for (const sc of stretchable) {
            if (total >= target) break
            sc.seconds = (sc.seconds || 0) + 1
            total += 1
          }
        }
        // Esticador esgotou (toda fala no limite) e ainda falta >5s? UMA
        // replaneja extra pedindo MAIS CENAS com fala dimensionada — e o
        // conteudo da script que estava sendo DROPADO ("a historia ficou
        // curta") volta pro filme.
        if (total < target - 5) {
          console.warn(`[cinematic] hollywood plan ${total}s apos esticar ate o limite da fala — replan por MAIS CENAS`)
          try {
            const replanned = await planHollywoodScenes({
          faceless: facelessRequested,
              idea: prompt,
              characterHint: fichaDoPedidoTexto, // KINEO-FICHA-DO-PEDIDO-2026-09-15 (também nos replans)
              aspect: aspectRequested, // KINEO-MULTIFORMATO-2026-09-02
              voiceoverScript: hollywoodVoiceover || undefined,
              scenes: scenes.map((sc) => ({ voiceover: sc.voiceover, description: sc.aiPrompt || sc.description })),
              durationSeconds: hollywoodTarget,
              language: hollywoodLanguage,
              shortRetryFeedback: `it covered only ${total} seconds of spoken content against a ${target}-second target. Return ${Math.min(8, plan.scenes.length + 1)}-8 scenes summing ${target - 5}-${target + 2} seconds, and size EVERY voiceover to its scene at ~2.3 words per second (a 10s scene needs 20-24 words, a 12s scene 26-30) — use MORE of the source script's facts; do not drop story beats.`,
            })
            const replannedTotal = replanned.scenes.reduce((acc, sc) => acc + (sc.seconds || 0), 0)
            if (replannedTotal > total) {
              plan = replanned
              total = replannedTotal
            }
          } catch (e) {
            console.warn('[cinematic] replan por mais cenas falhou (mantendo plano):', e instanceof Error ? e.message : String(e))
          }
        }
        console.log(`[cinematic] hollywood plan duration: ${total}s of ${target}s target (${plan.scenes.length} scenes)`)
      }
      // KINEO-RECUSA-IA-2011 VOLTA 6 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor); revisão da volta 5] — a C1 só repõe a fala do cliente
      // quando passa a condição de FORA (verbatim efetivo + roteiro) E a de DENTRO (40+ palavras em 3+ frases, ou c1Curto). Calculada UMA vez aqui e usada
      // pela guarda do planejador e pela C1: se a C1 não vai repor, a fala do planejador é julgada (recusa = estorno e 422, nunca narração).
      const c1Roteiro2011 = verbatim && hollywoodVoiceover && hollywoodVoiceover.trim().length > 0 ? hollywoodVoiceover : ''
        const wordsIn = (t: string) => t.trim().split(/\s+/).filter(Boolean).length
        const totalWords = wordsIn(c1Roteiro2011)
        const sentencesRaw =
          c1Roteiro2011
            .replace(/\s+/g, ' ')
            .match(/[^.!?…]+[.!?…]+["”']?|[^.!?…]+$/g)
            ?.map((s) => s.trim())
            .filter(Boolean) ?? []
        // ═══ KINEO-FRASE-MAIOR-QUE-A-CENA-2026-09-14 (auditoria, item 1) ═══════
        // Uma frase de 32 palavras entrava INTEIRA numa cena de 12 s (13,9 s de
        // fala) sem contar como sobra: o dry-run avisava, o caminho pago ia à fal
        // e o compose recusava depois do gasto. Frase acima do teto da cena é
        // quebrada na vírgula/ponto-e-vírgula mais perto do meio — as palavras
        // do autor e a ordem ficam intactas; só a respiração muda de lugar.
        // ═══ MIRROR: splitLongSentence ═══
        const capSentenceWords = plan.scenes.some((sc) => sc.type === 'cinematic') ? 20 : Math.floor((SCENE_CAP + 1) * 2.3) - 1
        const splitLongSentence = (s: string): string[] => {
          if (wordsIn(s) <= capSentenceWords) return [s]
          const toks = s.split(' ')
          const mid = toks.length / 2
          let best = -1
          for (let i = 3; i < toks.length - 3; i++) {
            if (/[,;:—–]$/.test(toks[i]) && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i
          }
          const cut = best >= 0 ? best + 1 : Math.floor(mid)
          return [...splitLongSentence(toks.slice(0, cut).join(' ')), ...splitLongSentence(toks.slice(cut).join(' '))]
        }
        // ═══ END MIRROR ═══
        const sentences = sentencesRaw.flatMap(splitLongSentence)
        // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 (entrega 3) — o C1 só redistribuía roteiro de
        // [KINEO-DURACOES-CURTAS-2026-09-29] 40+ palavras em 3+ frases: um roteiro pronto de 15 s (33-42 palavras) caía FORA do contrato e o GPT escreveria a fala.
        // [KINEO-DURACOES-CURTAS-2026-09-29] Nos alvos curtos da estrada (15/30 s) o C1 vale a partir de 12 palavras e 1 frase (o teto-rede divide a frase longa).
        const c1Curto = duration < 35 && totalWords >= 12 && sentences.length >= 1 // KINEO-DURACOES-CURTAS-2026-09-29
      const c1RepoeAFala = !!c1Roteiro2011 && ((totalWords >= 40 && sentences.length >= 3) || c1Curto)
      // a fala que é trecho do roteiro do CLIENTE (o planejador o reaproveita em verbatim) não é julgada mesmo quando a C1 não repõe; a que ele inventou, é
      const falaDoCliente2011 = (fala: string | null | undefined): boolean => { const n = (t: string) => t.replace(/\s+/g, ' ').trim().toLowerCase(); return !!c1Roteiro2011 && !!fala && !!fala.trim() && n(c1Roteiro2011).includes(n(fala)) }
      // KINEO-RECUSA-IA-2011 [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — VOLTA 2 (revisão 20/11): o planejador hollywood (e cada
      // replano) escreve fala, diálogo e prompt que vão ao motor. Recusa em qualquer um deles = o estorno de sempre e 422, antes de qualquer POST.
      // VOLTA 5: o verbatim EFETIVO (const verbatim, depois das trocas de modo do monumento e do plano de câmera) e a mesma condição da C1 abaixo;
      // com o modo trocado para 'ai', a fala do planejador volta a ser julgada (a C1 não a trocaria).
      // VOLTA 4 (a): em verbatim o planejador reaproveita o roteiro do CLIENTE na fala (lib/hollywood/router.ts) e a C1 só o repõe depois — a fala
      // não é julgada ("I can't do that. Not for money…" do cliente passa); prompt e dialogueLine continuam julgados.
      // VOLTA 3: a dialogueLine é FALA DE PERSONAGEM ("I'm afraid I can't do that." passa); só conta quando é, inteira, a recusa do modelo sobre o pedido ou o
      // conteúdo (recusaNaFalaDePersonagem). Fala e prompt seguem com a régua completa; do prompt sai a própria dialogueLine citada, para não julgá-la duas vezes.
      const recusaDoPlanejador2011 = await recusaDoEscritorDeCenas2011(plan.scenes.flatMap((sc) => [c1RepoeAFala || falaDoCliente2011(sc.voiceover) ? null : sc.voiceover, sc.dialogueLine ? sc.prompt.split(sc.dialogueLine).join(' ') : sc.prompt, recusaNaFalaDePersonagem(sc.dialogueLine) ? sc.dialogueLine : null]), 'planejador') // KINEO-RECUSA-IA-2011
      if (recusaDoPlanejador2011) return recusaDoPlanejador2011 // KINEO-RECUSA-IA-2011

      // ═══ KINEO-CONTRATO-2026-08-18 — Cláusulas 1+2 (docs/CONTRATO-HOLLYWOOD.md)
      // Render ef2d09bf provou: o planner condensou 160 palavras em 52 e
      // submeteu 51s de 68s. C1: com script verbatim, o TEXTO FALADO do filme
      // é o roteiro do usuário, redistribuído cena a cena EM CÓDIGO — o GPT
      // dirige a câmera, nunca mais escreve/condensa/inventa fala. O relógio
      // vira o roteiro (~2.3 palavras/s), então duração fecha por aritmética.
      let verbatimOverflowWords = 0 // KINEO-FALA-MAIOR-QUE-A-CENA — sobra que não coube em cena nenhuma
      if (c1RepoeAFala) { // KINEO-RECUSA-IA-2011 VOLTA 6 — a MESMA condição que a guarda do planejador usa (fora: verbatim + roteiro; dentro: 40+ palavras em 3+ frases, ou c1Curto)
          type PlanScene = (typeof plan.scenes)[number]
          // KINEO-CENA-MUDA-2026-08-22 — índices das cenas que ficaram SEM
          // texto porque o roteiro acabou antes. Elas são PODADAS logo abaixo,
          // depois do laço: remover no meio da iteração embaralharia os
          // índices e o `plan.scenes[i]` passaria a apontar para outra cena.
          const cenasSemFala = new Set<number>()
          const capWords = (sc: PlanScene) =>
            sc.type === 'dialogue' ? (DIALOGUE_CAP >= 15 ? 32 : 22) : sc.type === 'cinematic' ? 16 : (SCENE_CAP >= 12 ? 26 : 20) // KINEO-CONTRATO-FIT-2026-08-18 + KINEO-OMNI-TETO10: fala cabe SEMPRE no teto do clipe da FAMILIA (26w=11.3s<12s; omni: 22w=9.6s<10s, 20w=8.7s<10s)
          let si = 0
          for (let i = 0; i < plan.scenes.length; i++) {
            const sc = plan.scenes[i]
            // KINEO-ORDEM-DA-HISTORIA-2026-09-14 (auditoria, item 2): a cota é
            // proporcional sobre o que RESTA (palavras e segundos), não sobre o
            // total — assim a última cena recebe o fim da história e a sobra
            // deixa de existir por arredondamento.
            const restantesW = sentences.slice(si).reduce((a, s) => a + wordsIn(s), 0)
            const restantesS = plan.scenes.slice(i).reduce((a, s) => a + (s.seconds || 5), 0) || 1
            const share = Math.max(6, Math.round(restantesW * ((sc.seconds || 5) / restantesS)))
            const chunk: string[] = []
            let w = 0
            while (si < sentences.length) {
              const nw = wordsIn(sentences[si])
              // KINEO-SILENCIO-NA-CENA-2026-09-11 — frase curta ("I didn't.") nunca
              // abre cena própria: cabe no bloco atual mesmo passando da cota.
              // Era a origem dos 4 s para 2 palavras no canário do faroleiro.
              if (chunk.length > 0 && (w + nw > capWords(sc) || (w >= share && nw >= 5))) break
              chunk.push(sentences[si])
              w += nw
              si++
            }
            const text = chunk.join(' ').trim()
            // ═══ KINEO-CENA-MUDA-2026-08-22 ═══════════════════════════════
            // ESTA LINHA ERA `if (!text) continue` E É A ORIGEM DO "APAGÃO".
            //
            // Quando o roteiro acaba antes das cenas (`si` chegou ao fim das
            // frases), o `continue` PULAVA a cena — e a cena continuava no
            // plano, com a duração que o GPT pediu e com o voiceover que o
            // GPT tinha inventado, ou com nenhum. Nos dois casos o resultado
            // é o mesmo na tela: imagem rodando sem voz.
            //
            // Medido hoje no render que o fundador reprovou (Solopreneur v2,
            // Kling 3, 70s, 402 caracteres de roteiro = 73 palavras):
            //   silêncio real >1s: 0,2→2,8s · 9,9→12,3s · 60,1→63,6s ·
            //   67,2→70,0s ≈ 11s de buracos, e ~28s de déficit total de fala.
            //   Luminância nunca abaixo de 44 — NÃO havia apagão de imagem,
            //   nunca houve. O nome "apagão" atrasou o diagnóstico em duas
            //   rodadas, inclusive a minha de 20/08, que consertou o rabo mudo
            //   do FINAL (KINEO-TAIL) e não tocou no buraco do MEIO.
            //
            // E o defeito é PIOR do que só silêncio: uma cena pulada aqui
            // mantém o `voiceover` que o GPT escreveu, o que fura o Contrato
            // C1 (o GPT nunca escreve fala) sem que ninguém perceba — a
            // narração deixa de ser a do usuário exatamente nas cenas em que
            // o roteiro dele acabou.
            //
            // O CONSERTO: cena sem texto é MARCADA para poda, não pulada.
            // Filme mais curto e íntegro vale mais que filme no tamanho
            // pedido com um terço de imagem muda — e a poda acontece abaixo,
            // ANTES do C2 medir a duração, para que o C2 trabalhe sobre o
            // plano real em vez de contar segundos que não têm fala.
            if (!text) {
              cenasSemFala.add(i)
              continue
            }
            if (sc.type === 'dialogue') {
              const spoken = text.replace(/"/g, "'")
              sc.dialogueLine = spoken
              sc.prompt = /"[^"]{6,}"/.test(sc.prompt)
                ? sc.prompt.replace(/"[^"]{6,}"/, `"${spoken}"`)
                : `${sc.prompt} The person looks straight into the lens and says: "${spoken}"`
              sc.voiceover = undefined
              sc.needsNarration = false
              sc.seconds = Math.max(3, Math.min(DIALOGUE_CAP, Math.round(w / 2.3) + 1)) // KINEO-OMNI-TETO10
            } else {
              sc.voiceover = text
              sc.needsNarration = true
              const cap = sc.type === 'cinematic' ? 8 : SCENE_CAP // Veo entrega no max 8s; KINEO-OMNI-TETO10
              sc.seconds = Math.max(4, Math.min(cap, Math.round(w / 2.3) + 1))
            }
          }
          // ═══ KINEO-CENA-MUDA-2026-08-22 — A PODA ═══════════════════════
          // Cenas que não receberam uma única palavra do roteiro saem do
          // plano. Só rodam se AINDA houver frases sobrando (`si`), porque
          // nesse caso o buraco foi de distribuição, não de falta de texto, e
          // o bloco de sobra logo abaixo vai preenchê-las.
          //
          // POR QUE PODAR EM VEZ DE INVENTAR FALA: inventar quebra o Contrato
          // C1 (a narração é do usuário, sempre). Deixar mudo é o defeito que
          // o fundador acabou de reprovar. Entre um filme mais CURTO e um
          // filme do tamanho pedido com um terço de imagem sem voz, o curto
          // ganha — e é o único dos três caminhos que não mente para ninguém.
          //
          // ⚠️ ISTO PODE DERRUBAR O FILME ABAIXO DO PISO DE 60s do TikTok
          // Creator Rewards, e isso é ACEITO de propósito: um vídeo de 40s
          // inteiro vale mais que um de 65s com 25s mudos, e o C2 logo abaixo
          // ainda tenta recompor a duração com cenas que TENHAM fala. A defesa
          // de verdade contra o filme curto não é aqui — é impedir que um
          // roteiro curto demais entre no pipeline (ver lib/narrationFit.ts).
          if (cenasSemFala.size > 0 && si >= sentences.length) {
            const antes = plan.scenes.length
            const segundosPodados = [...cenasSemFala]
              .reduce((a, i) => a + (plan.scenes[i]?.seconds || 0), 0)
            plan.scenes = plan.scenes.filter((_, i) => !cenasSemFala.has(i))
            plan.scenes.forEach((sc, i) => { sc.index = i + 1 })
            console.warn(
              `[contrato] C1 PODA: ${antes - plan.scenes.length} cena(s) sem fala removida(s) ` +
              `(${segundosPodados}s que sairiam MUDOS). Roteiro de ${totalWords} palavras ` +
              `≈ ${Math.round(totalWords / 2.3)}s de voz para um alvo de ${hollywoodTarget}s.`,
            )
          }

          // Sobra de roteiro (história maior que o plano): vira cenas de apoio
          // novas — o conteúdo do fundador NUNCA é dropado.
          while (si < sentences.length && plan.scenes.length < MAX_VERBATIM_SCENES) {
            const chunk: string[] = []
            let w = 0
            while (si < sentences.length && (chunk.length === 0 || w + wordsIn(sentences[si]) <= 26)) {
              chunk.push(sentences[si])
              w += wordsIn(sentences[si])
              si++
            }
            plan.scenes.push({
              index: plan.scenes.length + 1,
              type: 'support',
              beat: 'PAYOFF',
              seconds: Math.max(4, Math.min(SCENE_CAP, Math.round(w / 2.3) + 1)), // KINEO-OMNI-TETO10
              prompt: `slow cinematic insert continuing the story, ${plan.environmentSheet}, level horizon, stable slow dolly detail shot, ${plan.styleSheet}`,
              voiceover: chunk.join(' '),
              needsNarration: true,
              caption: '',
            } as PlanScene)
          }
          // KINEO-FALA-MAIOR-QUE-A-CENA — a sobra entra frase a frase nas cenas
          // narradas que ainda têm espaço (teto de palavras da cena = teto de
          // segundos × 2,3). O que não couber em lugar nenhum NÃO é colado:
          // vira recusa honesta antes do POST pago (verbatimOverflowWords).
          if (si < sentences.length) {
            // KINEO-ORDEM-DA-HISTORIA-2026-09-14 (auditoria, item 2): a sobra era
            // encaixada de TRÁS para frente (14 frases saíam 1…11, 14, 12, 13).
            // Agora só a ÚLTIMA cena narrada recebe o resto — é o fim da história.
            // O que não couber nela vira recusa honesta, nunca reordenação.
            const ultima = [...plan.scenes].reverse().find((sc) => sc.type !== 'dialogue')
            if (ultima) {
              const capSecs = ultima.type === 'cinematic' ? 8 : SCENE_CAP
              const capW = Math.floor(capSecs * 2.3)
              while (si < sentences.length && wordsIn(ultima.voiceover ?? '') + wordsIn(sentences[si]) <= capW) {
                ultima.voiceover = `${ultima.voiceover ?? ''} ${sentences[si]}`.trim()
                si++
              }
              ultima.seconds = Math.max(4, Math.min(capSecs, Math.round(wordsIn(ultima.voiceover ?? '') / 2.3) + 1))
            }
            if (si < sentences.length) {
              verbatimOverflowWords = sentences.slice(si).reduce((a, s) => a + wordsIn(s), 0)
              console.warn(`[contrato] C1 SOBRA SEM CENA: ${verbatimOverflowWords} palavras não cabem em ${MAX_VERBATIM_SCENES} cenas de ${SCENE_CAP}s — recusa antes do POST`)
            }
          }
          // ═══ KINEO-APARA-RESPIRO-2026-09-13 — a régua de silêncio (aprovada em
          // 11/09: ≤1,5 s por cena, ≤8 s no total) e o "+1 s de respiro" que
          // cada cena ganha acima discordam a partir de ~9 cenas: 10 cenas × ~0,9 s
          // = 9 s e o roteiro do fundador (80 s de fala, 10 cenas) reprovava por
          // 1 s. O planejador passa a aparar o respiro das cenas mais folgadas
          // até caber na régua — nunca abaixo de 4 s, nunca tocando na fala.
          // ═══ KINEO-MESMA-REGUA-DO-ESCRITOR-2026-09-25 — o C1 mede no passo da voz que VAI falar ═══
          // Render H3 7127d8b4 (fundador, 25/09 17:18Z, furacão Polo, roteiro pronto de 191 palavras, 60 s): 12 clipes
          // aceitos e PAGOS ao fal (~US$ 5,70) e o compose recusou (scene_speech_exceeds_footage). A cena 7 tinha 22
          // palavras em 10 s: nasceu com 11 s (round(22/2,3)+1); a apara abaixo mediu 1,43 s de folga A 2,3 PAL/S e tirou
          // 1 s; a voz pinada (luxury-narrator, 0,9) fala a 2,07 pal/s → 10,6 s de fala + 0,4 s de respiro = 11,0 s num
          // clipe de 10 s (×1,13), acima do que o FALA-CABE acelera (×1,10). Quatro réguas: 2,3 fixo AQUI, ritmoVoz nas
          // aparas seguintes, a proporcional no portão, e a voz real na montagem — a primeira era a mais frouxa e decidia
          // por último. Agora o C1 mede com a MESMA conta de `ritmoVoz` (espelho abaixo; o guardião compara os dois); a
          // variação da voz real (±5 %) fica para o FALA-CABE (×1,10) e para a travessia do corte, na montagem.
          // A parede nasce no escritor, nunca depois de pagar.
          // ═══ MIRROR: ritmoDaVoz ═══
          const ritmoC1 = (() => {
            try {
              const falas = sceneNarrationsForPlan(plan.scenes).filter(Boolean).join(' ')
              const voz = resolveHollywoodVoice(falas || prompt, hollywoodLanguage, hollywoodVertical, plan.characterSheet)
              return Math.round(2.3 * Math.max(0.85, Math.min(1.1, voz.defaultSpeed)) * 100) / 100
            } catch { return 2.3 }
          })()
          // ═══ END MIRROR: ritmoDaVoz ═══
          {
            const silencio = (sc: PlanScene) => (sc.seconds || 0) - wordsIn((sc.type === 'dialogue' ? sc.dialogueLine : sc.voiceover) ?? '') / ritmoC1
            let total = plan.scenes.reduce((a, sc) => a + Math.max(0, silencio(sc)), 0)
            let guard = 40
            while (total > 7.5 && guard-- > 0) {
              const alvo = plan.scenes.filter((sc) => (sc.seconds || 0) > 4 && silencio(sc) > 1).sort((a, b) => silencio(b) - silencio(a))[0]
              if (!alvo) break
              alvo.seconds = (alvo.seconds || 0) - 1
              total = plan.scenes.reduce((a, sc) => a + Math.max(0, silencio(sc)), 0)
            }
          }
          // KINEO-FRASE-MAIOR-QUE-A-CENA-2026-09-14 (auditoria, item 1): a régua
          // "fala > segundos + 1" só existia no dry-run. Aqui, no caminho pago:
          // primeiro a cena cresce até o teto da família; o que ainda estourar
          // entra na recusa honesta abaixo (422 sem cobrança), antes de qualquer POST.
          for (const sc of plan.scenes) {
            const palavras = wordsIn((sc.type === 'dialogue' ? sc.dialogueLine : sc.voiceover) ?? '')
            const fala = palavras / 2.3
            const teto = sc.type === 'dialogue' ? DIALOGUE_CAP : sc.type === 'cinematic' ? 8 : SCENE_CAP
            // KINEO-MESMA-REGUA-DO-ESCRITOR-2026-09-25: a cena guarda a fala inteira NO RITMO DA VOZ (a conta a 2,3 abaixo
            // continua valendo para a sobra). Acima do teto da família o teto-rede divide na frase — nunca recusa aqui.
            const precisaNoRitmo = Math.ceil(palavras / ritmoC1)
            if (palavras > 0 && palavras / ritmoC1 > (sc.seconds || 0)) sc.seconds = Math.max(sc.seconds || 0, Math.min(teto, precisaNoRitmo))
            if (fala > (sc.seconds || 0) + 1) sc.seconds = Math.max(sc.seconds || 0, Math.min(teto, Math.ceil(fala)))
            if (fala > (sc.seconds || 0) + 1) verbatimOverflowWords += Math.ceil((fala - (sc.seconds || 0) - 1) * 2.3)
          }
          console.log(
            `[contrato] C1 verbatim: ${totalWords} palavras do roteiro → ${plan.scenes.length} cenas, ${plan.scenes.reduce((a, sc) => a + (sc.seconds || 0), 0)}s falados (zero texto inventado)`,
          )
        }

      let duracaoReconciliada: { reconciliado: boolean; aparado_s: number; excedente_s: number; base: 'estimate' } | null = null
      // ═══ KINEO-REGUA-PROPORCIONAL-2026-09-23 — o teto de SILÊNCIO TOTAL acompanha o tamanho do filme ═══
      // A régua (1,5 s por cena, 8 s no total — KINEO-SILENCIO-NA-CENA) nasceu para filmes de 60 s com ~8 cenas. Com
      // segundos INTEIROS por cena, cada cena carrega ~0,5 s de respiro inevitável: um roteiro pronto de 220 palavras
      // vira ~110 s em ~16 cenas e soma 9-10 s sem NENHUMA cena muda — e era recusado (render H3 do fundador, 23/09;
      // fuzz de 500 roteiros sobre esta fatia: 315/500 com 8 s fixo, 500/500 proporcional, pior cena 1,4 s). O limite
      // POR CENA (1,5 s), que é o que pega silêncio de verdade, não muda; o total vira 8 s a cada 60 s de filme (nunca
      // menos de 8). lib/cinematic fica intocada (trava 8.2): a proporção é aplicada aqui, sobre o relatório de lá.
      const reguaDoFilme = (scenes: Parameters<typeof planSilenceReport>[0], wps: number) => {
        const rep = planSilenceReport(scenes, wps)
        const filme = scenes.reduce((a, sc) => a + ((sc as { seconds?: number }).seconds || 0), 0)
        const totalMax = Math.round(SILENCE_TOTAL_MAX_SECONDS * Math.max(1, filme / 60) * 10) / 10
        const ok = rep.worst <= SILENCE_SCENE_MAX_SECONDS && rep.total <= totalMax
        return { ...rep, ok, wordsToAdd: ok ? 0 : rep.wordsToAdd, totalMax }
      }
      // ═══ KINEO-RITMO-DA-VOZ-2026-09-15 — a régua anda no passo da voz que VAI falar ═══
      // Render H3 7bb62a29 (fundador, 15/09): o plano contava 2,3 pal/s, a apara deixava
      // 0,25 s de folga, e a voz pinada (character:male:elderly, onyx 0,94) falou mais
      // devagar → em 3 cenas a fala medida + 0,6 s passou do clipe e o compose recusou
      // (scene_speech_exceeds_footage) DEPOIS de pagar 7 clipes (~$4,36; 45 cr estornados).
      // Aqui a MESMA resolução que o compose usa (resolveHollywoodVoice, ficha incluída)
      // decide o ritmo: 2,3 × velocidade da persona (0,94 → 2,16 pal/s). E toda conta de
      // "cabe" é feita nesse ritmo: a cena reescrita ganha round(pal/ritmo)+1 s (folga de
      // 0,5–1,5 s, dentro da régua), e nada fica com menos de 0,3 s (FOLGA_MIN_S). O compose
      // mede a voz real e, se ela estourar o clipe em até 8 %, re-sintetiza a cena na
      // velocidade que cabe (KINEO-FALA-CABE) — nunca mais recusa depois de pagar.
      const ritmoVoz = (() => {
        try {
          const falas = sceneNarrationsForPlan(plan.scenes).filter(Boolean).join(' ')
          const voz = resolveHollywoodVoice(falas || prompt, hollywoodLanguage, hollywoodVertical, plan.characterSheet)
          return Math.round(2.3 * Math.max(0.85, Math.min(1.1, voz.defaultSpeed)) * 100) / 100
        } catch { return 2.3 }
      })()
      const FOLGA_MIN_S = 0.3
      if (ritmoVoz !== 2.3) console.log(`[hollywood] KINEO-RITMO-DA-VOZ: persona mais lenta/rápida que a régua → ${ritmoVoz} pal/s (2,3 × velocidade da voz)`)
      // ═══ KINEO-APARA-NO-RITMO-DA-VOZ-2026-09-16 — verbatim: a apara do respiro do C1 (KINEO-APARA-RESPIRO) mede o silêncio a
      // 2,3 pal/s fixo, mas a régua (ensaio e render) julga em ritmoVoz. Ensaio verbatim do Omni (16/09, 149 palavras, 11 cenas):
      // a apara parou em ≤ 7,5 s e a régua mediu 9,3 s — 0,07 pal/s × 11 cenas. Aqui, com ritmoVoz em mãos, a mesma apara roda
      // de novo: tira 1 s da cena mais folgada enquanto o total passar de 7,5 s ou alguma cena passar de 1,4 s; nunca abaixo
      // de 4 s, nunca tocando na fala. Só em verbatim (em modo IA o enche-silêncio põe palavra, não tira segundo). ═══
      if (verbatim && plan.scenes.length > 0) {
        const mudoDe = (sc: (typeof plan.scenes)[number]) => (sc.seconds || 0) - ((sc.type === 'dialogue' ? sc.dialogueLine : sc.voiceover) ?? '').trim().split(/\s+/).filter(Boolean).length / ritmoVoz
        const totalDe = () => plan.scenes.reduce((a, sc) => a + Math.max(0, mudoDe(sc)), 0)
        const antesTotal = totalDe()
        let guard = 60
        while (guard-- > 0 && (totalDe() > 7.5 || plan.scenes.some((sc) => mudoDe(sc) > 1.4))) {
          const alvo = plan.scenes.filter((sc) => (sc.seconds || 0) > 4 && mudoDe(sc) > 1.0).sort((a, b) => mudoDe(b) - mudoDe(a))[0]
          if (!alvo) break
          alvo.seconds = (alvo.seconds || 0) - 1
        }
        if (Math.abs(antesTotal - totalDe()) > 0.05) console.log(`[hollywood] KINEO-APARA-NO-RITMO-DA-VOZ: silêncio ${antesTotal.toFixed(1)}s → ${totalDe().toFixed(1)}s no ritmo ${ritmoVoz} (${plan.scenes.length} cenas)`)
      }
      // ═══ KINEO-ENCHE-SILENCIO-2026-09-13 — modo IA nos motores caros ═══════
      // O planejador dirige bem a câmera e escreve pouco: 113-116 palavras
      // para 60 s (16 por cena de 10 s) em Kling 3, H3 e Omni na análise de $0
      // de 13/09 — todos reprovados na régua de silêncio, sem gastar. Aqui cada
      // cena abaixo do alvo (1 palavra de folga) ganha a fala do tamanho dos seus
      // segundos (2,3 pal/s), numa chamada; enchimento genérico é trocado por
      // fato. Verbatim nunca passa por aqui (C1: a fala é do autor).
      if (!verbatim && plan.scenes.length > 0) {
        try {
          const wordsOfLine = (t: string | undefined) => (t ?? '').trim().split(/\s+/).filter(Boolean).length
          const lineOf = (sc: (typeof plan.scenes)[number]) => (sc.type === 'dialogue' ? sc.dialogueLine : sc.voiceover) ?? ''
          const curtas = plan.scenes
            .map((sc, i) => ({ i, sc, target: Math.round((sc.seconds || 0) * ritmoVoz), words: wordsOfLine(lineOf(sc)), maxWords: Math.floor(((sc.type === 'dialogue' ? DIALOGUE_CAP : sc.type === 'cinematic' ? 8 : SCENE_CAP) - FOLGA_MIN_S) * ritmoVoz) })) // v5 (14/09, rodada 4): teto = (segundos+1) x 2,3 — a tolerancia do compose; nas cenas de 8 s o alvo+3 batia no teto e o modelo (85%) devolvia 15
            .filter((x) => x.target >= 6 && (x.words < x.target - 1 || x.words > x.maxWords || FILLER_LINE_RE.test(lineOf(x.sc))))
          if (curtas.length > 0) {
            const antes = plan.scenes.reduce((a, sc) => a + wordsOfLine(lineOf(sc)), 0)
            // v4 (14/09 01:40, rodada 3): o modelo entrega ~85% do que se pede.
            // Pede-se alvo+3 e aceita-se até o TETO da cena — os segundos seguem
            // a fala (abaixo), então fala a mais vira cena mais longa, não estouro.
            // Passar do alvo é bom; ficar abaixo é defeito (fundador, 02/09).
            // R12 (ensaios do Omni, 15/09): o pedido travado no teto rendia ~19 de 22 e a régua reprovava por 0,3 s. O pedido e o aceite vão
            // até teto + 2: a subentrega cai na faixa; palavra a mais vira cauda na cena seguinte (teto-rede R4), nunca corte.
            const novas = await reescritaComGuarda2011(expandVoiceoversToTargets, curtas.map((x) => ({ text: lineOf(x.sc), targetWords: Math.min(Math.max(x.target + 3, Math.ceil(x.target * 1.2)), x.maxWords + 2), maxWords: x.maxWords + 2 })), hollywoodLanguage, prompt.slice(0, 300))
            curtas.forEach((x, k) => {
              const nova = novas[k]
              if (!nova || nova === lineOf(x.sc)) return
              if (x.sc.type === 'dialogue') {
                const spoken = nova.replace(/"/g, "'")
                x.sc.dialogueLine = spoken
                if (/"[^"]{6,}"/.test(x.sc.prompt)) x.sc.prompt = x.sc.prompt.replace(/"[^"]{6,}"/, `"${spoken}"`)
              } else {
                x.sc.voiceover = nova
              }
            })
            // v3 (14/09 01:00, rodada 2 do dry-run): o modelo erra a contagem em
            // ±4 palavras; em vez de insistir, os SEGUNDOS seguem a fala, como no
            // verbatim (round(pal/2,3)+1, teto da família). Texto da IA que ainda
            // estoura o teto perde a última frase — é texto nosso, não do autor.
            for (const x of curtas) {
              const teto = x.sc.type === 'dialogue' ? DIALOGUE_CAP : x.sc.type === 'cinematic' ? 8 : SCENE_CAP
              let w = wordsOfLine(lineOf(x.sc))
              x.sc.seconds = Math.max(4, Math.min(teto, Math.round(w / ritmoVoz) + 1))
              // KINEO-SOBRA-VIRA-CAUDA-2026-09-16 — aqui a reescrita que passava do teto perdia a última frase (um pop na lista de frases):
              // no guardião, a 2ª frase de uma cena de 21 palavras sumiu do filme. Nenhuma frase é apagada: a sobra segue
              // para o teto-rede, que agora divide na fronteira de frase e a leva para a cena seguinte ou para uma cauda.
              if (x.sc.type !== 'dialogue' && w / ritmoVoz + FOLGA_MIN_S > x.sc.seconds) console.log(`[hollywood] KINEO-SOBRA-VIRA-CAUDA: cena ${x.sc.index} com ${w} palavras para ${x.sc.seconds}s — a sobra vai para o teto-rede, nada apagado`)
            }
            // KINEO-FIDELIDADE-2026-09-14 (v3, Board): o respiro só é aparado onde a
            // folga ESTIMADA é segura (15/09: ≥ 2,0 s, no ritmo da voz — sobra ≥ 1 s depois
            // do corte); sem folga, o excedente é REGISTRADO (duracao_reconciliada no
            // claim) e nenhuma palavra é sacrificada.
            const apara = apararComFolga(plan.scenes, (sc) => wordsOfLine(lineOf(sc)), duration, ritmoVoz)
            duracaoReconciliada = { reconciliado: apara.reconciliado, aparado_s: apara.aparado, excedente_s: apara.excedente, base: 'estimate' }
            if (!apara.reconciliado) console.warn(`[hollywood] KINEO-FIDELIDADE: sem folga segura para reconciliar — excedente de ${apara.excedente}s registrado, nenhuma palavra cortada`)
            const depois = plan.scenes.reduce((a, sc) => a + wordsOfLine(lineOf(sc)), 0)
            console.log(`[hollywood] KINEO-ENCHE-SILENCIO: ${curtas.length} cena(s) reescritas, ${antes} → ${depois} palavras`)
          }
          // ═══ KINEO-H3-PALAVRAS-2026-09-15 — a fala manda, a régua fica ═══════
          // H3 Lituya 41d9bb10 (15/09 04:31Z, fundador): o planejador escreveu 103
          // palavras para 68 s, a reescrita "com N palavras" rendeu 117 (o modelo
          // entrega ~85% do pedido); o PISO (fitCinematicPlanFloor, abaixo) esticou
          // as cenas até 60 s e a régua de silêncio barrou (9,1 s) por falta de ~21
          // palavras — depois de 4 replans e sem nenhum caminho para ACRESCENTAR
          // fala. Aqui a régua é avaliada sobre o plano JÁ PROJETADO pelo piso; se
          // reprova, cada cena com folga recebe uma continuação factual ao FIM
          // (append, nunca reescrita: o que já foi aceito fica), os segundos só
          // sobem se a fala nova não couber, e o que falta para o pedido é
          // distribuído só onde cabe sem passar de 1,4 s de folga. A régua não
          // muda (1,5 s / 8 s); verbatim nunca passa por aqui (C1); se ainda
          // reprovar, o 422 abaixo segue barrando e estornando.
          {
            const projetar = () => planSilenceReport(fitCinematicPlanFloor(plan.scenes, duration, SCENE_CAP), ritmoVoz)
            const antesRegua = projetar()
            if (!antesRegua.ok) {
              const totalProjetado = Math.max(duration, plan.scenes.reduce((a, sc) => a + (sc.seconds || 0), 0))
              const palavrasAtuais = plan.scenes.reduce((a, sc) => a + wordsOfLine(lineOf(sc)), 0)
              let restante = Math.max(0, Math.ceil((totalProjetado - 6) * ritmoVoz) - palavrasAtuais)
              const pedidos = plan.scenes
                .map((sc, i) => ({ sc, silencio: antesRegua.perScene[i] ?? 0, teto: sc.type === 'dialogue' ? DIALOGUE_CAP : sc.type === 'cinematic' ? 8 : SCENE_CAP }))
                .filter((x) => x.sc.type !== 'dialogue' && x.silencio > 0.9)
                .sort((a, b) => b.silencio - a.silencio)
                .map((x) => {
                  const maxWords = Math.floor((x.teto - FOLGA_MIN_S) * ritmoVoz)
                  const atual = wordsOfLine(lineOf(x.sc))
                  const porCena = Math.ceil((x.silencio - 0.5) * ritmoVoz)
                  const add = Math.max(0, Math.min(porCena + (restante > porCena ? 2 : 0), maxWords - atual))
                  restante -= add
                  return { x, addWords: add, maxWords }
                })
                .filter((pd) => pd.addWords >= 3)
              if (pedidos.length > 0) {
                // KINEO-SOBRA-CURTA-REESCREVE-2026-09-15 — ensaios do Omni (deploys 0833bdd2/6ccd0fb4): cenas de 10 s com 18 palavras
                // (teto 22) pediam +4 e toda continuação (uma frase = 8-13 palavras) era recusada — "+0 palavras em 4 cenas", filme
                // barrado. Com menos de 6 palavras de sobra não cabe frase nova: a linha é REESCRITA ao alvo (mesmos fatos, mais
                // palavras), pela mesma função do enche-silêncio; com sobra ≥ 6 continua o acréscimo (monotônico, base intacta).
                const porReescrita = pedidos.filter((pd) => pd.maxWords - wordsOfLine(lineOf(pd.x.sc)) < 6)
                const porAcrescimo = pedidos.filter((pd) => !porReescrita.includes(pd))
                let acrescentadas = 0
                if (porReescrita.length > 0) {
                  // R11 (ensaio do Omni no deploy 6940b5ff): mirando "atual + faltam" o modelo devolveu +3 palavras em 4 cenas (entrega ~85 % do pedido).
                  // O alvo passa a ser o TETO da cena: a subentrega cai dentro da faixa e a cena fica sem folga morta.
                  const alvos = porReescrita.map((pd) => ({ text: lineOf(pd.x.sc), targetWords: pd.maxWords + 4, maxWords: pd.maxWords + 2 })) // R12/R13: pede teto + 4 (entrega ~85 %), aceita até teto + 2
                  const novas = await reescritaComGuarda2011(expandVoiceoversToTargets, alvos, hollywoodLanguage, prompt.slice(0, 300))
                  porReescrita.forEach((pd, k) => {
                    const nova = novas[k]
                    const base = lineOf(pd.x.sc)
                    const w = wordsOfLine(nova ?? '')
                    if (!nova || nova === base || w <= wordsOfLine(base) || w > pd.maxWords + 2) { console.warn(`[hollywood] KINEO-SOBRA-CURTA-REESCREVE: cena ${pd.x.sc.index} não cresceu (${wordsOfLine(base)} → ${w}, teto ${pd.maxWords} + 2)`); return }
                    acrescentadas += w - wordsOfLine(base)
                    pd.x.sc.voiceover = nova
                    if (w / ritmoVoz + FOLGA_MIN_S > (pd.x.sc.seconds || 0)) pd.x.sc.seconds = Math.min(pd.x.teto, Math.ceil(w / ritmoVoz + FOLGA_MIN_S))
                  })
                  console.log(`[hollywood] KINEO-SOBRA-CURTA-REESCREVE: ${porReescrita.length} cena(s) reescritas ao alvo (+${acrescentadas} palavras até aqui)`)
                }
                const continuacoes = porAcrescimo.length > 0 ? await reescritaComGuarda2011(appendNarrationToTargets, porAcrescimo.map((pd) => ({ text: lineOf(pd.x.sc), addWords: pd.addWords, maxWords: pd.maxWords })), hollywoodLanguage, prompt.slice(0, 300)) : []
                porAcrescimo.forEach((pd, k) => {
                  const nova = continuacoes[k]
                  const base = lineOf(pd.x.sc)
                  if (!nova || nova === base || !nova.startsWith(base.trim().replace(/[.!?…]$/, ''))) return
                  const w = wordsOfLine(nova)
                  acrescentadas += w - wordsOfLine(base)
                  pd.x.sc.voiceover = nova
                  // os segundos só SOBEM se a fala nova não couber; nunca descem aqui
                  if (w / ritmoVoz + FOLGA_MIN_S > (pd.x.sc.seconds || 0)) pd.x.sc.seconds = Math.min(pd.x.teto, Math.ceil(w / ritmoVoz + FOLGA_MIN_S))
                })
                // o que falta para o pedido vai só onde cabe com ≤ 1,4 s de folga; o resto fica com o piso
                let guardaPiso = 60
                while (plan.scenes.reduce((a, sc) => a + (sc.seconds || 0), 0) < duration && guardaPiso-- > 0) {
                  const cabe = plan.scenes
                    .filter((sc) => sc.type !== 'dialogue' && wordsOfLine(lineOf(sc)) > 0)
                    .map((sc) => ({ sc, teto: sc.type === 'cinematic' ? 8 : SCENE_CAP, folga: (sc.seconds || 0) + 1 - wordsOfLine(lineOf(sc)) / ritmoVoz }))
                    .filter((x) => (x.sc.seconds || 0) + 1 <= x.teto && x.folga <= 1.4)
                    .sort((a, b) => a.folga - b.folga)[0]
                  if (!cabe) break
                  cabe.sc.seconds = (cabe.sc.seconds || 0) + 1
                }
                const depoisRegua = projetar()
                console.log(`[hollywood] KINEO-H3-PALAVRAS: régua reprovava no plano projetado (${antesRegua.total}s, pior ${antesRegua.worst}s) → +${acrescentadas} palavras em ${pedidos.length} cena(s) → ${depoisRegua.total}s (pior ${depoisRegua.worst}s) ${depoisRegua.ok ? 'PASSA' : 'ainda reprova'}`)
                await writeServerEvent({ name: 'plan_silence_filled', userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, family, before_total: antesRegua.total, before_worst: antesRegua.worst, after_total: depoisRegua.total, after_worst: depoisRegua.worst, words_added: acrescentadas, scenes: pedidos.length, ok: depoisRegua.ok } })
              }
            }
          }
        } catch (e) {
          console.warn('[hollywood] enche-silencio pulado:', e instanceof Error ? e.message : String(e))
        }
      }

      // KINEO-FALA-MAIOR-QUE-A-CENA — roteiro que não cabe no motor é barrado aqui,
      // com estorno, em vez de virar 9 clipes pagos e um 422 do compose.
      if (verbatimOverflowWords > 0) {
        const maxWords = Math.floor(MAX_VERBATIM_SCENES * SCENE_CAP * 2.3)
        const scriptWordsVerbatim = (hollywoodVoiceover ?? '').trim().split(/\s+/).filter(Boolean).length
        await releaseBirthClaim('script_too_long_for_engine_no_charge')
        try {
          await cinematicAdmin.from('events').insert({ user_id: user.id, name: 'narration_guard_blocked', path: '/api/generate-video-cinematic', metadata: { reason: 'script_too_long_for_engine', engine: body.engine ?? 'hollywood', script_words: scriptWordsVerbatim, max_words: maxWords, overflow_words: verbatimOverflowWords, charged: false } })
        } catch { /* telemetria nunca derruba a resposta */ }
        return NextResponse.json({
          error: `Your script is longer than this engine can narrate in one film: about ${scriptWordsVerbatim} words, and ${maxWords} is the most it can carry (${MAX_VERBATIM_SCENES} scenes of ${SCENE_CAP}s). Trim it to ~${maxWords} words or split it into two films. Nothing was charged.`,
          reason: 'script_too_long_for_engine', script_words: scriptWordsVerbatim, max_words: maxWords, retryable: false,
        }, { status: 422 })
      }

      // 11/09: selected duration is a floor, not a 95% approximation.
      // Allocate real footage only where existing narration sustains it.
      // Do not append a mute PAYOFF, stretch past the model's cap, or pad a loop.
      plan.scenes = fitCinematicPlanFloor(plan.scenes, duration, SCENE_CAP)

      // ═══ KINEO-DRY-RUN-2026-08-24 — O VALIDADOR DE $0 ══════════════════════
      //
      // ORDEM DO FUNDADOR (24/08, depois do 4º render reprovado): "não posso
      // gastar mais 7 dólares a cada teste". O padrão dos bugs desta família
      // (cena muda, roteiro condensado, apagão no fim) é que TODOS são
      // visíveis NO PLANO — cenas, segundos, narração por cena — e o plano
      // fica pronto AQUI, antes de qualquer submissão ao fal. Só que até hoje
      // a única forma de olhar o plano era pagar o render inteiro.
      //
      // ═══ KINEO-TETO-REDE-FINAL-2026-08-25 — A REDE ABAIXO DE TODOS OS CAMINHOS ═══
      // O preflight do dry-run 4 (25/08) pegou uma cena de 12s no plano final
      // da família omni: os tetos por família cobrem os dimensionadores
      // conhecidos do C2, mas o replan-por-mais-cenas (e qualquer caminho
      // futuro) pode devolver segundos do GPT sem passar por eles. Caçar cada
      // caminho é a estratégia que perde; esta rede roda SEMPRE, por último,
      // em código: cena acima do teto da família (a) encolhe até o teto se a
      // fala couber (~2.3 pal/s), ou (b) é DIVIDIDA — as palavras excedentes
      // viram uma cena de apoio nova, dimensionada pela própria fala. C1
      // intacto (nenhuma palavra dropada), C2 intacto (a duração total até
      // sobe), e nenhum clipe jamais nasce maior do que o fornecedor entrega.
      {
        const wordsArr = (t?: string | null) => (t ?? '').trim().split(/\s+/).filter(Boolean)
        const capOf = (type: string) => type === 'dialogue' ? DIALOGUE_CAP : type === 'cinematic' ? 8 : SCENE_CAP
        for (let i = 0; i < plan.scenes.length && i < 40; i++) {
          const sc = plan.scenes[i]
          const cap = capOf(sc.type)
          const isDialogue = sc.type === 'dialogue'
          const speech = wordsArr(isDialogue ? sc.dialogueLine : sc.voiceover)
          // KINEO-FALA-NO-TETO-2026-09-15 — ensaio de $0 do Seedance 2.5 (15/09): cena `cinematic`
          // de 8 s com UMA frase de 23 palavras (10 s de fala) passava por aqui porque os segundos
          // (8) não excediam o cap — e o compose recusaria (scene_speech_exceeds_footage) depois
          // de pagar. A rede passa a dividir também quando a FALA não cabe no cap, no ritmo da
          // voz (ritmoVoz): a cabeça fica, a cauda vira apoio novo. Nenhuma palavra cortada.
          // (R2, ensaio do S25 no deploy 35dd34f6: com fits = (cap−1)×ritmo, frases de 17 palavras que
          // CABEM em 8 s eram divididas e sobravam caudas de 1 palavra em cenas de 4 s — silêncio de
          // 3,5 s. Agora cabe = (cap − 0,3 s) × ritmo, e a cauda tem pelo menos 4 palavras.)
          const fits = Math.max(1, Math.floor((cap - 0.3) * ritmoVoz))
          if ((sc.seconds ?? 0) <= cap && speech.length <= fits) continue
          if (speech.length <= fits) {
            console.warn(`[teto-rede] cena ${i + 1} (${sc.type}) ${sc.seconds}s > teto ${cap}s da família ${family} — encolhida (fala cabe)`)
            sc.seconds = cap
            continue
          }
          // Fala não cabe no teto: divide — a cena fica com o que cabe, o
          // excedente vira apoio novo LOGO DEPOIS (ordem da narração intacta).
          // KINEO-CORTE-NA-FRASE-2026-09-16 — ensaios do Omni: "spanning. / Endlessly", "as grains. / of salt" — o corte era
          // pelo número de palavras que cabia, no meio da frase; como cada cena tem a SUA síntese de voz, a narração pausava ali
          // e a legenda quebrava. Agora a cabeça fica com as frases INTEIRAS que cabem (≥ 4 palavras) e a cauda começa em frase
          // nova; só cai no corte por palavra quando a primeira frase sozinha já passa do teto.
          let corteFrase = -1
          for (let k = 0; k < speech.length - 4 && k < fits; k++) if (/[.!?…]["”']?$/.test(speech[k])) corteFrase = k + 1
          const corte = corteFrase >= 4 ? corteFrase : Math.max(1, Math.min(fits, speech.length - 4)) // a cauda tem pelo menos 4 palavras
          if (corteFrase >= 4) console.log(`[teto-rede] KINEO-CORTE-NA-FRASE: cena ${i + 1} dividida na fronteira de frase (${corte} + ${speech.length - corte} palavras)`)
          const head = speech.slice(0, corte).join(' ')
          const tail = speech.slice(corte).join(' ')
          if (isDialogue) sc.dialogueLine = head
          else sc.voiceover = head
          // KINEO-H3-VERBATIM-CORTE-2026-09-23 — render H3 do fundador (roteiro pronto, 60 s, recusado 2x): o corte na
          // frase deixava a cabeça CURTA com os segundos do TETO — "Sergeant…" 15 palavras em 12 s (5,5 s mudos),
          // "Around twenty…" 11 em 12 s (6,9 s) — e a régua barrava. A cabeça passa a ter os segundos da própria fala;
          // só devolve segundos que sobram acima do piso pedido (a cauda, logo abaixo, ainda soma).
          const cabecaPrecisa = Math.min(cap, Math.max(4, Math.ceil(wordsArr(head).length / ritmoVoz + FOLGA_MIN_S)))
          const sobraNoPiso = plan.scenes.reduce((a, s) => a + (s === sc ? cap : (s.seconds ?? 0)), 0) - duration
          sc.seconds = Math.max(cabecaPrecisa, cap - Math.max(0, sobraNoPiso))
          // KINEO-CAUDA-NA-PROXIMA-2026-09-15 — ensaio do S25 (deploy b615127b): a cauda "odds of the storm." (4
          // palavras) virou cena PAGA de 4 s com 2,3 s mudos e reprovou a régua de silêncio. Se a próxima cena
          // não é diálogo e tem lugar (fala dela + cauda ≤ (teto − 0,3 s) × ritmo), a cauda entra no COMEÇO
          // da fala dela (ordem da narração intacta, nenhuma palavra perdida, nenhum clipe a mais); os
          // segundos dela crescem só se a fala pedir. Cena nova é o último recurso.
          const prox = plan.scenes[i + 1]
          if (prox && prox.type !== 'dialogue') {
            const capProx = capOf(prox.type)
            const fitsProx = Math.max(1, Math.floor((capProx - 0.3) * ritmoVoz))
            const juntas = wordsArr(tail).length + wordsArr(prox.voiceover).length
            if (juntas <= fitsProx) {
              prox.voiceover = `${tail} ${prox.voiceover ?? ''}`.trim()
              prox.needsNarration = true
              prox.seconds = Math.max(prox.seconds ?? 0, Math.min(capProx, Math.ceil(juntas / ritmoVoz + FOLGA_MIN_S)))
              console.warn(`[teto-rede] cena ${i + 1} (${sc.type}) dividida: ${fits} palavras ficam, ${wordsArr(tail).length} passam para o começo da cena ${i + 2} (${juntas} palavras em ${prox.seconds}s)`)
              continue
            }
          }
          let cauda = tail
          let tailSeconds = Math.max(4, Math.min(SCENE_CAP, Math.round(wordsArr(tail).length / ritmoVoz) + 1))
          // KINEO-CAUDA-CHEIA-2026-09-15 — ensaio do Omni com gpt-4o (deploy a41bdece): duas caudas de 4 palavras viraram
          // apoio de 4 s com 2,3 s mudos cada (11,4 s no total, régua reprovada). A cauda nasce DEPOIS do enche-silêncio,
          // então ninguém a preenchia. Agora ela ganha uma continuação até caber nos seus segundos ((cap − 0,3 s) × ritmo);
          // se o modelo não entregar, segue como estava — nenhuma palavra da história é perdida ou reordenada.
          // KINEO-H3-VERBATIM-CORTE-2026-09-23 — em verbatim a cauda NÃO ganha continuação: ensaio de $0 da cratera
          // (roteiro do autor, "Use my script as is") saiu com "They named it Uhackatik. It spans 3.4 kilometers" — 4
          // palavras inventadas, e erradas (a cratera tem 25 km). C1: a fala é do autor; o silêncio da cauda curta é
          // resolvido depois, juntando/emprestando frases do próprio roteiro (KINEO-H3-FRASE-CURTA).
          if (!isDialogue && !verbatim) {
            const cabeCauda = Math.max(4, Math.floor((tailSeconds - 0.3) * ritmoVoz))
            const faltam = cabeCauda - wordsArr(tail).length
            if (faltam >= 3) {
              try {
                const [cheia] = await reescritaComGuarda2011(appendNarrationToTargets, [{ text: tail, addWords: faltam, maxWords: cabeCauda + 2 }], hollywoodLanguage, prompt.slice(0, 300))
                const w = wordsArr(cheia).length
                if (cheia && cheia !== tail && w > wordsArr(tail).length && w <= cabeCauda + 2 && cheia.startsWith(tail.replace(/[.!?…]$/, ''))) {
                  cauda = cheia
                  tailSeconds = Math.max(4, Math.min(SCENE_CAP, Math.round(w / ritmoVoz) + 1))
                  console.log(`[teto-rede] KINEO-CAUDA-CHEIA: cauda de ${wordsArr(tail).length} palavras cresceu para ${w} (cabe ${cabeCauda} em ${tailSeconds}s)`)
                } else console.warn(`[teto-rede] KINEO-CAUDA-CHEIA: continuação recusada (${wordsArr(tail).length} → ${w}, teto ${cabeCauda} + 2)`)
              } catch (e) { console.warn('[teto-rede] KINEO-CAUDA-CHEIA falhou:', e instanceof Error ? e.message : String(e)) }
            }
          }
          plan.scenes.splice(i + 1, 0, {
            ...sc,
            index: sc.index + 1,
            type: 'support',
            dialogueLine: undefined,
            voiceover: cauda,
            needsNarration: true,
            seconds: tailSeconds,
            prompt: `slow cinematic insert continuing the story, ${plan.environmentSheet ?? ''}, level horizon, stable slow dolly detail shot, ${plan.styleSheet ?? ''}`,
            caption: '',
          })
          console.warn(`[teto-rede] cena ${i + 1} (${sc.type}) dividida: ${fits} palavras ficam, ${wordsArr(cauda).length} viram apoio de ${tailSeconds}s`)
        }
      }

      // ═══ KINEO-H3-VERBATIM-CORTE-2026-09-23 (apara final do verbatim) — a apara no ritmo da voz roda ANTES do teto-rede;
      // as cabeças e caudas que ele cria depois trazem folga nova (plano do fundador: 8,9 s de silêncio somando 0,3–1,2 s
      // por cena). Em verbatim não há enche-silêncio (C1): a mesma apara roda de novo aqui — 1 s da cena mais folgada,
      // nunca abaixo de 4 s, nunca tocando na fala, e NUNCA abaixo da duração pedida. ═══
      if (verbatim && plan.scenes.length > 0) {
        const mudoFinal = (sc: (typeof plan.scenes)[number]) => (sc.seconds || 0) - ((sc.type === 'dialogue' ? sc.dialogueLine : sc.voiceover) ?? '').trim().split(/\s+/).filter(Boolean).length / ritmoVoz
        const silencioFinal = () => plan.scenes.reduce((a, sc) => a + Math.max(0, mudoFinal(sc)), 0)
        const totalFinal = () => plan.scenes.reduce((a, sc) => a + (sc.seconds || 0), 0)
        const antesFinal = silencioFinal()
        // KINEO-H3-FRASE-CURTA-2026-09-23 — o clipe tem piso de 4 s: uma cena que o planejador sorteou com UMA frase curta
        // ("But one man survives." = 4 palavras ≈ 1,8 s de fala) fica com ~2,1 s mudos que nenhuma apara alcança (ensaios
        // de $0 de 23/09: 2 de 4 reprovados por 2,1 s). A frase curta passa para a cena vizinha — anterior, senão a
        // seguinte — quando as duas cabem no teto: mesmas palavras, mesma ordem, um clipe a menos. Nunca diálogo, nunca
        // abaixo da duração pedida.
        {
          const falaDe = (sc: (typeof plan.scenes)[number]) => (sc.voiceover ?? '').trim()
          const nPal = (t: string) => t.split(/\s+/).filter(Boolean).length
          const tetoDe = (sc: (typeof plan.scenes)[number]) => sc.type === 'cinematic' ? 8 : SCENE_CAP
          let guardaJunta = 40
          for (let i = 0; i < plan.scenes.length && guardaJunta-- > 0; i++) {
            const sc = plan.scenes[i]
            if (sc.type === 'dialogue' || !falaDe(sc) || mudoFinal(sc) <= 1.4 || (sc.seconds || 0) > 4) continue
            const tentar = (viz: (typeof plan.scenes)[number] | undefined, antes: boolean): boolean => {
              if (!viz || viz.type === 'dialogue' || !falaDe(viz)) return false
              const junta = antes ? `${falaDe(viz)} ${falaDe(sc)}` : `${falaDe(sc)} ${falaDe(viz)}`
              const teto = tetoDe(viz)
              if (nPal(junta) > Math.floor((teto - FOLGA_MIN_S) * ritmoVoz)) return false
              // a vizinha fica com os segundos da fala juntada E com o que o piso pedido exigir — desde que continue sem
              // silêncio acima de 1,4 s e dentro do teto; senão não junta
              const pisoPede = duration - (totalFinal() - (sc.seconds || 0) - (viz.seconds || 0))
              const novos = Math.max(viz.seconds || 0, Math.ceil(nPal(junta) / ritmoVoz + FOLGA_MIN_S), pisoPede)
              if (novos > teto || novos - nPal(junta) / ritmoVoz > 1.4) return false
              viz.voiceover = junta
              viz.needsNarration = true
              viz.seconds = novos
              plan.scenes.splice(i, 1)
              console.log(`[hollywood] KINEO-H3-FRASE-CURTA: "${junta.slice(0, 40)}…" — frase de ${nPal(falaDe(sc))} palavras juntou-se à cena ${antes ? 'anterior' : 'seguinte'} (${novos}s)`)
              return true
            }
            if (tentar(plan.scenes[i - 1], true) || tentar(plan.scenes[i + 1], false)) { i--; continue }
            // Vizinhas cheias demais para receber a frase curta (ensaios de 23/09: "Follow for the next one." no fim;
            // "being evacuated to safety." cortada no teto de 8 s): a cena curta EMPRESTA frases inteiras da vizinha —
            // a última da anterior vai para o começo dela, ou a primeira da seguinte para o fim. Mesmas palavras, mesma
            // ordem; a vizinha só cede se ficar com fala para ≥ 2,7 s (senão ela é que ficaria muda).
            const frasesDe = (t: string) => t.split(/(?<=[.!?…]["”')\]]?)\s+/).filter(Boolean)
            const emprestar = (viz: (typeof plan.scenes)[number] | undefined, antes: boolean): boolean => {
              if (!viz || viz.type === 'dialogue' || !falaDe(viz)) return false
              const frasesViz = frasesDe(falaDe(viz))
              const minimoViz = Math.ceil(2.7 * ritmoVoz)
              const tetoSc = tetoDe(sc)
              let minhas = falaDe(sc)
              let cedidas = 0
              while (frasesViz.length > 1) {
                const frase = antes ? frasesViz[frasesViz.length - 1] : frasesViz[0]
                const restoViz = (antes ? frasesViz.slice(0, -1) : frasesViz.slice(1)).join(' ')
                const junta = antes ? `${frase} ${minhas}` : `${minhas} ${frase}`
                if (nPal(restoViz) < minimoViz || Math.ceil(nPal(junta) / ritmoVoz + FOLGA_MIN_S) > tetoSc) break
                if (antes) frasesViz.pop(); else frasesViz.shift()
                minhas = junta
                cedidas++
                if (Math.max(4, Math.ceil(nPal(minhas) / ritmoVoz + FOLGA_MIN_S)) - nPal(minhas) / ritmoVoz <= 1.4) break
              }
              if (cedidas === 0) return false
              const segSc = Math.max(4, Math.ceil(nPal(minhas) / ritmoVoz + FOLGA_MIN_S))
              if (segSc - nPal(minhas) / ritmoVoz > 1.4) return false
              const restoFinal = frasesViz.join(' ')
              const segViz = Math.max(4, Math.ceil(nPal(restoFinal) / ritmoVoz + FOLGA_MIN_S))
              // o piso pedido segue intacto: se encolher a vizinha furar a duração, ela mantém os segundos e a apara decide
              const totalDepois = totalFinal() - (sc.seconds || 0) - (viz.seconds || 0) + segSc + Math.min(viz.seconds || 0, segViz)
              sc.voiceover = minhas
              sc.needsNarration = true
              sc.seconds = segSc
              viz.voiceover = restoFinal
              if (totalDepois >= duration) viz.seconds = Math.min(viz.seconds || 0, segViz)
              console.log(`[hollywood] KINEO-H3-FRASE-CURTA: cena curta emprestou ${cedidas} frase(s) da ${antes ? 'anterior' : 'seguinte'} (${nPal(minhas)} palavras em ${segSc}s)`)
              return true
            }
            if (emprestar(plan.scenes[i - 1], true) || emprestar(plan.scenes[i + 1], false)) continue
            // Última saída — a vizinha é UMA frase longa e não tem frase inteira para ceder: cede PALAVRAS do seu fim (ou
            // começo). Mesmas palavras, mesma ordem; o custo é uma pausa no meio da frase, melhor que recusar o filme do
            // autor. Só o necessário para a cena curta sair de ≤ 1,4 s mudos; a vizinha fica com fala para ≥ 2,7 s.
            const emprestarPalavras = (viz: (typeof plan.scenes)[number] | undefined, antes: boolean): boolean => {
              if (!viz || viz.type === 'dialogue' || !falaDe(viz)) return false
              const pv = falaDe(viz).split(/\s+/).filter(Boolean)
              const ps = falaDe(sc).split(/\s+/).filter(Boolean)
              const precisa = Math.ceil(2.6 * ritmoVoz) - ps.length
              if (precisa <= 0 || pv.length - precisa < Math.ceil(2.7 * ritmoVoz)) return false
              const cedidas = antes ? pv.splice(pv.length - precisa, precisa) : pv.splice(0, precisa)
              const minhas = antes ? [...cedidas, ...ps] : [...ps, ...cedidas]
              const segSc = Math.max(4, Math.ceil(minhas.length / ritmoVoz + FOLGA_MIN_S))
              if (segSc > tetoDe(sc)) return false
              const segViz = Math.max(4, Math.ceil(pv.length / ritmoVoz + FOLGA_MIN_S))
              const totalDepois = totalFinal() - (sc.seconds || 0) - (viz.seconds || 0) + segSc + Math.min(viz.seconds || 0, segViz)
              sc.voiceover = minhas.join(' ')
              sc.needsNarration = true
              sc.seconds = segSc
              viz.voiceover = pv.join(' ')
              if (totalDepois >= duration) viz.seconds = Math.min(viz.seconds || 0, segViz)
              console.log(`[hollywood] KINEO-H3-FRASE-CURTA: cena curta emprestou ${precisa} palavra(s) da ${antes ? 'anterior' : 'seguinte'} (${minhas.length} palavras em ${segSc}s)`)
              return true
            }
            if (emprestarPalavras(plan.scenes[i - 1], true) || emprestarPalavras(plan.scenes[i + 1], false)) continue
          }
        }
        let guardaFinal = 60
        while (guardaFinal-- > 0 && totalFinal() - 1 >= duration && (silencioFinal() > 7.5 || plan.scenes.some((sc) => mudoFinal(sc) > 1.4))) {
          const alvo = plan.scenes.filter((sc) => (sc.seconds || 0) > 4 && mudoFinal(sc) > 1.0).sort((a, b) => mudoFinal(b) - mudoFinal(a))[0]
          if (!alvo) break
          alvo.seconds = (alvo.seconds || 0) - 1
        }
        if (Math.abs(antesFinal - silencioFinal()) > 0.05) console.log(`[hollywood] KINEO-H3-VERBATIM-CORTE: apara final ${antesFinal.toFixed(1)}s → ${silencioFinal().toFixed(1)}s (${plan.scenes.length} cenas, ${totalFinal()}s)`)
      }

      // ═══ KINEO-ULTIMA-ENCHIDA-2026-09-15 — a última palavra sobre o silêncio é do código, DEPOIS do teto-rede e do
      // esticão ao piso (fitCinematicPlanFloor). Ensaio do Omni com gpt-4o (deploy cfbe20b1): o enche-silêncio aprovava o
      // plano projetado (3,9 s) e a régua final reprovava (10,5 s) porque o teto-rede dividia cenas e o esticão alongava
      // outras DEPOIS do enchimento. Cada cena que ficou com > 1,0 s mudo ganha uma continuação até caber nos seus
      // segundos ((s − 0,3) × ritmo); recusa do modelo mantém a fala como está. Verbatim nunca passa por aqui (C1).
      // R3 (ensaio 4 do Omni, 16/09): a passada roda ANTES da varredura final de datas/lugares — a continuação trazia
      // "Salar de Uyuni, Bolivia, 10,000 square kilometers" numa história de ficção sem lugar, e nada a limpava depois. ═══
      if (!verbatim && plan.scenes.length > 0) {
        try {
          const wordsN = (t?: string) => (t ?? '').trim().split(/\s+/).filter(Boolean).length
          // R2 (render real ee7d62ec, 15/09): a 1ª rodada deixou a última cena em 1,6 s (a continuação veio longa e foi aparada
          // à primeira oração: 8 → 4 palavras). Duas rodadas: a segunda só pede para o que ainda passa de 1,0 s.
          for (let rodada = 1; rodada <= 2; rodada++) {
          const alvos = plan.scenes
            .filter((sc) => sc.type !== 'dialogue' && typeof sc.voiceover === 'string' && sc.voiceover.trim().length > 0)
            .map((sc) => { const cabe = Math.max(1, Math.floor(((sc.seconds ?? 0) - 0.3) * ritmoVoz)); const w = wordsN(sc.voiceover); return { sc, cabe, w, mudo: (sc.seconds ?? 0) - w / ritmoVoz } })
            .filter((x) => x.mudo > 1.0 && x.cabe - x.w >= 2)
          if (alvos.length === 0) break
          {
            // R4 (render real 31d0f1c2, 16/09): appendNarrationToTargets IGNORA em silêncio pedidos de menos de 3 palavras — os três
            // alvos pediam 2 e "0 cresceram" sem aviso. Pede pelo menos 3 (o teto + 2 dá a sobra) e a 2ª rodada roda mesmo com zero.
            const novas = await reescritaComGuarda2011(appendNarrationToTargets, alvos.map((x) => ({ text: x.sc.voiceover ?? '', addWords: Math.max(3, x.cabe - x.w), maxWords: x.cabe + 2 })), hollywoodLanguage, prompt.slice(0, 300))
            let cresceram = 0
            alvos.forEach((x, k) => {
              const nova = typeof novas[k] === 'string' ? novas[k].trim() : ''
              const wn = wordsN(nova)
              if (nova && nova !== x.sc.voiceover && wn > x.w && wn <= x.cabe + 2 && nova.startsWith((x.sc.voiceover ?? '').trim().replace(/[.!?…]$/, ''))) { x.sc.voiceover = nova; x.sc.needsNarration = true; cresceram++ }
            })
            const depois = reguaDoFilme(plan.scenes, ritmoVoz)
            console.log(`[hollywood] KINEO-ULTIMA-ENCHIDA: ${alvos.length} cena(s) com > 1,0 s mudo depois do teto-rede/esticão → ${cresceram} cresceram → ${depois.total}s no total (pior ${depois.worst}s) ${depois.ok ? 'PASSA' : 'ainda reprova'} (rodada ${rodada})`)
            if (depois.ok) break
          }
          }
        } catch (e) { console.warn('[hollywood] KINEO-ULTIMA-ENCHIDA falhou:', e instanceof Error ? e.message : String(e)) }
      }
      // ═══ KINEO-DATA-INVENTADA-2026-09-15 (varredura final) — o planejador já limpa a fala, mas o enche-silêncio e o
      // acréscimo de palavras REESCREVEM linhas depois (ensaio do S25 no deploy b615127b: "On June 15th, 2023" na cena 1
      // depois do filtro do planejador). A última palavra é do código, depois de toda reescrita. ═══
      {
        // Contexto = só o pedido (em verbatim o pedido É o texto): o brief escrito pela IA trazia "In 2023" e "legitimava" a data.
        const contextoDatas = comVocabularioDoLugar(prompt) // KINEO-MONUMENTO-2026-10-13 — sem lugar real curado = `prompt`, a mesma string
        const tiradas: string[] = []
        const mantidasH: string[] = [] // KINEO-META95-ASSUNTO-1910 — frases que ficariam com buraco: ficam inteiras
        const reescritasH: string[] = [] // KINEO-META95-ASSUNTO-1910 — frases reescritas sem a oração do buraco (inclusive as que o planejador já entregou com buraco)
        for (const sc of plan.scenes) {
          for (const campo of ['voiceover', 'dialogueLine'] as const) {
            const v = sc[campo]
            if (typeof v !== 'string' || !v.trim() || verbatim) continue // KINEO-META95-ASSUNTO-1910 — contrato C1: a fala do roteiro colado ("Use my script as is") nunca é tocada (era: sem o `|| verbatim`; em verbatim o pedido É o texto, mas o guarda agora é explícito)
            const f = filtrarFalaSemBuraco(v, contextoDatas, { repararExistentes: true }) // KINEO-META95-ASSUNTO-1910 — frase a frase, nunca com buraco (era removerDatasInventadas + scrubInventedSetting direto na fala)
            // KINEO-LUGAR-INVENTADO-2026-09-15 — "Bolivia's Salar de Uyuni", "Emily Carter": nome próprio/lugar/época fora do pedido sai
            // da fala com o mesmo filtro que já protege os prompts de imagem do clássico (scrubInventedSetting, puro).
            if (f.mantidas.length) mantidasH.push(...f.mantidas) // KINEO-META95-ASSUNTO-1910
            if (f.reescritas.length) reescritasH.push(...f.reescritas) // KINEO-META95-ASSUNTO-1910
            if (f.texto !== v) { sc[campo] = f.texto; tiradas.push(...f.removidas) } // KINEO-META95-ASSUNTO-1910
          }
        }
        if (tiradas.length) console.log(`[hollywood] KINEO-DATA-INVENTADA (final): ${tiradas.length} data(s)/hora(s) fora do pedido removida(s): ${tiradas.map((t) => JSON.stringify(t)).join(', ')}`)
        if (mantidasH.length || reescritasH.length) console.log(`[hollywood] KINEO-META95-ASSUNTO: fala sem buraco — ${reescritasH.length} frase(s) reescrita(s), ${mantidasH.length} mantida(s) inteira(s): ${[...reescritasH, ...mantidasH].map((t) => JSON.stringify(t.slice(0, 80))).join(', ')}`) // KINEO-META95-ASSUNTO-1910
      }

      // ═══ KINEO-OMNI-ALVO-CRAVADO-2026-08-25 (V6.1, fundador aprovou) ═══
      // O Omni cobra $0.13/s DESPACHADO: overshoot é margem indo embora
      // (80s despachados no 1º render = ~23% de margem; 68s = ~35%). Este
      // passe apara SÓ FOLGA — cena não-dialogue cujos segundos excedem o
      // que a própria fala sustenta (~2.3 pal/s +1 respiro). Verbatim não
      // tem folga (C1 dimensiona tudo pela palavra) → no-op; plano do GPT
      // com gordura → enxuga até alvo+4. Nenhuma palavra é tocada, nunca.
      if (family === 'omni') {
        const wordsOf2 = (t?: string | null) => (t ?? '').trim().split(/\s+/).filter(Boolean).length
        let total2 = plan.scenes.reduce((a, sc) => a + (sc.seconds || 0), 0)
        const ceiling = hollywoodTarget + 4
        let guard2 = 40
        while (total2 > ceiling && guard2-- > 0) {
          const slacky = plan.scenes.filter((sc) => sc.type !== 'dialogue' && (sc.seconds || 0) > Math.max(4, Math.round(wordsOf2(sc.voiceover) / 2.3) + 1))
          if (slacky.length === 0) break
          for (const sc of slacky) {
            if (total2 <= ceiling) break
            sc.seconds = (sc.seconds || 0) - 1
            total2 -= 1
          }
        }
        if (total2 < plan.scenes.reduce((a, sc) => a + (sc.seconds || 0), 0)) { /* unreachable, log below */ }
        console.log(`[cinematic] KINEO-OMNI-ALVO: plano final ${total2}s (teto ${ceiling}s) — folga aparada sem tocar palavra`)
      }

      // `dry_run: true` (restrito às contas do fundador) devolve o plano
      // completo NESTE ponto: por cena — tipo, segundos, palavras e o texto
      // exato que seria falado — mais os totais que os contratos C1/C2
      // prometem. Custo: os centavos do GPT do planner. Zero fal, zero
      // Creatomate, zero TTS, e o débito é estornado na hora pelo mesmo
      // caminho do FAILFAST. Testar um roteiro passa de $7 para ~$0,02.
      {
        const dryRunEmails = new Set(['josephsskaf@gmail.com'])
        if (body.dry_run === true && dryRunEmails.has((user.email ?? '').toLowerCase())) {
          const wordsOf = (t?: string) => (t ?? '').trim().split(/\s+/).filter(Boolean).length
          const planReport = plan.scenes.map((sc, i) => ({
            scene: i + 1,
            type: sc.type,
            seconds: sc.seconds ?? null,
            words: wordsOf(sc.type === 'dialogue' ? sc.dialogueLine : sc.voiceover),
            speech: sc.type === 'dialogue' ? (sc.dialogueLine ?? null) : (sc.voiceover ?? null),
          }))
          const spokenSeconds = planReport.reduce((a, r) => a + (r.words > 0 ? (r.seconds ?? 0) : 0), 0)
          const totalSeconds = planReport.reduce((a, r) => a + (r.seconds ?? 0), 0)
          const muteSeconds = totalSeconds - spokenSeconds
          // KINEO-SILENCIO-NA-CENA-2026-09-11 — a mesma régua do render pago, a $0.
          // KINEO-RITMO-DA-VOZ-2026-09-15 — no MESMO ritmo da voz pinada que o portão pago usa (ritmoVoz),
          // senão o ensaio de $0 aprova/reprova um plano diferente do que o render de verdade julga.
          const silence = usaReguaDoKling4Pago({ paidKling4, seconds: duration }) ? (() => { const fala = falaDoKling4Pago({ verbatim, narration: parsedScript.narration, scenes: plan.scenes }); return reguaDoKling4Pago({ fala, speed: vozPinadaDoKling4Pago({ fala, language: hollywoodLanguage, vertical: hollywoodVertical }).efetiva }) })() : reguaDoFilme(plan.scenes, ritmoVoz) // KINEO-K4-PAGO-SILENCIO-0211
          // ═══ KINEO-DRYRUN-PREFLIGHT-2026-08-25 — O CONTRATO DO FORNECEDOR ═══
          // O 422 do primeiro render Omni (image_url faltando, 8/8 cenas)
          // passou LIMPO pelo dry-run porque ele parava no plano e nunca
          // olhava o payload. Agora o dry-run também simula o DESPACHO: modelo
          // por cena (com e sem âncora) + violações do schema (teto de
          // segundos da família, i2v sem imagem). Qualquer violação = FAIL.
          const sceneCapViolations = planReport.filter((r) => (r.seconds ?? 0) > (r.type === 'dialogue' ? DIALOGUE_CAP : SCENE_CAP))
          const dispatchPreview = plan.scenes.map((sc, i) => ({
            scene: i + 1,
            model_with_anchor: cinematicSceneModel(family, sc.type, true),
            model_without_anchor: cinematicSceneModel(family, sc.type, false),
          }))
          const preflightProblems: string[] = []
          // KINEO-FALA-MAIOR-QUE-A-CENA — o inverso da régua de silêncio: fala
          // maior que o clipe. O compose recusa isso depois de pagar; aqui é $0.
          // KINEO-MESMA-REGUA-DO-ESCRITOR-2026-09-25: no ritmo da voz pinada e com a DECISÃO da montagem, não só as constantes
          // (revisão adversarial de 25/09: "constantes iguais não são decisão igual"). O compose (app/api/compose/route.ts,
          // KINEO-FALA-CABE + KINEO-FALA-ATRAVESSA-O-CORTE) aceita a fala que cabe com 0,4 s de respiro; re-sintetiza um fio
          // mais rápido quando fala + 0,4 ≤ clipe × 1,1; e ainda aceita fala ≤ clipe × 1,1 acelerando a ×1,1 sem respiro.
          // Acima disso só a travessia do corte (vão das vizinhas, medido na voz real) salva — o ensaio, que só estima a
          // fala (palavras ÷ ritmo), não conta com ela. A 2,3 fixo e com "+1 s" o ensaio aprovava planos que o render pago
          // recusava (cena 7 do Polo: 22 palavras em 10 s passava por aqui). O guardião executa os dois lados com os mesmos
          // planos: PASS aqui ⇔ a montagem fecha sem precisar das vizinhas.
          // ═══ MIRROR: cabeNaMontagem ═══
          const RESPIRO_MONTAGEM_S = 0.4 // = FALA_CABE_RESPIRO_S
          const ACELERA_MAX_MONTAGEM = 1.1 // = FALA_CABE_MAX_FATOR
          // a mesma tolerância de 0,01 s do compose (`sobra > capacidade + 0.01` / `falta > 0.01`)
          const cabeNaMontagem = (fala: number, segundos: number) => fala + RESPIRO_MONTAGEM_S <= segundos || fala / ACELERA_MAX_MONTAGEM - segundos <= 0.01
          // ═══ END MIRROR: cabeNaMontagem ═══
          for (const r of planReport) {
            const fala = r.words / ritmoVoz
            if (r.words > 0 && (r.seconds ?? 0) > 0 && !cabeNaMontagem(fala, r.seconds ?? 0)) preflightProblems.push(`cena ${r.scene}: ${r.words} palavras ≈ ${fala.toFixed(1)}s de fala (${ritmoVoz} pal/s) num clipe de ${r.seconds}s (×${(fala / (r.seconds ?? 1)).toFixed(2)} > ${ACELERA_MAX_MONTAGEM}) — nem acelerando a ×${ACELERA_MAX_MONTAGEM} cabe; o compose recusaria (scene_speech_exceeds_footage)`)
          }
          for (const v of sceneCapViolations) preflightProblems.push(`cena ${v.scene} (${v.type}) tem ${v.seconds}s > teto ${v.type === 'dialogue' ? DIALOGUE_CAP : SCENE_CAP}s da família ${family}`)
          for (const d of dispatchPreview) {
            const input = buildFalInput(d.model_with_anchor, 'preflight', false, true, plan.scenes[d.scene - 1].seconds, 'https://preflight.local/anchor.png')
            if (d.model_with_anchor.includes('image-to-video') && !input.image_url) preflightProblems.push(`cena ${d.scene}: modelo i2v ${d.model_with_anchor} sem image_url no payload`)
          }
          // ═══ KINEO-S25-NOTA95-2026-10-06 — o ensaio de $0 do S25 mostra o prompt que cada cena levaria ao motor ═══
          // O render pago monta o prompt DEPOIS do supervisor fala×imagem (que reescreve parte das cenas): numa CÓPIA do plano, [KINEO-S25-NOTA95-2026-10-06]
          // supervisor (mesma chamada e mesmo filtro do caminho pago, ~US$ 0,002) → planejarCenasS25 → fidelidade 'fim' → [KINEO-S25-NOTA95-2026-10-06]
          // montarPromptS25. Sem still/âncora (nada é gerado); boca fechada, nitidez e textSafety entram no laço como em toda cena. [KINEO-S25-NOTA95-2026-10-06]
          let s25Ensaio: Record<string, unknown> | null = null // KINEO-S25-NOTA95-2026-10-06
          if (family === 's25') { // KINEO-S25-NOTA95-2026-10-06
            const copia = plan.scenes.map((s) => ({ ...s })) // KINEO-S25-NOTA95-2026-10-06
            try { // KINEO-S25-NOTA95-2026-10-06
              const idxs = copia.map((_, i) => i).filter((i) => copia[i].type !== 'dialogue' && (copia[i].voiceover ?? '').trim().length > 0 && (copia[i].prompt ?? '').trim().length > 0) // KINEO-S25-NOTA95-2026-10-06
              const alinhadoE = idxs.length > 0 ? alinhamentoSemRecusa2011(await alignShotsToSpeech({ topic: prompt, scenes: idxs.map((i) => ({ voiceover: copia[i].voiceover ?? '', shot: copia[i].prompt })), ...(typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511 ? { pistaDeClima: true } : {}) /* KINEO-PLANO-SEM-LUGAR-2511 (A) */ })) : null // KINEO-S25-NOTA95-2026-10-06
              const historiaE = await contextoDoFiltro(`${prompt} ${copia.map((sc) => sc.voiceover ?? '').join(' ')}`) // KINEO-META95-ASSUNTO-1910 — + o assunto traduzido (era a string direta) [KINEO-S25-NOTA95-2026-10-06]
              if (alinhadoE) for (const c of alinhadoE.rewritten) copia[idxs[c.index]].prompt = historiaE === null ? c.shot : scrubInventedSetting(c.shot, historiaE).text // KINEO-META95-ASSUNTO-1910 — null = sem scrub (era scrubInventedSetting direto) [KINEO-S25-NOTA95-2026-10-06]
            } catch { /* falha aberta, como no render pago */ } // KINEO-S25-NOTA95-2026-10-06
            try { // KINEO-S25-NOTA95-2026-10-06
              const s25PlanoE = planejarCenasS25({ cenas: copia.map((s) => ({ prompt: s.prompt, voiceover: s.voiceover ?? null, type: s.type })), roteiro: `${prompt} ${copia.map((s) => s.voiceover ?? '').join(' ')}`, characterSheet: plan.characterSheet, styleSheet: plan.styleSheet, idioma: hollywoodLanguage }) // KINEO-S25-NOTA95-2026-10-06
              s25Ensaio = { // KINEO-S25-NOTA95-2026-10-06
                ...s25PlanoE.relato, // KINEO-S25-NOTA95-2026-10-06
                ambiente_ancora: ambienteComEpoca(plan.environmentSheet ?? '', epocaDoFilmeS25(`${prompt} ${copia.map((s) => s.voiceover ?? '').join(' ')}`, hollywoodLanguage)), // KINEO-S25-NOTA95-2026-10-06
                prompts: s25PlanoE.cenas.flatMap((c) => c ? [{ cena: c.indice + 1, prompt: montarPromptS25({ promptCena: garantirAcaoCentral(silenciarFalaNoPrompt(c.prompt), copia[c.indice].voiceover ?? '', plan.characterSheet ?? '', 'fim').prompt, epoca: c.epoca, eraReserva: eraSuffix, mouthSuffix: '', spectacleSuffix: '' }) }] : []), // KINEO-S25-NOTA95-2026-10-06
              } // KINEO-S25-NOTA95-2026-10-06
            } catch (e) { s25Ensaio = { erro: e instanceof Error ? e.message : String(e) } } // KINEO-S25-NOTA95-2026-10-06 — falha aberta: o render pago seguiria com as cenas do planejador
          } // KINEO-S25-NOTA95-2026-10-06
          await releaseBirthClaim('dry_run_no_charge')
          return NextResponse.json({
            dry_run: true,
            verbatim,
            family,
            // KINEO-UNIVERSAL-2026-08-25 — a DECISÃO DE DIREÇÃO no relatório:
            // é o que permite validar 5 gêneros opostos a $0 (o teste do
            // 'sistema perfeito pra qualquer assunto' que o fundador pediu).
            direction: { genre: plan.genre, hostFits: plan.hostFits, stylized: plan.stylized },
            // KINEO-PRIMEIRA-PESSOA-2026-09-11 — o dry-run de $0 passa a dizer o que
            // o render pago faria com a PESSOA: modo visual (quem fala), a ficha
            // do personagem e a voz que sairia da boca dele. Foi o que faltou
            // para o canario do faroleiro custar $0 em vez de 150 creditos.
            visual_mode: formatoVisual.modo,
            visual_mode_reason: formatoVisual.motivo,
            character_sheet: plan.characterSheet ?? null,
            character_voice: resolveCharacterVoice(plan.characterSheet ?? ''),
            dialogue_scenes: plan.scenes.filter((sc) => sc.type === 'dialogue').length,
            // KINEO-ESTRELA-DO-FILME-2026-09-29 — o ensaio de $0 mostra, cena a cena, qual still iria ao edit com o rosto (nada é gerado)
            ...(estrelaAtiva ? { estrela: { ficha: fichaDaEstrela(prompt, plan.characterSheet), sobretaxa_cr: estrelaSobretaxaDe(duration), cenas: planoDaEstrela(plan.scenes.map((s) => ({ prompt: s.prompt, visual: s.prompt, tipo: s.type })), fichaDaEstrela(prompt, plan.characterSheet), true, prompt).map((p) => ({ cena: p.indice + 1, estrela: p.protagonista })) } } : {}), // KINEO-ESTRELA-DO-FILME-2026-09-29
            target_seconds: hollywoodTarget,
            // KINEO-DEGRAU-2026-09-03 — o plano de $0 reporta a duração que o
            // render pago realmente usaria (já descida) e de onde ela veio.
            requested_seconds: requestedDuration,
            effective_seconds: duration,
            autofit_down: degrau?.applied === true,
            total_seconds: totalSeconds,
            spoken_seconds: spokenSeconds,
            mute_seconds: muteSeconds,
            silence_inside_scenes_seconds: silence.total,
            silence_worst_scene: silence.worstScene,
            silence_worst_seconds: silence.worst,
            silence_per_scene: silence.perScene,
            silence_words_to_add: silence.wordsToAdd,
            preflight_problems: preflightProblems,
            dispatch_preview: dispatchPreview,
            ...(s25Ensaio ? { s25_cenas: s25Ensaio } : {}), // KINEO-S25-NOTA95-2026-10-06
            verdict: muteSeconds <= 6 && segundosDoFilmeNaReguaDeDuracao({ paidKling4, seconds: duration, plannedSeconds: totalSeconds }) >= duration && preflightProblems.length === 0 && silence.ok // KINEO-K4-PAGO-SILENCIO-0211
              ? 'PASS — todos os segundos têm história (mudo ≤6s, silêncio dentro da cena ≤1,5s/≤8s), a duração fecha e o payload respeita o schema do fornecedor'
              : preflightProblems.length > 0
                ? `FAIL — preflight: ${preflightProblems.join(' · ')}`
                : !silence.ok
                  ? `FAIL — cena ${silence.worstScene} fica ${silence.worst}s sem fala (${silence.total}s no total); faltam ~${silence.wordsToAdd} palavras`
                  : `FAIL — ${muteSeconds}s mudos ou duração ${totalSeconds}s abaixo do piso`,
            scenes: planReport,
            note: 'Nada foi enviado ao fal e os créditos foram estornados. Custo real: só o GPT do planner.',
          })
        }
      }

      // KINEO-HOLLYWOOD-30-2026-07-10 — HOLLYWOOD 3.0 "UM MUNDO": generate the
      // two image anchors from the plan's sheets (portrait + environment
      // still, ~$0.10, synchronous — flux/schnell is fast). FAIL-OPEN: null →
      // every scene falls back to the v2.4 t2v engines below; the render
      // never dies because of anchors.
      // All final cap/split passes have run. Never spend on video scenes for
      // a plan already known to be shorter than the user's selected duration.
      // KINEO-QUALIDADE-TODOS-MOTORES-2910 — common contract before paid K4 and ordinary Hollywood dispatch.
      const aplicarQualidadeHollywood = async () => {
        if (visualLookOverride) for (const scene of plan.scenes) {
          scene.prompt = visualTextForFilmLook(scene.prompt, visualLookOverride)
        }
        const falas = plan.scenes.map(s => s.type === 'dialogue' ? s.dialogueLine ?? s.voiceover ?? '' : s.voiceover ?? '')
        const contexto = prompt + ' ' + falas.join(' ')
        const quality = prepararQualidadeDoFilme({ prompts: plan.scenes.map(s => s.prompt), falas,
          contextoOriginal: contexto, contextoFiltro: await contextoDoFiltro(contexto), modo: classicVisualMode,
          tagFaceless: tagFacelessPresente, kidsCartoon: desenhoInfantil.ativo, style: styleAnchor,
          ...(provaDeGente ? { provaDeGente: true } : {}), // KINEO-ELENCO-PROVA-DE-GENTE-1211
          origemDoElenco: origemNasCenas, // KINEO-ORIGEM-DO-ELENCO-0311 — estrada hollywood: cena com gente sem ficha também diz a origem
          elencoSemantico: conferenciaElenco, // KINEO-SO-GENTE-NA-FICHA-0411 — a camada de época também não insere quem a leitura não leu como personagem
          elenco: personagemElenco.elenco, preservarElenco: !!qualidadeHerdada })
        const luzHollywood = qualidadeHerdada ? null : luzDoPedido(pedidoDoCliente) // KINEO-UNIVERSAL-HOLLYWOOD-1111 [CEO 11/11, tabela de cobertura] — a luz do pedido e o relógio de ponteiros também na estrada hollywood (Kling 4 pago, H3, H3 Max, S25): antes só a clássica os tinha
        const lugarHollywood = qualidadeHerdada ? null : lugarDoPedidoDoCliente(pedidoDoCliente) // KINEO-LUGAR-DO-PEDIDO-1111 — o lugar do pedido também na estrada hollywood
        plan.scenes.forEach((scene, i) => { const base = comLugarDoPedido(relogioComPonteiros(quality.prompts[i]), lugarHollywood); const comSuperficie = comLuzDoPedido(comSuperficieSemTexto(base), luzHollywood); const comLuz = comLuzDoPedido(base, luzHollywood); scene.prompt = comSuperficie.length <= 2500 ? comSuperficie : comLuz.length <= 2500 ? comLuz : base }) // KINEO-UNIVERSAL-HOLLYWOOD-1111 — passou de 2500: sai primeiro a frase da superfície; a luz e o relógio ficam // KINEO-EMBALAGEM-SEM-LETRA-0411 — a estrada hollywood também descreve em positivo a superfície que ganha letra (o Kling 4 já tinha; agora Kling 3, H3, Omni e S25)
        if (ideiaNaFicha && !qualidadeHerdada) plan.scenes.forEach((scene) => { scene.prompt = comIdeiaNaCena(scene.prompt, ideiaNaFicha, { semPessoa: tagFacelessPresente }) }) // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C) — estrada hollywood (Kling 4 pago, H3, H3 Max, S25): pessoa e produto da ideia em todo plano
        plan.scenes.forEach((scene) => { scene.prompt = semMarcoAnacronico(scene.prompt) }) // KINEO-MARCO-ANACRONICO-1111 — o mesmo na estrada hollywood (Kling 4 pago, H3, H3 Max, S25)
        plan.styleSheet = styleAnchor.lookPhrase + styleAnchor.suffix
        plan.stylized = isStylizedLook(styleAnchor)
        if (qualidadeHerdada) {
          plan.characterSheet = qualidadeHerdada.characterSheet ?? qualidadeHerdada.characters.map(f => f.canonica).join('; ')
          if (qualidadeHerdada.environmentSheet) plan.environmentSheet = qualidadeHerdada.environmentSheet
        } else if (quality.elenco.length) plan.characterSheet = quality.elenco.map(f => f.canonica).join('; ')
        if (!qualidadeHerdada && !quality.elenco.length && origemDoFilme) plan.characterSheet = sheetComOrigem(plan.characterSheet, origemDoFilme) ?? plan.characterSheet // KINEO-ORIGEM-DO-ELENCO-0311 — sem elenco, a pessoa que o planejador inventou (âncora/retrato) também tem a origem geral do filme
        if (qualitySnapshot) { qualitySnapshot.characters = quality.elenco; qualitySnapshot.characterSheet = plan.characterSheet; qualitySnapshot.environmentSheet = plan.environmentSheet }
        return quality
      }
      await aplicarQualidadeHollywood()
      const finalPlannedSeconds = segundosDoFilmeNaReguaDeDuracao({ paidKling4, seconds: duration, plannedSeconds: plan.scenes.reduce((sum, scene) => sum + scene.seconds, 0) }) // KINEO-K4-PAGO-SILENCIO-0211 — o Kling 4 pago de 15 s é sempre um clipe de 15 s (prepareKling4PaidFilm reescala o plano)
      if (finalPlannedSeconds < duration) {
        const refunded = await confirmCinematicRefund()
        const released = refunded && await releaseBirthClaim('plan_duration_below_request')
        return NextResponse.json({
          error: 'The scene plan did not cover the duration you selected. No video scenes were submitted. Review or expand the script before generating again.',
          qualityCheckFailed: true, reason: 'plan_duration_below_request',
          generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
          plannedSeconds: finalPlannedSeconds, requestedSeconds: duration,
        }, { status: 422 })
      }
      // ═══ KINEO-SILENCIO-NA-CENA-2026-09-11 — aprovado pelo fundador ═══════
      // Cena de 4 s com 2 palavras passava como "com história" e saía 3 s muda.
      // Régua: silêncio por cena = segundos − palavras ÷ 2,3; reprova acima de
      // 1,5 s numa cena ou 8 s no total. Estorna e diz quantas palavras faltam.
      {
        // KINEO-RITMO-DA-VOZ-2026-09-15: a mesma régua, no passo da voz pinada (ritmoVoz).
        const silence = usaReguaDoKling4Pago({ paidKling4, seconds: duration }) ? (() => { const fala = falaDoKling4Pago({ verbatim, narration: parsedScript.narration, scenes: plan.scenes }); return reguaDoKling4Pago({ fala, speed: vozPinadaDoKling4Pago({ fala, language: hollywoodLanguage, vertical: hollywoodVertical }).efetiva }) })() : reguaDoFilme(plan.scenes, ritmoVoz) // KINEO-K4-PAGO-SILENCIO-0211
        const k4 = silence as Partial<ReguaDoKling4Pago>
        if (k4.estouro) { // KINEO-K4-PAGO-SILENCIO-0211c — a fala na voz lenta passa do que o compose aceita no clipe de 15 s: recusa grátis ANTES da fal
          const refunded = await confirmCinematicRefund()
          const released = refunded && await releaseBirthClaim('kling4_paid_narration_over_clip')
          return NextResponse.json({
            error: `This narration is too long for one 15-second Kling 4.0 shot (${k4.palavras} words; this voice fits about ${k4.palavrasMax}). Remove about ${(k4.palavras ?? 0) - (k4.palavrasMax ?? 0)} words or choose 30 seconds. No video was submitted and your credits are back.`,
            qualityCheckFailed: true, reason: 'kling4_paid_narration_over_clip',
            generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
            words: k4.palavras, maxWords: k4.palavrasMax, predictedSpeechSeconds: k4.falaLentaSegundos,
          }, { status: 422 })
        }
        if (!silence.ok) {
          const refunded = await confirmCinematicRefund()
          const released = refunded && await releaseBirthClaim('plan_silence_inside_scenes')
          await writeServerEvent({ name: 'plan_silence_rejected', userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, family, total_silence: silence.total, worst_scene: silence.worstScene, worst_seconds: silence.worst, per_scene: silence.perScene, words_to_add: silence.wordsToAdd } })
          return NextResponse.json({
            error: `Scene ${silence.worstScene} would sit ${silence.worst.toFixed(1)} seconds with no narration (${silence.total.toFixed(1)} s of silence across the film). Kineo will not pad your story with dead air. Add about ${silence.wordsToAdd} more words, or choose a shorter length. No video scenes were submitted and your credits are back.`,
            qualityCheckFailed: true, reason: 'plan_silence_inside_scenes',
            generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
            silenceSeconds: silence.total, worstScene: silence.worstScene, worstSceneSilence: silence.worst, wordsToAdd: silence.wordsToAdd,
            sceneMax: SILENCE_SCENE_MAX_SECONDS, totalMax: silence.totalMax,
          }, { status: 422 })
        }
      }
      if (paidKling4) {
        // The approved plan and speech guards above are shared. Only the paid queue dispatch changes.
        const narration = verbatim ? parsedScript.narration : plan.scenes.map(s => s.type === 'dialogue' ? s.dialogueLine ?? s.voiceover ?? '' : s.voiceover ?? '').join(' ')
        const directedPaid = directNarratedShots(plan.scenes.map(s => s.prompt),
          plan.scenes.map(s => s.voiceover ?? ''), narration,
          manualShots || !!qualidadeHerdada || !!herancaPersonagem0612?.referencias.length || !!body.characterId || plan.scenes.some(s => s.type === 'dialogue' || !!s.dialogueLine))
        const paidScenes = plan.scenes.map((s, i) => ({ prompt: `${silenciarFalaNoPrompt(directedPaid[i])}${eraSuffix} Mouth closed, no speaking. ${plan.styleSheet ?? ''}`, seconds: s.seconds, approvedStillUrl: ancoraHerdadaDaCena(qualidadeHerdada, s.dialogueLine ?? s.voiceover ?? '', s.prompt, fichasDaQualidade(s.prompt, s.dialogueLine ?? s.voiceover ?? '')) }))
        if (cost === 0 && !await ensureKling4PromoBudgetToday(cinematicAdmin, { userId: user.id, jobId: generationId })) {
          await releaseBirthClaim('promo_current_day_budget_unavailable')
          return NextResponse.json({ error: 'The free Kling 4.0 budget is unavailable today. No film was submitted and no credits were charged.',
            reason: 'kling4_promo_daily_cap', charged: false }, { status: 409 })
        }
        // One keyframe maximum. Failed or unapproved images select text-to-video; no image retry can exceed the quote.
        providerSubmissionMayExist = true
        const firstStill = paidScenes[0].approvedStillUrl ?? await generateCinematicSceneStill({ scenePrompt: paidScenes[0].prompt, styleSuffix: plan.styleSheet ?? '', seed: generationSeed,
          pollWindowMs: 9_000, aspect: '9:16' })
        if (firstStill) {
          const critic = await julgarStillDoFilme({ indice: 0, url: firstStill, mostra: paidScenes[0].prompt, fala: plan.scenes[0].voiceover ?? '',
            referencia: referenciaDaCena(qualidadeHerdada ?? qualitySnapshot, fichasDaQualidade(paidScenes[0].prompt, plan.scenes[0].voiceover ?? '')), // KINEO-QUALIDADE-TODOS-MOTORES-2910
            prompt: paidScenes[0].prompt, seed: generationSeed }, { filme: novoFilmeDoCritico('log_only', { prazo: Date.now() + 8_000 }),
            gerarStill: async () => null, maxRegeracoesCena: 0, herdado: qualidadeHerdada?.approvedStills.find(s => s.url === firstStill), fichas: fichasDaQualidade(paidScenes[0].prompt, plan.scenes[0].voiceover ?? '') }) // KINEO-QUALIDADE-TODOS-MOTORES-2910
          stillDecisionReports.push(critic.relato) // KINEO-JUIZ-ESTADOS-3010
          paidScenes[0].approvedStillUrl = null // KINEO-QUALIDADE-TODOS-MOTORES-2910 — revoked if rejudged FAIL.
          if (stillFoiAprovado(critic.relato, firstStill)) { paidScenes[0].approvedStillUrl = firstStill; registrarStillAprovado(firstStill, paidScenes[0].prompt, plan.scenes[0].voiceover ?? '', fichasDaQualidade(paidScenes[0].prompt, plan.scenes[0].voiceover ?? '').map(f => f.nome)) } // KINEO-QUALIDADE-TODOS-MOTORES-2910
          await writeServerEvent({ name: STILL_CRITIC_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId,
            metadata: { generation_id: generationId, engine: 'kling4', path_kind: 'paid', ...critic.relato } })
        }
        // KINEO-QUALIDADE-TODOS-MOTORES-2910 — preserve matching approved source shots without new fal work.
        for (let i = 0; i < paidScenes.length; i++) {
          if (paidScenes[i].approvedStillUrl) registrarStillAprovado(paidScenes[i].approvedStillUrl!, paidScenes[i].prompt, plan.scenes[i].voiceover ?? '', fichasDaQualidade(paidScenes[i].prompt, plan.scenes[i].voiceover ?? '').map(f => f.nome))
        }
        const chunks = prepareKling4PaidFilm({ seconds: duration, narration, scenes: paidScenes.map((s, i) => ({ ...s, prompt: promptDaCenaKling4(s.prompt, styleAnchor, i) })) }) // KINEO-QUALIDADE-TODOS-MOTORES-2910 · KINEO-CENA-PEDIDO-3010 — sem a moldura que não é cena + eixo de câmera por cena
        const ids: (string | null)[] = chunks.map(() => null)
        const models = chunks.map(chunk => chunk.model)
        const submittedAt = new Date().toISOString()
        const kling4PaidPosted: boolean[] = chunks.map(() => false) // KINEO-K4-DESPACHO-0211 — which chunk really reached fal (dispatch ledger)
        let uncertain = false
        for (const chunk of chunks) {
          const identity = { userId: user.id, jobId: generationId, phase: 'kling4' as const, index: chunk.index }
          if (cost === 0 && !await ensureKling4PromoBudgetToday(cinematicAdmin, { userId: user.id, jobId: generationId })) {
            uncertain = true; break
          }
          const slot = await claimKling4PaidSlot(cinematicAdmin, identity)
          if (slot.code === 'existing') {
            if (slot.state === 'accepted' && slot.requestId && slot.model === chunk.model) { ids[chunk.index] = slot.requestId; continue }
            uncertain = slot.state !== 'rejected'; break
          }
          if (slot.code !== 'claimed') { uncertain = true; break }
          let state: 'accepted' | 'ambiguous' = 'ambiguous'
          try {
            const job = await submitKling4TrialVideo({ prompts: chunk.prompts, approvedStills: chunk.approvedStills }, {
              apiKey: process.env.FAL_KEY ?? '', onPost: () => { ctxDespacho().totalPosts++; kling4PaidPosted[chunk.index] = true },
            })
            ids[chunk.index] = job.requestId
            state = 'accepted'
            await recordKling4PaidUse(cinematicAdmin, { userId: user.id, jobId: generationId })
          } catch { uncertain = true }
          const saved = await finishKling4PaidSlot(cinematicAdmin, { ...identity, token: slot.token, state,
            requestId: ids[chunk.index], model: chunk.model })
          if (!saved || state !== 'accepted') { uncertain = true; break }
        }
        cinematicSubmissionUncertain = uncertain
        const marker = { version: 'kling4_paid_2810', promo: cost === 0, seconds: duration, engine_used: 'kling4', submitted_at: submittedAt,
          fallback_budget_reserved: true, chunk_scenes: chunks.map(chunk => ({ prompt: chunk.prompts.join(' '), duration: 15 })),
          fallback_prompts: kling4PaidFallbackPrompts({ seconds: duration, scenes: paidScenes }),
          cost_basis: 'reserved_upper_bound', cost_usd: kling4PaidBudget(duration).falMilliUsd / 1000,
          promo_reason: paidKling4Promo?.reason ?? 'disabled' }
        const response: Record<string, unknown> = {
          ...(generoPedido0112 ? { narration_gender: generoPedido0112 } : {}), // KINEO-FILTROS-2-3-0112 (c)
          mode: 'cinematic_ai', freeTrial: false, generationId, prompt, duration, requested_duration: requestedDuration, aspect: '9:16',
          language: narrationLanguage.language, quality: claimQuality, verbatim, speed: parsedScript.speed,
          ...(usaReguaDoKling4Pago({ paidKling4, seconds: duration }) ? { host_voice: hostVoiceDoKling4Pago(vozPinadaDoKling4Pago({ fala: narration, language: hollywoodLanguage, vertical: hollywoodVertical })) } : {}), // KINEO-K4-PAGO-SILENCIO-0211d — a voz que a régua julgou, pinada para o compose (sem re-escolha)
          fal_request_ids: ids, fal_models: models, fal_model: models[0],
          scenes: chunks.map(chunk => chunk.prompts.join(' ')), scene_captions: chunks.map(chunk => chunk.narration),
          voiceover_script: narration, scene_narrations: chunks.map(chunk => chunk.narration), scene_seconds: chunks.map(() => 15),
          scene_engines: chunks.map(() => 'cinematic'), scene_dialogues: chunks.map(() => null),
          scene_prompts: chunks.map(chunk => chunk.prompts.join(' ')), scene_anchor_urls: chunks.map(chunk => chunk.approvedStills[0] ?? null),
          scene_fal_inputs: chunks.map(chunk => chunk.input), kling4_paid: marker,
          engine_used: 'kling4', engine_label: 'Kling 4.0', credits_charged: cost,
          ...(!paidKling4Promo?.isFree && ['daily_cap', 'daily_limit'].includes(paidKling4Promo?.reason ?? '') ? {
            kling4_promo_notice: 'The free daily Kling 4.0 allowance is used up. This film uses the regular credit price.',
          } : {}),
        }
        { const c = ctxDespacho(); c.engine = models[0]; c.planned = chunks.length; c.quality = claimQuality }
        { // KINEO-K4-DESPACHO-0211 — the paid queue POST is a real dispatch: record it, or cinematic_dispatch_result reads
          // "attempted 0 / not_attempted 1 / invariant_ok false / claim_action unknown" for a clip fal ACCEPTED (02/11, 4 films).
          const c = ctxDespacho()
          c.outcomes = chunks.map((chunk, i) => ids[i] ? acceptedScene(i, chunk.model)
            : kling4PaidPosted[i] ? failedScene({ scene_index: i, model: chunk.model, status: null, ambiguous: true }) : notAttemptedScene(i, chunk.model))
          c.attempts = chunks.map((chunk, i) => kling4PaidPosted[i] ? [{ model: chunk.model, status: ids[i] ? 200 : null, ambiguous: !ids[i], accepted: !!ids[i] }] : [])
          c.submittedPrompts = chunks.map((chunk, i) => kling4PaidPosted[i] ? chunk.prompts.join(' ').slice(0, 240) : '')
          chunks.forEach((chunk, i) => { if (kling4PaidPosted[i]) anotarCena(c.planoDasCenas, { i, engine: chunk.model, hint: null, prompt: chunk.prompts.join(' | ') }) }) // KINEO-PISTA-COM-FALA-1211 — o pago vai em blocos de planos: um registro por POST
          c.claimAction = 'published'
        }
        return publishCinematicResponse(response, ids, models)
      }

      // ═══ KINEO-VOZ-NA-BOCA-2026-09-11 — LIGADO POR PADRÃO ═══════════════════
      // Ordem do fundador (11/09): "a gente vai colocar a voz na boca do avatar".
      // Toda cena de diálogo com retrato-âncora sai com a NOSSA voz (TTS, gênero
      // pela ficha) sincronizada nos lábios pelo Kling AI Avatar v2 — a mesma voz
      // que narra o resto do filme. O motor deixa de inventar voz por cena (Kling
      // 3) e a cena deixa de sair muda (Omni/H3). KINEO_HOLLYWOOD_HOST_TTS=off é
      // o interruptor de emergência; qualquer outro valor (inclusive ausente) = ligado.
      // KINEO-S25-FALA-SEM-VOZ-2026-09-14 — o interruptor é lido ANTES das âncoras
      // porque o S25 precisa dele para decidir se pode gastar (abaixo).
      const hostTtsEnabled = process.env.KINEO_HOLLYWOOD_HOST_TTS !== 'off'
      // ═══ KINEO-S25-FALA-SEM-VOZ-2026-09-14 (Board, MOTORES-ESPECIFICOS-R2) ═══
      // O Seedance 2.5 vai ao fal com generate_audio:false (contrato C1). Nesta
      // família uma cena de diálogo SÓ tem voz pelo caminho HOST (TTS na voz
      // pinada + Avatar lip-sync); o fallback nativo entrega um clipe MUDO que o
      // compose recusa (cinematic_dialogue_unverified) DEPOIS de a fal ter cobrado.
      // A primeira tentativa (cb5f746b) forçava faceless em todo pedido S25 — e
      // apagava o caminho saudável do host, trocando em silêncio um apresentador
      // pedido por narração sem rosto. Agora o pedido fica INTACTO: se o host não
      // pode rodar, a incompatibilidade é conhecida antes do POST de cena — a rota
      // para aqui, com o motivo, e devolve pelo padrão dos outros portões do plano
      // (confirmCinematicRefund + releaseBirthClaim). Estorno só é afirmado ao
      // cliente quando confirmado; o custo de âncora já gasto é nosso, como no piso
      // de 90 %. Cena de apoio/documentário do S25 não passa por aqui.
      const s25DialogueScenes = family === 's25' ? plan.scenes.filter((s) => s.type === 'dialogue').length : 0
      // KINEO-S25-FALA-SEM-VOZ-R5-2026-09-14 (Board, MOTORES-ESPECIFICOS-R4 §2) —
      // o mesmo portão serve à terceira porta, DEPOIS de cenas já aceitas: a
      // parte `partial` traz o que já foi ao fornecedor (IDs aceitos, POSTs,
      // tentativa real do host por cena retida). Sem ela = portas 1/2 (0 POST).
      type S25PartialOutcome = {
        heldScenes: number[]
        hostAttempts: Array<{ scene_index: number; host_model: string | null; host_post: boolean | 'unknown'; host_status: number | null }>
        acceptedScenes: Array<{ scene_index: number; request_id: string; model: string | null }>
        scenePosts: number
        stoppedAfterScene: number
      }
      const rejectS25DialogueWithoutHost = async (motivo: string, anchorsGenerated: boolean, partial?: S25PartialOutcome): Promise<NextResponse> => {
        const refunded = await confirmCinematicRefund()
        const released = refunded && await releaseBirthClaim('s25_dialogue_without_host')
        // O desfecho financeiro vai ao contexto: o finalizador único grava
        // claim_action/refund_confirmed em vez de 'unknown' (contabilidade real).
        { const c = ctxDespacho(); c.claimAction = released ? 'released' : 'release_failed'; c.refundConfirmed = refunded; c.planned = plan.scenes.length }
        const scenePosts = partial?.scenePosts ?? 0
        const accepted = partial?.acceptedScenes ?? []
        console.warn(`[cinematic] s25 dialogue without host path (${motivo}): ${s25DialogueScenes} dialogue scene(s), ${scenePosts} scene POST(s), ${accepted.length} accepted scene(s) set aside, held=[${(partial?.heldScenes ?? []).join(',')}], anchors=${anchorsGenerated ? 'spent' : 'not_generated'}, refunded=${refunded}, released=${released}`)
        await writeServerEvent({ name: 's25_dialogue_without_host', userId: user.id, path: '/api/generate-video-cinematic', metadata: {
          generation_id: generationId, family, motivo, dialogue_scenes: s25DialogueScenes, planned_scenes: plan.scenes.length, visual_mode_requested: formatoVisual.modo,
          anchors_generated: anchorsGenerated, scene_posts: scenePosts, refunded, claim_released: released,
          // §1/§2 — o que já existia quando a impossibilidade ficou conhecida: a
          // tentativa REAL do host (POST comprovado / antes do POST / desconhecido),
          // as cenas aceitas (custo nosso, IDs preservados) e o fallback nativo
          // das retidas, que teve ZERO POST por decisão nossa.
          held_scenes: partial?.heldScenes ?? [], host_attempts: partial?.hostAttempts ?? [],
          accepted_scenes: accepted.length, accepted_request_ids: accepted.map((a) => a.request_id),
          native_posts_for_held: 0, stopped_after_scene: partial?.stoppedAfterScene ?? 0,
        } })
        const submittedPart = accepted.length > 0
          ? `${accepted.length} scene${accepted.length === 1 ? '' : 's'} had already started and ${accepted.length === 1 ? 'was' : 'were'} set aside`
          : 'No video scene was started'
        return NextResponse.json({
          error: `Seedance 2.5 cannot voice an on-camera presenter for this film (${motivo}). ${submittedPart}${released ? ' and your credits are back' : ''}. Choose Kling 3, MiniMax H3 or MiniMax H3 Max for a presenter, or ask for a narrated film without a presenter on Seedance 2.5.`, // KINEO-H3MAX-2026-10-13 (o Omni saiu da oferta em 12/10 — pendência do KINEO-SELO-OMNI-2026-10-13)
          qualityCheckFailed: true, reason: 's25_dialogue_without_host', motivo,
          generationId, refunded, refundConfirmed: refunded, claimReleased: released, retryable: false,
          dialogueScenes: s25DialogueScenes, visualMode: formatoVisual.modo,
          heldScenes: partial?.heldScenes ?? [], acceptedScenes: accepted, scenePosts,
        }, { status: 422 })
      }
      if (s25DialogueScenes > 0 && !hostTtsEnabled) {
        return rejectS25DialogueWithoutHost('presenter voice path is switched off', false)
      }
      let anchors: HollywoodAnchors | null = null
      try {
        // Anchor generation is itself paid Fal work. From this point onward an
        // unexpected exception must keep the deterministic claim pending; it
        // must never release and let a new generationId repeat provider spend.
        providerSubmissionMayExist = true
        anchors = qualidadeHerdada ? (qualidadeHerdada.portraitUrl && qualidadeHerdada.environmentUrl
          ? { portraitUrl: qualidadeHerdada.portraitUrl, environmentUrl: qualidadeHerdada.environmentUrl } : null) : await generateHollywoodAnchors({ // KINEO-QUALIDADE-TODOS-MOTORES-2910
          characterSheet: plan.characterSheet,
          environmentSheet: plan.environmentSheet,
          // KINEO-S25-NOTA95-2026-10-06 — no S25 a âncora de ambiente nasce com a época do filme ("London, 1952: period clothing…"); antes era a
          // environmentSheet do GPT sem trava nenhuma. Só acrescenta (sobrescreve a chave no S25); as outras famílias: byte a byte. [KINEO-S25-NOTA95-2026-10-06]
          ...(family === 's25' ? { environmentSheet: ambienteComEpoca(plan.environmentSheet, epocaDoFilmeS25(`${prompt} ${plan.scenes.map((s) => s.voiceover ?? '').join(' ')}`, hollywoodLanguage)) } : {}), // KINEO-S25-NOTA95-2026-10-06
          styleSheet: plan.styleSheet,
        })
      } catch (e) {
        if (e instanceof FalQueueSubmitError && e.ambiguous) throw e
        console.error('[cinematic] hollywood anchors threw (falling back to t2v):', e instanceof Error ? e.message : String(e))
        anchors = null
      }
      // KINEO-ELENCO-TRAVA-0311 — (a) na estrada hollywood (Kling 3, H3, Omni, S25) o retrato do personagem é a referência de toda cena de fala: âncora que falhou (FAILED/sem URL,
      // KINEO-ELENCO-TRAVA-0311 — nunca o envio ambíguo, que continua subindo) ganha UMA 2ª tentativa antes de o filme inteiro ir em texto. Falhou de novo: t2v com a ficha do plano em cada prompt (texto_ficha).
      if (!anchors && !qualidadeHerdada) { try { anchors = await generateHollywoodAnchors({ characterSheet: plan.characterSheet, environmentSheet: family === 's25' ? ambienteComEpoca(plan.environmentSheet, epocaDoFilmeS25(`${prompt} ${plan.scenes.map((s) => s.voiceover ?? '').join(' ')}`, hollywoodLanguage)) : plan.environmentSheet, styleSheet: plan.styleSheet }) } catch (e) { if (e instanceof FalQueueSubmitError && e.ambiguous) throw e; anchors = null }; console.log(`[cinematic] KINEO-ELENCO-TRAVA: âncoras hollywood na 2ª tentativa — still_fallback=${anchors ? 'retry_ok' : 'texto_ficha'}`) } // KINEO-ELENCO-TRAVA-0311
      if (!anchors) console.warn('[cinematic] hollywood 3.0 anchors unavailable — using v2.4 t2v path')

      // KINEO-CHARACTER-LOCK-2026-07-10 — a saved character OVERRIDES the
      // generated portrait anchor: dialogue scenes are seeded with the user's
      // character image, so the presenter is the SAME person in every video.
      // Server-side ownership lookup (id → url); the client never injects raw
      // URLs. Fail-open: an invalid id just falls back to the generated portrait.
      const characterIdRaw = (body.characterId ?? '').toString().trim()
      if (characterIdRaw) {
        try {
          const { getCharacterImageUrl } = await import('@/lib/characters')
          const charUrl = await getCharacterImageUrl(user.id, characterIdRaw)
          if (charUrl) {
            if (anchors) {
              anchors = { ...anchors, portraitUrl: charUrl }
            } else {
              // No generated anchors (flux hiccup) — still lock the character
              // for dialogue scenes; support scenes use the same image as a
              // world reference rather than dropping the lock entirely.
              anchors = { portraitUrl: charUrl, environmentUrl: charUrl }
            }
            console.log(`[cinematic] hollywood character-lock active char=${characterIdRaw.slice(0, 8)}`)
          } else {
            console.warn('[cinematic] character-lock id not found/owned — using generated portrait')
          }
        } catch (e) {
          console.warn('[cinematic] character-lock lookup failed (fail-open):', e instanceof Error ? e.message : String(e))
        }
      }

      // KINEO-HOLLYWOOD-HOST-2026-07-13 (item 2, prepared hook) — the user's
      // OWN clips for demo scenes. Same authorization contract as
      // generate-video-fast (KINEO-USER-FOOTAGE): only URLs inside THIS
      // user's folder of our public user-footage bucket are accepted, so
      // upload gating stays the real authorization. NOT spliced into the
      // render yet: hollywood clip URLs travel client-side exclusively via
      // the fal poll (cinematic-clip-status), so a pre-existing URL has no
      // lane to compose today. When compose grows a per-scene clip-override
      // param, demo scenes should consume `demoUserFootage` in order instead
      // of generating. Until then we log availability and generate demo
      // b-roll (fail-open, zero behavior change).
      const footagePrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/user-footage/${user.id}/`
      const demoUserFootage = planScenes
        .map((s) => (typeof s.userFootageUrl === 'string' && s.userFootageUrl.startsWith(footagePrefix) ? s.userFootageUrl : null))
        .filter((u): u is string => !!u)
      const demoSceneCount = plan.scenes.filter((s) => s.isDemo === true).length
      if (demoSceneCount > 0) {
        console.log(
          `[cinematic] hollywood demo beat: ${demoSceneCount} demo scene(s) planned${demoUserFootage.length > 0 ? ` — ${demoUserFootage.length} user clip(s) available (inline splicing pending compose hook; generating demo b-roll)` : ''}`,
        )
      }

      // KINEO-HOLLYWOOD-HOST-2026-07-13 (item 1) — narration metadata hoisted
      // ABOVE the submit loop: hVoiceoverScript is the exact voiceover_script
      // string compose receives back from the client, and BOTH routes resolve
      // the narrator persona from it (lib/hollywood/hostVoice) — that's what
      // guarantees the host lines and the b-roll narration share ONE voice.
      // One speech source across Kling/H3/Omni: native dialogue or pinned
      // narration. Compose verifies dialogue; it never covers missing speech
      // with an external narrator. Provider audio capabilities are not a guarantee.
      const hNarrations = sceneNarrationsForPlan(plan.scenes)
      const hVoiceoverScript =
        hNarrations.filter(Boolean).join(' ') ||
        plan.scenes.map((s) => s.dialogueLine ?? '').filter(Boolean).join(' ') ||
        prompt

      // One voice for the whole video. Only meaningful on the anchored path
      // (the presenter engine needs the portrait anchor); resolution is pure
      // and can only fail on truly broken input — fail-open to null → every
      // dialogue scene takes the v3.0 O3 native-audio path unchanged.
      let hostVoice: HollywoodVoice | null = null
      if (anchors) {
        try {
          // KINEO-VOZ-NA-BOCA-2026-09-11 — a ficha do personagem decide o gênero da voz.
          hostVoice = resolveHollywoodVoice(hVoiceoverScript, hollywoodLanguage, hollywoodVertical, plan.characterSheet)
          console.log(
            `[cinematic] hollywood host voice pinned: persona=${hostVoice.personaId} voice=${hostVoice.voice} speed=${hostVoice.defaultSpeed}`,
          )
        } catch (e) {
          console.warn('[cinematic] hollywood host voice resolution failed (falling back to O3 native audio):', e instanceof Error ? e.message : String(e))
          hostVoice = null
        }
      }
      // KINEO-S25-FALA-SEM-VOZ-2026-09-14 — segunda porta: com o interruptor
      // ligado, o host ainda depende das âncoras (retrato) e da voz pinada. Sem
      // uma delas a cena de diálogo do S25 só teria o POST nativo mudo. Para
      // aqui, antes do primeiro POST de cena (âncoras já gastas: custo nosso).
      if (s25DialogueScenes > 0 && (!anchors || !hostVoice)) {
        return rejectS25DialogueWithoutHost(!anchors ? 'the portrait anchor could not be generated' : 'no presenter voice could be pinned', Boolean(anchors))
      }
      const hostPerformancePrompt = buildHostPerformancePrompt(plan.characterSheet, plan.styleSheet)
      // KINEO-VOZ-NA-BOCA-2026-09-11 — `hostTtsEnabled` (ligado por padrão) é
      // declarado acima das âncoras; a explicação vive lá.
      // Verbatim scripts may carry an explicit `speed:` directive — apply it
      // to the host lines exactly like compose applies it to the narration
      // (persona pace × user speed, clamped inside synthesizeHostSpeech).
      const hostUserSpeed = typeof parsedScript.speed === 'number' && parsedScript.speed > 0 ? parsedScript.speed : 1.0

      // Submit each scene to ITS engine — same stagger/retry as the classic
      // path, but the model is per scene (no single-model fallback here: a
      // partially-failed submit still composes from the scenes that made it).
      // KINEO-HOLLYWOOD-30-2026-07-10 — with anchors, EVERY scene goes to
      // Kling O3 Pro image-to-video: dialogue seeded with the PORTRAIT (same
      // face every scene), support/cinematic with the ENVIRONMENT still (same
      // world every cut). Concurrency note: the shared fal-ai/kling-video-v3
      // alias allows 1 in-flight request per user — the existing SEQUENTIAL
      // submit with stagger already respects that; do NOT parallelize.
      // KINEO-HOLLYWOOD-HOST-2026-07-13 — anchored DIALOGUE scenes try the
      // HOST path first: TTS the line with the pinned voice → upload mp3 →
      // Kling AI Avatar v2 (portrait + audio + performance prompt). The clip's
      // real length follows the AUDIO, so the scene's timeline seconds are
      // overwritten with the measured TTS duration (compose/builder honor the
      // exact value for 'host' scenes — no 5|10 snap, no leftover silence, no
      // cut speech). ANY failure (TTS, measure, upload, submit) logs the
      // reason and falls back to the O3 i2v native-audio submit for THAT
      // scene only. `hEngines` is the per-scene RENDER engine sent to compose
      // ('host' | 'dialogue' | 'cinematic' | 'support').
      const hRequestIds: (string | null)[] = []
      // KINEO-VIGIA-LEDGER-2026-09-11 — disposição REAL de cada cena, paralela a
      // hRequestIds. O caminho hollywood nunca alimentava ctx.outcomes: 5 de 5
      // cinematic_dispatch_result da família em 7 dias (inclusive filmes de 150cr
      // ENTREGUES) saíam attempted=0 / not_attempted=N / invariant_ok=false /
      // claim_action=unknown — o placar dizia 'nada foi ao fornecedor'.
      const hDispositions: Array<'accepted' | 'explicit_reject' | 'ambiguous'> = []
      // KINEO-MOTIVO-REAL — recusa explícita classificada por cena (índice = cena), lida do contexto após cada `null`.
      const hRecusas: Array<{ status: number | null; reason_class: ReasonClass } | null> = []
      // KINEO-S25-FALA-SEM-VOZ-2026-09-14 — cenas retidas por decisão NOSSA (nunca
      // chegaram ao fal): índice do plano → no ledger viram local_policy_gate com
      // zero tentativas, e não somam em totalPosts.
      const hHeldByPolicy = new Set<number>()
      // KINEO-S25-FALA-SEM-VOZ-R5-2026-09-14 (Board, MOTORES-ESPECIFICOS-R4 §1) —
      // a tentativa REAL do host numa cena retida não pode sumir do ledger. Por
      // cena retida: modelo do host, status devolvido e se o POST ocorreu —
      // true = rejeição explícita COM status (o adaptador só a lança depois do
      // fetch); false = falhou ANTES do POST (TTS, upload, ou chave ausente:
      // AvatarSubmitError com status null nasce antes do fetch); 'unknown' =
      // erro fora do contrato do adaptador na etapa de submit — não dá para
      // provar, e o ledger declara isso em vez de afirmar zero.
      type HostAttempt = { model: string; status: number | null; posted: boolean | 'unknown'; message: string }
      const hHostAttempts = new Map<number, HostAttempt>()
      const hModels: string[] = []
      const hEngines: string[] = []
      // KINEO-KLING3-AUDIT-2026-08-20 — scene_prompts devolvia o prompt CRU
      // (plan + eraSuffix), mas o submit real acrescenta uprightPrefix +
      // mouthSuffix + spectacleSuffix. O retry e o salvage re-submetiam com o
      // prompt cru: cena re-tentada perdia o "mouth closed" (a dublagem de
      // terror que o fundador viu DUAS vezes), o DNA de nitidez e o horizonte
      // em pé. Agora guardamos o prompt EXATO que foi pro fal, cena a cena.
      const hSubmittedPrompts: string[] = []
      const hSceneFalInputs: Array<Record<string, unknown> | null> = plan.scenes.map(() => null) // KINEO-CENA-RETRY-3010
      // KINEO-ANCORA-REAL-NO-CLAIM-2026-09-15 — a image_url que REALMENTE foi ao fal, cena a cena (still FLUX incluído).
      const hSceneAnchors: (string | null)[] = []
      // KINEO-OMNI-ANCORA-2026-09-28 — teto de tempo das 2ªs chances de still no filme inteiro (o laço é serial e a rota
      // tem 300 s): com o FLUX lento em todas as cenas, 11 cenas × 15 s estourariam; 45 s cobrem 3 cenas no pior caso.
      const OMNI_STILL_RETRY_BUDGET_MS = 45_000
      let omniStillRetryMs = 0
      // ═══ KINEO-JUIZ-STILL-2026-10-06 [TRAVA 8.2 — vai do fundador 06/10 'vai juiz'] — o juiz da FOTO-BASE antes de animar ═══
      // Só nas famílias de JUIZ_STILL_FAMILIAS (hoje: s25). Logo depois de cada still FLUX (e da foto de ambiente, no 1º uso) e [KINEO-JUIZ-STILL-2026-10-06]
      // ANTES do POST do vídeo: gpt-4o-mini vê a foto + época/lugar + o que a cena deve mostrar + a cena anterior (foto e texto) e [KINEO-JUIZ-STILL-2026-10-06]
      // responde OK ou REJECT com motivo (anacronismo, encara a câmera, texto legível, igual à anterior). REJECT = UMA foto nova [KINEO-JUIZ-STILL-2026-10-06]
      // (semente nova, instrução positiva sem o substantivo proibido); 2º REJECT = segue a melhor e registra. Nunca impede a [KINEO-JUIZ-STILL-2026-10-06]
      // entrega: 6 s por chamada, 20 s por cena, 45 s por filme (como as 2ªs chances do Omni acima), falha aberta, disjuntor. [KINEO-JUIZ-STILL-2026-10-06]
      // Evento juiz_still por foto e juiz_still_resumo por filme (depois do laço) — é o que a aba /admin/coerencia mostra. [KINEO-JUIZ-STILL-2026-10-06]
      const juizStillFilme = juizStillLigado(family) ? novoFilmeDoJuiz() : null // KINEO-JUIZ-STILL-2026-10-06
      const juizStillCena = juizStillFilme // KINEO-JUIZ-STILL-2026-10-06
        ? async (a: { idx: number; url: string; origem: 'still' | 'ambiente'; cenas: ReadonlyArray<{ nucleo: string; epoca: string; plano: string } | null> | null }): Promise<string> => { // KINEO-JUIZ-STILL-2026-10-06
          try { // KINEO-JUIZ-STILL-2026-10-06
            const cenaJ = plan.scenes[a.idx] // KINEO-JUIZ-STILL-2026-10-06
            const s25J = a.cenas?.[a.idx] ?? null // KINEO-JUIZ-STILL-2026-10-06
            const antes = anterioresDoJuiz(a.idx, hSceneAnchors, plan.scenes.map((s, k) => a.cenas?.[k]?.nucleo ?? s.prompt), plan.scenes.map((_, k) => a.cenas?.[k]?.plano ?? null)) // KINEO-JUIZ-STILL-2026-10-06
            // A foto de ambiente nasceu da environmentSheet + época, VAZIA (anchors.ts): refeita, continua sendo o lugar vazio — nunca a ação da [KINEO-JUIZ-STILL-2026-10-06]
            // cena (que pode ter gente: no S25 still com rosto vai em t2v, hipótese do 422). O still da cena refaz a partir do próprio prompt. [KINEO-JUIZ-STILL-2026-10-06]
            const ambienteJ = a.origem === 'ambiente' ? (plan.environmentSheet ?? '').replace(/[.\s]+$/, '').trim() : '' // KINEO-JUIZ-STILL-2026-10-06
            const julgado = await julgarFotoBase({ // KINEO-JUIZ-STILL-2026-10-06
              indice: a.idx, url: a.url, origem: a.origem, fala: cenaJ.voiceover ?? '', epoca: s25J?.epoca ?? '', // KINEO-JUIZ-STILL-2026-10-06
              prompt: ambienteJ ? `${ambienteComEpoca(ambienteJ, s25J?.epoca ?? '')}. An empty, quiet establishing view of the place.` : cenaJ.prompt, // KINEO-JUIZ-STILL-2026-10-06
              nucleo: ambienteJ || (s25J?.nucleo ?? null), // KINEO-JUIZ-STILL-2026-10-06
              plano: s25J?.plano ?? null, fotoAnterior: antes.fotoAnterior, descricoesAnteriores: antes.descricoesAnteriores, seed: generationSeed, // KINEO-JUIZ-STILL-2026-10-06
            }, { // KINEO-JUIZ-STILL-2026-10-06
              filme: juizStillFilme, // KINEO-JUIZ-STILL-2026-10-06
              gerarStill: (scenePrompt, seed, pollWindowMs) => generateCinematicSceneStill({ scenePrompt, styleSuffix: plan.styleSheet ?? '', seed, pollWindowMs }), // KINEO-JUIZ-STILL-2026-10-06
            }) // KINEO-JUIZ-STILL-2026-10-06
            const rj = julgado.relato // KINEO-JUIZ-STILL-2026-10-06
            console.log(`[juiz-still] cena ${a.idx + 1} (${a.origem}): ${rj.veredito}${rj.criterio !== 'nenhum' ? ` ${rj.criterio}` : ''}${rj.motivo ? ` — ${rj.motivo}` : ''}${rj.regerou ? ` → foto nova ${rj.regeracao_ok ? (rj.veredito_regerada ?? 'sem 2º julgamento') : 'falhou'}, segue a ${rj.escolhida}` : ''} · US$ ${rj.custo_usd.toFixed(4)} · ${rj.ms} ms`) // KINEO-JUIZ-STILL-2026-10-06
            await writeServerEvent({ name: JUIZ_STILL_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, family, ...rj } }) // KINEO-JUIZ-STILL-2026-10-06
            return julgado.url // KINEO-JUIZ-STILL-2026-10-06
          } catch (e) { // KINEO-JUIZ-STILL-2026-10-06
            console.warn('[juiz-still] falhou — a foto de antes segue para o vídeo:', e instanceof Error ? e.message : String(e)) // KINEO-JUIZ-STILL-2026-10-06
            return a.url // KINEO-JUIZ-STILL-2026-10-06
          } // KINEO-JUIZ-STILL-2026-10-06
        } // KINEO-JUIZ-STILL-2026-10-06
        : null // KINEO-JUIZ-STILL-2026-10-06
      // ═══ KINEO-JUIZ-STILL-1410 [TRAVA 8.2 — vai do fundador 14/10 "tudo sim", melhoria nº 8] — o crítico do still no hollywood ═══
      // O mesmo crítico do caminho clássico (lib/cinematic/criticoStill) no still FLUX por cena do Kling 3 / H3 / H3 Max / Omni — NUNCA // KINEO-JUIZ-STILL-1410
      // no s25, que já tem o juiz da foto-base acima. O laço é serial: em log_only (PADRÃO) o crítico corre ao lado das cenas // KINEO-JUIZ-STILL-1410
      // seguintes e a foto original segue sempre (o laço não espera); em enforce a cena espera o veredito (6 s por chamada, 20 s // KINEO-JUIZ-STILL-1410
      // por cena, 45 s por filme) e um FAIL refaz o still UMA vez. off = nada roda. // KINEO-JUIZ-STILL-1410
      const criticoHModo = modoDoCriticoDoStill() // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-JUIZ-STILL-1410
      const criticoHFilme = criticoHModo === 'off' ? null : novoFilmeDoCritico(criticoHModo, { orcamentoMs: STILL_CRITIC_ORCAMENTO_SERIAL_MS }) // KINEO-JUIZ-STILL-1410
      const criticoHTarefas: Promise<string>[] = [] // KINEO-JUIZ-STILL-1410
      const criticoHEventos: Promise<boolean>[] = [] // KINEO-JUIZ-STILL-1410
      const criticoHCena = criticoHFilme // KINEO-JUIZ-STILL-1410
        ? async (idx: number, url: string, hsC: { prompt: string; voiceover?: string | null }, existingAnchor = false): Promise<string> => { // KINEO-JUIZ-STILL-1410 // KINEO-QUALIDADE-TODOS-MOTORES-2910
          const tarefa = julgarStillDoFilme({ indice: idx, url, mostra: hsC.prompt, fala: hsC.voiceover ?? '', prompt: hsC.prompt, seed: generationSeed, referencia: referenciaDaCena(qualidadeHerdada ?? qualitySnapshot, fichasDaQualidade(hsC.prompt, hsC.voiceover ?? '')) }, { // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-JUIZ-STILL-1410
            filme: criticoHFilme, herdado: qualidadeHerdada?.approvedStills.find(s => s.url === url), ...(!criticoNaFamiliaHollywood(family) || existingAnchor ? { maxRegeracoesCena: 0 } : {}), fichas: fichasDaQualidade(hsC.prompt, hsC.voiceover ?? ''), // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-JUIZ-STILL-1410
            gerarStill: (scenePrompt, seed, pollWindowMs) => generateCinematicSceneStill({ scenePrompt, styleSuffix: plan.styleSheet ?? '', seed, pollWindowMs }), // KINEO-JUIZ-STILL-1410
          }).then((julgado) => { // KINEO-JUIZ-STILL-1410
            if (stillFoiAprovado(julgado.relato, julgado.url)) registrarStillAprovado(julgado.url, hsC.prompt, hsC.voiceover ?? '', fichasDaQualidade(hsC.prompt, hsC.voiceover ?? '').map(f => f.nome)) // KINEO-QUALIDADE-TODOS-MOTORES-2910
            if (qualitySnapshot && stillFoiAprovado(julgado.relato, julgado.url)) { // KINEO-QUALIDADE-TODOS-MOTORES-2910
              if (julgado.url === anchors?.portraitUrl) qualitySnapshot.portraitUrl = julgado.url
              if (julgado.url === anchors?.environmentUrl) qualitySnapshot.environmentUrl = julgado.url
            }
            stillDecisionReports.push(julgado.relato) // KINEO-JUIZ-ESTADOS-3010
            const rh: RelatoCriticoStill = julgado.relato // KINEO-JUIZ-STILL-1410
            console.log(`[still-critic] cena ${rh.cena} (${family}, ${rh.modo}): ${rh.veredito}${rh.problemas.length ? ` ${rh.problemas.join('+')}` : ''}${rh.motivo ? ` — ${rh.motivo}` : ''}${rh.regerou ? ` → foto nova ${rh.regeracao_ok ? (rh.veredito_regerada ?? 'sem 2º julgamento') : 'falhou'}, segue a ${rh.escolhida}` : ''} · US$ ${rh.custo_usd.toFixed(4)} · ${rh.ms} ms`) // KINEO-JUIZ-STILL-1410
            criticoHEventos.push(writeServerEvent({ name: STILL_CRITIC_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, engine: family, path_kind: 'hollywood', ...rh } })) // KINEO-JUIZ-STILL-1410
            return julgado.url // KINEO-JUIZ-STILL-1410
          }, () => url) // KINEO-JUIZ-STILL-1410
          if (criticoHFilme.modo !== 'enforce') { criticoHTarefas.push(tarefa); return url } // KINEO-JUIZ-STILL-1410 — log_only: o laço não espera
          return tarefa // KINEO-JUIZ-STILL-1410 — enforce: a cena espera o veredito (com tetos)
        } // KINEO-JUIZ-STILL-1410
        : null // KINEO-JUIZ-STILL-1410
      // Veredito do Contrato Cena Verdadeira, cena a cena. Vai para o claim
      // junto com o resto — sem isso o gate corrige no escuro e ninguem
      // consegue auditar depois se ele acertou ou estragou.
      // v4 (3ª revisão do Board): conversão de pessoa e identidade declaradas por cena, junto da cobertura.
      const fidelidadeRelato: Array<{ cena: number; cobertura: string; motivo: string; conversao: string | null; identidade: string | null }> = []
      const contratoRelato: Array<{
        cena: number; antes: string; depois: string; cobertura: string
        acoes: string[]; motivo: string
        negados?: string[] // KINEO-CENA-NEGACAO-1510
      }> = []
      // ═══ KINEO-KLING3-IMAGENS-2026-09-17 — o supervisor fala×imagem (lib/cinematic/speechImageAlign.ts) também
      // no caminho hollywood: cada cena não-diálogo (fala + plano) volta KEEP ou REWRITE antes de qualquer still ou
      // POST pago. Só o plano visual muda; a narração e os diálogos ficam. Falha aberta.
      try {
        const idxs = plan.scenes.map((_, i) => i).filter((i) => plan.scenes[i].type !== 'dialogue' && (plan.scenes[i].voiceover ?? '').trim().length > 0 && (plan.scenes[i].prompt ?? '').trim().length > 0)
        if (idxs.length > 0) {
          const alinhado = alinhamentoSemRecusa2011(await alignShotsToSpeech({ topic: prompt, scenes: idxs.map((i) => ({ voiceover: plan.scenes[i].voiceover ?? '', shot: plan.scenes[i].prompt })), ...(typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511 ? { pistaDeClima: true } : {}) /* KINEO-PLANO-SEM-LUGAR-2511 (A) */ }))
          if (alinhado) {
            const historiaH = await contextoDoFiltro(`${prompt} ${plan.scenes.map((sc) => sc.voiceover ?? '').join(' ')}`) // KINEO-META95-ASSUNTO-1910 — + o assunto traduzido (era a string direta)
            for (const c of alinhado.rewritten) plan.scenes[idxs[c.index]].prompt = historiaH === null ? c.shot : scrubInventedSetting(c.shot, historiaH).text // KINEO-META95-ASSUNTO-1910 — null = sem scrub (era scrubInventedSetting direto)
            await writeServerEvent({ name: SPEECH_IMAGE_ALIGN_EVENT, userId: user.id, path: '/api/generate-video-cinematic', metadata: { version: SPEECH_IMAGE_ALIGN_VERSION, engine: family, ...alinhado.relato, states: alinhado.states, dry_run: body.dry_run === true } }) // KINEO-LIVRO-DE-ESTADO
            if (alinhado.rewritten.length) console.log(`[fala-x-imagem] hollywood/${family}: ${alinhado.rewritten.length}/${idxs.length} cena(s) reescritas em ${alinhado.relato.ms} ms`)
          }
        }
      } catch (e) {
        console.warn('[fala-x-imagem] hollywood falhou, planos originais seguem:', e instanceof Error ? e.message : String(e))
      }
      // KINEO-SUJEITO-TODOS-0311 — o mesmo sujeito obrigatório na estrada hollywood (Kling 3, H3, H3 Max, Omni, S25): só nas cenas de narração (diálogo fica intocado).
      if (!desenhoInfantil.ativo) {
        const idxSujeito = plan.scenes.map((_, i) => i).filter((i) => plan.scenes[i].type !== 'dialogue' && (plan.scenes[i].prompt ?? '').trim().length > 0) // KINEO-SUJEITO-TODOS-0311
        const falasSujeitoH = idxSujeito.map((i) => plan.scenes[i].voiceover ?? '')
        const pedidoSujeitoH = pedidoOriginalDoSujeito({ prompt: intake.text, ideiaSolta: ehIdeiaSolta({ prompt: intake.text, scriptMode: body.script_mode }) && !isSeriesContinuationPrompt(intake.text), scriptMode: body.script_mode, originalIdea: body.original_idea, falas: falasSujeitoH }) // KINEO-SUJEITO-TODOS-0311
        const sujeitoH = await sujeitoEmTodosOsMotores({ pedido: pedidoSujeitoH, falas: falasSujeitoH, planos: idxSujeito.map((i) => plan.scenes[i].prompt), pessoaPermitida: !romanceAdulto.ativo, estrada: 'hollywood' }) // KINEO-SUJEITO-TODOS-0311 — nunca lança
        if (sujeitoH) {
          const cenaH = sujeitoH.relato.cena
          if (sujeitoH.relato.corrigido && cenaH !== null && idxSujeito[cenaH - 1] !== undefined) { plan.scenes[idxSujeito[cenaH - 1]].prompt = sujeitoH.planos[cenaH - 1]; console.log(`[cinematic] KINEO-SUJEITO-TODOS-0311: "${sujeitoH.relato.sujeito}" entrou na cena ${idxSujeito[cenaH - 1] + 1} (hollywood/${family})`) } // KINEO-SUJEITO-TODOS-0311
          await writeServerEvent({ name: SUJEITO_TODOS_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, engine: family, dry_run: body.dry_run === true, ...sujeitoH.relato, cadeia_2411: sujeitoH.cadeia_2411 ?? null /* KINEO-SUJEITO-CADEIA-2411 — só medida */ } }) // KINEO-SUJEITO-TODOS-0311
        }
      }
      // ═══ KINEO-ESTRELA-DO-FILME-2026-09-29 [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] — a ESTRELA na estrada hollywood ═══
      // Kling 3 / MiniMax H3 / Omni Flash. Depois do supervisor fala×imagem (os prompts já são os finais) e ANTES do primeiro [KINEO-ESTRELA-DO-FILME-2026-09-29]
      // POST de cena: (1) o retrato-âncora das cenas de diálogo passa a ser a estrela (edit com a ficha do plano), no lugar do [KINEO-ESTRELA-DO-FILME-2026-09-29]
      // retrato FLUX — como o character-lock faz com o personagem salvo; (2) cada cena de apoio/cinemática COM protagonista [KINEO-ESTRELA-DO-FILME-2026-09-29]
      // recebe o seu still da estrela, que vira a image_url da cena (vence a âncora de ambiente e o still FLUX). Tudo em paralelo [KINEO-ESTRELA-DO-FILME-2026-09-29]
      // (4 por vez, 75 s no total); still que falha/é barrado = a cena segue exatamente o caminho de hoje. Sem estrela: nada roda. [KINEO-ESTRELA-DO-FILME-2026-09-29]
      const estrelaHollywood: (string | null)[] = new Array(plan.scenes.length).fill(null) // KINEO-ESTRELA-DO-FILME-2026-09-29
      if (estrelaAtiva && estrelaDecisao.ok && estrelaDecisao.ativa) { // KINEO-ESTRELA-DO-FILME-2026-09-29
        providerSubmissionMayExist = true // KINEO-ESTRELA-DO-FILME-2026-09-29
        const fichaH = fichaDaEstrela(prompt, plan.characterSheet) // KINEO-ESTRELA-DO-FILME-2026-09-29
        const planoH = planoDaEstrela(plan.scenes.map((s) => ({ prompt: `${s.prompt}${eraSuffix}`, visual: s.prompt, tipo: s.type })), fichaH, true, prompt) // KINEO-ESTRELA-DO-FILME-2026-09-29
        const querRetrato = Boolean(anchors) && plan.scenes.some((s) => s.type === 'dialogue') // KINEO-ESTRELA-DO-FILME-2026-09-29
        const itensH = planoH.flatMap((p) => (p.protagonista && p.prompt && plan.scenes[p.indice].type !== 'dialogue' ? [{ indice: p.indice, prompt: p.prompt }] : [])) // KINEO-ESTRELA-DO-FILME-2026-09-29
        if (querRetrato) itensH.unshift({ indice: plan.scenes.length, prompt: promptRetratoEstrela({ characterSheet: plan.characterSheet, environmentSheet: plan.environmentSheet, styleSheet: plan.styleSheet, ficha: fichaH }) }) // KINEO-ESTRELA-DO-FILME-2026-09-29
        const r = await gerarStillsDaEstrela({ itens: itensH, total: plan.scenes.length + 1, imageUrls: estrelaFotos, aspect: aspectRequested, userId: user.id, engine: estrelaDecisao.engine, pool: 4, budgetMs: 75_000, pollWindowMs: 45_000 }) // KINEO-ESTRELA-DO-FILME-2026-09-29
        for (let i = 0; i < plan.scenes.length; i++) estrelaHollywood[i] = r.urls[i] ?? null // KINEO-ESTRELA-DO-FILME-2026-09-29
        const retratoEstrela = r.urls[plan.scenes.length] ?? null // KINEO-ESTRELA-DO-FILME-2026-09-29
        if (retratoEstrela && anchors) anchors = { ...anchors, portraitUrl: retratoEstrela } // KINEO-ESTRELA-DO-FILME-2026-09-29
        const dialogos = plan.scenes.filter((s) => s.type === 'dialogue').length // KINEO-ESTRELA-DO-FILME-2026-09-29
        const relato = relatoDaEstrela(estrelaDecisao.engine, planoH, estrelaHollywood.filter(Boolean).length + (retratoEstrela ? dialogos : 0)) // KINEO-ESTRELA-DO-FILME-2026-09-29
        console.log(`[estrela] gen=${generationId} engine=${estrelaDecisao.engine} cenas=${relato.scenes} ancoradas=${relato.anchored} fallback=${relato.fallback} retrato=${retratoEstrela ? 'estrela' : 'flux'} extra_usd=${(r.feitos * ESTRELA_STILL_USD).toFixed(2)}`) // KINEO-ESTRELA-DO-FILME-2026-09-29
        void writeServerEvent({ name: 'estrela_scene_anchored', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...relato, portrait: retratoEstrela ? 'estrela' : querRetrato ? 'fallback' : 'none', reasons: r.motivos, extra_usd: Math.round(r.feitos * ESTRELA_STILL_USD * 100) / 100 } }) // KINEO-ESTRELA-DO-FILME-2026-09-29
      } // KINEO-ESTRELA-DO-FILME-2026-09-29
      // ═══ KINEO-S25-NOTA95-2026-10-06 — a ÚLTIMA passada no plano visual do Seedance 2.5, antes de still e POST ═══
      // Filmes de 06/10 (Tambora 80, Boston 78, Londres 72): cenas abrindo com o mesmo prefixo de 35 palavras, frase abstrata virando a [KINEO-S25-NOTA95-2026-10-06]
      // cena-padrão (e a mesma foto de ambiente), época fora do still. lib/hollywood/s25Cena: visual único na frente → época (cena a cena, [KINEO-S25-NOTA95-2026-10-06]
      // inclusive sem pessoa) → eixo → câmera/look; frase abstrata ganha imagem concreta; par seguido com a mesma composição troca de [KINEO-S25-NOTA95-2026-10-06]
      // plano. Depois do supervisor fala×imagem (planos finais): o still FLUX nasce deste prompt. Falha aberta: erro = cenas do planejador. [KINEO-S25-NOTA95-2026-10-06]
      let s25Plano: ReturnType<typeof planejarCenasS25> | null = null // KINEO-S25-NOTA95-2026-10-06
      if (family === 's25') { // KINEO-S25-NOTA95-2026-10-06
        try { // KINEO-S25-NOTA95-2026-10-06
          s25Plano = planejarCenasS25({ cenas: plan.scenes.map((s) => ({ prompt: s.prompt, voiceover: s.voiceover ?? null, type: s.type })), roteiro: `${prompt} ${plan.scenes.map((s) => s.voiceover ?? '').join(' ')}`, characterSheet: plan.characterSheet, styleSheet: plan.styleSheet, idioma: hollywoodLanguage }) // KINEO-S25-NOTA95-2026-10-06
        } catch (e) { // KINEO-S25-NOTA95-2026-10-06
          console.warn('[cinematic] KINEO-S25-NOTA95: a passada do S25 falhou — as cenas seguem como o planejador escreveu:', e instanceof Error ? e.message : String(e)) // KINEO-S25-NOTA95-2026-10-06
        } // KINEO-S25-NOTA95-2026-10-06
      } // KINEO-S25-NOTA95-2026-10-06
      if (s25Plano) { // KINEO-S25-NOTA95-2026-10-06
        for (const c of s25Plano.cenas) if (c) plan.scenes[c.indice].prompt = c.prompt // KINEO-S25-NOTA95-2026-10-06
        console.log(`[cinematic] KINEO-S25-NOTA95: ${s25Plano.relato.cenas_s25} cena(s), ${s25Plano.relato.abstratas} abstrata(s) → imagem concreta, ${s25Plano.relato.trocas} troca(s) de plano, época "${s25Plano.relato.epoca_base}"`) // KINEO-S25-NOTA95-2026-10-06
        await writeServerEvent({ name: S25_CENA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, ...s25Plano.relato } }) // KINEO-S25-NOTA95-2026-10-06
      } // KINEO-S25-NOTA95-2026-10-06
      await aplicarQualidadeHollywood() // KINEO-QUALIDADE-TODOS-MOTORES-2910
      for (const [idx, hs] of plan.scenes.entries()) {
        // `sceneModel`/`sceneEngine` (NOT `usedModel` — that name belongs to
        // the classic single-model path below and must not be shadowed).
        let sceneModel: string = cinematicSceneModel(family, hs.type, Boolean(anchors))
        let sceneEngine: string = hs.type
        let id: string | null = null
        let submittedPrompt: string = hs.prompt + eraSuffix // sobrescrito com o prompt completo no caminho t2v/i2v

        // KINEO-HOLLYWOOD-VOICEFIX-2026-08-16 — ficou DESLIGADO de 16/08 a 11/09 (flag).
        // KINEO-VOZ-NA-BOCA-2026-09-11 — religado por padrão; o gênero agora vem da ficha.
        // O host path fazia TTS (persona por hash do script, gênero aleatorio)
        // por cima do ROSTO do personagem via Avatar: cai numa voz feminina e
        // o homem da ancora "fala" com voz de mulher (bug flagrado pelo
        // fundador no render Flannan Isles). Ate o gênero da voz ser resolvido
        // a partir do characterSheet (Projeto Piso), cenas de dialogo voltam ao
        // caminho O3 NATIVO: o personagem fala com a PROPRIA voz, labios e voz
        // sempre do mesmo dono. Narracao TTS segue apenas nas cenas sem gente
        // (estilo documentario: narrador + personagem sao pessoas diferentes).
        if (hostTtsEnabled && anchors && hostVoice && hs.type === 'dialogue' && hs.dialogueLine && hs.dialogueLine.trim()) {
          // R5 §1 — em que etapa o host estava quando falhou: só 'submit' pode
          // ter feito um POST.
          let hostStage: 'tts' | 'upload' | 'submit' = 'tts'
          try {
            const speechBuf = await synthesizeHostSpeech({
              text: hs.dialogueLine,
              voice: hostVoice.voice,
              speed: hostVoice.defaultSpeed * hostUserSpeed,
              language: narrationLanguage.language, // KINEO-VOZ-NATIVA-HOLLYWOOD-0211 — a fala do apresentador (lipsync) na voz nativa da língua
            })
            const audioDur = estimateMp3DurationSeconds(speechBuf)
            if (!(audioDur > 0.5)) throw new Error(`host TTS unmeasurable/too short (${audioDur.toFixed(2)}s)`)
            hostStage = 'upload'
            const audioUrl = await uploadVoiceoverToSupabase(user.id, speechBuf)
            hostStage = 'submit'
            const reqId = await submitAvatarJob({
              imageUrl: anchors.portraitUrl,
              audioUrl,
              engine: 'presenter',
              performancePrompt: hostPerformancePrompt,
              // KINEO-FAL-UM-ALARME-POR-FILME-2026-09-28 — o alarme de saldo deste despacho é o do finalizador (um só,
              // creditado ao filme). O veed alarmava 'avatar_submit' a cada cena de diálogo recusada.
              alertOnBalance: false,
            })
            if (!reqId) throw new Error('presenter queue submit returned no request id')
            id = reqId
            sceneModel = HOST_PRESENTER_MODEL
            sceneEngine = 'host'
            // The montage must follow the REAL audio length, not the planned
            // 5|10s block — this is what kills both the trailing silence and
            // the cut-off last word (0.1s precision is enough for Creatomate).
            hs.seconds = Math.max(2, Math.round(audioDur * 10) / 10)
            console.log(
              `[cinematic] hollywood host scene ${hs.index}: TTS ${audioDur.toFixed(1)}s voice=${hostVoice.voice} → presenter submitted`,
            )
          } catch (e) {
            // KINEO-FAL-UM-ALARME-POR-FILME-2026-09-28 — a recusa de SALDO do host vira a flag do despacho (a mesma classe
            // de sempre: looksExhausted = espelho de sceneDisposition). finalizarDespacho alarma UMA vez, como 'cinematic',
            // com motor, pessoa, geração e cenas. No S25 a cena retida (sem fallback O3) não ligava a flag sozinha.
            if (e instanceof AvatarSubmitError && looksExhausted(e)) ctxDespacho().balanceExhausted = true
            if (e instanceof AvatarSubmitError && e.ambiguous) {
              cinematicSubmissionUncertain = true
              // The presenter POST may have been accepted. Falling back to O3
              // would create a second paid job for the same scene. If earlier
              // scenes have durable IDs, publish those instead of stranding
              // the whole paid generation in a pending claim forever.
              providerSubmissionMayExist = true
              if (hRequestIds.some((requestId) => requestId !== null)) {
                console.warn(
                  `[cinematic] hollywood presenter scene ${hs.index} submit became ambiguous; preserving earlier accepted scenes`,
                )
                hRequestIds.push(null)
                hDispositions.push('ambiguous')
                hModels.push(HOST_PRESENTER_MODEL)
                hEngines.push('host')
                hSubmittedPrompts.push(submittedPrompt)
                ctxDespacho().submittedPrompts[hs.index - 1] = submittedPrompt.slice(0, 240) // KINEO-JUIZ-VE-A-CENA-1-2026-09-22: hs.index é 1-based; o juiz lê 0-based (scene_index)
                anotarCena(ctxDespacho().planoDasCenas, { i: hs.index - 1, engine: HOST_PRESENTER_MODEL, hint: null, prompt: submittedPrompt }) // KINEO-PISTA-COM-FALA-1211
                break
              }
              throw e
            }
            console.warn(
              `[cinematic] hollywood host scene ${hs.index} failed — ${family === 's25' ? 'S25 has no native voice: scene held back, no silent POST' : 'falling back to O3 native audio'}:`,
              e instanceof Error ? e.message : String(e),
            )
            id = null
            sceneModel = cinematicSceneModel(family, hs.type, Boolean(anchors))
            sceneEngine = hs.type
            if (family === 's25') {
              // R5 §1 — a cena vai ser retida (abaixo); o que o host fez fica
              // registrado antes de o modelo nativo (nunca chamado) ocupar o lugar.
              const posted: boolean | 'unknown' = hostStage !== 'submit' ? false
                : e instanceof AvatarSubmitError ? e.status !== null
                  : 'unknown'
              hHostAttempts.set(idx, {
                model: HOST_PRESENTER_MODEL,
                status: e instanceof AvatarSubmitError ? e.status : null,
                posted,
                message: e instanceof Error ? e.message : String(e),
              })
            }
          }
        }

        // KINEO-S25-FALA-SEM-VOZ-2026-09-14 — terceira porta, dentro do laço: a
        // falha EXPLÍCITA do host (TTS/upload/submit, não ambígua) numa cena de
        // diálogo do S25 não pode cair no POST nativo (generate_audio:false → clipe
        // mudo → compose recusa depois do gasto). A cena fica RETIDA: recusa NOSSA
        // (explicit_reject + local_policy_gate), zero chamada ao fal, cenas já
        // aceitas preservadas, e o piso de 90 % decide o filme como em qualquer
        // recusa explícita. Nenhum re-POST. A falha AMBÍGUA segue o ramo acima
        // (break + IDs anteriores), intocado. Famílias com voz nativa continuam
        // caindo no fallback nativo.
        const s25DialogueHeld = !id && family === 's25' && hs.type === 'dialogue'
        if (s25DialogueHeld) {
          hHeldByPolicy.add(idx)
          // R5 §1 — o modelo gravado para a cena retida é o que foi de fato
          // tentado (o host), nunca o nativo que ficou proibido.
          const hostAttempt = hHostAttempts.get(idx)
          if (hostAttempt) sceneModel = hostAttempt.model
          console.warn(`[cinematic] s25 dialogue scene ${hs.index} held back — host path ${hostAttempt ? `failed at ${hostAttempt.posted === true ? `provider (HTTP ${hostAttempt.status})` : hostAttempt.posted === false ? 'our side before any POST' : 'an unproven stage'}` : 'unavailable'}, native clip would be silent (not posted)`)
        }

        if (!id && !s25DialogueHeld) {
          // v3.0 path — byte-identical to before v3.5 (and the per-scene
          // fallback when the host path above failed).
          // KINEO-SPECTACLE-2026-08-17 (fundador: "a mesma cena do mar se
          // repetiu varias vezes") — a RAIZ da repeticao: TODA cena nao-dialogo
          // era semeada com a MESMA imagem-ancora de ambiente (i2v), entao
          // todo b-roll nascia da mesma foto. A ancora de ambiente agora so
          // vale quando o PROPRIO planner colocou o environmentSheet no prompt
          // da cena (= a cena se passa no mundo do narrador); b-roll de outros
          // lugares/eventos vai de t2v e ganha visual proprio.
          const envSig = (plan.environmentSheet ?? '').trim().toLowerCase().slice(0, 24)
          // KINEO-S25-NOTA95-2026-10-06 — no S25 a foto de ambiente semeia UMA cena por filme. Londres 1952 (387d3344): as cenas 1, 5 e 6 animaram [KINEO-S25-NOTA95-2026-10-06]
          // a MESMA imagem (…/bgxeYjpCGkwbKI67lGD_E.jpg) e 4 de 8 quadros saíram com a mesma rua. Da 2ª vez em diante a cena segue o caminho de [KINEO-S25-NOTA95-2026-10-06]
          // quem não tem âncora: still próprio (sem pessoa) ou t2v (com pessoa). [KINEO-S25-NOTA95-2026-10-06]
          const s25AmbienteJaUsado = family === 's25' && Boolean(anchors?.environmentUrl) && hSceneAnchors.includes(anchors?.environmentUrl ?? null) // KINEO-S25-NOTA95-2026-10-06
          if (s25AmbienteJaUsado && envSig.length > 8 && hs.prompt.toLowerCase().includes(envSig)) console.log(`[cinematic] KINEO-S25-NOTA95: cena ${hs.index} pediria a foto de ambiente de novo — segue sem ela (still próprio ou t2v)`) // KINEO-S25-NOTA95-2026-10-06
          const inNarratorWorld = envSig.length > 8 && hs.prompt.toLowerCase().includes(envSig) && !s25AmbienteJaUsado // KINEO-S25-NOTA95-2026-10-06 (troca a linha da base: + && !s25AmbienteJaUsado)
          // KINEO-JUIZ-STILL-2026-10-06 — a foto de AMBIENTE (FLUX, uma vez por filme no S25) também passa pelo juiz antes de virar o 1º [KINEO-JUIZ-STILL-2026-10-06]
          // quadro desta cena. Recusada e refeita, a foto nova vira a âncora de ambiente do filme — e conta como já usada para as próximas [KINEO-JUIZ-STILL-2026-10-06]
          // (hSceneAnchors guarda a nova). Retrato do personagem salvo (ambiente = retrato) e still da estrela não são FLUX: o juiz não mexe. [KINEO-JUIZ-STILL-2026-10-06]
          if (juizStillCena && anchors && hs.type !== 'dialogue' && inNarratorWorld && !estrelaHollywood[idx] && anchors.environmentUrl !== anchors.portraitUrl) { // KINEO-JUIZ-STILL-2026-10-06
            const ambienteJulgado = await juizStillCena({ idx, url: anchors.environmentUrl, origem: 'ambiente', cenas: s25Plano?.cenas ?? null }) // KINEO-JUIZ-STILL-2026-10-06
            if (ambienteJulgado && ambienteJulgado !== anchors.environmentUrl) anchors = { ...anchors, environmentUrl: ambienteJulgado } // KINEO-JUIZ-STILL-2026-10-06
          } // KINEO-JUIZ-STILL-2026-10-06
          // KINEO-ESTRELA-DO-FILME-2026-09-29 — cena com protagonista e still da estrela pronto: a estrela é a âncora (vence a de
          // ambiente e dispensa o still FLUX). Sem estrela, estrelaHollywood é todo null e a escolha é a de sempre. [KINEO-ESTRELA-DO-FILME-2026-09-29]
          let anchorUrl = ancoraHerdadaDaCena(qualidadeHerdada, hs.dialogueLine ?? hs.voiceover ?? '', hs.prompt, fichasDaQualidade(hs.prompt, hs.dialogueLine ?? hs.voiceover ?? '')) ?? (estrelaHollywood[idx] ? estrelaHollywood[idx] : anchors // KINEO-ESTRELA-DO-FILME-2026-09-29 // KINEO-QUALIDADE-TODOS-MOTORES-2910
            ? hs.type === 'dialogue'
              ? anchors.portraitUrl
              : inNarratorWorld ? anchors.environmentUrl : undefined
            : undefined) // KINEO-QUALIDADE-TODOS-MOTORES-2910
          // KINEO-IMAGEFIRST-2026-08-17 — fundador pegou a SEGUNDA cena deitada
          // (Londres 1908 inteira de lado, mesmo com a ordem de horizonte no
          // prompt). Pedir por favor nao resolve rotacao: agora cena de apoio
          // sem ancora nasce de um STILL 9:16 proprio (flux, ~2s, centavos) e
          // anima por i2v — com o primeiro frame vertical, o clipe NAO TEM
          // como sair deitado. E o modo image-first do PROJETO-PISO. Fail-open:
          // still falhou → t2v como antes (com o prefixo upright abaixo).
          if (criticoHCena && anchorUrl) anchorUrl = await criticoHCena(idx, anchorUrl, hs, true) // KINEO-QUALIDADE-TODOS-MOTORES-2910
          let sceneStillUrl: string | null = null
          // KINEO-CONTRATO-SHARP-2026-08-18 — a cena BORRADA do render
          // ef2d09bf era exatamente este caminho: cinematic sem ancora caia
          // no veo3.1/fast t2v (720p soft) dentro de um filme de 150cr
          // vendido como Kling 3. Cinematic agora recebe o MESMO tratamento
          // image-first do support: still 9:16 proprio (flux, centavos) →
          // Kling o3 i2v ($0.168/s vs $0.15/s do veo = +$0.14 por cena de 8s)
          // — nitidez de flagship, horizonte em pe garantido pelo primeiro
          // frame, e o filme inteiro com o look de UM motor so.
          // KINEO-S25-PESSOA-T2V-2026-09-15 (HIPÓTESE, não provada) — render S25 4328b078: as 4 cenas com a pessoa em quadro
          // voltaram 422 do fal 3× (original + 2 retentativas, inclusive suavizada) no i2v com still FLUX de rosto; as 3 cenas
          // sem gente passaram no mesmo modelo. Até o fornecedor dizer o contrário, no Seedance 2.5 a cena com pessoa vai em
          // t2v (sem still, a ficha vai no texto) e a cena sem gente segue image-first. Custa menos um still por cena de pessoa.
          const s25PessoaEmQuadro = family === 's25' && /\b(?:man|woman|person|people|boy|girl|child|face|hands?|engineer|keeper|sailor|soldier|farmer|scientist|geologist|watchmaker|cartographer|he|she|his|her)\b/i.test(hs.prompt)
          if (s25PessoaEmQuadro) console.log(`[cinematic] KINEO-S25-PESSOA-T2V: cena ${hs.index} tem pessoa em quadro — vai em t2v (sem still)`)
          if ((hs.type === 'support' || hs.type === 'cinematic') && !anchorUrl && !s25PessoaEmQuadro) {
            try {
              sceneStillUrl = await generateCinematicSceneStill({
                scenePrompt: hs.prompt,
                styleSuffix: plan.styleSheet ?? '',
                seed: generationSeed,
                pollWindowMs: 9_000,
              })
            } catch { sceneStillUrl = null }
          }
          // KINEO-JUIZ-STILL-2026-10-06 — o still FLUX desta cena passa pelo juiz da foto-base ANTES do POST do vídeo (só JUIZ_STILL_FAMILIAS): [KINEO-JUIZ-STILL-2026-10-06]
          // OK segue; REJECT = uma foto nova; o juiz devolve sempre uma foto (no pior caso a mesma) — nunca segura a cena. [KINEO-JUIZ-STILL-2026-10-06]
          if (juizStillCena && sceneStillUrl) sceneStillUrl = await juizStillCena({ idx, url: sceneStillUrl, origem: 'still', cenas: s25Plano?.cenas ?? null }) // KINEO-JUIZ-STILL-2026-10-06
          if (criticoHCena && sceneStillUrl) sceneStillUrl = await criticoHCena(idx, sceneStillUrl, hs) // KINEO-JUIZ-STILL-1410 — devolve sempre uma foto (no pior caso a mesma)
          // ═══ KINEO-OMNI-ANCORA-2026-09-28 — cena Omni sem imagem não vira Kling em silêncio ═══
          // O fal só tem Omni em image-to-video (o t2v responde 404, conferido em 27/09); sem imagem a cena ia para o Kling
          // v3 t2v (cinematicSceneModel) — US$ 0,168/s contra 0,13/s, outro look dentro de um filme vendido como Omni, e
          // nenhum evento dizia isso: no render e7918140 (16/09, saldo normal) 2 de 11 cenas foram assim, e só se via pelo
          // nome do modelo em cinematic_dispatch_result. Agora, SÓ na família omni e só em cena de apoio/cinemática: o still
          // ganha UMA 2ª chance com janela de 15 s; se falhar de novo e o filme tem âncoras, a cena anima o still de ambiente
          // (já pago, nenhum POST novo; o risco de repetição do KINEO-SPECTACLE só é aceito aqui, como penúltimo recurso).
          // O Kling v3 continua como último recurso — e agora grava omni_scene_kling_fallback.
          // O resultado mora em sceneStillUrl, então hSceneAnchors e o modelo leem a imagem FINAL (a retomada da cena recebe
          // a image_url certa).
          if (family === 'omni' && !anchorUrl && !sceneStillUrl && (hs.type === 'support' || hs.type === 'cinematic')) {
            if (omniStillRetryMs < OMNI_STILL_RETRY_BUDGET_MS) {
              const inicioStill = Date.now()
              try {
                sceneStillUrl = await generateCinematicSceneStill({
                  scenePrompt: hs.prompt,
                  styleSuffix: plan.styleSheet ?? '',
                  seed: generationSeed,
                  pollWindowMs: 15_000,
                })
              } catch { sceneStillUrl = null }
              omniStillRetryMs += Date.now() - inicioStill
            }
            if (!sceneStillUrl && anchors?.environmentUrl) sceneStillUrl = anchors.environmentUrl
          }
          const sceneAnchor = anchorUrl ?? sceneStillUrl ?? undefined
          hSceneAnchors[idx] = sceneAnchor ?? null // KINEO-ANCORA-REAL-NO-CLAIM-2026-09-15
          sceneModel = cinematicSceneModel(family, hs.type, Boolean(sceneAnchor))
          if (family === 'omni' && !sceneAnchor) {
            // KINEO-OMNI-ANCORA-2026-09-28 — o fallback agora tem nome no banco (diálogo sem retrato = no_anchors).
            await writeServerEvent({ name: 'omni_scene_kling_fallback', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { scene_index: idx, reason: hs.type === 'dialogue' ? 'no_anchors' : 'still_failed', scene_type: hs.type, model: sceneModel } })
          }
          // KINEO-VOICEFIX-2026-08-17 (parte 2, em CODIGO): cena NAO-dialogo
          // nunca pode ter boca mexendo — a narracao TTS toca por cima e boca
          // + voz de outra pessoa = dublagem de terror (o bug que o fundador
          // viu DUAS vezes). Nao confiamos so no planner: o sufixo vai sempre.
          const mouthSuffix = hs.type !== 'dialogue' ? ' If any person is visible: mouth closed, not speaking, no lip movement, no talking.' : ''
          // #281 — KINEO-H3-BOCA-2026-08-23 (fundador, filme de Pompeia: "o
          // avatar fala, a voz nao aparece, so a narracao"). O render saiu COM
          // o mouthSuffix acima e o H3 ignorou: e um motor treinado em gente
          // falando, e aviso no FIM do prompt pesa pouco — a MESMA licao do
          // UPRIGHT-B (tokens iniciais mandam mais). Na familia h3, onde NAO
          // existe fala nativa (tudo e narrado), a proibicao vira PREFIXO.
          // KINEO-PRIMEIRA-PESSOA-2026-09-11 — o canario do faroleiro (Kling 3,
          // 11/09) saiu COM o sufixo e o homem falou na cena 1 sob a narradora.
          // A licao do H3 vale para toda familia: o aviso no fim pesa pouco. O
          // prefixo agora e universal em cena nao-dialogo, e os verbos de fala
          // que o planner deixou no prompt ("begins speaking about his past")
          // sao trocados por silencio ANTES de o motor ler.
          // KINEO-KLING3-IMAGENS-2026-09-17 — no Kling 3 esse prefixo de 17 palavras abria TODA cena (mesmo texto ×11) e a
          // imagem só vinha depois; o modelo tem negative_prompt, e é lá que o silêncio vai (buildFalInput). H3/Omni/S25 não
          // têm negative: o prefixo fica. O sufixo curto de boca fechada continua em todas.
          const mouthPrefix = hs.type !== 'dialogue' && family !== 'hollywood'
            ? 'Nobody addresses the camera and nobody poses for it: show only the action, places and objects the narration describes; anyone visible is part of that action, mouth closed, never facing the lens. ' // KINEO-PREFIXO-SEM-PESSOA-2026-09-22: "every visible person" presumia uma pessoa — o H3 desenhou um homem de celular na cena da floresta arrancada (render 19e317fe)
            : ''
          // ═══ KINEO-H3-SEM-CELULAR-2026-09-22 — a proibição que NOMEIA o telefone desenha o telefone ═══
          // Renders H3 19e317fe e 0ebba562 (22/09): em 2 de 3 filmes uma pessoa de CELULAR entrou numa cena de
          // documentário de 1908/1958 ("first expedition found the trees" → mulher de smartphone). O sufixo do
          // planejador (NO_TEXT_SUFFIX, lib/hollywood/router) diz "no phone or computer screens… If a phone appears,
          // its screen is off" — no Kling 3 isso vai ao negative_prompt; H3/Omni/S25 não têm negative e leem "phone"
          // como conteúdo (o mesmo mecanismo do "menino da bolha", 27/08). Nas famílias sem negative, a frase vira
          // uma proibição sem substantivo de objeto. O guardião confere que o texto aqui espelha o do router.
          if (family !== 'hollywood') {
            hs.prompt = hs.prompt.replace(
              ' No readable text anywhere in the scene: no phone or computer screens, no signs, no billboards, no labels, no subtitles, no watermarks. If a phone appears, its screen is off or blurred.',
              ' No readable text or lettering anywhere in the frame; period-accurate clothing and objects only.',
            )
          }
          if (hs.type !== 'dialogue') {
            hs.prompt = hs.prompt
              .replace(/\b(?:he|she|they|the (?:man|woman|person|old man|old woman|boy|girl))?\s*(?:begins?|starts?|continues?)\s+(?:speaking|talking|telling|narrating|explaining)\s+(?:about|of|to)\s+[^,.;]+/gi, 'silent, mouth closed, lost in thought')
              .replace(/\b(?:speaking|talking)\s+(?:about|to|of)\s+[^,.;]+/gi, 'silent, mouth closed')
              .replace(/\b(?:he|she)\s+(?:says|tells|narrates|explains|recounts)\s+[^,.;]+/gi, 'silent, mouth closed')
          }
          // KINEO-SPECTACLE-2026-08-17 (fundador: "nao estava muito nitida,
          // sem efeitos") — DNA de nitidez/escala em todo b-roll, em CODIGO
          // (nao dependemos do planner escrever bonito).
          // KINEO-UPRIGHT-2026-08-17 (fundador: "teve uma cena deitada") — um
          // clipe da manha veio com o horizonte NA VERTICAL: em prompt de
          // "wide establishing" o modelo as vezes pinta a paisagem de lado
          // dentro do quadro 9:16. Ordem explicita de composicao vertical +
          // horizonte nivelado em toda cena nao-dialogo.
          const spectacleSuffix = hs.type !== 'dialogue'
            ? ' Ultra sharp focus, crisp fine detail, ' + styleAnchor.lookPhrase + ', volumetric light, high dynamic range, no blur.'
            : ''
          // KINEO-UPRIGHT-B-2026-08-17 — a ordem de composicao vertical sai do
          // FIM do prompt (onde o modelo menos pesa) e vira PREFIXO: tokens
          // iniciais mandam mais. Vale pro t2v; no i2v o still ja trava tudo.
          const uprightPrefix = hs.type !== 'dialogue' && !sceneAnchor
            ? 'Vertical 9:16 composition, camera upright, horizon perfectly LEVEL and horizontal across the frame. '
            : ''
          // KINEO-FIDELIDADE-2026-09-14 — o pedido visual mostra a AÇÃO da narração
          // (H3 Lituya: deslizamento narrado sobre fiorde tranquilo; onda sem a
          // escala anunciada). Se nenhuma palavra de conteúdo da fala aparece no
          // prompt, ele abre com a frase da narração que a cena deve mostrar. Cena
          // sem diálogo nunca leva citação de fala no prompt.
          if (hs.type !== 'dialogue') {
            // KINEO-KLING3-IMAGENS — Kling 3 lê a IMAGEM primeiro; a frase da narração vira contexto no fim.
            const fid = garantirAcaoCentral(silenciarFalaNoPrompt(hs.prompt), hs.voiceover ?? '', plan.characterSheet ?? '', family === 'hollywood' ? 'fim' : 'inicio')
            const promptS25AntesDaFidelidade = hs.prompt // KINEO-S25-NOTA95-2026-10-06
            hs.prompt = fid.prompt
            // KINEO-S25-NOTA95-2026-10-06 — no S25 a frase da narração também vai para o FIM ('fim', como no Kling 3): a frase CRUA abrindo o [KINEO-S25-NOTA95-2026-10-06]
            // prompt ("Shows exactly this moment…: Officials later estimated…") puxava legenda e a cena-padrão. Mesma função pura, mesma cobertura. [KINEO-S25-NOTA95-2026-10-06]
            if (family === 's25') hs.prompt = garantirAcaoCentral(silenciarFalaNoPrompt(promptS25AntesDaFidelidade), hs.voiceover ?? '', plan.characterSheet ?? '', 'fim').prompt // KINEO-S25-NOTA95-2026-10-06
            // Cobertura DECLARADA no claim (coberta / divergente / desconhecida) — nunca aprovada por omissão.
            const hsFid = hs as { conversao?: string; identidade?: string }
            fidelidadeRelato.push({ cena: idx + 1, cobertura: fid.cobertura.status, motivo: fid.cobertura.motivo, conversao: hsFid.conversao ?? null, identidade: hsFid.identidade ?? null })
          }
          // KINEO-S25-NOTA95-2026-10-06 — S25: o prompt da cena (montado por planejarCenasS25 antes do laço) JÁ abre com o visual único e traz a [KINEO-S25-NOTA95-2026-10-06]
          // época; aqui entram só o aviso curto de câmera e os sufixos de boca fechada e nitidez. Sem o prefixo de 35 palavras igual em toda cena e [KINEO-S25-NOTA95-2026-10-06]
          // sem o eraSuffix longo ("no tanks, no cars…" — Boston, um TANQUE de melaço, recebia "no tanks"), que só volta como reserva se a cena não [KINEO-S25-NOTA95-2026-10-06]
          // ganhou frase de época. Outras famílias: a mesma expressão de antes, byte a byte (troca a linha da base). [KINEO-S25-NOTA95-2026-10-06]
          const s25Montagem = family === 's25' && hs.type !== 'dialogue' ? s25Plano?.cenas[idx] ?? null : null // KINEO-S25-NOTA95-2026-10-06
          const scenePromptBruto = s25Montagem // KINEO-S25-NOTA95-2026-10-06
            ? montarPromptS25({ promptCena: hs.prompt, epoca: s25Montagem.epoca, eraReserva: eraSuffix, mouthSuffix, spectacleSuffix }) // KINEO-S25-NOTA95-2026-10-06
            : mouthPrefix + uprightPrefix + hs.prompt + eraSuffix + mouthSuffix + spectacleSuffix // KINEO-S25-NOTA95-2026-10-06
          // ═══ CONTRATO CENA VERDADEIRA — o gate roda AQUI, com o prompt que
          // vai de fato ao motor, imediatamente antes do POST pago. Na
          // primeira versao esta biblioteca subiu SEM CALLER: 24 testes verdes
          // que nao provavam nada do caminho real. Este bloco e a correcao.
          //
          // Ele NUNCA bloqueia o render. Corrige o prompt (tira o proibido,
          // injeta a representacao que falta) e registra o veredito. O guard
          // de narracao curta ja ensinou o preco de um portao que barra
          // cliente real: falso negativo custa uma cena; falso positivo custa
          // a pessoa inteira.
          let scenePrompt = scenePromptBruto
          try {
            const contrato = montarContrato({
              indice: idx + 1,
              falaFinal: hs.voiceover ?? '',
              promptFinal: scenePromptBruto,
              elementosProibidos: proibidosPorModo(formatoVisual.modo),
            })
            const r = aplicarContrato(contrato)
            if (severidadeDe(r.antes.veredicto) !== 'ok' || (contrato.negados?.length ?? 0) > 0) { // KINEO-CENA-NEGACAO-1510 — cena com objeto negado também vai ao claim
              console.log(`[contrato-cena] cena ${idx + 1} ${r.antes.veredicto} (cobertura=${r.antes.cobertura}) — ${r.antes.motivo}${r.acoes.length ? ` | acoes: ${r.acoes.join('; ')}` : ''}`)
              contratoRelato.push({
                cena: idx + 1,
                antes: r.antes.veredicto,
                depois: r.depois.veredicto,
                cobertura: r.antes.cobertura,
                acoes: r.acoes,
                motivo: r.antes.motivo,
                ...(contrato.negados?.length ? { negados: contrato.negados } : {}), // KINEO-CENA-NEGACAO-1510
              })
            }
            scenePrompt = r.promptCorrigido
          } catch (e) {
            // Gate quebrado nao pode derrubar render pago: segue com o bruto.
            console.warn('[contrato-cena] falhou, seguindo sem corrigir:', (e as Error)?.message)
          }
          // KINEO-SCENE-STYLE-2026-09-09 — bilhete/jornal/tela: letras ilegíveis de
          // propósito (o motor escrevia "Dan Copper"). Cena sem objeto de texto
          // fica byte a byte igual.
          scenePrompt = travarEstiloDoFilme(scenePrompt + textSafetySuffix(scenePrompt), styleAnchor) // KINEO-QUALIDADE-TODOS-MOTORES-2910
          submittedPrompt = scenePrompt
          try {
            // KINEO-KLING3-RETRY-2026-09-09 — 503/429/timeout numa cena matava o
            // filme inteiro (too_few → estorno). Uma retentativa após 2,5 s, só em
            // erro transitório e nunca em erro ambíguo (o job pode existir).
            id = await submitToFalWithOneRetry(
              () => submitToFal(scenePrompt, sceneModel, false, true, hs.seconds, sceneAnchor, undefined, plan.stylized, undefined,
                input => { hSceneFalInputs[idx] = input }),
              `hollywood scene ${hs.index}`,
            )
          } catch (e) {
            if (
              e instanceof FalQueueSubmitError && e.ambiguous &&
              hRequestIds.some((requestId) => requestId !== null)
            ) {
              cinematicSubmissionUncertain = true
              providerSubmissionMayExist = true
              console.warn(
                `[cinematic] hollywood scene ${hs.index} submit became ambiguous; preserving earlier accepted scenes`,
              )
              hRequestIds.push(null)
              hDispositions.push('ambiguous')
              hModels.push(sceneModel)
              hEngines.push(sceneEngine)
              hSubmittedPrompts.push(submittedPrompt)
              ctxDespacho().submittedPrompts[hs.index - 1] = submittedPrompt.slice(0, 240) // KINEO-JUIZ-VE-A-CENA-1-2026-09-22: hs.index é 1-based; o juiz lê 0-based (scene_index)
              anotarCena(ctxDespacho().planoDasCenas, { i: hs.index - 1, engine: sceneModel, hint: null, prompt: submittedPrompt }) // KINEO-PISTA-COM-FALA-1211
              break
            }
            throw e
          }
        }
        if (id) providerSubmissionMayExist = true
        hRequestIds.push(id)
        hDispositions.push(id ? 'accepted' : 'explicit_reject')
        { const u = ctxDespacho().ultimaRecusa; hRecusas.push(!id && u ? { status: u.status, reason_class: u.reason_class } : null); ctxDespacho().ultimaRecusa = null }
        hModels.push(sceneModel)
        hEngines.push(sceneEngine)
        hSubmittedPrompts.push(submittedPrompt)
        ctxDespacho().submittedPrompts[hs.index - 1] = submittedPrompt.slice(0, 240) // KINEO-JUIZ-VE-A-CENA-1-2026-09-22: hs.index é 1-based; o juiz lê 0-based (scene_index)
        anotarCena(ctxDespacho().planoDasCenas, { i: hs.index - 1, engine: sceneModel, hint: null, prompt: submittedPrompt }) // KINEO-PISTA-COM-FALA-1211
        // KINEO-S25-FALA-SEM-VOZ-R5-2026-09-14 (Board, R4 §2) — uma fala
        // obrigatória retida já condena o filme: nenhuma cena seguinte pode
        // completá-lo. Parar aqui evita POSTs pagos que só virariam custo nosso.
        // As cenas já aceitas ficam (IDs preservados); o desfecho é decidido
        // depois do ledger, antes do piso de 90 %.
        if (s25DialogueHeld) {
          console.warn(`[cinematic] s25 dialogue scene ${hs.index} held — stopping submission after ${hRequestIds.length}/${plan.scenes.length} scene(s); the film cannot be completed`)
          break
        }
        await new Promise((r) => setTimeout(r, 450))
      }
      if (criticoHFilme) { // KINEO-JUIZ-STILL-1410 — log_only: espera as críticas que ainda correm (teto de uma cena) só para gravar o evento
        await esperarCriticos(criticoHTarefas, esperaMaximaDoCritico(criticoHFilme, Date.now())) // KINEO-JUIZ-STILL-1410
        await esperarCriticos(criticoHEventos, 1_500) // KINEO-JUIZ-STILL-1410
      } // KINEO-JUIZ-STILL-1410
      // KINEO-JUIZ-STILL-2026-10-06 — o resumo do juiz da foto-base por filme (fotos julgadas, recusadas, refeitas, motivos, custo, tempo): [KINEO-JUIZ-STILL-2026-10-06]
      // é o que a aba /admin/coerencia mostra ao lado da nota. Gravado também quando nenhuma cena teve foto (tudo t2v): "0 fotos" é um fato. [KINEO-JUIZ-STILL-2026-10-06]
      if (juizStillFilme) { // KINEO-JUIZ-STILL-2026-10-06
        try { // KINEO-JUIZ-STILL-2026-10-06
          const resumoJuiz = resumoDoJuizStill(juizStillFilme, plan.scenes.length) // KINEO-JUIZ-STILL-2026-10-06
          console.log(`[juiz-still] filme ${generationId}: ${resumoJuiz.fotos} foto(s), ${resumoJuiz.recusadas} recusada(s), ${resumoJuiz.regeradas} refeita(s), ${resumoJuiz.salvas} salva(s) · US$ ${resumoJuiz.custo_usd.toFixed(4)} · ${resumoJuiz.ms} ms`) // KINEO-JUIZ-STILL-2026-10-06
          await writeServerEvent({ name: JUIZ_STILL_RESUMO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, family, ...resumoJuiz } }) // KINEO-JUIZ-STILL-2026-10-06
        } catch (e) { console.warn('[juiz-still] resumo do filme não gravado:', e instanceof Error ? e.message : String(e)) } // KINEO-JUIZ-STILL-2026-10-06
      } // KINEO-JUIZ-STILL-2026-10-06

      // Keep every response array parallel to plan.scenes. Unsubmitted scenes
      // remain null and follow the existing stock/fallback path in compose.
      while (hRequestIds.length < plan.scenes.length) {
        const unsubmitted = plan.scenes[hRequestIds.length]
        hRequestIds.push(null)
        hModels.push(cinematicSceneModel(family, unsubmitted.type, Boolean(anchors)))
        hEngines.push(unsubmitted.type)
        hSubmittedPrompts.push(unsubmitted.prompt + eraSuffix)
      }
      iniciarJuizDoPlano({ caminho: 'hollywood', engine: family, pedido: prompt, verbatim, seconds: duration, conferirCenaA2: true, cenas: plan.scenes.slice(0, hDispositions.length).map((s, i) => ({ fala: (s.type === 'dialogue' ? s.dialogueLine ?? s.voiceover : s.voiceover) ?? '', prompt: typeof hSceneFalInputs[i]?.prompt === 'string' ? String(hSceneFalInputs[i]?.prompt) : hSubmittedPrompts[i] ?? '' })) }, { aoDecidir: registrarJuizPlano }) // KINEO-JUIZ-PLANO-0111 — DEPOIS do laço que reescreve hs.prompt (celular, boca fechada, fidelidade, ação do S25, nitidez): julga o prompt EXATO que foi à fal, em paralelo, sem esperar; só as cenas despachadas (hDispositions), nunca as não enviadas

      // KINEO-VIGIA-LEDGER-2026-09-11 — o finalizador único (finalizarDespacho) lê
      // ctx.outcomes/attempts; cena nunca tentada fica de fora e vira not_attempted.
      // Recusa aqui chega sem classe (submitToFal só devolve null), então vai
      // como 'unknown'/'never' — honesto, e nunca autoriza re-POST.
      {
        const c = ctxDespacho()
        for (let i = 0; i < plan.scenes.length; i++) {
          const disp = hDispositions[i]
          if (!disp) continue
          const model = hModels[i] ?? String(claimQuality)
          // KINEO-S25-FALA-SEM-VOZ-2026-09-14 — cena retida por política: recusa
          // nossa, sem POST. O ledger não pode inventar uma tentativa ao fornecedor.
          const held = hHeldByPolicy.has(i)
          // KINEO-S25-FALA-SEM-VOZ-R5-2026-09-14 (Board, R4 §1) — o ec650782
          // gravava toda cena retida como 0 tentativas, apagando o POST REAL do
          // host quando ele existiu (HTTP 400 do fornecedor) e trocando o modelo
          // pelo nativo que nunca foi chamado. Agora: POST comprovado = UMA
          // tentativa do host, com status e classe reais; falha antes do POST =
          // zero tentativas (como TTS/upload sempre foram); não comprovável =
          // 'unknown' declarado. O fallback nativo bloqueado nunca vira tentativa.
          const hostAttempt = held ? hHostAttempts.get(i) : undefined
          if (hostAttempt && hostAttempt.posted !== false) {
            const classe = hostAttempt.posted === true
              ? classifyProviderFailure({ status: hostAttempt.status, ambiguous: false, message: hostAttempt.message }).reason_class
              : 'unknown'
            c.outcomes[i] = {
              scene_index: i,
              model: hostAttempt.model,
              disposition: disp,
              reason_class: classe,
              retry_safety: 'never',
              provider_http_status: hostAttempt.status,
              attempt_count: 1,
            }
            c.attempts[i] = [{ model: hostAttempt.model, status: hostAttempt.status, ambiguous: false, accepted: false }]
            c.totalPosts += 1
            continue
          }
          const recusa = hRecusas[i] ?? null // KINEO-MOTIVO-REAL — classe e status reais da recusa explícita
          c.outcomes[i] = {
            scene_index: i,
            model,
            disposition: disp,
            reason_class: disp === 'accepted' ? 'ok' : disp === 'ambiguous' ? 'transport_timeout_5xx' : held ? 'local_policy_gate' : (recusa?.reason_class ?? 'unknown'),
            retry_safety: 'never',
            provider_http_status: disp === 'accepted' ? 200 : (recusa?.status ?? null),
            attempt_count: held ? 0 : 1,
          }
          c.attempts[i] = held ? [] : [{ model, status: disp === 'accepted' ? 200 : (recusa?.status ?? null), ambiguous: disp === 'ambiguous', accepted: disp === 'accepted' }]
          if (!held) c.totalPosts += 1
        }
      }
      // ═══ KINEO-S25-FALA-SEM-VOZ-R5-2026-09-14 (Board, MOTORES-ESPECIFICOS-R4 §2) ═══
      // Cena de diálogo RETIDA = fala obrigatória que nenhuma cena entregue
      // contém. O piso de 90 % abaixo mede SEGUNDOS, não fala: com apoios
      // suficientes ele aprovava, o compose alinhava só as URLs concluídas
      // (signedSceneMetadata não repõe estoque) e o filme saía SEM a fala pedida
      // — sucesso normal para um filme incompleto, ou cinematic_timeline_too_short
      // só na composição. Aqui o desfecho é explícito e vem ANTES do piso, pelo
      // mesmo portão das portas 1/2: IDs aceitos preservados no ledger, no evento
      // e na resposta (custo deles é nosso, como no piso); estorno confirmado
      // ANTES de liberar o claim (sem confirmação nada é prometido e o claim não
      // se abre); retryable:false; nenhuma re-geração automática; e o snapshot
      // de retomada (hollywood_resume) NÃO é gravado — a retomada re-submeteria
      // o slot nulo pelo modelo nativo mudo.
      if (hHeldByPolicy.size > 0) {
        const heldScenes = [...hHeldByPolicy].sort((a, b) => a - b)
        const acceptedScenes = hRequestIds.flatMap((id, i) => (id ? [{ scene_index: i, request_id: id, model: hModels[i] ?? null }] : []))
        const hostAttempts = heldScenes.map((i) => {
          const a = hHostAttempts.get(i)
          return { scene_index: i, host_model: a?.model ?? null, host_post: a ? a.posted : false, host_status: a?.status ?? null }
        })
        const firstHeld = hHostAttempts.get(heldScenes[0])
        const motivo = firstHeld
          ? firstHeld.posted === true
            ? `the presenter voice provider rejected the scene (HTTP ${firstHeld.status})`
            : firstHeld.posted === false
              ? 'the presenter voice could not be produced'
              : 'the presenter voice path failed at an unproven stage'
          : 'the dialogue scene had no line to voice'
        return rejectS25DialogueWithoutHost(motivo, Boolean(anchors), {
          heldScenes, hostAttempts, acceptedScenes,
          // hRequestIds já foi completado com null até o fim do plano; o que
          // conta cenas de fato processadas é hDispositions.
          scenePosts: ctxDespacho().totalPosts, stoppedAfterScene: hDispositions.length,
        })
      }
      const hValid = hRequestIds.filter((id): id is string => id !== null)
      // KINEO-FAILFAST-2026-08-17 — o render do fundador saiu com 10s de um
      // alvo de 60s e COBROU 150cr: o saldo do fal estourou NO MEIO da fila
      // (1/7 cenas entrou, seis 403 "Exhausted balance") e o pipeline compôs
      // "o que sobrou". O guard antigo só abortava com ZERO cenas — 1/7
      // passava. Piso novo por SEGUNDOS: se as cenas aceitas não cobrem 60%
      // do plano, o render já nasceu condenado — aborta AQUI, estorna
      // automaticamente e alerta o fundador se for saldo. O custo das cenas
      // parciais já na fila é nosso (centavos), nunca do cliente.
      const hPlannedSec = plan.scenes.reduce((acc, sc) => acc + (sc.seconds || 0), 0)
      const hSubmittedSec = plan.scenes.reduce(
        (acc, sc, i) => acc + (hRequestIds[i] ? (sc.seconds || 0) : 0),
        0,
      )
      // KINEO-CONTRATO-C2-2026-08-18 — piso de submissão sobe 60%→90%: com o
      // plano agora fechando >=95% do alvo, aceitar só 60% dele de volta seria
      // reabrir a porta do vídeo curto. Falhou >10% das cenas → aborta+estorna.
      {
        // KINEO-353A.1 — H3 e Omni nao sao "hollywood". O motor gravado e o
        // que a claim resolveu no servidor.
        const c = ctxDespacho()
        c.engine = hModels.find(Boolean) ?? String(claimQuality)
        c.quality = String(claimQuality)
        c.planned = plan.scenes.length
      }
      if (hValid.length === 0 || hSubmittedSec < hPlannedSec * 0.9) {
        console.error(
          `[cinematic] hollywood FAILFAST: only ${hValid.length}/${plan.scenes.length} scenes (${hSubmittedSec}s of ${hPlannedSec}s planned) — aborting with refund${ctxDespacho().balanceExhausted ? ' (FAL BALANCE EXHAUSTED)' : ''}`,
        )
        const released = await releaseBirthClaim(ctxDespacho().balanceExhausted ? 'provider_balance_rejected' : 'provider_rejected')
        // KINEO-353A.1 — o desfecho vai para o CONTEXTO; quem grava e o
        // finalizador unico, com a Response real na mao.
        {
          const c = ctxDespacho()
          c.claimAction = released ? 'released' : 'release_failed'
          c.refundConfirmed = released
          c.planned = plan.scenes.length
        }
        if (!released) {
          return NextResponse.json(
            { error: 'No AI scenes started and your automatic refund is still being confirmed. Please retry this same generation.' },
            { status: 503 },
          )
        }
        { const estacionado = hValid.length === 0 ? await estacionarSePossivel() : null; if (estacionado) return estacionado } // KINEO-FILA-QUEDA-FAL-2810 — zero aceitas por saldo/capacidade: estaciona (cena aceita = gasto possível, segue o caminho de sempre)
        if (ctxDespacho().balanceExhausted) {
          // KINEO-FAL-SALDO-ALERTA-2026-09-28 — o fundador é avisado pelo finalizador único (finalizarDespacho).
          return NextResponse.json(
            {
              queued: true,
              error: "We're experiencing high demand right now. Nothing was charged — your credits were refunded automatically. Please try again in a few minutes.",
            },
            { status: 503 },
          )
        }
        return NextResponse.json(
          { error: 'Could not start enough scenes for a full video. Nothing was charged — please try again.' },
          { status: 502 },
        )
      }

      // KINEO-HOLLYWOOD-30-2026-07-10 — per-scene models (i2v when anchored)
      // + the anchors' ~$0.10 included in the logged TOTAL.
      logHollywoodCost(generationId, plan.scenes, {
        models: hModels,
        anchorsUsd: anchors ? ANCHORS_USD : 0,
      })
      console.log(
        `[cinematic] hollywood submitted ${hValid.length}/${plan.scenes.length} clips user=${user.id.slice(0, 8)} generationId=${generationId} anchored=${anchors ? 'yes' : 'no'} est=$${plan.estimatedCostUsd.toFixed(2)}`,
      )

      // KINEO-HOLLYWOOD-HOST-2026-07-13 — hNarrations/hVoiceoverScript moved
      // ABOVE the submit loop (the host voice is resolved from them).

      const response: Record<string, unknown> = {
        mode: 'cinematic_ai',
        freeTrial: false,
        generationId,
        prompt,
        duration,
        // KINEO-DEGRAU-2026-09-03 — `duration` acima é a EFETIVA (pode ter
        // descido). O botão apertado viaja ao lado para cliente e compose
        // saberem que a diferença foi decisão do servidor, não erro.
        requested_duration: requestedDuration,
        aspect: aspectRequested, // KINEO-VIGIA-FORMATO-2026-09-11 — quadro pedido, auditável no claim
        autofit_down: degrau?.applied === true,
        scenes: plan.scenes.map((s) => s.prompt),
        scene_captions: plan.scenes.map((s) => s.caption),
        voiceover_script: hVoiceoverScript,
        language: narrationLanguage.language, // KINEO-FILME15-FIEL-2610 — o idioma que a rota resolveu (texto > interface) viaja no claim: o compose não pode mais narrar em outra língua
        fal_request_ids: hRequestIds, // null for failed submissions
        fal_model: hModels[0] ?? HOLLYWOOD_MODELS.dialogue, // back-compat: scene-1 model
        fal_models: hModels, // parallel to fal_request_ids
        // KINEO-HOLLYWOOD-HOST-2026-07-13 — the RENDER engine per scene:
        // 'host' (presenter clip, speech baked in, timeline follows the real
        // audio seconds) | 'dialogue' | 'cinematic' | 'support'. Compose keys
        // volume/narration/caption/duration decisions off this.
        // #281 — KINEO-H3-DIALOGO-2026-08-23: o rótulo 'dialogue' volta a
        // viajar de verdade no H3 (o map dialogue→cinematic de 19/08 morreu
        // junto com o flatten). Compose vê 'dialogue' → não narra por cima,
        // não muta o clipe, e transcreve a fala nativa para a legenda.
        scene_engines: hEngines,
        // KINEO-HOLLYWOOD-RETRY-2026-08-16 — o client precisa do prompt e da
        // âncora de cada cena pra re-submeter UMA vez as que falharem no
        // fornecedor (conserto do vídeo curto de 34s).
        scene_prompts: hSubmittedPrompts, // prompt EXATO submetido (upright+era+mouth+spectacle) — retry/salvage fiéis
        scene_fal_inputs: hSceneFalInputs, // KINEO-CENA-RETRY-3010 — signed exact inputs; approved scenes never change.
        // Contrato Cena Verdadeira: so as cenas que NAO passaram limpas.
        // Vazio = todas passaram. Sem este campo o gate corrigiria no
        // escuro, e a auditoria nao teria como saber se ele ajudou ou
        // estragou — o defeito que o #353A cometeu ao instrumentar sem ligar.
        contrato_cena: contratoRelato,
        // KINEO-FIDELIDADE-2026-09-14 — cobertura da ação da narração por cena, declarada.
        fidelidade_cena: fidelidadeRelato,
        duracao_reconciliada: duracaoReconciliada,
        visual_mode: formatoVisual.modo,
        // KINEO-COERENCIA-HISTORIA-2026-09-02 — prova no claim: palavras
        // faladas do plano e quantos replans a fala curta exigiu.
        narration_words: coerenciaPalavras,
        narration_replans: coerenciaReplans,
        // KINEO-SPECTACLE-2026-08-17 — espelha a regra do submit loop: ambiente
        // só pra cena que o planner situou no mundo do narrador (environmentSheet
        // presente no prompt); b-roll de outros lugares re-tenta em t2v sem âncora.
        // KINEO-ANCORA-REAL-NO-CLAIM-2026-09-15 — Omni 8a519488 (15/09): a cena 6 falhou no fal, a retomada
        // (retry-hollywood-scene) exige image_url e o claim guardava null (só retrato/ambiente) → 409 e
        // filme perdido. Agora vai a âncora que REALMENTE foi ao fal (still FLUX por cena inclusive).
        scene_anchor_urls: plan.scenes.map((s, i) => {
          if (hSceneAnchors[i]) return hSceneAnchors[i]
          if (!anchors) return null
          if (s.type === 'dialogue') return anchors.portraitUrl
          const sig = (plan.environmentSheet ?? '').trim().toLowerCase().slice(0, 24)
          return sig.length > 8 && s.prompt.toLowerCase().includes(sig) ? anchors.environmentUrl : null
        }),
        scene_narrations: hNarrations, // TTS text per scene (null = native audio only)
        // For host scenes these are the MEASURED TTS seconds (0.1s precision),
        // overwritten in the submit loop — not the planner's 5|10 estimate.
        scene_seconds: plan.scenes.map((s) => s.seconds),
        // KINEO-HOLLYWOOD-21-2026-07-10 (bug b) — the EXACT spoken line per
        // dialogue scene (null for the rest), parallel to fal_request_ids.
        // Compose uses it to caption dialogue scenes with the REAL speech.
        // #281 — KINEO-H3-DIALOGO-2026-08-23: com o diálogo nativo religado,
        // o H3 volta a mandar a fala exata da cena (compose a usa para a
        // legenda lipsync via Whisper, igual Kling 3).
        scene_dialogues: plan.scenes.map((s) => (s.type === 'dialogue' && s.dialogueLine ? s.dialogueLine : null)),
        // KINEO-VOZ-NA-BOCA-2026-09-11 — a voz pinada viaja no claim assinado: o
        // compose narra o b-roll com EXATAMENTE a voz que falou na boca do
        // personagem, sem re-resolver por palavras-chave (que ignoram a ficha).
        host_voice: hostVoice ? { persona_id: hostVoice.personaId, voice: hostVoice.voice, speed: hostVoice.defaultSpeed } : null,
        cost_estimate_usd: plan.estimatedCostUsd,
        // ⚠️ KINEO-H3-FIX-2026-08-19 — ESTA LINHA ERA `quality: 'cinematic_hollywood'`
        // CRAVADO, e foi o bug que travou o primeiro render H3 da história (o do
        // fundador, 22:07). A cadeia: o claim nasce com claimQuality='cinematic_h3',
        // as 8 cenas SOBEM pra fal com sucesso ($11 de fornecedor), e na hora de
        // publicar a resposta o validador de assinatura compara response.quality
        // com claim.quality → 'cinematic_hollywood' ≠ 'cinematic_h3' → recusa
        // ("response does not match provider binding") → o cliente fica preso em
        // "Submitting..." pra sempre com as cenas prontas do outro lado.
        // O validador fez o TRABALHO DELE — a resposta estava mesmo mentindo
        // sobre o que era. O erro foi meu: o quinto lugar com valor cravado que
        // a família H3 expôs num único dia.
        quality: claimQuality,
        verbatim,
        speed: parsedScript.speed,
      }
      // KINEO-SALVAGE-2026-08-17 — grava o snapshot completo pro retry
      // reaproveitar (best-effort: falha aqui nunca afeta o render).
      if (salvageDb) {
        try {
          if (qualitySnapshot) response.quality_snapshot = readFilmQualitySnapshot(qualitySnapshot) // KINEO-QUALIDADE-TODOS-MOTORES-2910
          await salvageDb.from('hollywood_resume').upsert({
            user_id: user.id,
            fingerprint: salvageFp,
            generation_id: generationId,
            response,
            request_ids: hRequestIds,
            models: hModels,
            created_at: new Date().toISOString(),
          })
        } catch (e) {
          console.warn('[cinematic] salvage persist falhou:', e instanceof Error ? e.message : String(e))
        }
      }
      // KINEO-VIGIA-LEDGER-2026-09-11 — igual ao caminho clássico: o desfecho
      // financeiro alcançado vai ao contexto; quem grava é o finalizador.
      { const c = ctxDespacho(); c.claimAction = 'published' }
      return publishCinematicResponse(response, hRequestIds, hModels)
    }
    // ── end KINEO-HOLLYWOOD-2026-07-09 ──────────────────────────────────────

    // ═══ KINEO-KLING25-PLANOS-5S-2026-09-28 — os segundos de CADA plano do Kling 2.5, agora que as cenas existem ═══
    // Verbatim em prosa: o plano acima já decidiu (cada bloco cabe o seu plano). Roteiro marcado: a cena cuja fala
    // ATRIBUÍDA (do início dela ao início da próxima na narração) não cabe em 4,84 s no passo de planejamento nasce com
    // 10 s. Modo IA: 5 s por plano; se não cobre a imagem necessária, os planos com mais fala passam a 10 s. Viaja na cena
    // (`clipSeconds`) até o payload (buildFalInput → duration '5'|'10'), o claim assinado (`clip_seconds` e
    // `clip_word_starts`) e o compose (plano de 5 s nunca esticado; cada plano entra quando a sua fala começa).
    let kling25ClipSeconds: number[] | null = null
    let kling25Passo = 0
    if (wantsKling && kling25Footage > 0 && scenes.length > 0) {
      const narracaoDoFilme = verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' ') // ≡ voiceoverScript da resposta
      const palavrasDoFilme = narrationWordCount(narracaoDoFilme)
      const inicios = kling25SceneWordStarts(narracaoDoFilme, scenes.map((s) => s.voiceover))
      const atribuidas = inicios.map((a, i) => (i + 1 < inicios.length ? inicios[i + 1] : palavrasDoFilme) - a)
      kling25Passo = kling25PlanPace(narrationRate.wordsPerSecond, palavrasDoFilme)
      const segundos = scenes.every((s) => s.clipSeconds === 5 || s.clipSeconds === 10)
        ? scenes.map((s) => s.clipSeconds as number)
        : kling25SceneSeconds(scenes.map((s) => s.voiceover), kling25Footage, { wordCounts: atribuidas, fitFirst: verbatim, fitWords: kling25WordsFit(5, kling25Passo) })
      kling25ClipSeconds = segundos
      scenes = scenes.map((s, i) => ({ ...s, clipSeconds: segundos[i] }))
      console.log(`[cinematic] KLING25-PLANOS-5S: ${scenes.length} planos [${segundos.join(',')}] = ${segundos.reduce((a, b) => a + b, 0)}s de imagem ≈ US$ ${kling25ClipsUsd(segundos).toFixed(2)} de clipe (necessário ${kling25Footage}s)`)
    }

    // ═══ [TRAVA 8.2] VEO-PLANOS-2026-09-29 — os segundos de CADA plano do Veo 3.1 no roteiro pronto ═══
    // Verbatim em prosa: o plano acima já decidiu. Roteiro marcado: a cena recebe o menor passo (4|6|8) em que a sua fala
    // ATRIBUÍDA cabe no passo de planejamento; cobertura que faltar promove do fim para trás. Modo IA: sem segundos =
    // '8s' em todas, exatamente como antes. Viaja na cena (`clipSeconds`) até o payload (buildFalInput → '4s'|'6s'|'8s'),
    // o claim assinado (`clip_seconds` e `clip_word_starts`, os campos que o Kling já assina) e o compose.
    let veoClipSeconds: number[] | null = null
    let veoPasso = 0
    if (wantsVeo && verbatim && scenes.length > 0) {
      const narracaoDoFilme = parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' ')
      const atribuicao = veoAssignedWords(narracaoDoFilme, scenes.map((s) => s.voiceover))
      veoPasso = kling25PlanPace(narrationRate.wordsPerSecond, atribuicao.total)
      const segundos = scenes.every((s) => s.clipSeconds === 4 || s.clipSeconds === 6 || s.clipSeconds === 8)
        ? scenes.map((s) => s.clipSeconds as number)
        : veoSceneSeconds(atribuicao.words, veoFilmSeconds({ durationSeconds: duration, verbatimWords: atribuicao.total, wordsPerSecond: narrationRate.wordsPerSecond }), veoPasso)
      veoClipSeconds = segundos
      scenes = scenes.map((s, i) => ({ ...s, clipSeconds: segundos[i] }))
      console.log(`[cinematic] VEO-PLANOS: ${scenes.length} planos [${segundos.join(',')}] = ${segundos.reduce((a, b) => a + b, 0)}s de imagem ≈ US$ ${veoClipsUsd(segundos).toFixed(2)} de clipe (antes: ${scenes.length} × 8 s)`)
    }

    // ═══ [TRAVA 8.2] VEO-MODO-IA-2026-09-29 — os segundos de CADA plano do Veo 3.1 no modo IA: a imagem segue a fala ═══
    // "Let AI structure my text": até aqui, sem segundos = '8s' em todas (a cena de 9 palavras pagava 8 s de imagem; a de 20
    // ficava com imagem curta). Agora cada cena do escritor recebe o menor passo 4|6|8 em que a própria fala cabe (a régua do
    // roteiro marcado, acima: min(voz, 2,3) pal/s no útil −0,16 s, folga 0,3 s); a cena cuja fala não cabe em 8 s vira 2 planos
    // na fronteira de frase/vírgula (mesma descrição visual; o eixo por índice, abaixo, muda o enquadramento) enquanto o teto
    // de 18 planos permitir — senão fica com 8 s, e o relato vai ao log e ao ensaio. Cobertura que faltar promove do fim para
    // trás. Viaja pelo MESMO caminho do verbatim: clipSeconds → buildFalInput ('4s'|'6s'|'8s') → claim assinado (clip_seconds +
    // clip_word_starts) → compose. Seedance/Kling/Sora: `wantsVeo` falso, nada roda aqui. Guardião: test-veo-modo-ia.
    let veoAiRelato: { cenas: number; planos: number; divididas: number[]; transbordam: number[]; clips_usd_before_ai: number } | null = null
    if (wantsVeo && !verbatim && scenes.length > 0) {
      const palavrasDoFilme = narrationWordCount(scenes.map((s) => s.voiceover).filter(Boolean).join(' ')) // ≡ voiceoverScript da resposta
      const plano = veoAiPlan(scenes.map((s) => s.voiceover), { footageSeconds: veoFootage, wordsPerSecond: narrationRate.wordsPerSecond, maxShots: VEO_MAX_SHOTS })
      veoPasso = plano.pace
      const cenasAntes = scenes
      scenes = plano.shots.map((p) => { const s = cenasAntes[p.scene]; return p.split ? { ...s, voiceover: p.voiceover, caption: shortCaptionFromVoiceover(p.voiceover), clipSeconds: p.seconds } : { ...s, clipSeconds: p.seconds } })
      veoClipSeconds = plano.seconds
      if (plano.divididas.length) {
        // o supervisor fala×imagem lê os índices das cenas sem descrição do modelo: reindexar para os planos
        const remapeadas = new Set<number>()
        plano.shots.forEach((p, k) => { if (cenasSemDescricaoDoModelo.has(p.scene)) remapeadas.add(k) })
        cenasSemDescricaoDoModelo.clear()
        for (const k of remapeadas) cenasSemDescricaoDoModelo.add(k)
        clipCount = scenes.length
      }
      veoAiRelato = { cenas: cenasAntes.length, planos: scenes.length, divididas: plano.divididas.map((i) => i + 1), transbordam: plano.transbordam.map((i) => i + 1), clips_usd_before_ai: veoClipsUsd(new Array<number>(Math.min(12, Math.ceil(duration / 8) + 1)).fill(8)) }
      console.log(`[cinematic] VEO-MODO-IA: ${cenasAntes.length} cenas → ${scenes.length} planos [${plano.seconds.join(',')}] = ${plano.seconds.reduce((a, b) => a + b, 0)}s de imagem ≈ US$ ${veoClipsUsd(plano.seconds).toFixed(2)} de clipe (antes: ${Math.min(12, Math.ceil(duration / 8) + 1)} × 8 s ≈ US$ ${veoAiRelato.clips_usd_before_ai.toFixed(2)}; necessário ${veoFootage}s, passo ${plano.pace} pal/s, ${palavrasDoFilme} palavras${plano.divididas.length ? `, divididas: ${veoAiRelato.divididas.join(',')}` : ''}${plano.transbordam.length ? `, transbordam em 8 s: ${veoAiRelato.transbordam.join(',')}` : ''})`)
    }

    // ═══ [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29 — os segundos de cada um dos 3 clipes do filme de 15 s ═══
    // O menor passo s de {6, 7, 8} cuja imagem útil (3 × (s − 0,16)) cobre a fala COM folga (× 1,04 + o décimo que o compose
    // arredonda — seedanceShortSpeechCapacity; revisão adversarial de 29/09: sem folga, 2 % de voz mais lenta devolvia o
    // clipe 0 no fim). Fala = palavras FALADAS ("1986" = 4) ÷ a régua mais lenta entre a da guarda (2,5 pal/s) e a da voz
    // que VAI falar (persona mais lenta, ex. onyx × 0,92 = 2,3, pede mais imagem). Verbatim: a narração do autor; modo IA: as falas
    // das cenas (≡ voiceoverScript da resposta). Viaja na cena (`clipSeconds`) até o payload (buildFalInput → duration
    // '6'|'7'|'8' no i2v e no t2v de reserva), o claim assinado (`clip_seconds` e `clip_word_starts`, os campos que o Kling
    // e o Veo já assinam) e o compose. Custo de clipe: 3 × 6 = 18 s ≈ US$ 0,47 (antes 2 × 10 = 20 s ≈ US$ 0,52); crédito
    // inalterado (creditCostForDuration('cinematic_ai', true, 15) = 7).
    let seedanceClipSeconds: number[] | null = null
    if (seedanceShortFilm && scenes.length > 0) {
      // KINEO-FILME15-PERFEITO-2610 — sentence filters run AFTER generateScenes' own
      // length check. Repair only a short AI line by append, before planning clips.
      // The final measured-audio floor is enforced by compose; estimates alone are insufficient.
      if (!verbatim) {
        const pedidos15 = planoDeAcrescimo15(scenes.map(s => s.voiceover ?? ''), narrationWordCount, narrationRate.wordsPerSecond)
        if (pedidos15.length) {
          try {
            const novas15 = await reescritaComGuarda2011(appendNarrationToTargets, pedidos15, narrationLanguage.language, prompt.slice(0, 300), 1)
            for (let i = 0; i < pedidos15.length; i++) {
              const p = pedidos15[i]
              const candidata = aceitarAcrescimo15(p.text, novas15[i])
              const fiel = filtrarFalaSemBuraco(candidata, comVocabularioDoLugar(prompt)).texto
              const aceita = aceitarAcrescimo15(p.text, fiel)
              scenes[p.index] = { ...scenes[p.index], voiceover: aceita, caption: shortCaptionFromVoiceover(aceita) }
            }
          } catch (err) { console.warn('[free15] narration append failed; measured duration remains guarded:', err instanceof Error ? err.message : String(err)) }
        }
      }
      const narracaoDoFilme = verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' ')
      const palavrasDoFilme = narrationWordCount(narracaoDoFilme)
      const fala = seedanceShortSpeechSeconds(narracaoDoFilme, narrationRate.wordsPerSecond)
      const segundos = seedanceShortClipSeconds(fala, KLING25_CLIP_LOSS_SECONDS)
      seedanceClipSeconds = scenes.map(() => segundos)
      scenes = scenes.map((s) => ({ ...s, clipSeconds: segundos }))
      if (scenes.length !== SEEDANCE_SHORT_CLIPS) console.warn(`[cinematic] SEEDANCE-15S-3X6: plano com ${scenes.length} cena(s), esperado ${SEEDANCE_SHORT_CLIPS}`)
      console.log(`[cinematic] SEEDANCE-15S-3X6: ${scenes.length} clipes de ${segundos} s = ${segundos * scenes.length}s de imagem ≈ US$ ${(segundos * scenes.length * SEEDANCE_720P_USD_PER_SECOND).toFixed(2)} (fala ≈ ${fala.toFixed(1)}s, ${palavrasDoFilme} palavras)`)
    }

    // ═══ KINEO-MONUMENTO-2026-10-13 (duração) — Seedance 1.5 (35/60/90 s): a imagem cobre a fala INTEIRA (lib/cinematic/seedanceCobreAFala.ts) ═══ [KINEO-MONUMENTO-2026-10-13 (duração)]
    // Dry-run de produção 13/10, "Drone tour of the Palace of Versailles" 35 s: 4 × 10 s = 40 s de imagem para 106 palavras ≈ 43,3 s [KINEO-MONUMENTO-2026-10-13 (duração)]
    // de fala → FAIL ("o compose repetiria cena"). O número de clipes nasce da DURAÇÃO, antes do escritor; com o vocabulário do [KINEO-MONUMENTO-2026-10-13 (duração)]
    // monumento preservado a fala passa da imagem. Regra do fundador: passar do alvo é bom, ficar abaixo é defeito, nunca amputar [KINEO-MONUMENTO-2026-10-13 (duração)]
    // a fala nem repetir cena: a cena de mais palavras vira 2 planos (fronteira de frase), o 2º com outro enquadramento, até cobrir [KINEO-MONUMENTO-2026-10-13 (duração)]
    // (teto 12). Nenhuma palavra muda. Antes do scrub, do supervisor fala×imagem, da âncora do lugar e das stills: tudo vale para os [KINEO-MONUMENTO-2026-10-13 (duração)]
    // planos novos. Fala que cabe (o controle de mistério): nada roda, cenas byte a byte. Kling 2.5/Veo/Sora/15 s têm régua própria. [KINEO-MONUMENTO-2026-10-13 (duração)]
    let seedanceCoberturaRelato: { palavras: number; fala_s: number; imagem_antes_s: number; imagem_depois_s: number; divididas: number[]; ainda_curta: boolean } | null = null // KINEO-MONUMENTO-2026-10-13 (duração)
    if (!hollywoodPath && !wantsKling && !wantsVeo && !wantsSora && !seedanceShortFilm && scenes.length > 0 && scenes.every((s) => typeof s.clipSeconds !== 'number')) { // KINEO-MONUMENTO-2026-10-13 (duração)
      const cobertura = cobrirFalaComImagem(scenes, { wordsPerSecond: narrationRate.wordsPerSecond, fazerCena: (base, fala, segundaParte) => ({ ...base, voiceover: fala, caption: shortCaptionFromVoiceover(fala), ...(segundaParte && !(base.aiPrompt ?? '').includes(SEEDANCE_COBRE_VARIACAO) ? { aiPrompt: (base.aiPrompt || base.description || base.stockSearchQuery || '') + SEEDANCE_COBRE_VARIACAO } : {}) }) }) // KINEO-MONUMENTO-2026-10-13 (duração)
      if (cobertura.cenas !== scenes) { // KINEO-MONUMENTO-2026-10-13 (duração)
        const remapeadas = new Set<number>() // KINEO-MONUMENTO-2026-10-13 (duração) — o supervisor fala×imagem lê os índices das cenas sem descrição do modelo
        cobertura.origem.forEach((o, k) => { if (cenasSemDescricaoDoModelo.has(o)) remapeadas.add(k) }) // KINEO-MONUMENTO-2026-10-13 (duração)
        cenasSemDescricaoDoModelo.clear() // KINEO-MONUMENTO-2026-10-13 (duração)
        for (const k of remapeadas) cenasSemDescricaoDoModelo.add(k) // KINEO-MONUMENTO-2026-10-13 (duração)
        scenes = cobertura.cenas // KINEO-MONUMENTO-2026-10-13 (duração)
        clipCount = scenes.length // KINEO-MONUMENTO-2026-10-13 (duração)
        seedanceCoberturaRelato = { palavras: cobertura.palavras, fala_s: cobertura.fala_s, imagem_antes_s: cobertura.imagem_antes_s, imagem_depois_s: cobertura.imagem_depois_s, divididas: cobertura.divididas, ainda_curta: cobertura.ainda_curta } // KINEO-MONUMENTO-2026-10-13 (duração)
        console.log(`[cinematic] KINEO-MONUMENTO-DURACAO: ${cobertura.palavras} palavras ≈ ${cobertura.fala_s}s de fala; imagem ${cobertura.imagem_antes_s}s → ${cobertura.imagem_depois_s}s (${scenes.length} clipes; divididas: ${cobertura.divididas.join(',')})${cobertura.ainda_curta ? ' — AINDA CURTA (teto/cenas curtas)' : ''}`) // KINEO-MONUMENTO-2026-10-13 (duração)
      } // KINEO-MONUMENTO-2026-10-13 (duração)
    } // KINEO-MONUMENTO-2026-10-13 (duração)
    // KINEO-VIGIA-CENARIO-2026-09-11 — antes de qualquer still ou clipe pago,
    // as TRÊS fontes de visual (descritor, GPT das cenas, plano de b-roll)
    // passam pelo filtro determinístico: nome próprio, ano/década e adjetivo
    // de época ausentes das palavras da história (tema + fala) não sobem.
    // Renders 597f8237 ("Amityville House") e c636e7a0 ("Winchester Mystery
    // House", "1910 New England farmhouse", "Nokia 3310") — a regra no prompt
    // do descritor é pedido; isto é garantia. A narração nunca é tocada.
    {
      const historia = await contextoDoFiltro(comVocabularioDoLugar(`${prompt} ${scenes.map((s) => s.voiceover ?? '').join(' ')}`)) // KINEO-META95-ASSUNTO-1910 — + o assunto traduzido; null = tradução precisava e falhou: o filtro NÃO apaga (era comVocabularioDoLugar(...) direto) [KINEO-MONUMENTO-2026-10-13]
      const cenarioRemovido: string[] = []
      if (historia === null) console.warn('[cinematic] KINEO-META95-ASSUNTO: cenario-scrub pulado (assunto em outra língua sem tradução) — nada removido dos prompts') // KINEO-META95-ASSUNTO-1910
      scenes = scenes.map((s, i) => {
        const aiPrompt = historia !== null && s.aiPrompt ? scrubInventedSetting(s.aiPrompt, historia) : null // KINEO-META95-ASSUNTO-1910 — era s.aiPrompt ? …
        const stockSearchQuery = historia !== null && s.stockSearchQuery ? scrubInventedSetting(s.stockSearchQuery, historia) : null // KINEO-META95-ASSUNTO-1910 — era s.stockSearchQuery ? …
        const description = historia !== null && s.description ? scrubInventedSetting(s.description, historia) : null // KINEO-META95-ASSUNTO-1910 — era s.description ? …
        const removidos = [...new Set([...(aiPrompt?.removed ?? []), ...(stockSearchQuery?.removed ?? []), ...(description?.removed ?? [])])]
        if (removidos.length) cenarioRemovido.push(`cena ${i + 1}: ${removidos.join(' | ')}`)
        return {
          ...s,
          ...(aiPrompt ? { aiPrompt: aiPrompt.text } : {}),
          ...(stockSearchQuery ? { stockSearchQuery: stockSearchQuery.text } : {}),
          ...(description ? { description: description.text } : {}),
        }
      })
      if (cenarioRemovido.length) console.warn(`[cinematic] cenario-scrub: lugar/epoca fora da historia removidos — ${cenarioRemovido.join(' · ')}`)
      ctxDespacho().cenarioRemovido = cenarioRemovido
    }
    // Veredito do Contrato de Cena no caminho CLASSICO, cena a cena. So as
    // que NAO passaram limpas. Vazio = todas passaram. Sem isto o gate
    // corrigiria no escuro e a auditoria nao teria como saber se ajudou ou
    // estragou — o defeito que o #353A cometeu ao instrumentar sem ligar.
    const contratoRelatoClassico: Array<{
      cena: number; antes: string; depois: string; cobertura: string
      acoes: string[]; motivo: string
      negados?: string[] // KINEO-CENA-NEGACAO-1510
    }> = []

    // Prepare ONCE, before any paid still: the still and clip must depict the
    // same corrected scene, including the opening/closing and approved look.
    {
      const visuals = scenes.map((s) => (s.aiPrompt || s.stockSearchQuery || s.description || ''))
      const closer = closingSceneVariation(visuals)
      if (closer) scenes[closer.index].aiPrompt = visuals[closer.index] + closer.suffix
    }

    // ═══ KINEO-FALA-X-IMAGEM-2026-09-16 — A CENA MOSTRA O QUE A FALA DIZ ═══
    // Fundador (16/09 noite): "os vídeos não estão coerentes, essa é a minha maior preocupação".
    // O quadro de coerência mostrou o furo do caminho clássico: narração fiel (texto 90-100),
    // imagem de outra coisa (visual 50-60): "19th-century ink pot" e "IBM typewriter" numa fala
    // sobre o mercado de trabalho indiano de 2024 (aadarshvy29); "aftermath of shattered glass"
    // numa fala em que o carro ATRAVESSA a porta do banco (lennartdenstad). Nem o scrub de
    // cenário (só ano/nome) nem o contrato de cena (5 entidades) enxergam isso.
    // Aqui, UMA chamada por filme, antes de qualquer still ou POST pago: cada cena (fala + plano)
    // volta KEEP ou REWRITE. Só o plano visual muda; a narração nunca é tocada. Falha aberta.
    // O relato vai ao evento (medição) e ao dry-run (validação a $0). Ver lib/cinematic/speechImageAlign.ts.
    let alinhamentoFalaImagem: AlignReport | null = null
    const aberturaVagaClassica0412 = typeof detectarAberturaVaga0412 === 'function' ? detectarAberturaVaga0412(scenes) : null // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412
    try {
      const alinhado = alinhamentoSemRecusa2011(await alignShotsToSpeech({
        topic: prompt,
        scenes: scenes.map((sc) => ({ voiceover: sc.voiceover ?? '', shot: sc.aiPrompt || sc.stockSearchQuery || sc.description || '' })),
        ...(typeof planoSemLugar2511 !== 'undefined' && planoSemLugar2511 ? { pistaDeClima: true } : {}), // KINEO-PLANO-SEM-LUGAR-2511 (A)
        ...(aberturaVagaClassica0412 ? { openingSubject: aberturaVagaClassica0412.temaSeguinte } : {}), // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412
      }, wantsKling ? kling25AlignBudget(scenes.length) : undefined)) // KINEO-KLING25-PLANOS-5S-2026-09-28: o dobro de cenas ganha teto de tokens e prazo proporcionais; Seedance/Veo: chamada idêntica
      if (alinhado) {
        const historiaAlinhada = await contextoDoFiltro(comVocabularioDoLugar(`${prompt} ${scenes.map((sc) => sc.voiceover ?? '').join(' ')}`)) // KINEO-META95-ASSUNTO-1910 — + o assunto traduzido; null = o plano reescrito sobe sem o scrub (era comVocabularioDoLugar(...) direto) [KINEO-MONUMENTO-2026-10-13]
        for (const c of alinhado.rewritten) {
          // [TRAVA 8.2] KLING25-DESCRICOES: cena cujo plano nasceu do fallback (sem descrição do modelo) tem fala com metáfora/CTA —
          // a reescrita do supervisor (lib compartilhada com o hollywood, por isso intocada) não pode trazê-la de volta como criatura/CTA literal.
          if (cenasSemDescricaoDoModelo.has(c.index) && hasSpeechArtifacts(c.shot)) { console.warn(`[fala-x-imagem] KLING25-DESCRICOES: reescrita da cena ${c.index + 1} recusada (criatura/CTA literal): ${c.shot.slice(0, 120)}`); continue }
          // O plano reescrito passa pelo mesmo scrub determinístico: ano/nome fora da história não sobe.
          scenes[c.index].aiPrompt = historiaAlinhada === null ? c.shot : scrubInventedSetting(c.shot, historiaAlinhada).text // KINEO-META95-ASSUNTO-1910 — era scrubInventedSetting(c.shot, historiaAlinhada).text
        }
        alinhamentoFalaImagem = alinhado.relato
        void writeServerEvent({
          name: SPEECH_IMAGE_ALIGN_EVENT,
          userId: user.id,
          path: '/api/generate-video-cinematic',
          metadata: { version: SPEECH_IMAGE_ALIGN_VERSION, engine: wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? 'sora' : 'seedance', ...alinhado.relato, states: alinhado.states, dry_run: body.dry_run === true }, // KINEO-LIVRO-DE-ESTADO
        })
        if (alinhado.rewritten.length) console.log(`[fala-x-imagem] ${alinhado.rewritten.length}/${scenes.length} cena(s) reescritas em ${alinhado.relato.ms} ms`)
      }
    } catch (e) {
      console.warn('[fala-x-imagem] falhou, planos originais seguem:', e instanceof Error ? e.message : String(e))
    }
    // KINEO-ABERTURA-SUJEITO-SEGUINTE-0412 — rede determinística pós-supervisor: cena 1 com fala vaga + entorno ainda sem o sujeito da cena 2 ganha o sujeito na 1ª frase
    if (typeof garantirSujeitoNaAbertura0412 === 'function') {
      const abGuar0412 = garantirSujeitoNaAbertura0412(scenes)
      if (abGuar0412.corrigido && abGuar0412.novoPrompt && scenes[0]) {
        scenes[0].aiPrompt = abGuar0412.novoPrompt
        console.log(`[cinematic] KINEO-ABERTURA-SUJEITO-0412: sujeito "${abGuar0412.abertura?.temaSeguinte}" promovido na cena 1`)
      }
    }
    // KINEO-SUJEITO-TODOS-0311 [TRAVA 8.2 — fundador 03/11: "vamos pegar todos esses defeitos que já são conhecidos e arrumar todos, universalizar"] — o sujeito central do
    // KINEO-SUJEITO-TODOS-0311 — PEDIDO (o avião, a criança, a arca) em pelo menos 1 cena também na estrada clássica (Seedance/Veo/Kling 2.5): a decisão calibrada do
    // KINEO-SUJEITO-TODOS-0311 — KINEO-K4-SUJEITO-0111, a frase na frente do plano, sem corte. Corrige, nunca bloqueia; a fala não muda; sem pedido confiável nada sai.
    let sujeitoDoPedido1311: { sujeito: string; tipo: string | null } | null = null // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3) — o sujeito lido do pedido, para o plano que perde a ordem do protagonista
    if (!desenhoInfantil.ativo) {
      const falasSujeitoClassico = scenes.map((sc) => sc.voiceover ?? '')
      const pedidoSujeitoClassico = pedidoOriginalDoSujeito({ prompt: intake.text, ideiaSolta: ehIdeiaSolta({ prompt: intake.text, scriptMode: body.script_mode }) && !isSeriesContinuationPrompt(intake.text), scriptMode: body.script_mode, originalIdea: body.original_idea, falas: falasSujeitoClassico }) // KINEO-SUJEITO-TODOS-0311
      const sujeitoClassico = await sujeitoEmTodosOsMotores({ pedido: pedidoSujeitoClassico, falas: falasSujeitoClassico, planos: scenes.map((sc) => sc.aiPrompt || sc.stockSearchQuery || sc.description || ''), pessoaPermitida: !romanceAdulto.ativo, estrada: 'classica' }, leituraPronta1311()) // KINEO-SUJEITO-TODOS-0311 — nunca lança · KINEO-PROTAGONISTA-1311 (item 4): a leitura do sujeito feita antes do modo é reaproveitada (mesmo texto)
      if (sujeitoClassico) {
        if (sujeitoClassico.relato.sujeito) sujeitoDoPedido1311 = { sujeito: sujeitoClassico.relato.sujeito, tipo: sujeitoClassico.relato.tipo ?? null } // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3)
        sujeitoDoPedido1311 = sujeitoDoPedido1311 && sujeitoQueAlimentaAFicha(sujeitoClassico.relato) // KINEO-SUJEITO-DA-FALA-SEGUINTE-1711 (volta 2) [TRAVA 8.2 — aval permanente do fundador 01/11 (laço do revisor)] — o sujeito lido de uma frase SEGUINTE da narração é local: não alimenta a camada da ficha (refazerPlanoDaFicha)
        const cenaSujeito = sujeitoClassico.relato.cena
        if (sujeitoClassico.relato.corrigido && cenaSujeito !== null && scenes[cenaSujeito - 1]) { scenes[cenaSujeito - 1].aiPrompt = sujeitoClassico.planos[cenaSujeito - 1]; console.log(`[cinematic] KINEO-SUJEITO-TODOS-0311: "${sujeitoClassico.relato.sujeito}" entrou na cena ${cenaSujeito} (estrada clássica)`) } // KINEO-SUJEITO-TODOS-0311
        void writeServerEvent({ name: SUJEITO_TODOS_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', metadata: { generation_id: generationId, engine: wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? 'sora' : 'seedance', dry_run: body.dry_run === true, ...sujeitoClassico.relato, cadeia_2411: sujeitoClassico.cadeia_2411 ?? null /* KINEO-SUJEITO-CADEIA-2411 — só medida */ } }) // KINEO-SUJEITO-TODOS-0311
      }
    }
    // KINEO-MONUMENTO-2026-10-13 — o lugar real do pedido vai na frente do plano de CADA cena (nome + país + 1–2 descritores [KINEO-MONUMENTO-2026-10-13]
    // verdadeiros) e os negativos óbvios no fim — depois do scrub e do supervisor, antes do prompt final que alimenta o still [KINEO-MONUMENTO-2026-10-13]
    // e o clipe. 608449fe: a cena 7 subiu "Wide establishing shot, reflecting the evening sky, with boats" e o Seedance inventou o lugar. [KINEO-MONUMENTO-2026-10-13]
    // Pedido sem lugar real (lugarDoPedido null): nada roda, os planos ficam byte a byte. [KINEO-MONUMENTO-2026-10-13]
    if (lugarDoPedido) for (let i = 0; i < scenes.length; i++) scenes[i].aiPrompt = ancorarLugarNoPrompt(scenes[i].aiPrompt || scenes[i].stockSearchQuery || scenes[i].description || '', lugarDoPedido) // KINEO-MONUMENTO-2026-10-13
    if (visualLookOverride) for (const scene of scenes) {
      scene.description = visualTextForFilmLook(scene.description, visualLookOverride)
      if (scene.stockSearchQuery) scene.stockSearchQuery = visualTextForFilmLook(scene.stockSearchQuery, visualLookOverride)
      if (scene.aiPrompt) scene.aiPrompt = visualTextForFilmLook(scene.aiPrompt, visualLookOverride)
    }
    // Use the paired scene text before adding style, identity, and camera wrappers.
    // Never promote a stock search hint to a new action.
    const source1412 = scenes.map(scene => scene.aiPrompt || '')
    const lines1412 = scenes.map(scene => scene.voiceover ?? '')
    // Respect authored visuals before the editor or camera has a chance to
    // see them. A literal script reclassified as a brief is not an approval.
    const preserveDirection = manualShots || !!qualidadeHerdada || !!herancaPersonagem0612 || !!body.characterId ||
      body.globalStyle !== undefined || !!privatePair || !!estrelaAtiva || !!filmCompleteId || !!seriesParentVideoId0612 ||
      (verbatimDoCliente2011 && !verbatim) || (desenhoInfantil.ativo &&
        (!verbatimDoCliente2011 || !!explicitFilmLook || (body as { voice_mode?: unknown }).voice_mode !== 'narrator' ||
          !longEditorApproval(body.prompt, body.original_idea)?.matches(lines1412)))
    const allowMissingVisuals = !preserveDirection && !verbatim && !desenhoInfantil.ativo && !customLead &&
      !faladoPedido2511 && ehStandardMultiBloco0612 && viaMultiBloco0612.ativa && isMultiBlockDuration(duration)
    const directed1412 = directNarratedShots(source1412, lines1412,
      verbatim ? parsedScript.narration : lines1412.join(' '), preserveDirection, { allowMissingVisuals })
    const classicScenePrompts = scenes.map((scene, sceneIndex) => {
      const visualPrompt = directed1412[sceneIndex] || scene.stockSearchQuery || scene.description
      const cinematicBruto = buildClassicVisualPrompt(visualPrompt, {
        ...classicVisualPolicy, eraSuffix, opening: sceneIndex === 0,
      })
      try {
        const contrato = montarContrato({
          indice: sceneIndex + 1,
          falaFinal: scene.voiceover ?? '',
          promptFinal: cinematicBruto,
          elementosProibidos: proibidosPorModo(classicVisualMode),
          palavraInteira: true, // KINEO-CONTRATO-CLASSICOS-1410 — proibido só casa palavra inteira: "ghostly"/"anchored" não perdem "host"/"anchor" (5 de 6 remoções em 30 d mutilaram o prompt)
        })
        const r = aplicarContrato(contrato)
        if (severidadeDe(r.antes.veredicto) !== 'ok' || (contrato.negados?.length ?? 0) > 0) { // KINEO-CENA-NEGACAO-1510 — cena com objeto negado também vai ao claim
          console.log(`[contrato-cena/classico] cena ${sceneIndex + 1} ${r.antes.veredicto} (cobertura=${r.antes.cobertura}) — ${r.antes.motivo}${r.acoes.length ? ` | acoes: ${r.acoes.join('; ')}` : ''}`) // KINEO-CONTRATO-CLASSICOS-1410
          contratoRelatoClassico.push({
            cena: sceneIndex + 1, antes: r.antes.veredicto, depois: r.depois.veredicto,
            cobertura: r.antes.cobertura, acoes: r.acoes, motivo: r.antes.motivo,
            ...(contrato.negados?.length ? { negados: contrato.negados } : {}), // KINEO-CENA-NEGACAO-1510
          })
        }
        return r.promptCorrigido
      } catch (e) {
        console.warn('[contrato-cena/classico] falhou, seguindo sem corrigir:', (e as Error)?.message)
        return cinematicBruto
      }
    })
      // KINEO-ROMANCE-ADULTO-2026-10-13 — romance: idade adulta nas palavras, elenco fixo na frente e o sufixo de adultos no fim de TODA cena
      // KINEO-ROMANCE-ADULTO-2026-10-13 — (o still FLUX nasce deste mesmo vetor). Antes dos eixos do Kling/Veo, que só PREFIXAM. Sem romance: o mesmo prompt.
      .map((promptDaCena) => (romanceAdulto.ativo ? aplicarRomanceAdulto(promptDaCena, romanceAdulto) : promptDaCena)) // KINEO-ROMANCE-ADULTO-2026-10-13
      .map((promptDaCena) => (desenhoInfantil.ativo ? comPersonagemInfantil(promptDaCena, desenhoInfantil.ficha) : promptDaCena)) // KINEO-BEBE-QUE-FALA-2010 — o MESMO personagem em TODA cena (o still FLUX nasce deste vetor) + a trava infantil; sem kids_cartoon, o mesmo prompt
      // ═══ KINEO-KLING25-VARIEDADE-2026-09-28 — um eixo de enquadramento por plano, SÓ no Kling 2.5 ═══
      // Fundador (28/09): "a única coisa é mais variedade de cenas" · "melhore o Kling 2.5 (...) foca em melhorar ele". Com 12
      // planos de 5 s o descritor repete enquadramento e movimento nos vizinhos apesar do pedido "do not repeat the same shot
      // type" (prompt do escritor, acima). Aqui cada plano ganha um eixo determinístico por índice (lib/cinematic/klingShots
      // kling25ApplyShotAxis: escala + ângulo + movimento, vizinhos sempre diferentes), PREFIXADO ao prompt já corrigido pelo
      // contrato de cena — nada do prompt é cortado (teto da fal 2.500 chars; corte só em fronteira de frase, cauda preservada).
      // O mesmo prompt alimenta o still FLUX (o i2v segue o enquadramento do still) e o clipe t2v. Seedance/Veo/Sora: o
      // ternário devolve o prompt de sempre, byte a byte. Guardião: scripts/test-kling25-variedade-2026-09-28.mjs.
      .map((promptDaCena, sceneIndex) => (wantsKling ? kling25ApplyShotAxis(promptDaCena, sceneIndex) : promptDaCena))
    // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o Veo 3.1 ganha o mesmo eixo determinístico por plano (veoApplyShotAxis = a rotação
    // do Kling, prefixada, nada cortado), aplicado no MESMO vetor que alimenta o still FLUX e o clipe. Fora do ternário acima
    // para o ponto do Kling ficar literal; Seedance/Sora: vetor intocado, byte a byte.
    if (wantsVeo) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = veoApplyShotAxis(classicScenePrompts[i], i)
    // KINEO-MONUMENTO-2026-10-13 — verificação em código, depois do último toque no prompt (contrato, eixos do Kling/Veo) e antes [KINEO-MONUMENTO-2026-10-13]
    // do dry-run e de qualquer still/POST: cena cujo prompt final não diz o lugar ganha a âncora de novo; o relato vai ao ensaio e ao despacho. [KINEO-MONUMENTO-2026-10-13]
    const pilotRepairs = costQuality === 'cinematic_ai' && verbatim && (aspectRequested === '9:16' || aspectRequested === '16:9') &&
      inRepairPilot(user.email, duration, promptRaw)
      ? repairDirections(classicScenePrompts, scenes.map(scene => scene.voiceover ?? ''), promptRaw)
      : null
    let monumentoRelato: { lugar: string; curado: boolean; cenas: number; com_nome: number; reparadas: number[] } | null = null // KINEO-MONUMENTO-2026-10-13
    if (lugarDoPedido) { // KINEO-MONUMENTO-2026-10-13
      const reparadas: number[] = [] // KINEO-MONUMENTO-2026-10-13
      for (let i = 0; i < classicScenePrompts.length; i++) if (!promptTemOLugar(classicScenePrompts[i], lugarDoPedido)) { classicScenePrompts[i] = `${ancoraDoLugar(lugarDoPedido)} ${classicScenePrompts[i]}`; reparadas.push(i + 1) } // KINEO-MONUMENTO-2026-10-13
      monumentoRelato = { lugar: lugarDoPedido.nome, curado: lugarDoPedido.curado, cenas: classicScenePrompts.length, com_nome: classicScenePrompts.filter((p) => promptTemOLugar(p, lugarDoPedido)).length, reparadas } // KINEO-MONUMENTO-2026-10-13
      ctxDespacho().monumento = monumentoRelato // KINEO-MONUMENTO-2026-10-13
      console.log(`[cinematic] KINEO-MONUMENTO: ${lugarDoPedido.nome} ancorado em ${monumentoRelato.com_nome}/${monumentoRelato.cenas} cena(s)${reparadas.length ? `, reparadas: ${reparadas.join(',')}` : ''}`) // KINEO-MONUMENTO-2026-10-13
    } // KINEO-MONUMENTO-2026-10-13
    // KINEO-META95-PERSONAGEM-AJUSTE-2010 — com a folha ligada, depois do último toque no prompt (contrato, eixos, monumento) e ANTES do dry-run, do still FLUX e do clipe:
    // KINEO-META95-PERSONAGEM-AJUSTE-2010 — a cena cujo visual mostra alguém e cuja FALA cita o personagem ganha a ficha (o menino da moto); a cena sem personagem e sem ninguém no
    // KINEO-META95-PERSONAGEM-AJUSTE-2010 — visual perde o "characters act naturally" e ganha "No people…" (o homem adulto da cena 1 do Dino). Desligada: o vetor fica byte a byte.
    const visuaisDoPlano15 = scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description) // KINEO-FILME15-ELENCO-2610
    const elencoFilme15 = !qualidadeHerdada && filme15RostoFixo && personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story' ? elencoDoFilme15({ elencoDoPedido: personagemElenco.elenco, visuals: visuaisDoPlano15, extrair: (texto: string) => elencoConferido(elencoDoRoteiro(texto), conferenciaElenco).elenco /* KINEO-SO-GENTE-NA-FICHA-0411 — os visuais citam "Lituya Bay": nome que a leitura não leu não volta por aqui */, completar: elencoEFigurino2411 && pedidoSemantico?.elenco ? aceitaPapelSemPista(prompt, elencoSemantico ? aceitaPapelDasCenas(prompt) : null, personagemElenco.elenco.find((f) => f.protagonista) ?? personagemElenco.elenco[0], { lingua: narrationLanguage.language, leituraBruta: pedidoSemantico.raw }) /* KINEO-ELENCO-E-FIGURINO-2411 (2) — Slocum 63cbd4d7: "the old bearded sailor" da pista virava 2º membro */ : elencoSemantico ? aceitaPapelDasCenas(prompt) : true /* KINEO-PROTAGONISTA-SEEDANCE-0111 — elenco lido pelo sentido: os visuais só acrescentam gente que o texto não escreve (o avô do pedido em PT/ES), nunca a palavra que a leitura já julgou nem bicho/criatura fora do texto */ }) : null // KINEO-FILME15-ELENCO-2610 — pedido em PT/ES: o elenco sai dos visuais (inglês) das cenas // KINEO-QUALIDADE-TODOS-MOTORES-2910
    if (elencoFilme15 && ctxDespacho().leitura2411 && pedidoSemantico?.elenco) { try { const extrair2411 = (texto: string) => elencoConferido(elencoDoRoteiro(texto), conferenciaElenco).elenco; const antes2411 = elencoSemantico ? aceitaPapelDasCenas(prompt) : null; const prot2411 = personagemElenco.elenco.find((f) => f.protagonista) ?? personagemElenco.elenco[0]; ctxDespacho().leitura2411 = medidaDaRegra2411(ctxDespacho().leitura2411, { roteiro: prompt, visuais: visuaisDoPlano15, extrair: extrair2411, elencoHoje: () => elencoDoFilme15({ elencoDoPedido: personagemElenco.elenco, visuals: visuaisDoPlano15, extrair: extrair2411, completar: antes2411 ?? true }).elenco.length, elencoSePublic: () => elencoDoFilme15({ elencoDoPedido: personagemElenco.elenco, visuals: visuaisDoPlano15, extrair: extrair2411, completar: aceitaPapelSemPista(prompt, antes2411, prot2411, { lingua: narrationLanguage.language, leituraBruta: pedidoSemantico.raw }) }).elenco.length }) } catch { /* KINEO-LEITURA-2411: medida nunca derruba o filme */ } } // KINEO-LEITURA-2411 — o que a regra de 'public' faria, calculado em cópias, SEM aplicar
    // KINEO-ELENCO-CANONICO-0112 (2/4) — UMA ficha por personagem: com a narração em inglês no singular, o papel genérico que só os visuais escreveram
    // (F5: "the young man" ao lado de "the millionaire") é o protagonista e sai do elenco (vira apelido); a espécie de quem não é gente é travada de novo
    // (idempotente) em quem os visuais acrescentaram. A troca é NO LUGAR (splice): o elenco do pedido e o do filme de 15 s continuam o mesmo array que
    // os ajustes seguintes e o ensaio do dry-run leem [revisor 01/12, item 7]. Os prompts já escritos trocam a ficha (trocarFichaNoPrompt + trocasDaFicha,
    // como a origem e a trava de estilo) e o apelido pelo protagonista, fora do texto das fichas. Desligado, nada mudou ou erro: o de antes, byte a byte.
    // KINEO-FILTROS-2-3-0112 (b) [dono 01/12 22:47] — filme de BICHO sem gente no pedido (lib/cinematic/elencoCanonico0112 pedidoSoDeBichos): os visuais das cenas
    // não põem gente no elenco do 15 s (sai o humano que não veio do autor) e, mais abaixo, todo plano leva FRASE_SO_BICHOS_0112. typeof: as fatias dos guardiões.
    const soBichos0112 = typeof pedidoSoDeBichos === 'function' && typeof elencoCanonicoLigado === 'function' && !qualidadeHerdada && elencoCanonicoLigado() && (() => { try { return pedidoSoDeBichos(`${pedidoDoCliente ?? ''}
${prompt}`, personagemElenco.elenco, { estrela: estrelaAtiva || !!estrelaFicha, leitura: pedidoSemantico /* volta 3: só com o leitor do elenco que RODOU e não leu gente */ }) } catch { return false } })()
    const genteDosVisuais0112 = soBichos0112 && elencoFilme15 ? elencoFilme15.elenco.length : 0 // volta 3: a contagem vai ao evento
    if (soBichos0112 && elencoFilme15 && typeof semGenteInventada0112 === 'function') elencoFilme15.elenco = semGenteInventada0112(elencoFilme15.elenco, personagemElenco.elenco) // volta 2: sai só quem os visuais puseram (nunca a "Lucy" lida do pedido)
    if (customLead && elencoFilme15) elencoFilme15.elenco = withOwnIdentity(elencoFilme15.elenco, customLead)
    if (typeof falantes2412 !== 'undefined' && falantes2412 && elencoFilme15) elencoFilme15.elenco = personagemElenco.elenco // KINEO-DIALOGO-VIRA-FALA-2412 — os visuais não põem mais gente no elenco de quem fala (a 3ª ficha derrubava a fala)
    const elencoDoAjuste = elencoFilme15 && elencoFilme15.elenco.length > 0 ? elencoFilme15.elenco : personagemElenco.elenco // KINEO-FILME15-ELENCO-2610
    let canonico0112: ElencoCanonico | null = null
    if (typeof elencoCanonicoLigado === 'function' && typeof travarElencoCanonico === 'function' && !qualidadeHerdada && elencoCanonicoLigado() && elencoDoAjuste.length > 0) { // typeof: as fatias que os guardiões executam (test-quem-aparece-2511) não têm a trava no escopo
      try {
        const c0112 = travarElencoCanonico(elencoDoAjuste, { textoDoPedido: `${pedidoDoCliente ?? ''}
${prompt}`, narracao: scenes.map((s) => s.voiceover ?? '').join(' '), visuais: visuaisDoPlano15.map((v) => String(v ?? '')), style: styleAnchor, semContradicao: estrelaFicha ? null : { intocaveis: [customLead?.name ?? '', ...(herancaPersonagem0612?.fichas.map((f) => f.nome) ?? [])] } /* KINEO-FICHA-SEM-CONTRADICAO-2412 — quem veio do filme anterior mantém o desenho */ })
        if (c0112.relato.contradicoes?.length) void writeServerEvent({ name: EVENTO_FICHA_SEM_CONTRADICAO_2412, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { versao: FICHA_SEM_CONTRADICAO_2412_VERSAO, generation_id: generationId, engine: body.engine, momento: 'cenas', motivos: c0112.relato.contradicoes, dry_run: body.dry_run === true } }).catch(() => false) // KINEO-FICHA-SEM-CONTRADICAO-2412 — só motivos, nunca texto do cliente
        if (c0112.apelidos.length > 0 || c0112.trocas.length > 0) {
          const pares0112 = trocasDaFicha(c0112.trocas, styleAnchor), fichas0112 = c0112.elenco.map((f) => f.canonica)
          const troca0112 = (t: string) => planoComElencoCanonico(trocarFichaNoPrompt(t, pares0112), { apelidos: c0112.apelidos, fichas: fichas0112 })
          const prompts0112 = classicScenePrompts.map(troca0112), visuais0112 = visuaisDoPlano15.map((v) => (typeof v === 'string' && v ? troca0112(v) : v)), ai0112 = scenes.map((sc) => (typeof sc.aiPrompt === 'string' && sc.aiPrompt ? troca0112(sc.aiPrompt) : sc.aiPrompt))
          elencoDoAjuste.splice(0, elencoDoAjuste.length, ...c0112.elenco) // no lugar: elencoFilme15.elenco / personagemElenco.elenco é este mesmo array
          for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = prompts0112[i]
          for (let i = 0; i < visuaisDoPlano15.length; i++) visuaisDoPlano15[i] = visuais0112[i]
          scenes.forEach((sc, i) => { if (typeof ai0112[i] === 'string') sc.aiPrompt = ai0112[i] })
          console.log(`[personagem] gen=${generationId} KINEO-ELENCO-CANONICO-0112: ${c0112.apelidos.length} ficha(s) fundida(s) no protagonista, ${c0112.trocas.length} com a espécie travada`)
        }
        canonico0112 = c0112
      } catch (erro) { canonico0112 = null; console.warn('[cinematic] KINEO-ELENCO-CANONICO-0112 (2/4) falhou, elenco de antes:', erro instanceof Error ? erro.message : String(erro)) }
    }
    // KINEO-QUEM-APARECE-2511 [CEO 25/11, desenho aprovado] — UMA leitura diz, por plano, quem do elenco está visível (o marcador do autor e a fala mandam; o nosso
    // visual é contexto). Só a casa exata, com o elenco do ajuste. Falhou, prazo de 6 s, fora do esquema, ou 'off'/cliente = presenca2511 null = a main de hoje, byte a byte.
    const chamadaQuemAparece2511: ChamadaDePresenca | null = quemApareceLigado(QUEM_APARECE_2511, user.email) && !qualidadeHerdada && elencoDoAjuste.length > 0 && scenes.length > 0
      ? await lerQuemAparece(elencoDoAjuste, scenes.map((s) => ({ fala: s.voiceover ?? '', marcador: verbatim && parsedScript.hasMarkers ? s.stockSearchQuery ?? '' : '', visual: s.aiPrompt || s.description || '' })))
      : null
    // quem a main põe em cada plano (o protagonista forçado e quem a cena de hoje põe): o piso, o relato e o A2 leem daqui
    const protQuemAparece2511 = (elencoFilme15?.elenco.find((x) => x.protagonista) ?? elencoFilme15?.elenco[0] ?? elencoDoAjuste.find((x) => x.protagonista) ?? elencoDoAjuste[0])?.nome ?? null
    const hojeQuemAparece2511: string[][] | null = chamadaQuemAparece2511?.presenca ? (() => { const forcadas = elencoFilme15 && elencoFilme15.elenco.length > 0 ? protagonistaEmTodaCena({ visuals: visuaisDoPlano15, elenco: elencoFilme15.elenco, porNome: !!elencoSemantico, mostraGente: visualMostraAlguem, mostraPessoa: visualMostraPessoa }).forcadas : []
      const hoje = cenasDoElenco(visuaisDoPlano15.map((v) => v ?? ''), scenes.map((x) => x.voiceover ?? ''), elencoDoAjuste)
      return scenes.map((_, i) => [...new Set([...(hoje[i]?.nomes ?? []), ...(protQuemAparece2511 && forcadas.includes(i) ? [protQuemAparece2511] : [])])]) })() : null
    // [revisora, volta 1] o PISO: a leitura que apaga o protagonista do filme = a main; o 2º personagem só onde a main o põe ou o autor o cita pelo nome
    const pisoQuemAparece2511: PisoDaPresenca | null = chamadaQuemAparece2511?.presenca && hojeQuemAparece2511 ? pisoDaPresenca(chamadaQuemAparece2511.presenca, { protagonista: protQuemAparece2511, hoje: hojeQuemAparece2511,
      citados: citadosPeloNome(elencoDoAjuste.map((x) => x.nome), scenes.map((s) => ({ fala: s.voiceover ?? '', marcador: verbatim && parsedScript.hasMarkers ? s.stockSearchQuery ?? '' : '' }))) }) : null
    const presenca2511: PresencaDosPlanos | null = pisoQuemAparece2511?.presenca ?? null
    // os planos em que a leitura troca quem está em relação à main: o relato conta, e o A2 tira a imagem-chave do meio deles (com teto)
    const mudou2511: number[] = presenca2511 && hojeQuemAparece2511 ? scenes.map((_, i) => i).filter((i) => presenca2511.planos[i] !== null && elencoDoAjuste.some((x) => { const d = presencaDe2511(presenca2511, i, x.nome); return d !== null && d !== hojeQuemAparece2511[i].includes(x.nome) })) : []
    const protagonista15 = elencoFilme15 && elencoFilme15.elenco.length > 0 ? protagonistaEmTodaCena({ visuals: visuaisDoPlano15, elenco: elencoFilme15.elenco, porNome: !!elencoSemantico /* KINEO-PROTAGONISTA-SEEDANCE-0111 — só com o elenco semântico a cena também cita pelo nome próprio ("BRO dons…"); sem ele, o casador de sempre */, mostraGente: visualMostraAlguem /* KINEO-PROTAGONISTA-SEEDANCE-0111 — elenco semântico de duas pessoas: a cena que já mostra gente sem nome não é forçada */, mostraPessoa: visualMostraPessoa /* KINEO-PROTAGONISTA-SEEDANCE-0111 — protagonista bicho/criatura: a cena com pessoa nunca é forçada (rodada 16) */, presenca: presenca2511 /* KINEO-QUEM-APARECE-2511 */ }) : null // KINEO-FILME15-ELENCO-2610 — cena sem ninguém do elenco mostra o protagonista
    const personagemCenas = personagem.ativo && !estrelaFicha && classicVisualMode === 'character_story' && elencoDoAjuste.length > 0 ? ajustarPromptsDoElenco({ prompts: classicScenePrompts, visuals: protagonista15 ? protagonista15.visuals : scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description), falas: scenes.map((s) => s.voiceover ?? ''), elenco: elencoDoAjuste, presenca: presenca2511 /* KINEO-QUEM-APARECE-2511 */ }) : null // KINEO-META95-PERSONAGEM-AJUSTE-2010
    if (personagemCenas) { for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = personagemCenas.prompts[i]; console.log(`[personagem] gen=${generationId} cenas pela fala=${personagemCenas.cenas.filter((c) => c.pelaFala.length > 0).map((c) => c.indice + 1).join(',') || '-'} ficha no prompt=${personagemCenas.comFicha.join(',') || '-'} sem gente=${personagemCenas.semGente.join(',') || '-'}`) } // KINEO-META95-PERSONAGEM-AJUSTE-2010
    if (personagemCenas && protagonista15 && elencoFilme15) { const p15 = elencoFilme15.elenco.find((f) => f.protagonista) ?? elencoFilme15.elenco[0]; for (const i of protagonista15.forcadas) if (classicScenePrompts[i] && p15) classicScenePrompts[i] = ORDEM_DO_PROTAGONISTA(p15.canonica) + classicScenePrompts[i]; console.log(`[personagem] gen=${generationId} filme15 elenco=${elencoFilme15.origem}:${elencoFilme15.elenco.map((f) => f.nome).join('+')} protagonista forçado nas cenas=${protagonista15.forcadas.map((i) => i + 1).join(',') || '-'}`) } // KINEO-FILME15-ELENCO-2610
    // ═══ KINEO-ROMANCE-ADULTO-2026-10-13 — a moderação lê o TEXTO FINAL das cenas antes do still e do POST pago ═══
    // KINEO-ROMANCE-ADULTO-2026-10-13 — Só em pedido romântico (o risco do caso d.hein.0): omni-moderation é gratuito, 1 chamada de até 8 s,
    // KINEO-ROMANCE-ADULTO-2026-10-13 — superfície 'clip' (a do /api/generate-clip, mesma régua). O nosso sufixo de adultos sai do texto
    // KINEO-ROMANCE-ADULTO-2026-10-13 — conferido ("no children" é termo de menor e barraria romance adulto legítimo). Falha FECHADA, como
    // KINEO-ROMANCE-ADULTO-2026-10-13 — toda porta da casa: barrado ou fora do ar = claim liberado, crédito devolvido, nada gerado.
    // KINEO-ELENCO-EPOCA-2710 [TRAVA 8.2 — vai do fundador 27/10 "faz todos esses consertos de 1 a 6"] — depois do último toque da rota no prompt (contrato, eixos, monumento, folha, ordem do protagonista)
    // KINEO-ELENCO-EPOCA-2710 — e ANTES da moderação do romance (logo abaixo), do dry-run, do still FLUX e do clipe: quem a história NOMEIA e não está em prompt nenhum entra na cena cuja fala o cita
    // KINEO-ELENCO-EPOCA-2710 — (Amna, Baba Noor, Sofia, o passageiro do último trem); ano/década da história (1953) vira figurino/carros/objetos da década em toda cena; "geleia" não vira jellyfish.
    // KINEO-ELENCO-EPOCA-2710 — O texto em inglês é o original ou a tradução que contextoDoFiltro já memoiza (zero chamada nova quando o alinhamento fala×imagem já a pediu). Falha aberta: o vetor fica.
    // The author supplies the dates. A merged shot and its split sections can depict different years.
    const epocaVisual = prepararEpocaVisual({
      internal: kling4TrialCandidate && !qualidadeHerdada && isDryRunAccount(user.email),
      pedido: verbatim ? prompt : pedidoDoCliente ?? '',
      secoes: verbatim ? parsedScript.segments : [],
      falas: scenes.map(s => s.voiceover ?? ''),
    })
    let elencoEpocaRelato: RelatoElencoEpoca | null = null // KINEO-ELENCO-EPOCA-2710
    try { // KINEO-ELENCO-EPOCA-2710
      const contextoElencoEpoca = `${prompt} ${scenes.map((s) => s.voiceover ?? '').join(' ')}` // KINEO-ELENCO-EPOCA-2710
      const elencoEpoca = prepararQualidadeDoFilme({ prompts: classicScenePrompts, falas: scenes.map(s => s.voiceover ?? ''), contextoOriginal: contextoElencoEpoca, contextoFiltro: await contextoDoFiltro(contextoElencoEpoca), modo: classicVisualMode, tagFaceless: tagFacelessPresente, kidsCartoon: desenhoInfantil.ativo, style: styleAnchor, elenco: elencoDoAjuste, preservarElenco: !!qualidadeHerdada, aplicarContrato: false, origemDoElenco: origemNasCenas /* KINEO-ORIGEM-DO-ELENCO-0311 — estrada clássica: cena com gente sem ficha também diz a origem */, elencoSemantico: elencoSemantico ? { nomes: elencoSemantico.nomes, protagonista: elencoSemantico.protagonista, leitura: elencoSemantico.leitura } : conferenciaElenco /* KINEO-PROTAGONISTA-SEEDANCE-0111 — nome que o elenco semântico não leu como personagem (lugar, "Lena is gone") não é inserido // KINEO-SO-GENTE-NA-FICHA-0411 */, ...(provaDeGente ? { provaDeGente: true } : {}) /* KINEO-ELENCO-PROVA-DE-GENTE-1211 */, ...(historiaReal1411 ? { historiaReal: { anoPorExtenso: true, nomeadoNoElenco: papelEOnomeado1411 && genteNomeadaDoAutor(elencoDoAjuste), nomesNoElenco: nomesDaGenteNomeadaDoAutor(elencoDoAjuste) } } : {}) /* KINEO-HISTORIA-REAL-1411 — só dentro do escopo; fora dele a chamada fica byte a byte */, presenca: presenca2511 /* KINEO-QUEM-APARECE-2511 */ }) // KINEO-QUALIDADE-TODOS-MOTORES-2910
      for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = elencoEpoca.prompts[i] // KINEO-ELENCO-EPOCA-2710
      elencoEpocaRelato = elencoEpoca.relato; ctxDespacho().elencoEpoca = elencoEpoca.relato // KINEO-ELENCO-EPOCA-2710
      if (personagemCenas) personagemCenas.cenas = cenasDoElenco(classicScenePrompts, scenes.map(s => s.voiceover ?? ''), elencoDoAjuste, false, presenca2511 /* KINEO-QUEM-APARECE-2511 */) // KINEO-QUALIDADE-TODOS-MOTORES-2910 — final cast determines the sheet/critic targets.
      if (elencoEpoca.relato.elenco.some((e) => e.cenas_inseridas.length > 0) || elencoEpoca.relato.epoca || elencoEpoca.relato.falsos_amigos.length) console.log(`[cinematic] KINEO-ELENCO-EPOCA: texto=${elencoEpoca.relato.texto} elenco=${elencoEpoca.relato.elenco.map((e) => `${e.nome}→cenas ${e.cenas_inseridas.join(',') || (e.ja_presente ? 'já presente' : '-')}`).join(' · ') || '-'} época=${elencoEpoca.relato.epoca?.rotulo ?? '-'} (${elencoEpoca.relato.cenas_com_epoca.length} cena(s)) modernidades=${elencoEpoca.relato.modernidades.join(',') || '-'} falsos_amigos=${elencoEpoca.relato.falsos_amigos.join(',') || '-'} ordem_removida=${elencoEpoca.relato.ordem_removida.join(',') || '-'}`) // KINEO-ELENCO-EPOCA-2710
    } catch (e) { console.warn('[cinematic] KINEO-ELENCO-EPOCA falhou, prompts seguem como estavam:', e instanceof Error ? e.message : String(e)) } // KINEO-ELENCO-EPOCA-2710
    if (epocaVisual) {
      for (let i = 0; i < classicScenePrompts.length; i++) {
        classicScenePrompts[i] = aplicarEpocaVisual(classicScenePrompts[i], epocaVisual.cenas[i])
      }
    }
    if (romanceAdulto.ativo) { // KINEO-ROMANCE-ADULTO-2026-10-13
      const moderacaoRomance = await moderateContent({ surface: 'clip', stage: 'input', userId: user.id, text: textoParaModeracao(classicScenePrompts), meta: { route: 'generate-video-cinematic', check: 'final_scene_text', romance: true, version: ROMANCE_ADULTO_VERSAO, scenes: classicScenePrompts.length } }) // KINEO-ROMANCE-ADULTO-2026-10-13
      void writeServerEvent({ name: 'romance_adult_guard', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { version: ROMANCE_ADULTO_VERSAO, motivo: romanceAdulto.motivo, elenco: romanceAdulto.elenco, visual_mode: classicVisualMode, look: styleAnchor.look, scenes: classicScenePrompts.length, scenes_with_adult_suffix: classicScenePrompts.filter((p) => p.includes(ROMANCE_ADULT_SUFFIX)).length, moderation: moderacaoRomance.ok ? 'ok' : moderacaoRomance.reason, dry_run: body.dry_run === true } }) // KINEO-ROMANCE-ADULTO-2026-10-13
      if (!moderacaoRomance.ok) { // KINEO-ROMANCE-ADULTO-2026-10-13
        const devolvido = await releaseBirthClaim(`content_moderation_${moderacaoRomance.reason}_no_charge`) // KINEO-ROMANCE-ADULTO-2026-10-13
        return NextResponse.json({ error: moderationRefusalMessage(moderacaoRomance.reason), reason: `content_moderation_${moderacaoRomance.reason}`, retryable: moderacaoRomance.reason === 'unavailable', charged: false, refunded: devolvido }, { status: moderationRefusalStatus(moderacaoRomance.reason) }) // KINEO-ROMANCE-ADULTO-2026-10-13
      } // KINEO-ROMANCE-ADULTO-2026-10-13
    } // KINEO-ROMANCE-ADULTO-2026-10-13

    if (seedanceShortFilm) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = sanitizarObjetos15(classicScenePrompts[i], seedanceShortFilm) // KINEO-FILME15-PERFEITO-2610 — final visual vector, before still/clip; narration stays intact
    for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = comSuperficieSemTexto(classicScenePrompts[i]) // KINEO-CENA-PEDIDO-3010 — revisor 29/10: lousa/tela/página/placa saíam com letra inventada; a superfície vai descrita em positivo (o motor não tem negativo)
    for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = semMarcoAnacronico(classicScenePrompts[i]) // KINEO-MARCO-ANACRONICO-1111 [CEO 11/11 noite, Mona Lisa 1911] — marco construído depois da época ("its iconic glass pyramid" de 1989 numa cena de 1913) vira o que estava ali; antes das imagens-chave
    { const luzPedida = qualidadeHerdada ? null : luzDoPedido(pedidoDoCliente); if (luzPedida) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = comLuzDoPedido(classicScenePrompts[i], luzPedida) } // KINEO-LUZ-DO-PEDIDO-1111 — a luz que o cliente pediu (só a luz, nunca a frase de ação) chega a toda cena (still e clipe); 657ad797: pedido de sol pelas janelas, prova saiu à noite
    { const lugarPedido = qualidadeHerdada ? null : lugarDoPedidoDoCliente(pedidoDoCliente); if (lugarPedido) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = comLugarDoPedido(classicScenePrompts[i], lugarPedido)
      const lugarFilme = qualidadeHerdada || lugarPedido ? null : (lugarDasCenas(scenes.map((s) => s.description), pedidoDoCliente /* KINEO-LUGAR-DA-FALA-1411 — a frase do lugar para na pontuação do roteiro colado */) ?? lugarAridoDosPlanos(scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description))); /* KINEO-LUGAR-DO-ROTEIRO-1411 v2 — no roteiro colado a description é a fala; o lugar árido sai dos PLANOS (Racetrack) */ if (lugarFilme) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = comLugarDoFilme(classicScenePrompts[i], lugarFilme) } // KINEO-LUGAR-DO-PEDIDO-1111 [CEO 11/11, reprise dos 6 filmes] — o lugar que o cliente pediu (só quando o pedido cita UM lugar) chega a toda cena; 657ad797: "a stylish Johannesburg coffee shop" virou "a café"
    if (ideiaNaFicha && !qualidadeHerdada) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = comIdeiaNaCena(classicScenePrompts[i], ideiaNaFicha, { semPessoa: tagFacelessPresente }) // KINEO-IDEIA-FICHA-ASSUNTO-1211 (C) — estrada clássica (Seedance, H3 do caminho clássico, Kling 2.5, Veo, Kineo 1): pessoa e produto da ideia em todo plano, antes das imagens-chave e do clipe
    for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = relogioComPonteiros(classicScenePrompts[i]) // KINEO-RELOGIO-PONTEIROS-1111 — vizinho f2e8cffc: "clock showing 02:46" saiu ~8:40 (a proteção de texto proíbe números); o relógio vira de ponteiros apontando para a hora, mostrador sem dígitos
    // KINEO-ATRIBUTOS-DO-PEDIDO-1311 [CEO 13/11, item 3.1] — o que o PEDIDO diz do grupo e do cenário (roupa com cor, faixa de idade, clima) vai a todo plano que
    // ainda não o diz (e3c00f5c: o azul-marinho só no plano 2); antes do juiz da ficha e das imagens-chave; a conferência plano a plano vai ao evento.
    if (atributosLigados() && !qualidadeHerdada) { try { // KINEO-ATRIBUTOS-DO-PEDIDO-1311
      const atrib = atributosEmTodoPlano(classicScenePrompts, pedidoDoCliente, { ehIdeia: typeof body.original_idea === 'string' && body.original_idea.trim().length > 0 }) // KINEO-ATRIBUTOS-DO-PEDIDO-1311 — só ideia do cliente (tela ou recuperada) ou pedido de até 60 palavras; roteiro colado longo fica como está
      if (atrib.relato.mudou) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = atrib.prompts[i] // KINEO-ATRIBUTOS-DO-PEDIDO-1311
      if (atrib.relato.atributos) void writeServerEvent({ name: ATRIBUTOS_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...atrib.relato, dry_run: body.dry_run === true } }).catch(() => false) // KINEO-ATRIBUTOS-DO-PEDIDO-1311
    } catch (e) { console.warn('[cinematic] KINEO-ATRIBUTOS-DO-PEDIDO falhou, prompts seguem como estavam:', e instanceof Error ? e.message : String(e)) } } // KINEO-ATRIBUTOS-DO-PEDIDO-1311
    // KINEO-ESTADO-NEGADO-1311 [CEO 13/11, item 3.2] — a fala que nega ou desliga a coisa ("the light is dark", "the fire is cold", "railings are torn", "planes could
    // not take off") põe o ESTADO positivo e visual na frente do plano da MESMA cena; antes do juiz da ficha e das imagens-chave; todo motor da estrada clássica.
    if (estadoNegadoLigado() && !qualidadeHerdada) { try { // KINEO-ESTADO-NEGADO-1311
      const negado = estadoNegadoNoFilme(classicScenePrompts, scenes.map((s) => s.voiceover ?? '')) // KINEO-ESTADO-NEGADO-1311
      if (negado.relato.mudou) { for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = negado.prompts[i]; void writeServerEvent({ name: ESTADO_NEGADO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...negado.relato, dry_run: body.dry_run === true } }).catch(() => false) } // KINEO-ESTADO-NEGADO-1311
    } catch (e) { console.warn('[cinematic] KINEO-ESTADO-NEGADO falhou, prompts seguem como estavam:', e instanceof Error ? e.message : String(e)) } } // KINEO-ESTADO-NEGADO-1311

    // ═══ KINEO-DRYRUN-CLASSICO-2026-09-12 — O VALIDADOR DE $0 COBRE OS CLÁSSICOS ═══
    // Até 11/09 `dry_run: true` só parava a família Kling 3/H3/Omni (bloco
    // hollywood acima). Aqui, no caminho clássico (Seedance 1.5, Kling 2.5,
    // Veo), o flag entrava no evento e o pedido seguia para o POST pago: não
    // havia como testar um roteiro nesses motores sem gastar. Este é o
    // ÚLTIMO ponto antes de qualquer gasto no fornecedor (as stills FLUX do
    // Kling vêm logo abaixo; os POSTs de cena, depois). O débito antecipado
    // já foi feito → releaseBirthClaim estorna pelo mesmo caminho do FAILFAST.
    // O relatório traz a régua clássica (3,1 pal/s) e o risco que o vigia
    // mediu em 11/09: o compose reescreve o corpo fora de ±15%.
    // KINEO-JUIZ-FICHA-2710 — item 2 (filme de 15 s): o papel que veio dos VISUAIS das cenas ("the girl") também ganha as palavras do cliente, e os prompts já escritos com a canônica inventada (cláusula da ficha, ordem do protagonista) passam a dizer a literal — antes do dry-run, do still FLUX e do clipe.
    if (!qualidadeHerdada && personagem.ativo && elencoDoAjuste.length > 0) { const fichaDoPedido15 = elencoComFichaDoPedido(body.original_idea, elencoDoAjuste, { aparencia1311 }); if (fichaDoPedido15.trocas.length > 0) { elencoDoAjuste.splice(0, elencoDoAjuste.length, ...fichaDoPedido15.elenco); for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = trocarFichaNoPrompt(classicScenePrompts[i], fichaDoPedido15.trocas); console.log(`[personagem] gen=${generationId} KINEO-FICHA-DO-PEDIDO: fichas com as palavras do pedido (cenas)=${fichaDoPedido15.literais.join('+')}`) } } // KINEO-FICHA-DO-PEDIDO-0911 — o nome que só entrou no elenco pelos visuais do filme de 15 s também ganha o aposto do pedido original; ficha já literal não muda
    const fichaLiteral15 = !qualidadeHerdada && personagem.ativo && elencoDoAjuste.length > 0 ? fichaLiteralConferida(prompt, elencoDoAjuste, elencoSemantico) : null // KINEO-PROTAGONISTA-SEEDANCE-0111 — a mesma conferência da ficha semântica // KINEO-JUIZ-FICHA-2710 — idempotente: ficha já literal não muda // KINEO-QUALIDADE-TODOS-MOTORES-2910
    if (fichaLiteral15 && fichaLiteral15.trocas.length > 0) { elencoDoAjuste.splice(0, elencoDoAjuste.length, ...fichaLiteral15.elenco); for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = trocarFichaNoPrompt(classicScenePrompts[i], fichaLiteral15.trocas); console.log(`[juiz-ficha] gen=${generationId} fichas literais (cenas)=${fichaLiteral15.literais.join('+')}`) } // KINEO-JUIZ-FICHA-2710
    if (!qualidadeHerdada && personagem.ativo && elencoDoAjuste.length > 0) { const pessoa15 = elencoComPessoaDoPedido(pessoaPedida, elencoDoAjuste); if (pessoa15.trocas.length > 0) { elencoDoAjuste.splice(0, elencoDoAjuste.length, ...pessoa15.elenco); for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = trocarFichaNoPrompt(classicScenePrompts[i], pessoa15.trocas); console.log(`[personagem] gen=${generationId} KINEO-PESSOA-DO-PEDIDO: ficha com a pessoa do pedido (cenas)=${pessoa15.literais.join('+')}`) } } // KINEO-PESSOA-DO-PEDIDO-1111 — o papel que o filme de 15 s tirou dos VISUAIS ("the woman") também ganha a descrição inteira do cliente
    // KINEO-ELENCO-TRAVA-0311 — (c) o elenco da cena (inclusive o que o filme de 15 s extraiu dos VISUAIS, como "the small dog" do caso youbykh, e a ficha literal acima) com o estilo travado, ANTES da
    // KINEO-ELENCO-TRAVA-0311 — folha, do still FLUX e do clipe: a ficha antiga — e a forma que a trava de estilo do filme já reescreveu nela ("cartoon style" → o look) — vira a travada em todo prompt escrito.
    // KINEO-ORIGEM-DO-ELENCO-0311 — o elenco que só nasceu agora (o filme de 15 s lê os VISUAIS: "the weathered soldier" do Onoda) recebe a MESMA leitura, sem chamada nova; os prompts já escritos trocam a ficha pelos mesmos pares da trava.
    const origemNaCena = origemDoFilme && elencoDoAjuste.length > 0 ? elencoComOrigem(elencoDoAjuste, origemDoFilme, provaDeGente ? { nucleoVence: true } : undefined /* KINEO-ELENCO-PROVA-DE-GENTE-1211 */) : null // KINEO-ORIGEM-DO-ELENCO-0311
    if (origemNaCena && origemNaCena.trocas.length > 0) { elencoDoAjuste.splice(0, elencoDoAjuste.length, ...origemNaCena.elenco); const paresDaOrigem = trocasDaFicha(origemNaCena.trocas, styleAnchor); for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = trocarFichaNoPrompt(classicScenePrompts[i], paresDaOrigem); console.log(`[personagem] gen=${generationId} KINEO-ORIGEM-DO-ELENCO: origem nas cenas (${origemNaCena.trocas.length} ficha(s)): ${origemNaCena.decisoes.map((d) => `${d.nome}=${d.origem ?? d.motivo}`).join(', ')}`) } // KINEO-ORIGEM-DO-ELENCO-0311
    const travaEstiloDaCena = !qualidadeHerdada && elencoDoAjuste.length > 0 ? travarEstiloDoElenco(elencoDoAjuste, styleAnchor, textoDoPedido(prompt, body.original_idea)) : null // KINEO-ELENCO-TRAVA-0311
    if (travaEstiloDaCena && travaEstiloDaCena.trocas.length > 0) { elencoDoAjuste.splice(0, elencoDoAjuste.length, ...travaEstiloDaCena.elenco); const paresTravados = trocasDaFicha(travaEstiloDaCena.trocas, styleAnchor); for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = trocarFichaNoPrompt(classicScenePrompts[i], paresTravados); console.log(`[personagem] gen=${generationId} KINEO-ELENCO-TRAVA: estilo ${styleAnchor.look} travado nas cenas (${travaEstiloDaCena.trocas.length} ficha(s))`) } // KINEO-ELENCO-TRAVA-0311
    // KINEO-ELENCO-CANONICO-0112 (3/4) — depois de TODA troca de ficha do elenco da cena (pedido, literal, pessoa, origem, estilo) e antes do desenho infantil,
    // do dry-run, do still e do clipe: o descritor fixo junto da 1ª menção NUA de quem não é gente em todo plano (F4: "Kevin" só pelo nome virou homem) e,
    // no pedido de diorama/maquete sem ninguém (F2), "No human characters" + a marca da casa em todo plano. O texto das fichas no plano não muda (os
    // casadores por texto exato seguem valendo). Sem Estrela (a foto do cliente é gente). O evento leva só contagens e espécies da lista da casa.
    const semGente0112 = !qualidadeHerdada && elencoCanonicoLigado() && (() => { try { return pedidoSemGente(`${pedidoDoCliente ?? ''}
${prompt}`, elencoDoAjuste, { estrela: estrelaAtiva || !!estrelaFicha }) } catch { return false } })()
    if (canonico0112 || semGente0112) {
      const mudadas0112: number[] = []
      const fichasDoPlano0112 = elencoDoAjuste.map((f) => f.canonica)
      for (let i = 0; i < classicScenePrompts.length; i++) {
        const antes0112 = classicScenePrompts[i]
        try { classicScenePrompts[i] = planoComElencoCanonico(antes0112, { apelidos: canonico0112?.apelidos ?? [], descritores: canonico0112?.descritores ?? [], semGente: semGente0112, fichas: fichasDoPlano0112 }) } catch { classicScenePrompts[i] = antes0112 }
        if (classicScenePrompts[i] !== antes0112) mudadas0112.push(i + 1)
      }
      if (mudadas0112.length > 0 || (canonico0112 && (canonico0112.relato.fundidos > 0 || canonico0112.relato.especies.length > 0))) void writeServerEvent({ name: EVENTO_ELENCO_CANONICO_0112, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { versao: ELENCO_CANONICO_0112_VERSAO, generation_id: generationId, engine: body.engine, fundidos: canonico0112?.relato.fundidos ?? 0, especies: canonico0112?.relato.especies ?? [], descritores: canonico0112?.relato.descritores ?? 0, sem_gente: semGente0112, cenas_mudadas: mudadas0112, dry_run: body.dry_run === true } }).catch(() => false) // só contagens e espécies da lista da casa, nunca texto do cliente
    }
    if (soBichos0112 && !semGente0112) { for (let i = 0; i < classicScenePrompts.length; i++) { try { classicScenePrompts[i] = planoSoDeBichos(classicScenePrompts[i]) } catch { /* o plano fica como estava */ } } console.log(`[personagem] gen=${generationId} KINEO-FILTROS-2-3-0112: filme de bicho, sem gente (${classicScenePrompts.length} plano(s))`); void writeServerEvent({ name: EVENTO_SO_BICHOS_0112, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, engine: body.engine, planos: classicScenePrompts.length, com_frase: classicScenePrompts.filter((p) => p.startsWith('Natural animal anatomy')).length, gente_removida: Math.max(0, genteDosVisuais0112 - (elencoFilme15?.elenco.length ?? 0)) } }) } // KINEO-FILTROS-2-3-0112 (b) — volta 3: o evento grava só contagens
    if (typeof planoComCloseSemMarca0112 === 'function') for (let i = 0; i < classicScenePrompts.length; i++) { try { classicScenePrompts[i] = planoComCloseSemMarca0112(classicScenePrompts[i]) } catch { /* o plano fica como estava */ } } // KINEO-FILTROS-2-3-0112 (d) — close de relógio, placa ou documento: "Unbranded, no text, no letters."
    // KINEO-DESENHO-LEO-0111 — desenho infantil: o ÚLTIMO toque antes do dry-run, do still e do clipe — o personagem escolhido NA FRENTE de toda cena
    // KINEO-DESENHO-LEO-0111 — (o esquilo é no máximo coadjuvante), sem a cláusula "No people", e o objeto + cenário da história repetidos (a luva listrada não vira vermelha, o outono não vira neve).
    let editorCartoon15: ReturnType<typeof protectEditorCartoon15> = null
    if (desenhoInfantil.ativo) { // KINEO-DESENHO-LEO-0111
      const contextoDesenho = `${prompt} ${scenes.map((s) => s.voiceover ?? '').join(' ')}` // KINEO-DESENHO-LEO-0111 — a MESMA string do elenco/época: a tradução já memoizada, zero chamada nova
      const historiaIngles = (await contextoDoFiltro(contextoDesenho).catch(() => null)) ?? contextoDesenho // KINEO-DESENHO-LEO-0111 — o original + a tradução em inglês (a âncora lê as palavras em inglês)
      const primeiroPlano = scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description || '').find((v) => v.trim()) ?? '' // KINEO-DESENHO-LEO-0111 — história em outra língua sem tradução: vale o 1º plano (inglês)
      const ancoraDesenho = ancoraDaHistoria(`${historiaIngles} ${primeiroPlano}`) // KINEO-DESENHO-LEO-0111
      for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = travarDesenhoInfantil(classicScenePrompts[i], { personagem: desenhoInfantil.personagem, ancora: ancoraDesenho, historia: `${historiaIngles} ${primeiroPlano}` }) // KINEO-DESENHO-LEO-0111
      if (typeof protectEditorCartoon15 === 'function' && duration === 15 && styleAnchor.look === 'animated3d') {
        editorCartoon15 = protectEditorCartoon15(classicScenePrompts, {
          seconds: duration, literal: verbatimDoCliente2011, voice: (body as { voice_mode?: unknown }).voice_mode,
          // A literal request may have been reclassified as a brief. Preserve
          // the character card but never overwrite an authored visual action.
          allowMotion: verbatim && !manualShots && body.globalStyle === undefined && !body.characterId &&
            !privatePair && !estrelaAtiva && !explicitFilmLook && !filmCompleteId &&
            !seriesParentVideoId0612 && !herancaPersonagem0612 && !qualidadeHerdada,
          approved: body.prompt, original: body.original_idea, plan: planScenes,
          lines: scenes.map(s => s.voiceover ?? ''), lead: desenhoInfantil.personagem, anchor: ancoraDesenho,
        })
        if (editorCartoon15) classicScenePrompts.splice(0, classicScenePrompts.length, ...editorCartoon15.prompts)
      }
      console.log(`[cinematic] KINEO-DESENHO-LEO: protagonista=${desenhoInfantil.personagem.name} em ${classicScenePrompts.length} cena(s) · objeto=${ancoraDesenho.objeto ?? '-'} · cenário=${ancoraDesenho.cenario ?? '-'} · estação=${ancoraDesenho.estacao ?? '-'}`) // KINEO-DESENHO-LEO-0111
    } // KINEO-DESENHO-LEO-0111
    if (customLead) {
      for (let i = 0; i < classicScenePrompts.length; i++) {
        classicScenePrompts[i] = withOwnShot(classicScenePrompts[i], customLead)
      }
    }
    const editorCartoon15Ativo = !!editorCartoon15
    const fichaDoPlano15 = (i: number, f: FichaDePersonagem) => editorCartoon15?.sheetFor(i, f) ?? f
    // Leave room for the image reference added later by buildKling4TrialInput.
    // Otherwise the optional anatomy reminder can push the no-text rule out.
    const tetoAnimal0112 = editorCartoon15Ativo ? TETO_COM_A_FRASE_3011 : KLING4_PROMPT_MAX
    if (wantsKling) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = limitarPromptDoFilmeKling25(classicScenePrompts[i], i) // KINEO-QUALIDADE-TODOS-MOTORES-2910 — final still and clip share the provider-safe prompt.
    // KINEO-FICHA-ANTES-DO-RENDER-1311 [CEO 13/11, caso da Maya 28f057bc] — filme grátis do Kling 4: o juiz do plano roda AQUI, depois do ÚLTIMO toque no texto
    // (as trocas de ficha da casa e o desenho, logo acima) e antes do ensaio de $0, das imagens-chave e do 1º POST (espera até 25 s). Ele lê o texto já com os
    // planos de eixosDoFilmeGratis, como vai à fal [revisão independente 14/11, C3: antes ele julgava um texto que a rota ainda trocava]. Plano com a ficha
    // contradizendo o pedido (acusação VERIFICADA) tem a ordem do protagonista refeita com a pessoa da ideia (ou retirada).
    // Desligado, juiz 'off', prazo, erro ou sem a_ficha: o vetor fica byte a byte. lib/cinematic/fichaAntesDoRender1311.ts.
    let vereditoAntes1311: JuizPlanoVeredito | null = null, lidoPeloJuiz1311: Array<{ fala: string; prompt: string }> | null = null // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3) — o veredito de antes das imagens e o texto EXATO que ele leu (null quando um plano foi refeito)
    const fichaCortada1311 = novaFichaCortada() // KINEO-FICHA-POR-PLANO-2011 [rv21] — os planos cortados e os trechos que saíram (a trava e a folha não os devolvem)
    if (kling4TrialCandidate && fichaAntesDoRenderLigada() && !qualidadeHerdada) { // KINEO-FICHA-ANTES-DO-RENDER-1311
      try { // KINEO-FICHA-ANTES-DO-RENDER-1311
        const envioAntes1311 = planoDoEnvio({ kling4Candidato: true, kling4Input: () => (scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6)) ? buildKling4TrialInput(eixosDoFilmeGratis(classicScenePrompts, styleAnchor).map((p, i) => promptDaCenaKling4(p, styleAnchor, i, true)), [], { voiceovers: scenes.map(s => s.voiceover ?? ''), wordsPerSecond: narrationRate.wordsPerSecond }).input : null), falas: scenes.map((s) => s.voiceover ?? ''), inputs: classicScenePrompts.map((p) => ({ prompt: p })) }) // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3) — o texto que o juiz lê
        const vFicha = await esperarJuizDoPlano(iniciarJuizDoPlano({ ...envioAntes1311, engine: 'kling4', pedido: prompt, verbatim, seconds: duration, conferirCenaA2: true })) // KINEO-FICHA-ANTES-DO-RENDER-1311
        const fichaAntes = refazerPlanoDaFicha({ prompts: classicScenePrompts, veredito: vFicha, pessoaDaIdeia: ideiaNaFicha?.pessoa ?? null, sujeitoDoPedido: sujeitoDoPedido1311, cortarFicha: fichaPorPlanoLigada(FICHA_POR_PLANO_2011, isDryRunAccount(user.email)) }) // KINEO-FICHA-ANTES-DO-RENDER-1311 · (C3) o sujeito lido do pedido quando não há pessoa da ideia
        const fichaRefez1311 = fichaAntes.relato.refeitos.some((r) => r.acao !== 'nada') // KINEO-FICHA-ANTES-DO-RENDER-1311
        vereditoAntes1311 = vFicha; lidoPeloJuiz1311 = fichaRefez1311 ? null : envioAntes1311.cenas // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3) — plano refeito: o veredito é de outro texto, nunca reaproveita
        guardarFichaCortada(fichaCortada1311, classicScenePrompts, fichaAntes.relato.refeitos) // KINEO-FICHA-POR-PLANO-2011 [rv21] — antes de trocar os prompts
        if (fichaRefez1311) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = fichaAntes.prompts[i] // KINEO-FICHA-ANTES-DO-RENDER-1311
        if (vFicha) void writeServerEvent({ name: FICHA_ANTES_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...fichaAntes.relato, dry_run: body.dry_run === true } }).catch(() => false) // KINEO-FICHA-ANTES-DO-RENDER-1311
      } catch (e) { console.warn('[cinematic] KINEO-FICHA-ANTES-DO-RENDER falhou, prompts seguem como estavam:', e instanceof Error ? e.message : String(e)) } // KINEO-FICHA-ANTES-DO-RENDER-1311
    } // KINEO-FICHA-ANTES-DO-RENDER-1311
    // KINEO-FICHA-SO-ONDE-CITA-3011 [CEO 30/11, Direção do filme item 1] — passe FINAL antes do dry-run e do still: a ficha de um personagem só fica na cena cujo texto do
    // autor (fala + marcador) o cita; roteiro sem protagonista e ser não humano tipado como gente perdem a ficha de gente. Só a casa exata; 'off' e cliente = byte a byte.
    const direcaoPedida3011 = body.dry_run === true || (body as { direcao_3011?: unknown }).direcao_3011 === true // KINEO-FICHA-SO-ONDE-CITA-3011 [revisor 30/11] o render real da casa (vídeos do dia, série dos pets) só entra com o pedido explícito
    const fichaSoOndeCita3011 = fichaSoOndeCitaLigada(FICHA_SO_ONDE_CITA_3011, isDryRunAccount(user.email)) && (!isDryRunAccount(user.email) || direcaoPedida3011) && !qualidadeHerdada && elencoDoAjuste.length > 0 // KINEO-FICHA-SO-ONDE-CITA-3011 · KINEO-VIRAR-FICHA-3011: cliente entra com 'all'; a casa exata só com o pedido explícito
    const textosDoAutor3011 = (idx: ReadonlyArray<number> | null) => (idx ?? scenes.map((_, i) => i)).map((i) => idx ? { fala: parsedScript.segments[i]?.voiceover ?? '', marcador: parsedScript.segments[i]?.pexelsQuery ?? '' } : { fala: scenes[i]?.voiceover ?? '', marcador: verbatim && parsedScript.hasMarkers ? scenes[i]?.stockSearchQuery ?? '' : '' }) // KINEO-FICHA-SO-ONDE-CITA-3011
    const relato3011: { cenas: RelatoFichaSoOndeCita | null; planos: RelatoFichaSoOndeCita | null } = { cenas: null, planos: null } // KINEO-FICHA-SO-ONDE-CITA-3011
    const umRosto1012 = umRostoPorPapelLigado(UM_ROSTO_POR_PAPEL_1012, isDryRunAccount(user.email) || isInternalEmail(user.email)) // KINEO-UM-ROSTO-POR-PAPEL-1012 [CEO 09/12] — 'internal' = a casa; o relato vai em um_rosto_por_papel do ficha_so_onde_cita_3011
    const falaSemAspas3011 = falaSemAspasLigada(FALA_SEM_ASPAS_3011, isDryRunAccount(user.email)) && direcaoPedida3011 // KINEO-FALA-SEM-ASPAS-3011 — a fala ao Gemini sem aspas (o guia do Google: aspas viram legenda)
    const acaoAteOFim3011 = acaoAteOFimLigada(ACAO_ATE_O_FIM_3011, isDryRunAccount(user.email)) && (!isDryRunAccount(user.email) || direcaoPedida3011) // KINEO-ACAO-ATE-O-FIM-3011 · KINEO-VIRAR-PACOTE2-3011: cliente entra com 'all'; a casa só com o pedido explícito
    if (fichaSoOndeCita3011) { try { const r3011 = fichaSoOndeCita({ planos: classicScenePrompts, textos: textosDoAutor3011(null), elenco: elencoDoAjuste, roteiro: prompt, umRosto: umRosto1012 }); if (r3011.relato.mudou) { for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = r3011.planos[i]; for (const x of r3011.relato.sem_ficha) fichaCortada1311.indices.add(x.plano - 1) /* a trava e a folha não devolvem a ficha tirada */; fichaCortada1311.trechos.push(...r3011.relato.trechos_sem_folha) /* sem protagonista e bicho tipado como gente: sem folha */; const e3011 = elencoDepoisDoPasse(elencoDoAjuste, r3011.relato); elencoDoAjuste.splice(0, elencoDoAjuste.length, ...e3011) /* a banana com rosto na ficha do elenco */ } relato3011.cenas = r3011.relato; if (isDryRunAccount(user.email)) void writeServerEvent({ name: FICHA_SO_ONDE_CITA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...r3011.relato, dry_run: body.dry_run === true, roteiro_inicio: String(prompt ?? '').slice(0, 120), depois: [...classicScenePrompts] } }).catch(() => false) /* o "depois" que o SQL da prova lê */; if (r3011.relato.mudou) console.log(`[personagem] gen=${generationId} KINEO-FICHA-SO-ONDE-CITA-3011 cenas sem ficha=${r3011.relato.sem_ficha.map((x) => `${x.plano}:${x.motivo}`).join(',')}`) } catch (e) { console.warn('[cinematic] KINEO-FICHA-SO-ONDE-CITA-3011 falhou, prompts seguem como estavam:', e instanceof Error ? e.message : String(e)) } } // KINEO-FICHA-SO-ONDE-CITA-3011
    // [revisor 19/11, 2ª volta do A2] a montagem do envio do Kling 4 grátis é definida AQUI, antes do dry_run, com o mesmo texto de sempre: o eco do
    // ensaio (a2_ensaio) monta pelo MESMO kling4PorSecao do envio. Só definições (nada roda aqui); o envio continua chamando depois da reserva.
    const papelVisual2411 = kling4TrialCandidate && elencoEFigurinoLigado(LEITOR_DO_ELENCO_2411, user.email)
      ? prepararPapeisVisuais2411(body.original_idea, prompt) : null
    const visualParaImagemOuReserva = (texto: string) => papelVisual2411?.(texto, Infinity) ?? texto
    const kling4Sujeito: { r: Awaited<ReturnType<typeof sujeitoNoKling4>> | null } = { r: null } // KINEO-K4-SUJEITO-0111 — preenchido dentro do submit (depois da reserva); nunca lança
    // KINEO-K4-PLANO-POR-SECAO-1111 — o pedido ao Kling 4 grátis com UM plano por seção do roteiro (lib/kling4QuatroPlanos.ts), atrás do interruptor
    // KLING4_PLANO_POR_SECAO ('internal' = só a casa). Lido na hora do envio (depois do sujeito e da fala encaixada): o que vai à fal, o
    // juiz do plano e o claim leem a MESMA entrada. Sem seções provadas pelo texto → null → os 3 planos de sempre, byte a byte.
    const kling4PlanoPorSecao = planoPorSecaoLigado(KLING4_PLANO_POR_SECAO, isInternalEmail(user.email)) // KINEO-K4-PLANO-POR-SECAO-1111
    const kling4PlanoFinal = planoFinalLigado(KLING4_PLANO_FINAL, isInternalEmail(user.email)) // KINEO-K4-PLANO-FINAL-1111 — 'internal' até a nota da prova paga
    const kling4PlanoVariado = planoVariadoLigado(KLING4_PLANO_VARIADO, isInternalEmail(user.email)) // KINEO-K4-PLANO-VARIADO-1111 [CEO 11/11, alavanca 2] — 'internal' até a nota da prova paga
    // [ensaio A2 19/11] o sujeito do pedido é OBRIGATÓRIO no último plano do A2 (8 filmes perdiam o sujeito no fim). Liga DEPOIS da revisão (que vê os planos
    // sem a injeção e reescreve a última seção primeiro); o que ainda faltar entra pelo mesmo injetor (comSujeitoNaCena). Só com a descrição por seção em uso.
    const ultimoComSujeito1911 = { ligado: false }
    const DESCRICAO_DE_NOVO_TETO_MS = 60_000 // [revisor 19/11, 4ª passada] os pedidos de descrição a mais, somados, por filme
    const garantirSujeitoNoUltimo1911 = (r: { prompts: string[] }): void => { const s1911 = ultimoComSujeito1911.ligado ? kling4Sujeito.r?.obrigatorio : null; const k = r.prompts.length - 1; if (s1911 && k >= 0 && parsedScript.segments.some((x) => typeof (x as { descricao?: unknown }).descricao === 'string') && !promptMostraOSujeito(r.prompts[k], s1911) && sujeitoExigidoNoUltimo(parsedScript.segments.map((x) => x.voiceover), s1911, r.prompts[k])) r.prompts[k] = comSujeitoNaCena(r.prompts[k], s1911.frase, k) }
    const kling4PorSecao = (a: { prompts: string[]; approvedStills: (string | null)[]; timing: typeof kling4Timing }): { prompts: string[]; approvedStills: (string | null)[]; timing: typeof kling4Timing; planos: number[][] | null } => { // KINEO-K4-PLANO-POR-SECAO-1111
      const q = kling4PlanoPorSecao && verbatim && parsedScript.segments.length > scenes.length // KINEO-K4-PLANO-POR-SECAO-1111 — só quando o roteiro tem mais seções que cenas
        ? planosPorSecao({ prompts: a.prompts, stills: a.approvedStills, falas: a.timing.voiceovers, secoes: parsedScript.segments, objetoConcreto: kling4PlanoVariado }) // KINEO-K4-PLANO-POR-SECAO-1111 · KINEO-K4-PLANO-VARIADO-1111
        : null // KINEO-K4-PLANO-POR-SECAO-1111
      if (q && typeof planoSemLugarMetade0412 !== 'undefined' && planoSemLugarMetade0412) q.prompts.splice(0, q.prompts.length, ...comLugarNasMetades2511(q.prompts, q.grupos, parsedScript.segments)) // KINEO-PLANO-SEM-LUGAR-2511 (B) — a metade do molde sem "Setting:" fica no lugar do plano vizinho · KINEO-PLANO-SEM-LUGAR-METADE-0412: pela chave própria da parte B
      if (q && sujeitoAparenciaLigada() && kling4Sujeito.r?.relato.planos_com_sujeito?.length) q.prompts.splice(0, q.prompts.length, ...comSujeitoNasMetades(q.prompts, q.grupos, kling4Sujeito.r.relato.sujeito)) // KINEO-SUJEITO-APARENCIA-1311 (b) — o sujeito completo que foi a todo plano vai também a cada metade de cena
      const r = q ? { prompts: q.prompts, approvedStills: q.stills, timing: { voiceovers: q.falas, wordsPerSecond: a.timing.wordsPerSecond, pelaVoz: a.timing.pelaVoz ?? null }, planos: q.grupos } : { ...a, planos: null } // KINEO-K4-PLANO-POR-SECAO-1111
      if (typeof relato3011 !== 'undefined') relato3011.planos = null // KINEO-UM-ROSTO-POR-PAPEL-1012 — o relato dos planos é o DESTA montagem (a presença do @Image lê dele)
      if (typeof fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011) { try { const t3011 = textosDoAutor3011(q ? q.grupos.flat() : null); if (t3011.length === r.prompts.length) { const r3011 = fichaSoOndeCita({ planos: r.prompts, textos: t3011, elenco: elencoDoAjuste, roteiro: prompt, acrescentarSer: false, umRosto: typeof umRosto1012 !== 'undefined' && umRosto1012 }); if (r3011.relato.mudou) r.prompts = r3011.planos; relato3011.planos = r3011.relato } } catch (e) { console.warn('[cinematic] KINEO-FICHA-SO-ONDE-CITA-3011 (planos) falhou:', e instanceof Error ? e.message : String(e)) } } // KINEO-FICHA-SO-ONDE-CITA-3011 — a metade de cena fundida não herda a ficha que a sua seção não cita (Kling 4 e Gemini Omni, que sai deste mesmo pedido)
      if (typeof acaoAteOFim3011 !== 'undefined' && acaoAteOFim3011) r.prompts = planosComLimpezaFinalV8(r.prompts, { contaDaCasa: contaDaCasaExata2511(user.email) }) // KINEO-LIMPEZA-FINAL-V8-1012 — limpa slow pull-back/enchimento final da casa antes de FRASE_ACAO_ATE_O_FIM
      if (typeof acaoAteOFim3011 !== 'undefined' && acaoAteOFim3011) r.prompts = planosComAcaoAteOFim(r.prompts, r.timing) // KINEO-ACAO-ATE-O-FIM-3011 — vale para o Kling 4 e para o Gemini Omni, que sai deste pedido
      if (a.timing.fixedCharacter && verbatim && parsedScript.segments.length > scenes.length && !q) {
        // An unmapped script section must never be advertised as a reference shot.
        r.timing = { ...r.timing, fixedCharacter: undefined }
      } else if (a.timing.fixedCharacter) {
        // Put each planned visual ahead of repeated style/setting in the 512-character budget.
        const cues = q ? q.grupos.flat().map(i => parsedScript.segments[i]?.pexelsQuery)
          : scenes.map(s => s.description)
        r.prompts = r.prompts.map((p, i) => cues[i]?.trim() ? cues[i]!.trim() + '. ' + p : p)
        if (q) Object.assign(r.timing, { fixedCharacter: a.timing.fixedCharacter })
      }
      // Splitting a shot must preserve all three states: authored, automatic, unknown.
      if (q && typeof a.timing.manualShots === 'boolean') Object.assign(r.timing, { manualShots: a.timing.manualShots })
      if (q && a.timing.clipSeconds) Object.assign(r.timing, { clipSeconds: a.timing.clipSeconds }) // KINEO-K4-GRATIS-20S-1711 — o plano por seção leva o total do clipe (sem o campo = 15)
      if (q && a.timing.aspectRatio) Object.assign(r.timing, { aspectRatio: a.timing.aspectRatio }) // KINEO-KLING4-16X9-SEM-H3-0612 — preserva 16:9 em roteiros de 4+ seções
      if (q && a.timing.referenciaUnica) Object.assign(r.timing, { referenciaUnica: { ...a.timing.referenciaUnica, metades: q.grupos.flatMap((g) => g.map(() => g.length > 1)) } }) // KINEO-REFERENCIA-UNICA-2411 — o plano por seção leva a referência (sem o campo = o de hoje) · KINEO-REFERENCIA-UNICA-PUBLIC-2411: + quais planos são metade de cena fundida (a ficha ali é herança)
      { const ru1012 = 'referenciaUnica' in r.timing ? r.timing.referenciaUnica : undefined; if (typeof umRosto1012 !== 'undefined' && umRosto1012 && ru1012 && relato3011.planos?.um_rosto_por_papel?.sem_ficha.length) Object.assign(r.timing, { referenciaUnica: presencaSemUmRosto1012(ru1012, relato3011.planos.um_rosto_por_papel, r.prompts.length) }) } // KINEO-UM-ROSTO-POR-PAPEL-1012 — o plano que perdeu a ficha por esta regra não leva o @Image do personagem (objeto novo: a.timing fica intacto)
      const r2 = { ...r, prompts: r.prompts.map((p) => comSuperficieNoPlano(p)) } // KINEO-BALAO-SEM-LETRA-1111 [CEO 11/11] — a metade da cena fundida nasce da pista da seção depois da proteção de superfície: balão/página/tela dela ganha a frase sem letra aqui
      const r3 = kling4PlanoVariado ? { ...r2, prompts: planosComEscalaVariada(r2.prompts, r2.approvedStills).prompts } : r2 // KINEO-K4-PLANO-VARIADO-1111 — escala diferente de plano a plano (nunca dois closes seguidos); plano com imagem-chave fica como está
      // KINEO-K4-PLANO-FINAL-1111 [CEO 11/11, alavanca 1, atrás de KLING4_PLANO_FINAL] — o último plano em movimento: o momento acontece e se completa na tela,
      // sem oração que só descreve nem câmera parada, e não termina num close (salvo com imagem-chave)
      garantirSujeitoNoUltimo1911(r3) // [ensaio A2 19/11] o sujeito no último plano (só A2, depois da revisão)
      const comPlanoFinal = () => {
        if (!kling4PlanoFinal || !r3.prompts.length) return r3
        const ultimo = r3.prompts.length - 1
        const escalaAnterior = ultimo > 0 ? (escalaDoPlano(r3.prompts[ultimo - 1])?.escala ?? null) : null
        return { ...r3, prompts: r3.prompts.map((p, i) => i === ultimo ? planoFinalEmMovimento(p, { comImagemChave: Boolean(r3.approvedStills[ultimo]), escalaAnterior }) : p) }
      }
      const pronto = comPlanoFinal()
      if (papelVisual2411) pronto.timing = Object.assign({}, pronto.timing, { papelVisual2411 })
      if (epocaVisual) {
        const indices = pronto.planos?.flat()
        const continuidade = a.timing.fixedCharacter?.continuity
        const reservaDasReferencias = [a.timing.referenciaUnica?.frase, a.timing.referenciaUnica?.segundo?.frase]
          .reduce((total, frase) => total + (frase?.trim() ? Array.from(' ' + frase.trim()).length : 0), 0)
        let intermediarias = 0
        pronto.prompts = pronto.prompts.map((p, i) => {
          // Surface, shot size and final action are already present. Reserve the
          // dispatcher's exact reference text before spending any space on period.
          let referencia = ''
          if (pronto.approvedStills[0]) {
            if (!i) referencia = 'Scene 1: use the start image. '
            else if (pronto.approvedStills[i] && intermediarias < 8) referencia = `Scene ${i + 1}: use middle keyframe ${++intermediarias}. `
            else referencia = `Scene ${i + 1}: text-directed shot, no new keyframe for this scene. `
          }
          const reserva = continuidade ? Array.from(' ' + continuidade + ' Mouth closed, no speaking.').length
            : Math.max(Array.from(referencia).length, reservaDasReferencias)
          const secao = indices?.[i] ?? epocaVisual.primeirasSecoes?.[i]
          return aplicarEpocaVisual(p, indices ? epocaVisual.secoes[indices[i]] : epocaVisual.cenas[i], false,
            secao === undefined ? undefined : parsedScript.segments[secao]?.pexelsQuery, 512 - reserva)
        })
      }
      return pronto
    } // KINEO-K4-PLANO-POR-SECAO-1111
    const kling4EnvioDoFilme = () => kling4PorSecao({ prompts: kling4Prompts, approvedStills: kling4ApprovedStills, timing: kling4Timing }) // KINEO-K4-PLANO-POR-SECAO-1111 — a MESMA entrada para o juiz do plano e o claim
    // [ensaio A2 19/11] as descrições por seção completas e que CABEM: seção nula (42bcd59f, caed3456) ou que não coube em frase inteira no seu plano (o plano caía
    // na fala crua: "This shot shows only this moment: Comment.", 193e4465) é pedida de novo UMA vez, só ela (a que não coube, com o espaço do plano). Ainda
    // faltando = null: o filme fica no caminho de hoje. Nunca lança.
    const completarDescricoes1911 = async (d0: ReadonlyArray<string | null>, secoes: ReadonlyArray<{ voiceover: string; pexelsQuery: string }>, promptsDasCenas: readonly string[], falasDasCenas: readonly string[], total: PrazoDoA1A2 = prazoDoA1A2()): Promise<{ descricoes: string[] | null; pedidas: number[]; motivo: string | null }> => {
      const pedidas: number[] = []
      try {
        const n = secoes.length, d = [...d0], t0 = Date.now()
        // [revisor 19/11, 4ª passada] no máximo UM pedido a mais por seção e 2 por filme, e 60 s somados (148 s do p100 + 60 < 300 do maxDuration); passou do prazo = caminho de hoje
        const prazo = <T,>(p: Promise<T>): Promise<T> => { const resta = Math.min(DESCRICAO_DE_NOVO_TETO_MS - (Date.now() - t0), total.resta()); // [revisor 19/11] e nunca além do teto somado do A1/A2
          if (resta <= 0) total.estourou = true; if (resta <= 0) return Promise.reject(new Error('prazo')); let tm: ReturnType<typeof setTimeout> | null = null; return Promise.race([p, new Promise<T>((_, rej) => { tm = setTimeout(() => rej(new Error('prazo')), resta) })]).finally(() => { if (tm) clearTimeout(tm) }) }
        const pedir = async (alvo: number[], nota: string) => { const novas = descricoesPorSecao(await prazo(generateCinematicDescriptions(secoesParaODescritor(alvo.map((j) => secoes[j])), `${kling4DescritorForte1911 ? topicoDoDescritorA2(body.original_idea, prompt) : topicoComoDado(prompt)}${nota ? `\n\n${nota}` : ''}`, classicVisualPolicy, { numeros: alvo.map((j) => j + 1), total: n }, desenhoInfantil.ativo ? { name: desenhoInfantil.personagem.name, sheet: desenhoInfantil.personagem.sheet } : null, true, true, kling4DescritorForte1911 ? MODELO_DO_DESCRITOR_FORTE : undefined, (u) => { usosDoDescritorA2.push(u) })), alvo.length); alvo.forEach((j, k) => { if (novas[k]) d[j] = novas[k] }) }
        const nulas = d.map((x, j) => (typeof x === 'string' && x.trim().length >= 12 ? -1 : j)).filter((j) => j >= 0)
        if (nulas.length) { pedidas.push(...nulas); await pedir(nulas, '') }
        const c1 = descricoesSemRosto(descricoesCompletas(d, n), semRosto1911()) // KINEO-SEM-ROSTO-2011 — a troca da cena antes da conta do espaço
        if (!c1) return { descricoes: null, pedidas, motivo: 'descricao_nula_depois_de_pedir_de_novo' }
        const fora = secoesQueNaoCabem(promptsDasCenas, secoes.map((x, j) => ({ ...x, descricao: c1[j] })), falasDasCenas, kling4DescritorForte1911)
        if (!fora.length) return { descricoes: c1, pedidas, motivo: null }
        if (fora.some((f) => pedidas.includes(f.secao))) return { descricoes: null, pedidas, motivo: 'descricao_nao_cabe_depois_de_pedir_de_novo' } // uma vez por seção: a nula que voltou e não coube não é pedida outra vez
        pedidas.push(...fora.map((f) => f.secao))
        await pedir(fora.map((f) => f.secao), notaDoEspaco(fora.map((f) => ({ numero: f.secao + 1, espaco: f.espaco }))))
        const c2 = descricoesSemRosto(descricoesCompletas(d, n), semRosto1911()) // KINEO-SEM-ROSTO-2011
        if (!c2 || secoesQueNaoCabem(promptsDasCenas, secoes.map((x, j) => ({ ...x, descricao: c2[j] })), falasDasCenas, kling4DescritorForte1911).length) return { descricoes: null, pedidas, motivo: 'descricao_nao_cabe_depois_de_pedir_de_novo' }
        return { descricoes: c2, pedidas, motivo: null }
      } catch (e) { return { descricoes: null, pedidas, motivo: e instanceof Error && e.message === 'prazo' ? 'prazo_dos_pedidos_de_novo' : 'erro' } }
    }
    if (typeof contaDaCasaNoEnsaio2412 !== 'undefined' && contaDaCasaNoEnsaio2412) user.email = contaDaCasaNoEnsaio2412 // KINEO-DESENHO-FALA-PUBLICO-2412 — tudo já foi decidido como cliente; o relatório abaixo devolve sem gastar
    if (body.dry_run === true && isDryRunAccount(user.email)) {
      const classicReport = classicDryRunReport({
        scenes: scenes.map((s, i) => ({ voiceover: s.voiceover, prompt: classicScenePrompts[i] })),
        targetSeconds: duration,
        secondsPerClip: (wantsVeo || wantsSora) ? 8 : 10,
        verbatim,
        wordsPerSecond: narrationRate.wordsPerSecond,
        multiBloco: multiBlocoCalibrado0912, // KINEO-REGUA-MULTIBLOCO-CALIBRADA-0912 — em blocos: alvo calibrado e teto duro (fala > imagem − 0,5 s reprova)
      })
      // KINEO-KLING25-PLANOS-5S-2026-09-28 — no Kling 2.5 o ensaio refaz a conta com os segundos de CADA plano (5|10), os
      // mesmos que vão no payload pago; Seedance/Veo/Sora seguem com o relatório acima, sem mudança.
      const relatorioDoEnsaio = kling25ClipSeconds
        ? classicDryRunReport({ scenes: scenes.map((s, i) => ({ voiceover: s.voiceover, prompt: classicScenePrompts[i] })), targetSeconds: duration, secondsPerClip: 5, verbatim, wordsPerSecond: narrationRate.wordsPerSecond, sceneSeconds: kling25ClipSeconds, clipLossSeconds: KLING25_CLIP_LOSS_SECONDS, sceneFitWordsPerSecond: kling25Passo, sceneFitStrict: verbatim })
        : classicReport
      // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o ensaio do Veo mostra os planos de 4/6/8 s como mostra os do Kling (mesmo relatório,
      // segundos por cena, imagem útil, fala × plano no passo); entra por spread próprio para o ternário do Kling ficar literal.
      const relatorioVeo = veoClipSeconds
        ? classicDryRunReport({ scenes: scenes.map((s, i) => ({ voiceover: s.voiceover, prompt: classicScenePrompts[i] })), targetSeconds: duration, secondsPerClip: 8, verbatim, wordsPerSecond: narrationRate.wordsPerSecond, sceneSeconds: veoClipSeconds, clipLossSeconds: KLING25_CLIP_LOSS_SECONDS, sceneFitWordsPerSecond: veoPasso, sceneFitStrict: verbatim })
        : null
      // [TRAVA 8.2 — "vai" do 3x6] KINEO-SEEDANCE-15S-3X6-2026-09-29 — o ensaio do filme de 15 s mede a imagem pelos 3 clipes
      // de 6|7|8 s que vão no payload (útil = segundos − 0,16), não por 10 s fixos; entra por spread próprio (Kling/Veo literais).
      const relatorioSeedance = seedanceClipSeconds
        ? classicDryRunReport({ scenes: scenes.map((s, i) => ({ voiceover: s.voiceover, prompt: classicScenePrompts[i] })), targetSeconds: duration, secondsPerClip: seedanceClipSeconds[0], verbatim, wordsPerSecond: narrationRate.wordsPerSecond, sceneSeconds: seedanceClipSeconds, clipLossSeconds: KLING25_CLIP_LOSS_SECONDS })
        : null
      // KINEO-PROMPT-DO-MOTOR-1411 [revisor 14/11, item D da CEO] — o `prompt_inteiro` é o texto no ponto do ensaio; depois dele a rota ainda
      // mexe: os eixos do filme grátis, a trava da folha (a ficha em toda cena com personagem) e o corte do Kling 4. Aqui as mesmas funções, na
      // mesma ordem, sobre uma CÓPIA (nada pago, nada muda no filme). Não entram: as âncoras lidas da folha (visão paga) e o ajuste do sujeito do Kling 4.
      const motor1411 = ((): { prompts: string[]; kling4: string[] | null; etapas: string[] } => {
        let ps = [...classicScenePrompts]
        const etapas: string[] = []
        if (kling4TrialCandidate) { ps = eixosDoFilmeGratis(ps, styleAnchor); etapas.push('eixos_do_filme_gratis') }
        const ancoraNoEnsaio = (wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? null : 'seedance') !== null && CINEMATIC_ANCHOR_ENABLED
        const elencoDoEnsaio1311 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311) // KINEO-FICHA-POR-PLANO-2011 [rv21] — o ensaio segue a rota: o mesmo elenco da folha
        if (qualidadeFilme.gerarFolha && ancoraNoEnsaio && !estrelaAtiva && elencoDoEnsaio1311.length > 0) {
          for (const c of cenasDoElenco(ps, scenes.map((s) => s.voiceover ?? ''), elencoDoEnsaio1311)) if (c.nomes.length > 0 && !fichaCortada1311.indices.has(c.indice)) ps[c.indice] = garantirFichasNoPrompt(ps[c.indice], elencoDoEnsaio1311.filter((f) => c.nomes.includes(f.nome)).map(f => fichaDoPlano15(c.indice, f)))
          etapas.push('trava_da_folha_sem_ancoras_lidas')
        }
        const kling4 = kling4TrialCandidate ? ps.map((p, i) => promptDaCenaKling4(p, styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) })) : null
        if (kling4) etapas.push('corte_do_kling4_gratis')
        if (kling4 && soBichos0112 && !semGente0112) { for (let i = 0; i < kling4.length; i++) { try { kling4[i] = planoSoDeBichos(promptDaCenaKling4(semFraseSoDeBichos0112(ps[i]), styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) }), tetoAnimal0112) } catch { /* o ensaio fica como estava */ } } etapas.push('so_bichos_depois_do_corte') } // KINEO-FILTROS-2-3-0112 (b) volta 3 — o ensaio segue a rota: a frase do bicho depois do corte
        return { prompts: ps, kling4, etapas }
      })()
      // KINEO-K4-GRATIS-20S-1711 — o ensaio do fundador mede a voz como o render vai medir (uma TTS + um Whisper, centavos; a fal não é chamada)
      // e mostra o clipe que IRIA à fal: segundos, planos e custo. Sem o encaixe (que reescreve o texto) — fala acima do teto aparece como tal.
      const k4EnsaioRelato = k4GratisEnsaio && kling4TrialCandidate && motor1411.kling4 && scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6)) ? await (async () => {
        try {
          const fala = await medirFalaK4Crua({ voiceoverScript: verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' '), verbatim, scriptSpeed: parsedScript.speed, voz: vozCurta, language: narrationLanguage.language, quality: String(claimQuality), log: `gen=${generationId.slice(0, 8)} ensaio`, tetoSegundos: kling4TrialTetoDaFala(k4GratisMaxSeconds) })
          const clip = fala.cabe ? kling4TrialClipSeconds(fala.seconds, k4GratisMaxSeconds) : null
          if (acaoAteOFim3011 && motor1411.kling4) motor1411.kling4 = planosComLimpezaFinalV8(motor1411.kling4, { contaDaCasa: contaDaCasaExata2511(user.email) }) // KINEO-LIMPEZA-FINAL-V8-1012 — dry-run da casa espelha o envio real
          const entrada = clip ? ((t3011: Parameters<typeof buildKling4TrialInput>[2]) => buildKling4TrialInput(acaoAteOFim3011 ? planosComAcaoAteOFim(motor1411.kling4!, t3011) : motor1411.kling4!, [], t3011))({ voiceovers: scenes.map((s) => s.voiceover ?? ''), wordsPerSecond: narrationRate.wordsPerSecond, ...(typeof fala.seconds === 'number' && duracaoPelaVozLigada(KLING4_DURACAO_PELA_VOZ, isInternalEmail(user.email)) ? { pelaVoz: { segundosDaVoz: fala.seconds } } : {}), ...(clip > 15 ? { clipSeconds: clip } : {}) }).input : null
          return { teto_segundos: k4GratisMaxSeconds, teto_da_fala: fala.maxSeconds, fala_segundos: fala.seconds, motivo: fala.reason, motor: clip ? 'kling4' : 'reserva_ou_encaixe', clip_seconds: clip, planos_segundos: entrada ? (entrada.multi_prompt as Array<{ duration: number }>).map((p) => p.duration) : null, duration_na_fal: entrada ? entrada.duration : null, custo_previsto_usd: clip ? kling4TrialClipCostUsd(clip) : null }
        } catch (e) { return { erro: e instanceof Error ? e.message.slice(0, 200) : 'erro' } }
      })() : null // KINEO-K4-GRATIS-20S-1711
      // KINEO-DESCRITOR-FORTE-1911 (A2) — o ENSAIO DE TEXTO pela própria rota (dono 19/11: até US$ 3, só texto): com o A2 ligado para a conta (internal), o dry_run
      // monta os planos que IRIAM à fal a partir da prévia do Kling 4 acima — HOJE (o montador de sempre, sem descrição por seção) e NOVO (A2) —, julga os dois,
      // procura nome próprio, reescreve só o apontado, julga de novo e devolve tudo com tempo, tokens e custo medido. Nada vai à fal; nenhum crédito.
      const a2Ensaio1911 = kling4DescritorForte1911 && descricoesDasSecoesK4 && motor1411.kling4 ? await (async () => {
        const k4 = motor1411.kling4 as string[], falasCena = scenes.map((s) => s.voiceover ?? '')
        // [revisor 19/11, 2ª volta] o eco mostra o que IRIA à fal: o injetor do sujeito do submit e o MESMO kling4PorSecao do envio (superfície, escala variada,
        // sujeito nas metades, plano final, personagem fixo) e o buildKling4TrialInput com o timing, nos dois lados. A descrição viaja em parsedScript.segments, como
        // no envio (o dry_run devolve antes de qualquer envio: nada pago muda). Não entram: as imagens-chave (o dry_run não gera stills) e o encaixe da fala.
        const pedidoDoSujeitoEco = kling4TrialCandidate && !desenhoInfantil.ativo ? pedidoOriginalDoSujeito1911({ portao: portaoDoSujeito1911, roteiroDoEscritor: roteiroDoEscritor1911, prompt: intake.text, ideiaSolta: ehIdeiaSolta({ prompt: intake.text, scriptMode: body.script_mode }) && !isSeriesContinuationPrompt(intake.text), scriptMode: body.script_mode, originalIdea: body.original_idea, falas: falasCena }) : null
        const timingDoEco: Parameters<typeof kling4PorSecao>[0]['timing'] = { voiceovers: falasCena, wordsPerSecond: narrationRate.wordsPerSecond }
        if (k4EnsaioRelato && 'fala_segundos' in k4EnsaioRelato && typeof k4EnsaioRelato.fala_segundos === 'number' && duracaoPelaVozLigada(KLING4_DURACAO_PELA_VOZ, isInternalEmail(user.email))) timingDoEco.pelaVoz = { segundosDaVoz: k4EnsaioRelato.fala_segundos }
        if (k4EnsaioRelato && 'clip_seconds' in k4EnsaioRelato && typeof k4EnsaioRelato.clip_seconds === 'number' && k4EnsaioRelato.clip_seconds > 15) timingDoEco.clipSeconds = k4EnsaioRelato.clip_seconds
        if (ensaioPersonagemFixo && kling4TrialCandidate && classicVisualMode === 'character_story') { const reference = fixedCharacterReference(qualitySnapshot, [pedidoDoCliente, prompt].filter(Boolean).join('\n')); if (reference) timingDoEco.fixedCharacter = reference }
        const montar = async (secoes: Array<{ voiceover: string; pexelsQuery: string; descricao?: string | null }>, cenas: readonly string[] = k4) => { // cenas: as cenas do Kling 4 (a ficha reprovada muda ELAS, como no envio)
          let ps = secoes.some((x) => typeof x.descricao === 'string') ? promptsDeCenaInteira(cenas, secoes, falasCena) : [...cenas] // como o envio: só o A2 refaz a cena pela descrição
          let stills: (string | null)[] = ps.map(() => null)
          const leituraDoEco = leituraPronta1311() // a mesma leitura do sujeito que o submit reaproveita
          const rs = pedidoDoSujeitoEco ? await sujeitoNoKling4({ pedido: pedidoDoSujeitoEco, falas: falasCena, prompts: ps, stills, pessoaPermitida: !romanceAdulto.ativo }, leituraDoEco) : null // o mesmo injetor do submit
          if (rs?.relato.corrigido) { ps = [...rs.prompts]; stills = ps.map((_, i) => rs.stills[i] ?? null) }
          // daqui ao fim, síncrono: o sujeito e as seções DESTE lado e o kling4PorSecao do envio (os dois lados rodam um depois do outro)
          kling4Sujeito.r = rs
          parsedScript.segments.forEach((x, j) => { const d = secoes[j]?.descricao; if (typeof d === 'string') Object.assign(x, { descricao: d }); else delete (x as { descricao?: unknown }).descricao })
          const e = kling4PorSecao({ prompts: ps, approvedStills: stills, timing: timingDoEco })
          return { planos: (entradaDoJuiz2411(e.timing, buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)).multi_prompt as Array<{ prompt: string }>) /* KINEO-REFERENCIA-UNICA-2411 */.map((m) => m.prompt), falas: e.timing.voiceovers, sujeito: rs ? { corrigido: rs.relato.corrigido, cena: rs.relato.cena ?? null } : null, obrigatorio: rs?.obrigatorio ?? null }
        }
        const hoje = await montar(parsedScript.segments.map((x) => ({ voiceover: x.voiceover, pexelsQuery: x.pexelsQuery })))
        const t0 = Date.now(); const d0 = await descricoesDasSecoesK4; const esperaMs = Date.now() - t0
        const completas1911 = await completarDescricoes1911(d0, parsedScript.segments, k4, falasCena) // [ensaio A2 19/11] nula ou sem espaço = pedida de novo uma vez
        const d = completas1911.descricoes // [revisor 19/11, item 4] descrição incompleta = o filme fica no caminho de hoje (o ensaio mostra só o hoje)
        if (!d) return { versao: 'a2_ensaio_1911_v2', motivo: completas1911.motivo ?? 'descricoes_incompletas', caminho: 'hoje', pedidas_de_novo: completas1911.pedidas.map((j) => j + 1), descricoes: d0, hoje: { planos: hoje.planos }, ms: { espera_do_descritor: esperaMs }, custo: { descritor: custoDoUso(usosDoDescritorA2) } }
        const secoes = parsedScript.segments.map((x, j) => ({ voiceover: x.voiceover, pexelsQuery: x.pexelsQuery, descricao: d[j] ?? null }))
        let atual = await montar(secoes)
        const novo = atual
        const julgar = async (planos: string[], falas: string[], conferirCenaA2 = false) => esperarJuizDoPlano(iniciarJuizDoPlano({ conferirCenaA2, ...planoDoEnvio({ kling4Candidato: true, kling4Input: () => ({ multi_prompt: planos.map((p) => ({ prompt: p })) }), falas, inputs: [] }), ensaio: true, engine: 'kling4', pedido: prompt, verbatim, seconds: duration }, { tetoMs: A2_TETO_DO_JUIZ_MS }), A2_TETO_DO_JUIZ_MS)
        const reescrever = async (alvo: number[], nota: string) => {
          const novas = descricoesPorSecao(await generateCinematicDescriptions(secoesParaODescritor(alvo.map((j) => secoes[j])), `${topicoDoDescritorA2(body.original_idea, prompt)}\n\n${nota}`, classicVisualPolicy, { numeros: alvo.map((j) => j + 1), total: secoes.length }, desenhoInfantil.ativo ? { name: desenhoInfantil.personagem.name, sheet: desenhoInfantil.personagem.sheet } : null, true, true, MODELO_DO_DESCRITOR_FORTE, (u) => { usosDoDescritorA2.push(u) }), alvo.length)
          alvo.forEach((j, k) => { if (novas[k]) secoes[j] = { ...secoes[j], descricao: novas[k] } })
          atual = await montar(secoes)
        }
        const [vHoje, r] = await Promise.all([julgar(hoje.planos, hoje.falas), revisarPlanosA2({ planos: () => atual.planos, falas: () => atual.falas, nSecoes: secoes.length, rejulgar: true, julgar: (p, f) => julgar(p, f, true), nomes: (p) => planosComNomeProprio(p, { hoje: hoje.planos, pedido: typeof body.original_idea === 'string' ? body.original_idea : prompt }), reescrever, sujeito: (pl) => (atual.obrigatorio && sujeitoExigidoNoUltimo(parsedScript.segments.map((x) => x.voiceover), atual.obrigatorio, pl[pl.length - 1] ?? '') ? { frase: atual.obrigatorio.frase, noUltimo: promptMostraOSujeito(pl[pl.length - 1] ?? '', atual.obrigatorio) } : null), nomesDeNovo: true })])
        // [ensaio A2 19/11] nome próprio que persiste depois da reescrita = o filme volta ao caminho de hoje; senão o que vai à fal: o sujeito obrigatório no último plano
        const caiNoHoje1911 = (r.nomes_depois ?? []).length > 0 || !!r.nomes_falhou // [revisor 19/11, condição 4] checagem de nome que falha = o texto de hoje
        ultimoComSujeito1911.ligado = !caiNoHoje1911 && sujeitoDoFilme(parsedScript.segments.map((x) => x.voiceover), atual.obrigatorio) // [2º ensaio] só o sujeito do filme
        const vaiAFal = caiNoHoje1911 ? hoje : await montar(secoes)
        ultimoComSujeito1911.ligado = false
        const injetado1911 = !caiNoHoje1911 && vaiAFal.planos[vaiAFal.planos.length - 1] !== atual.planos[atual.planos.length - 1]
        const vInjetado = injetado1911 ? await julgar(vaiAFal.planos, vaiAFal.falas) : null
        // KINEO-FICHA-REPROVADA-1911 — o eco mostra a ficha que iria ao motor: antes e depois (o mesmo passo do envio, sobre os planos finais)
        // [revisor 19/11, 9ª passada] o eco faz o MESMO passo do envio: nas CENAS, e monta de novo (superfície, metades, sujeito e plano final nascem delas).
        // Antes ele cortava os planos já montados e diferia do envio em 3 de 39 filmes com ficha (a superfície que cabe depois que a ficha sai).
        const fichaEco1911 = fichaReprovadaLigada(FICHA_REPROVADA_1911, isDryRunAccount(user.email)) ? await (async () => {
          const secoesDoFinal1911 = caiNoHoje1911 ? parsedScript.segments.map((x) => ({ voiceover: x.voiceover, pexelsQuery: x.pexelsQuery })) : secoes
          const montarComCenas1911 = async (cenas: readonly string[]) => { ultimoComSujeito1911.ligado = !caiNoHoje1911 && sujeitoDoFilme(parsedScript.segments.map((x) => x.voiceover), atual.obrigatorio); try { return await montar(secoesDoFinal1911, cenas) } finally { ultimoComSujeito1911.ligado = false } }
          const fr = await fichaQueVaiAoMotor({ veredito: (vInjetado ?? (caiNoHoje1911 ? vHoje : r.vereditoFinal ?? r.veredito)) as { status?: string; falhas?: readonly string[] } | null, prompts: k4, julgarDeNovo: async (ps) => { const m = await montarComCenas1911(ps); return julgar(m.planos, m.falas) } })
          if (fr.relato.acao === 'sem_ficha') timingDoEco.fixedCharacter = referenciaSemFicha(timingDoEco.fixedCharacter)
          const m = fr.relato.acao === 'nada' ? vaiAFal : await montarComCenas1911(fr.prompts)
          return { prompts: m.planos, relato: fr.relato, limite: limiteDaImagem({ acao: fr.relato.acao, imagens: null, referencia: !!timingDoEco.fixedCharacter }) } // o dry_run não gera stills: imagens = null
        })() : null
        const juizes = [vHoje, r.veredito, r.vereditoFinal, vInjetado] as Array<JuizPlanoVeredito | null>
        const descritor = custoDoUso(usosDoDescritorA2)
        const juizUsd = juizes.reduce((n, v) => n + (typeof v?.usd === 'number' ? v.usd : 0), 0)
        return { versao: 'a2_ensaio_1911_v2', caminho: caiNoHoje1911 ? 'hoje' : 'a2', pedidas_de_novo: completas1911.pedidas.map((j) => j + 1), ultimo_sem_sujeito: r.ultimo_sem_sujeito ?? false, nomes_depois: r.nomes_depois ?? [], sujeito_injetado_no_ultimo: injetado1911, pedido: typeof body.original_idea === 'string' ? body.original_idea.slice(0, 600) : null, falas: falasCena,
          hoje: { planos: hoje.planos, juiz: vHoje }, novo: { planos: novo.planos, juiz: r.veredito }, nomes_proprios: r.nomes.map((p) => p + 1), reescritas: r.reescritas,
          final: { planos: fichaEco1911 ? fichaEco1911.prompts : vaiAFal.planos, juiz: vInjetado ?? (caiNoHoje1911 ? vHoje : r.vereditoFinal) }, ficha_reprovada: fichaEco1911 ? { ...fichaEco1911.relato, ...fichaEco1911.limite, antes: vaiAFal.planos } : null, depois_da_reescrita: { planos: atual.planos }, descricoes: secoes.map((x) => x.descricao),
          montagem: { de: 'kling4PorSecao do envio + sujeito do submit', sujeito: { hoje: hoje.sujeito, novo: novo.sujeito, final: atual.sujeito }, sem: ['imagens-chave (o dry_run não gera stills)', 'encaixe da fala'] },
          ms: { espera_do_descritor: esperaMs, descritor: usosDoDescritorA2.map((u) => u.ms), ...r.ms },
          custo: { descritor, juiz_usd: Math.round(juizUsd * 1e6) / 1e6, total_usd: Math.round((descritor.usd + juizUsd) * 1e6) / 1e6, nome_proprio: 'gpt-4o-mini sem usage devolvido (estimado < US$ 0,0003 por chamada)', sujeito_do_eco: 'gpt-4o-mini, uma leitura por montagem, sem usage devolvido' } }
      })().catch((e) => ({ erro: String(e instanceof Error ? e.message : e).slice(0, 160) })) : null
      // KINEO-FALA-NO-ENSAIO-2611 [CEO 26/11] — com voice_mode 'characters', o ensaio diz se o filme sairia FALADO (o bloco da fala mora no envio, depois daqui):
      // as mesmas peças do envio sobre o elenco já calculado; a chave do motor lida como no envio (tentarGemini2511). Sem o pedido falado: nenhuma chave nova na resposta.
      const fala2611 = typeof ensaioDaFala2611 === 'function' && vozPedida2511(body) === 'personagens' ? await (async () => {
        try {
          const motor = typeof motorDoFilmeGratis2511 === 'function' ? await motorDoFilmeGratis2511(cinematicAdmin) : null
          const gemini = motor !== 'kling4' && motor !== 'reserva' && (motor === 'gemini' || geminiNaEsteiraLigado(GEMINI_NA_ESTEIRA_2511, user.email))
          return { ...ensaioDaFala2611({ pedida: true, ligada: falaDosPersonagensLigada(FALA_DOS_PERSONAGENS_2511, user.email), ingles: narrationLanguage.language === 'en', gemini, ...(typeof bichoDoFilme2412 !== 'undefined' && bichoDoFilme2412 ? { bicho: true } : {}) /* KINEO-BICHO-FALA-2412 */,
            estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, falasDosPlanos: scenes.map((sc) => sc.voiceover ?? ''), elenco: personagemElenco.elenco, mencionaPessoaReal: mentionsRealPerson, descritos: typeof descritos2611 !== 'undefined' ? descritos2611 : [] }),
            motor_da_chave: motor, casting: personagemElenco.casting }
        } catch (e) { return { versao: 'fala_no_ensaio_2611_v1', veredito: 'FAIL' as const, modo: 'narrado' as const, motivo: 'erro', erro: String(e instanceof Error ? e.message : e).slice(0, 160) } }
      })() : null
      const refunded = await releaseBirthClaim('dry_run_no_charge')
      const ensaio0212 = porta0212 ? await (async () => { // KINEO-FILME-15S-SEM-H3-0212 — o ensaio diz a porta e a ordem dos motores (leituras grátis: a chave e o contador do dia; nenhum POST)
        const chave = await motorDoFilmeGratis2511(cinematicAdmin).catch(() => null)
        const usados = await kling4DaPortaHoje0212(cinematicAdmin)
        const ordem = ordemDaPorta0212(chave, geminiNaEsteiraLigado(GEMINI_NA_ESTEIRA_2511, user.email), kling4DaPortaCabe0212(usados))
        const planoCabe = scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6))
        return { versao: FILME_15S_SEM_H3_0212_VERSAO, chave: FILME_15S_SEM_H3_0212, porta: porta0212, motor_previsto: planoCabe ? ordem[0] : 'h3_max_turbo', ordem: planoCabe ? ordem : ['h3_max_turbo'], plano_cabe: planoCabe,
          condicao: 'a voz medida no render precisa caber em 15,5 s; senão a reserva H3', kling4_hoje: usados, chave_do_motor: chave, creditos: cost, razao_do_gratis: 'nao_toca' }
      })() : null
      const ensaioFatia16s0612 = relatoEnsaioFatia16s0612({ casaExata: casaExata0212, duration, aspecto: aspectRequested, porta0212: porta0212Base, fatia: fatia16s0612, cenasCurtas: motor1411.kling4 ?? motor1411.prompts }) // KINEO-FATIA-16S-SEM-H3-0612
      const falaMedidaEnsaio0712: number | null = // KINEO-ASSINANTE-SEM-H3-0712 [ASSINANTE-SEM-H3-PLANO-NAO-VALE-NA-PORTA-DA-CASA-0812] — usa a fala medida quando existe (ou mede na porta da casa como o k4_gratis_ensaio, $0 fal)
        k4EnsaioRelato && 'fala_segundos' in k4EnsaioRelato && typeof k4EnsaioRelato.fala_segundos === 'number' && Number.isFinite(k4EnsaioRelato.fala_segundos)
          ? k4EnsaioRelato.fala_segundos
          : casaExata0212 && duration === 15 && assinanteSemH3Ligado0712({ casaExata: casaExata0212, porta: porta0212 })
            ? await medirFalaK4Crua({
                voiceoverScript: verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' '),
                verbatim,
                scriptSpeed: parsedScript.speed ?? (velocidadeFixadaParaMedir({ candidato: true, verbatim, speed: parsedScript.speed }) ? 1 : undefined),
                voz: vozCurta,
                language: narrationLanguage.language,
                quality: String(claimQuality),
                log: `gen=${generationId.slice(0, 8)} ensaio_assinante_0712`,
              }).then((r) => (typeof r.seconds === 'number' && Number.isFinite(r.seconds) ? r.seconds : null)).catch(() => null)
            : null
      const ensaioAssinanteSemH3_0712 = relatoEnsaioAssinanteSemH3_0712({ // KINEO-ASSINANTE-SEM-H3-0712 — prévia $0 na casa: mostra estratégia e ordem dos motores sem H3 para fala > 15,5 s
        casaExata: casaExata0212,
        duration,
        porta: porta0212,
        verbatim,
        aspecto: aspectRequested,
        ehStandard: !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai',
        estrelaAtiva,
        modoVoz: vozPedida2511(body),
        palavrasFala: (verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' ')).trim().split(/\s+/).filter(Boolean).length,
        palavrasPorSegundo: narrationRate.wordsPerSecond,
        falaMedidaSegundos: falaMedidaEnsaio0712,
      })
      const refsCartoonEnsaio0612 = portaCartoon0612?.usarFolhaPronta && portaCartoon0612.urlFolhaPronta && desenhoInfantil.ativo
        ? referenciasCartoonParaBlocos0612({
            protagonistaUrl: portaCartoon0612.urlFolhaPronta,
            protagonistaNome: desenhoInfantil.personagem.name,
            protagonistaDescricao: desenhoInfantil.personagem.sheet,
            protagonistaTipo: CARTOON_TIPO_POR_ID_0612[desenhoInfantil.personagem.id],
          })
        : undefined
      const ensaioOmniMultiBloco0612 = montarEnsaioOmniMultiBloco0612({ // KINEO-OMNI-MULTIBLOCO-ROTA-0612 — só dry_run + casaExata + 16..60 s (OFF ou <=15 s = null, byte a byte)
        modo: OMNI_MULTIBLOCO_0612,
        casaExata: casaExata0212,
        guias0812: casaExata0212, // KINEO-MOTORES-GUIAS-0812
        segundosAlvo: duration,
        aspecto: aspectRequested,
        cenas: scenes.map((s, i) => ({ prompt: classicScenePrompts[i], voiceover: s.voiceover ?? '', seconds: s.clipSeconds })),
        narracaoCompleta: verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' '),
        estiloVisual: styleAnchor.lookPhrase + styleAnchor.suffix,
        cartoon: longCartoon,
        ...(refsCartoonEnsaio0612?.length
          ? { referencias: refsCartoonEnsaio0612 }
          : herancaPersonagem0612?.referencias.length
            ? { referencias: herancaPersonagem0612.referencias }
            : {}), // KINEO-CARTOON-DUAS-PORTAS-0612 · KINEO-HERANCA-DO-PERSONAGEM-0612
      })
      const ensaioHerancaPersonagem0612 = herancaPersonagem0612 ? relatoEnsaioHeranca0612({ // KINEO-HERANCA-DO-PERSONAGEM-0612
        chave: HERANCA_DO_PERSONAGEM_0612,
        heranca: herancaPersonagem0612,
        imageUrlsNoMotor: ensaioOmniMultiBloco0612?.costura.referenciasUrls ?? herancaPersonagem0612.referencias.map((r) => r.url),
      }) : null
      const ensaioCartoonDuasPortas0612 = portaCartoon0612
        ? relatoEnsaioCartoonDuasPortas0612({
            chave: CARTOON_DUAS_PORTAS_0612,
            resolucao: portaCartoon0612,
            historia: prompt,
            blocosComFichaPronta: ensaioOmniMultiBloco0612?.blocos.filter((b) => b.tem_referencia).length ?? 0,
          })
        : null
      const ensaioOmniPagante35s0612 = montarEnsaioOmniPagante35s0612({ // KINEO-OMNI-PAGANTE-35S-0612 — prévia $0 na casa: mostra chave, 5 travas e simulação em public
        casaExata: casaExata0212,
        planoServidor: planVal,
        paganteAtivo: isPayingPlan(planVal),
        segundosAlvo: duration,
        aspecto: aspectRequested,
        ehStandard: !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai',
        estrelaAtiva,
        modoVoz: vozPedida2511(body),
        creditos: cost,
        blocosSegundos: ensaioOmniMultiBloco0612?.blocos_segundos ?? null,
        custoPrevistoUsd: ensaioOmniMultiBloco0612?.custo.totalUsd ?? null,
      })
      return NextResponse.json({
        dry_run: true,
        ...(ensaio0212 ? { filme15_0212: ensaio0212 } : {}), // KINEO-FILME-15S-SEM-H3-0212
        ...(ensaioFatia16s0612 ? { fatia_16s_sem_h3_0612: ensaioFatia16s0612 } : {}), // KINEO-FATIA-16S-SEM-H3-0612
        ...(ensaioAssinanteSemH3_0712 ? { assinante_sem_h3_0712: ensaioAssinanteSemH3_0712 } : {}), // KINEO-ASSINANTE-SEM-H3-0712
        ...(ensaioOmniMultiBloco0612 ? { omni_multibloco_0612: ensaioOmniMultiBloco0612 } : {}), // KINEO-OMNI-MULTIBLOCO-ROTA-0612
        ...(hd1080_2412 && ensaioOmniMultiBloco0612 ? { hd_1080_2412: { resolucao: '1080p', creditos: cost, custo_previsto_usd: custoEm1080_2412(ensaioOmniMultiBloco0612.custo.totalUsd, ensaioOmniMultiBloco0612.custo.totalSegundos, true) } } : {}), // KINEO-HD1080-2412
        ...(ensaioOmniPagante35s0612 ? { omni_multibloco_pagante_35s_0612: ensaioOmniPagante35s0612 } : {}), // KINEO-OMNI-PAGANTE-35S-0612
        ...(ensaioHerancaPersonagem0612 ? { heranca_personagem_0612: ensaioHerancaPersonagem0612 } : {}), // KINEO-HERANCA-DO-PERSONAGEM-0612
        ...(ensaioCartoonDuasPortas0612 ? { cartoon_duas_portas_0612: ensaioCartoonDuasPortas0612 } : {}), // KINEO-CARTOON-DUAS-PORTAS-0612
        ...(relato3011.cenas ? { ficha_so_onde_cita_3011: relato3011.cenas } : {}), // KINEO-FICHA-SO-ONDE-CITA-3011 — quais cenas perderam a ficha e por quê (só a casa)
        ...(fala2611 ? { fala_2511: fala2611 } : {}), // KINEO-FALA-NO-ENSAIO-2611 — veredito PRÓPRIO do falado (o `verdict` abaixo continua sendo a régua do narrado)
        ...(a2Ensaio1911 ? { a2_ensaio: a2Ensaio1911 } : {}),
        // KINEO-CAMERA-POR-SECAO-2511 [CEO 25/11] o carimbo do ensaio: a chave da câmera, se a política do pedido foi marcada e quantas chamadas por seção ao descritor
        // levaram a regra (0 com a chave ligada = a regra NÃO foi lida). Só no ensaio do filme grátis (k4_gratis_ensaio), só a conta do dry_run.
        ...(k4GratisEnsaio ? { camera_2511: { versao: CAMERA_NO_DESLOCAMENTO_2511_VERSAO, versao_por_secao: CAMERA_POR_SECAO_2511_VERSAO, ligada: cameraNoDeslocamento2511 === true,
          politica_marcada: CAMERA_NO_DESLOCAMENTO_POLITICAS_2511.has(classicVisualPolicy), chamadas_por_secao_com_a_regra: CAMERA_POR_SECAO_ENVIADA_2511.get(classicVisualPolicy) ?? 0 } } : {}),
        ...(!a2Ensaio1911 && k4GratisEnsaio && verbatim && planoDaFalaLigado(KLING4_DESCRITOR_FORTE_1911, isDryRunAccount(user.email)) ? { a2_ensaio: { versao: 'a2_ensaio_1911_v2', caminho: 'hoje', motivo: parsedScript.segments.length < 2 ? 'sem_secoes' : parsedScript.segments.length < scenes.length ? 'secoes_menos_que_cenas' : parsedScript.segments.length > 5 ? 'secoes_demais' : 'fora_do_kling4_gratis', secoes: parsedScript.segments.length, cenas: scenes.length } } : {}), // [ensaio A2 19/11] o A2 precisa de uma seção por plano: sem isso, o caminho de hoje, dito na resposta // KINEO-DESCRITOR-FORTE-1911 (A2) — o ensaio de texto
        ...(segundaLeitura1911 ? { b1_segunda_leitura: { ...segundaLeitura1911.relato, elenco_final: pedidoSemantico?.elenco ? [pedidoSemantico.elenco.protagonist, ...pedidoSemantico.elenco.supporting].filter(Boolean).map((p) => ({ nome: p!.name ?? p!.role, kind: p!.kind, especie: p!.species, idade_escrita: p!.age_text ?? null })) : null } } : {}), // KINEO-SEGUNDA-LEITURA-DA-GENTE-1911 — B1(c) no ensaio // KINEO-DESCRITOR-FORTE-1911 (A2) — o ensaio de texto
        family: 'classic',
        ...(k4EnsaioRelato ? { k4_gratis_ensaio: k4EnsaioRelato } : {}), // KINEO-K4-GRATIS-20S-1711
        prompt_do_motor: { etapas: motor1411.etapas, cenas: motor1411.prompts.map((p, i) => ({ cena: i + 1, still_e_clipe: p, ...(motor1411.kling4 ? { kling4: motor1411.kling4[i] } : {}) })) }, // KINEO-PROMPT-DO-MOTOR-1411
        engine: wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? 'sora' : 'seedance',
        verbatim,
        refunded,
        visual_mode: classicVisualMode,
        visual_mode_reason: formatoVisual.motivo,
        contrato_cena: contratoRelatoClassico,
        contrato_modo: classicVisualMode, contrato_palavra_inteira: true, // KINEO-CONTRATO-CLASSICOS-1410 — a régua que o gate clássico aplicou (visual_mode do claim é a do Diretor de Formato)
        fala_x_imagem: alinhamentoFalaImagem, // KINEO-FALA-X-IMAGEM — o que o supervisor reescreveu, a $0
        juiz_plano: await esperarJuizDoPlano(iniciarJuizDoPlano({ ...planoDoEnvio({ kling4Candidato: kling4TrialCandidate, kling4Input: () => (scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6)) ? buildKling4TrialInput(classicScenePrompts.map((p, i) => promptDaCenaKling4(p, styleAnchor, i)), [], { voiceovers: scenes.map(s => s.voiceover ?? ''), wordsPerSecond: narrationRate.wordsPerSecond }).input : null), falas: scenes.map((s) => s.voiceover ?? ''), inputs: classicScenePrompts.map((p) => ({ prompt: p })) }), ensaio: true, engine: wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? 'sora' : 'seedance', pedido: prompt, verbatim, seconds: duration, conferirCenaA2: true }, { aoDecidir: registrarJuizPlano })), // KINEO-JUIZ-PLANO-0111 — o ensaio de $0 (só contas internas) espera e mostra o veredito sobre o texto que IRIA à fal (sem os stills e sem a correção do sujeito do Kling 4, que só roda depois da reserva); é o que a camada B lê
        broll_plan: { aplicado: planoDeBrollAplicado, ...decisaoPlanoDeBroll }, // KINEO-TRILHA-15S — o ensaio mostra se o plano de b-roll do Studio foi usado ou ignorado, e por quê
        ...(monumentoRelato ? { monumento: monumentoRelato } : {}), // KINEO-MONUMENTO-2026-10-13
        ...(elencoEpocaRelato ? { elenco_epoca: elencoEpocaRelato } : {}), // KINEO-ELENCO-EPOCA-2710 — o ensaio de $0 mostra quem entrou em que cena, a época e os falsos amigos
        ...(romanceAdulto.ativo ? { romance_adulto: { motivo: romanceAdulto.motivo, elenco: romanceAdulto.elencoFrase, look: styleAnchor.look, cenas_com_sufixo: classicScenePrompts.filter((p) => p.includes(ROMANCE_ADULT_SUFFIX)).length } } : {}), // KINEO-ROMANCE-ADULTO-2026-10-13
        ...(seedanceCoberturaRelato ? { cobertura_da_fala: seedanceCoberturaRelato } : {}), // KINEO-MONUMENTO-2026-10-13 (duração)
        // KINEO-ESTRELA-DO-FILME-2026-09-29 — o ensaio de $0 mostra, cena a cena, qual still iria ao edit com o rosto (nada é gerado)
        ...(estrelaAtiva ? { estrela: { ficha: estrelaFicha, sobretaxa_cr: estrelaSobretaxaDe(duration), cenas: planoDaEstrela(scenes.map((s, i) => ({ prompt: classicScenePrompts[i], visual: s.aiPrompt || s.stockSearchQuery || s.description })), estrelaFicha ?? fichaDaEstrela(prompt, null), true, prompt).map((p) => ({ cena: p.indice + 1, estrela: p.protagonista })) } } : {}), // KINEO-ESTRELA-DO-FILME-2026-09-29
        ...(personagem.ativo ? { personagem: ensaioDoPersonagemAjuste({ engine: wantsKling ? 'kling' : wantsVeo ? 'veo' : 'seedance', elenco: personagemElenco.elenco, casting: personagemElenco.casting, visuals: scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description), falas: scenes.map((s) => s.voiceover ?? ''), look: styleAnchor, ajuste: personagemCenas }) } : {}), // KINEO-META95-PERSONAGEM-AJUSTE-2010 — o ensaio de $0 com as cenas pela fala, as cenas sem gente e as figuras míticas; era: ensaioDoPersonagem({ … visuals, look })
        ...(elencoEFigurino2411 && personagem.ativo ? { elenco_da_folha_2411: { versao: ELENCO_E_FIGURINO_2411_VERSAO, elenco: relatoDoElenco2411(elencoDoAjuste) } } : {}), // KINEO-ELENCO-E-FIGURINO-2411 — o ensaio mostrava personagemElenco; a folha sai de elencoDoAjuste (Slocum: 1 no ensaio, 2 no despacho)
        ...relatorioDoEnsaio,
        // KINEO-KLING25-PLANOS-5S-2026-09-28 — os segundos de cada plano, o custo de clipe e a imagem necessária, como no pago
        ...(kling25ClipSeconds ? { clip_seconds: kling25ClipSeconds, clips_usd: kling25ClipsUsd(kling25ClipSeconds), footage_needed_seconds: kling25Footage, plan_words_per_second: kling25Passo } : {}),
        // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o relatório do Veo (planos de 4/6/8 s), o custo de clipe (US$ 0,10/s) e o que custava a 8 s fixos
        ...(relatorioVeo ?? {}),
        ...(veoClipSeconds ? { clip_seconds: veoClipSeconds, clips_usd: veoClipsUsd(veoClipSeconds), clips_usd_before: veoClipsUsd(veoClipSeconds.map(() => 8)), plan_words_per_second: veoPasso } : {}),
        // [TRAVA 8.2] VEO-MODO-IA-2026-09-29 — modo IA: cenas do escritor → planos (divididas / transbordam) e o que custava a ⌈s/8⌉ + 1 × 8 s
        ...(veoAiRelato ? { veo_ai_plan: veoAiRelato } : {}),
        // [TRAVA 8.2] VEO-MARCADO-2026-09-29 — roteiro marcado: blocos do autor → planos (teto, fundidos, divididas / transbordam)
        ...(veoMarcadoRelato ? { veo_marked_plan: veoMarcadoRelato } : {}),
        // [TRAVA 8.2 — "vai" do 3x6] o filme de 15 s: relatório com os segundos REAIS de cada clipe (imagem útil = Σ − 0,16 por
        // clipe) e o custo de clipe (720p sem áudio)
        ...(relatorioSeedance ?? {}),
        ...(seedanceClipSeconds ? { clip_seconds: seedanceClipSeconds, clips_usd: Math.round(seedanceClipSeconds.reduce((a, b) => a + b, 0) * SEEDANCE_720P_USD_PER_SECOND * 100) / 100 } : {}),
      })
    }

    if (typeof contaDaCasaNoEnsaio2412 !== 'undefined' && contaDaCasaNoEnsaio2412) throw new Error('ensaio_como_cliente_sem_relatorio') // KINEO-DESENHO-FALA-PUBLICO-2412 — cinto: o ensaio como cliente nunca chega ao pedido pago (o estorno de sempre corre)

    // ── KINEO-CINEMATIC-ANCHOR-2026-07-24 — cross-scene consistency (CLASSIC) ─
    // Flag-gated (OFF by default → this whole block is skipped and the path
    // below is BYTE-IDENTICAL pure t2v). When ON, this applies ONLY to
    // engine==='kling': generate ONE FLUX still per scene (each depicting its
    // OWN scene, all sharing styleSuffix + generationSeed for palette coherence)
    // and then submit each scene as Kling image-to-video seeded with its OWN
    // still. Seedance (default, highest volume, cheapest) and Veo stay pure t2v
    // to protect margin — they are NEVER anchored. Veo has no confirmed i2v
    // model/param in this codebase, so it is intentionally left as t2v.
    //
    // LATENCY/BUDGET: maxDuration=60. Stills run with bounded concurrency (pool
    // of 3) under a hard time budget; scenes beyond MAX_ANCHORED_SCENES, or any
    // scene reached after the budget is spent, get NO still and fall back to t2v
    // per-scene in submitScene. Each still also has a short per-image poll window
    // so a slow FLUX job can never stall the request.
    //
    // FAIL-OPEN: generateCinematicSceneStill returns null on any failure → that
    // scene is submitted as t2v. A still is disposable and is never re-POSTed, so
    // it cannot create a duplicate billable CLIP.
    // KINEO-ANCORA-3-MOTORES-2026-09-16: Kling 2.5 (validado 16/09), Seedance 1.5 e Veo 3.1; Sora fica em t2v (sem i2v conferido).
    const anchorEngine: 'kling' | 'veo' | 'seedance' | null = wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? null : 'seedance'
    // KINEO-H3-TURBO-ABRE-0511 · KINEO-RESERVA-H3-0611 [TRAVA 8.2 — fundador 06/11: "pode trocar"] — o filme grátis que não sai no Kling 4 também vai de H3; só o desenho infantil continua no Seedance.
    const i2vDoFilmePadrao = SEEDANCE_I2V_MODEL // KINEO-SEEDANCE-SAI-1111 — era: h3TurboNoFilmePadrao(user.email) && !desenhoInfantil.ativo ? H3_TURBO_I2V_MODEL : SEEDANCE_I2V_MODEL (o Seedance 1.5 i2v sai da fal em 11/11)
    const anchorI2vModel = anchorEngine === 'kling' ? KLING_I2V_MODEL : anchorEngine === 'veo' ? VEO_I2V_MODEL : i2vDoFilmePadrao // KINEO-H3-TURBO-0511 — era SEEDANCE_I2V_MODEL
    const anchorActive = anchorEngine !== null && CINEMATIC_ANCHOR_ENABLED
    if (kling4TrialCandidate) classicScenePrompts.splice(0, classicScenePrompts.length, ...eixosDoFilmeGratis(classicScenePrompts, styleAnchor)) // KINEO-REPETICAO-FREE15-1011 [aval permanente do fundador 01/11 (laço do revisor)] — filme grátis de 15 s (Kling 4 e reserva Seedance 1.5): cena sem plano próprio ganha um plano que o filme ainda não tem (a última mostra o sujeito inteiro na ação final); cena que já diz plano fica intocada; nada cortado. Pagos e 35/60/90: kling4TrialCandidate é false, vetor byte a byte
    const sceneStills: (string | null)[] = new Array(scenes.length).fill(null)
    const kling4ExtraStillApprovals: Array<{ cena: number; url: string | null; veredito: string | null }> = []
    // ═══ KINEO-CENA-CLASSICA-2026-09-28 — o payload que foi ao fal, cena a cena ═══
    // 3ab8128c (externa, Seedance 60 s, 16/09): 1 de 7 cenas nunca voltou e o filme morreu no prazo; d6e8e8b3 (fundador,
    // 15/09) saiu com 6 de 7, sem retentativa. A família hollywood refaz a cena em 2 rodadas via /api/retry-hollywood-scene;
    // a clássica não tinha o que reenviar: a cena ancorada vai em i2v com still próprio e o claim não guardava nem o still
    // nem o seed. Gravado ANTES de cada POST — a despachante para no primeiro aceite, então o último payload gravado é o
    // aceito, no modelo de usedModels[i]; sem aceite, é o da última tentativa (mesmo modelo que o claim grava).
    const classicSceneInputs: (Record<string, unknown> | null)[] = new Array(scenes.length).fill(null)
    let bancoProvaCriticoFlux: RelatoCriticoStill[] = [] // KINEO-BANCO-PROVA-2710 — os relatos do crítico do still FLUX, içados do bloco para o relato do caso
    let bancoProvaStillsFlux = 0 // KINEO-BANCO-PROVA-2710
    let bancoProvaFolha: { folhas: number; stills: number; urls: string[]; relatos: RelatoCriticoStill[] } | null = null // KINEO-BANCO-PROVA-2710 — idem para a folha de personagem (filme de 15 s)
    // FALA-GRATIS-ANTES-2312 — o texto da própria pessoa no filme grátis: a voz é medida AQUI, antes de pagar qualquer imagem. É a medida de sempre
    // (mesmo texto, voz e velocidade, logo o mesmo cache: a medição mais abaixo reaproveita o áudio). Só para quando o resultado de baixo já seria
    // a recusa: passou do que cabe, nem a 1,08x coube, e o roteiro não é do nosso escritor. Sem medida, segue como antes.
    const pedido2312 = body.prompt
    if (falaDoGratis2212({ candidato: kling4TrialCandidate, literal: verbatimDoCliente2011, cartoon: desenhoInfantil.ativo, personagens: Boolean(faladoPedido2511), porta: porta0212 }) &&
        duration === 15 && seedanceShortFilm && k4GratisMaxSeconds === 15 && !casaExata0212 && verbatim && verbatimDoCliente2011 && parsedScript.narration && !providerSubmissionMayExist &&
        activeBirthClaim?.debitConfirmed === true && cost > 0 && ehStandardMultiBloco0612 && scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6))) {
      const ritmo2312 = approvedShortPace({ seconds: duration, clipLimit: k4GratisMaxSeconds, text: parsedScript.narration, language: narrationLanguage.language, speed: parsedScript.speed, voice: vozCurta, dialogue: false }) ?? parsedScript.speed
      const fala2312 = await medirFalaK4Crua({ voiceoverScript: parsedScript.narration, verbatim, scriptSpeed: ritmo2312, voz: vozCurta, language: narrationLanguage.language, quality: String(claimQuality), log: `gen=${generationId.slice(0, 8)} antes` })
      if (!fala2312.cabe && fala2312.reason === 'narration_over_kling4_15s' && typeof fala2312.seconds === 'number' &&
          ritmoDoGratis2212(fala2312, ritmo2312) === null && !(await roteiroEscritoPorNos2212(cinematicAdmin, user.id, pedido2312))) {
        const palavras2312 = narrationWordCount(parsedScript.narration, narrationLanguage.language)
        const released = await releaseBirthClaim('narration_over_short_clip')
        const c = ctxDespacho()
        c.claimAction = released ? 'released' : 'release_failed'
        c.refundConfirmed = released
        await writeServerEvent({ name: FALA_GRATIS_EVENTO_2212, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: {
          language: narrationLanguage.language, generation_id: generationId, literal: true, roteiro_nosso: false, cartoon: false, personagens: false, antes_das_imagens: true,
          ...desfechoDaFala2212({ fala: fala2312, ritmo: null, base: ritmo2312, rastro: null, palavras: palavras2312 }) } }).catch(() => false)
        return NextResponse.json({
          generationId, qualityCheckFailed: true, reason: 'narration_over_short_clip', retryable: false,
          narrationSeconds: fala2312.seconds,
          suggestedWords: parsedScript.speed == null ? palavrasNoRitmo(palavras2312, fala2312.seconds * (ritmo2312 ?? 1)) : undefined,
          refunded: released, refundConfirmed: released, claimReleased: released, scenePosts: 0,
          error: released
            ? 'The narration went over 15 seconds. Keep one action and a short ending. Your credits were returned.'
            : 'We could not confirm your credit balance. Please wait before starting another video.',
        }, { status: released ? 422 : 503 })
      }
    }
    const gerarStillDaCasa3011 = generateCinematicSceneStill // KINEO-VELOCIDADE-3011 — o gerador de sempre (o bloco da folha o sombreia para ler o caderno)
    const folhasAdiantadas3011 = novoCadernoDeFolhas<Awaited<ReturnType<typeof generateCinematicSceneStill>>>() // KINEO-VELOCIDADE-3011
    const pedidoDaFolha3011 = (f: (typeof elencoDoAjuste)[number], i: number, semNome: boolean) => ({ scenePrompt: visualParaImagemOuReserva(aplicarEpocaVisual(promptDaFolha(f, styleAnchor, semNome), epocaVisual?.ficha, true)), styleSuffix: '', seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }) // KINEO-VELOCIDADE-3011 — o MESMO objeto do bloco da folha, campo a campo e na mesma ordem
    if (anchorActive) {
      // FLUX stills are paid Fal work: once we start them, an unexpected throw
      // must keep the deterministic claim PENDING (never release + let a new
      // generationId repeat provider spend) — same discipline as Hollywood 3.0.
      providerSubmissionMayExist = true
      const STILL_POOL = 3
      // KINEO-VELOCIDADE-3011 — a folha (FLUX dev, ~10-15 s) era pedida só DEPOIS deste pool (~20 s). Mesma condição do bloco da folha e o mesmo pedido: // KINEO-VELOCIDADE-3011
      // ela corre ao lado das fotos-base. Se algo mudar o pedido até lá, a chave não bate e o bloco gera como sempre (a adiantada se perde, US$ 0,025). // KINEO-VELOCIDADE-3011
      if (velocidadeLigada(FOLHA_ADIANTADA_3011, user.email) && qualidadeFilme.gerarFolha && !estrelaAtiva && !qualidadeHerdada) { // KINEO-VELOCIDADE-3011
        const semNome3011 = fichaSemNomeLigada(FICHA_SEM_NOME_2511, user.email) // KINEO-VELOCIDADE-3011
        elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311).forEach((f, i) => { const pedido = pedidoDaFolha3011(f, i, semNome3011); folhasAdiantadas3011.guardar(chaveDaFolha(pedido), gerarStillDaCasa3011(pedido)) }) // KINEO-VELOCIDADE-3011
        if (folhasAdiantadas3011.tamanho() > 0) console.log(`[personagem] gen=${generationId} KINEO-VELOCIDADE-3011 folha adiantada (${folhasAdiantadas3011.tamanho()})`) // KINEO-VELOCIDADE-3011
      } // KINEO-VELOCIDADE-3011
      // ═══ KINEO-KLING25-60S-ANCORA-2026-09-28 — still em TODAS as cenas do Kling 2.5 ═══
      // Palavra do fundador (28/09): "melhore o Kling 2.5 … teste com 60 s para chegar em 65-70". Com os planos de 5 s
      // (KINEO-KLING25-PLANOS-5S) um filme de 60 s tem 12 planos; o teto de 6 cenas ancoradas deixava a segunda metade
      // do filme em t2v — outro mundo, outra paleta a partir da cena 7. Só o Kling 2.5 (anchorEngine 'kling'): o still
      // existe em TODAS as cenas do plano (12-14) e o orçamento de tempo dos stills sobe para 60 s (maxDuration da rota
      // é 300 s; o despacho serial do Kling leva 10-15 s). Pool de 3 e janela por imagem inalterados (a fila do FLUX
      // não é o alias kling-video). CUSTO: +US$ 0,10 por still a mais (ANCHORS_USD) — 12 planos = +US$ 0,60, 14 = +US$ 0,80
      // por filme; preço em créditos inalterado. Seedance 1.5: 6 cenas e 30 s, exatamente como antes.
      // ═══ KINEO-VEO-ANCORA-2026-09-29 — still em TODAS as cenas do Veo 3.1 também ═══
      // Palavra do fundador (29/09 00:30): "foco total hoje para arrumar o Veo, que é um motor que temos que ter a partir de
      // agora". O Veo planeja cenas de 8 s (duration '8s' fixo): 60 s = 9 cenas, e o teto de 6 deixava as cenas 7-9 em t2v —
      // provado no banco: a44cd5d3 (21/09, "navio ao largo de Cuba", 9 cenas) foi [t2v, i2v×4, t2v×4] e 579f4b2b (19/09)
      // [i2v×6, t2v×3]; d21e366b (16/09) [i2v, t2v×3, i2v×2, t2v×3]. Mesma regra do Kling (anchorEngine 'veo'): todas as
      // cenas, orçamento de 60 s (pior caso 9 cenas = 3 lotes × 12 s = 36 s; 13 cenas de 90 s = 60 s). O despacho do Veo é
      // PARALELO (canParallelize, pool de 3), então os POSTs cabem no maxDuration de 300 s. CUSTO: +US$ 0,10 por still a
      // mais — 60 s = +US$ 0,30 (3 stills), 35 s (≤6 cenas) = +US$ 0,00; crédito inalterado (59/100 cr). O aspecto do i2v e
      // do t2v do Veo já vai EXPLÍCITO em buildFalInput (aspect_ratio '9:16' + resolution '1080p', desde f9652753 de 16/09);
      // o payload cena a cena agora fica em classicSceneInputs (KINEO-CENA-CLASSICA), então a próxima cena 16:9 terá prova.
      const STILL_BUDGET_MS = 60_000 // leave the rest of the route budget for scene submits — KINEO-ANCORA-LEGENDA-1410: Seedance também 60 s
      const STILL_POLL_WINDOW_MS = 12_000 // per-image cap (schnell @4 steps is fast)
      // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o Veo 3.1 ganha o mesmo padrão do Kling (still em TODAS as cenas, 60 s de
      // orçamento): com planos de 4/6/8 s um filme de 60 s tem 12-14 planos e o teto de 6 deixava a segunda metade em t2v
      // (outro mundo, outra paleta — e a cena 16:9 do ep. 2 nasceu fora do still 9:16). CUSTO: +US$ 0,10 por still a mais.
      // As duas linhas acima ficam literais (guardiões do Kling); Seedance 1.5 segue em 6 cenas e 30 s, exatamente como antes.
      // ═══ KINEO-ANCORA-LEGENDA-1410 [TRAVA 8.2 — vai do fundador 14/10 "1 sim"] — still em TODAS as cenas do Seedance 1.5 ═══
      // O teto de 6 era só margem (nenhum motivo de segurança escrito): um Seedance de 7-9 cenas saía com as cenas 7+ [KINEO-ANCORA-LEGENDA-1410]
      // em t2v, sem still — medido em 30 dias, 61 de 185 filmes Seedance mistos i2v/t2v (122 cenas t2v, 29 de clientes). [KINEO-ANCORA-LEGENDA-1410]
      // Agora os 3 motores clássicos (Kling 2.5, Veo 3.1, Seedance 1.5) ancoram todas as cenas, no MESMO pool de 3 [KINEO-ANCORA-LEGENDA-1410]
      // (STILL_POOL, já limitado) e no mesmo orçamento de 60 s (pior caso 12 s por lote: 5 lotes = 15 cenas; o maior [KINEO-ANCORA-LEGENDA-1410]
      // Seedance de 30 dias tem 9). CUSTO: +US$ 0,10 (ANCHORS_USD) por cena além da 6ª — 7 cenas +0,10, 8 +0,20, 9 +0,30; [KINEO-ANCORA-LEGENDA-1410]
      // ≈ US$ 12/mês. Crédito e preço do cliente inalterados. LATÊNCIA: +1 lote de stills (≈ 5-6 s típico, 12 s no teto). [KINEO-ANCORA-LEGENDA-1410]
      const MAX_ANCHORED_SCENES = scenes.length // KINEO-ANCORA-LEGENDA-1410 — Kling, Veo e agora Seedance: still em TODAS as cenas
      const anchorCount = Math.min(scenes.length, MAX_ANCHORED_SCENES)
      const stillDeadline = Date.now() + STILL_BUDGET_MS
      let stillsMade = 0
      // ═══ KINEO-JUIZ-STILL-1410 [TRAVA 8.2 — vai do fundador 14/10 "tudo sim", melhoria nº 8] — o crítico do still antes do clipe pago ═══
      // Cada still que volta do FLUX vai a UMA chamada de visão (lib/cinematic/criticoStill: anatomia deformada, texto embaralhado, // KINEO-JUIZ-STILL-1410
      // sujeito errado para a fala, artefato) que corre em PARALELO ao lote seguinte — o pool de 3 stills não espera o crítico. // KINEO-JUIZ-STILL-1410
      // Tudo dentro do prazo dos stills (stillDeadline, 60 s): chamada sem folga é pulada e a foto segue; timeout = a foto segue. // KINEO-JUIZ-STILL-1410
      // STILL_CRITIC_MODE: off = nada roda (byte a byte o de antes) · log_only (PADRÃO) = só o evento cinematic_still_critic, nunca // KINEO-JUIZ-STILL-1410
      // regera · enforce = FAIL refaz o still UMA vez (máx. 3 por filme) e segue o melhor. A escolha só entra em sceneStills depois // KINEO-JUIZ-STILL-1410
      // do laço, antes de qualquer POST de clipe. Crédito e preço do cliente inalterados. // KINEO-JUIZ-STILL-1410
      const criticoModo = modoDoCriticoDoStill(undefined, 'enforce') // KINEO-H3-LETREIRO-0611 — todo filme: imagem reprovada é refeita antes de animar; era 'enforce' só no filme curto e no pagante com personagem
      const criticoFilme = criticoModo === 'off' ? null : novoFilmeDoCritico(criticoModo, { prazo: stillDeadline, regeracoes: scenes.length + 3 }) // KINEO-H3-LETREIRO-0611
      const criticoTarefas: Promise<{ idx: number; url: string; animar?: boolean }>[] = [] // KINEO-JUIZ-STILL-1410 · KINEO-REPROVADA-NAO-ANIMA-1111: animar
      const criticoEventos: Promise<boolean>[] = [] // KINEO-JUIZ-STILL-1410
      const criticarStillClassico = async (idx: number, url: string): Promise<{ idx: number; url: string; animar?: boolean }> => { // KINEO-JUIZ-STILL-1410 · KINEO-REPROVADA-NAO-ANIMA-1111: animar
        if (!criticoFilme) return { idx, url } // KINEO-JUIZ-STILL-1410
        const cenaC = scenes[idx] // KINEO-JUIZ-STILL-1410
        const julgado = await julgarStillDoFilme({ indice: idx, url, referencia: referenciaDaCena(qualidadeHerdada ?? qualitySnapshot, fichasDaQualidade(classicScenePrompts[idx], cenaC.voiceover ?? '')), mostra: cenaC.aiPrompt || cenaC.stockSearchQuery || cenaC.description, fala: cenaC.voiceover ?? '', prompt: classicScenePrompts[idx], seed: generationSeed }, { // KINEO-JUIZ-STILL-1410 // KINEO-QUALIDADE-TODOS-MOTORES-2910
          filme: criticoFilme, herdado: qualidadeHerdada?.approvedStills.find(s => s.url === url), fichas: fichasDaQualidade(classicScenePrompts[idx], cenaC.voiceover ?? ''), // KINEO-QUALIDADE-TODOS-MOTORES-2910 // KINEO-JUIZ-STILL-1410
          gerarStill: (scenePrompt, seed, pollWindowMs) => generateCinematicSceneStill({ scenePrompt: visualParaImagemOuReserva(scenePrompt), styleSuffix: '', ...(romanceAdulto.ativo ? { adultSuffix: ROMANCE_ADULT_SUFFIX } : {}), seed, pollWindowMs, aspect: aspectRequested }), // KINEO-JUIZ-STILL-1410
        }) // KINEO-JUIZ-STILL-1410
        if (stillFoiAprovado(julgado.relato, julgado.url)) registrarStillAprovado(julgado.url, classicScenePrompts[idx], cenaC.voiceover ?? '', fichasDaQualidade(classicScenePrompts[idx], cenaC.voiceover ?? '').map(f => f.nome)) // KINEO-QUALIDADE-TODOS-MOTORES-2910
        stillDecisionReports.push(julgado.relato) // KINEO-JUIZ-ESTADOS-3010
        const rc: RelatoCriticoStill = julgado.relato // KINEO-JUIZ-STILL-1410
        console.log(`[still-critic] cena ${rc.cena} (${anchorEngine}, ${rc.modo}): ${rc.veredito}${rc.problemas.length ? ` ${rc.problemas.join('+')}` : ''}${rc.motivo ? ` — ${rc.motivo}` : ''}${rc.regerou ? ` → foto nova ${rc.regeracao_ok ? (rc.veredito_regerada ?? 'sem 2º julgamento') : 'falhou'}, segue a ${rc.escolhida}` : ''} · US$ ${rc.custo_usd.toFixed(4)} · ${rc.ms} ms`) // KINEO-JUIZ-STILL-1410
        criticoEventos.push(writeServerEvent({ name: STILL_CRITIC_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, engine: anchorEngine, path_kind: 'classico', ...rc } })) // KINEO-JUIZ-STILL-1410
        const animar = stillPodeAnimar(rc) // KINEO-REPROVADA-NAO-ANIMA-1111
        if (!animar) console.log(`[still-critic] KINEO-REPROVADA-NAO-ANIMA-1111: cena ${rc.cena} reprovada por ${rc.problemas.join('+')} — segue sem foto (texto→vídeo)`) // KINEO-REPROVADA-NAO-ANIMA-1111
        return { idx, url: julgado.url, animar } // KINEO-JUIZ-STILL-1410 · KINEO-REPROVADA-NAO-ANIMA-1111
      } // KINEO-JUIZ-STILL-1410
      for (let start = 0; start < anchorCount && Date.now() < stillDeadline; start += STILL_POOL) {
        const batch: number[] = []
        for (let i = start; i < Math.min(start + STILL_POOL, anchorCount); i++) batch.push(i)
        const results = await Promise.all(
          batch.map(async (idx) => {
            const scenePrompt = classicScenePrompts[idx]
            const inheritedUrl = ancoraHerdadaDaCena(qualidadeHerdada, scenes[idx].voiceover ?? '', scenePrompt, fichasDaQualidade(scenePrompt, scenes[idx].voiceover ?? '')) // KINEO-QUALIDADE-TODOS-MOTORES-2910
            const url = inheritedUrl ?? await generateCinematicSceneStill({ // KINEO-QUALIDADE-TODOS-MOTORES-2910
              scenePrompt: visualParaImagemOuReserva(scenePrompt),
              styleSuffix: '', // Already applied once in classicScenePrompts.
              ...(romanceAdulto.ativo ? { adultSuffix: ROMANCE_ADULT_SUFFIX } : {}), // KINEO-ROMANCE-ADULTO-2026-10-13 — o still garante o sufixo mesmo se a cena perdeu a cauda
              seed: generationSeed,
              pollWindowMs: STILL_POLL_WINDOW_MS,
              aspect: aspectRequested,
            })
            if (criticoFilme && url) criticoTarefas.push(criticarStillClassico(idx, url)) // KINEO-JUIZ-STILL-1410 — não espera: o crítico corre ao lado do lote seguinte
            return { idx, url, generated: !inheritedUrl } // KINEO-QUALIDADE-TODOS-MOTORES-2910
          }),
        )
        for (const { idx, url, generated } of results) {
          sceneStills[idx] = url
          if (url && generated) stillsMade++ // KINEO-QUALIDADE-TODOS-MOTORES-2910
        }
      }
      if (criticoFilme) { // KINEO-JUIZ-STILL-1410 — espera o crítico só até o prazo dos stills; quem não terminou fica com a foto original
        for (const c of await esperarCriticos(criticoTarefas, esperaMaximaDoCritico(criticoFilme, Date.now()))) sceneStills[c.idx] = c.animar === false ? null : c.url // KINEO-JUIZ-STILL-1410 · KINEO-REPROVADA-NAO-ANIMA-1111: reprovada por sujeito/identidade/texto não anima — log_only devolve sempre a original
        await esperarCriticos(criticoEventos, 1_500) // KINEO-JUIZ-STILL-1410 — os eventos já gravados em paralelo; teto de 1,5 s para não segurar o despacho
        if (typeof bancoProvaCriticoFlux !== 'undefined' && criticoFilme) bancoProvaCriticoFlux = criticoFilme.relatos // KINEO-BANCO-PROVA-2710 — guarda por typeof: guardiões executam este bloco isolado (sem a variável içada e sem o crítico)
      } // KINEO-JUIZ-STILL-1410
      if (typeof bancoProvaStillsFlux !== 'undefined') bancoProvaStillsFlux = stillsMade // KINEO-BANCO-PROVA-2710 — idem: o bloco roda isolado em guardiões
      // Cost logging only — the USER credit price is unchanged (kling stays 50cr).
      // Account the extra provider cost the same conservative way Hollywood does
      // (ANCHORS_USD per generated still).
      const extraFluxUsd = stillsMade * ANCHORS_USD
      console.log(
        `[cinematic-anchor] gen=${generationId} engine=${anchorEngine} stills_ready=${stillsMade}/${scenes.length} ` +
          `anchored_scenes=${anchorCount} i2v_model=${anchorI2vModel} ` +
          `extra_flux_usd=${extraFluxUsd.toFixed(2)} (user credits unchanged; kling=${KLING_CREDIT_COST}cr)`,
      )
    }

    // Submit ONE scene with a REAL single retry on an EXPLICIT (non-ambiguous)
    // reject. submitToFal returns null ONLY for an explicit FalQueueSubmitError
    // (Fal definitively did NOT accept the job — safe to re-POST); it THROWS for
    // an ambiguous error (transport/408/5xx or a missing id — the job MAY exist,
    // so it must NEVER be re-POSTed) and for any unexpected error. So a null
    // result is the exact, safe signal to retry once after a short backoff.
    // Tagged result → never throws for the explicit/retry path; ambiguous/fatal
    // are surfaced so the caller can preserve the claim/ambiguous semantics.
    // KINEO-CINEMATIC-ANCHOR-2026-07-24 — the 'id' variant now also carries the
    // model that actually ran (i2v when anchored, t2v otherwise) so the signed
    // claim records the RIGHT per-scene model for polling.
    type SceneSubmitResult =
      | { kind: 'id'; id: string | null; model: string }
      | { kind: 'ambiguous'; error: FalQueueSubmitError }
      | { kind: 'fatal'; error: unknown }
    const submitScene = async (
      // `voiceover` entrou no tipo para o Contrato de Cena poder comparar a
      // FALA com a IMAGEM. Ele ja existia no objeto (scenes[] o carrega desde
      // a linha ~2081) — so nao estava declarado aqui, entao o caminho
      // classico nao tinha como enxergar a narracao.
      scene: { aiPrompt?: string; stockSearchQuery?: string; description: string; voiceover?: string; clipSeconds?: number },
      model: string,
      // KINEO-353A.1 — o INDICE REAL da cena vem do chamador. Antes o vetor
      // usava `outcomes.length`, que e ordem de conclusao das promises: num
      // pool de 3, a cena 5 podia ser gravada como cena 0.
      sceneIndex: number,
      // KINEO-CINEMATIC-ANCHOR-2026-07-24 — this scene's FLUX still (kling only,
      // flag ON). Undefined → pure t2v (byte-identical to before).
      imageUrl?: string,
    ): Promise<SceneSubmitResult> => {
      const cinematic = classicScenePrompts[sceneIndex]
      // ═══ KINEO-353A.1 — O RETRY CEGO MORREU AQUI ══════════════════════
      // Antes: `if (id === null) { sleep(800); submitToFal(...) }` — re-POST
      // de QUALQUER rejeicao explicita, inclusive 401/403/404/422. E o
      // lib/falQueue ja repetia 429 por dentro: dois donos de retry se
      // multiplicando. Agora o dono e um so (falQueue, que respeita
      // retry-after), e a ordem dos modelos e i2v -> t2v como TENTATIVA DE
      // OUTRO MODELO, nunca retry escondido.
      const t2vVivo = model
      const modelos = imageUrl
        ? [model === KLING_MODEL ? KLING_I2V_MODEL : model === SEEDANCE_MODEL ? i2vDoFilmePadrao /* KINEO-H3-TURBO-0511 */ : model === VEO_MODEL ? VEO_I2V_MODEL : model, t2vVivo] // KINEO-ANCORA-3-MOTORES: i2v primeiro, t2v como outro modelo
        : [t2vVivo] // KINEO-SEEDANCE-SAI-1111 — era: [model]
      const safeVisualPrompt = buildContextualSafeVisualPrompt(
        sanitizeRealPeople(scene.aiPrompt || scene.stockSearchQuery || scene.description),
        { ...classicVisualPolicy, character: sanitizeRealPeople(storyCharacter || ''), eraSuffix, opening: sceneIndex === 0 },
      )
      const despachoCena = await dispatchOneSceneWithSafeVisualRetry({
        sceneIndex,
        models: modelos,
        visualPrompt: cinematic,
        safeVisualPrompt: romanceAdulto.ativo && safeVisualPrompt ? aplicarRomanceAdulto(safeVisualPrompt, romanceAdulto) : safeVisualPrompt, // KINEO-ROMANCE-ADULTO-2026-10-13 — a 2ª tentativa "family-safe" também é de adultos
        submit: async (m, promptForAttempt, onPost) => {
          // KINEO-MULTIFORMATO-2026-09-02 — o caminho clássico (Seedance 1.5,
          // Kling 2.5, Veo) gera cada cena já no quadro pedido.
          // KINEO-KLING25-PLANOS-5S-2026-09-28 — `scene.clipSeconds` só existe no Kling 2.5 (5|10 → duration '5'|'10', no
          // i2v e no t2v de reserva); em Seedance/Veo/Sora é undefined — o mesmo `undefined` de antes, payload byte a byte.
          // KINEO-CENA-CLASSICA-2026-09-28 — o input assinado fica em classicSceneInputs para a retomada da cena.
          const input = buildFalInput(m, visualParaImagemOuReserva(promptForAttempt), hd, false, scene.clipSeconds, m === modelos[0] ? imageUrl : undefined, generationSeed, isStylizedLook(styleAnchor), aspectRequested, classicVisualMode)
          if (typeof input.prompt === 'string') input.prompt = promptH3EmPe0612(m, input.prompt) // KINEO-QUADRO-EM-PE-H3-0612
          if (romanceAdulto.ativo && typeof input.negative_prompt === 'string') input.negative_prompt = negativoRomanceAdulto(input.negative_prompt) // KINEO-ROMANCE-ADULTO-2026-10-13 — Veo/Kling 2.5 (o Seedance não tem negative: vale o sufixo)
          classicSceneInputs[sceneIndex] = input // KINEO-CENA-CLASSICA-2026-09-28
          return submitFalQueueOnce(m, input, onPost)
        },
      })
      {
        const c = ctxDespacho()
        c.outcomes[sceneIndex] = despachoCena.outcome
        // KINEO-KLING25-VARIEDADE-2026-09-28 (revisão) — o juiz de coerência (/admin/coerencia, lib/admin/fastCoherence lê
        // `submitted_prompts`) só enxerga estes 240 chars. No Kling 2.5 o eixo de variedade (60-100 chars) é PREFIXADO ao
        // prompt (classicScenePrompts, acima): gravado cru, o juiz veria a câmera no lugar do sujeito da cena e a nota visual
        // sairia enviesada. Aqui o Kling grava o prompt SEM o eixo (kling25StripShotAxis só remove o prefixo exato; o payload
        // da fal segue com ele). Seedance/Veo/Sora caem no ramo `: cinematic` — byte a byte o de sempre.
        c.submittedPrompts[sceneIndex] = (wantsKling ? kling25StripShotAxis(cinematic) : cinematic).slice(0, 240)
        // [TRAVA 8.2] VEO-PLANOS-2026-09-29 — o juiz lê o Veo também SEM o eixo (veoStripShotAxis = o inverso exato do prefixo);
        // o payload da fal segue com ele. Splice na posição já gravada: a rota mantém UMA atribuição a c.submittedPrompts[...].
        if (wantsVeo) c.submittedPrompts.splice(sceneIndex, 1, veoStripShotAxis(cinematic).slice(0, 240))
        if (kling4TrialCandidate) c.submittedPrompts.splice(sceneIndex, 1, semEixoDoFilmeGratis(cinematic).slice(0, 240)) // KINEO-REPETICAO-FREE15-1011 — a reserva Seedance do grátis: o juiz lê a cena SEM o plano, como no Kling 2.5 e no Veo
        c.attempts[sceneIndex] = despachoCena.attempts
        { const enviado = classicSceneInputs[sceneIndex]?.prompt; anotarCena(c.planoDasCenas, { i: sceneIndex, engine: despachoCena.outcome?.model ?? modelos[0], hint: scene.stockSearchQuery || scene.description, prompt: typeof enviado === 'string' ? enviado : cinematic }) } // KINEO-PISTA-COM-FALA-1211 — o prompt que a fal recebeu (o da tentativa que valeu), não o cortado em 240
        c.totalPosts += despachoCena.posts
        if (despachoCena.outcome.reason_class === 'balance_quota') c.balanceExhausted = true
      }
      if (despachoCena.requestId) {
        return { kind: 'id', id: despachoCena.requestId, model: despachoCena.model }
      }
      if (despachoCena.outcome.disposition === 'ambiguous') {
        return { kind: 'ambiguous', error: new FalQueueSubmitError('provider submit ambiguous', {
          ambiguous: true, status: despachoCena.outcome.provider_http_status,
        }) }
      }
      return { kind: 'id', id: null, model: despachoCena.model }
    }

    // ═══ KINEO-ESTRELA-DO-FILME-2026-09-29 [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] — a ESTRELA nas cenas com protagonista ═══
    // Estrada clássica (Seedance 1.5, Kling 2.5, Veo 3.1). Depois do pool FLUX (que fica byte a byte o de sempre) e antes de [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // qualquer POST de clipe: cada cena com protagonista (lib/estrelaDoFilme planoDaEstrela, lido no plano cru da cena) ganha UM [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // pedido ao Nano Banana Pro edit com as fotos da conta + o prompt final da cena + a ficha + a instrução de identidade; o still [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // que volta aprovado pela moderação SUBSTITUI o FLUX daquela cena. O FLUX fica de reserva: still da estrela que falha, estoura [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // o prazo ou é barrado = a cena sai com o still de hoje (e o evento conta o fallback). No Seedance o teto de 6 stills FLUX [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // não vale para a estrela: cena 7+ com protagonista também vai em i2v com o rosto. Sem estrela: nada disto roda. [KINEO-ESTRELA-DO-FILME-2026-09-29]
    // Fica FORA das fatias que os guardiões executam (política → submitScene), para elas continuarem sendo as da base. [KINEO-ESTRELA-DO-FILME-2026-09-29]
    const estrelaMotor = estrelaDecisao.ok && estrelaDecisao.ativa ? estrelaDecisao.engine : motorDaEstrela(body.engine) // KINEO-ESTRELA-DO-FILME-2026-09-29
    const estrelaPlanoClassico = estrelaAtiva && anchorActive // KINEO-ESTRELA-DO-FILME-2026-09-29
      ? planoDaEstrela(scenes.map((s, i) => ({ prompt: classicScenePrompts[i], visual: s.aiPrompt || s.stockSearchQuery || s.description })), estrelaFicha ?? fichaDaEstrela(prompt, null), true, prompt) // KINEO-ESTRELA-DO-FILME-2026-09-29
      : null // KINEO-ESTRELA-DO-FILME-2026-09-29
    if (estrelaPlanoClassico) { // KINEO-ESTRELA-DO-FILME-2026-09-29
      providerSubmissionMayExist = true // still da estrela é trabalho pago da fal: o claim fica protegido, como no FLUX // KINEO-ESTRELA-DO-FILME-2026-09-29
      const estrelaResultado = await gerarStillsDaEstrela({ itens: estrelaPlanoClassico.flatMap((p) => (p.protagonista && p.prompt ? [{ indice: p.indice, prompt: visualParaImagemOuReserva(p.prompt) }] : [])), total: scenes.length, imageUrls: estrelaFotos, aspect: aspectRequested, userId: user.id, engine: estrelaMotor, pool: 4, budgetMs: 100_000, pollWindowMs: 45_000 }) // KINEO-ESTRELA-DO-FILME-2026-09-29
      for (let i = 0; i < scenes.length; i++) if (estrelaResultado.urls[i]) sceneStills[i] = estrelaResultado.urls[i] // KINEO-ESTRELA-DO-FILME-2026-09-29
      const relato = relatoDaEstrela(estrelaMotor, estrelaPlanoClassico, estrelaResultado.feitos) // KINEO-ESTRELA-DO-FILME-2026-09-29
      console.log(`[estrela] gen=${generationId} engine=${estrelaMotor} cenas=${relato.scenes} protagonista=${relato.anchored + relato.fallback} ancoradas=${relato.anchored} fallback=${relato.fallback} extra_usd=${(estrelaResultado.feitos * ESTRELA_STILL_USD).toFixed(2)}`) // KINEO-ESTRELA-DO-FILME-2026-09-29
      void writeServerEvent({ name: 'estrela_scene_anchored', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...relato, reasons: estrelaResultado.motivos, extra_usd: Math.round(estrelaResultado.feitos * ESTRELA_STILL_USD * 100) / 100 } }) // KINEO-ESTRELA-DO-FILME-2026-09-29
    } // KINEO-ESTRELA-DO-FILME-2026-09-29
    // ═══ KINEO-META95-PERSONAGEM-2010 [TRAVA 8.2 — vai do fundador 19/10 "Vai pra meta do 95"] — a FOLHA DE PERSONAGEM nas cenas que citam o personagem ═══
    // Desenho: docs/META95-PERSONAGEM-2026-10-20.md e o cabeçalho de lib/cinematic/folhaDePersonagem.ts. Só conta interna com `formatFlags: ["personagem"]` (PERSONAGEM_PUBLIC=false), [KINEO-META95-PERSONAGEM-2010]
    // motor clássico com still por cena (anchorActive), sem Estrela. Depois do pool FLUX e do bloco da Estrela, ANTES de qualquer POST de clipe: (1) UMA folha por personagem [KINEO-META95-PERSONAGEM-2010]
    // (FLUX dev, semente do filme + índice, 15 s cada, em paralelo); (2) o still de cada cena que cita o personagem sai do nano-banana-pro/edit com a(s) folha(s) como [KINEO-META95-PERSONAGEM-2010]
    // image_urls (gerarStillDaEstrela: o POST único + a moderação de saída da Estrela), pool de 4, 60 s; (3) o crítico do still recebe a folha como 2ª imagem e o critério [KINEO-META95-PERSONAGEM-2010]
    // IDENTITY, em 'enforce' (1 foto nova por cena, teto de 3 por filme, 35 s); (4) o still aprovado SUBSTITUI o FLUX daquela cena. O FLUX fica de reserva: folha, still ou [KINEO-META95-PERSONAGEM-2010]
    // moderação que falha = a cena sai exatamente como hoje. Sem o interruptor: nada disto roda (o `if` abaixo é a única porta). Fica FORA das fatias que os guardiões executam. [KINEO-META95-PERSONAGEM-2010]
    const folhaSemNome2511 = fichaSemNomeLigada(FICHA_SEM_NOME_2511, user.email) // KINEO-FICHA-SEM-NOME-2511 — a casa pede a folha sem o nome próprio (cliente e 'off': como hoje)
    // >>> KINEO-META95-PERSONAGEM-2010 bloco
    const folhasReprovadas2411 = new Set<string>() // KINEO-JUIZ-DA-FOLHA-2411 — as folhas que o juiz reprovou duas vezes (ou não leu): a admissão não as lê
    let juizDaFolhaRelato2411: RelatoDaFolha[] | null = null // KINEO-JUIZ-DA-FOLHA-2411 — para o claim (só a casa, com o interruptor)
    let folhasDaReferencia2411: Array<{ nome: string; url: string }> = [] // KINEO-FOLHA-DA-REFERENCIA-2411 — as folhas que a admissão da referência única pode ler mesmo descartadas (só com o interruptor)
    const elencoDaFolha1311 = elencoSemFichaCortada(elencoDoAjuste, fichaCortada1311) // KINEO-FICHA-POR-PLANO-2011 [rv21] — quem teve a ficha cortada não ganha folha (nada cortado = o elenco de sempre)
    // KINEO-DESENHO-FICHA-ROTA-0312 [CEO 03/12] — 1 protagonista e filme estilizado (ou protagonista não humano): o juiz da folha, a folha devolvida à admissão e a régua do
    // desenho na admissão. 'off' = nada (a main byte a byte); 'internal' = só a casa exata (casaExata0212, o mesmo critério da porta dos 15 s); cliente = o de hoje.
    const desenhoFicha0312 = decidirDesenhoFicha0312({ modo: typeof modoDaFolhaFalada2412 !== 'function' || typeof bichoDoFilme2412 === 'undefined' || typeof falantes2412 === 'undefined' ? DESENHO_FICHA_ROTA_0312 : modoDaFolhaFalada2412(DESENHO_FICHA_ROTA_0312, { falantes: falantes2412, bicho: bichoDoFilme2412, infantil: desenhoInfantil.ativo }) /* KINEO-DESENHO-FALA-PUBLICO-2412 — aberta ao cliente só no filme falado */, casaExata: casaExata0212, estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, elenco: elencoDaFolha1311 }) // KINEO-DESENHO-FICHA-ROTA-0312
    if (qualidadeFilme.gerarFolha && anchorActive && !estrelaAtiva && elencoDaFolha1311.length > 0) { // KINEO-META95-PERSONAGEM-2010 · KINEO-FILME15-ELENCO-2610 (era personagemElenco.elenco) // KINEO-QUALIDADE-TODOS-MOTORES-2910
      const generateCinematicSceneStill: typeof gerarStillDaCasa3011 = (pedido) => folhasAdiantadas3011.tomar(chaveDaFolha(pedido)) ?? gerarStillDaCasa3011(pedido) // KINEO-VELOCIDADE-3011 — neste bloco: o pedido idêntico ao adiantado usa a promessa em voo; qualquer outro (folha nova do juiz, sem folha) gera como sempre
      const t0Personagem = Date.now() // KINEO-META95-PERSONAGEM-2010
      providerSubmissionMayExist = true // folha e stills com folha são trabalho pago da fal: o claim fica protegido, como no FLUX // KINEO-META95-PERSONAGEM-2010
      const personagemMotor = wantsKling ? 'kling' : wantsVeo ? 'veo' : 'seedance' // KINEO-META95-PERSONAGEM-2010
      const elencoP = elencoDaFolha1311 // KINEO-FICHA-POR-PLANO-2011 [rv21] (era elencoDoAjuste) · KINEO-META95-PERSONAGEM-2010 · KINEO-FILME15-ELENCO-2610 (era personagemElenco.elenco)
      const visuaisP = scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description) // KINEO-META95-PERSONAGEM-2010 — a decisão "quem está na cena" lê o plano cru, como a Estrela
      const cenasP = cenasDoElenco(classicScenePrompts, scenes.map((s) => s.voiceover ?? ''), elencoP, false, presenca2511 /* KINEO-QUEM-APARECE-2511 */).filter((c) => c.nomes.length > 0 && !fichaCortada1311.indices.has(c.indice) /* KINEO-FICHA-POR-PLANO-2011 [rv22]: plano cortado = still de texto, sem folha */).slice(0, PERSONAGEM_MAX_STILLS) // KINEO-META95-PERSONAGEM-AJUSTE-2010 — quem está na cena: o visual diz se há alguém, a FALA diz quem; era: cenasComPersonagem(visuaisP, elencoP) // KINEO-QUALIDADE-TODOS-MOTORES-2910
      const motivosP: Partial<Record<MotivoStillComFolha, number>> = {} // KINEO-META95-PERSONAGEM-AJUSTE-2010
      let reconferidasP = 0 // KINEO-META95-PERSONAGEM-AJUSTE-2010
      const folhasP = await Promise.all(elencoP.map((f, i) => { // KINEO-QUALIDADE-TODOS-MOTORES-2910 · KINEO-HERANCA-DO-PERSONAGEM-0612 · KINEO-CARTOON-DUAS-PORTAS-0612
        if (portaCartoon0612?.usarFolhaPronta && portaCartoon0612.urlFolhaPronta && f.protagonista) {
          return Promise.resolve(portaCartoon0612.urlFolhaPronta)
        }
        const urlHerdadaEp1 = herancaPersonagem0612?.referencias.find((r) => r.nome.toLowerCase() === f.nome.toLowerCase())?.url ?? null
        if (urlHerdadaEp1) return Promise.resolve(urlHerdadaEp1)
        return qualidadeHerdada ? Promise.resolve(referenciaDaCena(qualidadeHerdada, [f])?.url ?? null) : generateCinematicSceneStill({ scenePrompt: visualParaImagemOuReserva(aplicarEpocaVisual(promptDaFolha(f, styleAnchor, folhaSemNome2511), epocaVisual?.ficha, true)), styleSuffix: '', seed: (generationSeed + 7_919 * (101 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested })
      })) // KINEO-QUALIDADE-TODOS-MOTORES-2910
      // KINEO-DIALOGO-VIRA-FALA-2412 — quem fala ficou sem imagem: UMA segunda tentativa, só dele. Falhou de novo: para aqui, antes das imagens feitas com ela (que custam mais).
      if (typeof falaExigida2412 !== 'undefined' && falaExigida2412 && falantes2412 && !qualidadeHerdada && folhasP.some((url) => !url)) {
        await Promise.all(elencoP.map(async (f, i) => { if (!folhasP[i]) folhasP[i] = await gerarStillDaCasa3011({ ...pedidoDaFolha3011(f, i, folhaSemNome2511), seed: (generationSeed + 7_919 * (301 + i)) % 2_147_483_647 }) }))
        if (folhasP.some((url) => !url)) return await pararSemFalaAgora2412('sem_referencia', 'folha_nao_saiu')
      }
      const folhaDe = new Map<string, string>(elencoP.flatMap((f, i): Array<[string, string]> => (folhasP[i] ? [[f.nome, folhasP[i] as string]] : []))) // KINEO-META95-PERSONAGEM-2010
      // KINEO-JUIZ-DA-FOLHA-2411 [CEO 24/11, Bolt ab9a1d7a: a folha saiu cachorro-robô e o filme seguiu a folha] — a casa, no filme grátis do Kling 4, com folha nova (herdada não): cada folha é LIDA antes de
      // qualquer imagem-chave. Reprovou: UMA folha nova com a instrução do que faltou, e ela passa a ser a folha do filme. Reprovou de novo ou sem leitura: a folha segue no caminho de hoje (imagens-chave),
      // mas a admissão da referência única não a lê. Cliente e 'off': o `if` não entra (nenhuma chamada).
      if (juizDaFolhaLigado(JUIZ_DA_FOLHA_2411, user.email) && kling4TrialCandidate && !qualidadeHerdada && !ensaioPersonagemFixo /* [revisora, v3] o ensaio do personagem fixo fica como hoje */ && folhaDe.size > 0
        || (typeof desenhoFicha0312 !== 'undefined' && desenhoFicha0312.juiz && kling4TrialCandidate && !qualidadeHerdada && !ensaioPersonagemFixo && folhaDe.size > 0) /* KINEO-DESENHO-FICHA-ROTA-0312 — o desenho de 1 protagonista com a chave: a mesma leitura e a mesma folha nova (as fatias que os guardiões executam não têm a decisão no escopo) */) {
        const formaDoFilme2511 = formaNoFilme(FORMA_DA_FOLHA_2511, user.email) // KINEO-FORMA-NOS-FILMES-2511: a casa com 'internal' = 'on' (o head_check vai ao leitor e decide); o resto = 'off', o de antes
        const julgadas = await Promise.all(elencoP.filter((f) => folhaDe.has(f.nome)).map((f, i) => julgarAFolha({ ficha: f, url: folhaDe.get(f.nome) as string, filmeFotorreal: !isStylizedLook(styleAnchor) && !desenhoInfantil.ativo, lookPhrase: styleAnchor.lookPhrase, forma: formaDoFilme2511 },
          { ler: (descricao, url) => lerAFolha(descricao, url, { forma: formaDoFilme2511 }), gerar: (instrucao) => generateCinematicSceneStill({ scenePrompt: visualParaImagemOuReserva(aplicarEpocaVisual(promptDaFolha(f, styleAnchor, folhaSemNome2511), epocaVisual?.ficha, true) + instrucao), styleSuffix: '', seed: (generationSeed + 7_919 * (201 + i)) % 2_147_483_647, pollWindowMs: 15_000, aspect: aspectRequested }) })))
        for (const j of julgadas) { if (j.url) folhaDe.set(j.nome, j.url); else folhasReprovadas2411.add(j.nome) }
        juizDaFolhaRelato2411 = julgadas.map((j) => j.relato)
      }
      if (qualitySnapshot) qualitySnapshot.characterReferences = Array.from(folhaDe, ([nome, url]) => ({ nome, url })) // KINEO-QUALIDADE-TODOS-MOTORES-2910
      // KINEO-ELENCO-TRAVA-0311 — (d) humano/animal de ficha rala (a menina de 6 palavras do caso youbykh) ganha âncoras LIDAS da folha — a imagem que gera todo still — numa chamada de visão
      // KINEO-ELENCO-TRAVA-0311 — (6 s, em paralelo, uma vez por filme; nunca nome de gente real): idade, cabelo, pele, roupa / porte, pelagem. A ficha nova troca a antiga em todo prompt e viaja verbatim.
      const ancorasLidasP: string[] = [] // KINEO-ELENCO-TRAVA-0311
      const fichaIdade1911 = fichaIdadeLigada(FICHA_IDADE_ESCRITA_1911, isDryRunAccount(user.email)) && !!pedidoSemantico?.elenco // [revisor 19/11, 7ª passada] o leitor do elenco falhou (prazo, 16% dos filmes) = a idade nada muda // KINEO-FICHA-IDADE-ESCRITA-1911 — B1(b): a idade da folha só quando o texto escreve a idade; a roupa fica
      const idadesEscritas1911 = nomesComIdadeEscrita(pedidoSemantico?.elenco) // KINEO-FICHA-IDADE-ESCRITA-1911 — o age_text conferido pelo leitor (depois da 2ª leitura)
      const ralasP = qualidadeHerdada ? [] : elencoP.filter((f) => folhaDe.has(f.nome) && fichaRala(f)) // KINEO-ELENCO-TRAVA-0311 — herdado: as fichas do card vencem
      if (ralasP.length > 0) { const lidas = await Promise.all(ralasP.map((f) => lerAncorasDaFolha(f, folhaDe.get(f.nome) as string).then((a) => fichaIdade1911 ? ancorasComIdadeDoTexto(a, idadeEscritaDoNome(idadesEscritas1911, f.nome)) : a))); /* KINEO-FICHA-IDADE-ESCRITA-1911 — B1(b) */ const paresAncora: Array<[string, string]> = []; ralasP.forEach((f, k) => { const nova = fichaComAncoras(f, lidas[k]); const i = elencoP.findIndex((e) => e.nome === f.nome); if (nova.canonica !== f.canonica && i >= 0) { paresAncora.push([f.canonica, nova.canonica]); elencoP[i] = nova; ancorasLidasP.push(f.nome) } }); if (paresAncora.length > 0) for (let i = 0; i < classicScenePrompts.length; i++) classicScenePrompts[i] = trocarFichaNoPrompt(classicScenePrompts[i], paresAncora) } // KINEO-ELENCO-TRAVA-0311
      // KINEO-ELENCO-TRAVA-0311 — (a) TODA cena com personagem leva a ficha travada no prompt do still E do clipe (a cena 2 da menina saiu sem ela: cenas_com_ficha_no_prompt [1,3])
      const cenasTravaP = cenasDoElenco(classicScenePrompts, scenes.map((s) => s.voiceover ?? ''), elencoP, false, presenca2511 /* KINEO-QUEM-APARECE-2511 */) // KINEO-ELENCO-TRAVA-0311 — todas as cenas (cenasP para no teto de stills)
      for (const c of cenasTravaP) if (c.nomes.length > 0 && !fichaCortada1311.indices.has(c.indice) /* KINEO-FICHA-POR-PLANO-2011 [rv21]: o plano cortado fica cortado */) classicScenePrompts[c.indice] = garantirFichasNoPrompt(classicScenePrompts[c.indice], elencoP.filter((f) => c.nomes.includes(f.nome)).map(f => fichaDoPlano15(c.indice, f))) // KINEO-ELENCO-TRAVA-0311
      const referenciaP: (DecisaoDaReferencia | null)[] = new Array(scenes.length).fill(null) // KINEO-ELENCO-TRAVA-0311 — ok | retry_ok | vizinha | texto_ficha, por cena
      const stillsP: (string | null)[] = new Array(scenes.length).fill(null) // KINEO-META95-PERSONAGEM-2010
      const filaP = cenasP.filter((c) => c.nomes.some((n) => folhaDe.has(n))) // KINEO-META95-PERSONAGEM-2010 — cena cujo personagem ficou sem folha: still de hoje
      const prazoP = Date.now() + Math.min(110_000, Math.max(60_000, filaP.length * 8_000)) // KINEO-META95-PERSONAGEM-2010 · KINEO-ELENCO-ATE-O-FIM-0511 — era 60_000: com 11+ cenas, as últimas estouravam o prazo do lote
      const fichasDaCena = (c: { indice: number; nomes: string[] }) => elencoP.filter((f) => c.nomes.includes(f.nome) && folhaDe.has(f.nome)).map(f => fichaDoPlano15(c.indice, f)) // KINEO-META95-PERSONAGEM-2010
      const folhasDaCena = (c: { indice: number; nomes: string[] }) => fichasDaCena(c).map((f) => folhaDe.get(f.nome) as string) // KINEO-META95-PERSONAGEM-2010 — 2 personagens na cena = 2 folhas no image_urls (o edit aceita até 14)
      const vagasP3011 = novasVagasDaFolha(velocidadeLigada(FOTOS_COM_FOLHA_3011, user.email)) // KINEO-VELOCIDADE-3011 — 8 vagas (a casa) e recuo para 4 quando um envio falha (429/limite); cliente e 'off': 4, como sempre
      const trabalhadorP = async (vaga = 0 /* KINEO-VELOCIDADE-3011 */) => { while (filaP.length > 0 && Date.now() < prazoP && vagasP3011.segue(vaga) /* KINEO-VELOCIDADE-3011 */) { const c = filaP.shift()!; let r = await gerarStillComFolha({ prompt: visualParaImagemOuReserva(promptDoStillComFolhaAjuste(classicScenePrompts[c.indice], fichasDaCena(c), aspectRequested)), imageUrls: folhasDaCena(c), aspect: aspectRequested, userId: user.id, engine: `personagem:${personagemMotor}`, pollWindowMs: Math.max(5_000, Math.min(40_000, prazoP - Date.now())), fichas: fichasDaCena(c) }); motivosP[r.motivo] = (motivosP[r.motivo] ?? 0) + 1; if (r.envioFalhou) vagasP3011.bateu() /* KINEO-VELOCIDADE-3011 — o envio falhou (o 429 que a falQueue já repetiu): as vagas extras param */; const planoR = r.url ? null : planoDaRetentativa(r, prazoP - Date.now()); if (r.url) referenciaP[c.indice] = 'ok'; else if (planoR) { const r2 = await gerarStillComFolha({ prompt: visualParaImagemOuReserva(promptDoStillComFolhaAjuste(classicScenePrompts[c.indice], fichasDaCena(c), aspectRequested)), imageUrls: folhasDaCena(c), aspect: aspectRequested, userId: user.id, engine: `personagem:${personagemMotor}`, pollWindowMs: planoR.janelaMs, fichas: fichasDaCena(c), retomar: planoR.retomar }); if (r2.url) { r = r2; referenciaP[c.indice] = 'retry_ok' } } /* KINEO-ELENCO-TRAVA-0311 — (a) UMA 2ª tentativa dentro do prazo do lote: o prazo estourado LÊ o mesmo pedido; POST novo só com a fal dizendo FAILED ou foto fora do formato; envio que lançou (ambíguo) nunca é repetido — vai direto à vizinha / texto_ficha */ if (r.reconferida && r.url) reconferidasP++; if (r.url) stillsP[c.indice] = r.url } } // KINEO-META95-PERSONAGEM-AJUSTE-2010 — formato do filme por extenso + sem painel; still fora do formato ou barrado = o FLUX; era: gerarStillDaEstrela({ prompt: promptDoStillComFolha(…) … })
      if (filaP.length > 0) await Promise.all(Array.from({ length: Math.min(vagasP3011.largura, filaP.length) }, (_, vaga) => trabalhadorP(vaga))) // KINEO-META95-PERSONAGEM-2010 · KINEO-VELOCIDADE-3011 — era: Math.min(4, filaP.length), () => trabalhadorP()
      if (vagasP3011.recuou()) console.log(`[personagem] gen=${generationId} KINEO-VELOCIDADE-3011 recuo para ${4} vagas (envio falhou no limite da fal)`) // KINEO-VELOCIDADE-3011
      const criticoP = novoFilmeDoCritico(modoDoCriticoDoStill() === 'off' ? 'off' : 'enforce', { prazo: Date.now() + PERSONAGEM_CRITICO_PRAZO_MS }) // KINEO-META95-PERSONAGEM-AJUSTE-2010 — o edit leva 15-40 s: 35 s de prazo matavam a refação; era: { prazo: Date.now() + 35_000 }
      const relatosP: RelatoCriticoStill[] = [] // KINEO-META95-PERSONAGEM-2010
      // KINEO-JUIZ-FICHA-2710 — item 1: o still com folha reprovado em identidade/sujeito cuja refação também reprovou NÃO segue (27/10: Krishna 30→20 FAIL seguiu a original, 30→40 FAIL seguiu a refeita; morango 30/30/40). O juiz (lib/cinematic/juizFicha julgarSemFolha) pede UM still de texto puro (FLUX, sem folha, as palavras do cliente na frente),
      // KINEO-JUIZ-FICHA-2710 — julga-o sem referência e segue o de nota maior; a mesma reprovação em 2+ cenas = a folha está errada e o filme inteiro volta ao texto puro. Teto: 1 still extra por cena reprovada, STILL_CRITIC_MAX_REGERACOES_FILME por filme, dentro do prazo do crítico com folha. Decisão no evento do crítico (fallback) e no evento da folha (folha_descartada).
      const juizFichaEstado = novoJuizFicha({ prazo: criticoP.prazo }) // KINEO-JUIZ-FICHA-2710
      const semFolhaP: (string | null)[] = new Array(scenes.length).fill(null) // KINEO-JUIZ-FICHA-2710 — o still de texto puro de cada cena, quando saiu
      const fluxAntesP = sceneStills.slice() // KINEO-JUIZ-FICHA-2710 — o FLUX original de cada cena (a reserva se a folha for descartada)
      await Promise.all(cenasP.filter((c) => stillsP[c.indice]).map(async (c) => { // KINEO-META95-PERSONAGEM-2010
        const fichas = fichasDaCena(c) // KINEO-META95-PERSONAGEM-2010
        const julgado = await criticarStill({ indice: c.indice, url: stillsP[c.indice] as string, mostra: visuaisP[c.indice], fala: scenes[c.indice].voiceover ?? '', prompt: promptDoStillComFolhaAjuste(classicScenePrompts[c.indice], fichas, aspectRequested), seed: generationSeed, referencia: { url: folhasDaCena(c)[0], descricao: fichas.map((f) => f.canonica).join('; ') } }, { // KINEO-META95-PERSONAGEM-AJUSTE-2010 — a foto nova parte do MESMO prompt do still (formato + sem painel); era: promptDoStillComFolha(classicScenePrompts[c.indice], fichas)
          filme: criticoP, tetoCenaMs: PERSONAGEM_CRITICO_TETO_CENA_MS, janelaRegeracaoMs: PERSONAGEM_REGERACAO_JANELA_MS, minRegeracaoMs: PERSONAGEM_REGERACAO_MIN_MS, relatarMotivo: true, // KINEO-META95-PERSONAGEM-AJUSTE-2010 — CAUSA da refação que não saía (regeracao_ok=false): o crítico esperava a foto nova 9 s (janela do FLUX) e o edit leva 15-40 s → provider_timeout; era: filme: criticoP,
          gerarStill: async (promptNovo, _seed, pollWindowMs) => { const r = await gerarStillComFolha({ prompt: visualParaImagemOuReserva(promptNovo), imageUrls: folhasDaCena(c), aspect: aspectRequested, userId: user.id, engine: `personagem:${personagemMotor}`, pollWindowMs, fichas }); return { url: r.url, motivo: r.motivo } }, // KINEO-META95-PERSONAGEM-AJUSTE-2010 — a foto nova também sai do edit com a folha, com formato e moderação conferidos, e o MOTIVO vai ao relato; era: (await gerarStillDaEstrela({ … })).url
        }) // KINEO-META95-PERSONAGEM-2010
        stillDecisionReports.push(julgado.relato) // KINEO-JUIZ-ESTADOS-3010
        relatosP.push(julgado.relato) // KINEO-META95-PERSONAGEM-2010
        stillsP[c.indice] = julgado.url // KINEO-META95-PERSONAGEM-2010
        const semFolha = await julgarSemFolha(juizFichaEstado, { indice: c.indice, relato: julgado.relato, scenePrompt: classicScenePrompts[c.indice], visual: visuaisP[c.indice], fala: scenes[c.indice].voiceover ?? '', fichas, seed: generationSeed }, { gerarStill: (scenePrompt, seed, pollWindowMs) => generateCinematicSceneStill({ scenePrompt: visualParaImagemOuReserva(scenePrompt), styleSuffix: '', ...(romanceAdulto.ativo ? { adultSuffix: ROMANCE_ADULT_SUFFIX } : {}), seed, pollWindowMs, aspect: aspectRequested }) }) // KINEO-JUIZ-FICHA-2710 — o still de texto puro sai do MESMO gerador do still clássico (FLUX), sem folha
        if (semFolha.url) stillDecisionExtras.push({ cena: c.indice + 1, url: semFolha.url, veredito: semFolha.veredito, nota: semFolha.nota }) // KINEO-JUIZ-ESTADOS-3010
        if (semFolha.url) semFolhaP[c.indice] = semFolha.url // KINEO-JUIZ-FICHA-2710
        if (kling4TrialCandidate && semFolha.url && semFolha.veredito === 'PASS') {
          kling4ExtraStillApprovals.push({ cena: c.indice + 1, url: semFolha.url, veredito: semFolha.veredito })
        }
        if (semFolha.url && semFolha.escolha === 'sem_folha') referenciaP[c.indice] = 'texto_ficha' // KINEO-ELENCO-TRAVA-0311 — o juiz escolheu o still de texto puro: a cena seguiu SEM a folha (o portão a refaz primeiro)
        if (semFolha.url && semFolha.escolha === 'sem_folha') stillsP[c.indice] = semFolha.url // KINEO-JUIZ-FICHA-2710 — a cena segue o texto puro
        Object.assign(julgado.relato, metadadoSemFolha(semFolha), semFolha.url && semFolha.escolha === 'sem_folha'
          ? { decisao_final_fallback: { url_final: semFolha.url, ...decisaoFinalStill(semFolha.veredito === 'PASS' || semFolha.veredito === 'FAIL' || semFolha.veredito === 'ERRO' ? semFolha.veredito : 'PULADO', semFolha.nota) } } : {}) // KINEO-JUIZ-FICHA-2710 — a decisão entra no evento cinematic_still_critic desta cena (fallback: 'sem_folha' | 'folha' | null), que a linha abaixo espalha
        void writeServerEvent({ name: STILL_CRITIC_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, engine: personagemMotor, path_kind: 'personagem', ...julgado.relato } }) // KINEO-META95-PERSONAGEM-2010
      })) // KINEO-META95-PERSONAGEM-2010
      const folhaDescartada = folhaErrada(juizFichaEstado.resultados.map((r) => r.decisao)) // KINEO-JUIZ-FICHA-2710 — a mesma reprovação de identidade em 2+ cenas: a folha está errada
      if (folhaServeAReferencia2411(relatosP)) folhasDaReferencia2411 = Array.from(folhaDe, ([nome, url]) => ({ nome, url })) // KINEO-FOLHA-DA-REFERENCIA-2411 — toda identidade reprovada veio com 'estilo' (a imagem-chave em outro meio, não outro personagem): a folha serve à referência, que não usa imagem-chave
      if (folhaDescartada) { const finais = stillsFinaisDaFolha({ comFolha: stillsP, semFolha: semFolhaP, flux: fluxAntesP, folhaDescartada }); for (let i = 0; i < scenes.length; i++) stillsP[i] = finais[i]; console.warn(`[juiz-ficha] gen=${generationId} FOLHA DESCARTADA: identidade reprovada em ${juizFichaEstado.resultados.filter((r) => r.decisao.precisa).length} cenas; o filme volta ao texto puro (sem folha: ${semFolhaP.filter(Boolean).length}, FLUX: ${fluxAntesP.filter(Boolean).length})`) } // KINEO-JUIZ-FICHA-2710 — texto puro quando existe, senão o FLUX original (null = o laço abaixo deixa o FLUX)
      for (let i = 0; i < scenes.length; i++) if (stillsP[i]) sceneStills[i] = stillsP[i] // KINEO-META95-PERSONAGEM-2010 — o still com folha vence o FLUX daquela cena
      if (portaCartoon0612?.ativa && desenhoInfantil.ativo) { // KINEO-CARTOON-DUAS-PORTAS-0612 — no Cartoon, quadro reprovado por identidade (ou fallback sem_folha reprovado) NUNCA segue ao motor
        const protNome0612 = desenhoInfantil.personagem.name
        const guardaCartoon0612 = filtrarQuadrosReprovadosIdentidadeCartoon0612({
          ativo: true,
          cenas: scenes.map((_, idx) => {
            const rel = relatosP.find((r) => r.cena === idx + 1) ?? null
            const resSem = juizFichaEstado.resultados.find((x) => x.cena === idx + 1) ?? null
            const nomesDaCena = cenasP.find((c) => c.indice === idx)?.nomes ?? []
            const contemProt = nomesDaCena.some((n) => n.toLowerCase() === protNome0612.toLowerCase())
            return {
              cenaIndice: idx,
              stillUrl: sceneStills[idx] ?? null,
              veredito: rel?.veredito_final ?? rel?.veredito ?? null,
              problemas: rel?.problemas ?? [],
              escolhida: rel?.escolhida ?? null,
              fallbackSemFolha: resSem?.escolha === 'sem_folha',
              vereditoSemFolha: resSem?.veredito ?? null,
              contemProtagonista: contemProt || nomesDaCena.length === 0,
              coadjuvanteSozinho: nomesDaCena.length > 0 && !contemProt,
            }
          }),
        })
        for (let i = 0; i < scenes.length; i++) {
          sceneStills[i] = guardaCartoon0612.stillsFinais[i] ?? null
          const gPlano = garantirEscolhidoNoPlanoCartoon0612(classicScenePrompts[i], protNome0612, desenhoInfantil.personagem.sheet)
          if (gPlano.corrigido) classicScenePrompts[i] = gPlano.prompt
        }
        if (guardaCartoon0612.bloqueados > 0) {
          console.warn(`[cartoon-0612] gen=${generationId} quadros reprovados bloqueados=${guardaCartoon0612.bloqueados} vizinha=${guardaCartoon0612.trocadosPorVizinha} folha_pronta=${guardaCartoon0612.removidosParaFolhaPronta}`)
        }
      }
      // KINEO-ELENCO-TRAVA-0311 — (a) cena com personagem que ficou SEM still com folha (2 tentativas falharam, ou passou do prazo do lote) nunca segue calada no FLUX de texto: o still aprovado
      // KINEO-ELENCO-TRAVA-0311 — mais próximo com o MESMO elenco vira o 1º quadro (vizinha); sem nenhum, um still FLUX NOVO do prompt que agora carrega a ficha inteira (estilo + âncoras) — texto_ficha.
      // KINEO-ELENCO-TRAVA-0311 — Folha descartada pelo juiz (identidade errada em 2+ cenas): a decisão dele vale, a cena segue o texto puro e fica marcada texto_ficha (o portão não refaz com essa folha).
      const vizinhaDeP: Record<number, number> = {} // KINEO-ELENCO-TRAVA-0311
      const semReferenciaP = cenasTravaP.filter((c) => c.nomes.length > 0 && cenasP.some((q) => q.indice === c.indice) && !(stillsP[c.indice] && !folhaDescartada)) // KINEO-ELENCO-TRAVA-0311 — só as cenas que tinham direito ao still com folha (teto PERSONAGEM_MAX_STILLS); as de depois do teto seguem como hoje, com a ficha no prompt
      const vizinhasUsadasP = new Set<string>() // KINEO-ELENCO-TRAVA-0311 — um still vizinho abre no máximo UMA cena a mais (dois clipes no mesmo quadro = a cena repetida)
      await Promise.all(semReferenciaP.map(async (c) => { // KINEO-ELENCO-TRAVA-0311
        const v = folhaDescartada ? null : vizinhaDoElenco(c.indice, c.nomes, cenasTravaP, stillsP.map((u) => (u && vizinhasUsadasP.has(u) ? null : u))) // KINEO-ELENCO-TRAVA-0311
        if (v) vizinhasUsadasP.add(v.url) // KINEO-ELENCO-TRAVA-0311
        if (v) { sceneStills[c.indice] = v.url; referenciaP[c.indice] = 'vizinha'; vizinhaDeP[c.indice] = v.indice + 1; return } // KINEO-ELENCO-TRAVA-0311
        referenciaP[c.indice] = 'texto_ficha' // KINEO-ELENCO-TRAVA-0311
        if (folhaDescartada) return // KINEO-ELENCO-TRAVA-0311 — o texto puro do juiz já está no laço acima
        const novo = await generateCinematicSceneStill({ scenePrompt: visualParaImagemOuReserva(classicScenePrompts[c.indice]), styleSuffix: '', ...(romanceAdulto.ativo ? { adultSuffix: ROMANCE_ADULT_SUFFIX } : {}), seed: generationSeed, pollWindowMs: 15_000, aspect: aspectRequested }).catch(() => null) // KINEO-ELENCO-TRAVA-0311 — o MESMO gerador do still clássico; falhou = fica o FLUX de antes
        if (novo) sceneStills[c.indice] = novo // KINEO-ELENCO-TRAVA-0311
      })) // KINEO-ELENCO-TRAVA-0311
      if (kling4TrialCandidate && typeof aberturaAprovada2212 === 'function') { // IMAGEM-APROVADA-2212 — juiz sem resposta ou quadro sem juiz não tiram a abertura aprovada
        const abertura2212 = aberturaAprovada2212({ atual: sceneStills[0], original: fluxAntesP[0], relatosDoOriginal: bancoProvaCriticoFlux, relatosDoPersonagem: relatosP, extras: stillDecisionExtras,
          personagemFixo: desenhoInfantil.ativo || !!qualidadeHerdada || !!herancaPersonagem0612 || !!body.characterId || !!privatePair || estrelaAtiva || ancorasLidasP.length > 0,
          cenasAtuais: sceneStills, cenasOriginais: fluxAntesP })
        if (abertura2212.voltou) {
          sceneStills[0] = abertura2212.url
          console.warn(`[personagem] gen=${generationId} IMAGEM-APROVADA-2212: a abertura aprovada voltou no lugar de imagem sem aprovação`)
          void writeServerEvent({ name: 'abertura_aprovada_2212', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, voltou: true } })
        }
      }
      if (semReferenciaP.length > 0) console.warn(`[personagem] gen=${generationId} KINEO-ELENCO-TRAVA: cenas sem still com folha → ${semReferenciaP.map((c) => `${c.indice + 1}:${referenciaP[c.indice]}${vizinhaDeP[c.indice] ? `(da ${vizinhaDeP[c.indice]})` : ''}`).join(' ')}`) // KINEO-ELENCO-TRAVA-0311
      // KINEO-QUALIDADE-TODOS-MOTORES-2910 — save final approved stills, not rejected intermediate frames.
      if (qualitySnapshot) {
        qualitySnapshot.characters = snapshotCast([...elencoP], customLead)
        qualitySnapshot.characterReferences = folhaDescartada ? [] : qualitySnapshot.characterReferences.filter(ref => cenasP.some(c => c.nomes.includes(ref.nome) && relatosP.some(r => r.cena === c.indice + 1 && !!stillsP[c.indice] && stillFoiAprovado(r, stillsP[c.indice]!)))) // KINEO-QUALIDADE-TODOS-MOTORES-2910
        if (portaCartoon0612?.ativa && desenhoInfantil.ativo && portaCartoon0612.usarFolhaPronta && portaCartoon0612.urlFolhaPronta) { // KINEO-CARTOON-DUAS-PORTAS-0612 — folha pronta do personagem escolhido fica sempre no slot 0
          const urlPronta = portaCartoon0612.urlFolhaPronta
          const protNome = desenhoInfantil.personagem.name
          const outrasRefs = qualitySnapshot.characterReferences.filter((r) => r.nome.toLowerCase() !== protNome.toLowerCase() && r.url !== urlPronta)
          qualitySnapshot.characterReferences = [{ nome: protNome, url: urlPronta }, ...outrasRefs]
          qualitySnapshot.portraitUrl = urlPronta
        }
        qualitySnapshot.approvedStills = qualitySnapshot.approvedStills.filter(s => sceneStills.includes(s.url))
        for (const r of relatosP) {
          const i = r.cena - 1
          if (stillsP[i] && sceneStills[i] === stillsP[i] && stillFoiAprovado(r, stillsP[i]!))
            registrarStillAprovado(stillsP[i]!, classicScenePrompts[i], scenes[i].voiceover ?? '', cenasP.find(c => c.indice === i)?.nomes ?? [])
        }
      }
      bancoProvaFolha = { folhas: folhaDe.size, stills: stillsP.filter(Boolean).length, urls: Array.from(folhaDe.values()), relatos: relatosP } // KINEO-BANCO-PROVA-2710
      personagemRelatoFinal = { ...relatoDoPersonagem({ engine: personagemMotor, elenco: elencoP, casting: personagemElenco.casting, folhas: folhaDe.size, folhasFalhadas: elencoP.length - folhaDe.size, cenas: scenes.length, cenasComPersonagem: cenasP.length, stillsOk: stillsP.filter(Boolean).length, critico: relatosP.map((r) => ({ cena: r.cena, veredito: r.veredito, problemas: r.problemas, regerou: r.regerou, escolhida: r.escolhida })), ms: Date.now() - t0Personagem }), ...relatoDoAjuste({ motivos: motivosP, reconferidas: reconferidasP, cenas: personagemCenas?.cenas ?? cenasDoElenco(visuaisP, scenes.map((s) => s.voiceover ?? ''), elencoP), comFicha: personagemCenas?.comFicha ?? [], semGente: personagemCenas?.semGente ?? [], regeracoes: relatosP, elenco: elencoP }) } // KINEO-META95-PERSONAGEM-AJUSTE-2010 — + os motivos de cada still, a reconferência, as cenas pela fala/sem gente e o motivo de cada refação; era: personagemRelatoFinal = relatoDoPersonagem({ … })
      if (personagemRelatoFinal) personagemRelatoFinal = { ...personagemRelatoFinal, ...relatoJuizFicha(juizFichaEstado, folhaDescartada, [...(fichaLiteral?.literais ?? []), ...(fichaLiteral15?.literais ?? [])]) } // KINEO-JUIZ-FICHA-2710 — folha_descartada, cenas sem folha, fichas literais
      const stillFallbackP = cenasTravaP.filter((c) => c.nomes.length > 0).map((c) => ({ cena: c.indice + 1, decisao: referenciaP[c.indice], ...(vizinhaDeP[c.indice] ? { de: vizinhaDeP[c.indice] } : {}) })) // KINEO-ELENCO-TRAVA-0311
      const elencoTravaExtra = { elenco_trava: ELENCO_TRAVA_VERSAO, still_fallback: stillFallbackP, ancoras_lidas: ancorasLidasP } // KINEO-ELENCO-TRAVA-0311
      if (personagemRelatoFinal) personagemRelatoFinal = { ...personagemRelatoFinal, ...elencoTravaExtra } // KINEO-ELENCO-TRAVA-0311 — still_fallback: [{cena, decisao: ok|retry_ok|vizinha|texto_ficha, de?}] no evento da folha e no claim
      elencoTravaRelato = { versao: ELENCO_TRAVA_VERSAO, estilo: styleAnchor.look, ancoras: ancorasLidasP, cenas: cenasTravaP.filter((c) => c.nomes.length > 0).map((c) => { const folhasC = folhaDescartada ? [] : folhasDaCena(c); return { cena: c.indice + 1, nomes: c.nomes, referencia: referenciaP[c.indice], folhas: folhasC, prompt_still: folhasC.length > 0 ? visualParaImagemOuReserva(promptDoStillComFolhaAjuste(classicScenePrompts[c.indice], fichasDaCena(c), aspectRequested)).slice(0, 2600) : null, ...(vizinhaDeP[c.indice] ? { vizinha_de: vizinhaDeP[c.indice] } : {}) } }) } // KINEO-ELENCO-TRAVA-0311
      console.log(`[personagem] gen=${generationId} engine=${personagemMotor} elenco=${elencoP.length} folhas=${folhaDe.size}/${elencoP.length} cenas_com_personagem=${cenasP.length}/${scenes.length} stills_ok=${personagemRelatoFinal.stills_ok} fallback=${personagemRelatoFinal.fallback} critico=${relatosP.map((r) => `${r.cena}:${r.veredito}${r.regerou ? '→' + r.escolhida : ''}`).join(' ')} extra_usd=${personagemRelatoFinal.extra_usd.toFixed(3)} ${personagemRelatoFinal.ms} ms`) // KINEO-META95-PERSONAGEM-2010
      void writeServerEvent({ name: PERSONAGEM_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, ...personagemRelatoFinal } }) // KINEO-META95-PERSONAGEM-2010
    } // KINEO-META95-PERSONAGEM-2010
    // <<< KINEO-META95-PERSONAGEM-2010 bloco

    // ═══ KINEO-BANCO-PROVA-2710 [TRAVA 8.2 — vai do fundador 27/10 "aprovo banco"] — O BANCO DE PEDIDOS-PROVA PARA AQUI ═══
    // dry_run:'stills' (gate lá em cima: só conta do ensaio de $0). O pedido real do cliente já percorreu planner → prompts por // KINEO-BANCO-PROVA-2710
    // cena → still FLUX por cena → crítico do still (e a folha de personagem do filme de 15 s). Este é o ÚLTIMO ponto antes do // KINEO-BANCO-PROVA-2710
    // 1º POST de clipe (submitAllScenes, logo abaixo): nada de vídeo, voz, música ou compose; o débito de nascimento é // KINEO-BANCO-PROVA-2710
    // estornado pelo mesmo caminho do dry_run (releaseBirthClaim); nenhuma linha em `videos` nasce (ela só nasce no compose). // KINEO-BANCO-PROVA-2710
    // Sai: a nota do caso (metade crítico, metade expectativas do caso conferidas numa chamada de visão com todos os stills), // KINEO-BANCO-PROVA-2710
    // as falhas por tipo (identidade/sujeito/anatomia/texto/artefato/sem_still/expectativa) e o detalhe cena a cena. // KINEO-BANCO-PROVA-2710
    // Um evento banco_prova_caso por caso (session_id = generation_id). Custo real ≈ US$ 0,05-0,45 por caso (stills + visão). // KINEO-BANCO-PROVA-2710
    if (bancoProvaStills) { // KINEO-BANCO-PROVA-2710
      const bancoEngine = wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? 'sora' : 'seedance' // KINEO-BANCO-PROVA-2710
      const bancoFalas = scenes.map((s) => s.voiceover ?? '') // KINEO-BANCO-PROVA-2710
      const bancoVisuais = scenes.map((s) => s.aiPrompt || s.stockSearchQuery || s.description) // KINEO-BANCO-PROVA-2710
      const bancoExpectativas = await verificarExpectativas({ stills: sceneStills, espera: bancoProvaPedido.espera, falas: bancoFalas, visuais: bancoVisuais }) // KINEO-BANCO-PROVA-2710 — UMA chamada de visão com todos os stills; sem `espera` = nada chamado
      const bancoNota = pontuarCaso({ cenas: scenes.length, stills: sceneStills, relatosClassico: bancoProvaCriticoFlux, relatosFolha: bancoProvaFolha?.relatos ?? [], expectativas: bancoExpectativas.itens }) // KINEO-BANCO-PROVA-2710
      const bancoCustoUsd = custoDoCasoUsd({ stillsFlux: bancoProvaStillsFlux, folhas: bancoProvaFolha?.folhas ?? 0, stillsComFolha: bancoProvaFolha?.stills ?? 0, relatos: [...bancoProvaCriticoFlux, ...(bancoProvaFolha?.relatos ?? [])], expectativasUsd: bancoExpectativas.custo_usd }) // KINEO-BANCO-PROVA-2710
      const bancoRefunded = await releaseBirthClaim(BANCO_PROVA_MOTIVO_ESTORNO) // KINEO-BANCO-PROVA-2710 — o estorno do dry_run, com motivo próprio
      const bancoRelato = { // KINEO-BANCO-PROVA-2710
        versao: BANCO_PROVA_VERSAO, caso: bancoProvaPedido.caso, generation_id: generationId, engine: bancoEngine, duration, language: narrationLanguage.language, verbatim, visual_mode: classicVisualMode, seed: generationSeed, anchor_active: anchorActive, // KINEO-BANCO-PROVA-2710
        cenas: scenes.length, stills_flux: bancoProvaStillsFlux, folha: bancoProvaFolha ? { folhas: bancoProvaFolha.folhas, stills: bancoProvaFolha.stills, urls: bancoProvaFolha.urls } : null, // KINEO-BANCO-PROVA-2710
        nota: bancoNota.nota, nota_critico: bancoNota.nota_critico, taxa_expectativas: bancoNota.taxa_expectativas, expectativas_cumpridas: bancoNota.expectativas_cumpridas, expectativas_aplicaveis: bancoNota.expectativas_aplicaveis, falhas: bancoNota.falhas, cenas_com_still: bancoNota.cenas_com_still, cenas_julgadas: bancoNota.cenas_julgadas, // KINEO-BANCO-PROVA-2710
        detalhe: bancoNota.detalhe.map((c, i) => ({ ...c, fala: bancoFalas[i]?.slice(0, 300) ?? '', visual: bancoVisuais[i]?.slice(0, 300) ?? '', prompt: (classicScenePrompts[i] ?? '').slice(0, 600) })), // KINEO-BANCO-PROVA-2710
        expectativas: bancoExpectativas.itens, expectativas_erro: bancoExpectativas.erro, custo_usd: bancoCustoUsd, ms: Date.now() - bancoProvaT0, refunded: bancoRefunded, charged: false, // KINEO-BANCO-PROVA-2710
      } // KINEO-BANCO-PROVA-2710
      console.log(`[banco-prova] caso=${bancoRelato.caso} gen=${generationId} engine=${bancoEngine} cenas=${scenes.length} stills=${bancoNota.cenas_com_still} nota=${bancoNota.nota ?? 'null'} critico=${bancoNota.nota_critico ?? 'null'} expectativas=${bancoNota.expectativas_cumpridas}/${bancoNota.expectativas_aplicaveis} falhas=${JSON.stringify(bancoNota.falhas)} US$ ${bancoCustoUsd.toFixed(3)} refunded=${bancoRefunded} ${bancoRelato.ms} ms`) // KINEO-BANCO-PROVA-2710
      await esperarCriticos([writeServerEvent({ name: BANCO_PROVA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { ...bancoRelato, detalhe: bancoNota.detalhe } })], 2_500) // KINEO-BANCO-PROVA-2710 — o evento guarda o detalhe compacto (sem prompts); teto de 2,5 s
      return NextResponse.json({ dry_run: 'stills', family: 'classic', refunded: bancoRefunded, charged: false, banco_prova: bancoRelato }) // KINEO-BANCO-PROVA-2710
    } // KINEO-BANCO-PROVA-2710

    // KINEO-CINEMATIC-ANCHOR-2026-07-24 — returns per-scene ids AND the model
    // each scene actually ran on (i2v for anchored scenes, t2v otherwise), both
    // index-aligned to scenes[]. When anchoring is OFF the models array is
    // uniformly `model`, so claim.falModels is identical to the pre-feature
    // `falRequestIds.map(() => usedModel)`.
    async function submitAllScenes(model: string): Promise<{ ids: (string | null)[]; models: string[] }> {
      // KINEO-PARALLEL-2026-07-24 — engines with NO shared-alias limit
      // (Seedance, Veo) submit with bounded concurrency (pool of 3) to cut
      // submit latency; Kling stays SERIAL with the 450ms stagger because the
      // kling-video alias throttles per user (same shared-alias family as the
      // Hollywood v3 path — kept serial when unsure to avoid burst 4xx drops).
      const canParallelize = model === SEEDANCE_MODEL || model === VEO_MODEL
      const PARALLEL_POOL = 3

      if (canParallelize) {
        // Index-aligned so fal_request_ids[i] always maps to scenes[i] even when
        // some scenes drop out (ambiguous/failed stay null at their own index).
        const ids: (string | null)[] = new Array(scenes.length).fill(null)
        const models: string[] = new Array(scenes.length).fill(model)
        let ambiguousErr: FalQueueSubmitError | null = null
        let stop = false
        for (let start = 0; start < scenes.length && !stop; start += PARALLEL_POOL) {
          const batch: number[] = []
          for (let i = start; i < Math.min(start + PARALLEL_POOL, scenes.length); i++) batch.push(i)
          const settled = await Promise.all(
            // Seedance/Veo are never anchored, so sceneStills[idx] is null here;
            // passed for uniformity (undefined imageUrl → identical t2v submit).
            batch.map(async (idx) => ({ idx, res: await submitScene(scenes[idx], model, idx, sceneStills[idx] ?? undefined) })),
          )
          // An unexpected (non-ambiguous, non-explicit) failure propagates — the
          // outer handler keeps the claim safe. Explicit rejects already became
          // a null id inside submitScene (after the retry).
          const fatal = settled.find(({ res }) => res.kind === 'fatal')
          if (fatal && fatal.res.kind === 'fatal') throw fatal.res.error
          // Record every accepted id FIRST (at its own index), then decide on
          // ambiguity — so an ambiguous sibling never discards a paid job.
          for (const { idx, res } of settled) {
            if (res.kind === 'id') {
              if (res.id) providerSubmissionMayExist = true
              ids[idx] = res.id
              models[idx] = res.model
            } else if (res.kind === 'ambiguous') {
              cinematicSubmissionUncertain = true
              ambiguousErr = res.error
            }
          }
          if (ambiguousErr) {
            if (ids.some((requestId) => requestId !== null)) {
              // A job MAY exist for the ambiguous scene(s); leave them null and
              // stop submitting more — keep the claim pending, never re-POST.
              providerSubmissionMayExist = true
              console.warn('[cinematic] scene submit became ambiguous; preserving earlier accepted scenes')
              stop = true
            } else {
              // Nothing accepted anywhere yet — propagate so the claim stays
              // pending (the ambiguous job may still exist; do not release/refund).
              throw ambiguousErr
            }
          }
        }
        return { ids, models }
      }

      // Serial path (Kling): 450ms stagger between submits + the same real retry.
      const ids: (string | null)[] = []
      const models: string[] = []
      for (let i = 0; i < scenes.length; i++) {
        // KINEO-CINEMATIC-ANCHOR-2026-07-24 — anchored Kling scene → its own
        // FLUX still (i2v); null still → per-scene t2v fallback inside submitScene.
        const res = await submitScene(scenes[i], model, i, sceneStills[i] ?? undefined)
        if (res.kind === 'fatal') throw res.error
        if (res.kind === 'ambiguous') {
          cinematicSubmissionUncertain = true
          if (ids.some((requestId) => requestId !== null)) {
            providerSubmissionMayExist = true
            console.warn('[cinematic] scene submit became ambiguous; preserving earlier accepted scenes')
            ids.push(null)
            models.push(model)
            break
          }
          throw res.error
        }
        if (res.id) providerSubmissionMayExist = true
        ids.push(res.id)
        models.push(res.model)
        await new Promise((r) => setTimeout(r, 450))
      }
      while (ids.length < scenes.length) { ids.push(null); models.push(model) }
      return { ids, models }
    }

    // KINEO-353A.1 — motor e plano REAIS no contexto, antes de despachar.
    {
      const c = ctxDespacho()
      c.engine = usedModel
      c.quality = String(claimQuality)
      c.planned = scenes.length
    }
    const kling4ApprovedStills = approvedKling4TrialStills(sceneStills,
      [...bancoProvaCriticoFlux, ...(bancoProvaFolha?.relatos ?? [])], kling4ExtraStillApprovals)
    // Start each bounded shot with its actual visual; long style/identity boilerplate follows rather than hiding the action.
    const kling4Prompts = classicScenePrompts.map((p, i) => promptDaCenaKling4(p, styleAnchor, i)) // KINEO-QUALIDADE-TODOS-MOTORES-2910 — cast/action/style survive the final provider limit. · KINEO-CENA-PEDIDO-3010 — revisor 29/10: a moldura (abertura, 9:16, "characters act naturally") comia os 512 e a ação da fala sumia; sai antes do corte, e cada cena ganha um eixo de câmera
    if (kling4TrialCandidate) for (let i = 0; i < kling4Prompts.length; i++) kling4Prompts[i] = promptDaCenaKling4(classicScenePrompts[i], styleAnchor, i, true, { contaDaCasa: contaDaCasaExata2511(user.email) }) // KINEO-REPETICAO-FREE15-1011 · KINEO-ORCAMENTO-FICHA-OBJETO-V6-1012 — filme grátis: o clipe pede só o plano da imagem-chave; conta da casa recebe V6; cliente externo = byte a byte
    // KINEO-FILTROS-2-3-0112 (b) volta 3 [revisor independente 02/12: a frase do bicho entrava no plano clássico ANTES do corte dos 512 e o corte comia a ação]: no filme de bicho,
    // o plano do Kling 4 é refeito pelo MESMO corte sobre o plano clássico SEM a frase (a ação de antes, inteira); a frase volta abaixo por planoSoDeBichos(…, KLING4_PROMPT_MAX), só se couber.
    if (soBichos0112 && !semGente0112 && typeof semFraseSoDeBichos0112 === 'function') for (let i = 0; i < kling4Prompts.length; i++) { try { kling4Prompts[i] = promptDaCenaKling4(semFraseSoDeBichos0112(classicScenePrompts[i]), styleAnchor, i, !!kling4TrialCandidate, { contaDaCasa: contaDaCasaExata2511(user.email) }) } catch { /* o plano fica como estava */ } } // KINEO-FILTROS-2-3-0112 (b) volta 3
    // KINEO-ELENCO-CANONICO-0112 (4/4) — o corte dos 512 do Kling 4 (que também vira o pedido do Gemini) pode tirar o descritor ou a frase sem gente: a passada de novo, sem passar do teto
    if (canonico0112 || semGente0112) for (let i = 0; i < kling4Prompts.length; i++) { try { kling4Prompts[i] = planoComElencoCanonico(kling4Prompts[i], { apelidos: canonico0112?.apelidos ?? [], descritores: canonico0112?.descritores ?? [], semGente: semGente0112, max: KLING4_PROMPT_MAX, fichas: elencoDoAjuste.map((f) => f.canonica) }) } catch { /* o plano fica como estava */ } }
    if (soBichos0112 && !semGente0112) for (let i = 0; i < kling4Prompts.length; i++) { try { kling4Prompts[i] = planoSoDeBichos(kling4Prompts[i], tetoAnimal0112) } catch { /* o plano fica como estava */ } } // KINEO-FILTROS-2-3-0112 (b) — o teto do Kling 4
    if (typeof planoComCloseSemMarca0112 === 'function') for (let i = 0; i < kling4Prompts.length; i++) { try { kling4Prompts[i] = planoComCloseSemMarca0112(kling4Prompts[i], KLING4_PROMPT_MAX) } catch { /* o plano fica como estava */ } } // KINEO-FILTROS-2-3-0112 (d) — o teto do Kling 4; a cauda da boca segue no fim
    // Final scene speech, after short-film repairs; this is the same voice/language/speed ruler signed for compose.
    const kling4Timing: { manualShots?: boolean; fixedCharacter?: Kling4CharacterReference; referenciaUnica?: ReferenciaUnica2411 /* KINEO-REFERENCIA-UNICA-2411 */; referenciaUnicaRecusa?: MotivoClienteSemReferencia2411 /* KINEO-REFERENCIA-UNICA-HUMANO-2411 — só o código, para o claim */; referenciaUnicaDoCliente?: true /* [revisora 24/11, volta 3] admitido pela guarda: o claim conta quando o montador recusa */; voiceovers: string[]; wordsPerSecond: number; pelaVoz?: { segundosDaVoz: number } | null; clipSeconds?: number; aspectRatio?: '9:16' | '16:9' /* KINEO-KLING4-16X9-SEM-H3-0612 */; casaExata0812?: boolean /* KINEO-MOTORES-GUIAS-0812 */ } = { manualShots, voiceovers: scenes.map(s => s.voiceover ?? ''), wordsPerSecond: narrationRate.wordsPerSecond, ...(fatia16s0612?.aspecto === '16:9' && kling4Reserva16x9Ligada0612(KLING4_16X9_RESERVA_0612, casaExata0212) ? { aspectRatio: '16:9' as const } : {}) } // KINEO-K4-DURACAO-PELA-VOZ-1311: + pelaVoz
    if (ensaioPersonagemFixo && kling4TrialCandidate && classicVisualMode === 'character_story') {
      const reference = fixedCharacterReference(qualitySnapshot, [pedidoDoCliente, prompt].filter(Boolean).join('\n'))
      if (reference) kling4Timing.fixedCharacter = reference
    }
    // KINEO-REFERENCIA-UNICA-2411 — atrás de REFERENCIA_UNICA_2411 ('off' no commit = nada muda): o filme grátis do Kling 4 com protagonista e referência
    // vai com UMA referência citada nos planos dele (buildKling4TrialInput decide no envio: só 15 s e só com plano que o cite; senão, o de hoje).
    // KINEO-REFERENCIA-UNICA-HUMANO-2411 [CEO 24/11] — 'public_humano': a casa como em 'internal'; o cliente só com pessoa fotorreal e um protagonista,
    // senão o pedido de hoje (byte a byte) e só o código do motivo no claim. Estilizado = o que a rota já sabe (isStylizedLook ou desenho infantil).
    if (!kling4Timing.fixedCharacter && kling4TrialCandidate && REFERENCIA_UNICA_2411 !== 'off') {
      try { // [revisor 24/11, volta 1] qualquer erro aqui = o caminho de hoje, com aviso; nunca derruba o filme
        let filme2411: { estilizado: boolean; textoDoFilme?: string } | null = null // KINEO-DESENHO-FICHA-ROTA-0312 — o MESMO objeto que a chamada da main recebe, para a régua do desenho
        let ru2411 = admitirReferenciaUnica2411(REFERENCIA_UNICA_2411, user.email, retratoSemFolhaReprovada2411(retratoDaReferencia2411(qualitySnapshot, folhasDaReferencia2411, folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411) /* KINEO-JUIZ-DA-FOLHA-2411 — nada reprovado = o mesmo retrato */ /* KINEO-FOLHA-DA-REFERENCIA-2411 — desligado = o mesmo retrato */, (filme2411 = { estilizado: isStylizedLook(styleAnchor) || desenhoInfantil.ativo, textoDoFilme: [typeof prompt === 'string' ? prompt : '', typeof pedidoDoCliente === 'string' ? pedidoDoCliente : ''].join('\n') /* KINEO-DUAS-PESSOAS-CLIENTE-2511 (volta) — o roteiro e o pedido, lidos para menor e pessoa real na régua das duas pessoas */ }))
        const desenho0312 = typeof desenhoFicha0312 !== 'undefined' ? desenhoFicha0312 : null // KINEO-DESENHO-FICHA-ROTA-0312 — as fatias que os guardiões executam não têm a decisão no escopo (= a main); o inicializador de ru2411 fica o da main, sozinho (captura.mjs da época o executa isolado)
        if (desenho0312?.admissao && filme2411) ru2411 = // KINEO-DESENHO-FICHA-ROTA-0312 — o desenho de 1 protagonista com a chave: a régua do desenho e a folha do desenho de volta à admissão (a reprovada pelo juiz, não)
          admitirReferenciaComDesenho0312(REFERENCIA_UNICA_2411, user.email, retratoSemFolhaReprovada2411(retratoDaReferencia2411(qualitySnapshot, folhasDaReferencia2411, desenho0312.folha || folhaDaReferenciaLigada(FOLHA_DA_REFERENCIA_2411, user.email)), folhasReprovadas2411), filme2411)
        if (ru2411 && 'referencia' in ru2411) { kling4Timing.referenciaUnica = ru2411.referencia; if (ru2411.cliente) kling4Timing.referenciaUnicaDoCliente = true }
        else if (ru2411) kling4Timing.referenciaUnicaRecusa = ru2411.motivo
        if (desenho0312?.admissao) console.log(`[cinematic] ${DESENHO_FICHA_ROTA_0312_VERSAO} gen=${generationId} ${ru2411 && 'referencia' in ru2411 ? `referencia=${ru2411.referencia.tipo}` : `motivo=${ru2411 && 'motivo' in ru2411 ? ru2411.motivo : 'nenhum'}`}`) // KINEO-DESENHO-FICHA-ROTA-0312 — só código, nunca texto do cliente
        if (typeof presenca2511 !== 'undefined' && presenca2511 && kling4Timing.referenciaUnica && kling4Prompts.length === scenes.length) { // as fatias que os guardiões executam não têm a leitura no escopo
          const ru = kling4Timing.referenciaUnica; kling4Timing.referenciaUnica = { ...ru, presenca: presencaPorPlano(presenca2511, kling4Prompts.length, ru.nomes), ...(ru.segundo ? { segundo: { ...ru.segundo, presenca: presencaPorPlano(presenca2511, kling4Prompts.length, ru.segundo.nomes) } } : {}) } } // KINEO-QUEM-APARECE-2511: @Image1/@Image2 pela leitura
        if (typeof falantes2412 !== 'undefined' && falantes2412 && kling4Timing.referenciaUnica) { // KINEO-DIALOGO-VIRA-FALA-2412 — o plano em que alguém fala SEMPRE leva a imagem dele
          const ru = kling4Timing.referenciaUnica, marca = (r: { nomes: readonly string[]; presenca?: ReadonlyArray<boolean | null> }) => falaNoPlano2412(kling4Timing.voiceovers, r.nomes).map((fala, i) => fala ? true : r.presenca?.[i] ?? null)
          kling4Timing.referenciaUnica = { ...ru, presenca: marca(ru), ...(ru.segundo ? { segundo: { ...ru.segundo, presenca: marca(ru.segundo) } } : {}) }
        }
      } catch (erro) { delete kling4Timing.referenciaUnica; delete kling4Timing.referenciaUnicaRecusa; delete kling4Timing.referenciaUnicaDoCliente; console.warn('[cinematic] KINEO-REFERENCIA-UNICA-2411: referência não montada, caminho de hoje', erro instanceof Error ? erro.name : typeof erro) }
    }
    // KINEO-K4-SUJEITO-0111 — revisor 01/11 (CENA_FORA_DO_PEDIDO): "o avião C-54 que sumiu" sem avião (2 homens de terno em 5 de 8 quadros), "criança com caneta 3D"
    // sem a criança, "vida sob o gelo" sem o desfecho. Antes do POST pago: o sujeito central do PEDIDO tem de estar em pelo menos 1 cena do multi_prompt; se não está, a
    // cena cuja fala o cita (senão a última) ganha o sujeito no orçamento dos 512 e perde a imagem-chave do meio desenhada sem ele. Corrige, nunca bloqueia; a fala não muda.
    // v2: o sujeito sai SÓ do pedido original (ideia solta crua, ou a original_idea do roteiro estruturado pelo cliente) — nunca do roteiro com pistas [Pexels]; sem pedido confiável, nada muda.
    // v4: o sujeito vem de UMA chamada semântica ao gpt-4o-mini sobre esse pedido (prazo ~4 s, 1 tentativa extra no máximo); erro, prazo ou JSON inválido = nada muda.
    // v5: a chamada só sai DEPOIS da reserva do teste aprovada e com as 3 cenas do Kling 4 (dentro do submit): em fallback ela não é gasta nem soma espera.
    // KINEO-DIALOGO-VIRA-FALA-2412 — sem a imagem de quem fala o motor não recebe a fala: para antes de qualquer envio.
    if (typeof falaExigida2412 !== 'undefined' && falaExigida2412 && !kling4Timing.referenciaUnica) return await pararSemFalaAgora2412('sem_referencia', kling4Timing.referenciaUnicaRecusa ?? null)
    const kling4PedidoSujeito = kling4TrialCandidate && !desenhoInfantil.ativo ? pedidoOriginalDoSujeito1911({ portao: portaoDoSujeito1911, roteiroDoEscritor: roteiroDoEscritor1911, prompt: intake.text, ideiaSolta: ehIdeiaSolta({ prompt: intake.text, scriptMode: body.script_mode }) && !isSeriesContinuationPrompt(intake.text), scriptMode: body.script_mode, originalIdea: body.original_idea, falas: kling4Timing.voiceovers }) : null // KINEO-K4-SUJEITO-0111 · KINEO-PORTAO-DO-SUJEITO-1911 (B1a): desligado = pedidoOriginalDoSujeito byte a byte
    const aplicarSujeitoNoKling4 = async () => { // KINEO-K4-SUJEITO-0111
      if (!kling4PedidoSujeito) return
      const r = await sujeitoNoKling4({ pedido: kling4PedidoSujeito, falas: kling4Timing.voiceovers, prompts: kling4Prompts, stills: kling4ApprovedStills, pessoaPermitida: !romanceAdulto.ativo }, leituraPronta1311()) // KINEO-PROTAGONISTA-1311 (item 4)
      kling4Sujeito.r = r
      if (r.relato.corrigido) { for (let i = 0; i < kling4Prompts.length; i++) kling4Prompts[i] = r.prompts[i]; for (let i = 0; i < kling4ApprovedStills.length; i++) kling4ApprovedStills[i] = r.stills[i] ?? null; console.log(`[cinematic] KINEO-K4-SUJEITO: "${r.relato.sujeito}" (pedido: ${r.relato.fonte_do_pedido}) entrou na cena ${r.relato.cena}${r.relato.keyframe_removido ? ' (imagem-chave do meio retirada)' : ''}`) }
      else if (r.relato.motivo_sem_sujeito && r.relato.fonte_do_pedido) console.log(`[cinematic] KINEO-K4-SUJEITO: nada injetado (${r.relato.motivo_sem_sujeito})`)
    }
    const kling4PromptsDasCenas1911 = [...kling4Prompts] // KINEO-DESCRITOR-FORTE-1911 (A2) — os prompts ORIGINAIS das cenas (a reescrita parte sempre deles)
    // [revisor independente 19/11, "pode com condição"] (1) PRAZO: a espera do descritor e a reescrita têm o seu prazo, e todo o A1/A2 daqui ao envio cabe em 90 s
    // somados (148 s do resto + 90 < 300 do maxDuration); estourou = o caminho de hoje. (2) SÓ SEM FICHA: no modo 'sem_ficha', o cliente cujas cenas têm ficha fica no
    // caminho de hoje (a casa não). (3) RASTRO: cair no caminho de hoje grava o motivo num evento só do servidor, e a versão e o caminho vão ao claim.
    const prazo1911 = prazoDoA1A2()
    const rastro1911: { versao: string; caminho: 'a1' | 'a2' | 'hoje'; motivo: string | null } | null = descricoesDasSecoesK4 ? { versao: kling4DescritorForte1911 ? `${KLING4_PLANO_DA_FALA_VERSAO}+a2` : KLING4_PLANO_DA_FALA_VERSAO, caminho: kling4DescritorForte1911 ? 'a2' : 'a1', motivo: null } : null
    const voltaAoHoje1911 = (motivo: string): void => {
      if (!rastro1911 || rastro1911.caminho === 'hoje') return
      rastro1911.caminho = 'hoje'; rastro1911.motivo = motivo
      parsedScript.segments.forEach((x) => { delete (x as { descricao?: unknown }).descricao }); kling4PromptsDasCenas1911.forEach((p, i) => { kling4Prompts[i] = p }); ultimoComSujeito1911.ligado = false
      void writeServerEvent({ name: PLANO_DA_FALA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, versao: rastro1911.versao, motivo, a2: !!kling4DescritorForte1911 } }).catch(() => false) // só o motivo, nunca texto
    }
    if (descricoesDasSecoesK4) {
      const comFicha0312 = comFichaPeloCaminhoNovo(PLANO_DA_FALA_COM_FICHA_0312, typeof fichaSoOndeCita3011 !== 'undefined' && fichaSoOndeCita3011 === true) // KINEO-PLANO-DA-FALA-COM-FICHA-0312 — com a ficha só onde cita neste filme, a ficha não manda ao caminho de hoje
      const soSemFicha1911 = soSemFicha(kling4DescritorForte1911 ? KLING4_DESCRITOR_FORTE_1911 : KLING4_PLANO_DA_FALA_1911, isDryRunAccount(user.email)) && !comFicha0312
      if (comFicha0312 && rastro1911 && kling4Prompts.some(cenaTemFicha)) rastro1911.versao = `${rastro1911.versao}+${PLANO_DA_FALA_COM_FICHA_0312_VERSAO}` // KINEO-PLANO-DA-FALA-COM-FICHA-0312 — o claim diz que o filme com ficha seguiu o caminho novo por esta chave
      if (soSemFicha1911 && kling4Prompts.some(cenaTemFicha)) voltaAoHoje1911('com_ficha') // o descritor já correu (a ficha nasce depois dele, na cena); a descrição não é usada
      else {
        let d0: (string | null)[] | null = null
        try { d0 = await prazo1911.corrida(descricoesDasSecoesK4, A1A2_ESPERA_DO_DESCRITOR_MS) } catch { d0 = null }
        if (!d0) voltaAoHoje1911('prazo_do_descritor')
        else {
          const c1911 = await completarDescricoes1911(d0, parsedScript.segments, kling4Prompts, scenes.map((s) => s.voiceover ?? ''), prazo1911); const d = c1911.descricoes
          if (d && semRosto1911() && d.some(rostoNaDescricao)) voltaAoHoje1911(SEM_ROSTO_MOTIVO) // KINEO-SEM-ROSTO-2011 — sobrou rosto, olhar ou sorriso na descrição do filme sem rosto: o caminho de hoje
          else if (d) parsedScript.segments.forEach((s, j) => { Object.assign(s, { descricao: d[j] }) }) // KINEO-PLANO-DA-FALA-1911 (A1) — a descrição viaja na seção (promptDaSecao a usa e o molde da pista não roda)
          else voltaAoHoje1911(c1911.motivo ?? 'descricao_incompleta') // [ensaio A2 19/11] nula ou sem espaço = pedida de novo uma vez; ainda falta = caminho de hoje
        }
      }
    }
    // KINEO-ACAO-DA-METADE-2312 — o filme que voltou ao caminho de hoje por causa da ficha (ou do rosto): a descrição de cada seção, já pronta, vira a ação da metade que
    // iria ao motor só com a etiqueta de busca (promptDaSecao decide). Nenhuma descrição nova é pedida; só a checagem de nome próprio que o caminho novo já faz.
    if (descricoesDasSecoesK4 && kling4PlanoPorSecao && rastro1911?.caminho === 'hoje' && parsedScript.segments.length > scenes.length && acaoDaMetadeVale(rastro1911.motivo, { semGente: !!semGente0112, soBichos: !!soBichos0112 })) {
      try {
        const acoes2312 = await acoesDasMetades2312({ descricoes: await prazo1911.corrida(descricoesDasSecoesK4, ACAO_DA_METADE_ESPERA_MS), nSecoes: parsedScript.segments.length, semRosto: semRosto1911(), nomes: (ps) => prazo1911.corrida(planosComNomeProprio(ps, { hoje: [...kling4PromptsDasCenas1911], pedido: typeof body.original_idea === 'string' ? body.original_idea : prompt }), ACAO_DA_METADE_NOMES_MS) })
        if (acoes2312.some(Boolean)) { parsedScript.segments.forEach((s, j) => { Object.assign(s, { acaoPronta: acoes2312[j] }) }); rastro1911.versao = `${rastro1911.versao}+${ACAO_DA_METADE_2312_VERSAO}` } // a versão vai ao claim: dá para medir
      } catch { /* prazo ou erro: as metades de hoje */ }
    }
    if (kling4DescritorForte1911 && descricoesDasSecoesK4) promptsDeCenaInteira(kling4PromptsDasCenas1911, parsedScript.segments, scenes.map((s) => s.voiceover ?? '')).forEach((p, i) => { kling4Prompts[i] = p }) // KINEO-DESCRITOR-FORTE-1911 (A2): a cena de uma seção só nasce da descrição da sua seção
    // KINEO-DESCRITOR-FORTE-1911 (A2) — a revisão antes do envio, num lugar só (o envio real e o ensaio do dry_run): juiz do plano + nome próprio, reescrita só das
    // seções apontadas, pelo modelo forte, com a nota junto do Topic; a cena de uma seção só volta a nascer da sua descrição. `rejulgar` = só o ensaio.
    const julgarA2 = async (planos: string[], falas: string[], conferirCenaA2 = false) => esperarJuizDoPlano(iniciarJuizDoPlano({ conferirCenaA2, ...planoDoEnvio({ kling4Candidato: true, kling4Input: () => ({ multi_prompt: planos.map((p) => ({ prompt: p })) }), falas, inputs: [] }), engine: 'kling4', pedido: prompt, verbatim, seconds: duration }, { tetoMs: A2_TETO_DO_JUIZ_MS }), A2_TETO_DO_JUIZ_MS)
    const reescreverA2 = async (alvo: number[], nota: string) => {
      const novas = descricoesPorSecao(await prazo1911.corrida(generateCinematicDescriptions(secoesParaODescritor(alvo.map((j) => parsedScript.segments[j])), `${topicoDoDescritorA2(body.original_idea, prompt)}\n\n${nota}`, classicVisualPolicy, { numeros: alvo.map((j) => j + 1), total: parsedScript.segments.length }, desenhoInfantil.ativo ? { name: desenhoInfantil.personagem.name, sheet: desenhoInfantil.personagem.sheet } : null, true, true, MODELO_DO_DESCRITOR_FORTE, (u) => { usosDoDescritorA2.push(u) }), A1A2_REESCRITA_MS), alvo.length) // [revisor 19/11, condição 1] a reescrita tem prazo (40 s, dentro do teto somado)
      if (rastro1911?.caminho === 'hoje') return // o filme já voltou ao caminho de hoje: nada mexe nas seções
      alvo.forEach((j, k) => { const nova = descricaoSemRosto(novas[k], semRosto1911()); if (nova) Object.assign(parsedScript.segments[j], { descricao: nova }) }) // KINEO-SEM-ROSTO-2011 — no modo sem rosto, a reescrita passa pela troca; com rosto, não entra (fica a de antes)
      promptsDeCenaInteira(kling4PromptsDasCenas1911, parsedScript.segments, scenes.map((s) => s.voiceover ?? '')).forEach((p, i) => { kling4Prompts[i] = p })
    }
    // [revisor 19/11, 6ª passada] o "texto de hoje" do portão de nome = os planos que HOJE iriam ao motor (as cenas e, nas cenas fundidas, as metades do molde de
    // sempre, com a pista); a pista [Pexels: …] de uma seção que hoje não vira plano nunca vai ao motor e não conta como "já estava hoje"
    const hojeDoNome1911 = (): string[] => { const q = kling4PlanoPorSecao && verbatim && parsedScript.segments.length > scenes.length ? planosPorSecao({ prompts: kling4PromptsDasCenas1911, stills: kling4ApprovedStills, falas: scenes.map((s) => s.voiceover ?? ''), secoes: parsedScript.segments.map((x) => ({ voiceover: x.voiceover, pexelsQuery: x.pexelsQuery })), objetoConcreto: kling4PlanoVariado }) : null; return q ? q.prompts : [...kling4PromptsDasCenas1911] }
    const revisarA2DoFilme = (rejulgar: boolean, sujeitoA2: { frase: string; chaves: RegExp[]; tokens: string[] } | null = null) => revisarPlanosA2({ planos: () => { const e = kling4EnvioDoFilme(); return (entradaDoJuiz2411(e.timing, buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)).multi_prompt as Array<{ prompt: string }>) /* KINEO-REFERENCIA-UNICA-2411 */.map((m) => m.prompt) }, falas: () => kling4EnvioDoFilme().timing.voiceovers, nSecoes: parsedScript.segments.length, rejulgar, julgar: (p, f) => julgarA2(p, f, true), nomes: (planos) => planosComNomeProprio(planos, { hoje: hojeDoNome1911(), pedido: typeof body.original_idea === 'string' ? body.original_idea : prompt }), reescrever: reescreverA2, sujeito: (pl) => (sujeitoA2 && sujeitoExigidoNoUltimo(parsedScript.segments.map((x) => x.voiceover), sujeitoA2 as Parameters<typeof sujeitoExigidoNoUltimo>[1], pl[pl.length - 1] ?? '') ? { frase: sujeitoA2.frase, noUltimo: promptMostraOSujeito(pl[pl.length - 1] ?? '', sujeitoA2 as Parameters<typeof promptMostraOSujeito>[1]) } : null), nomesDeNovo: true })
    // KINEO-DESCRITOR-FORTE-1911 (A2) — o juiz do plano lê os planos que IRIAM à fal, antes da reserva e do POST pago; plano reprovado por sujeito ausente,
    // criatura no lugar do protagonista ou final que não entrega tem SÓ a sua seção reescrita, uma vez, pelo modelo forte com a nota do juiz. Juiz em prazo,
    // erro ou sem veredito = segue como estava. O evento guarda o veredito, as seções reescritas e o tempo (nunca texto do cliente).
    const fichaJaAgiu1911 = { v: false } // KINEO-FICHA-REPROVADA-NO-HOJE-2011 — o passo da ficha já rodou dentro da revisão do A2?
    if (kling4DescritorForte1911 && descricoesDasSecoesK4 && parsedScript.segments.every((s) => typeof (s as { descricao?: unknown }).descricao === 'string')) { // [revisor 19/11, item 4] só com a descrição de todas as seções
      try {
        const leituraDoA21911 = leituraPronta1311() // [ensaio A2 19/11] o sujeito do pedido (a leitura que o submit reaproveita) para exigir o último plano
        const sujeitoLido1911 = kling4PedidoSujeito ? ((await prazo1911.corrida(sujeitoNoKling4({ pedido: kling4PedidoSujeito, falas: kling4Timing.voiceovers, prompts: kling4Prompts, stills: kling4ApprovedStills, pessoaPermitida: !romanceAdulto.ativo }, leituraDoA21911), prazo1911.resta())).obrigatorio ?? null) : null // [revisor 19/11, D1] dentro do teto de 90 s do A1/A2
        const sujeitoA21911 = sujeitoDoFilme(parsedScript.segments.map((x) => x.voiceover), sujeitoLido1911) ? sujeitoLido1911 : null // [2º ensaio, b9ddb528] o tubarão de um vídeo de 3 fatos não é o sujeito do filme
        const rA2 = await prazo1911.corrida(revisarA2DoFilme(false, sujeitoA21911), prazo1911.resta()) // [revisor 19/11, condição 1] juiz, nome e reescrita dentro do que resta dos 90 s
        if (prazo1911.estourou) voltaAoHoje1911('prazo_da_revisao')
        else if (rA2.nomes_falhou) voltaAoHoje1911('nome_sem_checagem') // [revisor 19/11, condição 4] a checagem de nome falhou: o plano volta ao texto de hoje ("GTA 6" não passa)
        else if ((rA2.nomes_depois ?? []).length) voltaAoHoje1911('nome_persistiu') // [ensaio A2 19/11] o nome persistiu depois da reescrita: o filme volta ao caminho de hoje
        else ultimoComSujeito1911.ligado = !!sujeitoA21911 // [ensaio A2 19/11] daqui ao envio, o sujeito do pedido é obrigatório no último plano (só o do filme)
        // KINEO-FICHA-REPROVADA-1911 [dono 19/11: "pode fechar o furo da ficha"; prova paga 8e83778f] — ficha reprovada pelo juiz (a_ficha) não vai ao motor: sem as âncoras da
        // folha e a origem (o juiz lê de novo, prazo do A2); continua reprovada = a ficha sai dos planos. Nas cenas (as metades e a cena inteira nascem delas).
        if (fichaReprovadaLigada(FICHA_REPROVADA_1911, isDryRunAccount(user.email))) {
          const aplicarCenas1911 = (ps: readonly string[]) => { ps.forEach((p, i) => { kling4PromptsDasCenas1911[i] = p }); const comDescricao = parsedScript.segments.some((x) => typeof (x as { descricao?: unknown }).descricao === 'string'); (comDescricao ? promptsDeCenaInteira(kling4PromptsDasCenas1911, parsedScript.segments, scenes.map((s) => s.voiceover ?? '')) : [...kling4PromptsDasCenas1911]).forEach((p, i) => { kling4Prompts[i] = p }) }
          const fr1911 = await fichaQueVaiAoMotor({ veredito: rA2.veredito as { status?: string; falhas?: readonly string[] } | null, prompts: [...kling4PromptsDasCenas1911], julgarDeNovo: async (ps) => { aplicarCenas1911(ps); const e = kling4EnvioDoFilme(); return julgarA2((entradaDoJuiz2411(e.timing, buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)).multi_prompt as Array<{ prompt: string }>) /* KINEO-REFERENCIA-UNICA-2411 */.map((m) => m.prompt), e.timing.voiceovers) } })
          aplicarCenas1911(fr1911.prompts)
          fichaJaAgiu1911.v = fr1911.relato.reprovada_antes // KINEO-FICHA-REPROVADA-NO-HOJE-2011 [revisor 20/11] só agiu de fato com o veredito do A2 reprovando; juiz do A2 sem veredito = o de fora ainda roda
          if (fr1911.relato.acao === 'sem_ficha') kling4Timing.fixedCharacter = referenciaSemFicha(kling4Timing.fixedCharacter) // [revisor 19/11, 9ª] sem a ficha, a referência do personagem fixo vai sem a frase de continuidade
          // o limite honesto: a ficha sai do TEXTO; a imagem-chave (e a referência) foram desenhadas com ela e vão ao motor — o evento conta quantas
          if (fr1911.relato.reprovada_antes) void writeServerEvent({ name: FICHA_REPROVADA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, ...fr1911.relato, ...limiteDaImagem({ acao: fr1911.relato.acao, imagens: kling4ApprovedStills, referencia: !!kling4Timing.fixedCharacter }) } }).catch(() => false) // só a ação, os vereditos e as contagens, nunca texto
        }
        void writeServerEvent({ name: A2_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, juiz: (rA2.veredito as JuizPlanoVeredito | null)?.status ?? null, reprovado: (rA2.veredito as JuizPlanoVeredito | null)?.reprovado ?? null, falhas: (rA2.veredito as JuizPlanoVeredito | null)?.falhas ?? [], nomes: rA2.nomes.map((p) => p + 1), reescritas: rastro1911?.caminho === 'hoje' ? [] : rA2.reescritas, reescritas_descartadas: rastro1911?.caminho === 'hoje' ? rA2.reescritas : [], caminho: rastro1911?.caminho ?? null, ms: rA2.ms, /* [revisor 19/11, D4] no caminho de hoje, as reescritas não foram ao motor */ ultimo_sem_sujeito: rA2.ultimo_sem_sujeito ?? false, nomes_depois: rA2.nomes_depois ?? [] } }).catch(() => false)
      } catch (err) { voltaAoHoje1911(prazo1911.estourou ? 'prazo_da_revisao' : 'erro_da_revisao'); console.warn('[cinematic] KINEO-DESCRITOR-FORTE-1911 juiz/reescrita falhou, o filme volta ao caminho de hoje:', err instanceof Error ? err.message : String(err)) } // [revisor 19/11] antes: os planos seguiam meio revistos
    }
    // KINEO-FICHA-REPROVADA-NO-HOJE-2011 [CEO 20/11, prova C filme 3] — fora da revisão do A2 (o caminho de hoje, o A1, ou o A2 que caiu): a ficha que o juiz de
    // ANTES das imagens reprovou (juiz_plano_ficha_antes, a_ficha) passa pelo mesmo passo: sem as âncoras da folha e a origem (o juiz lê de novo, prazo do A2);
    // continua reprovada = a ficha sai dos planos. Nas cenas do Kling 4, antes da reserva e do POST pago. Juiz de antes sem a_ficha, prazo ou erro = nada muda.
    if (kling4TrialCandidate && !fichaJaAgiu1911.v && fichaReprovadaLigada(FICHA_REPROVADA_NO_HOJE_2011, isDryRunAccount(user.email)) && fichaReprovada(vereditoAntes1311)) {
      try {
        const frHoje2011 = await fichaQueVaiAoMotor({ veredito: vereditoAntes1311, prompts: [...kling4Prompts], julgarDeNovo: async (ps) => { ps.forEach((p, i) => { kling4Prompts[i] = p }); const e = kling4EnvioDoFilme(); return julgarA2((entradaDoJuiz2411(e.timing, buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)).multi_prompt as Array<{ prompt: string }>) /* KINEO-REFERENCIA-UNICA-2411 */.map((m) => m.prompt), e.timing.voiceovers) } })
        frHoje2011.prompts.forEach((p, i) => { kling4Prompts[i] = p })
        if (frHoje2011.relato.acao === 'sem_ficha') kling4Timing.fixedCharacter = referenciaSemFicha(kling4Timing.fixedCharacter)
        void writeServerEvent({ name: FICHA_REPROVADA_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, ...frHoje2011.relato, caminho: rastro1911?.caminho ?? 'hoje', veredito_de: 'juiz_plano_ficha_antes', ...limiteDaImagem({ acao: frHoje2011.relato.acao, imagens: kling4ApprovedStills, referencia: !!kling4Timing.fixedCharacter }) } }).catch(() => false) // só a ação, os vereditos e as contagens, nunca texto
      } catch (err) { console.warn('[cinematic] KINEO-FICHA-REPROVADA-NO-HOJE-2011 falhou, os planos seguem:', err instanceof Error ? err.message : String(err)) }
    }
    const semImagemChave2511: number[] = [] // KINEO-QUEM-APARECE-2511
    if (presenca2511 && rastro1911 && rastro1911.caminho !== 'hoje' && parsedScript.segments.some((x) => typeof (x as { descricao?: unknown }).descricao === 'string')) { // KINEO-QUEM-APARECE-2511: nunca a 1ª (sem ela o Kling 4 perde todas)
      const alvo = mudou2511.filter((i) => i > 0 && kling4ApprovedStills[i]), n = kling4Prompts.length, jaSem = kling4ApprovedStills.slice(0, n).filter((u) => !u).length
      if (alvo.length > 0 && jaSem + alvo.length > Math.floor(n / 2)) voltaAoHoje1911('teto_imagem_chave') // [revisora, volta 1 §6] mais da metade do filme sem imagem-chave = o recuo de hoje
      else for (const i of alvo) { kling4ApprovedStills[i] = null; semImagemChave2511.push(i + 1) }
    }
    let kling4Trial: Kling4TrialResult | null = null
    // KINEO-K4-SEMPRE-0511 [TRAVA 8.2 — fundador 05/11 "vai"] — Kling 4 para todo filme grátis, sempre em 15 s. Dentro deste bloco, medirFalaDoKling4Trial mede e, se precisar, encaixa:
    // sem medida, uma nova tentativa; fala longa, encurta e mede de novo, antes do POST pago. Só o que a voz confirmou troca a fala; falhou, o texto fica inteiro e o filme vai à reserva, como antes.
    const kling4Encaixe: { r: EncaixeK4 | null } = { r: null }
    // KINEO-RESERVA-GRATIS-1911 (a) — roteiro NÃO literal sem `speed:`: a montagem o reescreveria antes da voz e não havia o que medir (3 de 9 reservas,
    // 12 a 18/11). Agora mede o texto como está, a 1,0; se o filme for ao Kling 4, `speed: 1` vai assinado e a montagem fala o que foi medido.
    const velocidadeFixada1911 = velocidadeFixadaParaMedir({ candidato: kling4TrialCandidate, verbatim, speed: parsedScript.speed })
    const ritmoFatia16s0612: { speed: number | null } = { speed: null } // KINEO-FATIA-16S-SEM-H3-0612
    const falaGratis2212 = { aberta: falaDoGratis2212({ candidato: kling4TrialCandidate, porta: porta0212, personagens: Boolean(faladoPedido2511), cartoon: desenhoInfantil.ativo, literal: verbatimDoCliente2011 }), nosso: null as boolean | null } // KINEO-FALA-LONGA-GRATIS-2212
    const medirFalaDoKling4Trial = async (a: Parameters<typeof medirFalaK4Crua>[0]): Promise<FalaK4> => {
      if (velocidadeFixada1911) a = { ...a, scriptSpeed: 1 } // KINEO-RESERVA-GRATIS-1911 (a) — a mesma velocidade da medida, do encurtamento e da montagem
      let fala = await medirFalaK4Crua(a)
      if (fala.seconds === null) fala = await medirFalaK4Crua({ ...a, prazoMs: 15_000 })
      fala = falaCurtaSemEscala(fala, velocidadeFixada1911) // KINEO-RESERVA-GRATIS-1911 (a) — sem reescrita, abaixo de 10 s o filme ficaria mudo no fim: o caminho de antes
      if (fala.reason !== 'narration_over_kling4_15s') return fala
      const speedMedido0612 = a.scriptSpeed ?? parsedScript.speed
      const ajusteRitmo0612 = tentarRitmoFatia16s0612({ casaExata: casaExata0212, fala, scriptSpeedAtual: typeof speedMedido0612 === 'number' ? speedMedido0612 : null }) // KINEO-FATIA-16S-SEM-H3-0612 — fala 15,6..16,5 s: testa ritmo 1,08x sem apagar nem reescrever nenhuma palavra
      if (ajusteRitmo0612.tentar) {
        const reMedida = await medirFalaK4Crua({ ...a, scriptSpeed: ajusteRitmo0612.novoSpeed })
        if (reMedida.cabe) { ritmoFatia16s0612.speed = ajusteRitmo0612.novoSpeed; return reMedida }
      }
      const ajusteRitmoAssinanteAntes0712 = typeof decidirRitmoAssinante15s0712 === 'function' ? decidirRitmoAssinante15s0712({ casaExata: casaExata0212, porta: porta0212, fala, scriptSpeedAtual: typeof speedMedido0612 === 'number' ? speedMedido0612 : null, fase: 'antes_do_encaixe' }) : { tentar: false as const } // KINEO-ASSINANTE-SEM-H3-0712 — assinante 15,6..16,5 s: testa ritmo 1,08x sem apagar palavra
      if (ajusteRitmoAssinanteAntes0712.tentar) {
        const reMedida0712 = await medirFalaK4Crua({ ...a, scriptSpeed: ajusteRitmoAssinanteAntes0712.novoSpeed })
        if (reMedida0712.cabe) { ritmoFatia16s0612.speed = ajusteRitmoAssinanteAntes0712.novoSpeed; return reMedida0712 }
      }
      // KINEO-FALA-LONGA-GRATIS-2212 — filme grátis: até 16,74 s, a MESMA fala a 1,08x antes de tirar qualquer palavra; a velocidade medida é a que vai assinada.
      const aberta2212 = typeof falaGratis2212 !== 'undefined' && falaGratis2212.aberta
      const noRitmo2212 = async (medida: FalaK4, texto: string): Promise<FalaK4> => {
        const r = aberta2212 ? await acelerarNoGratis2212({ fala: medida, velocidade: speedMedido0612, medir: (ritmo) => medirFalaK4Crua({ ...a, voiceoverScript: texto, scriptSpeed: ritmo }) }) : null
        if (aberta2212) ritmoFatia16s0612.speed = r?.ritmo ?? null // sempre a velocidade da última versão medida
        return r?.fala ?? medida
      }
      const acelerada2212 = await noRitmo2212(fala, a.voiceoverScript)
      if (acelerada2212.cabe) return acelerada2212
      // O roteiro que o NOSSO escritor entregou a esta conta, sem mudança, volta ao encurtador. Sem a prova do servidor, o texto é da pessoa e fica inteiro.
      if (aberta2212 && verbatim && verbatimDoCliente2011) falaGratis2212.nosso = await roteiroEscritoPorNos2212(cinematicAdmin, user.id, body.prompt)
      const nosso2212 = aberta2212 && falaGratis2212.nosso === true
      if (porta0212 && verbatim) return fala // Longer-speech paths keep the full text.
      if (verbatim && verbatimDoCliente2011 && !nosso2212) return fala // Includes approved narration in the Cartoon editor.
      const encaixe = await encaixarFalaNoKling4({ falas: kling4Timing.voiceovers, fala, language: a.language, medir: async (texto) => noRitmo2212(await medirFalaK4Crua({ ...a, voiceoverScript: texto }), texto), reguaDoFecho: reguaDoFechoLigada(K4_REGUA_DO_FECHO_1911, isDryRunAccount(user.email)), /* KINEO-REGUA-DO-FECHO-1911 — o fecho fica palavra por palavra (off = o de antes) */
        diagnostic: true,
        ...(typeof insistirNoEncaixeAssinante0712 === 'function' && insistirNoEncaixeAssinante0712({ casaExata: casaExata0212, porta: porta0212, verbatim }) ? { insiste: true } : {}), // KINEO-ASSINANTE-SEM-H3-0712 — assinante não desiste na 1ª recusa transitória do encurtador
        aoFalhar: (motivo, detalhe) => { void writeServerEvent({ name: ENCAIXE_FALHOU_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, motivo, ...detalhe, segundos_antes: fala.seconds, language: a.language, palavras_antes: kling4Timing.voiceovers.join(' ').split(/\s+/).filter(Boolean).length /* KINEO-RESERVA-GRATIS-1911 — era /s+/ (cortava na letra s) */ } }) } }) // KINEO-K4-ENCAIXE-MOTIVO-1111 — o motivo de ir à reserva fica no banco
      if (!encaixe) {
        const ajusteRitmoPos0712 = typeof decidirRitmoAssinante15s0712 === 'function' ? decidirRitmoAssinante15s0712({ casaExata: casaExata0212, porta: porta0212, fala, scriptSpeedAtual: typeof speedMedido0612 === 'number' ? speedMedido0612 : null, fase: 'pos_encaixe' }) : { tentar: false as const } // KINEO-ASSINANTE-SEM-H3-0712 — se o encurtador falhou em 15,6..17,8 s, testa 1,15x para ficar no Gemini 15 s
        if (ajusteRitmoPos0712.tentar) {
          const reMedidaPos0712 = await medirFalaK4Crua({ ...a, scriptSpeed: ajusteRitmoPos0712.novoSpeed })
          if (reMedidaPos0712.cabe) { ritmoFatia16s0612.speed = ajusteRitmoPos0712.novoSpeed; return reMedidaPos0712 }
        }
        return fala
      }
      kling4Encaixe.r = encaixe
      scenes.forEach((s, i) => { s.voiceover = encaixe.falas[i]; kling4Timing.voiceovers[i] = encaixe.falas[i] })
      if (verbatim && parsedScript.narration) parsedScript.narration = encaixe.falas.join(' ')
      console.log(`[cinematic] KINEO-K4-SEMPRE-0511 fala encurtada: ${encaixe.rastro.de.palavras} → ${encaixe.rastro.para.palavras} palavras, ${encaixe.rastro.de.segundos}s → ${encaixe.rastro.para.segundos}s`)
      return encaixe.fala
    }
    let kling4Posts = 0
    // KINEO-K4-NARRACAO-CABE-0111 [TRAVA 8.2 — vai do fundador 02/11 "2 c"] — o clipe do Kling 4 tem 15 s.
    // A fala NÃO é estimada: ANTES da reserva e do POST pago, a narração é sintetizada como a montagem vai sintetizar (mesmo
    // texto do voiceover_script, voz assinada em narration_voice × speed, língua e qualidade do claim — a chave do cache de voz
    // que o /api/compose lê, então a montagem não paga a TTS de novo) e a duração do mp3 decide: ≤ 15,5 s → Kling 4; acima, ou
    // sem medida → o Seedance de 3 clipes, que filma a fala inteira (farol e8f91bdf: 18,4 s sobre 15 s). lib/kling4TrialScript.
    const approvedPace = kling4TrialCandidate && seedanceShortFilm && verbatim && verbatimDoCliente2011
      ? approvedShortPace({
          seconds: duration, clipLimit: k4GratisMaxSeconds, text: parsedScript.narration,
          language: narrationLanguage.language, speed: parsedScript.speed, voice: vozCurta, dialogue: Boolean(faladoPedido2511),
        })
      : null
    const kling4Fala: FalaK4 | null = kling4TrialCandidate && scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6)) ? await medirFalaDoKling4Trial({ voiceoverScript: verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' '), verbatim, scriptSpeed: approvedPace ?? parsedScript.speed, voz: vozCurta, language: narrationLanguage.language, quality: String(claimQuality), log: `gen=${generationId.slice(0, 8)}`, ...(k4GratisMaxSeconds > 15 ? { tetoSegundos: kling4TrialTetoDaFala(k4GratisMaxSeconds) } : {}) /* KINEO-K4-GRATIS-20S-1711 */ }) : null // KINEO-K4-NARRACAO-CABE-0111 — o mesmo voiceover_script da resposta abaixo
    // Reuse the exact measured pace only on the signed short-clip path below.
    if (approvedPace !== null && kling4Fala?.cabe && ritmoFatia16s0612.speed === null) ritmoFatia16s0612.speed = approvedPace
    if (seedanceShortFilm && kling4Fala) {
      ctxDespacho().shortVoice = {
        mode: faladoPedido2511 ? 'dialogue' : verbatim && verbatimDoCliente2011 ? 'approved' : 'generated',
        paced: approvedPace !== null, fits: kling4Fala.cabe, seconds: kling4Fala.seconds,
        ...(!faladoPedido2511 && parsedScript.speed == null && k4GratisMaxSeconds === 15
          // FALA-GRATIS-ANTES-2312 — o número sai do ritmo MEDIDO desta fala (na velocidade normal), e nunca chega ao que a pessoa mandou.
          ? { suggestedWords: kling4Fala.cabe || kling4Fala.seconds === null ? undefined : palavrasNoRitmo(
              narrationWordCount(verbatim && parsedScript.narration ? parsedScript.narration : scenes.map(s => s.voiceover).filter(Boolean).join(' '), narrationLanguage.language),
              kling4Fala.seconds * (approvedPace ?? 1)) } : {}),
      }
    }
    // KINEO-FALA-LONGA-GRATIS-2212 — como a fala do filme grátis terminou (inteira, no ritmo, encurtada ou recusada): só números, sem o texto e sem segurar o pedido.
    if (kling4TrialCandidate && !porta0212 && kling4Fala) {
      const pFala2212 = writeServerEvent({ name: FALA_GRATIS_EVENTO_2212, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: {
        generation_id: generationId, language: narrationLanguage.language, literal: verbatimDoCliente2011, roteiro_nosso: falaGratis2212.nosso, cartoon: desenhoInfantil.ativo, personagens: Boolean(faladoPedido2511),
        ...desfechoDaFala2212({ fala: kling4Fala, ritmo: ritmoFatia16s0612.speed, base: approvedPace ?? parsedScript.speed, rastro: kling4Encaixe.r?.rastro ?? null,
          palavras: kling4Timing.voiceovers.reduce((n, v) => n + narrationWordCount(v, narrationLanguage.language), 0) }) } }).catch(() => false)
      try { waitUntilDaRequisicao()?.(pFala2212) } catch { /* sem contexto: gravação já está em voo */ }
    }
    // KINEO-K4-GRATIS-20S-1711 — o clipe nasce do tamanho da voz medida: 15 até 15,5 s (hoje); acima, ⌈voz⌉ até o teto. Só grava quando passa de 15.
    { const clipK4 = kling4Fala?.cabe ? kling4TrialClipSeconds(kling4Fala.seconds, k4GratisMaxSeconds) : null; if (clipK4 !== null && clipK4 > 15) kling4Timing.clipSeconds = clipK4 } // KINEO-K4-GRATIS-20S-1711
    // KINEO-K4-DURACAO-PELA-VOZ-1311 — a voz MEDIDA (o mp3 que a montagem vai usar) decide onde cada plano corta; só com o interruptor (lib/kling4Trial.ts).
    if (kling4Fala?.cabe && typeof kling4Fala.seconds === 'number' && duracaoPelaVozLigada(KLING4_DURACAO_PELA_VOZ, isInternalEmail(user.email))) kling4Timing.pelaVoz = { segundosDaVoz: kling4Fala.seconds }
    if (kling4Fala && !kling4Fala.cabe) console.warn(`[cinematic] KINEO-K4-NARRACAO-CABE-0111 fala medida ${kling4Fala.seconds ?? '?'}s (teto ${kling4Fala.maxSeconds}s, ${kling4Fala.reason}) → verificar alternativas permitidas antes de liberar`) // KINEO-K4-NARRACAO-CABE-0111
    // KINEO-GEMINI-NA-ESTEIRA-2511 [CEO 25/11 11:05] — só a casa exata e só com a referência admitida: o pedido do Kling 4 já montado vira o do Gemini (um texto só,
    // os planos byte a byte); a entrada EXATA do Kling 4 fica guardada no claim para a queda. 4xx no envio = o Kling 4 na hora, com a mesma entrada; 5xx ou prazo
    // = ambíguo, sem reenviar (como o Kling 4 hoje). Cliente e 'off': nenhum pedido ao Gemini, nada muda.
    const gemini2511: { entrada: EntradaDoGemini | EntradaGeminiSimples | EntradaGemini16x9_0612['entrada'] /* KINEO-TRIAL-OMNI-0212 · KINEO-FATIA-16S-SEM-H3-0612 */ | null; kling4: { model: string; input: Record<string, unknown> } | null; recusaNoEnvio: number | null } = { entrada: null, kling4: null, recusaNoEnvio: null }
    // KINEO-FALA-DOS-PERSONAGENS-2511 [CEO 25/11 18:00, dono: nota 10] o modo "personagens falam": só com a chave (casa exata) E o corpo pedindo voz 'personagens'.
    // Sem isso = nenhum campo novo, o pedido de hoje byte a byte. Com isso, o filme nasce NARRADO (com o motivo) até o pedido falado ao Gemini ser aceito.
    const fala2511: { marcador: MarcadorDaFala2511 | null } = { marcador: typeof falaDosPersonagensLigada === 'function' && vozPedida2511(body) === 'personagens' && falaDosPersonagensLigada(FALA_DOS_PERSONAGENS_2511, user.email)
      ? { versao: FALA_DOS_PERSONAGENS_2511_VERSAO, pedida: 'characters', modo: 'narrado', motivo: narrationLanguage.language !== 'en' ? 'lingua' : 'sem_gemini' } : null } // [CEO 25/11] não depende de script_mode: sem linhas "Nome: fala" = roteiro_sem_falas
    // Only a single generated first frame. Never opt in with an inherited
    // episode, named photos, a fixed character or a customer-directed plan.
    const singleOpening = typeof qualidadeHerdada !== 'undefined' && !qualidadeHerdada &&
      !herancaPersonagem0612 && !body.characterId && !privatePair && !estrelaAtiva && !filmCompleteId && !seriesParentVideoId0612 &&
      !kling4Timing?.referenciaUnicaDoCliente && !kling4Timing?.referenciaUnicaRecusa &&
      !kling4Timing?.fixedCharacter && !kling4Timing?.referenciaUnica &&
      !!kling4ApprovedStills[0] && !kling4ApprovedStills.slice(1).some(Boolean)
    const tentarGemini2511 = async () => {
      // KINEO-TOMADA-DO-MOTOR-2511 [CEO 25/11 16:25] a chave sem deploy (tabela chaves_de_motor): 'kling4'/'reserva' = nenhum pedido ao Gemini; 'gemini' = o Gemini
      // mesmo com a constante desligada; sem a chave (ou erro) = o código, como antes
      const eh16x9Fatia0612 = typeof fatia16s0612 !== 'undefined' && fatia16s0612?.aspecto === '16:9' // KINEO-FATIA-16S-SEM-H3-0612
      const reservaK416x9_0612 = eh16x9Fatia0612 && typeof kling4Reserva16x9Ligada0612 === 'function' && typeof KLING4_16X9_RESERVA_0612 !== 'undefined' && kling4Reserva16x9Ligada0612(KLING4_16X9_RESERVA_0612, casaExata0212) // KINEO-KLING4-16X9-SEM-H3-0612
      const motor2511 = typeof motorDoFilmeGratis2511 === 'function' ? await motorDoFilmeGratis2511(cinematicAdmin) : null
      if (eh16x9Fatia0612 && !reservaK416x9_0612 && (motor2511 === 'kling4' || motor2511 === 'reserva' || (motor2511 !== 'gemini' && !geminiNaEsteiraLigado(GEMINI_NA_ESTEIRA_2511, user.email)))) throw new Kling4TrialRefusedError(0) // KINEO-FATIA-16S-SEM-H3-0612: 16:9 nunca cai em Kling 4 9:16
      if (reservaK416x9_0612 && motor2511 === 'reserva') throw new Kling4TrialRefusedError(0) // KINEO-KLING4-16X9-SEM-H3-0612: só 'reserva' força H3; 'kling4' cai em Kling 4 16:9
      if (motor2511 === 'kling4' || motor2511 === 'reserva') return null
      if (motor2511 !== 'gemini' && !geminiNaEsteiraLigado(GEMINI_NA_ESTEIRA_2511, user.email)) return null
      const e = kling4PorSecao({ prompts: kling4Prompts, approvedStills: kling4ApprovedStills, timing: kling4Timing })
      const wire = buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)
      const casa0812K4 = typeof casaExata0212 !== 'undefined' && casaExata0212 === true // KINEO-MOTORES-GUIAS-0812 (typeof: fatias dos guardiões)
      const ru = e.timing?.referenciaUnica
      // A secondary approved still may disappear from the text-only adapter.
      // Check the original plan before changing a prop or its handling.
      const noVisualReference = !ru && !e.timing?.fixedCharacter && !kling4Timing?.referenciaUnica &&
        !kling4Timing?.fixedCharacter && !kling4ApprovedStills.some(Boolean) && !e.approvedStills.some(Boolean)
      const openingStillOnly = typeof singleOpening !== 'undefined' && singleOpening &&
        !ru && !e.timing?.fixedCharacter && e.approvedStills[0] === kling4ApprovedStills[0] &&
        !e.approvedStills.slice(1).some(Boolean)
      const auditRequest = (prompt: unknown) => e.timing?.manualShots === false && typeof inspectFinalShots === 'function'
        ? inspectFinalShots(prompt, e.timing.voiceovers, e.timing.clipSeconds ?? 15) : undefined
      // A missing comparison is not a clean shot. Describe only the branch of
      // the existing check, without copying any source text or calling it twice.
      const coverageReason = (audit: ReturnType<typeof auditRequest>, nativeSpeech = false) => {
        if (nativeSpeech) return 'native_speech'
        if (e.timing?.manualShots === true) return 'protected'
        if (e.timing?.manualShots !== false) return 'timing_unknown'
        if (typeof inspectFinalShots !== 'function') return 'unavailable'
        if (!audit) return 'unparsed'
        return audit.checked > 0 ? 'compared' : 'no_comparable_shots'
      }
      // [revisora 25/11, para todos] o nome do cabeçalho ("<IMAGE_REF_0> is …") passa pela MESMA limpeza de nomes de obra que o texto dos planos (timing.papelVisual2411,
      // aplicada em buildKling4TrialInput): nome de obra vira o papel, nome comum fica igual (a nota 10 continua byte a byte)
      const papel2511 = (e.timing as { papelVisual2411?: (plano: string) => string } | undefined)?.papelVisual2411 // posto no timing do envio do grátis (Object.assign acima)
      const papelDoNome2511 = (n: string | null | undefined) => (n && papel2511 ? papel2511(n) : n)
      const refs2511 = [papelDoNome2511(ru?.nomes?.[0]), papelDoNome2511(ru?.segundo?.nomes?.[0])] // [revisora 392f0a52, D4] os dois nomes do cabeçalho: dois famosos = rótulos distintos, na ordem das referências (a mesma dos planos)
      const nome2511 = (n: string | null | undefined) => { const p = papelDoNome2511(n); return p && typeof semFamosoNoTextoDoMotor2511 === 'function' ? semFamosoNoTextoDoMotor2511(p, { contexto: refs2511.filter(Boolean).join('\n'), ordem: refs2511 }) : p } // KINEO-FAMOSO-FORA-DO-TEXTO-2511 (typeof: as fatias que os guardiões executam não têm a limpeza no escopo): + o nome de figura atual da lista sai do cabeçalho (o texto dos planos já sai limpo do envio)
      // KINEO-ACAO-INTEIRA-NO-GEMINI-2412 — o fim da ação que o teto de 512 do Kling 4 cortou volta só ao texto do Gemini, com a mesma limpeza de nomes dos planos.
      // Plano escrito à mão e personagem fixo ficam como estão; a reserva do Kling 4 (wire.input) não muda. (typeof: as fatias dos guardiões)
      const acaoInteira2412: { planos: number[] } = { planos: [] }
      const comAcaoInteira2412 = (texto: string): string => {
        if (typeof acaoInteiraNoGemini2412 !== 'function' || typeof classicScenePrompts === 'undefined' || e.timing?.manualShots === true || e.timing?.fixedCharacter) return texto
        const contexto = [...e.prompts, ...(e.timing?.voiceovers ?? []), ...classicScenePrompts].join('\n')
        const r = acaoInteiraNoGemini2412(texto, classicScenePrompts, { limpar: (p) => { const q = papel2511 ? papel2511(p) : p; return typeof semFamosoNoTextoDoMotor2511 === 'function' ? semFamosoNoTextoDoMotor2511(q, { contexto, ordem: [ru?.nomes?.[0], ru?.segundo?.nomes?.[0]] }) : q } })
        acaoInteira2412.planos = r.planos
        return r.prompt
      }
      const marcaAcaoInteira2412 = () => (acaoInteira2412.planos.length ? { acao_inteira_2412: acaoInteira2412.planos } : {}) // para medir
      if (typeof falaExigida2412 !== 'undefined' && falaExigida2412 && (eh16x9Fatia0612 || wire.model !== KLING4_REFERENCE_MODEL)) { falaExigida2412.motivo = 'sem_referencia'; throw new Kling4TrialRefusedError(0) } // KINEO-DIALOGO-VIRA-FALA-2412 — estes dois pedidos são narrados
      if (eh16x9Fatia0612 && typeof adaptarEntradaGemini16x9_0612 === 'function') {
        const g16x9 = adaptarEntradaGemini16x9_0612({ wireModel: wire.model, wireInput: wire.input, nomesRef: [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])], casaExata: casa0812K4 })
        if (!g16x9) { if (reservaK416x9_0612) return null; throw new Kling4TrialRefusedError(0) } // KINEO-KLING4-16X9-SEM-H3-0612: com reserva 16:9 cai em Kling 4 16:9 (nunca H3)
        g16x9.entrada.prompt = comAcaoInteira2412(g16x9.entrada.prompt) // KINEO-ACAO-INTEIRA-NO-GEMINI-2412
        try {
          const audit = auditRequest(g16x9.entrada.prompt)
          const job = await submitGeminiTrialVideo(g16x9.entrada as unknown as EntradaGeminiSimples, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { kling4Posts++; ctxDespacho().totalPosts++ } }, g16x9.model)
          gemini2511.entrada = g16x9.entrada; gemini2511.kling4 = null // KINEO-FATIA-16S-SEM-H3-0612: 16:9 nunca guarda reserva 9:16 para /status
          if (reservaK416x9_0612 && typeof validarReservaKling4_16x9_0612 === 'function') gemini2511.kling4 = validarReservaKling4_16x9_0612(wire) // KINEO-KLING4-16X9-SEM-H3-0612: guarda reserva Kling 4 16:9 (rejeita 9:16) para queda assíncrona no /status
          if (casa0812K4 && gemini2511.kling4) gemini2511.kling4 = validarReservaKling4_16x9_0612(buildKling4TrialInput(e.prompts, e.approvedStills, { ...e.timing, casaExata0812: true })) ?? gemini2511.kling4 // KINEO-MOTORES-GUIAS-0812 K1..K7 na reserva 16:9 da casa: só troca a reserva já guardada (os guias mudam o texto, não o aspecto); sem reserva guardada, nada nasce aqui
          void writeServerEvent({ name: GEMINI_ENVIO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, request_id: job.requestId, aceito: true, modelo: g16x9.model, aspecto: '16:9', fotos: 'image_urls' in g16x9.entrada ? g16x9.entrada.image_urls.length : 'image_url' in g16x9.entrada ? 1 : 0, planos: (wire.input.multi_prompt as unknown[]).length, ...(audit ? { acao_final: audit } : {}), acao_cobertura_v1: coverageReason(audit), ...marcaAcaoInteira2412(), caracteres: g16x9.entrada.prompt.length } }).catch(() => false)
          return job
        } catch (err) {
          if (!(err instanceof GeminiRecusadoNoEnvio)) throw err
          gemini2511.recusaNoEnvio = err.http
          void writeServerEvent({ name: GEMINI_ENVIO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, aceito: false, http: err.http, modelo: g16x9.model, aspecto: '16:9' } }).catch(() => false)
          if (reservaK416x9_0612) return null // KINEO-KLING4-16X9-SEM-H3-0612: recusa 4xx em 16:9 cai no Kling 4 16:9 (ZERO H3)
          throw new Kling4TrialRefusedError(0) // KINEO-FATIA-16S-SEM-H3-0612: recusa 4xx em 16:9 cai limpo no H3 16:9, nunca no Kling 4 9:16
        }
      }
      if (wire.model !== KLING4_REFERENCE_MODEL) {
        // KINEO-TRIAL-OMNI-0212 [dono 02/12 ~00h50: "o filme grátis de 15 s sai do h3_max_turbo e vai 100% para o Gemini Omni Flash 1.2"] — sem a foto de referência
        // admitida, o MESMO pedido do Kling 4 i2v/t2v já montado vira o do Gemini i2v/t2v (lib/cinematic/geminiNaEsteira2511 geminiDoGratis0212); a entrada EXATA do
        // Kling 4 fica guardada para a queda, que só acontece com erro de API. Recusa no envio (4xx) = o Kling 4 na hora; 5xx ou prazo do POST = ambíguo, sem
        // reenviar (a mesma regra do pedido com referência). Fora do formato ou TRIAL_OMNI_0212 'off' = o Kling 4 de sempre. (typeof: as fatias dos guardiões)
        const simples0212 = typeof geminiDoGratis0212 === 'function' && typeof TRIAL_OMNI_0212 !== 'undefined' ? geminiDoGratis0212(TRIAL_OMNI_0212, wire.model, wire.input) : null
        if (!simples0212) return null
        simples0212.entrada.prompt = comAcaoInteira2412(simples0212.entrada.prompt) // KINEO-ACAO-INTEIRA-NO-GEMINI-2412
        if (typeof aplicarG2NaPrimeiraLinhaOmni0812 === 'function') simples0212.entrada.prompt = aplicarG2NaPrimeiraLinhaOmni0812(simples0212.entrada.prompt, { casaExata: casa0812K4 }) /* KINEO-CONSERTO-LIGA-PARA-TODOS-1112 */ // KINEO-MOTORES-GUIAS-0812 G2
        if (typeof withBulldogTrio === 'function' && desenhoInfantil.ativo) simples0212.entrada.prompt = withBulldogTrio(simples0212.entrada.prompt, desenhoInfantil.personagem.id, promptDoPedido, (e.timing?.voiceovers ?? []) as string[])
        if (typeof aplicarOmni15Nota95_0812 === 'function') simples0212.entrada.prompt = aplicarOmni15Nota95_0812(simples0212.entrada.prompt, { casaExata: casa0812K4, look: typeof styleAnchor !== 'undefined' ? styleAnchor?.look : undefined, manualShots: e.timing?.manualShots, plannerShots, noVisualReference, openingStillOnly: typeof openingStillOnly !== 'undefined' && openingStillOnly, falas: (e.timing?.voiceovers ?? []) as string[], preserveEditorMotion: editorCartoon15?.preserveMotion, shotSources: e.planos ? { groups: e.planos, sections: parsedScript.segments } : null }) // KINEO-OMNI15-NOTA95-0812 — cliente com a chave em 'internal' = o texto de hoje
        try {
          const audit = auditRequest(simples0212.entrada.prompt)
          const job = await submitGeminiTrialVideo(simples0212.entrada, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { kling4Posts++; ctxDespacho().totalPosts++ } }, simples0212.model)
          gemini2511.entrada = simples0212.entrada; gemini2511.kling4 = { model: wire.model, input: wire.input }
          if (casa0812K4) { const wK4 = buildKling4TrialInput(e.prompts, e.approvedStills, { ...e.timing, casaExata0812: true }); gemini2511.kling4 = { model: wK4.model, input: wK4.input } } // KINEO-MOTORES-GUIAS-0812 K1..K7 na reserva Kling 4 da casa
          void writeServerEvent({ name: GEMINI_ENVIO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, request_id: job.requestId, aceito: true, modelo: simples0212.model, fotos: 'image_url' in simples0212.entrada ? 1 : 0, planos: (wire.input.multi_prompt as unknown[]).length, ...(audit ? { acao_final: audit } : {}), acao_cobertura_v1: coverageReason(audit), ...marcaAcaoInteira2412(), caracteres: simples0212.entrada.prompt.length } }).catch(() => false)
          return job
        } catch (err) {
          if (!(err instanceof GeminiRecusadoNoEnvio)) throw err
          gemini2511.recusaNoEnvio = err.http
          void writeServerEvent({ name: GEMINI_ENVIO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, aceito: false, http: err.http, modelo: simples0212.model } }).catch(() => false)
          return null
        }
      }
      const entrada = geminiDoKling4(wire.input, [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])])
      const natural3011 = typeof geminiRefNaturalLigada === 'function' && typeof GEMINI_REF_NATURAL_3011 !== 'undefined' && typeof isDryRunAccount === 'function' && (!isDryRunAccount(user.email) || (body as { direcao_3011?: unknown }).direcao_3011 === true) && geminiRefNaturalLigada(GEMINI_REF_NATURAL_3011, isDryRunAccount(user.email)) ? geminiDoKling4(wire.input, [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])], { referenciaNatural: true }) : null // KINEO-GEMINI-REF-NATURAL-3011 — <IMAGE_REF_N> descontinuado pelo Google: frase natural (só a casa, com o pedido explícito)
      if (entrada && natural3011) entrada.prompt = natural3011.prompt // KINEO-GEMINI-REF-NATURAL-3011
      if (!entrada) return null
      entrada.prompt = comAcaoInteira2412(entrada.prompt) // KINEO-ACAO-INTEIRA-NO-GEMINI-2412
      if (typeof aplicarG2NaPrimeiraLinhaOmni0812 === 'function') entrada.prompt = aplicarG2NaPrimeiraLinhaOmni0812(entrada.prompt, { casaExata: casa0812K4 }) /* KINEO-CONSERTO-LIGA-PARA-TODOS-1112 */ // KINEO-MOTORES-GUIAS-0812 G2 (só narrado; falado substitui entrada2511 abaixo)
      // KINEO-GEMINI-REF-BICHO-0412 [CEO 04/12, V11] — só quando há referência não-humana (typeof: as fatias dos guardiões): evita "the person" / "who" para animal ou criatura; humano = zero alteração
      const qs0412 = typeof qualitySnapshot !== 'undefined' ? qualitySnapshot : null
      const fraseSeg0412 = typeof FRASE_SEGUNDA_PESSOA !== 'undefined' ? FRASE_SEGUNDA_PESSOA : 'Keep the face and outfit of @Image2.'
      const tipoSeg0412 = ru?.segundo
        ? (qs0412?.characters?.find((c) => c.nome === ru.segundo?.nomes?.[0])?.tipo ?? (ru.segundo.frase === fraseSeg0412 ? 'humano' : 'criatura'))
        : undefined
      const tiposRef0412 = [ru?.tipo, tipoSeg0412] as const
      if (typeof ajustarPromptRefBicho0412 === 'function' && tiposRef0412.some((t) => t && t !== 'humano')) entrada.prompt = ajustarPromptRefBicho0412(entrada.prompt, tiposRef0412)
      if (typeof withBulldogTrio === 'function' && desenhoInfantil.ativo) entrada.prompt = withBulldogTrio(entrada.prompt, desenhoInfantil.personagem.id, promptDoPedido, (e.timing?.voiceovers ?? []) as string[])
      if (typeof aplicarOmni15Nota95_0812 === 'function') entrada.prompt = aplicarOmni15Nota95_0812(entrada.prompt, { casaExata: casa0812K4, look: typeof styleAnchor !== 'undefined' ? styleAnchor?.look : undefined, manualShots: e.timing?.manualShots, plannerShots, noVisualReference, falas: (e.timing?.voiceovers ?? []) as string[], preserveEditorMotion: editorCartoon15?.preserveMotion }) // KINEO-OMNI15-NOTA95-0812 — depois do ajuste do bicho (só narrado; o falado troca entrada2511 abaixo)
      // KINEO-FALA-DOS-PERSONAGENS-2511 — o pedido FALADO troca só o texto do Gemini (a entrada do Kling 4 guardada para a queda fica a de hoje, narrada)
      let entrada2511: EntradaDoGemini = entrada, falado2511: MarcadorDaFala2511['falas'] | null = null
      const fm2511 = typeof fala2511 !== 'undefined' ? fala2511.marcador : null
      if (fm2511 && fm2511.motivo === 'sem_gemini') {
        const nPlanos = ((wire.input.multi_prompt as unknown[] | undefined) ?? []).length
        const refs = [ru, ru?.segundo].filter((r): r is NonNullable<typeof r> => !!r && Array.isArray(r.nomes) && r.nomes.length > 0)
        const fichas2511 = refs.map((r) => qualitySnapshot?.characters?.find((c) => c.nome === r.nomes?.[0]) ?? null)
        // [CEO 25/11, regra única do rótulo] o leitor aceita também o núcleo do papel do personagem com nome ("Captain:" = Rosa, a capitã), quando é único
        const lidas = lerFalas2511((e.timing?.voiceovers ?? []) as string[], nomesDaFala2511(refs.map((r) => r.nomes as string[]), fichas2511), nPlanos)
        const estilizado2511 = isStylizedLook(styleAnchor) || desenhoInfantil.ativo, bicho2412 = typeof bichoDoFilme2412 !== 'undefined' && bichoDoFilme2412 // KINEO-BICHO-FALA-2412
        const falantes2511 = 'motivo' in lidas ? null : admitirFalantes2511(lidas.falas, fichas2511, refs.map((r) => r.nomes as string[]), estilizado2511, bicho2412) // [revisora 392f0a52, T1 e T2]
        if ('motivo' in lidas) fm2511.motivo = lidas.motivo
        else if (mentionsRealPerson(lidas.falas.flat().map((l) => l.texto).join(' '))) fm2511.motivo = 'fala_com_pessoa_real'
        else if (falantes2511) fm2511.motivo = falantes2511
        // KINEO-FALA-PARA-CLIENTE-2611 (2) [CEO 26/11] as falas escritas passam pelo MESMO crivo do roteiro (omni-moderation, superfície 'script', grátis) ANTES do pedido
        // falado: reprovada ou sem resposta da moderação = o filme sai narrado (o de hoje), nunca o motor dizendo a fala reprovada com rosto e voz.
        else if (typeof moderateContent === 'function' && !(await moderateContent({ surface: 'script', stage: 'input', userId: user.id, text: lidas.falas.flat().map((l) => l.texto).join('\n'), meta: { route: 'generate-video-cinematic', check: 'fala_dos_personagens_2611', generation_id: generationId } }).catch(() => ({ ok: false }))).ok) fm2511.motivo = 'fala_moderada'
        else {
          const vozes = fichas2511.map((f) => vozDaFicha2511(f, estilizado2511, bicho2412))
          const g = geminiFaladoDoKling4(wire.input, [nome2511(ru?.nomes?.[0]), nome2511(ru?.segundo?.nomes?.[0])], lidas.falas, vozes, { semAspas: typeof falaSemAspas3011 !== 'undefined' && falaSemAspas3011 }) // KINEO-FALA-SEM-ASPAS-3011
          if ('motivo' in g) fm2511.motivo = g.motivo
          else { entrada2511 = g.entrada; falado2511 = lidas.falas }
        }
      }
      if (falado2511 && typeof ajustarPromptRefBicho0412 === 'function' && tiposRef0412.some((t) => t && t !== 'humano')) entrada2511 = { ...entrada2511, prompt: ajustarPromptRefBicho0412(entrada2511.prompt, tiposRef0412) } // KINEO-GEMINI-REF-BICHO-0412
      if (typeof falaExigida2412 !== 'undefined' && falaExigida2412 && !falado2511) { falaExigida2412.motivo = fm2511?.motivo ?? 'sem_gemini'; throw new Kling4TrialRefusedError(0) } // KINEO-DIALOGO-VIRA-FALA-2412 — o pedido sairia narrado: não sai
      try {
        const audit = falado2511 ? undefined : auditRequest(entrada2511.prompt)
        const job = await submitGeminiTrialVideo(entrada2511, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { kling4Posts++; ctxDespacho().totalPosts++ } })
        gemini2511.entrada = entrada2511; gemini2511.kling4 = { model: wire.model, input: wire.input }
        if (casa0812K4) { const wK4 = buildKling4TrialInput(e.prompts, e.approvedStills, { ...e.timing, casaExata0812: true }); gemini2511.kling4 = { model: wK4.model, input: wK4.input } } // KINEO-MOTORES-GUIAS-0812 K1..K7 na reserva Kling 4 da casa
        if (fm2511 && falado2511) Object.assign(fm2511, { modo: 'falado', motivo: null, falas: falado2511 }) // KINEO-FALA-DOS-PERSONAGENS-2511 — o Gemini aceitou o pedido falado
        void writeServerEvent({ name: GEMINI_ENVIO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, request_id: job.requestId, aceito: true, fotos: entrada.image_urls.length, planos: (wire.input.multi_prompt as unknown[]).length, ...(audit ? { acao_final: audit } : {}), acao_cobertura_v1: coverageReason(audit, !!falado2511), ...(falado2511 ? {} : marcaAcaoInteira2412()), caracteres: entrada.prompt.length } }).catch(() => false)
        return job
      } catch (err) {
        if (!(err instanceof GeminiRecusadoNoEnvio)) throw err
        gemini2511.recusaNoEnvio = err.http
        if (fm2511) fm2511.motivo = 'gemini_recusou_no_envio' // KINEO-FALA-DOS-PERSONAGENS-2511 — o Kling 4 vai na hora, narrado
        void writeServerEvent({ name: GEMINI_ENVIO_EVENTO, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, aceito: false, http: err.http } }).catch(() => false)
        return null
      }
    }
    const teto0212 = { estourou: false } // KINEO-FILME-15S-SEM-H3-0212
    const envio0212: { fase: 'gemini' | 'kling4' | null; postsAntes: number } = { fase: null, postsAntes: 0 } // KINEO-FILME-15S-SEM-H3-0212 etapa 2 — a fase do envio e os POSTs antes dele: o envio ambíguo entra no selo (gemini_cobrado/kling4_cobrado 'possivel')
    // KINEO-FILME-15S-SEM-H3-0212 — a reserva da porta: nenhuma linha no razão do grátis. A chave sem deploy 'reserva' (chaves_de_motor) também vale aqui: o H3 de hoje.
    const reservaDaPorta0212 = async (): Promise<{ allowed: boolean; reason?: string; release?: () => Promise<unknown> }> => (await motorDoFilmeGratis2511(cinematicAdmin).catch(() => null)) === 'reserva' ? { allowed: false, reason: 'chave_reserva' } : { allowed: true, release: async () => true }
    if (kling4TrialCandidate && scenes.length === 3 && scenes.every(s => [6, 7, 8].includes(s.clipSeconds ?? 6)) && kling4Fala?.cabe) { // KINEO-K4-NARRACAO-CABE-0111: + fala medida ≤ 15,5 s
      kling4Trial = await orchestrateKling4Trial({
        reserve: () => porta0212 ? reservaDaPorta0212() /* KINEO-FILME-15S-SEM-H3-0212 — sem o razão do grátis */ : reserveKling4Trial(cinematicAdmin, { jobId: generationId, userId: user.id, country: paisDoRequest(req.headers), clipSeconds: kling4Timing.clipSeconds }), // KINEO-K4-TETO-FILME-LONGO-1711 — a reserva é o preço do clipe já medido (sem clipSeconds = 15 s = 2355, hoje)
        submit: async () => { await aplicarSujeitoNoKling4(); Object.assign(envio0212, { fase: 'gemini', postsAntes: kling4Posts }) /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */; { const viaGemini2511 = await tentarGemini2511(); if (viaGemini2511) return viaGemini2511 } /* KINEO-GEMINI-NA-ESTEIRA-2511 */ if (retomadaSemH3_1012 && !porta0212 && !(await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: 'nascimento' })).ok) throw new Kling4TrialRefusedError(0); /* KINEO-RETOMADA-SEM-H3-1012 — a retomada do robô usa o teto diário do Kling 4 da porta (nunca o razão do grátis); estourou = recusa, e a recusa NÃO vira H3 (abaixo) */ if (porta0212 && !(await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: 'nascimento' })).ok) { teto0212.estourou = true; throw new Kling4TrialRefusedError(0) } /* KINEO-FILME-15S-SEM-H3-0212 — o teto do Kling 4 da porta: estourou = a reserva H3 */ Object.assign(envio0212, { fase: 'kling4', postsAntes: kling4Posts }) /* KINEO-FILME-15S-SEM-H3-0212 etapa 2 */; return submitKling4TrialVideo(kling4PorSecao({ // KINEO-K4-SUJEITO-0111 v5 — o sujeito entra depois da reserva aprovada, antes do POST pago · KINEO-K4-PLANO-POR-SECAO-1111: kling4PorSecao
          prompts: kling4Prompts, approvedStills: kling4ApprovedStills, timing: casaExata0212 ? { ...kling4Timing, casaExata0812: true } : kling4Timing,
        }), { apiKey: process.env.FAL_KEY ?? '', onPost: () => { kling4Posts++; ctxDespacho().totalPosts++ } }) },
        ...(retomadaSemH3_1012 ? { reserve: reservaDaPorta0212 } : {}), // KINEO-RETOMADA-SEM-H3-1012 — a retomada do robô do grátis reserva SEM o razão do grátis (regra (a) do teto: o robô nunca reserva kling4_trial_films); a chave 'reserva' recusa e a recusa não vira H3
        ...(typeof novaTentativa1412 !== 'undefined' && novaTentativa1412 && !porta0212 && !retomadaSemH3_1012 ? { reserve: () => reservarNovaTentativaDoGratis1412(cinematicAdmin, { jobId: generationId, userId: user.id, country: paisDoRequest(req.headers), clipSeconds: kling4Timing.clipSeconds, refDoDebito: refDoDebito1412 }) } : {}), // KINEO-NOVA-TENTATIVA-GRATIS-1412 — a nova tentativa reserva NO razão do grátis (teto de US$ 60 por dia) sem a regra das 24 h do banco, com as provas depois da própria reserva (teto da janela e nenhum outro débito em voo); recusa = sem envio e estorno único (nunca H3)
        ...(typeof falaExigida2412 !== 'undefined' && falaExigida2412 ? { submit: () => enviarSoFalado2412(falaExigida2412, { // KINEO-DIALOGO-VIRA-FALA-2412 — só o pedido falado vai ao motor; recusa = a reserva volta e o filme para logo abaixo
          antes: async () => { await aplicarSujeitoNoKling4(); Object.assign(envio0212, { fase: 'gemini', postsAntes: kling4Posts }) },
          tentar: tentarGemini2511, recusouNoEnvio: () => gemini2511.recusaNoEnvio !== null, recusa: () => new Kling4TrialRefusedError(0),
        }) } : {}),
      })
    } else if (kling4TrialCandidate) {
      kling4Trial = { engineUsed: 'seedance15_fallback', costUsd: 0, reason: kling4Fala && !kling4Fala.cabe ? kling4Fala.reason : 'fallback_plan_unavailable' } // KINEO-K4-NARRACAO-CABE-0111
    }
    // KINEO-DIALOGO-VIRA-FALA-2412 — nenhum dos caminhos abaixo fala: sem o envio falado aceito, o filme para aqui. Envio sem resposta = o motor pode ter recebido (ambíguo).
    if (typeof falaExigida2412 !== 'undefined' && falaExigida2412 && !kling4Trial?.job) return await pararSemFalaAgora2412(kling4Fala && !kling4Fala.cabe ? 'fala_longa' : falaExigida2412.motivo ?? kling4Trial?.reason ?? 'sem_gemini', null, kling4Trial?.reason === 'provider_submit_failed')
    // KINEO-ASSINANTE-SEM-H3-0712 [ASSINANTE-SEM-H3-TERCEIRO-DEGRAU-0712] — assinante 15 s com fala AINDA > 15,5 s:
    // 1º degrau: Gemini Omni Flash Multi-Bloco (2 blocos <= 15 s) → 2º degrau: Kling 4 (16..30 s) → 3º degrau: SEM FILME + ESTORNO (NUNCA H3!).
    let despachoFalaLongaAssinante0712: DespachoOmniMultiBlocoResultado0612 | null = null
    let geminiTentadoAssinante0712 = envio0212.fase === 'gemini' || envio0212.fase === 'kling4'
    let kling4TentadoAssinante0712 = envio0212.fase === 'kling4'
    let falhaParcialOmniAssinante0712 = false
    const motivoAntesBloqueio0712 = kling4Trial && !kling4Trial.job ? kling4Trial.reason ?? null : null
    const ehStandardAssinante0712 = !wantsKling && !wantsVeo && !wantsSora && costQuality === 'cinematic_ai'
    const planoFalaLonga0712 = porta0212 && kling4Trial && !kling4Trial.job
      ? planoFalaLongaAssinante0712({
          casaExata: casaExata0212,
          porta: porta0212,
          fala: kling4Fala,
          aspecto: aspectRequested,
          ehStandard: ehStandardAssinante0712,
          estrelaAtiva,
          modoVoz: vozPedida2511(body),
        })
      : { ativo: false as const, motivo: 'nao_aplicavel' }
    if (planoFalaLonga0712.ativo) {
      if (planoFalaLonga0712.tentarOmniMultiBloco) {
        geminiTentadoAssinante0712 = true
        const papel0712 = (kling4Timing as { papelVisual2411?: (plano: string) => string }).papelVisual2411
        despachoFalaLongaAssinante0712 = await despacharOmniMultiBloco0612({
          manualShots,
          confirmsSequence: plannerShots ? plannerShots.confirmsSequence : undefined,
          openingStillOnly: typeof singleOpening !== 'undefined' && singleOpening,
          ...(privatePair && { privatePair }),
          modo: 'public',
          casaExata: casaExata0212,
          guias0812: guiasOmniMultiBloco1112, // KINEO-LONGO-JA-1112 G7 — este despacho não passava o campo
          revisarBlocos1112, // KINEO-JUIZ-MULTIBLOCO-1112
          ehStandard: ehStandardAssinante0712,
          estrelaAtiva,
          segundosAlvo: planoFalaLonga0712.segundosNecessarios,
          aspecto: aspectRequested,
          cenas: scenes.map((s, i) => ({ prompt: kling4Prompts[i] ?? classicScenePrompts[i], voiceover: s.voiceover ?? '', seconds: s.clipSeconds, stillUrl: kling4ApprovedStills[i] ?? null })),
          narracaoCompleta: verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' '),
          estiloVisual: styleAnchor.lookPhrase + styleAnchor.suffix,
          referencias: extrairReferenciasMultiBloco0612({
            characterReferences: qualitySnapshot?.characterReferences,
            folhasReprovadas: folhasReprovadas2411,
            limparNome: (n) => {
              const p = papel0712 ? papel0712(n) : n
              return typeof semFamosoNoTextoDoMotor2511 === 'function' ? semFamosoNoTextoDoMotor2511(p, { contexto: p }) : p
            },
          }),
          submit: (entrada, model) => submitGeminiTrialVideo(entrada as unknown as EntradaGeminiSimples, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { ctxDespacho().totalPosts++ } }, model),
        })
        if (despachoFalaLongaAssinante0712?.ok) {
          kling4Trial = null // entregue em Gemini Omni Multi-Bloco
        } else if (despachoFalaLongaAssinante0712 && despachoFalaLongaAssinante0712.idsAceitos.length > 0) {
          falhaParcialOmniAssinante0712 = true // falha parcial: estorna 100%, nunca mistura Omni + Kling 4 ou H3
          kling4Trial = null
        }
      }
      if (!despachoFalaLongaAssinante0712?.ok && !falhaParcialOmniAssinante0712 && planoFalaLonga0712.tentarKling4Reserva) {
        kling4TentadoAssinante0712 = true
        const clipAntes0712 = kling4Timing.clipSeconds
        kling4Timing.clipSeconds = planoFalaLonga0712.segundosNecessarios
        const tentativaK4_0712 = await orchestrateKling4Trial({
          reserve: () => reservaDaPorta0212(),
          submit: async () => {
            await aplicarSujeitoNoKling4()
            if (!(await reservarKling4DaPorta0212(cinematicAdmin, { userId: user.id, generationId, origem: 'nascimento' })).ok) {
              teto0212.estourou = true
              throw new Kling4TrialRefusedError(0)
            }
            Object.assign(envio0212, { fase: 'kling4', postsAntes: kling4Posts })
            const envioK4_0712 = kling4PorSecao({ prompts: kling4Prompts, approvedStills: kling4ApprovedStills, timing: kling4Timing })
            return submitKling4TrialVideo(envioK4_0712, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { kling4Posts++; ctxDespacho().totalPosts++ } })
          },
        })
        if (tentativaK4_0712.job) {
          kling4Trial = tentativaK4_0712
        } else {
          kling4Timing.clipSeconds = clipAntes0712
        }
      }
    }
    // No job means no third provider and no fictitious cost event.
    if (porta0212 && !kling4Trial?.job) kling4Trial = null
    const papelMultiBloco0612 = (kling4Timing as { papelVisual2411?: (plano: string) => string }).papelVisual2411 // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612
    const despachoMultiBloco0612: DespachoOmniMultiBlocoResultado0612 | null = despachoFalaLongaAssinante0712?.ok
      ? despachoFalaLongaAssinante0712
      : (despachoFalaLongaAssinante0712 && !despachoFalaLongaAssinante0712.ok && despachoFalaLongaAssinante0712.idsAceitos.length > 0)
        ? despachoFalaLongaAssinante0712
        : !kling4Trial?.job && viaMultiBloco0612.ativa
      ? await despacharOmniMultiBloco0612({
          manualShots,
          confirmsSequence: plannerShots ? plannerShots.confirmsSequence : undefined,
          openingStillOnly: typeof singleOpening !== 'undefined' && singleOpening,
          ...(privatePair && { privatePair }),
          modo: viaMultiBloco0612.modoDespacho,
          casaExata: casaExata0212,
          ...(hd1080_2412 && { hd1080: true }), // KINEO-HD1080-2412
          guias0812: guiasOmniMultiBloco1112, // KINEO-MOTORES-GUIAS-0812 · KINEO-LONGO-JA-1112 G7 (era casaExata0212)
          palavrasPorSegundo: narrationRate.wordsPerSecond, // KINEO-FALA-X-IMAGEM-BLOCOS-0912 — a régua do filme (reguaDoMultiBloco0912); a chave 'internal' só liga na casa
          revisarBlocos1112, // KINEO-JUIZ-MULTIBLOCO-1112
          ehStandard: ehStandardMultiBloco0612,
          estrelaAtiva,
          segundosAlvo: duration,
          aspecto: aspectRequested,
          cenas: scenes.map((s, i) => ({ prompt: kling4Prompts[i] ?? classicScenePrompts[i], voiceover: s.voiceover ?? '', seconds: s.clipSeconds, stillUrl: kling4ApprovedStills[i] ?? null })),
          narracaoCompleta: verbatim && parsedScript.narration ? parsedScript.narration : scenes.map((s) => s.voiceover).filter(Boolean).join(' '),
          estiloVisual: styleAnchor.lookPhrase + styleAnchor.suffix,
          cartoon: longCartoon,
          referencias: portaCartoon0612?.ativa && desenhoInfantil.ativo && portaCartoon0612.usarFolhaPronta && portaCartoon0612.urlFolhaPronta
            ? referenciasCartoonParaBlocos0612({
                protagonistaUrl: portaCartoon0612.urlFolhaPronta,
                protagonistaNome: desenhoInfantil.personagem.name,
                protagonistaDescricao: desenhoInfantil.personagem.sheet,
                protagonistaTipo: CARTOON_TIPO_POR_ID_0612[desenhoInfantil.personagem.id],
                secundario: (() => {
                  const extras = extrairReferenciasMultiBloco0612({
                    characterReferences: qualitySnapshot?.characterReferences?.filter((r) => r.nome.toLowerCase() !== desenhoInfantil.personagem.name.toLowerCase()),
                    folhasReprovadas: folhasReprovadas2411,
                  })
                  return extras[0] ? { url: extras[0].url, nome: extras[0].descricao ?? 'Friend', descricao: extras[0].descricao, tipo: extras[0].tipo } : null
                })(),
              })
            : combinarReferenciasEpisodio2_0612(
                herancaPersonagem0612,
                extrairReferenciasMultiBloco0612({
                  characterReferences: qualitySnapshot?.characterReferences,
                  folhasReprovadas: folhasReprovadas2411,
                  limparNome: (n) => {
                    const p = papelMultiBloco0612 ? papelMultiBloco0612(n) : n
                    return typeof semFamosoNoTextoDoMotor2511 === 'function' ? semFamosoNoTextoDoMotor2511(p, { contexto: p }) : p
                  },
                }),
              ),
          submit: (entrada, model) => submitGeminiTrialVideo(entrada as unknown as EntradaGeminiSimples, { apiKey: process.env.FAL_KEY ?? '', onPost: () => { ctxDespacho().totalPosts++ } }, model),
        })
      : null // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 · KINEO-OMNI-PAGANTE-35S-0612
    const desfechoMultiBloco0612 = resolverDesfechoDespachoMultiBloco0612({ via: viaMultiBloco0612, despacho: despachoMultiBloco0612 }) // KINEO-OMNI-PAGANTE-35S-0612
    const bloqueioH3Assinante0712 = decidirBloqueioH3Assinante0712({ // KINEO-ASSINANTE-SEM-H3-0712 — 3º degrau SEM H3 (15 a 30 s pagante): se Gemini e Kling 4 falharem, estorna 100% e nunca chama submitAllScenes
      casaExata: casaExata0212,
      porta: porta0212,
      paganteAtivo: paganteAtivoMultiBloco0612,
      duracao: duration,
      ehStandard: ehStandardMultiBloco0612,
      estrelaAtiva,
      temJobKling4OuGemini: Boolean(kling4Trial?.job),
      temOmniMultiBlocoAceito: Boolean(despachoMultiBloco0612?.ok),
      falhaParcialOmni: falhaParcialOmniAssinante0712 || (despachoMultiBloco0612 !== null && !despachoMultiBloco0612.ok && despachoMultiBloco0612.idsAceitos.length > 0),
      geminiTentado: geminiTentadoAssinante0712 || despachoMultiBloco0612 !== null,
      kling4Tentado: kling4TentadoAssinante0712,
      tetoKling4Estourou: teto0212.estourou,
      falaSegundos: kling4Fala?.seconds ?? null,
      motivoAnterior: motivoAntesBloqueio0712,
    })
    if (bloqueioH3Assinante0712.bloquearH3) {
      const pRecusa0712 = writeServerEvent({
        name: ASSINANTE_SEM_H3_0712_EVENTO,
        userId: user.id,
        path: '/api/generate-video-cinematic',
        sessionId: generationId,
        metadata: { generation_id: generationId, ...bloqueioH3Assinante0712.evento },
      }).catch(() => false)
      try { waitUntilDaRequisicao()?.(pRecusa0712) } catch { /* sem contexto: gravação já está em voo */ }
    }
    const submittedScenes = kling4Trial?.job
      ? { ids: [kling4Trial.job.requestId], models: [kling4Trial.job.model] }
      : despachoMultiBloco0612?.ok
        ? { ids: despachoMultiBloco0612.ids, models: despachoMultiBloco0612.models }
        : ehStandardMultiBloco0612 || usedModel === SEEDANCE_MODEL || retiredVideoModel(usedModel)
          ? { ids: [], models: [] } // existing zero-accepted branch confirms the refund
          : await submitAllScenes(usedModel)
    if (desfechoMultiBloco0612.desfechoEvento !== null) { // KINEO-OMNI-PAGANTE-35S-0612 — medição por filme (conta 8, duração, blocos aceitos, custo previsto, caiu_no_h3)
      const pMedicao0612 = writeServerEvent({
        name: OMNI_PAGANTE_35S_EVENTO,
        userId: user.id,
        path: '/api/generate-video-cinematic',
        sessionId: generationId,
        metadata: montarEventoOmniPagante35s0612({
          userId: user.id,
          generationId,
          duracao: duration,
          aspecto: aspectRequested,
          plano: planVal,
          via: viaMultiBloco0612.via,
          desfecho: desfechoMultiBloco0612.desfechoEvento,
          caiuNoH3: desfechoMultiBloco0612.caiuNoH3,
          blocosAceitos: desfechoMultiBloco0612.blocosAceitos,
          blocosTotal: desfechoMultiBloco0612.blocosTotal,
          custoPrevistoUsd: desfechoMultiBloco0612.custoPrevistoUsd,
          motivo: 'motivo' in desfechoMultiBloco0612 ? desfechoMultiBloco0612.motivo : null,
          fallbacksSemRef: 'fallbacksSemRef' in desfechoMultiBloco0612 ? desfechoMultiBloco0612.fallbacksSemRef : undefined,
        }),
      }).catch(() => false)
      try { waitUntilDaRequisicao()?.(pMedicao0612) } catch { /* sem contexto: gravação já está em voo */ }
    } else if (!kling4Trial?.job && OMNI_MULTIBLOCO_PAGANTE_35S_0612 !== 'off' && paganteAtivoMultiBloco0612 && ehStandardMultiBloco0612 && duration >= OMNI_PAGANTE_35S_MIN_SEGUNDOS && duration <= OMNI_PAGANTE_35S_MAX_SEGUNDOS) {
      const pForaTrava0612 = writeServerEvent({
        name: OMNI_PAGANTE_35S_EVENTO,
        userId: user.id,
        path: '/api/generate-video-cinematic',
        sessionId: generationId,
        metadata: montarEventoOmniPagante35s0612({
          userId: user.id,
          generationId,
          duracao: duration,
          aspecto: aspectRequested,
          plano: planVal,
          via: null,
          desfecho: 'falha_sem_h3',
          caiuNoH3: false,
          blocosAceitos: 0,
          blocosTotal: 0,
          custoPrevistoUsd: 0,
          motivo: viaMultiBloco0612.motivoBloqueioPagante,
        }),
      }).catch(() => false)
      try { waitUntilDaRequisicao()?.(pForaTrava0612) } catch { /* sem contexto: gravação já está em voo */ }
    }
    if (despachoMultiBloco0612?.ok) {
      providerSubmissionMayExist = true
      const c = ctxDespacho()
      c.engine = despachoMultiBloco0612.models[0]
      c.planned = despachoMultiBloco0612.ids.length
      c.outcomes = despachoMultiBloco0612.models.map((m, idx) => acceptedScene(idx, m))
      c.attempts = despachoMultiBloco0612.models.map((m) => [{ model: m, status: 200, ambiguous: false, accepted: true }])
    } else if (despachoMultiBloco0612 && !despachoMultiBloco0612.ok && despachoMultiBloco0612.idsAceitos.length > 0) {
      providerSubmissionMayExist = true
    }
    if (kling4Trial?.job) {
      providerSubmissionMayExist = true
      const c = ctxDespacho()
      c.engine = kling4Trial.job.model
      c.planned = 1
      c.outcomes = [acceptedScene(0, kling4Trial.job.model)]
      try { // KINEO-PISTA-COM-FALA-1211 — o multi_prompt EXATO que foi à fal (o mesmo montador do POST), plano a plano; a pista é a da cena de mesmo índice
        const e = kling4EnvioDoFilme()
        const tiros = buildKling4TrialInput(e.prompts, e.approvedStills, e.timing).input.multi_prompt as { prompt?: unknown }[]
        tiros.forEach((t, i) => anotarCena(c.planoDasCenas, { i, engine: kling4Trial.job?.model ?? null, hint: scenes[i]?.description ?? null, prompt: t?.prompt }))
      } catch { /* telemetria nunca derruba o filme */ }
      c.attempts = [[{ model: kling4Trial.job.model, status: 200, ambiguous: false, accepted: true }]]
      c.submittedPrompts = [classicScenePrompts.map(semEixoDoFilmeGratis).join(' ').slice(0, 240)] // KINEO-REPETICAO-FREE15-1011 — o juiz lê sem o plano do grátis (sem plano = o texto de antes)
    } else if (kling4Posts && ctxDespacho().attempts[0]) {
      // The abandoned Kling attempt is still a real POST; do not erase it from dispatch accounting.
      ctxDespacho().attempts[0].unshift({ model: buildKling4TrialInput(kling4Prompts, kling4ApprovedStills, kling4Timing).model,
        status: null, ambiguous: true, accepted: false })
      ctxDespacho().outcomes[0].attempt_count++
    }
    // A measured overrun with zero submissions is an editing decision. Wait for
    // every eligible longer-speech route first. Never intercept a partial job.
    if (duration === 15 && activeBirthClaim?.debitConfirmed === true && cost > 0 && ehStandardMultiBloco0612 && kling4Fala?.reason === 'narration_over_kling4_15s' &&
        !kling4Fala.cabe && typeof kling4Fala.seconds === 'number' && kling4Fala.seconds > kling4Fala.maxSeconds &&
        !kling4Trial?.job && !despachoMultiBloco0612 && !despachoFalaLongaAssinante0712 &&
        !submittedScenes.ids.length && kling4Posts === 0 && ctxDespacho().totalPosts === 0 && !ctxDespacho().balanceExhausted) {
      const released = await releaseBirthClaim('narration_over_short_clip')
      const c = ctxDespacho()
      c.claimAction = released ? 'released' : 'release_failed'
      c.refundConfirmed = released
      return NextResponse.json({
        generationId, qualityCheckFailed: true, reason: 'narration_over_short_clip', retryable: false,
        narrationSeconds: kling4Fala.seconds,
        suggestedWords: c.shortVoice?.suggestedWords,
        refunded: released, refundConfirmed: released, claimReleased: released, scenePosts: 0,
        error: released
          ? 'The narration went over 15 seconds. Keep one action and a short ending. Your credits were returned.'
          : 'We could not confirm your credit balance. Please wait before starting another video.',
      }, { status: released ? 422 : 503 })
    }
    // Use the very same section boundaries as the submitted multi-prompt. A
    // single narrated scene can have become two shots by this point.
    const sections1412 = (() => {
      if (!kling4Trial?.job) return null
      try { return kling4EnvioDoFilme() } catch { return null } // logging cannot fail a paid submission
    })()
    const speech1412 = sections1412?.timing.voiceovers ?? scenes.map(s => s.voiceover ?? '')
    const envioFinal1311 = kling4Trial?.job && vereditoAntes1311?.status === 'JUDGED' && lidoPeloJuiz1311 ? planoDoEnvio({ kling4Candidato: true, kling4Input: () => { if (!sections1412) return null; const e = sections1412; return entradaDoJuiz2411(e.timing, buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)) /* KINEO-REFERENCIA-UNICA-2411: o juiz lê sem a frase */ }, falas: speech1412, inputs: classicSceneInputs }) : null // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3) — o que FOI à fal, montado como a 2ª leitura monta
    const reaproveitaJuiz1311 = !!envioFinal1311 && juizLeuOMesmoTexto(lidoPeloJuiz1311, envioFinal1311.cenas) // KINEO-FICHA-ANTES-DO-RENDER-1311 (C3) — só vale o veredito do MESMO texto e das MESMAS falas que foram à fal; qualquer diferença = a 2ª leitura de sempre
    if (reaproveitaJuiz1311 && vereditoAntes1311) { const pJuiz1311 = writeServerEvent({ name: JUIZ_PLANO_EVENT, userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, dry_run: body.dry_run === true, ...vereditoAntes1311, rodada: 'antes_reaproveitado' } }).catch(() => false); try { waitUntilDaRequisicao()?.(pJuiz1311) } catch { /* sem contexto: a gravação já está correndo (M4) */ } } else // KINEO-FICHA-ANTES-DO-RENDER-1311 (C1)
    iniciarJuizDoPlano({ ...planoDoEnvio({ kling4Candidato: kling4TrialCandidate, kling4Input: () => (kling4Trial?.job ? (() => { if (!sections1412) return null; const e = sections1412; return entradaDoJuiz2411(e.timing, buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)) /* KINEO-REFERENCIA-UNICA-2411: o juiz lê sem a frase */ })() /* KINEO-K4-PLANO-POR-SECAO-1111 */ : null), falas: speech1412, inputs: classicSceneInputs }), engine: kling4Trial?.job ? 'kling4' : wantsKling ? 'kling' : wantsVeo ? 'veo' : wantsSora ? 'sora' : 'seedance', pedido: prompt, verbatim, seconds: duration, conferirCenaA2: true }, { aoDecidir: registrarJuizPlano }) // KINEO-JUIZ-PLANO-0111 — DEPOIS do 1º POST, nunca antes: Kling 4 grátis = multi_prompt de buildKling4TrialInput (compactado e cortado em 512); fallback/clássico = o prompt de cada input enviado (cena sem input não foi à fal e fica fora); corre em paralelo, sem esperar
    const falRequestIds = submittedScenes.ids
    const usedModels = submittedScenes.models
    let validIds = falRequestIds.filter((id): id is string => id !== null)

    // ═══ KINEO-SALDO-PARCIAL-2026-09-21 — recusa por SALDO da fal em QUALQUER cena aborta o filme ═══
    //
    // Caso do fundador (21/09, 00:28 e 01:07 UTC, Seedance 60 s): a fal aceitou 4/8 e depois 3/8 cenas e recusou o
    // resto com "403 User is locked. Reason: Exhausted balance". O ramo de ZERO aceitas (abaixo) estorna e avisa;
    // este caso PARCIAL seguia em frente: publicava o pedido, cobrava 25 cr, a tela esperava "8/8" para sempre,
    // o resgate girava em too_few a cada 5 min, e o estorno só viria pela varredura de 100 min. Pior: as cenas
    // "aceitas" rodaram com a conta travada e também morreram (403 no resultado) — filme impossível desde o início.
    // Saldo esgotado é pane de SUPRIMENTO, não do prompt: a próxima cena também falha. Regra: qualquer 403 de saldo
    // → estorno imediato + alarme ao fundador + mensagem calma. As cenas já submetidas ficam para a fal (custo
    // pequeno) — a pessoa não paga por filme que não vai nascer.
    if (ctxDespacho().balanceExhausted && validIds.length > 0) {
      const released = await releaseBirthClaim('provider_balance_rejected_partial')
      {
        const c = ctxDespacho()
        c.claimAction = released ? 'released' : 'release_failed'
        c.refundConfirmed = released
      }
      console.error(`[cinematic] FAL BALANCE EXHAUSTED mid-dispatch: ${validIds.length}/${scenes.length} accepted — aborting user=${user.id.slice(0, 8)} gen=${generationId} refunded=${released}`)
      // KINEO-FAL-SALDO-ALERTA-2026-09-28 — alarme ao fundador sai do finalizador único, com accepted/planned do resumo.
      if (!released) {
        return NextResponse.json(
          { error: 'Our video provider ran out of capacity mid-way and your automatic refund is still being confirmed. Please retry this same generation in a few minutes.' },
          { status: 503 },
        )
      }
      return NextResponse.json(
        {
          queued: true,
          error: "We're experiencing high demand right now. Nothing was kept from this attempt and your credits were refunded automatically — please try again in a few minutes.",
        },
        { status: 503 },
      )
    }

    // Do not silently downgrade Kling to Seedance after the signed cost/engine
    // claim is born. A rejected premium submit is retriable and never charged.

    // Um único clipe aceito já é renderizável: o compose o recicla até cobrir
    // toda a duração. Nunca descarte/refunde jobs pagos só por cobertura <50%.
    if (!hasRenderableClassicScene(falRequestIds)) {
      // ═══ sprint-retencao #20 (04/09/2026) — PLANO VAZIO NAO E CULPA DA FAL ══
      //
      // `scenes.length === 0` significa que NAO HAVIA UMA UNICA CENA PARA
      // ENVIAR: o laco de submissao nao roda, nenhum POST sai, e o desfecho
      // cai neste mesmo `if` por um caminho completamente diferente do da
      // fal ter recusado. Ate hoje os dois saiam pela mesma porta e a pessoa
      // lia "our video provider did not accept the job" — uma frase sobre um
      // fornecedor que NUNCA foi chamado (`attempted: 0`, `total_posts: 0`).
      //
      // Medido em 21 dias (contas externas): 34 despachos vazios de 25
      // PESSOAS, e NOVE delas nunca viram um filme da Kineo na vida.
      //
      // A razao de release separada tambem tira estes casos do contador de
      // resfriamento la em cima (`/^provider_.*_refunded$/`): aquele guarda
      // existe para impedir que prompt propositalmente ruim vire trabalho
      // PAGO de graca na fal — e com zero POST nao houve trabalho nenhum
      // para farmar. Caso vivo de hoje (pessoa ffd78315, 20:27→20:42 UTC):
      // 4 falhas de plano vazio a levaram ao 429 de 15 minutos, e ela so
      // escapou porque mudou o texto por conta propria.
      const planoVazio = scenes.length === 0
      const released = await releaseBirthClaim(
        ctxDespacho().balanceExhausted
          ? 'provider_balance_rejected'
          : planoVazio
            ? 'empty_plan_rejected'
            : 'provider_rejected',
      )
      // KINEO-353A — o desfecho vai para o banco ANTES de responder, e vai
      // awaitado. Se a lambda morrer logo depois, a linha ja existe.
      {
        const c = ctxDespacho()
        c.claimAction = released ? 'released' : 'release_failed'
        c.refundConfirmed = released
      }
      if (!released) {
        return NextResponse.json(
          { error: 'No AI scenes started and your automatic refund is still being confirmed. Please retry this same generation.' },
          { status: 503 },
        )
      }
      { const estacionado = await estacionarSePossivel(); if (estacionado) return estacionado } // KINEO-FILA-QUEDA-FAL-2810 — zero aceitas por saldo/capacidade: estaciona (plano vazio e outras classes seguem o caminho de sempre)
      // KINEO-FAL-ALARM-2026-07-06 — if the failure was an exhausted fal balance,
      // don't show a dead error: return a soft "queued" message so the user waits
      // calmly instead of thinking the product broke. The deterministic upfront
      // debit has already been refunded above. KINEO-FAL-SALDO-ALERTA-2026-09-28 —
      // the founder is alerted once, by finalizarDespacho.
      if (ctxDespacho().balanceExhausted) {
        return NextResponse.json(
          {
            queued: true,
            error: "We're experiencing high demand right now. Nothing started and your credits were refunded automatically.",
          },
          { status: 503 },
        )
      }
      // ═══ KINEO-ZERO-POSTS-2026-08-28 — o ramo que quebrou o Joscha ═══════
      //
      // 19joschaschuetz96 falhou SEIS vezes em 25-26/08: claim com
      // fal_models:[], total_posts=0 — NENHUM POST saiu para o fornecedor —
      // e a resposta era o genérico "Please try again" logo abaixo. Ele
      // obedeceu: tentou de novo, e de novo, 6 vezes, achando que a culpa
      // era dele. Zero POSTs significa que o pedido NUNCA CHEGOU no
      // fornecedor: é pane do NOSSO lado do balcão (chave, rede da lambda,
      // client da fal quebrando antes do HTTP) e "tente de novo" é conselho
      // cruel — vai falhar igual. O tratamento certo é o mesmo do saldo
      // esgotado: alarme para o fundador + mensagem que acalma e diz a
      // verdade (nada começou, crédito devolvido, nós fomos avisados).
      if (ctxDespacho().totalPosts === 0) {
        // O ramo do Joscha continua igual quando HAVIA plano: cenas existiam,
        // o POST e que nao saiu. Ai "tente de novo em alguns minutos" e o
        // conselho certo, porque a proxima tentativa pega outra lambda.
        //
        // Com plano VAZIO a frase muda porque o fato e outro. Ela mantem de
        // proposito o fragmento "on our side, not yours": e ele que o
        // classificador de `app/api/cron/send-failure-recovery/route.ts`
        // (DEFEITO_EXPLICITO) usa para reconhecer defeito nosso e mandar o
        // e-mail de resgate. Trocar a copy sem esse pedaco tiraria estas 25
        // pessoas da fila de recuperacao sem ninguem perceber.
        if (planoVazio) {
          // KINEO-ZERO-SCENES-TELEMETRIA-2026-09-04 — o #21 conserta a copy e o
          // motivo do estorno; isto grava O QUE FALTAVA para achar a causa raiz:
          // por que o planner devolve zero cenas em 60s e nao em 35s (caso
          // archiveunknownmedia, 3 falhas, 4a passou so pelo autofit_down).
          // 14 dias: 34 ocorrencias / 25 pessoas / 10 sem nenhum filme.
          try {
            await cinematicAdmin.from('events').insert({
              user_id: user.id,
              name: 'cinematic_zero_scenes_planned',
              path: '/api/generate-video-cinematic',
              metadata: {
                generation_id: generationId,
                engine: usedModel,
                quality: String(claimQuality),
                requested_seconds: requestedDuration,
                effective_seconds: duration,
                clip_count: clipCount,
                verbatim,
                has_markers: parsedScript.hasMarkers === true,
                segments: parsedScript.segments?.length ?? 0,
                narration_chars: (parsedScript.narration ?? '').length,
                refunded: released,
              },
            })
          } catch { /* telemetria nunca derruba a resposta */ }
          // KINEO-FAL-SALDO-ALERTA-2026-09-28 — plano vazio NÃO é saldo: ia como "fal.ai balance EXHAUSTED". Agora o
          // alarme diz o que é (defeito nosso, nada foi enviado), um por janela de 6 h.
          await alertDispatchDefect({ kind: 'EMPTY_PLAN', engine: usedModel, userId: user.id, generationId, context: `user=${user.id.slice(0, 8)} duration=${duration}` })
          return NextResponse.json(
            {
              queued: true,
              error: "We couldn't build a single scene from this text, so nothing was ever sent to our video provider — this is on our side, not yours. Your credits were refunded automatically and the team was alerted. Editing the text, or letting the AI structure it for you, is the change most likely to get this through.",
            },
            { status: 503 },
          )
        }
        // KINEO-FAL-SALDO-ALERTA-2026-09-28 — zero POSTs também não é saldo: alarme de defeito com assunto verdadeiro.
        await alertDispatchDefect({ kind: 'ZERO_POSTS', engine: usedModel, userId: user.id, generationId, context: `user=${user.id.slice(0, 8)} planned=${ctxDespacho().planned}` })
        return NextResponse.json(
          {
            queued: true,
            error: 'Our video provider did not accept the job — this is on our side, not yours. Nothing started, your credits were refunded automatically, and the team was alerted. Please try again in a few minutes.',
          },
          { status: 503 },
        )
      }
      return NextResponse.json(
        { error: 'Could not submit clips to AI generator. Please try again.' },
        { status: 502 }
      )
    }

    const voiceoverScript = verbatim && parsedScript.narration
      ? parsedScript.narration
      : scenes.map((s) => s.voiceover).filter(Boolean).join(' ')

    console.log(
      `[cinematic] submitted ${validIds.length}/${scenes.length} clips to fal.ai user=${user.id.slice(0, 8)} generationId=${generationId}`
    )

    const response: Record<string, unknown> = {
      mode: 'cinematic_ai',
      freeTrial: false,
      generationId,
      prompt,
      duration,
      // KINEO-DEGRAU-2026-09-03 — idem ao caminho hollywood: efetiva + pedida.
      requested_duration: requestedDuration,
      aspect: aspectRequested, // KINEO-VIGIA-FORMATO-2026-09-11
      autofit_down: degrau?.applied === true,
      scenes: scenes.map((s) => s.description),
      ...(ehStandardAssinante0712 && !faladoPedido2511 && (seedanceShortFilm || despachoMultiBloco0612?.ok)
        ? { standard_timing_v1: true } : {}),
      scene_captions: scenes.map((s) => s.caption),
      voiceover_script: voiceoverScript,
      ...(seedanceShortFilm ? { free15_gate_version: FREE15_GATE_VERSION } : {}), // KINEO-FILME15-PERFEITO-2610 — inside the hashed/signed birth response
      language: narrationLanguage.language, // KINEO-FILME15-FIEL-2610 — pena dourada (26/10): a rota escreveu em pt, o compose recebeu 'en' da interface e narrou com voz inglesa; o idioma resolvido agora viaja no claim
      fal_request_ids: falRequestIds, // null for failed submissions
      fal_model: usedModel, // #401 — which engine ran (client passes it to clip-status)
      // KINEO-CINEMATIC-ANCHOR-2026-07-24 — per-scene models (i2v for anchored
      // scenes, t2v otherwise), so the client polls each clip on its own endpoint.
      // KINEO-CENA-CLASSICA-2026-09-28 — agora SEMPRE (antes só com âncora): é o
      // modelo que o cliente manda na retomada da cena, e o claim já o assina
      // (fal_models ≡ claim.falModels na amarração da resposta).
      fal_models: usedModels,
      // KINEO-CENA-CLASSICA-2026-09-28 — scene_prompts abre o portão de retomada do
      // cliente (2 rodadas, como na família hollywood); scene_fal_inputs é o payload
      // assinado que /api/retry-hollywood-scene reenvia (só o prompt troca, e só
      // suavizado). O compose e o cron de resgate não leem nenhum dos dois: o
      // cliente só manda scene_* ao compose nas qualidades hollywood, e o cron só
      // quando há scene_engines (que o clássico não tem).
      scene_prompts: classicSceneInputs.map((input) => (typeof input?.prompt === 'string' ? input.prompt : '')),
      scene_fal_inputs: classicSceneInputs,
      ...(pilotRepairs ? { pilot_scene_repairs: pilotRepairs } : {}),
      // KINEO-KLING25-PLANOS-5S-2026-09-28 — segundos pedidos à fal por cena (5|10), SÓ quando o plano os definiu (Kling 2.5).
      // No claim assinado: o compose monta cada clipe dentro do próprio comprimento (plano de 5 s nunca ocupa 10 s de tela).
      // Ausente (Seedance/Veo/Sora e claims de antes deste deploy) = montagem de hoje.
      // Revisão adversarial (28/09): e onde a fala de CADA cena começa em voiceover_script (também assinado) — o compose
      // corta cada plano no instante da 1ª palavra da própria cena, não numa fatia de tempo cega à cena.
      ...(scenes.some((s) => typeof s.clipSeconds === 'number') ? { clip_seconds: scenes.map((s) => s.clipSeconds ?? null), clip_word_starts: kling25SceneWordStarts(voiceoverScript, scenes.map((s) => s.voiceover)) } : {}),
      quality: claimQuality,
      verbatim,
      speed: (kling4Trial?.job && ritmoFatia16s0612.speed !== null) ? ritmoFatia16s0612.speed : velocidadeAssinadaNoClaim({ fixada: velocidadeFixada1911, foiAoKling4: Boolean(kling4Trial?.job), speed: parsedScript.speed }), // KINEO-RESERVA-GRATIS-1911 (a) · KINEO-FATIA-16S-SEM-H3-0612 — 1,08x só quando a voz de 15,6..16,5 s coube no Omni/Kling 4
      // Contrato de Cena no caminho classico (Veo, Kling 2.5, Seedance,
      // Kineo 1). Mesmos campos do caminho hollywood, para o placar medir a
      // cobertura REAL do gate sem precisar adivinhar por qual estrada o
      // render passou.
      contrato_cena: contratoRelatoClassico,
      visual_mode: formatoVisual.modo,
      contrato_modo: classicVisualMode, contrato_palavra_inteira: true, // KINEO-CONTRATO-CLASSICOS-1410 — a régua que o gate clássico aplicou (pode diferir do visual_mode: look desenhado vira character_story)
    }
    if (despachoMultiBloco0612?.ok) { // KINEO-OMNI-MULTIBLOCO-DESPACHO-0612 — assina os N blocos Omni (clip_seconds + clip_word_starts + inputs + legendas)
      response.scenes = despachoMultiBloco0612.descricoes
      response.scene_captions = despachoMultiBloco0612.legendas
      response.fal_model = despachoMultiBloco0612.models[0]
      response.fal_models = despachoMultiBloco0612.models
      response.scene_prompts = despachoMultiBloco0612.prompts
      response.scene_fal_inputs = despachoMultiBloco0612.inputs
      response.clip_seconds = despachoMultiBloco0612.clipSeconds
      response.clip_word_starts = kling25SceneWordStarts(voiceoverScript, despachoMultiBloco0612.narracoes)
      response.omni_multibloco_0612 = { versao: despachoMultiBloco0612.versao, ...(despachoMultiBloco0612.shotAudit ? { acao_final: despachoMultiBloco0612.shotAudit } : {}), ...untimedAuditSummary(despachoMultiBloco0612.untimedSceneChecks), blocos_qtd: despachoMultiBloco0612.blocosQtd, blocos_segundos: despachoMultiBloco0612.clipSeconds, custo_est_usd: despachoMultiBloco0612.custoEstUsd, ...(despachoMultiBloco0612.resolucao ? { resolucao: despachoMultiBloco0612.resolucao } : {}) /* KINEO-HD1080-2412 — a que foi à fal */, fallbacks_sem_ref: despachoMultiBloco0612.fallbacksSemRef, still_como_referencia_1112: despachoMultiBloco0612.stillComoReferencia1112 ?? 0 /* KINEO-PROTAGONISTA-POR-STILL-1112 */, escrita_em_objeto_1112: despachoMultiBloco0612.escritaEmObjeto1112 ?? null /* KINEO-ESCRITA-EM-OBJETO-1112: planos com objeto, textos tirados, pedidos legíveis, pedido longo */, ...(despachoMultiBloco0612.falaXImagem0912 ? { fala_x_imagem_0912: despachoMultiBloco0612.falaXImagem0912 } : {}) /* KINEO-FALA-X-IMAGEM-BLOCOS-0912 */, motor: 'omni', via: viaMultiBloco0612.via ?? (despachoFalaLongaAssinante0712?.ok ? 'assinante_15s_fala_longa_0712' : null) }
    }
    // [TRAVA 8.2 — "vai conserta" do fundador, 29/09] KINEO-VOZ-15S-MESMA-DA-MONTAGEM-2026-09-29 — só no filme de 15 s do
    // Seedance 1.5: vão assinados no claim o `vertical` e o fator de velocidade da voz que o portão mediu (voz, velocidade e
    // persona ficam de rastro); o /api/compose os põe no corpo antes de escolher a voz, em vez do `vertical` do navegador (que
    // o resgate do cron nem manda). Todo outro filme: resposta intacta.
    if (seedanceShortFilm && vozCurta) response.narration_voice = campoDaVozAssinada(vozCurta)
    if (generoPedido0112) response.narration_gender = generoPedido0112 // KINEO-FILTROS-2-3-0112 (c) — assinado: o compose (aba, retomada e cron) fala a voz do gênero pedido
    if (desenhoInfantil.ativo) response.kids_cartoon = kidsClaimField({ character: desenhoInfantil.personagem.id, captions: (body as { kids_captions?: unknown }).kids_captions !== false }) // KINEO-DESENHO-SOM-2110 — assinado: a montagem (e o resgate do cron) sabe que é desenho e se a legenda vai
    if (desenhoInfantil.ativo && !response.narration_voice) { const vozInfantil = vozQueOComposeEscolhe({ narration: parsedScript.narration || prompt, vertical: KIDS_NARRATION_VERTICAL, tier: 'cinematic', language: narrationLanguage.language }); response.narration_voice = { vertical: KIDS_NARRATION_VERTICAL, speed_factor: 1, voice: vozInfantil.voice, speed: vozInfantil.defaultSpeed, persona_id: vozInfantil.id } } // KINEO-DESENHO-SOM-2110 — o 35 s também leva a voz assinada (fator 1: a velocidade do roteiro não muda)
    // [TRAVA 8.2 — vai do fundador 29/09 'vai pra todas as 4'] KINEO-DURACOES-CURTAS-2026-09-29 — o filme de 15 s do Kling 2.5 e do Veo 3.1 fala a MESMA voz
    // [KINEO-DURACOES-CURTAS-2026-09-29] do 15 s (lib/vozDoFilmeCurto — o portão acima mediu nela): vai assinada no claim do mesmo jeito, e o /api/compose a usa.
    if (vozCurta && (wantsKling || wantsVeo)) response.narration_voice = campoDaVozAssinada(vozCurta) // KINEO-DURACOES-CURTAS-2026-09-29
    if (kling4Trial && !rastro1911 && kling4TrialCandidate && verbatim) response.plano_da_fala = { versao: KLING4_PLANO_DA_FALA_VERSAO, caminho: 'hoje', motivo: !kling4Trial.job && kling4Trial.reason ? `reserva_${kling4Trial.reason}` : parsedScript.segments.length === 0 ? 'sem_marcadores' : 'secoes_menos_que_cenas', so_no_claim: true } // KINEO-QUEM-APARECE-2511 (registro): o caminho sem seções também vai ao claim
    if (chamadaQuemAparece2511) response.quem_aparece = relatoQuemAparece(chamadaQuemAparece2511, elencoDoAjuste, mudou2511.map((i) => i + 1), semImagemChave2511, pisoQuemAparece2511) // KINEO-QUEM-APARECE-2511 — só a casa; só número
    if (kling4Trial) {
      const promptsDaReserva = papelVisual2411 ? classicScenePrompts.map(visualParaImagemOuReserva) : classicScenePrompts
      response.kling4_trial = {
        version: 'kling4_trial_2810', engine_used: kling4Trial.engineUsed,
        ...(porta0212 ? { porta_0212: porta0212, porta_0212_versao: FILME_15S_SEM_H3_0212_VERSAO } : {}), // KINEO-FILME-15S-SEM-H3-0212 — não é o 1º filme grátis (o refazer de cena grátis não vale) nem linha do razão
        ...(fatia16s0612 ? { fatia_16s_0612: { versao: fatia16s0612.versao, aspecto: fatia16s0612.aspecto, motivo_antes_h3: fatia16s0612.motivo_antes_h3 } } : {}), // KINEO-FATIA-16S-SEM-H3-0612
        cost_usd: kling4Trial.costUsd, country: paisDoRequest(req.headers),
        sujeito_obrigatorio: kling4Sujeito.r?.relato ?? null, // KINEO-K4-SUJEITO-0111 — o sujeito central exigido, se já estava em cena e se a checagem corrigiu (cena, imagem-chave retirada)
        ...(kling4Trial.reason ? { reason: kling4Trial.reason } : {}), ...(kling4Fala ? { narration_fit: kling4Fala } : {}), // KINEO-K4-NARRACAO-CABE-0111 — rastro: fala medida × teto do clipe de 15 s
        ...(kling4Trial.job ? {
          original_request_id: kling4Trial.job.requestId, submitted_at: kling4Trial.job.submittedAt,
          fallback_scenes: promptsDaReserva.map((prompt, i) => ({ prompt, duration: scenes[i].clipSeconds ?? 6 })),
          fallback_response: {
            scenes: response.scenes, scene_captions: response.scene_captions,
            scene_prompts: promptsDaReserva, clip_seconds: response.clip_seconds,
            clip_word_starts: response.clip_word_starts,
          },
        } : {}),
      }
      if (kling4Trial.job?.model === KLING4_REFERENCE_MODEL) {
        const e = kling4EnvioDoFilme()
        const wire = buildKling4TrialInput(e.prompts, e.approvedStills, e.timing)
        const shots = wire.input.multi_prompt as { duration: number }[]
        response.k4_reference_plan = { story: [pedidoDoCliente, prompt].filter(Boolean).join('\n'), quality: qualitySnapshot,
          shots: e.prompts.map((p, i) => ({ prompt: p, duration: shots[i].duration })) }
      }
      if (kling4Trial.job && (kling4Trial.job.model === GEMINI_OMNI_REF_MODEL || (typeof ehModeloGeminiDoGratis === 'function' && ehModeloGeminiDoGratis(kling4Trial.job.model))) /* KINEO-TRIAL-OMNI-0212: + i2v e t2v */ && gemini2511.entrada && gemini2511.kling4) Object.assign(response.kling4_trial as Record<string, unknown>, { motor_do_clipe: 'gemini_omni_flash', gemini_versao: GEMINI_NA_ESTEIRA_2511_VERSAO,
        kling4_reserva: gemini2511.kling4, gemini_est_usd: Math.round(15 * GEMINI_OMNI_REF_USD_PER_S_720P * 10000) / 10000, gemini_caracteres: gemini2511.entrada.prompt.length, gemini_fotos: 'image_urls' in gemini2511.entrada ? gemini2511.entrada.image_urls.length : 'image_url' in gemini2511.entrada ? 1 : 0,
        ...(kling4Trial.job.model !== GEMINI_OMNI_REF_MODEL ? { gemini_modelo: kling4Trial.job.model, trial_omni: TRIAL_OMNI_0212_VERSAO } : {}) }) // KINEO-GEMINI-NA-ESTEIRA-2511 · KINEO-TRIAL-OMNI-0212 (o endpoint i2v/t2v que recebeu o pedido)
      else if (kling4Trial.job && (kling4Trial.job.model === GEMINI_OMNI_REF_MODEL || (typeof ehModeloGeminiDoGratis === 'function' && ehModeloGeminiDoGratis(kling4Trial.job.model))) && gemini2511.entrada && fatia16s0612?.aspecto === '16:9') Object.assign(response.kling4_trial as Record<string, unknown>, { motor_do_clipe: 'gemini_omni_flash', gemini_versao: GEMINI_NA_ESTEIRA_2511_VERSAO,
        gemini_est_usd: Math.round(15 * GEMINI_OMNI_REF_USD_PER_S_720P * 10000) / 10000, gemini_caracteres: gemini2511.entrada.prompt.length, gemini_fotos: 'image_urls' in gemini2511.entrada ? gemini2511.entrada.image_urls.length : 'image_url' in gemini2511.entrada ? 1 : 0,
        ...(kling4Trial.job.model !== GEMINI_OMNI_REF_MODEL ? { gemini_modelo: kling4Trial.job.model, trial_omni: TRIAL_OMNI_0212_VERSAO } : {}) }) // KINEO-FATIA-16S-SEM-H3-0612 — 16:9 sem kling4_reserva 9:16 no claim
      if (typeof fala2511 !== 'undefined' && fala2511.marcador) { // KINEO-FALA-DOS-PERSONAGENS-2511 — o modo real (falado ou narrado) e o motivo, no claim e num evento só com códigos
        const f2511 = fala2511.marcador
        if (f2511.modo !== 'falado' && f2511.motivo === 'sem_gemini' && !kling4Timing.referenciaUnica) f2511.motivo = 'sem_referencia'
        ;(response.kling4_trial as Record<string, unknown>).fala_2511 = f2511
        void writeServerEvent({ name: 'fala_dos_personagens_2511', userId: user.id, path: '/api/generate-video-cinematic', sessionId: generationId, metadata: { generation_id: generationId, versao: f2511.versao, voice_mode: 'characters', modo: f2511.modo, motivo: f2511.motivo, ...(f2511.modo !== 'falado' && kling4Timing.referenciaUnicaRecusa ? { recusa_da_referencia: kling4Timing.referenciaUnicaRecusa } : {}) /* KINEO-DIALOGO-VIRA-FALA-2412 */, planos_com_fala: (f2511.falas ?? []).filter((l) => l.length > 0).length, falantes: new Set((f2511.falas ?? []).flat().map((l) => l.ref)).size, palavras: (f2511.falas ?? []).flat().reduce((s, l) => s + l.texto.split(/\s+/).filter(Boolean).length, 0) } }).catch(() => false)
      }
      if (typeof falaExigida2412 !== 'undefined' && falaExigida2412 && kling4Trial.job) response.fala_exigida_2412 = registroDaFala2412(body) // KINEO-DIALOGO-VIRA-FALA-2412 — a consulta roda minutos depois: a marca e a ideia ficam no registro assinado do filme
      if (gemini2511.recusaNoEnvio !== null) (response.kling4_trial as Record<string, unknown>).gemini_queda = { estado: 'no_envio', motivo: 'recusa_no_envio', erro: `http_${gemini2511.recusaNoEnvio}` } // KINEO-GEMINI-NA-ESTEIRA-2511: o Kling 4 foi na hora
      if (kling4Encaixe.r) (response.kling4_trial as Record<string, unknown>).narration_refit = kling4Encaixe.r.rastro // KINEO-K4-SEMPRE-0511 — quanto foi encurtada
      if (kling4Trial.job) (response.kling4_trial as Record<string, unknown>).fallback_scenes = promptsDaReserva.map((prompt, i) => ({ prompt, duration: scenes[i].clipSeconds ?? 6, ...(kling4ApprovedStills[i] ? { image_url: kling4ApprovedStills[i] } : {}) })) // KINEO-RESERVA-H3-0611 — a imagem aprovada viaja assinada para a reserva
      if (kling4Trial.job) {
        const shotSeconds = kling4TrialSceneDurations(kling4Timing.voiceovers, kling4Timing.wordsPerSecond, kling4TrialClipTotal(kling4Timing.clipSeconds)) // KINEO-K4-GRATIS-20S-1711: + o total do clipe (15 = hoje)
        let shotStart = 0
        const scenePlan = scenes.map((s, i) => {
          const shot = { prompt: promptsDaReserva[i], text: kling4Timing.voiceovers[i], description: s.description,
            still_url: kling4ApprovedStills[i] ?? null, start_seconds: shotStart, duration_seconds: shotSeconds[i] }
          shotStart += shotSeconds[i]
          return shot
        })
        // Redo uses these exact signed intervals/stills, never the independent 6|7|8s fallback dispatch plan.
        Object.assign(response.kling4_trial as Record<string, unknown>, {
          scene_plan: scenePlan, voice_words_per_second: kling4Timing.wordsPerSecond,
          timing_basis: 'narration_words_per_voice_pace',
          ...(kling4Timing.clipSeconds ? { clip_duration: kling4Timing.clipSeconds, clip_cost_usd: kling4TrialClipCostUsd(kling4Timing.clipSeconds) } : {}), // KINEO-K4-GRATIS-20S-1711 — o compose lê (kling4TrialClipSecondsFromClaim); sem o campo = 15
          ...(k4GratisEnsaio ? { ensaio_fundador: true } : {}), // KINEO-K4-GRATIS-20S-1711
        })
        // One multi-shot source, not three repetitions of the same 15s video.
        Object.assign(response, {
          fal_model: kling4Trial.job.model, scenes: [scenes.map(s => s.description).join(' ')],
          scene_captions: [''], scene_prompts: [promptsDaReserva.join(' ')],
          scene_fal_inputs: [(() => { const e = kling4EnvioDoFilme(); return buildKling4TrialInput(e.prompts, e.approvedStills, e.timing).input })()], // KINEO-K4-PLANO-POR-SECAO-1111 — o que foi à fal
          ...(rastro1911 ? { plano_da_fala: rastro1911 } : {}), // [revisor 19/11, condição 3] a versão do A1/A2 e o caminho (a1 | a2 | hoje, com o motivo) vão ao claim
          ...(kling4EnvioDoFilme().planos ? { kling4_planos: { versao: KLING4_PLANO_POR_SECAO_VERSAO, secoes_por_cena: kling4EnvioDoFilme().planos } } : {}), // KINEO-K4-PLANO-POR-SECAO-1111 — para medir
          ...(kling4PlanoVariado ? { kling4_plano_variado: KLING4_PLANO_VARIADO_VERSAO } : {}),
          ...(kling4PlanoFinal ? { kling4_plano_final: KLING4_PLANO_FINAL_VERSAO } : {}), // KINEO-K4-PLANO-FINAL-1111 — para medir // KINEO-K4-PLANO-VARIADO-1111 — para medir a nota antes/depois
          ...(juizDaFolhaRelato2411 ? { kling4_juiz_da_folha: { versao: JUIZ_DA_FOLHA_2411_VERSAO, folhas: juizDaFolhaRelato2411 } } : {}), // KINEO-JUIZ-DA-FOLHA-2411 — só a casa, com o interruptor
          ...((() => { const e = kling4EnvioDoFilme(); const w = buildKling4TrialInput(e.prompts, e.approvedStills, e.timing); const ru = relatoReferenciaUnica(e.timing, w); const sem = ru ? null : relatoClienteSemReferencia2411(kling4Timing, w); return ru ? { kling4_referencia_unica: ru } : sem ? { kling4_referencia_unica_cliente: sem } : {} })()), // KINEO-REFERENCIA-UNICA-2411 — para medir (desligado = nenhum campo novo) · KINEO-REFERENCIA-UNICA-HUMANO-2411: cliente sem a referência = só o código do motivo
          clip_seconds: [kling4TrialClipTotal(kling4Timing.clipSeconds)], clip_word_starts: [0], // KINEO-K4-GRATIS-20S-1711 — [15] como sempre sem o caminho de até 20 s
        })
        if ((kling4Trial.job.model === GEMINI_OMNI_REF_MODEL || (typeof ehModeloGeminiDoGratis === 'function' && ehModeloGeminiDoGratis(kling4Trial.job.model))) && gemini2511.entrada) response.scene_fal_inputs = [gemini2511.entrada] // KINEO-GEMINI-NA-ESTEIRA-2511: o que foi à fal · KINEO-TRIAL-OMNI-0212: + i2v e t2v
      }
    }
    // The signed claim records the ACTUAL per-scene model (usedModels). When
    // anchoring is OFF these are all `usedModel`, identical to the previous
    // `falRequestIds.map(() => usedModel)`.
    // KINEO-353A.1 — nada de gravar 200/pending aqui: `publishCinematicResponse`
    // ainda pode devolver 402/409/503 e ainda pode terminar `settled`. O
    // desfecho real e lido pelo finalizador, depois da Response existir.
    { const c = ctxDespacho(); c.claimAction = 'published' }
    return publishCinematicResponse(response, falRequestIds, usedModels)
  } catch (error: unknown) {
    // KINEO-353A.1 — REDACAO NO CATCH EXTERNO. Aqui ainda saia `error.message`
    // livre, e a mensagem de FalQueueSubmitError carrega o `detail` do
    // fornecedor (ate 300 chars do corpo). Fica so o nome da classe e, quando
    // houver, o status — o suficiente para triagem, insuficiente para vazar.
    const errNome = error instanceof Error ? error.name : 'unknown'
    const errStatus = error instanceof FalQueueSubmitError ? error.status : null
    const errAmbiguo = error instanceof FalQueueSubmitError ? error.ambiguous : null
    console.error('[cinematic] unexpected error:', JSON.stringify({
      name: errNome, provider_http_status: errStatus, ambiguous: errAmbiguo,
    }))
    if (
      (error instanceof FalQueueSubmitError && error.ambiguous) ||
      (error instanceof AvatarSubmitError && error.ambiguous)
    ) {
      providerSubmissionMayExist = true
    }
    if (activeBirthClaim && !providerSubmissionMayExist && releaseActiveBirthClaim) {
      const released = await releaseActiveBirthClaim('explicit_pre_provider_failure')
      if (!released) {
        return NextResponse.json(
          { error: 'Generation stopped before submission and your automatic refund is still being confirmed. Please retry this same generation.' },
          { status: 503 },
        )
      }
    }
    if (activeBirthClaim && providerSubmissionMayExist) {
      return NextResponse.json(
        {
          error: 'Your AI scenes may already be processing. Reconnecting to the same protected submission.',
          pending: true,
          retry_after_ms: 3000,
        },
        { status: 503 },
      )
    }
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  } finally {
    // sprint-assinaturas #14 — o fecho da caixa-preta. Roda depois de QUALQUER
    // return do try e do catch, e também quando o catch relança. O que NÃO roda
    // aqui é justamente o caso que interessa: a função morta no meio pela aba
    // que fechou. Por isso o cron procura exatamente por aberto-sem-fechado.
    if (attemptTrace) {
      try {
        let claimAction: unknown = null
        try { claimAction = (ctxDespacho() as { claimAction?: unknown }).claimAction ?? null } catch { /* fora de contexto */ }
        await attemptTrace.db.from('events').insert({
          user_id: attemptTrace.userId,
          name: 'generation_attempt_closed',
          session_id: attemptTrace.generationId,
          path: '/api/generate-video-cinematic',
          metadata: {
            generation_id: attemptTrace.generationId,
            claim_action: typeof claimAction === 'string' ? claimAction : null,
          },
        })
      } catch { /* telemetria nunca derruba a resposta */ }
    }
  }
}
