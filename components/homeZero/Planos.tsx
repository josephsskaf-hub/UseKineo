'use client'

import Take2Benefit from '@/components/pricing/Take2Benefit'
import { usePlanPercent } from '@/components/pricing/usePrimeiroMes'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import HomePricingCheckoutLink, { HomePricingCheckoutGroup } from '@/components/HomePricingCheckoutLink'
import { UiLabel } from '@/components/InterfaceLanguage'
import LandingPlanPrice from '@/components/LandingPlanPrice'
import { annualOfferCoversTier } from '@/lib/billing/annualWelcomeOffer'
import { ANNUAL_WELCOME_PRICES, ANNUAL_PRICES, formatCheckoutMoney, type CheckoutTier } from '@/lib/checkoutPricing'
import { useCreditosDosPlanos, useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useWelcomeOffers } from '@/components/pricing/AnnualOfferCountdown'
import { TAMANHO_DE_ENTRADA, filmesPorTamanho, type TamanhoDoFilme } from '@/lib/contaDeFilmes'
import { WELCOME20_SITE_OFFER_LIVE } from '@/lib/growth/publicPromoTruth'
import { GRANDES_ZERO, PAREDE_ZERO, PLANOS_ZERO } from '@/lib/home/homeZeroParede'
import { useTextoZero } from '@/lib/home/homeZeroTexto'
import { useEmCena, useMovimento } from './emCena'
import { Trecho } from './Parede'
import SeletorDeTamanho, { CadaFilme } from './TamanhoDoFilme'

const PLANOS = [
  { tier: 'starter', nome: 'Starter', para: 'For your first AI videos.', botao: 'Select Starter', ritmo: 3200 },
  { tier: 'basic', nome: 'Creator', para: 'For creators who post every week.', botao: 'Get Creator', ritmo: 1700 },
  { tier: 'pro', nome: 'Studio', para: 'For brands, agencies and daily posting.', botao: 'Select Studio', ritmo: 1100 },
] as const satisfies readonly { tier: CheckoutTier; nome: string; para: string; botao: string; ritmo: number }[]

/** Um quadro por filme do mês, até 9, ou 12 no plano que passa de 15. Eles viram e trocam de filme enquanto a pessoa olha; cada um abre o filme e o conjunto pausa. */
function Quadros({ quantos, comeco, ritmo, aberto, assiste }: { quantos: number; comeco: number; ritmo: number; aberto: boolean; assiste: (id: string) => void }) {
  const t = useTextoZero()
  const caixa = useRef<HTMLDivElement>(null)
  const naTela = useEmCena(caixa)
  const movimento = useMovimento()
  const total = Math.min(quantos > 15 ? 12 : 9, Math.max(1, quantos)), lado = total === 8 ? 4 : Math.ceil(Math.sqrt(total)), grande = total === 1
  const lista = grande ? GRANDES_ZERO : PLANOS_ZERO
  const [filmes, setFilmes] = useState(() => Array.from({ length: total }, (_, i) => lista[(comeco + i) % lista.length]))
  const vez = useRef({ quadro: 0, filme: comeco + total })
  // null: segue a preferência de movimento da pessoa. true ou false: ela apertou o botão.
  const [manual, setManual] = useState<boolean | null>(null)
  const [sobre, setSobre] = useState(false)
  useEffect(() => { if (!movimento) setManual(null) }, [movimento])
  const ligado = manual ?? movimento
  // Cada quadro usa seu trecho curto. Pausar mantém o quadro atual e sair da tela libera os vídeos.
  const montarTrechos = naTela && (movimento || manual !== null)
  const anda = naTela && !aberto && ligado
  // Grade com mais de quatro: metade em movimento e metade na capa, trocando de lugar. São 15 vídeos na tela, não 25.
  const emMovimento = (i: number) => total <= 4 || i % 2 === 0
  useEffect(() => {
    // Com o mouse ou o teclado em cima ninguém troca: o filme que a pessoa vai abrir é o que ela está vendo.
    if (!anda || sobre) return
    const relogio = setInterval(() => setFilmes(antes => {
      const v = vez.current
      let novo: string
      do novo = lista[v.filme++ % lista.length]; while (antes.includes(novo))
      const onde = v.quadro % antes.length
      v.quadro += antes.length > 4 ? 4 : antes.length > 1 ? 3 : 1
      return antes.map((f, i) => i === onde ? novo : f)
    }), ritmo)
    return () => clearInterval(relogio)
  }, [anda, sobre, ritmo, lista])
  return <div ref={caixa} className="hz-exemplos" onPointerEnter={() => setSobre(true)} onPointerLeave={() => setSobre(false)}
    onFocus={e => { if (e.target.matches(':focus-visible')) setSobre(true) }} onBlur={() => setSobre(false)}>
    <div className="hz-quadros" data-lado={lado}>
      {filmes.map((id, i) => <button type="button" key={i} data-plan-film={id} aria-haspopup="dialog" aria-label={t('Watch') + ' · ' + PAREDE_ZERO[id].title} onClick={() => assiste(id)}>
        <span key={id}><Trecho id={id} grande={grande} toca={montarTrechos && emMovimento(i)} parado={!anda} /></span></button>)}
    </div>
    <button type="button" className="hz-pausa" data-plan-pause="" aria-label={t(ligado ? 'Pause the films' : 'Play the films')} onClick={() => setManual(!ligado)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ligado ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} /></svg></button>
  </div>
}

