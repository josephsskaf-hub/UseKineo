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

const sceneIcons = [
  <><path d="M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 2v3M3.5 6.5l2 2M20.5 6.5l-2 2M2 13h1M21 13h1" /></>,
  <path d="M13.5 2 4 14h7l-.5 8L20 10h-7z" />,
  <path d="M5 22V4c5-5 9 4 15-1v11c-6 5-10-4-15 1" />,
]
function BoardIcon({ name }: { name: 'close' | 'board' | 'check' | number }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    {typeof name === 'number' ? sceneIcons[name] : name === 'close' ? <path d="m6 6 12 12M6 18 18 6"/> : name === 'check' ? <path d="m5 12 4 4L19 6"/>
      : <path d="M3 10h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10Zm0-.5L2 5l18-3 1 4.5-18 3ZM6 5l3 3m3-4 3 3"/>}
  </svg>
}

export default function SeriesPlanner({ lang, idea, preset, character, actor, current, setup, coraAllowed = false, continuation = false, onSave }: Props) {
  const t = useUiCopy()
  // The editor can be in a different language from the outline or narration.
  const c = lang === 'en' ? Object.fromEntries(Object.entries(copy.en).map(([key, value]) =>
    [key, Array.isArray(value) ? value.map(label => t(label)) : t(value)])) as typeof copy.en : copy[lang]
  const dateLabel = { en: t('Planned date'), pt: 'Data planejada', es: 'Fecha prevista' }[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const scrollArea = useRef<HTMLDivElement>(null)
  const openedVersion = useRef('null')
  const [draft, setDraft] = useState<SeriesPlan | null>(null)
  const [chapter, setChapter] = useState<0 | 1>(0)
  const [library, setLibrary] = useState<SeriesPlan[]>([])
  const [message, setMessage] = useState('')
  const [localVersion, changedSource] = useState(0)
  const [error, setError] = useState('')
  // Reset only when opening or switching plans, never while the author types.
  useEffect(() => { if (scrollArea.current) scrollArea.current.scrollTop = 0 }, [localVersion, draft?.id])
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
    <dialog ref={dialog} aria-label={c.title} className="series-dialog" data-storyboard="">
      {draft && <div className="series-body">
        <header className="series-head">
          {hero && <img src={hero.portrait} alt="" />}
          <div className="series-intro">
            <div className="series-hero-label"><BoardIcon name="board"/>{hero?.name}</div>
            <h2>{c.project}</h2>
            <p>{c.note}</p>
          </div>
        </header>
        <button type="button" className="series-x" aria-label={c.close} title={c.close} onClick={() => dialog.current?.close()}><BoardIcon name="close"/></button>
        <div className="series-editor" ref={scrollArea}>
          <div className="series-meta">
            <label>{c.name}<input maxLength={80} value={draft.name} placeholder={c.untitled} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        {library.length > 0 && <label>{c.library}<select value={library.some(p => p.id === draft.id) ? draft.id : ''} onChange={e => {
          const selected = library.find(p => p.id === e.target.value)
          openedVersion.current = JSON.stringify(selected ?? null)
          changedSource(v=>v+1)
          setDraft(selected ?? {...startSeries(idea, character, preset, lang),setup}); setChapter(selected?.previousEnding ? 1 : 0); setError('')
        }}><option value="">{c.new}</option>{library.map(p => <option key={p.id} value={p.id}>{p.name || p.episodes[0][0] || c.untitled}</option>)}</select></label>}
          </div>
        {canStartCora && <button type="button" onClick={() => {changedSource(v=>v+1);setDraft({...startCoraSeries(lang),setup})}}>{coraCopy[0]}</button>}
        {draft.character === 'cora' && <small>{coraCopy[1]}</small>}
        <div className="series-tabs" role="group" aria-label={c.chapter}>{([0, 1] as const).map(i => <button type="button" key={i} aria-pressed={chapter === i} data-filled={draft.episodes[i].filter(s => s.trim()).length} onClick={() => setChapter(i)}>{c.chapter} {firstNumber + i}</button>)}</div>
        <div className="series-scenes" key={'chapter-'+chapter}>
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
        {draft.episodes[chapter].map((line, i) => <label key={i} className="series-scene" data-scene={i}>
          <span className="series-scene-label">
            <BoardIcon name={i}/>{c.labels[i]}
            <span className="series-fill" data-filled={Boolean(line.trim())} aria-hidden="true">{line.trim() && <BoardIcon name="check"/>}</span>
          </span>
          <textarea rows={2} dir="auto" maxLength={KIDS_IDEA_MAX_CHARS} value={line} placeholder={c.hints[i]} onChange={e => {
          const next = structuredClone(draft)
          next.episodes[chapter][i] = e.target.value
          setDraft(next)
        }} /></label>)}
        </div>
        <div className="series-info">
        {draft.setup && <small data-story-settings="">{draft.setup.duration} s · {draft.setup.language.toUpperCase()} · {t(draft.setup.captions ? 'Captions on' : 'Captions off')}</small>}
        <small data-limit={brief.length > KIDS_IDEA_MAX_CHARS}>{brief.length}/{KIDS_IDEA_MAX_CHARS} {c.count}{brief.length > KIDS_IDEA_MAX_CHARS && ' · ' + c.limit}</small>
        </div>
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
        </div>
        <div className="series-actions">
        {error && <p role="alert">{error}</p>}
        <button type="button" onClick={() => save(false)}>{c.save}</button>
        <button type="button" className="series-use" disabled={Boolean(draft.line && chapter === 0) || !draft.episodes[chapter].some(s => s.trim()) || brief.length > KIDS_IDEA_MAX_CHARS} onClick={() => save(true)}>{c.use}</button></div>
      </div>}
    </dialog>
  </div>
}
const styles = `
.series-tool{margin-top:14px}.series-tool .series-entry{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:46px;padding:10px 15px;color:var(--txt,inherit);background:var(--card);border:1px solid var(--line);border-radius:12px;font:inherit;font-weight:650;cursor:pointer}.series-tool small:empty{display:none}
.series-dialog[data-storyboard] {
  --surface: var(--card,#191c21);
  --ink: var(--txt,#f7f8fa);
  --sub: color-mix(in srgb,var(--ink) 68%,var(--surface));
  --edge: color-mix(in srgb,var(--ink) 15%,var(--surface));
  --field: color-mix(in srgb,var(--ink) 4%,var(--surface));
  --gold: #ffb352;
  --accent-ink: color-mix(in srgb,#f3a53f 62%,var(--ink));
  padding:0; margin:auto; width:min(912px,96vw); max-width:none; max-height:none;
  background:var(--surface); color:var(--ink); border:1px solid var(--edge);
  border-radius:24px; overflow:hidden; box-shadow:0 30px 100px #0007;
  font:500 14px/1.4 var(--font-sans,Manrope),sans-serif; text-align:start;
}
.series-dialog::backdrop { background:rgba(5,9,16,.78); backdrop-filter:blur(9px) }
.series-dialog .series-body {
  position:relative; display:grid; grid-template-columns:34% minmax(0,1fr);
  grid-template-rows:minmax(0,1fr) auto; height:min(734px,93dvh); isolation:isolate;
  letter-spacing:normal;
}
.series-dialog .series-body * { box-sizing:border-box; min-width:0 }
.series-dialog .series-head {
  position:relative; grid-row:1/-1; display:flex; align-items:flex-end;
  overflow:hidden; isolation:isolate; background:#172338; color:white;
}
.series-dialog .series-head img,.series-dialog .series-head:after { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:-2 }
.series-dialog .series-head:after { content:""; z-index:-1; background:linear-gradient(0deg,#0d1321 1%,#0b1325ec 16%,#0b13257d 33%,transparent 56%) }
.series-dialog .series-intro { padding:28px; width:100% }
.series-dialog .series-hero-label { display:flex; align-items:center; gap:8px; color:#ffca81; font:800 11px/1.4 var(--font-sans,Manrope),sans-serif; text-transform:uppercase; letter-spacing:.16em }
.series-dialog .series-head h2 { color:white; font:800 36px/1.08 var(--font-sans,Manrope),sans-serif; letter-spacing:-.045em; margin:10px 0 12px; text-wrap:balance; overflow-wrap:anywhere }
.series-dialog .series-head p { font-size:14px; line-height:1.5; margin:0; color:#e2e7f1; text-wrap:pretty }
.series-dialog .series-editor { padding:24px 28px 16px; min-height:0; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:var(--edge) transparent; scroll-padding-block:16px }
.series-dialog .series-body button { font:inherit; font-weight:700; line-height:1.35; cursor:pointer; border-radius:12px; min-height:44px; padding:10px 14px; border:1px solid var(--edge); background:var(--field); color:inherit; transition:background-color .18s, border-color .18s, color .18s, transform .18s }
.series-dialog .series-body .series-x { position:absolute; top:10px; left:10px; display:grid; width:44px; height:44px; place-items:center; z-index:1; padding:0; border-radius:50%; background:transparent; border:0; color:white }
.series-dialog .series-body .series-x svg { width:34px; height:34px; padding:6px; background:#0b101bb0; border:1px solid #ffffff33; backdrop-filter:blur(12px); border-radius:50% }
.series-dialog .series-body button:disabled { opacity:.5; cursor:default }
.series-dialog .series-body button:enabled:active { transform:scale(.985) }
.series-dialog .series-body :focus-visible,.series-entry:focus-visible { outline:2px solid #e49a3c; outline-offset:2px }
.series-dialog .series-meta { display:flex; flex-wrap:wrap; gap:12px; margin-bottom:16px }
.series-dialog .series-meta label { flex:1 1 150px; display:flex; flex-direction:column; justify-content:flex-end; gap:7px }
.series-dialog .series-body label { color:var(--sub); font:650 13px/1.35 var(--font-sans,Manrope),sans-serif; letter-spacing:0 }
.series-dialog .series-body :is(input,select,textarea) {
  width:100%; max-width:100%; color:var(--ink); background:var(--field); border:1px solid var(--edge);
  padding:10px 12px; border-radius:12px; font:550 16px/1.4 var(--font-sans,Manrope),sans-serif; letter-spacing:-.012em;
  transition:background-color .18s,border-color .18s,box-shadow .18s;
}
.series-dialog .series-body :is(select,input) { height:46px; text-overflow:ellipsis }
.series-dialog .series-body option { background:var(--surface); color:var(--ink) }
.series-dialog[data-storyboard] .series-body .series-editor .series-scenes textarea::placeholder,.series-dialog .series-body input::placeholder { color:var(--sub); opacity:1; font:inherit; font-weight:450 }
.series-dialog .series-tabs { display:flex; gap:4px; padding:4px; border-radius:15px; background:color-mix(in srgb,var(--surface) 76%,#000 24%); margin:0 0 14px }
.series-dialog .series-tabs button { display:flex; flex:1; justify-content:center; gap:12px; align-items:center; background:none; border-color:transparent; color:var(--sub) }
.series-dialog .series-tabs button[aria-pressed=true] { background:color-mix(in srgb,#d89239 14%,var(--surface)); color:var(--ink); border-color:color-mix(in srgb,#eda43e 48%,var(--surface)); box-shadow:0 1px 4px #0001 }
.series-dialog .series-tabs button:after { content:""; flex:none; width:5px; height:5px; border-radius:100%; background:var(--p1,var(--edge)); margin-inline-end:16px; box-shadow:8px 0 var(--p2,var(--edge)),16px 0 var(--p3,var(--edge)) }
.series-dialog .series-tabs button:not([data-filled="0"]) {--p1:var(--gold)}
.series-dialog .series-tabs :is([data-filled="2"],[data-filled="3"]) {--p2:var(--gold)}
.series-dialog .series-tabs [data-filled="3"] {--p3:var(--gold)}
.series-dialog .series-scenes { display:grid; gap:12px; grid-template-columns:minmax(0,1fr) }
.series-dialog .series-scenes .series-scene,.series-dialog .series-scenes .series-hook {
  display:grid; gap:7px; padding:14px 16px 12px; background:var(--field); border:1px solid var(--edge);
  border-radius:16px; cursor:text; transition:background-color .18s,border-color .18s,box-shadow .18s
}
.series-dialog .series-scenes :is(.series-scene,.series-hook):focus-within {
  border-color:var(--gold); box-shadow:0 0 0 3px #efaa4820; background:color-mix(in srgb,#f4a230 4%,var(--surface))
}
.series-dialog .series-scene-label { display:flex; align-items:center; gap:9px; font-weight:750; font-size:14px; color:var(--ink) }
.series-dialog .series-scene-label>svg { color:var(--accent-ink); flex:none }
.series-dialog .series-fill { flex:none; height:16px; width:16px; border:1.5px dashed var(--sub); border-radius:50%; margin-inline-start:auto; display:grid; place-items:center }
.series-dialog .series-fill[data-filled=true] { border:0; color:color-mix(in srgb,#30bc99 65%,var(--ink)); background:#32b78b20 }
.series-dialog .series-fill svg { width:14px; height:14px; stroke-width:2.6 }
.series-dialog[data-storyboard] .series-body .series-editor .series-scenes textarea {
  display:block; margin:0; min-height:2.85em; height:auto; max-height:10.5em; field-sizing:content; padding:0;
  color:var(--ink); background:none; outline:0; box-shadow:none; border:none; border-radius:0; resize:vertical;
  font:480 16px/1.45 var(--font-sans,Manrope),sans-serif; letter-spacing:-.006em; overflow:auto
}
.series-dialog .series-scenes .series-hook { border-inline-start:3px solid var(--gold) }
.series-dialog .series-forks { display:grid; gap:7px }
.series-dialog .series-forks button { text-align:start; font-size:13px; font-weight:500; color:var(--sub) }
.series-dialog .series-forks b { display:block; color:var(--ink); font-size:14px }
.series-dialog .series-date,.series-dialog .series-info { display:flex; align-items:center; justify-content:space-between; gap:6px 12px; flex-wrap:wrap }
.series-dialog .series-date input { width:auto }
.series-dialog .series-info { margin:12px 0; color:var(--sub); font-variant-numeric:tabular-nums }
.series-dialog .series-info small { font-size:12px }
.series-dialog .series-info [data-limit=true],.series-dialog .series-actions [role=alert] { color:color-mix(in srgb,#f45151 50%,var(--ink)) }
.series-dialog .series-actions { display:grid; grid-template-columns:1fr 1.06fr; align-items:stretch; padding:16px 28px 20px; gap:10px; background:var(--surface); border-top:1px solid var(--edge) }
.series-dialog .series-actions button { min-height:50px; font-weight:750 }
.series-dialog .series-actions [role=alert] { grid-column:1/-1; margin:0; line-height:1.35; font-size:13px }
.series-dialog .series-body .series-use { background:var(--gold); border-color:var(--gold); color:#241805 }
@media (hover:hover) {
  .series-dialog .series-body button:enabled:hover,.series-dialog .series-scenes label:hover { border-color:var(--accent-ink) }
  .series-dialog .series-body .series-use:enabled:hover { background:#ffc373 }
  .series-dialog .series-body .series-x:hover svg { background:#0b101be6 }
}
@media (max-width:760px) {
  .series-dialog[data-storyboard] { width:min(510px,100vw - 20px); border-radius:20px }
  .series-dialog .series-body { grid-template-columns:minmax(0,1fr); grid-template-rows:auto minmax(0,1fr) auto; height:min(828px,96dvh) }
  .series-dialog .series-head { grid-row:auto; min-height:120px; align-items:center }
  .series-dialog .series-head img { width:52%; left:auto; right:0; object-position:50% 44% }
  .series-dialog .series-head:after { background:linear-gradient(90deg,#101827 3%,#151e30 48%,#151e30ba 58%,transparent 78%) }
  .series-dialog .series-intro { width:65%; padding:16px 0 16px 17px }
  .series-dialog .series-head h2 { font-size:clamp(21px,6.2vw,28px); margin:6px 0 7px }
  .series-dialog .series-head p { font-size:12px; line-height:1.45; max-width:97%; color:#d6dfed }
  .series-dialog .series-body .series-x { top:1px; left:auto; right:0 }
  .series-dialog .series-body .series-x svg { width:29px; height:29px; padding:5px }
  .series-dialog .series-editor { padding:16px }
  .series-dialog .series-meta { gap:10px; margin-bottom:12px }
  .series-dialog .series-meta { display:grid; grid-template-columns:minmax(0,1fr) }
  .series-dialog .series-meta label { display:grid; align-items:center; grid-template-columns:32% minmax(0,1fr); font-size:12px; gap:10px }
  .series-dialog .series-editor div:has(> [data-story-export]) button { flex:1; font-size:13px }
  @supports (field-sizing:content) { .series-dialog[data-storyboard] .series-body .series-editor .series-scenes textarea { resize:none } }
  .series-dialog .series-meta :is(input,select) { padding-inline:10px }
  .series-dialog .series-tabs { margin-bottom:12px }
  .series-dialog .series-tabs button { font-size:14px; gap:9px; padding:8px 3px }
  .series-dialog .series-scenes { gap:10px }
  .series-dialog .series-scenes .series-scene,.series-dialog .series-scenes .series-hook { padding:12px 13px 10px; border-radius:14px; gap:6px }
  .series-dialog .series-actions { padding:12px 14px max(14px,env(safe-area-inset-bottom)); gap:8px }
  .series-dialog .series-actions button { padding:9px 6px; font-size:13px }
}
@media (max-width:365px) {
  .series-dialog .series-editor { padding:12px }
  .series-dialog .series-meta label { flex-basis:125px }
  .series-dialog .series-tabs button:after { display:none }
  .series-dialog .series-actions { padding-inline:10px }
}
@media (max-height:540px) and (max-width:760px) {
  .series-dialog .series-head { min-height:50px }
  .series-dialog .series-intro { width:85%; padding:8px 16px }
  .series-dialog .series-head h2 { font-size:18px; margin:0 }
  .series-dialog .series-hero-label { display:none }
  .series-dialog .series-head p { max-width:80%; font-size:11px }
}
@media (prefers-reduced-motion:no-preference) {
  .series-dialog[open] .series-scenes { animation:series-fadein .2s ease-out }
  @keyframes series-fadein { from { opacity:.5; transform:translateY(4px) } }
}
@media (prefers-reduced-motion:reduce) { .series-dialog .series-body * { transition:none } }
`
