// ═══════════════════════════════════════════════════════════════════════════
// ESPERA-MEDIDA-1012 (10/12/2026 · Faixa 1 · VOLTA FOCAL kineo 3d 21:34)
// Fonte única datada para o tempo de espera exibido EXCLUSIVAMENTE na tela
// de espera do render no estúdio para filmes de 15 s.
//
// EVIDÊNCIA DE PRODUÇÃO (CEO Claude, 10/12 ~20:55 BRT, consulta
// `docs/semana-3/TEMPO-RENDER-14D-1012.sql`, 14 dias, filmes concluídos de 15 s):
//   · 169 filmes concluídos entregues, 169 medidos fim a fim (`engine = 'cinematic_ai'`)
//   · p50 = 4,33 min · p90 = 7,43 min (clipes p50 = 138 s · montagem p50 = 79 s)
//
// POR QUE LIMITE SUPERIOR PELO P90 (E NÃO FAIXA "4 TO 8"):
//   Por definição de percentis, p50 = 4,33 e p90 = 7,43 NÃO provam que a
//   maioria dos filmes caiu entre 4 e 8 min (ex.: 84 podem ter acabado abaixo
//   de 4 min e apenas 69 entre 4 e 8). O que p90 = 7,43 PROVA em qualquer
//   distribuição é o limite superior: >= 90% dos filmes concluídos de 15 s
//   terminam em menos de `ceil(p90Min)` = 8 minutos.
//
// ESCOPO ESTRITO:
//   · Entra SOMENTE na tela de espera do render (`GenerateClient.tsx:18011+`,
//     encaixe a cargo de GPT · Telas) e SOMENTE quando a duração escolhida for
//     o recorte medido (`durationSec === 15`); outras durações preservam o texto
//     anterior intacto.
//   · NUNCA usar em descrição de YouTube (`lib/videoDescription.ts`), e-mails
//     (`app/api/cron/send-*.ts`) ou páginas públicas de SEO (`lib/seo/`).
// ═══════════════════════════════════════════════════════════════════════════

export interface RenderWaitMeasurement {
  readonly measuredAt: string
  readonly windowDays: number
  readonly sampleSize: number
  readonly durationSec: number
  readonly p50Min: number
  readonly p90Min: number
  /** Fração medida dos filmes que ficaram prontos dentro da faixa mostrada (floor(p50) a ceil(p90)). */
  readonly shareInRange: number
  readonly engineScope: 'cinematic_ai'
  readonly sourceQuery: string
}

export interface RenderWaitBounds {
  readonly durationSec: number
  readonly p50FloorMin: number
  readonly p90CeilingMin: number
}

export const RENDER_WAIT_MIN_SAMPLE_SIZE = 50 as const
/** "Usually" só vale quando mais da metade dos filmes cai dentro da faixa. */
export const RENDER_WAIT_MIN_SHARE_IN_RANGE = 0.5 as const

// Medida de novo em 24/12: do clique em criar até o filme pronto. A de 10/12 (4,33 e 7,43 min) ficou velha e a tela
// prometia quase o dobro do tempo real. Agora há fração medida na faixa, que faltava em 10/12 para dizer "de X a Y".
export const RENDER_WAIT_MEASUREMENT: RenderWaitMeasurement = Object.freeze({
  measuredAt: '2026-12-24',
  windowDays: 14,
  sampleSize: 144,
  durationSec: 15,
  p50Min: 3.62,
  p90Min: 4.79,
  shareInRange: 0.63,
  engineScope: 'cinematic_ai',
  sourceQuery: 'docs/semana-3/TEMPO-ESPERA-14D-2412.sql',
})

/**
 * Valida a medição e deriva o limite superior sustentado pelo p90 (`ceil(p90Min)`).
 * Reprova (lança erro) se `sampleSize < 50`, `durationSec` inválido, `p50FloorMin > p50Min`,
 * `p90CeilingMin < p90Min`, `p90Min < p50Min` ou `measuredAt` inválido.
 */
export function deriveRenderWaitBounds(
  m: RenderWaitMeasurement = RENDER_WAIT_MEASUREMENT,
): RenderWaitBounds {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.measuredAt)) {
    throw new Error(`Invalid measuredAt ISO date: ${String(m.measuredAt)}`)
  }
  if (!Number.isFinite(m.sampleSize) || m.sampleSize < RENDER_WAIT_MIN_SAMPLE_SIZE) {
    throw new Error(
      `Render wait sampleSize (${m.sampleSize}) below minimum (${RENDER_WAIT_MIN_SAMPLE_SIZE})`,
    )
  }
  if (!Number.isInteger(m.durationSec) || m.durationSec <= 0) {
    throw new Error(`Invalid measured durationSec: ${String(m.durationSec)}`)
  }
  if (!Number.isFinite(m.p50Min) || !Number.isFinite(m.p90Min) || m.p50Min <= 0 || m.p90Min < m.p50Min) {
    throw new Error(`Invalid render wait percentiles: p50=${m.p50Min}, p90=${m.p90Min}`)
  }
  if (!(m.shareInRange > RENDER_WAIT_MIN_SHARE_IN_RANGE && m.shareInRange <= 1)) {
    throw new Error(`Render wait range not backed by the films measured: ${String(m.shareInRange)}`)
  }

  const p50FloorMin = Math.max(1, Math.floor(m.p50Min))
  const p90CeilingMin = Math.ceil(m.p90Min)

  if (p50FloorMin > m.p50Min) {
    throw new Error(`Derived p50FloorMin (${p50FloorMin}) exceeds p50Min (${m.p50Min})`)
  }
  if (p90CeilingMin < m.p90Min) {
    throw new Error(`Derived p90CeilingMin (${p90CeilingMin}) is below p90Min (${m.p90Min})`)
  }

  return { durationSec: m.durationSec, p50FloorMin, p90CeilingMin }
}

