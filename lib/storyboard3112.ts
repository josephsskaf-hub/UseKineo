import { parseUserScript } from './scriptParser'

// Only spoken text from the approved script. Keep the last beat for the film.
function beats3112(script: string) {
  if (!script.trim()) return []
  const { segments, narration } = parseUserScript(script)
  const beats = segments.length > 1 ? segments.map(s => s.voiceover) :
    narration.split(/(?<=[.!?。！？؟।])\s+|\n+/u)
  return beats.map(text => text.trim()).filter(Boolean)
}

function shortCard(text: string) {
  const first = text.match(/^[^.!?。！？؟।]+[.!?。！？؟।]?/u)?.[0] ?? text
  const words = first.trim().split(/\s+/u)
  const short = words.slice(0, 8).join(' ')
  const chars = Array.from(short)
  return chars.length > 56 ? chars.slice(0, 55).join('') + '…' : short + (words.length > 8 ? '…' : '')
}

export function storyboard3112(script: string) {
  const open = beats3112(script)
  return open.slice(0, Math.min(4, Math.max(1, open.length - 1))).map(shortCard)
}

/** The first words of the last line. The rest belongs to the film. */
export function comecoDoFinal3112(last: string) {
  const words = last.trim().split(/\s+/u), signs = Array.from(last.trim())
  const opening = words.length > 1 ? words.slice(0, Math.min(5, words.length - 1)).join(' ')
    : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(last) ? signs.slice(0, Math.min(8, Math.floor(signs.length / 2))).join('') : ''
  return (opening ? Array.from(opening).slice(0, 40).join('') : '') + '…'
}

export function middleCards3112(script: string) {
  const beats = beats3112(script)
  const last = beats.pop() ?? ''
  return { cards: beats.map(shortCard), ending: comecoDoFinal3112(last) }
}

type Step = { moment: 'scene3' | 'line2' | 'ending' | 'portrait' | 'scene2'; scene: number; text: string; photo: 0 | 1 | 2 }
export function middleStep3112(seconds: number, board: ReturnType<typeof middleCards3112>, shown: readonly number[], next: boolean, motion: boolean, portrait: boolean, second: boolean): Step | null {
  if (seconds < 75 || motion) return null
  const { cards, ending } = board
  const slot = Math.floor((seconds - 97) / 22)
  const interleave = portrait || second
  const scenes = cards.map((_, i) => i).filter(i => i >= 2 && !shown.includes(i))
  const pair = interleave ? Math.floor(slot / 2) : slot
  const index = scenes[pair]
  const still = (scene: 1 | 2): Step => ({
    moment: scene === 1 ? 'portrait' : 'scene2', scene, text: cards[scene - 1] || '',
    photo: (scene === 1 ? portrait : second) ? scene : 0,
  })
  // Without a picture of its own, the second scene opens as a card.
  if (seconds < 97) return portrait && !second && cards[1] ? still(2) : null
  if (index !== undefined) {
    if (interleave && slot % 2 === 1) return still(portrait && (!second || pair % 2 === 0) ? 1 : 2)
    return { moment: 'scene3', scene: index + 1, text: cards[index], photo: 0 }
  }
  const after = slot - scenes.length * (interleave ? 2 : 1)
  if (next && after === 0) return { moment: 'line2', scene: 2, text: portrait ? '' : cards[1], photo: portrait ? 1 : 0 }
  const tail = after - Number(next)
  if (tail === 0) return { moment: 'ending', scene: cards.length + 1, text: ending, photo: 0 }
  return still(tail % 2 === 1 ? 1 : 2)
}
