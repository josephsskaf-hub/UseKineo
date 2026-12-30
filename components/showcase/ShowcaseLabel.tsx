'use client'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import type { InterfaceLanguage } from '@/lib/ui/interfaceLanguage'

// O rodapé usa uma coluna. O teste de entrada compara cada célula com a galeria.
const label: Record<InterfaceLanguage, string> = {
  en: 'Showcase', pt: 'Portfólio', es: 'Portafolio', fr: 'Portfolio',
  de: 'Portfolio', it: 'Portfolio', nl: 'Portfolio', pl: 'Portfolio',
  tr: 'Portfolyo', ru: 'Портфолио', uk: 'Портфоліо', ar: 'معرض الأعمال',
  ur: 'پورٹ فولیو', hi: 'पोर्टफ़ोलियो', id: 'Portofolio', vi: 'Hồ sơ tác phẩm',
}

export default function ShowcaseLabel() { return <>{label[useInterfaceLanguage()]}</> }
