'use client'

import { isPublicFilmEngine, MAX_NEW_FILM_SECONDS, publicFilmDurations, publicStandardShortFilmLabel } from '@/lib/create/publicFilmControls1112'

import { EpisodeHandoff, useEpisodeHandoff } from '@/components/siteNovo/EpisodeHandoff'
import { adiarMedida0101 } from '@/lib/cinematic/filmeCalado0101'
import { useAccountActor } from '@/components/AccountActorContext'
import { clearEditorCheckout, editorPricingLink } from '@/lib/create/editorCheckoutReturn1112'
import EpisodeReviewPanel from '@/components/studio/EpisodeReviewPanel'
import { EPISODE_REVIEW_1212, EPISODE_REVIEW_PARAM, episodeReviewParent, episodeReviewPlansHref, readEpisodeReview, reviseEpisodeReview, sameEpisodeReviewSetup, saveEpisodeReview, type EpisodeReviewDraft, type EpisodeReviewSetup } from '@/lib/growth/episodeReview1212'
import { speechSecondsOfScript } from '@/lib/speechRate'
import { parseUserScript } from '@/lib/scriptParser'
import { CARD_ENTRY_DRAFT_KEY, CHECKOUT_EDITOR_RETURN_1112, serializeCardEntryDraft } from '@/lib/growth/cardEntryResumeDraft'
import { shouldFetchCreditsForBrowser } from '@/lib/growth/visitorCreditsGuard'
import { rememberEpisodeChoice } from '@/lib/offers/continuationEpisodeChoice'
import RoteiroLongo, { motivoSemParte2, useDicaDoRoteiro, useRoteiroCopy } from '@/components/create/RoteiroLongo' // ROTEIRO-LONGO-2312
import { limiteDoRoteiro, type LimiteDoRoteiro } from '@/lib/create/roteiroLongo'
import { guardarParte2 } from '@/lib/create/parte2DoRoteiro'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { FILM_EDITION_CSS } from '@/components/siteNovo/filmEditionStyle'
import { ASSINANTE_SEM_H3_0712 } from '@/lib/cinematic/assinanteSemH3_0712'