/**
 * Frase curta de espera: da mediana (para baixo) ao p90 (para cima). Pelo p90, pelo menos 90% dos filmes do recorte
 * terminam até o número maior; `shareInRange` prova que a maioria cai dentro da faixa.
 */
export function renderWaitLeadSentence(
  m: RenderWaitMeasurement = RENDER_WAIT_MEASUREMENT,
): string {
  const { p50FloorMin, p90CeilingMin } = deriveRenderWaitBounds(m)
  return `Usually ready in ${p50FloorMin}–${p90CeilingMin} minutes.`
}

/**
 * Nota completa do rodapé da sala de estreia (`<PremiereStage footnote={...} />`)
 * para o recorte medido (filmes de 15 s), preservando o aviso de e-mail como plano B.
 */
export function renderWaitStageFootnote(
  m: RenderWaitMeasurement = RENDER_WAIT_MEASUREMENT,
): string {
  return `${renderWaitLeadSentence(m)} Stay on this page and your film plays right here the moment it's done — if you need to leave, we'll email you the link.`
}

/**
 * Ponto de encaixe seguro para Telas (`GenerateClient.tsx:18011+`):
 * aplica a frase medida SOMENTE quando a duração do pedido coincide com o
 * recorte medido (`15 s`); para outras durações (35 s, 60 s, 90 s ou desconhecida),
 * devolve `fallbackFootnote` intacto sem extrapolar a medição.
 */
export function renderWaitStageFootnoteForDuration(
  requestedDurationSec: number | null | undefined,
  fallbackFootnote: string,
  m: RenderWaitMeasurement = RENDER_WAIT_MEASUREMENT,
): string {
  const { durationSec } = deriveRenderWaitBounds(m)
  if (requestedDurationSec !== durationSec) return fallbackFootnote
  return renderWaitStageFootnote(m)
}

/** Só o tempo. Quando a tela já diz que a página pode ser fechada, o convite para ficar não se repete no rodapé. */
export function renderWaitTimeOnly(footnote: string): string {
  return footnote.split(' Stay on this page')[0]
}

// The cinematic editor enters "generating" before awaiting its scene plan.
// Only the transition to polling confirms that the request has been accepted.
// Never promise background delivery while this tab still owns the submission.
const SUBMISSION_COPY = {
  en: ['Preparing your scenes', 'Waiting for confirmation', 'Keep this tab open until we confirm your film request.'],
  pt: ['Preparando as cenas', 'Aguardando confirmação', 'Mantenha esta aba aberta até confirmarmos o pedido do seu filme.'],
  es: ['Preparando las escenas', 'Esperando confirmación', 'Mantén esta pestaña abierta hasta que confirmemos tu solicitud.'],
  de: ['Szenen werden vorbereitet', 'Warten auf Bestätigung', 'Lass diesen Tab offen, bis wir deinen Filmauftrag bestätigt haben.'],
  fr: ['Préparation des scènes', 'En attente de confirmation', 'Gardez cet onglet ouvert jusqu’à la confirmation de votre demande.'],
  it: ['Preparazione delle scene', 'In attesa di conferma', 'Tieni aperta questa scheda finché non confermiamo la tua richiesta.'],
  ru: ['Готовим сцены', 'Ждём подтверждения', 'Не закрывайте эту вкладку, пока мы не подтвердим ваш заказ.'],
  he: ['מכינים את הסצנות', 'ממתינים לאישור', 'השאירו את הלשונית הזו פתוחה עד שנאשר את הבקשה שלכם.'],
  nl: ['Scènes worden voorbereid', 'Wachten op bevestiging', 'Houd dit tabblad open tot we je filmaanvraag bevestigen.'],
  pl: ['Przygotowujemy sceny', 'Czekamy na potwierdzenie', 'Nie zamykaj tej karty, dopóki nie potwierdzimy Twojego zamówienia.'],
} as const

export function filmSubmissionNotice(locale: string, planning: boolean) {
  const language = locale.toLowerCase().split(/[-_]/)[0]
  const copy = Object.prototype.hasOwnProperty.call(SUBMISSION_COPY, language)
    ? SUBMISSION_COPY[language as keyof typeof SUBMISSION_COPY] : SUBMISSION_COPY.en
  return { label: '', text: copy[planning ? 0 : 1], note: copy[2] }
}
