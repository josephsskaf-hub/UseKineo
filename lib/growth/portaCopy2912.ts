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
    reference: '{price}/month', final: 'Stripe shows the final price before you pay.',
  },
  es: {
    done: 'listos', film: `Película completa · ${full} s · Sin marca de agua`, extra: `Y otra película Standard de ${extra} s este mes.`,
    today: '{price} hoy', then: 'después {price}/mes', pay: 'Filmar el resto',
    keep: 'Cancela cuando quieras. Tus películas siguen siendo tuyas.',
    refund: `Reembolso completo si nos escribes por correo en los ${days} días siguientes a tu primer pago mensual.`,
    reference: '{price}/mes', final: 'Stripe muestra el precio final antes de pagar.',
  },
  de: {
    done: 'fertig', film: `Ganzer Film · ${full} s · Ohne Wasserzeichen`, extra: `Dazu diesen Monat ein weiterer Standard-Film mit ${extra} s.`,
    today: 'Heute {price}', then: 'danach {price}/Monat', pay: 'Rest verfilmen',
    keep: 'Jederzeit kündbar. Deine Filme bleiben dir erhalten.',
    refund: `Volle Erstattung bei einer E-Mail an uns innerhalb von ${days} Tagen nach der ersten Monatszahlung.`,
    reference: '{price}/Monat', final: 'Stripe zeigt den Endpreis vor der Zahlung.',
  },
  fr: {
    done: 'terminées', film: `Film complet · ${full} s · Sans filigrane`, extra: `Et un autre film Standard de ${extra} s ce mois-ci.`,
    today: '{price} aujourd’hui', then: 'puis {price}/mois', pay: 'Filmer la suite',
    keep: 'Résiliation à tout moment. Vous gardez vos films.',
    refund: `Remboursement intégral sur demande par e-mail dans les ${days} jours suivant votre premier paiement mensuel.`,
    reference: '{price}/mois', final: 'Stripe affiche le prix final avant le paiement.',
  },
  it: {
    done: 'pronti', film: `Film completo · ${full} s · Senza filigrana`, extra: `In più, un altro film Standard di ${extra} s questo mese.`,
    today: '{price} oggi', then: 'poi {price}/mese', pay: 'Gira il resto',
    keep: 'Disdici quando vuoi. I film restano tuoi.',
    refund: `Rimborso completo se ci scrivi via e-mail entro ${days} giorni dal primo pagamento mensile.`,
    reference: '{price}/mese', final: 'Stripe mostra il prezzo finale prima del pagamento.',
  },
  ru: {
    done: 'готово', film: `Весь фильм · ${full} с · Без водяного знака`, extra: `И ещё один фильм Standard на ${extra} с в этом месяце.`,
    today: 'Сегодня {price}', then: 'затем {price}/мес.', pay: 'Доснять фильм',
    keep: 'Отмена в любое время. Фильмы останутся у вас.',
    refund: `Полный возврат, если написать нам по электронной почте в течение ${days} дней после первой ежемесячной оплаты.`,
    reference: '{price}/мес.', final: 'Stripe покажет итоговую сумму до оплаты.',
  },
  he: {
    done: 'מוכן', film: `הסרט המלא · ${full} שניות · ללא סימן מים`, extra: `החודש אפשר ליצור גם סרט Standard נוסף של ${extra} שניות.`,
    today: 'היום {price}', then: 'ואחר כך {price} לחודש', pay: 'לצלם את ההמשך',
    keep: 'אפשר לבטל בכל עת. הסרטים נשארים אצלך.',
    refund: `החזר מלא בפנייה אלינו במייל תוך ${days} ימים מהתשלום החודשי הראשון.`,
    reference: '{price} לחודש', final: 'המחיר הסופי יוצג ב־Stripe לפני התשלום.',
  },
  nl: {
    done: 'klaar', film: `Volledige film · ${full} s · Zonder watermerk`, extra: `Plus deze maand nog een Standard-film van ${extra} s.`,
    today: 'Vandaag {price}', then: 'daarna {price}/maand', pay: 'Film de rest',
    keep: 'Altijd opzegbaar. Je houdt je films.',
    refund: `Volledige terugbetaling als je ons binnen ${days} dagen na je eerste maandbetaling mailt.`,
    reference: '{price}/maand', final: 'Stripe toont de definitieve prijs voordat je betaalt.',
  },
  pl: {
    done: 'gotowe', film: `Cały film · ${full} s · Bez znaku wodnego`, extra: `W tym miesiącu także drugi film Standard o długości ${extra} s.`,
    today: 'Dziś {price}', then: 'potem {price}/mies.', pay: 'Nakręć resztę',
    keep: 'Możesz zrezygnować w każdej chwili. Filmy zostają u Ciebie.',
    refund: `Pełny zwrot po wysłaniu do nas e-maila w ciągu ${days} dni od pierwszej płatności miesięcznej.`,
    reference: '{price}/mies.', final: 'Stripe pokaże ostateczną cenę przed płatnością.',
  },
  pt: {
    done: 'prontos', film: `Filme completo · ${full} s · Sem marca d’água`, extra: `Mais um filme Standard de ${extra} s neste mês.`,
    today: '{price} hoje', then: 'depois {price}/mês', pay: 'Filmar o restante',
    keep: 'Cancele quando quiser. Seus filmes continuam com você.',
    refund: `Reembolso integral se você enviar um e-mail em até ${days} dias após o primeiro pagamento mensal.`,
    reference: '{price}/mês', final: 'A Stripe mostra o valor final antes do pagamento.',
  },
  ar: {
    done: 'جاهز', film: `الفيلم الكامل · ${full} ثانية · بلا علامة مائية`, extra: `وفيلم Standard آخر مدته ${extra} ثانية هذا الشهر.`,
    today: '{price} اليوم', then: 'ثم {price} شهريًا', pay: 'صوّر بقية الفيلم',
    keep: 'يمكنك الإلغاء في أي وقت والاحتفاظ بأفلامك.',
    refund: `نردّ المبلغ كاملًا إذا راسلتنا بالبريد الإلكتروني خلال ${days} أيام من أول دفعة شهرية.`,
    reference: '{price} شهريًا', final: 'يعرض Stripe السعر النهائي قبل الدفع.',
    close: 'إغلاق', plans: 'عرض جميع الخطط', pending: 'جارٍ فتح صفحة الدفع…',
  },
  ur: {
    done: 'تیار', film: `مکمل فلم · ${full} سیکنڈ · بغیر واٹر مارک`, extra: `اس ماہ ${extra} سیکنڈ کی ایک اور Standard فلم بھی۔`,
    today: 'آج {price}', then: 'پھر {price} ماہانہ', pay: 'باقی فلم بنائیں',
    keep: 'کسی بھی وقت منسوخ کریں۔ آپ کی فلمیں آپ کے پاس رہیں گی۔',
    refund: `پہلی ماہانہ ادائیگی کے ${days} دن کے اندر ہمیں ای میل کریں تو پوری رقم واپس ملے گی۔`,
    reference: '{price} ماہانہ', final: 'ادائیگی سے پہلے Stripe حتمی قیمت دکھائے گا۔',
    close: 'بند کریں', plans: 'تمام پلان دیکھیں', pending: 'ادائیگی کا صفحہ کھل رہا ہے…',
  },
  hi: {
    done: 'तैयार', film: `पूरी फ़िल्म · ${full} सेकंड · बिना वॉटरमार्क`, extra: `साथ ही इस महीने ${extra} सेकंड की एक और Standard फ़िल्म।`,
    today: 'आज {price}', then: 'फिर {price}/माह', pay: 'बाकी फ़िल्म बनाएँ',
    keep: 'कभी भी रद्द करें। आपकी फ़िल्में आपके पास रहेंगी।',
    refund: `पहले मासिक भुगतान के ${days} दिनों के भीतर हमें ईमेल करने पर पूरी राशि वापस मिलेगी।`,
    reference: '{price}/माह', final: 'भुगतान से पहले Stripe पर अंतिम कीमत दिखेगी।',
    close: 'बंद करें', plans: 'सभी प्लान देखें', pending: 'भुगतान पेज खुल रहा है…',
  },
  tr: {
    done: 'hazır', film: `Tam film · ${full} sn · Filigransız`, extra: `Bu ay ayrıca ${extra} saniyelik bir Standard film daha.`,
    today: 'Bugün {price}', then: 'sonra {price}/ay', pay: 'Kalanını çek',
    keep: 'İstediğin zaman iptal et. Filmlerin sende kalır.',
    refund: `İlk aylık ödemenden sonraki ${days} gün içinde bize e-posta gönderirsen ücretin tamamını iade ederiz.`,
    reference: '{price}/ay', final: 'Stripe ödemeden önce son fiyatı gösterir.',
    close: 'Kapat', plans: 'Tüm planları gör', pending: 'Ödeme sayfası açılıyor…',
  },
  uk: {
    done: 'готово', film: `Повний фільм · ${full} с · Без водяного знака`, extra: `А також ще один фільм Standard на ${extra} с цього місяця.`,
    today: 'Сьогодні {price}', then: 'далі {price}/міс.', pay: 'Дозняти фільм',
    keep: 'Скасовуйте будь-коли. Фільми залишаться у вас.',
    refund: `Ми повернемо всю суму, якщо ви напишете нам електронного листа протягом ${days} днів після першої щомісячної оплати.`,
    reference: '{price}/міс.', final: 'Stripe покаже остаточну суму до оплати.',
    close: 'Закрити', plans: 'Усі плани', pending: 'Відкриваємо сторінку оплати…',
  },
  id: {
    done: 'selesai', film: `Film lengkap · ${full} dtk · Tanpa tanda air`, extra: `Ditambah satu film Standard berdurasi ${extra} detik lagi bulan ini.`,
    today: '{price} hari ini', then: 'lalu {price}/bulan', pay: 'Buat sisa film',
    keep: 'Batalkan kapan saja. Film Anda tetap milik Anda.',
    refund: `Pengembalian dana penuh jika Anda mengirim email kepada kami dalam ${days} hari sejak pembayaran bulanan pertama.`,
    reference: '{price}/bulan', final: 'Stripe menampilkan harga akhir sebelum Anda membayar.',
    close: 'Tutup', plans: 'Lihat semua paket', pending: 'Membuka halaman pembayaran…',
  },
  vi: {
    done: 'đã xong', film: `Phim đầy đủ · ${full} giây · Không hình mờ`, extra: `Thêm một phim Standard dài ${extra} giây trong tháng này.`,
    today: 'Hôm nay {price}', then: 'sau đó {price}/tháng', pay: 'Làm phần còn lại',
    keep: 'Hủy bất kỳ lúc nào. Bạn vẫn giữ các phim của mình.',
    refund: `Hoàn tiền toàn bộ nếu bạn gửi email cho chúng tôi trong vòng ${days} ngày kể từ lần thanh toán hằng tháng đầu tiên.`,
    reference: '{price}/tháng', final: 'Stripe hiển thị giá cuối cùng trước khi bạn thanh toán.',
    close: 'Đóng', plans: 'Xem tất cả gói', pending: 'Đang mở trang thanh toán…',
  },
}

export function portaCopy(language: string) {
  const labels = Object.hasOwn(copy, language) ? copy[language as keyof typeof copy] : copy.en
  return { ...labels, retryScenes: retryScenes[language] ?? retryScenes.en }
}
