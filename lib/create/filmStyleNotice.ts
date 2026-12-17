import type { FilmLook } from '../cinematic/filmLook2511'

// A hint next to the existing choices. Never rewrite a prompt or set the style.
// Require an explicit medium, not "2D" in the name of a game, poster or prop.
export function filmStyleNotice(look: FilmLook | undefined, text: string): 'flat' | 'live' | null {
  if (!look || !text) return null
  const s = text.slice(0, 8000).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/\bdessin anime\b/g, 'animation') // French "dessin animé" does not specify Japanese anime.
  const flat = /\b(?:2[- ]?d[ -](?:animations?|animated|cartoons?|hand[- ]drawn|zeichentrick|animat[oa])|(?:animation|animated|cartoon|animacao|animacion|animazione|dessin anime|desenho animado|dibujo animado|zeichentrickfilm|trickfilm) (?:in |em |en )?2[- ]?d)\b/u.test(s)
  const live = /\b(?:live[- ]action (?:movie|scene|film|footage|video|style|short)|(?:film|movie|video|scene|pelicula|filme|cena|estilo|style) (?:in |en |em |de )?live[- ]action|photorealistic (?:film|footage|video)|(?:video|filme|pelicula) fotorrealista)\b/u.test(s)
  if (flat === live || /\b(?:3[- ]?d|anime|manga|mixed media|split screen|hybrid|blend|versus|vs|poster|sticker|screen|logo|tv|watching|mural|videogame|game)\b/u.test(s)) return null
  if (/\b(?:not|no|non|without|never|avoid|sem|sin|nunca|nao|sans|pas|kein\w*|nicht|ohne|senza)(?:[ -]+\p{L}+){0,3}[ -]+(?:2[- ]?d|anim\p{L}*|cartoon|desenho|dibujo|dessin|zeichentrick\w*|live|photo\w*|foto\w*|video|filme?|pelicula)\b/u.test(s)) return null
  if (flat && look === 'animated3d') return 'flat'
  if (live && look !== 'photoreal' && !/\b(?:animation|animated|cartoon|animacao|animacion|animazione|dessin anime|desenho animado|dibujo animado)\b/u.test(s)) return 'live'
  return null
}
