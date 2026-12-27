import { BuyerBatch2Details } from '@/components/seo/BuyerQuestions2111'
import { buyerBatch2, BUYER_BATCH2_DATE } from '@/lib/seo/buyerQuestions2111'
import CitationAnswerPage, { citationAnswerMetadata } from '@/components/CitationAnswerPage'
import CitationComparisonDecision from '@/components/CitationComparisonDecision'
import { CITATION_ANSWERS, type CitationAnswer } from '@/lib/growth/citationAnswers'
// KINEO-VISIBILIDADE-CHATGPT-2026-10-06 — a pergunta 11 da rodada 1 ("InVideo alternatives for YouTube Shorts") citou páginas
// com preço por vídeo em tabela e data; esta página, que é a nossa resposta para ela, comparava quatro alternativas e não
// mostrava o próprio InVideo. Entra a linha de base do InVideo (invideo.io/pricing, lido em 06/10) e o preço por Short da
// Kineo por motor (ENGINE_GEO). Não se estima preço por vídeo do InVideo: a página dele não publica crédito por vídeo.
import { dayMonthYear, money, usd } from '@/lib/seo/engineCitation'
import { HUB_REVIEWED_ISO, INVIDEO_FACTS, hubEngines, hubPlans } from '@/lib/seo/citableHubPages'
import { creditosDesde, dataDoPreco } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
// KINEO-VS-RIVAIS-0311 — a página que converteu: invideo.io/pricing relida em 03/11. A tabela de 4 ferramentas abaixo continua com
// a data dela (COMPARISON_REVIEW_DATE, lida em 11/09): só a linha do InVideo foi relida, e a página diz qual é qual.
import { VS_RIVAIS_CHECKED_ISO, VS_RIVAIS_CHECKED_LABEL, VS_RIVAIS_REREAD, VS_RIVAL_PAGES } from '@/lib/seo/vsRivais0311'

export const dynamic = 'force-static'
const original = CITATION_ANSWERS.invideo
const PAGE_URL = 'https://www.usekineo.com' + original.path
const EDITORIAL_ID = `${PAGE_URL}#article`
const PRICING_SNAPSHOT_ID = `${PAGE_URL}#invideo-pricing-snapshot`
const answer: CitationAnswer = {
  ...original,
  description: 'Evaluate Kineo and four other video workflows with dated primary sources, monthly billing and explicit limits.',
  answer: [
    buyerBatch2('invideo').answer,
    original.answer[0],
    'Starting with a recording or need a presenter? Compare Pictory, Descript, HeyGen and OpusClip below.',
  ],
  faqs: [...buyerBatch2('invideo').faqs.map(f => ({ question: f.q, answer: f.a })), ...original.faqs.map((faq, index) => index === 3 ? {
    ...faq,
    answer: 'No. Pictory supports script/URL-to-video with stock footage; Descript is a text-based editor, HeyGen offers avatar presentations and OpusClip extracts clips from an existing recording. The dated sources in the table distinguish their allowances and unresolved limits.',
  } : faq.answer.startsWith('[CONFIRMAR]') && /InVideo project/.test(faq.question) ? {
    // KINEO-VISIBILIDADE-CHATGPT-2026-10-06 — a tag interna saía crua na FAQ (e no FAQPage JSON-LD). Resposta direta.
    ...faq,
    answer: 'No. Kineo does not import InVideo projects. Start from a text idea or paste your script, and Kineo builds the narrated video from it.',
  } : faq)],
  links: [...original.links, { href: VS_RIVAL_PAGES.revid.path, label: VS_RIVAL_PAGES.revid.label }, { href: VS_RIVAL_PAGES.zebracat.path, label: VS_RIVAL_PAGES.zebracat.label }, { href: VS_RIVAL_PAGES.fliki.path, label: VS_RIVAL_PAGES.fliki.label }],
}
export const metadata = citationAnswerMetadata(answer)

