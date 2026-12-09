// KINEO-UMA-SUPERFICIE-0912 — dono 09/12 17:45: "temos um fluxo ruim no pagamento agora entao, vamos arrumar".
// Medido pela CEO em 09/12: a cliente c7a7e64c (DE, filme nota 9) passou, em 8 minutos, por ~8 superfícies de cobrança empilhadas:
// modal de upgrade → Stripe → volta com o banner de retomada E a pergunta de saída ao mesmo tempo (13:31:08) → modal trial_downgrade
// (13:31:57) → Stripe → tela de cancelamento com uma 2ª pergunta de saída → ... Regra nova: quem acabou de voltar da Stripe sem pagar
// (nesta aba, há menos de 30 min) vê UMA superfície de recuperação, o banner de retomada com o filme dela. O modal trial_downgrade não
// abre sozinho por cima, a pergunta de saída global ('retorno') não aparece ao lado do banner, e nenhuma 2ª pergunta de saída aparece
// na mesma visita (aba). A tela /checkout/cancelled continua como é: a pessoa pediu para voltar, e ali a pergunta é a única.
//
// Reversão: UMA_SUPERFICIE_APOS_STRIPE_0912 = false volta tudo ao comportamento da main.
// A decisão é PURA (superficiePodeAparecer0912); as funções de armazenamento só leem/gravam sessionStorage e nunca derrubam a tela.

export const UMA_SUPERFICIE_APOS_STRIPE_0912 = true

/** Quanto tempo depois de abrir a Stripe nesta aba a volta ainda conta como "acabou de voltar". */
export const JANELA_VOLTA_STRIPE_MS_0912 = 30 * 60_000

/** sessionStorage (por aba = por visita): hora em que esta aba abriu a Stripe. */
export const CHAVE_VOLTA_STRIPE_0912 = 'kineo:uma-superficie-0912:stripe-aberta'
/** sessionStorage: uma pergunta de saída já apareceu nesta visita. */
export const CHAVE_PERGUNTA_VISTA_0912 = 'kineo:uma-superficie-0912:pergunta-vista'

export type SuperficieDeCobranca0912 =
  | 'checkout_resume_banner'
  | 'exit_question_retorno'
  | 'exit_question_volta'
  | 'trial_downgrade_modal'

export type EstadoDaVisita0912 = {
  /** Hora (ms) em que esta aba abriu a Stripe, ou null. */
  stripeAbertaEm: number | null
  /** Uma pergunta de saída já apareceu nesta aba. */
  perguntaJaVista: boolean
  agora: number
}

/** Voltou da Stripe há pouco (nesta aba)? */
export function voltouDaStripe0912(estado: EstadoDaVisita0912): boolean {
  const t = estado.stripeAbertaEm
  if (typeof t !== 'number' || !Number.isFinite(t)) return false
  const idade = estado.agora - t
  return idade >= 0 && idade <= JANELA_VOLTA_STRIPE_MS_0912
}

/**
 * A guarda comum. true = a superfície pode aparecer (o resto das regras dela continua valendo).
 *  · banner de retomada: sempre (é A superfície de recuperação);
 *  · pergunta de saída: nunca uma 2ª na mesma visita; a global ('retorno') não aparece ao lado do banner logo depois da Stripe;
 *  · modal trial_downgrade: não abre sozinho logo depois da Stripe.
 */
export function superficiePodeAparecer0912(
  superficie: SuperficieDeCobranca0912,
  estado: EstadoDaVisita0912,
  ligado: boolean = UMA_SUPERFICIE_APOS_STRIPE_0912,
): boolean {
  if (!ligado) return true
  if (superficie === 'checkout_resume_banner') return true
  const voltou = voltouDaStripe0912(estado)
  if (superficie === 'exit_question_volta') return !estado.perguntaJaVista
  if (superficie === 'exit_question_retorno') return !estado.perguntaJaVista && !voltou
  if (superficie === 'trial_downgrade_modal') return !voltou
  return true
}

function lerSessao(chave: string): string | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage.getItem(chave)
  } catch {
    return null
  }
}
function gravarSessao(chave: string, valor: string): void {
  try {
    if (typeof window !== 'undefined') window.sessionStorage.setItem(chave, valor)
  } catch {
    /* sem armazenamento: a guarda simplesmente não age */
  }
}

/** O estado desta aba, lido do sessionStorage. */
export function lerEstadoDaVisita0912(agora: number = Date.now()): EstadoDaVisita0912 {
  const bruto = Number(lerSessao(CHAVE_VOLTA_STRIPE_0912))
  return {
    stripeAbertaEm: Number.isFinite(bruto) && bruto > 0 ? bruto : null,
    perguntaJaVista: lerSessao(CHAVE_PERGUNTA_VISTA_0912) === '1',
    agora,
  }
}

/** Esta aba está indo para a Stripe (useCheckoutLaunch) ou acabou de voltar dela (/checkout/cancelled). */
export function marcarStripeAberta0912(agora: number = Date.now()): void {
  if (!UMA_SUPERFICIE_APOS_STRIPE_0912) return
  gravarSessao(CHAVE_VOLTA_STRIPE_0912, String(agora))
}

/** Uma pergunta de saída apareceu nesta aba. */
export function marcarPerguntaVista0912(): void {
  if (!UMA_SUPERFICIE_APOS_STRIPE_0912) return
  gravarSessao(CHAVE_PERGUNTA_VISTA_0912, '1')
}

/** Atalho para os componentes: lê o estado da aba e decide. */
export function podeMostrarAgora0912(superficie: SuperficieDeCobranca0912): boolean {
  return superficiePodeAparecer0912(superficie, lerEstadoDaVisita0912())
}
