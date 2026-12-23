'use client'

import { useEffect, useRef, useState } from 'react'
import { useInterfaceLanguage } from '@/components/InterfaceLanguage'
import { trackClosedEvent } from '@/lib/analytics'
import './firstFilmSample.css'

const copy = {
  en: ['Can Tico escape the sun?', 'Watch sample', 'No credits used', 'Compare plans', 'Open Film editor', 'Close', 'Could not play this sample. You can still compare plans.'],
  es: ['¿Podrá Tico escapar del sol?', 'Ver ejemplo', 'Sin gastar créditos', 'Comparar planes', 'Abrir editor Film', 'Cerrar', 'No se pudo reproducir el ejemplo. Puedes comparar los planes.'],
  de: ['Entkommt Tico der Sonne?', 'Beispiel ansehen', 'Keine Credits nötig', 'Tarife vergleichen', 'Film-Editor öffnen', 'Schließen', 'Das Beispiel ist nicht verfügbar. Du kannst die Tarife vergleichen.'],
  fr: ['Tico échappera-t-il au soleil ?', 'Voir un exemple', 'Aucun crédit utilisé', 'Comparer les offres', 'Ouvrir l’éditeur Film', 'Fermer', 'Exemple indisponible. Vous pouvez comparer les offres.'],
  it: ['Tico sfuggirà al sole?', 'Guarda l’esempio', 'Nessun credito usato', 'Confronta i piani', 'Apri l’editor Film', 'Chiudi', 'Esempio non disponibile. Puoi confrontare i piani.'],
  ru: ['Сможет ли Тико спастись от солнца?', 'Смотреть пример', 'Кредиты не тратятся', 'Сравнить планы', 'Открыть редактор Film', 'Закрыть', 'Не удалось показать пример. Планы всё равно можно сравнить.'],
  he: ['האם טיקו יצליח לברוח מהשמש?', 'צפייה בדוגמה', 'בלי לנצל קרדיטים', 'השוואת תוכניות', 'פתיחת עורך Film', 'סגירה', 'לא ניתן להציג את הדוגמה. עדיין אפשר להשוות תוכניות.'],
  nl: ['Kan Tico aan de zon ontsnappen?', 'Voorbeeld bekijken', 'Kost geen credits', 'Plannen vergelijken', 'Film-editor openen', 'Sluiten', 'Dit voorbeeld kon niet worden afgespeeld. Je kunt nog steeds plannen vergelijken.'],
  pl: ['Czy Tico ucieknie przed słońcem?', 'Zobacz przykład', 'Bez zużycia kredytów', 'Porównaj plany', 'Otwórz edytor Film', 'Zamknij', 'Nie udało się odtworzyć przykładu. Nadal możesz porównać plany.'],
  pt: ['Será que Tico escapa do sol?', 'Ver exemplo', 'Sem gastar créditos', 'Comparar planos', 'Abrir editor Film', 'Fechar', 'Exemplo indisponível. Você ainda pode comparar os planos.'],
}
const poster = '/posters/galeria/boneco-de-neve.webp'
const clip = '/previews/galeria/tico-originals.mp4'
const version = 'tico_2112'

export default function FirstFilmSample({ creationHref, onCreate, onPlans }: {
  creationHref: string | null
  onCreate: () => void
  onPlans: () => void
}) {
  const language = useInterfaceLanguage('avisos')
  const [title, watch, cost, plans, editor, close, error] = copy[language as keyof typeof copy] ?? copy.en
  const panel = useRef<HTMLElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const emitted = useRef(new Set<string>())
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)

  function report(stage: 'seen' | 'opened' | 'playing' | 'ended' | 'error') {
    if (emitted.current.has(stage)) return
    emitted.current.add(stage)
    void trackClosedEvent('pricing_catalog_sample', { version, stage }, '/pricing')
  }

  useEffect(() => {
    if (!panel.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting && e.intersectionRatio >= 0.5)) return
      report('seen')
      observer.disconnect()
    }, { threshold: 0.5 })
    observer.observe(panel.current)
    return () => observer.disconnect()
  }, [])

  function show() {
    setFailed(false)
    try {
      if (!dialog.current?.showModal) throw new Error()
      dialog.current.showModal()
      setOpen(true)
      report('opened')
    } catch {
      setFailed(true)
      report('error')
    }
  }

  return (
    <section className="kfs" ref={panel} aria-labelledby="pricing-proof-first-title">
      <button className="kfs-watch" type="button" ref={button} onClick={show} aria-haspopup="dialog">
        <span className="kfs-image"><img src={poster} width="108" height="116" alt="" /><span aria-hidden="true">▶</span></span>
        <span className="kfs-words">
          <span className="kfs-label">Kineo Originals · Cartoon</span>
          <strong id="pricing-proof-first-title">{title}</strong>
          <span className="kfs-play">{watch} · 15 s <span>{cost}</span></span>
        </span>
      </button>
      <div className="kfs-links">
        <a href="#plans" onClick={onPlans}>{plans} <span aria-hidden="true">↓</span></a>
        {creationHref && <a href={creationHref} onClick={onCreate}>{editor}</a>}
      </div>
      {failed && <p role="status">{error}</p>}
      <dialog ref={dialog} aria-label={title} onClose={() => { setOpen(false); button.current?.focus({ preventScroll: true }) }}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        <div className="kfs-bar"><strong>Tico · 15 s</strong><button type="button" onClick={() => dialog.current?.close()}>{close} ×</button></div>
        {open && <video controls playsInline autoPlay src={clip} poster={poster} aria-label={title}
          onPlaying={() => report('playing')} onEnded={() => report('ended')}
          onError={() => { report('error'); setFailed(true); dialog.current?.close() }} />}
      </dialog>
    </section>
  )
}
