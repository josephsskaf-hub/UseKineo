// lib/freeTierOffer.ts — [KINEO-TRIAL-SWAP-2026-08-07] — TROCA ATÔMICA do
// free tier + copy, decidida por UMA flag.

import { creditCostForDuration, DURATION_REFERENCE_SECONDS } from './credits/engineCost'
import { FREE_FILM_ENGINE_NAME } from './freeFilmEngine' // KINEO-LLMS-K4-2910
import { CARD_ENTRY_COPY, CARD_ENTRY_ONLY, CARD_ENTRY_TRIAL_CREDITS, FREE_ENTRY_COUNTRY_CLAUSE_MIRROR } from './entryPolicy'
// KINEO-E4-CONSERTO-2026-09-29 (revisão de regressão, achado 1) — com a saída B ligada, conta de país fora da lista
// nasce com 0 crédito: "every new account gets 10 free credits" virou mentira para ela. A cláusula ' in supported
// countries' qualifica o CRÉDITO (não só o filme) em toda frase pública do grant. Vem do espelho da entryPolicy (que
// este módulo já importa — nenhuma aresta nova para os loaders estritos dos guardiões); o guardião da E4 exige
// espelho === FREE_FILM_COUNTRY_CLAUSE (lib/freeFilmPolicy.ts), então 'todos' a apaga. Nenhuma lista de país em texto público.
const CC: string = FREE_ENTRY_COUNTRY_CLAUSE_MIRROR ?? ''
/** A cláusula do grant para as superfícies que já importam este módulo (páginas, comparações, respostas do ChatGPT). */
export const GRANT_COUNTRY_CLAUSE: string = CC
//
//   KINEO_REVERSE_TRIAL_ENABLED === 'true'  (a MESMA flag de lib/reverseTrial.ts)
//
// ── O QUE ESTE ARQUIVO É ────────────────────────────────────────────────────
// A verdade única sobre "o que o plano free oferece", nas DUAS versões:
//
//   FLAG OFF (produção hoje): 3 Fast watermarked por janela rolante de 24h.
//   FLAG ON  (reverse trial): todo signup novo ganha trial Creator (40 créditos,
//     tudo exceto Studio — ver lib/reverseTrial.ts); o free tier residual
//     pós-trial vira 1 Kineo 1/SEMANA (janela rolante de 7 dias, KINEO-COTA-SEMANAL-2026-09-17), 15s máx,
//     watermarked. (480p ficou PENDENTE — o pipeline Creatomate não tem knob de
//     resolução hoje; ver docs/SPRINT do dia.)
//
// COMPORTAMENTO e COPY leem o MESMO objeto: não existe estado em que o
// enforcement mudou e a promessa não (nem o contrário).
//
// ── COMO USAR ───────────────────────────────────────────────────────────────
// Server (páginas, API routes, crons, lib server-side):
//     const OFFER = getFreeTierOffer()
// Client components: NUNCA chamar getFreeTierOffer() — process.env desta flag
// não existe no bundle do browser e o resultado seria SEMPRE a versão OFF
// (copy velha com a flag ligada, o bug exato que esta troca proíbe). Usar:
//     const OFFER = useFreeTierOffer()   // components/FreeTierOfferProvider.tsx
// O provider é montado no app/layout.tsx (server) com o valor já resolvido.
//
// Para as ~90 frases de marketing de cauda longa (FAQ, comparações, e-mails),
// o call site mantém o literal ATUAL e troca pela versão nova via:
//     ft(OFFER, 'literal atual…', OFFER.copy.sentence)
// Com a flag OFF isso devolve o literal byte a byte — diff de runtime zero por
// construção, auditável no próprio call site. Com a flag ON, devolve a copy
// nova, que mora TODA aqui (campos de `copy`), nunca no call site.
//
// ── SSG / CACHE (decisão registrada) ────────────────────────────────────────
// As páginas de marketing são estáticas (SSG). Na Vercel, mudar uma env var só
// tem efeito com REDEPLOY — e o redeploy reconstrói todas as páginas estáticas
// e invalida o cache do deployment inteiro. Logo build-time e runtime leem o
// MESMO valor por deployment e a troca é atômica por deploy. Por isso NÃO
// adicionamos `dynamic`/`revalidate` (que sacrificariam o SSG das ~28 páginas
// de SEO à toa). Procedimento de virada: setar a env na Vercel E redeployar —
// nunca considerar a flag "ligada" antes do deploy novo estar servindo.

