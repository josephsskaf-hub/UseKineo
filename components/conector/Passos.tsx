'use client'

import { CHATGPT_STUDIO_ACCESS_EN, CHATGPT_STUDIO_STEPS_EN } from '@/lib/mcp/chatgptInstallGuide0612'
import { Adiciona, CopiaEndereco, PASSOS_ID, Troca, useAssistente } from './Assistente'

const PASSOS = {
  claude: [
    ['Add Kineo', 'The window opens with the name and the address filled in. Check them and confirm.'],
    ['Sign in', 'Press Connect, sign in to Kineo and choose Allow.'],
    ['Ask', 'Say what the film is about and how long it is. Claude checks the credits with you, then sends the link when the film is ready.'],
  ],
  chatgpt: CHATGPT_STUDIO_STEPS_EN,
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
        {i === 0 && assistente === 'claude' && <p className="cnx-reserva">Window empty? <CopiaEndereco /></p>}
      </li>)}
    </ol>
    {assistente === 'chatgpt' && <p className="cnx-nota">{CHATGPT_STUDIO_ACCESS_EN}</p>}
  </section>
}
