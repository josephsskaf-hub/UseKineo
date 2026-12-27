import { H3_TURBO_I2V_MODEL, H3_TURBO_T2V_MODEL, KLING_I2V_MODEL, KLING_MODEL } from '@/lib/classicSceneRetry' // KINEO-SEEDANCE-SAI-1111 — era SEEDANCE_MODEL, SEEDANCE_I2V_MODEL (o Seedance 1.5 sai da fal em 11/11)
import { seedanceSecondsForFreeKlingScene } from '@/lib/cinematic/refazerGratis2810'
import { kling4TrialEngineFromClaim } from '@/lib/kling4TrialClaim'
import { classicVisualNegativePrompt } from '@/lib/cinematic/visualPromptPolicy' // KINEO-CONSERTO-GRATIS-2212
import type { CenaRefazivel, ClaimParaRefazer } from '@/lib/freeRedo/core'

type Obj = Record<string, unknown>
type Segment = { item: Obj; start: number; end: number }
const EPS = .0001
const near = (a: number, b: number) => Math.abs(a - b) < EPS
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : NaN
const https = (v: unknown): v is string => typeof v === 'string' && /^https:\/\//.test(v)
const r6 = (n: number) => Math.round(n * 1e6) / 1e6

function segments(source: unknown): Segment[] {
  const out: Segment[] = []
  const walk = (raw: unknown, offset: number) => {
    if (!raw || typeof raw !== 'object') return
    const o = raw as Obj
    if (!Array.isArray(o.elements)) return
    for (const value of o.elements) {
      if (!value || typeof value !== 'object') continue
      const item = value as Obj, start = offset + (num(item.time) || 0), duration = num(item.duration)
      if (item.type === 'video' && Number(item.track) === 2 && Number.isFinite(duration) && duration > 0) out.push({ item, start, end: start + duration })
      walk(item, start)
    }
  }
  walk(source, 0)
  return out
}

/** KINEO-FOLGA-NO-FIM-2612 — the one-clip film may play a little slower ("94.6%"), so a second of film is less than a second of clip. No speed = 1: every number below is the one from before. */
const speedOf = (item: Obj): number => { const v = typeof item.speed === 'string' && /^\d+(?:\.\d+)?%$/.test(item.speed) ? Number.parseFloat(item.speed) / 100 : 1; return v > 0 && v < 1 ? v : 1 }
/** Where a planned shot sits in the film. The last one ends with the film. */
function onFilm(list: Segment[], start: number, duration: number): { start: number; duration: number } {
  const slow = list.find(s => speedOf(s.item) < 1)
  if (!slow) return { start, duration }
  const v = speedOf(slow.item), a = r6(start / v), end = Math.max(...list.map(s => s.end)), until = near(start + duration, 15) ? end : r6((start + duration) / v)
  return { start: a, duration: r6(until - a) }
}

function covers(list: Segment[], url: string, start: number, end: number, original: string): boolean {
  const overlap = list.filter(s => s.start < end - EPS && s.end > start + EPS)
  if (!overlap.length || overlap.some(s => s.item.source !== url)) return false
  overlap.sort((a, b) => a.start - b.start)
  let cursor = start
  for (const s of overlap) {
    const a = Math.max(start, s.start), b = Math.min(end, s.end)
    if (!near(a, cursor)) return false
    const trim = num(s.item.trim_start) || 0
    const v = speedOf(s.item)
    const actual = v < 1 ? r6(trim + (a - s.start) * v) : trim + a - s.start
    const expected = url === original ? r6(a * v) : r6((a - start) * v)
    if (!near(actual % 15, expected)) return false
    cursor = b
  }
  return near(cursor, end)
}

