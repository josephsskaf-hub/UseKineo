import { cast, hues, objects, fields, definiteBeat, type Beat } from './shotBeat'

// Only standalone declarations with a definite actor, one marked prop and
// a literal contact surface. Use this vocabulary only for a handoff or
// surface check. Do not broaden any other direction or casting rule.
const role = (value: string) => cast.some(t => t.word === value) || /^(diver|chef|barista|driver|painter|baker|farmer|teacher)$/.test(value)
const tone = (value: string) => hues.some(t => t.word === value) || /^(silver|gold|gray|grey)$/.test(value)
const surface = /^(floor|table|counter|bench|shelf|desk|chair|bed|tray|sill|stool|ground|suitcase|mat|pavement|sand|rock)$/
const wearable = /^(hat|helmet|scarf|jacket|coat|raincoat|backpack|ring|watch|bracelet|necklace|cap|glove|mask)$/
const prop = (value: string) => wearable.test(value) || /^(compass|mug|cup|glass|bottle|bowl|plate|phone|envelope|wallet|note|map|letter|pencil|camera|toy|flower|rose|coin|pen|basket|bag)$/.test(value) ||
  (objects.some(t => t.word === value) && !/^(door|chest|bicycle)$/.test(value))

// An action and an attachment must agree. In particular "on" is not
// interchangeable with "from" and "picks up" cannot imply any surface.
export function readContact(line: string): Beat | undefined {
  const m = /^The ([a-z]+) (holds|carries|wears|pockets|places|sets|puts|drops|picks up|takes|lifts|gives|hands) the ([a-z]+) ([a-z]+)(?: (on|from|to) the ([a-z]+))?[.!]$/.exec(line)
  if (!m || m[0] !== line) return
  const [,actor,verb,color,object,prep,other] = m
  if (!role(actor) || !tone(color) || !prop(object)) return
  const beat = { actor, color, object, action: verb }
  if (verb === 'gives' || verb === 'hands') {
    if (prep === 'to' && role(other) && other !== actor) return { ...beat, action: 'gives', recipient: other }
    return
  }
  if (verb === 'wears' && !wearable.test(object)) return
  if (/^(places|sets|puts|drops)$/.test(verb)) {
    if (prep === 'on' && surface.test(other) && object !== other) return { ...beat, place: other }
    return
  }
  if (/^(picks up|takes|lifts)$/.test(verb) && prep === 'from' && surface.test(other) && object !== other)
    return { ...beat, place: other }
  if (!prep && verb !== 'takes') return beat
}

const same = (a: Beat, b: Beat) => fields.every(k => a[k] === b[k])
const placed = (action: string) => /^(sets|places|puts|drops)$/.test(action)
const picked = (action: string) => /^(takes|picks up|lifts)$/.test(action)
const stowed = (action: string) => /^(holds|carries|pockets|wears)$/.test(action)

// Diagnostic use only. A literal drop or handoff can cross a block even
// though a generic continuity pass must not assume the prop stayed put.
// Require a single transfer with explicit neighbors and consistent cast.
export function explicitTransfer(lines: readonly string[]): boolean {
  if (lines.length < 3 || lines.length > 24) return false
  const beats: Beat[] = []
  for (const line of lines) {
    const beat = readContact(line) ?? (/^The [a-z]+ smiles[.!]$/.test(line) ? definiteBeat(line) : undefined)
    if (!beat) return false
    beats.push(beat)
  }
  const changes = beats.filter(b => b.action === 'gives' || b.action === 'drops')
  if (changes.length !== 1) return false
  const transfer = changes[0]
  const i = beats.indexOf(transfer)
  if (!i || i === beats.length - 1) return false
  const prev = beats[i-1], next = beats[i+1]
  if (!/^(holds|carries)$/.test(prev.action) || !next.object ||
      beats.some(b => b.object && (b.object !== transfer.object || b.color !== transfer.color))) return false
  if (transfer.action === 'drops') return !!transfer.place && picked(next.action) && next.place === transfer.place &&
    beats.every(b => b.actor === transfer.actor && (!b.place || b.place === transfer.place))
  return !!transfer.recipient && stowed(next.action) && beats.every((b,j) =>
    !b.place && b.actor === (j <= i ? transfer.actor : transfer.recipient))
}

