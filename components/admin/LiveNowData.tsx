'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { CeoData } from '@/app/api/admin/ceo/compute'
import type { LiveData } from '@/app/api/admin/live/route'
import { startVisiblePolling } from '@/lib/admin/visiblePolling'

const REFRESH_MS = 60_000
interface Pulse {at:number;online:number;businessAt:number;checkoutAt:number}
interface LiveContext {
  data: LiveData | null
  err: boolean
  pulse?: Pulse
  pulseFailed?: boolean
  summary?: CeoData | null
  summaryError?: boolean
  setSummaryError?: (value:boolean) => void
  setSummary?: (value: CeoData | null) => void
}
const LiveNowContext = createContext<LiveContext>({ data: null, err: false })
export const useLiveNow = () => useContext(LiveNowContext)

export default function LiveNowProvider({ children, watch = true }: { children: ReactNode; watch?: boolean }) {
  const [data, setData] = useState<LiveData | null>(null)
  const [err, setErr] = useState(false)
  const [summary,setSummary] = useState<CeoData|null>()
  const [summaryError,setSummaryError] = useState(false)
  const [pulse,setPulse] = useState<Pulse>()
  const [pulseFailed,setPulseFailed] = useState(false)
  const [denied,setDenied] = useState(false)

  useEffect(()=>{
    if (!watch) return
    let stopped=false, running=false, resumed=false
    let last: Pulse | undefined
    let timer: number | undefined, request: AbortController | undefined
    const visible=()=>document.visibilityState==='visible'
    async function check() {
      if (stopped || running || !visible()) return
      resumed=false
      running=true
      const controller=new AbortController()
      request=controller
      const deadline=window.setTimeout(()=>controller.abort(),8_000)
      try {
        const res=await fetch('/api/admin/pulso',{cache:'no-store',signal:controller.signal})
        if(stopped) return
        if(res.status===401 || res.status===403) {
          setDenied(true); setSummary(null); setPulse(undefined); setData(null)
          stopped=true
          return
        }
        if(!res.ok) throw Error('Presença indisponível')
        const next:Pulse=await res.json()
        if (stopped || !visible()) return
        if(![next.at,next.online,next.businessAt,next.checkoutAt].every(n=>Number.isSafeInteger(n)&&n>=0))
          throw Error('Leitura inválida')
        setPulse(next)
        setPulseFailed(false)
        // The first sample establishes the baseline. A new checkout only affects growth.
        if(last) {
          const business=next.businessAt>last.businessAt
          if(business) window.dispatchEvent(new Event('kineo:business'))
          if(business || next.checkoutAt>last.checkoutAt) window.dispatchEvent(new Event('kineo:growth'))
        }
        last=next
      } catch {
        if (!stopped && visible()) setPulseFailed(true)
      } finally {
        window.clearTimeout(deadline)
        running=false
        if(!stopped && visible()) timer=window.setTimeout(check,resumed ? 0 : 5_000)
      }
    }
    function resume() {
      window.clearTimeout(timer)
      if(visible()) {
        resumed=running
        void check()
      }
      else {
        setPulse(undefined)
        request?.abort()
      }
    }
    document.addEventListener('visibilitychange',resume)
    void check()
    return ()=>{
      stopped=true
      window.clearTimeout(timer)
      request?.abort()
      document.removeEventListener('visibilitychange',resume)
    }
  },[watch])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch('/api/admin/live', { cache: 'no-store' })
        if (!cancelled && (response.status===401 || response.status===403)) {
          setDenied(true); setData(null); setSummary(null)
        }
        if (!response.ok) throw Error('Live data unavailable')
        const snapshot: LiveData = await response.json()
        if (!cancelled) {
          setData(snapshot)
          setErr(false)
        }
      } catch {
        if (!cancelled) setErr(true)
      }
    }
    const stopPolling = startVisiblePolling(load, REFRESH_MS)
    return () => { cancelled = true; stopPolling() }
  }, [])

  if (denied || summary===null) return <p role="alert">Acesso encerrado. Entre novamente para ver o painel.</p>
  const current = pulseFailed ? undefined : pulse
  return <LiveNowContext.Provider value={{ data, err, summary, setSummary, summaryError, setSummaryError, pulse:current, pulseFailed }}>{children}</LiveNowContext.Provider>
}
