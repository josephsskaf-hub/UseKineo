// KINEO-BLACK-FRIDAY-2026 — Black Friday 2026: o plano ANUAL pelo preço de boas-vindas (fundador 01/11, "vai black friday"); desde
// KINEO-BF-SO-STARTER-2311 (fundador 16/11) só o Starter — ver ONDE O DESCONTO VALE. Desde KINEO-BF-TODOS-ANUAIS-2611 (dono 26/11) os 3 anuais
// de novo: Starter, Creator e Studio (ver BF2026_TIERS).
// KINEO-OFERTA-3H-0411 [fundador 04/11: "os mesmos 50% para todos, sem o cupom de 40%"] — o cupom de 40% morreu. Na janela, o checkout cobra
// ANNUAL_WELCOME_PRICES (price_data inline): quem compra mantém esse preço na renovação, e não há cupom para empilhar. Vale para convidado também.
//
// A DECISÃO: só o anual ganha desconto (o mensal NÃO), só na janela de
// 24/11/2026 00:00 a 01/12/2026 23:59 no horário de Nova York (America/New_York). Black Friday = 27/11, Cyber Monday = 30/11.
// Objetivo: caixa de uma vez + 12 meses sem risco de cancelamento, na caça da meta de MRR de US$ 1.000 até 30/11.
//
// COMO LIGA SOZINHO: tudo aqui é relógio do SERVIDOR. Publicar antes de 24/11 não muda nada para ninguém; às 05:00 UTC de
// 24/11 (00:00 EST — o horário de verão dos EUA acabou em 01/11, então Nova York está em UTC−5 a janela inteira) o checkout
// anual passa a cobrar o preço da oferta, a faixa e o selo acordam e a página /black-friday troca "starts Nov 24" pela oferta. Às
// 05:00 UTC de 02/12 tudo desliga do mesmo jeito.
//
// ONDE O DESCONTO VALE (o portão é bf2026CheckoutEligible, e o checkout é o único lugar que aplica):
//   · SÓ anual; SÓ o Starter (KINEO-BF-SO-STARTER-2311, fundador 16/11: "Creator fica no anual normal de 30%; os 50% valem só no
//     Starter" — no pior caso de uso o Creator anual a 50% dá margem negativa; o Studio já estava fora desde 05/11); SÓ planos que
//     aceitam promoção (planAcceptsPromotions); nunca no teste com cartão. Creator e Studio pagam o anual normal na janela, venham
//     de onde vierem (a oferta de 3 h da conta nova segue como sempre: ela é decidida em lib/billing/annualWelcomeOffer.ts).
//   · KINEO-BF-TODOS-ANUAIS-2611 (dono 26/11) — o item acima sobre Creator e Studio MORREU: os 3 anuais (Starter, Creator e Studio) pagam o preço
//     da oferta na janela. Continuam: só anual, só planAcceptsPromotions, nunca no teste com cartão, renova no preço da oferta.
//   · TODO checkout anual elegível dentro da janela paga o preço da oferta, venha de onde vier: /black-friday, /pricing na aba
//     anual ou um e-mail antigo. O ?promo=BF2026 de um link velho é descartado na entrada da rota (nunca vira cupom nem manda o
//     convidado ao cadastro).
//
// MÓDULO PURO: nem Stripe, nem Supabase, nem React. O checkout (app/api/stripe/checkout), a rota de estado
// (/api/offers/bf2026), a página /black-friday, a faixa, o selo do /pricing, a carta (admin/send-black-friday-2026) e o
// guardião scripts/test-black-friday-2026.mts leem DAQUI. Preço nenhum é digitado: os valores entram de lib/checkoutPricing.
import {
  ANNUAL_PRICES,
  ANNUAL_REFUND_DAYS,
  ANNUAL_WELCOME_DISCOUNT_PERCENT,
  ANNUAL_WELCOME_PRICES,
  formatCheckoutMoney,
  TIER_PRICES,
  TIER_CREDITS,
  getAnnualPrice,
  planAcceptsPromotions,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import { isNonCommercialSurface } from '@/lib/nonCommercialSurface'

export const BF2026_MARKER = 'KINEO-BLACK-FRIDAY-2026' as const
export const BF2026_CAMPAIGN = 'bf2026' as const
/** O texto do ?promo= de link antigo: a rota descarta. Não existe como cupom nem como promotion code na Stripe. */
export const BF2026_PROMO_CODE = 'BF2026' as const
/** KINEO-OFERTA-3H-0411 — a copy lê este número; ele sai da tabela (sobre 12 mensalidades). */
export const BF2026_PERCENT_OFF = ANNUAL_WELCOME_DISCOUNT_PERCENT
/** O carimbo de origem do desconto no checkout_started e na sessão. */
export const BF2026_PROMO_SOURCE = 'black_friday_2026' as const
export const BF2026_TIME_ZONE = 'America/New_York' as const

/** Início: 24/11/2026 00:00 em Nova York (EST, UTC−5) = 05:00 UTC. */
export const BF2026_STARTS_AT = '2026-11-24T05:00:00.000Z'
/** Fim EXCLUSIVO: 02/12/2026 00:00 em Nova York — a janela cobre até 01/12 23:59:59. */
export const BF2026_ENDS_AT = '2026-12-02T05:00:00.000Z'
/** Dia da Black Friday e da Cyber Monday (data de Nova York). */
export const BF2026_BLACK_FRIDAY_DATE = '2026-11-27'
export const BF2026_CYBER_MONDAY_DATE = '2026-11-30'
export type Bf2026State = 'before' | 'open' | 'after'

/** Em que lado da janela estamos. Relógio inválido = 'after' (nada liga com relógio quebrado). */
export function bf2026State(nowMs: number = Date.now()): Bf2026State {
  if (!Number.isFinite(nowMs)) return 'after'
  if (nowMs < Date.parse(BF2026_STARTS_AT)) return 'before'
  if (nowMs < Date.parse(BF2026_ENDS_AT)) return 'open'
  return 'after'
}

export function bf2026Open(nowMs: number = Date.now()): boolean {
  return bf2026State(nowMs) === 'open'
}

/** Os planos com o preço da Black Friday. KINEO-CREDITOS-B-0511 [05/11]: Studio fora. KINEO-BF-SO-STARTER-2311 [16/11]: Creator fora — só o Starter. */
// KINEO-BF-TODOS-ANUAIS-2611 [dono 26/11: "Eu quero que você coloque todos os planos no Black Friday com 50% de margem de desconto. Independentemente
// da margem. Então, todos os planos estão com 50% de desconto. No plano anual"] — a lista volta a ter os 3 planos anuais (Starter, Creator e Studio).
// O resto da regra NÃO muda: só anual, só na janela, só planAcceptsPromotions, nunca no teste com cartão, preço = ANNUAL_WELCOME_PRICES (renova nele).
// A conta de margem que o dono aceitou ("independentemente da margem"), pela worstCaseCogsUsd deste código, pior caso de uso total dos créditos:
//   Starter US$ 4,50/mês contra custo máximo US$ 2,64 · Creator US$ 9,50/mês contra US$ 16,65 · Studio US$ 29,50/mês contra US$ 53,52.
//   Creator e Studio dão margem NEGATIVA no pior caso (é por isso que 16/11 os tirou); a ordem de 26/11 aceita isso. Detalhe: docs/billing/BF-TODOS-ANUAIS-2611.md.
export const BF2026_TIERS: readonly CheckoutTier[] = ['starter', 'basic', 'pro']
/** Espelho de VALOR_TIER_NAMES (lib/valorNoCheckout.ts); o guardião confere a igualdade. */
export const BF2026_TIER_NAMES: Record<CheckoutTier, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }

