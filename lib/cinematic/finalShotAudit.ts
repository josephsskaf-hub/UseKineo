import { fields, portraitAction, readBeat, withoutPageDirection } from './shotBeat'
import { visualClaims } from './shotFidelity'
import { eixoCurtoKling4, PLANOS_DO_FILME_GRATIS } from './cenaKling4'
import { KLING25_SHOT_AXES } from './klingShots'

// Diagnostic only. Neither a grade nor evidence of what the renderer showed.
// Match complete, affirmative clauses from a closed vocabulary. Count unknown
// or unbound shots separately so a low coverage run cannot look perfect.

const axes = new Set(['Wide shot','Medium shot','Close-up',...KLING25_SHOT_AXES.map((_,i) => eixoCurtoKling4(i)),
  ...PLANOS_DO_FILME_GRATIS.map(([,s]) => s.split(', ').slice(0,2).join(', '))])

function visualPart(text: string) {
  // Ignore the known production suffixes, especially repeats of the narration.
  const body = text.split(/ (?:Story beat \(|Same characters where present\.|Match returning designs to |Final shot: |Mouth closed, no speaking\.|Any writing in this shot stays blurred, never legible\.)/,1)[0]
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

function compareShots(prompt: unknown, lines: readonly string[] | undefined, seconds: number) {
  if (typeof prompt !== 'string' || prompt.length > 20000 || !Array.isArray(lines) || lines.length > 24 ||
      !lines.length || lines.some(s => typeof s !== 'string' || s.length > 1200)) return
  const [header,...shots] = prompt.split('\n')
  if (!header.trim() || shots.length !== lines.length) return
  const claims = visualClaims(lines)
  const counts = { checked: 0, skipped: 0, mismatched: 0, actor: 0, action: 0, object: 0,
    recipient: 0, place: 0, color: 0, state: 0 }
  let end = 0
  for (const [i,row] of shots.entries()) {
    const shot = /^(\d+)-(\d+) s \(shot (\d+), hard cut\): (.+)$/.exec(row)
    if (!shot || Number(shot[1]) !== end || Number(shot[2]) <= end || Number(shot[3]) !== i+1) return
    end = Number(shot[2])
    const standalone = (i === 0 || !lines[i-1] || /[.!?]$/.test(lines[i-1].trim())) &&
      (i === lines.length-1 || /[.!?]$/.test(lines[i].trim()))
    const requested = standalone && claims[i] === lines[i].trim() && readBeat(claims[i])
    const part = visualPart(shot[4])
    const shown = portraitAction(part)?.beat ?? readBeat(part)
    if (!requested || !shown) { counts.skipped++; continue }
    // Missing detail is inconclusive. Only count a conflict on two explicit facts.
    const conflicts = fields.filter(k => requested[k] && shown[k] && requested[k] !== shown[k])
    if (!conflicts.length && fields.some(k => requested[k] && !shown[k])) { counts.skipped++; continue }
    counts.checked++
    if (conflicts.length) counts.mismatched++
    for (const key of conflicts) counts[key]++
  }
  return end === seconds ? counts : undefined
}
