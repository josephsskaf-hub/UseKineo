'use client'

import { useMensagem, usePrimeiroHTML } from '@/components/Maestro2912'
// KINEO-OFERTA-3H-0411 [fundador 04/11, via coordenação] — a barra fina das 3 h: "Your 50% annual offer ends in 2:41:07", link para o /pricing no anual.
//
// SEM PULO DE TELA: `initial` vem do servidor (lib/billing/annualWelcomeBarServer.ts), então a barra já está no HTML com a altura dela, ou não existe nunca.
// `initial` null não faz fetch e não pode aparecer depois do 1º desenho. Ela só pode SUMIR.
// O TEMPO VEM DO SERVIDOR: o 1º número é endsAtMs − serverNowMs (igual no HTML e na hidratação); cada leitura de /api/offers/annual-welcome acerta o prazo.
// Some na hora em que a janela fecha; a leitura repetida a cada minuto, ao trocar de página e ao voltar à aba pega o pagamento. Leitura que falha = some.
// Sem preço. Dispensa por cookie de sessão. O /pricing não a mostra (lá já existe a linha discreta).
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { trackEvent } from '@/lib/analytics'
import { useNaLingua } from '@/components/NaLingua'
import { ANNUAL_WELCOME_DISCOUNT_PERCENT } from '@/lib/checkoutPricing'
import {
  ANNUAL_WELCOME_API,
  ANNUAL_WELCOME_BAR_CLICKED_EVENT,
  ANNUAL_WELCOME_BAR_DISMISS_COOKIE,
  ANNUAL_WELCOME_BAR_HREF,
  ANNUAL_WELCOME_BAR_SHOWN_EVENT,
  annualOfferClock,
  annualWelcomeBarHidden,
  type AnnualWelcomeBarInitial,
} from '@/lib/billing/annualWelcomeOffer'
import { holiday2026Open, MONTHLY_FIRST_MONTH_PERCENT_OFF, monthlyFirstMonthAnswer, monthlyFirstMonthChangesAt } from '@/lib/billing/monthlyFirstMonthOffer' // KINEO-BARRA-3H-MENSAL-1111
import { barra3hHref, barra3hJanela, barra3hMetadata, barra3hModo } from '@/lib/billing/barra3hMensal1111' // KINEO-BARRA-3H-MENSAL-1111

// KINEO-BARRA-3H-MENSAL-1111 — o que a barra anuncia (o 1º mês do mensal com o interruptor ligado e a oferta mensal viva; senão o anual).
const MODO = barra3hModo()
const MEDIDA = barra3hMetadata(MODO)

const REREAD_MS = 60_000
const SHOWN_KEY = 'kineo_annual_bar_shown'

