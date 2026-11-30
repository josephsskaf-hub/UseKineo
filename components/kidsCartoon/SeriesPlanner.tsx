'use client'

import { useEffect, useRef, useState } from 'react'
import { kidsCharacter, KIDS_IDEA_MAX_CHARS, type KidsCharacterId, type KidsIdeaId } from '@/lib/kidsCartoon/kidsCartoon'
import { episodeIdea, savedSeries, startCoraSeries, startSeries, storedSeries, storeSeries, type SeriesPlan } from '@/lib/kidsCartoon/seriesPlan'
import { trackEvent } from '@/lib/analytics'

const copy = {
  en: { title: 'Plan your series', name: 'Series title', untitled: 'Untitled series', chapter: 'Chapter', labels: ['Opening', 'Turning point', 'Ending'], hints: ['Where does the adventure begin?', 'What changes for your character?', 'How does this chapter end?'], from: 'From chapter 1', save: 'Save both chapters', use: 'Use this chapter', close: 'Cancel', note: 'Planning is free. Nothing renders or charges here.', saved: 'Series saved in this browser.', guest: 'Series saved in this tab.', library: 'Open a saved series', limit: 'Shorten the outline to fit the editor.', err: 'Could not save here. Your edits are still open.', count: 'characters', project: 'Your storyboard', new: 'Start from this idea', resume: 'Continue planning' },
  pt: { title: 'Planejar minha série', name: 'Nome da série', untitled: 'Série sem título', chapter: 'Capítulo', labels: ['Começo', 'Virada', 'Desfecho'], hints: ['Onde começa a aventura?', 'O que muda para o personagem?', 'Como termina este capítulo?'], from: 'Vem do capítulo 1', save: 'Salvar os dois capítulos', use: 'Usar este capítulo', close: 'Cancelar', note: 'Planejar é grátis. Aqui não há render nem cobrança.', saved: 'Série salva neste navegador.', guest: 'Série salva nesta aba.', library: 'Abrir série salva', limit: 'Encurte o plano para caber no editor.', err: 'Não foi possível salvar. Suas edições continuam abertas.', count: 'caracteres', project: 'Seu roteiro em cenas', new: 'Começar com esta ideia', resume: 'Continuar planejamento' },
  es: { title: 'Planear mi serie', name: 'Nombre de la serie', untitled: 'Serie sin título', chapter: 'Capítulo', labels: ['Inicio', 'Giro', 'Desenlace'], hints: ['¿Dónde empieza la aventura?', '¿Qué cambia para el personaje?', '¿Cómo termina este capítulo?'], from: 'Del capítulo 1', save: 'Guardar ambos capítulos', use: 'Usar este capítulo', close: 'Cancelar', note: 'Planear es gratis. Aquí no se genera ni se cobra.', saved: 'Serie guardada en este navegador.', guest: 'Serie guardada en esta pestaña.', library: 'Abrir serie guardada', limit: 'Acorta el plan para que quepa en el editor.', err: 'No se pudo guardar. Tus cambios siguen abiertos.', count: 'caracteres', project: 'Tu guion en escenas', new: 'Empezar con esta idea', resume: 'Continuar planeando' }
}
type Props = { lang: keyof typeof copy; idea: string; preset: KidsIdeaId | null; character: KidsCharacterId; actor: string | null;
  coraAllowed?: boolean; current: SeriesPlan | null; continuation?: boolean; onSave: (p: SeriesPlan, idea?: string) => void }

