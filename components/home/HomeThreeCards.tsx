'use client'

import { articleFilmHref } from '@/lib/growth/articleFilmHref'

// KINEO-HOME-3-CARDS-1910 — os 3 cards de produto da primeira dobra da home: Filmes · Anúncios de Produto · Anúncios UGC.
// Dados, destinos e medição em lib/ui/homeThreeCards.ts (puro); guardião scripts/test-home-3-cards-1910.mjs. Mesma
// linguagem visual das 2 portas (HomeTwoDoors: cantos 18/14, mídia escura, título forte, botão azul da casa) — produto novo
// entra DENTRO da home antiga, no lugar das portas, só para quem o interruptor abre (KineoLanding).
//
// Movimento: o vídeo só toca enquanto o card está na tela (IntersectionObserver); prefers-reduced-motion = pôster parado.
// Sem preço em lugar nenhum (cartão de vídeo = motor/produto + nome). Os botões dos anúncios dizem "grátis" só com a amostra
// no ar (ADS_SAMPLE_LIVE) e na língua da interface (lib/ads/sample.ts, 16 línguas).
import Link from 'next/link'
import { useEffect, useState } from 'react' // KINEO-PAGINAS-IA-CLARAS-2110 [TRAVA 8.2 — vai do fundador 21/10 "a preta está muito longe do que é o site"]
import { UiLabel, useInterfaceLanguage, useUiCopy } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { ADS_SAMPLE_LIVE } from '@/lib/ads/sample' // KINEO-HOME-CARDS-BOTOES-2010
import { homeCardBotao } from '@/lib/ui/homeCardBotoes0411' // KINEO-BOTOES-SEM-FREE-0411 — o nome do botão, sem "free"
import { HOME_CARD_MENOR_CSS, HOME_CARD_TRAILERS_0411 } from '@/lib/ui/homeCardsTrailer0411' // KINEO-CARDS-TRAILER-0411
import {
  // HOME_CARD_BADGE saiu do import — KINEO-HOME-CARDS-CLAROS-2010: o selo do motor não aparece mais nos cards (fundador 21/10: "pode tirar o motor de todos os cards desses 4 primeiros")
  HOME_CARD_COPY,
  HOME_CARD_EVENT,
  HOME_CARD_ORDER,
  homeCardClickMetadata,
  homeCardClip,
  homeCardHref,
  type HomeCardId,
  type HomeCardPlaylist,
} from '@/lib/ui/homeThreeCards'
import { WOLF_CARTOON_PREVIEW, MARS_FILM_PREVIEW, MARS_FIRST_PAINT_POSTER, marsCardCopy, pumpkinCardCopy } from '@/lib/ui/homeFocusedShowcase2511'
import { createEntryForSignupHref } from '@/lib/create/entry' // KINEO-ENTRADAS-TELA-NOVA-1011 [fundador 10/11: "1 sim, todas as telas vão pro modelo novo"]
import { homeCardLinha } from '@/lib/ui/homeCardLinha0411' // KINEO-FLUXO2-F-0411
import HomeProductAdsReel from '@/components/home/HomeProductAdsReel' // KINEO-BEBE-QUE-FALA-2010 — o reel do card de produto no modo 4 cards
import HomeKidsCard from '@/components/home/HomeKidsCard' // KINEO-BEBE-QUE-FALA-2010 — o 4º card (AI Kids Cartoons), só com o interruptor
import { HOME_CARDS_AJUSTE_CSS, HOME_KIDS_CARD_CSS } from '@/lib/ui/homeKidsCard' // KINEO-BEBE-QUE-FALA-2010 — a grade de 4 colunas mora num <style> próprio, emitido só com o card ligado
import { UGC_PILLAR_PATH, UGC_PILLAR_PT_PATH } from '@/lib/seo/paginasUgc2010' // KINEO-PAGINAS-UGC-2010 — o guia do AI UGC Ads ao lado do título dos cards
import { vemDoChatgpt } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110 [TRAVA 8.2 — vai do fundador 21/10 "a preta está muito longe do que é o site"]
import { ADS_VISIVEL } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-ADS-3011 — com o Ads escondido, os cards de anúncio e o guia UGC saem

import HomeCardCycleMedia, { HOME_CARD_CYCLE_CSS } from '@/components/home/HomeCardCycleMedia' // KINEO-CARDS-GIRO-2410
import { useAdsEligibility } from '@/components/ads/useAdsEligibility' // KINEO-ADS-SIMPLES-2810 — logado: o rótulo "grátis" só quando a amostra está aberta para ESTA pessoa
import { adsDoorSaysFree } from '@/lib/ads/eligibilityPure' // KINEO-ADS-SIMPLES-2810 — lib pura

