// ASSINANTE-VOLTA-3012 — a mensagem do Joseph a cada novo assinante, depois do primeiro filme feito como assinante (dono, 30/12/2026: "Pode ligar", com o texto na frente).
// Aqui só o texto e a regra de quando. Quem lê o banco e envia é app/api/cron/send-subscriber-welcome/route.ts; quem é assinante em dia está em assinaturaEmDia3012.ts.
import { noiteNoPais } from '@/lib/lifecycle/horaDoPais3012'

/** O carimbo em events. Uma linha por pessoa, para sempre. Está na lista de lib/lifecycle/emailEvents.ts: as outras mensagens automáticas da casa esperam 24 h depois desta. */
export const WELCOME_STAMP = 'subscriber_welcome_sent'
/** Vale para quem comprou a primeira assinatura daqui em diante. */
export const WELCOME_SINCE_MS = Date.parse('2026-12-29T15:00:00Z')
const HORA = 3600_000
/** Espera depois de ficar pronto o primeiro filme feito como assinante. */
export const WELCOME_AFTER_FILM_MS = 3 * HORA
/** Sem filme novo neste prazo depois de pagar, a mensagem fala do filme que a pessoa já tinha. */
export const WELCOME_NO_NEW_FILM_MS = 24 * HORA
/** Quem recebeu esta fica este tempo sem o e-mail de assinante parado. */
export const WELCOME_QUIET_HOURS = 72
/** Quem recebeu o de assinante parado há menos que isto espera: as duas nunca no mesmo dia. */
export const WELCOME_AFTER_IDLE_MS = 24 * HORA
export const WELCOME_MAX_PER_RUN = 20

// O texto aprovado pelo dono, letra por letra. Não muda uma palavra sem novo sim dele. Texto simples: sem logo, sem botão e sem rodapé (o descadastro vai no cabeçalho do e-mail).
export const WELCOME_SUBJECT = 'How was your first film?'
export const WELCOME_TEXT = `Hi,

I'm Joseph, the founder of Kineo. Thank you for joining us.

I wanted to ask you personally: did your first film come out the way you imagined?

If there is anything you'd change, a face, a scene, the voice, the ending, just tell me in a line or two. We'll make you a new one, on us.

When that first film was made, we didn't know you yet. Now we'd love to. Tell us what you like, and the next ones will feel more and more like yours.

Thank you for trusting us with your stories.

Joseph`

/** new_film = o primeiro filme feito depois de pagar · earlier_film = não houve filme novo em 24 h, e a pessoa já tinha um de antes. */
export type WelcomeSituation = 'new_film' | 'earlier_film'
export type WelcomeWait =
  | 'antes_do_corte' | 'filme_recente' | 'filme_devolvido' | 'esperando_filme' | 'sem_filme' | 'recebeu_o_parado_hoje' | 'noite_no_pais'
export type WelcomeDecision = { send: true; situation: WelcomeSituation; days: number; dueAtMs: number } | { send: false; reason: WelcomeWait }

export type WelcomeFacts = {
  nowMs: number
  /** A primeira assinatura paga da vida. null = não dá para dizer quando foi. */
  firstPaidMs: number | null
  /** Quando ficou pronto cada filme que vale (devolvido, apagado ou recusado não entra). */
  filmsMs: readonly number[]
  /** Os filmes prontos que foram devolvidos à pessoa: esses têm mensagem própria. */
  returnedMs: readonly number[]
  country: string | null
  /** O último e-mail de assinante parado. null = nenhum. */
  lastIdleMs: number | null
}

export function decideWelcome(f: WelcomeFacts): WelcomeDecision {
  const espera = (reason: WelcomeWait): WelcomeDecision => ({ send: false, reason })
  const pagou = f.firstPaidMs
  if (pagou === null || !Number.isFinite(pagou) || pagou < WELCOME_SINCE_MS) return espera('antes_do_corte')
  const depois = f.filmsMs.filter((t) => t >= pagou).sort((a, b) => a - b)[0]
  let situation: WelcomeSituation
  let dueAtMs: number
  if (depois !== undefined) {
    situation = 'new_film'
    dueAtMs = depois + WELCOME_AFTER_FILM_MS
    if (f.nowMs < dueAtMs) return espera('filme_recente')
  } else {
    // O filme novo voltou para a pessoa: perguntar agora como ficou seria não saber do que aconteceu. Espera o próximo filme bom.
    if (f.returnedMs.some((t) => t >= pagou)) return espera('filme_devolvido')
    if (!f.filmsMs.some((t) => t < pagou)) return espera('sem_filme')
    situation = 'earlier_film'
    dueAtMs = pagou + WELCOME_NO_NEW_FILM_MS
    if (f.nowMs < dueAtMs) return espera('esperando_filme')
  }
  if (f.lastIdleMs !== null && f.nowMs - f.lastIdleMs < WELCOME_AFTER_IDLE_MS) return espera('recebeu_o_parado_hoje')
  if (noiteNoPais(f.country, f.nowMs)) return espera('noite_no_pais')
  return { send: true, situation, days: Math.floor((f.nowMs - pagou) / (24 * HORA)), dueAtMs }
}

// ── o carimbo ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** Uma reserva sem desfecho depois disto é de uma rodada que morreu no meio (a rodada dura no máximo 5 minutos). */
export const WELCOME_CLAIM_STALE_MS = 30 * 60_000
/** A Resend guarda a chave de idempotência por 24 h. Reserva mais velha que isto não se retoma: na dúvida, uma mensagem só. */
export const WELCOME_CLAIM_RESUME_MS = 23 * HORA
export type WelcomeStampRow = { created_at: string; metadata: Record<string, unknown> | null }
/** livre = nunca reservado · retomar = uma rodada morreu no meio, e dá para repetir com a mesma chave · fechado = enviado, em envio agora, ou velho demais para saber. */
export function welcomeStampState(row: WelcomeStampRow | null | undefined, nowMs: number): 'livre' | 'retomar' | 'fechado' {
  if (!row) return 'livre'
  if (row.metadata?.status !== 'claimed') return 'fechado'
  const reservado = Date.parse(String(row.metadata.claimed_at ?? '')), nasceu = Date.parse(row.created_at)
  if (!Number.isFinite(reservado) || !Number.isFinite(nasceu)) return 'fechado'
  return nowMs - reservado >= WELCOME_CLAIM_STALE_MS && nowMs - nasceu < WELCOME_CLAIM_RESUME_MS ? 'retomar' : 'fechado'
}
