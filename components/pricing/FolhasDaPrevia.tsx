import { STUDIO_PALETTE } from '@/components/siteNovo/palette'
import { EDITION_PRICING_CSS } from '@/components/siteNovo/pricingStyle'
import { WATCH_PRICING_CSS } from '@/lib/pricingWatch'
import { CREDITOS_POR_MOTOR_CSS, PLAN_VALUE_STAGE_CSS } from '@/components/pricing/estilosDaPrevia'

export function FolhaDaEdicao() { return <style dangerouslySetInnerHTML={{ __html: STUDIO_PALETTE + EDITION_PRICING_CSS }} /> }
export function FolhaDosCartoes() { return <style dangerouslySetInnerHTML={{ __html: PLAN_VALUE_STAGE_CSS }} /> }
export function FolhaDosMotores() { return <style dangerouslySetInnerHTML={{ __html: CREDITOS_POR_MOTOR_CSS }} /> }

export function FolhasDaPrevia() {
  return <>
      <style dangerouslySetInnerHTML={{__html: `
.pricing-after-plans{margin:24px auto 0;max-width:672px}.pricing-guarantee{text-align:center;font-size:14px;line-height:1.6;color:var(--muted)}.pricing-after-plans [data-kineo=pricing-inclui]{margin-top:16px;padding:20px}.pricing-short-faq{margin-top:28px}.pricing-short-faq h2{font-size:22px}.pricing-reference{max-width:672px;margin:24px auto;border-top:1px solid var(--border);border-bottom:1px solid var(--border);padding:0 4px}.pricing-reference>summary{padding:18px 0;cursor:pointer;font-size:14px;font-weight:650;color:var(--text)}.pricing-reference-faq details{margin:12px 0}.pricing-reference-faq summary{cursor:pointer}.pricing-reference-faq p{font-size:14px;line-height:1.6;color:var(--muted)}.pricing-reference .kc2310{color:var(--text)}.pricing-reference .kc2310 :is(table,td,th,.kc2310-faq div){background:var(--card);border-color:var(--border);color:var(--text)}.pricing-reference .kc2310 :is(p,caption){color:var(--muted)!important}.pricing-final{text-align:center;margin:24px 0 0}.pricing-final>a{display:inline-flex;align-items:center;min-height:44px;padding:12px 24px;border-radius:12px;background:var(--accent);color:var(--on-accent,#fff);font-weight:700;text-decoration:none}
.pricing-proof3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;max-width:880px;margin:48px auto 8px}.pricing-proof{margin:0;padding:18px;border:1px solid var(--border);border-radius:16px;background:var(--card);text-align:left}.pricing-proof blockquote{margin:0;font-size:15px;font-style:italic;line-height:1.5;color:var(--text2)}.pricing-proof-n{margin:0;font-size:22px;font-weight:800;letter-spacing:-.02em;color:var(--text)}.pricing-proof figcaption{margin-top:8px;font-size:12.5px;line-height:1.5;color:var(--muted)}.pricing-proof a{color:var(--accent);font-weight:650}
@media(max-width:767px){.pricing-proof3{grid-template-columns:1fr;margin-top:36px}}
.pricing-blue{--pricing-error:#b52b3b;--pricing-error-soft:#fff0f2;--pricing-warning:#965209;--pricing-success:#18724e;--pricing-success-soft:#edf8f2;background:var(--bg)!important;color:var(--text)}
html[data-theme=dark] .pricing-blue{--pricing-error:#ff9aa5;--pricing-error-soft:#381d29;--pricing-warning:#ffc17b;--pricing-success:#73d9aa;--pricing-success-soft:#163629}
.pricing-blue>section{padding-top:32px!important}.pricing-blue h1{font-size:clamp(28px,4vw,42px);font-weight:650}.pricing-blue #plans{gap:20px}.pricing-blue #plans>div{min-width:0;border-radius:20px!important;box-shadow:none!important}.pricing-blue #plans>div:hover{transform:none!important}.pricing-blue #plans button{min-height:44px}.pricing-blue .plan-credit-summary{font-size:14px;color:var(--accent);margin:14px 0 0;font-weight:650}.pricing-blue .plan-detail-breakdown{margin:6px 0 18px;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}.pricing-blue .plan-detail-breakdown>summary{min-height:44px;align-content:center;cursor:pointer;font-size:12px;color:var(--muted)}.pricing-blue .plan-detail-breakdown[open]>summary{margin-bottom:10px}.pricing-blue :is(a,button,summary):focus-visible{outline:2px solid var(--accent);outline-offset:3px}.pricing-blue #plans p,.pricing-blue #plans span{overflow-wrap:anywhere}.pricing-blue .pricing-secondary{margin-top:28px}.pricing-blue .pricing-intro{margin-bottom:24px!important}.pricing-blue .pricing-intro>p{display:none}
@media(max-width:767px){.pricing-blue>section{padding-top:24px!important}.pricing-blue #plans{gap:28px}.pricing-blue #plans>div{padding:24px!important}.pricing-blue .pricing-intro h1{font-size:29px}}
`}} />
      <style dangerouslySetInnerHTML={{ __html: WATCH_PRICING_CSS }} />
  </>
}
