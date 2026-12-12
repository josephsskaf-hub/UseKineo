'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { editorCheckoutHref } from '@/lib/create/editorCheckoutReturn1112'
import { EPISODE_REVIEW_1212, EPISODE_REVIEW_PARAM, readEpisodeReview } from '@/lib/growth/episodeReview1212'

export default function EpisodeReviewReturn() {
  const actor = useAccountActor()
  const [receipt, setReceipt] = useState<{ owner: string; href: string } | null>(null)

  useEffect(() => {
    if (!EPISODE_REVIEW_1212 || !actor) return
    const href = editorCheckoutHref()
    const parent = href ? new URL(href, window.location.origin).searchParams.get(EPISODE_REVIEW_PARAM) : null
    if (href && parent && readEpisodeReview(actor, parent)) setReceipt({ owner: actor, href })
  }, [actor])

  return receipt && receipt.owner === actor ? (
    <a className="inline-flex min-h-11 items-center px-3 text-sm font-semibold underline" href={receipt.href}>Back to your episode</a>
  ) : null
}
