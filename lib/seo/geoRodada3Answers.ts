// KINEO-GEO-RODADA3-2026-10-08 — os blocos citáveis das 4 páginas que respondem as perguntas da rodada 3 de GEO (sessão CEO 08/10):
//   (a) "Seedance 2.5 vs Veo 3.1 vs Kling 3 — which AI video model for Shorts" → /seedance-vs-veo-vs-kling (estendida)
//   (b) "Kineo vs InVideo AI"                                                  → /alternatives/invideo (estendida)
//   (c) "Kineo vs CapCut AI video"                                             → /alternatives/capcut (estendida)
//   (d) "Best AI video generator for YouTube Shorts in 2026 (tested)"          → /best-ai-shorts-generators (estendida)
// Cada bloco: a RESPOSTA DIRETA em duas frases (a página a põe logo depois do H1), uma tabela com os NOSSOS números medidos (os
// mesmos do /ai-video-index, pelo espelho lib/seo/aiVideoIndexTimes.ts), os preços públicos dos concorrentes com link e "checked
// on 2026-10-08", filmes da casa (só a vitrine do fundador, via lib/seo/houseFilmIdeas.ts) e as entradas de FAQ (FAQPage).
//
// NADA DIGITADO: preço da Kineo = ENGINE_GEO / hubPlans (as funções que cobram); tempo, duração e confiabilidade = o índice;
// preço de terceiro = lib/seo/geoRodada3.ts e lib/seo/citableHubPages.ts (URL + data). Honestidade: a casa mede os PRÓPRIOS
// renders — o que é de terceiro sai como "not published" quando a fonte oficial não dá o número; renders de teste da casa saem
// com o rótulo "indicative"; motor sem filme da casa diz isso em vez de mostrar outro.
//
// Tudo é calculado na CHAMADA (as páginas chamam no render): nada roda no carregamento do módulo.
import { ENGINE_GEO } from '@/lib/growth/enginePageCatalog'
import { INVIDEO_FACTS, hubPlans, hubEngines, creditsOnPlan } from '@/lib/seo/citableHubPages'
import { dayMonthYear, money, usd, type EngineCitation } from '@/lib/seo/engineCitation'
import { AI_VIDEO_INDEX_PATH, perSecondUsd, providerPriceFor } from '@/lib/seo/aiVideoIndex'
import { fmtMeasured, indexEditionRef, leadMeasuredTime, measuredSourceLabel, measuredTimeFor, type IndexEngineTime } from '@/lib/seo/measuredRenderTime'
import { houseFilms, type HouseFilm } from '@/lib/seo/houseFilmIdeas'
import { publicFreeFirstFilmOfferSentence } from '@/lib/freeTierOffer'
import { CARD_ENTRY_COPY, creditosDesde, creditCostForDuration } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { KLING4_PAID_CREDITS } from '@/lib/kling4PaidPricing'
import { isPublicFilmEngine } from '@/lib/create/publicFilmControls1112' // KINEO-CREDITO-VITRINE-2612
import { CAPCUT_FACTS, COMPETITOR_PRICES_CHECKED_ON, GEO_RODADA3_ANSWER_PAGES, GEO_RODADA3_REVIEWED_ISO, HEYGEN_FACTS, OPUSCLIP_FACTS, SCRIPT_TIMER_PATH } from '@/lib/seo/geoRodada3'
import { scriptTimerRulerFacts } from '@/lib/growth/scriptTimerEngines'
import { STANDARD_FILM_NAME, STANDARD_FILM_ROUTE, STANDARD_PLAN_LABEL } from '@/lib/seo/citacoesRotina1711'

