import { filmDirections } from '@/lib/growth/filmDirections'
import { nextCartoonIdeas, type CartoonMemory } from '@/lib/kidsCartoon/cartoonSequel'

export const ORIGINALS_PREVIEW = process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_KINEO_ORIGINALS_PREVIEW === '1'

export type Path = { title: string; hint: string }
export type Story = { kind: 'film' | 'cartoon'; paths: Path[]; hero?: 'tico' }

// The public short ends with these two choices, in this order. No private
// screening, vote or previous creator's prompt is needed to start a new draft.
export const ticoStory: Story = {
  kind: 'cartoon', hero: 'tico',
  paths: [
    { title: 'Lumi', hint: 'Lumi leads Tico into the shade of an ice bridge.' },
    { title: 'Fynn', hint: 'Fynn blows a cloud across the sun to shade Tico.' },
  ],
}

export function publicSelection({story, path}: {story?:string; path?:string}) {
  // Unqualified links are printed in the short. Old numbered links without
  // a title still belong to Lumi, as do explicit ?story=cartoon links.
  const kind = story === 'film' ? 'film' : story === 'tico' || (!story && !path) ? 'tico' : 'cartoon'
  const options = kind === 'tico' ? ['1','2'] : ['1','2','3']
  return { kind, index: options.indexOf(path ?? '') } as const
}
export type Screening = Story & {
  title: string
  expires: number
  id: string
  totals?: number[]
  voted?: number
}
export type HostScreening = Screening & { token: string; totals: number[] }

export function filmStory(title: string): Story {
  return { kind: 'film', paths: filmDirections(title).map(({ label, idea }) => ({ title: label, hint: idea })) }
}

// Never send the prompt, cast sheet, previous ending or script to a guest.
export function cartoonStory(memory: CartoonMemory): Story {
  return { kind: 'cartoon', paths: nextCartoonIdeas(memory, 'en').map(({ title, hint }) => ({ title, hint })) }
}

export function sameChoices(a: Story, b: Story) {
  return a.kind === b.kind && a.paths.length === b.paths.length &&
    a.paths.every((p,i) => p.title === b.paths[i].title && p.hint === b.paths[i].hint)
}

export function tally(counts: number[]) {
  const total = counts.reduce((a,b) => a+b, 0)
  const top = Math.max(...counts)
  const leader = total && counts.filter(x => x === top).length === 1 ? counts.indexOf(top) : -1
  const exact = counts.map(n => total ? n * 100 / total : 0)
  const percent = exact.map(Math.floor)
  const order = counts.map((_,i) => i).sort((a,b) => (exact[b]-percent[b])-(exact[a]-percent[a]))
  if (total) {
    const left = 100 - percent.reduce((a,b) => a+b, 0)
    for (const i of order.slice(0,left)) percent[i]++
  }
  return { total, leader, percent }
}


// Match only the public choice sets. The art illustrates a possible future.
// No title, upload, private character data or script is needed in a fan draft.
export const artFile = '/originals/chapters-v2.webp'
export function artwork(story:Story) {
  const names = story.paths.map(p=>p.title).join('|')
  if (story.kind==='cartoon' && names==='The oak door|A sky underwater|The answer') return 'forest'
  if (story.kind==='film' && names==='After the storm|The signal|Below the surface') return 'sea'
  return null
}

const openings:Record<string,string> = {
  'One more coin':'A child folds a paper boat and floats it in a fountain.',
  'The way back':'At dawn a fox reaches a fork in a forest path.',
  'A second meow':'A tabby sits alone in a silent apartment.',
  'The last stop':'A traveler wakes up alone on the last train of the night.',
  'First contact':'An astronaut sends a single radio pulse into deep space.',
  'A familiar scent':'Two dogs find their way back to the park at dusk.',
  'The first knock':'A girl finds a brass key beside a tiny locked door.',
  'The aftermath':'A stranger leaves a sealed letter on an empty train seat.',
}

export function viewerIdea(story:Story,index:number) {
  const path = story.paths[index]
  if (!path) throw new Error('Missing direction')
  if (story.kind==='cartoon') {
    if (story.hero==='tico') {
      const opening = 'Tico, a little snowman in a red scarf, holds his blue umbrella behind a tree in the hot sun.'
      const rescue = index === 0
        ? 'Lumi, a little orange fox with a lantern, leads Tico to the shade under an ice bridge.'
        : 'Fynn, a mint-green baby dragon, blows a cloud across the sun. Its shadow falls on Tico.'
      return opening+' '+rescue+' Tico smiles and folds his umbrella.'
    }
    if (artwork(story)==='forest') {
      const openings=[
        'Lumi holds a lantern up to an ancient oak.',
        'Lumi lowers a lantern over a still pond.',
        'Lumi raises a lantern above the treetops.',
      ]
      const endings=['A tiny seed glows inside.', 'A star rises from the pond.', 'A trail of sparks leads home.']
      return openings[index]+' '+path.hint+' '+endings[index]
    }
    return 'Lumi the little fox sets out on a new adventure. '+path.hint
  }
  if (artwork(story)==='sea') {
    const openings=[
      'An empty sailing ship drifts out of a storm.',
      'A lantern blinks on an empty sailing ship.',
      'A sailing ship vanishes into the fog.',
    ]
    return openings[index]+' '+path.hint+' '+['A brass bell rises, ringing.', 'A trail of light leads to a sunken mast.', 'A second hull glides past.'][index]
  }
  const intro = openings[story.paths[0].title] || 'Tell a short, self-contained story.'
  return intro+' '+path.hint
}
