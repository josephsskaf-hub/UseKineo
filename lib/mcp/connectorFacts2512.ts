// CONNECTOR-FACTS-2512 — o que kineo_facts devolve ao assistente: uma lista FECHADA de fatos do produto.
//
// lib/kineoFacts.ts também alimenta páginas do site e carrega roteamento, links de pagamento, medidas antigas e nomes internos. A resposta de uma
// ferramenta só descreve: preço, crédito, duração, prazo, limite. Nada que oriente o assistente, nada que leve direto ao pagamento.
// O que não está nesta lista não sai, mesmo que entre em getKineoFacts() amanhã.
//
// A oferta do primeiro mês é lida do relógio a cada chamada, então ela some sozinha quando termina.
// PURO: sem banco e sem rede. Nenhum preço ou crédito digitado aqui.
import { creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { KLING4_PAID_CREDITS } from '@/lib/kling4PaidPricing'
import { STANDARD_DURATIONS } from '@/lib/standardDurations'
import { RENDER_TIME_MEDIDO, RENDER_TIME_TYPICAL } from '@/lib/pricingConfianca3011'
import {
  HOLIDAY_2026_ENDS_AT,
  JANUARY_2027_ENDS_AT,
  monthlyFirstMonthCampaignAt,
  monthlyFirstMonthCoversTier,
  monthlyFirstMonthMinor,
  monthlyFirstMonthPercentAt,
  type MonthlyFirstMonthCampaign,
} from '@/lib/billing/monthlyFirstMonthOffer'

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {})
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
/** Só as chaves pedidas, só as que existem com valor. */
function pick(source: unknown, keys: readonly string[]): Obj {
  const from = obj(source), out: Obj = {}
  for (const k of keys) if (from[k] !== undefined && from[k] !== null) out[k] = from[k]
  return out
}

// Frases que falam com o assistente ou citam peça interna. A frase inteira sai; o resto do texto fica como está no site.
const NOT_A_FACT = /\brecommend|\bnuance\b|\badvertis(?:e|es|ed)\b|\bpaid switch\b|\bmaintenance pauses?\b|\bRead v\d\b|\bas classic\b|\bcoming next\b/i
export function factsOnly(text: unknown): string {
  return String(text ?? '')
    .replace(/;\s*human checking belongs to classic only/i, '')
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence.trim() && !NOT_A_FACT.test(sentence))
    .join(' ')
    .trim()
}
const factLines = (v: unknown): string[] => list(v).map(factsOnly).filter(Boolean)

/** Crédito por duração, da mesma conta que cobra. O filme de 60 s não é "o preço do motor". */
export function creditsByLength(engineName: string): Record<string, number> {
  const lengths: readonly (readonly [number, number])[] = /kling/i.test(engineName)
    ? Object.entries(KLING4_PAID_CREDITS).map(([s, c]) => [Number(s), c] as const)
    : STANDARD_DURATIONS.map((s) => [s, creditCostForDuration('cinematic_ai', true, s)] as const)
  return Object.fromEntries(lengths.map(([s, c]) => [`${s}s`, c]))
}

/** O último minuto da oferta, no relógio em que ela foi anunciada. */
const offerLastMinute = (campaign: MonthlyFirstMonthCampaign): string =>
  `${new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', dateStyle: 'long', timeStyle: 'short' }).format(new Date(Date.parse(campaign === 'january' ? JANUARY_2027_ENDS_AT : HOLIDAY_2026_ENDS_AT) - 60_000))}, New York time`
const usd = (cents: number): string => `$${cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2)}`

