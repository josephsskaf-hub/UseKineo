'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import GenerateClient from '../../generate/GenerateClient'
import { readFilmRequest, submittedRequest, type FilmReturn } from '@/lib/create/pedidoNaAba2912'
import { guardarPedidoDaCaixa } from '@/lib/create/saidaDaParede2712'
import { SEEDANCE_SHORT_SECONDS } from '@/lib/durationByEngine'
import { DESCIDA_FILME_GRATIS_PARAM } from '@/lib/growth/descidaFilmeGratis'

export default function PedidoLocal({ id, reducedFrom, returning, ...props }: ComponentProps<typeof GenerateClient> & {
  id?: string; reducedFrom?: string; returning?: boolean
}) {
  const [request, setRequest] = useState<{ query: string; resume?: FilmReturn }>()
  useEffect(() => {
    if (!id) return
    const saved = readFilmRequest(props.initialUserId, id)
    const pointer = submittedRequest(props.initialUserId, id)
    const resume = pointer?.kind === 'submitted' && (saved?.resume?.kind !== 'submitted' ||
      pointer.generation !== saved.resume.generation) ? pointer : saved?.resume
    if (!resume && (!saved || returning || !new URLSearchParams(window.location.search).has('autoanalyze'))) {
      window.location.replace('/create/film?checkout_return=' + id)
      return
    }
    const q = saved?.query ?? new URLSearchParams({ studio: '1' })
    if (resume) {
      q.delete('autoanalyze')
      q.set('duration', String(resume.duration))
      q.set('engine', resume.engine)
      q.set('language', resume.language)
      q.set('script_mode', resume.scriptMode)
      if (resume.reducedFrom) q.set(DESCIDA_FILME_GRATIS_PARAM, resume.reducedFrom)
    } else if (reducedFrom && reducedFrom === q.get('duration')) {
      q.set('duration', String(SEEDANCE_SHORT_SECONDS))
      q.set(DESCIDA_FILME_GRATIS_PARAM, reducedFrom)
    }
    if (saved) guardarPedidoDaCaixa(props.initialUserId, q.get('prompt')!, saved.draft)
    setRequest({ query: q.toString(), resume })
  }, [props.initialUserId, id, reducedFrom, returning])
  if (!id) return <GenerateClient {...props} />
  return request ? <GenerateClient {...props} requestId={id} localRequest={request.query} filmReturn={request.resume}
    initialVoiceMode={request.resume?.voice ?? props.initialVoiceMode} filmLook={request.resume?.look ?? props.filmLook} /> : null
}
