'use client'

import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { MONTHLY, TAKE2_ASSINANTE_0201 } from '@/lib/freeRedo/take2'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

type Copy = [one: string, plural: string, note: string, few?: string]
const copy: Record<MenuLanguage, Copy> = {
  en: ['{n} free remake a month', '{n} free remakes a month', 'Ask for changes within 24 hours of a film made with credits. Free remakes renew every 30 days.'],
  pt: ['{n} nova versão grátis por mês', '{n} novas versões grátis por mês', 'Peça mudanças em até 24 horas após criar um filme com créditos. As novas versões grátis se renovam a cada 30 dias.'],
  es: ['{n} nueva versión gratis al mes', '{n} nuevas versiones gratis al mes', 'Pide cambios en las 24 horas siguientes a la creación de una película con créditos. Las nuevas versiones gratis se renuevan cada 30 días.'],
  fr: ['{n} nouvelle version gratuite par mois', '{n} nouvelles versions gratuites par mois', 'Demandez des modifications dans les 24 heures suivant la création d’un film avec des crédits. Votre quota de nouvelles versions gratuites se renouvelle tous les 30 jours.'],
  de: ['{n} kostenlose Neufassung pro Monat', '{n} kostenlose Neufassungen pro Monat', 'Du kannst innerhalb von 24 Stunden nach Erstellung eines Films mit Credits Änderungen anfordern. Dein Kontingent an kostenlosen Neufassungen wird alle 30 Tage erneuert.'],
  it: ['{n} nuova versione gratis al mese', '{n} nuove versioni gratis al mese', 'Chiedi modifiche entro 24 ore dalla creazione di un film con crediti. Le nuove versioni gratuite si rinnovano ogni 30 giorni.'],
  nl: ['{n} gratis remake per maand', '{n} gratis remakes per maand', 'Vraag binnen 24 uur na het maken van een film met credits om wijzigingen. Je tegoed voor gratis remakes wordt elke 30 dagen vernieuwd.'],
  pl: ['{n} bezpłatna poprawka miesięcznie', '{n} bezpłatnych poprawek miesięcznie', 'Poproś o zmiany w ciągu 24 godzin od utworzenia filmu za kredyty. Limit bezpłatnych poprawek odnawia się co 30 dni.', '{n} bezpłatne poprawki miesięcznie'],
  tr: ['Ayda {n} ücretsiz yeniden çekim', 'Ayda {n} ücretsiz yeniden çekim', 'Krediyle hazırladığın bir film için 24 saat içinde değişiklik isteyebilirsin. Ücretsiz yeniden çekim hakların 30 günde bir yenilenir.'],
  ru: ['{n} бесплатная переделка в месяц', '{n} бесплатных переделок в месяц', 'Запросите изменения в течение 24 часов после создания фильма за кредиты. Лимит бесплатных переделок обновляется каждые 30 дней.', '{n} бесплатные переделки в месяц'],
  uk: ['{n} безкоштовна переробка на місяць', '{n} безкоштовних переробок на місяць', 'Попросіть внести зміни протягом 24 годин після створення фільму за кредити. Ліміт безкоштовних переробок поновлюється кожні 30 днів.', '{n} безкоштовні переробки на місяць'],
  ar: ['إعادة تصوير مجانية شهريًا ({n})', '{n} إعادات تصوير مجانية شهريًا', 'اطلب تعديلات خلال 24 ساعة من إنشاء فيلم باستخدام الأرصدة. يتجدد رصيد إعادة التصوير المجانية كل 30 يومًا.'],
  he: ['גרסה חוזרת בחינם בחודש ({n})', '{n} גרסאות חוזרות בחינם בחודש', 'אפשר לבקש שינויים תוך 24 שעות מיצירת סרט באמצעות קרדיטים. מכסת הגרסאות החוזרות בחינם מתחדשת כל 30 יום.'],
  ur: ['ہر ماہ {n} مفت ریمیک', 'ہر ماہ {n} مفت ریمیک', 'کریڈٹس سے فلم بنانے کے 24 گھنٹوں کے اندر تبدیلیوں کی درخواست کریں۔ مفت ریمیک کا کوٹہ ہر 30 دن بعد بحال ہوتا ہے۔'],
  hi: ['हर महीने {n} मुफ़्त रीमेक', 'हर महीने {n} मुफ़्त रीमेक', 'क्रेडिट से फ़िल्म बनाने के 24 घंटे के भीतर बदलाव माँगें। मुफ़्त रीमेक का कोटा हर 30 दिन में फिर से मिलता है।'],
  id: ['{n} pembuatan ulang gratis per bulan', '{n} pembuatan ulang gratis per bulan', 'Minta perubahan dalam 24 jam setelah membuat film dengan kredit. Kuota pembuatan ulang gratis diperbarui setiap 30 hari.'],
  vi: ['{n} lần làm lại miễn phí mỗi tháng', '{n} lần làm lại miễn phí mỗi tháng', 'Yêu cầu chỉnh sửa trong vòng 24 giờ sau khi tạo phim bằng tín dụng. Hạn mức làm lại miễn phí được cấp lại sau mỗi 30 ngày.'],
}

export default function Take2Benefit({ tier, as: Tag = 'span', className }: {
  tier?: string; as?: 'li' | 'span' | 'p'; className?: string
}) {
  const language = useInterfaceLanguage('avisos')
  if (TAKE2_ASSINANTE_0201 !== 'public') return null
  const [one, plural, note, few] = copy[language]
  let text = note
  if (tier) {
    const n = MONTHLY[tier === 'basic' ? 'creator' : tier === 'pro' ? 'studio' : tier]
    if (!n) return null
    const template = n === 1 ? one : few && new Intl.PluralRules(language).select(n) === 'few' ? few : plural
    text = template.replace('{n}', String(n))
  }
  return <Tag className={className} lang={language} dir="auto" style={Tag === 'span' ? { display:'block' } : undefined}>{text}</Tag>
}
