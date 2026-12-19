import { conflictingNamedRoles } from './visualMemory'
import { shotWithoutTechnicalTail } from './omni15Continuity'

// Use only fixed camera cues for clear visual actions. Do not transfer text,
// props or directions from another scene or infer a new action from speech.
const authored = /\b(?:shots?|close[- ]?up|wide|medium|long lens|tight|extreme|overhead|top[- ]down|aerial|profile|shoulder|angle|dutch|full[- ]body|handheld|pov|point[- ]of[- ]view|from above|from below|bird.s[- ]eye|first[- ]person|through the eyes|drone|macro|static|fixed|locked|stationary|camera|lens|tripod|pan(?:s|ning)?|tilts?|rack focus|dolly|tracking|tracks?|zoom\w*|crane|orbit\w*|establishing|framing|framed|steadicam|push[- ]in|pull[- ]back|plano|câmera|cámara|travelling|enquadramento|prise de vue|kamera)\b|\b\d+\s?mm\b/i
export function hasCameraChoice(text: string): boolean {
  return authored.test(text)
}

const travel = /\b(?:runs?|running|sprints?|sprinting|races|racing|gallops?|galloping|dashes|dashing|cycles|cycling|skates|skating|flies|flying) (?:across|through|past|along|toward[s]?|down|up|into|out of|away|over|under|after)\b/i
const contact = /\b(?:turns?|turning|inserts?|inserting|slides?|sliding|twists?|twisting|grips?|gripping|grasps?|grasping|picks? up|picking up|presses|pressing|taps?|tapping|touches|touching|fastens?|fastening) (?:a |the |an |one |his |her |its )?(?:(?:red|blue|green|yellow|orange|golden|silver|black|white|metal|brass|iron|wooden|tiny|small|round|round-edged|door|car|light) ){0,2}(?:key|button|switch|latch|lock|dial|coin|ring|zipper|handle|knob|lever|clasp)\b/i
const reaction = /\b(?:gasps?|smiles?|grins?|flinches|frowns?|blinks?|raises (?:an|one) eyebrow|eyes widen|smiling|grinning)\b/i
export type ActionFrame = 'Wide shot' | 'Close-up' | 'Medium shot'

const uncertain = /(?:@image|<image_ref_|[?"“”]|\b(?:without|avoids?|no|not|never|instead|cannot|\w+n['’]t|pretends?|pictures?|poster|photo|reflection|imagines?|dreams?|painting|mirror|drawing|statue|portrait|screen|flashback)\b)/i
export function actionFraming(visual: string): ActionFrame | null {
  visual = shotWithoutTechnicalTail(visual)
  if (hasCameraChoice(visual) || uncertain.test(visual)) return null
  const moves = travel.test(visual)
  const touches = contact.test(visual)
  const reacts = reaction.test(visual)
  if (Number(moves) + Number(touches) + Number(reacts) !== 1) return null
  return moves ? 'Wide shot' : touches ? 'Close-up' : 'Medium shot'
}

// A small, optional header keeps per-shot character limits available to
// the actual scene. No new cut or timing change. Match only final shot IDs.
export function cameraNotes(shots: readonly string[]): string {
  const cues: string[] = []
  for (const [i, shot] of shots.entries()) {
    const frame = actionFraming(shot)
    if (frame) cues.push('Shot ' + (i + 1) + ': ' + frame.toLowerCase() + '.')
  }
  return cues.join(' ')
}

// Framing may already have been assigned upstream. Match ongoing action
// across those cuts too, without changing the lens or prescribing a turn.
const running = /\b(?:rabbit|bunny|fox|cat|kitten|puppy|dog|bulldog|otter|raccoon|bear|panda|wolf|squirrel|capybara|dragon|monkey|child|girl|boy|man|woman|runner) (?:runs|sprints|races|dashes|gallops|skates) (?:across|through|past|along|towards?|down|up|into|out of|over|under|after)\b/i
const differentAction = /\b(?:other|another|twins?|two|both|flashback|later|earlier|turns?|returns?|opposite|reverse|changes?|instead|stops?|pauses?|backwards?|left|right|turns around|not|never|volta|vira|retorna|parou|para de|vuelve|gira|tourne|zurück|torna)\b|[?"“”]/i
export function matchMovement(visuals: readonly string[], narration: string, first = 0, last = visuals.length-1): string {
  if (differentAction.test(narration)) return ''
  const ambiguous = conflictingNamedRoles([...visuals,narration])
  for (let i = Math.max(1,first); i <= Math.min(last,visuals.length-1); i++) {
    const a = shotWithoutTechnicalTail(visuals[i-1]), b = shotWithoutTechnicalTail(visuals[i])
    if (differentAction.test(a) || differentAction.test(b) || uncertain.test(a) || uncertain.test(b)) continue
    const before = running.exec(a)?.[0].split(' ')[0].toLowerCase()
    const after = running.exec(b)?.[0].split(' ')[0].toLowerCase()
    if (before && before === after && !ambiguous.has(before)) return 'For uninterrupted running only, match screen direction and stride across cuts. Respect scripted turns.'
  }
  return ''
}
