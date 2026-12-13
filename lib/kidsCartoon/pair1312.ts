import { createHash } from 'node:crypto'
import { GEMINI_OMNI_REF_MODEL_0212 } from '@/lib/cinematic/trialOmni0212'
import { OMNI_PROMPT_MAX_CHARS } from '@/lib/cinematic/omniMultiBloco0612'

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
export function pairShot(input: Record<string, unknown>, frame: string) {
  // The old still and character slots belong to another shot. Replace them
  // after review, retaining the timed shots, format, duration and resolution.
  const original = String(input.prompt)
  const timed = original.match(/(?:^|\n)\s*\d+(?:\.\d+)?-\d+(?:\.\d+)? s \(shot /)
  const body = timed?.index !== undefined ? original.slice(timed.index) : original
  const shots = body.replace(/<IMAGE_REF_\d+>/gi, 'the matching animal')
    .replace(/(?:the )?(?:animal|character|person) in the (?:first|second) reference image/gi, 'the matching animal')
  const prompt = 'Warm, high-end 3D animated film. Camera upright. Mouths closed, no dialogue, no written text. ' + lock + '\n' + shots.trimStart()
  if (prompt.length > OMNI_PROMPT_MAX_CHARS) throw new Error('cartoon_reference_too_long')
  const receipt = { prompt, duration: input.duration, resolution: input.resolution, aspect_ratio: input.aspect_ratio }
  return { model: GEMINI_OMNI_REF_MODEL_0212, receipt, request: { ...receipt, image_urls: [frame] } }
}
