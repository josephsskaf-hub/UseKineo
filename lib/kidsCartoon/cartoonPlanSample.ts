import type { KidsCharacter } from './kidsCartoon'

// Only public Kineo clips with a matching catalog portrait. No customer media,
// fallback to a different character or URL built from the story.
const gallery = {
  lumi: ['galeria/raposa-lanterna', 'galeria/raposa-lanterna'],
  fynn: ['galeria/dragaozinho', 'galeria/dragaozinho'],
  nori: ['home-card-novo-werewolf_pup', 'home-card-novo-werewolf_pup'],
  pipa: ['home-card-novo-pumpkin', 'home-card-novo-pumpkin'],
  tico: ['galeria/boneco-de-neve', 'galeria/tico-originals'],
} as const
const loops = new Set(['leo', 'mia', 'dino', 'pip', 'bibi', 'ollie', 'preta', 'guilhermina', 'amora'])

export function cartoonPlanSample({ id, portrait }: Pick<KidsCharacter, 'id' | 'portrait'>): string | null {
  if (loops.has(id) && portrait === '/kids-cartoon/' + id + '.webp') return '/kids-cartoon/loops/' + id + '.mp4'
  if (!Object.prototype.hasOwnProperty.call(gallery, id)) return null
  const [image, video] = gallery[id as keyof typeof gallery]
  return portrait === '/posters/' + image + '.webp' ? '/previews/' + video + '.mp4' : null
}