export interface FreeTierCopy {
  /** Frase-âncora aprovada pelo fundador (superfícies de destaque/CTA). */
  headline: string
  /** Free tier residual, forma curta. */
  residual: string
  /** Frase completa canônica para copy corrida (FAQ, parágrafos, e-mails). */
  sentence: string
  /** Chip/badge curto (linhas "· No card · Starter…"). */
  chip: string
  /** Chip em minúsculas (uso no meio de linha). */
  chipLower: string
  /** Descrição do card "Free" no pricing. */
  planCardBody: string
  /** Rótulo da janela para contadores ("today" / "this month"). */
  counterNoun: string
  /** Linha de limite exibida em modais/paywalls ("3 Fast previews every 24h"). */
  planLimitLine: string
  /** Mensagem 402 do enforcement no /api/compose. */
  limitHitError: string
  /** Frase autocontida para as páginas de comparação (lib/comparisons.ts). */
  cmpKineoFree: string
  /** Assunto do e-mail de cap atingido (cron send-cap-hit). */
  limitHitEmailSubject: string
  /** Primeiro parágrafo do e-mail de cap (texto puro). */
  limitHitEmailIntro: string
  /** Primeiro parágrafo do e-mail de cap (com markup <strong>). */
  limitHitEmailIntroHtml: string
  /** Linha "espere a cota voltar" dos e-mails de cap. */
  limitResetLine: string
  /**
   * KINEO-SEO-CTA-TRIAL-2026-08-07 — rótulo do BOTÃO primário das páginas de
   * aquisição. Entrou aqui porque a troca atômica cobriu meta, chip e FAQ e
   * deixou de fora justamente a string com maior taxa de leitura da página: o
   * botão. A dobra prometia "Free Creator trial — 50 credits" e o botão logo
   * abaixo vendia o free tier ANTIGO ("Make a Fast video free"), que com a flag
   * ON nem existe mais (1 Fast/mês). Quem lê só o botão — a maioria — recebia
   * a oferta fraca.
   */
  ctaPrimary: string
  /** Título do bloco de CTA (h2) das mesmas páginas. Mesmo motivo. */
  ctaHeading: string
}

export interface FreeTierOffer {
  /** true = reverse trial ligado (free tier novo + copy nova). */
  reverseTrial: boolean
  /** true = versão B (lib/entryPolicy.ts): sem free tier; a única entrada é o trial de $1. */
  cardEntry: boolean
  /** Vídeos Fast grátis por janela. */
  limit: number
  /** Janela rolante do limite, em ms. */
  windowMs: number
  /** Duração máxima (s) de um Fast grátis; null = sem clamp extra. */
  maxFreeFastSeconds: number | null
  copy: FreeTierCopy
}

// OFF = o comportamento e a copy de HOJE, byte a byte onde compartilhado.
const OFF_COPY: FreeTierCopy = {
  headline: 'Create up to 3 watermarked Fast videos every 24 hours — no card.',
  residual: '3 free Shorts every 24h',
  sentence:
    'A new account can create, watch, download and share up to 3 watermarked Fast videos every 24 hours with no card.',
  chip: 'Up to 3 watermarked Fast videos / 24h',
  chipLower: 'up to 3 watermarked Fast videos / 24h',
  planCardBody:
    'Create, watch, download and share up to 3 watermarked Fast videos every 24h, no card. Free access grants no credits or premium AI Generated videos.',
  counterNoun: 'today',
  planLimitLine: 'Fast previews every 24h',
  limitHitError:
    "You've hit today's free limit (3 Fast previews). Keep creating with Starter — charged in USD worldwide. Cancel anytime.",
  cmpKineoFree: 'Kineo free: up to 3 watermarked Fast videos every 24 hours, no card.',
  limitHitEmailSubject: "You hit today's free limit — Starter removes the wall",
  limitHitEmailIntro:
    "You've used up today's free Fast previews — the cap is 3 every 24 hours.",
  limitHitEmailIntroHtml:
    "You've used up <strong>today's free Fast previews</strong> — the cap is 3 every 24 hours.",
  limitResetLine:
    'Or wait for the reset — free previews come back every 24 hours, and your videos stay in your library either way.',
  // Literais atuais das paginas, byte a byte (diff zero com a flag OFF).
  ctaPrimary: 'Make a Fast video free →',
  ctaHeading: 'Make a faceless Fast video free',
}

// KINEO-GRANT-COPY-UNICA-2026-08-17 — O NÚMERO DO GRANT AGORA TEM UMA FONTE SÓ.
//
// A aprovação de HOJE (40 → 50, "se só muda 1 dólar, pode mudar pra 50") mexeu
// em `TRIAL_CREDIT_CAP` e na maior parte da copy, mas o número estava digitado
// à mão em 9 frases deste arquivo e em 3 call sites. Duas delas ficaram para
// trás — e uma era o BOTÃO PRIMÁRIO ("Start free — 40 Creator credits →"),
// logo abaixo de uma dobra que dizia 50. A pessoa lia dois números na mesma
// tela e o menor estava no botão.
//
// Por que a constante mora AQUI e não é importada de lib/reverseTrial.ts:
// este arquivo entra no bundle do browser via `swapFreeTierCopy`. Ele só pode
// importar módulos puros e client-safe como engineCost; importar
// reverseTrial.ts aqui arrastaria `@supabase/supabase-js` e fecharia um ciclo.
// A trava fica na direção que já existe: reverseTrial.ts (que JÁ importa este
// arquivo) carrega uma asserção de tipo que quebra o `tsc` se os dois números
// divergirem. Mexer no teto sem mexer na copy passa a não compilar.
// KINEO-TRIAL-25-2026-08-21 — 80 → 25. Espelho de TRIAL_CREDIT_CAP; a trava de
// tipo em reverseTrial.ts quebra o build se os dois divergirem (foi ela que
// obrigou esta linha a mudar junto, exatamente como foi desenhada para fazer).
// O porquê do número está inteiro no bloco KINEO-TRIAL-25 de lib/reverseTrial.ts
// — resumo: $17/dia de fal contra 2 assinaturas em 14 dias, e nenhum abuso
// (ninguém fez 3+ vídeos caros), então o corte é no TAMANHO, não no motor.
export const TRIAL_GRANT_CREDITS_COPY = 10 // KINEO-TRIAL-10-2026-09-16 (fundador) — espelho de TRIAL_CREDIT_CAP

