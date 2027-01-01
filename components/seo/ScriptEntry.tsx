'use client'

import { useEffect, useRef, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { trackClosedEvent, editorSignupAttribution } from '@/lib/analytics'
import { analyzePromptMaxChars } from '@/lib/analyzeLimits'
import { TRIAL_FREE_FILM_SECONDS as short } from '@/lib/freeTierOffer'
import { useCustoDoFilme, useRegraDaConta } from '@/lib/credits/regraNaTela2701'
import { filmeGratisNaCaixa } from '@/lib/growth/filmeGratisNaCaixa'
import { comContaDoTexto, useCampoDaAba, type ContaDoTexto } from '@/lib/create/useTextoPublico'
import { campoDaAba, guardarCampoDaAba, ideiaDaAba } from '@/lib/create/ideiaDaAba2512'
import { restoreFilm, saveGuestFilmDraft } from '@/lib/create/publicEditor'
import type { scriptTiming } from '@/lib/create/scriptTiming'

export const SCRIPT_LABEL = 'Paste a script (ChatGPT, Claude or your own)'

export function ScriptToggle({ active, toggle }: { active: boolean; toggle: () => void }) {
  return <button type="button" className="cena-roteiro" style={{
    minHeight: 44, padding: 0, border: 0, background: 'none', color: 'inherit', opacity: 1, cursor: 'pointer',
    fontFamily: 'inherit', fontSize: 16, fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 6,
    textDecorationColor: 'currentColor', justifySelf: 'center',
  }} onClick={event => {
    toggle()
    event.currentTarget.form?.querySelector('textarea')?.focus({ preventScroll: true })
  }}>{active ? 'Use an idea' : 'Use my script'}</button>
}

type Timing = ReturnType<typeof scriptTiming>
type Choice = 'fit' | 'verbatim'
type Account = { actor: string | null; free: boolean; plan: boolean; balance: number }

function useScriptAccount(active: boolean, cost: number, country?: boolean) {
  const actor = useAccountActor()
  const [account, setAccount] = useState<Account>()
  useEffect(() => {
    if (!active || actor === undefined) return
    let current = true
    const read = (path: string) => fetch(path, { cache: 'no-store', credentials: 'same-origin' })
      .then(response => response.ok ? response.json() : null).catch(() => null)
    const eligible = country ?? read('/api/geo').then(geo => geo?.first_film_country_eligible === true)
    void Promise.all([eligible, actor ? read('/api/credits') : null]).then(([allowed, data]) => {
      if (!current) return
      setAccount({
        actor, free: allowed && (actor === null || (filmeGratisNaCaixa(data) && data.credits >= cost)),
        plan: data?.isStarter === true || data?.isCreator === true || data?.isStudio === true,
        balance: Number.isFinite(data?.credits) ? data.credits : 0,
      })
    })
    return () => { current = false }
  }, [active, actor, cost, country])
  return active && account?.actor === actor ? account : undefined
}

export function filmEntrySettings(campaign: string): Record<string, string> {
  if (campaign === 'intent_widescreen-videos') return { aspect: '16:9' }
  if (campaign === 'intent_urdu') return { language: 'ur' }
  return {}
}

export function useScriptEntry(text: string, active: boolean, campaign: string, setError: (message: string) => void,
  resume?: (text: string) => void, country?: boolean) {
  const actor = useAccountActor()
  const rule = useRegraDaConta()
  const cost = useCustoDoFilme()('cinematic_ai', true, short)
  const account = useScriptAccount(active, cost, country)
  const key = campaign + ':script-choice'
  const [choice, choose] = useCampoDaAba<Choice | ''>(key, '')
  const [preview, setPreview] = useState<{ text: string; timing: Timing }>()
  const latest = useRef<string | null>(text)
  useEffect(() => {
    latest.current = active ? text : null
    return () => { latest.current = null }
  }, [active, text])

  // After sign-in, restore only a matching draft already owned by this account.
  useEffect(() => {
    if (!resume || !actor || active || campoDaAba(actor, key, '') !== undefined) return
    const id = campoDaAba<string>(null, key + ':return', '')
    const saved = id && restoreFilm(id, false, null)
    const mine = ideiaDaAba(actor)
    if (!saved || !mine?.retomada || mine.texto !== saved.text) return
    choose(saved.verbatim ? 'verbatim' : 'fit')
    resume(mine.texto)
  }, [actor, campaign])

  const empty = !text.trim()
  const tooLarge = text.length > analyzePromptMaxChars('ai')
  useEffect(() => {
    if (!active || tooLarge) return
    if (empty) {
      if (choice) choose('')
      return
    }
    let current = true
    void import('@/lib/create/scriptTiming').then(({ scriptTiming }) => {
      if (current) setPreview({ text, timing: scriptTiming(text, rule) })
    }).catch(() => {
      if (current) setError('Check the running time in Film.')
    })
    return () => { current = false }
  }, [active, text, rule, empty, tooLarge])

  function selection(timing: Timing): Choice {
    if (!timing) return 'verbatim'
    if (choice) return choice
    if (text.length > analyzePromptMaxChars('verbatim')) return 'fit'
    return account?.plan || (account && !account.free && account.balance >= timing.credits) ? 'verbatim' : 'fit'
  }
  const timing = active && preview?.text === text ? preview.timing : null
  const selected = selection(timing)
  const max = analyzePromptMaxChars(tooLarge || selected === 'fit' ? 'ai' : 'verbatim')
  const blocked = active && (empty || (text.length > max && (tooLarge || preview?.text === text)))
  const free = !!account?.free
  const options = active && (timing || blocked) && <div style={{ fontSize: 14, lineHeight: 1.4, marginTop: 8 }}>
    {timing && <div className="script-timing" role="radiogroup" aria-label="Script length">
      <div role="status">Estimated narration · {timing.estimate} s</div>
      <label style={option}>
        <input type="radio" name="script-choice" value="fit" checked={selected === 'fit'} onChange={() => choose('fit')} />
        <span>{free ? 'Fit it to my free ' + short + ' s film' : 'Fit it to ' + short + ' s · ' + cost + ' credits'}
          <span style={{ display: 'block', fontWeight: 400 }}>Kineo shortens it and keeps your story.</span>
        </span>
      </label>
      <label style={option}>
        <input type="radio" name="script-choice" value="verbatim" checked={selected === 'verbatim'} onChange={() => choose('verbatim')} />
        {timing.split ? 'Film every word in parts' : 'Film every word · ' + timing.seconds + ' s · ' + timing.credits + ' credits'}
      </label>
    </div>}
    {blocked && <span role="status">{empty ? 'Paste your script first.' : 'Your text is intact. This mode accepts up to ' + max + ' characters.'}</span>}
  </div>

  function open(target: Element | undefined, owner: ContaDoTexto, cartoon: boolean, onOpen: () => void) {
    if (blocked) return
    function send(measured: Timing) {
      if (latest.current !== text) return
      const mode = selection(measured)
      const verbatim = mode === 'verbatim'
      if (text.length > analyzePromptMaxChars(verbatim ? 'verbatim' : 'ai')) {
        setError('This script exceeds the editor limit.')
        return
      }
      const duration = verbatim && measured ? measured.seconds : short
      const look = cartoon ? 'animated3d' : 'photoreal'
      const entry = filmEntrySettings(campaign)
      const settings = new URLSearchParams({ intent_campaign: campaign, duration: String(duration), script_mode: verbatim ? 'verbatim' : 'ai', look, ...entry })
      comContaDoTexto(target, owner, text, settings, actor => {
        try {
          const draft = saveGuestFilmDraft({
            text, duration, look, aspect: '9:16', language: 'auto', ...entry, engine: 'seedance', dialogue: null, verbatim,
          }, sessionStorage, false, actor)
          if (measured) choose(mode)
          if (actor === null) guardarCampoDaAba(null, key + ':return', draft.get('draft'))
          const query = editorSignupAttribution()
          for (const [key, value] of settings) query.set(key, value)
          for (const [key, value] of draft) query.set(key, value)
          void trackClosedEvent('script_entry_clicked', {
            source: campaign, choice: mode, length_band: !measured ? 'short' : measured.split ? 'very_long' : 'long',
          }, window.location.pathname)
          onOpen()
          window.location.assign('/create/film?' + query)
        } catch {
          setError('Your script is still here. Allow browser storage to open Film.')
        }
      })
    }
    if (preview?.text === text) send(timing)
    else void import('@/lib/create/scriptTiming').then(({ scriptTiming }) => scriptTiming(text, rule)).catch(() => null).then(send)
  }
  return { options, open, blocked, free, fit: selected === 'fit' }
}

export type ScriptControls = Pick<ReturnType<typeof useScriptEntry>, 'options' | 'blocked' | 'free' | 'fit'>

const option = { display: 'flex', alignItems: 'center', gap: 8, minHeight: 44, cursor: 'pointer', fontSize: 14, fontWeight: 700 } as const
