import { formatCheckoutMoney, getTierPrice, INDIVIDUAL_PLAN_NAMES, MONTHLY_REFUND_DAYS, TIER_CREDITS, type PriceRegion } from '@/lib/checkoutPricing'
import { MONTHLY_FIRST_MONTH_MARKER, MONTHLY_FIRST_MONTH_PERCENT_OFF, monthlyFirstMonthMinor, monthlyFirstMonthSubmitLine } from '@/lib/billing/monthlyFirstMonthOffer'
import { annualOfferClock } from '@/lib/billing/annualWelcomeOffer'
import { formatSettlementMoney, planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'

export type SameFilmRelease = 'off' | 'internal' | 'public'
export const OFERTA_MESMO_FILME_0712: SameFilmRelease = 'public'
export const SAME_FILM_VERSION = 'oferta_mesmo_filme_0712'
export function sameFilmPriceMetadata(discounted: boolean) {
  return { offer: discounted ? MONTHLY_FIRST_MONTH_MARKER : 'regular_monthly', offer_version: 'same_film_starter_3h_0712' }
}
export type CleanCopyKind = 'stored' | 'reexport'

export function sameFilmReleased(internal: boolean, mode: SameFilmRelease = OFERTA_MESMO_FILME_0712) {
  return mode === 'public' || (mode === 'internal' && internal)
}

export const SAME_FILM_EVENTS = {
  seen: 'same_film_offer_viewed',
  plan: 'same_film_offer_plan_clicked',
  plans: 'same_film_offer_all_plans_clicked',
  download: 'same_film_offer_marked_download',
} as const

const copy = {
  en: {
    checkout: 'Continue to secure checkout', back: 'Back', resumed: 'Checkout closed. Your free film is still available.',
    premiere: 'Premiere', watch: 'Watch', close: 'Close', download: 'Download', share: 'Share', copied: 'Link copied', ready: 'Ready', films: 'My films', another: 'Make another film',
    expired: 'The welcome price has ended. The monthly price is shown below.',
    title: 'This film, without the watermark', detail: 'We’ll re-export the same scenes. Narration, music and timing may change.',
    buy: 'Get {plan}', monthly: '{price}/month', credits: '{credits} credits/month', cancel: 'Cancel anytime',
    first: '{price} first payment', ends: 'Ends in', terms: '',
    guarantee: 'For a redo of your first film, reply to your receipt. For a full refund, email us within {days} days of your first monthly payment.',
    plans: 'See all plans', pending: 'Opening checkout…', retry: 'Check again', error: 'We couldn’t check the clean copy for this film.',
  },
  de: {
    checkout: 'Weiter zur sicheren Zahlung', back: 'Zurück', resumed: 'Zahlung abgebrochen. Dein kostenloser Film ist weiterhin verfügbar.',
    premiere: 'Premiere', watch: 'Ansehen', close: 'Schließen', download: 'Herunterladen', share: 'Teilen', copied: 'Link kopiert', ready: 'Fertig', films: 'Meine Filme', another: 'Neuer Film',
    expired: 'Das Begrüßungsangebot ist abgelaufen. Unten steht der Monatspreis.',
    title: 'Dein Film ohne Wasserzeichen', detail: 'Wir exportieren dieselben Szenen erneut. Erzählung, Musik und Timing können sich ändern.',
    buy: '{plan} wählen', monthly: '{price} pro Monat', credits: '{credits} Credits/Monat', cancel: 'Jederzeit kündbar',
    first: 'Erste Zahlung {price}', ends: 'Endet in', terms: '{percent} % Rabatt im ersten Monat, danach {price} pro Monat.',
    guarantee: 'Für eine neue Fassung deines ersten Films antworte auf den Beleg. Für die volle Erstattung schreib uns innerhalb von {days} Tagen nach der ersten Monatszahlung eine E-Mail.',
    plans: 'Alle Tarife ansehen', pending: 'Zahlung wird geöffnet…', retry: 'Erneut prüfen', error: 'Die Verfügbarkeit der Kopie konnte nicht geprüft werden.',
  },
  fr: {
    checkout: 'Continuer vers le paiement sécurisé', back: 'Retour', resumed: 'Paiement interrompu. Votre film gratuit reste disponible.',
    premiere: 'Première', watch: 'Voir', close: 'Fermer', download: 'Télécharger', share: 'Partager', copied: 'Lien copié', ready: 'Prêt', films: 'Mes films', another: 'Créer un autre film',
    expired: 'Le tarif de bienvenue a expiré. Le tarif mensuel figure ci-dessous.',
    title: 'Votre film sans filigrane', detail: 'Nous réexportons les mêmes scènes. La narration, la musique et le rythme peuvent changer.',
    buy: 'Choisir {plan}', monthly: '{price}/mois', credits: '{credits} crédits/mois', cancel: 'Résiliable à tout moment',
    first: 'Premier paiement de {price}', ends: 'Se termine dans', terms: '−{percent} % le premier mois, puis {price}/mois.',
    guarantee: 'Pour refaire votre premier film, répondez au reçu. Pour un remboursement intégral, écrivez-nous dans les {days} jours suivant le premier paiement mensuel.',
    plans: 'Voir tous les forfaits', pending: 'Ouverture du paiement…', retry: 'Vérifier à nouveau', error: 'Impossible de vérifier la copie sans filigrane de ce film.',
  },
  es: {
    checkout: 'Continuar al pago seguro', back: 'Volver', resumed: 'Se cerró el pago. Tu película gratuita sigue disponible.',
    premiere: 'Estreno', watch: 'Ver', close: 'Cerrar', download: 'Descargar', share: 'Compartir', copied: 'Enlace copiado', ready: 'Listo', films: 'Mis películas', another: 'Crear otra película',
    expired: 'La oferta de bienvenida ha terminado. Abajo verás el precio mensual.',
    title: 'Tu película sin marca de agua', detail: 'Volvemos a exportar las mismas escenas. Pueden cambiar la narración, la música y el ritmo.',
    buy: 'Elegir {plan}', monthly: '{price}/mes', credits: '{credits} créditos/mes', cancel: 'Cancela cuando quieras',
    first: 'Primer pago de {price}', ends: 'Termina en', terms: '{percent} % de descuento el primer mes, después {price}/mes.',
    guarantee: 'Para rehacer tu primera película, responde al recibo. Para un reembolso total, escríbenos por correo en los {days} días siguientes al primer pago mensual.',
    plans: 'Ver todos los planes', pending: 'Abriendo el pago…', retry: 'Volver a comprobar', error: 'No se pudo comprobar la copia sin marca de esta película.',
  },
  pt: {
    checkout: 'Ir para o pagamento seguro', back: 'Voltar', resumed: 'Você saiu do pagamento. Seu filme grátis continua disponível.',
    premiere: 'Estreia', watch: 'Assistir', close: 'Fechar', download: 'Baixar', share: 'Compartilhar', copied: 'Link copiado', ready: 'Pronto', films: 'Meus filmes', another: 'Criar outro filme',
    expired: 'O desconto de boas-vindas terminou. Confira o valor mensal abaixo.',
    title: 'Seu filme sem marca d’água', detail: 'Vamos exportar as mesmas cenas de novo. Narração, música e ritmo podem mudar.',
    buy: 'Assinar {plan}', monthly: '{price}/mês', credits: '{credits} créditos/mês', cancel: 'Cancele quando quiser',
    first: 'Primeiro pagamento de {price}', ends: 'Termina em', terms: '{percent}% de desconto no primeiro mês, depois {price}/mês.',
    guarantee: 'Para refazer o primeiro filme, responda ao recibo. Para receber o reembolso integral, envie um e-mail em até {days} dias após o primeiro pagamento mensal.',
    plans: 'Ver todos os planos', pending: 'Abrindo pagamento…', retry: 'Verificar de novo', error: 'Não conseguimos verificar a cópia sem marca deste filme.',
  },
}

export function sameFilmCopy(language: string, region: PriceRegion, currency: SettlementCurrency | null, msLeft = 0) {
  const t = language === 'de' || language === 'fr' || language === 'es' || language === 'pt' ? copy[language] : copy.en
  let priceLine: string | null = null
  let welcome: { terms: string; ends: string; clock: string } | undefined
  if (currency) {
    const full = planSettlementAmountMinor('starter', 'monthly', currency, getTierPrice('starter', 'usd', region))
    const money = (minor: number) => currency === 'brl' ? formatSettlementMoney('brl', minor) : formatCheckoutMoney('usd', minor)
    priceLine = t.monthly.replace('{price}', money(full))
    if (msLeft > 0) {
      priceLine = t.first.replace('{price}', money(monthlyFirstMonthMinor(full)))
      welcome = {
        terms: t === copy.en ? monthlyFirstMonthSubmitLine(money(full)) : t.terms.replace('{percent}', String(MONTHLY_FIRST_MONTH_PERCENT_OFF)).replace('{price}', money(full)),
        ends: t.ends, clock: annualOfferClock(Math.ceil(msLeft / 1000) * 1000),
      }
    }
  }
  const plan = INDIVIDUAL_PLAN_NAMES.starter
  return {
    ...t, plan, button: t.buy.replace('{plan}', plan), priceLine,
    features: [t.credits.replace('{credits}', String(TIER_CREDITS.starter)), t.cancel].join(' · '),
    sub: [priceLine, t.credits.replace('{credits}', String(TIER_CREDITS.starter)), t.cancel].filter(Boolean).join(' · '),
    welcome,
    guarantee: t.guarantee.replace('{days}', String(MONTHLY_REFUND_DAYS)),
  }
}

export type SameFilmCopy = ReturnType<typeof sameFilmCopy>
export type SameFilmImpression = { actor: string; film: string; kind: CleanCopyKind; deadline: number | null; seen?: string[] }