export const HOME_THREE_CARDS_CSS = `
.klp .k3c{position:relative;z-index:1;padding:26px 0 8px}
.k3c-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0 2px 14px}
.k3c-kicker{margin:0;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted,#5A5F67)}
.k3c-more{font-size:13px;font-weight:700;color:var(--home-action,#0A5CFF);text-decoration:none;white-space:nowrap} /* KINEO-PAGINAS-UGC-2010 */
.k3c-more:hover{text-decoration:underline} /* KINEO-PAGINAS-UGC-2010 */
.k3c-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;max-width:95%;margin-inline:auto} /* KINEO-HOME-CARDS-BOTOES-2010 — os 3 cards 5% menores no computador */
.k3c-card{position:relative;display:block;aspect-ratio:5/6;border-radius:22px;overflow:hidden;isolation:isolate;background:#0B0E14;color:#fff;outline:none;border:1px solid var(--home-line,rgba(14,17,22,.08));box-shadow:0 1px 2px rgba(10,14,22,.06),0 22px 44px -26px rgba(10,14,22,.55);transition:transform .45s cubic-bezier(.2,.7,.2,1),box-shadow .45s cubic-bezier(.2,.7,.2,1)}
.k3c-card:hover{transform:translateY(-4px);box-shadow:0 2px 4px rgba(10,14,22,.08),0 34px 60px -28px rgba(10,14,22,.62)}
.k3c-card:focus-visible{outline:3px solid var(--home-action,#0A5CFF);outline-offset:4px}
.k3c-media{position:absolute;inset:0;z-index:0}
.k3c-media video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 42%;display:block;transform:scale(1.001);transition:transform 1.1s cubic-bezier(.2,.7,.2,1)}
.k3c-card:hover .k3c-media video{transform:scale(1.045)}
.k3c-card[data-home-card="films"] .k3c-media video{object-position:50% 16%}
.k3c-card[data-home-card="product_ads"] .k3c-media video{object-position:50% 86%}
.k3c-card[data-home-card="ugc_ads"] .k3c-media video{object-position:50% 60%}
.k3c-shade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(5,7,11,.12) 0%,rgba(5,7,11,0) 14%,rgba(5,7,11,0) 50%,rgba(5,7,11,.42) 72%,rgba(5,7,11,.7) 100%)} /* KINEO-LETRA-12-1111 [CEO 11/11: a frase do cartão quase some na espuma] — degradê mais forte só no terço de baixo (atrás do texto); o meio do vídeo segue limpo · KINEO-HOME-CARDS-CLAROS-2010 — v2 (fundador 21/10: "ainda está com problema na parte de baixo, parece uma sombra"): só um degradê curto e leve atrás do texto */
.k3c-glass{display:none} /* KINEO-HOME-CARDS-CLAROS-2010 — v2: o vidro fosco saiu (o desfoque virava mancha escura); o vídeo fica nítido até embaixo */
.k3c-card[data-home-card="films"] .k3c-media video{object-position:50% 0% !important;transform-origin:50% 0;transform:scale(1.1)} /* KINEO-HOME-CARDS-CLAROS-2010 — v2 letreiro: sem o vidro, o letreiro queimado do vídeo não pode cair cortado atrás do título/botão (farol: o letreiro de baixo, a ~70% do vídeo, sai do quadro) */
.k3c-card[data-home-card="films"]:hover .k3c-media video{transform:scale(1.14)} /* KINEO-HOME-CARDS-CLAROS-2010 — v2 letreiro: sem o vidro, o letreiro queimado do vídeo não pode cair cortado atrás do título/botão */
.k3c-card[data-home-card="product_ads"] .k3c-media video:not([data-trio]){object-position:50% 0% !important;transform-origin:50% 0;transform:scale(1.12)} /* KINEO-HOME-CARDS-CLAROS-2010 — v2 letreiro: sem o vidro, o letreiro queimado do vídeo não pode cair cortado atrás do título/botão (LUME: o letreiro de baixo, a ~70–77%, sai; o de cima, a ~18–27%, fica inteiro no meio do card) */
.k3c-card[data-home-card="product_ads"]:hover .k3c-media video:not([data-trio]){transform:scale(1.16)} /* KINEO-HOME-CARDS-CLAROS-2010 — v2 letreiro: sem o vidro, o letreiro queimado do vídeo não pode cair cortado atrás do título/botão */
.k3c-card[data-home-card="kids_cartoon"] .k3c-media video{object-position:50% 70% !important} /* KINEO-HOME-CARDS-CLAROS-2010 — v2 letreiro: sem o vidro, o letreiro queimado do vídeo não pode cair cortado atrás do título/botão (desenho: o letreiro, a ~55–62% do vídeo, sobe inteiro para cima do título) */
@media (max-width:760px){.k3c-card[data-home-card="kids_cartoon"] .k3c-media video{object-position:50% 100% !important}} /* KINEO-HOME-CARDS-CLAROS-2010 — v2 letreiro: sem o vidro, o letreiro queimado do vídeo não pode cair cortado atrás do título/botão (no celular o card é 5:6: o letreiro sobe ainda mais, para cima do título) */
.k3c-badge{position:absolute;left:16px;top:16px;z-index:2;display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:800;letter-spacing:.11em;padding:7px 10px;border-radius:999px;color:#fff;background:rgba(10,12,18,.46);border:1px solid rgba(255,255,255,.2);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.k3c-badge::before{content:'';width:6px;height:6px;border-radius:50%;background:#7CF0B2;box-shadow:0 0 0 3px rgba(124,240,178,.18)}
.k3c-body{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:22px 22px 22px}
.k3c-title{margin:0;font-size:clamp(1.3rem,1.75vw,1.7rem);line-height:1.08;letter-spacing:-.025em;font-weight:800;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.45),0 2px 18px rgba(0,0,0,.55)} /* KINEO-HOME-CARDS-CLAROS-2010 — v2: a leitura vem da sombra do texto, não de laje nem de vidro */
.k3c-sub{margin:0;max-width:34ch;font-size:15px;line-height:1.42;font-weight:600;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.7),0 2px 18px rgba(0,0,0,.6)} /* KINEO-HOME-CARDS-CLAROS-2010 — v2: era .84 sem sombra */
.klp .k3c-cta{margin-top:8px;display:inline-flex;align-items:center;gap:8px;padding:11px 16px;font-size:14px;font-weight:750;border-radius:999px}
.k3c-cta .k3c-arrow{display:inline-block;transition:transform .3s ease}
.k3c-card:hover .k3c-arrow{transform:translateX(3px)}
@media (max-width:1100px) and (min-width:761px){
.k3c-grid{gap:14px}
.k3c-card{aspect-ratio:3/4}
.k3c-body{padding:18px}
.k3c-sub{font-size:14px}
}
@media (max-width:760px){
.klp .k3c{padding-top:16px}
.k3c-head{margin:0 0 12px}
.k3c-grid{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;margin:0 -20px;padding:2px 20px 14px;scroll-padding:0 20px}
.k3c-grid{max-width:none} /* KINEO-HOME-CARDS-BOTOES-2010 — no celular a faixa segue rolando de ponta a ponta (o 95% é só do computador) */
.k3c-grid::-webkit-scrollbar{display:none}
.k3c-card{flex:0 0 80%;max-width:340px;scroll-snap-align:start;border-radius:20px}
.k3c-card:hover{transform:none}
.k3c-body{padding:18px}
.k3c-title{font-size:1.4rem}
.k3c-sub{font-size:14px}
}
@media (prefers-reduced-motion:reduce){.k3c-card,.k3c-media video,.k3c-arrow{transition:none}.k3c-card:hover .k3c-media video{transform:none}}
`