// ON = decisão do fundador (docs/ORDENS-AQUISICAO-2026-08-02.md, bloco
// "DECISÕES FINAIS — REVERSE TRIAL"). NUNCA mencionar desconto/50% aqui:
// o 50% é exclusivo dos e-mails D5/D10 pós-trial, jamais superfície pública.
// KINEO-VERSAO-B: sob a porta única, a conta que faz filme tem os 80 do trial de $1, não 25.
// KINEO-GRANT-RENDER-UNICO-2026-09-08 (M7) — O NUMERO QUE A CASA PODE MOSTRAR.
//
// TRIAL_GRANT_CREDITS_COPY acima e o espelho HISTORICO de TRIAL_CREDIT_CAP (25):
// existe para a assercao de tipo de lib/reverseTrial.ts e para a copy da versao
// A, que volta a valer se o fundador desligar CARD_ENTRY_ONLY. Ele NAO e o
// numero em vigor. Sob a porta de $1, quem faz filme tem 80.
//
// Oito superficies renderizavam o 25 CRU, fora de qualquer swap, e por isso
// publicavam o mundo antigo mesmo com a porta ligada — inclusive um JSON-LD
// (omni-flash-vs-sora) e o rotulo do botao das paginas de motor. Quem MOSTRA o
// grant usa esta constante; quem guarda a copy da versao A continua usando
// aquela, dentro de ft()/<FreeTierCopy>, onde o swap decide.
// scripts/test-grant-copy-single-source.mjs trava a volta.
export const TRIAL_CREDITS_SHOWN = CARD_ENTRY_ONLY ? CARD_ENTRY_TRIAL_CREDITS : TRIAL_GRANT_CREDITS_COPY
const G = TRIAL_CREDITS_SHOWN
// KINEO-TRIAL-FILMES-2026-08-20 — "80 credits" não significa nada para quem
// acabou de chegar; "4 AI films" significa tudo. É a mesma regra que a página
// de preços já segue (fala em filmes, não em créditos) e agora vale também na
// porta de entrada — que é onde a pessoa decide se vale a pena criar a conta.
// Derivado do grant ÷ custo do Seedance de 60s (o motor premium que o grant
// atual consegue cobrir), nunca digitado: se um dos dois mudar, acompanha.
export const TRIAL_FILMS = Math.floor(
  G / creditCostForDuration('cinematic_ai', true, 60),
)

// ═══ KINEO-TRIAL-COBRE-MOTOR-2026-08-21 ════════════════════════════════════
// A auditoria de hoje (grant 80 → 25) achou frases que não ficaram só
// DESATUALIZADAS — ficaram FALSAS, que é uma categoria pior:
//
//   "Kling 2.5 costs 50 credits per video, so the 80 free credits cover one."
//        → com 25 créditos NÃO cobre nenhum. A frase promete um vídeo que a
//          pessoa não vai conseguir fazer, na página de SEO daquele motor.
//   "the first four Seedance films come out of the free credits"
//        → com 25 é UM. Prometia quatro.
//
// O defeito não é o número: é a frase ter sido escrita como AFIRMAÇÃO FIXA
// sobre uma relação entre DUAS variáveis (o grant e o preço do motor), das
// quais nenhuma é estável. Toda vez que qualquer uma muda, a frase mente — e
// mente em página pública, sobre o que o cliente vai receber de graça.
//
// Esta função existe para que a frase não seja mais escrita: ela é CALCULADA.
// Quem escrever copy nova sobre "o trial cobre quantos vídeos deste motor?"
// chama isto e não digita número nenhum.
/** Quantos filmes de um motor de `custo` créditos o trial cobre. 0 = nenhum. */
export function trialFilmsForEngine(custo: number): number {
  if (!Number.isFinite(custo) || custo <= 0) return 0
  return Math.floor(G / custo)
}

