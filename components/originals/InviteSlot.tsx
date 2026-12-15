'use client'

import { lazy, Suspense, type ComponentProps } from 'react'
import { ORIGINALS_PREVIEW } from '@/lib/originals/story'
import type { Invite } from './Originals'

const Preview = ORIGINALS_PREVIEW ? lazy(async () => ({ default:(await import('./Originals')).Invite })) : null

export default function InviteSlot(props: ComponentProps<typeof Invite>) {
  return Preview ? <Suspense fallback={null}><Preview {...props}/></Suspense> : null
}
