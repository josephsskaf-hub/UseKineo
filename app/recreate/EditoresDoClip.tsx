'use client'

import dynamic from 'next/dynamic'

// A aba de clipes também abre esta página. Cada editor mantém a renderização no servidor.
export const RecreateClient = dynamic(() => import('./RecreateClient'))
export const SeuVideoRecreateClient = dynamic(() => import('../recreate-preview/SeuVideoRecreateClient'))
export const ClipRecreateJuntos = dynamic(() => import('@/components/create/ClipRecreateJuntos'))
export const ClipTemplateWorkspace = dynamic(() => import('@/components/create/ClipTemplateWorkspace'))
