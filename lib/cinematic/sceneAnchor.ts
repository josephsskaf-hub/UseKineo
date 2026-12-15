// Anchor one explicit door. Unknown, multiple, negated or transforming doors
// are deliberately ineligible. User text is never copied into a visual prompt.
const gate = /\b(?:door|porta|puerta|porte|tur)\b/g
const unsure = /\b(?:another|other|second|two|new|not|never|no longer|moves?|changes?|turns into|becomes?|different|dream|imagine|instead|hidden behind|outra|otra|segunda|nova|nueva|duas|dos|nao|nunca|muda|vira|ou|or|cambia|aparece en otro|deux|andere|nicht|zwei|altra|due|non|sin|sem|unless|if|talvez)\b|[?"“”]/i
const root = /\b(?:door (?:set |carved |hidden )?(?:in|on|into) (?:the |an? )?(?:oak tree|tree trunk|tree|oak|trunk)|porta (?:na arvore|no tronco|nel tronco|sull'albero)|puerta en el (?:arbol|tronco)|porte dans (?:l'arbre|le tronc)|tur im (?:baum|stamm))\b/
const floor = /\b(?:door (?:set |hidden )?(?:in|on) (?:the |a )?(?:floor|ground)|porta (?:no chao|no piso|nel pavimento)|puerta en el (?:suelo|piso)|porte dans le sol|tur im boden)\b/
const norm = (v:string) => v.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/’/g,"'").replace(/\s+/g,' ')
export function doorAnchor(value:string) {
  const text = norm(value)
  if (/\b(?:no door|no hay|no es|keine?|pas de|ne .* pas|nessuna|jamais|ni une|ni una)\b/.test(text)) return
  if (unsure.test(text) || text.match(gate)?.length !== 1) return
  if (root.test(text)) return 'tree'
  if (floor.test(text)) return 'floor'
}
export function conflictingDoor(idea:string, script:string) {
  const expected = doorAnchor(idea)
  if (!expected || unsure.test(norm(script))) return false
  const places = script.split(/[.!;\n]/).map(doorAnchor).filter(Boolean)
  return places.some(p => p !== expected)
}

export function alignDoor(shot:string, spoken:string) {
  const place = doorAnchor(spoken)
  const seen = doorAnchor(shot)
  if (!place || !seen || place === seen || /(?:@|https?:|[<>]|\b(?:sign|caption|quote|text|reading|written|dialogue)\b)/i.test(shot)) return shot
  // Only change a single terminal place phrase. Keep the subject, camera and action.
  const target = place === 'tree' ? 'in the tree trunk' : 'in the floor'
  return shot.replace(/\b(door) (?:on|in) (?:the |a )?(?:ground|floor|tree trunk|tree|oak|trunk)(?=[.!]?$)/i,'$1 '+target)
}
