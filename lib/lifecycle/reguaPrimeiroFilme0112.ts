// ═══ KINEO-REGUA-1O-FILME-0112 — a régua de e-mail depois do 1º filme (D+0, D+1, D+3), DESLIGADA ═══════════════
//
// ORIGEM: doc 12B do diretor Gemini ("E-mails Automáticos pós-1º filme"), repassado pelo dono em 01/12/2026. É e-mail
// NOVO a cliente fora de rotina aprovada: o código nasce pronto e FECHADO. Só liga com o sim do dono
// (env KINEO_REGUA_1O_FILME_0112 === 'on'; qualquer outro valor, inclusive ausente, é desligado).
//
// O QUE MUDOU DO TEXTO DO GEMINI (conferido no código em 01/12, regra "nenhuma promessa que o produto não cumpre"):
//   · "free film includes a watermark" → SAIU. O filme grátis é Seedance/Kling 15 s; a marca d'água só existe no
//     arquivo do motor rápido antigo (isWatermarkedFastAsset), que o grátis não usa mais.
//   · "1-click cancellation" e "7-day full refund" → trocados pelo texto oficial MONEY_BACK_GUARANTEE (reembolso
//     pedido por e-mail em 7 dias; 14 no anual). Não há promessa de cancelamento em um clique.
//   · "Creator = about four 60-second films" e "Starter covers your first 60s film" → SAÍRAM. O custo do filme
//     depende de motor e duração (lib/credits/engineCost.ts); a carta diz só preço e créditos do plano.
//   · "Your voice, caption style and settings are already saved for Episode 2" → SAIU. A carta do Episódio 2 já
//     existe (lib/episode2Email.ts) e é dona desse assunto; esta régua não promete memória de estilo.
//   · "edit every scene before spending credits" → SAIU (não conferido para todos os motores e contas grátis).
//   · Assinatura "Joseph, founder… lands in my inbox" → "The Kineo team", Reply-To hello@ (atendimento). Cliente
//     que não respondeu nem comprou não recebe remetente pessoal (CLAUDE.md, remetentes de 29/09).
//   · Preço: nunca literal. TIER_PRICES/TIER_CREDITS de lib/checkoutPricing.ts. Brasil: a linha "Charged in BRL"
//     da tabela fixa, a MESMA que o checkout usa quando a sessão nasce em reais (lib/settlementCurrency.ts).
//   · Crédito não é isca: nenhuma carta oferece crédito. A isca é o filme pronto e o próximo filme.
//
// DIVISÃO COM AS IRMÃS (ninguém recebe a mesma carta duas vezes — ver SISTERS abaixo e docs/semana-2/REGUA-1O-FILME-0112.md):
//   · D+0 "filme pronto" já tem dona: cron/send-video-ready (+ stranded-ready). Se uma delas saiu, o D+0 pula.
//   · D+1 "episódio 2" já tem donas: cron/send-episode2, next_episode_wall, season_letter. Se uma saiu, o D+1 pula.
//   · Quem abriu checkout depois do 1º filme é do lembrete de 24 h (checkoutReminder2611) e da tarefa
//     kineo-resgate-checkout: a régua inteira pula essa pessoa.
//   · A trava de 24 h da casa (lib/lifecycle/suppression.ts) vale em cima de tudo: no máximo 1 e-mail nosso por dia.
//
// Módulo PURO (só importa preço): o servidor, o guardião e o gerador de prévias leem as mesmas cartas.
import {
  MONEY_BACK_GUARANTEE,
  TIER_PRICES,
  formatCheckoutMoney,
  type CheckoutTier,
} from '@/lib/checkoutPricing'
import { TIER_CREDITS } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { BRL_PLAN_PRICES_MINOR, settlementNote } from '@/lib/settlementCurrency'

export const REGUA_1O_FILME_MARCA = 'KINEO-REGUA-1O-FILME-0112'
/** Interruptor POR ETAPA (dono 01/12 ~19:15: "Só o D+3"). Valor = lista das etapas ligadas, ex.: 'd3'. Ver etapasLigadas. */
export const REGUA_1O_FILME_SWITCH_ENV = 'KINEO_REGUA_1O_FILME_0112'
/** Carimbo gravado ANTES do envio (reserva). Com ele, o passo nunca reenvia — nem se o Resend falhar. */
export const REGUA_1O_FILME_CLAIM_EVENT = 'regua_1o_filme_claimed'
/** Carimbo do envio aceito pelo Resend. Entra em LIFECYCLE_EMAIL_EVENT_NAMES (trava de 24 h da casa). */
export const REGUA_1O_FILME_SENT_EVENT = 'regua_1o_filme_emailed'
export const REGUA_1O_FILME_KIND = 'regua_1o_filme_0112'
export const REGUA_1O_FILME_MAX_PER_RUN = 30

