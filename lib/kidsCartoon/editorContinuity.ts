import { alignEditorBeats, designRole } from '../cinematic/cartoonShotContinuity'
import { reconcileShots } from '../cinematic/omni15Continuity'
import { semMolduraParaKling4 } from '../cinematic/cenaKling4'
import { FRASE_SO_BICHOS_0112 } from '../cinematic/elencoCanonico0112'
import { EDITOR_SHOT_OUTFIT } from '../cinematic/folhaDePersonagem'
import { NO_READABLE_TEXT_SUFFIX, textSafetySuffix } from '../cinematic/sceneStyle'
import { scriptVisualMarkers } from '../scriptParser'
import { ORDEM_DO_PROTAGONISTA } from '../filmes/filme15Elenco'
import { fraseDaAncora, KIDS_SAFE_SCENE_SUFFIX, KIDS_STYLE_ANCHOR, prefixoDoProtagonista, type AncoraDoDesenho, type KidsCharacter } from './kidsCartoon'

type EditorInput = {
  seconds: number
  literal: boolean
  allowMotion: boolean
  voice: unknown
  approved: unknown
  original: unknown
  plan: readonly unknown[]
  lines: readonly string[]
  lead: KidsCharacter
  anchor: AncoraDoDesenho
}

const spaces = (s: string) => s.normalize('NFC').trim().replace(/\s+/g, ' ')
const medium = (s: string) => /^Film visual medium: [^.]*\.\s*/.exec(s)?.[0] ?? ''

function cleanNarration(approved: string, original: unknown) {
  return ![approved, original].some(s => typeof s === 'string' &&
    (scriptVisualMarkers(s).length || /[\[\]{}<>@]|https?:|(?:^|\s)(?:camera|visual|shot|scene|b-roll|cena|plano|imagem|imagem de apoio|image)\s*\d*\s*:/i.test(s)))
}

// Approval of narration is scoped to this editor and this complete script.
// Never pass the wording to the planner or enable the general AI-plan path.
export function longEditorApproval(approved: unknown, original: unknown, catalogUrl?: string | null) {
  if (typeof approved !== 'string' || !approved.trim() || !cleanNarration(approved, original)) return
  const script = spaces(approved)
  if (original != null && (typeof original !== 'string' || spaces(original) !== script)) return
  return { catalogUrl, matches: (lines: readonly string[]) => spaces(lines.join(' ')) === script }
}

