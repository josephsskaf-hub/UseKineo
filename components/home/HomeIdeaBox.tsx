'use client'

// KINEO-HOME-CAIXA-0112 [Gemini 12E Sprint 3 / Pedido 7, dono 01/12 "pode fazer"] — a caixa de pedido no topo da home: a pessoa escreve
// a ideia no primeiro segundo e cai no editor do filme com a ideia preenchida (o mesmo link dos cartões, showcaseEditorHref; a conta
// só é pedida na hora de gerar). 3 ideias prontas (filmes da casa), o selo do grátis (a MESMA frase aprovada, SHOWCASE_FREE_FILM_LINE,
// só para visitante) e a faixa de quem chega do ChatGPT.
// REGRA DA FAXINA DE CLOAKING (10/11): nada aqui lê país, referrer nem navegador. A faixa do ChatGPT depende SÓ do utm_source do
// próprio link (a mesma URL mostra a mesma página para pessoa e robô).
import { useEffect, useState } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { SHOWCASE_FILMS, SHOWCASE_FREE_FILM_LINE, showcaseEditorHref, type ShowcaseExample } from '@/lib/home/twoDoorsShowcase'

export const HOME_IDEA_MAX_CHARS = 500
export const HOME_IDEA_EVENT = 'home_idea_box'
/** As 3 ideias prontas: os 3 primeiros filmes da casa da grade que têm ideia. */
export const HOME_IDEA_CHIPS: readonly ShowcaseExample[] = SHOWCASE_FILMS.filter((f) => Boolean(f.idea)).slice(0, 3)

export function veioDoChatGpt(search: string): boolean {
  return /^chatgpt/i.test(new URLSearchParams(search).get('utm_source') ?? '')
}

export default function HomeIdeaBox({ signedIn }: { signedIn: boolean }) {
  const [idea, setIdea] = useState('')
  const [chatgpt, setChatgpt] = useState(false)

  useEffect(() => { setChatgpt(veioDoChatGpt(window.location.search)) }, [])

  function ir(texto: string, origem: 'caixa' | 'ideia_pronta') {
    const limpo = texto.trim().slice(0, HOME_IDEA_MAX_CHARS)
    if (!limpo) return
    void trackEvent(HOME_IDEA_EVENT, { action: origem, chars: limpo.length, signed_in: signedIn, from_chatgpt: chatgpt }, '/')
    window.location.href = showcaseEditorHref('film', signedIn, { id: 'home-caixa', kind: 'film', title: '', src: '', poster: '', idea: limpo })
  }

  return (
    <div className="hfc-ideia" data-home-idea-box="">
      {chatgpt ? (
        <p className="hfc-ideia-chatgpt" data-home-idea-chatgpt="">
          <UiLabel>Coming from ChatGPT? Paste your script below.</UiLabel>
        </p>
      ) : null}
      <form className="hfc-ideia-form" onSubmit={(e) => { e.preventDefault(); ir(idea, 'caixa') }}>
        <label className="hfc-ideia-label" htmlFor="hfc-ideia-campo"><UiLabel>What&apos;s your film about?</UiLabel></label>
        <div className="hfc-ideia-linha">
          <input id="hfc-ideia-campo" type="text" value={idea} maxLength={HOME_IDEA_MAX_CHARS} autoComplete="off"
            placeholder="e.g. An astronaut finds a sealed door on Mars" onChange={(e) => setIdea(e.target.value)} />
          <button type="submit" disabled={!idea.trim()}><UiLabel>Make my film</UiLabel> →</button>
        </div>
      </form>
      <div className="hfc-ideia-chips" aria-label="Ready ideas">
        {HOME_IDEA_CHIPS.map((f) => (
          <button key={f.id} type="button" data-home-idea-chip={f.id} onClick={() => ir(f.idea ?? '', 'ideia_pronta')}>{f.title}</button>
        ))}
      </div>
      {!signedIn && SHOWCASE_FREE_FILM_LINE ? <p className="hfc-ideia-gratis" data-home-idea-free="">{SHOWCASE_FREE_FILM_LINE}</p> : null}
    </div>
  )
}