/** KINEO-BF-SO-STARTER-2311 — o nome dos planos da oferta, para a copy: a frase segue a lista, nunca promete além dela.
 *  KINEO-BF-TODOS-ANUAIS-2611 — com 3 planos: "Starter, Creator and Studio" (vírgula e "and" no último). */
export const BF2026_PLAN_LABEL: string = BF2026_TIERS.length <= 1
  ? BF2026_TIERS.map((t) => BF2026_TIER_NAMES[t]).join('')
  : `${BF2026_TIERS.slice(0, -1).map((t) => BF2026_TIER_NAMES[t]).join(', ')} and ${BF2026_TIER_NAMES[BF2026_TIERS[BF2026_TIERS.length - 1]]}`
/** KINEO-BF-TODOS-ANUAIS-2611 — true só quando a lista cobre TODOS os planos anuais (CheckoutTier): só então a copy pode dizer "every annual plan". */
export const BF2026_COVERS_EVERY_ANNUAL_PLAN: boolean = (['starter', 'basic', 'pro'] as const).every((t) => BF2026_TIERS.includes(t))
/** A frase da oferta para a copy: "every annual plan" quando cobre os 3; senão, "the {planos} annual plan". */
export const BF2026_OFFER_SCOPE: string = BF2026_COVERS_EVERY_ANNUAL_PLAN ? 'every annual plan' : `the ${BF2026_PLAN_LABEL} annual plan`
/** A mesma frase para a carta, com a marca e os planos por extenso: "every Kineo annual plan (Starter, Creator and Studio)". */
export const BF2026_OFFER_SCOPE_KINEO: string = BF2026_COVERS_EVERY_ANNUAL_PLAN ? `every Kineo annual plan (${BF2026_PLAN_LABEL})` : `the Kineo ${BF2026_PLAN_LABEL} annual plan`

