'use client'

// As partes do guia "How to make AI videos in Claude". Mesma tinta e mesmas peças da página do conector.
import { useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { CLAUDE_CONNECT_EVENTS } from '@/lib/claudeConnect'
import { capaDaIdeia, trechoDaIdeia } from '@/components/fluxoA/ideiasProntas'
import { useEmCena, useMovimento } from '@/components/homeZero/emCena'
import { Trecho } from '@/components/homeZero/Parede'
import { Adiciona, CopiaEndereco, Frase } from './Assistente'
import { PAREDE, abreConversa, frase, type PedidoDaParede } from './pedidos'

const MOTION = 'https://support.claude.com/en/articles/17454997-get-started-with-claude-motion'

/** O que o Claude faz sozinho e o que muda com a Kineo. */
export function Duas() {
  const raiz = useRef<HTMLElement>(null)
  const naTela = useEmCena(raiz, '-12% 0px')
  const movimento = useMovimento()
  return <section ref={raiz} className="cnx-duas" aria-labelledby="cnx-duas-titulo" data-toca={movimento && naTela ? '' : undefined}>
    <h2 id="cnx-duas-titulo">Alone, or with a tool.</h2>
    <div>
      <article>
        <div className="cnx-barras" aria-hidden="true">{[38, 62, 48, 84, 70, 96].map((h, i) => <i key={i} style={{ height: `${h}%`, transitionDelay: `${i * 90}ms` }} />)}</div>
        <h3>Claude alone</h3>
        <p>Text, charts and shapes that move. The feature is called Claude Motion. It exports MP4, on Team and Enterprise plans. Anthropic says it does not create realistic footage or people.</p>
        <a className="cnx-fonte" href={MOTION} target="_blank" rel="noopener noreferrer">Read Anthropic’s page</a>
      </article>
      <article>
        <div className="cnx-quadro"><Trecho id="farol" toca={movimento && naTela} capa={capaDaIdeia('farol')} filme={trechoDaIdeia('farol')} /></div>
        <h3><a className="kn-context-link" href="/kineo-in-claude">Claude with Kineo</a></h3>
        <p>A finished film with a story: script, voice, scenes, captions and music, from 15 to 60 seconds. You ask in the chat and get one film back, ready to post.</p>
      </article>
    </div>
  </section>
}

const PASSOS = [
  ['Add Kineo', 'The window opens with the name and the address filled in. Check them and confirm.'],
  ['Sign in', 'Press Connect, sign in to Kineo or create an account, then choose Allow.'],
  ['Ask', 'Turn Kineo Studio on in the chat: the plus button, then Connectors. Say what the film is about and how long it is.'],
  ['Approve', 'Claude shows the credits first. Say yes. The film is usually ready in 4 to 8 minutes, and you get the link.'],
] as const

export function Passos4() {
  return <section id="steps" className="cnx-passos cnx-quatro" aria-labelledby="cnx-quatro-titulo">
    <header><h2 id="cnx-quatro-titulo">Four steps.</h2></header>
    <ol role="list">{PASSOS.map(([titulo, texto], i) => <li key={titulo}>
      <b aria-hidden="true">{i + 1}</b>
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {i === 0 && <div className="cnx-botoes"><Adiciona a="claude" forte lugar="guide_steps" /></div>}
      {i === 0 && <p className="cnx-reserva">Window empty? <CopiaEndereco /></p>}
    </li>)}</ol>
    <p className="cnx-nota">Works on every Claude plan. Free allows <a className="kn-context-link" href="/claude-connector">one custom connector</a>. On Team and Enterprise, an owner adds it first.</p>
  </section>
}

/** Uma frase pronta para começar. */
export function Frase1() {
  const p = { ...(PAREDE.find((x) => x.id === 'farol') ?? PAREDE[0]), segundos: 15 } as unknown as PedidoDaParede // 15 s: cabe no crédito de uma conta nova
  const texto = frase(p, 'claude')
  return <section className="cnx-comece" aria-labelledby="cnx-comece-titulo">
    <h2 id="cnx-comece-titulo">Start with this sentence.</h2>
    <blockquote><Frase texto={texto} /></blockquote>
    <a className="cnx-vidro" href={abreConversa(texto, 'claude')} target="_blank" rel="noopener noreferrer"
      onClick={() => { void trackEvent(CLAUDE_CONNECT_EVENTS.openPrompt, { source: 'guide', preset: 'guide_' + p.id, assistant: 'claude' }) }}>Open it in Claude</a>
    <p>Opens a new chat with the request typed in. You read it and press send.</p>
  </section>
}

/** A tabela que responde "qual ferramenta?". Só a diferença de uso, com o endereço de cada uma. Cada linha foi conferida na página da ferramenta em 25/12/2026. */
const ESCOLHA: readonly { quer: string; nome: string; href?: string; por: string }[] = [
  { quer: 'A finished narrated film, ready to post', nome: 'Kineo', por: 'One request gives you the whole film.' },
  { quer: 'Single shots for your own edit', nome: 'Higgsfield', href: 'https://higgsfield.ai/mcp', por: 'Clips from 35+ models, with editing tools.' },
  { quer: 'A presenter who talks to the camera', nome: 'HeyGen', href: 'https://www.heygen.com/integrations/claude', por: 'Videos led by an AI avatar.' },
  { quer: 'The best parts of a long recording', nome: 'OpusClip', href: 'https://www.opus.pro', por: 'Cuts, captions and reframes video you already have.' },
  { quer: 'Charts and text that move', nome: 'Claude Motion', href: MOTION, por: 'Made by Anthropic, no other tool needed.' },
]

export function Escolha() {
  return <section className="cnx-escolha" aria-labelledby="cnx-escolha-titulo">
    <h2 id="cnx-escolha-titulo">Pick by what you need.</h2>
    <table>
      <thead><tr><th scope="col">You want</th><th scope="col">Connect</th><th scope="col">Why</th></tr></thead>
      <tbody>{ESCOLHA.map((l) => <tr key={l.nome}>
        <td>{l.quer}</td>
        <th scope="row">{l.href ? <a href={l.href} target="_blank" rel="noopener noreferrer">{l.nome}</a> : l.nome}</th>
        <td>{l.por}</td>
      </tr>)}</tbody>
    </table>
  </section>
}

export function NaoServe() {
  return <section className="cnx-nao" aria-labelledby="cnx-nao-titulo">
    <h2 id="cnx-nao-titulo">When Kineo is not the one.</h2>
    <ul role="list">
      <li>You have a podcast or a webinar and want the best parts cut out of it.</li>
      <li>You want one person talking to the camera for the whole video.</li>
      <li>You want to move every cut by hand on a timeline.</li>
      <li>You need the film to play inside the chat.</li>
    </ul>
  </section>
}
