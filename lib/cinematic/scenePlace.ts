// Recognise one concrete place at the edge of a clause. These are the only
// words this helper can add to a generated shot. Never pass through free prose.
const places = new Map<string, string>()
for (const entry of [
  'in the garden|no jardim|en el jardín|dans le jardin|im Garten',
  'in the park|no parque|en el parque|dans le parc|im Park',
  'in the forest|na floresta|no bosque|en el bosque|dans la forêt|im Wald',
  'in the kitchen|na cozinha|en la cocina|dans la cuisine|in der Küche',
  'in the bedroom|no quarto|en el dormitorio|dans la chambre|im Schlafzimmer',
  'in the living room|na sala de estar|en la sala de estar|dans le salon|im Wohnzimmer',
  'on the beach|na praia|en la playa|sur la plage|am Strand',
  'on the bridge|na ponte|en el puente|sur le pont|auf der Brücke',
  'near the tree|perto da árvore|cerca del árbol|près de l’arbre|près de l\'arbre|nahe dem Baum',
  'under the tree|debaixo da árvore|bajo el árbol|sous l’arbre|sous l\'arbre|unter dem Baum',
  'near the lake|perto do lago|cerca del lago|près du lac|nahe dem See',
  'by the window|junto à janela|junto a la ventana|près de la fenêtre|am Fenster',
  'at the station|na estação|en la estación|à la gare|am Bahnhof',
]) {
  const [canonical, ...aliases] = entry.split('|')
  for (const key of [canonical, ...aliases]) places.set(fold(key), canonical)
}
function fold(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
}

export function scenePlace(text: string): { core: string; place?: string } {
  const parts = /^([^,.!?]{1,30}), ([^,.!?]+[.!]?)$/u.exec(text)
  if (parts) {
    const place = places.get(fold(parts[1]))
    if (place) return { core: parts[2], place }
  }
  // Exact terminal adjuncts only. The caller must also recognise the entire
  // remaining subject, verb and object. A conjunction or subtitle is not one.
  const end = /[.!]$/.test(text) ? text.length-1 : text.length
  for (let i = text.lastIndexOf(' '); i > 0 && i >= end-31; i = text.lastIndexOf(' ',i-1)) {
    const place = places.get(fold(text.slice(i+1,end)))
    if (place) return { core: text.slice(0,i) + text.slice(end), place }
  }
  return { core: text }
}

// Preserve the visual's own setting and framing. Only insert a missing
// location on a proven action match. Refuse conflicting locations.
// undefined means the action was not proven. An unchanged string means it
// was already right and may still need the narrated setting.
export function correctActionInPlace(visual: string, core: string, line: string,
    correct: (picture: string, spoken: string) => string | undefined): string {
  const speech = scenePlace(line)
  const index = visual.toLowerCase().indexOf(core.toLowerCase())
  if (!core || index < 0 || index !== visual.toLowerCase().lastIndexOf(core.toLowerCase())) return visual
  const original = visual.slice(index,index+core.length)
  const shot = scenePlace(original)
  if (shot.place && speech.place && shot.place !== speech.place) return visual
  const updated = correct(shot.core, speech.core)
  if (!updated || (updated === shot.core && (shot.place || !speech.place))) return visual
  const final = shot.place
    ? original.replace(shot.core.replace(/[.!]$/, ''), () => updated.replace(/[.!]$/, ''))
    : speech.place ? updated.replace(/([.!]?)$/, ' ' + speech.place + '$1') : updated
  return visual.slice(0,index) + final + visual.slice(index+core.length)
}