// KINEO-EXIT-INTENT-VERDADE-2026-09-27 (sprint16h V1) — O GRANT COBRE KINEO 1,
// NÃO SEEDANCE. Com 10 créditos, TRIAL_FILMS (Seedance de 60s = 25cr) dá ZERO —
// e o modal de saída publicava "enough for 0 Seedance films". O número que a
// casa pode prometer é o de Kineo 1: custo PAGO de 60s (é assim que o trial
// debita; o Kineo 1 a 0cr é a cota semanal, não crédito), a mesma conta que o
// /llms.txt usa para dizer "Kineo 1 (2 full reference videos)". Derivado de
// G ÷ custo: se o grant ou o preço mudar, a frase acompanha. Nunca digitado.
export const TRIAL_KINEO1_FILMS = trialFilmsForEngine(
  creditCostForDuration('fast', true, DURATION_REFERENCE_SECONDS),
)

// ═══ KINEO-FILME-GRATIS-15S-2026-09-29 — decisão do fundador (29/09): o filme grátis de quem chega é o SEEDANCE 1.5
// DE 15 s (7 cr), pago pelos 10 créditos do trial (TRIAL_CREDIT_CAP intocado; sobram 3). O Kineo 1 saiu da vitrine
// (E1, KINEO1_PUBLIC=false) e a cota semanal de Kineo 1 deixa de ser ANUNCIADA (o mecanismo fica até a E4).
// TRIAL_KINEO1_FILMS acima fica exportado só como histórico/leitores antigos — nenhuma copy pública o cita mais.
// Regra de texto público: "free 15-second film (Seedance 1.5)". Custo de creditCostForDuration (a mesma função que
// cobra), filmes = G ÷ custo — nunca digitados. Os segundos são espelho de lib/durationByEngine SEEDANCE_SHORT_SECONDS
// (sem import de propósito: ~40 guardiões carregam este módulo com lista fechada de imports); o guardião
// scripts/test-copy-filme-gratis-15s-2026-09-29.mjs confere a igualdade executando os dois.
export const TRIAL_FREE_FILM_SECONDS = 15
export const TRIAL_FREE_FILM_CREDITS = creditCostForDuration('cinematic_ai', true, TRIAL_FREE_FILM_SECONDS)
/** KINEO-CREDITO-POR-SEGUNDO-2612 — os créditos com que a conta grátis nasce, por regra: 10 na de hoje; na nova, o preço do mesmo filme grátis de 15 s
 *  (15), para ele continuar zerando a conta. Quem nasce em qual: regraDeQuemChega, em lib/credits/regraDoCredito2701.ts. */
export function creditosDaContaNova(regra: 'filme' | 'segundo'): number {
  return regra === 'segundo' ? creditCostForDuration('cinematic_ai', true, TRIAL_FREE_FILM_SECONDS, regra) : TRIAL_GRANT_CREDITS_COPY
}
/** KINEO-CREDITO-VITRINE-2612 — o número que a casa MOSTRA (TRIAL_CREDITS_SHOWN) pela regra de quem lê. */
export function creditosMostrados(regra: 'filme' | 'segundo'): number {
  return CARD_ENTRY_ONLY ? TRIAL_CREDITS_SHOWN : creditosDaContaNova(regra)
}
export const TRIAL_SEEDANCE15_FILMS = trialFilmsForEngine(TRIAL_FREE_FILM_CREDITS)
// KINEO-LLMS-K4-2910 — duração e crédito preservados; só o nome acompanha o interruptor do motor.
export const FREE_FILM_LABEL = `free ${TRIAL_FREE_FILM_SECONDS}-second film (${FREE_FILM_ENGINE_NAME})`

// KINEO-GRATIS-QUE-VENDE-1012 — frase-fonte única do filme grátis (dono 10/12 14:21, opção A).
// Derivada exclusivamente de TRIAL_FREE_FILM_SECONDS e GRANT_COUNTRY_CLAUSE (zero número digitado à mão;
// sem "unlimited"/"daily"; selo honesto de duração, marca d'água e cláusula de país preservados).
export type FreeFirstFilmOfferLang = 'en' | 'pt' | 'de' | 'fr' | 'es'

export function freeFirstFilmOfferSentence(lang: FreeFirstFilmOfferLang = 'en'): string {
  const s = TRIAL_FREE_FILM_SECONDS
  const hasCountryClause = GRANT_COUNTRY_CLAUSE.trim().length > 0
  switch (lang) {
    case 'pt':
      return `Primeiro filme grátis, sem cartão: um Short narrado completo com cenas geradas por IA, narração, legendas e música (${s} segundos, com marca d'água)${hasCountryClause ? ' em países elegíveis' : ''}.`
    case 'de':
      return `Erster Film kostenlos, ohne Karte: ein fertiger vertikaler Short mit KI-Szenen, Stimme, Untertiteln und Musik (${s} Sekunden, mit Wasserzeichen)${hasCountryClause ? ' in unterstützten Ländern' : ''}.`
    case 'fr':
      return `Premier film gratuit, sans carte : un Short narré complet avec scènes IA, voix off, sous-titres et musique (${s} secondes, avec filigrane)${hasCountryClause ? ' dans les pays éligibles' : ''}.`
    case 'es':
      return `Primer video gratis, sin tarjeta: un Short narrado completo con escenas IA, voz en off, subtítulos y música (${s} segundos, con marca de agua)${hasCountryClause ? ' en países compatibles' : ''}.`
    case 'en':
    default:
      return `Free first film, no card: a complete narrated Short with AI scenes, voiceover, captions and music (${s}-second, watermarked)${GRANT_COUNTRY_CLAUSE}.`
  }
}

