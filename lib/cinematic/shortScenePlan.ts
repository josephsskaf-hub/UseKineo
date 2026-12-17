import { parseUserScript } from '../scriptParser'
import { splitScriptToScenes } from '../broll/scene-splitter'

type Brief = {
  requested: boolean
  engine: unknown
  seconds: number
  pasted: boolean
  forceAuthoring: boolean
  dialogue: boolean
  idea: string
}

/** Only fresh, narrated Standard requests from the web editor opt into this contract. */
export function newShortPlan(input: Brief) {
  if (!input.requested || input.seconds !== 15 || input.pasted || input.forceAuthoring || input.dialogue ||
      (input.engine !== 'cinematic_ai' && input.engine !== 'seedance')) return false
  const idea = parseUserScript(input.idea)
  return !idea.hasMarkers && idea.speed === null &&
    !/^\s*(?:HOOK|MICRO REWARD|PAYOFF|GANCHO|CENA|SCENE)\b.*[:：]/im.test(input.idea)
}

/** Keep the writer's four required sections for its checks. Combine the two
 * adjacent middle beats only after the writer finishes, before planning.
 * Both parsers must agree on every line. No dropping, reordering or clipping. */
export function joinWriterBeats(script: string): string | null {
  const lines = script.trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  const headers = ['HOOK', 'MICRO REWARD 1', 'MICRO REWARD 2', 'PAYOFF']
  if (lines.length !== headers.length) return null
  const before = parseUserScript(script)
  if (!before.hasMarkers || before.speed !== null || before.segments.length !== 4) return null
  for (const [i, line] of lines.entries()) {
    const m = /^([A-Z0-9 ]+)(?:\s*\([^)]*\))?:\s*\[Pexels:\s*([^\[\]]+)\]\s*([^\[\]]+)$/i.exec(line)
    const { pexelsQuery, voiceover } = before.segments[i]
    if (!m || m[1].trim().toUpperCase() !== headers[i] || !pexelsQuery || !voiceover ||
        m[2].trim() !== pexelsQuery || m[3].trim() !== voiceover) return null
  }
  const [start, a, b, end] = before.segments
  const middle = {
    voiceover: a.voiceover + ' ' + b.voiceover,
    pexelsQuery: [...new Set([a.pexelsQuery, b.pexelsQuery])].join(', '),
  }
  const shots = [start, middle, end]
  const output = [lines[0], 'MICRO REWARD 1: [Pexels: ' + middle.pexelsQuery + '] ' + middle.voiceover, lines[3]].join('\n\n')
  const after = parseUserScript(output)
  const plan = splitScriptToScenes(output)
  if (after.narration !== before.narration || after.segments.length !== 3 || plan.length !== 3) return null
  if (shots.some((s, i) => s.voiceover !== after.segments[i].voiceover ||
      s.pexelsQuery !== after.segments[i].pexelsQuery || plan[i].narration !== s.voiceover)) return null
  return output
}

/** A delayed plan for another draft can have the same scene count. */
export function planMatchesScript(script: string, scenes: ReadonlyArray<{ narration: string; sceneNumber: number }>): boolean {
  const normalize = (s: string) => s.normalize('NFKC').trim().replace(/\s+/gu, ' ')
  const lines = splitScriptToScenes(script)
  return lines.length > 0 && scenes.length === lines.length && scenes.every((scene, i) =>
    scene.sceneNumber === i + 1 && typeof scene.narration === 'string' &&
    normalize(scene.narration) === normalize(lines[i].narration))
}
