'use client'

import dynamic from '@/components/CargaLocal'

export const Ideias = dynamic(() => import('./Ideias'), 'Ideias')
export const OfertaDaTemporada = dynamic(() => import('@/components/temporada/Oferta'), 'OfertaDaTemporada')