/** Frase-fonte canônica em inglês para /llms.txt, /api/facts, /facts, respostas citadas e entradas públicas. */
export const FREE_FIRST_FILM_OFFER_SENTENCE: string = freeFirstFilmOfferSentence('en')

/** Versões derivadas por idioma (en, pt, de, fr, es) — mesma regra, mesma fonte. */
export const FREE_FIRST_FILM_OFFER_BY_LANG: Readonly<Record<FreeFirstFilmOfferLang, string>> = {
  en: FREE_FIRST_FILM_OFFER_SENTENCE,
  pt: freeFirstFilmOfferSentence('pt'),
  de: freeFirstFilmOfferSentence('de'),
  fr: freeFirstFilmOfferSentence('fr'),
  es: freeFirstFilmOfferSentence('es'),
}

/**
 * Versão pública protegida contra o modo somente cartão (CARD_ENTRY_ONLY):
 * quando CARD_ENTRY_ONLY está ativo, devolve '' para que páginas citáveis,
 * metaDescription e aberturas nunca anunciem "no card" em modo de cartão obrigatório.
 */
export function publicFreeFirstFilmOfferSentence(lang: FreeFirstFilmOfferLang = 'en'): string {
  if (CARD_ENTRY_ONLY) return ''
  return freeFirstFilmOfferSentence(lang)
}

/**
 * Variante vigente para consumidores globais (/llms.txt, /api/facts, /facts, Home, FAQ JSON-LD):
 * só anuncia "Free first film, no card" quando CARD_ENTRY_ONLY está desligado e o reverseTrial
 * sem cartão está ativo; em modo com cartão ou reverse trial desligado retorna ''.
 */
export function activeFreeFirstFilmOfferSentence(
  offer: { readonly reverseTrial: boolean },
  lang: FreeFirstFilmOfferLang = 'en',
): string {
  if (CARD_ENTRY_ONLY || !offer.reverseTrial) return ''
  return freeFirstFilmOfferSentence(lang)
}

// ═══ KINEO-VERDADE-TRIAL-2026-10-05 — a promessa "todos os motores liberados" no trial MORREU (fundador 05/10).
// A frase era verdade de ACESSO e mentira de SALDO: com o grant do trial ninguém paga um Kling/Veo, e conta grátis sem
// plano é recusada nos motores premium (app/api/generate-video-cinematic, gate isPaidUser). Estava espalhada em ~66
// pontos de ~38 arquivos e cada um derivava sozinho. Agora a promessa do trial é UMA frase, calculada do grant ÷ custo
// do filme de 15 s (a mesma função que cobra) — se o grant deixar de cobrir o filme, a frase deixa de prometê-lo.
// scripts/test-verdade-trial-2026-10-05.mjs reprova a volta da frase velha em app/, lib/ e components/.
/** "enough for your first 15-second AI film" — o que o grant do trial compra, derivado. */
export const TRIAL_FIRST_FILM_PHRASE: string = TRIAL_SEEDANCE15_FILMS >= 1
  ? `enough for your first ${TRIAL_FREE_FILM_SECONDS}-second AI film`
  : `a head start on your first AI film`
/** Forma curta para chips e células de tabela: "first AI film, 15 s". */
export const TRIAL_FIRST_FILM_SHORT: string = TRIAL_SEEDANCE15_FILMS >= 1
  ? `first AI film, ${TRIAL_FREE_FILM_SECONDS} s`
  : `a head start on a first AI film`
/** Onde os motores premium começam — a outra metade da verdade (acesso a Kling/Veo exige plano pago). */
export const PREMIUM_ENGINES_FROM_STARTER = 'Check available engines and credits in Film'

// KINEO-ENTRADA-SEEDANCE15-2026-09-29 (E2b) — O FILME GRÁTIS VIRA O SEEDANCE 1.5 DE 15 s. Com a entrada nova ligada
// (SEEDANCE_15S_PUBLIC), o que o grant compra é o filme curto do Seedance, no custo PAGO de 15 s (é assim que o trial
// debita — creditCostForDuration, a mesma função da rota). Derivado de G ÷ custo, nunca digitado: com o trial de 10 e o
// 15 s a 7, dá 1. O 15 é o espelho de SEEDANCE_SHORT_SECONDS (lib/durationByEngine.ts) — este módulo não ganha import
// novo (os guardiões o carregam com mocks contados); scripts/test-entrada-seedance15-2026-09-29.mjs confere a igualdade.
// Junção E2b+E3 (29/09): as duas entregas nasceram com a mesma constante; a fonte única é o bloco da E3 acima
// (TRIAL_FREE_FILM_SECONDS/CREDITS → TRIAL_SEEDANCE15_FILMS). TRIAL_SEEDANCE15_SECONDS fica como NOME da E2b para os
// seus leitores (ExitIntentOffer, guardião da entrada) — é o mesmo número, não um segundo.
export const TRIAL_SEEDANCE15_SECONDS = TRIAL_FREE_FILM_SECONDS

