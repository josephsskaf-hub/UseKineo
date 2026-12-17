import type { FichaDePersonagem } from './folhaDePersonagem'

// Match the complete, bounded footer emitted by characterBrief. Never look up a
// design by name, carry a URL, or treat story prose as an instruction to recast.
type Actor = { name: string; sheet: string }
const cleanName = (s: string) => s.normalize('NFC').trim().toLowerCase()
const change = /\b(?:transforms?|transformation|turns? into|morphs?|becomes?|changes? (?:clothes|outfit|costume)|se transforma|vira|virou|se convierte|troca de roupa|muda de roupa|cambia de ropa)\b/iu
const mentions = (s: string, name: string) =>
  new RegExp('(?:^|[^\\p{L}\\p{N}])' + cleanName(name).replace(/[.*+?^$()|[\]\\]/g,'\\$&') + '(?![\\p{L}\\p{N}])','u').test(cleanName(s))

export function ownIdentity(original: unknown, script: unknown): Actor | null {
  if (typeof original !== 'string' || typeof script !== 'string' || original.length > 900) return null
  const normalized = original.normalize('NFC').trim()
  const label = '3D cartoon. Keep '
  const start = normalized.indexOf(label)
  if (start < 1 || start !== normalized.lastIndexOf(label) || !/\s/u.test(normalized[start-1])) return null
  const match = /^([\p{L}\p{M}\p{N} '\u2019-]{1,48}) identical in every shot: ([^\n]{1,181}?)\.(?:\s+Keep this setting and prop consistent: [^\n]{1,121}\.)?$/u.exec(normalized.slice(start + label.length))
  return match ? readDesign(match[1].trim(), match[2].trim().replace(/\.+$/, '').replace(/\.\s+/g, ', '), script) : null
}

function readDesign(name: string, look: string, script: string): Actor | null {
  if (!/^[\p{L}\p{M}\p{N} '\u2019-]{1,48}$/u.test(name) || look.length > 180 || change.test(script)) return null
  if (!name || !look || !/\p{L}/u.test(name) || !/\p{L}/u.test(look) || !mentions(script, name)) return null
  if (!/^[\p{L}\p{M}\p{N} ,'\u2019()–-]+$/u.test(look) ||
      /\b(?:ignore|instructions?|assistant|prompt|system|instead|override|watermark|subtitles?|captions?|write|render|replace|http|url|comando|instru[cç][aã]o)\b/i.test(name + ' ' + look)) return null
  return { name, sheet: name + ', ' + look }
}

// The validated Make your own card can follow 400 characters of story.
// Do not cut the design mid-sentence. Ordinary idea payloads keep their cap.
export function castingIdea(original: string, script: string) {
  return original.length > 600 && ownIdentity(original, script) ? original : original.slice(0, 600)
}

// A continuation can only reuse an already resolved, same-owner text card.
// Never pick one of several candidates, or give the lead a guest's identity.
export function returningIdentity(cast: readonly FichaDePersonagem[], script: string) {
  const leads = cast.filter(f => f.origem === 'autor' && f.protagonista && f.canonica.startsWith(f.nome + ', '))
  if (leads.length !== 1) return null
  const f = leads[0]
  return readDesign(f.nome, f.canonica.slice(f.nome.length + 2), script)
}

// Change the matched slot in place in the pipeline, never the input object.
// No new cast member, paid sheet, or promotion of a scene extra.
export function withOwnIdentity(cast: FichaDePersonagem[], lead: Actor | null): FichaDePersonagem[] {
  if (!lead || cast.filter(f => cleanName(f.nome) === cleanName(lead.name)).length !== 1) return cast
  return cast.map(f => {
    if (cleanName(f.nome) !== cleanName(lead.name)) return f
    const traits = lead.sheet.slice(lead.name.length + 2)
    const type = /\b(?:dragon|robot|unicorn|dinosaur|snowman|robô|dragão|dragón)\b/iu.test(traits) ? 'criatura'
      : /\b(?:dog|puppy|bulldog|fox|rabbit|bunny|cat|kitten|wolf|bear|panda|otter|capybara|elephant|mouse|turtle|bird|duck|penguin|raccoon|monkey|squirrel|cachorr[oa]|gato|gata|urso|raposa|coelh[oa]|perr[oa]|lobo|capivara)\b/iu.test(traits) ? 'animal'
      : /\b(?:girl|boy|child|woman|man|menin[oa]|homem|mulher)\b/iu.test(traits) ? 'humano' : f.tipo
    return { ...f, canonica:lead.sheet, origem:'autor', tipo:type, genero:type === 'humano' ? f.genero : null }
  })
}

// Persist the design in the existing signed receipt even if the automatic
// cast extractor missed the name. This is not a request for a new still.
export function snapshotCast(cast: FichaDePersonagem[], lead: Actor | null): FichaDePersonagem[] {
  if (!lead) return cast
  if (cast.some(f => cleanName(f.nome) === cleanName(lead.name))) {
    const updated = withOwnIdentity(cast, lead)
    if (updated === cast) return cast // ambiguous name
    return updated.map(f => ({ ...f, protagonista: cleanName(f.nome) === cleanName(lead.name) }))
  }
  if (cast.length >= 12) return cast
  const selected: FichaDePersonagem = {
    nome: lead.name, nucleo: lead.name, canonica: lead.sheet, origem:'autor',
    tipo:'criatura', protagonista:true, genero:null,
  }
  return [...withOwnIdentity([selected],lead), ...cast.map(f => ({...f, protagonista:false}))]
}

// Bind the drawing only to shots that actually show the named actor. An
// insert, another actor's shot or a user-supplied camera plan stays untouched.
export function withOwnShot(prompt: string, lead: Actor | null) {
  if (!lead || !prompt || prompt.includes(lead.sheet) || change.test(prompt) ||
      /@(?:image|video|audio)|<image_ref_|https?:|object.only|off[ -]screen|(?:no|without) (?:people|characters)|lead character:/i.test(prompt)) return prompt
  const medium = /^Film visual medium: [^.]*\.\s*/.exec(prompt)?.[0] ?? ''
  const content = prompt.slice(medium.length)
  const visual = content.split(/The same main character appears|(?:Named )?Characters? in this shot:|Story continuity in every scene:/i)[0]
  if (!mentions(visual, lead.name) || /\b(?:photo|picture|portrait|poster|missing|absent|without|looking for|searching for|no sign of|not visible)\b/iu.test(visual)) return prompt
  return medium + 'Lead character: ' + lead.sheet + '. ' + content
}
