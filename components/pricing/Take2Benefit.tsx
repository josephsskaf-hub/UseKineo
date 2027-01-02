'use client'

import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { MONTHLY, TAKE2_ASSINANTE_0201 } from '@/lib/freeRedo/take2'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

type Copy = [one: string, plural: string, note: string, few?: string]
const copy: Record<MenuLanguage, Copy> = {
  en: ['{n} free remake a month', '{n} free remakes a month', 'Ask for changes within 24 hours of any film made with credits.'],
  pt: ['{n} nova versão grátis por mês', '{n} novas versões grátis por mês', 'Peça mudanças em até 24 horas após criar qualquer filme com créditos.'],
  es: ['{n} nueva versión gratis al mes', '{n} nuevas versiones gratis al mes', 'Pide cambios en las 24 horas siguientes a la creación de cualquier película con créditos.'],
  fr: ['{n} nouvelle version gratuite par mois', '{n} nouvelles versions gratuites par mois', 'Demandez des modifications dans les 24 heures suivant la création de tout film avec des crédits.'],
  de: ['{n} kostenlose Neufassung pro Monat', '{n} kostenlose Neufassungen pro Monat', 'Für jeden mit Credits erstellten Film kannst du innerhalb von 24 Stunden Änderungen anfordern.'],
  it: ['{n} nuova versione gratis al mese', '{n} nuove versioni gratis al mese', 'Chiedi modifiche entro 24 ore dalla creazione di qualsiasi film con crediti.'],
  nl: ['{n} gratis remake per maand', '{n} gratis remakes per maand', 'Vraag binnen 24 uur wijzigingen aan voor elke film die je met credits hebt gemaakt.'],
  pl: ['{n} bezpłatna poprawka miesięcznie', '{n} bezpłatnych poprawek miesięcznie', 'Poproś o zmiany w ciągu 24 godzin od utworzenia dowolnego filmu za kredyty.', '{n} bezpłatne poprawki miesięcznie'],
  tr: ['Ayda {n} ücretsiz yeniden çekim', 'Ayda {n} ücretsiz yeniden çekim', 'Krediyle hazırladığın her film için 24 saat içinde değişiklik isteyebilirsin.'],
  ru: ['{n} бесплатная переделка в месяц', '{n} бесплатных переделок в месяц', 'Запросите изменения в течение 24 часов после создания любого фильма за кредиты.', '{n} бесплатные переделки в месяц'],
  uk: ['{n} безкоштовна переробка на місяць', '{n} безкоштовних переробок на місяць', 'Попросіть внести зміни протягом 24 годин після створення будь-якого фільму за кредити.', '{n} безкоштовні переробки на місяць'],
  ar: ['إعادة تصوير مجانية شهريًا ({n})', '{n} إعادات تصوير مجانية شهريًا', 'اطلب تعديلات خلال 24 ساعة من إنشاء أي فيلم باستخدام الأرصدة.'],
  he: ['גרסה חוזרת בחינם בחודש ({n})', '{n} גרסאות חוזרות בחינם בחודש', 'אפשר לבקש שינויים תוך 24 שעות מיצירת כל סרט באמצעות קרדיטים.'],
  ur: ['ہر ماہ {n} مفت ریمیک', 'ہر ماہ {n} مفت ریمیک', 'کریڈٹس سے بنائی گئی کسی بھی فلم میں 24 گھنٹوں کے اندر تبدیلی کی درخواست کریں۔'],
  hi: ['हर महीने {n} मुफ़्त रीमेक', 'हर महीने {n} मुफ़्त रीमेक', 'क्रेडिट से बनी किसी भी फ़िल्म में 24 घंटे के भीतर बदलाव माँगें।'],
  id: ['{n} pembuatan ulang gratis per bulan', '{n} pembuatan ulang gratis per bulan', 'Minta perubahan dalam 24 jam setelah membuat film apa pun dengan kredit.'],
  vi: ['{n} lần làm lại miễn phí mỗi tháng', '{n} lần làm lại miễn phí mỗi tháng', 'Yêu cầu chỉnh sửa trong vòng 24 giờ sau khi tạo bất kỳ bộ phim nào bằng tín dụng.'],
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
