import type { Metadata } from 'next'
import Footer from '@/components/Footer'
import { UNAVAILABLE_ENGINE_KEYS } from '@/lib/engineLaunch'
import { CLAUDE_CONNECTOR_PAGE, CLAUDE_STUDIO_MCP_SERVER_URL } from '@/lib/claudeConnect'
import { buildStudioTools, engineCatalog } from '@/lib/mcp/studioMcp'
import { REGRA_DA_VITRINE } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { ASK_CARDS, GENERATE_IN_CLAUDE_PATH } from '@/lib/generateInClaude'
import GenerateInClaude, { type CreditRow } from './GenerateInClaude'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'

export const dynamic = 'force-static'

const BASE = 'https://www.usekineo.com'

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: 'Generate videos in Claude and ChatGPT with Kineo',
  description:
    'Make a narrated film with the Kineo Studio connector in Claude or the Kineo plugin in ChatGPT. Sign in to Kineo and confirm the credit cost before you start.',
  alternates: { canonical: `${BASE}${GENERATE_IN_CLAUDE_PATH}` },
  openGraph: {
    title: 'Generate videos in Claude with Kineo',
    description: 'Get a film link in Claude or play the film in a supported ChatGPT conversation. Both save the film in your Kineo Library.',
    url: `${BASE}${GENERATE_IN_CLAUDE_PATH}`,
    type: 'website',
  },
}

export default function GenerateInClaudePage() {
  const catalog = engineCatalog(UNAVAILABLE_ENGINE_KEYS, undefined, REGRA_DA_VITRINE)
  /** Para cada duração oferecida: o menor preço entre os motores em oferta ("from N credits"), sem nomear motor. */
  const seconds = Array.from(new Set(catalog.flatMap((c) => c.durations.map((d) => d.seconds)))).sort((a, b) => a - b)
  const credits: CreditRow[] = seconds.map((s) => ({
    seconds: s,
    from: Math.min(...catalog.flatMap((c) => c.durations.filter((d) => d.seconds === s).map((d) => d.credits))),
  }))
  const fromFor = (s: number) => credits.find((r) => r.seconds === s)?.from ?? null
  const cards = ASK_CARDS.map((c) => ({ ...c, from: fromFor(c.duration) }))
  const tools = buildStudioTools({ pausedEngines: UNAVAILABLE_ENGINE_KEYS, regra: REGRA_DA_VITRINE }).map((t) => ({ name: t.name, title: t.title, readOnly: t.annotations.readOnlyHint }))

  return (
    <>
      <GenerateInClaude
        serverUrl={CLAUDE_STUDIO_MCP_SERVER_URL}
        cards={cards}
        credits={credits}
        tools={tools}
        scriptsOnlyHref={CLAUDE_CONNECTOR_PAGE}
      />
      <Footer filmCampaign="conv3012_kineo-in-claude" />
      <HouseVideoSchema src={cards[0]?.clip.src} />
    </>
  )
}
