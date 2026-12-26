// KINEO-PRECOS-CARTAO-VALOR-2026-10-09 — o cartão de plano que mostra o que o plano COMPRA (pedido do fundador, 09/10,
// prints da InVideo): créditos → imagens Nano Banana Pro, clipes e filmes por motor. Só MARCAÇÃO e estilo: os números saem
// de lib/pricingPlanValue.ts (que lê as funções que a rota cobra, pelo MESMO modelo das tabelas do /pricing) e o botão chama
// o MESMO handleBuy da página.
//
// KINEO-PRECOS-REFINO-2026-10-09 (fundador, madrugada de 09/10, print da InVideo ao lado): "mais refinado, menos cores, mais
// fácil da pessoa ver… texto mais amigável… o botão de comprar no meio do plano, abaixo do preço: Get Starter, Get Creator,
// Get Studio". O cartão segue o desenho da InVideo: painel do topo (nome, frase, créditos = o que eles compram), preço com o
// mensal riscado no anual, o botão logo abaixo do preço, a economia do anual, e depois a lista por motor e o que vem incluso.
// UMA família (a do site), seis tamanhos com papel fixo, e UMA cor de destaque por paleta (o plano popular e o botão dele).
// As 4 paletas são opções para o fundador escolher o norte: porcelana (a do site, segue o tema claro/escuro), cobalto,
// âmbar e tinta (palco escuro). A página escolhe por PRICING_VALUE_PALETTE (app/pricing/PricingClient.tsx); ?tema= mostra
// as outras só para quem abrir o link.
//
// O cartão calcula os próprios números (planValueFor + twoProductsModelForPage) em vez de recebê-los prontos: os harnesses
// de render do /pricing trocam todo import de @/components por um stub, e uma conta feita dentro do PricingClient com uma função
// importada de componente quebrava a página no teste.
import type { ReactNode } from 'react'
import { twoProductsModelForPage } from '@/components/pricing/TwoProductsPricing'
import { IMG_NANOBANANA_CR } from '@/lib/marketingPrice'
import { TIER_CREDITS } from '@/lib/checkoutPricing'
import { contaDeFilmes } from '@/lib/contaDeFilmes' // KINEO-CARTAO-DUAS-CONTAS-0511
import { creditCostForDuration } from '@/lib/credits/engineCost' // KINEO-PRICING-CONFIANCA-3011
import { planValueCardLines, planValueFor, type PlanValue } from '@/lib/pricingPlanValue'
import type { RegraDoCredito } from '@/lib/credits/regraDoCredito2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import { useRegraDaCompra } from '@/lib/credits/regraNaTela2701' // KINEO-CREDITO-POR-SEGUNDO-2612
import PlanFilmExample from './PlanFilmExample'
import { useNaLingua } from '@/components/NaLingua'
// KINEO-CHECKOUT-CLAREZA-1610 — o custo por filme (mesma régua da linha de filmes do cartão) e a garantia única sob o botão.
// KINEO-AVULSO-GARANTIA-2810 — "refazemos ou devolvemos" sob o botão de compra (copy que o suporte honra à mão).

export type PlanValueTier = 'starter' | 'basic' | 'pro'

export const PLAN_VALUE_PALETTES = ['porcelana', 'cobalto', 'ambar', 'tinta'] as const
export type PlanValuePalette = (typeof PLAN_VALUE_PALETTES)[number]
export const isPlanValuePalette = (x: unknown): x is PlanValuePalette =>
  typeof x === 'string' && (PLAN_VALUE_PALETTES as readonly string[]).includes(x)

export const PLAN_VALUE_TAGLINES: Record<PlanValueTier, string> = {
  starter: 'For your first AI videos',
  basic: 'For creators who post every week',
  pro: 'For brands, agencies and daily posting',
}

/** A imagem do cartão: Nano Banana Pro ao custo da rota /api/images/generate (espelho em lib/marketingPrice.ts). */
export const PLAN_VALUE_IMAGE = { label: 'Nano Banana Pro', creditsEach: IMG_NANOBANANA_CR }