const FOCUSED_HOME_CARDS_CSS = `
@media (max-width:760px){
.k3c-grid[data-home-four-examples]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));margin:0;padding:0;overflow:visible}
.k3c-grid[data-home-four-examples] .k3c-card{min-height:170px;max-width:none!important}
.klp .k3c-card[data-pumpkin-story] .k3c-sub{display:block!important;font-size:12px;line-height:1.25}
.k3c-grid[data-home-four-examples] .k3c-body{gap:5px;padding:12px!important}
.k3c-grid[data-home-four-examples] .k3c-title{font-size:clamp(1rem,4.3vw,1.4rem)!important;overflow-wrap:anywhere}
.klp .k3c-grid[data-home-four-examples] .k3c-cta{margin-top:4px!important;padding:7px 9px!important;font-size:12px!important;white-space:normal}
}
`

type HomeCardChoice = {
  card: HomeCardId | 'kids_cartoon'
  key: string
  featuredPlaylist?: HomeCardPlaylist
}

const FOCUSED_HOME_CARDS: readonly HomeCardChoice[] = [
  { card: 'films', key: 'films' },
  { card: 'films', key: 'mars', featuredPlaylist: [MARS_FILM_PREVIEW] },
  { card: 'kids_cartoon', key: 'wolf', featuredPlaylist: [WOLF_CARTOON_PREVIEW] },
  { card: 'kids_cartoon', key: 'cartoon' },
]

