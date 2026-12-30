'use client'

import { useEffect, useState } from 'react'
import { observarTelasAntigas } from '@/lib/alarmeTelasAntigas2912'
import { contarContencao3012 } from '@/lib/quebra2912'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { trackClosedEvent, observeVisitDocument } from '@/lib/analytics'
import { visitPage } from '@/lib/visitPage'

export default function VisitPageSignal() {
  const pathname = usePathname()
  // Shared layout elements can stay mounted across two distinct pages.
  useEffect(observarTelasAntigas, [pathname])
  useEffect(contarContencao3012, [])
  const [actor, setActor] = useState<string | null>(null)
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((_event, session) => setActor(session?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    const page = visitPage(pathname)
    if (!actor || !page) return
    observeVisitDocument(true, actor)
    let observed = false
    const visible = () => {
      if (document.visibilityState === 'visible') {
        observed = true
        void trackClosedEvent('visit_page_seen', {}, page)
      } else if (observed) {
        observed = false
        void trackClosedEvent('visit_tab_hidden', {}, page)
      }
    }
    // Record presence only after a real interaction, at most once a minute.
    // A video left playing or a parked tab must not fabricate activity.
    let last = Date.now()
    const active = () => {
      if (!observed || Date.now() - last < 60_000) return
      last = Date.now()
      void trackClosedEvent('visit_active_heartbeat', {}, page)
    }
    visible()
    document.addEventListener('visibilitychange', visible)
    document.addEventListener('pointerdown', active, { passive: true })
    document.addEventListener('keydown', active)
    return () => {
      observeVisitDocument(false)
      document.removeEventListener('visibilitychange', visible)
      document.removeEventListener('pointerdown', active)
      document.removeEventListener('keydown', active)
    }
  }, [actor, pathname])
  return null
}
