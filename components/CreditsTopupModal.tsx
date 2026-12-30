'use client'

import { trackClosedEvent } from '@/lib/analytics'
import { visitPage } from '@/lib/visitPage'

import { TOPUPS_LIVE } from '@/lib/checkoutPricing' // KINEO-PRECO-MERCADO-0411
import KineoBolt from '@/components/KineoBolt'
import CreditMinutesSummary from '@/components/CreditMinutesSummary'

// KINEO-TOPUP-POPUP-2026-08-18 — tarefa do dia (fundador): "adicionar o pop
// de crédito caso a pessoa que gaste seus créditos queira mais SEM trocar de
// plano". Até hoje os packs one-time (topup40/120/100) só existiam enterrados
// no modal do /generate antigo; quem zerava créditos no Studio/Images/Audio
// batia num beco: erro de texto ou um link pro /pricing (que vende PLANO, não
// crédito). Este modal é a superfície única de recarga:
//   · Sidebar: o chip de créditos (+) abre isto em vez de navegar pro pricing
//   · Images/Audio: o 402 "Not enough credits" abre isto direto
// Regras herdadas das outras superfícies de venda (mesma tabela, mesma moeda):
//   · preços SEMPRE de TOPUP_PRICES/TOPUP_CREDITS (a tabela que a rota Stripe
//     cobra) — nunca dígitos à mão (causa-raiz de 3 bugs de pricing passados)
//   · moeda via /api/geo com '—' enquanto resolve (nunca mostrar USD e trocar
//     o número na cara do comprador)
//   · checkout via useCheckoutLaunch (telemetria + guard de duplo clique)
// KINEO-BARRA-DE-CREDITOS-2026-09-23 (fundador: "não quero 4 blocos... uma linha em que a pessoa puxa a bolinha e escolhe
// quantos créditos quer"): os 4 pacotes fixos viraram UMA barra de 50 a 2.000 créditos. Preço da escada aprovada em
// lib/credits/creditSlider (a MESMA função que a rota da Stripe usa para cobrar — aqui só se mostra). Os ids antigos
// (topup40/120/100/300) seguem vendáveis por link direto; só saíram desta vitrine.
import { useEffect, useRef, useState } from 'react'
import {
  formatCheckoutMoney,
  type CheckoutCurrency,
} from '@/lib/checkoutPricing'
import { useCustoDoFilme } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useCheckoutLaunch } from '@/lib/checkoutTelemetry'
import { openFilmCheckout as abrePagamento } from '@/lib/growth/openFilmCheckout2312' // SEM-TELA-NO-MEIO-2812
import {
  CREDIT_SLIDER_ATALHOS, CREDIT_SLIDER_DEFAULT, CREDIT_SLIDER_MAX, CREDIT_SLIDER_MIN, CREDIT_SLIDER_PACK_ID, CREDIT_SLIDER_STEP, sliderCreditsForShortfall, sliderPriceUsdMinor,
} from '@/lib/credits/creditSlider'
import { CREDIT_BALANCE_NOTICE_SURFACE, RECARGA_ASSINANTE_COPY } from '@/lib/billing/recargaAssinante' // KINEO-RECARGA-ASSINANTE-1111

/** KINEO-RECARGA-ASSINANTE-1111 [fundador 11/11: "eu aprovo a escada de 9 dólares até 500 dólares… só para assinantes"] — a
 *  barra aberta a partir do aviso de sem crédito do assinante (components/billing/SubscriberUpgradeNudge.tsx). Com `recarga`,
 *  este pop-up vende pela rota da recarga (o servidor re-decide quem compra e recalcula o preço; a quantidade é a única coisa
 *  que sai daqui) — os top-ups antigos (TOPUPS_LIVE, ?pack=credits_custom) continuam fora de venda. Sem `recarga`, nada muda. */
export type CreditsTopupRecarga = { go: string; back: string; qa: boolean }

/** KINEO-PRECO-MERCADO-0411 — sem top-up à venda, quem fica sem crédito vê o caminho que existe: subir de plano ou esperar a renovação. */
export function creditShortfallCopy(shortfall?: number | null): string | null {
  return typeof shortfall === 'number' && Number.isSafeInteger(shortfall) && shortfall > 0
    ? `You need ${shortfall} more ${shortfall === 1 ? 'credit' : 'credits'}.`
    : null
}

