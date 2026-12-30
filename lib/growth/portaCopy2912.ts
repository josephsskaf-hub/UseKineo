import { MONTHLY_REFUND_DAYS } from '@/lib/checkoutPricing'
import { FILM_COMPLETE_TARGET_SECONDS } from './filmComplete'
import { FILME_PADRAO_15S_SEGUNDOS_0212 } from '@/lib/credits/engineCost'

const days = MONTHLY_REFUND_DAYS
const full = FILM_COMPLETE_TARGET_SECONDS
const extra = FILME_PADRAO_15S_SEGUNDOS_0212

const retryScenes: Record<string, string> = {
  'en': 'Try loading the scenes again',
  'es': 'Volver a cargar las escenas',
  'pt': 'Tentar carregar as cenas novamente',
  'hi': 'दृश्यों को फिर से लोड करने की कोशिश करें',
  'fr': 'Réessayer de charger les scènes',
  'de': 'Szenen erneut laden',
  'it': 'Prova a ricaricare le scene',
  'nl': 'Scènes opnieuw laden',
  'pl': 'Spróbuj ponownie wczytać sceny',
  'tr': 'Sahneleri tekrar yüklemeyi dene',
  'ru': 'Загрузить сцены ещё раз',
  'uk': 'Спробувати завантажити сцени ще раз',
  'ar': 'إعادة محاولة تحميل المشاهد',
  'ur': 'مناظر دوبارہ لوڈ کرنے کی کوشش کریں',
  'id': 'Coba muat adegan lagi',
  'vi': 'Thử tải lại các cảnh',
  'he': 'ניסיון נוסף לטעון את הסצנות'
}

const copy = {
  en: {
    done: 'done', film: `Full film · ${full} s · No watermark`, extra: `Plus one more ${extra} s Standard film this month.`,
    today: '{price} today', then: 'then {price}/month', pay: 'Film the rest',
    keep: 'Cancel anytime. You keep your films.',
    refund: `Full refund if you email us within ${days} days of your first monthly payment.`,
    checking: 'Checking your price…', failed: 'We couldn’t confirm your price.',
  },
  es: {
    done: 'listos', film: `Película completa · ${full} s · Sin marca de agua`, extra: `Y otra película Standard de ${extra} s este mes.`,
    today: '{price} hoy', then: 'después {price}/mes', pay: 'Filmar el resto',
    keep: 'Cancela cuando quieras. Tus películas siguen siendo tuyas.',
    refund: `Reembolso completo si nos escribes por correo en los ${days} días siguientes a tu primer pago mensual.`,
    checking: 'Consultando el precio…', failed: 'No pudimos confirmar el precio.',
  },
  de: {
    done: 'fertig', film: `Ganzer Film · ${full} s · Ohne Wasserzeichen`, extra: `Dazu diesen Monat ein weiterer Standard-Film mit ${extra} s.`,
    today: 'Heute {price}', then: 'danach {price}/Monat', pay: 'Rest verfilmen',
    keep: 'Jederzeit kündbar. Deine Filme bleiben dir erhalten.',
    refund: `Volle Erstattung bei einer E-Mail an uns innerhalb von ${days} Tagen nach der ersten Monatszahlung.`,
    checking: 'Preis wird geprüft…', failed: 'Der Preis konnte nicht bestätigt werden.',
  },
  fr: {
    done: 'terminées', film: `Film complet · ${full} s · Sans filigrane`, extra: `Et un autre film Standard de ${extra} s ce mois-ci.`,
    today: '{price} aujourd’hui', then: 'puis {price}/mois', pay: 'Filmer la suite',
    keep: 'Résiliation à tout moment. Vous gardez vos films.',
    refund: `Remboursement intégral sur demande par e-mail dans les ${days} jours suivant votre premier paiement mensuel.`,
    checking: 'Vérification du prix…', failed: 'Impossible de confirmer le prix.',
  },
  it: {
    done: 'pronti', film: `Film completo · ${full} s · Senza filigrana`, extra: `In più, un altro film Standard di ${extra} s questo mese.`,
    today: '{price} oggi', then: 'poi {price}/mese', pay: 'Gira il resto',
    keep: 'Disdici quando vuoi. I film restano tuoi.',
    refund: `Rimborso completo se ci scrivi via e-mail entro ${days} giorni dal primo pagamento mensile.`,
    checking: 'Verifica del prezzo…', failed: 'Impossibile confermare il prezzo.',
  },
  ru: {
    done: 'готово', film: `Весь фильм · ${full} с · Без водяного знака`, extra: `И ещё один фильм Standard на ${extra} с в этом месяце.`,
    today: 'Сегодня {price}', then: 'затем {price}/мес.', pay: 'Доснять фильм',
    keep: 'Отмена в любое время. Фильмы останутся у вас.',
    refund: `Полный возврат, если написать нам по электронной почте в течение ${days} дней после первой ежемесячной оплаты.`,
    checking: 'Проверяем цену…', failed: 'Не удалось подтвердить цену.',
  },
  he: {
    done: 'מוכן', film: `הסרט המלא · ${full} שניות · ללא סימן מים`, extra: `החודש אפשר ליצור גם סרט Standard נוסף של ${extra} שניות.`,
    today: 'היום {price}', then: 'ואחר כך {price} לחודש', pay: 'לצלם את ההמשך',
    keep: 'אפשר לבטל בכל עת. הסרטים נשארים אצלך.',
    refund: `החזר מלא בפנייה אלינו במייל תוך ${days} ימים מהתשלום החודשי הראשון.`,
    checking: 'בדיקת המחיר…', failed: 'לא ניתן לאמת את המחיר.',
  },
  nl: {
    done: 'klaar', film: `Volledige film · ${full} s · Zonder watermerk`, extra: `Plus deze maand nog een Standard-film van ${extra} s.`,
    today: 'Vandaag {price}', then: 'daarna {price}/maand', pay: 'Film de rest',
    keep: 'Altijd opzegbaar. Je houdt je films.',
    refund: `Volledige terugbetaling als je ons binnen ${days} dagen na je eerste maandbetaling mailt.`,
    checking: 'Prijs controleren…', failed: 'We konden de prijs niet bevestigen.',
  },
  pl: {
    done: 'gotowe', film: `Cały film · ${full} s · Bez znaku wodnego`, extra: `W tym miesiącu także drugi film Standard o długości ${extra} s.`,
    today: 'Dziś {price}', then: 'potem {price}/mies.', pay: 'Nakręć resztę',
    keep: 'Możesz zrezygnować w każdej chwili. Filmy zostają u Ciebie.',
    refund: `Pełny zwrot po wysłaniu do nas e-maila w ciągu ${days} dni od pierwszej płatności miesięcznej.`,
    checking: 'Sprawdzanie ceny…', failed: 'Nie udało się potwierdzić ceny.',
  },
}

export function portaCopy(language: string) {
  const labels = Object.hasOwn(copy, language) ? copy[language as keyof typeof copy] : copy.en
  return { ...labels, retryScenes: retryScenes[language] ?? retryScenes.en }
}
