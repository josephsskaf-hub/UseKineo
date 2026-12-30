// KINEO-SUBSCRIBER-IDLE-2026-09-02 — sprint-assinaturas #10.
//
// O FURO (medido 02/09 01:10 BRT): dos 7 assinantes ativos externos, 4 estao
// DORMINDO com credito acumulando — noelrss21 (Creator, 63cr, ultimo video
// 24/08), den.higgins (Creator, 140cr, 1 video na vida, ultimo 08/08),
// akajitin (Starter, 172cr = 4 meses sem gastar, ultimo 03/08) e emilio
// (Starter, renovou 01/09, 40cr, ZERO videos). Sao ~$56 dos ~$109 de MRR.
// Nenhum recebeu um unico e-mail em 7 dias. Assinante que paga e nao usa
// cancela no dia em que repara na fatura — e cancela ressentido. Todo
// e-mail da casa mira quem NAO pagou; ninguem cuidava de quem JA paga.
//
// Este modulo monta o e-mail (puro, testavel); a rota
// app/api/admin/send-subscriber-idle decide QUEM recebe.
import { emailFooterHtml, emailFooterText } from '@/lib/emailSuppression'
import { creditCostFor, creditCostForDuration } from '@/lib/credits/engineCost'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-VITRINE-2612
import { STANDARD_DURATIONS } from '@/lib/standardDurations' // ASSINANTE-VOLTA-3012

export const STAMP = 'subscriber_idle_sent'
export const IDLE_DAYS = 3 // KINEO-ASSINANTE-DIA3-2026-10-13 — era 10: o pagante some no dia 1 e cancela antes do dia 10
export const RESEND_DAYS = 30
export const HOT_HOURS = 24
export const MAX_BATCH = 20
export const PAID_PLANS = new Set(['starter', 'basic', 'pro'])
// ASSINANTE-VOLTA-3012 — o remetente das mensagens pessoais a quem assina. Um lugar so: a de boas-vindas (cron/send-subscriber-welcome) usa os mesmos.
export const FROM_EMAIL = 'Joseph at Kineo <joseph@usekineo.com>'
export const REPLY_TO = 'joseph@usekineo.com'
const APP = 'https://www.usekineo.com'
const PLAN_LABEL: Record<string, string> = { starter: 'Starter', basic: 'Creator', pro: 'Studio' }

// Ideias genericas da casa (verticais que ja provaram no canal): so entram
// quando a pessoa nao tem video proprio para continuar.
export const HOUSE_IDEAS: Array<{ label: string; prompt: string }> = [
  { label: 'The lake that turns animals into stone', prompt: 'Lake Natron in Tanzania: why its water turns animals into stone statues, and the one creature that thrives there' },
  { label: 'The 1942 Battle of Los Angeles', prompt: 'The night in 1942 when Los Angeles fired 1,400 shells at something in the sky, and what the Army said the next morning' },
  { label: 'Why Warren Buffett still lives in a $31,500 house', prompt: 'Why Warren Buffett still lives in the house he bought in 1958 for $31,500, and what that says about how he thinks about money' },
]

export type IdleTarget = {
  id: string
  email: string
  plan: string
  credits: number
  daysIdle: number | null // null = nunca fez video
  lastTitle: string | null
  /** KINEO-CREDITO-VITRINE-2612 — a regra do crédito desta assinatura. Ausente = a de hoje. */
  regra?: RegraDoCredito
}

// KINEO-FILME-GRATIS-15S-2026-09-29 — `short` = filmes Seedance 1.5 de 15 s (a unidade barata depois que o Kineo 1 saiu
// do catálogo público). `fast` fica no retorno para leitores antigos, mas a carta não cita mais o Kineo 1.
export function filmsFor(credits: number, regra: RegraDoCredito = 'filme'): { seedance: number; fast: number; short: number } {
  const seed = Math.max(1, regra === 'segundo' ? creditCostForDuration('cinematic_ai', true, 60, regra) : creditCostFor('cinematic_ai', true))
  const fast = Math.max(1, creditCostFor('fast', true))
  const short = Math.max(1, creditCostForDuration('cinematic_ai', true, 15, regra))
  return { seedance: Math.floor(credits / seed), fast: Math.floor(credits / fast), short: Math.floor(credits / short) }
}

// ASSINANTE-VOLTA-3012 — quem recebe é quem paga o filme mais curto da própria conta (era quem pagava o de 60 s), e o link abre a caixa na maior duração que o
// saldo paga: ninguém chega pelo e-mail a um filme que não cabe no crédito. As durações são as da tela de filme (lib/standardDurations.ts).
const custoDe = (segundos: number, regra: RegraDoCredito): number => creditCostForDuration('cinematic_ai', true, segundos, regra)
export function menorFilme(regra: RegraDoCredito = 'filme'): number {
  return Math.min(...STANDARD_DURATIONS.map((segundos) => custoDe(segundos, regra)))
}
export function duracaoQueCabe(credits: number, regra: RegraDoCredito = 'filme'): number {
  return [...STANDARD_DURATIONS].reverse().find((segundos) => custoDe(segundos, regra) <= credits) ?? STANDARD_DURATIONS[0]
}

