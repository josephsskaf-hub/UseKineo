import { KIDS_CHARACTERS } from './kidsCartoon'

// The renderer has two reference slots. Preserve all three identities in text,
// without requesting another image or treating ordinary coat colours as names.
const trio = KIDS_CHARACTERS.filter(c => ['amora', 'preta', 'guilhermina'].includes(c.id))
const heading = 'French bulldog cast continuity:'
export function withBulldogTrio(visual: string, lead: string, story: string): string {
  if (!visual || visual.includes(heading) || trio.length !== 3 || !trio.some(c => c.id === lead)) return visual
  if (!trio.every(c => new RegExp('(?<![\\p{L}\\p{N}_])' + c.name + '(?![\\p{L}\\p{N}_])', 'u').test(story))) return visual
  const cast = trio.map(c => c.sheet).join('. ')
  const note = `${heading} ${cast}. Keep each dog's markings and proportions distinct across shots. Only Amora uses the same pink rear wheels throughout, moving with her front paws. Do not swap, duplicate or merge dogs. Follow the story for who is visible.`
  const cut = visual.indexOf('\n')
  return cut === -1 ? visual + ' ' + note : visual.slice(0, cut) + ' ' + note + visual.slice(cut)
}
