// KINEO-BUSINESS-84-2026-10-09 — o bloco "For businesses" do /pricing, EMBAIXO dos 3 cartões (que ficam intactos).
//
// Decisão do fundador (09/10, "sim pra as 4"): plano Business a US$ 84/mês, self-serve no Studio Ads. Todo número
// desta tela vem de lib/businessPlan.ts (que lê lib/checkoutPricing.ts e lib/ads/v2Tiers.ts): preço, créditos e a
// promessa "N product ads of 15 s per month" — nada digitado aqui. Cores só pelos tokens da página (var(--text),
// var(--card), var(--accent)…), que já trocam entre claro e escuro.
//
// O botão chama o MESMO handleBuy da página (onBuy): anti-duplo-clique, telemetria e o checkout ?tier=business.
// O link secundário leva à oferta "feito para você" (Kineo Empresas: Express / Pro, pagamento único).
//
// KINEO-TROCA-BUSINESS-2026-10-10 — quem JÁ assina não vai ao checkout (que recusa a 2ª assinatura) nem ao suporte: o
// /pricing passa o rótulo da troca (switchLabel: "Switch to Business" / "Current plan" / "Switching…") e o mesmo
// onBuy cai na troca self-serve (prévia com a diferença de preço e os créditos → confirmação → /api/stripe/change-plan).
import {
  BUSINESS_ADS_PROMISE,
  BUSINESS_BULLETS,
  BUSINESS_DFY_HREF,
  BUSINESS_MONTHLY_CREDITS,
  BUSINESS_PAGE_PATH,
  BUSINESS_PRICE_LABEL,
} from '@/lib/businessPlan'
// KINEO-CHECKOUT-CLAREZA-1610 — a comparação com o criador UGC humano: preço do Business ÷ anúncios do mês (as MESMAS
// constantes da promessa "N product ads of 15 s"), fonte do número de mercado em lib/ads/ugcComparison.ts.
import Take2Benefit from '@/components/pricing/Take2Benefit'
import { BUSINESS_AD_SECONDS, BUSINESS_ADS_PER_MONTH, BUSINESS_PRICE_USD_MINOR } from '@/lib/businessPlan'
import { businessUgcComparisonLine } from '@/lib/ads/ugcComparison'
import { linkVisivel } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-ADS-3011
import { BF_EN_PATH, UGC_PILLAR_PATH } from '@/lib/seo/paginasUgc2010' // KINEO-PAGINAS-UGC-2010 — links para as páginas do UGC e do Kit Black Friday
import { linkKitBfVisivel } from '@/lib/pricingConfianca3011' // KINEO-PRICING-CONFIANCA-3011 — o link some sozinho no fim da venda
const UGC_LINE = businessUgcComparisonLine({ planPriceMinor: BUSINESS_PRICE_USD_MINOR, adsPerMonth: BUSINESS_ADS_PER_MONTH, seconds: BUSINESS_AD_SECONDS })

const CSS = `
.kb-biz{margin:56px auto 0;max-width:64rem;scroll-margin-top:6rem}
.kb-biz-card{display:grid;grid-template-columns:1.1fr .9fr;gap:28px;align-items:center;border:1px solid var(--border2);background:var(--card);border-radius:22px;padding:30px 32px}
.kb-biz-eyebrow{font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}
.kb-biz h2{margin:8px 0 0;font-size:clamp(1.5rem,3vw,2rem);font-weight:750;line-height:1.15;color:var(--text)}
.kb-biz-promise{margin:10px 0 0;font-size:15px;font-weight:650;color:var(--accent)}
.kb-biz-list{margin:18px 0 0;padding:0;list-style:none;display:grid;gap:8px}
.kb-biz-list li{display:flex;gap:10px;font-size:14px;line-height:1.45;color:var(--text2,var(--text))}
.kb-biz-list li::before{content:"✓";font-weight:800;color:var(--accent)}
.kb-biz-buy{border:1px solid var(--border);background:var(--card2,var(--card));border-radius:18px;padding:24px;text-align:center}
.kb-biz-price{font-size:44px;font-weight:700;letter-spacing:-.03em;line-height:1;color:var(--text)} /* KINEO-PRECO-CIFRAO-0611 */
.kb-biz-price small{font-size:15px;font-weight:600;letter-spacing:0;color:var(--muted)}
.kb-biz-note{margin:8px 0 0;font-size:12.5px;color:var(--muted)}
.kb-biz-cta{display:block;width:100%;margin:18px 0 0;border:0;border-radius:12px;padding:13px 16px;font-size:15px;font-weight:750;cursor:pointer;background:var(--accent);color:var(--on-accent,#fff)}
.kb-biz-cta[disabled]{opacity:.7;cursor:progress}
.kb-biz-links{margin:14px 0 0;display:grid;gap:6px;font-size:13px}
.kb-biz-links a{color:var(--accent);font-weight:650;text-decoration:none}
.kb-biz-links a:hover{text-decoration:underline}
@media (max-width:760px){.kb-biz-card{grid-template-columns:1fr;padding:22px 18px}.kb-biz-price{font-size:38px}}
`

