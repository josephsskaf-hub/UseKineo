'use client'

import { useEffect, useRef, useState } from 'react'
import { filmSaveError } from '@/lib/growth/filmSaveError'
import { useStudioCheckoutPlanStep } from '@/components/pricing/StudioCheckoutPlanStep1012'
import { trackEvent } from '@/lib/analytics'
import { openFilmCheckout } from '@/lib/growth/openFilmCheckout2312'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { filmCompleteCheckoutHref, filmCompleteCopy, filmCompleteStarterNumbers } from '@/lib/growth/filmCompleteCopy'
import { MONEY_BACK_GUARANTEE, TIER_CREDITS } from '@/lib/checkoutPricing' // KINEO-UM-QUADRO-3011 — os créditos do plano que o botão compra · KINEO-FUNIL2-0112 — a garantia única
import { filmReadyStarterFilmsLine } from '@/lib/growth/funil2Pricing0112' // KINEO-FUNIL2-0112 — quantos filmes o Starter paga por mês
import { buyCreatorPrice } from '@/lib/growth/buyCreatorOffer'
import { FILM_COMPLETE_TARGET_SECONDS, FILM_COMPLETE_VERSION } from '@/lib/growth/filmComplete'
import { FILM_READY_CREATOR_PRIMARY_2511, FILM_READY_CREATOR_VERSION, filmReadyOfferMetadata } from '@/lib/growth/filmComplete' // KINEO-VERSAO-COMPLETA-STARTER-1111
import { filmCompleteCreatorHref } from '@/lib/growth/filmCompleteCopy' // KINEO-VERSAO-COMPLETA-STARTER-1111
import { WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth'
import { useWelcome20OfferLive } from '@/lib/growth/useWelcome20Deadline'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'
import { useSameFilmQuote } from '@/components/growth/useSameFilmQuote'
import { sameFilmCopy, sameFilmSpeaks } from '@/lib/growth/ofertaMesmoFilme0712'
import ContinuacaoDoFilme, { PortaDoFilme, useContinuacao } from '@/components/growth/ContinuacaoDoFilme'
import { continuacaoCopy } from '@/lib/growth/continuacaoCopy2412'
import { CONTINUACAO_NA_TELA_2412 } from '@/lib/growth/continuacaoRelease2412'
import { monthlyCredits } from '@/lib/billing/planTerms'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { formatSettlementMoney, planSettlementAmountMinor } from '@/lib/settlementCurrency'

const creatorPrimary = FILM_READY_CREATOR_PRIMARY_2511 === 'on'


/** One view per film in the same visit: the Library moves this card between the page and the opened film. */
const ofertaVista = new Set<string>()

/** Visible only after the free film was delivered. The checkout route saves the owner's film before opening Stripe. */
/** KINEO-UM-QUADRO-3011 [CEO 30/11: "duas ofertas brigando"] — `umaOferta`: no cartão do filme pronto, UMA oferta só — o plano que o botão
 *  compra, numa linha (preço, créditos do mês e "Cancel anytime", lidos do código); a alternativa Starter sai desta tela (fica no /pricing). */
/** `depoisDoPagamento`: the same card on the page people see after leaving payment; it only marks its two events. */
export default function FilmReadyFullVersionUpsell({ videoId, actor, umaOferta = false, freeFilmSeconds = null, depoisDoPagamento = false, differentFilm }: { videoId: string | null; actor: string; umaOferta?: boolean; freeFilmSeconds?: number | null; depoisDoPagamento?: boolean; differentFilm?: React.ReactNode }) {
  const volta = depoisDoPagamento ? { after_checkout: true } : {}
  const language = useInterfaceLanguage()
  const [failedFilm, setFailedFilm] = useState<string | null>(null)
  const planStep = useStudioCheckoutPlanStep('film_ready')
  const welcomeLive = useWelcome20OfferLive(WELCOME20_SITE_OFFER_LIVE)
  const regra = useRegraDaCompra() // KINEO-CREDITO-POR-SEGUNDO-2612
  // The first month's price for a new account, read from the server. Checkout applies the same discount and nothing shows once the window closes.
  const quote = useSameFilmQuote(actor)
  // In January every buyer pays half today: the languages without their own first month line say it in the plan line.
  const january = quote.remaining() > 0 && !sameFilmSpeaks(language) ? quote.percentOff : 0
  const original = filmCompleteCopy(language, welcomeLive, undefined, regra, january)
  const copy = creatorPrimary ? filmCompleteCopy(language, welcomeLive, 'off', regra) : original
  const showStarterAlternative = creatorPrimary && original.tier === 'starter' && !umaOferta
  const precoCreator = buyCreatorPrice(welcomeLive)
  const first = copy.tier === 'starter' && quote.currency && sameFilmSpeaks(language) ? sameFilmCopy(language, quote.region, quote.currency, quote.remaining(), regra, quote, filmCompleteStarterNumbers(regra).cost) : null
  // a linha única em inglês (o site é em inglês): só quando o botão compra o Creator e sem o desconto do 1º mês (aí vale a frase de sempre)
  const linhaUnica = umaOferta && copy.tier === 'basic' && String(language ?? 'en').slice(0, 2) === 'en' && !precoCreator.firstMonth
    ? `Creator ${precoCreator.full}/month · ${monthlyCredits(TIER_CREDITS.basic, filmCompleteStarterNumbers(regra).cost)} Cancel anytime.`
    : first?.welcome && quote.currency === 'brl'
      ? copy.billing.replace(filmCompleteStarterNumbers(regra).starter, () => formatSettlementMoney('brl', planSettlementAmountMinor('starter', 'monthly', 'brl', 0)))
      : copy.billing
  // KINEO-FUNIL2-0112 (3) — o botão do Starter diz quantos filmes ele paga; a garantia (frase única, só inglês) vai logo abaixo.
  const filmsLine = copy.tier === 'starter' ? filmReadyStarterFilmsLine(language, freeFilmSeconds, regra) : null
  const showGuarantee = String(language ?? 'en').slice(0, 2) === 'en'
  // The next scenes of this person's story, saved for the paid film. While there are none, the card reads as before.
  const continuacao = useContinuacao(videoId, freeFilmSeconds, CONTINUACAO_NA_TELA_2412 && copy.tier === 'starter', actor)
  const historia = continuacao.state === 'none' || !freeFilmSeconds ? null : continuacaoCopy(language, Math.round(freeFilmSeconds), FILM_COMPLETE_TARGET_SECONDS)
  const continuacaoAgora = useRef(continuacao.state)
  continuacaoAgora.current = continuacao.state
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!videoId || !root.current || ofertaVista.has(videoId)) return
    const emit = () => {
      if (ofertaVista.has(videoId)) return
      ofertaVista.add(videoId)
      void trackEvent('film15_full_offer_viewed', {
        version: FILM_COMPLETE_VERSION, source_video_id: videoId, video_id: videoId,
        surface: 'film_ready', target_seconds: FILM_COMPLETE_TARGET_SECONDS,
        ...filmReadyOfferMetadata(), // KINEO-VERSAO-COMPLETA-STARTER-1111 — o plano MOSTRADO
        continuation: continuacaoAgora.current, ...volta,
      })
    }
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
        emit()
        observer.disconnect()
      }
    }, { threshold: 0.5 })
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [videoId])

  if (!videoId || nativeFilmApp()) return null
  if (continuacao.porta && copy.tier === 'starter') return (
    <div ref={root} className="w-full" data-kineo="film15-full-version-upsell">
      <PortaDoFilme key={actor + ':' + videoId} videoId={videoId} seconds={freeFilmSeconds} texto={continuacao}
        quote={quote} regra={regra} afterCheckout={depoisDoPagamento} differentFilm={differentFilm}
        title={historia?.title ?? copy.title} button={historia?.button ?? copy.button} />
    </div>
  )
  const creatorCheckout = filmCompleteCreatorHref(videoId, 'film_ready')
  const starterCheckout = filmCompleteCheckoutHref(videoId, 'film_ready')
  const primaryCheckout = creatorPrimary ? `${creatorCheckout}&offer=${FILM_READY_CREATOR_VERSION}` : starterCheckout
  const alternateStarterCheckout = `${starterCheckout}&offer=${FILM_READY_CREATOR_VERSION}`
  const corpo = (
      <p style={{ margin: '8px 0 10px', fontSize: '0.84rem', color: 'var(--muted2)', lineHeight: 1.5 }}>{historia && continuacao.state === 'ready' ? historia.body : copy.body}</p>
  )
  const primeiroMes = first?.welcome ? (
        <p data-kineo="film15-full-version-first-month" style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--text)', lineHeight: 1.5 }}>
          {first.welcome.holiday ? <><strong style={{ color: 'var(--accent)' }}>{first.welcome.holiday}</strong><br /></> : null}
          {first.terms ? <><strong style={{ fontSize: '1rem' }}>{first.terms.heading}</strong><br /><strong>{first.terms.amount}</strong><br />{first.terms.includes}<br /></> : <strong>{first.priceLine}</strong>}{!first.terms && ' · '}{first.welcome.ends}{' '}<strong style={{ fontVariantNumeric: 'tabular-nums' }}>{first.welcome.clock}</strong><br />
          <span style={{ color: 'var(--muted2)' }}>{first.welcome.terms}</span>
        </p>
      ) : null
  const botao = (
      <a href={primaryCheckout}
        data-cta-primario="" onClick={event => {
          // Plan, price and renewal are already on this card, so the tap goes straight to payment.
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          if (event.currentTarget?.getAttribute?.('aria-busy') === 'true') return
          setFailedFilm(null)
          void trackEvent('film15_full_offer_clicked', {
            version: FILM_COMPLETE_VERSION, source_video_id: videoId, video_id: videoId,
            surface: 'film_ready', target_seconds: FILM_COMPLETE_TARGET_SECONDS, first_month: Boolean(first?.welcome), direct: true, continuation: continuacao.state, ...volta,
            ...filmReadyOfferMetadata(), // KINEO-VERSAO-COMPLETA-STARTER-1111
          })
          const button = event.currentTarget as HTMLElement | undefined
          button?.setAttribute('aria-busy', 'true')
          button?.style.setProperty('opacity', '0.65')
          const release = () => { button?.removeAttribute('aria-busy'); button?.style.removeProperty('opacity') }
          void openFilmCheckout(primaryCheckout).then(result => {
            if (result === 'failed') {
              setFailedFilm(videoId)
              release()
            } else window.setTimeout(release, 2_500)
          })
        }}
        className="flex w-full items-center justify-center rounded-xl px-4 py-3 text-center text-sm font-black"
        style={{ background: 'var(--accent)', color: 'var(--on-accent)', textDecoration: 'none', lineHeight: 1.45 }}>
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {historia ? <span>{historia.button}</span> : <span>{copy.button}</span>}
          {filmsLine && !historia ? <span data-kineo="film15-full-version-films" style={{ marginTop: 2, fontSize: '0.72rem', fontWeight: 700 }}>{filmsLine}</span> : null}
        </span>
      </a>
  )
  return (
    <div ref={root} data-kineo="film15-full-version-upsell" dir={interfaceLanguageIsRtl(language) ? 'rtl' : undefined}
      className="w-full rounded-2xl px-5 py-4"
      style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent)', boxShadow: 'var(--sh-card)' }}>
      <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 850, color: 'var(--text)', lineHeight: 1.3 }}>{historia ? historia.title : copy.title}</p>
      {historia && freeFilmSeconds ? <ContinuacaoDoFilme texto={continuacao} copy={historia} freeSeconds={Math.round(freeFilmSeconds)} targetSeconds={FILM_COMPLETE_TARGET_SECONDS} /> : null}
      {failedFilm === videoId && <p role="alert" style={{ color: 'var(--text)', fontSize: 14 }}>{filmSaveError[language]}</p>}
      {historia ? <>{botao}{differentFilm}{primeiroMes}{corpo}</> : <>{corpo}{primeiroMes}{botao}{differentFilm}</>}
      <p data-kineo="film15-full-version-billing" style={{ margin: '10px 0 0', fontSize: '0.75rem', color: 'var(--muted2)', lineHeight: 1.5 }}>{first?.terms ? 'Cancel anytime.' : linhaUnica}</p>
      {showGuarantee ? <p data-kineo="film15-full-version-guarantee" style={{ margin: '4px 0 0', fontSize: '0.72rem', color: 'var(--muted2)', lineHeight: 1.5 }}>{MONEY_BACK_GUARANTEE}</p> : null}
      {showStarterAlternative && (
        <a href={alternateStarterCheckout} data-kineo="film15-full-version-starter"
          onClick={event => planStep.follow(event, alternateStarterCheckout, 'starter', original.billing, () => { void trackEvent('film15_full_offer_clicked', {
            version: FILM_COMPLETE_VERSION, source_video_id: videoId, video_id: videoId,
            surface: 'film_ready', target_seconds: FILM_COMPLETE_TARGET_SECONDS,
            offer_tier: 'starter', choice: 'starter', offer_version: FILM_READY_CREATOR_VERSION,
          }) })}
          style={{ display: 'block', margin: '6px 0 0', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'underline' }}>
          {original.billing}
        </a>
      )}
      {/* KINEO-VERSAO-COMPLETA-STARTER-1111 — o Creator como 2ª opção do MESMO filme guardado (o servidor lê `plan=creator`). */}
      {copy.more && !umaOferta ? (/* KINEO-FUNIL2-0112 — no quadro único, uma oferta só: o Creator sai desta tela (fica no /pricing) */
        <a href={creatorCheckout} data-kineo="film15-full-version-creator"
          onClick={event => planStep.follow(event, creatorCheckout, 'basic', copy.more ?? '', () => { void trackEvent('film15_full_offer_clicked', {
            version: FILM_COMPLETE_VERSION, source_video_id: videoId, video_id: videoId,
            surface: 'film_ready', target_seconds: FILM_COMPLETE_TARGET_SECONDS,
            ...filmReadyOfferMetadata(), offer_tier: 'basic', choice: 'creator',
          }) })}
          style={{ display: 'block', margin: '6px 0 0', fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent)', textDecoration: 'underline' }}>
          {copy.more}
        </a>
      ) : null}
      {planStep.panel}
    </div>
  )
}