/** O que `credits` compra por mês, com o modelo que o /pricing mostra hoje. */
export function planValueForPage(credits: number, regra?: RegraDoCredito): PlanValue {
  return planValueFor(credits, twoProductsModelForPage(regra), PLAN_VALUE_IMAGE)
}

// Vai para a página por <style dangerouslySetInnerHTML> (string fixa, sem dado de fora): como filho de <style>, o React
// escapa o '>' do seletor no servidor, o navegador recebe outro CSS e a hidratação da página inteira quebra.
export const PLAN_VALUE_STAGE_CSS = `
.pv-stage{--pv-card-bg:var(--card);--pv-head-bg:var(--card2);--pv-line:var(--border);--pv-text:var(--text);--pv-muted:var(--muted);
  --pv-faint:var(--muted2);--pv-accent:var(--indigo);--pv-chip-bg:var(--accent-soft);--pv-chip-text:var(--indigo);--pv-pop-line:var(--indigo);
  --pv-pop-bg:var(--card);--pv-pop-shadow:none;--pv-cta-bg:var(--text);--pv-cta-text:var(--bg);
  --pv-cta-pop-bg:var(--indigo);--pv-cta-pop-text:var(--on-accent);
  position:relative;margin:4px auto 0;max-width:1120px;color:var(--pv-text);font-family:var(--font-sans)}
.pv-stage[data-palette=cobalto],.pv-stage[data-palette=ambar],.pv-stage[data-palette=tinta]{color-scheme:dark;
  --pv-card-bg:#0F131A;--pv-head-bg:#171C26;--pv-line:#232A37;--pv-text:#F2F4F7;--pv-muted:#A3ABB8;--pv-faint:#707A8A;
  --pv-cta-bg:#F2F4F7;--pv-cta-text:#07090D;padding:28px 20px 24px;border-radius:28px;background:#07090D}
.pv-stage[data-palette=cobalto]{--pv-accent:#4D8DFF;--pv-chip-bg:rgba(77,141,255,.16);--pv-chip-text:#A9C6FF;--pv-pop-line:rgba(77,141,255,.7);
  --pv-pop-bg:linear-gradient(180deg,#132036 0%,#0F131A 52%);--pv-pop-shadow:0 30px 70px -38px rgba(77,141,255,.6);--pv-cta-pop-bg:#0A5CFF;--pv-cta-pop-text:#FFFFFF;
  background:radial-gradient(900px 340px at 50% -14%,rgba(77,141,255,.16),transparent 62%),#07090D}
.pv-stage[data-palette=ambar]{--pv-accent:#F5A524;--pv-chip-bg:rgba(245,165,36,.16);--pv-chip-text:#FFD27A;--pv-pop-line:rgba(245,165,36,.62);
  --pv-pop-bg:linear-gradient(180deg,#241A0D 0%,#0F131A 55%);--pv-pop-shadow:0 30px 70px -38px rgba(245,165,36,.5);--pv-cta-pop-bg:#F5A524;--pv-cta-pop-text:#1A1206;
  background:radial-gradient(900px 340px at 50% -14%,rgba(245,165,36,.11),transparent 62%),#07090D}
.pv-stage[data-palette=tinta]{--pv-accent:#F2F4F7;--pv-chip-bg:#F2F4F7;--pv-chip-text:#07090D;--pv-pop-line:rgba(242,244,247,.6);--pv-pop-bg:#131821;
  --pv-pop-shadow:none;--pv-cta-pop-bg:#F2F4F7;--pv-cta-pop-text:#07090D;--pv-cta-bg:transparent;--pv-cta-text:#F2F4F7}
.pv-stage[data-palette=tinta] .pv-cta:not(.pv-cta-pop){box-shadow:inset 0 0 0 1px rgba(242,244,247,.3)}
.pv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:stretch}
/* KINEO-PRICING-LIMPO-0411 — fundador 04/11: "melhorar a correlação das cores, algo mais profissional". */
.pv-card{position:relative;display:flex;flex-direction:column;min-width:0;border-radius:16px;padding:6px 6px 14px;background:var(--pv-card-bg);border:1px solid var(--pv-line);cursor:pointer;transition:border-color var(--dur-fast) var(--ease-swift)}
.pv-card:not([data-selected=true]):hover{border-color:var(--pv-faint)}
.pricing-blue #plans>.pv-card[data-selected=true]{border-color:var(--pv-pop-line);background:var(--pv-pop-bg);box-shadow:var(--pv-pop-shadow)!important}
.pv-card[data-requested=true]{outline:2px solid var(--pv-accent);outline-offset:3px}
.pv-head{padding:18px 16px 4px}
.pv-title{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.pv-name{font-size:19px;font-weight:700;line-height:1.1}
/* KINEO-PRECO-NO-TOPO-1111 [CEO 11/11, tarefa 5 do fundador "design mais bonito"] — no celular o preço sobe para o lado do nome (antes vinha depois da lista); o bloco de preço de baixo some só lá, para não repetir. No computador nada muda. */
.pv-toprice{display:none;margin-left:auto;text-align:right;line-height:1}
.pv-toprice .pv-was{font-size:14px;margin-right:6px}
.pv-toprice-n{font-size:26px;font-weight:800;letter-spacing:-.02em;white-space:nowrap}
.pv-toprice-n .pv-cur{top:-.5em}
.pv-toper{display:none;margin:4px 0 0;font-size:13px;font-weight:500;color:var(--pv-muted);text-align:right}
.pv-chip{border-radius:999px;padding:3px 9px;font-size:12px;font-weight:600;line-height:1.3;background:var(--pv-chip-bg);color:var(--pv-chip-text)}
.pv-chip.pv-deal{background:var(--pv-cta-pop-bg);color:var(--pv-cta-pop-text)}
.pv-tag{margin:6px 0 0;font-size:14px;font-weight:500;line-height:1.4;color:var(--pv-muted)}
.pv-films{margin:14px 0 0;padding:14px 14px 13px;border-radius:12px;background:var(--pv-chip-bg);color:var(--pv-text)}
.pv-films-main{margin:0;font-size:17px;font-weight:700;line-height:1.25;letter-spacing:-.01em}
.pv-films-n{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1}
.pv-films-or{margin:7px 0 0;font-size:14px;font-weight:500;line-height:1.4}
.pv-films-or b{font-weight:700}
.pv-rule{height:1px;margin:14px 0;border:0;background:var(--pv-line)}
.pv-credits{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700}
.pv-credits svg{width:18px;height:18px;flex:none}
.pv-lines{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:6px}
.pv-line{display:flex;gap:8px;font-size:14.5px;font-weight:500;line-height:1.4}
.pv-sym{width:14px;flex:none;text-align:center;color:var(--pv-faint);font-weight:700}
.pv-n{font-weight:700}
.pv-dim{color:var(--pv-muted)}
.pv-mix{margin:10px 0 0;font-size:12px;color:var(--pv-faint)}
.pv-buy{padding:14px 16px 4px}
.pv-price{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px}
.pv-was{font-size:18px;font-weight:600;color:var(--pv-faint);text-decoration:line-through}
/* KINEO-PRECO-CIFRAO-0611 — fundador 06/11: "o cifrão está esquisito". O espaço fixo dos números abria um vão no 1 ("$1 9") e o cifrão pesava igual ao valor: número proporcional e cifrão pequeno no alto. */
.pv-amount{font-size:40px;font-weight:700;letter-spacing:-.03em;line-height:1;white-space:nowrap}
.pv-cur{position:relative;top:-.62em;margin-right:.06em;font-size:.56em;font-weight:600;letter-spacing:0}
.pv-per{font-size:13px;font-weight:500;color:var(--pv-muted)}
.pv-note{margin:6px 0 0;font-size:12.5px;color:var(--pv-muted)}
.pv-cta{margin-top:14px;display:block;width:100%;min-height:46px;border:0;border-radius:10px;padding:12px 16px;font:inherit;font-size:15px;font-weight:700;
  cursor:pointer;background:var(--pv-cta-bg);color:var(--pv-cta-text);transition:filter var(--dur-fast) var(--ease-swift),transform var(--dur-fast) var(--ease-swift)}
.pv-cta.pv-cta-pop{background:var(--pv-cta-pop-bg);color:var(--pv-cta-pop-text)}
.pv-cta:hover{filter:brightness(1.08);transform:translateY(-1px)}
.pv-cta:disabled{opacity:.6;cursor:wait}
.pv-cta:focus-visible{outline:2px solid var(--pv-accent);outline-offset:3px}
.pv-save{margin:10px 0 0;text-align:center;font-size:13.5px;font-weight:500;color:var(--pv-muted)}
.pv-save b{color:var(--pv-text);font-weight:700}
.pv-perfilm{margin:6px 0 0;font-size:13px;font-weight:600;color:var(--pv-text)}
.pv-guarantee{margin:6px 0 0;text-align:center;font-size:12px;line-height:1.45;color:var(--pv-muted)}
.pv-extra{margin-top:8px}
.pv-sec{margin:14px 0 0;padding-top:12px;border-top:1px solid var(--pv-line)}
.pv-more{margin:14px 16px 0;border-top:1px solid var(--pv-line)}
.pv-more>summary{padding:12px 0 0;font-size:13.5px;font-weight:600;color:var(--pv-muted);cursor:pointer}
.pv-more>summary:focus-visible{outline:2px solid var(--pv-accent);outline-offset:3px}
.pv-label{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--pv-muted)}
.pv-table{width:100%;margin-top:6px;border-collapse:collapse;font-size:13.5px}
.pv-table th{padding:4px 0 6px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--pv-faint);text-align:right;white-space:nowrap}
.pv-table th:first-child,.pv-table td:first-child{text-align:left}
.pv-table td{padding:5px 0;font-weight:500;text-align:right;white-space:nowrap}
.pv-table td+td,.pv-table th+th{padding-left:14px}
.pv-table td b{font-weight:700;font-variant-numeric:tabular-nums}
.pv-none{color:var(--pv-faint)}
.pv-caption{margin:8px 0 0;font-size:12px;line-height:1.45;color:var(--pv-faint)}
.pv-inc{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:2px}
.pv-inc li{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13.5px;font-weight:500}
.pv-inc svg{width:15px;height:15px;flex:none;color:var(--pv-accent)}
.pv-stage[data-palette=porcelana] .pv-inc svg{color:var(--pv-text)}
.pv-foot{margin:auto 10px 6px;padding-top:14px;font-size:12px;color:var(--pv-faint);text-align:center}
@media (max-width:900px){.pv-grid{grid-template-columns:1fr;gap:20px}
  /* KINEO-PRECO-NO-TOPO-1111 [CEO 11/11, tarefa 5 do fundador "design mais bonito"] — a ordem do celular passa a ser a do computador (Starter · Creator · Studio): o Starter de US$ 9 aparece sem rolar. Antes: .pv-card[data-popular=true]{order:-1} (o Creator primeiro e o Starter a ~1,7 tela). O selo "Most popular" segue no Creator. */
  .pv-toprice{display:block}.pv-toper{display:block}.pv-head .pv-price{display:none}.pv-head{padding-top:16px}.pv-buy{padding-top:6px}
  .pv-stage[data-palette=cobalto],.pv-stage[data-palette=ambar],.pv-stage[data-palette=tinta]{padding:18px 12px;border-radius:22px}}
@media (prefers-reduced-motion:reduce){.pv-cta{transition:none}.pv-cta:hover{transform:none}}
`

