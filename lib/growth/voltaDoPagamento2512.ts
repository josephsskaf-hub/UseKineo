// The page a person sees after leaving payment for the longer version of their film. `title` says nothing was charged; `only` answers
// whoever wants this one film and no subscription (the account page cancels it, and the finished film stays in the Library).
import type { InterfaceLanguage } from '@/lib/ui/interfaceLanguage'

export interface VoltaCopy { title: string; only: string; download: string }
const COPY: Record<InterfaceLanguage, VoltaCopy> = {
  en: { title: 'Nothing was charged. Your story is saved.', only: 'Only want this one film? Take one month, then cancel in your account. You keep the film.', download: 'Download my free film' },
  pt: { title: 'Nada foi cobrado. Sua história está guardada.', only: 'Quer só este filme? Assine um mês e cancele na sua conta. O filme fica com você.', download: 'Baixar meu filme grátis' },
  es: { title: 'No se cobró nada. Tu historia está guardada.', only: '¿Solo quieres esta película? Toma un mes y cancela en tu cuenta. Te quedas con la película.', download: 'Descargar mi película gratis' },
  fr: { title: 'Rien n’a été débité. Votre histoire est enregistrée.', only: 'Vous ne voulez que ce film ? Prenez un mois, puis résiliez dans votre compte. Vous gardez le film.', download: 'Télécharger mon film gratuit' },
  de: { title: 'Es wurde nichts abgebucht. Deine Geschichte ist gespeichert.', only: 'Du willst nur diesen einen Film? Nimm einen Monat und kündige danach in deinem Konto. Den Film behältst du.', download: 'Meinen Gratisfilm herunterladen' },
  it: { title: 'Nessun addebito. La tua storia è salvata.', only: 'Vuoi solo questo film? Prendi un mese e poi disdici dal tuo account. Il film resta tuo.', download: 'Scarica il mio film gratuito' },
  nl: { title: 'Er is niets afgeschreven. Je verhaal is bewaard.', only: 'Wil je alleen deze film? Neem één maand en zeg daarna op in je account. De film houd je.', download: 'Mijn gratis film downloaden' },
  pl: { title: 'Nic nie zostało pobrane. Twoja historia jest zapisana.', only: 'Chcesz tylko ten jeden film? Weź jeden miesiąc i anuluj na swoim koncie. Film zostaje u Ciebie.', download: 'Pobierz mój darmowy film' },
  tr: { title: 'Hiçbir ücret alınmadı. Hikâyen kayıtlı.', only: 'Yalnızca bu filmi mi istiyorsun? Bir ay al, sonra hesabından iptal et. Film sende kalır.', download: 'Ücretsiz filmimi indir' },
  ru: { title: 'Ничего не списано. Ваша история сохранена.', only: 'Нужен только этот фильм? Оформите один месяц и отмените в аккаунте. Фильм останется у вас.', download: 'Скачать мой бесплатный фильм' },
  uk: { title: 'Нічого не списано. Вашу історію збережено.', only: 'Потрібен лише цей фільм? Оформіть один місяць і скасуйте в акаунті. Фільм залишиться у вас.', download: 'Завантажити мій безкоштовний фільм' },
  ar: { title: 'لم يُخصم أي مبلغ. قصتك محفوظة.', only: 'تريد هذا الفيلم فقط؟ اشترك لشهر واحد ثم ألغِ من حسابك. يبقى الفيلم لك.', download: 'تنزيل فيلمي المجاني' },
  ur: { title: 'کوئی رقم نہیں کٹی۔ آپ کی کہانی محفوظ ہے۔', only: 'صرف یہی فلم چاہیے؟ ایک مہینہ لیں، پھر اپنے اکاؤنٹ سے منسوخ کر دیں۔ فلم آپ کے پاس رہے گی۔', download: 'میری مفت فلم ڈاؤن لوڈ کریں' },
  hi: { title: 'कोई पैसा नहीं कटा। आपकी कहानी सुरक्षित है।', only: 'सिर्फ़ यही फ़िल्म चाहिए? एक महीना लें, फिर अपने खाते से रद्द कर दें। फ़िल्म आपके पास रहेगी।', download: 'मेरी मुफ़्त फ़िल्म डाउनलोड करें' },
  id: { title: 'Tidak ada yang ditagih. Ceritamu tersimpan.', only: 'Hanya mau film ini? Ambil satu bulan, lalu batalkan di akunmu. Filmnya tetap milikmu.', download: 'Unduh film gratisku' },
  vi: { title: 'Chưa có khoản nào bị trừ. Câu chuyện của bạn đã được lưu.', only: 'Chỉ muốn phim này? Đăng ký một tháng rồi hủy trong tài khoản. Bạn vẫn giữ bộ phim.', download: 'Tải phim miễn phí của tôi' },
}

export const voltaCopy = (language: InterfaceLanguage): VoltaCopy => COPY[language] ?? COPY.en
