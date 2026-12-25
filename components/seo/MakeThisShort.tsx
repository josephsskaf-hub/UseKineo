'use client'

import { rememberSignupCampaign, trackEvent } from '@/lib/analytics'
import { publicCreateCtaHref } from '@/lib/create/entry'

/** A ideia pronta de uma linha de tabela: abre o editor com a frase escrita. O destino e os dois eventos são os da caixa da página
 *  (TopicGeneratorForm); `placement` e `example_index` dizem que o clique veio da tabela e de qual linha. */
export default function MakeThisShort({ idea, campaign, row }: { idea: string; campaign: string; row: number }) {
  const href = publicCreateCtaHref('/signup?' + new URLSearchParams({ prompt: idea, create_intent: 'fast', intent_campaign: campaign, script_mode: 'ai' }))
  function clicked() {
    rememberSignupCampaign(campaign)
    const metadata = { source: campaign, placement: 'niche_row', example_index: row, topic_length: idea.length, script_mode: 'ai', creation_intent: 'fast' }
    void trackEvent('organic_topic_submitted', metadata)
    void trackEvent('organic_cta_clicked', { ...metadata, destination: href.split('?')[0], mirrors: 'organic_topic_submitted' })
  }
  return <a className="cena-faz" href={href} rel="nofollow" aria-label={`Make this Short: ${idea}`} onClick={clicked}>Make this Short</a>
}
