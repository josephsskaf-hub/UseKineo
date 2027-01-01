// KINEO-MCP-CLAUDE-2026-09-29 — /claude-connector: a documentação pública do
// conector da Kineo no Claude.
//
// O Connectors Directory do Claude exige uma URL de documentação ("required by
// your publish date"); esta página é ela, e é também a porta de quem quer
// adicionar a Kineo como conector personalizado HOJE, antes da listagem.
// URL ESTÁVEL: o card "KINEO FOR CLAUDE" da home aponta para cá.
//
// KINEO-CLAUDE-CONNECTOR-V2-2026-09-30 (sessão CEO + fundador: "dá uma olhada como eles fazem, faz igual") — a
// MECÂNICA da página MCP da Higgsfield: abas por cliente com "Connect" + URL com Copy (ConnectPanel), e uma grade de
// pedidos prontos com "Try in Claude". O truque deles, copiado: todo pedido termina pedindo ao Claude que, se a Kineo
// ainda não estiver conectada, guie a pessoa a conectar antes de continuar — quem chega sem conector é conduzido
// pelo próprio Claude. O que NÃO se copia é a promessa: a Higgsfield gera mídia dentro do Claude; o nosso conector
// escreve o roteiro e o manda ao Studio (o diretório do Claude recusa conector que gera vídeo). Cada card diz isso, e
// o clipe de cada card é um filme REAL da vitrine, com o selo do motor que o gerou (lib/engineWall CURATED).
//
// KINEO-MCP-PAGINA-2026-09-30 (fundador: "quero deixar o nosso modelo de MCP parecido com esses modelos"; o menu do
// topo ganha "MCP" apontando para cá) — o LAYOUT da Buzzy (mcp.buzzy.now) + Higgsfield: hero centrado com azulejos de
// cliente (glifos próprios, sem logo de terceiros), título "Kineo MCP for any AI", URL do servidor com Copy logo
// abaixo do CTA; abas com ícone e 3 cartões numerados lado a lado (ConnectPanel); galeria de pedidos com chips de
// categoria (PresetFilter). Os 2 pedidos novos (MiniMax H3, Kling 2.5) usam clipes de lib/engineWall CURATED desses
// mesmos motores. Paleta única em ./palette. Guardião: scripts/test-mcp-pagina-2026-09-30.mjs.
//
// Nada digitado que tenha fonte: tools vêm de buildTools() (o mesmo objeto de tools/list), prazo e teto do roteiro
// de lib/gptHandoff, nomes de motor de ENGINE_LABELS. Nenhum preço literal — preço é o que kineo_facts devolve.
//
// KINEO-MCP-STUDIO-AJUSTE-2010 (fundador 20/10: "muito feia" — escura, vídeos velhos, fontes velhas) — CLARA nos tokens da home (./palette),
// tipografia da home (Manrope, peso 600-700, letter-spacing negativo), os vídeos velhos dos cartões de pedido SAEM e entra a
// vitrine de 9 (./ShowcaseGrid: 3 UGC, 3 anúncios de produto, 3 filmes, clipes que o site já serve). O topo diz a verdade de
// hoje: o Kineo Studio está no ar no Claude E no ChatGPT; o herói separa os dois conectores (Kineo MCP não renderiza nem
// cobra; Kineo Studio faz o filme e gasta os créditos da conta).
//
// Desde 23/12 a página abre com a conversa que vira filme (components/conector): abertura, pedidos, três passos, rotina e
// custo, no desenho escuro da home. A documentação que o diretório pede e os textos citados continuam no HTML, recolhidos em
// "Questions" e "For developers". Nenhum motor fora de oferta aparece aqui.
import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'
import Footer from '@/components/Footer'
import { UNAVAILABLE_ENGINE_KEYS } from '@/lib/engineLaunch' // KINEO-MOTORES-SAEM-0511
import { HANDOFF_TTL_DAYS, SCRIPT_MAX_CHARS } from '@/lib/gptHandoff'
import { MCP_SERVER_VERSION, buildTools } from '@/lib/mcp/kineoMcp'
import { engineCatalog } from '@/lib/mcp/studioMcp'
import { REGRA_DA_VITRINE } from '@/lib/credits/vitrine2701' // KINEO-CREDITO-VITRINE-2612
import { CHATGPT_FILM_LENGTHS, CHATGPT_PLUGIN_HELP, CHATGPT_PLUGIN_NAME, CHATGPT_SCRIPTS_LISTING_URL, CHATGPT_SCRIPT_ACCESS, CHATGPT_STUDIO_ACCESS_EN } from '@/lib/mcp/chatgptInstallGuide0612'
import { CLAUDE_MCP_SERVER_URL, CLAUDE_START_PROMPT, CLAUDE_STUDIO_CONNECT_ANCHOR, claudePromptHref } from '@/lib/claudeConnect' // KINEO-MCP-STUDIO-AJUSTE-2010: + âncora do Kineo Studio
import ConnectPanel, { CopyField } from './ConnectPanel'
import { TryInLink, TryItHeading } from './AiOrigin' // KINEO-PAGINAS-IA-CLARAS-2110 — quem veio do ChatGPT vê "Try it in ChatGPT" (mesmo catálogo)
import { chatgptPromptHref } from '@/lib/seo/paginasIaClaras2110' // KINEO-PAGINAS-IA-CLARAS-2110
import PresetFilter from './PresetFilter'
import StudioSection from './StudioSection' // KINEO-MCP-STUDIO-2010
import { MCP_PALETTE as C, MONO } from './palette'
import { linkVisivel } from '@/lib/produtosVisiveis' // KINEO-ESCONDE-ADS-3011
import ComAssistente from '@/components/conector/Assistente'
import Topo from '@/components/conector/Topo'
import Abertura from '@/components/conector/Abertura'
import Parede from '@/components/conector/Parede'
import Passos from '@/components/conector/Passos'
import Rotina from '@/components/conector/Rotina'
import Custo from '@/components/conector/Custo'
import Dobra from '@/components/conector/Dobra'
import { ABERTURA, ROTINAS } from '@/components/conector/pedidos'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'
import { videoZero } from '@/lib/home/homeZeroCenas'
import '@/components/conector/conector.css'

