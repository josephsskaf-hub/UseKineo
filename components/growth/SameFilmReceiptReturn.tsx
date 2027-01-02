'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { createClient } from '@/lib/supabase/client'
import { ehBlobDeVideo } from '@/lib/videoDownload'
import { abrirProximoEpisodio, useProximoEpisodioEmVoo, useProximoEpisodioVisto } from '@/lib/proximoEpisodioCliente'
import { paidEpisodeHref, readPaidEpisode, withPaidEpisode, type PaidEpisode } from '@/lib/growth/voltaEpisodio2212'

const text = {
  en: {
    title: 'Your film without the watermark',
    checking: 'Checking your receipt…',
    payment: 'Waiting for payment confirmation.',
    preparing: 'Your clean copy is being prepared.',
    minute: 'Preparing your film without the watermark, about a minute',
    saving: 'Downloading your MP4…',
    sent: 'Download started.',
    failed: 'We couldn’t retrieve the file. You can check again.',
    unavailable: 'This download is unavailable for this account.',
    again: 'Download MP4 again',
    check: 'Check again',
    library: 'Library',
    episode: 'Your next episode is written',
    open: 'Open this episode',
    opening: 'Opening…',
    review: 'We couldn’t open it for you. Here is the script to review:',
    create: 'Go to Create',
  },
  de: {
    title: 'Dein Film ohne Wasserzeichen',
    checking: 'Dein Beleg wird geprüft…',
    payment: 'Wir warten auf die Zahlungsbestätigung.',
    preparing: 'Deine Kopie ohne Wasserzeichen wird vorbereitet.',
    minute: 'Wir bereiten deinen Film ohne Wasserzeichen vor. Das dauert etwa eine Minute.',
    saving: 'Dein MP4 wird heruntergeladen…',
    sent: 'Download gestartet.',
    failed: 'Die Datei konnte nicht abgerufen werden. Versuche es erneut.',
    unavailable: 'Dieser Download ist für dieses Konto nicht verfügbar.',
    again: 'MP4 erneut herunterladen',
    check: 'Erneut prüfen',
    library: 'Bibliothek',
    episode: 'Deine nächste Folge ist geschrieben',
    open: 'Diese Folge öffnen',
    opening: 'Wird geöffnet…',
    review: 'Wir konnten die Folge nicht öffnen. Hier ist das Skript zum Prüfen:',
    create: 'Zum Erstellen',
  },
  fr: {
    title: 'Votre film sans filigrane',
    checking: 'Vérification du reçu…',
    payment: 'En attente de la confirmation du paiement.',
    preparing: 'Votre copie sans filigrane est en préparation.',
    minute: 'Nous préparons votre film sans filigrane. Comptez environ une minute.',
    saving: 'Téléchargement de votre MP4…',
    sent: 'Téléchargement lancé.',
    failed: 'Impossible de récupérer le fichier. Vous pouvez réessayer.',
    unavailable: 'Ce téléchargement est indisponible pour ce compte.',
    again: 'Télécharger à nouveau le MP4',
    check: 'Vérifier à nouveau',
    library: 'Bibliothèque',
    episode: 'Votre prochain épisode est écrit',
    open: 'Ouvrir cet épisode',
    opening: 'Ouverture…',
    review: 'Nous n’avons pas pu l’ouvrir. Voici le script à relire :',
    create: 'Aller à la création',
  },
  es: {
    title: 'Tu película sin marca de agua',
    checking: 'Comprobando tu recibo…',
    payment: 'Esperando la confirmación del pago.',
    preparing: 'Estamos preparando tu copia sin marca de agua.',
    minute: 'Estamos preparando tu película sin marca de agua. Tardará alrededor de un minuto.',
    saving: 'Descargando tu MP4…',
    sent: 'Descarga iniciada.',
    failed: 'No pudimos recuperar el archivo. Puedes volver a comprobarlo.',
    unavailable: 'Esta descarga no está disponible para esta cuenta.',
    again: 'Volver a descargar el MP4',
    check: 'Volver a comprobar',
    library: 'Biblioteca',
    episode: 'Tu próximo episodio está escrito',
    open: 'Abrir este episodio',
    opening: 'Abriendo…',
    review: 'No pudimos abrirlo. Este es el guion para revisar:',
    create: 'Ir a crear',
  },
  it: {
    title: 'Il tuo film senza filigrana',
    checking: 'Controllo della ricevuta…',
    payment: 'In attesa della conferma del pagamento.',
    preparing: 'Stiamo preparando la tua copia senza filigrana.',
    minute: 'Stiamo preparando il tuo film senza filigrana. Ci vorrà circa un minuto.',
    saving: 'Download del tuo MP4…',
    sent: 'Download avviato.',
    failed: 'Non siamo riusciti a recuperare il file. Puoi controllare di nuovo.',
    unavailable: 'Questo download non è disponibile per questo account.',
    again: 'Scarica di nuovo l’MP4',
    check: 'Controlla di nuovo',
    library: 'Libreria',
    episode: 'Il tuo prossimo episodio è scritto',
    open: 'Apri questo episodio',
    opening: 'Apertura…',
    review: 'Non siamo riusciti ad aprirlo. Ecco il copione da rivedere:',
    create: 'Vai a Crea',
  },
  ru: {
    title: 'Ваш фильм без водяного знака',
    checking: 'Проверяем чек…',
    payment: 'Ждём подтверждения оплаты.',
    preparing: 'Готовим вашу копию без водяного знака.',
    minute: 'Готовим ваш фильм без водяного знака. Это займёт около минуты.',
    saving: 'Скачиваем ваш MP4…',
    sent: 'Скачивание началось.',
    failed: 'Не удалось получить файл. Можно проверить ещё раз.',
    unavailable: 'Это скачивание недоступно для этого аккаунта.',
    again: 'Скачать MP4 ещё раз',
    check: 'Проверить снова',
    library: 'Библиотека',
    episode: 'Ваша следующая серия уже написана',
    open: 'Открыть эту серию',
    opening: 'Открываем…',
    review: 'Не удалось её открыть. Вот сценарий для проверки:',
    create: 'Перейти к созданию',
  },
  he: {
    title: 'הסרט שלכם בלי סימן מים',
    checking: 'בודקים את הקבלה…',
    payment: 'ממתינים לאישור התשלום.',
    preparing: 'העותק הנקי שלכם בהכנה.',
    minute: 'מכינים את הסרט שלכם ללא סימן מים. זה ייקח כדקה.',
    saving: 'מורידים את ה-MP4 שלכם…',
    sent: 'ההורדה התחילה.',
    failed: 'לא הצלחנו להביא את הקובץ. אפשר לבדוק שוב.',
    unavailable: 'ההורדה הזו לא זמינה לחשבון הזה.',
    again: 'להוריד שוב את ה-MP4',
    check: 'לבדוק שוב',
    library: 'ספרייה',
    episode: 'הפרק הבא שלכם כבר כתוב',
    open: 'לפתוח את הפרק הזה',
    opening: 'פותח…',
    review: 'לא הצלחנו לפתוח אותו. הנה התסריט לבדיקה:',
    create: 'מעבר ליצירה',
  },
  nl: {
    title: 'Je film zonder watermerk',
    checking: 'Je bon wordt gecontroleerd…',
    payment: 'Wachten op bevestiging van de betaling.',
    preparing: 'Je kopie zonder watermerk wordt voorbereid.',
    minute: 'We maken je film zonder watermerk klaar. Dit duurt ongeveer een minuut.',
    saving: 'Je MP4 wordt gedownload…',
    sent: 'Download gestart.',
    failed: 'We konden het bestand niet ophalen. Je kunt het opnieuw controleren.',
    unavailable: 'Deze download is niet beschikbaar voor dit account.',
    again: 'MP4 opnieuw downloaden',
    check: 'Opnieuw controleren',
    library: 'Bibliotheek',
    episode: 'Je volgende aflevering is geschreven',
    open: 'Deze aflevering openen',
    opening: 'Openen…',
    review: 'We konden de aflevering niet openen. Hier is het script om te bekijken:',
    create: 'Naar maken',
  },
  pl: {
    title: 'Twój film bez znaku wodnego',
    checking: 'Sprawdzamy potwierdzenie płatności…',
    payment: 'Czekamy na potwierdzenie płatności.',
    preparing: 'Przygotowujemy Twoją kopię bez znaku wodnego.',
    minute: 'Przygotowujemy Twój film bez znaku wodnego. Zajmie to około minuty.',
    saving: 'Pobieramy Twój MP4…',
    sent: 'Pobieranie rozpoczęte.',
    failed: 'Nie udało się pobrać pliku. Możesz sprawdzić ponownie.',
    unavailable: 'To pobieranie jest niedostępne dla tego konta.',
    again: 'Pobierz MP4 ponownie',
    check: 'Sprawdź ponownie',
    library: 'Biblioteka',
    episode: 'Twój następny odcinek jest już napisany',
    open: 'Otwórz ten odcinek',
    opening: 'Otwieramy…',
    review: 'Nie udało się go otworzyć. Oto scenariusz do sprawdzenia:',
    create: 'Przejdź do tworzenia',
  },
  pt: {
    title: 'Seu filme sem marca d’água',
    checking: 'Conferindo seu recibo…',
    payment: 'Aguardando a confirmação do pagamento.',
    preparing: 'Estamos preparando sua cópia sem marca d’água.',
    minute: 'Preparando seu filme sem marca d’água. Leva cerca de um minuto.',
    saving: 'Baixando seu MP4…',
    sent: 'Download iniciado.',
    failed: 'Não conseguimos buscar o arquivo. Você pode conferir de novo.',
    unavailable: 'Este download não está disponível para esta conta.',
    again: 'Baixar o MP4 de novo',
    check: 'Conferir de novo',
    library: 'Biblioteca',
    episode: 'Seu próximo episódio já está escrito',
    open: 'Abrir este episódio',
    opening: 'Abrindo…',
    review: 'Não conseguimos abrir o episódio. Este é o roteiro para você revisar:',
    create: 'Ir para criar',
  },
}
type ReceiptState = 'checking' | 'payment' | 'preparing' | 'saving' | 'sent' | 'failed' | 'unavailable'