// In the dedicated editor "verbatim" protects the approved narration. The
// pictures are still generated unless the author supplied visual instructions.
// Never guess which beat owns an edit after a split, merge, trim or translation.
export function protectEditorCartoon15(shots: readonly string[], input: EditorInput) {
  const { seconds, literal, voice, approved, original, plan, lines, lead, anchor } = input
  if (seconds !== 15 || !literal || voice !== 'narrator' || typeof approved !== 'string' ||
      !Array.isArray(plan) || plan.length || (original != null && typeof original !== 'string') ||
      shots.length < 1 || shots.length > 6 || shots.length !== lines.length ||
      lines.some(s => typeof s !== 'string' || !s.trim()) || spaces(lines.join(' ')) !== spaces(approved)) return null
  if (!cleanNarration(approved, original)) return null

  // Strip only known server wrappers for matching. A stock foreground paragraph
  // was taking the entire short prompt allowance before a single action fit.
  const foreground = prefixoDoProtagonista(lead)
  const forcedLead = ORDEM_DO_PROTAGONISTA(lead.sheet)
  const continuity = fraseDaAncora(anchor) ?? ''
  const split = shots.map(shot => {
    let header = medium(shot)
    if (!shot.startsWith(foreground, header.length)) return null
    let body = shot.slice(header.length + foreground.length)
    const guests = /^Keep distinct designs: [^.]+\. /.exec(body)?.[0] ?? ''
    body = body.slice(guests.length)
    if (!body.startsWith(continuity)) return null
    body = body.slice(continuity.length)
    // The animals-only guard can precede the style header. Restore that
    // header to the front for the camera adapter and keep the guard intact.
    const animals = FRASE_SO_BICHOS_0112 + ' '
    const guard = body.startsWith(animals) ? animals : ''
    body = body.slice(guard.length)
    // Only unwrap the exact cast instruction for the same lead in front of
    // the server style header. The editor reattaches that design after matching
    // the action, except when both narration and picture show an object alone.
    const unwrap = !header && !guests && body.startsWith(forcedLead) && !!medium(body.slice(forcedLead.length))
    if (unwrap) body = body.slice(forcedLead.length)
    const nested = !header && (guard || unwrap) ? medium(body) : ''
    header += nested + guard
    body = body.slice(nested.length)
    if (!body.trim()) return null
    // Match on a copy with the stock camera and style instructions removed.
    // Only a single intact span can be edited in the real prompt.
    // A book or sign adds a second safety suffix. Strip it solely from the
    // matching copy. The untouched suffix in body remains in the real prompt.
    const sample = body.replace(KIDS_SAFE_SCENE_SUFFIX,'').replace(KIDS_STYLE_ANCHOR.suffix,'')
      .replace(textSafetySuffix(body),'')
    const clean = semMolduraParaKling4(sample, KIDS_STYLE_ANCHOR)
      .replace(NO_READABLE_TEXT_SUFFIX.slice(2),'').replace(/[\s,]+$/, '')
    const at = body.indexOf(clean)
    if (!clean || at < 0 || at !== body.lastIndexOf(clean)) return { header, guests, before:'', core:body, after:'' }
    return { header, guests, before:body.slice(0,at), core:clean, after:body.slice(at+clean.length) }
  })
  if (split.some(s => !s)) return null
  const role = split.some(s => s!.guests) ||
    /\b(?:both|two|twins|another|other|dois|duas|outro|outra|ambos|ambas|dos|otro|otra)\b/i.test(approved)
    ? undefined : designRole(lead.sheet)
  const cores = split.map(s => s!.core)
  const visuals = input.allowMotion === true ? reconcileShots(cores, lines, role ?? false) : cores
  // A separate idea may carry visual instructions absent from the narration.
  const confirmedScript = original == null || (typeof original === 'string' && spaces(original) === spaces(approved))
  const beats = alignEditorBeats(visuals, lines, lead.name, role, confirmedScript, input.allowMotion === true)
  // "The wolf opens the box" can yield "wolf opens the box" as the
  // object description. Do not repeat that action in subsequent shots.
  const stable = anchor.adjetivosObjeto.some(w => /^(?:opens|closes|lifts|lowers|picks|puts)$/.test(w))
    ? fraseDaAncora({ ...anchor, objeto: anchor.nucleoObjeto }) ?? '' : continuity
  // An outfit explicitly established at the opening can itself be the story
  // anchor. After a cut, fall back to that opening design for this lead only.
  const opening = beats[0].outfit
  const episodeOutfit = opening && opening.description === anchor.objeto ? opening : undefined
  const changedSheets = new Map<number, { sheet: string; outfit: string }>()
  const prompts = split.map((part, i) => {
    const { header, guests, before, after } = part!
    const { visual, onlyObject } = beats[i]
    const outfit = beats[i].outfit ?? episodeOutfit
    if (onlyObject && !guests) return header + before + visual + after
    // A deliberate wardrobe choice is local to this shot, never to the catalog.
    const sheet = outfit ? lead.sheet.replace(outfit.pattern, outfit.description) : lead.sheet
    if (outfit && sheet !== lead.sheet) changedSheets.set(i, {sheet, outfit: outfit.description})
    const lock = outfit && anchor.nucleoObjeto === outfit.garment
      ? fraseDaAncora({ ...anchor, objeto: null }) ?? '' : stable
    const pose = 'Lead character: ' + sheet + '. '
    const extra = (guests + lock).trim()
    const core = visual + (extra ? (/[.!?]$/.test(visual) ? ' ' : '. ') + extra : '')
    return header + pose + before + (after.startsWith(',') ? core.replace(/\.$/, '') : core) + after
  })
  // The paid path adds character sheets again after the camera pass. Apply
  // only our own per-shot replacement and leave guests and unrelated sheets alone.
  function sheetFor<T extends { nome: string; canonica: string }>(index: number, actor: T): T {
    const change = changedSheets.get(index)
    return change && actor.nome === lead.name && actor.canonica === lead.sheet
      ? { ...actor, canonica: change.sheet, [EDITOR_SHOT_OUTFIT]: change.outfit } : actor
  }
  return { prompts, sheetFor, preserveMotion: input.allowMotion !== true }
}