export interface PlanValueCardProps {
  tier: PlanValueTier
  name: string
  popular: boolean
  requested: boolean
  /** KINEO-PLANO-SELECIONADO-2026-10-09 — o cartão escolhido (acende); o 1º clique num outro só o seleciona. */
  directBuy?: boolean
  selected: boolean
  onSelect: () => void
  cardId?: string
  /** Créditos do plano por mês (TIER_CREDITS): o cartão calcula o que eles compram. */
  credits: number
  /** O preço grande. */
  amount: string
  /** O preço cheio riscado ao lado do preço com desconto (anual, ou o 1º mês com cupom). */
  was?: string
  /** O selo do desconto ao lado do nome (KINEO-WELCOME20-NO-CARTAO-2026-10-09: "20% off" no 1º mês). */
  deal?: string
  per: string
  note?: ReactNode
  ctaLabel: string
  ctaDisabled: boolean
  onBuy: () => void
  /** A linha logo abaixo do botão (a economia do anual ou da oferta). */
  save?: ReactNode
  extra?: ReactNode
  /** O que vem incluso, uma frase por item (a página monta: marca d'água, uso comercial, armazenamento…). */
  included: string[]
  /** KINEO-PRICING-DETALHE-0611 — o que os mesmos créditos também podem virar. */
  alternatives?: string[]
  footnote?: string
  /** KINEO-CHECKOUT-CLAREZA-1610 — o preço CHEIO por mês em centavos de US$ (mensal: TIER_PRICES; anual: ANNUAL_PRICES ÷ 12).
   *  O cartão divide pelos filmes de 60 s que ele mesmo conta. Ausente/0 = a linha não aparece. */
  monthlyPriceMinor?: number | null
  /** WATCH option A only; all price/count/checkout props are the existing canonical contract. */
  compact?: boolean
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M13 6.8 8.6 13H12l-1 4.2 4.4-6.2H12l1-4.2Z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
    </svg>
  )
}