// ASSINANTE-VOLTA-3012 — direto na tela de filme de hoje, sem passar pelo endereço do Studio antigo.
export function filmUrl(prompt: string, idea: string, duration: number): string {
  const q = new URLSearchParams({
    engine: 'seedance', duration: String(duration), script_mode: 'ai', prompt,
    utm_source: 'lifecycle', utm_medium: 'email', utm_campaign: 'subscriber_idle', utm_content: idea,
  })
  return `${APP}/create/film?${q.toString()}`
}

// Titulo do ultimo video como a pessoa o veria: 1a linha, sem o marcador HOOK.
export function cleanTitle(raw: string | null | undefined): string | null {
  const first = String(raw ?? '').split('\n')[0].replace(/^HOOK:\s*/i, '').replace(/\s+/g, ' ').trim()
  return first || null
}

export function ideasFor(t: IdleTarget): Array<{ label: string; url: string }> {
  const out: Array<{ label: string; url: string }> = []
  const duration = duracaoQueCabe(t.credits, t.regra)
  const title = (t.lastTitle ?? '').replace(/\s+/g, ' ').trim()
  if (title) {
    const short = title.length > 70 ? `${title.slice(0, 67).trimEnd()}…` : title
    out.push({ label: `Part 2 of "${short}"`, url: filmUrl(`Part 2 of: ${title}. Continue the story with the details most people never heard.`, 'sequel', duration) })
  }
  for (const h of HOUSE_IDEAS) {
    if (out.length >= 3) break
    out.push({ label: h.label, url: filmUrl(h.prompt, 'house', duration) })
  }
  return out.slice(0, 3)
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function buildEmail(t: IdleTarget): { subject: string; text: string; html: string } {
  const plan = PLAN_LABEL[t.plan] ?? 'Kineo'
  const films = filmsFor(t.credits, t.regra)
  const filmsLine = films.seedance >= 1
    ? `That's ${films.seedance} full AI film${films.seedance === 1 ? '' : 's'}, or ${films.short} short 15-second ones.` // KINEO-EMAIL-PARADO-SEM-MOTOR-1211 — sem nome de motor; a conta é a mesma
    : `That's ${films.short} short 15-second film${films.short === 1 ? '' : 's'}.`
  const idleLine = t.daysIdle == null
    ? `you haven't made a video yet`
    : `your last video was ${t.daysIdle} days ago`
  const ideas = ideasFor(t)
  const subject = t.daysIdle == null
    ? `Your ${t.credits} Kineo credits haven't been used yet`
    : `${t.credits} credits are sitting in your ${plan} account`

  const text = `Hey,

Quick, honest note: you're on the Kineo ${plan} plan, ${idleLine}, and you have ${t.credits} credits sitting unused. ${filmsLine}

I'd much rather you get films out of this than pay for a balance that just sits there. So here are three you can start with one click:

${ideas.map((i, n) => `${n + 1}. ${i.label}\n   ${i.url}`).join('\n')}

If something got in your way last time (a render that failed, a result you didn't like, anything), hit reply and tell me. It lands with me, not a bot.

Joseph
usekineo.com`

  // ASSINANTE-VOLTA-3012 — sem lista de novidades e sem promessa de tempo: motor, voz e prazo mudam na casa, e o e-mail ficava dizendo o que já não era. Texto e HTML mudam juntos.
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111;line-height:1.6;max-width:500px;">
  <p>Hey,</p>
  <p>Quick, honest note: you're on the Kineo <strong>${plan}</strong> plan, ${idleLine}, and you have <strong>${t.credits} credits</strong> sitting unused. ${filmsLine}</p>
  <p>I'd much rather you get films out of this than pay for a balance that just sits there. So here are three you can start with one click:</p>
  <ol style="padding-left:20px;margin:0 0 18px">
    ${ideas.map((i) => `<li style="margin:0 0 8px"><a href="${i.url}" style="color:#2997ff;font-weight:bold;text-decoration:none">${escapeHtml(i.label)} →</a></li>`).join('\n    ')}
  </ol>
  <p>If something got in your way last time (a render that failed, a result you didn't like, anything), hit reply and tell me. It lands with me, not a bot.</p>
  <p style="margin:0 0 2px">Joseph</p>
  <p style="margin:0"><a href="${APP}" style="color:#2997ff">usekineo.com</a></p>
</div>${emailFooterHtml(t.id)}`
  return { subject, text: `${text}${emailFooterText(t.id)}`, html }
}
