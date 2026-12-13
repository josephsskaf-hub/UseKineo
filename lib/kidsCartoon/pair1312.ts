import { createHash } from 'node:crypto'
import { GEMINI_OMNI_REF_MODEL_0212 } from '@/lib/cinematic/trialOmni0212'
import { OMNI_LONGO_CLAUSULA_DESFECHO_0912 } from '@/lib/cinematic/omniLongoContinuidade0912'
import { OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912, OMNI_PROMPT_MAX_CHARS } from '@/lib/cinematic/omniMultiBloco0612'

// An opt-in, founder-only proof. The image is supplied with this request only.
// No URL fetching, arbitrary upload, private frame in Git, or storage in the receipt.
const digest = '49133cd6b534f0ba390afb5b63f50f5399e5036e8f00b274585469dc4c0625ad'
export function checkedPair(frame: unknown, founder: boolean, character: unknown, duration: unknown, story: unknown) {
  if (!founder || character !== 'cora' || duration !== 35 || typeof story !== 'string' ||
      !/\bCora\b/.test(story) || !/\bMia,? (?:the |a )?(?:little |small |tiny |fluffy |cheerful |golden )*squirrel\b/i.test(story)) return null
  if (typeof frame !== 'string' || frame.length > 120000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(frame)) return null
  const bytes = Buffer.from(frame.slice(frame.indexOf(',') + 1), 'base64')
  if (createHash('sha256').update(bytes).digest('hex') !== digest) return null
  return 'data:image/jpeg;base64,' + bytes.toString('base64')
}

const lock = 'CAST — Use the single reference image for both animal identities in every shot. Left in the reference: Cora, larger warm brown capybara, short round ears, broad blunt muzzle, teal crossbody satchel. Right: Mia, smaller golden squirrel, cream cheeks and belly, orange vest, tall curled bushy tail. Keep these two exact animal designs, their proportions, colors and outfits throughout, including close-ups. Only these two animals, no humans, no transformations. Follow the action below; the reference is for identity only.'

type PairContext = { story: string; before: string; current: string; last: boolean }

// Use only a single explicit transition. Intentional re-openings, ambiguous
// settings and missing narration keep the ordinary director's instructions.
const opensTreeDoor = /\b(?:door\s+(?:swings?\s+open|swung\s+open|opens?|opened)|open(?:s|ed)?\s+(?:the|a|her|its)\s+(?:(?:tiny|little|wooden|old|small)\s+)*door)\b/i
const treeLock = /\b(?:keyhole|lock|door|key)\s+(?:set |carved |hidden )?(?:in|into|on)\s+(?:an? |the )?(?:old |great |big |hollow )*(?:oak|tree|trunk)\b/i
const multiple = /\b(?:another|next|second|different|two|other|first)\s+(?:\w+\s+){0,2}(?:doors?|keys?|keyholes?|locks?)\b|\b(?:trapdoor|hatch|chest|floorboards?)\b/i
const reset = /\b(?:clos(?:e|ed|es|ing)|shut|locked again|reopen\w*|again|twice|never opens?|not open)\b/i
const movesInside = /\b(?:enter|entered|indoors|inside|room|walked through|returned home|moved to|stepped through|went through)\b/i
const sea = /\b(?:open|opens|opened|opened up) (?:onto|to) (?:a |the )?(?:sparkling )?(?:sea|ocean)\b/i
const keyTurn = /\b(?:turn(?:s|ed|ing)? (?:the |her |a )?(?:little |golden )*key|unlock(?:s|ed|ing)?)\b/i
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean)

// Resolve against the full narration even when "door" and "opened" land
// in different clips. Only the clip containing the verb can move the door.
function doorBeat({ story, before, current }: PairContext) {
  if (!treeLock.test(story) || multiple.test(story) || reset.test(story) || movesInside.test(story)) return null
  const hits = [...story.matchAll(new RegExp(opensTreeDoor, 'gi'))]
  if (hits.length !== 1 || !current.trim()) return null
  const hit = hits[0]
  const at = words(story.slice(0, hit.index)).length + Number(/^door\s/i.test(hit[0]))
  const start = words(before).length
  const count = words(current).length
  if (at < start) return { phase: 'held', offset: at - start }
  if (at >= start + count) return { phase: 'closed', offset: at - start }
  return { phase: 'opening', offset: at - start }
}