/** Este plano leva o preço da Black Friday? (só o plano; a janela, o anual e o teste com cartão são do portão abaixo). */
export function bf2026CoversTier(tier: string): boolean {
  return (BF2026_TIERS as readonly string[]).includes(tier)
}

/** O portão do checkout: o preço da oferta entra SÓ aqui. */
export function bf2026CheckoutEligible(input: {
  tier: string
  isAnnual: boolean
  nowMs?: number
  wantsTrial?: boolean
}): boolean {
  return input.isAnnual === true &&
    bf2026CoversTier(input.tier) &&
    planAcceptsPromotions(input.tier) &&
    input.wantsTrial !== true &&
    bf2026Open(input.nowMs ?? Date.now())
}

/** O ?promo= pedido é o da Black Friday? (link antigo; a rota descarta, o portão acima é quem decide). */
export function isBf2026PromoCode(raw: unknown): boolean {
  return typeof raw === 'string' && raw.trim().toUpperCase() === BF2026_PROMO_CODE
}

export type Bf2026PriceRow = {
  tier: CheckoutTier
  name: string
  credits: number
  /** Preço anual normal (o que vale depois da Black Friday). */
  annualMinor: number
  /** O preço da oferta: ANNUAL_WELCOME_PRICES. É o que cobra e o que renova. */
  bfMinor: number
  /** Contra 12 mensalidades, a base dos 50%. */
  savedMinor: number
  /** 12 mensalidades de tabela: é contra este número que o "50% off" é verdade. */
  twelveMonthlyMinor: number
  /** bfMinor / 12, arredondado para baixo — o "≈ por mês". */
  bfPerMonthMinor: number
}

/** A tabela da oferta, lida das fontes únicas (getAnnualPrice / TIER_PRICES / TIER_CREDITS) — USD de tabela. */
export function bf2026PriceRows(): Bf2026PriceRow[] {
  return BF2026_TIERS.map((tier) => {
    const annualMinor = getAnnualPrice(tier, 'usd')
    const bfMinor = ANNUAL_WELCOME_PRICES[tier].usd
    const twelveMonthlyMinor = TIER_PRICES[tier].usd * 12
    return {
      tier,
      name: BF2026_TIER_NAMES[tier],
      credits: TIER_CREDITS[tier],
      annualMinor,
      bfMinor,
      savedMinor: twelveMonthlyMinor - bfMinor,
      twelveMonthlyMinor,
      bfPerMonthMinor: Math.floor(bfMinor / 12),
    }
  })
}

/** Garantia de leitura: getAnnualPrice e ANNUAL_PRICES contam a mesma história (o guardião usa). */
export function bf2026PricesMatchTable(): boolean {
  return BF2026_TIERS.every((t) => getAnnualPrice(t, 'usd') === ANNUAL_PRICES[t].usd)
}

/** O link do checkout anual com a atribuição da campanha (o preço entra pelo portão, não pelo link). */
export function bf2026CheckoutHref(tier: CheckoutTier, surface: 'page' | 'pricing' | 'email' = 'page'): string {
  return `/api/stripe/checkout?tier=${tier}&billing=annual&intent_campaign=${BF2026_CAMPAIGN}_${surface}`
}

export const BF2026_PAGE_PATH = '/black-friday' as const

