'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { LiveData } from '@/app/api/admin/live/route'
import { startVisiblePolling } from '@/lib/admin/visiblePolling'

const LiveNowContext = createContext<{ data: LiveData | null; err: boolean }>({ data: null, err: false })
export const useLiveNow = () => useContext(LiveNowContext)

export default function LiveNowProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LiveData | null>(null)
  const [err, setErr] = useState(false)

  useEffect(() => {
    let cancelled = false
    const stopPolling = startVisiblePolling(async () => {
      try {
        const response = await fetch('/api/admin/live', { cache: 'no-store' })
        if (!response.ok) throw Error('Live data unavailable')
        const snapshot: LiveData = await response.json()
        if (!cancelled) {
          setData(snapshot)
          setErr(false)
        }
      } catch {
        if (!cancelled) setErr(true)
      }
    }, 60_000)
    return () => { cancelled = true; stopPolling() }
  }, [])

  return <LiveNowContext.Provider value={{ data, err }}>{children}</LiveNowContext.Provider>
}
