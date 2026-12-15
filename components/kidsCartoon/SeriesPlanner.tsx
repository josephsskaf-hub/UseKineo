'use client'

import { useEffect, useRef, useState } from 'react'
import { kidsCharacter, KIDS_IDEA_MAX_CHARS, type KidsCharacterId, type KidsIdeaId } from '@/lib/kidsCartoon/kidsCartoon'
import { episodeIdea, savedSeries, startCoraSeries, startSeries, readSeries, storedSeries, storeSeries, type SeriesPlan, type SeriesSettings } from '@/lib/kidsCartoon/seriesPlan'
import { cartoonMemory, nextCartoonIdeas } from '@/lib/kidsCartoon/cartoonSequel'
import { KIDS_CARTOON_DEFAULT_DURATION } from '@/lib/kidsCartoon/kidsCartoon'
import AccountDrafts from '@/components/create/AccountDrafts'
import StoryFile from '@/components/create/StoryFile'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { portablePlan, importPlan } from '@/lib/create/ownCast'
import { trackEvent } from '@/lib/analytics'

const copy = {
  en: { title: 'Plan your series', name: 'Series title', untitled: 'Untitled series', chapter: 'Chapter', labels: ['Opening', 'Turning point', 'Ending'], hints: ['Where does the adventure begin?', 'What changes for your character?', 'How does this chapter end?'], from: 'From chapter 1', save: 'Save both chapters', use: 'Use this chapter', close: 'Cancel', note: 'Planning is free. Nothing renders or charges here.', saved: 'Series saved in this browser.', guest: 'Series saved in this tab.', library: 'Open a saved series', limit: 'Shorten the outline to fit the editor.', err: 'Could not save here. Your edits are still open.', count: 'characters', project: 'Your storyboard', new: 'Start from this idea', resume: 'Continue planning' },
  pt: { title: 'Planejar minha série', name: 'Nome da série', untitled: 'Série sem título', chapter: 'Capítulo', labels: ['Começo', 'Virada', 'Desfecho'], hints: ['Onde começa a aventura?', 'O que muda para o personagem?', 'Como termina este capítulo?'], from: 'Vem do capítulo 1', save: 'Salvar os dois capítulos', use: 'Usar este capítulo', close: 'Cancelar', note: 'Planejar é grátis. Aqui não há render nem cobrança.', saved: 'Série salva neste navegador.', guest: 'Série salva nesta aba.', library: 'Abrir série salva', limit: 'Encurte o plano para caber no editor.', err: 'Não foi possível salvar. Suas edições continuam abertas.', count: 'caracteres', project: 'Seu roteiro em cenas', new: 'Começar com esta ideia', resume: 'Continuar planejamento' },
  es: { title: 'Planear mi serie', name: 'Nombre de la serie', untitled: 'Serie sin título', chapter: 'Capítulo', labels: ['Inicio', 'Giro', 'Desenlace'], hints: ['¿Dónde empieza la aventura?', '¿Qué cambia para el personaje?', '¿Cómo termina este capítulo?'], from: 'Del capítulo 1', save: 'Guardar ambos capítulos', use: 'Usar este capítulo', close: 'Cancelar', note: 'Planear es gratis. Aquí no se genera ni se cobra.', saved: 'Serie guardada en este navegador.', guest: 'Serie guardada en esta pestaña.', library: 'Abrir serie guardada', limit: 'Acorta el plan para que quepa en el editor.', err: 'No se pudo guardar. Tus cambios siguen abiertos.', count: 'caracteres', project: 'Tu guion en escenas', new: 'Empezar con esta idea', resume: 'Continuar planeando' }
}
type Props = { lang: keyof typeof copy; idea: string; preset: KidsIdeaId | null; character: KidsCharacterId; actor: string | null;
  setup?: SeriesSettings; coraAllowed?: boolean; current: SeriesPlan | null; continuation?: boolean; onSave: (p: SeriesPlan, idea?: string) => void }

