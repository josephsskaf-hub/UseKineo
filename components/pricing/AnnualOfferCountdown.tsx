'use client'
// KINEO-OFERTA-3H-0411 [fundador 04/11] — a oferta do anual no /pricing, e a linha discreta "Your 50% ends in 2:41:07".
// O fim vem do SERVIDOR (/api/offers/annual-welcome: created_at da conta + 3 h). O navegador só desconta o tempo: o relógio é real e não reinicia.
// Ao zerar, a oferta sai da tela e o cartão volta ao anual normal, sem recarregar.
import { useEffect, useState } from 'react'
import { ANNUAL_WELCOME_API, annualOfferClock, type AnnualOfferKind } from '@/lib/billing/annualWelcomeOffer'
import { holiday2026Open, monthlyFirstMonthAnswer, monthlyFirstMonthChangesAt } from '@/lib/billing/monthlyFirstMonthOffer' // KINEO-MENSAL-3H-0911
import { useNaLingua } from '@/components/NaLingua'
import { aoVoltar } from '@/lib/ui/aoVoltar3012'

export type AnnualOfferState = { kind: AnnualOfferKind; deadlineMs: number }
/** KINEO-MENSAL-3H-0911 — o desconto do 1º mês: o fim no relógio deste navegador (reancorado no tempo do servidor). `ended` = a janela fechou com a página aberta.
 *  `percentOff` é o que o servidor respondeu (o que valia, quando `ended`); `january` = a oferta de janeiro de 2027; `holiday` = a de fim de ano, pela hora do servidor. A hora deste
 *  aparelho nunca decide qual oferta está aberta: ela só mede quanto tempo passou desde a resposta. Com `deadlineMs` nulo não há desconto a mostrar. */
export type MonthlyOfferState = { deadlineMs: number | null; ended: boolean; percentOff: number; january: boolean; holiday: boolean }
/** KINEO-BF-SO-STARTER-2311 — `annualWelcomeInBf`: com a Black Friday aberta (só Starter), as 3 h da conta nova nos planos fora dela (o Creator), com o relógio delas. */
export type WelcomeOffersState = { annual: AnnualOfferState | null; monthly: MonthlyOfferState; annualWelcomeInBf: AnnualOfferState | null; /** KINEO-FILTROS-2-3-0112 — a leitura respondeu (ou falhou) */ checked?: boolean }
const SET_TIMEOUT_MAX_MS = 2_147_000_000
/** Um mês não cabe num setTimeout, e um computador que dormiu acorda com o relógio adiantado: o fim do mensal é conferido de minuto em minuto, na volta para a aba e no primeiro toque. */
const CONFERE_O_FIM_MS = 60_000
const TENTA_DE_NOVO_MS = 15_000
/** Quem volta para a aba depois disto pergunta de novo: o tempo passou, e a pessoa pode ter comprado em outra aba. */
const RELE_NA_VOLTA_MS = 60_000

/** Quem pergunta no mesmo instante divide a mesma resposta: duas peças na página não são duas chamadas. Uma chamada presa não prende as próximas. */
let emVoo: Promise<unknown> | null = null
function perguntaAsOfertas(): Promise<unknown> {
  if (emVoo) return emVoo
  const pedido: Promise<unknown> = fetch(ANNUAL_WELCOME_API, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('offer_unavailable'))))
  const solta = () => { clearTimeout(presa); if (emVoo === pedido) emVoo = null }
  const presa = setTimeout(solta, 10_000)
  emVoo = pedido
  pedido.then(solta, solta)
  return pedido
}

