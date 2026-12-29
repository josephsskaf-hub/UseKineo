// Story directions are editorial prompts, never generated previews or new footage.
export type FilmDirection = 'after' | 'detail' | 'reverse'
type Path = [string, string]
type Paths = [Path, Path, Path]
const standard: Paths = [
  ['The aftermath', 'Follow the first consequence of the ending.'],
  ['The hidden detail', 'Reveal what a detail in the last scene changes.'],
  ['Another angle', 'Follow the same event from the other side, then move forward.'],
]
const themes: [RegExp, Paths][] = [
  [/\b(?:paper boat|paper boats|barco de papel|barquito de papel)\b/i, [
    ['One more coin', 'Test how much weight the same boat can carry.'],
    ['The waterline', 'Show how the waterline changes as weight is added.'],
    ['A new shape', 'Fold a wider boat and compare the two designs.'],
  ]],
  [/\b(?:fox|raposa|zorr[oa])\b/i, [
    ['The way back', 'The fox retraces the path to help a lost friend.'],
    ['A tiny glow', 'A light under a leaf gives the fox a clue.'],
    ['The guide', 'See the fox through the eyes of a tiny guide.'],
  ]],
  [/\b(?:cat|kitten|gat[oa]|gatinh[oa]|gatit[oa])\b/i, [
    ['A second meow', 'The cat hears an answer from the next room.'],
    ['A loose thread', 'A thread caught on a paw leads to a secret.'],
    ['Under the table', 'Follow the same cat through a gap only it can see.'],
  ]],
  [/\b(ship|boat|sail|sea|ocean|barco|navio|mar|oceano)\b/i, [
    ['After the storm', 'The water goes still. What surfaces next?'],
    ['The signal', 'A second light answers from the water.'],
    ['Below the surface', 'Show the last moment from beneath the waves.'],
  ]],
  [/\b(train|station|railway|trem|tren|estação|estación)\b/i, [
    ['The last stop', 'The doors open at an unmarked platform.'],
    ['The ticket', 'The date on the ticket is tomorrow.'],
    ['Across the aisle', 'A reflection reveals what the passenger missed.'],
  ]],
  [/\b(stars?|astronaut|moon|mars|space|lua|luna|marte|astronauta)\b/i, [
    ['First contact', 'A reply comes back in a familiar voice.'],
    ['The coordinates', 'A tiny mark on the map points back home.'],
    ['From Earth', 'Show who received the final transmission.'],
  ]],
  [/\b(dogs?|pupp(?:y|ies)|cachorras?|cachorros?|perr[ao]s?)\b/i, [
    ['A familiar scent', 'The dogs pick up a trail at the last location.'],
    ['The paw print', 'A tiny paw print leads to a surprise.'],
    ['At ground level', 'Follow the smallest dog to a hidden discovery.'],
  ]],
  [/\b(keys?|door|chave|porta|llave|puerta)\b/i, [
    ['The first knock', 'A knock comes from the other side.'],
    ['The engraving', 'A tiny symbol on the lock begins to glow.'],
    ['Behind the door', 'Reveal what was waiting on the other side.'],
  ]],
]
export function filmDirections(title: string) {
  const paths = themes.find(([pattern]) => pattern.test(title))?.[1] ?? standard
  return (['after','detail','reverse'] as const).map((id, i) => ({ id, label: paths[i][0], idea: paths[i][1] }))
}
export function validDirection(value: unknown): value is FilmDirection {
  return value === 'after' || value === 'detail' || value === 'reverse'
}
export function matchDirection(value: unknown, idea: unknown) {
  if (!validDirection(value)) return null
  const index = ['after','detail','reverse'].indexOf(value)
  return [standard, ...themes.map(([, paths]) => paths)].find(paths => paths[index][1] === idea)?.[index][1] ?? null
}
const TAIL = ' Preserve the existing cast, appearance, locations and props. For factual topics use verified facts only, never invent events.'
export function directedIdea(base: string, idea: string, ending?: string | null) {
  const last = ending?.trim().split(/(?<=[.!?。！？])\s+|\n+/u).filter(Boolean).at(-1)?.trim().slice(-180).trim()
  const direction = 'This episode: ' + idea + TAIL
  const context = last ? '\nPrevious ending: ' + last : ''
  return base.slice(0, 1500 - direction.length - context.length - 1).trimEnd() + context + '\n' + direction
}
/** The card a directed line came from: only our own label and idea, never a line someone edited. */
export function directionFromLine(line: string | undefined): { label: string; idea: string } | null {
  if (!line?.startsWith('This episode: ') || !line.endsWith(TAIL)) return null
  const idea = line.slice('This episode: '.length, -TAIL.length)
  const path = [standard, ...themes.map(([, paths]) => paths)].flat().find(([, text]) => text === idea)
  return path ? { label: path[0], idea } : null
}