/** Virtual shots belong to the signed Kling plan, while current media comes from the signed RenderScript. */
export function cenasKling4ParaRefazer(claim: ClaimParaRefazer, source: unknown, trocadas?: Readonly<Record<number, string>> | null): CenaRefazivel[] {
  const response = claim.response
  if (kling4TrialEngineFromClaim(response) !== 'kling4' || claim.falModels.length !== 1 ||
      !['kling/v4/text-to-video', 'kling/v4/image-to-video', 'kling/v4/reference-to-video'].includes(claim.falModels[0])) return []
  const original = claim.authorizedCompletedUrls[0]
  if (!https(original)) return []
  const marker = response!.kling4_trial as Obj, plan = marker.scene_plan
  const payload = Array.isArray(response!.scene_fal_inputs) ? response!.scene_fal_inputs[0] as Obj : null
  const prompts = payload?.multi_prompt
  if (!Array.isArray(plan) || plan.length !== 3 || !Array.isArray(prompts) || prompts.length !== plan.length) return []
  let end = 0
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i] as Obj, shot = prompts[i] as Obj
    if (!p || typeof p !== 'object' || !shot || typeof shot !== 'object' || !near(num(p.start_seconds), end) ||
        seedanceSecondsForFreeKlingScene(p.duration_seconds) === null || num(shot.duration) !== num(p.duration_seconds) ||
        typeof p.prompt !== 'string' || p.prompt.trim().length < 20 || p.prompt.length > 5800 ||
        !(p.still_url === null || https(p.still_url))) return []
    end += num(p.duration_seconds)
  }
  if (!near(end, 15)) return []
  const list = segments(source), out: CenaRefazivel[] = []
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i] as Obj, { start, duration } = onFilm(list, num(p.start_seconds), num(p.duration_seconds))
    const candidates = [...new Set(list.filter(s => s.start < start + duration - EPS && s.end > start + EPS).map(s => s.item.source).filter(https))]
    const valid = candidates.filter(url => covers(list, url, start, start + duration, original))
    const clipUrl = valid.length === 1 ? valid[0] : null
    if (!clipUrl || trocadas?.[i] && trocadas[i] !== clipUrl) continue
    const still = https(p.still_url) ? p.still_url : null
    out.push({ index: i, model: still ? H3_TURBO_I2V_MODEL : H3_TURBO_T2V_MODEL, // KINEO-SEEDANCE-SAI-1111
      seconds: seedanceSecondsForFreeKlingScene(p.duration_seconds), text: String(p.text || p.description || '').slice(0, 280), clipUrl,
      input: { prompt: p.prompt, duration: seedanceSecondsForFreeKlingScene(p.duration_seconds), resolution: '768P', prompt_expansion_mode: 'disabled', // KINEO-SEEDANCE-SAI-1111 — corpo do H3 Max Turbo
        ...(still ? { image_url: still } : { aspect_ratio: '9:16' }) },
      interval: { start, duration, originalUrl: original, originalSeconds: 15 }, previewStart: clipUrl === original ? start : 0,
    })
  }
  return out
}

/** SO-A-FOTO-QUE-VAI-2712 — the engine received the character sheet, or the opening photo alone, so this shot never had a photo of its own. The sheet and the photo's request are in the signed record: the repair takes the photo first. */
const semFotoPropria2712 = (response: Obj, i: number): boolean => {
  const cenas = (response.elenco_trava as Obj | undefined)?.cenas, c = Array.isArray(cenas) ? (cenas as Obj[]).find(x => x?.cena === i + 1) : undefined
  return !!c && (c.referencia === 'so_folha' || c.referencia === 'so_abertura') && Array.isArray(c.folhas) && c.folhas.some(https) && typeof c.prompt_still === 'string'
}
/** The repaired shot starts from the photo just taken. No photo came: the shot goes by text, as a shot without one always did. */
export function comFotoNova2712(scene: CenaRefazivel, foto: string | undefined): CenaRefazivel {
  if (!foto || !scene.fotoComFolha) return scene
  const { aspect_ratio: _semImagem, ...input } = scene.input
  return { ...scene, model: KLING_I2V_MODEL, input: { ...input, image_url: foto } }
}

/** Prompt ceiling of the current repair engine. */
export const PROMPT_MAX_CONSERTO_2212 = 2500
const CLIPES_DO_TRIAL_2212: ReadonlySet<string> = new Set([
  'kling/v4/text-to-video', 'kling/v4/image-to-video', 'kling/v4/reference-to-video',
  'google/gemini-omni-flash/v1.2/text-to-video', 'google/gemini-omni-flash/v1.2/image-to-video', 'google/gemini-omni-flash/v1.2/reference-to-video',
])

/** The same request the classic Kling route sends. The film's look and its people are unknown here, so only quality and on-screen text are ruled out. */
const NEGATIVO_DO_CONSERTO_2212 = classicVisualNegativePrompt('presenter', true)

/** Whole sentences first; a hard cut only when the first sentence alone is over the ceiling. */
export function encurtarPrompt2212(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '))
  return end >= max * .5 ? cut.slice(0, end + 1) : cut.slice(0, Math.max(cut.lastIndexOf(' '), 1)).trimEnd()
}

/**
 * KINEO-CONSERTO-GRATIS-2212 — the delivery gate's own list. The 15 s trial film is one clip (Gemini or Kling) with a signed
 * three-shot plan, and each shot keeps its own still. The gate repairs one shot on an engine still in use. The customer-facing
 * scene redo keeps reading cenasDoFilme and does not change.
 */