/** UMA leitura de /api/offers/annual-welcome para as duas ofertas das 3 h: o anual (50%) e o 1º mês do mensal. Mesmo relógio, mesma resposta. */
export function useWelcomeOffers(ativo = true): WelcomeOffersState {
  const [offer, setOffer] = useState<AnnualOfferState | null>(null)
  const [monthly, setMonthly] = useState<MonthlyOfferState>({ deadlineMs: null, ended: false, percentOff: 0, january: false, holiday: false })
  const [welcomeInBf, setWelcomeInBf] = useState<AnnualOfferState | null>(null) // KINEO-BF-SO-STARTER-2311
  const [checked, setChecked] = useState(false) // KINEO-FILTROS-2-3-0112 — o /pricing só mostra oferta extra depois desta leitura (uma oferta por vez)
  useEffect(() => {
    if (!ativo) return
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let monthlyTimer: ReturnType<typeof setTimeout> | undefined
    let welcomeInBfTimer: ReturnType<typeof setTimeout> | undefined
    let confereOMensal: (() => void) | null = null, fimDoAnual = Infinity, lidaEm = 0, lendo = false
    // KINEO-MENSAL-3H-0911 — o mensal lê o mesmo relógio do servidor; ao zerar, sai da tela e deixa o aviso de que acabou.
    const mostraMensal = (j: unknown): boolean => {
      const m = monthlyFirstMonthAnswer(j as Parameters<typeof monthlyFirstMonthAnswer>[0])
      if (!m || !(m.endsAtMs > m.nowMs)) return false
      const deadlineMs = Date.now() + (m.endsAtMs - m.nowMs), oferta = { percentOff: m.percentOff, january: m.january, holiday: !m.january && holiday2026Open(m.nowMs) }
      setMonthly({ deadlineMs, ended: false, ...oferta })
      const confere = () => {
        if (!alive || confereOMensal !== confere) return
        clearTimeout(monthlyTimer)
        const falta = deadlineMs - Date.now()
        if (falta > 0) { monthlyTimer = setTimeout(confere, Math.min(falta, CONFERE_O_FIM_MS)); return }
        confereOMensal = null
        // No começo e no fim de janeiro o desconto troca de tamanho: quem estava com a página aberta lê de novo, em vez de ver que acabou.
        if (monthlyFirstMonthChangesAt(m.endsAtMs)) { setMonthly({ deadlineMs: null, ended: false, ...oferta }); leDeNovo(oferta) }
        else setMonthly({ deadlineMs: null, ended: true, ...oferta })
      }
      confereOMensal = confere
      confere()
      return true
    }
    const leDeNovo = (antes: { percentOff: number; january: boolean; holiday: boolean }) => {
      void perguntaAsOfertas()
        .then((j) => { lidaEm = Date.now(); if (alive && !mostraMensal(j)) setMonthly({ deadlineMs: null, ended: true, ...antes }) })
        .catch(() => { if (alive) monthlyTimer = setTimeout(() => leDeNovo(antes), TENTA_DE_NOVO_MS) })
    }
    const mostra = (j: { nowMs?: unknown; offer?: unknown; endsAtMs?: unknown; monthlyOffer?: unknown; monthlyEndsAtMs?: unknown; welcomeOffer?: unknown; welcomeEndsAtMs?: unknown } | null, naVolta: boolean) => {
        if (!alive || !j) return
        lidaEm = Date.now()
        // KINEO-BF-SO-STARTER-2311 — as 3 h do Creator durante a Black Friday: relógio próprio; ao zerar, só elas saem da tela.
        if (j.welcomeOffer === 'welcome_3h' && typeof j.nowMs === 'number' && typeof j.welcomeEndsAtMs === 'number') {
          const welcomeLeft = j.welcomeEndsAtMs - j.nowMs
          if (welcomeLeft > 0) {
            clearTimeout(welcomeInBfTimer)
            setWelcomeInBf({ kind: 'welcome_3h', deadlineMs: Date.now() + welcomeLeft })
            welcomeInBfTimer = setTimeout(() => { if (alive) setWelcomeInBf(null) }, Math.min(welcomeLeft, SET_TIMEOUT_MAX_MS))
          }
        }
        if (!mostraMensal(j) && naVolta) {
          // Voltou e a oferta não é mais desta pessoa (comprou em outra aba, por exemplo): o preço normal, sem dizer que acabou.
          confereOMensal = null; clearTimeout(monthlyTimer)
          setMonthly((antes) => (antes.deadlineMs === null ? antes : { ...antes, deadlineMs: null }))
        }
        if (naVolta) { clearTimeout(timer); fimDoAnual = Infinity }
        const msLeft = (j.offer === 'welcome_3h' || j.offer === 'black_friday_2026') && typeof j.nowMs === 'number' && typeof j.endsAtMs === 'number' ? j.endsAtMs - j.nowMs : 0
        if (!(msLeft > 0)) { if (naVolta) setOffer(null); return }
        fimDoAnual = Date.now() + msLeft
        setOffer({ kind: j.offer as AnnualOfferKind, deadlineMs: fimDoAnual })
        timer = setTimeout(() => { if (alive) setOffer(null) }, Math.min(msLeft, SET_TIMEOUT_MAX_MS))
    }
    const pergunta = (naVolta: boolean) => {
      lendo = true
      void perguntaAsOfertas()
        .then((j) => mostra(j as Parameters<typeof mostra>[0], naVolta))
        .catch(() => undefined)
        .finally(() => { lendo = false; if (alive) setChecked(true) }) // KINEO-FILTROS-2-3-0112
    }
    pergunta(false)
    // O computador dormiu, ou a aba ficou para trás: o preço velho sai antes de a pessoa conseguir apertar o botão dele.
    const confereAgora = () => {
      confereOMensal?.()
      if (Date.now() >= fimDoAnual) { fimDoAnual = Infinity; setOffer(null) }
    }
    return aoVoltar(() => {
      confereAgora()
      if (!lendo && Math.abs(Date.now() - lidaEm) >= RELE_NA_VOLTA_MS) pergunta(true)
    }, () => { alive = false; clearTimeout(timer); clearTimeout(monthlyTimer); clearTimeout(welcomeInBfTimer) }, confereAgora)
  }, [ativo])
  return { annual: offer, monthly, annualWelcomeInBf: welcomeInBf, checked } // KINEO-FILTROS-2-3-0112 (+ checked)
}

export function useAnnualOffer(): AnnualOfferState | null {
  return useWelcomeOffers().annual
}

/** `what` (KINEO-MENSAL-3H-0911): o nome da oferta na frase; sem ele, "Your 50%" como sempre. */
export function AnnualOfferCountdown({ deadlineMs, percentOff, what, testId = 'annual-welcome-countdown' }: { deadlineMs: number; percentOff: number; what?: string; testId?: string }) {
  const naLingua = useNaLingua()
  const [msLeft, setMsLeft] = useState(() => deadlineMs - Date.now())
  useEffect(() => {
    const tick = () => setMsLeft(deadlineMs - Date.now())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [deadlineMs])
  if (msLeft <= 0) return null
  return naLingua(
    <p key={annualOfferClock(msLeft)} data-testid={testId} className="-mt-4 mb-7 text-center text-[12.5px] font-semibold tabular-nums text-[var(--muted2)]">
      {what ?? `Your ${percentOff}%`} ends in {annualOfferClock(msLeft)}
    </p>
  )
}
