import { checkedContact } from './propPlacement'
import { fields, portraitAction, readBeat, withoutPageDirection } from './shotBeat'
import { visualClaims } from './shotFidelity'
import { readContinuity, shotCast } from './propContinuity'
import { eixoCurtoKling4, MOLDE_DO_FIM_SEM_CAMERA_2712, PLANOS_DO_FILME_GRATIS } from './cenaKling4'
import { KLING25_SHOT_AXES } from './klingShots'

// Diagnostic only. Neither a grade nor evidence of what the renderer showed.
// Match complete, affirmative clauses from a closed vocabulary. Count unknown
// or unbound shots separately so a low coverage run cannot look perfect.

const axes = new Set(['Wide shot','Medium shot','Close-up',...KLING25_SHOT_AXES.map((_,i) => eixoCurtoKling4(i)),
  ...PLANOS_DO_FILME_GRATIS.map(([,s]) => s.split(', ').slice(0,2).join(', ')), MOLDE_DO_FIM_SEM_CAMERA_2712])

// Peel only complete adapter directions at the end. An extra action after
// a familiar label must stay visible and make a simple match inconclusive.
const endings = [
  ' Mouth closed, no speaking.',
  ' Any writing in this shot stays blurred, never legible.',
  ' Same characters where present. Respect entrances and exits.',
  ' Match returning designs to their first frame, even in close-up. Respect entrances, exits and object-only shots.',
  ' Match returning designs to the opening image. Keep headwear in its last position across cuts and during motion unless the story changes it. Respect entrances, exits and object-only shots.',
  ' Final shot: finish the specified beat clearly. Hold the result in focus with natural motion to the last frame. No added ending.',
]
const narrator = / Story beat \((?:voice-over added later(?:, never shown as text or spoken on screen)?|off-screen narrator voice-over added later; nobody on screen says these words and every mouth stays closed; never shown as text)\): "[^"\r\n]{1,220}"$/u
function visualPart(text: string) {
  text = text.replace(narrator,'')
  for (let i=0; i<endings.length; i++) {
    const tail = endings.find(value => text.endsWith(value))
    if (!tail) break
    text = text.slice(0,-tail.length)
  }
  const body = text
    .replace(/ [\p{L} '’-]{1,42}(?: \((?:<IMAGE_REF_[01]>|the (?:person|animal|character) in the (?:first|second) reference image)\))? clearly visible in the foreground\.$/u,'')
    .replace(/^(?:Photoreal|3D animated|Anime|Illustrated) film\. /,'')
  const end = body.indexOf('. ')
  return withoutPageDirection(end >= 0 && axes.has(body.slice(0,end)) ? body.slice(end+2) : body)
}


export function inspectFinalShots(prompt: unknown, lines: readonly string[] | undefined, seconds = 15) {
  try { return compareShots(prompt,lines,seconds) } catch { return undefined }
}

type Counts = NonNullable<ReturnType<typeof inspectFinalShots>>
export function sumShotAudits(items: readonly (Counts | undefined)[]) {
  let total: Counts | undefined
  for (const item of items) {
    if (!item) continue
    if (!total) total = { ...item }
    else for (const key of Object.keys(item) as (keyof Counts)[]) total[key] += item[key]
  }
  return total
}

export type SceneCheck = {
  index: number
  start: number
  end: number
  evidence: 'unresolved' | 'aligned' | 'conflict'
  differences: (typeof fields)[number][]
  missingIdentity: boolean
}

// Movie-local offsets, never names, prompts, URLs or customer identifiers.
// A text conflict only locates a shot for review. It cannot authorize a cut.
export function inspectSceneSequence(prompt: unknown, lines: readonly string[] | undefined, seconds = 15) {
  try {
    const scenes: SceneCheck[] = []
    return compareShots(prompt,lines,seconds,scenes) ? scenes : undefined
  } catch { return undefined }
}

function compareShots(prompt: unknown, lines: readonly string[] | undefined, seconds: number, scenes?: SceneCheck[]) {
  if (typeof prompt !== 'string' || prompt.length > 20000 || !Array.isArray(lines) || lines.length > 24 ||
      !lines.length || lines.some(s => typeof s !== 'string' || s.length > 1200)) return
  const [header,...shots] = prompt.split('\n')
  if (!header.trim() || shots.length !== lines.length) return
  const claims = visualClaims(lines)
  const counts = { checked: 0, skipped: 0, mismatched: 0, actor: 0, action: 0, object: 0,
    recipient: 0, place: 0, color: 0, state: 0, missingIdentity: 0 }
  let end = 0
  const visuals = []
  for (const [i,row] of shots.entries()) {
    const shot = /^(\d+)-(\d+) s \(shot (\d+), hard cut\): (.+)$/.exec(row)
    if (!shot || Number(shot[1]) !== end || Number(shot[2]) <= end || Number(shot[3]) !== i+1) return
    if (!Number.isSafeInteger(Number(shot[2]))) return
    scenes?.push({ index:i, start:end, end:Number(shot[2]), evidence:'unresolved', differences:[], missingIdentity:false })
    end = Number(shot[2])
    visuals.push(readContinuity(visualPart(shot[4])))
  }
  if (end !== seconds) return
  const cast = shotCast(visuals.map(v=>v.text))
  const priorStates = new Map<string,string>()
  for (const [i,{text:part,first,state,expectedActions}] of visuals.entries()) {
    const standalone = (i === 0 || !lines[i-1] || /[.!?]$/.test(lines[i-1].trim())) &&
      (i === lines.length-1 || /[.!?]$/.test(lines[i].trim()))
    if (!standalone || claims[i] !== lines[i].trim()) { counts.skipped++; continue }
    const named = cast.at(i,claims[i])
    const requested = named?.requested ?? readBeat(claims[i]) ?? checkedContact(claims[i])
    const shown = named?.shown ?? portraitAction(part)?.beat ?? readBeat(part) ??
      checkedContact(part.replace(/^(?:Photoreal|3D animated|Anime|Illustrated) film\. /,''))
    if (!requested || !shown) { counts.skipped++; continue }
    // Missing detail is inconclusive. Only count a conflict on two explicit facts.
    const conflicts = fields.filter(k => requested[k] && shown[k] && requested[k] !== shown[k])
    if (expectedActions && !expectedActions.includes(requested.action) && !conflicts.includes('action'))
      conflicts.push('action')
    if (requested.object) {
      const key = [requested.actor,requested.color,requested.object].join('/')
      const expected = requested.state ?? priorStates.get(key)
      if (state && expected && state !== expected && !conflicts.includes('state')) conflicts.push('state')
      if (requested.state) priorStates.set(key,requested.state)
    }
    // A returning name alone can establish the action, but not the visual
    // design. A missing anchor is a coverage gap, not a confirmed swap.
    if (named?.missing && first === undefined) {
      counts.missingIdentity++
      if (scenes) scenes[i].missingIdentity = true
    }
    if ((named?.wrongCard || (first !== undefined && (first >= i || first !== named?.first))) &&
        !conflicts.includes('actor')) conflicts.push('actor')
    if (!conflicts.length && fields.some(k => requested[k] && !shown[k])) { counts.skipped++; continue }
    if (scenes) {
      scenes[i].differences = conflicts
      scenes[i].evidence = conflicts.length ? 'conflict' : scenes[i].missingIdentity ? 'unresolved' : 'aligned'
    }
    counts.checked++
    if (conflicts.length) counts.mismatched++
    for (const key of conflicts) counts[key]++
  }
  return counts
}