export type ReguaStep = 'd0' | 'd1' | 'd3'
export const REGUA_STEPS: readonly ReguaStep[] = ['d0', 'd1', 'd3']

/**
 * Janela de cada passo em horas desde o 1º filme pronto. Fora da janela o passo morre (não sai atrasado).
 * D+0 começa em 2 h: a carta de filme pronto (send-video-ready, 30 min–24 h, a cada 30 min) chega antes;
 * se ela saiu, a irmã e a trava de 24 h calam o D+0. O D+0 só fala com quem ela não alcançou.
 */
export const REGUA_WINDOWS_H: Readonly<Record<ReguaStep, { min: number; max: number }>> = {
  d0: { min: 2, max: 12 },
  d1: { min: 24, max: 40 },
  d3: { min: 72, max: 96 },
}

/**
 * Cartas da casa que já fazem o papel do passo. Se qualquer evento da lista aconteceu desde o 1º filme, o passo pula.
 *   · D+0: a carta imediata da rota compose/status e o cron send-video-ready gravam video_ready_email_sent; o
 *     finish-stranded-renders grava stranded_*. Na prática o D+0 só alcança quem nenhuma delas alcançou.
 *   · D+1: send-episode2, send-next-episode-wall e send-season-letter (as três cartas de episódio 2).
 *   · D+0 e D+1 também pulam quem viu /pricing depois do filme (pricing_view): essa pessoa é da tarefa
 *     kineo-resgate-checkout (Gmail, filme de até 48 h + preço visto), que NÃO grava nada no banco e por isso a
 *     trava de 24 h não a enxerga. O D+3 (72–96 h) já está fora da janela de 48 h do resgate.
 *   · D+3: send-video-rescue (50% off depois de 24 h) e send-hotlead-blast já são carta de venda depois do filme.
 */
export const REGUA_SISTERS: Readonly<Record<ReguaStep, readonly string[]>> = {
  d0: ['video_ready_email_sent', 'video_ready_nudge_sent', 'stranded_ready_sent', 'stranded_fast_ready_sent', 'pricing_view'],
  d1: ['episode2_email_sent', 'next_episode_wall_emailed_v1', 'season_letter_emailed_v1', 'pricing_view'],
  d3: ['video_rescue_sent', 'hotlead_emailed_v1', 'hotlead_emailed_v2'],
}

/** Eventos que tiram a pessoa da régua inteira: ela foi ao caixa (dono: lembrete 24 h e kineo-resgate-checkout). */
export const REGUA_CHECKOUT_OWNER_EVENTS = ['checkout_started', 'checkout_attempted'] as const

export type ReguaSkip =
  | 'desligada'
  | 'fora_da_janela'
  | 'ja_reservado'
  | 'pagante'
  | 'descadastrado'
  | 'sem_email'
  | 'conta_da_casa'
  | 'foi_ao_checkout'
  | 'irma_ja_saiu'
  | 'trava_24h'

export interface ReguaFacts {
  nowMs: number
  firstFilmAtMs: number
  paid: boolean
  optedOut: boolean
  mailboxOk: boolean
  internal: boolean
  checkoutSinceFilm: boolean
  /** Passos já reservados (claim) para este usuário — reserva é para sempre. */
  claimedSteps: ReadonlySet<ReguaStep>
  /** Nomes de eventos de cartas irmãs recebidas desde o 1º filme. */
  sisterEventsSinceFilm: ReadonlySet<string>
  /** true = recebeu e-mail de ciclo de vida nas últimas 24 h (ou a leitura falhou: fecha). */
  suppressed24h: boolean
  /** Etapas ligadas no interruptor (etapasLigadas). Etapa fora da lista nunca sai. */
  enabledSteps: ReadonlySet<ReguaStep>
}

/**
 * Lê o interruptor como LISTA de etapas: 'd3' liga só o D+3; 'd0,d1,d3' liga as três. Separador vírgula, espaço ou
 * ponto e vírgula; maiúscula/minúscula tanto faz. Ausente, vazio ou qualquer palavra que não seja etapa ('on', 'all',
 * 'true', 'd2') = NADA ligado. De propósito: 'on' NÃO liga tudo — cada etapa precisa ser escrita pelo nome, para que
 * D+0 e D+1 (desligados pelo dono em 01/12) não saiam por um valor genérico.
 */
export function etapasLigadas(raw: string | null | undefined): ReadonlySet<ReguaStep> {
  const out = new Set<ReguaStep>()
  for (const token of (raw ?? '').toLowerCase().split(/[\s,;]+/)) {
    if ((REGUA_STEPS as readonly string[]).includes(token)) out.add(token as ReguaStep)
  }
  return out
}

/** true = ao menos uma etapa ligada. */
export function reguaLigada(raw: string | null | undefined): boolean {
  return etapasLigadas(raw).size > 0
}

