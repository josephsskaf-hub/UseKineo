'use client'

import { useEffect, useRef, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { trackEvent } from '@/lib/analytics'
import { downloadedFilmSharePath, type FilmLinkGroup } from '@/lib/growth/filmLinkAfterDownload'

const labels = {
  en: ['Copy public film link', 'Link copied', 'Couldn’t copy. Try again.'],
  pt: ['Copiar link público do filme', 'Link copiado', 'Não foi possível copiar. Tente de novo.'],
  es: ['Copiar el enlace público', 'Enlace copiado', 'No se pudo copiar. Inténtalo de nuevo.'],
}

async function readGroup(videoId: string, signal: AbortSignal): Promise<FilmLinkGroup | null> {
  const response = await fetch(`/api/video/showcase?linkAfterDownload=1&videoId=${encodeURIComponent(videoId)}`, { cache: 'no-store', signal })
  if (!response.ok) return null
  const body = await response.json()
  return body.videoId === videoId && (body.group === 'invite' || body.group === 'control') ? body.group : null
}

export default function FilmLinkAfterDownload({ videoId, referralCode }: { videoId: string; referralCode: string | null }) {
  const language = useInterfaceLanguage()
  const copy = labels[language === 'pt' || language === 'es' ? language : 'en']
  const [group, setGroup] = useState<FilmLinkGroup | null>(null)
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const lifetime = useRef<AbortController | null>(null)
  const copying = useRef(false)
  useEffect(() => {
    const controller = new AbortController()
    lifetime.current = controller
    void readGroup(videoId, controller.signal).then(result => {
      if (controller.signal.aborted) return
      setGroup(result)
      if (result) void trackEvent('post_download_link_eligible', { video_id: videoId, variant: result })
    }).catch(() => {})
    return () => controller.abort()
  }, [videoId])

  async function copyLink() {
    const signal = lifetime.current?.signal
    if (!signal || signal.aborted || copying.current || group !== 'invite') return
    copying.current = true
    try {
      // An author can withdraw publication in another tab before clicking.
      if (await readGroup(videoId, signal) !== 'invite' || signal.aborted) {
        if (!signal.aborted) setGroup(null)
        return
      }
      const path = downloadedFilmSharePath(videoId, referralCode)
      if (!path) return
      await navigator.clipboard.writeText(new URL(path, window.location.origin).href)
      if (signal.aborted) return
      setStatus('copied')
      void trackEvent('post_download_link_copied', { video_id: videoId, variant: 'invite' })
    } catch { if (!signal.aborted) setStatus('error') }
    finally { copying.current = false }
  }

  return group === 'invite' ? <div className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
    <button type="button" className="rounded-lg px-3 py-2 font-semibold underline" onClick={copyLink}>{copy[0]}</button>
    <span role="status">{status === 'copied' ? copy[1] : status === 'error' ? copy[2] : ''}</span>
  </div> : null
}
