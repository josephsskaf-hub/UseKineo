'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { stageHomeFilmIdea } from '@/lib/create/homeFilmIdea'

export default function HomeFilmLink({ enableHandoff, href, ...props }: Omit<ComponentProps<typeof Link>, 'href' | 'onClick'> & { href: string; enableHandoff: boolean }) {
  const actor = useAccountActor()
  return <Link {...props} href={href} onClick={event => {
    if (!enableHandoff || actor !== null || event.defaultPrevented || event.button !== 0
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const field = document.querySelector<HTMLTextAreaElement>('[data-acquisition-source="chatgpt"] textarea#home-short-topic')
    if (!field?.value.trim()) return
    try {
      const next = stageHomeFilmIdea(href, field.value, sessionStorage)
      if (next) {
        event.preventDefault()
        window.location.assign(next)
      }
    } catch { /* The original link remains usable when storage is unavailable. */ }
  }} />
}
