import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

const copy: Record<MenuLanguage, [string, string, string, string]> = {
  en: ['Your script needs more time', 'Your balance covers 15 seconds. To fit, Kineo will rewrite your script and leave some words out.', 'Make the 15-second version', 'See plans for the full script'],
  es: ['Tu guion necesita más tiempo', 'Tu saldo cubre 15 segundos. Para que quepa, Kineo reescribirá tu guion y omitirá algunas palabras.', 'Crear la versión de 15 segundos', 'Ver planes para el guion completo'],
  pt: ['Seu roteiro precisa de mais tempo', 'Seu saldo cobre 15 segundos. Para caber, a Kineo vai reescrever seu roteiro e deixar algumas palavras de fora.', 'Fazer a versão de 15 segundos', 'Ver planos para filmar o roteiro inteiro'],
  hi: ['आपकी स्क्रिप्ट को और समय चाहिए', 'आपके बैलेंस से 15 सेकंड की फ़िल्म बन सकती है। इसमें समाने के लिए Kineo आपकी स्क्रिप्ट दोबारा लिखेगा और कुछ शब्द हटा देगा।', '15 सेकंड का संस्करण बनाएँ', 'पूरी स्क्रिप्ट के लिए प्लान देखें'],
  fr: ['Votre script demande plus de temps', 'Votre solde couvre 15 secondes. Pour tenir dans ce délai, Kineo réécrira votre script en retirant certains mots.', 'Créer la version de 15 secondes', 'Voir les offres pour le script complet'],
  de: ['Dein Skript braucht mehr Zeit', 'Dein Guthaben reicht für 15 Sekunden. Damit dein Skript hineinpasst, schreibt Kineo es um und lässt einige Wörter weg.', '15-Sekunden-Version erstellen', 'Tarife für das ganze Skript ansehen'],
  it: ['Il tuo copione richiede più tempo', 'Il tuo saldo copre 15 secondi. Per farlo rientrare, Kineo riscriverà il copione e ometterà alcune parole.', 'Crea la versione di 15 secondi', 'Vedi i piani per il copione completo'],
  nl: ['Je script heeft meer tijd nodig', 'Je saldo is genoeg voor 15 seconden. Om het passend te maken, herschrijft Kineo je script en laat het woorden weg.', 'Maak de versie van 15 seconden', 'Bekijk abonnementen voor het hele script'],
  pl: ['Twój scenariusz wymaga więcej czasu', 'Twoje saldo wystarczy na 15 sekund. Aby zmieścić się w tym czasie, Kineo przeredaguje tekst i pominie część słów.', 'Utwórz wersję 15-sekundową', 'Zobacz plany na cały scenariusz'],
  tr: ['Metnin için daha fazla süre gerekiyor', 'Bakiyen 15 saniyeye yetiyor. Kineo bu süreye sığdırmak için metnini yeniden yazıp bazı kelimeleri çıkaracak.', '15 saniyelik sürümü oluştur', 'Metnin tamamı için planları gör'],
  ru: ['Сценарию нужно больше времени', 'Баланса хватит на 15 секунд. Чтобы уложиться в это время, Kineo перепишет сценарий и уберёт часть слов.', 'Создать версию на 15 секунд', 'Тарифы для полного сценария'],
  uk: ['Сценарію потрібно більше часу', 'Балансу вистачить на 15 секунд. Щоб укластися в цей час, Kineo перепише сценарій і прибере частину слів.', 'Створити версію на 15 секунд', 'Тарифи для повного сценарію'],
  ar: ['يحتاج نصك إلى وقت أطول', 'يكفي رصيدك لمدة 15 ثانية. لتناسب هذه المدة، ستعيد Kineo صياغة نصك وتحذف بعض الكلمات.', 'إنشاء نسخة مدتها 15 ثانية', 'عرض الخطط لتصوير النص كاملًا'],
  ur: ['آپ کے اسکرپٹ کو مزید وقت درکار ہے', 'آپ کا بیلنس 15 سیکنڈ کے لیے کافی ہے۔ اس وقت میں سمانے کے لیے Kineo آپ کا اسکرپٹ دوبارہ لکھے گا اور کچھ الفاظ نکال دے گا۔', '15 سیکنڈ کا ورژن بنائیں', 'مکمل اسکرپٹ کے لیے پلان دیکھیں'],
  id: ['Naskah Anda perlu lebih banyak waktu', 'Saldo Anda cukup untuk 15 detik. Agar muat, Kineo akan menulis ulang naskah dan menghilangkan beberapa kata.', 'Buat versi 15 detik', 'Lihat paket untuk naskah lengkap'],
  vi: ['Kịch bản của bạn cần thêm thời gian', 'Số dư của bạn đủ cho 15 giây. Để vừa thời lượng này, Kineo sẽ viết lại kịch bản và lược bỏ một số từ.', 'Tạo phiên bản 15 giây', 'Xem các gói cho toàn bộ kịch bản'],
  he: ['התסריט שלך דורש יותר זמן', 'היתרה שלך מספיקה ל־15 שניות. כדי להתאים לאורך הזה, Kineo תשכתב את התסריט ותשמיט חלק מהמילים.', 'יצירת גרסה של 15 שניות', 'הצגת תוכניות לתסריט המלא'],
}

export function ShortScriptChoice({ onChoose }: { onChoose: (short: boolean) => void }) {
  const [title, detail, short, full] = copy[useInterfaceLanguage('avisos')]
  return <section aria-labelledby="short-script-title" className="ff-short-choice">
    <h1 className="ff-titulo" id="short-script-title">{title}</h1>
    <p className="ff-sub">{detail}</p>
    <div>
      <button type="button" onClick={() => onChoose(true)}>{short}</button>
      <button type="button" onClick={() => onChoose(false)}>{full}</button>
    </div>
  </section>
}