function privateFileHref(value: unknown, owner: string) {
  if (typeof value !== 'string' || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null
  try {
    const url = new URL(value)
    const parts = url.pathname.split('/')
    return url.protocol === 'https:' && url.origin === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin &&
      url.pathname.startsWith('/storage/v1/object/sign/') && parts.at(-2) === owner &&
      parts.at(-1)?.endsWith('.mp4') && url.searchParams.has('token') ? url.href : null
  } catch { return null }
}

// This return has its own receipt and never reads the shared legacy watermark draft.
export default function SameFilmReceiptReturn({ owner, video, session, enabled }: {
  owner: string; video: string; session: string; enabled: boolean
}) {
  const language = useInterfaceLanguage()
  const spoken = useInterfaceLanguage('avisos').toLowerCase().split('-')[0]
  const t = Object.hasOwn(text, spoken) ? text[spoken as keyof typeof text] : text.en
  const valid = enabled && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(video) && /^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(session)
  const [state, setState] = useState<ReceiptState>(valid ? 'checking' : 'unavailable')
  const [attempt, setAttempt] = useState(0)
  const [delayed, setDelayed] = useState(false)
  const [onDemand, setOnDemand] = useState(false)
  const [refused, setRefused] = useState(false)
  const [saved, setSaved] = useState<PaidEpisode | null>(null)
  // Only after the clean copy of this film, for this account, reached the person.
  const episode = valid && state === 'sent' ? saved : null
  const opening = useProximoEpisodioEmVoo() === video
  useProximoEpisodioVisto('receipt_return', episode ? 1 : 0, video)

  useEffect(() => { setSaved(valid ? readPaidEpisode(owner, video) : null) }, [valid, owner, video])

  useEffect(() => {
    if (!valid) return
    const { auth } = createClient()
    const controller = new AbortController()
    const { signal } = controller
    let next: ReturnType<typeof setTimeout> | undefined
    let limit: ReturnType<typeof setTimeout> | undefined
    function stop(status: ReceiptState) {
      controller.abort()
      clearTimeout(next)
      clearTimeout(limit)
      setState(status)
    }
    const { data: { subscription } } = auth.onAuthStateChange((event, active) => {
      if (event === 'SIGNED_OUT' || active?.user.id !== owner) stop('unavailable')
    })
    async function sameOwner() {
      if (signal.aborted) return false
      const {data, error} = await auth.getUser()
      if (signal.aborted) return false
      if (error || data.user?.id !== owner) { stop('unavailable'); return false }
      return true
    }
    async function receive() {
      try {
        if (!await sameOwner()) return
        const response = await fetch('/api/compose/clean-copy', {
          method: 'POST', credentials: 'same-origin', cache: 'no-store', signal,
          headers: { 'Content-Type':'application/json' }, body: JSON.stringify({ session_id: session }),
        })
        const receipt = await response.json()
        if (signal.aborted) return
        if (response.status >= 500 && receipt?.retry_after_ms) {
          next = setTimeout(() => { void receive() }, 3000)
          return
        }
        if (response.status === 202 && (receipt?.status === 'awaiting_payment' || receipt?.status === 'pending')) {
          if (receipt.delayed) {
            setDelayed(true)
          }
          setOnDemand(receipt.on_demand === true)
          setState(receipt.status === 'awaiting_payment' ? 'payment' : 'preparing')
          const delay = Number.isFinite(receipt.retry_after_ms) ? Math.min(15000, Math.max(1000, receipt.retry_after_ms)) : 5000
          next = setTimeout(() => { void receive() }, receipt.delayed ? 60000 : delay)
          return
        }
        if (response.status !== 200 || receipt?.video_id !== video) {
          stop(response.status >= 500 ? 'failed' : 'unavailable')
          return
        }
        const href = privateFileHref(receipt.url, owner)
        if (!href || !await sameOwner()) { if (!signal.aborted) stop('unavailable'); return }
        setState('saving')
        const file = await fetch(href, { credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', redirect:'error', signal })
        if (!file.ok) throw new Error('Clean file unavailable')
        const blob = await file.blob()
        const name = 'kineo-' + video + '.mp4'
        if (!blob.size || !ehBlobDeVideo(blob.type, name)) throw new Error('Invalid clean file')
        if (!await sameOwner()) return
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = name
        document.body.appendChild(link)
        try { link.click() } finally { link.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000) }
        stop('sent')
      } catch { if (!signal.aborted) next = setTimeout(() => { void receive() }, 3000) }
    }
    setDelayed(false)
    setState('checking')
    limit = setTimeout(() => { setDelayed(true); stop('failed') }, 120000)
    void receive()
    return () => { controller.abort(); clearTimeout(next); clearTimeout(limit); subscription.unsubscribe() }
  }, [valid, owner, video, session, attempt])

  return <main className="mx-auto my-10 w-full max-w-lg p-4" data-same-film-return="">
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 text-[var(--text)]">
      <h1 className="text-xl font-bold">{t.title}</h1>
      <p className="my-4 text-sm" role="status" aria-live="polite">{delayed && (state === 'preparing' || state === 'failed') ? "Your film without the watermark is taking longer than usual. We'll email you as soon as it's ready." : t[!valid ? 'unavailable' : onDemand && state === 'preparing' ? 'minute' : state]}</p>
      {valid && (state === 'failed' || state === 'sent') && <button type="button" className={episode ? 'mb-4 block min-h-11 rounded-xl border border-[var(--border)] px-4 py-3 font-semibold' : 'mb-4 block rounded-xl bg-[var(--accent)] px-4 py-3 font-semibold text-[var(--bg)]'} onClick={() => setAttempt(n => n + 1)}>{state === 'sent' ? t.again : t.check}</button>}
      {episode && <div className="mb-4 border-t border-[var(--border)] pt-4" data-paid-episode="">
        <p className="text-sm">{t.episode}</p>
        <h2 className="my-2 text-lg font-bold" style={{ overflowWrap: 'anywhere' }}>{episode.title}</h2>
        {refused ? <>
          <p className="my-2 text-sm">{t.review}</p>
          <p className="my-4 text-sm" data-paid-script="" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{episode.script}</p>
          <Link className="text-sm underline" href="/studio/create">{t.create}</Link>
        </> : <button type="button" disabled={opening} aria-busy={opening} className="block min-h-11 rounded-xl bg-[var(--accent)] px-4 py-3 font-semibold text-[var(--bg)] disabled:opacity-60"
          onClick={() => {
            const whole = paidEpisodeHref(video, episode, language)
            if (!whole) { setRefused(true); return }
            void abrirProximoEpisodio({ surface: 'receipt_return', videoId: video, fallbackHref: whole, language,
            episodio: episode, somenteEsteEpisodio: true, navegar: href => window.location.assign(withPaidEpisode(href, episode)) }).then(href => { if (!href) setRefused(true) }) }}>{opening ? t.opening : t.open}</button>}
      </div>}
      <Link className="text-sm underline" href="/library">{t.library}</Link>
    </section>
  </main>
}
