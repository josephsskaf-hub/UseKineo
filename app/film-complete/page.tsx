'use client'

import { openFilmCheckout } from '@/lib/growth/openFilmCheckout2312'
import { paidFilmWait } from '@/lib/growth/paidFilmWait'
import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { UiLabel, useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { FILM_READY_CREATOR_VERSION } from '@/lib/growth/filmComplete'
import { filmCompleteCopy } from '@/lib/growth/filmCompleteCopy'
import { WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth'
import { useWelcome20OfferLive } from '@/lib/growth/useWelcome20Deadline'
import { interfaceLanguageIsRtl } from '@/lib/ui/interfaceLanguage'
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import FilmReadyFullVersionUpsell from '@/components/FilmReadyFullVersionUpsell'
import FilmPlanComparison from '@/components/growth/FilmPlanComparison0101'
import { portaFilmTitle } from '@/lib/growth/portaCheckout2912'
import { nativeFilmApp } from '@/lib/growth/filmReturn0101'
import { useMetadeDeJaneiro } from '@/components/pricing/usePrimeiroMes'
import '@/components/growth/continuacao.css'
import { voltaCopy } from '@/lib/growth/voltaDoPagamento2512'
import { downloadHref } from '@/lib/downloadNosso' // KINEO-DOWNLOAD-NOSSO-1311 — baixar pelo nosso domínio, nunca o endereço do Supabase

type State = 'awaiting_payment' | 'waiting_entitlement' | 'starting' | 'processing' | 'completed' | 'failed' | 'unavailable'
type Status = { waiting?: boolean; restartId?: string; refunded?: boolean; second?: import('@/lib/growth/segundoFilme0101').SecondOrder; state: State; intentId: string; sourceVideoId?: string; sourceVideoUrl?: string; sourceTitle?: string; sourcePoster?: string; videoId?: string; videoUrl?: string; actor?: string; sourceSeconds?: number | null }
const STATES = new Set<State>(['awaiting_payment', 'waiting_entitlement', 'starting', 'processing', 'completed', 'failed', 'unavailable'])
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i

function safeVideoUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try { return new URL(value).protocol === 'https:' ? value : null } catch { return null }
}

const COPY = {
  en: { checking: 'Confirming your full film…', pending: 'Confirming your payment', pendingBody: 'Your script is saved. Your full film will start automatically after payment is confirmed. You do not need to pay again.', creating: 'Making the full version of your film', creatingBody: 'Your payment is confirmed. Kineo is making your 35 s film from the same script and topic, without a watermark.', completed: 'Your full film is ready', completedBody: '35 seconds, no watermark — made from your saved script and topic.', saved: 'Your film is saved', savedBody: 'Your free film is still here. You can return to this same script when you are ready.', failed: 'Your film needs attention', failedBody: 'Your saved script is safe. Check your films or contact support before trying again.', unavailable: 'We could not open this film', unavailableBody: 'Sign in with the account that made the free film, or open your films to find it.', login: 'Sign in to see my film', retry: 'Check again', network: 'The connection was interrupted. We will check again automatically.', download: 'Download my full film — 35 s, no watermark', source: 'Download my free film', films: 'Library', resume: 'Continue with {plan}', help: 'Contact support' },
  pt: { checking: 'Confirmando a versão completa…', pending: 'Confirmando seu pagamento', pendingBody: 'Seu roteiro está guardado. A versão completa começa automaticamente depois da confirmação do pagamento. Você não precisa pagar de novo.', creating: 'Fazendo a versão completa do seu filme', creatingBody: 'Seu pagamento foi confirmado. A Kineo está fazendo seu filme de 35 s com o mesmo roteiro e tema, sem marca.', completed: 'Seu filme completo está pronto', completedBody: '35 segundos, sem marca — feito com seu roteiro e tema guardados.', saved: 'Seu filme está guardado', savedBody: 'Seu filme grátis continua aqui. Você pode voltar ao mesmo roteiro quando quiser.', failed: 'Seu filme precisa de atenção', failedBody: 'Seu roteiro está guardado. Confira seus filmes ou fale com o suporte antes de tentar de novo.', unavailable: 'Não conseguimos abrir este filme', unavailableBody: 'Entre na conta que fez o filme grátis ou abra seus filmes para encontrá-lo.', login: 'Entrar para ver meu filme', retry: 'Verificar de novo', network: 'A conexão foi interrompida. Vamos verificar de novo automaticamente.', download: 'Baixar meu filme completo — 35 s, sem marca', source: 'Baixar meu filme grátis', films: 'Biblioteca', resume: 'Continuar com {plan}', help: 'Falar com o suporte' },
  es: { checking: 'Confirmando la versión completa…', pending: 'Confirmando tu pago', pendingBody: 'Tu guion está guardado. La versión completa empieza automáticamente cuando se confirme el pago. No necesitas pagar otra vez.', creating: 'Creando la versión completa de tu película', creatingBody: 'Tu pago está confirmado. Kineo está creando tu película de 35 s con el mismo guion y tema, sin marca de agua.', completed: 'Tu película completa está lista', completedBody: '35 segundos, sin marca de agua, con tu guion y tema guardados.', saved: 'Tu película está guardada', savedBody: 'Tu película gratis sigue aquí. Puedes volver al mismo guion cuando quieras.', failed: 'Tu película necesita atención', failedBody: 'Tu guion está guardado. Revisa tus películas o contacta con soporte antes de volver a intentarlo.', unavailable: 'No pudimos abrir esta película', unavailableBody: 'Entra con la cuenta que creó la película gratis o abre tus películas para encontrarla.', login: 'Entrar para ver mi película', retry: 'Comprobar de nuevo', network: 'Se interrumpió la conexión. Volveremos a comprobarlo automáticamente.', download: 'Descargar mi película completa — 35 s, sin marca', source: 'Descargar mi película gratis', films: 'Biblioteca', resume: 'Continuar con {plan}', help: 'Contactar con soporte' },
}

export default function FilmCompletePage() {
  return <Suspense fallback={<main style={{ minHeight: '60vh', background: 'var(--bg)' }} />}><FilmCompleteContent /></Suspense>
}

function FilmCompleteContent() {
  const params = useSearchParams()
  const rawIntent = params.get('intent') ?? ''
  const intentId = UUID.test(rawIntent) ? rawIntent : null
  // A bare order link has no evidence of an attempted payment.
  const session = params.get('session_id') ?? ''
  const paypal = params.get('provider') === 'paypal'
  const cancelled = params.get('cancelled') === '1' || !paypal && !/^cs_[a-zA-Z0-9_]{1,250}$/.test(session)
  const language = useInterfaceLanguage('avisos')
  const copyLanguage = language === 'pt' || language === 'es' ? language : 'en'
  const copy = COPY[copyLanguage]
  const welcomeLive = useWelcome20OfferLive(WELCOME20_SITE_OFFER_LIVE)
  const resumeExperiment = cancelled && params.get('offer') === FILM_READY_CREATOR_VERSION
  const resumeCreator = resumeExperiment && params.get('plan') === 'creator'
  const resumeQuery = resumeExperiment ? `&surface=film_ready&offer=${FILM_READY_CREATOR_VERSION}&plan=${resumeCreator ? 'creator' : 'starter'}` : ''
  const offer = filmCompleteCopy(language, welcomeLive, resumeCreator ? 'off' : undefined, useRegraDaCompra(), useMetadeDeJaneiro(cancelled))
  const [status, setStatus] = useState<Status | null>(null)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [networkError, setNetworkError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [restarting, setRestarting] = useState(false)

  useEffect(() => {
    setStatus(null)
    setNeedsLogin(false)
    setNetworkError(false)
    if (!intentId) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let lastStartAt = 0
    let startInFlight = false
    let latestState: State | null = null
    const requests = new Set<AbortController>()
    const terminal = (state: State | null) => state === 'completed' || state === 'failed' || state === 'unavailable'
    const request = (url: string, init: RequestInit, timeoutMs: number) => {
      const controller = new AbortController()
      requests.add(controller)
      const timeout = setTimeout(() => controller.abort(), timeoutMs)
      return fetch(url, { ...init, signal: controller.signal }).finally(() => { clearTimeout(timeout); requests.delete(controller) })
    }
    const accept = (value: unknown): Status | null => {
      if (!value || typeof value !== 'object') return null
      const candidate = value as Partial<Status>
      return candidate.intentId === intentId && candidate.state && STATES.has(candidate.state) ? candidate as Status : null
    }
    const check = async () => {
      let next: Status | null = null
      try {
        const response = await request(`/api/film-complete/status?intent=${encodeURIComponent(intentId)}`, { cache: 'no-store' }, 8_000)
        if (!alive) return
        if (response.status === 401) { setStatus(null); setNeedsLogin(true); return }
        if (response.status === 403 || response.status === 404) {
          latestState = 'unavailable'
          setStatus({ state: 'unavailable', intentId })
          setNetworkError(false)
          return
        }
        if (!response.ok) throw new Error('status_unavailable')
        next = accept(await response.json())
        if (!next) throw new Error('invalid_status')
        if (!alive || terminal(latestState)) return
        latestState = next.state
        setStatus(next)
        setNeedsLogin(false)
        setNetworkError(false)
        // Only this explicit purchased-film flow requests autostart. The server verifies the paid intent;
        // a query parameter, success-page visit or local storage can never authorize generation.
        const shouldStart = next.state === 'waiting_entitlement' || next.state === 'starting'
        if (shouldStart && !startInFlight && Date.now() - lastStartAt >= 10_000) {
          lastStartAt = Date.now()
          startInFlight = true
          // Launching may take longer than a status read. Keep the GET poll independent and allow only one launch
          // request in flight. Every request uses the same saved intent; the server owns paid/idempotency checks.
          void (async () => {
            try {
              const started = await request('/api/film-complete/start', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ intentId }), cache: 'no-store',
              }, 45_000)
              if (!alive || terminal(latestState)) return
              if (started.status === 401) { setNeedsLogin(true); return }
              if (started.status === 403 || started.status === 404) {
                latestState = 'unavailable'
                setStatus({ state: 'unavailable', intentId })
                return
              }
              if (started.ok || started.status === 402) {
                const updated = accept(await started.json())
                if (updated && alive && !terminal(latestState)) { latestState = updated.state; setStatus(updated) }
              } else if (alive) setNetworkError(true)
            } catch { if (alive && !terminal(latestState)) setNetworkError(true) }
            finally { startInFlight = false }
          })()
        }
      } catch { if (alive && !terminal(latestState)) setNetworkError(true) }
      if (alive && !terminal(latestState)) timer = setTimeout(() => { void check() }, cancelled && latestState === 'awaiting_payment' ? 15_000 : 3_000)
    }
    void check()
    return () => { alive = false; if (timer) clearTimeout(timer); requests.forEach((controller) => controller.abort()) }
  }, [intentId, cancelled, retry])

  const currentStatus = status?.intentId === intentId ? status : null
  const state = currentStatus?.state
  const recovery = paidFilmWait[copyLanguage]
  const waiting = currentStatus?.waiting && (state === 'starting' || state === 'waiting_entitlement')
  const restartId = state === 'failed' && currentStatus?.restartId
  async function restart() {
    if (!restartId || restarting) return
    setRestarting(true)
    try {
      const result = await fetch('/api/film-complete/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ intentId, restartId }), signal: AbortSignal.timeout(45_000),
      })
      if (!result.ok) throw new Error('restart_unavailable')
    } catch { setNetworkError(true) }
    finally { setRestarting(false); setRetry(value => value + 1) }
  }
  const saved = cancelled && state === 'awaiting_payment'
  const creating = state === 'starting' || state === 'processing'
  const unavailable = !intentId || state === 'unavailable'
  const videoUrl = safeVideoUrl(currentStatus?.videoUrl)
  const sourceUrl = safeVideoUrl(currentStatus?.sourceVideoUrl)
  const title = needsLogin || unavailable ? copy.unavailable : state === 'awaiting_payment' ? copy.saved
    : waiting || restarting ? recovery.waiting
    : state === 'completed' ? copy.completed : state === 'failed' ? copy.failed
      : creating ? copy.creating : currentStatus ? copy.pending : copy.checking
  const body = needsLogin || unavailable ? copy.unavailableBody : saved ? copy.savedBody
    : waiting || restarting ? '' : restartId ? currentStatus?.refunded ? recovery.refunded : recovery.uncharged
    : state === 'completed' ? copy.completedBody : state === 'failed' ? copy.failedBody
      : creating ? copy.creatingBody : currentStatus ? copy.pendingBody : ''
  const oferta = saved && !resumeExperiment && currentStatus?.sourceVideoId && currentStatus.actor ? { videoId: currentStatus.sourceVideoId, actor: currentStatus.actor, intentId: currentStatus.intentId } : null
  const compare = params.get('cancelled') === '1' && !!sourceUrl
  const volta = voltaCopy(language === 'he' ? 'en' : language)
  const rtl = interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'
  const buttonStyle = { display: 'block', width: '100%', padding: '13px 16px', borderRadius: 12, lineHeight: 1.45, textAlign: 'center' as const, fontSize: 15, fontWeight: 800, textDecoration: 'none', background: 'var(--accent)', color: 'var(--on-accent)', border: 'none', cursor: 'pointer', boxSizing: 'border-box' as const }
  const loginReturn = `/film-complete?${new URLSearchParams({ ...(intentId ? { intent: intentId } : {}), ...(cancelled ? { cancelled: '1' } : paypal ? { provider: 'paypal' } : { session_id: session }) }).toString()}`

  if (saved && nativeFilmApp()) return <main><a href="/library">{copy.films}</a></main>
  if (oferta && currentStatus?.second) return <main className="sf-return" lang={language} dir={rtl}>
    <h1 dir="auto">{currentStatus.second.title}</h1>
    <p dir="auto">{currentStatus.second.idea}</p>
    <ol>{currentStatus.second.scenes.map((line, i) => <li key={i} dir="auto">{line}</li>)}</ol>
    <FilmPlanComparison key={oferta.intentId} second {...oferta} language={language} />
    <Link href="/library">{copy.films}</Link>
  </main>
  if (oferta) return <main style={{ minHeight: '80vh', background: 'var(--bg)', color: 'var(--text)', padding: '28px 16px 48px', display: 'flex', justifyContent: 'center' }}>
    <section lang={language} dir={rtl} data-kineo="film15-full-result" data-volta="oferta" style={{ width: '100%', maxWidth: 560, boxSizing: 'border-box' }}>
      {compare && sourceUrl ? <>
        <h1 className="pf-return-title" dir="auto">{portaFilmTitle(currentStatus?.sourceTitle, language)}</h1>
        <video className="pf-player" key={oferta.videoId} controls playsInline preload="metadata"
          onPlaying={event => event.currentTarget.removeAttribute('poster')}
          poster={safeVideoUrl(currentStatus?.sourcePoster) ?? undefined} src={sourceUrl} />
        <FilmPlanComparison key={oferta.intentId} {...oferta} language={language} />
      </> : <>
      <h1 style={{ margin: '0 0 18px', fontSize: 'clamp(1.35rem, 5vw, 1.75rem)', lineHeight: 1.25, textWrap: 'balance' }}>{volta.title}</h1>
      <FilmReadyFullVersionUpsell videoId={oferta.videoId} actor={oferta.actor} umaOferta freeFilmSeconds={currentStatus?.sourceSeconds ?? null} depoisDoPagamento />
      </>}
      <p data-kineo="film-volta" style={{ margin: '18px 0 0', fontSize: 15, lineHeight: 1.55, color: 'var(--text)' }}>{volta.only}</p>
      {!compare && <a href={`/pricing?from=post_film&intent_campaign=film15_after_payment&billing=monthly&film_complete=${oferta.intentId}#plans`} data-kineo="film-volta-planos" style={{ display: 'inline-block', padding: '12px 0 4px', fontSize: 15, fontWeight: 750, color: 'var(--accent)' }}><UiLabel>View plans</UiLabel></a>}
      <nav aria-label={copy.films} style={{ display: 'flex', gap: '12px 22px', flexWrap: 'wrap', marginTop: 24, paddingTop: 18, borderTop: '1px solid var(--border)', fontSize: 14 }}>
        <a href={sourceUrl ? downloadHref(sourceUrl, 'kineo-free-film.mp4', 'film_complete') : '/library'} download={sourceUrl ? 'kineo-free-film.mp4' : undefined} style={{ color: 'var(--text)', fontWeight: 650 }}>{sourceUrl ? volta.download : <UiLabel>Library</UiLabel>}</a>
        {sourceUrl ? <Link href="/library" style={{ color: 'var(--muted2)' }}><UiLabel>Library</UiLabel></Link> : null}
        <a href="mailto:support@usekineo.com" style={{ color: 'var(--muted2)' }}><UiLabel>Contact support</UiLabel></a>
      </nav>
    </section>
  </main>

  return <main style={{ minHeight: '80vh', background: 'var(--bg)', color: 'var(--text)', padding: '36px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <section lang={copyLanguage} dir="ltr" data-kineo="film15-full-result"
      style={{ width: '100%', maxWidth: 520, padding: 'clamp(22px, 5vw, 32px)', border: '1px solid var(--border)', borderRadius: 22, background: 'var(--card)', boxSizing: 'border-box' }}>
      <h1 style={{ margin: 0, fontSize: 'clamp(1.45rem, 5vw, 1.9rem)', lineHeight: 1.2 }} aria-live="polite">{title}</h1>
      {body ? <p style={{ margin: '14px 0 20px', color: 'var(--muted2)', fontSize: 15, lineHeight: 1.6 }}>{body}</p> : null}
      {state === 'completed' && videoUrl ? <>
        <video controls playsInline preload="metadata" src={videoUrl} style={{ display: 'block', width: '100%', maxHeight: 480, borderRadius: 12, background: '#000', marginBottom: 16 }} />
        <a href={downloadHref(videoUrl, 'kineo-full-film-35s.mp4', 'film_complete')} download="kineo-full-film-35s.mp4" style={buttonStyle}>{copy.download}</a>
      </> : null}
      {saved ? <>
        {sourceUrl ? <video controls playsInline preload="none" src={sourceUrl} style={{ display: 'block', width: '100%', maxHeight: 340, borderRadius: 12, background: '#000', marginBottom: 16 }} /> : null}
        <a href={sourceUrl ? downloadHref(sourceUrl, 'kineo-free-film.mp4', 'film_complete') : '/library'} download={sourceUrl ? 'kineo-free-film.mp4' : undefined} style={buttonStyle}>{sourceUrl ? copy.source : copy.films}</a>
        <p lang={language} dir={interfaceLanguageIsRtl(language) ? 'rtl' : 'ltr'} style={{ margin: '18px 0 8px', color: 'var(--muted2)', fontSize: 13, lineHeight: 1.5 }}>{offer.billing}</p>
        <a href={`/api/film-complete/checkout?intent=${encodeURIComponent(intentId!)}${resumeQuery}`} onClick={event => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          const href = event.currentTarget.getAttribute('href')
          if (!href) return
          event.preventDefault()
          void openFilmCheckout(href).then(result => { if (result === 'failed') window.location.assign(href) })
        }} style={{ display: 'block', padding: '10px 0', color: 'var(--accent)', fontWeight: 750, fontSize: 14 }}>{copy.resume.replace('{plan}', offer.tier === 'basic' ? 'Creator' : 'Starter') /* KINEO-VERSAO-COMPLETA-STARTER-1111 — o plano que o retorno abre */} →</a>
      </> : null}
      {needsLogin ? <Link href={`/login?redirect=${encodeURIComponent(loginReturn)}`} style={buttonStyle}>{copy.login}</Link> : null}
      {networkError ? <p role="status" style={{ color: 'var(--muted2)', fontSize: 13, lineHeight: 1.5 }}>{copy.network}</p> : null}
      {restartId && !needsLogin ? <button type="button" disabled={restarting} onClick={restart} style={buttonStyle}>{recovery.retry}</button>
        : (networkError || state === 'failed' || state === 'unavailable') && !needsLogin ? <button type="button" onClick={() => { setNetworkError(false); setRetry((value) => value + 1) }} style={{ ...buttonStyle, marginTop: 14 }}>{copy.retry}</button> : null}
      <nav aria-label={copy.films} style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 22, fontSize: 14 }}>
        <Link href="/library" style={{ color: 'var(--accent)' }}>{copy.films}</Link>
        <a href="mailto:support@usekineo.com" style={{ color: 'var(--muted2)' }}>{copy.help}</a>
      </nav>
    </section>
  </main>
}