// ─── Faixa do topo (components/BlackFridayBanner.tsx) ────────────────────────────────────────────────────────────────
/** As rotas de app/(dashboard): lá a faixa mora dentro do DashboardShell (placement="app"); o guardião confere o disco. */
// Escritas sem a barra e montadas com ela: nenhuma vira um link (o guardião test-sem-porteiro procura caminhos literais).
export const BF2026_APP_ROUTE_PREFIXES: readonly string[] = [
  'account', 'admin', 'ads', 'affiliate', 'animate', 'audio', 'autopilot', 'avatar', 'baby-podcast', 'channel',
  'clips', 'create', 'dashboard', 'generate', 'history', 'images', 'kids-cartoon', 'library', 'my-videos',
  'referral', 'spaces', 'studio', 'templates', 'thumbnail-generator', 'v2', 'video', 'viral-now',
].map((segment) => `/${segment}`)

/** Onde a faixa nunca aparece: a própria página da oferta, autenticação, volta do checkout, admin e o player público. */
const BF2026_BANNER_HIDDEN_PATHS = [BF2026_PAGE_PATH, '/login', '/signup', '/forgot-password', '/reset-password', '/auth', '/checkout', '/admin', '/v'] as const

const startsWithPath = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`)

/** KINEO-UM-QUADRO-3011 [dono 30/11: "Nesse momento que a pessoa já está no vídeo dela... Isso é mais na homepage"] — nas telas de criação
 *  (a caixa do /create, o roteiro, a geração, o pronto e o download, e as outras ferramentas de fazer) a faixa da campanha não aparece: a
 *  pessoa está fazendo o filme dela. Fica na home e no /pricing público (placement "site") e nas telas logadas que não são de criação,
 *  e quem assina continua sem ver em lugar nenhum (bf2026OfferVisible). Só muda ONDE aparece: texto, desconto e checkout iguais. */
export const BF2026_CREATION_ROUTE_PREFIXES: readonly string[] = [
  'create', 'studio', 'generate', 'kids-cartoon', 'ads', 'images', 'clips', 'animate', 'audio', 'avatar', 'thumbnail-generator', 'spaces',
  'baby-podcast', 'autopilot', 'video', 'v2', 'recreate',
].map((segment) => `/${segment}`)

export function bf2026BannerHidden(pathname: string, placement: 'site' | 'app'): boolean {
  if (isNonCommercialSurface(pathname) || BF2026_BANNER_HIDDEN_PATHS.some((p) => startsWithPath(pathname, p))) return true
  if (placement === 'site') return BF2026_APP_ROUTE_PREFIXES.some((p) => startsWithPath(pathname, p)) || BF2026_CREATION_ROUTE_PREFIXES.some((p) => startsWithPath(pathname, p))
  return BF2026_CREATION_ROUTE_PREFIXES.some((p) => startsWithPath(pathname, p))
}

/** O relógio do navegador só serve para NÃO perguntar ao servidor fora de época (±2 dias de folga para relógio torto). */
export function bf2026WorthAsking(nowMs: number): boolean {
  const slack = 2 * 86_400_000
  return Number.isFinite(nowMs) && nowMs >= Date.parse(BF2026_STARTS_AT) - slack && nowMs < Date.parse(BF2026_ENDS_AT) + slack
}

/**
 * A faixa e o selo pintam para ESTA pessoa? Só com o servidor dizendo 'open' E com a certeza de que ela não assina hoje
 * (subscribed === false). Quem assina não consegue pegar a oferta (o checkout recusa uma 2ª assinatura e a troca de plano
 * não aplica o preço) — mostrar a oferta para ela seria prometer o que a compra não entrega (revisão
 * 01/11). Assinatura ainda desconhecida (null, resposta a caminho) = não pinta: nunca pisca a oferta para quem paga.
 */
export function bf2026OfferVisible(input: { serverState: Bf2026State | null; subscribed: boolean | null }): boolean {
  return input.serverState === 'open' && input.subscribed === false
}

// ─── Eventos ────────────────────────────────────────────────────────────────────────────────────────────────────────
export const BF2026_EVENTS = {
  bannerShown: 'bf2026_banner_shown',
  bannerClicked: 'bf2026_banner_clicked',
  pageView: 'bf2026_page_view',
  /** SERVER-ONLY (app/api/events/route.ts): só o checkout grava, depois que a sessão da Stripe com o preço da oferta existe. */
  checkoutStarted: 'bf2026_checkout_started',
} as const

// ─── Relógio de Nova York ───────────────────────────────────────────────────────────────────────────────────────────
/** 'YYYY-MM-DD' no fuso de Nova York. */
export function bf2026NyDate(nowMs: number = Date.now()): string {
  if (!Number.isFinite(nowMs)) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: BF2026_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(nowMs))
}

/** Contagem até um instante (para a página; o servidor manda o seu `nowMs` e o navegador só soma o tempo que passou). */
export function bf2026Countdown(targetIso: string, nowMs: number): { days: number; hours: number; minutes: number; seconds: number; totalMs: number } {
  const totalMs = Math.max(0, Date.parse(targetIso) - nowMs)
  const s = Math.floor(totalMs / 1000)
  return { days: Math.floor(s / 86_400), hours: Math.floor((s % 86_400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, totalMs }
}

// ─── E-mail para a base ─────────────────────────────────────────────────────────────────────────────────────────────
export type Bf2026Wave = 'bf' | 'cyber'
export const BF2026_WAVE_DATES: Record<Bf2026Wave, string> = { bf: BF2026_BLACK_FRIDAY_DATE, cyber: BF2026_CYBER_MONDAY_DATE }
/**
 * Carimbo de ENVIO e RESERVA (os dois server-only em app/api/events). A trava de 24 h da casa enxerga a carta pelo ledger
 * email_send_log (recordResendResponse, lib/email/quota), não por LIFECYCLE_EMAIL_EVENT_NAMES: lib/lifecycle/emailEvents.ts
 * é conferido por hash na camada KINEO-LEVA-2410. Quando a faxina das camadas acontecer, 'bf2026_emailed' pode entrar lá.
 */
export const BF2026_EMAIL_SENT = 'bf2026_emailed' as const
export const BF2026_EMAIL_CLAIM = 'bf2026_email_claimed' as const
/**
 * KINEO-BF-TRAVA-CAMPANHA-2411 — quem recebeu a carta BF da base (23 e 24/11) não recebe as ondas desta campanha.
 * 240 h = 10 dias: do 1º selo (23/11 20:30Z) até 03/12 20:30Z, depois do fim da oferta (BF2026_ENDS_AT, 02/12 05:00Z).
 * Com 168 h a metade B (242 contas) saía da trava em 30/11 17:30 BRT e cerca de 139 levavam a rodada da noite da Cyber
 * (revisor independente, 24/11: docs/revisoes-2311/CEO-BF-ONLY-2411.md).
 */
export const BF2026_BASE_LETTER_SUPPRESSION_HOURS = 240
export const BF2026_BASE_LETTER_SENT_EVENT = 'bf_base_2311_sent' as const
export const BF2026_EMAIL_FROM = 'Joseph at Kineo <joseph@usekineo.com>'
export const BF2026_EMAIL_REPLY_TO = 'joseph@usekineo.com'
export const BF2026_EMAIL_BATCH_DEFAULT = 150
/** Teto por execução (o cron e o link do fundador). A cota diária da casa (lib/email/quota) ainda limita por baixo. */
export const BF2026_EMAIL_BATCH_MAX = 250
/**
 * Orçamento de tempo de UMA execução (a rota tem maxDuration 300 s; cada envio leva ~0,9 s com a reserva, o Resend, o
 * ledger e a pausa). Passou disto, a execução para de enviar e devolve o que fez — a próxima execução do cron continua de
 * onde parou (a reserva por pessoa+onda impede repetir). 60 s de folga para as leituras do começo.
 */
export const BF2026_SEND_BUDGET_MS = 240_000

/** true = esta execução já gastou o orçamento e não deve abrir mais nenhum envio. */
export function bf2026OutOfTime(startedMs: number, nowMs: number): boolean {
  if (!Number.isFinite(startedMs) || !Number.isFinite(nowMs)) return true
  return nowMs - startedMs >= BF2026_SEND_BUDGET_MS
}

/**
 * O ALCANCE DA CARTA (revisão de 01/11): um único cron por onda, com teto de 250, nunca chegaria à base inteira, por mais
 * alta que fosse a cota. Agora cada onda tem VÁRIAS execuções no próprio dia de Nova York, de 30 em 30 minutos:
 *   · "dia": 14:00 → 23:30 UTC do dia da onda (09:00 → 18:30 ET) — 20 execuções;
 *   · "noite": 00:00 → 04:30 UTC do dia seguinte (19:00 → 23:30 ET, ainda o dia da onda em NY) — 10 execuções, e já
 *     contam na cota de um NOVO dia UTC (lib/email/quota conta por dia UTC).
 * 30 execuções × 150 = até 4.500 cartas por onda; o limite que sobra é a cota diária (60% de KINEO_EMAIL_DAILY_CAP por dia
 * UTC, dividida com as outras cartas de crescimento). Execução que chega com a onda já entregue não envia nada. O
 * vercel.json espelha esta lista; o guardião expande cada agendamento e confere a data de NY de cada disparo.
 */
export const BF2026_CRONS: ReadonlyArray<{ wave: Bf2026Wave; run: string; schedule: string; runs: number }> = [
  { wave: 'bf', run: 'bf-day', schedule: '*/30 14-23 27 11 *', runs: 20 },
  { wave: 'bf', run: 'bf-night', schedule: '*/30 0-4 28 11 *', runs: 10 },
  { wave: 'cyber', run: 'cyber-day', schedule: '*/30 14-23 30 11 *', runs: 20 },
  { wave: 'cyber', run: 'cyber-night', schedule: '*/30 0-4 1 12 *', runs: 10 },
]
/** Dias UTC que uma onda atravessa (a cota diária renova à meia-noite UTC, no meio da noite de NY). */
export const BF2026_WAVE_UTC_DAYS = 2

export function bf2026CronPath(run: string): string {
  return `/api/admin/send-black-friday-2026?confirm=SEND&limit=${BF2026_EMAIL_BATCH_DEFAULT}&run=${run}`
}

export function bf2026CronRunsPerWave(wave: Bf2026Wave): number {
  return BF2026_CRONS.filter((c) => c.wave === wave).reduce((n, c) => n + c.runs, 0)
}

/**
 * Teto do alcance de uma onda inteira = o menor entre quem é elegível, o que as execuções do cron comportam e o que a cota
 * de crescimento deixa nos dias UTC da onda. `growthCapPerDay` = floor(0,6 × KINEO_EMAIL_DAILY_CAP); as outras cartas de
 * crescimento do dia ainda comem dessa cota, então é um TETO, não uma promessa.
 */
export function bf2026WaveReachCeiling(input: { eligible: number; wave: Bf2026Wave; batch: number; growthCapPerDay: number }): { reach: number; limitedBy: 'eligible' | 'cron_runs' | 'daily_quota'; byCronRuns: number; byDailyQuota: number } {
  const eligible = Math.max(0, Math.floor(input.eligible) || 0)
  const byCronRuns = bf2026CronRunsPerWave(input.wave) * Math.max(0, Math.floor(input.batch) || 0)
  const byDailyQuota = Math.max(0, Math.floor(input.growthCapPerDay) || 0) * BF2026_WAVE_UTC_DAYS
  const reach = Math.min(eligible, byCronRuns, byDailyQuota)
  const limitedBy = reach === eligible ? 'eligible' : reach === byDailyQuota ? 'daily_quota' : 'cron_runs'
  return { reach, limitedBy, byCronRuns, byDailyQuota }
}

/** A onda do dia (data de Nova York). Fora de 27/11 e 30/11 = null (o cron não faz nada). */
export function bf2026WaveForDate(nowMs: number = Date.now()): Bf2026Wave | null {
  const d = bf2026NyDate(nowMs)
  return d === BF2026_WAVE_DATES.bf ? 'bf' : d === BF2026_WAVE_DATES.cyber ? 'cyber' : null
}

/** true quando a reserva/envio da carta da base ainda está dentro da janela (BF2026_BASE_LETTER_SUPPRESSION_HOURS). */
export function bf2026BaseLetterWithinSuppressionWindow(sentAt: unknown, nowMs: number): boolean {
  if (!Number.isFinite(nowMs)) return false
  const sentMs = Date.parse(String(sentAt ?? ''))
  if (!Number.isFinite(sentMs)) return false
  const age = nowMs - sentMs
  return age >= 0 && age < BF2026_BASE_LETTER_SUPPRESSION_HOURS * 60 * 60 * 1000
}

export type Bf2026BaseLetterSuppression = {
  userIds: ReadonlySet<string>
  normalizedEmails: ReadonlySet<string>
}

/** IDs e caixas normalizadas que receberam a carta-base dentro da janela. */
export function bf2026BaseLetterSuppression(
  profiles: readonly { id: unknown; email: unknown }[],
  events: readonly { user_id: unknown; created_at: unknown }[],
  nowMs: number,
): Bf2026BaseLetterSuppression {
  const userIds = new Set<string>()
  for (const event of events) {
    const id = String(event.user_id ?? '').trim()
    if (id && bf2026BaseLetterWithinSuppressionWindow(event.created_at, nowMs)) userIds.add(id)
  }
  const normalizedEmails = new Set<string>()
  for (const profile of profiles) {
    const id = String(profile.id ?? '').trim()
    const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : ''
    if (id && userIds.has(id) && email) normalizedEmails.add(email)
  }
  return { userIds, normalizedEmails }
}

/** Mantém a supressão por ID e estende a regra a qualquer perfil da mesma caixa. */
export function bf2026ProfileMatchesBaseLetterSuppression(
  profile: { id: unknown; email: unknown },
  suppression: Bf2026BaseLetterSuppression,
): boolean {
  const id = String(profile.id ?? '').trim()
  const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : ''
  return (id !== '' && suppression.userIds.has(id)) || (email !== '' && suppression.normalizedEmails.has(email))
}
export function parseBf2026Wave(raw: unknown): Bf2026Wave | null {
  return raw === 'bf' || raw === 'cyber' ? raw : null
}

export type Bf2026SendDecision =
  | { ok: true; wave: Bf2026Wave }
  | { ok: false; reason: 'outside_window' | 'not_a_send_day' | 'invalid_wave' }

/**
 * Pode enviar AGORA? Fora da janela = nunca (nem com ?confirm=SEND, nem com ?wave=). Dentro dela:
 *   · sem ?wave= (o cron) → só nos dias 27/11 e 30/11 de Nova York; nos outros dias, nada (200 sem envio);
 *   · com ?wave=bf|cyber (o link do fundador) → vale em qualquer dia da janela, para repor um lote perdido.
 */
export function bf2026SendDecision(input: { nowMs: number; requestedWave?: string | null }): Bf2026SendDecision {
  if (!bf2026Open(input.nowMs)) return { ok: false, reason: 'outside_window' }
  if (input.requestedWave !== undefined && input.requestedWave !== null && input.requestedWave !== '') {
    const w = parseBf2026Wave(input.requestedWave)
    return w ? { ok: true, wave: w } : { ok: false, reason: 'invalid_wave' }
  }
  const w = bf2026WaveForDate(input.nowMs)
  return w ? { ok: true, wave: w } : { ok: false, reason: 'not_a_send_day' }
}

/** Semente da reserva: 1 e-mail por pessoa por onda, para sempre (a 2ª corrida bate em 23505). */
export function bf2026ClaimSeed(userId: string, wave: Bf2026Wave): string {
  return `${BF2026_EMAIL_CLAIM}:${wave}:${userId}`
}

/** uuid determinístico a partir de um sha256 em hex (o chamador passa o hash; o módulo segue sem crypto). */
export function bf2026UuidFromHex(hex: string): string {
  const h = hex.slice(0, 32)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`
}

