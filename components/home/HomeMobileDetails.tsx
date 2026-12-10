'use client'

import { useEffect, useRef, type ReactNode } from 'react'

export default function HomeMobileDetails({ label, children }: { label: ReactNode; children: ReactNode }) {
  const details = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const disclosure = details.current
    const mobile = window.matchMedia?.('(max-width: 759px)')
    if (!disclosure || !mobile) return

    const containsTarget = () => {
      const target = document.getElementById(window.location.hash.slice(1))
      return target !== null && disclosure.contains(target)
    }
    const syncLayout = () => { disclosure.open = !mobile.matches || containsTarget() }
    const revealTarget = () => { if (containsTarget()) disclosure.open = true }
    syncLayout()
    mobile.addEventListener?.('change', syncLayout)
    window.addEventListener('hashchange', revealTarget)
    return () => {
      mobile.removeEventListener?.('change', syncLayout)
      window.removeEventListener('hashchange', revealTarget)
    }
  }, [])

  return <details className="home-mobile-disclosure" open ref={details}>
    <summary>{label}</summary>
    {children}
  </details>
}