function Bar({ initial, placement }: { initial: AnnualWelcomeBarInitial; placement: 'app' | 'home' }) {
  const pathname = usePathname() ?? '/'
  const naLingua = useNaLingua()
  const firstMsLeft = initial.endsAtMs - initial.serverNowMs
  const [msLeft, setMsLeft] = useState(firstMsLeft)
  const [gone, setGone] = useState(false)
  const deadlineRef = useRef<number | null>(null)
  // O percentual e o nome da oferta do mensal: do servidor no 1º desenho e de cada leitura depois. Sem percentual na resposta, o de sempre.
  const [mensal, setMensal] = useState({ percentOff: initial.percentOff ?? MONTHLY_FIRST_MONTH_PERCENT_OFF, january: initial.january === true, holiday: holiday2026Open(initial.serverNowMs) })
  // No começo e no fim de janeiro a oferta troca de percentual: a barra espera a leitura daquele instante, parada em 0:00:00, em vez de sumir e voltar.
  const trocaRef = useRef(MODO === 'monthly' && monthlyFirstMonthChangesAt(initial.endsAtMs))

  useEffect(() => {
    deadlineRef.current = Date.now() + firstMsLeft
    const tick = () => { if (deadlineRef.current !== null) setMsLeft(deadlineRef.current - Date.now()) }
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [firstMsLeft])

  useEffect(() => {
    if (gone) return
    let alive = true
    let naTroca: ReturnType<typeof setTimeout> | undefined
    const read = () => {
      void fetch(ANNUAL_WELCOME_API, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { nowMs?: unknown; offer?: unknown; endsAtMs?: unknown; monthlyOffer?: unknown; monthlyEndsAtMs?: unknown } | null) => {
          if (!alive) return
          // KINEO-BARRA-3H-MENSAL-1111 — a janela da oferta que a barra ANUNCIA (mensal: monthlyOffer; anual: offer). Fechada = some.
          const janela = barra3hJanela(MODO, j)
          if (!janela) { setGone(true); return }
          const falta = janela.endsAtMs - janela.nowMs
          deadlineRef.current = Date.now() + falta
          const m = MODO === 'monthly' ? monthlyFirstMonthAnswer(j) : null
          if (m) setMensal((antes) => { const holiday = holiday2026Open(m.nowMs); return antes.percentOff === m.percentOff && antes.january === m.january && antes.holiday === holiday ? antes : { percentOff: m.percentOff, january: m.january, holiday } })
          trocaRef.current = MODO === 'monthly' && monthlyFirstMonthChangesAt(janela.endsAtMs)
          clearTimeout(naTroca)
          if (trocaRef.current && falta < REREAD_MS) naTroca = setTimeout(read, Math.max(0, falta))
        })
        .catch(() => { if (alive) setGone(true) })
    }
    read()
    const id = setInterval(read, REREAD_MS)
    const onVisible = () => { if (document.visibilityState === 'visible') read() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { alive = false; clearInterval(id); clearTimeout(naTroca); document.removeEventListener('visibilitychange', onVisible) }
  }, [pathname, gone])

  const inicial = usePrimeiroHTML()
  const reservada = useRef(inicial)
  const ativa = !gone && (msLeft > 0 || trocaRef.current) && !annualWelcomeBarHidden(pathname)
  const visible = useMensagem('anual', ativa)
  useEffect(() => {
    if (!visible || inicial) return
    try {
      if (window.sessionStorage.getItem(SHOWN_KEY) === '1') return
      window.sessionStorage.setItem(SHOWN_KEY, '1')
    } catch { /* sem storage: conta esta vez */ }
    void trackEvent(ANNUAL_WELCOME_BAR_SHOWN_EVENT, { placement, surface: pathname, ...MEDIDA })
  }, [visible, inicial, placement, pathname])

  // Manter a altura que já veio no HTML enquanto a fila decide.
  if (!visible) return reservada.current && ativa ? <div aria-hidden="true" className="h-[30px] flex-shrink-0" /> : null
  return naLingua(
    <div
      role="region"
      aria-label={MODO === 'monthly' ? 'First month offer' : 'Annual offer'}
      data-kineo="annual-welcome-bar"
      className="relative z-40 flex h-[30px] w-full flex-shrink-0 items-center justify-center whitespace-nowrap px-8 text-center text-[12px] font-bold tabular-nums"
      style={{ background: 'var(--indigo, #2997ff)', color: 'var(--on-accent, #04122E)' }}
    >
      <Link
        href={barra3hHref(MODO, ANNUAL_WELCOME_BAR_HREF)}
        className="underline-offset-2 hover:underline"
        onClick={() => { void trackEvent(ANNUAL_WELCOME_BAR_CLICKED_EVENT, { placement, surface: pathname, ...MEDIDA }) }}
      >
        {MODO === 'monthly'
          ? <>{mensal.january ? 'January offer:' : mensal.holiday ? 'Holiday offer:' : 'Your'} {mensal.percentOff}% off the first month ends in <span key={annualOfferClock(msLeft)}>{annualOfferClock(msLeft)}</span> →</>
          : <>Your {ANNUAL_WELCOME_DISCOUNT_PERCENT}% annual offer ends in <span key={annualOfferClock(msLeft)}>{annualOfferClock(msLeft)}</span> →</>}
      </Link>
      <button
        type="button"
        aria-label="Dismiss"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 text-[15px] leading-none opacity-80 hover:opacity-100"
        onClick={() => {
          setGone(true)
          try { document.cookie = `${ANNUAL_WELCOME_BAR_DISMISS_COOKIE}=1; path=/; SameSite=Lax` } catch { /* nada */ }
        }}
      >
        ×
      </button>
    </div>
  )
}

export default function AnnualWelcomeBar({ initial, placement }: { initial: AnnualWelcomeBarInitial | null | undefined; placement: 'app' | 'home' }) {
  if (!initial) return null
  return <Bar initial={initial} placement={placement} />
}
