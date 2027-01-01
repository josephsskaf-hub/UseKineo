'use client'

import { PayPalButton, PayPalNotice, usePayPalScreen } from '@/components/billing/PayPalButton0101'
import { starterTerms } from '@/lib/billing/planTerms'
import { useEffect, useId, useRef, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { FILM_COMPLETE_TARGET_SECONDS, FILM_COMPLETE_VERSION, filmReadyOfferMetadata } from '@/lib/growth/filmComplete'
import { continuacaoCopy } from '@/lib/growth/continuacaoCopy2412'
import { sameFilmCopy } from '@/lib/growth/ofertaMesmoFilme0712'
import { openFilmCheckout } from '@/lib/growth/openFilmCheckout2312'
import { filmSaveError } from '@/lib/growth/filmSaveError'
import { portaCheckoutHref, portaFilmTitle } from '@/lib/growth/portaCheckout2912'
import { portaCopy } from '@/lib/growth/portaCopy2912'
import { filmPlanCopy } from '@/lib/growth/filmPlanCopy0101'
import { monthlyFilms, nextMonthlyDate, portaOferta, portaTime } from '@/lib/growth/portaOferta2912'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701'
import type { EstadoDaContinuacao } from './ContinuacaoDoFilme'
import type { useSameFilmQuote } from './useSameFilmQuote'
import { usePortaFotos } from './usePortaFotos2912'
import { comecoDoFinal3112 } from '@/lib/storyboard3112'
import { deviceCopy, type SecondOrder } from '@/lib/growth/segundoFilme0101'
import { portaPlanNotice, portaPlansHref } from '@/lib/growth/portaCheckout2912'

type Props = {
  videoId: string; seconds: number | null; texto: EstadoDaContinuacao
  quote: ReturnType<typeof useSameFilmQuote>; regra: RegraDoCredito; afterCheckout: boolean
  title: string; button: string
  second?: SecondOrder
  differentFilm?: React.ReactNode
  dismiss?: () => void
}

export default function PortaDoFilme({ videoId, seconds, texto, quote, regra, afterCheckout, title, button, second, dismiss, differentFilm }: Props) {
  const language = useInterfaceLanguage('avisos')
  const he = language === 'he'
  const rtl = interfaceLanguageIsRtl(language)
  const t = portaCopy(language)
  const plan = filmPlanCopy(language)
  const [short, long] = monthlyFilms('starter', regra)
  const labels = { ...sameFilmCopy(language, quote.region, quote.currency, 0, regra), ...t }
  const pictures = usePortaFotos(videoId, !second && texto.state === 'ready')
  const { cover, photos } = pictures
  const loaded = second ? [second.photo] : pictures.loaded
  const count = second ? Number(!!second.photo) : pictures.count
  const done = Math.round(Number(cover?.seconds || seconds))
  const length = FILM_COMPLETE_TARGET_SECONDS
  const story = he
    ? { next: 'הסצנה הבאה', then: 'בהמשך', end: 'הסיום', writing: 'המשך הסיפור בכתיבה' }
    : continuacaoCopy(language, done, length)
  const scenes = [story.next, story.then, story.end]
  // The ending only begins here, as on the waiting screen. How it closes is for the film.
  const lines = second ? second.scenes : texto.scenes.map((line, i) => i === texto.scenes.length - 1 ? comecoDoFinal3112(line) : line)
  const confirmed = quote.confirmed && !!quote.currency
  const renewalDate = confirmed && nextMonthlyDate(quote.nowMs, language)
  const discounted = confirmed && quote.remaining() > 0
  const price = portaOferta(quote.currency ?? 'usd', quote.region, discounted ? quote.percentOff : 0, regra)
  const isolate = (money: string) => rtl ? '\u2066' + money + '\u2069' : money
  const today = (confirmed ? t.today : t.reference).replace('{price}', isolate(price.today))
  const then = confirmed ? t.then.replace('{price}', isolate(price.renewal)) : t.final
  const [brokenCover, setBrokenCover] = useState(false)
  const [paying, setPaying] = useState(false)
  const [compact, setCompact] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const opened = useRef<number | null>(null)
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const request = useRef<AbortController | null>(null)
  const heading = useId()
  const paypal = usePayPalScreen()
  useEffect(() => { if (second) open() }, [second?.id])

  useEffect(() => {
    const returned = (event: PageTransitionEvent) => { if (event.persisted) stopCheckout() }
    window.addEventListener('pageshow', returned)
    return () => { window.removeEventListener('pageshow', returned); clearTimeout(reset.current); request.current?.abort() }
  }, [])

  const detail = () => ({
    door: true, version: FILM_COMPLETE_VERSION, source_video_id: videoId, video_id: videoId,
    surface: second ? 'second_film' : 'film_ready', after_checkout: afterCheckout, continuation: texto.state,
    ...(second ? { origin: 'second_film', film_complete_id: second.id } : {}),
    photos_ready: count === 3, photo_count: count, first_month: discounted,
    target_seconds: length, ...filmReadyOfferMetadata(),
  })
  const elapsed = () => Math.max(0, Math.round((performance.now() - (opened.current ?? performance.now())) / 100) / 10)
  function open() {
    const modal = dialog.current
    if (!modal || modal.open) return
    if (!second) pictures.markSeen()
    setSaveFailed(false)
    if (!second) void trackEvent('film15_full_offer_clicked', { ...detail(), direct: false })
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
    if (differentFilm && !second) setCompact(true)
    trigger.current?.focus({ preventScroll: true })
    dismiss?.()
  }
  function pay() {
    // A tab can wake up between the deadline and the hook's next tick.
    if (request.current || opened.current === null) return
    if (discounted && quote.remaining() <= 0) { quote.retry(); return }
    const launch = new AbortController()
    request.current = launch
    setSaveFailed(false)
    setPaying(true)
    void trackEvent('film15_door_pay_clicked', { ...detail(), seconds: elapsed() })
    const href = second ? `/api/film-complete/checkout?intent=${second.id}&door=2912&ui_lang=${language}` : portaCheckoutHref(videoId, language)
    void openFilmCheckout(href, launch.signal).then(result => {
      if (launch.signal.aborted) return
      if (result === 'failed') {
        setSaveFailed(true)
        stopCheckout()
      } else reset.current = setTimeout(stopCheckout, 5500) // Until then, closing can still call off the form.
    })
  }

  const terms = language === 'en' && confirmed ? starterTerms(price.today, price.renewal, price.credits, price.cost) : null
  const billing = terms ? <div className="pf-price pf-subscription">
    <b>{terms.heading}</b><strong>{terms.amount}</strong><span>{terms.includes}</span>
  </div> : <div className="pf-price"><strong>{today}</strong> <span>{then}</span></div>
  const film = portaFilmTitle(cover?.title, language)
  return (
    <section className="pf-card" ref={second ? undefined : pictures.card} lang={language} dir={rtl ? 'rtl' : 'ltr'}>
      {!second && <>
      {!compact && <>
      <h3>{he ? 'הגרסה המלאה של הסרט' : title}</h3>
      {texto.state === 'ready' && <ol className="pf-strip">
        {lines.map((line, i) => {
          const url = photos[i]
          return <li key={i}>
            {url && <img alt="" referrerPolicy="no-referrer" src={url} onLoad={() => pictures.onLoad(i, url)} onError={() => pictures.onError(i)} />}
            <span><small>{scenes[i]}</small><span dir="auto">{line}</span></span>
          </li>
        })}
      </ol>}
      {billing}
      </>}
      <button type="button" ref={trigger} className={compact ? 'sf-reopen' : 'pf-open'} aria-haspopup="dialog" data-cta-primario="" onClick={open}>
        {compact ? 'See the full version again' : he ? `יצירת הסרט באורך ${length} שניות` : button}
      </button>
      {!compact && differentFilm}
      </>}
      {paypal && <PayPalNotice door second={second?.id} />}
      <dialog className="pf-door" data-second={second ? '' : undefined} ref={dialog} aria-labelledby={heading} onClose={closed} onCancel={stopCheckout}
        onClick={e => { if (e.target === e.currentTarget) close() }}>
        <div className="pf-inner">
          <header>
            {!second && <div className="pf-cover">
              {cover?.poster && !brokenCover
                ? <img src={cover.poster} alt="" referrerPolicy="no-referrer" onError={() => setBrokenCover(true)} />
                : cover?.src ? <video src={cover.src + '#t=0.1'} preload="metadata" playsInline muted aria-hidden="true" /> : null}
            </div>}
            <div className="pf-name">
              {second ? <p className="sf-idea" dir="auto" title={second.idea}>{second.idea}</p> :
                done > 0 && <div className="pf-done"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m2 8 4 4 8-8" /></svg><bdi dir="ltr">{portaTime(done)}</bdi> {t.done}</div>}
              <h2 id={heading} dir="auto">{second?.title ?? film}</h2>
            </div>
            <button type="button" className="pf-close" aria-label={labels.close} onClick={close}>
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5" /></svg>
            </button>
          </header>

          {second?.device && <p className="sf-device">{deviceCopy(second.device)}</p>}
          {texto.state === 'writing' && <p role="status" className="pf-writing">{story.writing}…</p>}
          {texto.state === 'none' && texto.retry && <div role="status">
            <button type="button" className="pf-retry" onClick={texto.retry}>{t.retryScenes}</button>
          </div>}
          {texto.state === 'ready' && <ol className="pf-scenes">
            {lines.map((line, i) => <li key={i} data-photo={!!loaded[i]}>
              {loaded[i] && <img alt="" src={loaded[i]!} referrerPolicy="no-referrer" onError={() => { if (!second) pictures.onError(i) }} />}
              <div><small><bdi>0{i + 1}</bdi> {second ? null : scenes[i]}</small><p dir="auto" title={line}>{line}</p></div>
            </li>)}
          </ol>}

          <footer>
            <div className="pf-details">
              <p className="pf-film">{t.film}</p>
              {second && <p>{portaPlanNotice(language)}</p>}
              {price.extra && <p>{t.extra}</p>}
              <div className="pf-terms" aria-live="polite">{!terms && <bdi>{labels.plan}</bdi>}{billing}</div>
              {renewalDate && <p className="pf-date">{plan.renews} <bdi>{renewalDate}</bdi></p>}
              <div className="pf-capacity">
                <span>{plan.capacity}</span>
                <strong><bdi dir="ltr">{short}</bdi> {plan.or} <bdi dir="ltr">{long}</bdi></strong>
              </div>
              <p className="pf-keep">{t.keep}</p>
              <p className="pf-refund">{t.refund}</p>
            </div>
            <div className="pf-actions">
              {saveFailed && <p role="alert">{filmSaveError[language]}</p>}
              <button type="button" className="pf-pay" disabled={paying || (!!second && !confirmed)} aria-busy={paying} onClick={pay}>
                {paying ? (he ? 'פתיחת התשלום…' : labels.pending) : `${second ? 'Film it' : t.pay} · ${today}`}
              </button>
              {paypal && confirmed && (quote.currency === 'usd' || paypal.usdFirst) && <PayPalButton audience={paypal} tier="starter" billing="monthly"
                rule={regra} first={price.first} full={price.monthly} video={second ? undefined : videoId} film={second?.id} disabled={paying} />}
              <a href={second ? portaPlansHref(second.id) : portaCheckoutHref(videoId, language, true)} onClick={stopCheckout}>{plan.compare}</a>
            </div>
          </footer>
        </div>
      </dialog>
    </section>
  )
}
