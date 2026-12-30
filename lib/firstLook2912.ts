type Rollout = 'public' | 'internal' | 'off'
export const ESTREIA_NA_HORA_2912: Rollout = 'internal'
export const enabled = (internal: boolean, mode: Rollout = ESTREIA_NA_HORA_2912) =>
  mode === 'public' || mode === 'internal' && internal

export const CHECK_LIMIT_MS = 10_000
type Check = { veredito: string; ms: number; usd: number }
export type Cut = { time: number; duration: number; trim: number; rate: number }
export type Sound = {
  source: string; time: number; duration: number; trim: number; volume: number
  loop: boolean; fadeIn: number; fadeOut: number
}
export type Layer = {
  type: 'shape' | 'text'; track: number; time: number; duration: number
  text?: string; x: string; y: string; y_anchor?: string; width: string
  font_family?: string; font_size?: number; font_weight?: string; text_direction?: 'rtl'
  line_height?: string; fill_color: string; background_color?: string
  blend_mode?: 'multiply' | 'screen'
}
export type Film = {
  clip: string; width: number; height: number; duration: number
  cuts: Cut[]; audio: Sound[]; layers: Layer[]; checkMs: number; checkUsd: number
}

function fraction(value: unknown) {
  return typeof value === 'string' && value.endsWith('%') ? Number(value.slice(0, -1)) / 100 : NaN
}

// Project only the accepted RenderScript. Never trust a second list of browser URLs,
// or send the frame evidence, prompts or provider metadata to the player.
export function firstLook(source: Record<string, unknown>, clip: string, marked: boolean, check: Check | null): Film | null {
  if (!check || check.veredito !== 'limpo' || !(check.ms >= 0 && check.ms <= CHECK_LIMIT_MS)) return null
  const width = Number(source.width), height = Number(source.height), duration = Number(source.duration)
  if (!Array.isArray(source.elements) || !(width > 0 && height > 0 && duration > 0)) return null
  const cuts: Cut[] = [], audio: Sound[] = [], layers: Layer[] = []
  for (const e of source.elements) {
    if (!e || !(e.duration > 0) || !Number.isFinite(e.time)) return null
    const { time, duration, track } = e
    const trim = Number(e.trim_start ?? 0)
    if (e.type === 'video') {
      const rate = fraction(e.speed ?? '100%')
      if (e.source !== clip || e.volume !== '0%' || !(rate > 0) || e.loop || track !== 2) return null
      cuts.push({ time, duration, trim, rate })
    } else if (e.type === 'audio') {
      const volume = fraction(e.volume)
      if (!e.source || !(volume >= 0) || e.speed) return null
      audio.push({ time, duration, trim, source: e.source, volume, loop: !!e.loop,
        fadeIn: e.audio_fade_in ?? 0, fadeOut: e.audio_fade_out ?? 0 })
    } else if (e.type === 'text' || e.type === 'shape') {
      const { type, text, x, y, y_anchor, width, font_family, font_size, font_weight,
        text_direction, line_height, fill_color, background_color, blend_mode } = e
      layers.push({ type, track, time, duration, text, x, y, y_anchor, width, font_family,
        font_size, font_weight, text_direction, line_height, fill_color, background_color, blend_mode })
    } else return null // e.g. a custom brand image has not been checked
  }
  if (!cuts.length || cuts[0].time !== 0 || !source.elements.some(e => e.type === 'audio' && e.track === 4)) return null
  if (marked && !layers.some(e => e.track === 9 && e.text && e.time === 0 && e.duration >= duration)) return null
  return { clip, width, height, duration, cuts, audio, layers: layers.sort((a, b) => a.track - b.track),
    checkMs: check.ms, checkUsd: check.usd }
}

export function gainAt(s: Sound, time: number) {
  const t = time - s.time
  if (t < 0 || t >= s.duration) return 0
  return s.volume * Math.min(1, s.fadeIn ? t / s.fadeIn : 1, s.fadeOut ? (s.duration - t) / s.fadeOut : 1)
}

export function nextLook(data: { phase?: string; first_look_blocked?: boolean; refilming?: boolean; final_video_url?: string }) {
  if (data.first_look_blocked || data.phase === 'failed') return 'remove'
  if (data.phase === 'done') return data.final_video_url ? 'deliver' : 'remove'
  return data.refilming ? 'replay' : 'wait'
}

export const holdForLoop = (playing: boolean, hidden: boolean) => playing && !hidden