// KINEO-CARDS-GIRO-2410 — all cards share the event-driven double buffer.
function CardMedia({ card, language, featuredPlaylist }: { card: HomeCardId; language: string; featuredPlaylist?: HomeCardPlaylist }) {
  return <HomeCardCycleMedia firstPaintPoster={featuredPlaylist?.[0] === MARS_FILM_PREVIEW ? MARS_FIRST_PAINT_POSTER : undefined} card={card} language={language} playlist={HOME_CARD_TRAILERS_0411[card]} featuredPlaylist={featuredPlaylist} /> // KINEO-CARDS-TRAILER-0411 — Filmes mostra só o trailer; Produto e UGC seguem iguais
}

import HomePortasCelular from '@/components/home/HomePortasCelular' // KINEO-CELULAR-A-0611

// KINEO-ENTRADAS-TELA-NOVA-1011 — entradaNova: só a HOME passa true (para quem está LOGADO, o card Films e a caixa do celular abrem a aba Film da tela nova; visitante = o de hoje); as páginas
// de SEO (components/seo/PaginaClara.tsx) não passam e ficam byte a byte no destino antigo. Os cards de anúncio levam dado (?entry=) e não mudam.
export default function HomeThreeCards({ signedIn, kidsCard = false, entradaNova = false, focusedShowcase = false, filmCampaign }: { filmCampaign?: string; signedIn: boolean; kidsCard?: boolean; entradaNova?: boolean; focusedShowcase?: boolean }) { // KINEO-BEBE-QUE-FALA-2010 — + kidsCard (o 4º card); era: export default function HomeThreeCards({ signedIn }: { signedIn: boolean }) {
  const copy = useUiCopy()
  const language = useInterfaceLanguage()
  const mars = marsCardCopy(language)
  const [chatgptArrival, setChatgptArrival] = useState(false) // KINEO-PAGINAS-IA-CLARAS-2110 — SSR e primeira hidratação usam a mesma ordem.
  useEffect(() => { // KINEO-PAGINAS-IA-CLARAS-2110 — regra compartilhada pela home e pelas páginas de entrada; sem persistir origem.
    setChatgptArrival(vemDoChatgpt(new URLSearchParams(window.location.search).get('utm_source'), document.referrer))
  }, []) // KINEO-PAGINAS-IA-CLARAS-2110
  const fullCardOrder: readonly (HomeCardId | 'kids_cartoon')[] = kidsCard // KINEO-PAGINAS-IA-CLARAS-2110
    ? chatgptArrival ? ['kids_cartoon', ...HOME_CARD_ORDER] : [...HOME_CARD_ORDER, 'kids_cartoon'] // KINEO-PAGINAS-IA-CLARAS-2110
    : HOME_CARD_ORDER // KINEO-PAGINAS-IA-CLARAS-2110 — interruptor desligado mantém os três cards de sempre.
  const cardChoices: readonly HomeCardChoice[] = (focusedShowcase ? FOCUSED_HOME_CARDS : fullCardOrder.map(card => ({ card, key: card })))
    .filter(c => ADS_VISIVEL || (c.card !== 'product_ads' && c.card !== 'ugc_ads')) // KINEO-ESCONDE-ADS-3011 — dono 30/11 15:30: os cards de anúncio saem (as páginas /ads e /ai-ugc-ads seguem no ar)
  const fourColumns = focusedShowcase || kidsCard
  // keepalive do trackEvent entrega o POST mesmo com a página saindo pelo link (mesmo padrão das portas).
  const track = (card: HomeCardId, position: number) => { void trackEvent(HOME_CARD_EVENT, { ...homeCardClickMetadata(card, signedIn), position }) } // KINEO-PAGINAS-IA-CLARAS-2110 — posição real, inclusive quando o Cartoon vem primeiro.
  const elegibilidade = useAdsEligibility(signedIn) // KINEO-ADS-SIMPLES-2810 — null até responder (ou sem sessão): o rótulo de antes
  const adsCta = (card: HomeCardId) => homeCardBotao(card, language, ADS_SAMPLE_LIVE && (elegibilidade === null || adsDoorSaysFree(signedIn, elegibilidade.state))) // KINEO-HOME-CARDS-BOTOES-2010 — um botão diferente por card (fundador 20/10) // KINEO-ADS-SIMPLES-2810 — porta honesta: "grátis" só para visitante ou amostra aberta; era: homeCardAdsCta(card, language, ADS_SAMPLE_LIVE)
  return (
    <section className="k3c" aria-label={copy('Choose what to make')} data-home-3-cards="1">
      <style dangerouslySetInnerHTML={{ __html: HOME_THREE_CARDS_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: HOME_CARDS_AJUSTE_CSS }} />{/* KINEO-BEBE-QUE-FALA-2010 — enquadramento dos cards de hoje (letreiro do vídeo nunca cortado na borda; UGC mais claro), sempre */}
      {focusedShowcase ? <style dangerouslySetInnerHTML={{ __html: FOCUSED_HOME_CARDS_CSS }} /> : null}
      {fourColumns ? <style dangerouslySetInnerHTML={{ __html: HOME_KIDS_CARD_CSS + HOME_CARD_MENOR_CSS }} /> : null}{/* KINEO-BEBE-QUE-FALA-2010 — desligado: nem o <style> nasce */}
      <style dangerouslySetInnerHTML={{ __html: HOME_CARD_CYCLE_CSS }} />{/* KINEO-CARDS-GIRO-2410 */}
      <div className="wrap">
        <div className="k3c-head"><p className="k3c-kicker"><UiLabel>Choose what to make</UiLabel></p>{!focusedShowcase && ADS_VISIVEL && <Link className="k3c-more" href={language === 'pt' ? UGC_PILLAR_PT_PATH : UGC_PILLAR_PATH} data-home-ugc-guide="1"><UiLabel>How AI UGC ads work</UiLabel> →</Link>}</div>{/* KINEO-PAGINAS-UGC-2010 */}
        <div className="k3c-grid" data-k3c-cols={fourColumns && cardChoices.length >= 4 ? '4' : undefined /* KINEO-ESCONDE-ADS-3011 — sem os 2 cards de anúncio, a grade não reserva 4 colunas */} data-home-four-examples={focusedShowcase || undefined}>{/* KINEO-BEBE-QUE-FALA-2010 — undefined = o atributo nem é emitido (home de hoje); era: <div className="k3c-grid"> */}
          {cardChoices.map(({ card, key, featuredPlaylist }, index) => card === 'kids_cartoon' ? ( // KINEO-PAGINAS-IA-CLARAS-2110 — ordem DOM e teclado seguem a ordem visual; chaves estáveis.
            <HomeKidsCard key={key} story={key === 'cartoon' ? pumpkinCardCopy(language) : undefined} featuredPlaylist={featuredPlaylist} signedIn={signedIn} position={index + 1} entradaNova={entradaNova} /> // KINEO-PAGINAS-IA-CLARAS-2110
          ) : (
            <Link key={key} href={articleFilmHref(entradaNova ? createEntryForSignupHref(homeCardHref(card, signedIn), signedIn) : homeCardHref(card, signedIn), filmCampaign)} className="k3c-card" data-mars-story={key === 'mars' || undefined} data-home-card={card} onClick={() => track(card, index + 1)}>
              {kidsCard && card === 'product_ads' ? <HomeProductAdsReel language={language} /> : <CardMedia card={card} language={language} featuredPlaylist={featuredPlaylist} />}{/* KINEO-BEBE-QUE-FALA-2010 — modo 4 cards: o reel Lume + 3 trios no card de produto; era: <CardMedia card={card} language={language} /> */}
              <span className="k3c-shade" aria-hidden="true" />
              <span className="k3c-glass" aria-hidden="true" />
              {/* KINEO-HOME-CARDS-CLAROS-2010 — sem o selo do motor (fundador 21/10: "pode tirar o motor de todos os cards desses 4 primeiros"); era: <span className="k3c-badge" aria-hidden="true">{HOME_CARD_BADGE[card]}</span> */}
              <span className="k3c-body">
                <h2 className="k3c-title">{key === 'mars' ? mars.title : copy(HOME_CARD_COPY[card].title)}</h2>
                <p className="k3c-sub">{key === 'mars' ? mars.subtitle : copy(homeCardLinha(card))}</p>
                <span className="btn btn-blue k3c-cta">{card === 'films' ? <UiLabel>Make my film</UiLabel> : adsCta(card)} <span className="k3c-arrow" aria-hidden="true">→</span></span>{/* KINEO-HOME-CARDS-BOTOES-2010 */}
              </span>
            </Link>
          ))}
        </div>
      </div>
      <HomePortasCelular filmCampaign={filmCampaign} signedIn={signedIn} entradaNova={entradaNova} focusedShowcase={focusedShowcase} />{/* KINEO-CELULAR-A-0611 · KINEO-ENTRADAS-TELA-NOVA-1011 */}
    </section>
  )
}
