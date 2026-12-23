export const CHECKOUT_FALLBACK_COPY_VERSION = 'checkout_fallback_truth_v2' as const

// Only the server can confirm a payment page or an existing subscription.
// Timeout alone says nothing about a bank charge or a completed purchase.
const recovery = {
  en: {
    verify: 'Check your plan in your account before paying again.',
    ready: 'Your checkout is ready', review: 'Review the details before paying.', first: 'first charge',
    continue: 'Continue to payment', retry: 'Checkout took too long to open', again: 'Try secure checkout again',
    unknown: 'We couldn’t confirm a payment page. Check your connection and try again.',
    active: 'Your plan is already active. Manage it in your account.', dismiss: 'Dismiss',
  },
  es: {
    verify: 'Consulta tu plan en tu cuenta antes de volver a pagar.',
    ready: 'Tu página de pago está lista', review: 'Revisa los datos antes de pagar.', first: 'primer cobro',
    continue: 'Continuar al pago', retry: 'El pago tardó demasiado en abrirse', again: 'Reintentar el pago seguro',
    unknown: 'No pudimos confirmar la página de pago. Revisa tu conexión y vuelve a intentarlo.',
    active: 'Tu plan ya está activo. Puedes gestionarlo en tu cuenta.', dismiss: 'Cerrar',
  },
  fr: {
    verify: 'Vérifiez votre offre dans votre compte avant de payer à nouveau.',
    ready: 'Votre page de paiement est prête', review: 'Vérifiez les détails avant de payer.', first: 'premier prélèvement',
    continue: 'Accéder au paiement', retry: 'La page de paiement tarde à s’ouvrir', again: 'Réessayer le paiement sécurisé',
    unknown: 'La page de paiement n’a pas pu être confirmée. Vérifiez votre connexion et réessayez.',
    active: 'Votre abonnement est déjà actif. Gérez-le dans votre compte.', dismiss: 'Fermer',
  },
  de: {
    verify: 'Prüfe deinen Tarif im Konto, bevor du erneut bezahlst.',
    ready: 'Die Zahlungsseite ist bereit', review: 'Prüfe vor dem Bezahlen die Angaben.', first: 'erste Zahlung',
    continue: 'Weiter zur Zahlung', retry: 'Das Öffnen der Zahlungsseite dauert zu lange', again: 'Zahlungsseite erneut öffnen',
    unknown: 'Wir konnten die Zahlungsseite nicht bestätigen. Prüfe deine Verbindung und versuche es erneut.',
    active: 'Dein Abo ist bereits aktiv. Du kannst es in deinem Konto verwalten.', dismiss: 'Schließen',
  },
  it: {
    verify: 'Controlla il piano nel tuo account prima di pagare di nuovo.',
    ready: 'La pagina di pagamento è pronta', review: 'Controlla i dettagli prima di pagare.', first: 'primo addebito',
    continue: 'Vai al pagamento', retry: 'La pagina di pagamento tarda ad aprirsi', again: 'Riprova ad aprire il pagamento',
    unknown: 'Non abbiamo potuto confermare la pagina di pagamento. Controlla la connessione e riprova.',
    active: 'Il tuo piano è già attivo. Puoi gestirlo dal tuo account.', dismiss: 'Chiudi',
  },
  ru: {
    verify: 'Проверьте план в своём аккаунте, прежде чем платить снова.',
    ready: 'Страница оплаты готова', review: 'Проверьте данные перед оплатой.', first: 'первый платёж',
    continue: 'Перейти к оплате', retry: 'Страница оплаты открывается слишком долго', again: 'Открыть безопасную оплату снова',
    unknown: 'Не удалось подтвердить страницу оплаты. Проверьте соединение и попробуйте снова.',
    active: 'Ваш план уже активен. Управлять им можно в аккаунте.', dismiss: 'Закрыть',
  },
  he: {
    verify: 'בדקו את התוכנית בחשבון שלכם לפני תשלום נוסף.',
    ready: 'דף התשלום מוכן', review: 'בדקו את הפרטים לפני התשלום.', first: 'חיוב ראשון',
    continue: 'המשך לתשלום', retry: 'דף התשלום נפתח לאט מדי', again: 'לנסות שוב תשלום מאובטח',
    unknown: 'לא הצלחנו לאשר את דף התשלום. בדקו את החיבור ונסו שוב.',
    active: 'התוכנית שלכם כבר פעילה. אפשר לנהל אותה בחשבון.', dismiss: 'סגירה',
  },
  nl: {
    verify: 'Controleer je plan in je account voordat je opnieuw betaalt.',
    ready: 'De betaalpagina is klaar', review: 'Controleer de gegevens voor je betaalt.', first: 'eerste betaling',
    continue: 'Door naar betaling', retry: 'De betaalpagina opent te langzaam', again: 'Veilig betalen opnieuw proberen',
    unknown: 'We konden de betaalpagina niet bevestigen. Controleer je verbinding en probeer het opnieuw.',
    active: 'Je plan is al actief. Beheer het in je account.', dismiss: 'Sluiten',
  },
  pl: {
    verify: 'Sprawdź swój plan na koncie, zanim zapłacisz ponownie.',
    ready: 'Strona płatności jest gotowa', review: 'Sprawdź dane przed zapłatą.', first: 'pierwsza płatność',
    continue: 'Przejdź do płatności', retry: 'Strona płatności otwiera się zbyt długo', again: 'Spróbuj ponownie otworzyć płatność',
    unknown: 'Nie udało się potwierdzić strony płatności. Sprawdź połączenie i spróbuj ponownie.',
    active: 'Twój plan jest już aktywny. Możesz nim zarządzać na koncie.', dismiss: 'Zamknij',
  },
  pt: {
    verify: 'Confira seu plano na sua conta antes de pagar de novo.',
    ready: 'Sua página de pagamento está pronta', review: 'Confira os dados antes de pagar.', first: 'primeira cobrança',
    continue: 'Continuar para o pagamento', retry: 'A página de pagamento demorou para abrir', again: 'Tentar abrir o pagamento de novo',
    unknown: 'Não conseguimos confirmar a página de pagamento. Confira a conexão e tente novamente.',
    active: 'Seu plano já está ativo. Você pode gerenciá-lo na sua conta.', dismiss: 'Fechar',
  },
}