const seconds = (list: number[]) => {
  const lo = Math.min(...list)
  const hi = Math.max(...list)
  return lo === hi ? `${lo} s` : `${lo}–${hi} s`
}

/** KINEO-PRECO-CIFRAO-0611 — separa o símbolo do valor ("$19", "R$ 94,90"). Sem símbolo na frente ou sem número ("—"), o texto segue inteiro. */
export function partesDoPreco(amount: string): { simbolo: string; valor: string } | null {
  const m = /^([^\d\s]+)\s*(\d.*)$/.exec(amount.trim())
  return m ? { simbolo: m[1], valor: m[2] } : null
}

const FILM_CAPACITY_NOTE = 'Each count assumes you use all monthly credits on that engine.'

export function StudioFilmCounts() {
  const naLingua = useNaLingua()
  const films = planValueForPage(TIER_CREDITS.pro, useRegraDaCompra()).films
  return naLingua(<details data-kineo="studio-film-counts" className="mt-3">
    <summary>See 60-second films by engine</summary>
    <ul className="pl-3">
      {films.map(film => <li key={film.engine}>{film.label} · up to {film.count}</li>)}
    </ul>
    <p>{FILM_CAPACITY_NOTE}</p>
  </details>)
}

export function PlanValueCard(props: PlanValueCardProps) {
  const naLingua = useNaLingua()
  const preco = partesDoPreco(props.amount)
  const regra = useRegraDaCompra() // KINEO-CREDITO-POR-SEGUNDO-2612
  const value = planValueForPage(props.credits, regra)
  const lines = planValueCardLines(value)
  const topClip = lines.clips[0] ?? null
  const filmes = contaDeFilmes(props.credits, regra) // KINEO-CARTAO-DUAS-CONTAS-0511
  const padrao15 = Math.floor(props.credits / creditCostForDuration('cinematic_ai', true, 15, regra)) // KINEO-PRICING-CONFIANCA-3011 — o filme padrão de 15 s, ao custo do débito
  // Uma linha por motor, na ordem do cartão (clipes); o filme do mesmo motor na coluna ao lado.
  const engines: Array<{ engine: string; label: string; clip: number | null; film: number | null }> = value.clips.map((c) => ({
    engine: c.engine,
    label: c.label,
    clip: c.count,
    // KINEO-MOTORES-SAEM-0511 — selo honesto: o clipe segue no Kling 3 e o filme premium já é Kling 4.0; com nomes diferentes, cada um na sua linha.
    film: value.films.find((f) => f.engine === c.engine && f.label === c.label)?.count ?? null,
  }))
  for (const f of value.films) if (!engines.some((e) => e.engine === f.engine && e.label === f.label)) engines.push({ engine: f.engine, label: f.label, clip: null, film: f.count })
  const clipSeconds = value.clips.length ? seconds(value.clips.map((c) => c.seconds)) : ''
  const filmSeconds = value.films.length ? seconds(value.films.map((f) => f.seconds)) : ''
  const studio = props.tier === 'pro'
  const capacityNote = studio ? FILM_CAPACITY_NOTE : 'A clip is one AI scene. A film is a finished Short with voice, captions and music.'
  const cell = (n: number | null) => (typeof n === 'number' && n >= 1 ? <b>{n}</b> : <span className="pv-none">—</span>)
  const engineDetails = <div className="pv-sec">
    <div className="pv-label">Each month, by engine</div>
    <table className="pv-table">
      <thead><tr><th scope="col"><span className="sr-only">Engine</span></th><th scope="col">Clips · {clipSeconds}</th><th scope="col">Films · {filmSeconds}</th></tr></thead>
      <tbody>{engines.map(e => <tr key={`${e.engine}:${e.label}`}><td>{e.label}</td><td>{cell(e.clip)}</td><td>{cell(e.film)}</td></tr>)}</tbody>
    </table>
    <p className="pv-caption">{capacityNote}</p>
  </div>
  if (props.compact) return naLingua(
    <div className="pv-card pv-compact" data-tier={props.tier} data-popular={props.popular ? 'true' : undefined} data-selected={props.selected ? 'true' : undefined} data-requested={props.requested ? 'true' : undefined} id={props.cardId} onClick={() => { if (!props.selected) props.onSelect() }}>
      <div className="pv-compact-heading"><h2>{props.name}</h2>{props.popular ? <span className="pv-chip">Most popular</span> : null}{props.deal ? <span className="pv-chip pv-deal">{props.deal}</span> : null}</div>
      <div className="pv-compact-price">
        <div className="pv-price">{props.was ? <span className="pv-was">{props.was}</span> : null}<span className="pv-amount">{preco ? <><span className="pv-cur">{preco.simbolo}</span>{preco.valor}</> : props.amount}</span></div>
        <p className="pv-per">{props.per}</p>
        {props.note ? <p className="pv-note">{props.note}</p> : null}
      </div>
      <div className="pv-films" data-kineo="plano-filmes"><p className="pv-films-main"><span className="pv-films-n">{filmes.padrao60}</span> {plural(filmes.padrao60, 'standard film', 'standard films')} <span className="pv-dim">· 60 s</span></p></div>
      <p className="pv-credits"><BoltIcon /><span><span className="pv-n">{value.credits}</span> credits a month</span></p>
      <button type="button" className={props.selected ? 'pv-cta pv-cta-pop' : 'pv-cta'} disabled={props.ctaDisabled} aria-pressed={props.selected} onClick={e => { e.stopPropagation(); if (props.selected || props.directBuy) props.onBuy(); else props.onSelect() }}>{props.selected || props.directBuy ? props.ctaLabel : `Select ${props.name}`}</button>
      <PlanFilmExample tier={props.tier} />
      <details className="pv-compact-details" onClick={e => e.stopPropagation()}>
        <summary>See what's included</summary>
        {props.save ? <p className="pv-save">{props.save}</p> : null}
        {props.note ? <p className="pv-note">{props.note}</p> : null}
        {filmes.kling15 >= 1 ? <p className="pv-films-or">or {filmes.kling60 >= 1 ? <><b>{filmes.kling60}</b> premium {plural(filmes.kling60, 'film', 'films')} · 60 s (or <b>{filmes.kling15}</b> of 15 s)</> : <><b>{filmes.kling15}</b> premium {plural(filmes.kling15, 'film', 'films')} · 15 s</>}</p> : null}
        <ul className="pv-lines"><li className="pv-line">{lines.images.count} {plural(lines.images.count, 'image', 'images')}</li>{topClip ? <li className="pv-line">≈ {topClip.count} {plural(topClip.count, 'clip', 'clips')} · {topClip.seconds} s</li> : null}</ul>
        {props.alternatives?.length ? <><div className="pv-label">Or use your credits for</div><ul className="pv-inc">{props.alternatives.map(item => <li key={item}><CheckIcon /><span>{item}</span></li>)}</ul></> : null}
        <div className="pv-label">Included</div><ul className="pv-inc">{props.included.map(item => <li key={item}><CheckIcon /><span>{item}</span></li>)}</ul>
        {engineDetails}
        {props.extra ? <div className="pv-extra">{props.extra}</div> : null}
        {props.footnote ? <div className="pv-foot">{props.footnote}</div> : null}
      </details>
    </div>
  )
  return naLingua(
    // KINEO-PLANO-SELECIONADO-2026-10-09 — fundador (pedido repetido): "dá o primeiro clique em cada uma e pré-selecionar e não já ir
    // direto para o pagamento". Clique no cartão = seleciona; o botão do cartão selecionado é o único que abre o pagamento.
    <div className="pv-card" data-tier={props.tier} data-popular={props.popular ? 'true' : undefined} data-selected={props.selected ? 'true' : undefined} data-requested={props.requested ? 'true' : undefined} id={props.cardId} onClick={() => { if (!props.selected) props.onSelect() }}>
      <div className="pv-head">
        <div className="pv-title">
          <span className="pv-name">{props.name}</span>
          {props.popular ? <span className="pv-chip">Most popular</span> : null}
          {props.deal ? <span className="pv-chip pv-deal">{props.deal}</span> : null}
          {/* KINEO-PRECO-NO-TOPO-1111 [CEO 11/11, tarefa 5 do fundador "design mais bonito"] — o mesmo preço do bloco de baixo (mesmas props), ao lado do nome no celular */}
          <span className="pv-toprice" data-kineo="preco-no-topo">{props.was ? <span className="pv-was">{props.was}</span> : null}<span className="pv-toprice-n">{preco ? <><span className="pv-cur">{preco.simbolo}</span>{preco.valor}</> : props.amount}</span></span>
        </div>
        <p className="pv-toper">{props.per}</p>
        <div className="pv-price">
          {props.was ? <span className="pv-was">{props.was}</span> : null}
          <span className="pv-amount">{preco ? <><span className="pv-cur">{preco.simbolo}</span>{preco.valor}</> : props.amount}</span>
          <span className="pv-per">{props.per}</span>
        </div>
        {/* KINEO-CARTAO-DUAS-CONTAS-0511 — o que o plano faz, em filmes: a conta padrão em destaque e a do filme premium (Kling 4.0) logo abaixo. KINEO-CARTAO-SEM-MOTOR-1111 [fundador 11/11]: o cartão diz "premium film", sem nome de motor; o nome segue nas perguntas frequentes e em "credits by engine". */}
        <div className="pv-films" data-kineo="plano-filmes">
          <p className="pv-films-main"><span className="pv-films-n">{filmes.padrao60}</span> {plural(filmes.padrao60, 'standard film', 'standard films')} <span className="pv-dim">· 60 s</span></p>
          {padrao15 >= 1 ? <p className="pv-films-or" data-kineo="plano-filmes-15">or <b>{padrao15}</b> {plural(padrao15, 'film', 'films')} of 15 s</p> : null}{/* KINEO-PRICING-CONFIANCA-3011 — o que cabe no mês em 15 s e 60 s, do custo real */}
          {filmes.kling15 >= 1 ? (
            <p className="pv-films-or">or {filmes.kling60 >= 1 ? <><b>{filmes.kling60}</b> premium {plural(filmes.kling60, 'film', 'films')} · 60 s <span className="pv-dim">(or <b>{filmes.kling15}</b> of 15 s)</span></> : <><b>{filmes.kling15}</b> premium {plural(filmes.kling15, 'film', 'films')} · 15 s</>}</p>
          ) : null}
        </div>
        <p className="pv-tag">{PLAN_VALUE_TAGLINES[props.tier]}</p>
        <hr className="pv-rule" />
        <div className="pv-credits">
          <BoltIcon />
          <span><span className="pv-n">{value.credits}</span> credits a month</span>
        </div>
        <ul className="pv-lines">
          <li className="pv-line">
            <span className="pv-sym" aria-hidden="true">=</span>
            <span>
              {/* KINEO-CARTAO-SEM-MOTOR-0411 — fundador 04/11: "pode tirar os nomes dos motores dos cards". Os nomes ficam em "See everything included". */}
              <span className="pv-n">{lines.images.count}</span> {plural(lines.images.count, 'image', 'images')}
            </span>
          </li>
          {topClip ? (
            <li className="pv-line">
              <span className="pv-sym" aria-hidden="true">≈</span>
              <span>
                <span className="pv-n">{topClip.count}</span> {plural(topClip.count, 'clip', 'clips')} <span className="pv-dim">· {topClip.seconds} s</span>
              </span>
            </li>
          ) : null}
        </ul>
        {/* KINEO-PRICING-CONFIANCA-3011 — a nota da conta saiu junto com a tabela "by engine": fica visível no cartão (as contas são alternativas). */}
        <p className="pv-caption" data-kineo="plano-nota">{capacityNote}</p>
      </div>

      <div className="pv-buy">
        {props.note ? <p className="pv-note">{props.note}</p> : null}
        <button type="button" className={props.selected ? 'pv-cta pv-cta-pop' : 'pv-cta'} disabled={props.ctaDisabled} aria-pressed={props.selected} onClick={(e) => { e.stopPropagation(); if (props.selected || props.directBuy) props.onBuy(); else props.onSelect() }}>
          {props.selected || props.directBuy ? props.ctaLabel : `Select ${props.name}`}
        </button>
        {props.save ? <p className="pv-save">{props.save}</p> : null}
        {props.extra ? <div className="pv-extra">{props.extra}</div> : null}
        <PlanFilmExample tier={props.tier} />
      </div>

      {/* KINEO-PRICING-DETALHE-0611 — fundador 06/11: a lista fica aberta, para a pessoa ver tudo o que está comprando. Só a tabela por motor segue a um clique. */}
      <div className="pv-sec" data-kineo="plano-detalhe">
        {props.alternatives?.length ? (
          <>
            <div className="pv-label">Or use your credits for</div>
            <ul className="pv-inc">
              {props.alternatives.map((item) => (
                <li key={item}>
                  <CheckIcon />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <div className="pv-label">Included</div>
        <ul className="pv-inc">
          {props.included.map((item) => (
            <li key={item}>
              <CheckIcon />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      {/* KINEO-PRICING-CONFIANCA-3011 [CEO 30/11, auditoria do Gemini] — a tabela "by engine" saiu do cartão: as dos 3 planos estão num acordeão só, abaixo dos planos (components/pricing/CreditosPorMotor.tsx). O cartão diz o que cabe no mês em filmes de 60 s e de 15 s. */}
      {props.footnote ? <div className="pv-foot">{props.footnote}</div> : null}
    </div>
  )
}
