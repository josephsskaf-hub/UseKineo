// VOLTA-DOS-PLANOS-2512 — quem abriu o pagamento de um plano e voltou sem pagar. Antes caía numa tela de outra época, com duas ofertas e uma pergunta, e sem a ideia
// que a pessoa queria filmar. Agora a volta tem a cara do site: a ideia guardada, o plano escolhido, o preço que a cobrança vai usar e um botão. A cobrança, o preço do
// primeiro mês e os dois cliques continuam os de app/checkout/cancelled. Módulo puro.
import { planSettlementAmountMinor, type SettlementCurrency } from '@/lib/settlementCurrency'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { affiliateDiscountEligible } from '@/lib/affiliateDiscount'
import { annualOfferCoversTier, type AnnualOfferKind } from '@/lib/billing/annualWelcomeOffer'
import { bf2026CoversTier } from '@/lib/billing/blackFriday2026'
import { monthlyFirstMonthCoversTier, monthlyFirstMonthMinor } from '@/lib/billing/monthlyFirstMonthOffer'
import { ANNUAL_WELCOME_PRICES, getAnnualPrice, getTierPrice, type CheckoutTier, type PriceRegion } from '@/lib/checkoutPricing'
import { CARD_ENTRY_DRAFT_TTL_MS } from '@/lib/growth/cardEntryResumeDraft'
import { lerProximoFilme2512, type ProximoFilme } from '@/lib/growth/segundoFilme2512'

export type ModoVoltaDosPlanos2512 = 'off' | 'public'
/** 'off' = a tela de antes, byte a byte. */
export const VOLTA_DOS_PLANOS_2512: ModoVoltaDosPlanos2512 = 'public'
export const VOLTA_DOS_PLANOS_EVENTO = 'plans_return_shown'
/** Nesta aba, a página de planos mostrou a ideia do próximo filme às (ms), a esta conta. É a prova de que o rascunho é o que a pessoa foi pagar, e não um texto antigo. */
export const MARCA_DO_PROXIMO_FILME = 'kineo_next_film_2512'
export const marcaDoProximoFilme2512 = (agora: number, dono: string) => `${agora}:${dono}`

/** Só a volta comum: plano mensal ou anual da casa, em dólar ou real, sem código, sem episódio, sem trial pago, sem outro caixa. Todo o resto fica na tela de antes. */
export function voltaSimples2512(q: URLSearchParams, a: { autopilot: boolean; episodio: boolean; planoSobMedida: boolean; primeiroMesAntigo: boolean }, modo: ModoVoltaDosPlanos2512 = VOLTA_DOS_PLANOS_2512): boolean {
  return modo === 'public' && ['starter', 'basic', 'pro'].includes(q.get('tier') ?? '') && !a.autopilot && !a.episodio && !a.planoSobMedida && !a.primeiroMesAntigo
    && ['usd', 'brl'].includes(q.get('settle') ?? 'usd') && (q.get('currency') ?? 'usd') === 'usd'
    && !['trial', 'promo', 'return', 'rail', 'pack', 'editor_attempt'].some((k) => q.has(k))
}

/** A ideia que a pessoa ia filmar: só com a marca da página de planos, desta hora, e com o rascunho da própria conta. */
export function ideiaDaVolta2512(marca: string | null, guardado: string | null, agora: number, dono: string | null): ProximoFilme | null {
  const [quando, deQuem] = [Number(marca?.split(':')[0]), marca?.split(':')[1]]
  if (!marca || !dono || deQuem !== dono || !Number.isFinite(quando) || quando > agora || agora - quando >= CARD_ENTRY_DRAFT_TTL_MS) return null
  return lerProximoFilme2512('?from=next_film', guardado, agora, dono)
}

