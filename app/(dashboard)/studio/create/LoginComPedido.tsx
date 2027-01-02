'use client'

import { useEffect, useState } from 'react'
import { filmEntry, saveGuestFilmDraft, validEditorFilmDraft, type GuestFilmDraft } from '@/lib/create/publicEditor'
import { motorDaCaixa } from '@/lib/growth/studioSimples'
import { chegadaNaTelaNova } from '@/lib/create/chegadaNaTelaNova2412'
import { useFluxoCopy } from '@/components/fluxoA/useFluxoCopy'

// Old external links can arrive with a story before the visitor has an account.
// Move it to a tab-scoped signup reference before authentication.
export default function LoginComPedido({ path, query }: { path: string; query: string }) {
  const [failed, setFailed] = useState(false)
  const t = useFluxoCopy()
  const q = Object.fromEntries(new URLSearchParams(query))
  const text = q.prompt || q.topic || q.ideia
  useEffect(() => {
    try {
      const input = Object.fromEntries(new URLSearchParams(query))
      const entry = filmEntry({ ...input, ideia: text }, true, false)
      const draft: GuestFilmDraft = {
        text, engine: motorDaCaixa(input.engine), duration: entry.duration ?? 60,
        aspect: entry.aspect, language: input.language_chosen === '1' && !input.language ? 'en' : entry.language, look: entry.look, verbatim: entry.verbatim, ...(entry.look_changed === true && { look_changed: true }),
        camera: input.camera, origem: chegadaNaTelaNova(input).origem ?? undefined,
        ...(input.language_chosen === '1' ? { linguaEscolhida: true } : {}),
        ...(input.hd === '1080' ? { hd1080: true } : {}), dialogue: null,
      }
      if (input.voice_mode === 'characters') {
        const { duration, language, aspect, engine, look } = draft
        draft.dialogue = { duration, language, aspect, engine, look, ...(draft.look_changed && { look_changed: true }) }
        if (!entry.duration) draft.duration = 15
      }
      if (!validEditorFilmDraft(draft)) { setFailed(true); return }
      const ref = saveGuestFilmDraft(draft, sessionStorage)
      window.location.replace(path + '?redirect=' + encodeURIComponent('/create/film?' + ref))
    } catch { setFailed(true) }
  }, [query, text, path])
  return failed ? <main>
    <p>{t('Your browser could not save this draft. Allow session storage and try again.')}</p>
    <textarea readOnly value={text} />
    <a href={path + '?redirect=%2Fcreate%2Ffilm'}>{t('Sign in')}</a>
  </main> : null
}