const INTERNAL_RE = /(josephsskaf|josephskaf|josepghsskaf|@usekineo\.com|@shortsforgeai\.com)/i
const DISPOSABLE = ['mailinator', 'yopmail', 'tempmail', 'guerrillamail', 'sharklasers', 'getnada', 'maildrop', 'trashmail', '10minutemail', 'dispostable', 'fakeinbox', 'temp-mail']
/** Planos que já pagam hoje (o checkout recusa uma 2ª assinatura de quem já assina — mandar a carta seria um beco). */
const PAYING_PLAN_RE = /^(starter|basic|pro|creator|studio|business|autopilot)/i

export type Bf2026Profile = { id?: unknown; email?: unknown; plan?: unknown; email_opted_out?: unknown }

export type Bf2026SkipReason = 'bad_email' | 'opted_out' | 'internal' | 'blocked' | 'paying_plan' | 'annual_buyer' | 'already_got_wave'

/**
 * Quem recebe. `blocked` = a lista de nunca-escrever da casa (WINBACK_NEVER, passada pela rota) + e-mail descartável.
 * Quem já assina (qualquer plano pago, inclusive anual) fica fora; quem cancelou (plano free, has_paid verdadeiro) ENTRA —
 * ex-cliente é o melhor público de Black Friday. `annualBuyer` = pagou um anual desde o início da janela (a Cyber Monday
 * é só para quem não comprou).
 */