/** Qual passo está na janela agora (no máximo um, as janelas não se cruzam). */
export function passoNaJanela(nowMs: number, firstFilmAtMs: number): ReguaStep | null {
  if (!Number.isFinite(nowMs) || !Number.isFinite(firstFilmAtMs) || firstFilmAtMs <= 0) return null
  const h = (nowMs - firstFilmAtMs) / 3_600_000
  for (const step of REGUA_STEPS) {
    const w = REGUA_WINDOWS_H[step]
    if (h >= w.min && h < w.max) return step
  }
  return null
}

/** Decide UM passo para UMA pessoa. Ordem: barreiras permanentes antes das passageiras. */
export function decidirPasso(f: ReguaFacts): { step: ReguaStep } | { skip: ReguaSkip; step: ReguaStep | null } {
  const step = passoNaJanela(f.nowMs, f.firstFilmAtMs)
  if (!step) return { skip: 'fora_da_janela', step: null }
  if (!f.enabledSteps.has(step)) return { skip: 'desligada', step }
  if (f.claimedSteps.has(step)) return { skip: 'ja_reservado', step }
  if (f.paid) return { skip: 'pagante', step }
  if (f.optedOut) return { skip: 'descadastrado', step }
  if (!f.mailboxOk) return { skip: 'sem_email', step }
  if (f.internal) return { skip: 'conta_da_casa', step }
  if (f.checkoutSinceFilm) return { skip: 'foi_ao_checkout', step }
  if (REGUA_SISTERS[step].some(name => f.sisterEventsSinceFilm.has(name))) return { skip: 'irma_ja_saiu', step }
  if (f.suppressed24h) return { skip: 'trava_24h', step }
  return { step }
}

// ─── Cartas ──────────────────────────────────────────────────────────────────────────────────────────────────────

export interface ReguaLetterInput {
  step: ReguaStep
  /** Título ou tema do 1º filme (texto do cliente: escapado aqui). */
  filmTitle: string | null
  /** País da conta (profiles.last_country ?? signup_country). BR mostra a linha em reais do checkout. */
  country: string | null
  siteUrl: string
}

export interface ReguaLetter {
  subject: string
  preview: string
  /** Corpo HTML SEM o rodapé de descadastro (o servidor acrescenta emailFooterHtml com o userId). */
  html: string
  /** Corpo texto SEM o rodapé (o servidor acrescenta emailFooterText). */
  text: string
}

