'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import GenerateClient from '../../generate/GenerateClient'
import { readEditorJson } from '@/lib/create/scenePlanning'
import { filmReturn, readFilmRequest, submittedRequest, type FilmReturn } from '@/lib/create/pedidoNaAba2912'
import { guardarPedidoDaCaixa } from '@/lib/create/saidaDaParede2712'
import { SEEDANCE_SHORT_SECONDS } from '@/lib/durationByEngine'
import { DESCIDA_FILME_GRATIS_PARAM } from '@/lib/growth/descidaFilmeGratis'

function savedLook(query: URLSearchParams) {
  const look = query.get('look')
  return look === 'photoreal' || look === 'animated3d' || look === 'anime' ? look : undefined
}

export default function PedidoLocal({ id, reducedFrom, returning, ...props }: ComponentProps<typeof GenerateClient> & {
  id?: string; reducedFrom?: string; returning?: boolean
}) {
  const [request, setRequest] = useState<{ query: string; resume?: FilmReturn }>()
  useEffect(() => {
    if (!id) return
    const saved = readFilmRequest(props.initialUserId, id)
    const pointer = submittedRequest(props.initialUserId, id)
    let stopped = false
    let timer: ReturnType<typeof setTimeout>
    async function open(order: string) {
      let resume = saved?.resume ?? pointer
      if (resume?.kind === 'submitted' && pointer?.kind === 'submitted' && pointer.started > resume.started) resume = pointer
      if (!saved && !resume) {
        try {
          const { res, data } = await readEditorJson(signal => fetch('/api/compose/active?pedido=' + encodeURIComponent(order),
            { cache: 'no-store', signal }), 5000)
          if (stopped) return
          if (res.status >= 500 || res.status === 429 || data?.degraded || (res.ok && !data)) throw Error()
          if (res.ok && data?.pedido === order && data.owner_id === props.initialUserId &&
              (data.state === 'completed' || data.state === 'rendering') &&
              data.resume?.generation === data.generation_id && data.resume?.id === order) {
            resume = filmReturn({ ...data.resume, kind: 'submitted', topic: '' })
          }
        } catch {
          if (!stopped) timer = setTimeout(() => void open(order), 5000)
          return
        }
      }
      if (!resume && (!saved || returning || !new URLSearchParams(window.location.search).has('autoanalyze'))) {
        window.location.replace('/create/film?checkout_return=' + id)
        return
      }
      const q = saved?.query ?? new URLSearchParams({ studio: '1' })
      if (!resume && saved?.draft.dialogue) q.set('voice_mode', 'characters')
      if (resume) {
        q.delete('autoanalyze')
        q.set('voice_mode', resume.voice)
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
    }
    void open(id)
    return () => { stopped = true; clearTimeout(timer) }
  }, [props.initialUserId, id, reducedFrom, returning])
  if (!id) return <GenerateClient {...props} />
  const query = new URLSearchParams(request?.query)
  const voice = query.get('voice_mode')
  return request ? <GenerateClient {...props} requestId={id} localRequest={request.query} filmReturn={request.resume}
    publicLookEntry={props.publicLookEntry || query.get('look_source') === 'create_film'}
    initialVoiceMode={request.resume?.voice ?? (voice === 'characters' || voice === 'narrator' ? voice : props.initialVoiceMode)} filmLook={request.resume?.look ?? props.filmLook ?? savedLook(query)} /> : null
}