export default function SeriesPlanner({ lang, idea, preset, character, actor, current, setup, coraAllowed = false, continuation = false, onSave }: Props) {
  const t = useUiCopy()
  // The editor can be in a different language from the outline or narration.
  const c = lang === 'en' ? Object.fromEntries(Object.entries(copy.en).map(([key, value]) =>
    [key, Array.isArray(value) ? value.map(label => t(label)) : t(value)])) as typeof copy.en : copy[lang]
  const dateLabel = { en: t('Planned date'), pt: 'Data planejada', es: 'Fecha prevista' }[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const openedVersion = useRef('null')
  const [draft, setDraft] = useState<SeriesPlan | null>(null)
  const [chapter, setChapter] = useState<0 | 1>(0)
  const [library, setLibrary] = useState<SeriesPlan[]>([])
  const [message, setMessage] = useState('')
  const [localVersion, changedSource] = useState(0)
  const [error, setError] = useState('')
  function open() {
    let saved: SeriesPlan[] = []
    try { saved = savedSeries(actor, coraAllowed) } catch { /* Editing remains available. */ }
    setLibrary(saved)
    changedSource(v=>v+1)
    const latest = current && saved.find(p => p.id === current.id)
    openedVersion.current = JSON.stringify(latest ?? null)
    const source = latest ?? current ?? startSeries(idea, character, preset, lang)
    const initial = source.setup || !setup ? source : {...source, setup}
    setDraft(continuation && initial.previousEnding === undefined && current?.previousEnding !== undefined
      ? { ...initial, previousEnding: current.previousEnding }
      : initial)
    const fromSequel = initial.character === character && initial.previousEnding && initial.episodes[1].some(Boolean)
    setChapter(continuation || fromSequel ? 1 : 0)
    setError('')
    setMessage('')
    if (!dialog.current?.open) dialog.current?.showModal()
    void trackEvent('kids_cartoon_series_opened', { surface: 'create_cartoon' })
  }
  useEffect(() => {
    if (continuation && !dialog.current?.open) open()
    // Opening from the delivery uses the input that produced this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continuation])

  const continueLabel = { en: t('Continue this story'), pt: 'Continuar no capítulo 2', es: 'Continuar con el capítulo 2' }[lang]
  const canStartCora = coraAllowed && draft && openedVersion.current === 'null' &&
    !draft.name.trim() && !draft.episodes.some(episode => episode.some(scene => scene.trim()))
  const coraCopy = {
    en: ['Start with Cora', 'Illustration', 'Replace the idea in the editor with this Cora chapter?'],
    pt: ['Começar com Cora', 'Ilustração', 'Substituir a ideia do editor por este capítulo da Cora?'],
    es: ['Empezar con Cora', 'Ilustración', '¿Sustituir la idea del editor por este capítulo de Cora?'],
  }[lang]
  const firstNumber = (draft?.line?.part ?? 2) - 1
  const brief = draft ? episodeIdea(draft, chapter) : ''
  const hero = kidsCharacter(draft?.character, coraAllowed)
  // Local outline only. Never replace even one line of a chapter the author has started.
  const end = draft?.previousEnding ?? draft?.episodes[0][2] ?? ''
  const memory = chapter === 1 && draft && end.trim() && !draft.episodes[1].some(Boolean)
    ? cartoonMemory({ character: draft.character, script: [...draft.episodes[0].slice(0, 2), end].join('\n'),
      language: draft.setup?.language ?? lang, duration: draft.setup?.duration ?? KIDS_CARTOON_DEFAULT_DURATION, captions: draft.setup?.captions ?? true }, coraAllowed)
    : null
  const paths = memory && draft ? nextCartoonIdeas({ ...memory, ending: end.trim() }, lang)
    .filter(choice => end.trim().length + 1 + choice.beat.length <= KIDS_IDEA_MAX_CHARS) : []
  function save(use: boolean) {
    if (!draft) return
    if (use && draft.character === 'cora' && idea.trim() && idea !== brief && !window.confirm(coraCopy[2])) return
    try {
      if (JSON.stringify(storedSeries(draft.id, actor, coraAllowed)) !== openedVersion.current) {
        setError({ en: t('A newer version was saved. Reopen the series to use it.'), pt: 'Há uma versão mais recente. Reabra a série para usá-la.', es: 'Hay una versión más reciente. Vuelve a abrir la serie.' }[lang])
        return
      }
      storeSeries(draft, actor)
    } catch { setError(c.err); return }
    // Saving a different outline must not redirect the active episode.
    if (use || current?.id === draft.id || (!current && !draft.line)) onSave(draft, use ? brief : undefined)
    dialog.current?.close()
    setMessage(actor ? c.saved : c.guest)
  }
  return <div className="series-tool">
    <style>{styles}</style>
    <button type="button" className="series-entry" onClick={open}><span>{continuation ? continueLabel : current?.name || c.title}</span><span aria-hidden="true">↗</span></button>
    <small role="status">{message}</small>
    <dialog ref={dialog} aria-label={c.title} className="series-dialog">
      {draft && <div className="series-body">
        <div className="series-head" style={hero ? { backgroundImage: 'linear-gradient(95deg,#0f1722 3%,#121925ed 45%,transparent 95%),url("' + hero.portrait + '")' } : undefined}>{hero && <img src={hero.portrait} alt="" />}<div><small>{hero?.name}</small><h2>{c.project}</h2></div></div>
        <p>{c.note}</p>
        {canStartCora && <button type="button" onClick={() => {changedSource(v=>v+1);setDraft({...startCoraSeries(lang),setup})}}>{coraCopy[0]}</button>}
        {draft.character === 'cora' && <small>{coraCopy[1]}</small>}
        {library.length > 0 && <label>{c.library}<select value={library.some(p => p.id === draft.id) ? draft.id : ''} onChange={e => {
          const selected = library.find(p => p.id === e.target.value)
          openedVersion.current = JSON.stringify(selected ?? null)
          changedSource(v=>v+1)
          setDraft(selected ?? {...startSeries(idea, character, preset, lang),setup}); setChapter(selected?.previousEnding ? 1 : 0); setError('')
        }}><option value="">{c.new}</option>{library.map(p => <option key={p.id} value={p.id}>{p.name || p.episodes[0][0] || c.untitled}</option>)}</select></label>}
        <label>{c.name}<input maxLength={80} value={draft.name} placeholder={c.untitled} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <div className="series-tabs">{([0, 1] as const).map(i => <button type="button" key={i} aria-pressed={chapter === i} onClick={() => setChapter(i)}>{c.chapter} {firstNumber + i}</button>)}</div>
        {chapter === 1 && <label className="series-hook">{c.from.replace('1', String(firstNumber))}
          <textarea rows={2} maxLength={KIDS_IDEA_MAX_CHARS} value={draft.previousEnding ?? draft.episodes[0][2]} onChange={e => setDraft({ ...draft, previousEnding: e.target.value })} />
        </label>}
        {paths.length > 0 && <div className="series-forks">
          <strong>{{ en: t('What happens next?'), pt: 'O que acontece agora?', es: '¿Qué pasa ahora?' }[lang]}</strong>
          {paths.map((choice, i) => <button type="button" key={choice.title} data-series-fork={i + 1}
            onClick={() => {
              setDraft({ ...draft, episodes: [draft.episodes[0], choice.scenes] })
              setError('')
            }}>
            <b>{t(choice.title)}</b> {t(choice.hint)}
          </button>)}
        </div>}
        {chapter === 1 && <label className="series-date">{dateLabel}<input type="date" value={draft.dates?.[1] ?? ''} onChange={e => setDraft({ ...draft, dates: ['', e.target.value] })} /></label>}
        {draft.episodes[chapter].map((line, i) => <label key={i}>{c.labels[i]}<textarea rows={2} maxLength={KIDS_IDEA_MAX_CHARS} value={line} placeholder={c.hints[i]} onChange={e => {
          const next = structuredClone(draft)
          next.episodes[chapter][i] = e.target.value
          setDraft(next)
        }} /></label>)}
        <small>{brief.length}/{KIDS_IDEA_MAX_CHARS} {c.count}{brief.length > KIDS_IDEA_MAX_CHARS && ' · ' + c.limit}</small>
        {draft.setup && <small data-story-settings="">{draft.setup.duration} s · {draft.setup.language.toUpperCase()} · {t(draft.setup.captions ? 'Captions on' : 'Captions off')}</small>}
        <AccountDrafts key={localVersion} kind="series" owner={actor} value={draft} coraAllowed={coraAllowed} onOpen={value=>{
          const plan = readSeries(JSON.stringify(value),coraAllowed)
          if (!plan) return
          openedVersion.current = 'null'
          setDraft({...plan, id:crypto.randomUUID()})
          setChapter(plan.previousEnding ? 1 : 0)
          setError('')
        }}/>
        <StoryFile kind="series" value={portablePlan(draft)} error={()=>setError(t('Could not open or save this draft.'))}
          receive={value=>{
            const plan = importPlan(value, coraAllowed)
            if (!plan) return false
            if (!window.confirm(t('Open a copy? Unsaved edits will be lost.'))) return true
            openedVersion.current = 'null'
            changedSource(v=>v+1)
            setDraft(plan)
            setChapter(plan.previousEnding ? 1 : 0)
            setError('')
            return true
          }}/>
        {error && <p role="alert">{error}</p>}
        <div className="series-actions"><button type="button" onClick={() => dialog.current?.close()}>{c.close}</button><button type="button" onClick={() => save(false)}>{c.save}</button>
        <button type="button" className="series-use" disabled={Boolean(draft.line && chapter === 0) || !draft.episodes[chapter].some(s => s.trim()) || brief.length > KIDS_IDEA_MAX_CHARS} onClick={() => save(true)}>{c.use}</button></div>
      </div>}
    </dialog>
  </div>
}
const styles = `
.series-dialog .series-forks {display:grid;gap:6px}.series-dialog .series-forks button {text-align:left;font-size:13px;line-height:1.4}.series-dialog .series-forks button:hover {border-color:#da9038}.series-forks b {display:block;font-size:14px}
.series-tool{margin-top:14px}.series-tool .series-entry{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:46px;padding:10px 15px;color:var(--txt,inherit);background:var(--card);border:1px solid var(--line);border-radius:12px;font:inherit;font-weight:650;cursor:pointer}.series-tool small:empty{display:none}
.series-dialog{color:var(--txt,CanvasText);background:var(--card,Canvas);border:1px solid var(--line);border-radius:20px;width:min(490px,calc(100% - 24px));max-height:90dvh;margin:auto;padding:0;overflow:auto;box-shadow:0 18px 70px #0005}.series-dialog::backdrop{background:#07101cc9}.series-body{display:grid;gap:12px;padding:20px}.series-head{display:flex;align-items:center;gap:12px}.series-head img{width:52px;height:52px;object-fit:cover;border-radius:14px}.series-head h2,.series-body p{margin:0}.series-body label{display:grid;gap:4px;font-size:14px;font-weight:600}.series-body textarea,.series-body input,.series-body select{box-sizing:border-box;min-width:0;width:100%;border-radius:10px;background:var(--bg,Canvas);color:inherit;border:1px solid var(--line);padding:8px 10px;font:inherit}.series-body textarea{min-height:52px;resize:vertical}.series-tabs,.series-actions{display:flex;gap:6px;flex-wrap:wrap}.series-body button{min-height:44px;cursor:pointer;border:1px solid var(--line);background:var(--card,Canvas);color:inherit;border-radius:10px;padding:6px 12px;font:inherit}.series-tabs button{flex:1}.series-tabs [aria-pressed=true],.series-body .series-use{background:#163868;color:#fff}.series-body button:disabled{opacity:.55;cursor:default}.series-hook{border-inline-start:3px solid #5797e8;padding-inline-start:10px}.series-body :focus-visible,.series-entry:focus-visible{outline:3px solid #598edf;outline-offset:2px}
.series-dialog .series-head{border-radius:12px;padding:12px;background:linear-gradient(115deg,#132d50,#183751 67%,#22545a);color:#fff}.series-dialog .series-head h2{color:inherit}.series-dialog .series-head small{color:#c6dbf2}
.series-dialog .series-date{display:flex;align-items:center;justify-content:space-between;gap:12px}.series-dialog .series-date input{width:auto}.series-dialog .series-body textarea{height:56px;min-height:48px;line-height:1.35}.series-dialog .series-actions{position:sticky;bottom:0;padding:8px 0;background:var(--card,Canvas);border-top:1px solid var(--line)}.series-dialog .series-actions button{font-size:13px;flex:1 1 auto}.series-dialog .series-entry:focus-visible{outline-offset:2px}
@media(max-width:520px){.series-dialog{max-height:94dvh}.series-dialog .series-body{padding:14px;gap:8px}.series-dialog .series-body label{font-size:13px}.series-dialog .series-body p{font-size:13px}.series-dialog .series-body textarea{height:48px}.series-dialog .series-head img{width:42px;height:42px}}
.series-dialog .series-body {font-family:var(--font-sans,Manrope),sans-serif;letter-spacing:-.01em}
.series-dialog .series-head {min-height:88px;padding:16px;background-size:cover,56% auto;background-position:center,right 40%;background-repeat:no-repeat;background-color:#111927}
.series-dialog .series-head img {display:none}
.series-dialog .series-head h2 {font:400 clamp(25px,6vw,34px)/1.05 Georgia,Cambria,serif;letter-spacing:-.035em;text-shadow:0 1px 6px #0009}
.series-dialog .series-head small {font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#ffcb86}
.series-dialog .series-body .series-use,.series-dialog .series-tabs [aria-pressed=true]{color:#261a09;background:#ffb458;border-color:#ffb458;font-weight:750}
.series-dialog .series-hook {border-color:#eca342}
.series-dialog .series-body :focus-visible{outline-color:#d58930}
.series-dialog .series-body :is(textarea, input, select){font-size:16px;font-weight:500;line-height:1.35}
.series-dialog .series-body select{max-width:100%}
.series-dialog .series-body label,.series-body{min-width:0;grid-template-columns:minmax(0,1fr)}
.series-dialog .series-body textarea{height:64px}
.series-dialog .series-actions button{min-height:44px}
`
