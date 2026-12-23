'use client'

import { useEffect, useRef, useState } from 'react'
import { homeFilmReturnHref, type HomeFilmReturn } from '@/lib/home/watchReturn1312'
import { trackClosedEvent } from '@/lib/analytics'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import './home-film-return.css'

const READY_COPY: Readonly<Record<string, readonly [title: string, watch: string, dismiss: string]>> = {
  en: ['Your film is ready', 'Watch now', 'Dismiss'],
  pt: ['Seu filme está pronto', 'Assistir', 'Dispensar'],
  es: ['Tu película está lista', 'Ver ahora', 'Cerrar'],
  de: ['Dein Film ist fertig', 'Jetzt ansehen', 'Schließen'],
  fr: ['Votre film est prêt', 'Regarder', 'Fermer'],
  it: ['Il tuo film è pronto', 'Guarda ora', 'Chiudi'],
  ru: ['Ваш фильм готов', 'Смотреть', 'Закрыть'],
  he: ['הסרט שלכם מוכן', 'לצפייה', 'סגירה'],
  nl: ['Je film is klaar', 'Nu bekijken', 'Sluiten'],
  pl: ['Twój film jest gotowy', 'Obejrzyj teraz', 'Zamknij'],
}

export default function HomeFilmReturnLink({ film, actor }: { film: HomeFilmReturn; actor: string }) {
  const language = useInterfaceLanguage('avisos')
  const [visible, setVisible] = useState(false)
  const link = useRef<HTMLAnchorElement>(null)
  const shown = useRef(false)
  const key = 'kineo:home-ready:' + actor
  const href = homeFilmReturnHref(film.id)

  useEffect(() => {
    function check() {
      let hidden = false
      try { hidden = localStorage.getItem(key) === film.id } catch { /* session only */ }
      setVisible(!hidden && Date.now() < film.expires)
    }
    check()
    const timer = setTimeout(() => setVisible(false), Math.max(0, film.expires - Date.now()))
    window.addEventListener('pageshow', check)
    window.addEventListener('storage', check)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('storage', check)
    }
  }, [film.id, film.expires, key])

  useEffect(() => {
    if (!visible || !link.current || shown.current || typeof IntersectionObserver === 'undefined') return
    let inView = false
    function record() {
      if (shown.current || !inView || document.hidden) return
      shown.current = true
      void trackClosedEvent('home_ready_seen', { video_id: film.id }, '/')
    }
    const observer = new IntersectionObserver(([item]) => {
      inView = item.isIntersecting && item.intersectionRatio >= .5
      record()
    }, { threshold: .5 })
    observer.observe(link.current)
    document.addEventListener('visibilitychange', record)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', record) }
  }, [visible, film.id])

  if (!visible || !href || !actor) return null
  const [title, watch, dismiss] = READY_COPY[language] ?? READY_COPY.en
  return <div className="kineo-ready-return">
    <a href={href} ref={link} onClick={() => {
      void trackClosedEvent('home_ready_clicked', { video_id: film.id }, '/')
    }}><span>{title}</span><strong>▶ {watch}</strong></a>
    <button type="button" aria-label={dismiss} onClick={() => {
      setVisible(false)
      try { localStorage.setItem(key, film.id) } catch { /* session only */ }
    }}>×</button>
  </div>
}
