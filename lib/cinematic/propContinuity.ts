import { cast, fields, fold, portraitTraits, readBeat, type Beat } from './shotBeat'
import type { SecaoDoRoteiro } from '../kling4QuatroPlanos'

// The split adapter can drop a visual hint when it divides a shot. Require
// agreement all the way back to each source section before adding direction.
export type ShotSources = { groups: readonly (readonly number[])[]; sections: readonly SecaoDoRoteiro[] } | null
export function agreesWithShotSources(lines: readonly string[], source: ShotSources) {
  if (source === null) return true // route explicitly confirmed an unsplit plan
  const clean = (s: unknown) => typeof s === 'string' && s.length <= 320
    ? s.normalize('NFC').trim().replace(/\s+/gu,' ').replace(/\.$/,'') : ''
  const indices = source.groups.flat()
  return source.sections.length === lines.length && indices.length === lines.length &&
    lines.every((line,i) => {
      const s = source.sections[i]
      if (indices[i] !== i || !s || clean(s.voiceover) !== clean(line)) return false
      const hints = [s.pexelsQuery,s.descricao].filter(v => v != null)
      return hints.length > 0 && hints.every(v => clean(v) === clean(line))
    })
}

const setting = 'Setting: where this shot names no place, the same place as the previous shot. '
const portrait = /^Identity: (\p{Lu}\p{Ll}{1,24}), (a (girl|boy|woman|man|fox|rabbit|dog|cat|dragon) (?:with|wearing|in) ([a-z ,'-]{1,100}); appearance anchors: ([a-z ,'-]{1,100}))\. /u
const reserved = /^(the|she|he|his|her|they|one|this|that|someone|who|another|then|both|ela|ele|ella|el|la|una|um|uma|su|it|its|we|you|your|their|nobody|everybody|everyone|anyone|no|nunca|ninguem|nadie)$/
const unframe = (s: string) => s.replace(/^(?:Photoreal|3D animated|Anime|Illustrated) film\. /,'')
  .replace(/^(?:Wide shot|Medium shot|Close-up)\. /,'')

// The long-film adapter puts a single action before its portrait. Invert
// only that exact permutation, never remove a word to establish a match.
export function portraitFirst(text:string) {
  const boundary = text.indexOf(' Identity: ')
  if (boundary < 1 || !definiteAction.test(text.slice(0,boundary))) return text
  const card = text.slice(boundary+1)+' '
  return portrait.exec(card)?.[0] === card ? card+text.slice(0,boundary) : text
}

// Both checks consume the same closed vocabulary. Names live only in this
// request. The comparator uses ordinal IDs even for two actors of one species.
export function shotCast(parts: readonly string[]) {
  const members = new Map<string,{role:string; design:string; first:number}>()
  const frames = parts.map((part,i) => {
    let body = portraitFirst(unframe(part))
    const hasSetting = body.startsWith(setting)
    if (hasSetting) body = body.slice(setting.length)
    const card = portrait.exec(body)
    if (card) {
      const [,name,design,role,a,b] = card
      if (reserved.test(fold(name)) || cast.some(entry => entry.test.test(fold(name))) ||
          !portraitTraits(a) || !portraitTraits(b) || !/\b(?:eyes|hair|ears|fur|braids|tail|spots|stripes)\b/.test(design)) return
      if (!members.has(name)) members.set(name,{role,design,first:i})
      body = body.slice(card[0].length).replace(/^Shot action: /,'')
      if (!hasSetting && body.startsWith(setting)) body = body.slice(setting.length)
    }
    return { body, name:card?.[1], design:card?.[2] }
  })
  function read(text:string, index:number) {
    const name = text.split(' ',1)[0]
    const actor = members.get(name)
    if (!actor || actor.first > index) return readBeat(text)
    const beat = readBeat('The '+actor.role+text.slice(name.length))
    if (beat?.actor !== actor.role) return
    return {...beat,actor:'#'+actor.first}
  }
  function at(i:number, line:string) {
    const frame = frames[i]
    if (!frame) return
    const requested = read(line,i)
    const shown = read(frame.body,i)
    if (!requested || !shown) return
    // A generic role might be the named protagonist. Without a second
    // explicit binding it is not evidence for or against an identity swap.
    if (requested.actor.startsWith('#') !== shown.actor.startsWith('#')) return
    const subject = frame.body.split(' ',1)[0]
    const actor = members.get(subject)
    if (frame.name && !actor) return
    const wrongCard = !!frame.name && (frame.name !== subject || actor?.design !== frame.design)
    return { requested, shown, wrongCard, first:actor?.first, missing: !!actor && !frame.name, body:frame.body }
  }
  return { at, members }
}

// These are adapter-owned suffixes, never copied speech. The audit peels off
// only the exact terminal forms so an extra clause cannot hide a second action.
const cues = {
  opens: 'Keep the lid open across the cut.',
  closes: 'Keep the lid closed across the cut.',
  open: 'Move the whole container with its lid already open. Do not reopen it.',
  closed: 'Move the whole container with its lid already closed. Do not close it again.',
  holds: 'Maintain the grip at its initial height until the lifting shot.',
  lifts: 'Start the lift only now, once, with the same grip.',
}
const link = (index:number) => 'Match the returning subject to shot '+(index+1)+'.'
export function readContinuity(text:string) {
  const match = / Match the returning subject to shot ([1-6])\.$/.exec(text)
  const first = match ? Number(match[1])-1 : undefined
  if (match) text = text.slice(0,match.index)
  const cue = Object.values(cues).find(value => text.endsWith(' '+value))
  const state = cue === cues.opens || cue === cues.open ? 'open'
    : cue === cues.closes || cue === cues.closed ? 'closed' : undefined
  // The suffix itself can contradict a correct verb, e.g. when a reviewer
  // moves the cue to lift into a shot that should only establish the grip.
  const expectedActions = cue === cues.holds ? ['holds'] : cue === cues.lifts ? ['lifts']
    : cue === cues.open || cue === cues.closed ? ['lifts','carries']
    : cue === cues.opens || cue === cues.closes ? ['opens','closes'] : undefined
  return { text:cue ? text.slice(0,-cue.length-1) : text, first, state, expectedActions }
}

