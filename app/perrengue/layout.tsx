import type { ReactNode } from 'react'
import { headers } from 'next/headers'
import { access } from '@/lib/perrengue/access'
import { day, PERRENGUE_OFERTA_0101, rules } from '@/lib/perrengue/offer'
import { Brazil } from './Offer'

export default async function Layout({ children }: { children: ReactNode }) {
  if (String(PERRENGUE_OFERTA_0101) === 'off') return children
  const country = headers().get('x-vercel-ip-country')
  if (!await access(country, true)) return children
  return <Brazil closed={day() > rules.through}>{children}</Brazil>
}