export const dynamic = 'force-static'

const BASE = 'https://www.usekineo.com'
// KINEO-CLAUDE-1CLIQUE-2026-09-30 — URL do servidor, modal de conector, chat novo e o fecho "If Kineo is not
// connected…" vêm da fonte única lib/claudeConnect.ts (card da home, painel e página usam os mesmos).
const SERVER_URL = CLAUDE_MCP_SERVER_URL
const PRICING_HREF = '/pricing?utm_source=claude_connector'

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title: 'Kineo MCP — connect Kineo to Claude, Claude Code and Cursor | Kineo',
  description:
    'Connect the Kineo MCP server to Claude, Claude Code, Cursor or any MCP client: your assistant writes the script and sends it to Kineo Studio as a one-click link, and answers from live Kineo plans and engines.',
  alternates: { canonical: `${BASE}/claude-connector` },
  openGraph: {
    title: 'Kineo MCP for any AI',
    description: 'Write the script with Claude, send it to Kineo Studio in one click. Nothing renders until you press Generate.',
    url: `${BASE}/claude-connector`,
    type: 'website',
  },
}

const CARD: CSSProperties = { background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: '18px 20px', boxShadow: C.shadow }

/** Chips da galeria (molde Higgsfield). */
const PRESET_CATEGORIES = [
  { key: 'shorts', label: 'Shorts' },
  { key: 'ads', label: 'Ads' },
  { key: 'clips', label: 'Clips' },
  { key: 'plans', label: 'Plans' },
] as const
type PresetCategory = (typeof PRESET_CATEGORIES)[number]['key']

