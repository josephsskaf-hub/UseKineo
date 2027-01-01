// Standard capacity describes alternative uses of the same monthly allowance.
const copy = {
  en: ['Compare plans', 'Back to my film', 'Standard films per month', 'or', 'Renews', 'First month'],
  pt: ['Comparar planos', 'Voltar ao meu filme', 'Filmes Standard por mês', 'ou', 'Renova em', 'Primeiro mês'],
  es: ['Comparar planes', 'Volver a mi película', 'Películas Standard al mes', 'o', 'Se renueva el', 'Primer mes'],
  fr: ['Comparer les offres', 'Revoir mon film', 'Films Standard par mois', 'ou', 'Renouvellement le', 'Premier mois'],
  de: ['Tarife vergleichen', 'Zurück zu meinem Film', 'Standard-Filme pro Monat', 'oder', 'Verlängerung am', 'Erster Monat'],
  it: ['Confronta i piani', 'Torna al mio film', 'Film Standard al mese', 'oppure', 'Rinnovo il', 'Primo mese'],
  nl: ['Abonnementen vergelijken', 'Terug naar mijn film', 'Standard-films per maand', 'of', 'Verlenging op', 'Eerste maand'],
  pl: ['Porównaj plany', 'Wróć do mojego filmu', 'Filmy Standard miesięcznie', 'lub', 'Odnowienie', 'Pierwszy miesiąc'],
  tr: ['Planları karşılaştır', 'Filmime dön', 'Aylık Standard film sayısı', 'veya', 'Yenileme tarihi', 'İlk ay'],
  ru: ['Сравнить тарифы', 'Вернуться к фильму', 'Фильмы Standard в месяц', 'или', 'Продление', 'Первый месяц'],
  uk: ['Порівняти плани', 'Назад до мого фільму', 'Фільми Standard на місяць', 'або', 'Поновлення', 'Перший місяць'],
  ar: ['مقارنة الخطط', 'العودة إلى فيلمي', 'أفلام Standard شهريًا', 'أو', 'التجديد في', 'الشهر الأول'],
  he: ['השוואת תוכניות', 'חזרה לסרט שלי', 'סרטי Standard בחודש', 'או', 'חידוש בתאריך', 'חודש ראשון'],
  ur: ['پلانز کا موازنہ کریں', 'میری فلم پر واپس جائیں', 'ماہانہ Standard فلمیں', 'یا', 'تجدید کی تاریخ', 'پہلا مہینہ'],
  hi: ['प्लान की तुलना करें', 'मेरी फ़िल्म पर वापस जाएँ', 'हर महीने Standard फ़िल्में', 'या', 'नवीनीकरण', 'पहला महीना'],
  id: ['Bandingkan paket', 'Kembali ke film saya', 'Film Standard per bulan', 'atau', 'Diperpanjang pada', 'Bulan pertama'],
  vi: ['So sánh các gói', 'Quay lại phim của tôi', 'Phim Standard mỗi tháng', 'hoặc', 'Gia hạn ngày', 'Tháng đầu tiên'],
}

export function filmPlanCopy(language: string) {
  const [compare, back, capacity, or, renews, first] = Object.hasOwn(copy, language)
    ? copy[language as keyof typeof copy] : copy.en
  return { compare, back, capacity, or, renews, first }
}
