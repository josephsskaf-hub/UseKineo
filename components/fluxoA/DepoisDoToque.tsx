'use client'

import dynamic from 'next/dynamic'

export const Ideias = dynamic(() => import('./Ideias'))
export const OfertaDaTemporada = dynamic(() => import('@/components/temporada/Oferta'))
