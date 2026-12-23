'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import HomePricingCheckoutLink, { HomePricingCheckoutGroup } from '@/components/HomePricingCheckoutLink'
import { UiLabel } from '@/components/InterfaceLanguage'
import LandingPlanPrice from '@/components/LandingPlanPrice'
import { ANNUAL_PRICES, TIER_CREDITS, formatCheckoutMoney, type CheckoutTier } from '@/lib/checkoutPricing'
import { contaDeFilmes } from '@/lib/contaDeFilmes'
import { WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth'
import { GRANDES_ZERO, PLANOS_ZERO } from '@/lib/home/homeZeroParede'
import { SEEDANCE_SHORT_FILM_CREDITS, SEEDANCE_SHORT_FILM_SECONDS } from '@/lib/marketingPrice'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { celular, useEmCena, useMovimento } from './emCena'
import { Trecho } from './Parede'

const PLANOS = [
  { tier: 'starter', nome: 'Starter', para: 'For your first AI videos.', botao: 'Select Starter', ritmo: 3200 },
  { tier: 'basic', nome: 'Creator', para: 'For creators who post every week.', botao: 'Get Creator', ritmo: 1700 },
  { tier: 'pro', nome: 'Studio', para: 'For brands, agencies and daily posting.', botao: 'Select Studio', ritmo: 1100 },
] as const satisfies readonly { tier: CheckoutTier; nome: string; para: string; botao: string; ritmo: number }[]

/** Um quadro por filme do mês. Eles viram e trocam de filme enquanto a pessoa olha. */
function Quadros({ quantos, comeco, ritmo }: { quantos: number; comeco: number; ritmo: number }) {
  const caixa = useRef<HTMLDivElement>(null)
  const naTela = useEmCena(caixa)
  const movimento = useMovimento()
  const total = Math.min(9, Math.max(1, quantos)), lado = Math.ceil(Math.sqrt(total)), grande = total === 1
  const lista = grande ? GRANDES_ZERO : PLANOS_ZERO
  const [filmes, setFilmes] = useState(() => Array.from({ length: total }, (_, i) => lista[(comeco + i) % lista.length]))
  const vez = useRef({ quadro: 0, filme: comeco + total })
  useEffect(() => {
    if (!naTela || !movimento) return
    const relogio = setInterval(() => setFilmes(antes => {
      const v = vez.current
      let novo: string
      do novo = lista[v.filme++ % lista.length]; while (antes.includes(novo))
      const onde = v.quadro % antes.length
      v.quadro += antes.length > 4 ? 4 : antes.length > 1 ? 3 : 1
      return antes.map((f, i) => i === onde ? novo : f)
    }), ritmo)
    return () => clearInterval(relogio)
  }, [naTela, movimento, ritmo, lista])
  const tocam = naTela && movimento ? (celular() ? 2 : 3) : 0
  return <div ref={caixa} className="hz-quadros" data-lado={lado} aria-hidden="true">
    {filmes.map((id, i) => <div key={i}><span key={id}><Trecho id={id} grande={grande} toca={i % 3 === 0 && i / 3 < tocam} /></span></div>)}
  </div>
}

export type LinksDosPlanos = Record<CheckoutTier, { mensal: string; anual: string }>

export default function Planos({ signedIn, links, incluido }: { signedIn: boolean; links: LinksDosPlanos; incluido: Record<CheckoutTier, ReactNode> }) {
  const t = useTextoZero()
  const [anual, setAnual] = useState(false)
  return <section id="pricing" className="hz-planos" aria-labelledby="hz-planos-titulo">
    <div className="hz-cab">
      <h2 id="hz-planos-titulo">{t('How many films a month?')}</h2>
      <div className="hz-abas" role="group" aria-label={t('Billing')}>
        <button type="button" aria-pressed={!anual} onClick={() => setAnual(false)}>{t('Monthly')}</button>
        <button type="button" aria-pressed={anual} onClick={() => setAnual(true)}>{t('Annual')}</button>
      </div>
    </div>
    <HomePricingCheckoutGroup isSignedIn={signedIn}><div className="hz-tres">
      {PLANOS.map(({ tier, nome, para, botao, ritmo }, i) => {
        const quantos = contaDeFilmes(TIER_CREDITS[tier]).padrao60
        const primeiroMes = WELCOME20_SITE_OFFER_LIVE && tier !== 'starter'
        return <article key={tier} className="hz-plano" data-tier={tier}>
          <p className="hz-conta"><b>{quantos}</b><span>{t(quantos === 1 ? 'film a month' : 'films a month')}
            <small>{t('or {n} Shorts of {s} s').replace('{n}', String(Math.floor(TIER_CREDITS[tier] / SEEDANCE_SHORT_FILM_CREDITS))).replace('{s}', String(SEEDANCE_SHORT_FILM_SECONDS))}</small></span></p>
          <Quadros quantos={quantos} comeco={[0, 1, 5][i]} ritmo={ritmo} />
          <div className="hz-nome"><h3>{nome}</h3><strong>{anual
            ? <>{formatCheckoutMoney('usd', ANNUAL_PRICES[tier].usd)}<span>{t('/year')}</span></>
            : <LandingPlanPrice tier={tier} variant="big" welcomeFirstMonth={primeiroMes} />}</strong></div>
          <p className="hz-depois">{!anual && primeiroMes ? <LandingPlanPrice tier={tier} variant="then" /> : null}</p>
          <p>{t(para)}<br />{t('{n} credits every month.').replace('{n}', String(TIER_CREDITS[tier]))}</p>
          <HomePricingCheckoutLink href={anual ? links[tier].anual : links[tier].mensal} tier={tier}>{t(botao)}</HomePricingCheckoutLink>
          {incluido[tier]}
        </article>
      })}
    </div></HomePricingCheckoutGroup>
    <p className="hz-fim">{t('Standard 60 s films, using the credits of each month. Cancel anytime.')}<br /><UiLabel>Secure checkout by Stripe&nbsp;·&nbsp;Cancel in one click&nbsp;·&nbsp;Credits refunded automatically if a render fails</UiLabel></p>
  </section>
}
