'use client'

// KINEO-HOME-CAIXA-0112 [Gemini 12E Sprint 3 / Pedido 7, dono 01/12 "pode fazer"] — a caixa de pedido no topo da home: a pessoa escreve
// a ideia no primeiro segundo e cai no editor do filme com a ideia preenchida (o mesmo link dos cartões, showcaseEditorHref; a conta
// só é pedida na hora de gerar). 3 ideias prontas (filmes da casa), o selo do grátis (a MESMA frase aprovada, SHOWCASE_FREE_FILM_LINE,
// só para visitante) e a faixa de quem chega do ChatGPT.
// REGRA DA FAXINA DE CLOAKING (10/11): nada aqui lê país, referrer nem navegador. A faixa do ChatGPT depende SÓ do utm_source do
// próprio link (a mesma URL mostra a mesma página para pessoa e robô).
import { useEffect, useRef, useState } from 'react'
import { HOME_SCRIPT_ENTRY_0312, HOME_SCRIPT_EXPOSURE, homeScriptEditorHref } from '@/lib/growth/homeScriptEntry0312'
import { useSiteNovoActive } from '@/lib/siteNovoContext'
import SalviaOpening from '@/components/siteNovo/SalviaOpening'
import { stageHomeFilmIdea } from '@/lib/create/homeFilmIdea'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackClosedEvent, trackEvent } from '@/lib/analytics'
import { SHOWCASE_FILMS, SHOWCASE_FREE_FILM_LINE, showcaseEditorHref, type ShowcaseExample } from '@/lib/home/twoDoorsShowcase'

export const HOME_IDEA_MAX_CHARS = 500
export const HOME_IDEA_EVENT = 'home_idea_box'
/** As 3 ideias prontas: os 3 primeiros filmes da casa da grade que têm ideia. */
export const HOME_IDEA_CHIPS: readonly ShowcaseExample[] = SHOWCASE_FILMS.filter((f) => Boolean(f.idea)).slice(0, 3)

export function veioDoChatGpt(search: string): boolean {
  return /^chatgpt/i.test(new URLSearchParams(search).get('utm_source') ?? '')
}

export default function HomeIdeaBox({ signedIn, openingOwner }: { signedIn: boolean; openingOwner?: string | null }) {
  const siteNovoActive = useSiteNovoActive()
  const [idea, setIdea] = useState('')
  const [error, setError] = useState('')
  const [chatgpt, setChatgpt] = useState(false)

  const box = useRef<HTMLDivElement>(null)
  const [scriptHref, setScriptHref] = useState<string | null>(null)
  const scriptEntry = !signedIn && HOME_SCRIPT_ENTRY_0312 && showcaseEditorHref('film', false).startsWith('/create/film?')

  useEffect(() => {
    if (signedIn || !box.current) return
    const element = box.current
    setScriptHref(homeScriptEditorHref(window.location.search))
    if (!('IntersectionObserver' in window)) return
    let visible = false
    let recorded = false
    const record = () => {
      if (recorded || !visible || document.visibilityState !== 'visible') return
      recorded = true
      void trackClosedEvent(HOME_SCRIPT_EXPOSURE, { variant: scriptEntry ? 'script_link' : 'control' }, '/')
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5
      record()
    }, { threshold: 0.5 })
    observer.observe(element)
    document.addEventListener('visibilitychange', record)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', record)
    }
  }, [signedIn, scriptEntry])

  useEffect(() => { setChatgpt(veioDoChatGpt(window.location.search)) }, [])

  if (siteNovoActive && openingOwner === undefined) return null

  function ir(texto: string, origem: 'caixa' | 'ideia_pronta') {
    function record(chars: number) {
      void trackEvent(HOME_IDEA_EVENT, { action: origem, chars, signed_in: signedIn, from_chatgpt: chatgpt }, '/')
    }
    if (openingOwner !== undefined) {
      const href = showcaseEditorHref('film', signedIn)
      if (!texto.trim()) { window.location.assign(href); return }
      const maximum = analyzePromptMaxChars('ai')
      if (texto.length > maximum) { setError('Keep this briefing within ' + maximum.toLocaleString() + ' characters to open the editor.'); return }
      try {
        const next = stageHomeFilmIdea(href, texto, sessionStorage, Date.now(), openingOwner, siteNovoActive)
        if (!next) throw new Error('Film editor unavailable')
        record(texto.length)
        window.location.assign(next)
      } catch { setError('Copy your idea, then open the Film editor from the menu and paste it there.') }
      return
    }
    const limpo = texto.trim().slice(0, HOME_IDEA_MAX_CHARS)
    if (!limpo) return
    record(limpo.length)
    window.location.href = showcaseEditorHref('film', signedIn, { id: 'home-caixa', kind: 'film', title: '', src: '', poster: '', idea: limpo })
  }

  const scriptControl = <>
      {scriptEntry && !idea ? (
        <a className="hfc-ideia-chatgpt hfc-script-entry" href={scriptHref ?? undefined} aria-disabled={scriptHref ? undefined : true} data-home-script-entry="" onClick={() => {
          if (!scriptHref) return
          void trackClosedEvent('home_script_entry_clicked', { variant: 'script_link' }, '/')
        }}><UiLabel>Use my finished script</UiLabel> →</a>
      ) : chatgpt && !scriptEntry ? (
        <p className="hfc-ideia-chatgpt" data-home-idea-chatgpt="">
          <UiLabel>Coming from ChatGPT? Paste your script below.</UiLabel>
        </p>
      ) : null}
  </>
  const readyChips = (
      <div className="hfc-ideia-chips" aria-label="Ready ideas">
        {HOME_IDEA_CHIPS.map((f) => (
          <button key={f.id} type="button" data-home-idea-chip={f.id} onClick={() => ir(f.idea ?? '', 'ideia_pronta')}>{f.title}</button>
        ))}
      </div>
  )
  const freeLine = !signedIn && SHOWCASE_FREE_FILM_LINE ? <p className="hfc-ideia-gratis" data-home-idea-free="">{SHOWCASE_FREE_FILM_LINE}</p> : null

  if (openingOwner !== undefined) return <SalviaOpening idea={idea} changeIdea={value => { setIdea(value); setError('') }} submit={() => ir(idea, 'caixa')} error={error} box={box} freeLine={freeLine}
    showFilmCount={!signedIn}
    controls={<details className="edition-extra"><summary><UiLabel>Ready ideas</UiLabel></summary>{scriptControl}{readyChips}</details>} />

  return (
    <div className="hfc-ideia" data-home-idea-box="" ref={box}>
      {scriptControl}
      <form className="hfc-ideia-form" onSubmit={(e) => { e.preventDefault(); ir(idea, 'caixa') }}>
        <label className="hfc-ideia-label" htmlFor="hfc-ideia-campo"><UiLabel>What&apos;s your film about?</UiLabel></label>
        <div className="hfc-ideia-linha">
          <input id="hfc-ideia-campo" type="text" value={idea} maxLength={HOME_IDEA_MAX_CHARS} autoComplete="off"
            placeholder="e.g. A sealed door on Mars" onChange={(e) => setIdea(e.target.value)} />
          <button type="submit" disabled={!idea.trim()}><UiLabel>Make my film</UiLabel> →</button>
        </div>
      </form>
      {readyChips}
      {freeLine}
    </div>
  )
}