export default function SeriesPlanner({ lang, idea, preset, character, actor, current, coraAllowed = false, continuation = false, onSave }: Props) {
  const c = copy[lang]
  const dateLabel = { en: 'Planned date', pt: 'Data planejada', es: 'Fecha prevista' }[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const openedVersion = useRef('null')
  const [draft, setDraft] = useState<SeriesPlan | null>(null)
  const [chapter, setChapter] = useState<0 | 1>(0)
  const [library, setLibrary] = useState<SeriesPlan[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  function open() {
    let saved: SeriesPlan[] = []
    try { saved = savedSeries(actor, coraAllowed) } catch { /* Editing remains available. */ }
    setLibrary(saved)
    const latest = current && saved.find(p => p.id === current.id)
    openedVersion.current = JSON.stringify(latest ?? null)
    const initial = latest ?? current ?? startSeries(idea, character, preset, lang)
    setDraft(continuation && initial.previousEnding === undefined && current?.previousEnding !== undefined
      ? { ...initial, previousEnding: current.previousEnding }
      : initial)
    setChapter(continuation ? 1 : 0); setError(''); setMessage('')
    if (!dialog.current?.open) dialog.current?.showModal()
    void trackEvent('kids_cartoon_series_opened', { surface: 'create_cartoon' })
  }
  useEffect(() => {
    if (continuation && !dialog.current?.open) open()
    // Opening from the delivery uses the input that produced this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continuation])

  const continueLabel = { en: 'Continue with chapter 2', pt: 'Continuar no capítulo 2', es: 'Continuar con el capítulo 2' }[lang]
  const canStartCora = coraAllowed && draft && openedVersion.current === 'null' &&
    !draft.name.trim() && !draft.episodes.some(episode => episode.some(scene => scene.trim()))
  const coraCopy = {
    en: ['Start with Cora', 'Illustration', 'Replace the idea in the editor with this Cora chapter?'],
    pt: ['Começar com Cora', 'Ilustração', 'Substituir a ideia do editor por este capítulo da Cora?'],
    es: ['Empezar con Cora', 'Ilustración', '¿Sustituir la idea del editor por este capítulo de Cora?'],
  }[lang]
  const brief = draft ? episodeIdea(draft, chapter) : ''
  const hero = kidsCharacter(draft?.character, coraAllowed)
  function save(use: boolean) {
    if (!draft) return
    if (use && draft.character === 'cora' && idea.trim() && idea !== brief && !window.confirm(coraCopy[2])) return
    try {
      if (JSON.stringify(storedSeries(draft.id, actor, coraAllowed)) !== openedVersion.current) {
        setError({ en: 'A newer version was saved. Reopen the series to use it.', pt: 'Há uma versão mais recente. Reabra a série para usá-la.', es: 'Hay una versión más reciente. Vuelve a abrir la serie.' }[lang])
        return
      }
      storeSeries(draft, actor)
    } catch { setError(c.err); return }
    onSave(draft, use ? brief : undefined)
    dialog.current?.close()
    setMessage(actor ? c.saved : c.guest)
  }
  return <div className="series-tool">
    <style>{styles}</style>
    <button type="button" className="series-entry" onClick={open}><span>{continuation ? continueLabel : current?.name || c.title}</span><span aria-hidden="true">↗</span></button>
    <small role="status">{message}</small>
    <dialog ref={dialog} aria-label={c.title} className="series-dialog">
      {draft && <div className="series-body">
        <div className="series-head">{hero && <img src={hero.portrait} alt="" />}<div><small>{hero?.name}</small><h2>{c.project}</h2></div></div>
        <p>{c.note}</p>
        {canStartCora && <button type="button" onClick={() => setDraft(startCoraSeries(lang))}>{coraCopy[0]}</button>}
        {draft.character === 'cora' && <small>{coraCopy[1]}</small>}
        {library.length > 0 && <label>{c.library}<select value={library.some(p => p.id === draft.id) ? draft.id : ''} onChange={e => {
          const selected = library.find(p => p.id === e.target.value)
          openedVersion.current = JSON.stringify(selected ?? null)
          setDraft(selected ?? startSeries(idea, character, preset, lang)); setChapter(0); setError('')
        }}><option value="">{c.new}</option>{library.map(p => <option key={p.id} value={p.id}>{p.name || p.episodes[0][0] || c.untitled}</option>)}</select></label>}
        <label>{c.name}<input maxLength={80} value={draft.name} placeholder={c.untitled} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
        <div className="series-tabs">{([0, 1] as const).map(i => <button type="button" key={i} aria-pressed={chapter === i} onClick={() => setChapter(i)}>{c.chapter} {i + 1}</button>)}</div>
        {chapter === 1 && <label className="series-hook">{c.from}
          <textarea rows={2} maxLength={KIDS_IDEA_MAX_CHARS} value={draft.previousEnding ?? draft.episodes[0][2]} onChange={e => setDraft({ ...draft, previousEnding: e.target.value })} />
        </label>}
        {chapter === 1 && <label className="series-date">{dateLabel}<input type="date" value={draft.dates?.[1] ?? ''} onChange={e => setDraft({ ...draft, dates: ['', e.target.value] })} /></label>}
        {draft.episodes[chapter].map((line, i) => <label key={i}>{c.labels[i]}<textarea rows={2} maxLength={KIDS_IDEA_MAX_CHARS} value={line} placeholder={c.hints[i]} onChange={e => {
          const next = structuredClone(draft)
          next.episodes[chapter][i] = e.target.value
          setDraft(next)
        }} /></label>)}
        <small>{brief.length}/{KIDS_IDEA_MAX_CHARS} {c.count}{brief.length > KIDS_IDEA_MAX_CHARS && ' · ' + c.limit}</small>
        {error && <p role="alert">{error}</p>}
        <div className="series-actions"><button type="button" onClick={() => dialog.current?.close()}>{c.close}</button><button type="button" onClick={() => save(false)}>{c.save}</button>
        <button type="button" className="series-use" disabled={!draft.episodes[chapter].some(s => s.trim()) || brief.length > KIDS_IDEA_MAX_CHARS} onClick={() => save(true)}>{c.use}</button></div>
      </div>}
    </dialog>
  </div>
}
const styles = `
.series-tool{margin-top:14px}.series-tool .series-entry{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:46px;padding:10px 15px;color:var(--txt,inherit);background:var(--card);border:1px solid var(--line);border-radius:12px;font:inherit;font-weight:650;cursor:pointer}.series-tool small:empty{display:none}
.series-dialog{color:var(--txt,CanvasText);background:var(--card,Canvas);border:1px solid var(--line);border-radius:20px;width:min(490px,calc(100% - 24px));max-height:90dvh;margin:auto;padding:0;overflow:auto;box-shadow:0 18px 70px #0005}.series-dialog::backdrop{background:#07101cc9}.series-body{display:grid;gap:12px;padding:20px}.series-head{display:flex;align-items:center;gap:12px}.series-head img{width:52px;height:52px;object-fit:cover;border-radius:14px}.series-head h2,.series-body p{margin:0}.series-body label{display:grid;gap:4px;font-size:14px;font-weight:600}.series-body textarea,.series-body input,.series-body select{box-sizing:border-box;min-width:0;width:100%;border-radius:10px;background:var(--bg,Canvas);color:inherit;border:1px solid var(--line);padding:8px 10px;font:inherit}.series-body textarea{min-height:52px;resize:vertical}.series-tabs,.series-actions{display:flex;gap:6px;flex-wrap:wrap}.series-body button{min-height:44px;cursor:pointer;border:1px solid var(--line);background:var(--card,Canvas);color:inherit;border-radius:10px;padding:6px 12px;font:inherit}.series-tabs button{flex:1}.series-tabs [aria-pressed=true],.series-body .series-use{background:#163868;color:#fff}.series-body button:disabled{opacity:.55;cursor:default}.series-hook{border-inline-start:3px solid #5797e8;padding-inline-start:10px}.series-body :focus-visible,.series-entry:focus-visible{outline:3px solid #598edf;outline-offset:2px}
.series-dialog .series-head{border-radius:12px;padding:12px;background:linear-gradient(115deg,#132d50,#183751 67%,#22545a);color:#fff}.series-dialog .series-head h2{color:inherit}.series-dialog .series-head small{color:#c6dbf2}
.series-dialog .series-date{display:flex;align-items:center;justify-content:space-between;gap:12px}.series-dialog .series-date input{width:auto}.series-dialog .series-body textarea{height:56px;min-height:48px;line-height:1.35}.series-dialog .series-actions{position:sticky;bottom:0;padding:8px 0;background:var(--card,Canvas);border-top:1px solid var(--line)}.series-dialog .series-actions button{font-size:13px;flex:1 1 auto}.series-dialog .series-entry:focus-visible{outline-offset:2px}
@media(max-width:520px){.series-dialog{max-height:94dvh}.series-dialog .series-body{padding:14px;gap:8px}.series-dialog .series-body label{font-size:13px}.series-dialog .series-body p{font-size:13px}.series-dialog .series-body textarea{height:48px}.series-dialog .series-head img{width:42px;height:42px}}
`

