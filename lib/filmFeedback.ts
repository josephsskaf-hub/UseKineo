// KINEO-FEEDBACK-DO-FILME-2026-09-16 — o 👍/👎 da pessoa no e-mail de entrega.
//
// Fundador (16/09 noite): "sempre estar comunicando o cliente, mandando e-mail para ver se tem um feedback
// deles… à medida que a gente cresce." O e-mail "Your Short is ready" já vai para TODO render pronto — é o
// ponto de maior alegria e o único momento em que 100% das pessoas leem a casa. Uma pergunta de um clique
// ("o filme era o que você pediu?") vira a RÉGUA HUMANA que fica ao lado da nota do juiz (lib/fastCoherence):
// quando as duas discordam, é o juiz que aprende; quando concordam num 👎, é o produto que conserta.
//
// Mecânica: link assinado (o mesmo HMAC dos links de partilha, lib/videoShareLink) → GET /api/film-feedback
// grava `film_feedback` {verdict} com session_id = video_id e devolve uma página mínima que agradece e
// oferece uma caixa de texto opcional (POST → `film_feedback` {comment}). Sem segredo no ambiente, o link
// não existe e o e-mail sai como saía. Nunca dá crédito, nunca promete nada.

import { mintShareToken, verifyShareToken } from '@/lib/videoShareLink'
import { creditCostForDuration } from '@/lib/credits/engineCost' // KINEO-CREDITO-VITRINE-2612
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-VITRINE-2612

export const FILM_FEEDBACK_EVENT = 'film_feedback'
/** o fundador apertou "pedir feedback" no quadro: e-mail enviado para a pessoa (metadata.asked = true) */
export const FILM_FEEDBACK_ASKED_EVENT = 'film_feedback_asked'
// KINEO-FEEDBACK-10CR-2026-09-16 — decisão do fundador (16/09 noite): "vamos oferecer dez créditos para essas pessoas que
// derem um feedback legal… a gente troca 10 créditos para você refazer o seu vídeo". Feedback "legal" = escrito (≥ 20
// caracteres) na página do 👍/👎. Uma vez por filme, no máximo 3 por conta (anti-abuso). Evento film_feedback_credit
// (session_id = video_id) + admin_credits_granted (o mesmo rastro do botão "+ créditos", motivo nomeado).
export const FILM_FEEDBACK_CREDITS = 10
/** KINEO-CREDITO-VITRINE-2612 — o presente paga refazer um filme de 15 s: em 'segundo' é o preço dele nessa regra; em 'filme', os 10 de sempre. */
export const creditosDoPresente = (regra: RegraDoCredito = 'filme'): number => (regra === 'segundo' ? creditCostForDuration('cinematic_ai', true, 15, regra) : FILM_FEEDBACK_CREDITS)
export const FILM_FEEDBACK_CREDIT_EVENT = 'film_feedback_credit'
export const FILM_FEEDBACK_MIN_COMMENT_CHARS = 20
export const FILM_FEEDBACK_MAX_CREDITS_PER_ACCOUNT = 3
/** Caixa profissional do fundador: toda resposta a e-mail de feedback cai aqui (fundador 16/09). */
export const FOUNDER_REPLY_TO = 'joseph@usekineo.com'
export type FilmFeedbackVerdict = 'up' | 'down'

export function feedbackHref(videoId: string, verdict: FilmFeedbackVerdict, base: string, source: string): string | null {
  const id = (videoId ?? '').trim()
  if (!id) return null
  const token = mintShareToken(id)
  if (!token) return null
  const q = new URLSearchParams({ v: id, r: verdict, t: token, s: source.slice(0, 40) })
  return `${base.replace(/\/$/, '')}/api/film-feedback?${q.toString()}`
}

export function verifyFeedbackLink(videoId: string | null | undefined, token: string | null | undefined): boolean {
  if (!videoId) return false
  return verifyShareToken(videoId, token)
}

/** A linha da pergunta, nos dois temas dos e-mails de entrega. `null` => '' (sem segredo, e-mail intacto). `regra` = a da conta que recebe o presente. */
export function feedbackRowHtml(videoId: string | null | undefined, base: string, source: string, theme: 'dark' | 'light', regra?: RegraDoCredito): string {
  if (!videoId) return ''
  const up = feedbackHref(videoId, 'up', base, source)
  const down = feedbackHref(videoId, 'down', base, source)
  if (!up || !down) return ''
  const text = theme === 'dark' ? '#94a3b8' : '#475569'
  const border = theme === 'dark' ? '#26262a' : '#e6e8ec'
  const btn = theme === 'dark' ? 'background:#26262a;color:#fff;' : 'background:#f1f5f9;color:#111;'
  return `<p style="color:${text};font-size:13px;margin:16px 0 0;border-top:1px solid ${border};padding-top:14px;">Did this film match what you asked for? &nbsp;<a href="${up}" style="display:inline-block;${btn}text-decoration:none;padding:6px 12px;border-radius:8px;font-weight:700;">👍 Yes</a>&nbsp; <a href="${down}" style="display:inline-block;${btn}text-decoration:none;padding:6px 12px;border-radius:8px;font-weight:700;">👎 Not really</a><br><span style="font-size:12px;">Tell us in one line what was off and we add <strong>${creditosDoPresente(regra)} credits</strong> so you can redo it.</span></p>`
}

export function feedbackRowText(videoId: string | null | undefined, base: string, source: string, regra?: RegraDoCredito): string {
  if (!videoId) return ''
  const up = feedbackHref(videoId, 'up', base, source)
  const down = feedbackHref(videoId, 'down', base, source)
  if (!up || !down) return ''
  return `\nDid this film match what you asked for?\n  Yes: ${up}\n  Not really: ${down}\nTell us in one line what was off and we add ${creditosDoPresente(regra)} credits so you can redo it.\n`
}
