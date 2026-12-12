'use client'

import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { episodeCheckoutHref, verifyEpisodeReturn } from '@/lib/growth/episodeCheckout1212'
import { EPISODE_REVIEW_1212, episodeReviewPlansHref } from '@/lib/growth/episodeReview1212'
import { attemptParam } from '@/lib/growth/episodeAttempt1212'

type Return = Awaited<ReturnType<typeof verifyEpisodeReturn>>

export function useEpisodeReturn(success: boolean, ready = true) {
  const actor = useAccountActor()
  const [result, setResult] = useState<{ actor: typeof actor; verified: Return; search: string } | null>(null)
  useEffect(() => {
    if (!EPISODE_REVIEW_1212 || !ready) return
    const search = window.location.search
    const params = new URLSearchParams(search)
    if (!params.has(attemptParam)) return
    let active = true
    const controller = new AbortController()
    function done(verified: Return) {
      if (active) setResult({ actor, verified, search })
    }
    const timer = window.setTimeout(() => { controller.abort(); done(null) }, 9000)
    if (actor) {
      void verifyEpisodeReturn(actor, params, success, controller.signal)
        .then(done, () => done(null)).finally(() => window.clearTimeout(timer))
    } else if (actor === null) done(null)
    return () => { active = false; controller.abort(); window.clearTimeout(timer) }
  }, [actor, success, ready])

  const current = result && result.actor === actor && result.search === window.location.search ? result : null
  const target = current?.verified
  function retry(href: string) {
    if (!target) return href
    const query = episodeReviewPlansHref(target.parent).split('?')[1]
    return episodeCheckoutHref(href, actor, new URLSearchParams(query), target.id)
  }
  return { href: target?.href, plansHref: target && episodeReviewPlansHref(target.parent), resolved: !!current, retry }
}
