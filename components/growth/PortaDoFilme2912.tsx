'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { FILM_COMPLETE_TARGET_SECONDS, FILM_COMPLETE_VERSION, filmReadyOfferMetadata } from '@/lib/growth/filmComplete'
import { continuacaoCopy } from '@/lib/growth/continuacaoCopy2412'
import { sameFilmCopy } from '@/lib/growth/ofertaMesmoFilme0712'
import { openFilmCheckout } from '@/lib/growth/openFilmCheckout2312'
import { filmSaveError } from '@/lib/growth/filmSaveError'
import { portaCheckoutHref, portaFilmTitle } from '@/lib/growth/portaCheckout2912'
import { portaCopy } from '@/lib/growth/portaCopy2912'
import { portaOferta, portaTime } from '@/lib/growth/portaOferta2912'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import type { EstadoDaContinuacao } from './ContinuacaoDoFilme'
import type { useSameFilmQuote } from './useSameFilmQuote'
import { usePortaFotos } from './usePortaFotos2912'

type Props = {
  videoId: string; seconds: number | null; texto: EstadoDaContinuacao
  quote: ReturnType<typeof useSameFilmQuote>; regra: RegraDoCredito; afterCheckout: boolean
  title: string; button: string
}

export default function PortaDoFilme({ videoId, seconds, texto, quote, regra, afterCheckout, title, button }: Props) {
  const language = useInterfaceLanguage('avisos')
  const he = language === 'he'
  const t = portaCopy(language)
  const labels = sameFilmCopy(language, quote.region, quote.currency, 0, regra)
  const pictures = usePortaFotos(videoId, texto.state === 'ready')
  const { cover, photos, loaded, count } = pictures
  const done = Math.round(Number(cover?.seconds || seconds))
  const length = FILM_COMPLETE_TARGET_SECONDS
  const story = he
    ? { next: 'הסצנה הבאה', then: 'בהמשך', end: 'הסיום', writing: 'המשך הסיפור בכתיבה' }
    : continuacaoCopy(language, done, length)
  const scenes = [story.next, story.then, story.end]
  const discounted = quote.remaining() > 0
  const price = quote.confirmed && quote.currency ? portaOferta(quote.currency, quote.region, discounted, regra) : null
  const isolate = (money: string) => he ? '\u2066' + money + '\u2069' : money
  const today = price && t.today.replace('{price}', isolate(price.today))
  const then = price && t.then.replace('{price}', isolate(price.renewal))
  const [brokenCover, setBrokenCover] = useState(false)
  const [paying, setPaying] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const opened = useRef<number | null>(null)
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const request = useRef<AbortController | null>(null)
  const heading = useId()

  useEffect(() => {
    const returned = () => setPaying(false)
    window.addEventListener('pageshow', returned)
    return () => { window.removeEventListener('pageshow', returned); clearTimeout(reset.current); request.current?.abort() }
  }, [])

  const detail = () => ({
    door: true, version: FILM_COMPLETE_VERSION, source_video_id: videoId, video_id: videoId,
    surface: 'film_ready', after_checkout: afterCheckout, continuation: texto.state,
    photos_ready: count === 3, photo_count: count, first_month: discounted,
    target_seconds: length, ...filmReadyOfferMetadata(),
  })
  const elapsed = () => Math.max(0, Math.round((performance.now() - (opened.current ?? performance.now())) / 100) / 10)
  function open() {
    const modal = dialog.current
    if (!modal || modal.open) return
    pictures.markSeen()
    setSaveFailed(false)
    void trackEvent('film15_full_offer_clicked', { ...detail(), direct: false })
    modal.showModal()
    modal.scrollTop = 0
    opened.current = performance.now()
    void trackEvent('film15_door_viewed', detail())
  }
  function stopCheckout() {
    request.current?.abort()
    request.current = null
    clearTimeout(reset.current)
    setPaying(false)
  }
  function close() {
    stopCheckout()
    dialog.current?.close()
  }
  function closed() {
    if (opened.current === null) return
    stopCheckout()
    void trackEvent('film15_door_closed', { ...detail(), seconds: elapsed() })
    opened.current = null
    trigger.current?.focus({ preventScroll: true })
  }
  function pay() {
    // A tab can wake up between the deadline and the hook's next tick.
    if (paying || !price || opened.current === null) return
    if (discounted && quote.remaining() <= 0) { quote.retry(); return }
    const launch = new AbortController()
    request.current = launch
    setSaveFailed(false)
    setPaying(true)
    void trackEvent('film15_door_pay_clicked', { ...detail(), seconds: elapsed() })
    void openFilmCheckout(portaCheckoutHref(videoId, language), launch.signal).then(result => {
      if (launch.signal.aborted) return
      if (result === 'failed') {
        setSaveFailed(true)
        setPaying(false)
      } else reset.current = setTimeout(() => setPaying(false), 5500)
    })
  }

  const billing = price && <div className="pf-price"><strong>{today}</strong> <span>{then}</span></div>
  const film = portaFilmTitle(cover?.title, language)
  return (
    <section className="pf-card" ref={pictures.card} lang={language} dir={he ? 'rtl' : 'ltr'}>
      <h3>{he ? 'הגרסה המלאה של הסרט' : title}</h3>
      {texto.state === 'ready' && <ol className="pf-strip">
        {texto.scenes.map((line, i) => {
          const url = photos[i]
          return <li key={i}>
            {url && <img alt="" referrerPolicy="no-referrer" src={url} onLoad={() => pictures.onLoad(i, url)} onError={() => pictures.onError(i)} />}
            <span><small>{scenes[i]}</small><span dir="auto">{line}</span></span>
          </li>
        })}
      </ol>}
      {billing}
      <button type="button" ref={trigger} className="pf-open" aria-haspopup="dialog" data-cta-primario="" onClick={open}>
        {he ? `יצירת הסרט באורך ${length} שניות` : button}
      </button>
      <dialog className="pf-door" ref={dialog} aria-labelledby={heading} onClose={closed} onCancel={stopCheckout}
        onClick={e => { if (e.target === e.currentTarget) close() }}>
        <div className="pf-inner">
          <header>
            <div className="pf-cover">
              {cover?.poster && !brokenCover
                ? <img src={cover.poster} alt="" referrerPolicy="no-referrer" onError={() => setBrokenCover(true)} />
                : cover?.src ? <video src={cover.src + '#t=0.1'} preload="metadata" playsInline muted aria-hidden="true" /> : null}
            </div>
            <div className="pf-name">
              {done > 0 && <div className="pf-done"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m2 8 4 4 8-8" /></svg><bdi dir="ltr">{portaTime(done)}</bdi> {t.done}</div>}
              <h2 id={heading} dir="auto">{film}</h2>
            </div>
            <button type="button" className="pf-close" aria-label={labels.close} onClick={close}>
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5" /></svg>
            </button>
          </header>

          {texto.state === 'writing' && <p role="status" className="pf-writing">{story.writing}…</p>}
          {texto.state === 'none' && texto.retry && <div role="status">
            <button type="button" className="pf-retry" onClick={texto.retry}>{t.retryScenes}</button>
          </div>}
          {texto.state === 'ready' && <ol className="pf-scenes">
            {texto.scenes.map((line, i) => <li key={i} data-photo={!!loaded[i]}>
              {loaded[i] && <img alt="" src={loaded[i]!} referrerPolicy="no-referrer" onError={() => pictures.onError(i)} />}
              <div><small><bdi>0{i + 1}</bdi> {scenes[i]}</small><p dir="auto">{line}</p></div>
            </li>)}
          </ol>}

          <footer>
            <div className="pf-details">
              <p className="pf-film">{t.film}</p>
              {price?.extra && <p>{t.extra}</p>}
              {price ? <div className="pf-terms" aria-live="polite"><bdi>{labels.plan}</bdi>{billing}</div> :
                <p role="status">{quote.ready ? t.failed : t.checking}</p>}
              <p className="pf-keep">{t.keep}</p>
              <p className="pf-refund">{t.refund}</p>
            </div>
            <div className="pf-actions">
              {saveFailed && <p role="alert">{filmSaveError[language]}</p>}
              {price ? <button type="button" className="pf-pay" disabled={paying} aria-busy={paying} onClick={pay}>
                {paying ? (he ? 'פתיחת התשלום…' : labels.pending) : <>{t.pay} · {today}</>}
              </button> : quote.ready && <button className="pf-pay" type="button" onClick={quote.retry}>{labels.retry}</button>}
              <a href={portaCheckoutHref(videoId, language, true)} onClick={stopCheckout}>{labels.plans}</a>
            </div>
          </footer>
        </div>
      </dialog>
    </section>
  )
}