export default function PricingBusinessBlock({ onBuy, pending, switchLabel = null, switchNote = false }: {
  onBuy: () => void
  pending: boolean
  /** KINEO-TROCA-BUSINESS-2026-10-10 — rótulo da troca para quem já assina (null = visitante/sem assinatura: compra). */
  switchLabel?: string | null
  /** KINEO-TROCA-BUSINESS-2026-10-10 — assinante de outro plano: a linha que diz como a troca cobra. */
  switchNote?: boolean
}) {
  const isCurrent = switchLabel === 'Current plan'
  return (
    <section id="business" className="kb-biz" aria-labelledby="kb-biz-title" data-testid="pricing-business-block">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="kb-biz-card">
        <div>
          <div className="kb-biz-eyebrow">Business plan</div>
          <h2 id="kb-biz-title">For businesses</h2>
          <p className="kb-biz-promise">{BUSINESS_ADS_PROMISE}</p>
          {UGC_LINE ? <p className="kb-biz-note" data-testid="pricing-business-ugc">{UGC_LINE}</p> : null /* KINEO-CHECKOUT-CLAREZA-1610 */}
          <ul className="kb-biz-list">
            {BUSINESS_BULLETS.map((b) => <li key={b}>{b}</li>)}
            <Take2Benefit tier="business" as="li" />
          </ul>
          <Take2Benefit as="p" className="kb-biz-note" />
        </div>
        <div className="kb-biz-buy">
          <div className="kb-biz-price">{BUSINESS_PRICE_LABEL}<small>/mo</small></div>
          <p className="kb-biz-note">{BUSINESS_MONTHLY_CREDITS} credits a month · billed monthly · cancel anytime</p>
          <button type="button" className="kb-biz-cta" disabled={pending || isCurrent || switchLabel === 'Switching…'} onClick={onBuy} data-testid="pricing-business-cta">
            {pending ? 'Opening secure checkout…' : switchLabel ?? 'Get Business →'}
          </button>
          {switchNote ? (
            <p className="kb-biz-note" data-testid="pricing-business-switch-note">Today you pay Business minus the unused part of your current plan, and a new month starts with the full {BUSINESS_MONTHLY_CREDITS} credits. No need to cancel.</p>
          ) : null}
          <div className="kb-biz-links">
            <a href={BUSINESS_DFY_HREF}>Prefer we make it for you? →</a>
            <a href={BUSINESS_PAGE_PATH}>How Business works</a>
            {linkVisivel(UGC_PILLAR_PATH) && <a href={UGC_PILLAR_PATH} data-kineo="pricing-ugc-link">AI UGC ads: an AI person holds your product →</a>}{/* KINEO-PAGINAS-UGC-2010 · KINEO-ESCONDE-ADS-3011 — o link ao UGC Ads sai com o interruptor; o plano Business fica */}
            {linkKitBfVisivel() ? <a href={BF_EN_PATH} data-kineo="pricing-bf-link">Black Friday ad kit →</a> : null}{/* KINEO-PAGINAS-UGC-2010 · KINEO-PRICING-CONFIANCA-3011 — fim lido de KIT_BF_SALE_ENDS_AT */}
          </div>
        </div>
      </div>
    </section>
  )
}
