import { artFile, type artwork } from '@/lib/originals/story'

// One portrait per story path. Use identical artwork in the invitation and in
// Library so a chosen option is recognizable on the way back to the editor.
export function EpisodeArt({art,index}:{art:NonNullable<ReturnType<typeof artwork>>;index:number}) {
  return <svg aria-hidden="true" viewBox={[index*200+2,art==='sea'?302:2,196,296].join(' ')}
    preserveAspectRatio="xMidYMid slice" overflow="hidden">
    <image href={artFile} width="600" height="600"/>
  </svg>
}
