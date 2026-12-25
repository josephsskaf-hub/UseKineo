import { filmDirections } from '@/lib/growth/filmDirections'
import { capaZero } from '@/lib/home/homeZeroCenas'
import { nextCartoonIdeas, type CartoonMemory } from '@/lib/kidsCartoon/cartoonSequel'

export const ORIGINALS_PREVIEW = process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_KINEO_ORIGINALS_PREVIEW === '1'

// Only Kineo's own stories have a hero, a picture per choice and a written draft.
// An invitation carries a title and a hint, never more.
export type Path = { title: string; hint: string; art?: string; idea?: string }
export type Story = { kind: 'film' | 'cartoon'; paths: Path[]; hero?: 'lumi' | 'otto' | 'tilly' | 'tico' }

// These four open on a scene of the home. Every draft starts with what the
// visitor sees on the left, so it stands on its own in the editor.
// The titles of Lumi and Film are the key of their chapter art in artwork().
export const lumiStory: Story = {
  kind: 'cartoon', hero: 'lumi',
  paths: [
    { title: 'The oak door', hint: 'The paper bird lands by an old oak. A tiny door lights up.',
      idea: 'Lumi, a little orange fox, crosses the night sky on a blue paper bird. It lands by an old oak, and a tiny door lights up. Lumi knocks, and fireflies float out to light the way home.' },
    { title: 'A sky underwater', hint: 'The paper bird skims a lake. Stars shine back from below.',
      idea: 'Lumi, a little orange fox, crosses the night sky on a blue paper bird. It skims a quiet lake, and stars shine back from below. Lumi dips a paw in, and one small star floats up to say hello.' },
    { title: 'The answer', hint: 'Lumi calls into the night. Three lights blink back from a hill.',
      idea: 'Lumi, a little orange fox, crosses the night sky on a blue paper bird and calls into the dark. Three lights blink back from a hill. Three more paper birds rise from the trees, and they all fly home together.' },
  ],
}
export const ottoStory: Story = {
  kind: 'cartoon', hero: 'otto',
  paths: [
    { title: 'Lumi', art: capaZero('raposinha', true), hint: 'Lumi lifts the leaf above the clouds, into the sun.',
      idea: 'Otto, an old garden robot, holds the last green leaf in a dark greenhouse. Lumi, a little orange fox on a paper bird, lifts it above the clouds. The sun touches the leaf, and a second one opens.' },
    { title: 'Tilly', art: '/kids-cartoon/originals/tilly.webp', hint: 'Tilly plants the leaf beside the giant of the forest.',
      idea: 'Otto, an old garden robot, holds the last green leaf in a dark greenhouse. Tilly, a girl in a yellow raincoat, plants it beside the giant of the forest. The giant smiles, and flowers open on his shoulders.' },
    { title: 'Fynn', art: capaZero('fynn', true), hint: 'Fynn warms the glass garden with one tiny flame.',
      idea: 'Otto, an old garden robot, holds the last green leaf in a cold greenhouse. Fynn, a little green dragon, warms the air with one tiny flame. New buds open all around them, and Otto claps with joy.' },
  ],
}
export const tillyStory: Story = {
  kind: 'cartoon', hero: 'tilly',
  paths: [
    { title: 'Lumi', art: capaZero('raposinha', true), hint: 'Lumi lands her paper bird on the giant’s shoulder.',
      idea: "Tilly, a girl in a yellow raincoat, wakes a mossy forest giant with her lantern. Lumi, a little orange fox, lands a paper bird on the giant's shoulder. The giant laughs, and a hundred fireflies light the trees." },
    { title: 'Otto', art: capaZero('robo', true), hint: 'Otto steps out of the trees with the last green leaf.',
      idea: 'Tilly, a girl in a yellow raincoat, wakes a mossy forest giant with her lantern. Otto, an old robot, steps out of the trees with the last green leaf. The giant opens one big hand, and they plant it there together.' },
    { title: 'Fynn', art: capaZero('fynn', true), hint: 'Fynn hides behind the giant, too shy to show his flame.',
      idea: "Tilly, a girl in a yellow raincoat, wakes a mossy forest giant with her lantern. Fynn, a little green dragon, hides behind the giant, too shy to show his flame. Tilly dims her lantern, and Fynn's tiny flame lights the forest." },
  ],
}
export const shipStory: Story = {
  kind: 'film',
  paths: [
    { title: 'After the storm', hint: 'The storm clears. A ship sails out of it with no one on deck.',
      idea: "An old fisherman sees a light where no boat should be. The storm clears, and a wooden ship sails out of it with no one on deck. He climbs aboard and finds a warm lamp and an open logbook. The last line is today's date." },
    { title: 'The signal', hint: 'He flashes his lamp. A green glow answers from the water.',
      idea: "An old fisherman sees a light where no boat should be. He flashes his lamp, and a green glow answers from the water. He counts the signal twice. It is his own boat's distress call." },
    { title: 'Below the surface', hint: 'He looks over the side. An old ship hangs in the water below.',
      idea: 'An old fisherman sees a light where no boat should be. He looks over the side, and an old ship hangs in the water below him with every lantern lit. Then, without a sound, it starts to rise.' },
  ],
}

// The public short ends with these two choices, in this order. No private
// screening, vote or previous creator's prompt is needed to start a new draft.
export const ticoStory: Story = {
  kind: 'cartoon', hero: 'tico',
  paths: [
    { title: 'Lumi', art: '/home-zero/ideias/lumi-35.webp', hint: 'Lumi leads Tico into the shade of an ice bridge.' },
    { title: 'Fynn', art: '/home-zero/ideias/fynn.webp', hint: 'Fynn blows a cloud across the sun to shade Tico.' },
  ],
}

export function publicSelection({story, path}: {story?:string; path?:string}) {
  // The page opens on Lumi. So do ?story=cartoon, with or without a number,
  // old numbered links without a title and any title that doesn't exist.
  const kind = (['otto','tilly','film','tico'] as const).find(name => name === story) ?? 'cartoon'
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
  if (path.idea) return path.idea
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
