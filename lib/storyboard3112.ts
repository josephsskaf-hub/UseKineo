import { parseUserScript } from './scriptParser'

// Only spoken text from the approved script. Keep the last beat for the film.
export function storyboard3112(script: string) {
  if (!script.trim()) return []
  const { segments, narration } = parseUserScript(script)
  const beats = segments.length > 1 ? segments.map(s => s.voiceover) :
    narration.split(/(?<=[.!?。！？؟।])\s+|\n+/u)
  const open = beats.map(text => text.trim()).filter(Boolean)
  return open.slice(0, Math.min(4, Math.max(1, open.length - 1))).map(text => {
    const first = text.match(/^[^.!?。！？؟।]+[.!?。！？؟।]?/u)?.[0] ?? text
    const words = first.trim().split(/\s+/u)
    const short = words.slice(0, 8).join(' ')
    const chars = Array.from(short)
    return chars.length > 56 ? chars.slice(0, 55).join('') + '…' : short + (words.length > 8 ? '…' : '')
  })
}
