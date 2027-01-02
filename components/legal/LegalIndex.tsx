'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

export default function LegalIndex({ items }: { items: { id: string; label: ReactNode }[] }) {
  const [current, setCurrent] = useState(items[0]?.id)
  const nav = useRef<HTMLElement>(null)
  const menu = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const article = nav.current?.parentElement?.nextElementSibling
    if (!article) return
    const page = article.closest('main')
    const sections = Array.from(article.querySelectorAll<HTMLElement>(':scope > section[id]'))
    let offsets: number[] = []
    let frame = 0
    const mark = () => {
      frame = 0
      const box = article.getBoundingClientRect()
      const y = -box.top
      const index = offsets.findIndex(top => top > y)
      let section = sections[index < 0 ? sections.length - 1 : Math.max(0, index - 1)]
      // Short final sections can reach the end of the page before they reach the top.
      if (box.bottom <= window.innerHeight && page && page.getBoundingClientRect().bottom <= window.innerHeight + 1) {
        const target = sections.findIndex(el => '#' + el.id === location.hash)
        if (target >= 0 && offsets[target] >= y - 4) section = sections[target]
        else section = sections[sections.length - 1]
      }
      if (section) setCurrent(section.id)
    }
    const measure = () => {
      const start = article.getBoundingClientRect().top
      offsets = sections.map(el => el.getBoundingClientRect().top - start - parseFloat(getComputedStyle(el).scrollMarginTop) - 2)
      mark()
    }
    const scroll = (event: Event) => {
      if (!frame && (event.target === document || event.target === document.body)) frame = requestAnimationFrame(mark)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(article)
    measure()
    window.addEventListener('scroll', scroll, { capture: true, passive: true })
    window.addEventListener('resize', measure)
    window.addEventListener('hashchange', mark)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', measure)
      window.removeEventListener('hashchange', mark)
    }
  }, [])

  useEffect(() => {
    const list = nav.current?.querySelector<HTMLElement>('.legal-desktop')
    const active = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !active) return
    const top = active.offsetTop
    if (top < list.scrollTop) list.scrollTop = top
    else if (top + active.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + active.offsetHeight - list.clientHeight
  }, [current])

  const links = <ol>{items.map(({ id, label }) => (
    <li key={id}>
      <a href={'#' + id} aria-current={current === id ? 'location' : undefined}
        onClick={() => { if (menu.current) menu.current.open = false }}>
        {label}
      </a>
    </li>
  ))}</ol>
  return (
    <nav ref={nav} aria-label="On this page">
      <div className="legal-desktop"><strong>On this page</strong>{links}</div>
      <details ref={menu} onKeyDown={event => {
        if (event.key === 'Escape') {
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }
      }}>
        <summary>On this page</summary>
        {links}
      </details>
    </nav>
  )
}
