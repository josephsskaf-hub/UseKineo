import { headers } from 'next/headers'
import { originalsSocial } from '@/lib/seo/socialCards'
import { ORIGINALS_PREVIEW, publicSelection } from '@/lib/originals/story'
import { PublicStage } from '@/components/originals/PublicStage'
import { GuestScreening } from '@/components/originals/Originals'
import HouseVideoSchema from '@/components/seo/HouseVideoSchema'
import { videoZero } from '@/lib/home/homeZeroCenas'

export const metadata = {
  ...originalsSocial,
  title:'Kineo Originals', robots:{index:false,follow:false}, referrer:'no-referrer' as const,
  description: originalsSocial.openGraph?.description,
}

export default function Originals({searchParams}:{searchParams:{story?:string; path?:string}}) {
  if (ORIGINALS_PREVIEW && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers().get('host') ?? '')) {
    return <GuestScreening/>
  }
  const {kind,index} = publicSelection(searchParams)
  const scenes = { cartoon: 'raposinha', otto: 'robo', tilly: 'menina', film: 'capitao' }
  return <>
    <PublicStage key={kind+index} kind={kind} initial={index}/>
    <HouseVideoSchema src={kind === 'tico' ? '/previews/galeria/tico-originals.mp4' : videoZero(scenes[kind])} />
  </>
}
