'use client'

import dynamic from '@/components/CargaLocal'

// A aba de clipes também abre esta página. Cada editor mantém a renderização no servidor.
export const RecreateClient = dynamic(() => import('./RecreateClient'), 'RecreateClient', typeof window === 'undefined' ? () => require('./RecreateClient').default : undefined)
export const SeuVideoRecreateClient = dynamic(() => import('../recreate-preview/SeuVideoRecreateClient'), 'SeuVideoRecreateClient', typeof window === 'undefined' ? () => require('../recreate-preview/SeuVideoRecreateClient').default : undefined)
export const ClipRecreateJuntos = dynamic(() => import('@/components/create/ClipRecreateJuntos'), 'ClipRecreateJuntos', typeof window === 'undefined' ? () => require('@/components/create/ClipRecreateJuntos').default : undefined)
export const ClipTemplateWorkspace = dynamic(() => import('@/components/create/ClipTemplateWorkspace'), 'ClipTemplateWorkspace', typeof window === 'undefined' ? () => require('@/components/create/ClipTemplateWorkspace').default : undefined)
