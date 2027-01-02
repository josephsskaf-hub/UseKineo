'use client'

import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { pickInterfaceCopy } from '@/lib/ui/interfaceLanguage'
import { secondFreeCopy, shortNarrationExit, type VideoQualityFailure } from '@/lib/cinematic/qualityFailureUi'
import type { QualityFailureExit } from '@/lib/qualityFailureExit'

const COPY = {
  en: {
    title: 'This video needs a review',
    detail: 'We stopped before submitting the final film. We will not retry this attempt automatically.',
    refunded: 'Your credits were returned and this attempt was released. You can edit your idea before starting a new attempt.',
    noDebit: 'No credits were charged for this attempt. You can edit your idea before starting a new attempt.',
    pending: 'We could not confirm that this attempt and its credits are fully settled. Do not start it again yet. Contact support with the reference below.',
    reference: 'Attempt reference', edit: 'Edit my idea', support: 'Contact support', history: 'Open Library',
    // KINEO-S25-RECUSA-NA-TELA-2026-09-14 (Board, MOTORES-ESPECIFICOS-R6/R8) —
    // a recusa para o formato ganha nome e saída: trocar motor ou formato é
    // decisão da pessoa; a tela não altera nada sozinha e não promete
    // reaproveitar cena. R8: a frase fala DESTA TENTATIVA — o caminho saudável
    // do apresentador no S25 (TTS + Avatar) existe e foi provado; o que falhou
    // foi a voz desta tentativa. Alternativas são escolhas, não garantia de
    // que outro fornecedor funcione. Sem retry automático, sem preço, sem oferta.
    // KINEO-OMNI-FORA-2026-10-12 — as alternativas não citam mais o Omni Flash (fora da oferta) nas 3 línguas.
    engineTitle: 'We could not complete the presenter scene with Seedance 2.5',
    engineDetail: 'The presenter voice could not be prepared for this attempt, so we stopped rather than deliver a silent presenter. You can edit your idea for a narrated film without an on-camera presenter. Your text, length and engine have not been changed.',
    setAside: (n: number) => `${n} scene${n === 1 ? '' : 's'} had already started and ${n === 1 ? 'was' : 'were'} set aside. A new film starts from scratch at its normal price; those scenes are not reused.`,
    changeEngine: 'Change engine or format',
    // KINEO-SILENCIO-NA-TELA-2026-09-23 — the server's own count, said plainly.
    wordsTitle: 'Your script is a little short for this length',
    wordsDetail: (n: number) => `Some scenes would play with no narration, so we stopped before making the film. Add about ${n} more word${n === 1 ? '' : 's'} (one or two sentences) or choose a shorter length, then generate again. Your text is kept.`,
    addWords: 'Add words to my script',
  },
  es: {
    title: 'Este video necesita una revisión',
    detail: 'Detuvimos el proceso antes de enviar la película final. No repetiremos este intento automáticamente.',
    refunded: 'Tus créditos fueron devueltos y este intento quedó liberado. Puedes editar tu idea antes de iniciar un nuevo intento.',
    noDebit: 'No se cobraron créditos por este intento. Puedes editar tu idea antes de iniciar un nuevo intento.',
    pending: 'No pudimos confirmar que este intento y sus créditos estén totalmente resueltos. No lo inicies de nuevo todavía. Contacta con soporte e incluye la referencia de abajo.',
    reference: 'Referencia del intento', edit: 'Editar mi idea', support: 'Contactar con soporte', history: 'Abrir la Biblioteca',
    engineTitle: 'No pudimos completar la escena del presentador con Seedance 2.5',
    engineDetail: 'La voz del presentador no pudo prepararse en este intento, así que nos detuvimos en lugar de entregar un presentador mudo. Puedes editar tu idea para crear un video narrado sin presentador en cámara. Tu texto, duración y motor no han cambiado.',
    setAside: (n: number) => `${n} escena${n === 1 ? '' : 's'} ya ${n === 1 ? 'había' : 'habían'} empezado y ${n === 1 ? 'quedó' : 'quedaron'} apartada${n === 1 ? '' : 's'}. Un video nuevo empieza desde cero a su precio normal; esas escenas no se reutilizan.`,
    changeEngine: 'Cambiar motor o formato',
    wordsTitle: 'Tu guion es un poco corto para esta duración',
    wordsDetail: (n: number) => `Algunas escenas quedarían sin narración, así que nos detuvimos antes de hacer el video. Agrega unas ${n} palabra${n === 1 ? '' : 's'} más (una o dos frases) o elige una duración más corta y vuelve a generar. Tu texto se conserva.`,
    addWords: 'Agregar palabras a mi guion',
  },
  hi: {
    title: 'इस वीडियो की समीक्षा ज़रूरी है',
    detail: 'अंतिम फ़िल्म भेजने से पहले प्रक्रिया रोक दी गई। हम इस प्रयास को अपने आप दोबारा शुरू नहीं करेंगे।',
    refunded: 'आपके क्रेडिट वापस कर दिए गए हैं और यह प्रयास बंद हो गया है। नया प्रयास शुरू करने से पहले आप अपना विचार संपादित कर सकते हैं।',
    noDebit: 'इस प्रयास के लिए कोई क्रेडिट नहीं लिया गया। नया प्रयास शुरू करने से पहले आप अपना विचार संपादित कर सकते हैं।',
    pending: 'हम पुष्टि नहीं कर सके कि इस प्रयास और इसके क्रेडिट का निपटारा पूरा हो गया है। अभी इसे दोबारा शुरू न करें। नीचे दिए गए संदर्भ के साथ सहायता से संपर्क करें।',
    reference: 'प्रयास का संदर्भ', edit: 'मेरा विचार संपादित करें', support: 'सहायता से संपर्क करें', history: 'लाइब्रेरी खोलें',
    engineTitle: 'हम Seedance 2.5 के साथ प्रस्तुतकर्ता का दृश्य पूरा नहीं कर सके',
    engineDetail: 'इस प्रयास में प्रस्तुतकर्ता की आवाज़ तैयार नहीं हो सकी, इसलिए मूक प्रस्तुतकर्ता देने के बजाय हमने प्रक्रिया रोक दी। आप कैमरे पर प्रस्तुतकर्ता के बिना नैरेशन वाला वीडियो बनाने के लिए अपना विचार संपादित कर सकते हैं। आपका टेक्स्ट, अवधि और इंजन नहीं बदले गए हैं।',
    setAside: (n: number) => `${n} दृश्य पहले ही शुरू हो चुके थे और अलग रख दिए गए। नया वीडियो सामान्य कीमत पर शुरू से बनता है; वे दृश्य दोबारा उपयोग नहीं होते।`,
    changeEngine: 'इंजन या फ़ॉर्मैट बदलें',
    wordsTitle: 'इस अवधि के लिए आपकी स्क्रिप्ट थोड़ी छोटी है',
    wordsDetail: (n: number) => `कुछ दृश्य बिना वर्णन के चलते, इसलिए वीडियो बनाने से पहले हमने प्रक्रिया रोक दी। लगभग ${n} शब्द और जोड़ें (एक या दो वाक्य) या छोटी अवधि चुनें, फिर दोबारा बनाएँ। आपका टेक्स्ट सुरक्षित है।`,
    addWords: 'स्क्रिप्ट में शब्द जोड़ें',
  },
  de: {
    title: 'Dieses Video muss geprüft werden',
    detail: 'Wir haben vor dem Abschluss des Films gestoppt. Dieser Versuch wird nicht automatisch wiederholt.',
    refunded: 'Deine Credits wurden zurückgebucht und dieser Versuch ist abgeschlossen. Du kannst deine Idee bearbeiten, bevor du neu startest.',
    noDebit: 'Für diesen Versuch wurden keine Credits berechnet. Du kannst deine Idee bearbeiten, bevor du neu startest.',
    pending: 'Wir konnten nicht bestätigen, dass dieser Versuch und seine Credits vollständig abgerechnet sind. Starte ihn noch nicht erneut. Schreib dem Support und gib die Referenz unten an.',
    reference: 'Referenz des Versuchs',
    edit: 'Meine Idee bearbeiten',
    support: 'Support kontaktieren',
    history: 'Bibliothek öffnen',
    engineTitle: 'Die Szene mit Sprecher konnte mit Seedance 2.5 nicht fertiggestellt werden',
    engineDetail: 'Die Stimme des Sprechers konnte bei diesem Versuch nicht erstellt werden. Deshalb haben wir gestoppt, statt einen stummen Sprecher zu liefern. Du kannst deine Idee für einen erzählten Film ohne Sprecher vor der Kamera bearbeiten. Text, Länge und Engine sind unverändert.',
    setAside: (n: number) => `Bereits begonnene und verworfene Szenen: ${n}. Ein neuer Film beginnt von vorn zum normalen Preis; diese Szenen werden nicht wiederverwendet.`,
    changeEngine: 'Engine oder Format ändern',
    wordsTitle: 'Dein Skript ist für diese Länge etwas kurz',
    wordsDetail: (n: number) => `Einige Szenen hätten keine Erzählung. Deshalb haben wir vor dem Erstellen gestoppt. Ergänze etwas Text (etwa ${n} Wörter, ein bis zwei Sätze) oder wähle eine kürzere Länge und starte dann erneut. Dein Text bleibt erhalten.`,
    addWords: 'Skript ergänzen',
  },
  fr: {
    title: 'Cette vidéo doit être vérifiée',
    detail: 'Nous nous sommes arrêtés avant de lancer le film final. Cette tentative ne sera pas relancée automatiquement.',
    refunded: 'Vos crédits ont été rendus et cette tentative est close. Vous pouvez modifier votre idée avant de recommencer.',
    noDebit: 'Aucun crédit n’a été débité pour cette tentative. Vous pouvez modifier votre idée avant de recommencer.',
    pending: 'Nous n’avons pas pu confirmer que cette tentative et ses crédits sont entièrement réglés. Ne la relancez pas encore. Écrivez au support avec la référence ci-dessous.',
    reference: 'Référence de la tentative',
    edit: 'Modifier mon idée',
    support: 'Contacter le support',
    history: 'Ouvrir la bibliothèque',
    engineTitle: 'La scène avec présentateur n’a pas pu être terminée avec Seedance 2.5',
    engineDetail: 'La voix du présentateur n’a pas pu être préparée pour cette tentative. Nous nous sommes donc arrêtés plutôt que de livrer un présentateur muet. Vous pouvez modifier votre idée pour un film narré sans présentateur à l’écran. Votre texte, la durée et le moteur n’ont pas changé.',
    setAside: (n: number) => `Scènes déjà lancées et mises de côté : ${n}. Un nouveau film repart de zéro à son prix normal ; ces scènes ne sont pas réutilisées.`,
    changeEngine: 'Changer de moteur ou de format',
    wordsTitle: 'Votre script est un peu court pour cette durée',
    wordsDetail: (n: number) => `Certaines scènes n’auraient pas de narration, donc nous nous sommes arrêtés avant de créer le film. Ajoutez un peu de texte (environ ${n} mots, une ou deux phrases) ou choisissez une durée plus courte, puis relancez. Votre texte est conservé.`,
    addWords: 'Ajouter du texte à mon script',
  },
  it: {
    title: 'Questo video va controllato',
    detail: 'Ci siamo fermati prima di avviare il film finale. Questo tentativo non verrà ripetuto in automatico.',
    refunded: 'I tuoi crediti sono stati restituiti e questo tentativo è chiuso. Puoi modificare la tua idea prima di riprovare.',
    noDebit: 'Nessun credito addebitato per questo tentativo. Puoi modificare la tua idea prima di riprovare.',
    pending: 'Non abbiamo potuto confermare che questo tentativo e i suoi crediti siano del tutto sistemati. Non riavviarlo ancora. Scrivi al supporto con il riferimento qui sotto.',
    reference: 'Riferimento del tentativo',
    edit: 'Modifica la mia idea',
    support: 'Contatta il supporto',
    history: 'Apri la Libreria',
    engineTitle: 'Non siamo riusciti a completare la scena del presentatore con Seedance 2.5',
    engineDetail: 'La voce del presentatore non è stata preparata in questo tentativo, quindi ci siamo fermati invece di consegnare un presentatore muto. Puoi modificare la tua idea per un film narrato senza presentatore in video. Copione, durata e motore non sono cambiati.',
    setAside: (n: number) => `Scene già avviate e messe da parte: ${n}. Un nuovo film riparte da zero al prezzo normale; quelle scene non vengono riutilizzate.`,
    changeEngine: 'Cambia motore o formato',
    wordsTitle: 'Il tuo copione è un po’ corto per questa durata',
    wordsDetail: (n: number) => `Alcune scene resterebbero senza voce, quindi ci siamo fermati prima di creare il film. Aggiungi un po’ di testo (circa ${n} parole, una o due frasi) o scegli una durata più breve, poi riprova. Il tuo copione è conservato.`,
    addWords: 'Aggiungi parole al copione',
  },
  ru: {
    title: 'Это видео нужно проверить',
    detail: 'Мы остановились до запуска итогового фильма. Эта попытка не повторится автоматически.',
    refunded: 'Кредиты возвращены, попытка закрыта. Можно изменить идею перед новой попыткой.',
    noDebit: 'За эту попытку кредиты не списаны. Можно изменить идею перед новой попыткой.',
    pending: 'Мы не смогли подтвердить, что расчёт по этой попытке и её кредитам завершён. Пока не запускайте её снова. Напишите в поддержку и укажите номер ниже.',
    reference: 'Номер попытки',
    edit: 'Изменить идею',
    support: 'Написать в поддержку',
    history: 'Открыть Библиотеку',
    engineTitle: 'Не удалось завершить сцену с ведущим в Seedance 2.5',
    engineDetail: 'В этой попытке не удалось подготовить голос ведущего, поэтому мы остановились, чтобы не отдавать немого ведущего. Можно изменить идею и сделать фильм с озвучкой без ведущего в кадре. Текст, длительность и движок не изменились.',
    setAside: (n: number) => `Уже начатые и отложенные сцены: ${n}. Новый фильм создаётся с нуля по обычной цене, эти сцены не используются повторно.`,
    changeEngine: 'Сменить движок или формат',
    wordsTitle: 'Сценарий коротковат для этой длительности',
    wordsDetail: (n: number) => `Некоторые сцены остались бы без озвучки, поэтому мы остановились до создания фильма. Добавьте немного текста (слов: примерно ${n}, одна-две фразы) или выберите меньшую длительность и запустите снова. Ваш текст сохранён.`,
    addWords: 'Дополнить сценарий',
  },
  he: {
    title: 'הסרטון הזה דורש בדיקה',
    detail: 'עצרנו לפני השליחה של הסרט הסופי. הניסיון הזה לא יחזור על עצמו אוטומטית.',
    refunded: 'הקרדיטים שלכם הוחזרו והניסיון הזה נסגר. אפשר לערוך את הרעיון לפני ניסיון חדש.',
    noDebit: 'לא חויבו קרדיטים על הניסיון הזה. אפשר לערוך את הרעיון לפני ניסיון חדש.',
    pending: 'לא הצלחנו לאשר שהניסיון הזה והקרדיטים שלו הוסדרו עד הסוף. אל תתחילו אותו שוב בינתיים. פנו לתמיכה עם מספר הניסיון שלמטה.',
    reference: 'מספר הניסיון',
    edit: 'עריכת הרעיון שלי',
    support: 'פנייה לתמיכה',
    history: 'פתיחת הספרייה',
    engineTitle: 'לא הצלחנו להשלים את סצנת המגיש עם Seedance 2.5',
    engineDetail: 'הקול של המגיש לא הוכן בניסיון הזה, ולכן עצרנו במקום למסור מגיש אילם. אפשר לערוך את הרעיון לסרט עם קריינות, בלי מגיש מול המצלמה. הטקסט, האורך והמנוע לא השתנו.',
    setAside: (n: number) => `סצנות שכבר התחילו והונחו בצד: ${n}. סרט חדש מתחיל מאפס במחיר הרגיל; הסצנות האלה לא חוזרות לשימוש.`,
    changeEngine: 'החלפת מנוע או פורמט',
    wordsTitle: 'התסריט שלכם קצת קצר לאורך הזה',
    wordsDetail: (n: number) => `חלק מהסצנות היו נשארות בלי קריינות, ולכן עצרנו לפני יצירת הסרט. הוסיפו קצת טקסט (בערך ${n} מילים, משפט או שניים) או בחרו אורך קצר יותר, ואז צרו שוב. הטקסט שלכם נשמר.`,
    addWords: 'להוסיף מילים לתסריט',
  },
  nl: {
    title: 'Deze video moet worden nagekeken',
    detail: 'We zijn gestopt voordat de uiteindelijke film werd gestart. Deze poging wordt niet automatisch herhaald.',
    refunded: 'Je credits zijn teruggezet en deze poging is afgesloten. Je kunt je idee aanpassen voordat je opnieuw begint.',
    noDebit: 'Voor deze poging zijn geen credits afgeschreven. Je kunt je idee aanpassen voordat je opnieuw begint.',
    pending: 'We konden niet bevestigen dat deze poging en de credits volledig zijn afgehandeld. Start hem nog niet opnieuw. Neem contact op met support en vermeld de referentie hieronder.',
    reference: 'Referentie van de poging',
    edit: 'Mijn idee bewerken',
    support: 'Contact met support',
    history: 'Bibliotheek openen',
    engineTitle: 'We konden de scène met presentator niet afmaken met Seedance 2.5',
    engineDetail: 'De stem van de presentator kon bij deze poging niet worden gemaakt. Daarom zijn we gestopt in plaats van een stille presentator te leveren. Je kunt je idee aanpassen voor een film met vertelstem, zonder presentator in beeld. Je tekst, duur en engine zijn niet veranderd.',
    setAside: (n: number) => `Scènes die al waren gestart en opzij zijn gezet: ${n}. Een nieuwe film begint opnieuw tegen de normale prijs; die scènes worden niet hergebruikt.`,
    changeEngine: 'Engine of formaat wijzigen',
    wordsTitle: 'Je script is wat kort voor deze duur',
    wordsDetail: (n: number) => `Sommige scènes zouden geen vertelstem hebben. Daarom zijn we gestopt voordat de film werd gemaakt. Voeg wat tekst toe (ongeveer ${n} woorden, een of twee zinnen) of kies een kortere duur en start opnieuw. Je tekst is bewaard.`,
    addWords: 'Tekst aan mijn script toevoegen',
  },
  pl: {
    title: 'Ten film wymaga sprawdzenia',
    detail: 'Zatrzymaliśmy się przed wysłaniem gotowego filmu. Ta próba nie zostanie powtórzona automatycznie.',
    refunded: 'Twoje kredyty wróciły, a ta próba jest zamknięta. Możesz zmienić pomysł przed nową próbą.',
    noDebit: 'Za tę próbę nie pobrano kredytów. Możesz zmienić pomysł przed nową próbą.',
    pending: 'Nie udało się potwierdzić, że ta próba i jej kredyty są w pełni rozliczone. Nie uruchamiaj jej jeszcze ponownie. Napisz do pomocy i podaj numer poniżej.',
    reference: 'Numer próby',
    edit: 'Edytuj mój pomysł',
    support: 'Napisz do pomocy',
    history: 'Otwórz Bibliotekę',
    engineTitle: 'Nie udało się ukończyć sceny z prowadzącym w Seedance 2.5',
    engineDetail: 'W tej próbie nie udało się przygotować głosu prowadzącego, więc zatrzymaliśmy się, zamiast oddać niemego prowadzącego. Możesz zmienić pomysł na film z narracją, bez prowadzącego przed kamerą. Tekst, długość i silnik się nie zmieniły.',
    setAside: (n: number) => `Sceny już rozpoczęte i odłożone: ${n}. Nowy film powstaje od zera w normalnej cenie; te sceny nie są używane ponownie.`,
    changeEngine: 'Zmień silnik lub format',
    wordsTitle: 'Twój scenariusz jest trochę za krótki na tę długość',
    wordsDetail: (n: number) => `Niektóre sceny byłyby bez narracji, więc zatrzymaliśmy się przed stworzeniem filmu. Dodaj trochę tekstu (około ${n} słów, jedno lub dwa zdania) albo wybierz krótszą długość i uruchom ponownie. Twój tekst jest zachowany.`,
    addWords: 'Dodaj tekst do scenariusza',
  },
}

