import { starterTerms } from '@/lib/billing/planTerms'
import { formatCheckoutMoney, getTierPrice, INDIVIDUAL_PLAN_NAMES, MONTHLY_REFUND_DAYS, type PriceRegion } from '@/lib/checkoutPricing'
import { creditosDoPlano, type RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { MONTHLY_FIRST_MONTH_MARKER, monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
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
    holiday: 'Holiday offer', january: 'January offer', first: '{price} first payment', ends: 'Ends in', terms: '',
    guarantee: 'For a redo of your first film, reply to your receipt. For a full refund, email us within {days} days of your first monthly payment.',
    plans: 'See all plans', pending: 'Opening checkout…', retry: 'Check again', error: 'We couldn’t check the clean copy for this film.',
  },
  de: {
    checkout: 'Weiter zur sicheren Zahlung', back: 'Zurück', resumed: 'Zahlung abgebrochen. Dein kostenloser Film ist weiterhin verfügbar.',
    premiere: 'Premiere', watch: 'Ansehen', close: 'Schließen', download: 'Herunterladen', share: 'Teilen', copied: 'Link kopiert', ready: 'Fertig', films: 'Meine Filme', another: 'Neuer Film',
    expired: 'Das Begrüßungsangebot ist abgelaufen. Unten steht der Monatspreis.',
    title: 'Dein Film ohne Wasserzeichen', detail: 'Wir exportieren dieselben Szenen erneut. Erzählung, Musik und Timing können sich ändern.',
    buy: '{plan} wählen', monthly: '{price} pro Monat', credits: '{credits} Credits/Monat', cancel: 'Jederzeit kündbar',
    holiday: 'Festtagsangebot', january: 'Januar-Angebot', first: 'Erste Zahlung {price}', ends: 'Endet in', terms: '{percent} % Rabatt im ersten Monat, danach {price} pro Monat.',
    guarantee: 'Für eine neue Fassung deines ersten Films antworte auf den Beleg. Für die volle Erstattung schreib uns innerhalb von {days} Tagen nach der ersten Monatszahlung eine E-Mail.',
    plans: 'Alle Tarife ansehen', pending: 'Zahlung wird geöffnet…', retry: 'Erneut prüfen', error: 'Die Verfügbarkeit der Kopie konnte nicht geprüft werden.',
  },
  fr: {
    checkout: 'Continuer vers le paiement sécurisé', back: 'Retour', resumed: 'Paiement interrompu. Votre film gratuit reste disponible.',
    premiere: 'Première', watch: 'Voir', close: 'Fermer', download: 'Télécharger', share: 'Partager', copied: 'Lien copié', ready: 'Prêt', films: 'Mes films', another: 'Créer un autre film',
    expired: 'Le tarif de bienvenue a expiré. Le tarif mensuel figure ci-dessous.',
    title: 'Votre film sans filigrane', detail: 'Nous réexportons les mêmes scènes. La narration, la musique et le rythme peuvent changer.',
    buy: 'Choisir {plan}', monthly: '{price}/mois', credits: '{credits} crédits/mois', cancel: 'Résiliable à tout moment',
    holiday: 'Offre des fêtes', january: 'Offre de janvier', first: 'Premier paiement de {price}', ends: 'Se termine dans', terms: '−{percent} % le premier mois, puis {price}/mois.',
    guarantee: 'Pour refaire votre premier film, répondez au reçu. Pour un remboursement intégral, écrivez-nous dans les {days} jours suivant le premier paiement mensuel.',
    plans: 'Voir tous les forfaits', pending: 'Ouverture du paiement…', retry: 'Vérifier à nouveau', error: 'Impossible de vérifier la copie sans filigrane de ce film.',
  },
  es: {
    checkout: 'Continuar al pago seguro', back: 'Volver', resumed: 'Se cerró el pago. Tu película gratuita sigue disponible.',
    premiere: 'Estreno', watch: 'Ver', close: 'Cerrar', download: 'Descargar', share: 'Compartir', copied: 'Enlace copiado', ready: 'Listo', films: 'Mis películas', another: 'Crear otra película',
    expired: 'La oferta de bienvenida ha terminado. Abajo verás el precio mensual.',
    title: 'Tu película sin marca de agua', detail: 'Volvemos a exportar las mismas escenas. Pueden cambiar la narración, la música y el ritmo.',
    buy: 'Elegir {plan}', monthly: '{price}/mes', credits: '{credits} créditos/mes', cancel: 'Cancela cuando quieras',
    holiday: 'Oferta de fiestas', january: 'Oferta de enero', first: 'Primer pago de {price}', ends: 'Termina en', terms: '{percent} % de descuento el primer mes, después {price}/mes.',
    guarantee: 'Para rehacer tu primera película, responde al recibo. Para un reembolso total, escríbenos por correo en los {days} días siguientes al primer pago mensual.',
    plans: 'Ver todos los planes', pending: 'Abriendo el pago…', retry: 'Volver a comprobar', error: 'No se pudo comprobar la copia sin marca de esta película.',
  },
  it: {
    checkout: 'Vai al pagamento sicuro', back: 'Indietro', resumed: 'Pagamento chiuso. Il tuo film gratuito è ancora disponibile.',
    premiere: 'Anteprima', watch: 'Guarda', close: 'Chiudi', download: 'Scarica', share: 'Condividi', copied: 'Link copiato', ready: 'Pronto', films: 'I miei film', another: 'Crea un altro film',
    expired: 'Il prezzo di benvenuto è terminato. Il prezzo mensile è indicato sotto.',
    title: 'Il tuo film senza filigrana', detail: 'Esportiamo di nuovo le stesse scene. Voce, musica e ritmo possono cambiare.',
    buy: 'Scegli {plan}', monthly: '{price}/mese', credits: '{credits} crediti/mese', cancel: 'Annulla quando vuoi',
    holiday: 'Offerta delle feste', january: 'Offerta di gennaio', first: 'Primo pagamento {price}', ends: 'Termina tra', terms: '{percent}% di sconto il primo mese, poi {price}/mese.',
    guarantee: 'Per rifare il tuo primo film, rispondi alla ricevuta. Per il rimborso completo, scrivici un’e-mail entro {days} giorni dal primo pagamento mensile.',
    plans: 'Vedi tutti i piani', pending: 'Apertura del pagamento…', retry: 'Controlla di nuovo', error: 'Non siamo riusciti a verificare la copia senza filigrana di questo film.',
  },
  ru: {
    checkout: 'Перейти к безопасной оплате', back: 'Назад', resumed: 'Оплата закрыта. Ваш бесплатный фильм по-прежнему доступен.',
    premiere: 'Премьера', watch: 'Смотреть', close: 'Закрыть', download: 'Скачать', share: 'Поделиться', copied: 'Ссылка скопирована', ready: 'Готово', films: 'Мои фильмы', another: 'Создать ещё фильм',
    expired: 'Приветственная цена закончилась. Цена за месяц указана ниже.',
    title: 'Этот фильм без водяного знака', detail: 'Мы заново соберём те же сцены. Озвучка, музыка и ритм могут измениться.',
    buy: 'Выбрать {plan}', monthly: '{price}/мес.', credits: 'Кредиты в месяц: {credits}', cancel: 'Отмена в любой момент',
    holiday: 'Праздничное предложение', january: 'Январское предложение', first: 'Первый платёж {price}', ends: 'Заканчивается через', terms: 'Скидка {percent}% на первый месяц, затем {price}/мес.',
    guarantee: 'Чтобы переделать первый фильм, ответьте на письмо с чеком. Для полного возврата денег напишите нам на почту в течение {days} дней после первого ежемесячного платежа.',
    plans: 'Смотреть все планы', pending: 'Открываем оплату…', retry: 'Проверить снова', error: 'Не удалось проверить копию этого фильма без водяного знака.',
  },
  he: {
    checkout: 'המשך לתשלום מאובטח', back: 'חזרה', resumed: 'התשלום נסגר. הסרט החינמי שלכם עדיין זמין.',
    premiere: 'הקרנת בכורה', watch: 'צפייה', close: 'סגירה', download: 'הורדה', share: 'שיתוף', copied: 'הקישור הועתק', ready: 'מוכן', films: 'הסרטים שלי', another: 'ליצור עוד סרט',
    expired: 'מחיר ההיכרות הסתיים. המחיר החודשי מופיע למטה.',
    title: 'הסרט הזה, בלי סימן מים', detail: 'נייצא מחדש את אותן סצנות. הקריינות, המוזיקה והתזמון עשויים להשתנות.',
    buy: 'לבחור {plan}', monthly: '{price} לחודש', credits: '{credits} קרדיטים בחודש', cancel: 'אפשר לבטל בכל עת',
    holiday: 'מבצע חגים', january: 'מבצע ינואר', first: 'תשלום ראשון {price}', ends: 'נגמר בעוד', terms: '{percent}% הנחה בחודש הראשון, ואז {price} לחודש.',
    guarantee: 'כדי ליצור מחדש את הסרט הראשון, השיבו לקבלה. להחזר כספי מלא, שלחו לנו מייל תוך {days} ימים מהתשלום החודשי הראשון.',
    plans: 'לכל התוכניות', pending: 'פותח את התשלום…', retry: 'לבדוק שוב', error: 'לא הצלחנו לבדוק את העותק הנקי של הסרט הזה.',
  },
  nl: {
    checkout: 'Door naar veilig betalen', back: 'Terug', resumed: 'Betaling gesloten. Je gratis film is nog beschikbaar.',
    premiere: 'Première', watch: 'Bekijken', close: 'Sluiten', download: 'Downloaden', share: 'Delen', copied: 'Link gekopieerd', ready: 'Klaar', films: 'Mijn films', another: 'Nog een film maken',
    expired: 'De welkomstprijs is afgelopen. De maandprijs staat hieronder.',
    title: 'Deze film zonder watermerk', detail: 'We exporteren dezelfde scènes opnieuw. Vertelstem, muziek en timing kunnen veranderen.',
    buy: 'Kies {plan}', monthly: '{price}/maand', credits: '{credits} credits/maand', cancel: 'Altijd opzegbaar',
    holiday: 'Feestdagenaanbieding', january: 'Januari-aanbieding', first: 'Eerste betaling {price}', ends: 'Eindigt over', terms: '{percent}% korting in de eerste maand, daarna {price}/maand.',
    guarantee: 'Wil je je eerste film opnieuw laten maken, beantwoord dan je bon. Voor een volledige terugbetaling mail je ons binnen {days} dagen na je eerste maandbetaling.',
    plans: 'Alle plannen bekijken', pending: 'Betaling wordt geopend…', retry: 'Opnieuw controleren', error: 'We konden de kopie zonder watermerk van deze film niet controleren.',
  },
  pl: {
    checkout: 'Przejdź do bezpiecznej płatności', back: 'Wstecz', resumed: 'Płatność zamknięta. Twój darmowy film jest nadal dostępny.',
    premiere: 'Premiera', watch: 'Oglądaj', close: 'Zamknij', download: 'Pobierz', share: 'Udostępnij', copied: 'Link skopiowany', ready: 'Gotowe', films: 'Moje filmy', another: 'Zrób kolejny film',
    expired: 'Cena powitalna się skończyła. Cena miesięczna jest poniżej.',
    title: 'Ten film bez znaku wodnego', detail: 'Wyeksportujemy te same sceny ponownie. Narracja, muzyka i tempo mogą się zmienić.',
    buy: 'Wybierz {plan}', monthly: '{price}/mies.', credits: 'Kredyty na miesiąc: {credits}', cancel: 'Anuluj w dowolnej chwili',
    holiday: 'Świąteczna oferta', january: 'Oferta styczniowa', first: 'Pierwsza płatność {price}', ends: 'Kończy się za', terms: '{percent}% zniżki w pierwszym miesiącu, potem {price}/mies.',
    guarantee: 'Aby poprawić pierwszy film, odpowiedz na wiadomość z potwierdzeniem płatności. Po pełny zwrot pieniędzy napisz do nas e-mail w ciągu {days} dni od pierwszej miesięcznej płatności.',
    plans: 'Zobacz wszystkie plany', pending: 'Otwieramy płatność…', retry: 'Sprawdź ponownie', error: 'Nie udało się sprawdzić kopii tego filmu bez znaku wodnego.',
  },
  pt: {
    checkout: 'Ir para o pagamento seguro', back: 'Voltar', resumed: 'Você saiu do pagamento. Seu filme grátis continua disponível.',
    premiere: 'Estreia', watch: 'Assistir', close: 'Fechar', download: 'Baixar', share: 'Compartilhar', copied: 'Link copiado', ready: 'Pronto', films: 'Meus filmes', another: 'Criar outro filme',
    expired: 'O desconto de boas-vindas terminou. Confira o valor mensal abaixo.',
    title: 'Seu filme sem marca d’água', detail: 'Vamos exportar as mesmas cenas de novo. Narração, música e ritmo podem mudar.',
    buy: 'Assinar {plan}', monthly: '{price}/mês', credits: '{credits} créditos/mês', cancel: 'Cancele quando quiser',
    holiday: 'Oferta de fim de ano', january: 'Oferta de janeiro', first: 'Primeiro pagamento de {price}', ends: 'Termina em', terms: '{percent}% de desconto no primeiro mês, depois {price}/mês.',
    guarantee: 'Para refazer o primeiro filme, responda ao recibo. Para receber o reembolso integral, envie um e-mail em até {days} dias após o primeiro pagamento mensal.',
    plans: 'Ver todos os planos', pending: 'Abrindo pagamento…', retry: 'Verificar de novo', error: 'Não conseguimos verificar a cópia sem marca deste filme.',
  },
}

