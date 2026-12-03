'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { UiLabel } from '@/components/InterfaceLanguage'
import { trackClosedEvent } from '@/lib/analytics'
import { HOME_PLANS_HREF, planAction } from '@/lib/growth/purchasePath0312'

export default function HomePlansButton({ country }: { country: string }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!root.current || !('IntersectionObserver' in window)) return
    let inView = false
    let recorded = false
    function record() {
      if (recorded || !inView || document.visibilityState !== 'visible') return
      recorded = true
      void trackClosedEvent('home_plans_button_shown', { country, variant: 'home_plans' }, '/')
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5
      record()
    }, { threshold: 0.5 })
    observer.observe(root.current)
    document.addEventListener('visibilitychange', record)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', record) }
  }, [country])
  return <div ref={root} className="hfc-ideia-chips">
    <Link className="btn hfc-action" href={HOME_PLANS_HREF} prefetch={false} data-home-plans title="View plans"
      onClick={() => void trackClosedEvent('home_plans_button_clicked', { country, variant: 'home_plans' }, '/')}>
      <UiLabel>{planAction('Starter')}</UiLabel> →
    </Link>
  </div>
}
