import { formatCheckoutMoney } from '@/lib/checkoutPricing'
import { formatSettlementMoney, type SettlementCurrency } from '@/lib/settlementCurrency'
import { parseInterfaceLanguage } from '@/lib/ui/interfaceLanguage'
import { FILM_COMPLETE_CAMPAIGN, FILM_COMPLETE_UUID, filmCompletePaidTier } from './filmComplete'
import { filmCompleteCheckoutHref } from './filmCompleteHref'

export const portaLanguage = (value: unknown) => value === 'he' ? 'he' : parseInterfaceLanguage(value)

// The card, the plans page and Checkout speak the same language. The URL carries only
// a reference. Never send the film name, a script, a thumbnail or a quoted price in it.
export function portaCheckoutHref(videoId: string, language: string, plans = false) {
  return `${filmCompleteCheckoutHref(videoId, 'film_ready')}&door=2912&ui_lang=${portaLanguage(language)}${plans ? '&plans=1' : ''}`
}

export function portaPlansHref(intentId: string) {
  return `/pricing?billing=monthly&door=2912&film_complete=${encodeURIComponent(intentId)}`
}

// Only these two monthly Stripe subscriptions can start a complete film. A switch to
// annual billing or another plan keeps the normal pricing flow, without a film promise.
export function portaPlanCheckout(intentId: string | undefined, tier: string, billing: string, language: string) {
  if (!intentId || !FILM_COMPLETE_UUID.test(intentId) || billing !== 'monthly' || !filmCompletePaidTier(tier)) return null
  const query = new URLSearchParams({
    tier, billing, intent_campaign: FILM_COMPLETE_CAMPAIGN, film_complete: intentId,
    door: '2912', ui_lang: portaLanguage(language),
  })
  return `/api/stripe/checkout?${query}`
}

export function portaMoney(currency: SettlementCurrency, minor: number) {
  return currency === 'brl' ? formatSettlementMoney('brl', minor) : formatCheckoutMoney('usd', minor).replace(/^\$/, 'US$ ')
}

const labels = {
  en: ['Your film', 'Your full film starts right after payment.', 'This payment won’t start your full film.'],
  es: ['Tu película', 'Tu película completa empieza a crearse en cuanto pagas.', 'Este pago no inicia la creación de tu película completa.'],
  de: ['Dein Film', 'Direkt nach der Zahlung beginnt die Erstellung deines ganzen Films.', 'Diese Zahlung startet die Erstellung deines ganzen Films nicht.'],
  fr: ['Votre film', 'La création de votre film complet commence dès le paiement.', 'Ce paiement ne lance pas la création de votre film complet.'],
  it: ['Il tuo film', 'La creazione del film completo inizia subito dopo il pagamento.', 'Questo pagamento non avvia la creazione del film completo.'],
  ru: ['Ваш фильм', 'Сразу после оплаты начнётся создание полной версии фильма.', 'Этот платёж не запустит создание полной версии фильма.'],
  he: ['הסרט שלך', 'יצירת הסרט המלא תתחיל מיד לאחר התשלום.', 'התשלום הזה לא יתחיל את יצירת הסרט המלא.'],
  nl: ['Je film', 'We maken je volledige film meteen na betaling.', 'Met deze betaling starten we je volledige film niet.'],
  pl: ['Twój film', 'Zaraz po płatności zaczniemy tworzyć Twój pełny film.', 'Ta płatność nie rozpocznie tworzenia pełnego filmu.'],
  pt: ['Seu filme', 'Vamos criar seu filme completo assim que você pagar.', 'Este pagamento não inicia a criação do seu filme completo.'],
  hi: ['आपकी फ़िल्म', 'भुगतान के तुरंत बाद आपकी पूरी फ़िल्म बननी शुरू हो जाएगी।', 'इस भुगतान से आपकी पूरी फ़िल्म बननी शुरू नहीं होगी।'],
  tr: ['Filminiz', 'Ödemeden hemen sonra filminizin tamamını oluşturmaya başlarız.', 'Bu ödeme, filminizin tamamının oluşturulmasını başlatmaz.'],
  uk: ['Ваш фільм', 'Одразу після оплати почнеться створення повної версії фільму.', 'Цей платіж не запускає створення повної версії фільму.'],
  ar: ['فيلمك', 'سنبدأ إنشاء فيلمك الكامل فور الدفع.', 'لن يبدأ إنشاء فيلمك الكامل بهذا الدفع.'],
  ur: ['آپ کی فلم', 'ادائیگی کے فوراً بعد آپ کی مکمل فلم بننا شروع ہو جائے گی۔', 'اس ادائیگی سے آپ کی مکمل فلم بننا شروع نہیں ہوگی۔'],
  id: ['Film Anda', 'Kami langsung mulai membuat film lengkap Anda setelah pembayaran.', 'Pembayaran ini tidak memulai pembuatan film lengkap Anda.'],
  vi: ['Phim của bạn', 'Chúng tôi sẽ bắt đầu tạo phim đầy đủ ngay sau khi bạn thanh toán.', 'Khoản thanh toán này không bắt đầu quá trình tạo phim đầy đủ của bạn.'],
}
const label = (language: string) => labels[portaLanguage(language) as keyof typeof labels] ?? labels.en
export const portaPlanNotice = (language: string, automatic = true) => label(language)[automatic ? 1 : 2]

/** Same single-line label even without a thumbnail. Only videos.title is accepted.
 * Do not substitute a prompt or a topic when a film has no title. */
export function portaFilmTitle(title: unknown, language: string) {
  const text = typeof title === 'string' ? title.split(/[\r\n]/, 1)[0]
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim() : ''
  if (!text || /https?:\/\/|www\./i.test(text)) return label(language)[0]
  const chars = Array.from(text)
  return chars.length <= 80 ? text : chars.slice(0, 79).join('').trimEnd() + '…'
}