/** Languages with their own wording. The others fall back to English inside sameFilmCopy. */
export const sameFilmSpeaks = (language: string) => Object.hasOwn(copy, language)

/** `first` = o desconto do 1º mês que o servidor respondeu para esta conta (useSameFilmQuote). Sem ele não há linha de oferta, mesmo com tempo sobrando: o preço cheio é o que sobra. */
export function sameFilmCopy(language: string, region: PriceRegion, currency: SettlementCurrency | null, msLeft = 0, regra: RegraDoCredito = 'filme', first: { percentOff: number; january: boolean; holiday?: boolean } = { percentOff: 0, january: false }, filmCost?: number) {
  const t = Object.hasOwn(copy, language) ? copy[language as keyof typeof copy] : copy.en
  let terms: ReturnType<typeof starterTerms> | undefined
  let priceLine: string | null = null
  let welcome: { terms: string; ends: string; clock: string; holiday?: string } | undefined
  if (currency) {
    const full = planSettlementAmountMinor('starter', 'monthly', currency, getTierPrice('starter', 'usd', region))
    const money = (minor: number) => currency === 'brl' ? formatSettlementMoney('brl', minor) : formatCheckoutMoney('usd', minor)
    priceLine = t.monthly.replace('{price}', money(full))
    if (msLeft > 0 && first.percentOff > 0) {
      priceLine = t.first.replace('{price}', money(monthlyFirstMonthMinor(full, first.percentOff)))
      if (t === copy.en) {
        terms = starterTerms(money(monthlyFirstMonthMinor(full, first.percentOff)), money(full), creditosDoPlano('starter', regra), filmCost)
        priceLine = terms.heading + ' · ' + terms.amount
      }
      welcome = {
        terms: t === copy.en ? first.percentOff + '% off your first month.' : t.terms.replace('{percent}', String(first.percentOff)).replace('{price}', money(full)),
        ends: t.ends, clock: annualOfferClock(Math.ceil(msLeft / 1000) * 1000),
        ...(first.january ? { holiday: t.january } : first.holiday ? { holiday: t.holiday } : {}), // o nome da oferta com data, pela hora do servidor
      }
    }
  }
  const benefits = terms?.includes ?? t.credits.replace('{credits}', String(creditosDoPlano('starter', regra)))
  const plan = INDIVIDUAL_PLAN_NAMES.starter
  return {
    ...t, plan, terms, button: t.buy.replace('{plan}', plan), priceLine,
    features: [benefits, t.cancel].join(' · '),
    sub: [priceLine, benefits, t.cancel].filter(Boolean).join(' · '),
    welcome,
    guarantee: t.guarantee.replace('{days}', String(MONTHLY_REFUND_DAYS)),
  }
}

export type SameFilmCopy = ReturnType<typeof sameFilmCopy>
export type SameFilmImpression = { actor: string; film: string; kind: CleanCopyKind; deadline: number | null; seen?: string[] }

