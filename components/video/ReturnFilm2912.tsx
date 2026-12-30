'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useAccountActor } from '@/components/AccountActorContext'
import { useMensagem } from '@/components/Maestro2912'
import { useAvisoDaEntrada } from '../useAvisoDaEntrada'
import { pedidoLocal } from '@/lib/ui/cargaLocal'

const carregar = pedidoLocal(() => import('./ReturnFilmVisit2912'))
const pages = new Set(['/create/film', '/create/cartoon', '/studio/create', '/pricing', '/library', '/account'])

/** One read per signed-in visit, even across client navigation and Strict Mode remounts.
 * Storage can only suppress a server result. It never supplies the candidate or media. */
export default function ReturnFilm() {
  const actor = useAccountActor()
  const path = usePathname() ?? ''
  const lastEdit = useRef(0)
  useEffect(() => {
    function typed(event: Event) {
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input,textarea'))) {
        lastEdit.current = Date.now()
      }
    }
    document.addEventListener('input', typed, true)
    return () => document.removeEventListener('input', typed, true)
  }, [])
  const eligible = pages.has(path)
  const { modulo, aguardando } = useAvisoDaEntrada(carregar, !!actor && eligible)
  useMensagem('retorno', aguardando ? 'aguarde' : false)
  return actor && modulo ? <modulo.default key={actor} actor={actor} path={path} lastEdit={lastEdit} eligible={eligible} /> : null
}
