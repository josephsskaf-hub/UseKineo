// Only use the original transcription of the final TTS. Formatted captions
// may have been stretched, translated or built from the script alone.
type Word = { word: string; start: number; end: number }
type Timeline = { duration?: unknown; elements?: unknown }
const sane = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0
const tokens = (s: string) => s.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []

export function narrationEndCheck(
  timeline: Timeline, seconds: number, words: readonly Word[] | undefined, script: string,
): 'fits' | 'unverified' | 'at_risk' | 'missing_word' {
  const { duration, elements } = timeline
  if (!sane(duration) || !sane(seconds) || !Array.isArray(elements)) return 'unverified'
  // Multiple clips and edited narration are not on the original ASR clock.
  const tracks = elements.filter(el => el?.type === 'audio' && el.track === 4)
  const audio = tracks[0]
  if (tracks.length !== 1 || audio.time !== 0 || !sane(audio.duration) ||
      audio.trim_start || audio.speed || audio.loop) return 'unverified'
  const end = Math.min(duration, audio.duration)
  if (seconds <= end) return 'fits'
  if (!words?.length) return 'unverified'

  const tail: string[] = []
  let last: Word | undefined
  for (const w of words) {
    if (!w || typeof w.word !== 'string') return 'unverified'
    const parts = tokens(w.word)
    if (!parts.length) continue
    if (!Number.isFinite(w.start) || !sane(w.end) || w.start < 0 || w.start >= w.end ||
        w.end > seconds + 0.05 || (last && (last.start > w.start || last.end > w.end))) return 'unverified'
    last = w
    tail.push(...parts)
  }
  if (!last) return 'unverified'
  if (last.end <= end) return 'fits'
  // ASR can stretch a word over trailing silence. A partial overlap is a
  // diagnostic, never grounds by itself to cancel a film. Require a complete
  // missing word, timing margin and independent agreement with the script.
  if (last.start < end + 0.12 || last.end - last.start < 0.08 || tail.length < 3 ||
      tail.slice(-3).join(' ') !== tokens(script).slice(-3).join(' ')) return 'at_risk'
  return 'missing_word'
}

// Repair only a premature clip boundary, never stretch the voice or film.
// No extra render, no edited/slipped audio, no guessed timestamps.
export function restoreNarrationTail(timeline: Timeline, seconds: number, words: readonly Word[] | undefined, script: string): boolean {
  if (!sane(timeline.duration) || !sane(seconds) || seconds > timeline.duration) return false
  const verdict = narrationEndCheck(timeline, seconds, words, script)
  if (verdict !== 'missing_word' && verdict !== 'at_risk') return false
  const track = (timeline.elements as Record<string, unknown>[]).find(el => el?.type === 'audio' && el.track === 4)
  if (!track || !sane(track.duration) || track.duration >= seconds ||
      track.trim_duration != null || track.trim_end != null || track.fade_out != null || track.time !== 0) return false
  track.duration = seconds
  return true
}
