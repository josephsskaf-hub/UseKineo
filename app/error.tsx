'use client'

import { useEffect } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import PageRecovery from '@/components/PageRecovery2912'
import { contarQuebra2912, recuperarDom3012 } from '@/lib/quebra2912'

export default function Error({ error, reset }: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const actor = useAccountActor()
  const language = useInterfaceLanguage('avisos')
  useEffect(() => {
    console.error('[kineo-error-boundary]', error?.digest || '', error)
    contarQuebra2912('pagina', error)
    recuperarDom3012(error)
  }, [error])

  return <PageRecovery language={language} actor={actor} reset={reset} digest={error.digest} />
}
