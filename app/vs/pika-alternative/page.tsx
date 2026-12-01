// KINEO-VS-PIKA-0112 [Gemini 12E Sprint 2, dono 01/12] — página "alternativa ao Pika" no MESMO molde das irmãs (CitationAnswerPage + tabela com fonte e data).
// Texto em lib/growth/vsRivaisAnswers.ts; fatos do concorrente com fonte e data em lib/seo/vsRivais0311.ts.
import CitationAnswerPage, { citationAnswerMetadata } from '@/components/CitationAnswerPage'
import VsRivalComparison, { VsRivalHero, VsRivalPricing } from '@/components/VsRivalComparison'
import { VS_RIVAL_ANSWERS } from '@/lib/growth/vsRivaisAnswers'
import { VS_RIVALS } from '@/lib/seo/vsRivais0311'

export const dynamic = 'force-static'
const answer = VS_RIVAL_ANSWERS.pika
export const metadata = citationAnswerMetadata(answer)

export default function Page() {
  return <CitationAnswerPage answer={answer} heroActions={<VsRivalHero id="pika" answer={answer} />} planComparison={<VsRivalComparison id="pika" />} comparisonSection={<VsRivalPricing id="pika" />} reviewDate={VS_RIVALS.pika.price.checkedOn} />
}
