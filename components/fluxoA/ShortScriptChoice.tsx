import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

const copy: Record<MenuLanguage, [string, string, string, string, string, string]> = {
  en: ['Your script needs more time', 'Keep the full script or choose 15 seconds. For the shorter version, Kineo will rewrite your script and leave some words out.', 'Make the 15-second version', 'See plans for the full script', 'Edit idea', 'Make it {max} s · {n} credits'],
  es: ['Tu guion necesita más tiempo', 'Conserva el guion completo o elige 15 segundos. Para la versión corta, Kineo reescribirá tu guion y omitirá algunas palabras.', 'Crear la versión de 15 segundos', 'Ver planes para el guion completo', 'Editar idea', 'Hacerla de {max} s · {n} créditos'],
  pt: ['Seu roteiro precisa de mais tempo', 'Mantenha o roteiro inteiro ou escolha 15 segundos. Na versão curta, a Kineo vai reescrever o roteiro e deixar algumas palavras de fora.', 'Fazer a versão de 15 segundos', 'Ver planos para filmar o roteiro inteiro', 'Editar ideia', 'Fazer com {max} s · {n} créditos'],
  hi: ['आपकी स्क्रिप्ट को और समय चाहिए', 'पूरी स्क्रिप्ट रखें या 15 सेकंड चुनें। छोटे संस्करण के लिए Kineo आपकी स्क्रिप्ट दोबारा लिखेगा और कुछ शब्द हटा देगा।', '15 सेकंड का संस्करण बनाएँ', 'पूरी स्क्रिप्ट के लिए प्लान देखें', 'विचार बदलें', '{max} सेकंड का बनाएँ · {n} क्रेडिट'],
  fr: ['Votre script demande plus de temps', 'Gardez le script complet ou choisissez 15 secondes. Pour la version courte, Kineo réécrira le script en retirant certains mots.', 'Créer la version de 15 secondes', 'Voir les offres pour le script complet', 'Modifier l’idée', 'Passer à {max} s · {n} crédits'],
  de: ['Dein Skript braucht mehr Zeit', 'Behalte das ganze Skript oder wähle 15 Sekunden. Für die Kurzversion schreibt Kineo dein Skript um und lässt einige Wörter weg.', '15-Sekunden-Version erstellen', 'Tarife für das ganze Skript ansehen', 'Idee ändern', 'Auf {max} s verlängern · {n} Credits'],
  it: ['Il tuo copione richiede più tempo', 'Mantieni il copione completo o scegli 15 secondi. Per la versione breve, Kineo riscriverà il copione omettendo alcune parole.', 'Crea la versione di 15 secondi', 'Vedi i piani per il copione completo', 'Modifica idea', 'Portalo a {max} s · {n} crediti'],
  nl: ['Je script heeft meer tijd nodig', 'Behoud het hele script of kies 15 seconden. Voor de korte versie herschrijft Kineo je script en laat het enkele woorden weg.', 'Maak de versie van 15 seconden', 'Bekijk abonnementen voor het hele script', 'Idee aanpassen', 'Maak er {max} s van · {n} credits'],
  pl: ['Twój scenariusz wymaga więcej czasu', 'Zachowaj cały scenariusz lub wybierz 15 sekund. W krótkiej wersji Kineo przeredaguje tekst i pominie część słów.', 'Utwórz wersję 15-sekundową', 'Zobacz plany na cały scenariusz', 'Zmień pomysł', 'Zmień na {max} s · kredyty: {n}'],
  tr: ['Metnin için daha fazla süre gerekiyor', 'Metnin tamamını koru veya 15 saniyeyi seç. Kısa sürüm için Kineo metnini yeniden yazıp bazı kelimeleri çıkaracak.', '15 saniyelik sürümü oluştur', 'Metnin tamamı için planları gör', 'Fikri düzenle', '{max} saniye yap · {n} kredi'],
  ru: ['Сценарию нужно больше времени', 'Сохраните весь сценарий или выберите 15 секунд. Для короткой версии Kineo перепишет сценарий и опустит часть слов.', 'Создать версию на 15 секунд', 'Тарифы для полного сценария', 'Изменить идею', 'Сделать {max} с · кредиты: {n}'],
  uk: ['Сценарію потрібно більше часу', 'Збережіть увесь сценарій або виберіть 15 секунд. Для короткої версії Kineo перепише сценарій і пропустить частину слів.', 'Створити версію на 15 секунд', 'Тарифи для повного сценарію', 'Редагувати ідею', 'Зробити на {max} с · кредитів: {n}'],
  ar: ['يحتاج نصك إلى وقت أطول', 'احتفظ بالنص كاملًا أو اختر 15 ثانية. للنسخة القصيرة، ستعيد Kineo صياغة النص وتحذف بعض الكلمات.', 'إنشاء نسخة مدتها 15 ثانية', 'عرض الخطط لتصوير النص كاملًا', 'تعديل الفكرة', 'اجعل المدة {max} ثانية · {n} رصيد'],
  ur: ['آپ کے اسکرپٹ کو مزید وقت درکار ہے', 'مکمل اسکرپٹ رکھیں یا 15 سیکنڈ منتخب کریں۔ مختصر ورژن کے لیے Kineo آپ کا اسکرپٹ دوبارہ لکھے گا اور کچھ الفاظ نکال دے گا۔', '15 سیکنڈ کا ورژن بنائیں', 'مکمل اسکرپٹ کے لیے پلان دیکھیں', 'خیال میں ترمیم کریں', '{max} سیکنڈ کا بنائیں · {n} کریڈٹس'],
  id: ['Naskah Anda perlu lebih banyak waktu', 'Pertahankan seluruh naskah atau pilih 15 detik. Untuk versi singkat, Kineo akan menulis ulang naskah dan menghilangkan beberapa kata.', 'Buat versi 15 detik', 'Lihat paket untuk naskah lengkap', 'Edit ide', 'Buat versi {max} dtk · {n} kredit'],
  vi: ['Kịch bản của bạn cần thêm thời gian', 'Giữ nguyên kịch bản hoặc chọn 15 giây. Với bản ngắn, Kineo sẽ viết lại kịch bản và lược bỏ một số từ.', 'Tạo phiên bản 15 giây', 'Xem các gói cho toàn bộ kịch bản', 'Chỉnh sửa ý tưởng', 'Tạo bản {max} giây · {n} tín dụng'],
  he: ['התסריט שלך דורש יותר זמן', 'אפשר לשמור את התסריט המלא או לבחור ב־15 שניות. לגרסה הקצרה Kineo תשכתב את התסריט ותשמיט חלק מהמילים.', 'יצירת גרסה של 15 שניות', 'הצגת תוכניות לתסריט המלא', 'עריכת הרעיון', 'להאריך ל-{max} שניות · {n} קרדיטים'],
}

export function ShortScriptChoice({ onChoose, longer }: {
  onChoose: (choice: 'short' | 'full' | 'edit') => void
  longer: { segundos: number; creditos: number } | null
}) {
  const [title, detail, short, full, edit, extend] = copy[useInterfaceLanguage('avisos')]
  return <section aria-labelledby="short-script-title" className="ff-short-choice">
    <h1 className="ff-titulo" id="short-script-title">{title}</h1>
    <p className="ff-sub">{detail}</p>
    <div>
      {longer && <button type="button" onClick={() => onChoose('full')}>{extend.replace('{max}', String(longer.segundos)).replace('{n}', String(longer.creditos))}</button>}
      <button type="button" onClick={() => onChoose('short')}>{short}</button>
      {!longer && <button type="button" onClick={() => onChoose('full')}>{full}</button>}
      <button type="button" onClick={() => onChoose('edit')}>{edit}</button>
    </div>
  </section>
}