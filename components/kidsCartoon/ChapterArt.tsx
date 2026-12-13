import { useId } from 'react'

// Editorial miniatures of the story choices. No generated previews or customer media.
const symbols = {
  key:'M31 33a10 10 0 1 1 5 6L22 53l-5-5 5-5 3 3 2-2-3-3zM41 27a4 4 0 1 0 .1 0',
  moon:'M46 13a18 18 0 1 0 12 30Q30 46 46 13',
  music:'M26 20l26-6v28a8 6 0 1 1-4-6V24l-18 4v19a8 6 0 1 1-4-6z',
  leaf:'M19 48Q11 20 56 13Q58 51 27 49L49 23Z',
  star:'M36 10Q38 31 56 32Q38 35 36 54Q33 35 16 32Q33 31 36 10',
  show:'M13 15H59V53L49 39L55 36Q42 33 36 20Q30 33 17 36L23 39L13 53Z',
  boat:'M10 36L59 35L49 48H24ZM33 13V33H15ZM36 11V33H55Z',
  home:'M13 31L36 12L59 31H53V50H19V31ZM31 50H41V36H31Z',
  cloud:'M20 42a9 9 0 0 1 1-18a15 15 0 0 1 29 4a7 7 0 0 1 0 14Z',
  button:'M36 12a18 18 0 1 1-.1 0ZM30 24h4v5h-4ZM39 24h4v5h-4ZM30 33h4v5h-4ZM39 33h4v5h-4Z',
  tracks:'M19 40q3-15 13-4t-3 10Q16 49 19 40M39 25q3-15 13-4t-3 10Q36 34 39 25M18 32a3 3 0 1 1 .1 0M25 29a3 3 0 1 1 .1 0M37 18a3 3 0 1 1 .1 0M44 15a3 3 0 1 1 .1 0',
}
const motifs = {
  moon:['moon','star','show'],snow:['cloud','tracks','home'],water:['boat','music','star'],
  surprise:['key','button','show'],seed:['leaf','moon','star'],light:['home','star','moon'],
  shadow:['show','cloud','star'],spark:['star','cloud','leaf'],key:['key','music','tracks'],
  echo:['music','boat','leaf'],hat:['leaf','cloud','star'],
} as const
const colors = [
  ['#64334b','#ffac59','#8b4141','#321b31'], ['#104554','#64d5bb','#146578','#082a34'],
  ['#372853','#d49ddd','#6a528c','#251a42'],
]
export default function ChapterArt({theme,index}:{theme:keyof typeof motifs; index:number}) {
  const id = useId().replace(/:/g,'')
  const [sky,glow,far,near] = colors[index]
  const icon = motifs[theme][index]
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 72 64" className="kcs12-art" data-motif={icon}>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={sky}/><stop offset=".8" stopColor={glow}/></linearGradient></defs>
    <path fill={'url(#'+id+')'} d="M0 0H72V64H0Z"/>
    <path fill={far} d="M0 34L12 40L26 54L50 47L72 31V64H0Z"/>
    <path fill={near} d="M0 37L3 28L6 38H4L9 46H6L12 51Q38 64 56 47L62 37H60L65 26L71 40H68L72 44V64H0Z"/>
    <g fill="#fff2bb"><path d="M11 10l1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM59 7l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
      <circle cx="26" cy="8" r=".9"/><circle cx="10" cy="27" r="1"/><circle cx="54" cy="48" r="1.2"/>
    </g>
    <path fill="#fff5c9" fillRule="evenodd" stroke={sky} strokeWidth=".6" d={symbols[icon]}/>
  </svg>
}