export function checkoutRecoveryText(language = 'en') {
  return Object.prototype.hasOwnProperty.call(recovery, language) ? recovery[language as keyof typeof recovery] : recovery.en
}

export type CheckoutFallbackCopyKind =
  | 'stripe_direct'
  | 'resume_endpoint'
  | 'idempotent_retry'

export type CheckoutFallbackCopy = {
  title: string
  detail: string
  actionLabel: string
  actionAriaLabel: string
  regionAriaLabel: string
  dismiss: string
  confirmedCheckout: boolean
}

export function checkoutFallbackCopy({
  kind,
  planLabel,
  priceLabel,
  language,
}: {
  kind: CheckoutFallbackCopyKind
  planLabel?: string | null
  priceLabel?: string | null
  language?: string
}): CheckoutFallbackCopy {
  const words = checkoutRecoveryText(language)
  const confirmed = kind === 'stripe_direct' || kind === 'resume_endpoint'
  const plan = confirmed && planLabel && priceLabel ? `${planLabel} · ${words.first} ${priceLabel}. ` : ''
  const action = confirmed ? words.continue : words.again
  return {
    title: confirmed ? words.ready : words.retry,
    detail: confirmed ? plan + words.review : words.unknown,
    actionLabel: action + (language === 'he' ? ' ←' : ' →'),
    actionAriaLabel: action,
    regionAriaLabel: confirmed ? words.ready : words.retry,
    dismiss: words.dismiss,
    confirmedCheckout: confirmed,
  }
}