const draftUnavailable = {
  en: { refunded: 'Your credits were returned.', noDebit: 'No credits were charged.', note: 'The draft for this film is unavailable on this device.' },
  es: { refunded: 'Se devolvieron tus créditos.', noDebit: 'No se cobraron créditos.', note: 'El borrador de esta película no está disponible en este dispositivo.' },
  de: { refunded: 'Deine Credits wurden zurückgebucht.', noDebit: 'Es wurden keine Credits berechnet.', note: 'Der Entwurf für diesen Film ist auf diesem Gerät nicht verfügbar.' },
  fr: { refunded: 'Vos crédits ont été rendus.', noDebit: 'Aucun crédit n’a été débité.', note: 'Le brouillon de ce film est indisponible sur cet appareil.' },
  it: { refunded: 'I tuoi crediti sono stati restituiti.', noDebit: 'Non è stato addebitato alcun credito.', note: 'La bozza di questo film non è disponibile su questo dispositivo.' },
  ru: { refunded: 'Кредиты возвращены.', noDebit: 'Кредиты не списаны.', note: 'Черновик этого фильма недоступен на этом устройстве.' },
  he: { refunded: 'הקרדיטים הוחזרו.', noDebit: 'לא חויבו קרדיטים.', note: 'הטיוטה של הסרט הזה אינה זמינה במכשיר הזה.' },
  nl: { refunded: 'Je credits zijn teruggezet.', noDebit: 'Er zijn geen credits afgeschreven.', note: 'Het concept van deze film is niet beschikbaar op dit apparaat.' },
  pl: { refunded: 'Kredyty zostały zwrócone.', noDebit: 'Nie pobrano kredytów.', note: 'Szkic tego filmu jest niedostępny na tym urządzeniu.' },
  pt: { refunded: 'Seus créditos foram devolvidos.', noDebit: 'Nenhum crédito foi cobrado.', note: 'O rascunho deste filme não está disponível neste dispositivo.' },
}

