'use client'

import { useMensagem } from '@/components/Maestro2912'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { QUALITY_REFUNDS_2712 } from '@/lib/qualityRefunds2712'
import type { MenuLanguage } from '@/lib/ui/interfaceLanguage'

type Receipt = { videoId: string; credits: number }
type Props = { ownerId: string } & (
  | { videoId: string; balance?: false }
  | { balance: true; videoId?: never }
)

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// O servidor entrega primeiro a confirmação mais recente. Nunca somar, deduzir
// pelo saldo ou substituir um filme sem comprovante pelo de outro lançamento.
function confirmedReceipt(payload: unknown, videoId: string | null): Receipt | null {
  if (!payload || typeof payload !== 'object' || !('refunds' in payload) || !Array.isArray(payload.refunds)) return null
  const seen = new Set<string>()
  let selected: Receipt | null = null
  for (const row of payload.refunds) {
    if (!row || typeof row.videoId !== 'string' || !uuid.test(row.videoId) ||
        !Number.isSafeInteger(row.credits) || row.credits <= 0) return null
    const id = row.videoId.toLowerCase()
    if (seen.has(id)) return null
    seen.add(id)
    if (!selected && (videoId === null || videoId === id)) selected = { videoId: id, credits: row.credits }
  }
  return selected
}

function copy(language: MenuLanguage, credits: number): [string, string] {
  const n = credits.toLocaleString(language)
  const one = credits === 1
  switch (language) {
    case 'es': return [`Este vídeo no salió bien, así que te devolvimos ${n} ${one ? 'crédito' : 'créditos'}.`, 'Ver vídeo']
    case 'de': return [`Dieser Film ist nicht gelungen. Wir haben dir ${n} ${one ? 'Credit' : 'Credits'} zurückgegeben.`, 'Film ansehen']
    case 'fr': return [`Ce film n’était pas à la hauteur. Nous vous avons rendu ${n} ${one ? 'crédit' : 'crédits'}.`, 'Voir le film']
    case 'it': return [`Questo film non è riuscito bene. Ti abbiamo restituito ${n} ${one ? 'credito' : 'crediti'}.`, 'Guarda il film']
    case 'ru': {
      const form = new Intl.PluralRules('ru').select(credits)
      return [`Фильм не удался, поэтому мы вернули вам ${n} ${form === 'one' ? 'кредит' : form === 'few' ? 'кредита' : 'кредитов'}.`, 'Смотреть фильм']
    }
    case 'he': return [`הסרט הזה לא יצא טוב, אז החזרנו לך ${one ? 'קרדיט אחד' : n + ' קרדיטים'}.`, 'לצפייה בסרט']
    case 'nl': return [`Deze film is niet goed gelukt. We hebben je ${n} ${one ? 'credit' : 'credits'} teruggegeven.`, 'Film bekijken']
    case 'pl': {
      const form = new Intl.PluralRules('pl').select(credits)
      return [`Ten film się nie udał, więc zwróciliśmy Ci ${n} ${one ? 'kredyt' : form === 'few' ? 'kredyty' : 'kredytów'}.`, 'Obejrzyj film']
    }
    case 'pt': return [`Este filme não ficou bom, então devolvemos ${n} ${one ? 'crédito' : 'créditos'} para você.`, 'Ver filme']
    default: return [`This one didn't come out right, so we gave your ${n} ${one ? 'credit' : 'credits'} back.`, 'View film']
  }
}

export default function QualityRefundNotice2712(props: Props) {
  if (!QUALITY_REFUNDS_2712 || typeof props.ownerId !== 'string' || !uuid.test(props.ownerId)) return null
  if (props.balance !== true && (typeof props.videoId !== 'string' || !uuid.test(props.videoId))) return null
  return <OwnerReceipt {...props} />
}

function OwnerReceipt(props: Props) {
  const actor = useAccountActor()
  if (actor !== props.ownerId) return null
  const videoId = props.balance === true ? null : props.videoId.toLowerCase()
  // Desmonta a leitura e o resultado anterior na troca de conta, filme ou destino.
  return <Notice key={actor + '/' + (videoId ?? 'balance')} ownerId={actor} videoId={videoId} />
}

function Notice({ ownerId, videoId }: { ownerId: string; videoId: string | null }) {
  const language = useInterfaceLanguage('avisos')
  const [lido, concluir] = useState(false)
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  useEffect(() => {
    let pending: AbortController | undefined
    function clear() {
      pending?.abort()
      setReceipt(null)
    }
    async function read() {
      clear()
      if (document.visibilityState === 'hidden') return
      const controller = new AbortController()
      pending = controller
      try {
        const response = await fetch('/api/quality-refunds', {
          method: 'GET', credentials: 'same-origin', cache: 'no-store', redirect: 'error',
          headers: { 'X-Kineo-Owner': ownerId, ...(videoId ? { 'X-Kineo-Film': videoId } : {}) }, signal: controller.signal,
        })
        if (!response.ok || controller.signal.aborted) return
        const result = confirmedReceipt(await response.json(), videoId)
        if (!controller.signal.aborted) setReceipt(result)
      } catch { /* Sem confirmação não se anuncia devolução. */ }
      finally { if (!controller.signal.aborted) concluir(true) }
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) void read()
    }
    void read()
    document.addEventListener('visibilitychange', read)
    window.addEventListener('pagehide', clear)
    window.addEventListener('pageshow', restore)
    return () => {
      pending?.abort()
      document.removeEventListener('visibilitychange', read)
      window.removeEventListener('pagehide', clear)
      window.removeEventListener('pageshow', restore)
    }
  }, [ownerId, videoId])

  useMensagem('dinheiro', lido ? !!receipt : 'aguarde')
  if (!receipt) return null
  const [message, view] = copy(language, receipt.credits)
  return (
    <div role="status" data-clarity-mask="true" dir={language === 'he' ? 'rtl' : 'ltr'}
      style={{ boxSizing: 'border-box', marginBlock: 12, padding: '10px 12px', borderRadius: 10,
        background: 'rgba(66, 179, 128, .10)', border: '1px solid rgba(66, 179, 128, .35)',
        fontSize: '0.925rem', lineHeight: 1.45, textAlign: 'start', overflowWrap: 'anywhere' }}>
      {message}
      {videoId === null && <> <a href={'/library?v=' + encodeURIComponent(receipt.videoId)}
        style={{ color: 'inherit', textDecoration: 'underline', fontWeight: 600 }}>{view}</a></>}
    </div>
  )
}