export default function CreditsTopupModal(props: { onClose: () => void; surface: string; recarga?: CreditsTopupRecarga | null; shortfall?: number | null }) {
  if (TOPUPS_LIVE || props.recarga) return <CreditsTopupModalVenda {...props} /> // KINEO-RECARGA-ASSINANTE-1111 — a barra do assinante
  return (
    <div role="dialog" aria-modal="true" data-credits-out-plans onClick={props.onClose} style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.55)' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 400, padding: 24, borderRadius: 16, background: 'var(--surface, #fff)', color: 'var(--text)', border: '1px solid var(--border)' }}>
        <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 900 }}>{creditShortfallCopy(props.shortfall) ?? 'Add credits to keep creating'}</h2>
        <p style={{ margin: '0 0 18px', fontSize: 14, lineHeight: 1.5, color: 'var(--muted)' }}>Credits come with your plan and renew every month. Pick a bigger plan to keep creating now.</p>
        <a href="/pricing?from=out_of_credits" style={{ display: 'block', padding: '12px 14px', borderRadius: 12, background: 'var(--accent)', color: '#fff', fontWeight: 800, textAlign: 'center', textDecoration: 'none' }}>See plans</a>
        <button type="button" onClick={props.onClose} style={{ display: 'block', width: '100%', marginTop: 8, padding: 10, border: 0, background: 'transparent', color: 'var(--muted)', fontWeight: 700, cursor: 'pointer' }}>Not now</button>
      </div>
    </div>
  )
}