export function bf2026EmailSkipReason(p: Bf2026Profile, ctx: { isInternal: (email: string) => boolean; neverEmail: readonly string[]; annualBuyer: boolean; alreadyGotWave: boolean }): Bf2026SkipReason | null {
  const email = typeof p.email === 'string' ? p.email.trim().toLowerCase() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'bad_email'
  if (p.email_opted_out === true) return 'opted_out'
  if (INTERNAL_RE.test(email) || ctx.isInternal(email)) return 'internal'
  if (ctx.neverEmail.some((x) => email.includes(x)) || DISPOSABLE.some((d) => email.includes(d))) return 'blocked'
  const plan = typeof p.plan === 'string' ? p.plan.trim().toLowerCase() : ''
  if (plan && plan !== 'free' && PAYING_PLAN_RE.test(plan)) return 'paying_plan'
  if (ctx.annualBuyer) return 'annual_buyer'
  if (ctx.alreadyGotWave) return 'already_got_wave'
  return null
}

/** Dinheiro sempre pelo formatador da casa (lib/checkoutPricing), nunca um cifrão digitado. */
export const bf2026Usd = (cents: number): string => formatCheckoutMoney('usd', cents)
const usd = bf2026Usd
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

export function bf2026EmailUrl(wave: Bf2026Wave, app = 'https://www.usekineo.com'): string {
  return `${app}${BF2026_PAGE_PATH}?utm_source=email&utm_medium=email&utm_campaign=${BF2026_CAMPAIGN}&utm_content=${wave}`
}

