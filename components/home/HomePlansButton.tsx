'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { UiLabel, useUiCopy } from '@/components/InterfaceLanguage'
import { trackClosedEvent } from '@/lib/analytics'
import { HOME_PLANS_HREF } from '@/lib/growth/purchasePath0312'

export default function HomePlansButton({ mobile = false }: { mobile?: boolean }) {
  const root = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) return
    const nav = root.current.closest("nav")
    if (!nav) return
    const seen = nav.dataset
    let inView = false
    function record() {
      if (seen.plansSeen || !inView || document.visibilityState !== 'visible') return
      seen.plansSeen = "1"
      void trackClosedEvent('home_plans_button_shown', { variant: 'home_plans' }, '/')
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5
      record()
    }, { threshold: 0.5 })
    observer.observe(root.current)
    document.addEventListener('visibilitychange', record)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', record) }
  }, [])
  const t = useUiCopy()
  return <Link ref={root} className={mobile ? "home-plans-mobile" : undefined} data-nav-item={mobile ? undefined : "pricing"} href={HOME_PLANS_HREF} prefetch={false} data-home-plans title={t('View plans')}
      onClick={() => void trackClosedEvent('home_plans_button_clicked', { variant: 'home_plans' }, '/')}>
      <UiLabel>Pricing</UiLabel>
  </Link>
}
