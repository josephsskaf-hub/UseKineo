'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAccountActor } from '@/components/AccountActorContext'
import { useUiCopy } from '@/components/InterfaceLanguage'
import { navigationCount, playableLibraryCount, readLibraryResource } from '@/lib/ui/libraryMedia'

export default function LibraryTab({ current = false }: { current?: boolean }) {
  const owner = useAccountActor()
  const t = useUiCopy()
  const [snapshot, setSnapshot] = useState<{ owner: string; count: number | null; rendering: boolean }>()
  useEffect(() => {
    if (!owner) return
    let live = true
    let revision = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const id = owner
    async function read(resource: Parameters<typeof readLibraryResource>[1]) {
      try {
        const response = await readLibraryResource(id, resource)
        if (response.status === 404 && resource === 'clips') return { clips: [] }
        if (response.status === 404 && resource === 'clipCount') return { owner: id, readyCount: 0 }
        return response.ok ? await response.json() : null
      } catch { return null }
    }
    async function refresh() {
      if (!live || document.visibilityState === 'hidden') return
      clearTimeout(timer)
      const version = ++revision
      const [videos, clips, active] = await Promise.all([read(current ? 'videos' : 'videoCount'), read(current ? 'clips' : 'clipCount'), read('active')])
      if (!live || version !== revision) return
      const rendering = active?.state === 'rendering'
      setSnapshot({ owner: id, count: current ? playableLibraryCount(videos, clips) : navigationCount(id, videos, clips), rendering })
      if (rendering) {
        async function checkRender() {
          if (!live || version !== revision || document.visibilityState === 'hidden') return
          const next = await read('active')
          if (!live || version !== revision) return
          if (next?.state === 'rendering') timer = setTimeout(checkRender, 20_000)
          else void refresh()
        }
        timer = setTimeout(checkRender, 20_000)
      }
    }
    void refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => { live = false; clearTimeout(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [owner, current])

  const status = owner && snapshot?.owner === owner ? snapshot : undefined
  return <Link href="/library" className="ct-tab ct-library-tab" data-create-nav="videos" aria-current={current ? 'page' : undefined}>
    <span>{t('Library')}</span>
    {status?.rendering && <svg width="14" height="14" viewBox="0 0 24 24" role="img" aria-label={t('Film in progress')} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></svg>}
    {status?.count != null && status.count > 0 && <span className="ct-library-count">{status.count}</span>}
  </Link>
}
