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

// Every clip is a separate request. Carry state from narration, never infer a
// location from a single visual prompt ("brush the leaves" can suggest a hatch).
export function pairContinuity({ story, before, current, last }: PairContext) {
  const rules = [
    'CONTINUITY: Keep each prop in its established place and state across cuts. A new camera angle is not a new location. Show each action only at its narrated beat.',
    OMNI_CLAUSULA_TEMPO_DOS_PLANOS_0912,
  ]
  const treeLock = /\b(?:keyhole|lock|door|key)\s+(?:set |carved |hidden )?(?:in|into|on)\s+(?:an? |the )?(?:old |great |big |hollow )*(?:oak|tree|trunk)\b/i
  const multiple = /\b(?:another|next|second|different|two|other|first)\s+(?:\w+\s+){0,2}(?:doors?|keys?|keyholes?|locks?)\b|\b(?:trapdoor|hatch|chest|floorboards?)\b/i
  if (treeLock.test(story) && !multiple.test(story)) {
    const turns = /\b(?:turn(?:s|ed|ing)? (?:the |her |a )?(?:little |golden )*key|unlock(?:s|ed|ing)?|door (?:opens|opened))\b/i
    rules.push('SET: The sole wooden door is vertical, built into the living tree trunk just above its roots. The keyhole is fixed in that door. Keep the ground unbroken. Leaves near the lock cling to the bark. This placement overrides conflicting stage directions.')
    if (/\bgolden key\b/i.test(story)) rules.push('One small golden key throughout. Preserve its shape, color and holder until a visible handoff.')
    if (!/\b(?:clos(?:e|ed|es|ing)|shut|locked again)\b/i.test(story)) {
      if (turns.test(before)) rules.push('The key turn has already happened. Continue from the unlocked door. Do not repeat the turn or reset the lock.')
      else if (turns.test((before + ' ' + current).trim())) rules.push('Turn the key once in the trunk lock before the door can open.')
      else if (turns.test(story)) rules.push('The lock is still closed. Do not reveal the other side yet.')
    }
    if (/\b(?:open|opens|opened|opened up) (?:onto|to) (?:a |the )?(?:sparkling )?(?:sea|ocean)\b/i.test(story) &&
        !/\b(?:enter|entered|indoors|inside|room|walked through|returned home|moved to|stepped through|went through)\b/i.test(story)) {
      rules.push('Stay outdoors at that same tree throughout. After opening, the ocean is visible through its doorway. A stage stays in this clearing, not in a room.')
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
  const prompt = 'Warm, high-end 3D animated film. Camera upright. Mouths closed, no dialogue, no written text. ' + lock + '\n' + continuity + '\n' + shots.trimStart()
  if (prompt.length > OMNI_PROMPT_MAX_CHARS) throw new Error('cartoon_reference_too_long')
  const receipt = { prompt, duration: input.duration, resolution: input.resolution, aspect_ratio: input.aspect_ratio }
  return { model: GEMINI_OMNI_REF_MODEL_0212, receipt, request: { ...receipt, image_urls: [frame] } }
}