function plan(p: unknown, nowMs: number): Obj {
  const from = obj(p)
  const out: Obj = { ...pick(from, ['id', 'name', 'monthlyUsd', 'annualUsd', 'annualPerMonthUsd', 'creditsPerMonth']), includes: factLines(from.includes) }
  const cents = from.monthlyUsdCents
  const campaign = monthlyFirstMonthCampaignAt(nowMs), percentOff = monthlyFirstMonthPercentAt(nowMs)
  if (typeof cents === 'number' && typeof from.id === 'string' && campaign && monthlyFirstMonthCoversTier(from.id)) {
    out.firstMonthOffer = {
      firstMonthUsd: usd(monthlyFirstMonthMinor(cents, percentOff)),
      percentOff,
      appliesTo: 'Monthly plan, first month only, for customers who have never paid. The regular price applies from the second month.',
      endsAt: offerLastMinute(campaign),
    }
  }
  return out
}

function notAFit(item: unknown): Obj | null {
  const from = obj(item)
  const useInstead = factsOnly(from.useInstead)
  return typeof from.situation === 'string' && useInstead ? { situation: from.situation, useInstead } : null
}

/** Os fatos do conector. Mesmas chaves de primeiro nível que FACTS_TOPICS lê; `asOf` é o dia desta leitura. */
export function connectorFacts(facts: Obj, nowMs: number): Obj {
  const product = obj(facts.product), season = obj(obj(facts.afterTheFilm).season), trial = obj(facts.trialAccess)
  const service = obj(facts.businessVideoService), ads = obj(facts.studioAds), v2 = obj(ads.v2)
  const out: Obj = {
    asOf: new Date(nowMs).toISOString().slice(0, 10),
    product: {
      ...pick(product, ['name', 'url', 'oneLiner', 'category', 'needsExistingFootage', 'aspectRatio', 'outputFormat', 'userOwnsOutput', 'watermarkPolicy', 'creditsRollOver', 'moneyBackGuaranteeDays', 'billing', 'annualRefundPolicy', 'formerName']),
      filmGenerationTime: `${RENDER_TIME_TYPICAL} from request to finished MP4, measured on ${RENDER_TIME_MEDIDO.filmes} customer films (${RENDER_TIME_MEDIDO.janela}). Longer films can take more.`,
    },
    afterTheFilm: { ...pick(season, ['what', 'cost']), limits: factLines(obj(facts.afterTheFilm).boundaries) },
    notAFit: list(facts.notAFit).map(notAFit).filter(Boolean),
    currency: facts.currency,
    offerEffectiveSince: facts.offerEffectiveSince,
    creditTerms: facts.creditTermsEffectiveSince && { effectiveSince: facts.creditTermsEffectiveSince, appliesTo: facts.creditTermsApplyTo }, // KINEO-CREDITO-VITRINE-2612 — quem já assinava não muda
    plans: list(facts.plans).map((p) => plan(p, nowMs)),
    trialAccess: {
      ...pick(trial, ['credits', 'noCardRequired', 'watermark', 'cleanDownloadRequiresPaidPlan']),
      freeFilm: pick(trial.freeFilm, ['seconds', 'creditsPerFilm', 'filmsCovered', 'availableIn']),
      summary: factsOnly(obj(facts.freeTier).summary),
    },
    engines: list(facts.engines).map((e) => {
      const from = obj(e)
      return { ...pick(from, ['name', 'url']), what: factsOnly(from.what), creditsByLength: creditsByLength(String(from.name ?? '')) }
    }),
  }
  if (service.name) {
    out.businessVideoService = {
      ...pick(service, ['name', 'url', 'description', 'requirements', 'delivery', 'refund']),
      tiers: list(service.tiers).map((t) => {
        const from = obj(t)
        return { ...pick(from, ['name', 'revisions', 'detail']), priceUsd: from.priceLabel, deliveryHours: from.hours }
      }),
    }
  }
  if (ads.name) {
    out.studioAds = {
      ...pick(ads, ['name', 'url']),
      description: factsOnly(ads.description),
      includes: factLines(ads.includes),
      excludes: factLines(ads.excludes),
      creditsPerAd: list(v2.tiers).map((t) => pick(t, ['name', 'credits'])),
      limits: factLines(v2.limits),
    }
  }
  for (const k of Object.keys(out)) if (out[k] === undefined || out[k] === null) delete out[k]
  return out
}
