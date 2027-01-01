import { CHATGPT_PLUGIN_NAME, CHATGPT_PLUGIN_SUMMARY, CHATGPT_SCRIPTS_LISTING_URL } from '@/lib/mcp/chatgptInstallGuide0612'
import type { Metadata } from 'next'
import Footer from '@/components/Footer'
import Topo from '@/components/conector/Topo'
import ComAssistente from '@/components/conector/Assistente'
import Abertura from '@/components/conector/Abertura'
import Custo from '@/components/conector/Custo'
import Dobra from '@/components/conector/Dobra'
import { ABERTURA } from '@/components/conector/pedidos'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'
import { videoZero } from '@/lib/home/homeZeroCenas'
import { Duas, Escolha, Frase1, NaoServe, Passos4 } from '@/components/conector/Guia'
import { engineCatalog } from '@/lib/mcp/studioMcp'
import { REGRA_DA_VITRINE } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { UNAVAILABLE_ENGINE_KEYS } from '@/lib/engineLaunch'
import '@/components/conector/conector.css'
import '@/components/conector/guia.css'

// GUIA-CLAUDE-2512: responde quem ainda pergunta "dá para fazer vídeo no Claude?". A página do conector é para quem já decidiu ligar.
export const dynamic = 'force-static'

const BASE = 'https://www.usekineo.com'
const CAMINHO = '/how-to-make-ai-videos-in-claude'
const TITULO = 'How to make AI videos in Claude'
const RESUMO = 'Claude does not make realistic video by itself. Connect a video tool, say what the film is about and approve the cost. The steps, the price and when to pick another tool.'

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: `${TITULO} (step by step) | Kineo`,
  description: RESUMO,
  alternates: { canonical: `${BASE}${CAMINHO}` },
  openGraph: { title: TITULO, description: RESUMO, url: `${BASE}${CAMINHO}`, type: 'article' },
}

const PERGUNTAS: readonly (readonly [string, string])[] = [
  ['Can Claude make videos by itself?', 'Not realistic ones. Claude Motion makes short animations from code on Team and Enterprise plans. For scenes with people and places, you connect a video tool.'],
  ['Which Claude plans work?', 'All of them. Custom connectors work on every plan, and the Free plan allows one. On Team and Enterprise, an owner adds it first.'],
  ['Is Kineo in Claude’s official directory?', 'No. You add it by its address. Anthropic has not reviewed it, so add it only if you trust us. Our privacy policy says what we keep.'],
  ['Does the film play inside Claude?', 'Not today. Claude gives you a link when the film is ready, and the film stays in your Kineo Library.'],
  ['Does it work in ChatGPT?', `Yes. Add ${CHATGPT_PLUGIN_NAME} and sign in to Kineo when prompted. ${CHATGPT_PLUGIN_SUMMARY}`],
  ['Can Claude post the film for me?', 'No. You download it and post it where you want.'],
  ['Who owns the film?', 'You do. Films made with free credits carry a small watermark. Every paid plan downloads without it.'],
]

export default function GuiaClaude() {
  // Os números saem do catálogo do conector, os mesmos que a cobrança usa.
  const duracoes = engineCatalog(UNAVAILABLE_ENGINE_KEYS, undefined, REGRA_DA_VITRINE).flatMap((c) => c.durations)
  const linhas = [15, 30, 60].filter((s) => duracoes.some((d) => d.seconds === s))
    .map((s) => ({ segundos: s, creditos: Math.min(...duracoes.filter((d) => d.seconds === s).map((d) => d.credits)) }))
  const dados = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: PERGUNTAS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }
  return (
    <main className="cnx cnx-guia">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados) }} />
      <Topo pagina={CAMINHO} />
      <HouseVideoSchema src={videoZero(ABERTURA[0].filme)} />
      <div lang="en" dir="ltr">
        <ComAssistente>
          <Abertura texto={{ titulo: ['How to make', 'AI videos in Claude'], linha: 'Claude does not make realistic video by itself. You connect a video tool, say what the film is about and approve the cost. Kineo sends back the finished film.' }} />
          <Duas />
          <Passos4 />
          <Frase1 />
          <Custo linhas={linhas} planos="/pricing?utm_source=claude_guide" />
        </ComAssistente>
        <Escolha />
        <NaoServe />
        <Dobra titulo="Questions" linha="Plans, ChatGPT, where the film opens and who owns it">
          <dl className="cnx-perguntas">{PERGUNTAS.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}{q === 'Does it work in ChatGPT?' && <> <a className="kn-context-link" href={CHATGPT_SCRIPTS_LISTING_URL}>Install plugin ↗</a></>}</dd></div>)}</dl>
        </Dobra>
      </div>
      <Footer homeCompact />
    </main>
  )
}
