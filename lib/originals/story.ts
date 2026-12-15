import { filmDirections } from '@/lib/growth/filmDirections'
import { nextCartoonIdeas, type CartoonMemory } from '@/lib/kidsCartoon/cartoonSequel'

export const ORIGINALS_PREVIEW = process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_KINEO_ORIGINALS_PREVIEW === '1'

export type Path = { title: string; hint: string }
export type Story = { kind: 'film' | 'cartoon'; paths: Path[] }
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