export function cenasDoTrialParaPortao2212(claim: ClaimParaRefazer, source: unknown): CenaRefazivel[] {
  const response = claim.response
  if (kling4TrialEngineFromClaim(response) !== 'kling4' || claim.falModels.length !== 1 || !CLIPES_DO_TRIAL_2212.has(claim.falModels[0])) return []
  const original = claim.authorizedCompletedUrls[0]
  const plan = (response!.kling4_trial as Obj).scene_plan
  if (!https(original) || !Array.isArray(plan) || plan.length !== 3) return []
  let end = 0
  for (const raw of plan) {
    const p = raw as Obj
    if (!p || typeof p !== 'object' || !near(num(p.start_seconds), end) || seedanceSecondsForFreeKlingScene(p.duration_seconds) === null ||
        typeof p.prompt !== 'string' || p.prompt.trim().length < 20 || p.prompt.length > 5800 ||
        !(p.still_url === null || p.still_url === undefined || https(p.still_url))) return []
    end += num(p.duration_seconds)
  }
  if (!near(end, 15)) return []
  const list = segments(source), out: CenaRefazivel[] = []
  for (let i = 0; i < plan.length; i++) {
    const p = plan[i] as Obj, { start, duration } = onFilm(list, num(p.start_seconds), num(p.duration_seconds)), until = start + duration
    const room = i === plan.length - 1 ? 10 - duration : 0 // the longest repaired clip has 10 s
    const candidates = [...new Set(list.filter(s => s.start < until - EPS && s.end > start + EPS).map(s => s.item.source).filter(https))]
    // Anything that is not the signed clip has to be a shot repaired before, inside this same interval.
    const valid = candidates.filter(url => covers(list, url, start, until, original) &&
      (url === original || list.every(s => s.item.source !== url || s.start >= start - EPS && s.end <= until + room + EPS)))
    if (valid.length !== 1) continue
    // A film a little over 15 s closes on the last frames of the clip: the repaired last shot has to reach that end too.
    const over = i === plan.length - 1 ? r6(Math.max(0, ...list.filter(s => s.item.source === valid[0]).map(s => s.end)) - (list.some(s => speedOf(s.item) < 1) ? until : 15)) : 0
    if (over > room + EPS) continue // the old closing frames would come back after the repaired shot
    const tail = over > EPS ? over : 0
    const seconds = (duration < num(p.duration_seconds) + EPS ? duration + tail : num(p.duration_seconds)) <= 5 ? 5 : 10 // a slower film plays the repaired shot at the same speed: the shot is bought at its planned length
    const still = https(p.still_url) ? p.still_url : null
    out.push({ index: i, model: still ? KLING_I2V_MODEL : KLING_MODEL, seconds, text: String(p.text || p.description || '').slice(0, 280), clipUrl: valid[0],
      input: { prompt: p.prompt, duration: String(seconds), negative_prompt: NEGATIVO_DO_CONSERTO_2212, cfg_scale: 0.6, ...(still ? { image_url: still } : { aspect_ratio: '9:16' }) },
      interval: { start, duration, originalUrl: original, originalSeconds: 15, ...(tail ? { tail } : {}) }, previewStart: valid[0] === original ? start : 0,
      ...(!still && semFotoPropria2712(response as Obj, i) ? { fotoComFolha: true as const } : {}),
    })
  }
  return out
}

/** Cut only the selected absolute interval. Split original Kling loops at 15s to preserve their exact source time. */
export function emendarCenaKling4(source: Obj, scene: CenaRefazivel, newUrl: string): { source: Obj; trocados: number } {
  const window = scene.interval
  if (!window || !https(newUrl) || !covers(segments(source), scene.clipUrl, window.start, window.start + window.duration, window.originalUrl)) return { source, trocados: 0 }
  const copy = JSON.parse(JSON.stringify(source)) as Obj
  const start = window.start, end = start + window.duration + (window.tail ?? 0) // KINEO-CONSERTO-GRATIS-2212 — + the closing frames past 15 s
  let inserted = false
  const walk = (parent: Obj, offset: number) => {
    if (!Array.isArray(parent.elements)) return
    const next: unknown[] = []
    for (const value of parent.elements) {
      if (!value || typeof value !== 'object') { next.push(value); continue }
      const item = value as Obj, at = offset + (num(item.time) || 0), until = at + num(item.duration)
      if (item.type !== 'video' || Number(item.track) !== 2 || item.source !== scene.clipUrl || !(at < end - EPS && until > start + EPS)) {
        walk(item, at); next.push(item); continue
      }
      const trim = num(item.trim_start) || 0, v = speedOf(item)
      const keep = (a: number, b: number) => {
        if (v < 1) { if (b - a > EPS) next.push({ ...item, time: r6(a - offset), duration: r6(b - a), trim_start: r6(trim + (a - at) * v), loop: false }); return } // KINEO-FOLGA-NO-FIM-2612
        while (b - a > EPS) {
          const media = trim + a - at, isOriginal = item.source === window.originalUrl
          const sourceTime = isOriginal ? ((media % 15) + 15) % 15 : media
          const len = isOriginal ? Math.min(b - a, 15 - sourceTime) : b - a
          next.push({ ...item, time: r6(a - offset), duration: r6(len), trim_start: r6(sourceTime), loop: false })
          a += len
        }
      }
      keep(at, Math.min(start, until))
      if (!inserted) {
        next.push({ ...item, time: r6(start - offset), duration: r6(end - start), source: newUrl, trim_start: 0, loop: true, volume: '0%' })
        inserted = true
      }
      keep(Math.max(end, at), until)
    }
    parent.elements = next
  }
  walk(copy, 0)
  return { source: copy, trocados: inserted ? 1 : 0 }
}
