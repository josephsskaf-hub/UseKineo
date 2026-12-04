'use client'

import { useEffect, useRef } from 'react'
import { trackEvent } from '@/lib/analytics'
import { parseConsentCookie } from '@/lib/consent'
import { DOWNLOAD_UPSELL_CLEAN_VERSION, type DownloadUpsellSurface } from '@/lib/growth/downloadUpsell'
import { DELIVERY_OFFER_VIEWED, type DeliveryOfferCard, type DeliveryOfferTrigger } from '@/lib/growth/deliveryOfferEvents'

const saved = new Set<string>()
const pending = new Set<string>()

function measurementAllowed(): boolean {
  const gpc = (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
  return !gpc && parseConsentCookie(document.cookie) !== 'denied'
}

export async function saveDeliveryOfferView(name: typeof DELIVERY_OFFER_VIEWED | 'download_upsell_viewed' | 'post_download_offer_viewed', videoId: string, metadata: Record<string, unknown>) {
  const id = videoId.toLowerCase()
  const key = `kineo_delivery_offer_seen:${name}:${id}`
  const save = async () => {
    if (!measurementAllowed() || saved.has(key) || pending.has(key)) return
    try {
      if (localStorage.getItem(key)) return
    } catch { /* the server still deduplicates */ }
    pending.add(key)
    try {
      if (!(await trackEvent(name, { ...metadata, video_id: id }))) return
      saved.add(key)
      try { localStorage.setItem(key, '1') } catch { /* the server still deduplicates */ }
    } finally {
      pending.delete(key)
    }
  }
  const locks = navigator.locks
  if (locks) await locks.request(key, save)
  else await save()
}

export function trackCleanOfferAfterDownload(videoId: string | null, surface: DownloadUpsellSurface, extra?: Record<string, unknown>) {
  if (!videoId) return
  void saveDeliveryOfferView('download_upsell_viewed', videoId, {
    ...extra, version: DOWNLOAD_UPSELL_CLEAN_VERSION, clean: true, surface, trigger: 'download_click',
  }).catch(() => { /* a later download can retry */ })
}

export function useDeliveryOfferImpression(videoId: string | null, trigger: DeliveryOfferTrigger | 'apos_download' | null, card: DeliveryOfferCard, surface: DownloadUpsellSurface) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = root.current
    if (!element || !videoId || !trigger || typeof IntersectionObserver === 'undefined') return
    let attempted = false
    const observer = new IntersectionObserver(entries => {
      if (attempted || document.visibilityState !== 'visible' ||
          !entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5)) return
      attempted = true
      observer.disconnect()
      const afterDownload = trigger === 'apos_download'
      void saveDeliveryOfferView(afterDownload ? 'post_download_offer_viewed' : DELIVERY_OFFER_VIEWED, videoId,
        afterDownload ? { source: 'apos_download', trigger, card, surface } : { trigger, card, surface }).catch(() => { /* a later mount can retry */ })
    }, { threshold: 0.5 })
    const onVisibility = () => {
      if (attempted || document.visibilityState !== 'visible') return
      observer.unobserve(element)
      observer.observe(element)
    }
    observer.observe(element)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [videoId, trigger, card, surface])
  return root
}