const PLAN_ORDER: readonly CheckoutTier[] = ['starter', 'basic', 'pro']
const PLAN_NAME: Readonly<Record<CheckoutTier, string>> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function cleanTitle(raw: string | null): string | null {
  const t = (raw ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return null
  return t.length > 60 ? `${t.slice(0, 57).trimEnd()}…` : t
}

function isBrazil(country: string | null): boolean {
  return typeof country === 'string' && country.trim().toUpperCase() === 'BR'
}

/** Linha de plano: "Starter · <preço>/mo · <créditos> credits/mo". Preço e créditos lidos do código. */
export function planLines(): Array<{ tier: CheckoutTier; label: string }> {
  return PLAN_ORDER.map(tier => ({
    tier,
    label: `${PLAN_NAME[tier]} · ${formatCheckoutMoney('usd', TIER_PRICES[tier].usd)}/mo · ${TIER_CREDITS[tier]} credits/mo`,
  }))
}

/**
 * A mesma linha que o checkout mostra quando a sessão nasce em reais (settlementNote, tabela fixa BRL_PLAN_PRICES_MINOR),
 * uma por plano. null fora do Brasil. Regra do checkout: IP BR → BRL; aqui o país da conta faz o papel do IP.
 */
export function brlNote(country: string | null): string | null {
  if (!isBrazil(country)) return null
  return PLAN_ORDER
    .map(tier => `${PLAN_NAME[tier]}: ${(settlementNote(BRL_PLAN_PRICES_MINOR[tier].monthly, 'brl', 'mo') ?? '').replace(/^Charged in BRL: /, '')}`)
    .join(' · ')
    .replace(/^/, 'In Brazil, checkout is charged in BRL. ')
}

function url(siteUrl: string, path: string, step: ReguaStep): string {
  const base = siteUrl.replace(/\/+$/, '')
  const sep = path.includes('?') ? '&' : '?'
  return `${base}${path}${sep}utm_source=lifecycle&utm_medium=email&utm_campaign=regua_1o_filme_${step}`
}

const starterPrice = () => formatCheckoutMoney('usd', TIER_PRICES.starter.usd)

interface Draft {
  subject: string
  preview: string
  paragraphs: string[]
  cta: { label: string; path: string }
  showPlans: boolean
  closing: string
}

function draft(input: ReguaLetterInput): Draft {
  const title = cleanTitle(input.filmTitle)
  const quoted = title ? `"${title}"` : null
  switch (input.step) {
    case 'd0':
      return {
        subject: 'Your first Kineo film is in your library',
        preview: 'Watch it again, download the MP4, or start the next one.',
        paragraphs: [
          `Your first Kineo film${quoted ? ` — ${quoted} —` : ''} is finished and saved in your library. You can watch it and download the MP4 from there.`,
          `If it came out the way you wanted, paid plans start at ${starterPrice()}/month and let you make films longer than the free one. Every plan below shows its monthly credits, so you know what you are paying for before you start.`,
        ],
        cta: { label: 'Watch my film', path: '/history' },
        showPlans: true,
        closing: 'If anything in the film looked off, reply to this email and tell us what. Replies go to our support inbox.',
      }
    case 'd1':
      return {
        subject: quoted ? `Your next film after ${quoted}` : 'Your next Kineo film',
        preview: 'Channels grow when the second video comes soon after the first.',
        paragraphs: [
          'Channels grow fastest when the second video comes soon after the first one, on the same theme.',
          `${quoted ? `You already have ${quoted}. ` : ''}Open the studio, type the next idea (or paste your own script) and make the next film.`,
          `When you want films longer than the free one, plans start at ${starterPrice()}/month.`,
        ],
        cta: { label: 'Make my next film', path: '/studio' },
        showPlans: true,
        closing: 'Questions about your film or the plans? Reply to this email; it goes to our support inbox.',
      }
    case 'd3':
      return {
        subject: 'One question about your first Kineo film',
        preview: 'What would make Kineo worth it for your channel?',
        paragraphs: [
          'A few days ago you made your first film on Kineo. We would like to know one thing: what would make Kineo worth paying for on your channel?',
          'Longer films, a different engine, your own script word for word, or the price? Hit reply and tell us in one line; it goes to our support inbox.',
          `If you are ready to keep going, here are the plans. Prices are the same as on the pricing page.`,
        ],
        cta: { label: 'See the plans', path: '/pricing' },
        showPlans: true,
        closing: 'Thanks for trying Kineo.',
      }
  }
}

export function montarCarta(input: ReguaLetterInput): ReguaLetter {
  const d = draft(input)
  const plans = planLines()
  const brl = brlNote(input.country)
  const ctaUrl = url(input.siteUrl, d.cta.path, input.step)
  const pricingUrl = url(input.siteUrl, '/pricing', input.step)

  const textParts: string[] = ['Hi there,', ...d.paragraphs, `${d.cta.label}: ${ctaUrl}`]
  if (d.showPlans) {
    textParts.push(['Plans:', ...plans.map(p => `- ${p.label}`), ...(brl ? [brl] : []), MONEY_BACK_GUARANTEE, `All plans: ${pricingUrl}`].join('\n'))
  }
  textParts.push(d.closing, 'The Kineo team')
  const text = textParts.join('\n\n')

  const p = (s: string) => `<p style="margin:0 0 16px;">${s}</p>`
  const plansHtml = d.showPlans
    ? `<div style="margin:8px 0 20px;padding:14px 16px;border:1px solid #e2e8f0;border-radius:12px;background:#f8fafc;">
  <p style="margin:0 0 8px;font-size:13px;font-weight:bold;color:#0f172a;">Plans</p>
  ${plans.map(pl => `<p style="margin:0 0 4px;font-size:14px;color:#1e293b;">${escapeHtml(pl.label)}</p>`).join('\n  ')}
  ${brl ? `<p style="margin:6px 0 0;font-size:13px;color:#475569;">${escapeHtml(brl)}</p>` : ''}
  <p style="margin:8px 0 0;font-size:12px;color:#64748b;">${escapeHtml(MONEY_BACK_GUARANTEE)}</p>
  <p style="margin:8px 0 0;font-size:13px;"><a href="${pricingUrl}" style="color:#176dbb;">Compare plans &rarr;</a></p>
</div>`
    : ''

  const html = `<div style="max-width:560px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#1e293b;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(d.preview)}</span>
${p('Hi there,')}
${d.paragraphs.map(par => p(escapeHtml(par))).join('\n')}
<p style="margin:0 0 24px;"><a href="${ctaUrl}" style="display:inline-block;background:#2997ff;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:12px 26px;border-radius:10px;">${escapeHtml(d.cta.label)} &rarr;</a></p>
${plansHtml}
${p(escapeHtml(d.closing))}
<p style="margin:0;">The Kineo team</p>
<p style="margin:0;"><a href="${input.siteUrl.replace(/\/+$/, '')}" style="color:#2997ff;">usekineo.com</a></p>
</div>`

  return { subject: d.subject, preview: d.preview, html, text }
}
