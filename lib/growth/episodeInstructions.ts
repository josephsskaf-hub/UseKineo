import { directionFromLine } from './filmDirections'

export const CAST = 'Keep the same characters (same names, same species, same look) in the same world and tone. A new hook, new events and a fresh payoff; do not repeat what already happened.'
export const STORY = 'Stay on the same subject: if it is a story, keep the same characters in the same world; if it is factual, take the next angle. A new hook and a fresh payoff; do not repeat what the previous episode already said.'
export const SUBJECT = 'Stay on the same subject and take the next angle of it. A new hook, new facts and a fresh payoff; do not repeat what the previous episode already said.'
export const FALLBACK = 'Keep the same characters (same names, same look), the same world and the same tone. A new hook and new events; do not repeat what already happened.'

// Há links anteriores à correção. Reconheça só as duas linhas inteiras, nunca um trecho livre.
export const STORY_ENDINGS: ReadonlySet<string> = new Set([STORY, SUBJECT, ...[STORY, SUBJECT].map(line => line.replace('the previous episode', 'episode 1'))])
const endings = new Set([CAST, ...STORY_ENDINGS])

// Só a moldura literal do Studio. Título, ficha, falas, desfecho e qualquer edição continuam na história.
export function episodeStory(idea: string): string {
  if (!idea.startsWith('Episode ') && !idea.startsWith('Next episode of my series "')) return idea
  const lines = idea.split('\n')
  if (directionFromLine(lines.at(-1))) lines.pop()
  const ending = lines.at(-1)?.startsWith('Previous ending: ') ? lines.pop() : undefined
  const last = lines.at(-1)
  if (lines.length === 1 && last?.startsWith('Next episode of my series "') && last.endsWith('". ' + FALLBACK)) {
    lines[0] = last.slice('Next episode of my series "'.length, -FALLBACK.length - 3)
  } else {
    const header = /^Episode (?:[2-9]|[1-9]\d+) of my series(?: "([^"]*)")?\.$/.exec(lines[0])
    if (!header || !last || !endings.has(last)) return idea
    lines[0] = header[1] ?? ''
    lines.pop()
  }
  if (ending) lines.push(ending)
  return lines.join('\n')
}