// Surface contact has multiple equivalent descriptions. A fall is a
// different movement. Normalize only for diagnosis, never for rewriting.
export function checkedContact(line: string): Beat | undefined {
  const beat = readContact(line)
  if (!beat?.place) return beat
  if (picked(beat.action)) return { ...beat, action: 'picks up' }
  if (placed(beat.action) && beat.action !== 'drops') return { ...beat, action: 'places' }
  return beat
}

// Same gates as repeatedMiddleBeat. A single missing or uncertain clause
// vetoes the repair. Do not write a narrative fragment into a prompt.
export function repairContact(
  shots: readonly string[], lines: readonly string[], axis?: (i: number) => string,
) {
  if (!lines.some(s=>/ (?:on the|from the|wears) /.test(s))) return
  const beats: Beat[] = []
  let mismatch: { index: number; text: string; seen: Beat; offset: number } | undefined
  for (const [i,shot] of shots.entries()) {
    const style = /^(?:Photoreal|3D animated|Anime|Illustrated) film\. /.exec(shot)?.[0] ?? ''
    const camera = style && axis ? axis(i) + '. ' : ''
    const offset = style.length + (shot.startsWith(style + camera) ? camera.length : 0)
    const text = shot.slice(offset).replace(/ Mouth closed, no speaking\.$/, '')
    const expected = readContact(lines[i]) ?? definiteBeat(lines[i])
    const seen = readContact(text) ?? definiteBeat(text)
    if (!expected || !seen) return
    if (!same(expected, seen)) {
      if (mismatch || !i || i === shots.length - 1 || !readContact(text) || !readContact(lines[i])) return
      mismatch = { index:i, text, seen, offset }
    }
    beats.push(expected)
  }
  if (!mismatch) return
  const { index, text, seen, offset } = mismatch
  const step = beats[index], prev = beats[index - 1], next = beats[index + 1]
  if (!step.object || !step.color || beats.some(b => b.object && (b.object !== step.object || b.color !== step.color))) return
  let fixed: string
  if (step.place && seen.place) {
    const wrongPlace = step.place !== seen.place && same(step, { ...seen, place: step.place })
    const wrongColor = seen.color && step.color !== seen.color && same(step, { ...seen, color: step.color })
    if (!wrongPlace && !wrongColor) return
    if (beats.some(b => b.actor !== step.actor || b.recipient || (b.place && b.place !== step.place)) ||
        !prev.object || !next.object) return
    const pickup = picked(step.action) && placed(prev.action) && prev.place === step.place && stowed(next.action)
    const putDown = placed(step.action) && /^(holds|carries)$/.test(prev.action) &&
      picked(next.action) && next.place === step.place
    if (!pickup && !putDown) return
    if (wrongPlace) {
      fixed = text.slice(0,-1-seen.place.length) + step.place + text.slice(-1)
    } else {
      // Same object, same surface and owner throughout. Correct only the
      // single contradictory color token, never a change of light or actor.
      if (beats.some(b => !b.object)) return
      fixed = text.replace(' the ' + seen.color + ' ', ' the ' + step.color + ' ')
    }
  } else if (step.action === 'wears' && seen.actor !== step.actor && same(step, { ...seen, actor: step.actor })) {
    if (index < 2 || prev.action !== 'gives' || prev.recipient !== step.actor || prev.actor !== seen.actor ||
        !/^(holds|carries)$/.test(beats[index-2].action) || !beats[index-2].object ||
        beats.some((b,i) => b.actor !== (i < index ? prev.actor : step.actor) || (b.recipient && i !== index-1))) return
    fixed = 'The ' + step.actor + text.slice(4 + seen.actor.length)
  } else return
  const checked = readContact(fixed)
  if (!checked || !same(checked, step)) return
  const original = shots[index]
  const result = original.slice(0,offset) + fixed + original.slice(offset + text.length)
  if (result.length <= 512) return { index, text: result }
}
