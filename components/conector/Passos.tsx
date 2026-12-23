'use client'

import { CHATGPT_STUDIO_ACCESS_EN } from '@/lib/mcp/chatgptInstallGuide0612'
import { CLAUDE_STUDIO_CONNECT_ANCHOR } from '@/lib/claudeConnect'
import { Adiciona, CopiaEndereco, PASSOS_ID, Troca, useAssistente } from './Assistente'

const PASSOS = {
  claude: [
    ['Add Kineo', 'The window opens with the name and the address filled in. Check them and confirm.'],
    ['Sign in', 'Press Connect, sign in to Kineo and choose Allow.'],
    ['Ask', 'Say what the film is about and how long it is. Claude checks the credits with you, then sends the link when the film is ready.'],
  ],
  chatgpt: [
    ['Add Kineo AI', 'Open it in ChatGPT and add it. No Kineo account needed yet.'],
    ['Ask', 'Say what the film is about. ChatGPT writes the narration and saves it to Kineo when you approve.'],
    ['Press Generate', 'Open the link. Kineo shows the credits, and you start the film.'],
  ],
} as const

export default function Passos() {
  const { assistente } = useAssistente()
  return <section id={PASSOS_ID} className="cnx-passos" aria-labelledby="cnx-passos-titulo">
    <header><h2 id="cnx-passos-titulo">Ready in three steps.</h2><Troca /></header>
    <ol role="list">
      {PASSOS[assistente].map(([titulo, texto], i) => <li key={titulo}>
        <b aria-hidden="true">{i + 1}</b>
        <h3>{titulo}</h3>
        <p>{texto}</p>
        {i === 0 && <div className="cnx-botoes"><Adiciona a={assistente} forte lugar="steps" /></div>}
        {i === 0 && assistente === 'claude' && <p className="cnx-reserva">Window empty? <CopiaEndereco /><br />Add it once on a computer, then ask from your phone too.</p>}
      </li>)}
    </ol>
    {assistente === 'chatgpt' && <p className="cnx-nota">Want ChatGPT to start the film itself? {CHATGPT_STUDIO_ACCESS_EN} <a href={'#' + CLAUDE_STUDIO_CONNECT_ANCHOR}>Set up Kineo Studio</a></p>}
  </section>
}