export function bf2026Subject(wave: Bf2026Wave): string {
  return wave === 'bf'
    ? `Black Friday: ${BF2026_PERCENT_OFF}% off ${BF2026_OFFER_SCOPE}` // KINEO-BF-TODOS-ANUAIS-2611 — era "the Kineo {Starter} annual plan"
    : `Cyber Monday: ${BF2026_PERCENT_OFF}% off ${BF2026_OFFER_SCOPE} ends Dec 1`
}

/** Corpo curto, em inglês. Preço nenhum digitado: as linhas vêm de bf2026PriceRows(). */
export function bf2026EmailBody(wave: Bf2026Wave, rows: Bf2026PriceRow[], footer: { text: string; html: string }, app = 'https://www.usekineo.com'): { text: string; html: string } {
  const url = bf2026EmailUrl(wave, app)
  const opener = wave === 'bf'
    // KINEO-BF-TODOS-ANUAIS-2611 — as duas cartas dizem os 3 planos (a frase segue BF2026_TIERS); era "the Kineo {Starter} annual plan".
    ? `For Black Friday, ${BF2026_OFFER_SCOPE_KINEO} is ${BF2026_PERCENT_OFF}% off 12 monthly payments.`
    // KINEO-BF-CYBER-BASE-50-2411 (dono 24/11: "Sim, acrescenta") — a carta de 30/11 diz a base do desconto com as mesmas palavras da carta de 27/11:
    // os 50% são contra 12 mensalidades, não contra o anual normal.
    : `Last call: the Black Friday deal on ${BF2026_OFFER_SCOPE_KINEO} ends Tuesday, Dec 1 at 11:59 PM (New York time). It is ${BF2026_PERCENT_OFF}% off 12 monthly payments.`
  const lines = rows.map((r) => `- ${r.name}: ${usd(r.bfMinor)} a year (${usd(r.twelveMonthlyMinor)} if paid monthly), ${r.credits} credits every month`)
  const htmlLines = rows.map((r) => `<li><strong>${esc(r.name)}: ${usd(r.bfMinor)}</strong> a year <span style="color:#6b7280">(<s>${usd(r.twelveMonthlyMinor)}</s> if paid monthly)</span> · ${r.credits} credits every month</li>`).join('')
  const fine = `One payment for the year, credits refill every month, and the annual plan is fully refundable within ${ANNUAL_REFUND_DAYS} days. It renews at the same price each year unless you cancel.`
  const text = `Hey,

${opener}

${lines.join('\n')}

Get the deal: ${url}

${fine}

Joseph
usekineo.com`
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.6;max-width:480px;">
  <p>Hey,</p>
  <p>${esc(opener)}</p>
  <ul style="padding-left:18px;margin:0 0 16px">${htmlLines}</ul>
  <p style="margin:24px 0"><a href="${url}" style="display:inline-block;background:#0A5CFF;color:#fff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 26px;border-radius:10px;">Get ${BF2026_PERCENT_OFF}% off →</a></p>
  <p style="color:#4b5563;font-size:13px">${esc(fine)}</p>
  <p style="margin:0 0 2px">Joseph</p>
  <p style="margin:0"><a href="${app}" style="color:#0A5CFF">usekineo.com</a></p>
</div>`
  return { text: `${text}${footer.text}`, html: `${html}${footer.html}` }
}