// KINEO-OPEN-IN-CLAUDE-2026-09-30 — pedidos prontos (claude.ai/new?q=…; deslogado, o login devolve para o mesmo
// pedido via returnTo). Todo pedido começa com "Using the Kineo connector" e pede roteiro + envio ao Studio (ou
// fatos) — nenhum promete que o vídeo sai dentro do Claude. `clip` = filme real da vitrine (public/previews), com o
// motor que o gerou; o texto do card diz que é uma amostra.
const PRESETS: readonly {
  id: 'clip' | 'film' | 'ad' | 'plans' | 'mystery' | 'history'
  cat: PresetCategory
  title: string
  line: string
  learnMore: string
  prompt: string
}[] = [
  {
    id: 'clip',
    cat: 'clips',
    title: 'Clip from an idea',
    line: 'One sentence becomes a 15-second clip script, saved to Kineo Studio.',
    learnMore: '/ai-video-generator',
    prompt: 'Using the Kineo connector, turn this idea into a 15-second narration script and send it to Kineo Studio: a giant wave rolling in from the open sea.',
  },
  {
    id: 'film',
    cat: 'shorts',
    title: 'Narrated 35-second film',
    line: 'From one line to a narrated Short with a hook, a build and a twist.',
    learnMore: '/ai-video-generator/kling-4',
    prompt: 'Using the Kineo connector, write a 35-second narrated YouTube Short from this one line and send it to Kineo Studio: the lake where lightning almost never stops.',
  },
  {
    id: 'ad',
    cat: 'ads',
    title: 'Product ad in 3 variations',
    line: 'Three angles on the same offer, each saved as its own Studio link.',
    learnMore: '/ads',
    prompt: 'Using the Kineo connector, write 3 variations of a 15-second ad script for my product and send each one to Kineo Studio. My product is: [describe your product].',
  },
  {
    id: 'mystery',
    cat: 'shorts',
    title: '60-second mystery Short',
    line: 'A full mystery story sized for 60 seconds.',
    learnMore: '/ai-video-generator',
    prompt: 'Using the Kineo connector, write a 60-second mystery YouTube Short script about a ship that vanished in a storm and send it to Kineo Studio.',
  },
  {
    id: 'history',
    cat: 'shorts',
    title: 'History in 35 seconds',
    line: 'One moment from history told as a Short, ready to open in Studio.',
    learnMore: '/ai-video-generator',
    prompt: 'Using the Kineo connector, write a 35-second history YouTube Short script about a lost Roman treasure and send it to Kineo Studio.',
  },
  {
    id: 'plans',
    cat: 'plans',
    title: 'Kineo plans & prices',
    line: 'Live plans, free trial and credits per engine, straight from Kineo.',
    learnMore: '/pricing',
    prompt: 'Using the Kineo connector, explain Kineo\'s plans, prices and free trial, and tell me which plan covers four 60-second films a month.',
  },
]

/** O texto público de cada ferramenta, sem as frases que citam motor fora de oferta. */
const semMotorAposentado = (texto: string) => texto.split(/(?<=\.)\s+(?=[A-Z])/).filter((f) => !/Seedance|MiniMax|H3/.test(f)).join(' ')

/** Perguntas de quem ainda não ligou. Só o que o conector faz hoje. */
function perguntas(menor: number, maior: number): readonly (readonly [string, ReactNode])[] {
  return [
    ['Where do I watch the film?', 'Play the film in supported ChatGPT conversations. Claude gives you a link. In both cases the film stays in your Kineo Library.'],
    ['What can I ask for?', <>Narrated films of {CHATGPT_FILM_LENGTHS} seconds in ChatGPT, or {menor} to {maior} seconds in Claude. Start with an idea or use <a className="kn-context-link" href="/text-to-video-shorts">your own script read word for word</a>. Ads and <a className="kn-context-link" href="/ai-kids-cartoon-videos">cartoon episodes</a> are not made from the chat yet: you get a link to Kineo and nothing is charged.</>],
    ['Do I need a Kineo account?', `Yes, to make or browse films. Sign in when ChatGPT asks. ${CHATGPT_SCRIPT_ACCESS}`],
    ['Does Kineo post the film for me?', 'No. You download it and post it where you want.'],
    ['Can ChatGPT start the film by itself?', <>Yes, once you confirm. Add <a className="kn-context-link" href={CHATGPT_SCRIPTS_LISTING_URL}>{CHATGPT_PLUGIN_NAME}</a> and ask for a film. {CHATGPT_STUDIO_ACCESS_EN}</>],
    ['I use Claude at work. Who adds Kineo?', 'In a Team or Enterprise workspace, an owner adds it first. Then each person connects their own Kineo account.'],
    ['How do I disconnect?', 'Remove the plugin in ChatGPT or remove Kineo in Claude’s connector settings at any time.'],
  ]
}

