import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

type Mensagens = [pane: string, cenas: string, medir: string, curta: string, longa: string, reserva: string, motor: string, estorno: string, gratis: string]
const avisos: Record<MenuLanguage, Mensagens> = {
  en: ["We couldn't start your film. This one is on us. Try again in a few minutes.","We couldn't split your idea into scenes. Describe one action per sentence.","We couldn't measure the narration. Check the spoken words and try again in a few minutes.","The narration is too short. Add a sentence.","The narration is too long. Shorten it or choose a longer film.","We couldn't reserve a filming slot. Try again later.","This engine is unavailable. Choose another engine.","Your credits were returned.","Nothing was used."],
  pt: ["Não conseguimos iniciar seu filme. A falha foi nossa. Tente de novo em alguns minutos.","Não conseguimos dividir a ideia em cenas. Descreva uma ação por frase.","Não conseguimos medir a narração. Confira as falas e tente de novo em alguns minutos.","A narração está curta. Acrescente uma frase.","A narração está longa. Encurte o texto ou escolha um filme mais longo.","Não conseguimos reservar uma vaga. Tente mais tarde.","Este motor está indisponível. Escolha outro.","Seus créditos foram devolvidos.","Nada foi usado."],
  es: ["No pudimos iniciar tu película. Fue un fallo nuestro. Inténtalo de nuevo en unos minutos.","No pudimos dividir tu idea en escenas. Describe una acción por frase.","No pudimos medir la narración. Revisa el texto e inténtalo en unos minutos.","La narración es corta. Añade una frase.","La narración es larga. Acórtala o elige una película más larga.","No pudimos reservar un turno. Inténtalo más tarde.","Este motor no está disponible. Elige otro.","Te devolvimos los créditos.","No se usó nada."],
  fr: ["Nous n’avons pas pu lancer votre film. L’erreur vient de nous. Réessayez dans quelques minutes.","Impossible de découper votre idée en scènes. Décrivez une action par phrase.","Impossible de mesurer la narration. Vérifiez le texte et réessayez dans quelques minutes.","La narration est trop courte. Ajoutez une phrase.","La narration est trop longue. Raccourcissez-la ou choisissez un film plus long.","Impossible de réserver un créneau. Réessayez plus tard.","Ce moteur est indisponible. Choisissez-en un autre.","Vos crédits ont été restitués.","Rien n’a été utilisé."],
  de: ["Wir konnten deinen Film nicht starten. Der Fehler liegt bei uns. Versuch es in ein paar Minuten erneut.","Wir konnten deine Idee nicht in Szenen aufteilen. Beschreibe eine Handlung pro Satz.","Die Sprechdauer ließ sich nicht messen. Prüfe den Text und versuch es in ein paar Minuten erneut.","Der Text ist zu kurz. Füge einen Satz hinzu.","Der Text ist zu lang. Kürze ihn oder wähle einen längeren Film.","Wir konnten keinen Platz reservieren. Versuch es später erneut.","Dieses Modell ist nicht verfügbar. Wähle ein anderes.","Deine Credits wurden zurückgebucht.","Es wurde nichts verbraucht."],
  it: ["Non siamo riusciti ad avviare il film. L’errore è nostro. Riprova tra qualche minuto.","Non siamo riusciti a dividere l’idea in scene. Descrivi un’azione per frase.","Non siamo riusciti a misurare la narrazione. Controlla il testo e riprova tra qualche minuto.","La narrazione è troppo breve. Aggiungi una frase.","La narrazione è troppo lunga. Accorciala o scegli un film più lungo.","Non siamo riusciti a prenotare un posto. Riprova più tardi.","Questo motore non è disponibile. Scegline un altro.","I crediti sono stati restituiti.","Non è stato usato nulla."],
  nl: ["We konden je film niet starten. De fout ligt bij ons. Probeer het over een paar minuten opnieuw.","We konden je idee niet in scènes verdelen. Beschrijf één actie per zin.","We konden de spreektijd niet meten. Controleer de tekst en probeer het over een paar minuten opnieuw.","De tekst is te kort. Voeg een zin toe.","De tekst is te lang. Maak hem korter of kies een langere film.","We konden geen plek reserveren. Probeer het later opnieuw.","Dit model is niet beschikbaar. Kies een ander.","Je credits zijn teruggestort.","Er is niets gebruikt."],
  pl: ["Nie udało nam się uruchomić filmu. To nasz błąd. Spróbuj ponownie za kilka minut.","Nie udało się podzielić pomysłu na sceny. Opisz jedną czynność w każdym zdaniu.","Nie udało się zmierzyć czasu narracji. Sprawdź tekst i spróbuj za kilka minut.","Narracja jest za krótka. Dodaj zdanie.","Narracja jest za długa. Skróć ją lub wybierz dłuższy film.","Nie udało się zarezerwować miejsca. Spróbuj później.","Ten silnik jest niedostępny. Wybierz inny.","Kredyty zostały zwrócone.","Nic nie wykorzystano."],
  ru: ["Не удалось запустить фильм. Это наша ошибка. Повторите попытку через несколько минут.","Не удалось разбить идею на сцены. Опишите по одному действию в каждом предложении.","Не удалось измерить длительность речи. Проверьте текст и повторите через несколько минут.","Текст слишком короткий. Добавьте предложение.","Текст слишком длинный. Сократите его или выберите фильм подлиннее.","Не удалось забронировать место. Попробуйте позже.","Этот движок недоступен. Выберите другой.","Кредиты возвращены.","Ничего не израсходовано."],
  uk: ["Не вдалося запустити фільм. Це наша помилка. Повторіть спробу за кілька хвилин.","Не вдалося поділити ідею на сцени. Опишіть по одній дії в кожному реченні.","Не вдалося виміряти тривалість озвучення. Перевірте текст і спробуйте за кілька хвилин.","Текст закороткий. Додайте речення.","Текст задовгий. Скоротіть його або виберіть довший фільм.","Не вдалося забронювати місце. Спробуйте пізніше.","Цей рушій недоступний. Виберіть інший.","Кредити повернено.","Нічого не використано."],
  tr: ["Filminizi başlatamadık. Hata bizden kaynaklandı. Birkaç dakika sonra tekrar deneyin.","Fikrinizi sahnelere ayıramadık. Her cümlede bir eylem anlatın.","Anlatım süresini ölçemedik. Metni kontrol edip birkaç dakika sonra tekrar deneyin.","Anlatım çok kısa. Bir cümle ekleyin.","Anlatım çok uzun. Kısaltın veya daha uzun bir film seçin.","Yer ayıramadık. Daha sonra tekrar deneyin.","Bu motor kullanılamıyor. Başka bir motor seçin.","Kredileriniz iade edildi.","Hiçbir şey kullanılmadı."],
  hi: ["हम आपकी फ़िल्म शुरू नहीं कर पाए। यह हमारी गलती है। कुछ मिनट बाद फिर कोशिश करें।","हम आपके विचार को दृश्यों में नहीं बाँट पाए। हर वाक्य में एक काम बताएं।","हम आवाज़ की अवधि नहीं माप पाए। पाठ जाँचें और कुछ मिनट बाद फिर कोशिश करें।","वर्णन बहुत छोटा है। एक वाक्य जोड़ें।","वर्णन बहुत लंबा है। इसे छोटा करें या लंबी फ़िल्म चुनें।","हम जगह आरक्षित नहीं कर पाए। बाद में फिर कोशिश करें।","यह इंजन उपलब्ध नहीं है। दूसरा चुनें।","आपके क्रेडिट लौटा दिए गए हैं।","कुछ भी इस्तेमाल नहीं हुआ।"],
  id: ["Kami tidak bisa memulai film Anda. Ini kesalahan kami. Coba lagi dalam beberapa menit.","Kami tidak bisa membagi ide Anda menjadi adegan. Jelaskan satu tindakan per kalimat.","Kami tidak bisa mengukur durasi narasi. Periksa teks dan coba lagi dalam beberapa menit.","Narasi terlalu pendek. Tambahkan satu kalimat.","Narasi terlalu panjang. Persingkat atau pilih film yang lebih panjang.","Kami tidak bisa memesan slot. Coba lagi nanti.","Mesin ini tidak tersedia. Pilih mesin lain.","Kredit Anda telah dikembalikan.","Tidak ada yang digunakan."],
  vi: ["Chúng tôi không thể bắt đầu làm phim. Đây là lỗi của chúng tôi. Hãy thử lại sau vài phút.","Không thể chia ý tưởng thành các cảnh. Hãy mô tả mỗi hành động trong một câu.","Không thể đo thời lượng lời kể. Hãy kiểm tra văn bản và thử lại sau vài phút.","Lời kể quá ngắn. Hãy thêm một câu.","Lời kể quá dài. Hãy rút ngắn hoặc chọn phim dài hơn.","Không thể đặt chỗ. Hãy thử lại sau.","Công cụ này không khả dụng. Hãy chọn công cụ khác.","Bạn đã được hoàn lại tín dụng.","Chưa dùng gì cả."],
  ar: ["تعذر بدء فيلمك. الخطأ من جانبنا. حاول مجددًا بعد بضع دقائق.","تعذر تقسيم فكرتك إلى مشاهد. صف فعلًا واحدًا في كل جملة.","تعذر قياس مدة السرد. راجع النص وحاول بعد بضع دقائق.","السرد قصير جدًا. أضف جملة.","السرد طويل جدًا. اختصره أو اختر فيلمًا أطول.","تعذر حجز دور. حاول لاحقًا.","هذا المحرك غير متاح. اختر محركًا آخر.","أعدنا رصيدك.","لم يُستخدم شيء."],
  ur: ["ہم آپ کی فلم شروع نہیں کر سکے۔ غلطی ہماری ہے۔ چند منٹ بعد دوبارہ کوشش کریں۔","خیال کو مناظر میں تقسیم نہیں کر سکے۔ ہر جملے میں ایک عمل بیان کریں۔","آواز کا دورانیہ ناپ نہیں سکے۔ متن دیکھیں اور چند منٹ بعد دوبارہ کوشش کریں۔","بیانیہ بہت مختصر ہے۔ ایک جملہ شامل کریں۔","بیانیہ بہت طویل ہے۔ اسے مختصر کریں یا لمبی فلم منتخب کریں۔","جگہ مختص نہیں ہو سکی۔ بعد میں کوشش کریں۔","یہ انجن دستیاب نہیں۔ دوسرا منتخب کریں۔","آپ کے کریڈٹ واپس کر دیے گئے ہیں۔","کچھ بھی استعمال نہیں ہوا۔"],
  he: ["לא הצלחנו להתחיל את הסרט. זו תקלה אצלנו. נסו שוב בעוד כמה דקות.","לא הצלחנו לחלק את הרעיון לסצנות. תארו פעולה אחת בכל משפט.","לא הצלחנו למדוד את משך הקריינות. בדקו את הטקסט ונסו שוב בעוד כמה דקות.","הקריינות קצרה מדי. הוסיפו משפט.","הקריינות ארוכה מדי. קצרו אותה או בחרו סרט ארוך יותר.","לא הצלחנו לשמור מקום. נסו שוב מאוחר יותר.","המנוע הזה לא זמין. בחרו מנוע אחר.","הקרדיטים הוחזרו.","לא נעשה שימוש בדבר."],
}