// Keep shot boundaries, replace the directions that could leak the reveal
// across a cut. No look-ahead in clips before the action, even after review.
function doorShots(ctx: PairContext, shots: string, seconds: number) {
  const beat = doorBeat(ctx)
  if (!beat || !Number.isFinite(seconds) || seconds <= 0) return shots
  const lines = [...shots.matchAll(/(?:^|\n)\s*(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?) s \(shot \d+[^)\n]*\):/g)]
  const headings = lines.length ? lines.map(m => m[0].trim()) : ['0-' + seconds + ' s (shot 1, hard cut):']
  const begins = lines.length ? lines.map(m => Number(m[1])) : [0]
  const localWords = words(ctx.current)
  const second = seconds * beat.offset / localWords.length
  const owner = Math.max(0, begins.filter(t => t <= second).length - 1)
  // Keep whole sentences as visual cues, not word slices cut in mid-action.
  // Route a crossing sentence to one shot only, using the verb for the reveal.
  const cues: string[][] = headings.map(() => [])
  let cursor = -words(ctx.before).length
  for (const sentence of ctx.story.match(/[^.!?]+[.!?]?/g) ?? []) {
    const n = words(sentence).length
    const anchor = cursor + Math.floor(n / 2)
    cursor += n
    if (opensTreeDoor.test(sentence)) {
      if (beat.phase === 'opening') cues[owner].push(sentence.trim())
      continue
    }
    if (anchor < 0 || anchor >= localWords.length) continue
    const shot = Math.max(0, begins.filter(t => t <= seconds * anchor / localWords.length).length - 1)
    cues[shot].push(sentence.trim())
  }

  return headings.map((heading, i) => {
    const state = beat.phase !== 'opening' ? beat.phase : i === owner ? 'opening' : i < owner ? 'closed' : 'held'
    const direction = state === 'opening'
      ? 'ONE REVEAL: the round-topped panel swings outward on its left hinges exactly once. Hold it wide for the rest of this clip.'
      : state === 'closed'
      ? 'CLOSED SHOT: solid oak fills the frame behind the animals, panel flush and motionless through the cut. Focus on paws and faces.'
      : 'HELD SHOT: same round-topped doorway already wide from frame one. Panel fixed against the left side. Keep that pose through the cut.'
    const action = cues[i].join(' ')
    return heading + ' ' + direction + (action ? ' Visual beat: ' + action : '')
  }).join('\n')
}

// Every clip is a separate request. Carry state from narration, never infer a
// location from a single visual prompt ("brush the leaves" can suggest a hatch).
export function pairContinuity({ story, before, current, last }: PairContext) {
  const rules = [
    'CONTINUITY: Keep each prop in its established place and state across cuts. A new camera angle is not a new location. Show each action only at its narrated beat.',
    OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912,
  ]
  if (treeLock.test(story) && !multiple.test(story)) {
    const beat = doorBeat({ story, before, current, last })
    const turns = beat ? keyTurn : /\b(?:turn(?:s|ed|ing)? (?:the |her |a )?(?:little |golden )*key|unlock(?:s|ed|ing)?|door (?:opens|opened))\b/i
    rules.push('SET: The sole wooden door is vertical, built into the living tree trunk just above its roots. Its arch is round, hinges on the left, one brass lock on the right. Keep the ground unbroken. Leaves near the lock cling to the bark. This placement overrides conflicting stage directions.')
    if (/\bgolden key\b/i.test(story)) rules.push('One small golden key throughout. Preserve its shape, color and holder until a visible handoff.')
    if (beat) {
      if (beat.phase === 'held') rules.push('The key turn has already happened. The key stays in the lock.')
      else if (turns.test(before)) rules.push('The key turn has already happened. The key stays still.')
      else if (turns.test(before + ' ' + current)) rules.push('Turn the key once at the narrated moment. Leave it in place.')
      if (beat.phase === 'closed') rules.push('The lock is still closed to view. Keep the panel flush from the first to the very last frame.')
    } else if (!reset.test(story) && (story.match(new RegExp(opensTreeDoor, "gi")) ?? []).length <= 1) {
      if (turns.test(before)) rules.push('The key turn has already happened. Continue from the unlocked door. Do not repeat the turn or reset the lock.')
      else if (turns.test((before + ' ' + current).trim())) rules.push('Turn the key once in the trunk lock before the door can open.')
      else if (turns.test(story)) rules.push('The lock is still closed. Do not reveal the other side yet.')
    }
    if (sea.test(story) && !movesInside.test(story)) {
      rules.push('Stay outdoors at that same tree throughout.')
      if (beat?.phase === 'held') rules.push('Bright sea visible through the stationary arch from frame one.')
      else if (beat?.phase === 'opening') rules.push('Reveal the sea only at the ONE REVEAL shot.')
      else if (!beat) rules.push('After opening, the ocean is visible through its doorway.')
    }
  }
  if (last) rules.push(OMNI_LONGO_CLAUSULA_DESFECHO_0912)
  return rules.join(' ')
}

export function pairShot(input: Record<string, unknown>, frame: string, context?: PairContext) {
  // The old still and character slots belong to another shot. Replace them
  // after review, retaining the timed shots, format, duration and resolution.
  const original = String(input.prompt)
  const timed = original.match(/(?:^|\n)\s*\d+(?:\.\d+)?-\d+(?:\.\d+)? s \(shot /)
  const body = timed?.index !== undefined ? original.slice(timed.index) : original
  const shots = body.replace(/<IMAGE_REF_\d+>/gi, 'the matching animal')
    .replace(/(?:the )?(?:animal|character|person) in the (?:first|second) reference image/gi, 'the matching animal')
  const continuity = context ? pairContinuity(context) : ''
  const directed = context ? doorShots(context, shots, Number(input.duration)) : shots
  const prompt = 'Warm, high-end 3D animated film. Camera upright. Mouths closed, no dialogue, no written text. ' + lock + '\n' + continuity + '\n' + directed.trimStart()
  if (prompt.length > OMNI_PROMPT_MAX_CHARS) throw new Error('cartoon_reference_too_long')
  const receipt = { prompt, duration: input.duration, resolution: input.resolution, aspect_ratio: input.aspect_ratio }
  return { model: GEMINI_OMNI_REF_MODEL_0212, receipt, request: { ...receipt, image_urls: [frame] } }
}
