'use client'

import { publicCreateCtaHref } from '@/lib/create/entry'
import Link from 'next/link'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorSignupAttribution, trackEvent } from '@/lib/analytics'
import { kidsCartoonTemplateHref, KIDS_CARTOON_DEFAULT_DURATION, KIDS_IDEA_MAX_CHARS } from '@/lib/kidsCartoon/kidsCartoon'
import { readCartoonReturn, saveCartoonReturn } from '@/lib/kidsCartoon/cartoonReturnDraft'
import { PAGINAS_KIDS_CAMPAIGN } from '@/lib/seo/paginasKidsCartoon2010'

export default function KidsCtaLink({ campaign, placement, className, children }: { campaign: string; placement: string; className?: string; children: ReactNode }) {
  const actor = useAccountActor()
  const [issue, setIssue] = useState('')
  const href = publicCreateCtaHref(kidsCartoonTemplateHref(!!actor, campaign), 'cartoon')

  function open(event: MouseEvent<HTMLAnchorElement>) {
    const destination = href.split('?')[0]
    const record = () => { void trackEvent('organic_cta_clicked', { source: campaign, placement, destination }) }
    // Both links use the live field, including browser-restored edits on Back.
    if (campaign !== PAGINAS_KIDS_CAMPAIGN.en || destination !== '/create/cartoon' ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return record()
    const field = document.getElementById('kids-cartoon-landing-idea')
    if (!(field instanceof HTMLTextAreaElement) || !field.value.trim()) return record()
    event.preventDefault()
    const idea = field.value
    if (actor === undefined) { setIssue('Checking your session. Try again in a moment.'); return }
    if (idea.length > KIDS_IDEA_MAX_CHARS) {
      setIssue('Cartoon accepts up to ' + KIDS_IDEA_MAX_CHARS + ' characters. Your full idea is still in the box above.')
      return
    }
    try {
      const ref = crypto.randomUUID()
      const draft = saveCartoonReturn(ref, actor, {
        character: 'lumi', idea, ideaId: null, language: 'en', duration: KIDS_CARTOON_DEFAULT_DURATION,
        captions: true, stage: 'idle', script: '', caption: '',
      })
      if (!draft || readCartoonReturn(ref, actor)?.idea !== idea) throw new Error('Draft unavailable')
      const params = editorSignupAttribution()
      for (const [key, value] of new URL(href, window.location.origin).searchParams) {
        if (!params.has(key)) params.set(key, value)
      }
      params.set('intent_campaign', campaign)
      params.set('draft', ref)
      params.delete('volta')
      params.set('resume', '1')
      setIssue('')
      record()
      window.location.assign(destination + '?' + params)
    } catch {
      setIssue('Your idea is still here. Allow browser storage to continue with it.')
    }
  }

  return <>
    <Link href={href} className={className} data-kids-cta={campaign} onClick={open}>
      {children}
    </Link>
    {issue && <span role="alert">{issue}</span>}
  </>
}