import { ADS_VISIVEL, CLIP_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-CLIP-RECREATE-3011 · KINEO-ESCONDE-ADS-3011
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import FilmVoicePicker from '@/components/studio/FilmVoicePicker'
import { voiceModeFields, type FilmVoiceMode } from '@/lib/cinematic/filmVoice2511'
import { characterVoiceAvailable, drawnFilm2412, previewStyle, previewStyleCue } from '@/lib/cinematic/characterVoiceAvailable'
import FilmStylePicker from '@/components/studio/FilmStylePicker'

import Kling4PaidNotice, { useKling4PaidAvailability } from '@/components/Kling4PaidNotice'
import { kling4PaidCredits } from '@/lib/kling4PaidPricing'
import { KLING4_PAID_COPY, kling4PaidName, kling4PromoZeroCredits } from '@/lib/kling4PaidPresentation'
import MobileCreationShortcut from '@/components/MobileCreationShortcut'
import StudioNearIdeaAction from '@/components/StudioNearIdeaAction'
import MrrFirstFilm from '@/components/MrrFirstFilm'
// BEGIN COMPRA-CLAREZA-2610 OWN-IDEA IMPORTS
import OwnIdeaStart from '@/components/growth/OwnIdeaStart'
import { applyOwnIdeaStarter, ownIdeaArrivalProtected } from '@/lib/growth/ownIdeaStart'
// END COMPRA-CLAREZA-2610 OWN-IDEA IMPORTS
import { MRR_NEAR_IDEA_ENABLED } from '@/lib/growth/mrrStudio'
import { useMrrStudioFunnel } from '@/lib/growth/useMrrStudioFunnel'

import { KineoBoltText } from '@/components/KineoBolt'

// KINEO-STUDIO-V4-2026-08-16 — [STAGE] Generation numa tela só (spec do fundador).
// KINEO-STUDIO-POLISH-2026-08-17 — passe de design pedido pelo fundador
// ("intuitividade + harmonia, mais gostoso de mexer, melhorar as fontes"):
//   · inline-styles → classes CSS reais (hover/focus/transições vivas)
//   · controles agrupados em CARDS numerados (1 Engine · 2 Format · 3 Image
//     · 4 Idea · 5 Camera) — o olho segue o fluxo sem pensar
//   · escala tipográfica única (títulos -.02em, labels 10.5 caps, corpo 13.5)
//   · "fase 2" vira chip SOON (copy do cliente 100% inglês; explicação
//     interna fica no title/tooltip)
//   · pills com estado selecionado em glow, hover com lift de 1px
//   · resumo vivo no card de custo: motor · duração · resolução · aspecto
import { linguaDoRoteiro, LINGUA_DO_ROTEIRO_VERSAO } from '@/lib/linguaDoRoteiro' // KINEO-ROTEIRO-NA-LINGUA-0411
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
// KINEO-ESTRELA-DO-FILME-2026-09-29 — o bloco "Estrela do filme": interruptor, régua pura (motor com âncora + sobretaxa, a MESMA função
// que o servidor soma ao preço) e os textos novos nas 16 línguas.
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { ESTRELA_PUBLIC } from '@/lib/engineLaunch'
import { estrelaDisponivelNoMotor, estrelaSobretaxa } from '@/lib/estrelaDoFilme'
import { estrelaCopy } from '@/lib/estrelaCopy'
import { CAMERA_PRESETS } from '@/lib/create/filmCameraPresets'
import { uploadFilmStarReference } from '@/lib/create/uploadFilmStarReference'
import BrandLogoPicker from '@/components/BrandLogoPicker' // KINEO-LOGO-DA-MARCA-2026-10-01
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { CLIP_CREDITS } from '@/lib/cinematic/shotSpec'
import { STUDIO_KIT_CSS } from '@/components/studioKit'
import { useRouter, useSearchParams } from 'next/navigation'
// KINEO-H3-2026-08-19 — custo por motor vem da fonte única, nunca de string.
import { creditCostFor } from '@/lib/credits/engineCost'
import { useCustoDoFilme } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { NARRATION_LANGUAGES, narrationLanguage, isHollywoodLanguage, type NarrationLanguage } from '@/lib/textLanguage' // KINEO-IDIOMAS-15-2026-09-17
import { enginePaused, AVATAR_PUBLIC, SEEDANCE_15S_PUBLIC } from '@/lib/engineLaunch' // KINEO-MOTOR-EM-MANUTENCAO-2026-09-15 · KINEO-AVATAR-FORA-2026-09-28 · KINEO-ENTRADA-SEEDANCE15-2026-09-29
import { decidirClipeNoStudio, CLIPE_NO_STUDIO_EVENTOS, CLIPE_NO_STUDIO_VERSION, CLIPE_VENDA_ADS_HREF } from '@/lib/clips/clipNoStudio0311' // KINEO-CLIPE-NO-STUDIO-0311 — venda sem foto → Anúncio; texto de filme → Filme narrado (antes de gastar)
// KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b) — a régua única da entrada (quem vê o Kineo 1, a duração que o saldo paga, o
// rótulo do filme grátis). Só age com a entrada nova ligada para a conta (flag seedance15).
import { kineo1NaTela, duracaoDaUrlNaEntrada, rotuloDoFilmeGratis } from '@/lib/growth/entradaSeedance15'
import { isBareStarter } from '@/lib/promptGuard' // KINEO-1-COERENCIA-2026-09-16
import type { Quality } from '@/lib/credits/engineCost'
// KINEO-MULTIFORMATO-2026-09-02 — os 4 enquadramentos, de uma fonte só.
import { allAspectSpecs, type Aspect } from '@/lib/aspect'
import { isOnboardingGoalId, type OnboardingGoalId } from '@/lib/growth/onboardingGoals'
// KINEO1-AVISO-DESENHO-2026-09-18 — o Kineo 1 não desenha; aviso antes do crédito (fundador: "quero o aviso").
import { decideKineo1FitNotice, kineo1FitNoticeCopy } from '@/lib/growth/kineo1FitNotice'
// KINEO-RECUSA-ANTES-DE-COBRAR-2026-09-18 — sexo explícito é recusado aqui, sem navegar; o servidor repete a porta.
import { decideSexualContentRefusal, sexualContentRefusalMessage } from '@/lib/contentPolicy/sexualContent'
import { refusalEvent, selectRefusedWord } from '@/lib/contentPolicy/refusalEditor'
import {
  CHATGPT_QUICKSTART_VARIANT,
  isChatGptQuickstartChoice,
  type ChatGptQuickstartChoice,
} from '@/lib/growth/chatgptQuickstart'
import {
  trialFirstDeliveryStudioIntent,
  TRIAL_FIRST_DELIVERY_VERSION,
} from '@/lib/growth/trialBalanceBridge'
import { trackEvent } from '@/lib/analytics'
import { watchExampleText } from '@/lib/home/watchEntry'
import { SURPRISE_IDEAS } from '@/lib/surpriseIdeas'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { CLIP_ASPECTS } from '@/lib/analyzeLimits' // VARREDURA-LIMITES-2026-09-23
import { formatLimitCounter, promptLimitState, trimPromptToLimit } from '@/lib/studioPromptLimit'
import { buildStudioSeriesReviewHref, carryStudioSeriesReview, isStudioSeriesReview } from '@/lib/navigation/studioSeriesReview'
import { filmeDeOrigemDoLink, NEXT_EPISODE_GENERATE_EVENT, NEXT_EPISODE_SOURCE, SERIES_PARENT_PARAM } from '@/lib/proximoEpisodioLink' // KINEO-PROXIMO-EPISODIO-0111
import { useSeriesDoorSeen } from '@/lib/seriesDoorImpressions'
import { ENGINE_GATE_ACTIVE, STUDIO_ONLY_ENGINE_KEYS } from '@/lib/enginePlanGate'
import { SEEDANCE_SHORT_SECONDS, MIN_DURATION_ALL_ENGINES } from '@/lib/durationByEngine' // KINEO-SEEDANCE-15S-2026-09-29
import { supportedDurationsFor } from '@/lib/durationByEngine' // KINEO-DURACOES-CURTAS-2026-09-29 — a tabela motor × durações (fonte única do servidor)
import { decidirDescidaFilmeGratis, DESCIDA_FILME_GRATIS_EVENT, DESCIDA_FILME_GRATIS_PARAM, DESCIDA_FILME_GRATIS_VERSION } from '@/lib/growth/descidaFilmeGratis' // KINEO-PRIMEIRO-FILME-2026-10-13
import { duracaoQueOSaldoPaga, notaDaDuracaoPeloSaldo, DURACAO_PELO_SALDO_EVENT, DURACAO_PELO_SALDO_VERSION } from '@/lib/growth/duracaoPeloSaldo' // KINEO-STUDIO-DURACAO-SALDO-1510
import DiretorKineo from '@/components/DiretorKineo' // DIRETOR-KINEO-20260923
import DfyOfferCard from '@/components/DfyOfferCard' // KINEO-EMPRESAS-COCKPIT-2026-09-24
// KINEO-STUDIO-TILE-ADS-2026-09-27 — tile "Business ad" na fileira de miniaturas. Fato: 0 dos 10 assinantes tocaram /ads em
// 30 d; o /studio é a tela que todo mundo abre (studio_tiles_shown). Nenhum número digitado: acesso por plano (lib/ads/
// access.ts, o mesmo predicado do servidor), custo por anúncio e interruptor (lib/ads/offer.ts, pinado — só import), duração
// mínima (lib/ads/models.ts), preço do Starter (lib/checkoutPricing.ts). Módulos puros: já entram em PricingClient/AdsWizardClient.
import { ADS_SUBSCRIBER_PLANS } from '@/lib/ads/accessPublic'
import { KINEO1_35S_CREDITS, adsPassLive } from '@/lib/ads/offer'
import { ADS_MODELS } from '@/lib/ads/models'
import { formatCheckoutMoney, getTierPrice } from '@/lib/checkoutPricing'
import SubscriberUpgradeNudge from '@/components/billing/SubscriberUpgradeNudge' // KINEO-ASSINANTE-SOBE-2026-10-06 — clipe sem crédito: o assinante sobe de plano ou recarrega
import Month2AnnualOffer from '@/components/billing/Month2AnnualOffer' // KINEO-ANUAL-2o-MES-2026-10-08 — aviso dispensável do anual (30%) para quem está no 2º mês
import { STUDIO_PREFILL_DONE_KEY, STUDIO_PREFILL_EVENT, STUDIO_PREFILL_GENERATED_EVENT, STUDIO_PREENCHIDO_VERSION, chegadaSemIdeia } from '@/lib/growth/studioPreenchido1211' // KINEO-STUDIO-PREENCHIDO-1211 — o Studio chega com a ideia da página de entrada
import { FILM60_ARRIVED_EVENT, FILM60_HANDOFF_KEY, FILM60_VERSION, readFilm60Handoff } from '@/lib/growth/filmReady60sHandoff' // KINEO-VERSAO-60S-2026-10-13 — a volta da versão de 60 s
import { CHATGPT_LINK_MESSAGE, ORIGINAL_IDEA_SESSION_KEY, isStandaloneHttpUrl, originalIdeaFromArrival, usableOriginalIdea } from '@/lib/scriptInput' // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
import { PremiereStage, PremiereResult, usePremiereBeacon } from '@/components/premiere/Premiere' // KINEO-ESTREIA-3110 — a espera do clipe vira a estreia
import { RENDER_TIME_RANGE } from '@/lib/pricingConfianca3011' // KINEO-PRICING-CONFIANCA-3011 — o tempo medido, não o "8–20 min" velho
import { subscriberOutOfCreditsVisible, SUBSCRIBER_OUT_OF_CREDITS_CLICKED_EVENT, SUBSCRIBER_OUT_OF_CREDITS_SHOWN_EVENT, SUBSCRIBER_OUT_OF_CREDITS_STUDIO_SURFACE, SUBSCRIBER_OUT_OF_CREDITS_VERSION } from '@/lib/billing/subscriberOutOfCredits' // KINEO-RECARGA-PAGANTE-0111 — o assinante sem saldo vê a saída ANTES do clique

// A chave do card → a Quality que o biller entende. Uma fonte só para os dois
// (tela e cobrança) evita a classe de bug que este arquivo já teve: custo em
// string chumbada divergindo do que o servidor debita.
const ENGINE_QUALITY: Record<string, Quality> = {
  fast: 'fast',
  seedance: 'cinematic_ai',
  kling: 'cinematic_kling',
  veo: 'cinematic_veo',
  hollywood: 'cinematic_hollywood',
  h3: 'cinematic_h3',
  h3max: 'cinematic_h3max', // KINEO-H3MAX-2026-10-13
  omni: 'cinematic_omni', // KINEO-OMNI-2026-08-25
  s25: 'cinematic_s25', // KINEO-S25-2026-09-01
  avatar: 'avatar',
  presenter: 'presenter',
}

// KINEO-H3-2026-08-19 — 'h3' entra aqui. ⚠️ LIÇÃO: o motor foi adicionado ao
// seletor do /generate e NÃO apareceu para o fundador, porque a tela que ele
// usa é o /studio — que mantém a PRÓPRIA lista de motores. São dois seletores
// para a mesma decisão, e é o mesmo defeito estrutural do dia: a mesma verdade
// morando em dois lugares. Unificar os dois fica no backlog; hoje o conserto é
// o motor existir nos dois.
type EngineKey = 'fast' | 'seedance' | 'kling' | 'veo' | 'hollywood' | 'h3' | 'h3max' | 'omni' | 's25' // KINEO-H3MAX-2026-10-13
// KINEO-DURACOES-CURTAS-2026-09-29 — as durações do seletor (a curta depende do motor: lib/durationByEngine supportedDurationsFor).
import { episodeDurations, STANDARD_DURATIONS } from '@/lib/standardDurations'
type StudioDuration = 15 | 30 | 35 | 45 | 60 | 90

// KINEO-STUDIO-SPECS-2026-08-17 (fundador: 'so 1080p — as pessoas nao
// precisam saber a quantidade de clips'): a ficha tecnica interna
// (segundos por clipe) saiu da vitrine; todo entregavel final e 1080x1920
// (verificado por ffprobe), entao a spec visivel e uma so: 1080p.
const ENGINES: { paused?: boolean; /* KINEO-MOTOR-EM-MANUTENCAO-2026-09-15 */
  key: EngineKey
  /** KINEO-NOITE2-2026-08-17 (#4) — clipe de 8s no hover do picker. */
  preview?: string
  icon: string
  name: string
  tag?: string
  desc: string
  res: string
  credits: string
  supportsRef: boolean
}[] = [
  // ⚠️ 'credits' saiu de string chumbada para creditCostFor(): o Kineo 1 dizia
  // "Free" e desde hoje custa 2 créditos para quem paga (dizer Free e cobrar 2
  // é cobrança-surpresa, a mesma classe de erro que passamos o dia caçando em
  // preço). Free continua vendo "Free" — para ele o custo É zero.
  // KINEO-PRECO-VISIVEL-2026-09-02 — 'Start here' substitui a ficha tecnica.
  // Todo concorrente serio tem um degrau barato COM NOME (Runway 'Turbo', Luma
  // 'Draft', Veo 'Fast', Hailuo '768p', InVideo 'Basic'); o nosso se descrevia
  // como "stock + captions", que e especificacao, nao motivo para clicar.
  { key: 'fast', icon: '⚡', name: 'Kineo 1', tag: 'Start here', desc: 'Cheapest way to see your idea as a film', res: '720p', credits: `${creditCostFor('fast', true)} cr`, supportsRef: false },
  // 'Popular' saiu: ele nao era popular por escolha, era o PADRAO. Chamar de
  // popular o que ninguem escolheu e uma prova social inventada.
  { key: 'seedance', icon: '✦', name: 'Standard', desc: 'Film with narration, music and captions', res: '1080p', credits: `${creditCostFor('cinematic_ai', true)} cr`, supportsRef: false },
  // KINEO-VEO-CARD-HONESTO-2026-09-29 — o Veo roda em 1080p pelo mesmo preço desde 16/08
  // (KINEO-VEO-1080, fal cobra igual) e o card ainda dizia 720p. O selo 'Studio' digitado
  // saiu: o gate está desligado na fonte (lib/enginePlanGate.ts) e a 35 s o filme cabe no
  // Starter — o selo automático abaixo (ENGINE_GATE_ACTIVE) volta sozinho se o gate religar.
  // KINEO-MOTORES-SAEM-0511 [TRAVA 8.2 — fundador 05/11 "3 sim"] — os cards do Kling 2.5 e do Veo 3.1 saíram do seletor (lib/engineLaunch.ts OFFER_RETIRED_ENGINE_KEYS).
  // ?engine=kling|veo cai no padrão (a linha do useEffect só aceita chave com card), e o servidor recusa sem cobrar.
  { key: 'hollywood', preview: '/previews/studio-kling4-werewolf-kid.mp4', icon: 'K4', name: 'Kling 4.0', tag: 'Studio', desc: 'Film scenes, native voice & lip sync', res: '720p', credits: `${creditCostFor('cinematic_hollywood', true)} cr`, supportsRef: true },
  // KINEO-OMNI-FORA-2026-10-12 — o card do Omni Flash saiu do seletor (motor fora da oferta, lib/engineLaunch.ts
  // OFFER_RETIRED_ENGINE_KEYS). Sem a linha aqui, ?engine=omni não acha o motor e cai no padrão (linha do
  // KINEO-MOTOR-EM-MANUTENCAO abaixo), e o servidor segue recusando o Omni antes de qualquer débito.
  // KINEO-S25-CARD-2026-09-01 — Seedance 2.5, visivel SO para contas internas
  // (flag `internal` do /api/me/credits) ate os 4 carimbos do canario. Nunca
  // mostrar botao que o publico nao pode apertar — a licao do Seedance 2.0.
  // KINEO-S25-ABRE-2026-10-06 — com S25_PUBLIC todo mundo VÊ o card; quem não paga (flag `s25Liberado` do /api/me/credits
  // = false ou ainda não chegou) vê o selo S25_PAID_BADGE e o clique leva ao upgrade, sem escolher o motor. A linha diz a
  // verdade da entrega (fundador 06/10: "quero que o Enhance pare de ser automático; se eu quiser, aperto o botão"): o
  // filme sai com as cenas originais e o ✨HD Enhance é o botão do filme pronto — nunca "incluso".
  { key: 's25', paused: Boolean(enginePaused('s25')), icon: 'S2', name: 'Seedance 2.5', tag: 'New', desc: 'ByteDance’s newest engine · Enhance available with one click', res: '480p→HD', credits: `${creditCostFor('cinematic_s25', true)} cr`, supportsRef: true },
]

// KINEO-CEO-HOUR-2026-08-17 (#3) — 'Surprise me': mata a paralisia da pagina
// em branco com ideias do padrao viral da casa (verticais que ja performaram).
// KINEO-MULTIFORMATO-2026-09-02 — as pills do seletor de enquadramento, na
// ordem em que fazem sentido para quem cria: Short primeiro (o padrão), depois
// os formatos que abrem público novo (YouTube longo, feed, anúncio).
const ASPECT_PILLS = allAspectSpecs().map((s) => ({ value: s.aspect, label: s.label, where: s.where }))

// KINEO-STUDIO-TILE-ADS-2026-09-27 — o tile deriva tudo da fonte: o anúncio mais curto do catálogo (35 s hoje) custa
// KINEO1_35S_CREDITS; a porta para quem não tem plano cita o Starter por getTierPrice + formatCheckoutMoney. Poster = cartão
// estático de public/og (placeholder da casa, nunca vídeo de cliente). utm_campaign=sprint0927 separa esta porta das outras.
const ADS_TILE_MIN_SECONDS = Math.min(...ADS_MODELS.map((m) => m.seconds))
const ADS_TILE_STARTER_PRICE = formatCheckoutMoney('usd', getTierPrice('starter', 'usd', 'standard'))
// REVISÃO 29/09 (KINEO-ADS-V2-VIRADA-2026-09-29): a linha do tile vende o anúncio CLÁSSICO (KINEO1_35S_CREDITS por 35 s);
// desde a virada /ads/new sem ?classic=1 cai no v2 (34/41/51 por 15 s). classic=1 faz o destino cumprir a promessa.
const ADS_TILE_WIZARD_HREF = '/ads/new?utm_source=studio&utm_medium=tile&utm_campaign=sprint0927&classic=1'
const ADS_TILE_DOOR_HREF = '/ads?from=studio&utm_source=studio&utm_medium=tile&utm_campaign=sprint0927'
const ADS_TILE_POSTER = '/og/ads-for-local-services.png'




// KINEO-STUDIO-KIT-2026-08-17 — o CSS local virou o kit compartilhado
// (components/studioKit) que veste TODOS os ambientes. Ajuste aprovado pelo
// fundador entra LA, uma vez, e atualiza o produto inteiro.

/** KINEO-STUDIO-HEROI-2026-09-30 — vídeo do motor na direita do Studio (os filmes vêm do servidor: app/(dashboard)/studio/page.tsx). */
export type StudioHeroVideo = { src: string; poster?: string; title: string }
/** KINEO-STUDIO-MELHORES-2026-09-30 — filme da vitrine "Best films" (escolhidos no servidor: page.tsx). */
export type StudioBestFilm = { id: string; title: string; engine: string; src: string; poster?: string }
/** KINEO-STUDIO-PALCO-2026-09-30 — cor de cada motor no palco e no fundo da página (fundador: "precisa ter mais cor…
 *  cara de falta de acabamento"; referência Buzzy). Só decoração: o selo continua dizendo o motor real. */
const STAGE_TINT: Record<string, [string, string]> = {
  // KINEO-STUDIO-LATERAL-COR-2026-10-01 — fundador: "troca as cores, melhorar um pouco mais". Pares mais vivos, em gradiente.
  fast: ['#2F6BFF', '#7C5CFF'],
  seedance: ['#10B981', '#06B6D4'],
  kling: ['#FF7A18', '#FF3D77'],
  veo: ['#4F46E5', '#06B6D4'],
  hollywood: ['#E11D48', '#7C3AED'],
  h3: ['#EC4899', '#F59E0B'],
  h3max: ['#F43F5E', '#F97316'], // KINEO-H3MAX-2026-10-13
  omni: ['#8B5CF6', '#22D3EE'],
  s25: ['#14B8A6', '#6366F1'],
}
// KINEO-STUDIO-KLING4-PALCO-3110 — fundador 30/10: com o Kling 4.0 escolhido, o palco da direita dizia "Kling 3" e mostrava filmes
// do Kling 3 com o selo "Made with". Agora o nome segue o motor (kling4PaidName) e o vídeo é um filme da casa feito DE VERDADE no
// Kling 4.0 (videos.cff21e53, engine_used kling4, 15 s) — selo honesto: nenhum filme do Kling 3 leva o selo do 4.0.
const KLING4_STUDIO_HEROES: StudioHeroVideo[] = [
  { src: '/previews/studio-kling4-werewolf-kid.mp4', poster: '/posters/studio-kling4-werewolf-kid.webp', title: 'The werewolf kid at the last door' },
]
/** KINEO-STUDIO-MELHORES-2026-09-30 — o filme clicado na vitrine vai para a frente da lista do palco (sem repetir). */
function withPick(list: StudioHeroVideo[], pick: StudioBestFilm | null, key: string): StudioHeroVideo[] {
  if (!pick || pick.engine !== key) return list
  return [{ src: pick.src, poster: pick.poster, title: pick.title }, ...list.filter((v) => v.src !== pick.src)].slice(0, 4)
}
/** KINEO-STUDIO-TELA-COR-2026-09-30 — uma regra por motor: a tela inteira herda a cor do motor do palco. */
const STAGE_CSS = Object.entries(STAGE_TINT).map(([k, [a, b]]) => `html[data-studio-stage="${k}"]{--stage-a:${a};--stage-b:${b}}`).join('\n')
function EngineHero({ name, desc, meta, videos, fallback }: { name: string; desc?: string; meta?: string; videos: StudioHeroVideo[]; fallback?: string }) {
  const list: StudioHeroVideo[] = videos.length ? videos : fallback ? [{ src: fallback, title: name }] : []
  const [i, setI] = useState(0)
  const v = list[Math.min(i, list.length - 1)]
  return (
    <div className="seh">
      <div className="seh-info">
        <h2 className="seh-name">{name}</h2>
        {desc && <p className="seh-desc"><UiLabel>{desc}</UiLabel></p>}
        {meta && <p className="seh-chip">{meta}</p>}
        {v && <p className="seh-title">“{v.title}”</p>}
      </div>
      {v ? (
        <div className="seh-frame">
          {/* KINEO-STUDIO-MOTOR-PRIMEIRO-2026-09-30 — fundador: "só o vídeo, bem colocado no meio" (sem laterais desfocadas). */}
          <video key={v.src} className="seh-main" src={v.src} poster={v.poster} autoPlay muted loop playsInline preload="metadata" aria-label={`${v.title} — ${name}`} />
          <span className="seh-badge"><UiLabel>Made with</UiLabel> {name}</span>
        </div>
      ) : (
        <div className="seh-frame seh-empty"><b>{name}</b></div>
      )}
      {list.length > 1 && (
        <div className="seh-thumbs" role="tablist" aria-label={name}>
          {list.map((x, k) => (
            <button key={x.src} type="button" role="tab" aria-selected={k === i} aria-label={x.title} className={k === i ? 'on' : undefined} onClick={() => setI(k)}>
              {x.poster ? <img src={x.poster} alt="" loading="lazy" /> : <video src={`${x.src}#t=1`} muted playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function StudioClient({ engineHeroes = {}, bestFilms = [], initialFilmLook, initialVoiceMode, publicQuickstartLook = false }: { engineHeroes?: Record<string, StudioHeroVideo[]>; bestFilms?: StudioBestFilm[]; initialFilmLook?: FilmLook; initialVoiceMode?: FilmVoiceMode; publicQuickstartLook?: boolean } = {}) {
  const t = useUiCopy()
  const creditCostForDuration = useCustoDoFilme() // KINEO-CREDITO-POR-SEGUNDO-2612 — o preço desta conta, o mesmo que o servidor cobra
  // KINEO-STUDIO-MELHORES-2026-09-30 — o filme da vitrine clicado abre no palco do motor dele.
  const [heroPick, setHeroPick] = useState<StudioBestFilm | null>(null)
  // sprint-retencao #15 — `studio_milestone` (11 cliques em 30d) e
  // `studio_video_tile` nunca tiveram denominador. So telemetria: a tela
  // continua exatamente a mesma.
  const { registrarPorta } = useSeriesDoorSeen()
  const router = useRouter()
  const searchParams = useSearchParams()
  const searchSignature = searchParams.toString()
  const siteNovoActive = useSiteNovoActive()
  const episodeActor = useAccountActor()
  const reviewParent = EPISODE_REVIEW_1212 ? episodeReviewParent(searchParams.get(EPISODE_REVIEW_PARAM)) : null
  const [reviewDraft, setReviewDraft] = useState<EpisodeReviewDraft | null>(null)
  const [reviewLoadedFor, setReviewLoadedFor] = useState<string | null>(null)
  const [reviewStorageError, setReviewStorageError] = useState(false)
  const review = reviewDraft && reviewDraft.owner === episodeActor && reviewDraft.parent === reviewParent ? reviewDraft : null
  const episodeOrigin = filmeDeOrigemDoLink(searchParams)
  const parentId = siteNovoActive ? episodeOrigin : null
  const episodeHandoff = useEpisodeHandoff(episodeActor, parentId, searchParams.get('prompt'))
  // KINEO-PRECO-VISIVEL-2026-09-02 — o padrao volta a ser o Kineo 1.
  // Medido em 30 dias, 427 pessoas com primeiro video: quem comeca no Seedance
  // gasta os 25 creditos do trial NO PRIMEIRO CLIQUE — 102 das 142 pararam ali
  // e apenas UMA chegou ao 4o video (o limiar onde a conversao vai a 11,8%).
  // Quem comeca no Kineo 1 (2cr, 12 filmes com o mesmo saldo) faz 3,6 videos em
  // media, e e de la que vieram 4 dos 7 pagantes. A decisao de 21/08 ("primeiro
  // video no motor bom") otimizava a beleza do 1o filme e cortava o combustivel
  // do 2o; com o Kineo 1 aprovado nota 9 pelo fundador em 02/09, o argumento
  // acabou. `?engine=` na URL continua vencendo isto.
  // KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b) — com a entrada nova pública (SEEDANCE_15S_PUBLIC), o padrão é o Seedance:
  // o Kineo 1 some para conta nova. Desligada, o de antes (Kineo 1). A duração vem da régua quando o saldo chega.
  const [engine, setEngine] = useState<EngineKey>('seedance')
  const userPickedEngineRef = useRef(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // KINEO-DURACAO-FIX-2026-08-20 — o tipo ficou para trás dos botões (35/60/90)
  // e `setDuration(35)` só não explodia porque o TS não cobre este caminho.
  // KINEO-SEEDANCE-15S-2026-09-29 — 15 = o filme curto do Seedance 1.5 (7 cr); o botão só aparece com o Seedance escolhido
  // e com o interruptor SEEDANCE_15S_PUBLIC (flag `seedance15` do /api/me/credits). O padrão continua 60.
  const [duration, setDuration] = useState<StudioDuration>(60) // KINEO-DURACOES-CURTAS-2026-09-29: StudioDuration (15/35/60/90 + as curtas por motor)
  // KINEO-MULTIFORMATO-2026-09-02 — quatro formatos reais; 9:16 continua o
  // padrão (é o produto de 100% dos primeiros vídeos da casa).
  const [aspect, setAspect] = useState<Aspect>('9:16')
  // KINEO-IDIOMAS-15-2026-09-17 — a língua da narração é escolhida AQUI (antes só existia ?language= na URL e o detector
  // en/pt/es). Viaja na querystring para o /generate como as outras escolhas.
  const [language, setLanguage] = useState<NarrationLanguage>('en')
  const linguaTocadaRef = useRef(false) // KINEO-ROTEIRO-NA-LINGUA-0411
  // KINEO-RES-HONESTA-2026-08-20 — estado REMOVIDO junto com o seletor. Ele
  // nunca chegou a valer nada (o 720p vivia desabilitado) e virou perigoso:
  // um valor chamado `resolution` fixo em '1080p' convida o próximo a mandá-lo
  // ao servidor como se fosse escolha do cliente. A resolução real é do motor
  // (eng.res) e o master é sempre 1080×1920.
  // ═══ KINEO-CABE-2026-08-21 — A TELA PRECISA SABER O SALDO ═══════════════
  // Desde que o trial abriu TODOS os motores (KINEO-TETO), a pessoa vê o
  // Kling 3 destravado — e ele custa 150 créditos contra os 80 do trial. Ela
  // escolhe, escreve a ideia, clica, e leva "créditos insuficientes". Pior
  // combinação possível: mostramos o topo do catálogo e negamos na última
  // porta, depois de ela já ter investido a ideia.
  // O que cabe hoje no trial de 80: Kineo 1, Seedance, H3 e Kling 2.5 nos três
  // tiers; Presenter até 60s; Veo e Avatar só em 35s; Kling 3 em NENHUM.
  // Saber o saldo aqui permite dizer a verdade ANTES do clique.
  const [balance, setBalance] = useState<number | null>(null)
  // KINEO-S25-CARD-2026-09-01 — so a casa ve o card do 2.5 durante o canario.
  // KINEO-SEEDANCE-15S-2026-09-29 — o botão de 15 s do Seedance (SEEDANCE_15S_PUBLIC || casa). Falha fechada: sem a flag, sem botão.
  const [seedance15Ok, setSeedance15Ok] = useState(false)
  // KINEO-DURACOES-CURTAS-2026-09-29 — os botões curtos NOVOS (Kling 2.5/Veo 15 s; hollywood 15/30 s): flag `curtas` do /api/me/credits
  // (DURACOES_CURTAS_PUBLIC || casa). Falha fechada: sem a flag, sem botão (o servidor aceita, a tela só não oferece).
  const [curtasOk, setCurtasOk] = useState(false)
  // KINEO-ESTRELA-DO-FILME-2026-09-29 — "Estrela do filme": 1–3 fotos do rosto viram o protagonista (lib/estrelaDoFilme.ts). Flag `estrela`
  // do /api/me/credits (ESTRELA_PUBLIC || casa); falha fechada: sem a flag, sem bloco. As fotos sobem pela MESMA rota do /images
  // (/api/images/reference: moderada, pasta da conta, só o CAMINHO volta); a miniatura é local (object URL).
  const [estrelaOk, setEstrelaOk] = useState<boolean>(ESTRELA_PUBLIC)
  const [estrelaFotos, setEstrelaFotos] = useState<{ key: string; path: string | null; preview: string; uploading: boolean }[]>([])
  const [estrelaConsent, setEstrelaConsent] = useState(false)
  const [estrelaErro, setEstrelaErro] = useState<string | null>(null)
  const idiomaDaTela = useInterfaceLanguage()
  // KINEO-AVATAR-FORA-2026-09-28 — fundador (27/09): "avatar sai por hora". O link "AI Presenter ↗" e o card Avatar
  // do seletor só aparecem com AVATAR_PUBLIC=true ou para conta da casa (flag `avatar` do /api/me/credits =
  // avatarVisible). Medido: 0 cliques em studio_avatar_card_clicked na história do evento. Flag própria, não
  // `internal`: esta vira true para todos quando o S25 abrir, e não pode reabrir o Avatar junto.
  const [avatarOn, setAvatarOn] = useState<boolean>(AVATAR_PUBLIC)
  // KINEO-STUDIO-TILE-ADS-2026-09-27 — plano cru (profiles.plan) da mesma leitura; null até chegar = porta (falha fechada).
  const [plan, setPlan] = useState<string | null>(null)
  // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09 — parceiro ativo (flag `parceiro` do /api/me/credits; quem decide é o servidor,
  // lib/partnerAccess.ts): o tile "Business ad" o trata como assinante. Sem a flag = false (porta /ads, falha fechada).
  const [parceiro, setParceiro] = useState(false)
  // KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b) — a flag kineo1 do /api/me/credits: true/false decididos, null = a leitura
  // de legado falhou ('não sei'), undefined = ainda não chegou. `contaPaga` decide o 'não sei' (kineo1NaTela).
  const [kineo1Flag, setKineo1Flag] = useState<boolean | null | undefined>(undefined)
  const [contaPaga, setContaPaga] = useState<boolean | null>(null)
  const [flagsProntas, setFlagsProntas] = useState(false)
  // Trial ativo (do /api/credits, a mesma leitura do /generate) — só para o rótulo "Your free 15-second film". Só é lido
  // quando a entrada nova existe para a conta (interruptor público ou flag seedance15): com ela desligada, zero leitura a mais.
  const [trialOn, setTrialOn] = useState<boolean | null>(null)
  const querTrial = SEEDANCE_15S_PUBLIC || seedance15Ok
  useEffect(() => {
    if (!querTrial || !shouldFetchCreditsForBrowser()) return
    let alive = true
    fetch('/api/credits', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && typeof d?.trialActive === 'boolean') setTrialOn(d.trialActive) })
      .catch(() => {})
    return () => { alive = false }
  }, [querTrial])
  useEffect(() => {
    let alive = true
    fetch('/api/me/credits', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive) { setKineo1Flag(d?.kineo1 === true ? true : d?.kineo1 === false ? false : null); if (typeof d?.hasPaid === 'boolean') setContaPaga(d.hasPaid); if (d?.estrela === true) setEstrelaOk(true); if (d?.parceiro === true) setParceiro(true) } return d }) // KINEO-ENTRADA-SEEDANCE15 · KINEO-ESTRELA-DO-FILME-2026-09-29 (flag estrela) · KINEO-S25-ABRE-2026-10-06 (flag s25Liberado) · KINEO-PARCEIRO-ABRE-TUDO-2026-10-09 (flag parceiro)
      .then((d) => { if (alive && typeof d?.credits === 'number') setBalance(d.credits); if (alive && d?.avatar === true) setAvatarOn(true); if (alive && d?.seedance15 === true) setSeedance15Ok(true); if (alive && d?.curtas === true) setCurtasOk(true); if (alive && d?.cartoonTalk === true) setCartoonTalk(true); if (alive && typeof d?.plan === 'string') setPlan(d.plan) })
      .catch(() => {}) // saldo é enfeite: falhou, a tela segue como antes
      .finally(() => { if (alive) setFlagsProntas(true) }) // KINEO-ENTRADA-SEEDANCE15
    return () => { alive = false }
  }, [])
  // ═══ KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b) — a entrada do cliente novo no Studio ═══════════════════════════════
  // entrada15: a flag seedance15 (antes de chegar, o interruptor público). kineo1Shown: a régua (card do Kineo 1, ?engine=
  // fast e a nota de idiomas). custoSeedance: a MESMA função que cobra.
  const entrada15 = seedance15Ok || SEEDANCE_15S_PUBLIC
  const kineo1Shown = kineo1NaTela({ entrada15, kineo1: flagsProntas ? kineo1Flag ?? null : kineo1Flag, hasPaid: contaPaga })
  const custoSeedance = (segundos: number) => creditCostForDuration('cinematic_ai', true, segundos)
  // ?engine=fast (ou o card escolhido antes das flags) sem Kineo 1 na tela → Seedance.
  useEffect(() => {
    if (flagsProntas && entrada15 && engine === 'fast' && !kineo1Shown) setEngine('seedance')
  }, [flagsProntas, entrada15, engine, kineo1Shown])
  // Uma vez, quando saldo e flags chegam: sem ?duration e com a duração ainda no padrão, o Seedance abre na MAIOR
  // duração que o saldo paga (B8 do cético) — o trial de 10 cr cai no filme de 15 s.
  const entradaAplicadaRef = useRef(false)
  useEffect(() => {
    if (!flagsProntas || entradaAplicadaRef.current || !entrada15) return
    entradaAplicadaRef.current = true
    // (lê searchParams direto: o harness scripts/diagnose-studio-continuation.mjs acha o leitor de URL pelo texto)
    // Revisão da E2b (achado 5): a ?duration= da URL vence só quando o saldo paga — um link com duration=60 abria o trial
    // de 10 cr num Seedance de 25 cr. Sem ?duration e sem escolha manual, a régua de sempre. Mesma função do /generate.
    const duracaoDaUrl = searchParams.get('duration') ? Number(searchParams.get('duration')) : null
    if (duracaoDaUrl === null && duration !== 60) return
    const motorFinal = engine === 'fast' && !kineo1Shown ? 'seedance' : engine
    if (motorFinal !== 'seedance') return
    const d = duracaoDaUrlNaEntrada({ durUrl: duracaoDaUrl, balance, autoStart: false, custoSeedance })
    if (d !== null) setDuration(d)
  }, [flagsProntas]) // eslint-disable-line react-hooks/exhaustive-deps
  // KINEO-STUDIO-TILE-ADS-2026-09-27 — o MESMO predicado que abre a porta no servidor (lib/ads/access.ts adsAccessReason →
  // 'subscriber'): plano de assinatura paga entra direto no /ads/new; free, trial e sem plano vão à porta /ads.
  // KINEO-PARCEIRO-ABRE-TUDO-2026-10-09 — e o parceiro ativo ('partner' no servidor, flag `parceiro` aqui) entra como o assinante.
  const adsTileAccess = plan !== null && ADS_SUBSCRIBER_PLANS.includes(plan) || parceiro
  const adsTileHref = adsTileAccess ? ADS_TILE_WIZARD_HREF : ADS_TILE_DOOR_HREF
  const [preset, setPreset] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [filmLook, setFilmLook] = useState(initialFilmLook)
  const [voiceMode, setVoiceMode] = useState(initialVoiceMode)
  const [cartoonTalk, setCartoonTalk] = useState(false) // KINEO-BICHO-FALA-2412 — só a conta com a chave recebe o campo
  const [filmLookChanged, setFilmLookChanged] = useState(searchParams.get('look_changed') === '1')
  const [originalIdea, setOriginalIdea] = useState<string | null>(null) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
  const linkOnlyInput = isStandaloneHttpUrl(prompt) // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
  const recordMrr = useMrrStudioFunnel()
  // KINEO-STUDIO-SCRIPTMODE-2026-08-17 (fundador: 'faltou usar a script do
  // jeito que ela esta ou AI ajudar a escrever'): mesmo par de modos do
  // fluxo classico — 'ai' estrutura o texto, 'verbatim' narra palavra por
  // palavra (scripts prontos, como os do canal do fundador).
  // KINEO-TRES-MODOS-2026-09-11 (fundador): terceiro modo 'clip' — "só cria as
  // imagens do que eu descrevi": UM clipe de 4–12 s no Seedance, sem narrador,
  // sem legenda, pelo /api/generate-clip. O caso que motivou: um plano JSON
  // (Luffy vs. Akainu, 10 s) virou 49 s com a narradora lendo o JSON.
  const [scriptMode, setScriptMode] = useState<'ai' | 'verbatim' | 'clip'>('ai')
  useEffect(() => {
    if (!reviewParent || episodeActor === undefined) return
    const draft = episodeActor ? readEpisodeReview(episodeActor, reviewParent) : null
    setReviewDraft(draft)
    setReviewLoadedFor(episodeActor ?? '')
    setReviewStorageError(false)
    setPrompt(draft?.script ?? '')
    if (!draft) return
    const selection = draft.setup ?? draft.choice
    setScriptMode(selection?.scriptMode ?? 'ai')
    if (draft.setup?.voiceMode) setVoiceMode(draft.setup.voiceMode)
    setAspect(draft.setup?.aspect ?? '9:16')
    linguaTocadaRef.current = !!draft.setup
    setLanguage(draft.setup?.language ?? 'en')
    if (selection) {
      userPickedEngineRef.current = true
      setEngine(selection.engine)
    }
  }, [episodeActor, reviewParent])
  // KINEO-STUDIO-TELA-COR-2026-09-30 — a raiz da página leva o motor do palco (html[data-studio-stage]). O seletor html:has
  // não recalculava a cor ao trocar de motor no Chrome (medido 30/09: data-stage mudou, a cor ficou); o atributo direto sim.
  const stageKey = scriptMode === 'clip' ? 'seedance' : engine
  useEffect(() => {
    const root = document.documentElement
    root.dataset.studioStage = stageKey
    return () => { delete root.dataset.studioStage }
  }, [stageKey])
  const [clipSeconds, setClipSeconds] = useState<number>(10)
  // KINEO-CLIPE-NO-STUDIO-0311 — o desvio do modo clipe que a pessoa está vendo (some quando o texto ou o modo mudam).
  const [clipDesvio, setClipDesvio] = useState<'venda' | 'filme' | null>(null)
  const [clipState, setClipState] = useState<{ phase: 'idle' | 'submitting' | 'rendering' | 'done' | 'failed'; renderId?: string; url?: string; error?: string; noCredits?: boolean; startedAt?: number }>({ phase: 'idle' })
  const clipPollRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  usePremiereBeacon(clipState.phase === 'done' && !!clipState.url, 'clip') // KINEO-ESTREIA-3110 — aba escondida pisca quando o clipe fica pronto
  const [chatGptQuickstart, setChatGptQuickstart] = useState<ChatGptQuickstartChoice | null>(null)
  const promptRef = useRef<HTMLTextAreaElement | null>(null)
  const quickstartReadyTrackedRef = useRef(false)
  const [refName, setRefName] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const campaignRef = useRef('studio_v4')
  const onboardingGoalRef = useRef<OnboardingGoalId | null>(null)
  // KINEO-STUDIO-MYVIDS-2026-08-17 (pedido do fundador na aprovacao: "colocar
  // na parte de baixo os meus ultimos videos — e o que falta pra completar"):
  // os 6 renders mais recentes do usuario, hover da play, clique abre o filme.
  // KINEO-CEO-HOUR-2026-08-17 (#8) — reativacao da base: banner UMA VEZ
  // anunciando o que nasceu esta semana (Images/Audio/Enhance). ~1.300 contas
  // antigas nunca souberam que isso existe.
  const [myVids, setMyVids] = useState<{ id: string; title: string | null; video_url: string | null; thumbnail_url: string | null; enhanced_url?: string | null }[]>([])
  const [firstFilmHistoryEmpty, setFirstFilmHistoryEmpty] = useState(false)
  const [historicoLido, setHistoricoLido] = useState(false) // KINEO-PRIMEIRA-TELA-0511 — sem isto, o aviso do Kling 4 aparecia até a leitura do histórico chegar (19 pessoas sem filme em 3 dias)
  // KINEO-MURO-PRIMEIRO-FILME-0311 [TRAVA 8.2 — "vai" do fundador 03/11] — conta sem filme e sem pagar não vê oferta antes do 1º
  // filme: o card trancado do Seedance 2.5 (7 d: 5 de 5 cliques no selo eram contas sem filme, 0 pagou — tesla1of1/US saiu por
  // ele) e o aviso da promo do Kling 4 (76 pessoas sem filme o viram no Studio). A página de preços continua com tudo.
  const semOfertaAntesDoFilme = (firstFilmHistoryEmpty || !historicoLido) && contaPaga !== true // KINEO-PRIMEIRA-TELA-0511
  useEffect(() => {
    fetch('/api/videos', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { videos: [] }))
      .then((d) => { if (Array.isArray(d?.videos)) setMyVids(d.videos.filter((v: { video_url?: string | null }) => v.video_url).slice(0, 6)); setFirstFilmHistoryEmpty(d?.historyReliable === true && d?.completedCount === 0 && Array.isArray(d?.videos) && d.videos.length === 0) })
      .catch(() => {})
      .finally(() => setHistoricoLido(true)) // KINEO-PRIMEIRA-TELA-0511 — leitura que falha mantém o comportamento de antes
  }, [])

  // KINEO-SPRINT-V1V4-2026-08-31 (#8) — EXPOSICAO ANTES DE TAXA. A licao da
  // rodada #7: o produto tinha seis saidas para o 2o video e nenhuma sabia
  // quantas pessoas a viam, entao ninguem podia comparar. Aqui a fileira de
  // miniaturas grava, uma vez por carga, quantas pessoas a VIRAM e em que
  // ambiente — assim `series_continue_clicked` com source='studio_video_tile'
  // vira taxa por pessoa exposta, e nao numero solto.
  // Sai daqui so booleano e numero de ambiente; nenhum dado da pessoa viaja.
  const tilesShownRef = useRef(false)
  useEffect(() => {
    if (tilesShownRef.current || myVids.length === 0) return
    tilesShownRef.current = true
    const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: none)').matches
      : false
    void trackEvent('studio_tiles_shown', {
      videos: myVids.length,
      is_touch: coarse,
      viewport_w: typeof window !== 'undefined' ? window.innerWidth : null,
      ads_tile: adsPassLive(), // KINEO-STUDIO-TILE-ADS-2026-09-27: o tile "Business ad" estava na fileira?
    })
  }, [myVids.length])

  // KINEO-STUDIO-ENTRADA-2026-08-17 — o Studio virou a porta principal (menus
  // do topo apontam pra ca): le ?engine= e ?prompt= da URL pra chegada dos
  // cards do hero/bento/mega-menu ja cair com o motor certo selecionado.
  useEffect(() => {
    const sp = new URLSearchParams(searchSignature)
    if (isStudioSeriesReview(sp)) {
      // A new topic is reviewed here, without inheriting the previous camera
      // preset or framing. URL supplies the legacy duration/mode/engine.
      setPreset(null)
      setAspect('9:16')
      onboardingGoalRef.current = null
      window.requestAnimationFrame(() => {
        promptRef.current?.focus({ preventScroll: true })
        promptRef.current?.scrollIntoView({ block: 'center' })
      })
    }
    const e = sp.get('engine')
    if (isPublicFilmEngine(e) && !ENGINES.find((x) => x.key === e)?.paused) { userPickedEngineRef.current = true; setEngine(e) }
    const p = sp.get('prompt')
    if (p) setPrompt(p)
    else if (sp.getAll('example').length === 1) setPrompt(current => watchExampleText(current, sp.get('example'), 'film'))
    // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — save only the original arrival text; a later pasted link never replaces it.
    const arrivedIdea = originalIdeaFromArrival(sp)
    try {
      if (arrivedIdea) sessionStorage.setItem(ORIGINAL_IDEA_SESSION_KEY, arrivedIdea)
      setOriginalIdea(arrivedIdea ?? usableOriginalIdea(sessionStorage.getItem(ORIGINAL_IDEA_SESSION_KEY)))
    } catch { setOriginalIdea(arrivedIdea) }
    // KINEO-GO-STUDIO-NOVO-2026-10-01 — o link /go (GPT/assistente) traz ?aspect= quando não é 9:16; antes ele caía no
    // /studio/create, que lia o formato. Só formatos da lista oficial (allAspectSpecs).
    const requestedAspect = sp.get('aspect')
    if (requestedAspect && allAspectSpecs().some((s) => s.aspect === requestedAspect)) setAspect(requestedAspect as Aspect)
    const requestedLanguage = narrationLanguage(sp.get('language')) // KINEO-IDIOMAS-15 (páginas de idioma chegam com ?language=)
    if (requestedLanguage) setLanguage(requestedLanguage)
    const requestedScriptMode = sp.get('script_mode')
    if ((requestedScriptMode === 'ai' || requestedScriptMode === 'verbatim') && !isStandaloneHttpUrl(p)) { // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
      setScriptMode(requestedScriptMode)
    }
    const requestedDuration = Number(sp.get('duration'))
    if (requestedDuration === 35 || requestedDuration === 60 || requestedDuration === 90) {
      setDuration(requestedDuration > MAX_NEW_FILM_SECONDS ? MAX_NEW_FILM_SECONDS : requestedDuration)
    } else if (e === 'seedance' && (requestedDuration === 30 || requestedDuration === 45)) {
      setDuration(requestedDuration)
    } else if (requestedDuration === SEEDANCE_SHORT_SECONDS && e === 'seedance') {
      // KINEO-SEEDANCE-15S-2026-09-29 — ?duration=15 só com ?engine=seedance: o 15 s não existe nos outros motores.
      setDuration(SEEDANCE_SHORT_SECONDS)
    } else if (e && e !== 'seedance' && requestedDuration < MIN_DURATION_ALL_ENGINES && supportedDurationsFor(e).includes(requestedDuration)) {
      // KINEO-DURACOES-CURTAS-2026-09-29 — ?duration= curta com um motor que a oferece (Kling 2.5/Veo 15; hollywood 15/30).
      setDuration(requestedDuration as StudioDuration)
    }
    const quickstartChoice = isStandaloneHttpUrl(p) ? null : sp.get('chatgpt_quickstart') // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
    if (isChatGptQuickstartChoice(quickstartChoice)) {
      setChatGptQuickstart(quickstartChoice)
      window.requestAnimationFrame(() => promptRef.current?.focus())
      if (!quickstartReadyTrackedRef.current) {
        quickstartReadyTrackedRef.current = true
        void trackEvent('chatgpt_quickstart_studio_ready', {
          variant: CHATGPT_QUICKSTART_VARIANT,
          input_type: quickstartChoice,
          duration: episodeDurations('seedance').includes(requestedDuration) || requestedDuration === 90
            ? requestedDuration
            : null,
          engine: 'seedance',
        })
      }
    } else {
      setChatGptQuickstart(null)
    }
    // KINEO-AUDIT-CAMPAIGN-2026-08-18: a campanha da landing (nav_mega/
    // engine_tile/hero_engine) atravessa o Studio em vez de virar 'studio_v4'.
    const ic = sp.get('intent_campaign')
    if (ic) campaignRef.current = ic
    const onboardingGoal = sp.get('onboarding_goal')
    if (isOnboardingGoalId(onboardingGoal)) onboardingGoalRef.current = onboardingGoal
  }, [searchSignature])

  // KINEO-VERSAO-60S-2026-10-13 — a volta da "versão de 60 s deste filme". A /checkout/success manda para
  // /studio?film60=1&engine=seedance&duration=60&script_mode=ai (o efeito de URL acima já escolhe motor, duração e modo);
  // aqui o texto do filme sai do bilhete da sessionStorage (nunca da URL) e entra na caixa da ideia. SÓ PREENCHE: nenhum
  // disparo, nenhum gatilho de autostart — a pessoa aperta Create já assinante. ?prompt= explícito vence o bilhete.
  // O bilhete é consumido (removido) para que uma compra futura nesta aba não volte para cá.
  const film60ConsumedRef = useRef(false)
  useEffect(() => {
    const sp = new URLSearchParams(searchSignature)
    if (sp.get('film60') !== '1' || film60ConsumedRef.current) return
    film60ConsumedRef.current = true
    let handoff: ReturnType<typeof readFilm60Handoff> = null
    try {
      handoff = readFilm60Handoff(sessionStorage.getItem(FILM60_HANDOFF_KEY), Date.now())
      sessionStorage.removeItem(FILM60_HANDOFF_KEY)
    } catch { handoff = null }
    const filled = Boolean(handoff?.prompt) && !sp.get('prompt')
    if (filled && handoff) setPrompt(handoff.prompt)
    void trackEvent(FILM60_ARRIVED_EVENT, {
      version: FILM60_VERSION,
      surface: handoff?.surface ?? null,
      video_id: handoff?.videoId ?? null,
      prompt_filled: filled,
      prompt_words: filled && handoff ? handoff.prompt.split(/\s+/).filter(Boolean).length : 0,
    })
  }, [searchSignature])

  // KINEO-STUDIO-PREENCHIDO-1211 — a 1ª chegada da conta nova ao Studio SEM ideia na URL recebe, escrita na caixa e editável, a
  // ideia-exemplo da página por onde ela entrou (o servidor acha a página e decide: conta ≤ 24 h, nenhum filme pronto). SÓ PREENCHE:
  // nada gera, nada analisa, nada debita — o botão com o preço continua sendo o consentimento. Caixa já escrita nunca é trocada.
  // Uma vez por aparelho (STUDIO_PREFILL_DONE_KEY). A impressão grava a página, se já tinha ideia e se preencheu; o clique em
  // gerar com a ideia da página grava STUDIO_PREFILL_GENERATED_EVENT (editada ou não).
  const pagePrefillRef = useRef<{ page: string | null; idea: string } | null>(null)
  const pagePrefillAskedRef = useRef(false)
  useEffect(() => {
    if (pagePrefillAskedRef.current) return
    pagePrefillAskedRef.current = true
    const sp = new URLSearchParams(searchSignature)
    const hadIdea = !chegadaSemIdeia(sp)
    try { if (localStorage.getItem(STUDIO_PREFILL_DONE_KEY)) return } catch { /* sem storage: segue, o servidor ainda decide */ }
    void fetch('/api/me/entry-prefill', { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { page?: unknown; idea?: unknown; language?: unknown } | null) => {
        const page = typeof d?.page === 'string' ? d.page : null
        const idea = typeof d?.idea === 'string' && d.idea.trim() ? d.idea.trim() : null
        if (!page && !idea) return // conta fora da janela (ou leitura que falhou): o Studio fica como sempre, sem medir
        const lang = narrationLanguage(d?.language)
        const preencher = !hadIdea && idea !== null && !(promptRef.current?.value ?? '').trim()
        if (preencher && idea) {
          setPrompt(idea)
          if (lang && !sp.get('language')) setLanguage(lang)
          pagePrefillRef.current = { page, idea }
        }
        try { localStorage.setItem(STUDIO_PREFILL_DONE_KEY, '1') } catch { /* sem storage */ }
        void trackEvent(STUDIO_PREFILL_EVENT, { version: STUDIO_PREENCHIDO_VERSION, page, had_idea: hadIdea, prefilled: preencher, language: preencher ? lang : null })
      })
      .catch(() => { /* sem ideia: o Studio abre vazio, como antes */ })
  }, [searchSignature])
  /** O clique em gerar com a ideia que veio da página (uma vez; editada ou não). Chamado nos dois botões, fora do generate(). */
  const marcarPrefillGerado = () => {
    const pf = pagePrefillRef.current
    if (!pf || !prompt.trim() || isStandaloneHttpUrl(prompt)) return
    pagePrefillRef.current = null
    void trackEvent(STUDIO_PREFILL_GENERATED_EVENT, { version: STUDIO_PREENCHIDO_VERSION, page: pf.page, edited: prompt.trim() !== pf.idea })
  }

  // KINEO-FLUXO-NOVO-2026-09-25 — Peça A (fundador, 25/09): "Vídeo → /studio direto na caixa da ideia". Toda chegada
  // põe o cursor na caixa da ideia, SÓ com ponteiro fino (mouse/trackpad): no celular o foco abriria o teclado por cima
  // da tela. Não rouba o foco de quem já está em outro campo, não rola a página, e deixa a revisão de série e o atalho do
  // ChatGPT com o foco que eles já dão. ?focus=idea é a chegada pela saída "Next film" do filme pronto
  // (lib/growth/filmReadyExits.ts): grava a chegada para medir quem de fato pousou aqui e se o cursor entrou.
  useEffect(() => {
    const sp = new URLSearchParams(searchSignature)
    if (isStudioSeriesReview(sp) || isChatGptQuickstartChoice(sp.get('chatgpt_quickstart'))) return
    const ponteiroFino = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches
    const vindoDoFilmePronto = sp.get('focus') === 'idea'
    const frame = window.requestAnimationFrame(() => {
      const caixa = promptRef.current
      const ativo = document.activeElement
      const livre = !ativo || ativo === document.body
      if (ponteiroFino && caixa && livre) caixa.focus({ preventScroll: true })
      if (vindoDoFilmePronto) {
        void trackEvent('film_ready_next_film_arrived', {
          version: 'film_ready_exits_v1',
          focused: Boolean(caixa) && document.activeElement === caixa,
          pointer_fine: ponteiroFino,
        })
      }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [searchSignature])

  const kling4Availability = useKling4PaidAvailability()
  const eng = useMemo(() => {
    const selected = ENGINES.find((e) => e.key === engine)!
    const name = kling4PaidName(kling4Availability)
    return selected.key === 'hollywood' ? { ...selected, name, icon: name === 'Kling 4.0' ? 'K4' : 'K3', desc: kling4Availability?.paidLive ? KLING4_PAID_COPY.directed : selected.desc } : selected
  }, [engine, kling4Availability])
  useEffect(() => { if (engine === 'hollywood' && kling4Availability?.paidLive && ![15, 30, 60].includes(duration)) setDuration(60) }, [engine, duration, kling4Availability?.paidLive])
  // KINEO1-AVISO-DESENHO-2026-09-18 — ver lib/growth/kineo1FitNotice.ts. A decisão é pura; a tela só a executa.
  const kineo1Fit = useMemo(() => decideKineo1FitNotice({ engine, text: prompt }), [engine, prompt])
  // KINEO-RECUSA-ANTES-DE-COBRAR-2026-09-18 — decisão pura (lib/contentPolicy/sexualContent.ts); a tela só a executa.
  const refusalStreak = useRef(0)
  const sexualRefusal = useMemo(() => decideSexualContentRefusal(prompt.replace(/\r\n?/g, '\n')), [prompt])
  const [sexualRefusalShown, setSexualRefusalShown] = useState(false)
  const [kineo1FitKept, setKineo1FitKept] = useState(false)
  const kineo1FitShownRef = useRef(false)
  useEffect(() => {
    if (!kineo1Fit.show || kineo1FitKept || kineo1FitShownRef.current) return
    kineo1FitShownRef.current = true
    void trackEvent('kineo1_fit_notice_shown', { version: kineo1Fit.version, reason: kineo1Fit.reason })
  }, [kineo1Fit.show, kineo1Fit.version, kineo1Fit.reason, kineo1FitKept])
  // Um cálculo só, usado no preço, no botão e no aviso — para os três nunca
  // discordarem entre si (foi assim que a tela e o servidor divergiram ontem).
  // KINEO-ESTRELA-DO-FILME-2026-09-29 — com a estrela ligada (flag + motor com âncora + ≥1 foto pronta + autorização), a sobretaxa
  // entra NO MESMO número do preço, do botão e do aviso de saldo: é a MESMA função (estrelaSobretaxa) que o servidor soma antes do débito.
  const estrelaFotosProntas = estrelaFotos.filter((f) => f.path).map((f) => f.path as string)
  const estrelaNoMotor = estrelaDisponivelNoMotor(eng.key)
  const estrelaLigada = estrelaOk && scriptMode !== 'clip' && estrelaNoMotor && estrelaConsent && estrelaFotosProntas.length > 0
  const estrelaCr = estrelaLigada ? estrelaSobretaxa(eng.key, duration) : 0
  const estrelaEnviando = estrelaFotos.some((f) => f.uploading)
  const shortStandard = scriptMode !== 'clip' && !estrelaLigada && !estrelaEnviando ? publicStandardShortFilmLabel(duration, aspect) : null
  const standardSelected = engine === 'seedance' && shortStandard !== null
  const engineName = standardSelected ? 'Standard' : eng.name
  const engineIcon = standardSelected ? 'AI' : eng.icon
  const shortOffer = standardSelected && contaPaga && trialOn !== true ? shortStandard : null
  useEffect(() => {
    const avoidDefaultH3 = episodeHandoff || (siteNovoActive && ASSINANTE_SEM_H3_0712 === 'public' && !userPickedEngineRef.current)
    if (!episodeOrigin && avoidDefaultH3 && engine === 'seedance' && !shortStandard && !(review?.setup ?? review?.choice)) {
      setEngine('hollywood')
    }
  }, [episodeOrigin, episodeHandoff, siteNovoActive, engine, shortStandard, review?.setup, review?.choice])
  const cost = engine === 'hollywood' && kling4Availability?.paidLive ? (estrelaCr === 0 && kling4PromoZeroCredits(kling4Availability, duration) ? 0 : kling4PaidCredits([15, 30, 60].includes(duration) ? duration : 60) + estrelaCr) : creditCostForDuration(ENGINE_QUALITY[eng.key] ?? 'cinematic_ai', true, duration) + estrelaCr

  // ═══ KINEO-PRECO-VISIVEL-2026-09-02 — O SALDO EM FILMES ═══════════════════
  // O buraco que nenhum dos nove concorrentes auditados preenche: Higgsfield e
  // Runway traduzem crédito→vídeo só na PÁGINA DE PREÇOS (para vender plano),
  // nunca ao lado do saldo dentro do editor. Aqui a conta é feita para a pessoa,
  // na duração que ELA escolheu, motor a motor. Custo idêntico ao do servidor:
  // mesma função `creditCostForDuration` que debita.
  // KINEO-SEEDANCE-15S-2026-09-29 (revisão E2a) — com o Seedance em 15 s, os OUTROS cards não existem a 15 s: ao clicar,
  // o efeito abaixo sobe para 35. O card precifica na duração que o motor vai de fato receber (Kling 3 "38 cr" a 15 s
  // virava 88 cr no clique).
  // KINEO-DURACOES-CURTAS-2026-09-29 — as durações CURTAS (abaixo de 35) que este card oferece: o Seedance com o interruptor dele
  // (SEEDANCE_15S_PUBLIC), os outros pela tabela do servidor (lib/durationByEngine supportedDurationsFor) com DURACOES_CURTAS_PUBLIC.
  const curtasDoMotor = (key: EngineKey): number[] =>
    key === 'hollywood' && kling4Availability?.paidLive ? [15, 30] : (key === 'seedance' ? (seedance15Ok ? [...supportedDurationsFor('seedance')] : []) : [...supportedDurationsFor(key, { curtas: curtasOk })]).filter((d) => d < MIN_DURATION_ALL_ENGINES)
  // KINEO-DURACOES-CURTAS-2026-09-29 — o card precifica na duração que o motor vai de fato receber: a curta que ele oferece, ou 35+.
  const duracaoDoCard = (key: EngineKey): number => (key === 'seedance' || curtasDoMotor(key).includes(duration) ? duration : Math.max(duration, MIN_DURATION_ALL_ENGINES))
  const engineCost = (key: EngineKey) =>
    key === 'hollywood' && kling4Availability?.paidLive ? kling4PaidCredits([15, 30, 60].includes(duracaoDoCard(key)) ? duracaoDoCard(key) : 60) : creditCostForDuration(ENGINE_QUALITY[key] ?? 'cinematic_ai', true, duracaoDoCard(key))
  const engineCostLabel = (key: EngineKey) => {
    const c = key === 'hollywood' && kling4PromoZeroCredits(kling4Availability, duracaoDoCard(key)) ? 0 : engineCost(key)
    return c <= 0 ? '0 cr' : `${c} cr`
  }
  // ═══ KINEO-DEGRAU-35S-2026-09-22 — o melhor motor não cabia no bolso de quem chega ═══
  // Medido 21/09 (30 d): Veo 3.1 = nota 90 do juiz e 1 pessoa externa; a 60 s custa 100 cr num Starter de 60 e num
  // trial de 10. O seletor precifica na duração escolhida (60 s por padrão) e dizia "not enough credits" — sem contar
  // que a 35 s (59 cr) o filme cabe. Fundador (22/09: "pode ir nas três primeiras"): mostrar o degrau que cabe, em
  // qualquer motor cujo custo na duração atual passa do saldo mas cabe numa duração menor do seletor.
  // KINEO-SEEDANCE-15S-2026-09-29 — no Seedance (com o interruptor) o degrau desce até 15 s (7 cr, cabe no trial de 10).
  const stepDownFor = (key: EngineKey): { seconds: StudioDuration; cost: number } | null => {
    if (balance === null) return null
    const c = engineCost(key)
    if (c <= 0 || balance >= c) return null
    // KINEO-DURACOES-CURTAS-2026-09-29 — o degrau desce até as curtas que o card oferece (Seedance 15 com o interruptor dele;
    // Kling 2.5/Veo 15 e hollywood 30/15 com DURACOES_CURTAS_PUBLIC), da maior para a menor.
    const degraus: readonly StudioDuration[] = key === 'seedance'
      ? STANDARD_DURATIONS.filter(d => d !== 15 || seedance15Ok).reverse()
      : key === 'hollywood' && kling4Availability?.paidLive ? [60, 30, 15] : [60, 35, ...curtasDoMotor(key).sort((a, b) => b - a)] as StudioDuration[]
    for (const d of degraus) {
      if (d >= duracaoDoCard(key)) continue
      const cost = key === 'hollywood' && kling4Availability?.paidLive ? kling4PaidCredits(d) : creditCostForDuration(ENGINE_QUALITY[key] ?? 'cinematic_ai', true, d)
      if (cost > 0 && cost <= balance) return { seconds: d, cost }
    }
    return null
  }
  /** "12 films with your credits" — vazio enquanto o saldo não chegou. */
  const filmsLabel = (key: EngineKey) => {
    if (balance === null) return ''
    const c = engineCost(key)
    if (c <= 0) return 'free on your plan'
    const n = Math.floor(balance / c)
    if (n <= 0) return `not enough credits — you have ${balance}`
    return `${n} film${n === 1 ? '' : 's'} with your ${balance} credits`
  }

  // KINEO-SEEDANCE-15S-2026-09-29 — trocar de motor estando em 15 s volta para 35 s (o servidor recusaria o 15 fora do Seedance).
  // KINEO-DURACOES-CURTAS-2026-09-29 — agora: volta para 35 s só se o motor novo NÃO oferece a duração curta atual (Kling 2.5/Veo
  // guardam o 15; hollywood guarda 15 e 30).
  useEffect(() => {
    if (engine !== 'seedance' && duration < MIN_DURATION_ALL_ENGINES && !curtasDoMotor(engine).includes(duration)) setDuration(MIN_DURATION_ALL_ENGINES as 35)
  }, [engine]) // eslint-disable-line react-hooks/exhaustive-deps
  // KINEO-STUDIO-DURACAO-SALDO-1510 ▼ — a duração que o saldo PAGA, antes do clique (regra pura em lib/growth/duracaoPeloSaldo.ts).
  // A régua de entrada acima roda uma vez; esta roda sempre que saldo, motor, conta ou a própria duração mudam (a ?duration= de
  // um router.push — o atalho do ChatGPT manda 60/35 — chegava DEPOIS dela e a pessoa só via a parede no clique). Só desce,
  // só para conta que comprovadamente não paga, e nunca por cima de uma escolha feita com a mão NESTE motor (os botões de
  // duração marcam a escolha no onClickCapture; o onClick deles segue o de sempre).
  const duracaoExplicitaRef = useRef<string | null>(null) // o motor em que a pessoa escolheu a duração com a mão
  const [duracaoAjustada, setDuracaoAjustada] = useState<{ engine: string; de: number; para: number } | null>(null)
  const marcarEscolhaDeDuracao = () => { duracaoExplicitaRef.current = engine; setDuracaoAjustada(null) }
  const reviewLanguageBlocked = engine === 'hollywood' && !isHollywoodLanguage(language)
  const reviewFormatBlocked = engine === 'hollywood' && kling4Availability?.paidLive && (aspect !== '9:16' || estrelaLigada)
  const reviewDialogue = !!review && voiceMode === 'characters' && scriptMode === 'ai'
  const reviewOptions = (review || episodeOrigin) && isPublicFilmEngine(engine)
    ? engine === 'hollywood' && (kling4Availability === null || reviewLanguageBlocked || reviewFormatBlocked) ? []
      : publicFilmDurations([...new Set(engine === 'seedance'
        ? episodeDurations(engine).filter(d => d !== 15 || seedance15Ok)
        : kling4Availability?.paidLive ? episodeDurations(engine) : [...curtasDoMotor(engine), 60].filter(d => episodeDurations(engine).includes(d)))]).filter(seconds => !reviewDialogue || seconds === 15).sort((a, b) => a - b)
    : []
  // O escritor adapta a história inteira. Só a narração é cronometrada pela leitura.
  const reviewSpeech = reviewDialogue ? (prompt.trim() ? 15 : 0)
    : review && parseUserScript(prompt).narration.trim() ? speechSecondsOfScript(ENGINE_QUALITY[engine], prompt).seconds : 0
  const creditsMissing = balance === null ? 0 : (scriptMode === 'clip' ? CLIP_CREDITS : cost) - balance
  const affordableStandard = creditsMissing > 0 && engine === 'hollywood' && shortStandard !== null &&
    curtasDoMotor('seedance').includes(duration) && estrelaFotos.length === 0 &&
    (!voiceMode || voiceMode === 'narrator') &&
    (scriptMode !== 'verbatim' || speechSecondsOfScript(ENGINE_QUALITY.seedance, prompt).seconds <= duration) &&
    balance !== null && engineCost('seedance') <= balance
  const reviewChoice = review?.choice ?? null
  const reviewSelection = review?.setup ?? reviewChoice
  const reviewEngineName = engine === 'seedance' ? 'Standard' : engineName
  const liveReviewSetup: EpisodeReviewSetup | null = isPublicFilmEngine(engine) && scriptMode !== 'clip'
    ? { engine, seconds: duration, scriptMode, aspect, language, ...(voiceMode ? { voiceMode } : {}) } : null
  const reviewConfirmed = !!reviewChoice && reviewChoice.engine === engine && reviewChoice.seconds === duration &&
    !!liveReviewSetup && sameEpisodeReviewSetup(review?.setup, liveReviewSetup) && review?.script === prompt &&
    review?.confirmedEngine === reviewEngineName &&
    reviewOptions.includes(duration) && reviewSpeech > 0 && reviewSpeech <= duration

  const reviewOptionAvailable = !!reviewSelection && reviewOptions.includes(reviewSelection.seconds)
  const reviewRestored = useRef<EpisodeReviewDraft | null>(null)
  useEffect(() => {
    if (!review || !reviewSelection || reviewRestored.current === review || reviewSelection.engine !== engine || !reviewOptionAvailable) return
    reviewRestored.current = review
    duracaoExplicitaRef.current = engine
    setDuration(reviewSelection.seconds as StudioDuration)
  }, [review, reviewSelection, engine, reviewOptionAvailable])

  function editReview(patch: Partial<EpisodeReviewSetup> = {}, script = prompt) {
    if (!review || !liveReviewSetup) return
    // Keep a saved request when availability prevents applying it.
    const requested = review.setup?.engine === engine && !reviewOptionAvailable ? review.setup.seconds : duration
    const draft = reviseEpisodeReview(review, script, { ...liveReviewSetup, seconds: requested, ...patch })
    if (draft === review) return
    setReviewStorageError(!saveEpisodeReview(draft))
    reviewRestored.current = draft
    setReviewDraft(draft)
  }

  function pickStudioEngine(next: EngineKey, seconds?: StudioDuration) {
    if (seconds === undefined || review) userPickedEngineRef.current = true
    // An explicit engine change must save the same duration as the price card.
    const requested = seconds ?? duration
    const selected = next === 'hollywood' && kling4Availability?.paidLive && !episodeDurations(next).includes(requested)
      ? 60 : requested
    setEngine(next)
    if (selected !== duration) setDuration(selected)
    if (review && isPublicFilmEngine(next)) editReview({ engine: next, seconds: selected })
    setPickerOpen(false)
  }

  function pickStudioDuration(seconds: StudioDuration) {
    setDuration(seconds)
    editReview({ seconds })
  }

  function confirmEpisode(seconds: number) {
    if (!review || !liveReviewSetup || !reviewOptions.includes(seconds) || reviewSpeech <= 0 || reviewSpeech > seconds) return
    const setup = { ...liveReviewSetup, seconds }
    const draft = { ...review, script: prompt, setup, choice: setup, confirmedEngine: reviewEngineName }
    if (!saveEpisodeReview(draft)) { setReviewStorageError(true); return }
    setReviewStorageError(false)
    reviewRestored.current = draft
    setReviewDraft(draft)
    userPickedEngineRef.current = true
    marcarEscolhaDeDuracao()
    setDuration(seconds as StudioDuration)
  }

  function openEpisodePlans(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!review || !reviewConfirmed || !saveEpisodeReview(review)) {
      event.preventDefault()
      setReviewStorageError(true)
      return
    }
  }
  useEffect(() => {
    // Continuations must keep the selected timing, even with a low balance.
    if (episodeOrigin || !flagsProntas || scriptMode === 'clip' || estrelaLigada) return
    const r = duracaoQueOSaldoPaga({
      atual: duration,
      opcoes: engine === 'seedance' ? episodeDurations(engine).filter(d => d !== 15 || seedance15Ok) : engine === 'hollywood' && kling4Availability?.paidLive ? [15, 30, 60] : [...publicFilmDurations(curtasDoMotor(engine)), MIN_DURATION_ALL_ENGINES, 60],
      saldo: balance,
      paga: contaPaga,
      escolhaExplicita: duracaoExplicitaRef.current === engine,
      custo: (s) => creditCostForDuration(ENGINE_QUALITY[engine] ?? 'cinematic_ai', true, s),
    })
    if (!r.mudou) return
    setDuration(r.duracao as StudioDuration)
    setDuracaoAjustada({ engine, de: r.de, para: r.duracao })
    void trackEvent(DURACAO_PELO_SALDO_EVENT, { engine, from: r.de, to: r.duracao, balance, from_cost: r.custoDe, to_cost: r.custoPara, version: DURACAO_PELO_SALDO_VERSION })
  }, [episodeOrigin, flagsProntas, balance, engine, duration, contaPaga, seedance15Ok, curtasOk, scriptMode, estrelaLigada]) // eslint-disable-line react-hooks/exhaustive-deps
  const notaDuracaoAjustada = duracaoAjustada && duracaoAjustada.engine === engine && duracaoAjustada.para === duration && balance !== null && scriptMode !== 'clip'
    ? notaDaDuracaoPeloSaldo({ engine, para: duration, saldo: balance, segundosDoFilmeGratis: SEEDANCE_SHORT_SECONDS })
    : null
  // KINEO-STUDIO-DURACAO-SALDO-1510 ▲

  // KINEO-DEGRAU-35S: impressão medida no mesmo gatilho do clique (picker aberto), com os degraus oferecidos.
  useEffect(() => {
    if (!pickerOpen || balance === null) return
    const steps = ENGINES.filter((e) => isPublicFilmEngine(e.key) && !e.paused).map((e) => ({ engine: e.key, step: stepDownFor(e.key) })).filter((s) => s.step).map((s) => ({ engine: s.engine, to: s.step!.seconds, cost: s.step!.cost }))
    if (steps.length) void trackEvent('studio_shorter_step_shown', { duration, balance, steps })
  }, [pickerOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  const finalPrompt = useMemo(() => {
    const p = CAMERA_PRESETS.find((c) => c.key === preset)
    return p && prompt.trim() ? `${prompt.trim()}\n\n[camera: ${p.prompt}]` : prompt.trim()
  }, [prompt, preset])
  const restoredStyle = prompt.trim() === searchParams.get('prompt')?.trim() ? previewStyle(searchParams.get('preview_style')) : undefined
  const voiceAvailable = Boolean(voiceMode) && engine === 'seedance' && aspect === '9:16' && characterVoiceAvailable(duration, language, finalPrompt + '\n' + previewStyleCue(restoredStyle), filmLook, false, '', cartoonTalk)
  useEffect(() => {
    if (!CHECKOUT_EDITOR_RETURN_1112 || !episodeActor || scriptMode === 'clip' || reviewParent) return
    const ownerId = episodeActor
    const filmScriptMode = scriptMode
    function keepForPricing(event: MouseEvent) {
      if (!editorPricingLink(event)) return
      clearEditorCheckout()
      if (!finalPrompt) return
      try {
        sessionStorage.setItem(CARD_ENTRY_DRAFT_KEY, serializeCardEntryDraft({
          ownerId, prompt: finalPrompt, quality: engine === 'fast' ? 'fast' : 'cinematic_ai',
          duration, mode: engine === 'fast' ? 'fast' : 'cinematic_ai', engine, aspect, language, scriptMode: filmScriptMode,
          look: filmLook, ...(filmLookChanged && { look_changed: true }), publicLookEntry: publicQuickstartLook || searchParams.get('look_source') === 'create_film',
          voiceMode, previewStyle: restoredStyle, at: Date.now(),
        }))
      } catch { /* The pricing link still works without browser storage. */ }
    }
    document.addEventListener('click', keepForPricing, true)
    return () => document.removeEventListener('click', keepForPricing, true)
  }, [episodeActor, finalPrompt, duration, engine, aspect, language, scriptMode, filmLook, filmLookChanged, publicQuickstartLook, searchParams, voiceMode, restoredStyle, reviewParent])

  // KINEO-STUDIO-ONECLICK-2026-08-17 (degrau 2): o clique AQUI e o
  // consentimento de gasto — o usuario viu motor + custo e apertou Generate.
  // Token de uso unico via sessionStorage (mesma origem, 2 min de validade)
  // autoriza o /generate a disparar o render sozinho ao fim da analise; a
  // chegada ja roda ?autoanalyze=1 (primitivo do Viral Now). Resultado: UM
  // clique no Studio → analise → render → filme, sem parada na tela antiga.
  // KINEO-STUDIO-TETO-VISIVEL-2026-09-02 (sprint-assinaturas #9) — o teto do
  // /api/analyze-idea (5.000) medido AQUI, no texto que a pessoa ve, e nao na
  // tela seguinte. O [camera: ...] do preset conta, porque viaja junto.
  // KINEO-ROTEIRO-LONGO-NAO-E-ERRO-2026-09-08 — o teto medido AQUI passa a ser
  // o do MODO. Antes a tela cobrava a regua de roteiro (5.000) tambem de quem
  // escolheu "Let AI structure my text", onde o texto e materia-prima e nao
  // narracao — e travava o botao Generate com a unica saida de CORTAR o texto
  // da pessoa. Medido em 5 dias: 10 pessoas bateram 444 vezes, 1 apertou o
  // corte, 3 nunca fizeram filme nenhum. Mesma funcao que o servidor cobra.
  const promptMax = useMemo(() => analyzePromptMaxChars(scriptMode), [scriptMode])
  const limit = useMemo(() => promptLimitState(finalPrompt, promptMax), [finalPrompt, promptMax])
  // KINEO-1-COERENCIA-2026-09-16 — a pílula sozinha ("The unsolved mystery of") não despacha: o servidor recusaria
  // e, antes disso, o roteirista inventaria a história (caso wisadot849 18:43). O botão espera a frase inteira.
  const bareStarter = scriptMode !== 'clip' && isBareStarter(prompt)
  const limitTrackedRef = useRef<number | null>(null)
  useEffect(() => {
    if (!limit.over || limitTrackedRef.current === limit.length) return
    limitTrackedRef.current = limit.length
    void trackEvent('studio_prompt_over_limit_shown', {
      prompt_len: limit.length,
      limit: limit.max,
      excess: limit.excess,
      script_mode: scriptMode,
      chatgpt_quickstart: chatGptQuickstart,
    })
  }, [limit, scriptMode, chatGptQuickstart])
  const trimToFit = () => {
    // O sufixo [camera: ...] do preset viaja junto e conta no teto: o corte
    // deixa espaco para ele, senao o botao continuaria travado depois do clique.
    const suffixLen = Math.max(0, finalPrompt.length - prompt.trim().length)
    const r = trimPromptToLimit(prompt, limit.max - suffixLen)
    if (r.removed <= 0) return
    setPrompt(r.text)
    void trackEvent('studio_prompt_trimmed_to_limit', {
      removed: r.removed,
      boundary: r.boundary,
      script_mode: scriptMode,
      chatgpt_quickstart: chatGptQuickstart,
    })
    window.requestAnimationFrame(() => {
      const el = promptRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
      el.scrollTop = el.scrollHeight
    })
  }

  // KINEO-TRES-MODOS-2026-09-11 — fluxo do clipe: submit → poll a cada 5 s
  // (até 8 min) → mostra o mp4. Nada de analyze-idea, nada de compose.
  const pollClip = (renderId: string, startedAt: number) => {
    if (clipPollRef.current) clearTimeout(clipPollRef.current)
    clipPollRef.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/clip-status?render_id=${encodeURIComponent(renderId)}`, { cache: 'no-store' })
        const j = await r.json() as { status?: string; video_url?: string | null; error?: string }
        if (j.status === 'done' && j.video_url) { setClipState({ phase: 'done', renderId, url: j.video_url }); void trackEvent('clip_delivered_seen', { render_id: renderId, ms: Date.now() - startedAt }); return }
        if (j.status === 'failed') { setClipState({ phase: 'failed', renderId, error: j.error || 'The clip could not be rendered. Your credits are back.' }); return }
      } catch {}
      if (Date.now() - startedAt > 8 * 60_000) { setClipState({ phase: 'failed', renderId, error: 'The clip is taking longer than usual. It will appear in Library when ready.' }); return }
      pollClip(renderId, startedAt)
    }, 5000)
  }
  const generateClip = async () => {
    if (isStandaloneHttpUrl(prompt)) { promptRef.current?.focus(); return } // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
    if (!prompt.trim() || clipState.phase === 'submitting' || clipState.phase === 'rendering') return
    const startedAt = Date.now()
    setClipState({ phase: 'submitting', startedAt })
    void trackEvent('clip_generate_clicked', { seconds: clipSeconds, aspect, chars: prompt.trim().length })
    try {
      const r = await fetch('/api/generate-clip', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: prompt.trim(), seconds: clipSeconds, aspect }) })
      const j = await r.json() as { render_id?: string; error?: string; insufficient?: boolean }
      if (!r.ok || !j.render_id) { setClipState({ phase: 'failed', error: j.error || 'Could not start the clip.', noCredits: r.status === 402 }); return }
      setClipState({ phase: 'rendering', renderId: j.render_id, startedAt })
      pollClip(j.render_id, startedAt)
    } catch {
      setClipState({ phase: 'failed', error: 'Network error. Nothing was charged.' })
    }
  }
  useEffect(() => () => { if (clipPollRef.current) clearTimeout(clipPollRef.current) }, [])
  // KINEO-CLIPE-NO-STUDIO-0311 — o aviso de venda some quando ela muda o texto; o de filme fica até ela voltar ao modo clipe.
  useEffect(() => { if (clipDesvio === 'venda') setClipDesvio(null) }, [prompt])
  useEffect(() => { if (scriptMode === 'clip' && clipDesvio === 'filme') setClipDesvio(null) }, [scriptMode])
  // VARREDURA-LIMITES-2026-09-23 — entrou no modo clipe com 4:5 escolhido: volta ao 9:16 VISÍVEL em vez de trocar escondido no servidor.
  useEffect(() => { if (scriptMode === 'clip' && !(CLIP_ASPECTS as readonly string[]).includes(aspect)) setAspect('9:16') }, [scriptMode, aspect])

  // ═══ KINEO-ESTRELA-DO-FILME-2026-09-29 — upload das fotos da estrela: a MESMA rota e as mesmas regras da foto de referência do /images
  // (JPG/PNG/WEBP, ≤ 10 MB, reduzida a ≤ 2048 px no navegador, `rights=true` só com a caixa marcada; o servidor modera e guarda na pasta
  // da conta e devolve só o caminho). Até 3 fotos.
  const addEstrelaFotos = async (list: FileList | null) => {
    const files = Array.from(list ?? []).slice(0, Math.max(0, 3 - estrelaFotos.length))
    if (!estrelaConsent || files.length === 0) return
    setEstrelaErro(null)
    for (const file of files) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setEstrelaErro(t('Only JPG, PNG or WEBP photos.')); continue }
      if (file.size > 10 * 1024 * 1024) { setEstrelaErro(t('Photo is too large — max 10 MB.')); continue }
      const key = `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const preview = URL.createObjectURL(file)
      setEstrelaFotos((xs) => [...xs, { key, path: null, preview, uploading: true }])
      try {
        const path = await uploadFilmStarReference(file, estrelaCopy(idiomaDaTela, 'uploadFailed'))
        setEstrelaFotos((xs) => xs.map((x) => (x.key === key ? { ...x, path, uploading: false } : x)))
        void trackEvent('studio_estrela_photo_added', { count: estrelaFotos.length + 1 })
      } catch (e) {
        URL.revokeObjectURL(preview)
        setEstrelaFotos((xs) => xs.filter((x) => x.key !== key))
        setEstrelaErro(e instanceof Error ? e.message : estrelaCopy(idiomaDaTela, 'uploadFailed'))
      }
    }
  }
  // KINEO-ESTRELA-DO-FILME-2026-09-29 — o pedido da estrela viaja pela sessionStorage (mesma origem), NUNCA pela URL, sempre em
  // sincronia com a tela: com a estrela ligada, os CAMINHOS prontos + a autorização + o motor/duração/texto que o preço mostrou;
  // desligada, a chave some. O generate() de sempre fica intocado. O /studio/create só usa o pedido se motor, duração e texto
  // da URL forem os mesmos, apaga ao ler, e o servidor confere dono, autorização, interruptor e motor de novo.
  const estrelaAssinatura = estrelaFotosProntas.join('|')
  useEffect(() => {
    try {
      if (estrelaLigada) sessionStorage.setItem('kineo:studio:estrela:v1', JSON.stringify({ t: Date.now(), engine, duration, prompt: finalPrompt, paths: estrelaFotosProntas, consent: true }))
      else sessionStorage.removeItem('kineo:studio:estrela:v1')
    } catch {}
  }, [estrelaLigada, engine, duration, finalPrompt, estrelaAssinatura]) // eslint-disable-line react-hooks/exhaustive-deps
  const removeEstrelaFoto = (key: string) => {
    setEstrelaFotos((xs) => {
      const gone = xs.find((x) => x.key === key)
      if (gone) URL.revokeObjectURL(gone.preview)
      return xs.filter((x) => x.key !== key)
    })
  }

  // ROTEIRO-LONGO-2312 — o roteiro próprio que não cabe para aqui, com o preço e a saída, antes de navegar e do plano de cenas.
  const dicaDoRoteiro = useDicaDoRoteiro(), roteiroCopy = useRoteiroCopy()
  const [roteiroLongo, setRoteiroLongo] = useState<LimiteDoRoteiro | null>(null)
  const [encurtando, setEncurtando] = useState(false)
  const [parte2SemGuarda, setParte2SemGuarda] = useState(false)
  const seguirComRef = useRef<{ texto: string; duracao: number } | null>(null)
  const medirRoteiro = (): LimiteDoRoteiro | null => {
    if (scriptMode !== 'verbatim' || !isPublicFilmEngine(engine) || (engine === 'hollywood' && (!kling4Availability || kling4Availability.paidLive))) return null // Kling 4.0 tem régua própria no servidor
    if (voiceMode === 'characters') return null
    return limiteDoRoteiro({
      script: prompt, engine, duration, saldo: balance,
      language: linguaDoRoteiro({ hint: language, explicita: linguaTocadaRef.current, texto: finalPrompt, motor: engine }).language,
      opcoes: engine === 'seedance' ? episodeDurations(engine).filter(d => d !== SEEDANCE_SHORT_SECONDS || seedance15Ok) : [...publicFilmDurations(curtasDoMotor(engine)), MIN_DURATION_ALL_ENGINES, MAX_NEW_FILM_SECONDS],
      custo: s => creditCostForDuration(ENGINE_QUALITY[engine] ?? 'cinematic_ai', true, s) + (estrelaLigada ? estrelaSobretaxa(engine, s) : 0),
    })
  }
  const limiteAoEncurtar = encurtando ? medirRoteiro() : null
  const seguirComRoteiro = () => {
    const l = roteiroLongo
    if (!l) return
    setRoteiroLongo(null)
    if (l.tipo === 'divide' && !guardarParte2(episodeActor, l.parte1, {
      text: l.parte2, engine, duration: l.segundosDaParte2, aspect, language: linguaTocadaRef.current ? language : 'auto', verbatim: true, dialogue: null, ...(filmLook ? { look: filmLook, ...(filmLookChanged && { look_changed: true }) } : {}) })) {
      setParte2SemGuarda(true)
      return
    }
    const proximo = l.tipo === 'divide' ? l.parte1 : prompt
    seguirComRef.current = { texto: proximo, duracao: l.segundos }
    setEncurtando(false)
    duracaoExplicitaRef.current = engine
    setDuracaoAjustada(null)
    setPrompt(proximo)
    setDuration(l.segundos as StudioDuration)
  }
  useEffect(() => {
    const s = seguirComRef.current
    if (!s || s.texto !== prompt || s.duracao !== duration) return
    seguirComRef.current = null
    generate()
  })

  const generate = () => {
    if (reviewParent && !reviewConfirmed) return
    if (isStandaloneHttpUrl(prompt)) { promptRef.current?.focus(); return } // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — before camera suffix, navigation and the consent token.
    // Antes do clipe e do filme. Uma edição não encerra uma sequência de recusas.
    if (sexualRefusal.refuse) {
      setSexualRefusalShown(true)
      selectRefusedWord(promptRef.current, sexualRefusal.match)
      void trackEvent('sexual_content_refused_client', refusalEvent(sexualRefusal, 'studio', ++refusalStreak.current))
      return
    }
    refusalStreak.current = 0
    if (scriptMode === 'clip') {
      if (limit.over) return
      // KINEO-CLIPE-NO-STUDIO-0311 — desviar uma venda sem foto ou um roteiro longo antes de gastar.
      const desvio = decidirClipeNoStudio(prompt)
      if (desvio !== 'clipe') {
        setClipDesvio(desvio)
        if (desvio === 'filme') setScriptMode('ai')
        void trackEvent(CLIPE_NO_STUDIO_EVENTOS[desvio], { chars: prompt.trim().length, version: CLIPE_NO_STUDIO_VERSION })
        return
      }
      void generateClip()
      return
    }
    // Nunca navegar com um texto que o /studio/create vai recusar sem rede:
    // a pessoa veria o erro numa caixa que nao deixa editar o excedente.
    if (limit.over || duration > MAX_NEW_FILM_SECONDS || !isPublicFilmEngine(engine)) return
    // KINEO-1-COERENCIA-2026-09-16 — a pílula sozinha não navega: o servidor recusaria (400) e, antes, o roteirista
    // inventaria a história. A dica já está sob a caixa; aqui só devolvemos o foco para a pessoa completar.
    if (bareStarter) { promptRef.current?.focus(); return }
    const limiteDoTexto = typeof adiarMedida0101 === 'function' && voiceMode !== 'characters' &&
      adiarMedida0101(episodeActor, engine, duration, finalPrompt) ? null : medirRoteiro()
    if (limiteDoTexto) { setParte2SemGuarda(false); setRoteiroLongo(limiteDoTexto); return }
    try {
      sessionStorage.setItem('kineo:studio:go:v1', JSON.stringify({ t: Date.now(), engine, prompt: finalPrompt, language }))
    } catch {}
    const q = new URLSearchParams({ engine, prompt: finalPrompt, duration: String(duration), script_mode: scriptMode, autoanalyze: '1', studio: '1', intent_campaign: campaignRef.current })
    const { voice_mode } = voiceModeFields(voiceMode)
    if (restoredStyle) q.set('preview_style', restoredStyle)
    if (voice_mode) q.set('voice_mode', voice_mode)
    if (filmLook) {
      q.set('look', filmLook)
      if (filmLookChanged) q.set('look_changed', '1')
      if (publicQuickstartLook || searchParams.get('look_source') === 'create_film') q.set('look_source', 'create_film')
      void trackEvent('studio_film_style_submitted', { initial_look: initialFilmLook, chosen_look: filmLook, changed: filmLookChanged })
    }
    // [TRAVA 8.2 — vai do fundador 13/10 'tudo sim nos 3 consertos'] (CONSERTO 1) — o Gerar com uma duração que o // KINEO-PRIMEIRO-FILME-2026-10-13
    // saldo do teste não paga (mas paga o filme grátis de 15 s do Seedance 1.5) despacha os 15 s, com a duração pedida // KINEO-PRIMEIRO-FILME-2026-10-13
    // em free_film_from (a nota honesta do /studio/create lê daqui). Mesma regra pura do servidor // KINEO-PRIMEIRO-FILME-2026-10-13
    // (lib/growth/descidaFilmeGratis.ts); com a estrela ligada, nada muda (o preço dela é outro). // KINEO-PRIMEIRO-FILME-2026-10-13
    const descida = estrelaLigada || episodeOrigin ? null : decidirDescidaFilmeGratis({ engine, requestedSeconds: duration, balance, paid: contaPaga, freeFilmEntitled: trialOn === true, shortSeconds: SEEDANCE_SHORT_SECONDS, shortVisible: seedance15Ok, custoSeedance }) // KINEO-PRIMEIRO-FILME-2026-10-13
    if (descida?.descer && descida.para !== null && descida.de !== null) { q.set('duration', String(descida.para)); q.set(DESCIDA_FILME_GRATIS_PARAM, String(descida.de)); void trackEvent(DESCIDA_FILME_GRATIS_EVENT, { surface: 'studio_button', requested_seconds: descida.de, to_seconds: descida.para, balance, requested_cost: descida.custoPedido, short_cost: descida.custoCurto, version: DESCIDA_FILME_GRATIS_VERSION }) } // KINEO-PRIMEIRO-FILME-2026-10-13
    carryStudioSeriesReview(new URLSearchParams(searchSignature), q)
    { // KINEO-PROXIMO-EPISODIO-0111 — episódio que chegou pelo botão "Next episode": a atribuição atravessa até o /studio/create
      // (series_continuation_landed e generate_completed já leem series/continuation_source) e o filme de origem vai no evento.
      const filmeDeOrigem = filmeDeOrigemDoLink(new URLSearchParams(searchSignature))
      if (filmeDeOrigem) {
        if (episodeHandoff && episodeHandoff.film.id === filmeDeOrigem && episodeHandoff.editorText !== finalPrompt) {
          rememberEpisodeChoice(episodeHandoff.film, { ...episodeHandoff.episode, script: finalPrompt }, finalPrompt)
        }
        q.set('series', '1')
        q.set('continuation_source', NEXT_EPISODE_SOURCE)
        q.set(SERIES_PARENT_PARAM, filmeDeOrigem)
        void trackEvent(NEXT_EPISODE_GENERATE_EVENT, { series_parent_video_id: filmeDeOrigem, engine, duration, language })
      }
    }
    // KINEO-MULTIFORMATO-2026-09-02 — a escolha de enquadramento PASSA A
    // VIAJAR. Até hoje o estado `aspect` existia na tela e morria nela: não
    // entrava nesta querystring, então o servidor nunca soube. Só sai da URL
    // quando não é o padrão, para que todo link existente continue idêntico.
    if (aspect !== '9:16') q.set('aspect', aspect)
    if (language !== 'en') q.set('language', language) // KINEO-IDIOMAS-15
    else if (linguaTocadaRef.current) q.set('language_chosen', '1') // KINEO-LINGUA-DA-IDEIA-2612 — o inglês foi escolha da pessoa
    { const lingua = linguaDoRoteiro({ hint: language, explicita: linguaTocadaRef.current, texto: finalPrompt, motor: engine }); if (lingua.trocou) { q.set('language', lingua.language); void trackEvent('script_language_resolved', { version: LINGUA_DO_ROTEIRO_VERSAO, language: lingua.language, origem: lingua.origem, engine, surface: 'studio' }) } } // KINEO-ROTEIRO-NA-LINGUA-0411 — pedido em português não vira filme em inglês; a pessoa que escolheu a língua manda
    // KINEO-TRIAL-FIRST-HANDOFF-2026-08-30 — production showed 4 people
    // clicking the banner's premium first-delivery CTA, but only 1 completed
    // Seedance. One later armed the Fast activation contract. Engine/duration
    // in the Studio URL were presentation state; the machine room's explicit
    // activation contract (create_intent) was absent.
    //
    // Preserve the review boundary: the banner still spends nothing. Only the
    // person's Generate click may attach trial_best, and only while Seedance
    // remains selected. If they manually choose another engine, that choice
    // wins and this helper returns null.
    const trialCreationIntent = trialFirstDeliveryStudioIntent({
      intentCampaign: campaignRef.current,
      engine,
    })
    if (trialCreationIntent) {
      q.set('create_intent', trialCreationIntent)
      // trial_best already owns analyze + dispatch. Keeping the generic Studio
      // autoanalyze rail armed as well would let two effects race for the same
      // Generate click. Remove both generic triggers and their short-lived
      // session token so exactly one contract owns the request.
      q.delete('autoanalyze')
      q.delete('studio')
      try {
        sessionStorage.removeItem('kineo:studio:go:v1')
      } catch {}
      void trackEvent('trial_first_delivery_generate_committed', {
        source: 'studio',
        version: TRIAL_FIRST_DELIVERY_VERSION,
        engine,
        duration,
        credits_required: cost,
      })
    }
    if (onboardingGoalRef.current) q.set('onboarding_goal', onboardingGoalRef.current)
    // KINEO-STUDIO-UNIFICACAO-2026-08-24 — a casa de máquinas agora mora em
    // /studio/create (o /generate virou porteiro que redireciona). Apontar
    // direto evita o hop extra do redirect no clique mais quente do produto.
    router.push(`/studio/create?${q.toString()}`)
  }

  const userFilmFirst = siteNovoActive && (Boolean(episodeHandoff) || Boolean(prompt.trim()))
  const studioEdition = siteNovoActive || Boolean(episodeHandoff)
  return (
    <div className={studioEdition ? 'edition-palette site-film-edition' : undefined}>
      {studioEdition && <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + FILM_EDITION_CSS }} />}
      {roteiroLongo && <RoteiroLongo limite={roteiroLongo} superficie="studio" conta={episodeActor} aoSeguir={seguirComRoteiro}
        aoEncurtar={() => { setRoteiroLongo(null); setEncurtando(true); window.requestAnimationFrame(() => promptRef.current?.focus()) }} />}
      <div className="stu composer-proposal"
        data-stage={scriptMode === 'clip' ? 'seedance' : engine}
        data-user-film-first={userFilmFirst ? '1' : undefined} data-legacy-block="studio"
      >
        <style dangerouslySetInnerHTML={{ __html: STUDIO_KIT_CSS }} />
        {/* KINEO-STUDIO-TELA-COR-2026-09-30 — cor de cada motor (gerada de STAGE_TINT); o CSS grande abaixo segue estático. */}
        <style dangerouslySetInnerHTML={{ __html: STAGE_CSS }} />
        {/* KINEO-STUDIO-CLS-2026-10-13 — o layout ANTES do conteúdo (ver STUDIO_LAYOUT_CSS no fim do arquivo). */}
        <style dangerouslySetInnerHTML={{ __html: STUDIO_LAYOUT_CSS }} />

        {episodeHandoff && <EpisodeHandoff choice={episodeHandoff} />}
      <h1><UiLabel>Studio</UiLabel></h1>
      <p className="sub"><UiLabel>Pick an engine, write your idea, then generate.</UiLabel></p>
      {/* KINEO-ANUAL-2o-MES-2026-10-08 — só pinta para assinante elegível com a oferta ligada (o servidor decide). */}
      <Month2AnnualOffer variant="notice" surface="studio" />

      <nav className="studio-modes" aria-label={t('Video mode', 'Modo de vídeo')}>
        <button type="button" aria-pressed={scriptMode !== 'clip'} onClick={() => { if (scriptMode === 'clip') setScriptMode('ai') }}><UiLabel>Film</UiLabel></button>
        {CLIP_VISIVEL && <button type="button" data-testid="script-mode-clip" aria-pressed={scriptMode === 'clip'} onClick={() => setScriptMode('clip')}><UiLabel>Clip</UiLabel></button>}{/* KINEO-ESCONDE-CLIP-RECREATE-3011 */}
        {/* KINEO-STUDIO-HEROI-2026-09-30 — fundador: tirar "AI Presenter" e "Animate a Photo" daqui (já têm porta própria). */}
      </nav>
      <div className="grid composer-proposal-grid">
        <section className="composer-proposal-idea" aria-label={t('Your idea', 'Tu idea')}>
          {/* KINEO-STUDIO-MOTOR-PRIMEIRO-2026-09-30 — fundador: "a ideia tem que vir depois que você escolhe o motor".
              Motor → ideia → formato → gerar (como Buzzy/Higgsfield: o modelo no topo do painel, o vídeo dele à direita). */}
<div className="studio-engine-pick" hidden={scriptMode === 'clip'} style={{ position: 'relative' }}>
            <button type="button" className="mdlbtn" onClick={() => setPickerOpen((o) => !o)}>
              <span className="lab" style={{ marginBottom: 0 }}><span className="n">1</span><UiLabel>Engine</UiLabel></span>
              <span className="mdlname" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="eng-ic" aria-hidden="true"><KineoBoltText>{engineIcon}</KineoBoltText></span>
                <b>{engineName}</b>
                {/* KINEO-RES-1080-2026-08-24 — o fundador leu "720p ▾" ao lado
                    do Kling 3 e "1080×1920 master" logo abaixo como CONTRADIÇÃO
                    ("precisa arrumar isso") — e ele é o leitor mais treinado da
                    casa; cliente tropeça igual. A decisão dele de 17/08 já dizia:
                    "só 1080p — as pessoas não precisam saber". O rótulo do card
                    fecha com a promessa da entrega (todo master é 1080×1920,
                    verificado por ffprobe); a resolução NATIVA do motor sai da
                    vitrine e vive só no hint explicativo do formato. */}
                <i style={{ marginLeft: 'auto' }}>1080p ▾</i>
              </span>
            </button>
            {pickerOpen && (
              <div className="picker">
                {ENGINES.filter((e) => isPublicFilmEngine(e.key) && (!episodeHandoff || e.key === 'hollywood' || shortStandard !== null)).map((e) => { const pausa = e.paused ? enginePaused(e.key) : null; return (
                  <button key={e.key} type="button" className={`pk${e.key === engine ? ' on' : ''}`} disabled={Boolean(pausa)} aria-disabled={Boolean(pausa)} title={pausa ? pausa.message : undefined} style={pausa ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                    onClick={() => pickStudioEngine(e.key)}>
                    <span className="eng-ic" aria-hidden="true"><KineoBoltText>{shortStandard && e.key === 'seedance' ? 'AI' : e.key === 'hollywood' && kling4Availability?.paidLive ? 'K4' : e.icon}</KineoBoltText></span>
                    <span className="pk-tx">
                      {/* ═══ KINEO-PRECO-VISIVEL-2026-09-02 — REVERTE O #2026-08-18 ═══
                          A nota antiga aqui dizia "preço não mora no seletor — só no
                          cartão de gerar e no /pricing", citando Higgsfield/InVideo.
                          A averiguação de 02/09 mostrou o contrário na fonte oficial:
                          a Higgsfield imprime o custo DENTRO do botão Generate
                          ("the exact cost is shown on the Generate button before you
                          confirm") e publica ~70 modelos em créditos/5s; a Hailuo põe
                          o número colado no botão Create e recalcula ao vivo. Quem
                          esconde é Canva/InVideo — e esses têm 3 tiers, não 8 motores.
                          O preço da nossa omissão está medido: 102 pessoas em 30 dias
                          queimaram o trial inteiro no primeiro clique sem saber.
                          Agora cada card diz o custo E quantos filmes o saldo compra. */}
                      <span className="t">
                        <b>{e.key === 'hollywood' ? kling4PaidName(kling4Availability) : shortStandard && e.key === 'seedance' ? 'Standard' : e.name}{pausa ? <span className="tag" style={{ background: 'rgba(255,180,84,.16)', color: '#ffb454' }}><UiLabel>Maintenance</UiLabel></span> : e.tag && <span className="tag"><UiLabel>{e.tag}</UiLabel></span>}{!pausa && ENGINE_GATE_ACTIVE && STUDIO_ONLY_ENGINE_KEYS.has(e.key) && <span className="tag" title="Studio plan engine"><UiLabel>Studio</UiLabel></span>}</b>
                        <i>{engineCostLabel(e.key)}</i>
                      </span>
                      <span className="d"><UiLabel>{pausa ? `Temporarily paused for maintenance · use ${pausa.alternative.label} meanwhile` : e.key === 'hollywood' && kling4Availability?.paidLive ? KLING4_PAID_COPY.directed : e.desc}</UiLabel></span>
                      <span className="d" style={{ marginTop: 2 }}>
                        {filmsLabel(e.key)}
                      </span>
                      {(() => { const st = stepDownFor(e.key); return st ? (
                        <span role="button" tabIndex={0} className="pill on"
                          onClick={(ev) => { ev.stopPropagation(); void trackEvent('studio_shorter_step_clicked', { engine: e.key, from: duration, to: st.seconds, cost: st.cost, balance }); pickStudioEngine(e.key, st.seconds) }}
                          onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); void trackEvent('studio_shorter_step_clicked', { engine: e.key, from: duration, to: st.seconds, cost: st.cost, balance }); pickStudioEngine(e.key, st.seconds) } }}>
                          <UiLabel>{`${st.seconds}s fits your credits · ${st.cost} cr`}</UiLabel>
                        </span>
                      ) : null })()}
                    </span>
                    {e.preview && (
                      <span className="pkv" aria-hidden="true">
                        <video src={e.preview} muted loop playsInline preload="none"
                          onMouseEnter={(ev) => { const v = ev.currentTarget; v.currentTime = 0; v.play().catch(() => {}) }} />
                      </span>
                    )}
                  </button>
                ) })}
                {/* KINEO-SPRINT-UI8-2026-08-30 — Avatar era o motor INVISIVEL
                    (auditoria 28/08, achado #2): anunciado como 1 dos 8 motores,
                    0 debitos NA HISTORIA — porque nao existia em NENHUM seletor.
                    O /generate virou porteiro do /studio, entao este picker e o
                    UNICO lugar onde cliente escolhe motor. O Avatar tem pipeline
                    proprio (foto → apresentador falando), entao o card nao entra
                    no fluxo do Studio: e a PORTA para o ambiente dedicado /avatar.
                    Selo honesto: sem claim de resolucao (0 masters verificados).
                    KINEO-AVATAR-FORA-2026-09-28 — atrás de avatarOn (AVATAR_PUBLIC || conta da casa). */}
                {avatarOn && <button
                  type="button"
                  className="pk"
                  onClick={() => { setPickerOpen(false); router.push('/avatar') }}
                  onPointerDown={() => { void trackEvent('studio_avatar_card_clicked', { balance }) /* KINEO-AVATAR-MEDIDO-2026-09-22: 0 débitos na história — medir o gesto, não o débito */ }}
                >
                  <span className="eng-ic" aria-hidden="true">🧑</span>
                  <span className="pk-tx">
                    <span className="t">
                      <b>Avatar<span className="tag"><UiLabel>Presenter</UiLabel></span></b>
                      <i><UiLabel>Avatar Studio →</UiLabel></i>
                    </span>
                    <span className="d"><UiLabel>Talking AI presenter from a photo — lip-synced, its own studio</UiLabel></span>
                  </span>
                </button>}
              </div>
            )}
          </div>
<div>
            <div className="lab" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span><span className="n">{scriptMode === 'clip' ? 1 : 2}</span><UiLabel>{chatGptQuickstart === 'finished_script' ? 'Paste your ChatGPT script' : chatGptQuickstart === 'idea' ? 'Paste your ChatGPT idea' : 'Your idea'}</UiLabel></span>
              <button
                type="button"
                className="pill"
                style={{ fontSize: 11 }}
                onClick={() => setPrompt(SURPRISE_IDEAS[Math.floor(Math.random() * SURPRISE_IDEAS.length)])}
              ><UiLabel>
                🎲 Surprise me
              </UiLabel></button>
            </div>
            {/* KINEO-TEMPLATES-2026-08-18 (roubo com critério dos format cards
                do InVideo): um clique arma o formato — esqueleto de prompt +
                modo de script certo. */}
            {chatGptQuickstart ? (
              <div
                data-chatgpt-quickstart={chatGptQuickstart}
                style={{
                  marginBottom: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  border: '1px solid rgba(103,232,249,.36)',
                  background: 'linear-gradient(135deg, rgba(103,232,249,.11), rgba(41,151,255,.06))',
                  color: 'var(--text2)',
                  fontSize: 12,
                  lineHeight: 1.5,
                }}
              >
                <b style={{ color: 'var(--accent)' }}><UiLabel>Continue exactly where ChatGPT stopped.</UiLabel></b>{' '}
                {chatGptQuickstart === 'finished_script'
                  ? 'Paste the full answer below. “Use my script as is” and the 35s target are already selected; review the cost, then press Generate.'
                  : 'Paste the idea or one sentence below. Kineo will write the hook, scenes and payoff. Standard and the 60 s target are already selected.'}
              </div>
            ) : null}
            {/* BEGIN COMPRA-CLAREZA-2610 OWN-IDEA START */}
            <OwnIdeaStart prompt={prompt} mode={scriptMode} arrivalProtected={Boolean(chatGptQuickstart) || ownIdeaArrivalProtected(searchSignature)}
              onUseStarter={(goal, reference, language) => {
                setPrompt(current => applyOwnIdeaStarter(current, { mode: scriptMode, arrivalProtected: Boolean(chatGptQuickstart) || ownIdeaArrivalProtected(searchSignature) }, goal, reference, language))
                promptRef.current?.focus()
              }}
              onReview={() => promptRef.current?.focus()} />
            {/* END COMPRA-CLAREZA-2610 OWN-IDEA START */}
            {/* KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — a pasted URL is never classified as a finished script. */}
            <textarea className="studio-prompt" ref={promptRef} value={reviewParent && !review ? '' : prompt} readOnly={reviewParent !== null && !review} onChange={(e) => {
              setSexualRefusalShown(false)
              setPrompt(e.target.value)
              editReview({}, e.target.value)
              if (isStandaloneHttpUrl(e.target.value)) setChatGptQuickstart(null)
            }} onInput={(e) => { if (e.currentTarget.value.trim() && !isStandaloneHttpUrl(e.currentTarget.value)) recordMrr('mrr_idea_entered') }} rows={5}
              placeholder={chatGptQuickstart === 'finished_script'
                ? (t('Paste the complete script from ChatGPT here…', 'Pega aquí el guion completo de ChatGPT…'))
                : chatGptQuickstart === 'idea'
                  ? (t('Paste the idea from ChatGPT here…', 'Pega aquí la idea de ChatGPT…'))
                  : (t('What’s your video about? One idea in — a finished film out: voiced, scored and captioned.', '¿De qué trata tu vídeo? Una idea se convierte en un vídeo con voz, música y subtítulos.'))} />
            {episodeOrigin && !reviewParent && <div data-series-summary="" role="status" style={{marginBlock:10,fontSize:14}}>
              <b>{t('Next episode')} · {reviewEngineName} · {duration} s</b>
              <p>{!reviewOptions.includes(duration) ? t('Check the format and duration before continuing.') :
                (searchParams.get('engine') === engine && Number(searchParams.get('duration')) === duration)
                ? t('Keep these settings for a consistent series.') : t('Settings have changed. Review the duration and cost.')}</p>
            </div>}
            {review && <EpisodeReviewPanel dialogue={reviewDialogue} draft={review} currentMode={engine} engineName={reviewEngineName}
              enoughCredits={balance === null ? null : balance >= cost}
              duration={duration} speech={reviewSpeech} available={reviewOptions} confirmed={reviewConfirmed}
              onConfirm={confirmEpisode} onEdit={() => promptRef.current?.focus()} onPlans={openEpisodePlans} />}
            {review && reviewLanguageBlocked && <p role="status" className="mt-2 text-xs">{t('Choose Standard for this narration language, or change the language.')}</p>}
            {review && reviewFormatBlocked && <p role="status" className="mt-2 text-xs">{t('Kling 4.0 requires 9:16 without face references. Change the format or choose Standard.')}</p>}

            {reviewStorageError && <p role="alert">{t('Your draft could not be saved in this tab. Copy your text before leaving.')}</p>}
            {reviewParent && !review && reviewLoadedFor !== null && <p role="status">This episode draft is unavailable in this tab. <Link href="/library">Back to Library</Link></p>}
            {voiceMode && scriptMode !== 'clip' && <FilmVoicePicker value={voiceMode} onSelect={v => { setVoiceMode(v); editReview({ voiceMode: v }) }} available={voiceAvailable} {...(cartoonTalk && drawnFilm2412(finalPrompt + '\n' + previewStyleCue(restoredStyle), filmLook) ? { drawn: true } : {})} />}
            {(filmLook || (publicQuickstartLook && chatGptQuickstart)) && scriptMode !== 'clip' && <FilmStylePicker look={filmLook} text={finalPrompt} onSelect={next => {
              setFilmLook(next)
              setFilmLookChanged(true)
            }} />}
            {/* KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — only an explicit click restores the arrival idea; it never starts rendering. */}
            {linkOnlyInput && (
              <div role="status" data-kineo="script-link-blocked" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(103,232,249,.36)', color: 'var(--text2)', fontSize: 13, lineHeight: 1.5 }}>
                <p>{CHATGPT_LINK_MESSAGE}</p>
                {originalIdea && <button type="button" className="pill" onClick={() => { setPrompt(originalIdea); setScriptMode('ai'); setChatGptQuickstart('idea'); promptRef.current?.focus() }}>Use my original idea</button>}
              </div>
            )}
            {/* KINEO-STUDIO-CLS-2026-10-13 — o cartão do primeiro filme só nasce DEPOIS de três leituras (/api/me/credits,
                /api/credits, /api/videos). Em cima da caixa ele empurrava a caixa e tudo abaixo quando chegava — e a puxava de
                volta quando a pessoa digitava a 1ª letra (ele some com texto). Embaixo da caixa, a caixa da ideia não se mexe.
                Mesma regra de quem vê (firstFilmOffer), mesmo texto. */}
            {!prompt.trim() && scriptMode !== 'clip' && <div className="studio-first-film-slot"><MrrFirstFilm historyEmpty={firstFilmHistoryEmpty} trialActive={trialOn} hasPaid={contaPaga} shortFilmAllowed={entrada15} balance={balance} /></div>}
            {MRR_NEAR_IDEA_ENABLED && scriptMode !== 'clip' && !linkOnlyInput && ( // KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22
              <StudioNearIdeaAction prompt={prompt} cost={cost} balance={balance} overLimit={limit.over}
                bareStarter={isBareStarter(prompt)} engineName={engineName} seconds={duration}
                onGenerate={() => { recordMrr('mrr_generate_clicked'); marcarPrefillGerado(); generate() }} />
            )}
            <div className="row" style={{ marginTop: 10 }}>
              <button type="button" className={`pill${scriptMode === 'ai' ? ' on' : ''}`} onClick={() => { setScriptMode('ai'); editReview({ scriptMode: 'ai' }) }}><UiLabel>✨ Let AI structure it</UiLabel></button>
              <button type="button" className={`pill${scriptMode === 'verbatim' ? ' on' : ''}`} onClick={() => { setScriptMode('verbatim'); editReview({ scriptMode: 'verbatim' }) }}><UiLabel>📝 Use my script as is</UiLabel></button>
            </div>
            {scriptMode === 'clip' && (
              <div className="row" style={{ marginTop: 8, alignItems: 'center', gap: 8 }} data-testid="clip-mode-panel">
                <span className="val" style={{ fontSize: '0.8rem', opacity: 0.85 }}><UiLabel>Describe one shot with an action, camera angle and style. Clips have no voice or captions.</UiLabel></span>
                {[5, 8, 10, 12].map((s) => (
                  <button key={s} type="button" className={`pill${clipSeconds === s ? ' on' : ''}`} style={{ fontSize: 11.5 }} onClick={() => setClipSeconds(s)}>{s}s</button>
                ))}
              </div>
            )}
            <div className="cnt" style={limit.over ? { color: '#fb923c', opacity: 1 } : undefined}>
              {prompt.trim()
                ? `${prompt.trim().split(/\s+/).length} ${t('words', 'palabras')}${scriptMode === 'verbatim' ? (t(' · narrated word for word', ' · narradas palabra por palabra')) : ''} · ${formatLimitCounter(limit)}`
                : <UiLabel>a single line is enough — or paste a full script</UiLabel>}
            </div>
            {limiteAoEncurtar && <p role="status" data-roteiro-dica="" style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.45, color: 'var(--text)' }}>{dicaDoRoteiro(limiteAoEncurtar)}</p>}
            {parte2SemGuarda && <p role="alert" style={{ margin: '8px 0 0', fontSize: 14, lineHeight: 1.45, color: 'var(--text)' }}>{roteiroCopy(motivoSemParte2(episodeActor))}</p>}
            {sexualRefusalShown && sexualRefusal.refuse && (
              <div data-kineo="recusa-sexual" role="alert" style={{ marginTop: 8, padding: '10px 12px', borderRadius: 10, background: 'rgba(255,107,107,.08)', border: '1px solid rgba(255,107,107,.45)', color: '#ffb4b4', fontSize: '0.82rem', lineHeight: 1.45 }}>
                {sexualContentRefusalMessage(sexualRefusal.namedPerson, sexualRefusal.match, t)}
              </div>
            )}
            {kineo1Fit.show && !kineo1FitKept && (() => {
              const copy = kineo1FitNoticeCopy(engineCostLabel('seedance')) // KINEO-SEEDANCE-15S-2026-09-29 (B8): custo do Seedance na duração escolhida, não o de 60 s fixo
              return (
                <div data-kineo="aviso-desenho" data-version={kineo1Fit.version} style={{ marginTop: 8, padding: '10px 12px', borderRadius: 10, background: 'rgba(251,191,36,.08)', border: '1px solid rgba(251,191,36,.45)' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--text)' }}>{copy.title}</div>
                  <div className="val" style={{ fontSize: '0.78rem', marginTop: 3, lineHeight: 1.45 }}>{copy.body}</div>
                  <div className="row" style={{ marginTop: 8, gap: 8 }}>
                    <button type="button" className="pill on" style={{ fontSize: 12 }}
                      onClick={() => { void trackEvent('kineo1_fit_notice_switched', { version: kineo1Fit.version, to: 'seedance' }); setEngine('seedance') }}>
                      {copy.switchLabel}
                    </button>
                    <button type="button" className="pill" style={{ fontSize: 12 }}
                      onClick={() => { void trackEvent('kineo1_fit_notice_kept', { version: kineo1Fit.version }); setKineo1FitKept(true) }}>
                      {copy.keepLabel}
                    </button>
                  </div>
                </div>
              )
            })()}
            {bareStarter && (
              <div className="val" data-kineo="pilula-sozinha" style={{ color: 'var(--accent)', fontSize: '0.78rem', marginTop: 6 }}>
                <UiLabel>{`Finish the sentence — what is it about? e.g. “${prompt.trim()} the Dyatlov Pass”.`}</UiLabel>
              </div>
            )}
            {limit.over && (
              // KINEO-STUDIO-TETO-VISIVEL-2026-09-02 — a saida de 1 clique: corta no
              // fim da ultima frase inteira que cabe e avisa quanto saiu. Roteiro do
              // ChatGPT com [SCENE]/VISUAL: costuma passar do teto so pelas rubricas
              // — a dica de tirar as rubricas vem antes do corte.
              <div className="val" style={{ color: '#fb923c', fontSize: '0.78rem', marginTop: 6, alignItems: 'flex-start', gap: 10 }}>
                <span>
                  Kineo reads up to {limit.max.toLocaleString('en-US')} characters per video.
                  {scriptMode === 'verbatim'
                    ? ' Tip: delete scene labels and visual notes — only the spoken lines are narrated.'
                    : ' Tip: keep the idea and the facts; Kineo writes the scenes.'}
                </span>
                <button type="button" className="pill" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }} onClick={trimToFit}>
                  ✂ Trim to fit ({limit.excess.toLocaleString('en-US')} chars)
                </button>
              </div>
            )}
            {!semOfertaAntesDoFilme && <Kling4PaidNotice surface="studio" availability={kling4Availability} />}{/* KINEO-MURO-PRIMEIRO-FILME-0311 */}
            {engine === 'hollywood' && kling4Availability?.paidLive ? <p data-kling4-film-limits style={{ fontSize: 12, color: 'var(--muted)' }}><UiLabel>{KLING4_PAID_COPY.limits}</UiLabel></p> : null}
            <DiretorKineo text={prompt} mode={scriptMode} engine={engine} engineName={engineName} duration={duration} language={language} aspect={aspect} onApply={setPrompt} />
            {/* KINEO-ESTRELA-DO-FILME-2026-09-29 — "Estrela do filme": o mesmo desenho da foto de referência do /images (caixa de
                autorização antes de subir, até 3 miniaturas com X). Só com a flag `estrela` e fora do modo clipe; em motor sem âncora
                (Kineo 1 / Seedance 2.5) o bloco vira aviso — e o servidor recusa antes do débito se alguém mandar mesmo assim. */}
            {estrelaOk && scriptMode !== 'clip' && (
              <div data-kineo="estrela-do-filme" style={{ marginTop: 12, padding: 14, border: '1px solid var(--border)', borderRadius: 13, background: 'var(--card2)' }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>⭐ {estrelaCopy(idiomaDaTela, 'title')}</div>
                {estrelaNoMotor ? (
                  <>
                    <p className="val" style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45 }}>{estrelaCopy(idiomaDaTela, 'help')}</p>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginTop: 10, fontSize: 12.5, lineHeight: 1.45, color: 'var(--text2)', cursor: 'pointer' }}>
                      <input type="checkbox" checked={estrelaConsent} disabled={engine === 'hollywood' && kling4Availability?.paidLive} onChange={(e) => setEstrelaConsent(e.target.checked)} style={{ marginTop: 2, flexShrink: 0 }} />
                      <span><UiLabel>I have permission from the person in the photo to use their image.</UiLabel></span>
                    </label>
                    <div className="row" style={{ marginTop: 10, gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      {estrelaFotos.map((f) => (
                        <div key={f.key} style={{ position: 'relative', width: 64, height: 64, borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border2)', opacity: f.uploading ? 0.45 : 1 }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={f.preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          <button type="button" aria-label={t('Remove photo')} onClick={() => removeEstrelaFoto(f.key)} style={{ position: 'absolute', top: 3, insetInlineEnd: 3, width: 22, height: 22, borderRadius: '50%', border: 0, background: 'rgba(0,0,0,.65)', color: '#fff', fontSize: 13, lineHeight: '22px', padding: 0, cursor: 'pointer' }}>×</button>
                        </div>
                      ))}
                      {estrelaFotos.length < 3 && (
                        <label className="pill" aria-disabled={!estrelaConsent || engine === 'hollywood' && kling4Availability?.paidLive} style={{ cursor: estrelaConsent ? 'pointer' : 'not-allowed', opacity: estrelaConsent ? 1 : 0.5 }}>
                          <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={!estrelaConsent}
                            onChange={(e) => { void addEstrelaFotos(e.target.files); e.target.value = '' }} />
                          + <UiLabel>Add photo</UiLabel>
                        </label>
                      )}
                    </div>
                    <p className="val" style={{ margin: '6px 0 0', fontSize: 12, opacity: 0.8 }}><UiLabel>{estrelaConsent ? 'Up to 3 photos · JPG, PNG or WEBP · max 10 MB each' : 'Check the box above to add a photo.'}</UiLabel></p>
                    {estrelaEnviando && <p className="val" style={{ margin: '6px 0 0', fontSize: 12 }}><UiLabel>Uploading photo…</UiLabel></p>}
                    {estrelaLigada && <p className="val" data-kineo="estrela-preco" style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--accent)' }}>{estrelaCopy(idiomaDaTela, 'price', { n: estrelaCr, s: duration })}</p>}
                    {estrelaErro && <p role="alert" style={{ margin: '6px 0 0', fontSize: 12, color: '#fb923c' }}>{estrelaErro}</p>}
                  </>
                ) : (
                  <p className="val" style={{ margin: '6px 0 0', fontSize: 12, lineHeight: 1.45 }}>{estrelaCopy(idiomaDaTela, 'off')}</p>
                )}
              </div>
            )}
            {/* KINEO-LOGO-DA-MARCA-2026-10-01 — logo da empresa no canto de todo filme (todos os motores); fora do modo clipe. */}
            {scriptMode !== 'clip' && <BrandLogoPicker />}
          </div>
        </section>
        <section className="composer-proposal-settings" aria-label={t('Settings and generation', 'Ajustes y generación')}>
<div className="card">
            <div className="lab"><span className="n">{scriptMode === 'clip' ? 2 : 3}</span><UiLabel>Format</UiLabel></div>
            <div id={review ? 'episode-review-duration' : undefined} className="row" style={{ marginBottom: 12, display: scriptMode === 'clip' ? 'none' : undefined }}>
              {/* ═══ KINEO-DURACAO-2026-08-20 — OS TRÊS TIERS QUE O DADO PEDE ═══
                  Medido em 6M de vídeos do TikTok (Socialinsider, jan-jun/2026):
                  15-30s rende 1.000 views medianas · 30-60s rende 2.200 ·
                  60-90s rende 7.200 · 90-120s rende 9.620. Ou seja, o teto de
                  60s que a gente tinha deixava 4× de alcance na mesa. São duas
                  lógicas de ranking rodando juntas: curto ganha em taxa de
                  conclusão, longo acumula tempo de exibição — e VIEWS SEGUEM
                  TEMPO DE EXIBIÇÃO.
                  35s fica como o tier de volume (barato, para testar tema);
                  60s continua o padrão e o piso de monetização do TikTok;
                  90s é o tier de alcance. */}
              {/* KINEO-SEEDANCE-15S-2026-09-29 — 15 s só no Seedance 1.5 e só com o interruptor (ou quando já veio em 15 pela URL). */}
              {engine === 'seedance' && (seedance15Ok || duration === SEEDANCE_SHORT_SECONDS) && (
                <button type="button" className={`pill${duration === SEEDANCE_SHORT_SECONDS ? ' on' : ''}`} onClick={() => pickStudioDuration(SEEDANCE_SHORT_SECONDS)} onClickCapture={marcarEscolhaDeDuracao} title="Standard · a short AI film">{SEEDANCE_SHORT_SECONDS}s</button>
              )}
              {/* KINEO-DURACOES-CURTAS-2026-09-29 — as curtas dos outros motores (Kling 2.5/Veo 15 s; hollywood 15/30 s), da tabela do servidor,
                  com o interruptor DURACOES_CURTAS_PUBLIC (ou quando já veio numa curta que o motor oferece). */}
              {engine !== 'seedance' && [...new Set([...curtasDoMotor(engine), ...(duration < MIN_DURATION_ALL_ENGINES && supportedDurationsFor(engine).includes(duration) ? [duration] : [])])].sort((a, b) => a - b).map((d) => (
                <button key={`curta-${d}`} type="button" className={`pill${duration === d ? ' on' : ''}`} onClick={() => pickStudioDuration(d as StudioDuration)} onClickCapture={marcarEscolhaDeDuracao} title="A short film on this engine">{d}s</button>
              ))}
              {engine === 'seedance' && <button type="button" className={`pill${duration === 30 ? ' on' : ''}`} onClick={() => pickStudioDuration(30)} onClickCapture={marcarEscolhaDeDuracao}>30s</button>}
              {!(engine === 'hollywood' && kling4Availability?.paidLive) && <button type="button" className={`pill${duration === 35 ? ' on' : ''}`} onClick={() => pickStudioDuration(35)} onClickCapture={marcarEscolhaDeDuracao}>35s</button>}
              {engine === 'seedance' && <button type="button" className={`pill${duration === 45 ? ' on' : ''}`} onClick={() => pickStudioDuration(45)} onClickCapture={marcarEscolhaDeDuracao}>45s</button>}
              <button type="button" className={`pill${duration === 60 ? ' on' : ''}`} onClick={() => pickStudioDuration(60)} onClickCapture={marcarEscolhaDeDuracao}>60s ⭐</button>
            </div>
            {/* KINEO-STUDIO-DURACAO-SALDO-1510 ▼ — a nota honesta da descida pelo saldo; o caminho do plano continua na tela. */}
            {notaDuracaoAjustada && (
              <p data-kineo="duracao-pelo-saldo" role="status" style={{ margin: '6px 0 10px', fontSize: 12, lineHeight: 1.45, opacity: 0.85 }}>
                {notaDuracaoAjustada}{' '}
                <a href="/pricing?intent_campaign=studio_duration_fit" onClick={() => { void trackEvent('studio_duration_fit_plans_clicked', { engine, from: duracaoAjustada?.de ?? null, to: duration, balance }) }} style={{ color: 'var(--accent)', fontWeight: 600, whiteSpace: 'nowrap' }}>See plans →</a>
              </p>
            )}
            {/* KINEO-STUDIO-DURACAO-SALDO-1510 ▲ */}
            {/* ═══ KINEO-MULTIFORMATO-2026-09-02 — O 16:9 SAI DO "SOON" ══════
                O botão 16:9 esteve marcado "SOON" desde que a tela existe, e
                o estado `aspect` morria aqui: nunca viajava para o servidor.
                Agora os quatro formatos são reais e nativos.
                POR QUE ISTO É DIFERENTE DO QUE O MERCADO FAZ (auditoria de
                02/09, fonte oficial): OpusClip cobra US$ 29/mês para
                reenquadrar com tracking; Submagic e Veed fazem crop com
                reposicionamento manual; InVideo re-renderiza e cobra crédito
                de novo; Pictory avisa que "some visuals may need
                repositioning". Todos eles partem de um vídeo PRONTO e
                precisam adivinhar onde está o assunto. Nossas cenas são
                GERADAS: pedimos o quadro certo ao motor e ele nasce certo.
                Custo de render: 16:9 é idêntico a 9:16 (mesmos pixels), 1:1
                custa 44% MENOS e 4:5, 30% menos. */}
            <div className="row" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
              {/* VARREDURA-LIMITES-2026-09-23 — o clipe não renderiza 4:5 (saía 9:16 cobrado): some no modo clipe. */}
              {ASPECT_PILLS.filter((a) => scriptMode !== 'clip' || (CLIP_ASPECTS as readonly string[]).includes(a.value)).map((a) => (
                <button
                  key={a.value}
                  type="button"
                  className={`pill${aspect === a.value ? ' on' : ''}`}
                  disabled={engine === 'hollywood' && kling4Availability?.paidLive && a.value !== '9:16'}
                  onClick={() => { setAspect(a.value); editReview({ aspect: a.value }) }}
                  title={a.where}
                >
                  {a.value} · {a.label}
                </button>
              ))}
            </div>
            <div className="studio-aspect-where" style={{ fontSize: 11.5, color: 'var(--muted2)', marginBottom: 12, lineHeight: 1.5 }}>
              {ASPECT_PILLS.find((a) => a.value === aspect)?.where}
            </div>
            {/* KINEO-IDIOMAS-15-2026-09-17 — a língua da narração (16 do catálogo). Fundador: "15 idiomas está ok";
                mercado: Fliki 80+, HeyGen 175+. Os motores de voz própria só têm prova em en/pt/es; o aviso aparece
                quando a escolha sai dessas três, e a rota recusa antes de cobrar. */}
            <div className="row" style={{ marginBottom: 12, alignItems: 'center', gap: 8, flexWrap: 'wrap', display: scriptMode === 'clip' ? 'none' : undefined }}>
              <label htmlFor="studio-narration-language" style={{ fontSize: 11.5, color: 'var(--muted2)' }}>Narration language</label>
              <select
                id="studio-narration-language"
                value={language}
                onChange={(e) => { const next = narrationLanguage(e.target.value) ?? 'en'; linguaTocadaRef.current = true; setLanguage(next); editReview({ language: next }) }} /* KINEO-ROTEIRO-NA-LINGUA-0411 */
                // KINEO-SELECT-LEGIVEL-2026-09-21 — fundador (print de 21/09 00:50): a lista abria BRANCA com as 16 línguas
                // em cinza-claro, parecendo todas desabilitadas (só a que estava sob o mouse era legível). O <select> herdava
                // color: var(--text) (quase branco) e o Chrome pintava o popup nativo de branco. colorScheme: 'inherit' faz o
                // popup nascer escuro, e cada <option> leva cor e fundo explícitos para qualquer navegador.
                style={{ background: 'rgba(255,255,255,.04)', border: '1px solid var(--border2)', color: 'var(--text)', colorScheme: 'inherit', borderRadius: 999, padding: '6px 12px', fontSize: 12, fontFamily: 'inherit' }}
              >
                {NARRATION_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} style={{ color: 'var(--text)', background: 'var(--card)' }}>{l.native}{l.code !== 'en' ? ` · ${l.name.replace(/ \(.*\)$/, '')}` : ''}</option>
                ))}
              </select>
              {!isHollywoodLanguage(language) && (
                <span style={{ fontSize: 11, color: 'var(--muted2)' }}>Standard narrates in this language. Kling 4.0: English, Portuguese and Spanish.</span>
              )}
            </div>
            {/* ⚠️ KINEO-RES-HONESTA-2026-08-20 — a tela se contradizia.
                O card do motor mostrava "768p" (a resolução real do H3) e
                LOGO ABAIXO um botão "1080p Full HD" aparecia selecionado. Duas
                afirmações opostas na mesma tela, e a de baixo era a falsa.
                A verdade, que vale para TODOS os motores: cada um gera na
                resolução nativa dele (H3 em 768p, os demais em 720p desde a
                mudança de margem de hoje) e o Creatomate ENTREGA o master em
                1080×1920. Então a linha deixa de ser um seletor — que nunca
                selecionou nada, o 720p sempre esteve desabilitado — e passa a
                ser a informação: nativa do motor → master entregue.
                Selo honesto é ativo de marca; um botão que mente sobre a
                resolução é a mesma classe de erro do "Free" no Kineo 1. */}
            {/* KINEO-RES-1080-2026-08-24 — a dupla de pills "720p native
                (apagada) → 1080×1920 master (acesa)" era informação vestida de
                CONTROLE: pill apagada lê como "opção quebrada/desabilitada", e
                o fundador leu exatamente assim. Vira UMA pill de entrega; a
                verdade sobre a resolução nativa continua dita, mas em TEXTO no
                hint — informação em formato de informação, controle nenhum. */}
            <details className="studio-output-details" hidden={scriptMode === 'clip'}>
              <summary><UiLabel>Output details</UiLabel></summary>
            <div className="row" style={{ alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill on" style={{ cursor: 'default' }}><UiLabel>1080×1920 · Full HD master</UiLabel></span>
            </div>
            <div className="hint"><UiLabel>Every film is delivered as a 1080×1920 Full HD master (engines render natively at 720–768p and are mastered up). For maximum sharpness, run ✨HD Enhance on the finished film.</UiLabel></div>
            </details>
          </div>
          <details className="composer-proposal-optional">
            <summary><UiLabel>Optional settings</UiLabel></summary>
<div>
            <div className="lab"><UiLabel>Camera preset </UiLabel><span style={{ fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}><UiLabel>optional — a pre-tested move added to your prompt</UiLabel></span></div>
            <div className="cams">
              {CAMERA_PRESETS.map((c) => (
                <button key={c.key} type="button" className={`cam${preset === c.key ? ' on' : ''}`}
                  onClick={() => setPreset(preset === c.key ? null : c.key)}>
                  <div className="e"><KineoBoltText inheritColor>{c.emoji}</KineoBoltText></div>
                  <div className="l"><UiLabel>{c.label}</UiLabel></div>
                </button>
              ))}
            </div>
            {preset && (
              <div className="camline">camera: {CAMERA_PRESETS.find((c) => c.key === preset)?.prompt}</div>
            )}
          </div>
<div className="card">
            <div className="lab"><UiLabel>Reference image </UiLabel><span className="soon"><UiLabel>SOON</UiLabel></span></div>
            {/* KINEO-STUDIO-AUDIT-2026-08-17 — auditoria de botoes do fundador
                flagrou: o upload aceitava o arquivo mas NAO viajava pro render
                (botao morto = promessa falsa). Ate o pipe de upload ligar,
                vira SOON honesto — selo honesto vale dentro do produto tambem. */}
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(ev) => setRefName(ev.target.files?.[0]?.name ?? null)} />
            <button type="button" disabled className="upl no" title="Coming soon"><UiLabel>
              🖼️ Start your video from an image — coming soon
            </UiLabel></button>
          </div>
          </details>

          {/* KINEO-STUDIO-HEROI-2026-09-30 — o "Revisar e gerar" fecha a coluna de configuração (ideia → motor → formato →
              ajustes → gerar); a direita é do vídeo do motor. */}
<div id="studio-generation-review" tabIndex={-1} className="cost studio-generation-review" aria-label={t('Review and generate', 'Revisar y generar')}>
            <div className="sum" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="eng-ic" style={{ width: 24, height: 24, borderRadius: 7, fontSize: 10.5 }} aria-hidden="true"><KineoBoltText>{engineIcon}</KineoBoltText></span>{scriptMode === 'clip' ? `Clip · ${clipSeconds}s · ${aspect}` : `${engineName} · ${duration}s · 1080p · ${aspect}`}{preset ? ` · ${CAMERA_PRESETS.find((c) => c.key === preset)?.label}` : ''}</div>
            {shortOffer && <p className="mt-2 text-sm" data-standard-film-15s-advanced="">{shortOffer}.</p>}
            {/* O número tem de mudar junto com o seletor: preço que só
                aparece DEPOIS do clique é cobrança-surpresa. O servidor cobra
                por esta mesma função (creditCostForDuration), então tela e
                fatura nunca divergem. */}
            <div className="val">
              <span><UiLabel>{(scriptMode !== 'clip' && rotuloDoFilmeGratis({ entrada15, trialActive: trialOn, balance, engine, duration, custoSeedance })) || 'Estimated cost'}</UiLabel></span>
              <b style={balance !== null && (scriptMode === 'clip' ? CLIP_CREDITS : cost) > balance ? { color: '#fb923c' } : undefined}>{scriptMode === 'clip' ? CLIP_CREDITS : cost} cr</b>
            </div>
            {/* KINEO-ESTRELA-DO-FILME-2026-09-29 — a sobretaxa aparece ANTES do clique e já está dentro do número acima e do botão. */}
            {estrelaCr > 0 && (
              <div className="val" data-kineo="estrela-linha-do-custo" style={{ opacity: 0.85 }}>
                <span>⭐ {estrelaCopy(idiomaDaTela, 'row')}</span>
                <b style={{ fontWeight: 600 }}>+{estrelaCr} cr</b>
              </div>
            )}
            {creditsMissing > 0 && (
              // A verdade ANTES da ideia ser escrita, não depois do clique.
              <div className="val" data-studio-credit-shortfall style={{ gridColumn: '1 / -1', color: 'var(--text)', fontSize: '0.875rem', lineHeight: 1.45, display: 'flex', flexWrap: 'wrap', gap: '6px 14px', alignItems: 'center' }}>
                <span>You have {balance} cr</span>
                <b style={{ fontWeight: 600 }}>Need {creditsMissing} more credits</b>
                {affordableStandard ? <span>Standard · {engineCostLabel('seedance')} fits</span>
                  : reviewConfirmed && review ? (
                    <a href={episodeReviewPlansHref(review.parent)} onClick={(event) => {
                      openEpisodePlans(event)
                      if (!event.defaultPrevented) void trackEvent('studio_shortfall_plans_clicked', { surface: 'episode_review', engine, duration })
                    }} className="pill on" data-credit-plans="episode" style={{ minHeight: 44, maxWidth: '100%', whiteSpace: 'normal', textAlign: 'center', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                      See plans for this episode →
                    </a>
                  )
                  : !reviewParent && scriptMode !== 'clip' && contaPaga === false && trialOn === false && !notaDuracaoAjustada
                    ? <a href="/pricing?intent_campaign=studio_credit_shortfall" target="_blank" rel="noopener noreferrer"
                        onClick={() => { void trackEvent('studio_shortfall_plans_clicked', { surface: 'studio', engine, duration }) }}
                        className="pill on" data-credit-plans="studio" style={{ minHeight: 44, maxWidth: '100%', whiteSpace: 'normal', textAlign: 'center', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                        See plans ↗
                      </a>
                    : null}
              </div>
            )}
            {/* Expectativa de tempo ANTES do clique: o cronômetro da tela de
                render sobe sem dizer quanto é normal, e quem não conhece lê
                como travado. Fast é minutos; motor de IA é vários minutos. */}
            <div className="val" style={{ opacity: 0.75 }}>
              <span><UiLabel>Usually takes</UiLabel></span>
              <b style={{ fontWeight: 600 }}>{scriptMode === 'clip' ? '1–3 min' : eng.key === 'fast' ? '3–7 min' : `${RENDER_TIME_RANGE} for 15-second films`}</b>{/* KINEO-PRICING-CONFIANCA-3011 [revisor da CEO] — a medida é de filmes de 15 s; 60 s e Kling 4 levam mais */}
            </div>
            {/* KINEO-PRECO-VISIVEL-2026-09-02 — o saldo em FILMES, no motor e na
                duração escolhidos. Nenhum dos nove concorrentes auditados mostra
                isto dentro do editor. Ataca o defeito medido em 02/09: 3 dos 4
                checkouts do dia eram contas com 25 créditos INTACTOS e zero
                vídeos — gente que nunca soube que já tinha filme na mão. */}
            {scriptMode !== 'clip' && balance !== null && cost > 0 && Math.floor(balance / cost) > 0 && (
              <div className="val" style={{ opacity: 0.75 }}>
                <span><UiLabel>Your credits buy</UiLabel></span>
                <b style={{ fontWeight: 600 }}>
                  {Math.floor(balance / cost)} {Math.floor(balance / cost) === 1 ? (t('film', 'vídeo')) : (t('films', 'vídeos'))}<UiLabel> like this
                </UiLabel></b>
              </div>
            )}
            {clipDesvio === 'venda' && ( /* KINEO-CLIPE-NO-STUDIO-0311 — vender um produto precisa da foto dele */
              <div role="status" data-kineo="clipe-venda-ads" style={{ marginTop: 10, padding: '12px 14px', borderRadius: 12, border: '1px solid var(--line, var(--border))', background: 'var(--card2, #f5f7fb)', fontSize: 13, lineHeight: 1.5 }}>
                <b style={{ display: 'block', marginBottom: 4 }}>{t('To sell a product, we need a photo of it.')}</b>
                <span>{t('A clip without the photo invents a product that is not yours. The product ad uses your photo, writes the script, narrates and edits it. Nothing was charged.')}</span>
                {ADS_VISIVEL && <div style={{ marginTop: 8 }}><a className="pill" href={CLIPE_VENDA_ADS_HREF} style={{ fontWeight: 700 }}>{t('Make a product ad with my photo')} →</a></div>}{/* KINEO-ESCONDE-ADS-3011 */}
              </div>
            )}
            {clipDesvio === 'filme' && scriptMode !== 'clip' && ( /* KINEO-CLIPE-NO-STUDIO-0311 — texto de filme virou Filme narrado */
              <div role="status" data-kineo="clipe-vira-filme" style={{ marginTop: 10, padding: '12px 14px', borderRadius: 12, border: '1px solid var(--line, var(--border))', background: 'var(--card2, #f5f7fb)', fontSize: 13, lineHeight: 1.5 }}>
                <b style={{ display: 'block', marginBottom: 4 }}>{t('This text is a film, not a single clip.')}</b>
                <span>{t('We switched to a narrated film so every part of your text gets its own scene, voice and captions. Press Generate when you are ready. Nothing was charged.')}</span>
              </div>
            )}
            {scriptMode === 'clip' && clipState.phase !== 'idle' && (
              <div className="gnote" data-testid="clip-result" style={{ marginBottom: 10 }}>
                {/* KINEO-ESTREIA-3110 — a espera vira a estreia (components/premiere, a mesma sala de todas as telas): o texto
                    solto "Rendering your clip…" virou a sala ao vivo e o player cru virou a estreia com Download e o próximo. */}
                {(clipState.phase === 'submitting' || clipState.phase === 'rendering') && (
                  <PremiereStage
                    surface="clip"
                    title={prompt.trim().slice(0, 90) || t('Your shot')}
                    kind="video"
                    ratio={aspect.includes(':') ? aspect.replace(':', ' / ') : '9 / 16'}
                    items={[{ key: clipState.renderId ?? 'studio-clip', label: t('Your shot'), status: clipState.phase === 'rendering' ? 'working' : 'waiting' }]}
                    now={{ label: t('Now'), text: clipState.phase === 'submitting' ? t('Sending your shot to Seedance…') : t('Rendering your clip — usually 1 to 3 minutes.') }}
                    progress={null}
                    footnote={t('If you leave, your clip will appear in Library when it is ready.')}
                  />
                )}
                {clipState.phase === 'failed' && <span style={{ color: '#fb923c' }}>{clipState.error}</span>}
                {clipState.phase === 'failed' && clipState.noCredits && <SubscriberUpgradeNudge surface="studio_clip_402" topup onDone={(b) => { if (typeof b === 'number') setBalance(b); setClipState({ phase: 'idle' }) }} />}
                {clipState.phase === 'done' && clipState.url && (
                  <PremiereResult
                    surface="clip"
                    kind="video"
                    url={clipState.url}
                    title={prompt.trim().slice(0, 90) || t('Your shot')}
                    meta={t('Ready')}
                    downloadHref={clipState.url}
                    downloadLabel="Download MP4"
                    next={{
                      label: t('Next shot'),
                      title: t('Same idea from a new angle — or a whole new shot.'),
                      hint: t('Your text stays in the box, ready to tweak.'),
                      cta: t('Make another shot'),
                      onClick: () => { setClipState({ phase: 'idle' }); promptRef.current?.focus() },
                    }}
                  />
                )}
              </div>
            )}
            {/* KINEO-EMPRESAS-COCKPIT-2026-09-24 — "quer que a gente faça?" AQUI, onde o
                pedido de anúncio de empresa é digitado, ANTES do go. A v2 (23-24/09) só
                montava o cartão no passo 2 do /studio/create, e este cockpit manda a
                pessoa para lá com ?studio=1 + disparo automático atrás da cortina: o
                cartão nunca existia antes do Generate (cético do workflow, 24/09 ~04h).
                O componente devolve null fora do caso (texto que não parece pedido de
                anúncio, ou degraus desligados) e nunca esconde o go. Identidade: o
                cartão resolve sozinho (o cockpit não conhece userId/e-mail). */}
            <DfyOfferCard prompt={prompt} userId={null} email={null} source="studio_cockpit" />
            {/* KINEO-RECARGA-PAGANTE-0111 — o assinante cujo saldo não paga o filme escolhido via só "Need N more credits" aqui;
                a troca de plano (pagando só a diferença) e a recarga moravam na parede do /studio/create, DEPOIS do clique.
                Caso medido 01/11: Creator com 1 crédito abriu esta tela 4 vezes e saiu sem clicar, sem nunca ver a oferta.
                O componente se cala para quem não é assinante Stripe (o servidor decide); a regra pura mora em
                lib/billing/subscriberOutOfCredits.ts e usa o MESMO `cost` que o botão abaixo promete. */}
            {subscriberOutOfCreditsVisible({ paid: contaPaga, balance, cost, mode: scriptMode }) && (
              <SubscriberUpgradeNudge
                surface={SUBSCRIBER_OUT_OF_CREDITS_STUDIO_SURFACE}
                idea={prompt} // KINEO-RECARGA-ASSINANTE-1111 — a ideia da caixa volta na URL depois de pagar a recarga
                topup
                onDone={(b) => { if (typeof b === 'number') setBalance(b) }}
                onShown={(i) => { void trackEvent(SUBSCRIBER_OUT_OF_CREDITS_SHOWN_EVENT, { surface: SUBSCRIBER_OUT_OF_CREDITS_STUDIO_SURFACE, version: SUBSCRIBER_OUT_OF_CREDITS_VERSION, kind: i.kind, from: i.from, to: i.to, topup: i.topup, balance, cost, engine, duration }) }}
                onChoice={(choice) => { void trackEvent(SUBSCRIBER_OUT_OF_CREDITS_CLICKED_EVENT, { surface: SUBSCRIBER_OUT_OF_CREDITS_STUDIO_SURFACE, version: SUBSCRIBER_OUT_OF_CREDITS_VERSION, choice, balance, cost, engine, duration }) }}
              />
            )}
            {/* KINEO-ROTEIRO-CURTO-SEM-FALHA-2026-10-22 — links cannot dispatch from the final review button either. */}
            <button type="button" onClick={generate} disabled={!!reviewParent && !reviewConfirmed || !prompt.trim() || limit.over || linkOnlyInput || engine === 'hollywood' && kling4Availability?.paidLive && (aspect !== '9:16' || estrelaLigada)} className={`go ${prompt.trim() && !limit.over && !linkOnlyInput ? 'ok' : 'no'}`}
              onClickCapture={() => { if (scriptMode !== 'clip') recordMrr('mrr_generate_clicked'); marcarPrefillGerado() }}>
              {/* KINEO-PRECO-VISIVEL-2026-09-02 — o custo entra NO BOTÃO, o
                  padrão da Higgsfield ("the exact cost is shown on the Generate
                  button before you confirm") e da Hailuo (número colado no botão,
                  recalculado ao vivo). Antes: 'Generate →' e o número só no
                  rodapé cinza acima — que ninguém lê depois de escolher. */}
              <UiLabel>{!prompt.trim()
                ? 'Type your idea first'
                : scriptMode === 'clip'
                  ? (clipState.phase === 'rendering' || clipState.phase === 'submitting' ? 'Rendering clip…' : `Render clip · ${CLIP_CREDITS} cr →`)
                : limit.over
                  ? `Trim ${limit.excess.toLocaleString('en-US')} characters to continue`
                  : balance !== null && cost > balance
                    ? `Need ${cost - balance} more credits`
                    : cost > 0
                      ? `Generate · ${cost} cr →`
                      : 'Generate →'}</UiLabel>
            </button>
            {/* KINEO-PRECO-VISIVEL-2026-09-02 — a política de estorno vira
                promessa VISÍVEL. Higgsfield, Kling, Hailuo e OpusClip têm a
                mesma política e nenhum a exibe na hora da escolha; nós já
                cumprimos (o guard de narração e o release do claim devolvem na
                hora), então dizer isto é confiança de graça. */}
            <div className="gnote"><UiLabel>{scriptMode === 'clip' ? 'A single clip without narration. If a render fails, your credits come straight back.' : 'Voice, karaoke captions and score included. If a render fails, your credits come straight back.'}</UiLabel></div>
          </div>
        </section>
        {/* KINEO-STUDIO-HEROI-2026-09-30 — fundador: "na lateral esquerda os ambientes de configuração, na direita o vídeo
            padrão do motor… não deixar uma tela em branco". O filme da casa daquele motor (o líder escolhido pelo fundador
            primeiro), com o selo do motor que o gerou; troca junto com o seletor. No modo Clipe o motor é o Seedance 1.5. */}
        {!userFilmFirst && (
          <aside className="studio-engine-hero" aria-label={t('Engine preview', 'Vista del motor')}>
            <EngineHero key={`${scriptMode === 'clip' ? 'seedance' : engine}:${heroPick && heroPick.engine === (scriptMode === 'clip' ? 'seedance' : engine) ? heroPick.id : ''}`} name={scriptMode === 'clip' ? 'Clip' : engine === 'hollywood' ? kling4PaidName(kling4Availability) : engineName} desc={scriptMode === 'clip' ? ENGINES.find((e) => e.key === 'seedance')?.desc : eng.desc} meta={scriptMode === 'clip' ? undefined : `${engineCostLabel(engine)} · ${duration}s · 1080p`} videos={scriptMode !== 'clip' && engine === 'seedance' ? [] /* KINEO-H3-TURBO-ABRE-0511 — os filmes da vitrine são de Seedance: sob este nome, sem clipe (selo honesto) */ : scriptMode !== 'clip' && engine === 'hollywood' && kling4Availability?.paidLive ? KLING4_STUDIO_HEROES : withPick(engineHeroes[scriptMode === 'clip' ? 'seedance' : engine] ?? [], heroPick, scriptMode === 'clip' ? 'seedance' : engine)} fallback={scriptMode === 'clip' ? '/previews/75728dfb-3b29-47fa-aea8-b806d549a2b9.mp4' /* KINEO-H3-TURBO-ABRE-0511 — o modo Clipe segue no Seedance 1.5 */ : eng.preview} />
          </aside>
        )}
      </div>
        {/* KINEO-STUDIO-MELHORES-2026-09-30 — fundador: "na parte de baixo sempre tem que ser os melhores vídeos… uns oito,
            duas fileiras". Os 8 filmes da casa que ele já aprovou; o clique troca para o motor do filme e mostra o filme no
            palco. Os vídeos da própria conta (episódio 2) continuam, mas depois da vitrine. */}
        {bestFilms.length > 0 && (
          <section className="studio-best" aria-label={t('Best films', 'Mejores películas')}>
            <div className="studio-best-hd">
              <h2><UiLabel>Best films made on Kineo</UiLabel></h2>
              <p><UiLabel>Tap a film to use its engine.</UiLabel></p>
            </div>
            <div className="studio-best-grid">
              {bestFilms.filter((f) => f.engine === 'hollywood').map((f, idx) => {
                const e = ENGINES.find((x) => x.key === f.engine)
                const pausa = enginePaused(f.engine as EngineKey)
                return (
                  <button key={f.id} type="button" className="sbf" disabled={Boolean(pausa)} aria-label={`${f.title} — ${e?.name ?? ''}`} style={{ ['--sbf-a' as string]: (STAGE_TINT[f.engine] ?? STAGE_TINT.fast)[0] } as React.CSSProperties}
                    onClick={() => {
                      void trackEvent('studio_best_film_clicked', { film_id: f.id, engine: f.engine, position: idx })
                      if (pausa) return
                      if (scriptMode === 'clip') setScriptMode('ai')
                      setEngine(f.engine as EngineKey)
                      setHeroPick(f)
                      document.querySelector('.studio-engine-hero')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }}>
                    <video src={f.src} poster={f.poster} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}
                      onMouseEnter={(ev) => { ev.currentTarget.play().catch(() => {}) }}
                      onMouseLeave={(ev) => { ev.currentTarget.pause() }} />
                    <span className="sbf-foot"><span className="sbf-tag">{e?.name}</span><span className="sbf-t">{f.title}</span></span>
                  </button>
                )
              })}
            </div>
          </section>
        )}
        {!reviewParent && myVids.length > 0 && <section className="composer-proposal-continuation" aria-label="Continue your videos">
{myVids.length > 0 && (
            <div
              className="myv"
              style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', justifyContent: 'space-between' }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span aria-hidden="true" style={{ display: 'inline-flex', gap: 4 }}>
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 99,
                          background: i < Math.min(myVids.length, 4) ? '#34d399' : 'rgba(255,255,255,.16)',
                        }}
                      />
                    ))}
                  </span>
                  <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', color: '#34d399' }}>
                    {myVids.length === 1
                      ? 'First Short complete'
                      : myVids.length >= 4
                        ? `${myVids.length}+ Shorts complete`
                        : `${myVids.length} of your first 4 Shorts`}
                  </span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>
                  <UiLabel>{myVids.length === 1 ? 'Turn it into episode 2' : 'Keep your show moving'}</UiLabel>
                </div>
                <div style={{ fontSize: 12, color: 'var(--txt2,#9aa0a6)', marginTop: 2 }}><UiLabel>
                  Same topic, new hook and payoff — the idea comes pre-written.
                </UiLabel></div>
              </div>
              <Link
                href={buildStudioSeriesReviewHref(myVids[0]?.title, 'studio_milestone')}
                prefetch={false}
                ref={registrarPorta({
                  source: 'studio_milestone',
                  video_id: myVids[0]?.id ?? null,
                  completed_video_count: myVids.length,
                })}
                className="pill on"
                style={{ textDecoration: 'none', fontWeight: 800, whiteSpace: 'nowrap' }}
                onClick={() => {
                  void trackEvent('series_continue_clicked', {
                    source: 'studio_milestone',
                    video_id: myVids[0]?.id ?? null,
                    completed_video_count: myVids.length,
                  })
                }}
              ><UiLabel>
                Build next episode →
              </UiLabel></Link>
            </div>
          )}
{myVids.length > 0 && (
            <div className="myv">
              <div className="hd">
                <div className="lab" style={{ marginBottom: 0 }}><UiLabel>Your latest videos</UiLabel></div>
                <a href="/history">See all →</a>
              </div>
              <div className="vrow">
                {myVids.map((v, idx) => (
                  <div key={v.id} className="vtile">
                    <a
                      className="vtwatch"
                      href={(v.enhanced_url ?? v.video_url) ?? '#'}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={v.title ? `Watch ${v.title}` : 'Watch this Short'}
                      onClick={() => {
                        void trackEvent('studio_tile_watch_clicked', {
                          video_id: v.id,
                          position: idx,
                          completed_video_count: myVids.length,
                        })
                      }}
                    >
                      {v.enhanced_url && <span style={{ position: 'absolute', top: 6, right: 6, zIndex: 2, fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 99, background: 'rgba(52,211,153,0.18)', border: '1px solid rgba(52,211,153,0.5)', color: '#34d399' }}>✨ HD</span>}
                      <video
                        src={`${v.enhanced_url ?? v.video_url}#t=0.1`}
                        poster={v.thumbnail_url ?? undefined}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                        onMouseLeave={(e) => { e.currentTarget.pause() }}
                      />
                      <span className="vtplay" aria-hidden="true">▶</span>
                    </a>
                    {v.title && <span className="vt">{v.title}</span>}
                    <Link
                      className="vtnext"
                      href={buildStudioSeriesReviewHref(v.title, 'studio_video_tile')}
                      prefetch={false}
                      ref={registrarPorta({
                        source: 'studio_video_tile',
                        video_id: v.id,
                        position: idx,
                        completed_video_count: myVids.length,
                      })}
                      onClick={() => {
                        void trackEvent('series_continue_clicked', {
                          source: 'studio_video_tile',
                          video_id: v.id,
                          position: idx,
                          completed_video_count: myVids.length,
                          has_title: Boolean(v.title),
                        })
                      }}
                    ><UiLabel>
                      Episode 2 →
                    </UiLabel></Link>
                  </div>
                ))}
                {/* KINEO-STUDIO-TILE-ADS-2026-09-27 — tile "Business ad" ao fim da fileira, mesma forma dos irmãos
                    (.vtile/.vtwatch/.vt/.vtnext do studioKit; selo no canto como o "✨ HD"). Só com o passe ligado
                    (adsPassLive). Assinante → /ads/new; qualquer outro → porta /ads. Um link só: a barra de baixo não
                    rouba o clique (pointer-events none), como o título. Poster = cartão 1200×630 de public/og num tile 9:16:
                    object-fit contain inline (revisão 27/09: com o cover herdado de .stu .vtile img só aparecia "ces"). */}
                {adsPassLive() && ADS_VISIVEL && ( /* KINEO-ESCONDE-ADS-3011 — dono 30/11 15:30: o tile de anúncio sai com o interruptor */
                  <div className="vtile" data-tile="ads">
                    <Link
                      className="vtwatch"
                      href={adsTileHref}
                      prefetch={false}
                      aria-label={adsTileAccess ? 'Business ad — Studio Ads, included in your plan' : 'Business ad — Studio Ads, included in any paid plan'}
                      onClick={() => {
                        void trackEvent('studio_tile_ads_clicked', {
                          plan,
                          has_access: adsTileAccess,
                          href_kind: adsTileAccess ? 'wizard' : 'door',
                        })
                      }}
                    >
                      <span style={{ position: 'absolute', top: 6, right: 6, zIndex: 2, fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 99, background: 'rgba(41,151,255,0.18)', border: '1px solid rgba(41,151,255,0.5)', color: '#bfe0ff' }}><UiLabel>Studio Ads</UiLabel></span>
                      <img src={ADS_TILE_POSTER} alt="" loading="lazy" decoding="async" style={{ objectFit: 'contain' }} />
                    </Link>
                    <span className="vt"><UiLabel>Business ad</UiLabel></span>
                    <span className="vtnext" style={{ pointerEvents: 'none' }}>
                      <UiLabel>{adsTileAccess
                        ? `Included in your plan · ${KINEO1_35S_CREDITS} credits per ${ADS_TILE_MIN_SECONDS}-second ad`
                        : `Included in any paid plan · from ${ADS_TILE_STARTER_PRICE}/month`}</UiLabel>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>}
      {!reviewParent && <MobileCreationShortcut targetId="studio-generation-review" cost={`${engineName} · ${scriptMode === 'clip' ? CLIP_CREDITS : cost} cr`} />}
      <details className="composer-proposal-how">
        <summary><UiLabel>How it works</UiLabel></summary>
<div className="steps">
            {[
              ['1 · CONFIGURE', 'Engine, length, resolution and camera — all on this screen.'],
              ['2 · TYPE', 'One idea. Kineo writes the script and directs every scene.'],
              ['3 · GET YOUR FILM', 'Voice, karaoke captions and score included. Download and post.'],
            ].map(([t, d]) => (
              <div key={t} className="step"><b>{t}</b><p>{d}</p></div>
            ))}
          </div>
      </details>
      </div>
    </div>
  )
}

// KINEO-STUDIO-CLS-2026-10-13 — o CSS de layout do Studio (grade, palco, abas Film/Clip) morava no FIM do JSX, depois de
// toda a tela. Medido com o Edge sem cabeça (visitante, 1440×900): o navegador pintava a tela ANTES de ler este <style>
// (nav em bloco, ajustes na coluna da direita, vídeo do motor lá embaixo) e ~0,5 s depois tudo pulava para o lugar:
// CLS 0,345, quase todo num único salto da grade. Agora o <style> vai no TOPO do JSX, logo depois do STAGE_CSS — a ordem
// entre os três estilos da tela é a mesma de antes (kit → cor do motor → layout), só que ANTES do conteúdo.
// Static, developer-authored CSS only: style is HTML raw text, so React's escaped text children would disagree with the
// browser during hydration.
const STUDIO_LAYOUT_CSS = `
.composer-proposal .composer-proposal-grid{grid-template-columns:minmax(0,1fr)350px;gap:20px;max-width:1320px}
/* KINEO-STUDIO-HEROI-2026-09-30 — esquerda: ideia + configuração + gerar; direita: o vídeo do motor (fixo ao rolar). */
.composer-proposal .composer-proposal-grid{grid-template-columns:minmax(460px,1fr) minmax(0,1.6fr);grid-template-rows:auto auto;align-items:start}
.composer-proposal[data-user-film-first="1"] .composer-proposal-grid{grid-template-columns:minmax(0,1fr)}
.composer-proposal .composer-proposal-idea{grid-column:1;grid-row:1}
.composer-proposal .composer-proposal-settings{grid-column:1;grid-row:2}
/* KINEO-STUDIO-QUADRO-2026-10-01 — fundador (desenho em vermelho sobre o print): "equilíbrio de espaço entre a caixa de
   texto e o painel do vídeo… tem que ficar tudo no quadro". O palco ocupa a linha do cartão da ideia e tem a altura dele;
   o vídeo se ajusta à altura do palco (não empurra a linha). Ajustes e gerar seguem embaixo, na coluna da esquerda. */
.studio-engine-hero{grid-column:2;grid-row:1 / span 2;position:sticky;top:16px;align-self:start;min-width:0;height:clamp(460px,calc(100svh - 280px),820px)}
.composer-proposal{position:relative;isolation:isolate}
/* KINEO-STUDIO-TELA-COR-2026-09-30 — fundador: "isso que você fez [o palco] para a tela toda". A cor do motor escolhido
   pinta a área inteira do Studio (o <main> rolável do painel), com transição suave ao trocar de motor. */
@property --stage-a{syntax:'<color>';inherits:true;initial-value:#0A5CFF}
@property --stage-b{syntax:'<color>';inherits:true;initial-value:#22D3EE}
html{--stage-a:#0A5CFF;--stage-b:#22D3EE;transition:--stage-a .7s ease,--stage-b .7s ease}
/* KINEO-STUDIO-COR-EQUILIBRIO-2026-10-01 — fundador: "adicionar cor na parte que não tem nada… achar um equilíbrio entre
   a cor onde o vídeo fica e onde não tem nada". A cor se espalha pela tela inteira (inclusive atrás da coluna de ajustes),
   o canto do vídeo perde um pouco de força, e os cartões da esquerda viram vidro para a cor aparecer por trás. */
main:has(.stu.composer-proposal){background:radial-gradient(1100px 820px at 16% 58%,color-mix(in srgb,var(--stage-b) 20%,transparent),transparent 72%),radial-gradient(1100px 640px at 86% 2%,color-mix(in srgb,var(--stage-a) 18%,transparent),transparent 70%),radial-gradient(1000px 640px at 70% 100%,color-mix(in srgb,var(--stage-a) 12%,transparent),transparent 72%),radial-gradient(900px 560px at 30% -6%,color-mix(in srgb,var(--stage-a) 14%,transparent),transparent 72%),linear-gradient(135deg,color-mix(in srgb,var(--stage-b) 10%,var(--bg)),color-mix(in srgb,var(--stage-a) 10%,var(--bg)))}
html .stu.composer-proposal[data-stage] :is(.composer-proposal-idea,.composer-proposal-settings>.card,.composer-proposal-optional){background:color-mix(in srgb,var(--card) 78%,transparent);border-color:color-mix(in srgb,var(--stage-a) 20%,var(--border));-webkit-backdrop-filter:blur(18px) saturate(1.25);backdrop-filter:blur(18px) saturate(1.25)}
html .stu.composer-proposal[data-stage] .composer-proposal-settings>.card{box-shadow:var(--sh-card)}
/* o .stu tinha fundo var(--bg) chapado e cobria a cor do <main> (só o brilho do topo aparecia). */
html .stu.composer-proposal[data-stage]{background:transparent}
/* KINEO-STUDIO-LATERAL-COR-2026-10-01 — fundador: "precisa estar a cor da barra lateral a mesma cor da caixa dos motores".
   No Studio a barra lateral veste o palco (escuro + brilho do motor) e troca junto com o motor; a barra do topo pega o tom
   da página. Fora do Studio o atributo some (efeito do StudioClient) e tudo volta ao normal. */
html[data-studio-stage] aside:has(>nav[data-nav-surface=sidebar]){--sidebar-bg:radial-gradient(130% 55% at 0% 0%,color-mix(in srgb,var(--stage-a) 46%,transparent),transparent 72%),radial-gradient(130% 50% at 100% 100%,color-mix(in srgb,var(--stage-b) 40%,transparent),transparent 72%),#06080d;--text:#F2F4F7;--text2:#D5DBE4;--muted:#A3ADBB;--muted2:#8A93A3;--border:#ffffff1c;--border2:#ffffff2e;--card:#ffffff12;--card2:#ffffff1a;--accent:#FFFFFF;--accent-soft:color-mix(in srgb,var(--stage-a) 34%,transparent);--indigo:color-mix(in srgb,var(--stage-a) 65%,#fff);color-scheme:dark;color:var(--text);border-right-color:#ffffff14!important}
html[data-studio-stage]{--header-bg:color-mix(in srgb,var(--stage-b) 9%,var(--bg))}
.studio-best{grid-column:1 / -1;min-width:0;margin-top:30px}
.studio-best-hd h2{margin:0;font-size:22px;line-height:1.2;letter-spacing:-.02em;color:var(--text)}
.studio-best-hd p{margin:4px 0 16px;font-size:13px;color:var(--muted)}
/* KINEO-STUDIO-ENGENHARIA-2026-10-01 — fundador: "embaixo a gente já faz uma reta de vídeos nossos". 8 numa linha no
   computador largo; 4 por linha em tela média; no celular, uma faixa que desliza. */
.studio-best-grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:14px}
@media(max-width:1279px){.studio-best-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}
.sbf{position:relative;display:block;width:100%;padding:0;border:0;border-radius:16px;overflow:hidden;aspect-ratio:4/5;background:#06080d;cursor:pointer;text-align:left;box-shadow:0 18px 44px -24px color-mix(in srgb,var(--sbf-a) 80%,transparent),0 0 0 1px #0000000f;transition:transform .2s ease,box-shadow .2s ease}
.sbf:hover{transform:translateY(-3px);box-shadow:0 26px 54px -24px color-mix(in srgb,var(--sbf-a) 90%,transparent),0 0 0 1px #0000000f}
.sbf:focus-visible{outline:3px solid var(--sbf-a);outline-offset:3px}
.sbf:disabled{opacity:.5;cursor:default}
.sbf video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;pointer-events:none}
.sbf::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,#000000d0);pointer-events:none}
.sbf-foot{position:absolute;z-index:2;left:14px;right:14px;bottom:14px;display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.sbf-tag{padding:4px 10px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.04em;color:#fff;background:color-mix(in srgb,var(--sbf-a) 82%,#000)}
.sbf-t{color:#fff;font-size:15px;font-weight:700;line-height:1.25;text-wrap:balance}
@media(min-width:1280px){.sbf-t{font-size:13px}.sbf-foot{left:10px;right:10px;bottom:10px;gap:6px}.sbf-tag{font-size:10px;padding:3px 8px}}
@media(max-width:900px){.studio-best-grid{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:12px;padding-bottom:6px}.sbf{flex:0 0 42%;scroll-snap-align:start}.sbf-t{font-size:13px}}
@media(prefers-reduced-motion:reduce){html{transition:none}.sbf{transition:none}.sbf:hover{transform:none}}
.composer-proposal::before{content:'';position:absolute;z-index:-1;left:-40px;right:-40px;top:-40px;height:720px;pointer-events:none;background:radial-gradient(620px 420px at 74% 34%,color-mix(in srgb,var(--stage-a) 18%,transparent),transparent 72%),radial-gradient(620px 420px at 22% 40%,color-mix(in srgb,var(--stage-b) 18%,transparent),transparent 72%)}
.studio-engine-hero{border-radius:26px;overflow:hidden;background:#06080d;padding:26px;box-shadow:0 30px 80px -30px color-mix(in srgb,var(--stage-a) 55%,transparent),0 1px 0 #ffffff14 inset;isolation:isolate}
.studio-engine-hero::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background:radial-gradient(60% 55% at 50% 28%,color-mix(in srgb,var(--stage-a) 40%,transparent),transparent 72%),radial-gradient(55% 50% at 92% 100%,color-mix(in srgb,var(--stage-b) 40%,transparent),transparent 70%),radial-gradient(45% 45% at 0% 100%,color-mix(in srgb,var(--stage-a) 28%,transparent),transparent 70%)}
.studio-engine-hero::after{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(70% 70% at 50% 40%,#000,transparent)}
.studio-engine-hero{container-type:inline-size}
.seh{display:grid;grid-template-columns:1fr;justify-items:center;align-items:center;gap:18px;color:#eef2f7}
.seh-frame{grid-row:1}.seh-thumbs{grid-row:2}.seh-info{grid-row:3}
.seh-info{display:flex;flex-direction:column;gap:10px;min-width:0;align-items:center;text-align:center}
.seh-name{margin:0;font-size:clamp(26px,2.4vw,40px);line-height:1.05;letter-spacing:-.03em;font-weight:750;color:#fff;text-wrap:balance}
.seh-desc{margin:0;font-size:14px;line-height:1.5;color:#d7deea}
.seh-chip{margin:4px 0 0;white-space:nowrap;padding:6px 12px;border-radius:999px;background:#ffffff14;border:1px solid #ffffff26;font-size:12px;font-weight:700;color:#fff;font-variant-numeric:tabular-nums}
.seh-title{margin:6px 0 0;font-size:13px;line-height:1.45;color:#ffffffb3;font-style:italic}
.seh-frame{position:relative;display:block;max-width:100%;border-radius:20px;overflow:hidden;background:#05070b;line-height:0;box-shadow:0 24px 60px -20px #000c,0 0 0 1px #ffffff1f}
.seh-frame .seh-main{display:block;width:min(100%,calc(62svh * .5625));height:auto;max-height:62svh;object-fit:cover}
.seh-empty{display:flex;align-items:center;justify-content:center;aspect-ratio:9/16;height:62svh;color:#c9d1dc;font-size:20px;line-height:1.2}
.seh-badge{position:absolute;left:12px;bottom:12px;line-height:1.2;background:rgba(0,0,0,.62);color:#f5f5f7;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
.seh-thumbs{display:flex;gap:10px}
.seh-thumbs button{width:48px;aspect-ratio:9/16;padding:0;border:0;border-radius:10px;overflow:hidden;cursor:pointer;background:#0b0f17;opacity:.55;box-shadow:0 0 0 1px #ffffff26;transition:opacity .15s,box-shadow .15s,transform .15s}
.seh-thumbs button:hover{opacity:.85}
.seh-thumbs button.on{opacity:1;box-shadow:0 0 0 2px #fff;transform:scale(1.04)}
.seh-thumbs button:focus-visible{outline:2px solid #fff;outline-offset:3px}
.seh-thumbs :is(img,video){width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
@media(min-width:901px){
.seh{position:absolute;inset:24px;display:flex;align-items:center;justify-content:space-between;gap:clamp(18px,3cqw,40px)}
.seh-info{order:1;flex:1 1 0;align-items:flex-start;text-align:left;justify-content:center;max-width:340px}
.seh-frame{order:2;flex:none;height:100%;aspect-ratio:9/16;max-width:none}
.seh-frame .seh-main{width:100%;height:100%;max-height:none}
.seh-empty{height:100%}
.seh-thumbs{order:3;flex:1 1 0;height:100%;flex-direction:column;align-items:flex-end;justify-content:center}
.seh-thumbs button{width:auto;height:min(104px,calc((100% - 30px) / 4))}
}
@container (max-width:720px){.seh-desc,.seh-title{display:none}.seh-name{font-size:26px}.seh{gap:16px}}
@container (max-width:520px){.seh-info{display:none}.seh{justify-content:center}.seh-thumbs{flex:none}}
@media(max-width:900px){.studio-engine-hero{padding:16px;border-radius:20px;min-height:0;height:auto}}
@media(prefers-reduced-motion:reduce){.seh-thumbs button{transition:none}}
.studio-engine-pick{margin-bottom:18px}
/* KINEO-STUDIO-ENGENHARIA-2026-10-01 — fundador: "deixar tudo num quadro de engenharia… onde a mágica acontece… tudo
   menorzinho, para a pessoa não ter que rolar para escolher o tempo". Motor, ideia, formato/duração/língua, ajustes
   opcionais e gerar formam UM painel (a seção da ideia e a de ajustes se emendam), ao lado do palco, com a mesma altura. */
@media(min-width:901px){
.composer-proposal .composer-proposal-grid{row-gap:0}
html .stu.composer-proposal[data-stage] .composer-proposal-idea{border-bottom:0;border-bottom-left-radius:0;border-bottom-right-radius:0;box-shadow:none;padding-bottom:6px}
html .stu.composer-proposal[data-stage] .composer-proposal-settings{background:color-mix(in srgb,var(--card) 78%,transparent);border:1px solid color-mix(in srgb,var(--stage-a) 22%,var(--border));border-top:0;border-radius:0 0 18px 18px;padding:0 24px 22px;-webkit-backdrop-filter:blur(18px) saturate(1.25);backdrop-filter:blur(18px) saturate(1.25);box-shadow:var(--sh-card)}
html .stu.composer-proposal[data-stage] .composer-proposal-idea{border-color:color-mix(in srgb,var(--stage-a) 22%,var(--border))}
html .stu.composer-proposal[data-stage] .composer-proposal-settings>.card,html .stu.composer-proposal[data-stage] .composer-proposal-settings .composer-proposal-optional{background:transparent;border:0;border-top:1px solid var(--border);border-radius:0;box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none;padding:14px 0 4px;margin:0}
html .stu.composer-proposal[data-stage] .composer-proposal-settings .pill{min-height:34px;padding:6px 12px;font-size:12.5px}
html .stu.composer-proposal[data-stage] .composer-proposal-settings .row{margin-bottom:8px!important}
html .stu.composer-proposal[data-stage] .composer-proposal-settings .lab{margin-bottom:8px}
.composer-proposal .studio-aspect-where{display:none}
html .stu.composer-proposal[data-stage] .composer-proposal-settings select{width:auto;min-height:34px}
html .stu.composer-proposal[data-stage] .composer-proposal-settings .studio-output-details{margin-top:2px}
html .stu.composer-proposal[data-stage] .composer-proposal-settings .composer-proposal-optional>summary{min-height:34px}
html .stu.composer-proposal[data-stage] .studio-generation-review>.val{font-size:11.5px}
.composer-proposal .studio-generation-review{margin-top:12px;padding:14px;gap:8px}
}
/* KINEO-STUDIO-QUADRO-2026-10-01 — topo mais enxuto para o quadro (ideia + palco) caber na tela do notebook. */
html .stu.composer-proposal .sub{margin-bottom:14px}html .stu.composer-proposal .studio-modes{margin:0 0 18px;padding-bottom:10px}html .stu.composer-proposal h1{margin-bottom:4px}
.composer-proposal-idea{min-width:0;padding:24px;border:1px solid #293341;border-radius:20px;background:linear-gradient(150deg,#151b24,#10141b)}
.composer-proposal-settings{display:flex;flex-direction:column;gap:14px;min-width:0}
.composer-proposal-continuation{grid-column:1 / -1;min-width:0;margin-top:28px}
.composer-proposal-optional{border:1px solid #292a31;border-radius:14px;padding:0 14px;background:#101014}
.composer-proposal-optional>summary{min-height:48px;display:list-item;align-content:center;cursor:pointer;font-size:13px;color:#c9ccd3}
.composer-proposal-optional>div{margin:16px 0}.composer-proposal-optional .cams{grid-template-columns:repeat(2,1fr)}
.composer-proposal .hint{line-height:1.6}.composer-proposal textarea{min-height:180px;resize:vertical}
/* Keep the current creation in the first viewport; completed Shorts follow on scroll. */
/* KINEO-STUDIO-HEROI-2026-09-30 — a ideia não estica mais até o fim da tela: a configuração vem logo embaixo. */
@media(min-width:901px){
  .composer-proposal .studio-prompt{min-height:120px} /* KINEO-STUDIO-ENGENHARIA-2026-10-01 — quadro compacto */
}
 .studio-modes{display:flex;flex-wrap:wrap;gap:8px;padding:5px;margin:20px 0;max-width:1320px;border-bottom:1px solid #27303e}
.studio-modes button,.studio-modes a{display:inline-flex;align-items:center;gap:12px;min-height:44px;padding:10px 18px;border:1px solid transparent;border-radius:12px;background:transparent;color:#aeb9c8;font:600 13px inherit;text-decoration:none;cursor:pointer}
.studio-modes button[aria-pressed=true]{background:#2997ff1f;color:#8fc8ff;border-color:#2997ff55}.studio-modes a:hover,.studio-modes button:hover{background:#ffffff08}.studio-modes :focus-visible{outline:2px solid #2997ff;outline-offset:2px}
.composer-proposal .studio-generation-review{margin-top:18px;background:#0d1929;border-color:#2997ff55;padding:16px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.studio-generation-review>.sum,.studio-generation-review>.go,.studio-generation-review>.gnote{grid-column:1/-1}.composer-proposal .studio-generation-review>.val{display:block;margin:0;font-size:12px}.composer-proposal .studio-generation-review>.val b{display:block;margin-top:3px}.studio-output-details{margin-top:10px;color:#aeb9c8;font-size:12px}.studio-output-details summary{cursor:pointer;min-height:36px;align-content:center}.studio-output-details .hint{font-size:11px}.composer-proposal .composer-proposal-settings .card{padding:18px}
.composer-proposal-how{margin-top:24px}.composer-proposal-how>summary{min-height:44px;align-content:center;cursor:pointer;color:#a1a1aa;font-size:13px}
.stu .pk .pk-tx>.pill[role=button]{display:inline-flex;align-items:center;min-height:44px;max-width:100%;margin-top:8px;padding:8px 12px;border-radius:10px;border:1px solid rgba(92,179,255,.5);background:rgba(41,151,255,.12);color:#b8dfff;box-shadow:none;font-size:12px;line-height:1.5;white-space:normal;overflow-wrap:anywhere;text-align:start}
.stu .pk .pk-tx>.pill[role=button]:hover{background:rgba(41,151,255,.22);border-color:#7cc0ff;transform:none}
.stu .pk .pk-tx>.pill[role=button]:focus-visible{outline:2px solid #b8dfff;outline-offset:3px;background:rgba(41,151,255,.22)}
@media(max-width:600px){.composer-proposal .studio-generation-review{grid-template-columns:repeat(2,minmax(0,1fr))}.studio-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.studio-modes button,.studio-modes a{padding:10px}}
@media(max-width:900px){.composer-proposal .composer-proposal-grid{grid-template-columns:1fr;grid-template-rows:none;gap:18px}.composer-proposal .composer-proposal-idea,.composer-proposal .composer-proposal-settings{grid-column:1;grid-row:auto}.studio-engine-hero{grid-column:1;grid-row:auto;position:static;order:-1}.composer-proposal-idea{padding:16px}.composer-proposal textarea{min-height:160px}}
@media(max-width:900px){.composer-proposal .studio-prompt{min-height:260px}}
/* KINEO-STUDIO-CLS-2026-10-13 — o cartão do primeiro filme mora embaixo da caixa da ideia; vazio, não ocupa nada. */
.studio-first-film-slot{margin-top:10px}.studio-first-film-slot:empty{display:none}
`