export default function VideoQualityFailurePanel({ failure, exit = null, onEdit, shorten = null }: { failure: VideoQualityFailure; exit?: QualityFailureExit | null; onEdit?: () => void
  /** PEDIDO-FECHADO-2412 — a narração passou de 15 s: o encurtador, com o mesmo texto, a um clique. */
  shorten?: { label: string; onClick: () => void } | null }) {
  const language = useInterfaceLanguage('avisos')
  const extra = failure.secondFreeRestored ? secondFreeCopy[language] : null
  const overrun = shortNarrationExit(failure, language)
  const defaults = pickInterfaceCopy(COPY, language)
  const unavailable = failure.canEdit && !onEdit ? pickInterfaceCopy(draftUnavailable, language) : null
  const copy = overrun ? { ...defaults, ...pickInterfaceCopy({
    en: { reference: 'Attempt reference', support: 'Contact support', history: 'Open Library' },
    es: { reference: 'Referencia del intento', support: 'Contactar con soporte', history: 'Abrir la biblioteca' },
    pt: { reference: 'Referência da tentativa', support: 'Falar com o suporte', history: 'Abrir a biblioteca' },
    fr: { reference: 'Référence de la tentative', support: 'Contacter le support', history: 'Ouvrir la bibliothèque' },
    it: { reference: 'Riferimento del tentativo', support: 'Contatta il supporto', history: 'Apri la raccolta' },
    de: { reference: 'Referenz des Versuchs', support: 'Support kontaktieren', history: 'Bibliothek öffnen' },
    ru: { reference: 'Номер попытки', support: 'Написать в поддержку', history: 'Открыть Библиотеку' },
    he: { reference: 'מספר הניסיון', support: 'פנייה לתמיכה', history: 'פתיחת הספרייה' },
    nl: { reference: 'Referentie van de poging', support: 'Contact met support', history: 'Bibliotheek openen' },
    pl: { reference: 'Numer próby', support: 'Napisz do pomocy', history: 'Otwórz Bibliotekę' },
  }, language) } : defaults
  // Same support address as components/Footer.tsx and app/trust/page.tsx.
  // This opens the user's mail client; it never sends a message automatically.
  const supportHref = `mailto:support@usekineo.com?subject=${encodeURIComponent(`Video quality check — ${failure.generationId || 'reference unavailable'}`)}`
  const linkStyle = { color: '#83c5ff', fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3, padding: '10px 0' } as const
  // A recusa do motor para o formato nomeia a causa e a saída; qualquer outra
  // razão mantém o cartão byte a byte como era.
  const engineExit = exit?.guidance === 'engine_or_format'
  const wordsToAdd = exit?.guidance === 'add_words' ? exit.wordsToAdd : null
  const setAside = exit?.acceptedScenes ?? 0
  const settlement = unavailable ?? copy
  return (
    <section role="alert" aria-labelledby="video-quality-failure-title" lang={language}
      style={{ background: '#181a20', border: '1px solid #756044', borderRadius: 16, padding: 24, marginBottom: 24, color: '#f5f5f7' }} data-legacy-block="falha">
      <p style={{ margin: '0 0 10px', color: '#e9bf79', fontSize: 12, fontWeight: 800, letterSpacing: '0.08em' }}>KINEO · QUALITY</p>
      <h2 id="video-quality-failure-title" style={{ margin: '0 0 12px', fontSize: 21, lineHeight: 1.3 }}>{extra ? extra[0] : overrun ? overrun.title : engineExit ? copy.engineTitle : wordsToAdd !== null ? copy.wordsTitle : copy.title}</h2>
      {!extra && <p style={{ margin: '0 0 14px', color: '#c0c4ce', fontSize: 14, lineHeight: 1.6 }}>{overrun ? overrun.detail : engineExit ? copy.engineDetail : wordsToAdd !== null ? copy.wordsDetail(wordsToAdd) : copy.detail}</p>}
      {setAside > 0 ? <p data-quality-set-aside="" style={{ margin: '0 0 14px', color: '#c0c4ce', fontSize: 14, lineHeight: 1.6 }}>{copy.setAside(setAside)}</p> : null}
      <p style={{ margin: '0 0 18px', color: '#f5f5f7', fontSize: 14, lineHeight: 1.6 }}>
        {extra ? extra[1] : overrun ? overrun.settled : failure.canEdit ? failure.noDebit ? settlement.noDebit : settlement.refunded : copy.pending}
      </p>
      {failure.generationId ? <p style={{ margin: '0 0 16px', fontSize: 12, color: '#a9afbc', overflowWrap: 'anywhere' }}>
        {copy.reference}: <code>{failure.generationId}</code>
      </p> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 20px', alignItems: 'center' }}>
        {overrun && shorten ? <button type="button" data-quality-shorten="" onClick={shorten.onClick}
          style={{ background: '#f5f5f3', color: '#111214', border: 0, borderRadius: 10, minHeight: 44, padding: '10px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>{shorten.label}</button> : null}
        {unavailable && <p role="status">{unavailable.note}</p>}
        {failure.canEdit && onEdit ? <button type="button" onClick={onEdit}
          style={{ background: overrun && shorten ? '#2b2e36' : '#2997ff', color: '#fff', border: 0, borderRadius: 10, minHeight: 44, padding: '10px 16px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>{overrun ? overrun.edit : engineExit ? copy.changeEngine : wordsToAdd !== null ? copy.addWords : copy.edit}</button> : null}
        <a href={supportHref} style={linkStyle}>{copy.support}</a>
        <a href="/library" style={linkStyle}>{copy.history}</a>
      </div>
    </section>
  )
}
