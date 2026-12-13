import { KIDS_CHARACTERS } from './kidsCartoon'

// The renderer has two reference slots. Preserve all three identities in text,
// without requesting another image or treating ordinary coat colours as names.
const trio = KIDS_CHARACTERS.filter(c => ['amora', 'preta', 'guilhermina'].includes(c.id))
const heading = 'French bulldog cast continuity:'
export function trioInStory(lead: string, story: string): boolean {
  return trio.length === 3 && trio.some(c => c.id === lead) &&
    trio.every(c => new RegExp('(?<![\\p{L}\\p{N}_])' + c.name + '(?![\\p{L}\\p{N}_])', 'u').test(story))
}

export function trioWriter(lead: string, idea: string) {
  if (!trioInStory(lead, idea)) return null
  return {
    note: 'Three separate French bulldogs: Amora (cream, pink rear wheelchair), Preta (charcoal) and Guilhermina (white with grey eye mask). Keep the three names distinct. Do not reassign their species or actions. A human friend stays human. Preserve direct speech in dialogue.',
    valid: (draft: string) => trioInStory(lead, draft) &&
      !/\b(Amora|Preta|Guilhermina)\s+(Amora|Preta|Guilhermina)\b/u.test(draft) &&
      !/\b(?:Amora|Preta|Guilhermina)\s*,?\s+(?:(?:a|o|the|la|el|uma?|é|is|es|little|pequena|una)\s+){0,3}(?:gat[ao]|gatinh[ao]|cat|kitten|coelh[ao]|rabbit|menina|girl|raposa|fox|pássaro|bird|niña|gatita)\b/iu.test(draft),
  }
}

export function withBulldogTrio(visual: string, lead: string, story: string, speech: readonly string[] = []): string {
  if (!visual || visual.includes(heading) || !trioInStory(lead, story)) return visual
  const closed = !/\b(?:outro|outra|another|other|mais um|four|quatro|cuatro|puppies|filhotes|cachorros|other dogs)\b/i.test(story)
  const cast = trio.map(c => c.sheet).join('. ')
  const limit = closed ? 'Only THREE dogs exist in this film, one of each. Group descriptions and reference images refer to these same dogs. Keep the background free of animals.' : ''
  const note = `${heading} ${limit} ${cast}. Only Amora uses the same pink rear wheels throughout, moving with her front paws. Preserve coat colours and body size across cuts.`
  const lines = visual.split('\n')
  lines[0] += ' ' + note
  if (!closed) return lines.join('\n')
  const shot = /^\d+-\d+ s \(shot \d+, hard cut\): /
  const reveal = /\b(?:avistou|encontrou|achou|spotted|found|encontro|vio) (?:a |uma |the |una |la )?(?:bolinha|bola|ball|pelota|red ball)\b/i
  const ball = /\b(?:bolinha|bola|ball|pelota)\b/i
  const discovery = speech.findIndex(line => reveal.test(line))
  const later = discovery > 0 && speech.length === lines.length-1 &&
    !speech.slice(0,discovery).some(line => ball.test(line)) &&
    !/\b(?:nao|não|nunca|never|not|again|novamente|outra)\b|\?/i.test(story)
  for (let k=1; k<lines.length; k++) {
    if (!shot.test(lines[k])) continue
    let timing = ''
    if (later && k <= discovery) timing = ' The ball is still hidden and off camera. Keep the ground clear and paws empty, even if the scene description mentions it.'
    if (later && k === discovery+1) timing = ' First reveal of the ball now.'
    lines[k] += ' Cast limit: at most one cream dog on pink wheels, one charcoal dog and one masked white dog, including the background.' + timing
  }
  return lines.join('\n')
}
