'use client'

import dynamic from '@/components/CargaLocal'

export const VideoQualityFailurePanel = dynamic(() => import('@/components/VideoQualityFailurePanel'), 'VideoQualityFailurePanel', typeof window === 'undefined' ? () => require('@/components/VideoQualityFailurePanel').default : undefined)
export const Ideias = dynamic(() => import('./Ideias'), 'Ideias', typeof window === 'undefined' ? () => require('./Ideias').default : undefined)
export const OfertaDaTemporada = dynamic(() => import('@/components/temporada/Oferta'), 'OfertaDaTemporada', typeof window === 'undefined' ? () => require('@/components/temporada/Oferta').default : undefined)