/** O filme inteiro do quadro escolhido, com som e controles. */
function Cinema({ id, fecha }: { id: string; fecha: () => void }) {
  const t = useTextoZero()
  const tela = useRef<HTMLDialogElement>(null)
  useEffect(() => { tela.current?.showModal() }, [])
  const filme = PAREDE_ZERO[id]
  return <dialog ref={tela} className="hz-cinema" aria-labelledby="hz-cinema-titulo" onClose={fecha} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
    <div><h3 id="hz-cinema-titulo">{filme.title}</h3><button type="button" aria-label={t('Close')} onClick={() => tela.current?.close()}>×</button></div>
    <video src={filme.src} poster={filme.poster} controls autoPlay playsInline aria-label={filme.title} />
  </dialog>
}

export type LinksDosPlanos = Record<CheckoutTier, { mensal: string; anual: string }>

export default function Planos({ signedIn, links, incluido }: { signedIn: boolean; links: LinksDosPlanos; incluido: Record<CheckoutTier, ReactNode> }) {
  const t = useTextoZero()
  const [anual, setAnual] = useState(false)
  const [aberto, setAberto] = useState<string | null>(null)
  const [tamanho, setTamanho] = useState<TamanhoDoFilme>(TAMANHO_DE_ENTRADA)
  const regra = useRegraDaCompra(), TIER_CREDITS = useCreditosDosPlanos() // KINEO-CREDITO-POR-SEGUNDO-2612
  // NATAL-NA-HOME-2512 — a mesma leitura da página de planos: sem a resposta do servidor para esta pessoa, vale o preço de lista.
  const { monthly, annual } = useWelcomeOffers()
  const { deadlineMs, percentOff, january } = monthly, percent = usePlanPercent(deadlineMs !== null ? percentOff : 0)
  return <section id="pricing" className="hz-planos" aria-labelledby="hz-planos-titulo">
    <div className="hz-cab">
      <h2 id="hz-planos-titulo">{t('How many films a month?')}</h2>
      <SeletorDeTamanho valor={tamanho} muda={setTamanho} onde="home" classe="hz-tamanho" />
      <div className="hz-abas" role="group" aria-label={t('Billing')}>
        <button type="button" aria-pressed={!anual} onClick={() => setAnual(false)}>{t('Monthly')}</button>
        <button type="button" aria-pressed={anual} onClick={() => setAnual(true)}>{t('Annual')}</button>
      </div>
    </div>
    <HomePricingCheckoutGroup isSignedIn={signedIn}><div className="hz-tres">
      {PLANOS.map(({ tier, nome, para, botao, ritmo }, i) => {
        const descontoDoMes = percent(tier)
        const quantos = filmesPorTamanho(TIER_CREDITS[tier], tamanho, regra)
        const primeiroMes = WELCOME20_SITE_OFFER_LIVE && tier !== 'starter'
        return <article key={tier} className="hz-plano" data-tier={tier}>
          <p className="hz-conta" aria-live="polite"><b key={tamanho}>{quantos}</b><span key={quantos + '/' + tamanho}>{t(quantos === 1 ? 'film a month' : 'films a month')}
            <CadaFilme filmes={quantos} segundos={tamanho} /></span></p>
          <Quadros key={quantos} quantos={quantos} comeco={[0, 1, 5][i]} ritmo={ritmo} aberto={aberto !== null} assiste={setAberto} />
          <div className="hz-nome"><h3>{nome}</h3><strong key={`${anual}${descontoDoMes}`}>{anual
            ? <>{formatCheckoutMoney('usd', annual && annualOfferCoversTier(tier) ? ANNUAL_WELCOME_PRICES[tier].usd : ANNUAL_PRICES[tier].usd)}<span>{t('/year')}</span></>
            : <LandingPlanPrice tier={tier} variant="big" welcomeFirstMonth={primeiroMes} primeiroMes={descontoDoMes} />}</strong></div>
          <p key={`${anual}${descontoDoMes}`} className="hz-depois">{!anual && (primeiroMes || descontoDoMes > 0) ? <LandingPlanPrice tier={tier} variant="then" primeiroMes={descontoDoMes} soEmJaneiro={january} /> : null}</p>
          <p>{t(para)}<br />{t('{n} credits every month.').replace('{n}', String(TIER_CREDITS[tier]))}<Take2Benefit tier={tier} /></p>
          <HomePricingCheckoutLink href={anual ? links[tier].anual : links[tier].mensal} tier={tier}>{t(botao)}</HomePricingCheckoutLink>
          {incluido[tier]}
        </article>
      })}
    </div></HomePricingCheckoutGroup>
    <p className="hz-fim"><Take2Benefit />{t('Standard films, using the credits of each month. Cancel anytime.')}<br /><UiLabel>Secure checkout by Stripe&nbsp;·&nbsp;Cancel in one click&nbsp;·&nbsp;Credits refunded automatically if a render fails</UiLabel></p>
    {aberto && <Cinema id={aberto} fecha={() => setAberto(null)} />}
  </section>
}
