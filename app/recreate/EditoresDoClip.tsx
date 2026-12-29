'use client'

import dynamic from '@/components/CargaLocal'

// A aba de clipes também abre esta página. Cada editor mantém a renderização no servidor.
export const RecreateClient = dynamic(() => import('./RecreateClient'), 'RecreateClient')
export const SeuVideoRecreateClient = dynamic(() => import('../recreate-preview/SeuVideoRecreateClient'), 'SeuVideoRecreateClient')
export const ClipRecreateJuntos = dynamic(() => import('@/components/create/ClipRecreateJuntos'), 'ClipRecreateJuntos')
export const ClipTemplateWorkspace = dynamic(() => import('@/components/create/ClipTemplateWorkspace'), 'ClipTemplateWorkspace')