/** `primeiroMes` = quanto sai do 1º mês, em % (0 = nada); `janeiro` = esse desconto é o de janeiro de 2027. */
export interface OfertasDaVolta2512 { primeiroMes: number; janeiro?: boolean; anual: AnnualOfferKind | null; parceiro: boolean; estado: 'lendo' | 'lido' | 'sem_resposta' }
export interface PrecoDaVolta2512 { hoje: number; depois: number | null; oferta: 'partner' | 'first_month' | 'annual_offer' | 'none' }
/** O que a cobrança pede hoje, na unidade mínima da moeda de cobrança, na mesma ordem dela: o parceiro (metade do 1º mês no Creator e no Studio) vence o desconto do 1º mês; o anual com
 *  oferta tem tabela própria e renova pelo mesmo valor. Guardião: scripts/test-volta-dos-planos-2512.mjs. */
export function precoDaVolta2512(a: { tier: CheckoutTier; anual: boolean; region: PriceRegion; moeda?: SettlementCurrency; ofertas: Pick<OfertasDaVolta2512, 'primeiroMes' | 'anual' | 'parceiro'> }): PrecoDaVolta2512 {
  if (a.anual) {
    const comOferta = a.ofertas.anual === 'black_friday_2026' ? bf2026CoversTier(a.tier) : a.ofertas.anual === 'welcome_3h' && annualOfferCoversTier(a.tier)
    const usd = comOferta ? ANNUAL_WELCOME_PRICES[a.tier].usd : getAnnualPrice(a.tier, 'usd', a.region)
    const hoje = planSettlementAmountMinor(a.tier, 'annual', a.moeda ?? 'usd', usd, comOferta ? 'welcome' : 'regular')
    return { hoje, depois: null, oferta: comOferta ? 'annual_offer' : 'none' }
  }
  const mes = planSettlementAmountMinor(a.tier, 'monthly', a.moeda ?? 'usd', getTierPrice(a.tier, 'usd', a.region))
  if (affiliateDiscountEligible({ tier: a.tier, isAnnual: false, affiliatePresent: a.ofertas.parceiro, discountApplied: false })) return { hoje: Math.round(mes / 2), depois: mes, oferta: 'partner' }
  if (a.ofertas.primeiroMes > 0 && monthlyFirstMonthCoversTier(a.tier)) return { hoje: monthlyFirstMonthMinor(mes, a.ofertas.primeiroMes), depois: mes, oferta: 'first_month' }
  return { hoje: mes, depois: null, oferta: 'none' }
}