export default function ClaudeConnectorPage() {
  const tools = buildTools({ pausedEngines: UNAVAILABLE_ENGINE_KEYS })
  // O menor custo de cada duração entre os motores em oferta: a mesma conta que o conector faz.
  const duracoes = engineCatalog(UNAVAILABLE_ENGINE_KEYS, undefined, REGRA_DA_VITRINE).flatMap((c) => c.durations)
  const custo = (segundos: number) => Math.min(...duracoes.filter((d) => d.seconds === segundos).map((d) => d.credits))
  const segundos = Array.from(new Set(duracoes.map((d) => d.seconds))).sort((a, b) => a - b)
  const linhas = [15, 30, 60].filter((s) => segundos.includes(s)).map((s) => ({ segundos: s, creditos: custo(s) }))
  const semana = Object.fromEntries(ROTINAS.map((r) => [r.id, r.vezes * custo(r.segundos)]))
  const h2: CSSProperties = { fontSize: 'clamp(1.6rem, 2.6vw, 2.6rem)', fontWeight: 600, letterSpacing: '-0.045em', lineHeight: 1.1, margin: '72px 0 14px', color: C.text }
  const p: CSSProperties = { fontSize: '1.0625rem', color: C.body, lineHeight: 1.65, margin: '0 0 14px' }
  const small: CSSProperties = { fontSize: '1rem', color: C.muted, lineHeight: 1.6, margin: '0 0 14px' }
  const link: CSSProperties = { color: C.accent, textDecoration: 'none' }

  return (
    <main className="cnx">
      <Topo pagina="/claude-connector" />
      <HouseVideoSchema src={videoZero(ABERTURA[0].filme)} />
      <div lang="en" dir="ltr">
        <ComAssistente>
          <Abertura />
          <Parede />
          <Passos />
          <Rotina creditos={semana} />
          <Custo linhas={linhas} planos={PRICING_HREF} />
        </ComAssistente>

        <Dobra titulo="Questions" linha="Where the film opens, what you can ask for and who adds it">
          <dl className="cnx-perguntas">
            {perguntas(segundos[0], segundos[segundos.length - 1]).map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}
          </dl>
        </Dobra>

        <Dobra titulo="For developers" linha="Server addresses, tools, data handling and support">
          <h2 style={{ ...h2, marginTop: 0 }}>Kineo MCP for any AI</h2>
          <p style={{ ...p, maxWidth: 820 }}>
            <strong>Kineo MCP</strong> writes your script and sends it to Studio as a one-click link — it never renders, creates an
            account or charges. <strong>Kineo Studio</strong> (<a href={`#${CLAUDE_STUDIO_CONNECT_ANCHOR}`} style={link}>below</a>) makes the film in your Kineo account, using your credits.
          </p>
          <div style={{ maxWidth: 560 }}>
            <p style={{ ...small, margin: 0 }}>Server URL</p>
            <CopyField value={SERVER_URL} label="Kineo MCP server URL" />
          </div>

          <h2 style={h2}>Connect in three steps</h2>
          <p style={small}>Pick where you use AI. No sign-in to Kineo is needed to connect.</p>
          <ConnectPanel id="connect-mcp" serverUrl={SERVER_URL} startHref={claudePromptHref(CLAUDE_START_PROMPT)} />

          <section id="presets" style={{ scrollMarginTop: 24 }}>
            <TryItHeading h2Style={h2} pStyle={{ ...p, maxWidth: 820 }} />{/* KINEO-PAGINAS-IA-CLARAS-2110 — o texto de antes mora em ./AiOrigin (versão Claude, igual) */}
            <PresetFilter categories={PRESET_CATEGORIES}>
              {PRESETS.map((pr) => (
                <div key={pr.title} data-cat={pr.cat} style={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>{pr.title}</p>
                  <p style={{ ...small, margin: 0, flex: 1 }}>{pr.line}</p>
                  <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
                    <TryInLink claudeHref={claudePromptHref(pr.prompt)} chatgptHref={chatgptPromptHref(`${pr.prompt} ${CHATGPT_PLUGIN_HELP}`)} preset={pr.id} title={pr.prompt} style={{ ...link, display: 'inline-flex', alignItems: 'center', minHeight: 44, fontWeight: 650 }}>
                      Try in Claude ↗
                    </TryInLink>{/* KINEO-PAGINAS-IA-CLARAS-2110 */}
                    {linkVisivel(pr.learnMore) && <Link href={pr.learnMore} style={{ ...link, color: C.muted, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Learn more</Link>}{/* KINEO-ESCONDE-ADS-3011 — o "Learn more" que leva ao Ads sai; o pedido pronto ao Claude fica */}
                  </div>
                </div>
              ))}
            </PresetFilter>
          </section>

          <h2 style={h2}>The tools</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 14 }}>
            {tools.map((t) => (
              <div key={t.name} style={CARD}>
                <p style={{ margin: '0 0 6px', fontWeight: 600, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>{t.title}</p>
                <p style={{ ...small, margin: '0 0 8px' }}>{t.annotations.readOnlyHint ? 'Read only' : 'Saves a script · not destructive'}</p>
                <p style={{ ...small, margin: '0 0 8px', fontFamily: MONO }}>{t.name}</p>
                <p style={{ ...p, margin: 0, overflowWrap: 'anywhere' }}>{semMotorAposentado(t.description)}</p>
              </div>
            ))}
          </div>

          <StudioSection /> {/* KINEO-MCP-STUDIO-2010 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '0 48px' }}>
            <section>
              <h2 style={h2}>What happens after the link</h2>
              <p style={p}>
                The link shows the saved script. People without a Kineo account sign up first and come straight back to it;
                then Studio opens pre-filled and waits. Creating the video is a separate step the person takes in their own
                Kineo account, under that account&apos;s plan and credits. The link works for {HANDOFF_TTL_DAYS} days, and
                scripts can be up to {SCRIPT_MAX_CHARS.toLocaleString('en-US')} characters. Current prices are on the{' '}
                <Link href={PRICING_HREF} style={link}>pricing page</Link> and in the kineo_facts tool.
              </p>
            </section>
            <section>
              <h2 style={h2}>Data handling</h2>
              <p style={p}>
                kineo_facts stores nothing. create_video_handoff stores only what it receives — the script, length, frame,
                engine, language and optional title — plus a one-way hash of the calling IP address and the user agent, used
                for rate limiting. It does not receive or store your Claude conversation, memory or files. Details in the{' '}
                <Link href="/privacy" style={link}>privacy policy</Link>.
              </p>
            </section>
          </div>

          <h2 style={h2}>Support</h2>
          <p style={p}>
            Questions or problems: <a href="mailto:support@usekineo.com" style={link}>support@usekineo.com</a>. Server
            version {MCP_SERVER_VERSION}. Prefer to paste instead? <Link href="/chatgpt" style={link}>The paste page</Link>{' '}
            does the same handoff from any assistant.
          </p>
        </Dobra>
      </div>
      <Footer homeCompact />
    </main>
  )
}