// ⚠️ KINEO-TETO-COPY-2026-08-20 — A COPY DO MODELO NOVO (leia antes de mexer)
// O modelo mudou DUAS VEZES em 20/08 e a segunda desfez a primeira. Registro
// as duas para ninguém refazer o caminho:
//   1ª: trial pago de $1 com cartão obrigatório. Morreu no mesmo dia, quando
//       o estudo dos 5 concorrentes mostrou que NENHUM cobra entrada e que só
//       5% de 65 ferramentas do segmento pedem cartão — três delas usam "no
//       credit card required" como frase de venda.
//   2ª (a que vale): modelo do OpusClip adaptado. Sem cartão, sem taxa. O
//       trial abre TODOS os motores — inclusive os caros, que é onde ganhamos
//       deles — e o vídeo sai COM MARCA D'ÁGUA. O download limpo é o paywall.
// A frase-chave da copy é "yours to keep": a pessoa não compra promessa,
// compra a posse de um filme que ela JÁ fez e já viu.
// (bloco anterior mantido abaixo para histórico)
// ⚠️ KINEO-TRIAL-CARTAO-COPY-2026-08-20 — TODA PROMESSA DE "NO CARD" SAIU.
// O fundador viu a tela de cadastro e apontou: "aqui fala que no card
// required, e sim precisa do card não?". Está certo, e o problema era maior
// que a frase — era INCOERÊNCIA DE MODELO. Enquanto a conta nova ganhasse os
// créditos de graça, o trial com cartão que acabamos de construir não
// substituiria nada: ninguém entrega o cartão para receber o que já ganha
// sem ele.
// Estas frases são a fonte única de ~20 superfícies (landing, signup, login,
// páginas de SEO, comparativos, e-mails). Corrigir aqui conserta todas de uma
// vez — foi assim que a V6 fechou 273 preços chumbados.
// O que a copy passa a dizer, e é literalmente o que o Stripe faz: uma semana
// grátis, cartão na entrada, cobrança no dia 8, cancelamento em um clique.
// Dizer "cancele quando quiser" ao lado do cartão não é amaciar a pílula — é
// a informação que faz a pessoa clicar sem medo E o que nos protege de
// contestação depois.
const ON_COPY: FreeTierCopy = {
  headline:
    // ⚠️ KINEO-TRIAL-25-2026-08-21 — PLURAL DERIVADO, NÃO ESCRITO.
    // Com o grant em 80 esta frase dizia "Make 4 AI films free" e o plural era
    // verdade por acidente. Com 25, TRIAL_FILMS vira 1 e a MESMA frase passaria
    // a publicar "Make 1 AI films free" — erro de inglês na PRIMEIRA linha que
    // um estrangeiro lê do produto. O `tsc` não pega isso: gramática não é tipo.
    // É o mesmo gênero de defeito que a trava de compilação acima resolveu para
    // o NÚMERO; aqui a trava é derivar a palavra do número, na mesma expressão.
    // KINEO-OFFER-COPY-FILME-PRIMEIRO-1012 — a frente da frase é o 1º filme grátis; "10 free credits" segue como mecanismo citado.
    `Make your first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits on signup). Longer films depend on engine and duration. Trial videos are watermarked; upgrade for clean downloads.`,
  // KINEO-FILME-GRATIS-15S-2026-09-29 — a cota semanal deixou de ser anunciada (o mecanismo segue até a E4). Revisão da
  // E2b: deixar de anunciar NÃO é negar — "no recurring free films" desmentia o limitHitError/limitResetLine abaixo.
  residual: 'your saved library',
  // KINEO-EXIT-INTENT-VERDADE-2026-09-27 (sprint16h V1) — "every engine
  // unlocked — Kling 3 …" era verdade de ACESSO e mentira de SALDO: com
  // 10 créditos ninguém faz um Kling 3 (150cr) nem um Seedance (25cr). É esta
  // frase que o ChatGPT lê (único canal que paga, 3/119). Agora ela diz o que
  // o grant COMPRA (Kineo 1, derivado) e onde os motores de IA começam
  // (Starter). Números de G e TRIAL_KINEO1_FILMS — nunca digitados.
  sentence:
    `Every new account${CC} gets ${G} free credits = a ${FREE_FILM_LABEL}; check available lengths and engines in Film. Films come out watermarked; a plan removes the watermark and unlocks clean downloads.`,
  // KINEO-VERDADE-TRIAL-2026-10-05 · KINEO-OFFER-COPY-FILME-PRIMEIRO-1012 — filme primeiro, créditos como mecanismo citado.
  chip: `First ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,
  chipLower: `first ${TRIAL_FREE_FILM_SECONDS}-second AI film free${CC} (${TRIAL_GRANT_CREDITS_COPY} free credits)`,
  planCardBody:
    `Free to start${CC}: ${G} free credits = a ${FREE_FILM_LABEL}; longer films and the other AI engines from Starter. Watermarked while you try; a plan makes them yours to keep.`,
  counterNoun: 'this week', // KINEO-COTA-SEMANAL
  planLimitLine: `one ${FREE_FILM_LABEL} with the trial credits`,
  // Texto da RECUSA do mecanismo antigo (compose free-plan-fast). KINEO-E4-SAIDA-B-2026-09-29: a cota de Kineo 1 morreu
  // (limit 0 abaixo); a conta grátis comum é recusada ANTES, com kineo1_retired (lib/kineo1Gate.ts). Esta frase só chega
  // a quem o portão deixa passar sem pagar (conta da casa / Autopilot sem has_paid) — sem prometer volta semanal.
  limitHitError:
    'This engine is now on paid plans only. Keep creating now with Starter. Cancel anytime.',
  cmpKineoFree:
    `Kineo: ${G} free credits on signup${CC} = a ${FREE_FILM_LABEL}; check available lengths and engines in Film. Trial films are watermarked; any paid plan unlocks clean downloads.`,
  // KINEO-E4-SAIDA-B-2026-09-29 — sem cota de Kineo 1 não existe "volta em 7 dias"; o send-cap-hit sai cedo com
  // limit 0 (quota_off) e estas linhas ficam só como texto coerente, nunca como promessa.
  limitHitEmailSubject: 'This engine is now on paid plans — Starter keeps you creating',
  limitHitEmailIntro:
    'This engine is now on paid plans only.',
  limitHitEmailIntroHtml:
    'This engine is now on <strong>paid plans only</strong>.',
  limitResetLine:
    'Your videos stay in your library either way.',
  // Nomeia a coisa MAIOR que a pessoa recebe no clique, sem prometer desconto
  // (guardrail do fundador: 50%/COMEBACK50 nunca em superficie publica) e sem
  // numero de tracao. O numero e verificavel: e o grant exato, derivado.
  ctaPrimary: `Start free — your first AI film →`, // KINEO-VERDADE-TRIAL-2026-10-05
  // Primeira oracao da headline aprovada pelo fundador, verbatim.
  ctaHeading: 'Make a real film free — keep it for $9',
}

const DAY_MS = 24 * 60 * 60 * 1000

const OFF_OFFER: FreeTierOffer = {
  reverseTrial: false,
  cardEntry: false,
  limit: 3,
  windowMs: DAY_MS, // idêntico a FREE_FAST_WINDOW_MS (lib/freeFastQuota.ts)
  maxFreeFastSeconds: null,
  copy: OFF_COPY,
}

// ═══ KINEO-COTA-SEMANAL-2026-09-17 — 1 Kineo 1 grátis por SEMANA (fundador: "vai cota grátis 1x semana") ═══
// Estudo de mercado de 17/09 (docs/ESTUDO-MERCADO-CONVERSAO-2026-09-17.md): InVideo renova a cota toda segunda,
// Higgsfield e Kling todo dia; a casa dava 1 a cada 30 dias e ninguém voltava (170 trials encerrados, 6 voltaram).
// A cota é o motivo de VOLTAR; o crédito não é isca. Mesma mecânica (janela rolante, reservas contadas no compose,
// corte de 15 s, marca d'água); só a janela encurta. Custo ≈ US$ 0,10-0,15 por filme grátis.
// ═══ KINEO-E4-SAIDA-B-2026-09-29 — a cota de KINEO 1 MORRE (fundador 29/09: "Kineo 1 fora do jogo"). limit 0 = o
// compose recusa na 1ª reserva e todo leitor de `limit` (Studio, next-action, nudge, send-cap-hit, carta semanal) já
// trata 0 como "sem filme grátis recorrente" (o mesmo 0 da versão B de 08/09). A conta grátis comum nem chega à
// reserva: o portão do Kineo 1 (lib/kineo1Gate.ts) recusa antes, com kineo1_retired. A cota semanal NOVA é outra
// coisa — 1 Seedance 1.5 de 15 s por semana, só país rico (lib/freeWeeklyFilm.ts) — e não passa por este objeto.
export const FREE_FAST_WEEKLY_WINDOW_MS = 7 * DAY_MS
const ON_OFFER: FreeTierOffer = {
  reverseTrial: true,
  cardEntry: false,
  limit: 0,
  windowMs: FREE_FAST_WEEKLY_WINDOW_MS,
  maxFreeFastSeconds: 15,
  copy: ON_COPY,
}

/** Puro, sem env — é o que o provider client-side recebe já resolvido. */
// KINEO-VERSAO-B-ENTRADA-1-DOLAR-2026-09-08 — ordem do fundador ("tirar os 25
// créditos de todos"): sem free tier. `limit: 0` faz o /api/compose recusar o
// Fast grátis na primeira reserva (reservas > limit); a copy é a da porta de $1.
// `reverseTrial: true` de propósito: todo call site `ft(OFFER, legacy, on)`
// cai no ramo ON e recebe a copy da porta (ver swapFreeTierCopy abaixo).
const CARD_ENTRY_TIER_COPY: FreeTierCopy = {
  headline: CARD_ENTRY_COPY.headline,
  residual: 'No free tier — $1 trial only',
  sentence: CARD_ENTRY_COPY.sentence,
  chip: CARD_ENTRY_COPY.chip,
  chipLower: CARD_ENTRY_COPY.chip,
  planCardBody:
    'Kineo starts at $1: 7 days of Creator with 80 credits. Then $19.90/month for about one film a day, cancel anytime. There is no free tier.',
  counterNoun: 'this month',
  planLimitLine: 'free Fast videos — none; every account starts with the $1 trial',
  limitHitError:
    'Kineo starts at $1: 7 days of Creator with 80 credits. Start your trial to make this film.',
  cmpKineoFree: 'Kineo: no free tier — $1 for 7 days of Creator (80 credits), then $19.90/month.',
  limitHitEmailSubject: 'Start your Kineo trial — $1 for 7 days',
  limitHitEmailIntro: 'Your account has no credits yet — Kineo starts with a $1 trial: 7 days of Creator with 80 credits.',
  limitHitEmailIntroHtml: 'Your account has no credits yet — Kineo starts with a <strong>$1 trial</strong>: 7 days of Creator with 80 credits.',
  limitResetLine: 'Start the trial whenever you are ready — your account and your ideas are saved.',
  ctaPrimary: CARD_ENTRY_COPY.ctaLong,
  ctaHeading: 'Make a real film for $1 — 7 days of Creator',
}
const CARD_ENTRY_OFFER: FreeTierOffer = {
  reverseTrial: true,
  cardEntry: true,
  limit: 0,
  windowMs: 30 * DAY_MS,
  maxFreeFastSeconds: 15,
  copy: CARD_ENTRY_TIER_COPY,
}

export function buildFreeTierOffer(reverseTrialEnabled: boolean): FreeTierOffer {
  if (CARD_ENTRY_ONLY) return CARD_ENTRY_OFFER
  return reverseTrialEnabled ? ON_OFFER : OFF_OFFER
}

/**
 * SERVER-SIDE ONLY. Mesmo idioma de flag de lib/reverseTrial.ts: igualdade
 * estrita com 'true'; qualquer outro valor = OFF. Não importamos REVERSE_TRIAL_
 * ENABLED de lá porque aquele módulo puxa @supabase/supabase-js e este precisa
 * ser importável por qualquer página de marketing sem arrastar peso — mas a
 * flag é a MESMA env var, lida com o MESMO predicado.
 */
export function getFreeTierOffer(): FreeTierOffer {
  if (typeof window !== 'undefined') {
    // Num client component isto SEMPRE devolveria OFF (env server não existe no
    // browser) — copy velha com a flag ligada. O caminho certo é useFreeTierOffer().
    console.warn('[freeTierOffer] getFreeTierOffer() called in the browser — use useFreeTierOffer() instead')
  }
  return buildFreeTierOffer(process.env.KINEO_REVERSE_TRIAL_ENABLED === 'true')
}

/** KINEO-CREDITO-POR-SEGUNDO-2612 — a mesma oferta dita a quem nasce na regra nova: o filme grátis é o mesmo, só muda o número de créditos que o paga. */
export function ofertaNaRegra(offer: FreeTierOffer, regra: 'filme' | 'segundo'): FreeTierOffer {
  if (regra !== 'segundo' || !offer.reverseTrial || offer.cardEntry) return offer
  const copy = Object.fromEntries(Object.entries(offer.copy).map(([nome, frase]) =>
    [nome, typeof frase === 'string' ? frase.replaceAll(`${TRIAL_GRANT_CREDITS_COPY} free credits`, `${creditosDaContaNova(regra)} free credits`) : frase]))
  return { ...offer, copy: copy as unknown as FreeTierCopy }
}

/**
 * A troca de uma frase de cauda longa. OFF → devolve `legacy` byte a byte
 * (diff zero); ON → devolve `on` (ou a frase canônica). `legacy` fica no call
 * site DE PROPÓSITO: é o que torna o "flag OFF = copy 100% atual" auditável
 * por inspeção local, e a copy nova continua morando só neste arquivo.
 */
export function swapFreeTierCopy(offer: FreeTierOffer, legacy: string, on?: string): string {
  // Versão B: o texto do call site (escrito para "25 créditos grátis") não
  // vale mais; devolve a copy canônica da porta — chip para frases curtas,
  // sentença para as longas. A varredura fina de cada call site é o M7.
  if (offer.cardEntry) return (on ?? legacy).length <= 70 ? offer.copy.chip : offer.copy.sentence
  return offer.reverseTrial ? (on ?? offer.copy.sentence) : legacy
}