function InVideoBaseline() {
  const engines = hubEngines()
  const plans = hubPlans()
  const starter = plans[0]
  const iv = INVIDEO_FACTS
  return (
    <section className="kc-section" aria-labelledby="invideo-baseline-heading" data-kineo="invideo-baseline">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'CreativeWork', '@id': PRICING_SNAPSHOT_ID, name: 'InVideo pricing source snapshot', inLanguage: 'en', dateModified: VS_RIVAIS_CHECKED_ISO, isPartOf: { '@id': EDITORIAL_ID }, citation: VS_RIVAIS_REREAD.invideo.plans.url, publisher: { '@type': 'Organization', name: 'Kineo' } }).replace(/</g, '\u003c') }} />
      <h2 id="invideo-baseline-heading">InVideo AI and Kineo: price per Short</h2>
      <p className="kc-source" data-kineo="invideo-review-scope">Editorial answer reviewed <time dateTime={BUYER_BATCH2_DATE}>{BUYER_BATCH2_DATE}</time>{creditosDesde(BUYER_BATCH2_DATE, 'iso')}. InVideo pricing sources checked <time dateTime={VS_RIVAIS_CHECKED_ISO}>{VS_RIVAIS_CHECKED_ISO}</time>.</p>
      <p className="kc-source" data-vs-rival-checked="invideo">{VS_RIVAIS_CHECKED_LABEL}: {VS_RIVAIS_REREAD.invideo.plans.text} <a href={VS_RIVAIS_REREAD.invideo.plans.url} rel="nofollow noopener noreferrer">{VS_RIVAIS_REREAD.invideo.plans.label}</a> ({VS_RIVAIS_REREAD.invideo.plans.checkedOn}).</p>
      <p>
        {/* KINEO-GEO-RODADA3-2026-10-08 — os planos da InVideo relidos em 08/10 (Basic/Pro/Ultra, preço por assento no mensal). */}
        {`InVideo AI (checked ${dayMonthYear(iv.checkedOn)}): ${iv.basic.plan} ${iv.basic.perSeatMonthly}/seat/month on monthly billing with ${iv.basic.credits} credits (${iv.basic.models}); ${iv.pro.plan} ${iv.pro.perSeatMonthly}/seat/month with ${iv.pro.credits} credits (${iv.pro.models}); ${iv.annualNote}. ${iv.perVideoNote} `}
        <a href={iv.url} rel="nofollow noopener noreferrer">InVideo pricing</a>
      </p>
      <p>
        {`Kineo: ${plans.map((p) => `${p.label} ${money(p.usdCents)}/month (${p.credits} credits)`).join(', ')}, billed monthly, no seats. A finished 60-second Short costs ${engines.map((e) => `${e.geo.rows.film60.credits} credits on ${e.name} (about ${usd(e.geo.rows.film60.usdCents)})`).join(', ')} — so ${starter.label} covers ${Math.floor(starter.credits / engines[0].geo.rows.film60.credits)} 60-second ${engines[0].name} Short a month. Prices as of ${dayMonthYear(dataDoPreco(HUB_REVIEWED_ISO))}.`}
      </p>
    </section>
  )
}

export default function Page() {
  const article = { '@context': 'https://schema.org', '@type': 'Article', '@id': EDITORIAL_ID, headline: answer.question, dateModified: dataDoPreco(BUYER_BATCH2_DATE), mainEntityOfPage: { '@id': `${PAGE_URL}#buyer-answer` }, citation: { '@id': PRICING_SNAPSHOT_ID } }
  return <CitationAnswerPage
    answer={answer}
    heroSecondaryAction={<a href="#comparison-heading" style={{display:'inline-flex', alignItems:'center', minHeight:44, paddingInline:14, textUnderlineOffset:4}}>Compare workflows ↓</a>}
    comparisonSection={<><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, '\u003c') }} /><BuyerBatch2Details page="invideo" /><InVideoBaseline /><CitationComparisonDecision /></>}
    reviewDate={BUYER_BATCH2_DATE}
  />
}