function CreditsTopupModalVenda({
  onClose,
  surface,
  recarga = null,
  shortfall,
}: {
  onClose: () => void
  /** telemetry surface, e.g. 'sidebar_chip' | 'images_402' | 'audio_402' */
  surface: string
  recarga?: CreditsTopupRecarga | null
  shortfall?: number | null
}) {
  const custoDoFilme = useCustoDoFilme() // KINEO-CREDITO-POR-SEGUNDO-2612 — quantos filmes a recarga dá é na conta de quem recarrega
  const checkout = useCheckoutLaunch(`credits_topup_modal_${surface}`)
  const [recargaGoing, setRecargaGoing] = useState(false) // KINEO-RECARGA-ASSINANTE-1111
  const [currency, setCurrency] = useState<CheckoutCurrency | null>(null)
  const [credits, setCredits] = useState<number | null>(null)
  const [amount, setAmount] = useState(() => surface === `buy_credits_${CREDIT_BALANCE_NOTICE_SURFACE}`
    ? sliderCreditsForShortfall(shortfall)
    : CREDIT_SLIDER_DEFAULT)
  // COMPRA-DE-CREDITOS-2812 — quem foi ao pagamento e voltou pelo navegador encontra a janela como deixou, com o botão vivo.
  useEffect(() => {
    const voltou = () => setRecargaGoing(false)
    window.addEventListener('pageshow', voltou)
    return () => window.removeEventListener('pageshow', voltou)
  }, [])
  const panel = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const reportedOffer = useRef(false)
  useEffect(() => {
    if (recarga?.qa) return
    function reportVisibleOffer() {
      if (reportedOffer.current || document.visibilityState !== 'visible' || !panel.current) return
      const page = visitPage(window.location.pathname)
      if (!page) return
      reportedOffer.current = true
      void trackClosedEvent('visit_credit_offer_visible', {}, page)
    }
    // Wait for the panel and the document observer to mount.
    const frame = requestAnimationFrame(reportVisibleOffer)
    document.addEventListener('visibilitychange', reportVisibleOffer)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', reportVisibleOffer)
    }
  }, [recarga?.qa])

  // Moeda do comprador — mesma regra do UpgradeModal/PricingCards: rótulo
  // segura no '—' até o /api/geo responder; a COBRANÇA é re-resolvida
  // server-side pelo IP de qualquer forma.
  useEffect(() => {
    let cancelled = false
    void fetch('/api/geo', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (r) => (r.ok ? (r.json() as Promise<{ currency?: string }>) : Promise.reject()))
      .then(({ currency: c }) => {
        if (!cancelled) setCurrency('usd') // KINEO-USD-ONLY-2026-08-19
      })
      .catch(() => {
        if (!cancelled) setCurrency('usd')
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Saldo atual — best effort, só pro cabeçalho ("You have N credits left").
  useEffect(() => {
    let cancelled = false
    void fetch('/api/credits', { cache: 'no-store' })
      .then(async (r) => (r.ok ? (r.json() as Promise<{ credits?: number }>) : Promise.reject()))
      .then((d) => {
        if (!cancelled && typeof d.credits === 'number') setCredits(d.credits)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const previousFocus = document.activeElement
    closeButton.current?.focus()
    return () => { if (previousFocus instanceof HTMLElement) previousFocus.focus() }
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const items = panel.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled])')
      const first = items?.[0]
      const last = items?.[items.length - 1]
      if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus() }
      if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className={`fixed inset-0 z-[90] flex items-center justify-center p-4${recarga ? ' credit-topup-modal' : ''}`}
      // KINEO-TOPUP-UX-2026-09-01 (pedido do fundador, com print): o fundo
      // 88% preto + blur 20px APAGAVA o dashboard — o modal parecia uma tela
      // nova, não uma caixa sobre a tela dele. Véu leve: o dashboard continua
      // visível escurecido atrás, como era antes.
      style={{ background: 'rgba(13,21,32,.55)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Add credits"
    >
      <div
        ref={panel}
        className="credit-topup-panel w-full max-w-lg rounded-2xl p-7 relative"
        style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 0 80px rgba(0,0,0,.5)', maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto' }}
      >
        <button
          type="button"
          ref={closeButton}
          onClick={onClose}
          aria-label="Close"
          className="credit-topup-close absolute top-4 right-4 w-8 h-8 rounded-lg flex items-center justify-center text-sm"
          style={{ background: 'var(--card2)', border: '1px solid var(--border)', color: 'var(--muted)', cursor: 'pointer' }}
        >
          <span aria-hidden="true">✕</span>
        </button>

        <div
          className="credit-topup-balance inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3"
          style={{ color: 'var(--accent)' }}
        >
          <span aria-hidden="true"><KineoBolt /></span>
          {credits !== null ? `${credits} ${credits === 1 ? 'credit' : 'credits'} left` : 'Credits'}
        </div>

        <h2 className="credit-topup-title text-2xl font-black mb-1 tracking-tight" style={{ color: 'var(--text)' }}>
          {recarga ? 'Add credits' : creditShortfallCopy(shortfall) ?? <>Keep your plan. <span className="grad-text">Add credits.</span></>}
        </h2>
        <p className="text-sm mb-6" style={{ color: 'var(--muted)' }}>
          {recarga ? [creditShortfallCopy(shortfall), RECARGA_ASSINANTE_COPY.terms].filter(Boolean).join(' ') : 'One-time packs, added to your balance instantly after payment. No subscription change.'}
        </p>

        {(() => {
          const priceMinor = sliderPriceUsdMinor(amount) ?? 0
          const price = currency ? formatCheckoutMoney(currency, priceMinor) : '—'
          const perCredit = currency ? formatCheckoutMoney(currency, Math.round(priceMinor / amount * 100) / 100) : '—'
          const pct = ((amount - CREDIT_SLIDER_MIN) / (CREDIT_SLIDER_MAX - CREDIT_SLIDER_MIN)) * 100
          return (
            <div data-kineo="credit-slider">
              {recarga && (
                <div className="credit-topup-packs" role="group" aria-label="Quick amounts">
                  {CREDIT_SLIDER_ATALHOS.map((n) => (
                    <button key={n} type="button" aria-pressed={amount === n} disabled={recargaGoing} onClick={() => setAmount(n)}>
                      <b>{n.toLocaleString('en-US')}</b>
                      <span>{currency ? formatCheckoutMoney(currency, sliderPriceUsdMinor(n) ?? 0) : '—'}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="credit-topup-amount">
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div>
                    <span style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em' }}>{'+' + amount.toLocaleString('en-US')}</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--muted)', marginLeft: 6 }}>credits</span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ display: 'block', fontSize: '1.6rem', fontWeight: 900, color: 'var(--accent)' }}>{price}</span>
                    <span key={perCredit} style={{ display: 'block', fontSize: 12, color: 'var(--muted)' }}>{perCredit} per credit · one-time</span>
                  </div>
                </div>
                <input
                  id="credit-slider"
                  className="credit-topup-range"
                  type="range"
                  min={CREDIT_SLIDER_MIN}
                  max={CREDIT_SLIDER_MAX}
                  step={CREDIT_SLIDER_STEP}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  aria-label="Credits to add"
                  aria-valuetext={`${amount} credits for ${price}`}
                  disabled={checkout.pending !== null || recargaGoing}
                  style={recarga ? undefined : {
                    width: '100%', margin: '18px 0 6px', accentColor: 'var(--indigo)', cursor: 'pointer',
                    background: `linear-gradient(90deg, var(--indigo) ${pct}%, var(--border) ${pct}%)`, height: 6, borderRadius: 999,
                  }}
                />
                <div className="credit-topup-marks" style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)' }}>
                  {/* KINEO-RECARGA-ASSINANTE-1111 — marcas da faixa da fonte única (a escada nova vai de 60 a 3.700). */}
                  <span>{CREDIT_SLIDER_MIN}</span><span>{Math.round(CREDIT_SLIDER_MAX / 3 / 100) * 100}</span><span>{Math.round((CREDIT_SLIDER_MAX * 2) / 3 / 100) * 100}</span><span>{CREDIT_SLIDER_MAX.toLocaleString('en-US')}</span>
                </div>
              </div>
              {/* KINEO-BARRA-SEM-MOTOR-1111 — na barra do assinante, a conta em FILMES, sem nome de motor (regra do fundador:
                  nada de nome de motor em cartão/botão). O resumo por motor segue onde já estava (top-up antigo). */}
              {recarga ? (
                <p data-kineo="recarga-filmes" aria-live="polite" style={{ marginTop: 10, padding: '10px 12px', borderRadius: 10, background: 'var(--accent-soft)', color: 'var(--text)', fontSize: 13, fontWeight: 700 }}>
                  {RECARGA_ASSINANTE_COPY.films.split('{films}').join(String(Math.floor(amount / custoDoFilme('cinematic_ai', true, 15))))}
                </p>
              ) : (
                <CreditMinutesSummary credits={amount} live />
              )}
              <button
                type="button"
                data-kineo={recarga ? 'recarga-assinante-slider-cta' : undefined}
                disabled={checkout.pending !== null || recargaGoing}
                onClick={() => {
                  // KINEO-RECARGA-ASSINANTE-1111 — pela rota da recarga: grava o clique no servidor e leva ao checkout, também na
                  // conta da casa. Só a quantidade e as duas voltas (pagou / desistiu) saem daqui.
                  if (recarga) {
                    setRecargaGoing(true)
                    // O saldo de antes: na volta, o aviso diz o que entrou mesmo que o crédito chegue primeiro.
                    try { if (credits !== null) window.sessionStorage.setItem('kineo:saldo-antes-da-compra', String(credits)); else window.sessionStorage.removeItem('kineo:saldo-antes-da-compra') } catch { /* sem armazenamento */ }
                    window.setTimeout(() => setRecargaGoing(false), 15_000) // sem rede: o botão volta a valer
                    void abrePagamento(`${recarga.go}&credits=${amount}&back=${encodeURIComponent(recarga.back)}&from=${encodeURIComponent(window.location.pathname + window.location.search)}`)
                    return
                  }
                  checkout.launch(CREDIT_SLIDER_PACK_ID, `/api/stripe/checkout?pack=${CREDIT_SLIDER_PACK_ID}&credits=${amount}`, {
                    pack: CREDIT_SLIDER_PACK_ID,
                    credits: amount,
                    pricing_surface: `credits_topup_modal_${surface}`,
                  })
                }}
                style={{
                  width: '100%', marginTop: 16, padding: '14px 16px', borderRadius: 14, border: 'none',
                  background: 'var(--indigo)', color: 'var(--on-accent)', fontSize: '0.95rem', fontWeight: 900,
                  cursor: checkout.pending ? 'not-allowed' : 'pointer', opacity: checkout.pending ? 0.6 : 1,
                }}
              >
                {checkout.pending === CREDIT_SLIDER_PACK_ID || recargaGoing ? 'Loading…' : `Buy ${amount.toLocaleString('en-US')} credits — ${price}`}
              </button>
            </div>
          )
        })()}

        {checkout.error && (
          <p role="alert" style={{ fontSize: '0.74rem', fontWeight: 600, color: '#ff6b6b', textAlign: 'center', margin: '10px 0 0' }}>
            {checkout.error}
          </p>
        )}

        <p style={{ fontSize: '0.74rem', color: 'var(--muted)', textAlign: 'center', margin: '16px 0 0' }}>
          Need more every month?{' '}
          <a href="/pricing" style={{ color: 'var(--accent)', fontWeight: 700, textDecoration: 'none' }}>
            Upgrade your plan →
          </a>
        </p>
      </div>
    </div>
  )
}
