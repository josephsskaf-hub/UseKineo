import { headers } from 'next/headers'
import { originalsSocial } from '@/lib/seo/socialCards'
import { ORIGINALS_PREVIEW } from '@/lib/originals/story'
import { PublicStage } from '@/components/originals/PublicStage'
import { GuestScreening } from '@/components/originals/Originals'

export const metadata = {
  ...originalsSocial,
  title:'Kineo Originals', robots:{index:false,follow:false}, referrer:'no-referrer' as const,
  description: originalsSocial.openGraph?.description,
}

export default function Originals({searchParams}:{searchParams:{story?:string; path?:string}}) {
  if (ORIGINALS_PREVIEW && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers().get('host') ?? '')) {
    return <GuestScreening/>
  }
  const kind = searchParams.story==='film' ? 'film' : 'cartoon'
  const index = ['1','2','3'].indexOf(searchParams.path ?? '')
  return <PublicStage key={kind+index} kind={kind} initial={index}/>
}
