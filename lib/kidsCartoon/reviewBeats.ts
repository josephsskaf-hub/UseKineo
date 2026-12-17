// A short extract for review only. Never rewrite or submit this in place of the user's script.
export function cartoonBeats(script: string, seconds?: number) {
  const lines = script.trim().split(/(?<=[.!?])\s+|(?<=[。！？])\s*|\n+/u).filter(Boolean)
  // A short review can show every spoken sentence. Keep adjacent sentences
  // together rather than sampling and dropping an action in the middle.
  if (seconds === 15) {
    if (lines.length <= 3) return lines
    const cut = (i: number) => Math.round(i * lines.length / 3)
    return [0, 1, 2].map(i => lines.slice(cut(i), cut(i + 1)).join(' ').replace(/([。！？]) /gu, '$1'))
  }
  const story = lines.filter(line => !/[?？]$/.test(line) && !/\b(?:realized|realised|aprendeu|aprendió|learned)\b/i.test(line))
  const beats = story.length ? story : lines
  if (beats.length > 3 && /\b(?:giggles?|grins?|laughs?|smiles?|proud|sorriu|sorriem|orgulhos[oa]|sonri[oó]|orgullos[oa])\b/iu.test(beats.at(-1)!)) {
    beats.pop()
  }
  return beats.length <= 3 ? beats : [beats[0],beats[Math.floor(beats.length / 2)],beats[beats.length-1]]
}