const definiteAction = /^(?:The [a-z]+|(?:O|A|El|La) \p{Ll}+|\p{Lu}\p{Ll}+) (?:(?:opens|closes|lifts|holds|carries) the|(?:abre|fecha|cierra|levanta|ergue|segura|sostiene|carrega|lleva) (?:a|o|el|la)) [\p{Ll} -]+\.$/u

// Only two definite mentions with a single owner and matching color if given.
// Never infer left/right, a low starting position or another object's presence.
export function propDirections(parts: readonly string[], lines: readonly string[], source: ShotSources, multiBlock = false) {
  if (parts.length < 2 || parts.length > (multiBlock ? 24 : 6) || parts.length !== lines.length ||
      lines.some(v=>v.length>180) || parts.some(v=>v.length>640) || !agreesWithShotSources(lines,source)) return
  const {at,members} = shotCast(parts)
  if (new Set([...members.keys()].map(fold)).size !== members.size ||
      new Set([...members.values()].map(m=>m.design)).size !== members.size) return
  const uses = new Map<string,{beat:Beat; index:number}[]>()
  const notes = lines.map(()=>'')
  const links = lines.map(()=>'')
  for (const [i,line] of lines.entries()) {
    const pair = at(i,line)
    if (!pair || pair.wrongCard || fields.some(k=>pair.requested[k] !== pair.shown[k])) return
    const beat = pair.requested
    const isNamed = pair.first !== undefined
    // Definite objects only. Do not merge two unnamed objects or mix a name
    // and a generic role. Exclude conditionals, transfers and free-form edits.
    const definite = (s:string) => definiteAction.test(s) && !s.startsWith('A '+beat.actor+' ')
    if (isNamed !== (members.size > 0) || !definite(line) || !definite(pair.body) ||
        !beat.object || beat.place || beat.recipient) return
    if (pair.missing && multiBlock) return
    if (pair.missing && pair.first !== undefined) links[i] = link(pair.first)
    const list = uses.get(beat.object) ?? []
    list.push({beat,index:i})
    uses.set(beat.object,list)
  }
  for (const [object,list] of uses) {
    if (list.length === 1) continue
    const [a,b] = list
    if (list.length !== 2 || a.beat.actor !== b.beat.actor || a.beat.color !== b.beat.color) return
    if (['box','chest','suitcase'].includes(object) &&
        (a.beat.action === 'opens' || a.beat.action === 'closes') && ['lifts','carries'].includes(b.beat.action)) {
      notes[a.index] = cues[a.beat.action]
      notes[b.index] = a.beat.action === 'opens' ? cues.open : cues.closed
    } else if (['ball','key','lantern','book','umbrella','box','suitcase'].includes(object) &&
               a.beat.action === 'holds' && b.beat.action === 'lifts') {
      notes[a.index] = cues.holds
      notes[b.index] = cues.lifts
    } else return
  }
  if (notes.some(Boolean)) return notes.map((note,i) => note && links[i] ? note+' '+links[i] : note)
}

// A returning subject can appear with a different prop or in a different
// request. Reuse only a literal portrait from this same verified sequence.
// Never point another video request at a local shot number. Revalidate the
// whole cast before attaching any portrait (a later redesign vetoes reuse).
export function directSceneSequence(parts: readonly string[], lines: readonly string[], source: ShotSources, multiBlock = false) {
  if (parts.length < 2 || parts.length > (multiBlock ? 24 : 6) || parts.length !== lines.length ||
      lines.some(v=>v.length>180) || parts.some(v=>v.length>640) || !agreesWithShotSources(lines,source)) return
  const {at,members} = shotCast(parts)
  const projected = [...parts]
  if (members.size >= 2 && members.size <= 3) {
    if (new Set([...members.keys()].map(fold)).size !== members.size ||
        new Set([...members.values()].map(m=>m.design)).size !== members.size) return
    for (const [i,line] of lines.entries()) {
      const pair = at(i,line)
      if (!pair || pair.wrongCard || pair.first === undefined ||
          fields.some(k=>pair.requested[k] !== pair.shown[k]) ||
          !definiteAction.test(line) || !definiteAction.test(pair.body) ||
          !pair.requested.object || pair.requested.place || pair.requested.recipient) return
      if (!pair.missing) continue
      const name = pair.body.split(' ',1)[0]
      const member = members.get(name)
      if (!member || member.first >= i || !parts[i].endsWith(pair.body)) return
      const prefix = parts[i].slice(0,-pair.body.length)
      const card = 'Identity: '+name+', '+member.design+'.'
      projected[i] = prefix+(multiBlock ? pair.body+' '+card : card+' '+pair.body)
    }
  }
  // Prefer the shorter existing cue for an in-block interaction. For a
  // return with no shared prop, the portrait itself is the direction.
  const original = propDirections(parts,lines,source,multiBlock)
  const cues = original ?? propDirections(projected,lines,source,multiBlock)
  const result = projected.map((text,i) => {
    const cue = cues?.[i] ?? ''
    const shot = !multiBlock && original?.[i] ? parts[i] : text
    return cue ? shot+' '+cue : shot
  })
  return result.some((shot,i)=>shot !== parts[i]) ? result : undefined
}