export interface VoltaDosPlanosCopy {
  proximo: string; plano: string; gratis: string; gratisTexto: string; fazer: string; primeiro: string; mes: string; ano: string
  so: string; ir: string; abrindo: string; menor: string; todos: string; ajuda: string
}
const COPY: Partial<Record<MenuLanguage, VoltaDosPlanosCopy>> & { en: VoltaDosPlanosCopy } = {
  en: { proximo: 'Your next film is saved.', plano: 'Your plan is still here.', gratis: 'Your free film is still waiting.', gratisTexto: 'Make it first, no card needed. Your plan will be here after.', fazer: 'Make my free film',
    primeiro: 'for your first month, then {b} a month', mes: 'a month', ano: 'a year', so: 'Only want one film? Take one month and cancel in your account before it renews.', ir: 'Continue with {p}', abrindo: 'Opening secure checkout…', menor: '{p} instead', todos: 'See all plans', ajuda: 'Contact support' },
  es: { proximo: 'Tu próxima película está guardada.', plano: 'Tu plan sigue aquí.', gratis: 'Tu película gratis te espera.', gratisTexto: 'Hazla primero, sin tarjeta. Tu plan seguirá aquí después.', fazer: 'Hacer mi película gratis',
    primeiro: 'el primer mes, luego {b} al mes', mes: 'al mes', ano: 'al año', so: '¿Solo quieres una película? Toma un mes y cancela en tu cuenta antes de la renovación.', ir: 'Continuar con {p}', abrindo: 'Abriendo el pago seguro…', menor: 'Mejor {p}', todos: 'Ver todos los planes', ajuda: 'Contactar con soporte' },
  de: { proximo: 'Dein nächster Film ist gespeichert.', plano: 'Dein Tarif ist noch da.', gratis: 'Dein Gratisfilm wartet noch.', gratisTexto: 'Mach ihn zuerst, ohne Karte. Dein Tarif ist danach noch da.', fazer: 'Meinen Gratisfilm machen',
    primeiro: 'im ersten Monat, danach {b} pro Monat', mes: 'pro Monat', ano: 'pro Jahr', so: 'Nur einen Film? Nimm einen Monat und kündige in deinem Konto vor der Verlängerung.', ir: 'Weiter mit {p}', abrindo: 'Sichere Zahlung wird geöffnet…', menor: 'Lieber {p}', todos: 'Alle Tarife ansehen', ajuda: 'Support kontaktieren' },
  fr: { proximo: 'Votre prochain film est enregistré.', plano: 'Votre offre est toujours là.', gratis: 'Votre film gratuit vous attend.', gratisTexto: 'Faites-le d’abord, sans carte. Votre offre sera là ensuite.', fazer: 'Faire mon film gratuit',
    primeiro: 'le premier mois, puis {b} par mois', mes: 'par mois', ano: 'par an', so: 'Un seul film ? Prenez un mois et résiliez dans votre compte avant le renouvellement.', ir: 'Continuer avec {p}', abrindo: 'Ouverture du paiement sécurisé…', menor: 'Plutôt {p}', todos: 'Voir toutes les offres', ajuda: 'Contacter le support' },
  it: { proximo: 'Il tuo prossimo film è salvato.', plano: 'Il tuo piano è ancora qui.', gratis: 'Il tuo film gratuito ti aspetta.', gratisTexto: 'Fallo prima, senza carta. Il tuo piano sarà qui dopo.', fazer: 'Crea il mio film gratuito',
    primeiro: 'il primo mese, poi {b} al mese', mes: 'al mese', ano: 'all’anno', so: 'Vuoi un solo film? Prendi un mese e disdici dal tuo account prima del rinnovo.', ir: 'Continua con {p}', abrindo: 'Apertura del pagamento sicuro…', menor: 'Meglio {p}', todos: 'Vedi tutti i piani', ajuda: 'Contatta l’assistenza' },
  nl: { proximo: 'Je volgende film is bewaard.', plano: 'Je abonnement staat er nog.', gratis: 'Je gratis film wacht nog.', gratisTexto: 'Maak die eerst, zonder kaart. Je abonnement staat er daarna nog.', fazer: 'Mijn gratis film maken',
    primeiro: 'de eerste maand, daarna {b} per maand', mes: 'per maand', ano: 'per jaar', so: 'Wil je maar één film? Neem één maand en zeg op in je account vóór de verlenging.', ir: 'Verder met {p}', abrindo: 'Veilige betaling wordt geopend…', menor: 'Liever {p}', todos: 'Alle abonnementen bekijken', ajuda: 'Contact opnemen' },
  pl: { proximo: 'Twój następny film jest zapisany.', plano: 'Twój plan wciąż tu jest.', gratis: 'Twój darmowy film wciąż czeka.', gratisTexto: 'Zrób go najpierw, bez karty. Plan poczeka.', fazer: 'Zrób mój darmowy film',
    primeiro: 'za pierwszy miesiąc, potem {b} miesięcznie', mes: 'miesięcznie', ano: 'rocznie', so: 'Chcesz tylko jeden film? Weź jeden miesiąc i anuluj na swoim koncie przed odnowieniem.', ir: 'Dalej z planem {p}', abrindo: 'Otwieranie bezpiecznej płatności…', menor: 'Wolę {p}', todos: 'Zobacz wszystkie plany', ajuda: 'Napisz do pomocy' },
  ru: { proximo: 'Ваш следующий фильм сохранён.', plano: 'Ваш план на месте.', gratis: 'Ваш бесплатный фильм ждёт.', gratisTexto: 'Сначала сделайте его, карта не нужна. План будет ждать вас здесь.', fazer: 'Сделать бесплатный фильм',
    primeiro: 'за первый месяц, затем {b} в месяц', mes: 'в месяц', ano: 'в год', so: 'Нужен только один фильм? Оформите один месяц и отмените подписку в аккаунте до продления.', ir: 'Продолжить с {p}', abrindo: 'Открываем безопасную оплату…', menor: 'Лучше {p}', todos: 'Все планы', ajuda: 'Написать в поддержку' },
  he: { proximo: 'הסרט הבא שלכם שמור.', plano: 'התוכנית שלכם עדיין כאן.', gratis: 'הסרט החינמי שלכם עדיין מחכה.', gratisTexto: 'צרו אותו קודם, בלי כרטיס. התוכנית תחכה כאן אחר כך.', fazer: 'ליצור את הסרט החינמי שלי',
    primeiro: 'לחודש הראשון, ואז {b} לחודש', mes: 'לחודש', ano: 'לשנה', so: 'רוצים רק סרט אחד? קחו חודש אחד ובטלו בחשבון לפני החידוש.', ir: 'להמשיך עם {p}', abrindo: 'פותחים תשלום מאובטח…', menor: 'עדיף {p}', todos: 'לכל התוכניות', ajuda: 'פנייה לתמיכה' },
  uk: { proximo: 'Наступний фільм збережено.', plano: 'Ваш тариф досі тут.', gratis: 'Ваш безкоштовний фільм чекає.', gratisTexto: 'Спершу створіть його без картки. Потім можна повернутися до тарифу.', fazer: 'Створити безкоштовний фільм',
    primeiro: 'за перший місяць, далі {b} на місяць', mes: 'на місяць', ano: 'на рік', so: 'Потрібен лише один фільм? Оберіть місяць і скасуйте підписку в обліковому записі до поновлення.', ir: 'Продовжити з {p}', abrindo: 'Відкриваємо захищену оплату…', menor: 'Натомість {p}', todos: 'Усі тарифи', ajuda: 'Звернутися до підтримки' },
  tr: { proximo: 'Sonraki filminiz kaydedildi.', plano: 'Planınız hâlâ burada.', gratis: 'Ücretsiz filminiz sizi bekliyor.', gratisTexto: 'Önce kart kullanmadan filminizi yapın. Planınıza sonra dönebilirsiniz.', fazer: 'Ücretsiz filmimi yap',
    primeiro: 'ilk ay için, ardından ayda {b}', mes: 'aylık', ano: 'yıllık', so: 'Tek film mi istiyorsunuz? Bir ay seçin ve yenilenmeden önce hesabınızdan iptal edin.', ir: '{p} ile devam et', abrindo: 'Güvenli ödeme açılıyor…', menor: 'Onun yerine {p}', todos: 'Tüm planlar', ajuda: 'Desteğe ulaşın' },
  ar: { proximo: 'حفظنا فيلمك التالي.', plano: 'خطتك لا تزال هنا.', gratis: 'فيلمك المجاني بانتظارك.', gratisTexto: 'أنشئه أولًا من دون بطاقة. يمكنك العودة إلى الخطة لاحقًا.', fazer: 'إنشاء فيلمي المجاني',
    primeiro: 'للشهر الأول، ثم {b} شهريًا', mes: 'شهريًا', ano: 'سنويًا', so: 'تريد فيلمًا واحدًا فقط؟ اختر شهرًا واحدًا وألغِ الاشتراك من حسابك قبل التجديد.', ir: 'المتابعة مع {p}', abrindo: 'جارٍ فتح صفحة الدفع الآمن…', menor: 'اختر {p} بدلًا من ذلك', todos: 'عرض كل الخطط', ajuda: 'التواصل مع الدعم' },
  ur: { proximo: 'آپ کی اگلی فلم محفوظ ہے۔', plano: 'آپ کا پلان ابھی موجود ہے۔', gratis: 'آپ کی مفت فلم منتظر ہے۔', gratisTexto: 'پہلے کارڈ کے بغیر فلم بنائیں۔ بعد میں پلان پر واپس آئیں۔', fazer: 'میری مفت فلم بنائیں',
    primeiro: 'پہلے ماہ کے لیے، پھر ہر ماہ {b}', mes: 'ماہانہ', ano: 'سالانہ', so: 'صرف ایک فلم چاہیے؟ ایک ماہ چنیں اور تجدید سے پہلے اپنے اکاؤنٹ سے منسوخ کریں۔', ir: '{p} کے ساتھ جاری رکھیں', abrindo: 'محفوظ ادائیگی کا صفحہ کھل رہا ہے…', menor: 'اس کے بجائے {p}', todos: 'تمام پلان دیکھیں', ajuda: 'سپورٹ سے رابطہ کریں' },
  hi: { proximo: 'आपकी अगली फ़िल्म सहेज ली गई है।', plano: 'आपका प्लान अब भी यहाँ है।', gratis: 'आपकी मुफ़्त फ़िल्म आपका इंतज़ार कर रही है।', gratisTexto: 'पहले बिना कार्ड के फ़िल्म बनाएं। बाद में प्लान पर लौट सकते हैं।', fazer: 'मेरी मुफ़्त फ़िल्म बनाएं',
    primeiro: 'पहले महीने के लिए, उसके बाद {b} प्रति माह', mes: 'प्रति माह', ano: 'प्रति वर्ष', so: 'सिर्फ़ एक फ़िल्म चाहिए? एक महीना चुनें और नवीनीकरण से पहले अपने खाते से रद्द करें।', ir: '{p} के साथ आगे बढ़ें', abrindo: 'सुरक्षित भुगतान पेज खुल रहा है…', menor: 'इसके बदले {p}', todos: 'सभी प्लान देखें', ajuda: 'सहायता से संपर्क करें' },
  id: { proximo: 'Film berikutnya sudah disimpan.', plano: 'Paket Anda masih di sini.', gratis: 'Film gratis Anda masih menunggu.', gratisTexto: 'Buat dulu tanpa kartu. Anda bisa kembali ke paket nanti.', fazer: 'Buat film gratis saya',
    primeiro: 'untuk bulan pertama, lalu {b} per bulan', mes: 'per bulan', ano: 'per tahun', so: 'Hanya ingin satu film? Pilih satu bulan dan batalkan melalui akun sebelum diperpanjang.', ir: 'Lanjutkan dengan {p}', abrindo: 'Membuka pembayaran aman…', menor: 'Pilih {p} saja', todos: 'Lihat semua paket', ajuda: 'Hubungi dukungan' },
  vi: { proximo: 'Đã lưu phim tiếp theo của bạn.', plano: 'Gói của bạn vẫn ở đây.', gratis: 'Phim miễn phí của bạn vẫn đang chờ.', gratisTexto: 'Hãy tạo phim trước, không cần thẻ. Bạn có thể quay lại chọn gói sau.', fazer: 'Tạo phim miễn phí của tôi',
    primeiro: 'cho tháng đầu, sau đó {b} mỗi tháng', mes: 'mỗi tháng', ano: 'mỗi năm', so: 'Chỉ muốn một phim? Hãy chọn một tháng và hủy trong tài khoản trước khi gia hạn.', ir: 'Tiếp tục với {p}', abrindo: 'Đang mở trang thanh toán an toàn…', menor: 'Chọn {p} thay thế', todos: 'Xem tất cả các gói', ajuda: 'Liên hệ hỗ trợ' },
  pt: { proximo: 'Seu próximo filme está guardado.', plano: 'Seu plano continua aqui.', gratis: 'Seu filme grátis ainda espera.', gratisTexto: 'Faça primeiro, sem cartão. O plano continua aqui depois.', fazer: 'Fazer meu filme grátis',
    primeiro: 'no primeiro mês, depois {b} por mês', mes: 'por mês', ano: 'por ano', so: 'Quer só um filme? Assine um mês e cancele na sua conta antes da renovação.', ir: 'Continuar com {p}', abrindo: 'Abrindo o pagamento seguro…', menor: 'Prefiro o {p}', todos: 'Ver todos os planos', ajuda: 'Falar com o suporte' },
}
export const voltaDosPlanosCopy = (lingua: MenuLanguage): VoltaDosPlanosCopy => COPY[lingua] ?? COPY.en