export function mensagemSemEnvio3112(reason: string, refunded: boolean, language: MenuLanguage) {
  const [pane, cenas, medir, curta, longa, reserva, motor, estorno, gratis] = avisos[language] ?? avisos.en
  const causas: Record<string, string> = {
    empty_plan: cenas, scene_split_failed: cenas, voice_unmeasured: medir, voice_short: curta,
    voice_long: longa, reservation_unavailable: reserva, engine_unavailable: motor,
  }
  return (causas[reason] ?? pane) + ' ' + (refunded ? estorno : gratis)
}

// The caller has confirmed release, no accepted video and zero POSTs.
// Missing timing for a long film is optional and does not prove why planning stopped.
export function semEnvio3112(p: {
  debited: boolean; empty: boolean; speech?: string | null; trial?: string | null
  multi: boolean; planned: boolean; retired: boolean; noFallback: boolean
}) {
  const stop = (reason: string) => ({
    reason, before_submission: true, error: mensagemSemEnvio3112(reason, p.debited, 'en'),
    refunded: p.debited, retryable: false,
  })
  if (p.empty) return stop('empty_plan')
  switch (p.speech) {
    case 'narration_unmeasured_kling4':
    case 'narration_measure_timeout_kling4':
      return stop('voice_unmeasured')
    case 'narration_short_unscaled_kling4':
      return stop('voice_short')
    case 'narration_over_kling4_15s':
      return stop('voice_long')
  }
  if (p.multi && !p.planned || p.trial === 'fallback_plan_unavailable')
    return stop('scene_split_failed')
  if (['cap', 'group_cap', 'chave_reserva', 'reservation_unavailable', 'unavailable', 'duplicate', 'teto_24h'].includes(p.trial ?? ''))
    return stop('reservation_unavailable')
  if (p.retired) return stop('engine_unavailable')
  if (p.trial === 'provider_not_submitted' || p.planned)
    return stop('submission_not_ready')
  if (p.noFallback) return stop('no_compatible_plan')
  return stop('before_submission')
}
