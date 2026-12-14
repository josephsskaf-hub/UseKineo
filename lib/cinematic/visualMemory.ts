// Persist only unambiguous visible traits from the visual plan. No free text,
// inferred names or instructions from narration. The current shot controls presence.
const colors = 'red|blue|green|yellow|orange|purple|pink|white|black|brown|golden|silver|gray|grey|teal'
const actors = 'fox|wolf|dog|puppy|kitten|cat|rabbit|bunny|squirrel|bear|dragon|owl|bird|duck|penguin|capybara|robot'
const outfits = 'scarf|raincoat|coat|hat|jacket|backpack|satchel|collar|cape|sweater|dress|helmet'
const props = 'key|door|suitcase|umbrella|lantern|box|chest|compass|kite|ball|bicycle|boat|car|book'
const trait = new RegExp('\\b(' + colors + ') (?:wooden |little |tiny |small )?(' + actors + '|' + outfits + '|' + props + ')\\b', 'gi')
const change = /\b(?:changes?|changed|turns? into|turns? (?:red|blue|green|yellow|black|white)|transforms?|paints?|painted|removes?|takes? off|puts? on|swaps?|another|different|second|other|instead|without|muda|troca|tira|pinta|outr[oa]|cambia|quita|otr[oa])\b/i
const worn = new RegExp('\\b(keeper|sailor|baker|pilot|rider|child|girl|boy|woman|man|' + actors + ') (?:in|wearing|with) (?:a |an |the )?(' + colors + ') (' + outfits + ')\\b', 'gi')
function negated(noun: string, description: string): boolean {
  return new RegExp('\\b(?:not|never|no|without|neither|nor|except|missing|absent)\\b[^.,;]{0,24}\\b' + noun + '\\b', 'i').test(description)
}
export function recurringTraits(visuals: readonly string[], narration: string): string[] {
  if (visuals.length < 2 || change.test(narration) || visuals.some(s => change.test(s))) return []
  const candidates = new Map<string, Set<string>>()
  for (const s of [...visuals,narration]) {
    for (const [,color,noun] of s.toLowerCase().matchAll(trait)) {
      const set = candidates.get(noun) ?? new Set<string>()
      set.add(color)
      candidates.set(noun,set)
    }
  }
  const stable: string[] = []
  for (const [noun,set] of candidates) {
    if (set.size !== 1 || negated(noun,narration)) continue
    const word = new RegExp('\\b' + noun + '\\b', 'gi')
    const group = new RegExp('\\b(?:two|three|four|both|several|pair of)\\b[^.,;]{0,26}\\b' + noun + '\\b|\\b' + noun + '(?:s|es)\\b', 'i')
    if (group.test(narration) || visuals.some(v => group.test(v))) continue
    const mentions = visuals.filter(v => v.match(word))
    if (mentions.some(v => negated(noun,v) || v.match(word)!.length !== 1)) continue
    const item = [...set][0] + ' ' + noun
    const owners = new Set(Array.from(narration.toLowerCase().matchAll(worn))
      .filter(m => m[2] + ' ' + m[3] === item).map(m => m[1]))
    const owner = owners.size === 1 ? [...owners][0] : ''
    if (owner && !negated(owner,narration) && !new RegExp('\\b' + owner + 's\\b','i').test(narration) &&
        visuals.filter(v => new RegExp('\\b' + owner + '\\b','i').test(v)).length >= 2) {
      stable.push(owner + ' wearing ' + item)
    } else if (mentions.length >= 2 && owners.size <= 1) stable.push(item)
    if (stable.length >= 5) break
  }
  return stable
}
export function memoryForShots(traits: readonly string[], visuals: readonly string[]): string {
  const present = traits.filter(t => visuals.some(v => new RegExp('\\b' + (t.includes(' wearing ') ? t.split(' ')[0] : t.split(' ')[1]) + '\\b','i').test(v)))
  return present.length ? 'Keep these designs consistent only when present: ' + present.join(', ') + '. Maintain each design from its first appearance, including markings, scale and ownership unless explicitly changed. Do not add them to other shots.' : ''
}
