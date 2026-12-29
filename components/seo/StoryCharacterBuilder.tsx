'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { trackEvent } from '@/lib/analytics'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { arrivalFilmHref } from './ArrivalIdeaForm'
import styles from './StoryCharacterBuilder.module.css'

// Frames at 2, 16 and 23 seconds in the house film listed in lib/home/vitrineKineo.ts.
const shots = [
  { second: 2, alt: 'Kenji opens the wooden doors of his pottery workshop.' },
  { second: 16, alt: 'Kenji offers wet clay to his granddaughter Aiko.' },
  { second: 23, alt: 'Kenji and Aiko laugh beside the window at sunset.' },
]
const sample = {
  name: 'Kenji',
  appearance: 'an older potter with white hair',
  outfit: 'a cream robe and a brown apron',
  beginning: 'opens the workshop doors at dawn in Kyoto.',
  turn: 'hands a lump of wet clay to his granddaughter.',
  ending: 'laughs with her when their first cup collapses.',
}
const traits = [['name', 'Character name'], ['appearance', 'Appearance'], ['outfit', 'Outfit or signature prop']] as const
const actions = [['beginning', 'The beginning'], ['turn', 'What changes?'], ['ending', 'How does it end?']] as const
const backKey = 'kineo:story-builder:back'

// Preserve the six editable parts on Back. Keep only one return ticket in this tab,
// bound to this history entry. The URL and browser history never contain the text.
function rememberParts(href: string, fields: typeof sample) {
  try {
    const id = new URL(href, window.location.origin).searchParams.get('draft')
    history.replaceState({ ...history.state, storyBuilderId: id }, '')
    sessionStorage.setItem(backKey, JSON.stringify({ id, at: Date.now(), fields }))
  } catch { /* Optional. The Film draft is already saved. */ }
}

function returningParts(): typeof sample | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(backKey) || 'null')
    if (!saved) return null
    const age = Date.now() - saved.at
    if (!(age >= 0 && age < 2 * 3600_000)) { sessionStorage.removeItem(backKey); return null }
    if (!saved.id || history.state?.storyBuilderId !== saved.id) return null
    if (![...traits, ...actions].every(([key]) => typeof saved.fields?.[key] === 'string')) return null
    return saved.fields
  } catch { return null }
}

export function buildStory(fields: typeof sample) {
  if (Object.values(fields).some(value => !value.trim())) return null
  const name = fields.name.trim()
  const character = `${name} (${fields.appearance.trim()}, ${fields.outfit.trim()})`
  const beats = actions.map(([key]) => {
    const action = fields[key].trim()
    return /[.!?…。！？]$/.test(action) ? action : action + '.'
  })
  // Each standalone prompt carries the full description. Film takes one continuous idea.
  return {
    prompts: beats.map(action => `${character} ${action}`),
    idea: beats.map((action, i) => `${i === 0 ? character : name} ${action}`).join(' '),
  }
}

