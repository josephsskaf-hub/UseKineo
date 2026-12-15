import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { ORIGINALS_PREVIEW } from '@/lib/originals/story'
import { GuestScreening } from '@/components/originals/Originals'

export const metadata = {
  title:'Kineo Originals', robots:{index:false,follow:false}, referrer:'no-referrer' as const,
}
export default function Originals() {
  if (!ORIGINALS_PREVIEW || !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers().get('host') ?? '')) notFound()
  return <GuestScreening />
}