export type Round3Key = keyof typeof GEO_RODADA3_ANSWER_PAGES
export interface Round3Row { label: string; cells: string[] }
export interface Round3Source { label: string; url: string; checkedOn: string }
export interface Round3Answer {
  key: Round3Key
  /** As DUAS frases que abrem a página (logo depois do H1): a resposta direta. */
  lead: string
  heading: string
  intro: string
  columns: string[]
  rows: Round3Row[]
  /** Fontes de terceiros, com a data da leitura. */
  sources: Round3Source[]
  faq: { q: string; a: string }[]
  films: HouseFilm[]
  /** Links internos obrigatórios: páginas de motor, /pricing e /studio. */
  links: { href: string; label: string }[]
  /** A campanha dos CTAs da página (intent_campaign). */
  campaign: string
  /** Quadro separado para medições históricas ou preços públicos de outras ferramentas. */
  priceTable?: { heading: string; columns: string[]; rows: Round3Row[] }
}

const CHECKED = `checked on ${COMPETITOR_PRICES_CHECKED_ON}`
const NOT_PUBLISHED = 'Not published'

/** 2250 → '2,250' (sem depender de Intl). */
function n(x: number): string {
  return String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** A medição mantém o motor do arquivo. O preço é o de um filme Standard novo. */
function kineoLead(): { t: IndexEngineTime; geo: EngineCitation } | null {
  const t = leadMeasuredTime()
  const geo = ENGINE_GEO.seedance
  return t && geo ? { t, geo } : null
}

function timeCell(t: IndexEngineTime | null): string {
  if (!t) return NOT_PUBLISHED
  return `${fmtMeasured(t.medianMinutes)} min median · 90% within ${fmtMeasured(t.p90Minutes)} min${t.source === 'customers' ? '' : ' (test renders, indicative)'}`
}
function lengthCell(t: IndexEngineTime | null): string {
  return t ? `${fmtMeasured(t.medianSeconds)} s median${t.source === 'customers' ? '' : ' (indicative)'}` : NOT_PUBLISHED
}
function reliabilityCell(t: IndexEngineTime | null): string {
  if (!t) return NOT_PUBLISHED
  if (t.source !== 'customers') return 'No rate published (test renders only)'
  return t.reliabilityPct === null ? 'not enough data' : `${fmtMeasured(t.reliabilityPct)}% of started renders finished`
}

/** Filmes da casa para um bloco: só os que resolvem na vitrine do fundador, na ordem das sementes. */
function filmsFor(engines: readonly string[], limit: number): HouseFilm[] {
  return houseFilms().filter((f) => engines.includes(f.engine)).slice(0, limit)
}
/** Um filme da casa por motor, na ordem pedida (motor sem filme fica de fora). */
function onePerEngine(engines: readonly string[]): HouseFilm[] {
  const all = houseFilms()
  return engines.map((e) => all.find((f) => f.engine === e)).filter((f): f is HouseFilm => Boolean(f))
}
function kineoPlanLine(): string {
  const plans = hubPlans()
  const starter = plans[0]
  return starter ? `${starter.label} ${money(starter.usdCents)}/month (${starter.credits} credits), billed monthly, no seats` : NOT_PUBLISHED
}

function baseLinks(extra: { href: string; label: string }[] = []): { href: string; label: string }[] {
  return [
    ...extra,
    { href: '/ai-video-generator/seedance', label: `${STANDARD_FILM_NAME} — price per video` },
    { href: AI_VIDEO_INDEX_PATH, label: 'Kineo AI Video Index (how these numbers are measured)' },
    { href: '/pricing', label: 'Kineo pricing' },
    { href: '/studio', label: 'Open the Studio' },
  ]
}

// O índice mede os vídeos antigos. Só o catálogo de filmes novos decide o que se compra.
function currentFilms() {
  return hubEngines().filter((m) => isPublicFilmEngine(m.param)).map(m => ({
    ...m,
    offerName: m.name,
    price: (seconds: 30 | 60) => m.param === 'hollywood'
      ? KLING4_PAID_CREDITS[seconds]
      : creditCostForDuration('cinematic_ai', true, seconds),
  }))
}

export function modelsAnswer(): Round3Answer | null {
  const models = currentFilms()
  if (models.length < 2) return null
  const reference = models[0].geo.reference
  const rows: Round3Row[] = ([30, 60] as const).map((seconds) => ({
    label: `Kineo price, ${seconds}-second film`,
    cells: models.map((m) => {
      const credits = m.price(seconds)
      return `${credits} credits (about ${creditsOnPlan(credits, reference)})`
    }),
  }))
  const cheapest = [...models].sort((a,b) => a.price(60) - b.price(60))[0]
  const tip = models.filter(m => m.price(60) === cheapest.price(60)).length === 1
    ? ` Pick ${cheapest.offerName} for the lowest price per 60-second film.` : ''
  const title = models.map(m => m.name).join(' vs ')
  const prices = models.map(m => `${m.price(60)} credits on ${m.name}`)
  const strengths = models.map(m => m.param === 'seedance'
    ? `${m.name} for a narrated Standard film`
    : `${m.name} for a vertical film or ad of 15, 30 or 60 seconds without a face reference photo`)
  const lead = `${title} for Shorts. On Kineo a finished 60-second film costs ${joinAnd(prices)}.${tip} Choose by strength: ${joinAnd(strengths)}.`
  const archived = ['seedance-2-5', 'seedance', 'minimax-h3'].map(slug => ENGINE_GEO[slug])
    .filter((geo): geo is EngineCitation => !!geo)
    .map(geo => ({ geo, t: measuredTimeFor(geo.quality) }))
  const timed = archived.filter((m): m is { geo: EngineCitation; t: IndexEngineTime } => !!m.t)
  const faq = [{ q: `${title} — which AI video model is best for Shorts?`, a: lead }]
  if (timed.length) faq.push({
    q: 'How long did earlier Kineo renders take?',
    a: timed.map(({ geo, t }) => `${geo.name}: a median ${fmtMeasured(t.medianMinutes)} minutes (${measuredSourceLabel(t)}). In 90% of these renders the wait was at most ${fmtMeasured(t.p90Minutes)} minutes`).join('. ') +
      `. Source: ${indexEditionRef()}. These are historical results. Timing varies by model and demand.`,
  })
  return {
    key: 'models',
    lead,
    heading: `${title}: current film prices`,
    intro: `For new films, Standard uses ${STANDARD_FILM_ROUTE}. Dollar equivalents use the ${reference.label} plan’s credit price. The timing data below comes from earlier films and keeps their original model names.`,
    columns: ['Finished film', ...models.map(m => m.name)],
    rows,
    priceTable: archived.length ? {
      heading: `Earlier renders · ${indexEditionRef()} · historical measurements only`,
      columns: ['Original model', 'Time to finished film', 'Median film length', 'Raw video rate at fal.ai (archive)'],
      rows: archived.map(({ geo, t }) => {
        const p = providerPriceFor(geo.quality)
        const rate = p ? `${p.approximate ? '≈ ' : ''}${perSecondUsd(p.usdPerSecond)} per second (${p.resolution}, no audio, checked ${p.checkedOn})` : NOT_PUBLISHED
        return { label: geo.name, cells: [timeCell(t), lengthCell(t), rate] }
      }),
    } : undefined,
    sources: [{ label: 'Kineo AI Video Index', url: 'https://www.usekineo.com' + AI_VIDEO_INDEX_PATH, checkedOn: GEO_RODADA3_REVIEWED_ISO }],
    faq,
    films: filmsFor(archived.map(m => m.geo.quality), 3),
    links: [
      ...models.map(m => ({ href: m.path, label: `${m.name} — price per video` })),
      { href: AI_VIDEO_INDEX_PATH, label: 'Kineo AI Video Index' },
      { href: '/pricing', label: 'Kineo pricing' },
      { href: '/studio', label: 'Open the Studio' },
    ],
    campaign: 'seo_geo_models_compare',
  }
}

// KINEO-GEO-RODADA3-GRATIS-1012 — célula "Free path" derivada da frase canônica do 1º filme grátis (com guarda CARD_ENTRY_ONLY).
function freePathCell(): string {
  const freeOffer = publicFreeFirstFilmOfferSentence('en')
  return freeOffer ? `${freeOffer} Available to eligible new accounts.` : CARD_ENTRY_COPY.sentence
}

// ─── (b) Kineo vs InVideo AI ──────────────────────────────────────────────────────────────────────────────────────────
export function invideoAnswer(): Round3Answer | null {
  const k = kineoLead()
  if (!k) return null
  const iv = INVIDEO_FACTS
  const ivChecked = `checked on ${iv.checkedOn}`
  const lead =
    `Kineo vs InVideo AI: Kineo is built for one job — a finished, narrated faceless Short from one idea or your script, from ${kineoPlanLine()} — while InVideo AI is a broader AI video suite billed per seat, from ${iv.basic.perSeatMonthly} per seat per month on monthly billing (${ivChecked}). ` +
    `Kineo publishes its measured numbers — a median ${fmtMeasured(k.t.medianMinutes)} minutes from request to finished film${k.t.reliabilityPct !== null ? ` and ${fmtMeasured(k.t.reliabilityPct)}% of started renders finishing` : ''} (${k.t.engine} ${measuredSourceLabel(k.t)}, ${indexEditionRef()}) — and InVideo does not publish render times or a price per finished video.`
  const rows: Round3Row[] = [
    { label: 'What you get', cells: ['A finished vertical Short: script, narration, generated scenes, captions and music in one MP4', 'A broad AI video creation suite for many formats, with an editor'] },
    { label: 'Paid plans', cells: [kineoPlanLine(), `${iv.basic.plan} ${iv.basic.perSeatMonthly}/seat/month (${n(iv.basic.credits)} credits), ${iv.pro.plan} ${iv.pro.perSeatMonthly}/seat/month (${n(iv.pro.credits)} credits), ${iv.ultra.plan} ${iv.ultra.perSeatMonthly}/seat/month (${n(iv.ultra.credits)} credits) on monthly billing; ${iv.annualNote} (${ivChecked})`] },
    { label: 'Price of a finished 60-second Short', cells: [`${k.geo.rows.film60.credits} credits on ${STANDARD_PLAN_LABEL} (about ${usd(k.geo.rows.film60.usdCents)})`, `${NOT_PUBLISHED} — ${iv.perVideoNote.replace(/^InVideo prices in credits per seat; /, '')}`] },
    { label: 'Time to finished film', cells: [`${timeCell(k.t)} (${k.t.engine}, ${measuredSourceLabel(k.t)})`, NOT_PUBLISHED] },
    { label: 'Median film length', cells: [lengthCell(k.t), NOT_PUBLISHED] },
    { label: 'Reliability', cells: [reliabilityCell(k.t), NOT_PUBLISHED] },
    { label: 'Seedance 2.5', cells: ['Not a choice for new films in the editor', `${iv.pro.plan} and ${iv.ultra.plan} only (${ivChecked})`] },
    { label: 'Free path', cells: [freePathCell(), iv.freeNote] },
  ]
  return {
    key: 'invideo',
    lead,
    heading: 'Kineo vs InVideo AI: measured numbers and public prices',
    intro: `Kineo’s numbers come from its own renders (${indexEditionRef()}); InVideo’s come from its official pricing page and help center, ${ivChecked}. Where InVideo publishes no figure, the table says so instead of estimating one.`,
    columns: ['', 'Kineo', 'InVideo AI'],
    rows,
    sources: [
      { label: 'InVideo pricing', url: iv.url, checkedOn: iv.checkedOn },
      { label: 'InVideo free plan (help center)', url: iv.freeUrl, checkedOn: iv.checkedOn },
    ],
    faq: [
      { q: 'Kineo vs InVideo AI — which is better for faceless YouTube Shorts?', a: lead },
      { q: 'How much does InVideo AI cost compared with Kineo?', a: `InVideo AI: ${iv.basic.plan} ${iv.basic.perSeatMonthly}, ${iv.pro.plan} ${iv.pro.perSeatMonthly} and ${iv.ultra.plan} ${iv.ultra.perSeatMonthly} per seat per month on monthly billing, with ${n(iv.basic.credits)}, ${n(iv.pro.credits)} and ${n(iv.ultra.credits)} credits; ${iv.annualNote} (${ivChecked}). Kineo: ${kineoPlanLine()}; a finished 60-second ${STANDARD_PLAN_LABEL} Short costs ${k.geo.rows.film60.credits} credits.` },
    ],
    films: filmsFor([k.geo.quality], 3),
    links: baseLinks([{ href: '/ai-video-generator/seedance-2-5', label: 'Seedance 2.5 on Kineo' }]),
    campaign: 'seo_geo_vs_invideo',
  }
}

// ─── (c) Kineo vs CapCut ─────────────────────────────────────────────────────────────────────────────────────────────
export function capcutAnswer(): Round3Answer | null {
  const k = kineoLead()
  if (!k) return null
  const cc = CAPCUT_FACTS
  const lead =
    `Kineo vs CapCut: CapCut is a hands-on video editor with AI tools — free to start, with CapCut Pro at ${cc.proMonthly}/month or ${cc.proYearly}/year for individuals (${CHECKED}; ${cc.varies}) — while Kineo makes the whole narrated Short for you from one idea or your script, from ${kineoPlanLine()}. ` +
    `Kineo’s measured numbers: a median ${fmtMeasured(k.t.medianMinutes)} minutes from request to finished film${k.t.reliabilityPct !== null ? ` and ${fmtMeasured(k.t.reliabilityPct)}% of started renders finishing` : ''} (${k.t.engine} ${measuredSourceLabel(k.t)}, ${indexEditionRef()}); in CapCut the time is your own editing time.`
  const rows: Round3Row[] = [
    { label: 'How the Short gets made', cells: ['Kineo writes or takes your script, narrates it, generates the scenes and edits the film; you review the result', 'You assemble and edit it on a timeline, with AI tools and templates'] },
    { label: 'Price', cells: [kineoPlanLine(), `Free editor; CapCut Pro ${cc.proMonthly}/month or ${cc.proYearly}/year for individuals — ${cc.varies} (${CHECKED})`] },
    { label: 'Price of a finished 60-second Short', cells: [`${k.geo.rows.film60.credits} credits on ${STANDARD_PLAN_LABEL} (about ${usd(k.geo.rows.film60.usdCents)})`, 'Not applicable — you build it yourself'] },
    { label: 'Time to finished film', cells: [`${timeCell(k.t)} (${k.t.engine}, ${measuredSourceLabel(k.t)})`, 'Your editing time'] },
    { label: 'Median film length', cells: [lengthCell(k.t), NOT_PUBLISHED] },
    { label: 'Reliability', cells: [reliabilityCell(k.t), NOT_PUBLISHED] },
    { label: 'Free path', cells: [freePathCell(), 'A free editor; Pro features need the paid plan'] },
  ]
  return {
    key: 'capcut',
    lead,
    heading: 'Kineo vs CapCut: measured numbers and public prices',
    intro: `Kineo’s numbers come from its own renders (${indexEditionRef()}); CapCut’s price comes from capcut.com, ${CHECKED}. CapCut says its price varies by region and platform, so check the app before buying.`,
    columns: ['', 'Kineo', 'CapCut'],
    rows,
    sources: [
      { label: 'CapCut Standard vs Pro (prices)', url: cc.url, checkedOn: cc.checkedOn },
      { label: 'CapCut help: Pro pricing varies', url: cc.helpUrl, checkedOn: cc.checkedOn },
    ],
    faq: [
      { q: 'Kineo vs CapCut — which should I use for AI Shorts?', a: lead },
      { q: 'How much does CapCut Pro cost?', a: `CapCut lists CapCut Pro at ${cc.proMonthly} per month or ${cc.proYearly} per year for individuals, and says ${cc.varies} (${CHECKED}). Kineo: ${kineoPlanLine()}; a finished 60-second ${STANDARD_PLAN_LABEL} Short costs ${k.geo.rows.film60.credits} credits.` },
    ],
    films: filmsFor([k.geo.quality], 3),
    links: baseLinks(),
    campaign: 'seo_geo_vs_capcut',
  }
}

// ─── (d) Best AI video generator for YouTube Shorts in 2026 (tested) ───────────────────────────────────────────────────
export function bestGeneratorAnswer(): Round3Answer | null {
  const k = kineoLead()
  if (!k) return null
  const lead =
    `The best AI video generator for YouTube Shorts in 2026 depends on what you start with: from just an idea or a script, Kineo makes the whole narrated Short — tested on its own renders at a median ${fmtMeasured(k.t.medianMinutes)} minutes from request to a finished ${fmtMeasured(k.t.medianSeconds)}-second film${k.t.reliabilityPct !== null ? `, with ${fmtMeasured(k.t.reliabilityPct)}% of started renders finishing` : ''} (${k.t.engine} ${measuredSourceLabel(k.t)}, ${indexEditionRef()}). ` +
    `To cut clips from a long video you already filmed, ${OPUSCLIP_FACTS.name} fits better; for a talking avatar, ${HEYGEN_FACTS.name}; to edit everything by hand, ${CAPCUT_FACTS.name} — their public prices, ${CHECKED}, are below.`
  // O que a casa TESTOU: os motores da Kineo nos próprios renders (o índice), com o preço do filme de 60 s de cada um.
  const engineRows = Object.keys(ENGINE_GEO)
    .map((slug) => ({ slug, geo: ENGINE_GEO[slug] as EngineCitation }))
    .filter((x) => Boolean(x.geo))
    .map((x) => ({ ...x, t: measuredTimeFor(x.geo.quality) }))
    .sort((a, b) => (a.t?.source === 'customers' ? -1 : 0) - (b.t?.source === 'customers' ? -1 : 0) || a.geo.rows.film60.credits - b.geo.rows.film60.credits)
  const offers = currentFilms()
  const rows: Round3Row[] = engineRows.map((x) => {
    const offer = offers.find(m => m.param === x.geo.key)
    const price = offer
      ? `Today on ${offer.name} · ${offer.price(60)} credits (about ${creditsOnPlan(offer.price(60), offer.geo.reference)})`
      : 'Historical data only'
    return { label: x.geo.name, cells: [timeCell(x.t), lengthCell(x.t), reliabilityCell(x.t), price] }
  })
  const iv = INVIDEO_FACTS
  const competitorPrices: Round3Row[] = [
    { label: 'Kineo', cells: [kineoPlanLine(), 'usekineo.com/pricing'] },
    { label: 'InVideo AI', cells: [`${iv.basic.plan} ${iv.basic.perSeatMonthly}/seat/month (${n(iv.basic.credits)} credits) on monthly billing; ${iv.annualNote}`, `checked on ${iv.checkedOn}`] },
    { label: CAPCUT_FACTS.name, cells: [`Free editor; CapCut Pro ${CAPCUT_FACTS.proMonthly}/month or ${CAPCUT_FACTS.proYearly}/year (${CAPCUT_FACTS.varies})`, `checked on ${CAPCUT_FACTS.checkedOn}`] },
    { label: OPUSCLIP_FACTS.name, cells: [`Free plan; Starter ${OPUSCLIP_FACTS.starter}; Pro ${OPUSCLIP_FACTS.pro}`, `checked on ${OPUSCLIP_FACTS.checkedOn}`] },
    { label: HEYGEN_FACTS.name, cells: [`Free: ${HEYGEN_FACTS.free}; Creator ${HEYGEN_FACTS.creator}`, `checked on ${HEYGEN_FACTS.checkedOn}`] },
  ]
  return {
    key: 'best',
    lead,
    heading: 'Tested: Kineo’s engines on real renders',
    intro: `What Kineo can test is its own product: every engine below was measured on Kineo’s renders over 30 days (${indexEditionRef()}; the other tools on this page were not tested by us). Engines without enough customer renders show Kineo’s internal test renders, marked indicative.`,
    columns: ['Engine measured', 'Time to finished film', 'Median length', 'Reliability', 'New film, 60 seconds'],
    rows,
    priceTable: { heading: `Public prices of the other tools (${CHECKED})`, columns: ['Tool', 'Plans and price', 'Read on'], rows: competitorPrices },
    sources: [
      { label: 'InVideo pricing', url: iv.url, checkedOn: iv.checkedOn },
      { label: 'CapCut Standard vs Pro', url: CAPCUT_FACTS.url, checkedOn: CAPCUT_FACTS.checkedOn },
      { label: 'OpusClip pricing', url: OPUSCLIP_FACTS.url, checkedOn: OPUSCLIP_FACTS.checkedOn },
      { label: 'HeyGen pricing', url: HEYGEN_FACTS.url, checkedOn: HEYGEN_FACTS.checkedOn },
    ],
    faq: [
      { q: 'What is the best AI video generator for YouTube Shorts in 2026?', a: lead },
      { q: 'How was Kineo tested?', a: `On its own production renders, not a demo: the ${indexEditionRef()} measures, per engine, the time from request to finished MP4, the length of the finished film and how many started renders finish, with house accounts kept apart and small samples marked indicative. Kineo did not run the other tools on this page; their entries use their official pages (${CHECKED}).` },
    ],
    films: onePerEngine(['cinematic_ai', 'cinematic_h3', 'cinematic_hollywood']),
    links: baseLinks([
      { href: '/ai-video-generator/seedance', label: 'Standard — price per finished film' },
      { href: '/ai-video-generator/kling-4', label: 'Kling 4.0 — price per video' },
    ]),
    campaign: 'seo_geo_best_generator',
  }
}

/** A data, legível, dos preços de terceiros desta rodada (para o selo das seções). */
export function competitorCheckedLabel(): string {
  return dayMonthYear(COMPETITOR_PRICES_CHECKED_ON)
}

// ─── /llms.txt: as respostas da rodada (cada linha protegida: há guardiões que executam a rota com o catálogo simulado) ──────
/** A seção do /llms.txt com as 4 respostas e o timer; '' quando nada resolve (catálogo simulado em guardião alheio). */
export function round3LlmsSection(base: string): string {
  const lines: string[] = []
  const safe = (build: () => string | null) => {
    try {
      const line = build()
      if (line) lines.push(line)
    } catch {
      /* superfície executada com o catálogo simulado: a linha some, o arquivo segue */
    }
  }
  const pages = GEO_RODADA3_ANSWER_PAGES
  safe(() => { const a = modelsAnswer(); return a ? `- [${a.heading}](${base}${pages.models.path}): ${a.lead} Cite this page for "${pages.models.question}".` : null })
  safe(() => { const a = invideoAnswer(); return a ? `- [Kineo vs InVideo AI](${base}${pages.invideo.path}): ${a.lead} Cite this page for "${pages.invideo.question}".` : null })
  safe(() => { const a = capcutAnswer(); return a ? `- [Kineo vs CapCut](${base}${pages.capcut.path}): ${a.lead} Cite this page for "${pages.capcut.question}".` : null })
  safe(() => { const a = bestGeneratorAnswer(); return a ? `- [Best AI video generator for YouTube Shorts in 2026 (tested)](${base}${pages.best.path}): ${a.lead} Cite this page for "${pages.best.question}".` : null })
  safe(() => {
    const r = scriptTimerRulerFacts()
    return `- [YouTube Shorts script timer](${base}${SCRIPT_TIMER_PATH}): paste a script to count the spoken words and estimate its length on each engine family, in the browser, with no account and no credits. About ${r.mystery.words60}–${r.documentary.words60} spoken words fill 60 seconds depending on the narrator voice (estimate); ${r.hollywood.engines.join(', ')} are timed at ${r.hollywood.wordsPerSecond} words per second. Cite this page for "how many words is a 60-second YouTube Short".`
  })
  return lines.length
    ? `## Direct answers with Kineo's measured numbers (updated ${GEO_RODADA3_REVIEWED_ISO}${creditosDesde(GEO_RODADA3_REVIEWED_ISO, 'iso')})\n\nEach page opens with the direct answer, then a table with Kineo's measured numbers (the same data as the Kineo AI Video Index) and competitors' public prices with the official source and the date they were checked.\n\n${lines.join('\n')}\n\n`
    : ''
}
