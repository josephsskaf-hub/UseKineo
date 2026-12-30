'use client'

import { useEffect, useState } from 'react'
import PageRecovery from '@/components/PageRecovery2912'
import { INTERFACE_LANGUAGE_KEY, interfaceLanguageIsRtl, preferredInterface, type MenuLanguage } from '@/lib/ui/interfaceLanguage'
import { observarTelasAntigas } from '@/lib/alarmeTelasAntigas2912'
import { contarQuebra2912, recuperarDom3012 } from '@/lib/quebra2912'

export default function GlobalError({ error, reset }: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const [language, setLanguage] = useState<MenuLanguage>('en')
  useEffect(observarTelasAntigas, [])
  useEffect(() => {
    contarQuebra2912('geral', error)
    recuperarDom3012(error)
  }, [error])
  useEffect(() => {
    try { setLanguage(preferredInterface(localStorage.getItem(INTERFACE_LANGUAGE_KEY))) } catch { /* English */ }
  }, [])

  return (
    <html lang={language} dir={interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Kineo</title>
      </head>
      <body style={{ margin: 0, background: '#08080a' }}>
        <PageRecovery language={language} reset={reset} digest={error.digest} />
      </body>
    </html>
  )
}
