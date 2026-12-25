// The page a person sees after leaving payment for the longer version of their film. `title` says nothing was charged; `only` answers
// whoever wants this one film and no subscription: download the file, cancel on the account page before it renews. No promise about storage.
import type { InterfaceLanguage } from '@/lib/ui/interfaceLanguage'

export interface VoltaCopy { title: string; only: string; download: string }
const COPY: Record<InterfaceLanguage, VoltaCopy> = {
  en: { title: 'Nothing was charged. Your story is saved.', only: 'Only want this one film? Take one month, download it, and cancel in your account before it renews.', download: 'Download my free film' },
  pt: { title: 'Nada foi cobrado. Sua história está guardada.', only: 'Quer só este filme? Assine um mês, baixe o filme e cancele na sua conta antes da renovação.', download: 'Baixar meu filme grátis' },
  es: { title: 'No se cobró nada. Tu historia está guardada.', only: '¿Solo quieres esta película? Toma un mes, descárgala y cancela en tu cuenta antes de la renovación.', download: 'Descargar mi película gratis' },
  fr: { title: 'Rien n’a été débité. Votre histoire est enregistrée.', only: 'Vous ne voulez que ce film ? Prenez un mois, téléchargez-le et résiliez dans votre compte avant le renouvellement.', download: 'Télécharger mon film gratuit' },
  de: { title: 'Es wurde nichts abgebucht. Deine Geschichte ist gespeichert.', only: 'Du willst nur diesen einen Film? Nimm einen Monat, lade ihn herunter und kündige in deinem Konto vor der Verlängerung.', download: 'Meinen Gratisfilm herunterladen' },
  it: { title: 'Nessun addebito. La tua storia è salvata.', only: 'Vuoi solo questo film? Prendi un mese, scaricalo e disdici dal tuo account prima del rinnovo.', download: 'Scarica il mio film gratuito' },
  nl: { title: 'Er is niets afgeschreven. Je verhaal is bewaard.', only: 'Wil je alleen deze film? Neem één maand, download hem en zeg op in je account vóór de verlenging.', download: 'Mijn gratis film downloaden' },
  pl: { title: 'Nic nie zostało pobrane. Twoja historia jest zapisana.', only: 'Chcesz tylko ten jeden film? Weź jeden miesiąc, pobierz go i anuluj na swoim koncie przed odnowieniem.', download: 'Pobierz mój darmowy film' },
  tr: { title: 'Hiçbir ücret alınmadı. Hikâyen kayıtlı.', only: 'Yalnızca bu filmi mi istiyorsun? Bir ay al, filmi indir ve yenilenmeden önce hesabından iptal et.', download: 'Ücretsiz filmimi indir' },
  ru: { title: 'Ничего не списано. Ваша история сохранена.', only: 'Нужен только этот фильм? Оформите один месяц, скачайте фильм и отмените подписку в аккаунте до продления.', download: 'Скачать мой бесплатный фильм' },
  uk: { title: 'Нічого не списано. Вашу історію збережено.', only: 'Потрібен лише цей фільм? Оформіть один місяць, завантажте фільм і скасуйте підписку в акаунті до поновлення.', download: 'Завантажити мій безкоштовний фільм' },
  ar: { title: 'لم يُخصم أي مبلغ. قصتك محفوظة.', only: 'تريد هذا الفيلم فقط؟ اشترك لشهر واحد، ونزّل الفيلم، ثم ألغِ من حسابك قبل التجديد.', download: 'تنزيل فيلمي المجاني' },
  ur: { title: 'کوئی رقم نہیں کٹی۔ آپ کی کہانی محفوظ ہے۔', only: 'صرف یہی فلم چاہیے؟ ایک مہینہ لیں، فلم ڈاؤن لوڈ کریں اور تجدید سے پہلے اپنے اکاؤنٹ سے منسوخ کر دیں۔', download: 'میری مفت فلم ڈاؤن لوڈ کریں' },
  hi: { title: 'कोई पैसा नहीं कटा। आपकी कहानी सुरक्षित है।', only: 'सिर्फ़ यही फ़िल्म चाहिए? एक महीना लें, फ़िल्म डाउनलोड करें और नवीनीकरण से पहले अपने खाते से रद्द कर दें।', download: 'मेरी मुफ़्त फ़िल्म डाउनलोड करें' },
  id: { title: 'Tidak ada yang ditagih. Ceritamu tersimpan.', only: 'Hanya mau film ini? Ambil satu bulan, unduh filmnya, lalu batalkan di akunmu sebelum diperpanjang.', download: 'Unduh film gratisku' },
  vi: { title: 'Chưa có khoản nào bị trừ. Câu chuyện của bạn đã được lưu.', only: 'Chỉ muốn phim này? Đăng ký một tháng, tải phim về rồi hủy trong tài khoản trước khi gia hạn.', download: 'Tải phim miễn phí của tôi' },
}

export const voltaCopy = (language: InterfaceLanguage): VoltaCopy => COPY[language] ?? COPY.en
