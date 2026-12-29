// SAIDA-DA-FALHA-2312 — a tela "Your film didn't finish" oferece uma saída que funciona na hora, com o mesmo texto.
// Puro: só lê a resposta que a rota já deu e o saldo já gravado. Nada daqui cobra, devolve ou despacha.

/** O pedido não tem motor com estes ajustes: repetir igual para no mesmo lugar. */
export function pedidoSemMotor(error: string | null | undefined): boolean {
  return /^No compatible Gemini or Kling engine/i.test((error ?? '').trim())
}

/** A frase que a pessoa lê. O erro original segue intacto no estado, nos eventos e nos classificadores. */
export function fraseDaFalha(error: string): string {
  if (pedidoSemMotor(error)) return 'We can’t make this film with the current settings. Change the length or the text to continue.'
  if (/^This AI generation was safely closed/i.test(error.trim())) return 'That attempt was closed and no film was made. Press Retry to start a new one.'
  return error
}

/** O servidor disse, no próprio corpo, que esta tentativa não cobrou nada. Silêncio não vira afirmação. */
export function respostaSemCobranca(body: unknown): boolean {
  return Boolean(body) && typeof body === 'object' && (body as Record<string, unknown>).charged === false
}

/** O saldo de agora, pela mesma leitura da tela. Sem resposta clara, null: a decisão fica com quem já a tinha. */
export async function saldoDeAgora(ler: typeof fetch): Promise<number | null> {
  const parar = new AbortController(), relogio = setTimeout(() => parar.abort(), 5000)
  try {
    const res = await ler('/api/credits', { cache: 'no-store', credentials: 'same-origin', signal: parar.signal })
    if (!res.ok) return null
    const data = await res.json() as { credits?: unknown } | null
    return typeof data?.credits === 'number' && Number.isFinite(data.credits) ? data.credits : null
  } catch { return null } finally { clearTimeout(relogio) }
}

