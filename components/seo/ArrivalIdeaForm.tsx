'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { saveGuestFilmDraft } from '@/lib/create/publicEditor'
import { TRIAL_FREE_FILM_SECONDS } from '@/lib/freeTierOffer'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import { publicCreateCtaHref } from '@/lib/create/entry'
import type { FilmLook } from '@/lib/cinematic/filmLook2511'
import type { CaixaDaPagina, CenaNaTela } from './AberturaDaPagina'

const IDEA_ID = 'arrival-film-idea'

/** Keep the idea in this tab. Only the draft id, settings and attribution travel to Film. */
export function arrivalFilmHref(prompt: string, campaign: string, verbatim: boolean, look?: FilmLook) {
  const draft = saveGuestFilmDraft({
    text: prompt, duration: TRIAL_FREE_FILM_SECONDS, aspect: '9:16', language: 'auto',
    verbatim, engine: 'seedance', ...(look ? { look } : {}), dialogue: null,
  }, sessionStorage)
  const query = editorSignupAttribution()
  for (const [key, value] of draft) query.set(key, value)
  query.set('intent_campaign', campaign)
  query.set('duration', String(TRIAL_FREE_FILM_SECONDS))
  if (look) query.set('look', look)
  return '/create/film?' + query
}

export default function ArrivalIdeaForm({ signupHref, campaign, example, scriptExample, scriptShortcut = false, desenha }: { signupHref: string; campaign: string; example?: string; scriptExample?: string; scriptShortcut?: boolean; /** Outro desenho para a mesma caixa: a abertura da home. */ desenha?: (caixa: (naTela: CenaNaTela) => CaixaDaPagina, modo: { roteiro: boolean; troca: () => void }) => ReactNode }) {
  const [idea, setIdea] = useState(desenha ? '' : example ?? '')
  const [verbatim, setVerbatim] = useState(false)
  const [edited, setEdited] = useState(false)
  const modes = !!example && !!scriptExample
  const input = useRef<HTMLTextAreaElement>(null)
  const limit = modes ? analyzePromptMaxChars(verbatim ? 'verbatim' : 'ai') : 2000
  const overLimit = modes && idea.trim().length > limit
  function toggleSample() {
    const blank = !idea.trim()
    setIdea(blank ? (verbatim ? scriptExample : example) ?? '' : '')
    setEdited(!blank)
    setError('')
    input.current?.focus()
  }
  function chooseMode(exact: boolean) {
    if (!example || !scriptExample) return
    if (scriptShortcut && exact) {
      if (!edited && !verbatim) setIdea('')
      input.current?.focus()
    } else if (!edited) setIdea(exact ? scriptExample : example)
    setVerbatim(exact)
    setError('')
  }
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])

  /** `naTela`: a cena da abertura. Caixa vazia segue com a frase dela, e a aba Cartoon leva o visual de desenho. */
  function continueToEditor(event: FormEvent<HTMLFormElement>, naTela?: CenaNaTela) {
    event.preventDefault()
    const prompt = idea.trim() || (naTela && !verbatim ? naTela.frase : '')
    const look = naTela?.cena.tipo === 'cartoon' ? 'animated3d' : undefined
    if (!ready || overLimit) return
    if (!prompt) { setError(verbatim && scriptShortcut ? 'Paste your narration first.' : 'Write a film idea first.'); return }

    if (example) {
      try {
        const href = arrivalFilmHref(prompt, campaign, verbatim, look)
        void trackEvent('organic_cta_clicked', { source: campaign, placement: 'hero', destination: '/create/film', variant: verbatim ? 'exact_script_1412' : 'editable_example_1412' })
        window.location.assign(href)
      } catch {
        setError('Your idea is still here. Enable browser storage or copy the text before opening Film.')
      }
      return
    }

    const signup = new URL(signupHref, window.location.origin)
    const studio = new URL(signup.searchParams.get('redirect') ?? '/studio', window.location.origin)
    studio.searchParams.set('prompt', prompt)
    studio.searchParams.set('script_mode', 'ai')
    signup.searchParams.set('redirect', studio.pathname + studio.search)
    const destination = publicCreateCtaHref(signup.pathname + signup.search)
    void trackEvent('organic_cta_clicked', { source: campaign, placement: 'hero', destination: destination.split('?')[0] })
    window.location.assign(destination)
  }

  const encurta = 'Your text is intact. Shorten it by ' + (idea.trim().length - limit) + (idea.trim().length === limit + 1 ? ' character' : ' characters') + ' to continue.'
  if (desenha) return desenha(naTela => ({
    texto: idea, muda: text => { setEdited(true); setIdea(text); setError('') },
    campoId: IDEA_ID, rotulo: verbatim ? 'What should the narrator say?' : 'What should your film be about?',
    exige: !ready || verbatim, aoEnviar: event => continueToEditor(event, naTela),
    dica: verbatim ? 'Paste your narration here' : undefined,
    aviso: overLimit ? encurta : error && <>{error} <a href="/create/film">Open Film</a></>,
  }), { roteiro: verbatim, troca: () => { setVerbatim(!verbatim); setError('') } })

  return (
    <form onSubmit={continueToEditor} aria-busy={!ready} style={{ display: 'grid', gap: 8 }}>
      {modes && <div role="group" aria-label="Start with" style={{display:'flex',gap:4,padding:4,borderRadius:14,border:'1px solid var(--kpl-border,#8886)'}}>
        {[false,true].map(exact => <button key={String(exact)} type="button" disabled={!ready} aria-pressed={verbatim===exact} onClick={()=>chooseMode(exact)}
          style={{flex:1,minHeight:44,border:0,borderRadius:10,font:'inherit',fontWeight:700,cursor:'pointer',background:verbatim===exact?'#0a5cff':'transparent',color:verbatim===exact?'white':'var(--kpl-text)'}}>
          {exact ? (scriptShortcut ? 'Use my script' : 'Exact script') : 'Story idea'}
        </button>)}
      </div>}
      <div style={modes ? {display:'flex', gap:8, alignItems:'center', justifyContent:'space-between', flexWrap:'wrap'} : {display:'contents'}}>
      <label htmlFor={IDEA_ID} style={{ color: 'var(--kpl-text)', fontWeight: 700 }}>{verbatim ? 'What should the narrator say?' : 'What should your film be about?'}</label>
      {modes && (!edited || !idea.trim()) && (
        <button type="button" disabled={!ready} onClick={toggleSample}
          style={{background:'transparent', color:'var(--kpl-accent)', border:0, cursor:'pointer', font:'inherit', fontWeight:700, minHeight:36, padding:0}}>
          {idea.trim() ? 'Start blank' : 'Use example'}
        </button>
      )}
      </div>
      <textarea
        ref={input}
        aria-invalid={overLimit || undefined}
        aria-describedby={modes ? 'arrival-help' : undefined}
        id={IDEA_ID}
        required
        disabled={!ready}
        value={idea}
        onChange={(event) => { setEdited(true); setIdea(event.target.value); setError('') }}
        rows={example ? 5 : undefined}
        maxLength={modes ? undefined : limit}
        placeholder={verbatim ? 'Paste your narration here' : 'Write a scene or a short story idea'}
        style={{ width: '100%', minHeight: example ? 128 : 92, height: example ? 128 : undefined, padding: 12, border: '1px solid var(--kpl-border, #a1a1aa)', borderRadius: 12, color: 'var(--kpl-text)', background: 'var(--kpl-bg)', font: 'inherit' }}
      />
      {modes && <small id="arrival-help" aria-live="polite" style={{fontSize:14,lineHeight:1.4,color:'var(--kpl-text)'}}>
        {overLimit
          ? encurta
          : verbatim && scriptShortcut ? 'Paste only the spoken words. Leave out scene directions and timestamps.'
          : verbatim ? 'Keep your wording. Review timing in Film before generating.' : 'Kineo writes the narration. Opening the editor costs no credits.'}
      </small>}
      <button type="submit" disabled={!ready || overLimit} style={{ opacity: overLimit ? 0.6 : 1, minHeight: 44, padding: '10px 16px', justifySelf: 'start', border: 0, borderRadius: 12, color: '#fff', background: campaign === 'intent_story-videos' ? 'transparent' : '#0A5CFF', font: 'inherit', fontWeight: 750, cursor: 'pointer' }}>
        Open in the Film editor
      </button>
      {error && <p role="alert">{error} {example && <a href="/create/film">Open Film</a>}</p>}
      <noscript><p>Enable JavaScript to open your idea in the Film editor.</p></noscript>
    </form>
  )
}
