'use client'

import { useEffect, useState } from 'react'
import { selectCheckoutResumeFilm, type CheckoutResumeFilmProof } from '@/lib/growth/checkoutResumeFilm'

export function useCheckoutResumeFilm(sourceVideoId: string | undefined): CheckoutResumeFilmProof | null {
  const [proof, setProof] = useState<{ id: string; film: CheckoutResumeFilmProof } | null>(null)

  useEffect(() => {
    if (!sourceVideoId) {
      setProof(null)
      return
    }
    const controller = new AbortController()
    void fetch('/api/videos', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null
        const body = await response.json() as { videos?: unknown }
        return selectCheckoutResumeFilm(body.videos, sourceVideoId)
      })
      .then((selected) => {
        if (!controller.signal.aborted) setProof(selected ? { id: sourceVideoId, film: selected } : null)
      })
      .catch(() => {
        if (!controller.signal.aborted) setProof(null)
      })
    return () => controller.abort()
  }, [sourceVideoId])

  // React can render the next order before the previous effect is cleaned up.
  return proof && proof.id === sourceVideoId ? proof.film : null
}