const recusaDoMotor: Record<string, [string, string, string, string]> = {
  en: [
    'Video engines rejected a scene in your story',
    'You weren’t charged.',
    'They often reject nudity, sexualized bodies, or graphic scenes of death or injury. Try leaving those details off screen.',
    'Edit my text',
  ],
  es: [
    'Los motores de vídeo rechazaron una escena de tu historia',
    'No se te ha cobrado nada.',
    'Suelen rechazar desnudos, cuerpos sexualizados y escenas que muestran muertes o heridas en detalle. Prueba a dejar esos detalles fuera de cámara.',
    'Editar mi texto',
  ],
  pt: [
    'Os motores de vídeo recusaram uma cena da sua história',
    'Nada foi cobrado.',
    'Eles costumam recusar nudez, corpos sexualizados e cenas que mostram mortes ou ferimentos em detalhe. Tente deixar esses detalhes fora de cena.',
    'Editar meu texto',
  ],
  de: [
    'Die Videomodelle haben eine Szene deiner Geschichte abgelehnt',
    'Dir wurde nichts berechnet.',
    'Häufige Gründe sind Nacktheit, sexualisierte Körper oder detaillierte Darstellungen von Tod und Verletzungen. Deute solche Details nur an.',
    'Meinen Text bearbeiten',
  ],
  fr: [
    'Les moteurs vidéo ont refusé une scène de votre histoire',
    'Rien ne vous a été facturé.',
    'La nudité, les corps sexualisés ou les scènes montrant en détail la mort ou des blessures sont souvent refusés. Essayez de garder ces détails hors champ.',
    'Modifier mon texte',
  ],
  it: [
    'I motori video hanno rifiutato una scena della tua storia',
    'Non ti è stato addebitato nulla.',
    'Spesso rifiutano nudità, corpi sessualizzati e scene che mostrano morti o ferite in dettaglio. Prova a lasciare questi dettagli fuori campo.',
    'Modifica il mio testo',
  ],
  ru: [
    'Видеомодели отклонили сцену из вашей истории',
    'С вас ничего не списали.',
    'Частые причины — нагота, сексуализация тела и подробное изображение смерти или ранений. Попробуйте оставить эти детали за кадром.',
    'Изменить мой текст',
  ],
  he: [
    'מנועי הווידאו דחו סצנה מהסיפור שלך',
    'לא בוצע חיוב.',
    'סיבות נפוצות הן עירום, הצגת הגוף באופן מיני או תיאור מפורט של מוות או פציעה. כדאי להשאיר את הפרטים האלה מחוץ לתמונה.',
    'עריכת הטקסט שלי',
  ],
  nl: [
    'De videomodellen hebben een scène uit je verhaal geweigerd',
    'Er is niets in rekening gebracht.',
    'Ze weigeren vaak naakt, geseksualiseerde lichamen of gedetailleerde beelden van de dood of verwondingen. Probeer die details buiten beeld te houden.',
    'Mijn tekst bewerken',
  ],
  pl: [
    'Modele wideo odrzuciły scenę z Twojej historii',
    'Nie pobrano opłaty.',
    'Częste powody to nagość, seksualizacja ciała lub szczegółowe pokazanie śmierci czy obrażeń. Spróbuj zostawić te szczegóły poza kadrem.',
    'Edytuj mój tekst',
  ],
  hi: [
    'वीडियो मॉडल ने आपकी कहानी का एक दृश्य अस्वीकार कर दिया',
    'आपसे कोई शुल्क नहीं लिया गया।',
    'अक्सर नग्नता, शरीर का कामुक चित्रण या मौत और चोट के विस्तृत दृश्य अस्वीकार किए जाते हैं। इन बातों को पर्दे पर दिखाने के बजाय सिर्फ़ संकेत दें।',
    'अपना टेक्स्ट बदलें',
  ],
  tr: [
    'Video modelleri hikâyenizdeki bir sahneyi reddetti',
    'Ücret alınmadı.',
    'Çıplaklık, bedenin cinselleştirilmesi veya ölüm ve yaralanmanın ayrıntılı gösterimi sıkça reddedilir. Bu ayrıntıları görüntü dışında bırakmayı deneyin.',
    'Metnimi düzenle',
  ],
  uk: [
    'Відеомоделі відхилили сцену з вашої історії',
    'З вас нічого не списали.',
    'Часті причини — оголеність, сексуалізація тіла чи детальне зображення смерті або поранень. Спробуйте залишити ці подробиці за кадром.',
    'Редагувати мій текст',
  ],
  ar: [
    'رفضت محركات الفيديو مشهدًا من قصتك',
    'لم تُخصم منك أي رسوم.',
    'من الأسباب الشائعة العري أو تصوير الجسد بطريقة جنسية أو إظهار الموت أو الإصابات بالتفصيل. حاول إبقاء هذه التفاصيل خارج إطار الصورة.',
    'تعديل نصي',
  ],
  ur: [
    'ویڈیو ماڈلز نے آپ کی کہانی کا ایک منظر مسترد کر دیا',
    'آپ سے کوئی رقم نہیں لی گئی۔',
    'عریانی، جسم کی جنسی عکاسی یا موت اور زخموں کی تفصیلی منظرکشی اکثر مسترد ہوتی ہے۔ ان تفصیلات کو پردے پر دکھانے کے بجائے صرف اشارہ دیں۔',
    'میرا متن تبدیل کریں',
  ],
  id: [
    'Model video menolak satu adegan dalam cerita Anda',
    'Anda tidak dikenai biaya.',
    'Ketelanjangan, penggambaran tubuh secara seksual, atau adegan kematian dan luka yang mendetail sering ditolak. Coba biarkan detail itu di luar layar.',
    'Edit teks saya',
  ],
  vi: [
    'Các mô hình video đã từ chối một cảnh trong câu chuyện của bạn',
    'Bạn không bị tính phí.',
    'Các cảnh khỏa thân, cơ thể bị tình dục hóa hoặc cảnh chết chóc hay thương tích quá chi tiết thường bị từ chối. Hãy thử để những chi tiết đó ngoài khung hình.',
    'Sửa văn bản của tôi',
  ],
}

export function avisoDeConteudo(idioma: string) {
  const [titulo, cobranca, detalhe, editar] = recusaDoMotor[idioma] ?? recusaDoMotor.en
  return { titulo, cobranca, detalhe, editar }
}
