'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import GenerateClient from '../../generate/GenerateClient'
import { readFilmRequest } from '@/lib/create/pedidoNaAba2912'
import { guardarPedidoDaCaixa } from '@/lib/create/saidaDaParede2712'
import { SEEDANCE_SHORT_SECONDS } from '@/lib/durationByEngine'
import { DESCIDA_FILME_GRATIS_PARAM } from '@/lib/growth/descidaFilmeGratis'

export default function PedidoLocal({ id, reducedFrom, ...props }: ComponentProps<typeof GenerateClient> & {
  id?: string; reducedFrom?: string
}) {
  const [query, setQuery] = useState<string>()
  useEffect(() => {
    if (!id) return
    const saved = readFilmRequest(props.initialUserId, id)
    if (!saved) {
      window.location.replace('/create/film?checkout_return=' + id)
      return
    }
    const q = saved.query
    if (saved.draft.dialogue) q.set('voice_mode', 'characters')
    if (q.get('voice_mode') !== 'characters' && reducedFrom && reducedFrom === q.get('duration')) {
      q.set('duration', String(SEEDANCE_SHORT_SECONDS))
      q.set(DESCIDA_FILME_GRATIS_PARAM, reducedFrom)
    }
    if (!new URLSearchParams(window.location.search).has('autoanalyze')) q.delete('autoanalyze')
    guardarPedidoDaCaixa(props.initialUserId, q.get('prompt')!, saved.draft)
    setQuery(q.toString())
  }, [props.initialUserId, id, reducedFrom])
  if (!id) return <GenerateClient {...props} />
  if (!query) return null
  const voice = new URLSearchParams(query).get('voice_mode')
  return <GenerateClient {...props} initialVoiceMode={voice === 'characters' || voice === 'narrator' ? voice : props.initialVoiceMode} localRequest={query} />
}
