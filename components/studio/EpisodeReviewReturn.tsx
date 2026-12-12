'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { EPISODE_REVIEW_1212, episodeReviewBackFromPlans } from '@/lib/growth/episodeReview1212'

export default function EpisodeReviewReturn() {
  const actor = useAccountActor()
  const [receipt, setReceipt] = useState<{ owner: string; href: string } | null>(null)

  useEffect(() => {
    if (!EPISODE_REVIEW_1212 || !actor) return
    const href = episodeReviewBackFromPlans(actor, new URLSearchParams(window.location.search))
    setReceipt(href ? { owner: actor, href } : null)
  }, [actor])

  return receipt && receipt.owner === actor ? (
    <a className="inline-flex min-h-11 items-center px-3 text-sm font-semibold underline" href={receipt.href}>Back to your episode</a>
  ) : null
}