type Props = { campaign: string; answer: { q: string; a: string } }
export default function StoryCharacterBuilder({ campaign, answer }: Props) {
  const form = useRef<HTMLFormElement>(null)
  const viewed = useRef(false)
  const lastBuilt = useRef('')
  const [ready, setReady] = useState(false)
  const [fields, setFields] = useState(sample)
  const [status, setStatus] = useState('')
  const [preview, setPreview] = useState(false)
  const [playing, setPlaying] = useState(false)
  const story = buildStory(fields)
  const limit = analyzePromptMaxChars('ai')
  const over = story ? story.idea.length - limit : 0
  const metadata = { source: campaign, placement: 'story_builder', variant: 'story_builder' }

  useEffect(() => {
    const restored = returningParts()
    if (restored) {
      setFields(restored)
      lastBuilt.current = buildStory(restored)?.idea ?? ''
      viewed.current = true
    }
    setReady(true)
    if (!form.current || viewed.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      if (viewed.current || !entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.1)) return
      viewed.current = true
      observer.disconnect()
      void trackEvent('story_builder_viewed', { source: campaign, placement: 'story_builder', variant: 'story_builder' })
    }, { threshold: 0.1 })
    observer.observe(form.current)
    return () => observer.disconnect()
  }, [campaign])

  function edit(key: keyof typeof sample, value: string) {
    setFields(previous => ({ ...previous, [key]: value }))
    setStatus('')
  }

  function recordBuild() {
    if (!story || over > 0 || lastBuilt.current === story.idea) return
    lastBuilt.current = story.idea
    void trackEvent('story_prompts_built', metadata)
  }

  function openFilm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready || !story || over > 0) return
    try {
      const href = arrivalFilmHref(story.idea, campaign, false)
      rememberParts(href, fields)
      recordBuild()
      void trackEvent('organic_cta_clicked', { ...metadata, destination: '/create/film' })
      window.location.assign(href)
    } catch {
      setStatus('Your story is still here. Enable browser storage to open Film or copy the prompts below.')
    }
  }

  async function copy() {
    if (!story || over > 0) return
    recordBuild()
    try {
      await navigator.clipboard.writeText(story.prompts.join('\n\n'))
      void trackEvent('story_prompts_copied', metadata)
      setStatus('Three prompts copied.')
    } catch {
      setStatus('Select the prompts below to copy them manually.')
    }
  }

  return (
    <section id="story-builder" className={styles.builder} aria-labelledby="story-question">
      <h2 id="story-question">{answer.q}</h2>
      <p className={styles.answer}>{answer.a}</p>
      <figure>
        <div className={styles.strip}>
          {shots.map(({ second, alt }) => (
            <div key={second}>
              <img src={`/home-zero/vitrine/oleiro-${second}.webp`} width={540} height={525} loading="lazy" decoding="async" alt={alt} />
              <span>0:{String(second).padStart(2, '0')}</span>
            </div>
          ))}
        </div>
        <figcaption>
          <span><strong>The potter of Kyoto</strong> · Three shots from one Kineo film</span>
          <button type="button" disabled={!ready} aria-expanded={playing} onClick={() => setPlaying(!playing)}>
            {playing ? 'Close film' : '▶ Watch the full film'}
          </button>
        </figcaption>
        {playing && <video src="/home-zero/vitrine/oleiro-inteiro.mp4" controls playsInline autoPlay width={720} height={1186} aria-label="The potter of Kyoto, with captions" />}
      </figure>
      <form ref={form} onSubmit={openFilm}>
        <h3>Tell your own three-scene story</h3>
        <p>These practice prompts are adapted from the film. Edit the character once to change all three scenes.</p>
        <div className={styles.grid}>
          {traits.map(([key, label]) => (
            <label key={key}>{label}
              <input required disabled={!ready} value={fields[key]} onChange={event => edit(key, event.target.value)} />
            </label>
          ))}
        </div>
        <p>Start each action with a verb. Kineo adds the name for you.</p>
        <div className={styles.grid}>
          {actions.map(([key, label], i) => (
            <label key={key}><span><b>0{i+1}</b> {label}</span>
              <textarea rows={2} required disabled={!ready} value={fields[key]} onChange={event => edit(key, event.target.value)} />
            </label>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="submit" disabled={!ready || !story || over > 0}>Open my story in Film →</button>
          <small>Opening the editor costs no credits.<br />Review the cost before generating.</small>
        </div>
        <div role="status">{!story ? 'Fill in the character and all three actions.' : over > 0 ? `Shorten your story by ${over} characters to open Film.` : status}</div>
        {story && over <= 0 && <>
          <button type="button" disabled={!ready} aria-expanded={preview} onClick={() => { if (!preview) recordBuild(); setPreview(!preview) }}>
            {preview ? 'Hide prompts' : 'View scene prompts'}
          </button>
          {preview && <>
            <button type="button" className={styles.copy} onClick={copy}>Copy prompts</button>
            <ol>{story.prompts.map((prompt, i) => <li key={i}>{prompt}</li>)}</ol>
          </>}
        </>}
        <noscript>Enable JavaScript to edit the example and open it in Film.</noscript>
      </form>
    </section>
  )
}
